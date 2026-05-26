// Ported from claude-code/src/tools/FileReadTool/FileReadTool.ts
import { readFile } from "fs/promises";
import { defineTool } from "./index.js";
import { fileStateCache, getFileModificationTime } from "../services/fileStateCache.js";

export const FileReadTool = defineTool({
  name: "read_file",
  aliases: ["Read"],
  description: "读取项目中的文件内容。可以指定起始行和行数来分段读取大文件。读取后会缓存文件状态用于后续的写入冲突检测。",
  isReadOnly: () => true,
  isConcurrencySafe: () => true,
  maxResultSizeChars: 100_000,
  inputSchema: {
    type: "object",
    properties: {
      file_path: {
        type: "string",
        description: "要读取的文件绝对路径",
      },
      offset: {
        type: "number",
        description: "从第几行开始读（可选，默认从第1行开始）",
      },
      limit: {
        type: "number",
        description: "读取多少行（可选，默认读取全部）",
      },
    },
    required: ["file_path"],
  },

  async call(args: Record<string, unknown>) {
    const filePath = args.file_path as string;
    const offset = (args.offset as number) || 0;
    const limit = args.limit as number | undefined;

    try {
      const content = await readFile(filePath, "utf-8");
      const lines = content.split("\n");
      const start = Math.max(0, offset);
      const end = limit ? start + limit : lines.length;
      const selected = lines.slice(start, end);
      const isPartial = limit !== undefined && end < lines.length;

      // Line-numbered output — ported from Claude Code's addLineNumbers
      const numbered = selected
        .map((line, i) => `${String(start + i + 1).padStart(4, " ")}\t${line}`)
        .join("\n");

      // Cache file state — ported from Claude Code's readFileState.set()
      const mtime = getFileModificationTime(filePath);
      fileStateCache.set(filePath, {
        content,
        timestamp: mtime,
        offset: start,
        limit: selected.length,
        isPartialView: isPartial,
      });

      return {
        content: `${filePath} (${lines.length} 行)${isPartial ? ` [部分读取: 第${start + 1}-${start + selected.length}行]` : ""}\n\n${numbered}`,
      };
    } catch (err: any) {
      return {
        content: `读取文件失败: ${err.message}`,
        isError: true,
      };
    }
  },
});
