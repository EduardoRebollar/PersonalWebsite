import 'server-only';

// What the AI routes accept. Anything these schemas don't name is refused or
// dropped, so nothing else a caller sends can reach the model.

import type { ModelMessage } from 'ai';
import { z } from 'zod';

import { CHAT_LIMITS, MAP_LIMITS } from '@/lib/laHistory/limits';
import { countEdges, countNodes } from '@/lib/laHistory/graphSummary';

/** Largest request body each kind of route reads. A map route also carries the chat. */
export const MAX_BYTES = {
  quiz: 1024,
  map: 128 * 1024,
} as const;

export const EraOrder = z.number().int().min(1).max(4);

/** Only the student's and the tutor's words: no system messages, files or tool calls. */
export const ChatMessages = z
  .array(
    z.object({
      role: z.enum(['user', 'assistant']),
      parts: z
        .array(
          z.object({
            type: z.literal('text'),
            text: z.string().trim().min(1).max(CHAT_LIMITS.text),
          }),
        )
        .length(1),
    }),
  )
  .min(1)
  .max(CHAT_LIMITS.messages)
  .refine((messages) => messages.at(-1)?.role === 'user')
  .transform((messages) =>
    messages.map(({ role, parts }): ModelMessage => ({ role, content: parts[0]?.text ?? '' })),
  );

const ElementId = z.string().max(64).regex(/^[\w-]+$/);

/** On one line, so a label can't pose as a new paragraph of the prompt it goes into. */
const Label = z
  .string()
  .max(MAP_LIMITS.label)
  .transform((label) => label.replace(/\s+/g, ' ').trim());

/** The words and connections of a map. Colors and positions are dropped. */
export const MapGraph = z
  .object({
    elements: z
      .array(
        z.object({
          group: z.enum(['nodes', 'edges']).optional(),
          data: z.object({
            id: ElementId.optional(),
            label: Label.optional(),
            source: ElementId.optional(),
            target: ElementId.optional(),
          }),
        }),
      )
      .max(MAP_LIMITS.nodes + MAP_LIMITS.edges),
  })
  .refine((graph) => countNodes(graph) <= MAP_LIMITS.nodes && countEdges(graph) <= MAP_LIMITS.edges);
