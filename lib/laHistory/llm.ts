import 'server-only';

// Single source of truth for the LLM the LA History demo routes call.
// Uses Vercel AI Gateway via the AI SDK's plain "provider/model" string
// form — the gateway resolves it from AI_GATEWAY_API_KEY at runtime.
//
// Bumping the model here updates every API route at once.

export const TUTOR_MODEL = 'anthropic/claude-haiku-4-5';

// Slightly higher-capability model for the structured concept-map grading,
// where edge-by-edge JSON output rewards stronger instruction following.
export const EVALUATOR_MODEL = 'anthropic/claude-haiku-4-5';

// The most a reply may run to, in tokens. The prompts ask for two to four
// sentences (about 100 tokens), so a normal reply never gets near this.
export const REPLY_TOKENS = 400;

/** Room for the grader's comment on every connection, plus its overall remarks. */
export function evaluationTokens(edges: number): number {
  return 1000 + edges * 160;
}

/**
 * Keeps the reason for a failure in the server log, where the visitor can't see it.
 * Only the message: the full error object repeats everything the student wrote.
 */
export function logAiError(route: string, err: unknown): void {
  console.error(`[la-history/${route}]`, err instanceof Error ? `${err.name}: ${err.message}` : 'unknown error');
}
