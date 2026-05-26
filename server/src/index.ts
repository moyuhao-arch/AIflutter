import dotenv from "dotenv";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";
dotenv.config({ path: resolve(dirname(fileURLToPath(import.meta.url)), "../../.env") });
// Ensure Flutter mirror env vars are set for all child processes
process.env.FLUTTER_STORAGE_BASE_URL = process.env.FLUTTER_STORAGE_BASE_URL || "https://storage.flutter-io.cn";
process.env.PUB_HOSTED_URL = process.env.PUB_HOSTED_URL || "https://pub.flutter-io.cn";
console.log(`🔧 Flutter mirror: ${process.env.FLUTTER_STORAGE_BASE_URL}`);

import express, { Request, Response } from "express";
import path from "path";
import { fileURLToPath } from "url";
import { readdir, stat } from "fs/promises";
import { join } from "path";
import { agentLoop } from "./agent/loop.js";
import { getSessionMessages, setSessionMessages } from "./services/sessionStore.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 5007;
const PROJECTS_DIR = path.resolve(__dirname, "../../projects");

app.use(express.json({ limit: "10mb" }));

// ============ Agent Chat (SSE streaming) ============
app.post("/api/agent/chat", async (req: Request, res: Response) => {
  const { message, projectId, sessionId } = req.body as {
    message: string;
    projectId?: string;
    sessionId?: string;
  };

  if (!message) {
    res.status(400).json({ error: "需要提供 message" });
    return;
  }

  const sid = sessionId || "default";
  const projectDir = projectId
    ? join(PROJECTS_DIR, projectId)
    : undefined;

  // Load session messages — agentLoop mutates this array directly
  const messages = getSessionMessages(sid);

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders();

  try {
    for await (const event of agentLoop(message, messages, projectDir)) {
      res.write(`data: ${JSON.stringify(event)}\n\n`);
    }
    // Save messages after agent finishes
    setSessionMessages(sid, messages);
    res.write(`data: ${JSON.stringify({ type: "done" })}\n\n`);
    res.end();
  } catch (err: any) {
    setSessionMessages(sid, messages);
    res.write(
      `data: ${JSON.stringify({ type: "error", data: err.message })}\n\n`
    );
    res.end();
  }
});

// ============ Project Management ============

app.get("/api/projects", async (_req: Request, res: Response) => {
  try {
    const entries = await readdir(PROJECTS_DIR, { withFileTypes: true });
    const projects = [];
    for (const entry of entries) {
      if (entry.isDirectory() && !entry.name.startsWith(".")) {
        const fullPath = join(PROJECTS_DIR, entry.name);
        const s = await stat(fullPath);
        projects.push({
          id: entry.name,
          name: entry.name,
          createdAt: s.birthtime,
          updatedAt: s.mtime,
        });
      }
    }
    projects.sort(
      (a, b) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
    res.json(projects);
  } catch {
    res.json([]);
  }
});

app.get("/api/projects/:id/files", async (req: Request, res: Response) => {
  const projectDir = join(PROJECTS_DIR, req.params.id);
  try {
    const files = await listFilesRecursive(projectDir, projectDir);
    res.json(files);
  } catch {
    res.json([]);
  }
});

app.get("/api/projects/:id/file", async (req: Request, res: Response) => {
  const filePath = join(PROJECTS_DIR, req.params.id, req.query.path as string);
  try {
    const { readFile } = await import("fs/promises");
    const content = await readFile(filePath, "utf-8");
    res.json({ content, path: req.query.path });
  } catch (err: any) {
    res.status(404).json({ error: err.message });
  }
});

// Build queue to avoid duplicate builds
const building = new Set<string>();

// Serve project web builds for preview: /preview/<project>/**
app.get("/preview/*", async (req: Request, res: Response) => {
  const parts = req.path.replace("/preview/", "").split("/");
  const projectId = parts[0];
  const subPath = parts.slice(1).join("/") || "index.html";
  const filePath = join(PROJECTS_DIR, projectId, "build/web", subPath);

  // If file exists, serve it (fix base href for index.html on the fly)
  const { stat } = await import("fs/promises");
  try {
    await stat(filePath);
    if (subPath === "index.html") {
      const { readFile } = await import("fs/promises");
      let html = await readFile(filePath, "utf-8");
      html = html.replace(
        /<base href="[^"]*">/,
        `<base href="/preview/${projectId}/">`
      );
      res.setHeader("Content-Type", "text/html");
      res.send(html);
    } else {
      res.sendFile(filePath);
    }
    return;
  } catch {}

  // Auto-build web if not already building
  if (!building.has(projectId)) {
    building.add(projectId);
    console.log(`🔨 Auto-building web for ${projectId}...`);

    const { exec } = await import("child_process");
    const { platform } = await import("os");
    const isWin = platform() === "win32";
    exec(
      `flutter build web --base-href /preview/${projectId}/`,
      {
        cwd: join(PROJECTS_DIR, projectId),
        timeout: 180_000,
        shell: isWin ? "cmd.exe" : "bash",
        env: { ...process.env },
      },
      (err, stdout, stderr) => {
        building.delete(projectId);
        if (err) {
          console.log(`❌ Web build failed for ${projectId}: ${stderr || err.message}`);
        } else {
          console.log(`✅ Web build done for ${projectId}`);
        }
      }
    );
  }

  // Show building page with auto-refresh
  res.send(`<html><head><meta charset="utf-8"><meta http-equiv="refresh" content="5">
<style>body{font-family:system-ui;display:flex;align-items:center;justify-content:center;min-height:100vh;background:#1a1a2e;color:white;text-align:center}
.emoji{font-size:64px}h2{margin:16px 0}p{opacity:.7}</style></head><body>
<div><div class="emoji">🔨</div><h2>正在构建 Web 预览...</h2>
<p>首次预览需要运行 flutter build web<br>约 30-60 秒，请稍等</p></div></body></html>`);
});

app.post("/api/projects/:id/build", async (req: Request, res: Response) => {
  const projectDir = join(PROJECTS_DIR, req.params.id);
  const { exec } = await import("child_process");

  const { platform } = await import("os");
  const isWin = platform() === "win32";
  const child = exec(
    "flutter build apk --debug",
    {
      cwd: projectDir,
      timeout: 300_000,
      maxBuffer: 10 * 1024 * 1024,
      shell: isWin ? "cmd.exe" : "bash",
      env: { ...process.env },
    },
    (error, stdout, stderr) => {
      if (error) {
        res.json({
          success: false,
          output: stderr || stdout || error.message,
        });
      } else {
        res.json({ success: true, output: stdout });
      }
    }
  );
});

// ============ Health ============
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", projectsDir: PROJECTS_DIR });
});

// ============ Serve Flutter web build ============
const webDir = path.resolve(__dirname, "../../client/build/web");
app.use(express.static(webDir));

// SPA fallback
app.get("*", (_req, res) => {
  res.sendFile(path.join(webDir, "index.html"));
});

app.listen(PORT, () => {
  console.log(`🚀 Vibe Coding Studio v2 已启动: http://localhost:${PORT}`);
  console.log(`📁 项目目录: ${PROJECTS_DIR}`);
});

// Helper
async function listFilesRecursive(
  basePath: string,
  currentPath: string,
  depth = 0
): Promise<any[]> {
  const { readdir, stat } = await import("fs/promises");
  const { join } = await import("path");
  const entries = await readdir(currentPath, { withFileTypes: true });
  const results: any[] = [];

  for (const entry of entries) {
    if (entry.name.startsWith(".") && entry.name !== ".gitignore") continue;
    if (entry.name === "node_modules" || entry.name === ".dart_tool")
      continue;

    const fullPath = join(currentPath, entry.name);
    const relPath = path.relative(basePath, fullPath).replace(/\\/g, "/");

    if (entry.isDirectory()) {
      const children = await listFilesRecursive(basePath, fullPath, depth + 1);
      results.push({
        name: entry.name,
        path: relPath,
        type: "directory",
        children,
      });
    } else {
      const s = await stat(fullPath);
      results.push({
        name: entry.name,
        path: relPath,
        type: "file",
        size: s.size,
      });
    }
  }

  return results;
}
