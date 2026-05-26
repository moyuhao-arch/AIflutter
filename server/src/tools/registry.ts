// Ported from claude-code/src/tools.ts getAllBaseTools pattern
import { toAnthropicTool } from "./index.js";
import type { Tool, ToolResult } from "./index.js";
import { FileReadTool } from "./FileReadTool.js";
import { FileWriteTool } from "./FileWriteTool.js";
import { FileEditTool } from "./FileEditTool.js";
import { ListFilesTool } from "./ListFilesTool.js";
import { SearchCodeTool } from "./SearchCodeTool.js";
import { RunCommandTool } from "./RunCommandTool.js";
import { CreateProjectTool } from "./CreateProjectTool.js";

const allTools: Tool[] = [
  FileReadTool,
  FileWriteTool,
  FileEditTool,
  ListFilesTool,
  SearchCodeTool,
  RunCommandTool,
  CreateProjectTool,
];

// Exported for toolOrchestration
export { Tool, ToolResult };

export function getAllTools(): Tool[] {
  return allTools;
}

export function getToolByName(name: string): Tool | undefined {
  return allTools.find((t) => t.name === name || t.aliases?.includes(name));
}

export function getAnthropicToolDefinitions() {
  return allTools.map(toAnthropicTool);
}
