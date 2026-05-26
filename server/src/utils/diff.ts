// Ported verbatim from claude-code/src/utils/diff.ts + FileEditTool/utils.ts

import { structuredPatch, type StructuredPatchHunk } from "diff";

export const CONTEXT_LINES = 3;
export const DIFF_TIMEOUT_MS = 5_000;

const AMPERSAND_TOKEN = "<<:AMPERSAND_TOKEN:>>";
const DOLLAR_TOKEN = "<<:DOLLAR_TOKEN:>>";

function escapeForDiff(s: string): string {
  return s.replaceAll("&", AMPERSAND_TOKEN).replaceAll("$", DOLLAR_TOKEN);
}
function unescapeFromDiff(s: string): string {
  return s.replaceAll(AMPERSAND_TOKEN, "&").replaceAll(DOLLAR_TOKEN, "$");
}

// Ported from claude-code/src/utils/diff.ts getPatchFromContents
export function getPatchFromContents({
  filePath,
  oldContent,
  newContent,
}: {
  filePath: string;
  oldContent: string;
  newContent: string;
}): StructuredPatchHunk[] {
  const cleanedOld = escapeForDiff(oldContent);
  const cleanedNew = escapeForDiff(newContent);

  const raw = structuredPatch(
    filePath,
    filePath,
    cleanedOld,
    cleanedNew,
    undefined,
    undefined,
    { context: CONTEXT_LINES, timeout: DIFF_TIMEOUT_MS },
  );

  if (!raw || !raw.hunks || raw.hunks.length === 0) return [];

  return raw.hunks.map((h) => ({
    ...h,
    lines: h.lines.map(unescapeFromDiff),
  }));
}

// Ported from claude-code/src/utils/diff.ts getPatchForDisplay
export function getPatchForDisplay({
  filePath,
  fileContents,
  edits,
}: {
  filePath: string;
  fileContents: string;
  edits: Array<{
    old_string: string;
    new_string: string;
    replace_all: boolean;
  }>;
}): StructuredPatchHunk[] {
  // Apply edits to produce updatedContent
  let updated = fileContents;
  for (const edit of edits) {
    const f = edit.replace_all
      ? (c: string, s: string, r: string) => c.replaceAll(s, () => r)
      : (c: string, s: string, r: string) => c.replace(s, () => r);
    updated = f(updated, edit.old_string, edit.new_string);
  }
  return getPatchFromContents({
    filePath,
    oldContent: fileContents,
    newContent: updated,
  });
}

// Ported from claude-code/src/tools/FileEditTool/utils.ts
const LEFT_SINGLE_CURLY_QUOTE = "‘";
const RIGHT_SINGLE_CURLY_QUOTE = "’";
const LEFT_DOUBLE_CURLY_QUOTE = "“";
const RIGHT_DOUBLE_CURLY_QUOTE = "”";

export function normalizeQuotes(str: string): string {
  return str
    .replaceAll(LEFT_SINGLE_CURLY_QUOTE, "'")
    .replaceAll(RIGHT_SINGLE_CURLY_QUOTE, "'")
    .replaceAll(LEFT_DOUBLE_CURLY_QUOTE, '"')
    .replaceAll(RIGHT_DOUBLE_CURLY_QUOTE, '"');
}

export function stripTrailingWhitespace(str: string): string {
  const lines = str.split(/(\r\n|\n|\r)/);
  let result = "";
  for (let i = 0; i < lines.length; i++) {
    const part = lines[i];
    if (part !== undefined) {
      result += i % 2 === 0 ? part.replace(/\s+$/, "") : part;
    }
  }
  return result;
}

export function findActualString(
  fileContent: string,
  searchString: string,
): string | null {
  if (fileContent.includes(searchString)) return searchString;

  const normalizedSearch = normalizeQuotes(searchString);
  const normalizedFile = normalizeQuotes(fileContent);
  const searchIndex = normalizedFile.indexOf(normalizedSearch);
  if (searchIndex !== -1) {
    return fileContent.substring(searchIndex, searchIndex + searchString.length);
  }
  return null;
}

function isOpeningContext(chars: string[], index: number): boolean {
  if (index === 0) return true;
  const prev = chars[index - 1];
  return (
    prev === " " || prev === "\t" || prev === "\n" ||
    prev === "\r" || prev === "(" || prev === "[" || prev === "{"
  );
}

function applyCurlyDoubleQuotes(str: string): string {
  const chars = [...str];
  const result: string[] = [];
  for (let i = 0; i < chars.length; i++) {
    if (chars[i] === '"') {
      result.push(isOpeningContext(chars, i) ? LEFT_DOUBLE_CURLY_QUOTE : RIGHT_DOUBLE_CURLY_QUOTE);
    } else {
      result.push(chars[i]!);
    }
  }
  return result.join("");
}

function applyCurlySingleQuotes(str: string): string {
  const chars = [...str];
  const result: string[] = [];
  for (let i = 0; i < chars.length; i++) {
    if (chars[i] === "'") {
      const prev = i > 0 ? chars[i - 1] : undefined;
      const next = i < chars.length - 1 ? chars[i + 1] : undefined;
      const prevIsLetter = prev !== undefined && /\p{L}/u.test(prev);
      const nextIsLetter = next !== undefined && /\p{L}/u.test(next);
      if (prevIsLetter && nextIsLetter) {
        result.push(RIGHT_SINGLE_CURLY_QUOTE);
      } else {
        result.push(isOpeningContext(chars, i) ? LEFT_SINGLE_CURLY_QUOTE : RIGHT_SINGLE_CURLY_QUOTE);
      }
    } else {
      result.push(chars[i]!);
    }
  }
  return result.join("");
}

export function preserveQuoteStyle(
  oldString: string,
  actualOldString: string,
  newString: string,
): string {
  if (oldString === actualOldString) return newString;
  const hasDoubleQuotes = actualOldString.includes(LEFT_DOUBLE_CURLY_QUOTE) || actualOldString.includes(RIGHT_DOUBLE_CURLY_QUOTE);
  const hasSingleQuotes = actualOldString.includes(LEFT_SINGLE_CURLY_QUOTE) || actualOldString.includes(RIGHT_SINGLE_CURLY_QUOTE);
  if (!hasDoubleQuotes && !hasSingleQuotes) return newString;

  let result = newString;
  if (hasDoubleQuotes) result = applyCurlyDoubleQuotes(result);
  if (hasSingleQuotes) result = applyCurlySingleQuotes(result);
  return result;
}

export function applyEditToFile(
  originalContent: string,
  oldString: string,
  newString: string,
  replaceAll: boolean = false,
): string {
  const f = replaceAll
    ? (content: string, search: string, replace: string) => content.replaceAll(search, () => replace)
    : (content: string, search: string, replace: string) => content.replace(search, () => replace);

  if (newString !== "") {
    return f(originalContent, oldString, newString);
  }
  const stripTrailingNewline = !oldString.endsWith("\n") && originalContent.includes(oldString + "\n");
  return stripTrailingNewline
    ? f(originalContent, oldString + "\n", newString)
    : f(originalContent, oldString, newString);
}
