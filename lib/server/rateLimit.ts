import 'server-only';

/**
 * How many requests a visitor may make before a route starts refusing them.
 *
 * The counts live in this server's memory, so each copy of the server that Vercel
 * runs counts separately and forgets when it stops. That is enough to stop one
 * script from running up the bill by itself. The Vercel firewall rule on /api and
 * the AI Gateway budget are what hold when there are many servers or many visitors.
 */
type Limit = { max: number; minutes: number; everyone?: true };
const LIMITS = {
  chat: { max: 20, minutes: 10 },
  hint: { max: 20, minutes: 10 },
  insight: { max: 10, minutes: 10 },
  evaluate: { max: 6, minutes: 10 },
  contact: { max: 5, minutes: 10 },
  /** All visitors together, well under the 100 emails a day Resend's free plan sends. */
  contactTotal: { max: 40, minutes: 24 * 60, everyone: true },
} satisfies Record<string, Limit>;

/** Stops the list of visitors from growing without end. */
const MAX_TRACKED = 10_000;

type Count = { used: number; resetAt: number };

// On globalThis because the routes are bundled separately and share these counts.
const shared = globalThis as typeof globalThis & { rateLimitCounts?: Map<string, Count> };
const counts = (shared.rateLimitCounts ??= new Map<string, Count>());

/** Counts this request. Gives back the refusal when it is over the limit. */
export function rateLimit(req: Request, name: keyof typeof LIMITS): Response | null {
  const { max, minutes, everyone }: Limit = LIMITS[name];
  const now = Date.now();
  const key = everyone ? name : `${name} ${visitorOf(req)}`;
  let count = counts.get(key);

  if (!count || count.resetAt <= now) {
    makeRoom(now);
    count = { used: 0, resetAt: now + minutes * 60_000 };
    counts.set(key, count);
  }

  count.used += 1;
  if (count.used <= max) return null;

  const seconds = Math.ceil((count.resetAt - now) / 1000);
  const wait = Math.ceil(seconds / 60);
  return Response.json(
    {
      error: 'rate_limited',
      message: `Too many requests. Try again in ${wait} ${wait === 1 ? 'minute' : 'minutes'}.`,
    },
    { status: 429, headers: { 'Retry-After': String(seconds) } },
  );
}

/** When the list is full, drops the finished counts, or else the visitor who came first. */
function makeRoom(now: number) {
  if (counts.size < MAX_TRACKED) return;
  for (const [key, count] of counts) if (count.resetAt <= now) counts.delete(key);
  if (counts.size < MAX_TRACKED) return;
  for (const key of counts.keys()) {
    if (key.includes(' ')) return void counts.delete(key);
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
