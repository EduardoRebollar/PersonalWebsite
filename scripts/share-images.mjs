/**
 * Takes the picture people see when the homepage or a case study is shared on
 * LinkedIn, X or in a message: the page's own artwork, reframed to 1200 × 630.
 *
 *   bun run dev                              (in another terminal)
 *   node scripts/share-images.mjs            the five case studies and the homepage
 *   node scripts/share-images.mjs la-history just that one, and the homepage
 *   node scripts/share-images.mjs home       just the homepage
 *
 * Run it again after changing how one of them opens. It writes
 * public/projects/<slug>/share.jpg, which lib/caseStudy.ts points to, and
 * public/og/home.jpg, which app/layout.tsx points to. The homepage's shows the other
 * five, so it is always taken again, after them. LinkedIn keeps the picture it already
 * has until the address changes, so add or raise the image's `?v=` in those files too.
 * SITE_URL photographs another copy of the site, and CHROME_PATH another Chrome.
 *
 * Needs Node 22 or later, for its built-in WebSocket.
 */

import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';

const SITE = process.env.SITE_URL ?? 'http://localhost:3000';
const CHROME = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const SIZE = { width: 1200, height: 630 };

/** Everything that belongs to the site around the page, and Next's own dev button. */
const HIDE_SITE = 'header.fixed, main ~ footer, nextjs-portal { display: none !important; }';

/**
 * How each page is framed. `width` is the window's: a wider one fits in more of the
 * page, and the picture is scaled back to 1200. `css` hides what's only useful on the
 * page itself (buttons, instructions) so the artwork moves up.
 */
const FRAMES = {
  'interactivity-and-interpretability': {
    width: 1200,
    css: `
      .bp-back, .bp-pause, .bp-sidemap { display: none !important; }
      .bp-cs { --above: 74px; }
      .bp-cs .bp-wall--title { aspect-ratio: 1280 / 590; }
      .bp-cs .bp-title { top: 9.6cqw; }
    `,
  },
  'la-history': {
    width: 1200,
    css: `
      .bs-cover-bg img { content: url('/la-history/img/griffith-first-frame-tablet.webp'); object-position: 50% 30%; }
      .bs-cover-media { display: none !important; }
      .lah-cs .bs-cover-titles { flex-direction: row; gap: 0.24em; margin-top: 250px; font-size: 190px; }
      .lah-cs .bs-cover-titles p { font-size: 190px; }
    `,
  },
  'bilstm-vs-ffnn': {
    width: 1200,
    css: `
      .bl-cs { padding-top: 12px !important; }
      .bl-title__lede { display: none !important; }
    `,
  },
  'reddit-sentiment': {
    width: 1500,
    css: `
      .rs-cs { padding-top: 0 !important; }
      .rs-cs .rs-top { margin-top: -44px; }
      .rs-lede, .rs-views, .rs-how { display: none !important; }
    `,
  },
  'econometrics-final': {
    width: 1320,
    css: `
      .ew-rail, .ew-lead-live, .ew-cs .bs-links-row { display: none !important; }
      .ew-cs .ew-bsheet { margin-top: -64px; }
    `,
  },
};

/**
 * The homepage's picture: the name and tagline over a fan of the case studies' pictures.
 * A link to a section skips the intro. `ready` is true once the hero has faded in.
 */
const HOME = {
  path: '/#hero',
  file: join('public', 'og', 'home.jpg'),
  width: 1200,
  ready: `Number(getComputedStyle(document.querySelector('#hero-heading + p > :last-child') ?? document.body).opacity) > 0.99`,
  css: `
    #hero { height: 630px; min-height: 0; align-items: flex-start; background: #000 url(/stars.svg) 0 0 / 620px 540px; }
    #hero > :not(:has(#hero-heading), .share-fan), #hero :has(+ #hero-heading), #hero-heading ~ p ~ * { display: none !important; }
    #hero > :has(#hero-heading) { max-width: none; padding: 44px 0 0; gap: 20px; }
    #hero-heading { flex-direction: row; gap: 0.26em; font-size: 128px; white-space: nowrap; }
    #hero-heading + p { margin: 0; font-size: 32px; }
    /* Without this, stars land in the words like stray periods. */
    #hero-heading, #hero-heading + p { background: #000; }
    .share-fan img { position: absolute; top: 290px; left: 50%; width: 470px; height: 247px; border: 2px solid rgb(255 255 255 / 0.22); border-radius: 14px; box-shadow: 0 18px 50px rgb(0 0 0 / 0.75); }
  `,
};

/**
 * The fan, back to front: how far each picture sits from the middle, and its tilt. BiLSTM
 * is high enough for Reddit to cover "garbage", one of the toxic comments' words.
 */
const FAN = [
  { slug: 'econometrics-final', x: -440, y: 24, tilt: -9 },
  { slug: 'bilstm-vs-ffnn', x: 440, y: 24, tilt: 9 },
  { slug: 'la-history', x: -250, y: 16, tilt: -5 },
  { slug: 'reddit-sentiment', x: 250, y: 16, tilt: 5 },
  { slug: 'interactivity-and-interpretability', x: 0, y: -4, tilt: 0 },
];

const shareImage = (slug) => join('public', 'projects', slug, 'share.jpg');

/** The fan's HTML. The pictures come from disk, because SITE_URL may still have old ones. */
async function fanOfCaseStudies() {
  const images = await Promise.all(
    FAN.map(async ({ slug, x, y, tilt }) => {
      const picture = await readFile(shareImage(slug), 'base64');
      return `<img alt="" src="data:image/jpeg;base64,${picture}" style="transform: translate(calc(-50% + ${x}px), ${y}px) rotate(${tilt}deg)">`;
    }),
  );
  return `<div class="share-fan">${images.join('')}</div>`;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Starts Chrome on a free port and returns the address of its debugger. */
async function startChrome() {
  const profile = await mkdtemp(join(tmpdir(), 'share-images-'));
  const chrome = spawn(
    CHROME,
    ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--hide-scrollbars', '--mute-audio', 'about:blank'],
    { stdio: 'ignore' },
  );
  let port;
  for (let tries = 0; !port; tries++) {
    if (tries === 75) throw new Error(`Chrome didn't start from ${CHROME}`);
    await sleep(200);
    port = await readFile(join(profile, 'DevToolsActivePort'), 'utf8').then((s) => s.split('\n')[0], () => undefined);
  }
  const stop = async () => {
    const gone = new Promise((resolve) => chrome.once('exit', resolve));
    chrome.kill();
    await gone;
    await rm(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  };
  return { address: `http://127.0.0.1:${port}`, stop };
}

/** Opens a tab and returns a function that sends it DevTools commands. */
async function openTab(address) {
  const { webSocketDebuggerUrl } = await fetch(`${address}/json/new?about:blank`, { method: 'PUT' }).then((r) => r.json());
  const socket = new WebSocket(webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.onopen = resolve;
    socket.onerror = reject;
  });
  const waiting = new Map();
  socket.onmessage = ({ data }) => {
    const { id, result, error } = JSON.parse(data);
    const reply = waiting.get(id);
    if (!reply) return;
    waiting.delete(id);
    if (error) reply.reject(new Error(error.message));
    else reply.resolve(result);
  };
  let sent = 0;
  return (method, params = {}) =>
    new Promise((resolve, reject) => {
      waiting.set(++sent, { resolve, reject });
      socket.send(JSON.stringify({ id: sent, method, params }));
    });
}

/** `html`, if there is any, goes at the end of the hero. */
async function photograph(address, { path, file, width, css, ready = 'true', html = '' }) {
  const send = await openTab(address);
  const run = async (expression) => {
    const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (exceptionDetails) throw new Error(`${path}: ${exceptionDetails.exception?.description ?? exceptionDetails.text}`);
    return result.value;
  };

  const height = Math.round((width * SIZE.height) / SIZE.width);
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: false });
  // With reduced motion every page is finished from the start.
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await send('Page.enable');
  const { errorText } = await send('Page.navigate', { url: `${SITE}${path}` });
  if (errorText) throw new Error(`${SITE} didn't answer (${errorText}). Is the site running?`);
  while (!(await run(`location.href !== 'about:blank' && document.readyState === 'complete' && ${ready}`))) await sleep(200);

  // In <body>, after the page's own styles.
  await run(`(() => {
    const style = document.createElement('style');
    style.textContent = ${JSON.stringify(HIDE_SITE + css)};
    document.body.append(style);
    document.querySelector('#hero')?.insertAdjacentHTML('beforeend', ${JSON.stringify(html)});
    scrollTo(0, 0);
  })()`);
  await run('document.fonts.ready.then(() => undefined)');
  await sleep(2000);

  const { data } = await send('Page.captureScreenshot', { format: 'png' });
  await sharp(Buffer.from(data, 'base64'))
    .resize(SIZE)
    .jpeg({ quality: 86, mozjpeg: true, chromaSubsampling: '4:4:4' })
    .toFile(file);
  console.log(`${file}  ${Math.round((await stat(file)).size / 1024)} KB`);
}

const wanted = process.argv.slice(2);
const unknown = wanted.filter((name) => name !== 'home' && !(name in FRAMES));
if (unknown.length > 0) throw new Error(`No frame for: ${unknown.join(', ')}`);

const chrome = await startChrome();
try {
  const slugs = wanted.length > 0 ? wanted.filter((name) => name !== 'home') : Object.keys(FRAMES);
  await Promise.all(
    slugs.map((slug) => photograph(chrome.address, { path: `/work/${slug}`, file: shareImage(slug), ...FRAMES[slug] })),
  );
  await photograph(chrome.address, { ...HOME, html: await fanOfCaseStudies() });
} finally {
  await chrome.stop();
}
process.exit(0);
