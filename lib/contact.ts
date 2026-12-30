/**
 * Shared contract between the Contact form (`components/sections/Contact.tsx`)
 * and its route handler (`app/api/contact/route.ts`). Kept in plain TS — no
 * zod — so the client form can import the limits without pulling a validator
 * into its bundle. (Route files may only export route fields, so these can't
 * live in route.ts itself.)
 */

/** Max characters per field. The form mirrors these as `maxLength`; the route
 *  enforces them server-side. */
export const CONTACT_LIMITS = {
  name: 100,
  email: 254, // RFC 5321 practical max
  subject: 150,
  msg: 5000,
} as const;

/** Name of the hidden honeypot input. Real visitors never see or tab into it;
 *  bots that fill every field get a silent fake-success from the route. */
export const CONTACT_HONEYPOT = 'website';

export const CONTACT_ENDPOINT = '/api/contact';

/** Largest request the route reads: every field full, in any alphabet, fits twice over. */
export const CONTACT_MAX_BYTES = 32 * 1024;
