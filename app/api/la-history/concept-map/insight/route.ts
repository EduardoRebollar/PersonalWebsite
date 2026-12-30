// Concept-map insight (direct hint, not Socratic). Replaces concept_map.py
// POST /api/concept_map/<era_order>/insight. Costs 15 pts client-side, max
// 3 uses per era — both gates enforced in useLaHistoryStore before the
// fetch. This route produces the text, and has its own limit per visitor.

import { generateText } from 'ai';
import { z } from 'zod';

import { summarizeGraphForChat } from '@/lib/laHistory/graphSummary';
import { REPLY_TOKENS, TUTOR_MODEL, logAiError } from '@/lib/laHistory/llm';
import { buildConceptMapInsightPrompt } from '@/lib/laHistory/prompts';
import { EraOrder, MAX_BYTES, MapGraph } from '@/lib/laHistory/requests';
import { rateLimit } from '@/lib/server/rateLimit';
import { readJson } from '@/lib/server/request';

export const maxDuration = 60;

const BodySchema = z.object({
  eraOrder: EraOrder,
  graph: MapGraph.nullish(),
});

export async function POST(req: Request) {
  const body = await readJson(req, MAX_BYTES.map);
  if (!body.ok) return body.response;
  const parsed = BodySchema.safeParse(body.data);
  if (!parsed.success) return new Response('Invalid request body', { status: 400 });

  const limited = rateLimit(req, 'insight');
  if (limited) return limited;

  const prompt = buildConceptMapInsightPrompt({
    eraOrder: parsed.data.eraOrder,
    graphSummary: summarizeGraphForChat(parsed.data.graph ?? null),
  });

  try {
    const { text } = await generateText({
      model: TUTOR_MODEL,
      prompt,
      temperature: 0.5,
      maxOutputTokens: REPLY_TOKENS,
    });
    const insight = text.trim();
    if (!insight) {
      return Response.json(
        { error: 'empty_response' },
        { status: 502 },
      );
    }
    return Response.json({ insight });
  } catch (err) {
    logAiError('concept-map/insight', err);
    return Response.json(
      { error: 'insight_failed', message: 'The insight service is unavailable.' },
      { status: 502 },
    );
  }
}
