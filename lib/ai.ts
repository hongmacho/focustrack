import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export interface RunOptions {
  systemMessage: string;
  content: string;
  variables: Record<string, string>;
  model: string;
  temperature: number;
}

export interface RunResult {
  response: string;
  inputTokens: number;
  outputTokens: number;
  durationMs: number;
}

function interpolate(template: string, variables: Record<string, string>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => variables[key] ?? `{{${key}}}`);
}

export async function runPrompt(opts: RunOptions): Promise<RunResult> {
  const userContent = interpolate(opts.content, opts.variables);
  const system = opts.systemMessage ? interpolate(opts.systemMessage, opts.variables) : undefined;

  const startMs = Date.now();
  const msg = await client.messages.create({
    model: opts.model,
    max_tokens: 2048,
    temperature: opts.temperature / 100,
    ...(system ? { system } : {}),
    messages: [{ role: "user", content: userContent }],
  });
  const durationMs = Date.now() - startMs;

  const response =
    msg.content
      .filter((b) => b.type === "text")
      .map((b) => (b as { type: "text"; text: string }).text)
      .join("") || "";

  return {
    response,
    inputTokens: msg.usage.input_tokens,
    outputTokens: msg.usage.output_tokens,
    durationMs,
  };
}
