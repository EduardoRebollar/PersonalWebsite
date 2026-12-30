// Quiz hint generator. Replaces quiz.py POST /api/quiz/<id>/hint.
// One Socratic clue, 2-3 sentences, never reveals the answer. Cost
// (-5 pts) and per-question caching are enforced client-side in
// useLaHistoryStore.recordHint; this route has its own limit per visitor.

import { generateText } from 'ai';
import { z } from 'zod';

import {
  locationForSlug,
  quizForSlug,
} from '@/lib/laHistory/gamification';
import { REPLY_TOKENS, TUTOR_MODEL, logAiError } from '@/lib/laHistory/llm';
import { buildQuizHintPrompt } from '@/lib/laHistory/prompts';
import { MAX_BYTES } from '@/lib/laHistory/requests';
import { rateLimit } from '@/lib/server/rateLimit';
import { readJson } from '@/lib/server/request';

export const maxDuration = 60;

const BodySchema = z.object({
  locationSlug: z.string().min(1).max(80),
  questionIndex: z.number().int().min(0).max(50),
});

export async function POST(req: Request) {
  const body = await readJson(req, MAX_BYTES.quiz);
  if (!body.ok) return body.response;
  const parsed = BodySchema.safeParse(body.data);
  if (!parsed.success) return new Response('Invalid request body', { status: 400 });

  const location = locationForSlug(parsed.data.locationSlug);
  const quiz = quizForSlug(parsed.data.locationSlug);
  if (!location || !quiz) {
    return new Response('Unknown location/quiz', { status: 404 });
  }
  const question = quiz.questions[parsed.data.questionIndex];
  if (!question) {
    return new Response('Unknown question', { status: 404 });
  }

  const limited = rateLimit(req, 'hint');
  if (limited) return limited;

  const prompt = buildQuizHintPrompt({ location, question });

  try {
    const { text } = await generateText({
      model: TUTOR_MODEL,
      prompt,
      temperature: 0.5,
      maxOutputTokens: REPLY_TOKENS,
    });
    const hint = text.trim();
    if (!hint) {
      return Response.json({ error: 'empty_response' }, { status: 502 });
    }
    return Response.json({ hint });
  } catch (err) {
    logAiError('quiz/hint', err);
    return Response.json(
      { error: 'hint_failed', message: 'The hint service is unavailable.' },
      { status: 502 },
    );
  }
}
