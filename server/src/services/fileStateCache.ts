// Ported from claude-code/src/utils/fileStateCache.ts
// Tracks file content, modification time, and read state across tool calls

import { statSync } from "fs";
import { normalize } from "path";

export interface FileState {
  content: string;
  timestamp: number; // Math.floor(mtimeMs)
  offset: number | undefined; // Start line of partial read
  limit: number | undefined; // Line count of partial read
  isPartialView?: boolean; // True if only part of the file was read
}

export class FileStateCache {
  private cache = new Map<string, FileState>();
  private maxEntries: number;

  constructor(maxEntries = 200) {
    this.maxEntries = maxEntries;
  }

  private normalizeKey(key: string): string {
    return normalize(key).toLowerCase();
  }

  get(key: string): FileState | undefined {
    return this.cache.get(this.normalizeKey(key));
  }

  set(key: string, value: FileState): void {
    const nKey = this.normalizeKey(key);
    if (this.cache.size >= this.maxEntries) {
      // Evict oldest entry
      const firstKey = this.cache.keys().next().value;
      if (firstKey !== undefined) this.cache.delete(firstKey);
    }
    this.cache.set(nKey, value);
  }

  has(key: string): boolean {
    return this.cache.has(this.normalizeKey(key));
  }

  delete(key: string): void {
    this.cache.delete(this.normalizeKey(key));
  }

  clear(): void {
    this.cache.clear();
  }

  get size(): number {
    return this.cache.size;
  }
}

// Global singleton for the session
export const fileStateCache = new FileStateCache();

// Ported from claude-code/src/utils/file.ts
// Returns Math.floor(mtimeMs) for consistent timestamp comparison
export function getFileModificationTime(filePath: string): number {
  return Math.floor(statSync(filePath).mtimeMs);
}
