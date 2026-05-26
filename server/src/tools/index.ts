// Ported from claude-code/src/Tool.ts
// Complete Tool interface with isReadOnly, isConcurrencySafe, validateInput

export interface ToolResult<T = unknown> {
  data: T;
  content: string;
  isError?: boolean;
}

export type ToolInputSchema = {
  type: "object";
  properties: Record<string, unknown>;
  required?: string[];
};

export interface ValidationResult {
  result: boolean;
  message?: string;
  errorCode?: number;
}

export interface Tool<Input = Record<string, unknown>, Output = unknown> {
  name: string;
  aliases?: string[];
  description: string;
  inputSchema: ToolInputSchema;
  outputSchema?: Record<string, unknown>;

  call(args: Input): Promise<ToolResult<Output>>;

  // Ported from Claude Code's defaultable keys
  isReadOnly(args?: Input): boolean;
  isConcurrencySafe(args?: Input): boolean;
  isDestructive?(args?: Input): boolean;
  isEnabled(): boolean;

  validateInput?(args: Input): Promise<ValidationResult>;

  // Prompt for inclusion in system prompt
  prompt?(): string;

  // Result handling
  maxResultSizeChars: number;
}

// Ported from Claude Code's TOOL_DEFAULTS
const TOOL_DEFAULTS = {
  isEnabled: () => true,
  isConcurrencySafe: () => false,
  isReadOnly: () => false,
  isDestructive: () => false,
  validateInput: async () => ({ result: true }),
  prompt: undefined as (() => string) | undefined,
};

export type ToolDef<
  Input = Record<string, unknown>,
  Output = unknown,
> = Omit<Tool<Input, Output>, keyof typeof TOOL_DEFAULTS> &
  Partial<Pick<Tool<Input, Output>, keyof typeof TOOL_DEFAULTS>>;

// Ported from Claude Code's buildTool
export function defineTool<Input = Record<string, unknown>, Output = unknown>(
  def: ToolDef<Input, Output>
): Tool<Input, Output> {
  return {
    ...TOOL_DEFAULTS,
    ...def,
  } as Tool<Input, Output>;
}

export function toAnthropicTool(tool: Tool): {
  name: string;
  description: string;
  input_schema: ToolInputSchema;
} {
  return {
    name: tool.name,
    description: tool.description,
    input_schema: tool.inputSchema,
  };
}
