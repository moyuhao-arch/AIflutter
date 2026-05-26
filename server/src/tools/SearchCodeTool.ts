import { readFile, readdir } from "fs/promises";
import { join } from "path";
import { defineTool } from "./index.js";

export const SearchCodeTool = defineTool({
  name: "search_code",
  aliases: ["grep", "Grep"],
  description:
    "在项目文件中搜索匹配的文本或正则表达式。类似 grep。",
  isReadOnly: () => true,
  isConcurrencySafe: () => true,
  maxResultSizeChars: 30_000,
  inputSchema: {
    type: "object",
    properties: {
      pattern: {
        type: "string",
        description: "要搜索的文本或正则表达式",
      },
      path: {
        type: "string",
        description: "搜索的目录绝对路径",
      },
      file_pattern: {
        type: "string",
        description: "文件匹配模式，如 *.dart, *.yaml（可选）",
      },
    },
    required: ["pattern", "path"],
  },
  async call(args: Record<string, unknown>) {
    const pattern = args.pattern as string;
    const dirPath = args.path as string;
    const filePattern = args.file_pattern as string | undefined;

    try {
      const results: string[] = [];
      await search(dirPath, pattern, filePattern, results);

      if (results.length === 0) {
        return { content: `未找到匹配 "${pattern}" 的内容` };
      }

      // Limit results
      const maxResults = 50;
      const shown = results.slice(0, maxResults);
      let output = shown.join("\n");
      if (results.length > maxResults) {
        output += `\n\n... 还有 ${results.length - maxResults} 条结果未显示`;
      }

      return { content: `搜索 "${pattern}" 找到 ${results.length} 条结果:\n\n${output}` };
    } catch (err: any) {
      return {
        content: `搜索失败: ${err.message}`,
        isError: true,
      };
    }
  },
});

async function search(
  dirPath: string,
  pattern: string,
  filePattern: string | undefined,
  results: string[]
) {
  let entries: { name: string; isDirectory: () => boolean }[];
  try {
    entries = await readdir(dirPath, { withFileTypes: true });
  } catch {
    return;
  }

  for (const entry of entries) {
    if (entry.name.startsWith(".")) continue;
    if (entry.name === "node_modules" || entry.name === ".dart_tool") continue;

    const fullPath = join(dirPath, entry.name);

    if (entry.isDirectory()) {
      await search(fullPath, pattern, filePattern, results);
    } else {
      if (filePattern) {
        const glob = filePattern.replace("*", ".*");
        if (!new RegExp(glob).test(entry.name)) continue;
      }

      // Skip binary files
      const ext = entry.name.split(".").pop()?.toLowerCase();
      const binaryExts = ["png", "jpg", "gif", "ico", "wasm", "zip", "apk"];
      if (ext && binaryExts.includes(ext)) continue;

      try {
        const content = await readFile(fullPath, "utf-8");
        const lines = content.split("\n");
        for (let i = 0; i < lines.length; i++) {
          if (lines[i].includes(pattern)) {
            results.push(`${fullPath}:${i + 1}: ${lines[i].trim()}`);
            if (results.length >= 100) return;
          }
        }
      } catch {
        // Skip files that can't be read as text
      }
    }
  }
}
