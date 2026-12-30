// Contact form → email, via Resend's REST API (plain fetch, no SDK dependency).
//
// Resend's free plan without a verified domain sends from the shared
// `onboarding@resend.dev` address and can only deliver to the Resend account's
// own email — which is exactly a contact form's job: every message goes to me.
// The visitor's address rides along as `reply_to`, so hitting Reply answers them.
//
// Needs RESEND_API_KEY (see .env.example). Without it the route returns 503 and
// the form falls back to offering a pre-filled mailto draft.

import { z } from 'zod';

import { site } from '@/content/data/site';
import { CONTACT_HONEYPOT, CONTACT_LIMITS as L, CONTACT_MAX_BYTES } from '@/lib/contact';
import { rateLimit } from '@/lib/server/rateLimit';
import { readJson } from '@/lib/server/request';

const RESEND_ENDPOINT = 'https://api.resend.com/emails';
const FROM = 'Portfolio Contact <onboarding@resend.dev>';

const BodySchema = z.object({
  name: z.string().trim().min(1).max(L.name),
  email: z.string().trim().max(L.email).pipe(z.email()),
  subject: z.string().trim().max(L.subject).default(''),
  msg: z.string().trim().min(1).max(L.msg),
  [CONTACT_HONEYPOT]: z.string().optional(),
});

/** Inputs can't hold newlines, but a hand-crafted POST can — keep the subject
 *  a single line. */
const oneLine = (s: string) => s.replace(/[\r\n]+/g, ' ');

export async function POST(req: Request) {
  const json = await readJson(req, CONTACT_MAX_BYTES);
  if (!json.ok) return json.response;
  const parsed = BodySchema.safeParse(json.data);
  if (!parsed.success) return Response.json({ error: 'invalid' }, { status: 400 });
  const body = parsed.data;

  // Honeypot tripped: pretend it worked so the bot doesn't retry, send nothing.
  if (body[CONTACT_HONEYPOT]) {
    return Response.json({ ok: true });
  }

  // Over either limit, the form offers its pre-filled email draft instead.
  const limited = rateLimit(req, 'contact') ?? rateLimit(req, 'contactTotal');
  if (limited) return limited;

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.error('[contact] RESEND_API_KEY is not set — cannot send.');
    return Response.json({ error: 'not-configured' }, { status: 503 });
  }

  const subject = oneLine(`[Portfolio] ${body.subject || `Message from ${body.name}`}`);
  const text = `${body.msg}\n\n— ${body.name} <${body.email}>\nSent from the contact form on ${site.url}`;

  try {
    const res = await fetch(RESEND_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: FROM,
        to: [site.email.primary],
        reply_to: body.email,
        subject,
        text,
      }),
      signal: AbortSignal.timeout(10_000),
    });

    if (!res.ok) {
      const detail = (await res.text()).slice(0, 500);
      console.error(`[contact] Resend rejected the send (${res.status}): ${detail}`);
      return Response.json({ error: 'send-failed' }, { status: 502 });
    }
  } catch (err) {
    console.error('[contact] Resend request failed:', err);
    return Response.json({ error: 'send-failed' }, { status: 502 });
  }

  return Response.json({ ok: true });
}
