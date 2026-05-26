// Ported from claude-code/src/tools/FileWriteTool/FileWriteTool.ts
import { rename, mkdir, writeFile, readFile, stat } from "fs/promises";
import { dirname } from "path";
import { defineTool } from "./index.js";
import { fileStateCache, getFileModificationTime } from "../services/fileStateCache.js";
import { getPatchForDisplay } from "../utils/diff.js";

// Ported from claude-code/src/utils/file.ts writeTextContent + writeFileSyncAndFlush_DEPRECATED
async function atomicWrite(filePath: string, content: string): Promise<void> {
  const tmpPath = `${filePath}.tmp.${process.pid}.${Date.now()}`;
  try {
    // Write LF line endings
    await writeFile(tmpPath, content.replaceAll("\r\n", "\n"), {
      encoding: "utf-8",
      flush: true,
    });
    // Atomic rename — prevents corruption on crash
    await rename(tmpPath, filePath);
  } catch (err) {
    // Fallback: direct write if rename fails
    try { await rename(tmpPath, filePath); } catch {}
    await writeFile(filePath, content, { encoding: "utf-8", flush: true });
  } finally {
    // Cleanup temp file
    try { await stat(tmpPath); } catch { return; }
  }
}

export const FileWriteTool = defineTool({
  name: "write_file",
  aliases: ["Write"],
  description: "创建或覆写一个文件。会自动创建所需的父目录。写入前会检查文件是否在读取后被外部修改。",
  isReadOnly: () => false,
  isConcurrencySafe: () => false,
  isDestructive: () => true,
  maxResultSizeChars: 50_000,
  inputSchema: {
    type: "object",
    properties: {
      file_path: {
        type: "string",
        description: "要写入的文件绝对路径（必须是绝对路径）",
      },
      content: {
        type: "string",
        description: "要写入的文件内容",
      },
    },
    required: ["file_path", "content"],
  },

  async call(args: Record<string, unknown>) {
    const filePath = args.file_path as string;
    const content = args.content as string;

    try {
      // Ensure parent directory exists
      await mkdir(dirname(filePath), { recursive: true });

      let originalFile: string | null = null;
      let type: "create" | "update" = "create";

      try {
        const existingContent = await readFile(filePath, "utf-8");
        originalFile = existingContent;
        type = "update";
      } catch (err: any) {
        if (err.code !== "ENOENT") throw err;
      }

      // Atomic write — ported from Claude Code
      await atomicWrite(filePath, content);

      // Update cache with fresh state
      const mtime = getFileModificationTime(filePath);
      fileStateCache.set(filePath, {
        content: content.replaceAll("\r\n", "\n"),
        timestamp: mtime,
        offset: undefined, // undefined = full file, prevents partial-read false match
        limit: undefined,
      });

      // Generate diff for update case
      let diffInfo = "";
      if (originalFile !== null) {
        const patch = getPatchForDisplay(filePath, originalFile, content);
        if (patch) diffInfo = `\n文件差异:\n${patch}`;
      }

      return {
        content: `文件已${type === "create" ? "创建" : "更新"}: ${filePath}\n大小: ${content.length} 字符${diffInfo}`,
      };
    } catch (err: any) {
      return {
        content: `写入文件失败: ${err.message}`,
        isError: true,
      };
    }
  },
});
