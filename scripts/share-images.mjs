/**
 * Takes the picture people see when a case study is shared on LinkedIn, X or in a
 * message: the page's own artwork, reframed to 1200 × 630.
 *
 *   bun run dev                              (in another terminal)
 *   node scripts/share-images.mjs            all five
 *   node scripts/share-images.mjs la-history just one
 *
 * Run it again after changing how a case study opens. It writes
 * public/projects/<slug>/share.jpg, which lib/caseStudy.ts points to. SITE_URL
 * photographs another copy of the site, and CHROME_PATH another Chrome.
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

async function photograph(address, slug, { width, css }) {
  const send = await openTab(address);
  const run = async (expression) => {
    const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (exceptionDetails) throw new Error(`${slug}: ${exceptionDetails.exception?.description ?? exceptionDetails.text}`);
    return result.value;
  };

  const height = Math.round((width * SIZE.height) / SIZE.width);
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: false });
  // With reduced motion every page is finished from the start.
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await send('Page.enable');
  const { errorText } = await send('Page.navigate', { url: `${SITE}/work/${slug}` });
  if (errorText) throw new Error(`${SITE} didn't answer (${errorText}). Is the site running?`);
  while (!(await run(`location.href !== 'about:blank' && document.readyState === 'complete'`))) await sleep(200);

  // In <body>, after the page's own styles.
  await run(`(() => {
    const style = document.createElement('style');
    style.textContent = ${JSON.stringify(HIDE_SITE + css)};
    document.body.append(style);
    scrollTo(0, 0);
  })()`);
  await run('document.fonts.ready.then(() => undefined)');
  await sleep(2000);

  const { data } = await send('Page.captureScreenshot', { format: 'png' });
  const file = join('public', 'projects', slug, 'share.jpg');
  await sharp(Buffer.from(data, 'base64'))
    .resize(SIZE)
    .jpeg({ quality: 86, mozjpeg: true, chromaSubsampling: '4:4:4' })
    .toFile(file);
  console.log(`${file}  ${Math.round((await stat(file)).size / 1024)} KB`);
}

const wanted = process.argv.slice(2);
const unknown = wanted.filter((slug) => !(slug in FRAMES));
if (unknown.length > 0) throw new Error(`No frame for: ${unknown.join(', ')}`);

const chrome = await startChrome();
try {
  const slugs = wanted.length > 0 ? wanted : Object.keys(FRAMES);
  await Promise.all(slugs.map((slug) => photograph(chrome.address, slug, FRAMES[slug])));
} finally {
  await chrome.stop();
}
process.exit(0);
