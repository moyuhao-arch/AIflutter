// Agent loop using Anthropic SDK
// All settings from .env: ANTHROPIC_API_KEY, ANTHROPIC_BASE_URL (optional), MODEL

import Anthropic from "@anthropic-ai/sdk";
import type { MessageParam } from "@anthropic-ai/sdk/resources/index.mjs";
import { getAnthropicToolDefinitions, getToolByName } from "../tools/registry.js";
import { buildSystemPrompt } from "./prompts.js";
import { StreamingToolExecutor } from "./streamingExecutor.js";

const MAX_TURNS = 100;
const MAX_TOKEN_RECOVERY = 3;
const ESCALATED_MAX_TOKENS = 65536;

export interface AgentEvent {
  type: "text" | "tool_use" | "tool_result" | "error" | "done";
  data?: string;
  toolName?: string;
  toolInput?: Record<string, unknown>;
}

export async function* agentLoop(
  userMessage: string,
  messages: MessageParam[],
  projectDir?: string,
): AsyncGenerator<AgentEvent> {
  const systemPrompt = await buildSystemPrompt(projectDir);
  const tools = getAnthropicToolDefinitions();

  messages.push({ role: "user", content: userMessage });
  const model = process.env.MODEL || "deepseek-v4-pro[1m]";
  let turnCount = 0;
  let tokenRecoveryCount = 0;
  let currentMaxTokens = 8192;

  while (turnCount < MAX_TURNS) {
    turnCount++;
    yield { type: "text", data: `\n[${turnCount}/${MAX_TURNS}]` };

    const executor = new StreamingToolExecutor(getToolByName, (e) => {
      _pendingTextEvents.push(e);
    });

    let assistantBlocks: any[] = [];
    let stopReason: string | null = null;

    try {
      const result = await streamModel(
        systemPrompt, messages, tools,
        model, currentMaxTokens, executor,
        (e) => { _pendingTextEvents.push(e); },
      );
      assistantBlocks = result.blocks;
      stopReason = result.stopReason;
    } catch (err: any) {
      yield { type: "error", data: `${err.status || ""} ${err.message || err}`.trim() };
      return;
    }

    // Token recovery
    if (stopReason === "max_tokens" || stopReason === "length") {
      tokenRecoveryCount++;
      if (tokenRecoveryCount < MAX_TOKEN_RECOVERY) {
        const earlyResults = executor.getCompletedResults();
        if (earlyResults.length > 0) {
          messages.push({
            role: "user",
            content: earlyResults.map(r => ({
              type: "tool_result", tool_use_id: r.toolUseId,
              content: r.content, is_error: r.isError,
            })),
          });
        }
        yield { type: "text", data: `\n续接 (${tokenRecoveryCount})` };
        messages.push({
          role: "user",
          content: [{ type: "text", text: "Continue from where you stopped." }],
        } as any);
        continue;
      }
      if (currentMaxTokens < ESCALATED_MAX_TOKENS) {
        currentMaxTokens = ESCALATED_MAX_TOKENS;
        continue;
      }
    }

    for (const te of _pendingTextEvents) yield te;
    _pendingTextEvents = [];

    if (assistantBlocks.length === 0) {
      yield { type: "done" };
      return;
    }

    messages.push({ role: "assistant", content: assistantBlocks });

    const completed = executor.getCompletedResults();
    const remaining = await executor.getRemainingResults();
    const allResults = [...completed, ...remaining];

    if (allResults.length === 0) {
      yield { type: "done" };
      return;
    }

    messages.push({
      role: "user",
      content: allResults.map(r => ({
        type: "tool_result", tool_use_id: r.toolUseId,
        content: r.content, is_error: r.isError,
      })),
    });
  }

  yield { type: "done", data: `已达最大轮次 (${MAX_TURNS})` };
}

let _pendingTextEvents: AgentEvent[] = [];

async function streamModel(
  system: string,
  messages: MessageParam[],
  tools: any[],
  model: string,
  maxTokens: number,
  executor: StreamingToolExecutor,
  onTextDelta: (e: AgentEvent) => void,
): Promise<{ blocks: any[]; stopReason: string | null }> {
  const opts: Record<string, unknown> = {
    apiKey: process.env.ANTHROPIC_API_KEY,
  };
  if (process.env.ANTHROPIC_BASE_URL) {
    opts.baseURL = process.env.ANTHROPIC_BASE_URL;
  }
  const client = new Anthropic(opts as any);

  const assistantBlocks: any[] = [];
  let stopReason: string | null = null;
  let currentTextBlock: any = null;
  let currentToolBlock: any = null;
  let currentToolInput = "";
  let currentThinkingBlock: any = null;

  const stream = client.messages.stream({
    model, max_tokens: maxTokens, system, messages, tools,
  });

  for await (const event of stream) {
    switch (event.type) {
      case "message_stop":
        stopReason = (event as any).message?.stop_reason || null;
        break;
      case "content_block_start": {
        const block = event.content_block;
        if (block.type === "text") currentTextBlock = { type: "text", text: "" };
        else if (block.type === "tool_use") {
          currentToolBlock = { type: "tool_use", id: block.id, name: block.name, input: {} };
          currentToolInput = "";
        } else if (block.type === "thinking" || block.type === "redacted_thinking") {
          currentThinkingBlock = { type: block.type, thinking: "", signature: "" };
        }
        break;
      }
      case "content_block_delta": {
        if (event.delta.type === "text_delta" && currentTextBlock) {
          currentTextBlock.text += event.delta.text;
          onTextDelta({ type: "text", data: event.delta.text });
        } else if (event.delta.type === "input_json_delta" && currentToolBlock) {
          currentToolInput += event.delta.partial_json;
        } else if (event.delta.type === "thinking_delta" && currentThinkingBlock) {
          currentThinkingBlock.thinking += event.delta.thinking;
        } else if (event.delta.type === "signature_delta" && currentThinkingBlock) {
          currentThinkingBlock.signature += event.delta.signature;
        }
        break;
      }
      case "content_block_stop": {
        if (currentToolBlock && currentToolInput) {
          try { currentToolBlock.input = JSON.parse(currentToolInput); } catch {}
          assistantBlocks.push(currentToolBlock);
          executor.enqueue({ id: currentToolBlock.id, name: currentToolBlock.name, input: currentToolBlock.input });
          currentToolBlock = null; currentToolInput = "";
        } else if (currentTextBlock) {
          if (currentTextBlock.text) assistantBlocks.push(currentTextBlock);
          currentTextBlock = null;
        } else if (currentThinkingBlock) {
          assistantBlocks.push(currentThinkingBlock);
          currentThinkingBlock = null;
        }
        break;
      }
    }
  }

  if (currentToolBlock && currentToolInput) {
    try { currentToolBlock.input = JSON.parse(currentToolInput); } catch {}
    assistantBlocks.push(currentToolBlock);
    executor.enqueue({ id: currentToolBlock.id, name: currentToolBlock.name, input: currentToolBlock.input });
  }
  if (currentTextBlock?.text) assistantBlocks.push(currentTextBlock);
  if (currentThinkingBlock) assistantBlocks.push(currentThinkingBlock);

  return { blocks: assistantBlocks, stopReason };
}
