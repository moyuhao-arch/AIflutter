// Ported from claude-code/src/services/tools/toolOrchestration.ts
// Partitions tool calls into concurrent-safe and serial batches

import type { Tool, ToolResult } from "./index.js";

export interface ToolCall {
  id: string;
  name: string;
  input: Record<string, unknown>;
}

export interface ToolCallResult {
  toolUseId: string;
  result: ToolResult;
}

// Ported from Claude Code's runTools
export async function* runTools(
  toolCalls: ToolCall[],
  getTool: (name: string) => Tool | undefined,
): AsyncGenerator<ToolCallResult> {
  // Partition into concurrent-safe (read-only) and serial (write) batches
  const concurrent: ToolCall[] = [];
  const serial: ToolCall[] = [];

  for (const call of toolCalls) {
    const tool = getTool(call.name);
    if (!tool) {
      yield {
        toolUseId: call.id,
        result: {
          content: `Unknown tool: ${call.name}`,
          isError: true,
          data: null,
        },
      };
      continue;
    }

    if (
      tool.isConcurrencySafe(call.input) &&
      tool.isReadOnly(call.input)
    ) {
      concurrent.push(call);
    } else {
      serial.push(call);
    }
  }

  // Execute concurrent tools in parallel — ported from runToolsConcurrently
  if (concurrent.length > 0) {
    const promises = concurrent.map(async (call) => {
      const tool = getTool(call.name)!;
      const result = await tool.call(call.input);
      return { toolUseId: call.id, result };
    });
    const results = await Promise.all(promises);
    for (const r of results) yield r;
  }

  // Execute serial tools one at a time — ported from runToolsSerially
  for (const call of serial) {
    const tool = getTool(call.name)!;
    const result = await tool.call(call.input);
    yield { toolUseId: call.id, result };
  }
}
