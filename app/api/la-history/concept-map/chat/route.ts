// Per-era concept-map Socratic chat. Replaces concept_map.py POST
// /api/concept_map/<era_order>/chat. Streams; uses the full 17-rule
// system_prompt_v3 with the student's current map summarized in-context.

import { streamText } from 'ai';
import { z } from 'zod';

import { summarizeGraphForChat } from '@/lib/laHistory/graphSummary';
import { REPLY_TOKENS, TUTOR_MODEL, logAiError } from '@/lib/laHistory/llm';
import { buildConceptMapChatPrompt } from '@/lib/laHistory/prompts';
import { ChatMessages, EraOrder, MAX_BYTES, MapGraph } from '@/lib/laHistory/requests';
import { rateLimit } from '@/lib/server/rateLimit';
import { readJson } from '@/lib/server/request';

export const maxDuration = 60;

const BodySchema = z.object({
  eraOrder: EraOrder,
  graph: MapGraph.nullish(),
  messages: ChatMessages,
});

export async function POST(req: Request) {
  const body = await readJson(req, MAX_BYTES.map);
  if (!body.ok) return body.response;
  const parsed = BodySchema.safeParse(body.data);
  if (!parsed.success) return new Response('Invalid request body', { status: 400 });

  const limited = rateLimit(req, 'chat');
  if (limited) return limited;

  const result = streamText({
    model: TUTOR_MODEL,
    system: buildConceptMapChatPrompt({
      eraOrder: parsed.data.eraOrder,
      graphSummary: summarizeGraphForChat(parsed.data.graph ?? null),
    }),
    messages: parsed.data.messages,
    maxOutputTokens: REPLY_TOKENS,
    onError: ({ error }) => logAiError('concept-map/chat', error),
  });

  return result.toUIMessageStreamResponse();
}
