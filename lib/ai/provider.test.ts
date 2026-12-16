import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))

import { AiError, askJson, parseJsonText } from "@/lib/ai/provider"

const request = { system: "SYSTEM RULES", data: { question: "Will this fit?" } }
const geminiReply = (text: string) => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }), { status: 200 })

beforeEach(() => {
  vi.stubEnv("AI_API_KEY", "test-key-value")
  vi.stubEnv("AI_PROVIDER", "gemini")
  vi.spyOn(console, "error").mockImplementation(() => {})
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe("askJson", () => {
  it("fails with no-key before any network call when the key is missing", async () => {
    vi.stubEnv("AI_API_KEY", "")
    const fetchMock = vi.fn()
    vi.stubGlobal("fetch", fetchMock)
    await expect(askJson(request)).rejects.toMatchObject({ kind: "no-key" })
    expect(fetchMock).not.toHaveBeenCalled()
  })
  it("fails with config for an unknown provider", async () => {
    vi.stubEnv("AI_PROVIDER", "other")
    await expect(askJson(request)).rejects.toMatchObject({ kind: "config" })
  })
  it("sends the key in a header, never in the URL, and the question as data", async () => {
    const fetchMock = vi.fn().mockResolvedValue(geminiReply('{"answer":"yes","reason":"ok"}'))
    vi.stubGlobal("fetch", fetchMock)
    const result = await askJson(request)
    expect(result).toEqual({ answer: "yes", reason: "ok" })
    const [url, init] = fetchMock.mock.calls[0]
    expect(String(url)).not.toContain("test-key-value")
    expect(init.headers["x-goog-api-key"]).toBe("test-key-value")
    const body = JSON.parse(init.body)
    expect(body.systemInstruction.parts[0].text).toBe("SYSTEM RULES")
    expect(body.contents[0].parts[0].text).toBe(JSON.stringify(request.data))
  })
  it("maps HTTP errors, timeouts, network errors and non-JSON replies to failures", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("nope", { status: 500 })))
    await expect(askJson(request)).rejects.toMatchObject({ kind: "http" })
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(Object.assign(new Error("t"), { name: "TimeoutError" })))
    await expect(askJson(request)).rejects.toMatchObject({ kind: "timeout" })
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")))
    await expect(askJson(request)).rejects.toMatchObject({ kind: "network" })
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(geminiReply("Sure, it fits!")))
    await expect(askJson(request)).rejects.toMatchObject({ kind: "bad-output" })
  })
  it("never logs the key, the prompt or the reply", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("secret reply body", { status: 500 })))
    await expect(askJson(request)).rejects.toBeInstanceOf(AiError)
    const logged = JSON.stringify(vi.mocked(console.error).mock.calls)
    expect(logged).not.toContain("test-key-value")
    expect(logged).not.toContain("Will this fit?")
    expect(logged).not.toContain("secret reply body")
  })
  it("uses the Anthropic API when AI_PROVIDER is claude", async () => {
    vi.stubEnv("AI_PROVIDER", "claude")
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ content: [{ type: "text", text: '```json\n{"answer":"no","reason":"x"}\n```' }] }), { status: 200 }))
    vi.stubGlobal("fetch", fetchMock)
    expect(await askJson(request)).toEqual({ answer: "no", reason: "x" })
    expect(String(fetchMock.mock.calls[0][0])).toContain("api.anthropic.com")
    expect(fetchMock.mock.calls[0][1].headers["x-api-key"]).toBe("test-key-value")
  })
})

describe("parseJsonText", () => {
  it("strips a code fence and rejects non-JSON", () => {
    expect(parseJsonText('```json\n{"a":1}\n```')).toEqual({ a: 1 })
    expect(() => parseJsonText("not json")).toThrow(AiError)
  })
})
