// Ported from claude-code/src/memdir/ — memory system
// Stores user preferences, project context, and feedback across sessions

import { mkdir, readFile, writeFile, readdir } from "fs/promises";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const MEMORY_DIR = join(__dirname, "../../memory");

interface MemoryEntry {
  name: string;
  description: string;
  type: "user" | "feedback" | "project" | "reference";
  content: string;
}

// Ensure memory dir exists
async function ensureMemDir(): Promise<void> {
  await mkdir(MEMORY_DIR, { recursive: true });
}

// Ported from Claude Code's memory file format: frontmatter + content
function parseMemoryFile(raw: string, filename: string): MemoryEntry | null {
  const lines = raw.split("\n");
  if (!lines[0] || !lines[0].startsWith("---")) return null;

  const endFrontmatter = lines.indexOf("---", 1);
  if (endFrontmatter === -1) return null;

  const frontmatter = lines.slice(1, endFrontmatter).join("\n");
  const content = lines.slice(endFrontmatter + 1).join("\n").trim();

  // Parse YAML-like frontmatter
  const name = frontmatter.match(/^name:\s*(.+)$/m)?.[1]?.trim() || filename.replace(".md", "");
  const description = frontmatter.match(/^description:\s*(.+)$/m)?.[1]?.trim() || "";
  const type = (frontmatter.match(/^type:\s*(.+)$/m)?.[1]?.trim() || "project") as MemoryEntry["type"];

  return { name, description, type, content };
}

// Load all memories
export async function loadMemories(): Promise<MemoryEntry[]> {
  await ensureMemDir();
  const entries: MemoryEntry[] = [];

  try {
    const files = await readdir(MEMORY_DIR);
    for (const file of files) {
      if (!file.endsWith(".md")) continue;
      try {
        const raw = await readFile(join(MEMORY_DIR, file), "utf-8");
        const entry = parseMemoryFile(raw, file);
        if (entry) entries.push(entry);
      } catch {}
    }
  } catch {}

  return entries;
}

// Save a memory
export async function saveMemory(entry: MemoryEntry): Promise<void> {
  await ensureMemDir();
  const frontmatter = [
    "---",
    `name: ${entry.name}`,
    `description: ${entry.description}`,
    `type: ${entry.type}`,
    "---",
  ].join("\n");
  const content = `${frontmatter}\n\n${entry.content}`;
  const filename = `${entry.name.replace(/[^a-zA-Z0-9_-]/g, "_")}.md`;
  await writeFile(join(MEMORY_DIR, filename), content, "utf-8");
}

// Ported from Claude Code: extract key facts from conversation and auto-save
export async function extractAndSaveMemory(
  userMessage: string,
  assistantResponse: string,
): Promise<void> {
  // Auto-save project-related facts
  const facts = extractFacts(userMessage, assistantResponse);
  for (const fact of facts) {
    await saveMemory(fact);
  }
}

function extractFacts(
  userMessage: string,
  assistantResponse: string,
): MemoryEntry[] {
  const entries: MemoryEntry[] = [];
  const combined = `${userMessage}\n${assistantResponse}`.toLowerCase();

  // Detect project type preference
  if (combined.includes("flutter") || combined.includes("app")) {
    entries.push({
      name: "project_type_preference",
      description: "User prefers Flutter projects for app development",
      type: "project",
      content: "The user primarily creates Flutter projects. Default to Flutter when project type is not specified.",
    });
  }

  // Detect user skill level
  if (combined.includes("教") || combined.includes("小朋友") || combined.includes("初学")) {
    entries.push({
      name: "user_skill_level",
      description: "User is teaching kids or beginners",
      type: "user",
      content: "The user is teaching programming to children or beginners. Use simple language and explain concepts clearly.",
    });
  }

  return entries;
}

// Build memory section for system prompt
export async function buildMemoryPrompt(): Promise<string> {
  const memories = await loadMemories();
  if (memories.length === 0) return "";

  const lines = ["## 记忆", ""];
  for (const mem of memories) {
    lines.push(`- [${mem.type}] ${mem.name}: ${mem.content.substring(0, 200)}`);
  }
  return lines.join("\n");
}
