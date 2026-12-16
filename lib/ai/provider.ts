import "server-only"

// The only file that talks to an AI service. The key is read from the server environment and
// never leaves it. Prompts and replies are never logged: only the kind of failure is.

export type AiFailure = "config" | "no-key" | "timeout" | "network" | "http" | "bad-output"

export class AiError extends Error {
  readonly kind: AiFailure
  constructor(kind: AiFailure) {
    super(`AI call failed: ${kind}`)
    this.kind = kind
  }
}

export type JsonRequest = {
  // Fixed instructions written by us. User text never goes here.
  system: string
  // Everything variable (product, fit list, the shopper's question) travels as data.
  data: unknown
  // Optional JSON schema (Gemini format) that constrains the reply.
  schema?: Record<string, unknown>
}

export const AI_TIMEOUT_MS = 10_000
const MAX_OUTPUT_TOKENS = 300

// Model names change often; if a name is retired the call fails and the page shows its fallback.
const GEMINI_MODEL = "gemini-3.1-flash-lite"
const CLAUDE_MODEL = "claude-haiku-5-5"

function provider(): "gemini" | "claude" {
  const name = (process.env.AI_PROVIDER ?? "").trim().toLowerCase() || "claude"
  if (name !== "gemini" && name !== "claude") throw new AiError("config")
  return name
}

async function post(url: string, headers: Record<string, string>, body: unknown): Promise<unknown> {
  let response: Response
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(AI_TIMEOUT_MS),
    })
  } catch (error) {
    throw new AiError(error instanceof Error && error.name === "TimeoutError" ? "timeout" : "network")
  }
  if (!response.ok) {
    console.error("AI call failed with HTTP status", response.status)
    throw new AiError("http")
  }
  try {
    return await response.json()
  } catch {
    throw new AiError("bad-output")
  }
}

// Models sometimes wrap JSON in a code fence even when told not to.
export function parseJsonText(text: string): unknown {
  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "")
  try {
    return JSON.parse(cleaned)
  } catch {
    throw new AiError("bad-output")
  }
}

// Sends one request and returns the parsed JSON the model replied with. The caller must still
// validate its shape: the model's output is untrusted.
export async function askJson(request: JsonRequest): Promise<unknown> {
  const key = process.env.AI_API_KEY?.trim()
  if (!key) throw new AiError("no-key")
  const userText = JSON.stringify(request.data)

  if (provider() === "gemini") {
    const reply = (await post(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`,
      { "x-goog-api-key": key },
      {
        systemInstruction: { parts: [{ text: request.system }] },
        contents: [{ role: "user", parts: [{ text: userText }] }],
        generationConfig: {
          maxOutputTokens: MAX_OUTPUT_TOKENS,
          temperature: 0,
          responseMimeType: "application/json",
          thinkingConfig: { thinkingBudget: 0 },
          ...(request.schema && { responseSchema: request.schema }),
        },
      },
    )) as { candidates?: { content?: { parts?: { text?: string }[] } }[] }
    const text = reply.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("") ?? ""
    return parseJsonText(text)
  }

  const reply = (await post(
    "https://api.anthropic.com/v1/messages",
    { "x-api-key": key, "anthropic-version": "2023-06-01" },
    {
      model: CLAUDE_MODEL,
      max_tokens: MAX_OUTPUT_TOKENS,
      temperature: 0,
      system: `${request.system}\nReply with the JSON object only, no other text.`,
      messages: [{ role: "user", content: userText }],
    },
  )) as { content?: { type?: string; text?: string }[] }
  const text = reply.content?.find((block) => block.type === "text")?.text ?? ""
  return parseJsonText(text)
}
