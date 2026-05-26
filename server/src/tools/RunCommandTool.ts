// Ported from claude-code/src/tools/BashTool/BashTool.tsx + toolResultStorage.ts
// Large output truncation + background task support

import { exec, spawn } from "child_process";
import { mkdir, writeFile } from "fs/promises";
import { join } from "path";
import { platform } from "os";
import { defineTool } from "./index.js";

const MAX_RESULT_SIZE = 50_000;
const TMP_DIR = join(import.meta.dirname || ".", "../../tmp");
const IS_WINDOWS = platform() === "win32";
const SHELL = IS_WINDOWS ? "cmd.exe" : "bash";

export const RunCommandTool = defineTool({
  name: "run_command",
  aliases: ["bash", "Bash"],
  description: "执行命令。命令有120秒超时。输出过长时自动截断并写入临时文件。支持后台运行。",
  isReadOnly: () => false,
  isConcurrencySafe: () => false,
  isDestructive: () => true,
  maxResultSizeChars: 200_000,

  inputSchema: {
    type: "object",
    properties: {
      command: {
        type: "string",
        description: "要执行的命令",
      },
      cwd: {
        type: "string",
        description: "工作目录",
      },
      run_in_background: {
        type: "boolean",
        description: "是否后台运行（适合 flutter build 等长命令）",
      },
    },
    required: ["command", "cwd"],
  },

  async call(args: Record<string, unknown>) {
    const command = args.command as string;
    const cwd = args.cwd as string;
    const background = (args.run_in_background as boolean) || false;

    // Safety check — ported from Claude Code
    const dangerous = ["rm -rf /", "sudo ", ":(){ :|:& };:", "> /dev/sda"];
    for (const d of dangerous) {
      if (command.includes(d)) {
        return { content: `拒绝执行危险命令: ${command}`, isError: true };
      }
    }

    if (background) {
      return runBackground(command, cwd);
    }

    return runForeground(command, cwd);
  },
});

async function runForeground(
  command: string,
  cwd: string,
): Promise<{ content: string; isError: boolean }> {
  return new Promise((resolve) => {
    const env = {
      ...process.env,
      FLUTTER_STORAGE_BASE_URL: "https://storage.flutter-io.cn",
      PUB_HOSTED_URL: "https://pub.flutter-io.cn",
    };
    const child = exec(
      command,
      { cwd, timeout: 120_000, maxBuffer: 10 * 1024 * 1024, shell: SHELL, env },
      async (error, stdout, stderr) => {
        const output = [
          stdout ? `[stdout]\n${stdout.trim()}` : "",
          stderr ? `[stderr]\n${stderr.trim()}` : "",
        ].filter(Boolean).join("\n\n");

        // Ported from Claude Code: large output truncation
        let finalOutput = output || error?.message || "(no output)";
        let truncatedPath: string | null = null;

        if (finalOutput.length > MAX_RESULT_SIZE) {
          await mkdir(TMP_DIR, { recursive: true });
          const filePath = join(TMP_DIR, `cmd-output-${Date.now()}.txt`);
          await writeFile(filePath, finalOutput, "utf-8");
          truncatedPath = filePath;
          finalOutput = finalOutput.substring(0, 4000)
            + `\n\n... [输出被截断，共 ${finalOutput.length} 字符] ...`
            + `\n完整输出: ${filePath}`;
        }

        resolve({
          content: `命令${error ? "失败" : "成功"} (${cwd})\n> ${command}\n\n${finalOutput}`,
          isError: !!error,
        });
      },
    );
  });
}

async function runBackground(
  command: string,
  cwd: string,
): Promise<{ content: string; isError: boolean }> {
  await mkdir(TMP_DIR, { recursive: true });
  const outputFile = join(TMP_DIR, `bg-task-${Date.now()}.txt`);

  const child = spawn(SHELL, [IS_WINDOWS ? "/c" : "-c", command], {
    cwd,
    detached: true,
    stdio: ["ignore", "pipe", "pipe"],
    env: {
      ...process.env,
      FLUTTER_STORAGE_BASE_URL: "https://storage.flutter-io.cn",
      PUB_HOSTED_URL: "https://pub.flutter-io.cn",
    },
  });

  // Collect output to file
  let out = "";
  child.stdout?.on("data", (d) => { out += d.toString(); });
  child.stderr?.on("data", (d) => { out += d.toString(); });

  child.on("close", async (code) => {
    await writeFile(outputFile, `Exit code: ${code}\n\n${out}`);
  });

  child.unref();

  return {
    content: `后台任务已启动 (PID: ${child.pid})\n命令: ${command}\n工作目录: ${cwd}\n输出文件: ${outputFile}\n\n任务在后台运行中，完成后不会自动通知。查看输出: cat ${outputFile}`,
    isError: false,
  };
}
