// Ported from claude-code/src/services/tools/StreamingToolExecutor.ts
// Executes tool calls as soon as they arrive during streaming.
// Dedup: tracks returned IDs to prevent duplicate tool_result blocks.

import type { Tool } from "../tools/registry.js";
import type { AgentEvent } from "./loop.js";

export interface ToolCall {
  id: string;
  name: string;
  input: Record<string, unknown>;
}

export interface ToolCallResult {
  toolUseId: string;
  content: string;
  isError: boolean;
}

export class StreamingToolExecutor {
  private pending = new Map<string, Promise<ToolCallResult>>();
  private completed: ToolCallResult[] = [];
  private returned = new Set<string>();

  constructor(
    private getTool: (name: string) => Tool | undefined,
    private onEvent: (e: AgentEvent) => void,
  ) {}

  enqueue(call: ToolCall): void {
    const tool = this.getTool(call.name);
    if (!tool) {
      this.completed.push({ toolUseId: call.id, content: `Unknown tool: ${call.name}`, isError: true });
      return;
    }

    this.onEvent({ type: "tool_use", toolName: call.name, toolInput: call.input, data: `\n⚡ ${call.name}` });

    const promise = tool.call(call.input).then((result) => {
      const res: ToolCallResult = { toolUseId: call.id, content: result.content, isError: result.isError || false };
      this.completed.push(res);
      this.pending.delete(call.id);
      this.onEvent({ type: "tool_result", toolName: call.name, data: result.content.substring(0, 300) });
      return res;
    });

    this.pending.set(call.id, promise);
  }

  // Returns newly completed results not yet sent to caller
  getCompletedResults(): ToolCallResult[] {
    const fresh = this.completed.filter(c => !this.returned.has(c.toolUseId));
    for (const c of fresh) this.returned.add(c.toolUseId);
    this.completed = [];
    return fresh;
  }

  // Waits for remaining pending tools, returns deduped results
  async getRemainingResults(): Promise<ToolCallResult[]> {
    if (this.pending.size > 0) {
      const results = await Promise.all(this.pending.values());
      this.pending.clear();
      const fresh = results.filter(c => !this.returned.has(c.toolUseId));
      for (const c of fresh) this.returned.add(c.toolUseId);
      return fresh;
    }
    return [];
  }

  get pendingCount(): number { return this.pending.size; }
}
