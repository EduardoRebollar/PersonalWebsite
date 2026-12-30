// What the game may send to its AI routes. The browser keeps to these numbers and
// the routes refuse anything over them (lib/laHistory/requests.ts).

import type { UIMessage } from 'ai';

export const CHAT_LIMITS = {
  /** Odd, so the part of a long chat that is sent starts with the student. */
  messages: 7,
  /** Characters in one message. */
  text: 2000,
} as const;

export const MAP_LIMITS = {
  nodes: 60,
  edges: 60,
  /** Characters in a node's or a connection's label. The form allows the same. */
  label: 120,
} as const;

/** The end of the chat as plain text: all the tutor reads, and all its routes accept. */
export function recentMessages(messages: UIMessage[]) {
  return messages
    .flatMap(({ role, parts }) => {
      const text = parts
        .map((part) => (part.type === 'text' ? part.text : ''))
        .join('')
        .trim()
        .slice(0, CHAT_LIMITS.text);
      return text ? [{ role, parts: [{ type: 'text' as const, text }] }] : [];
    })
    .slice(-CHAT_LIMITS.messages);
}
