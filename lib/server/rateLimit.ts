import 'server-only';

/**
 * How many requests one visitor may make in ten minutes.
 *
 * The counts live in this server's memory, so each copy of the server that Vercel
 * runs counts separately and forgets when it stops. That is enough to stop one
 * script from running up the bill by itself. The Vercel firewall rule on /api and
 * the AI Gateway budget are what hold when there are many servers or many visitors.
 */
const WINDOW_MS = 10 * 60 * 1000;
const LIMITS = {
  /** The location tutor and the concept-map tutor together. */
  chat: 20,
  hint: 20,
  insight: 10,
  evaluate: 6,
} as const;

/** Stops the list of visitors from growing without end. */
const MAX_TRACKED = 10_000;

type Count = { used: number; resetAt: number };

// On globalThis because the routes are bundled separately and share these counts.
const shared = globalThis as typeof globalThis & { rateLimitCounts?: Map<string, Count> };
const counts = (shared.rateLimitCounts ??= new Map<string, Count>());

/** Counts this request. Gives back the refusal when the visitor is over the limit. */
export function rateLimit(req: Request, name: keyof typeof LIMITS): Response | null {
  const now = Date.now();
  const key = `${name} ${visitorOf(req)}`;
  let count = counts.get(key);

  if (!count || count.resetAt <= now) {
    makeRoom(now);
    count = { used: 0, resetAt: now + WINDOW_MS };
    counts.delete(key);
    counts.set(key, count);
  }

  count.used += 1;
  if (count.used <= LIMITS[name]) return null;

  const seconds = Math.ceil((count.resetAt - now) / 1000);
  const minutes = Math.ceil(seconds / 60);
  return Response.json(
    {
      error: 'rate_limited',
      message: `Too many requests. Try again in ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}.`,
    },
    { status: 429, headers: { 'Retry-After': String(seconds) } },
  );
}

/** Drops finished counts, and the oldest one if the list is still full. They are in order of age. */
function makeRoom(now: number) {
  for (const [key, count] of counts) {
    if (count.resetAt > now && counts.size < MAX_TRACKED) return;
    counts.delete(key);
  }
}

/** The visitor's address. Vercel sets this header itself, so a visitor can't make one up. */
function visitorOf(req: Request): string {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? '';
  const v4 = /(?:\d{1,3}\.){3}\d{1,3}$/.exec(ip)?.[0];
  if (v4) return v4;
  return ip.includes(':') ? ipv6Network(ip) : 'unknown';
}

/** The first half of an IPv6 address: one connection usually owns every address after it. */
function ipv6Network(ip: string): string {
  const [head = '', tail] = ip.split('::');
  const left = head.split(':').filter(Boolean);
  const right = tail?.split(':').filter(Boolean) ?? [];
  const zeros = tail === undefined ? 0 : Math.max(0, 8 - left.length - right.length);
  return [...left, ...Array<string>(zeros).fill('0'), ...right]
    .slice(0, 4)
    .map((group) => group.replace(/^0+(?=.)/, '').toLowerCase())
    .join(':');
}
