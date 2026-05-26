import { readdir, stat } from "fs/promises";
import { join, relative } from "path";
import { defineTool } from "./index.js";

export const ListFilesTool = defineTool({
  name: "list_files",
  aliases: ["ls", "Glob"],
  description:
    "列出目录中的文件和子目录。可以递归列出子目录。",
  isReadOnly: () => true,
  isConcurrencySafe: () => true,
  maxResultSizeChars: 30_000,
  inputSchema: {
    type: "object",
    properties: {
      path: {
        type: "string",
        description: "要列出的目录绝对路径",
      },
      recursive: {
        type: "boolean",
        description: "是否递归列出子目录（默认 false）",
      },
    },
    required: ["path"],
  },
  async call(args: Record<string, unknown>) {
    const dirPath = args.path as string;
    const recursive = (args.recursive as boolean) || false;

    try {
      const result = await listFiles(dirPath, dirPath, recursive, 0, 3);
      return {
        content: `目录: ${dirPath}\n\n${result}`,
      };
    } catch (err: any) {
      return {
        content: `列出文件失败: ${err.message}`,
        isError: true,
      };
    }
  },
});

async function listFiles(
  basePath: string,
  currentPath: string,
  recursive: boolean,
  depth: number,
  maxDepth: number
): Promise<string> {
  const entries = await readdir(currentPath, { withFileTypes: true });
  const lines: string[] = [];

  for (const entry of entries) {
    if (entry.name.startsWith(".") && entry.name !== ".gitignore") continue;
    if (entry.name === "node_modules" || entry.name === ".dart_tool") continue;

    const fullPath = join(currentPath, entry.name);
    const relPath = relative(basePath, fullPath);
    const indent = "  ".repeat(depth);

    if (entry.isDirectory()) {
      lines.push(`${indent}📁 ${entry.name}/`);
      if (recursive && depth < maxDepth) {
        const sub = await listFiles(
          basePath,
          fullPath,
          recursive,
          depth + 1,
          maxDepth
        );
        lines.push(sub);
      }
    } else {
      try {
        const s = await stat(fullPath);
        const size = formatSize(s.size);
        lines.push(`${indent}📄 ${entry.name} (${size})`);
      } catch {
        lines.push(`${indent}📄 ${entry.name}`);
      }
    }
  }

  return lines.join("\n");
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes}B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
}
