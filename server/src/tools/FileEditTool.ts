// Ported from claude-code/src/tools/FileEditTool/FileEditTool.ts + utils.ts

import { mkdir, readFile, writeFile } from "fs/promises";
import { dirname } from "path";
import { defineTool } from "./index.js";
import { fileStateCache, getFileModificationTime } from "../services/fileStateCache.js";
import {
  findActualString,
  preserveQuoteStyle,
  applyEditToFile,
  getPatchForDisplay,
  stripTrailingWhitespace,
} from "../utils/diff.js";

const MAX_EDIT_FILE_SIZE = 1024 * 1024 * 1024; // 1 GiB — ported from Claude Code

export const FileEditTool = defineTool({
  name: "edit_file",
  aliases: ["Edit"],
  description: "对文件进行精确的字符串替换编辑。old_string 必须精确匹配。如果不唯一会拒绝编辑。",
  isReadOnly: () => false,
  isConcurrencySafe: () => false,
  isDestructive: () => true,
  maxResultSizeChars: 100_000,

  inputSchema: {
    type: "object",
    properties: {
      file_path: {
        type: "string",
        description: "要编辑的文件绝对路径",
      },
      old_string: {
        type: "string",
        description: "要被替换的文本（必须精确匹配）",
      },
      new_string: {
        type: "string",
        description: "替换后的新文本",
      },
      replace_all: {
        type: "boolean",
        description: "是否替换所有匹配项",
      },
    },
    required: ["file_path", "old_string", "new_string"],
  },

  async call(args: Record<string, unknown>) {
    const filePath = args.file_path as string;
    const oldString = args.old_string as string;
    let newString = args.new_string as string;
    const replaceAll = (args.replace_all as boolean) || false;

    try {
      // Ported from Claude Code: read file, validate, apply edit
      let fileContent: string;
      try {
        fileContent = await readFile(filePath, "utf-8");
      } catch (err: any) {
        if (err.code === "ENOENT") {
          return {
            content: `编辑失败: 文件不存在 ${filePath}`,
            isError: true,
          };
        }
        throw err;
      }

      if (fileContent.length > MAX_EDIT_FILE_SIZE) {
        return {
          content: `编辑失败: 文件过大 (${(fileContent.length / 1024 / 1024).toFixed(1)}MB > 1GB)`,
          isError: true,
        };
      }

      // Ported from Claude Code's findActualString — tries exact match, then quote normalization
      const actualOldString = findActualString(fileContent, oldString);
      if (actualOldString === null) {
        return {
          content: `编辑失败: 在 ${filePath} 中找不到匹配的文本。\n查找: "${oldString.substring(0, 120)}${oldString.length > 120 ? "..." : ""}"\n请用 read_file 确认文件内容。`,
          isError: true,
        };
      }

      // Ported from Claude Code: count matches
      let matchCount = 0;
      let pos = 0;
      while (pos < fileContent.length) {
        const idx = fileContent.indexOf(actualOldString, pos);
        if (idx === -1) break;
        matchCount++;
        pos = idx + 1;
      }

      if (!replaceAll && matchCount > 1) {
        return {
          content: `编辑失败: 在 ${filePath} 中找到 ${matchCount} 处匹配。\n请:\n- 设置 replace_all: true 替换全部\n- 或提供更长的 old_string 精确匹配一处`,
          isError: true,
        };
      }

      // Ported from Claude Code: preserve curly quote style
      newString = preserveQuoteStyle(oldString, actualOldString, newString);

      // Apply edit — ported from Claude Code's applyEditToFile
      const updatedContent = applyEditToFile(
        fileContent,
        actualOldString,
        newString,
        replaceAll,
      );

      if (updatedContent === fileContent) {
        return {
          content: `编辑失败: 编辑后文件未改变。`,
          isError: true,
        };
      }

      // Strip trailing whitespace (non-markdown) — ported from Claude Code
      const isMarkdown = /\.(md|mdx)$/i.test(filePath);
      const finalContent = isMarkdown ? updatedContent : stripTrailingWhitespace(updatedContent);

      await mkdir(dirname(filePath), { recursive: true });
      await writeFile(filePath, finalContent.replaceAll("\r\n", "\n"), "utf-8");

      // Update cache
      const mtime = getFileModificationTime(filePath);
      fileStateCache.set(filePath, {
        content: finalContent,
        timestamp: mtime,
        offset: undefined,
        limit: undefined,
      });

      // Generate diff for display — ported from Claude Code
      const patch = getPatchForDisplay({
        filePath,
        fileContents: fileContent,
        edits: [{
          old_string: actualOldString,
          new_string: finalContent.includes(actualOldString) ? actualOldString : actualOldString,
          replace_all: replaceAll,
        }],
      });

      return {
        content: `文件已编辑: ${filePath}\n替换了 ${replaceAll ? matchCount : 1} 处${patch.length ? `\n差异行数: ${patch.length} hunks` : ""}`,
      };
    } catch (err: any) {
      return {
        content: `编辑文件失败: ${err.message}`,
        isError: true,
      };
    }
  },
});
