// Per-location Socratic tutor chat. Replaces chat.py POST /api/chat.
// Streams via the AI SDK; the client uses useChat() to consume.

import { streamText } from 'ai';
import { z } from 'zod';

import { locationForId } from '@/lib/laHistory/gamification';
import { REPLY_TOKENS, TUTOR_MODEL, logAiError } from '@/lib/laHistory/llm';
import { buildLocationTutorPrompt } from '@/lib/laHistory/prompts';
import { ChatMessages, MAX_BYTES } from '@/lib/laHistory/requests';
import { rateLimit } from '@/lib/server/rateLimit';
import { readJson } from '@/lib/server/request';

export const maxDuration = 60;

const BodySchema = z.object({
  locationId: z.number().int().positive(),
  messages: ChatMessages,
});

export async function POST(req: Request) {
  const body = await readJson(req, MAX_BYTES.chat);
  if (!body.ok) return body.response;
  const parsed = BodySchema.safeParse(body.data);
  if (!parsed.success) return new Response('Invalid request body', { status: 400 });

  const location = locationForId(parsed.data.locationId);
  if (!location) {
    return new Response('Unknown location', { status: 404 });
  }

  const limited = rateLimit(req, 'chat');
  if (limited) return limited;

  const result = streamText({
    model: TUTOR_MODEL,
    system: buildLocationTutorPrompt(location),
    messages: parsed.data.messages,
    maxOutputTokens: REPLY_TOKENS,
    onError: ({ error }) => logAiError('tutor', error),
  });

  return result.toUIMessageStreamResponse();
}
