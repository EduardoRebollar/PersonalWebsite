import 'server-only';

/**
 * Reads the JSON a page of this site posted to one of its API routes, or gives
 * back the response that refuses it.
 *
 * It turns away requests sent from another website (a page elsewhere could
 * otherwise make its visitors' browsers use these routes), bodies that aren't
 * JSON, and bodies over `maxBytes`, which it stops reading at the limit.
 */
type JsonRequest = { ok: true; data: unknown } | { ok: false; response: Response };

export async function readJson(req: Request, maxBytes: number): Promise<JsonRequest> {
  if (!isFromThisSite(req)) return refuse('cross_site', 403);

  const type = req.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase();
  if (type !== 'application/json') return refuse('not_json', 415);

  try {
    const text = await readUpTo(req, maxBytes);
    if (text === null) return refuse('too_large', 413);
    return { ok: true, data: JSON.parse(text) };
  } catch {
    return refuse('invalid', 400);
  }
}

function refuse(error: string, status: number): JsonRequest {
  return { ok: false, response: Response.json({ error }, { status }) };
}

/**
 * Browsers send at least one of these headers with every POST, and a page can't
 * change them. A request with neither comes from a script, which could fake them
 * anyway: the rate limit is what holds those back.
 */
function isFromThisSite(req: Request): boolean {
  const site = req.headers.get('sec-fetch-site');
  if (site) return site === 'same-origin';

  const origin = req.headers.get('origin');
  if (!origin) return true;
  return URL.canParse(origin) && new URL(origin).host === req.headers.get('host');
}

/** The body as text, or null once it passes `maxBytes`. */
async function readUpTo(req: Request, maxBytes: number): Promise<string | null> {
  if (Number(req.headers.get('content-length')) > maxBytes) return null;
  if (!req.body) return '';

  const reader = req.body.getReader();
  const decoder = new TextDecoder();
  let text = '';
  let bytes = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return text + decoder.decode();
    bytes += value.byteLength;
    if (bytes > maxBytes) {
      await reader.cancel();
      return null;
    }
    text += decoder.decode(value, { stream: true });
  }
}
