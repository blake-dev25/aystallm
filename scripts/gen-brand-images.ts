import { existsSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = resolve(import.meta.dir, '..');
const STATIC_DIR = resolve(ROOT, 'static');
const WORK_DIR = resolve(ROOT, '.tmp/brand-images');
const CHROME_PROFILE_DIR = resolve(WORK_DIR, 'chrome-profile');
const FAVICON_SVG_PATH = resolve(STATIC_DIR, 'favicon.svg');

const CHROME_PATH_CANDIDATES = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium'
];

const PAPER_COLOR = '#fdfdf8';
const PAPER_RULE_COLOR = '#c9dcf2';
const PAPER_MARGIN_COLOR = '#eaa0a0';
const RED_PEN_COLOR = '#c8102e';

const SOCIAL_CARD_TITLE_LINES = ['Are You Smarter', 'Than a Large', 'Language Model?'];

type Screenshot = {
  name: string;
  html: string;
  width: number;
  height: number;
};

function fontFileUrl(packageName: string, fileName: string): string {
  return pathToFileURL(resolve(ROOT, 'node_modules/@fontsource', packageName, 'files', fileName))
    .href;
}

function socialCardHtml(): string {
  const ruleSpacing = 84;
  return `<!doctype html>
<html>
  <head>
    <style>
      @font-face {
        font-family: 'Caveat';
        src: url('${fontFileUrl('caveat', 'caveat-latin-400-normal.woff2')}') format('woff2');
      }
      html, body {
        margin: 0;
        width: 1200px;
        height: 630px;
        overflow: hidden;
      }
      body {
        box-sizing: border-box;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding: 0;
        background-color: ${PAPER_COLOR};
        background-image:
          linear-gradient(to right, transparent 109px, ${PAPER_MARGIN_COLOR} 109px, ${PAPER_MARGIN_COLOR} 112px, transparent 112px),
          linear-gradient(to bottom, ${PAPER_RULE_COLOR} 2px, transparent 2px);
        background-size: 100% 100%, 100% ${ruleSpacing}px;
        background-position: 0 0, 0 12px;
      }
      h1 {
        margin: 0;
        font-family: 'Caveat';
        font-size: 150px;
        white-space: nowrap;
        font-weight: 400;
        line-height: ${ruleSpacing * 2}px;
        text-align: center;
        color: ${RED_PEN_COLOR};
        transform: translate(-16px, -12px);
      }
    </style>
  </head>
  <body>
    <h1>${SOCIAL_CARD_TITLE_LINES.join('<br />')}</h1>
  </body>
</html>`;
}

function iconHtml(faviconSvg: string, size: number, background: string): string {
  return `<!doctype html>
<html>
  <head>
    <style>
      html, body {
        margin: 0;
        width: ${size}px;
        height: ${size}px;
        overflow: hidden;
        background: ${background};
      }
      svg {
        display: block;
        width: ${size}px;
        height: ${size}px;
      }
    </style>
  </head>
  <body>${faviconSvg}</body>
</html>`;
}

function findChrome(): string {
  const chromePath = CHROME_PATH_CANDIDATES.find(
    (candidate): candidate is string => candidate !== undefined && existsSync(candidate)
  );
  if (!chromePath) {
    throw new Error('Chrome was not found. Set CHROME_PATH to a Chrome or Chromium executable.');
  }
  return chromePath;
}

async function takeScreenshot(chromePath: string, screenshot: Screenshot): Promise<string> {
  const htmlPath = resolve(WORK_DIR, `${screenshot.name}.html`);
  const pngPath = resolve(WORK_DIR, `${screenshot.name}.png`);
  await Bun.write(htmlPath, screenshot.html);
  const chrome = Bun.spawn(
    [
      chromePath,
      '--headless',
      '--disable-gpu',
      '--hide-scrollbars',
      '--force-device-scale-factor=1',
      '--default-background-color=00000000',
      '--virtual-time-budget=5000',
      `--user-data-dir=${CHROME_PROFILE_DIR}`,
      `--window-size=${screenshot.width},${screenshot.height}`,
      `--screenshot=${pngPath}`,
      pathToFileURL(htmlPath).href
    ],
    { stdout: 'ignore', stderr: 'pipe' }
  );
  if ((await chrome.exited) !== 0) {
    const chromeErrors = await new Response(chrome.stderr).text();
    throw new Error(`Chrome failed on ${screenshot.name}: ${chromeErrors}`);
  }
  return pngPath;
}

function buildIco(pngImages: { size: number; bytes: Uint8Array }[]): Uint8Array {
  const headerBytes = 6;
  const entryBytes = 16;
  const directoryBytes = headerBytes + entryBytes * pngImages.length;
  const totalBytes = directoryBytes + pngImages.reduce((sum, image) => sum + image.bytes.length, 0);
  const ico = new Uint8Array(totalBytes);
  const view = new DataView(ico.buffer);
  view.setUint16(2, 1, true);
  view.setUint16(4, pngImages.length, true);
  let imageOffset = directoryBytes;
  pngImages.forEach((image, index) => {
    const entryOffset = headerBytes + entryBytes * index;
    view.setUint8(entryOffset, image.size);
    view.setUint8(entryOffset + 1, image.size);
    view.setUint16(entryOffset + 4, 1, true);
    view.setUint16(entryOffset + 6, 32, true);
    view.setUint32(entryOffset + 8, image.bytes.length, true);
    view.setUint32(entryOffset + 12, imageOffset, true);
    ico.set(image.bytes, imageOffset);
    imageOffset += image.bytes.length;
  });
  return ico;
}

async function copyToStatic(pngPath: string, outputName: string): Promise<void> {
  const bytes = await Bun.write(resolve(STATIC_DIR, outputName), Bun.file(pngPath));
  console.log(`Wrote ${bytes} bytes to static/${outputName}`);
}

async function main(): Promise<void> {
  mkdirSync(WORK_DIR, { recursive: true });
  const chromePath = findChrome();
  const faviconSvg = await Bun.file(FAVICON_SVG_PATH).text();

  const socialCard = await takeScreenshot(chromePath, {
    name: 'social-card',
    html: socialCardHtml(),
    width: 1200,
    height: 630
  });
  await copyToStatic(socialCard, 'social-card.png');

  const transparentIcons = [
    { size: 192, outputName: 'icon-192.png' },
    { size: 512, outputName: 'icon-512.png' }
  ];
  for (const { size, outputName } of transparentIcons) {
    const icon = await takeScreenshot(chromePath, {
      name: `icon-${size}`,
      html: iconHtml(faviconSvg, size, 'transparent'),
      width: size,
      height: size
    });
    await copyToStatic(icon, outputName);
  }

  const appleTouchIcon = await takeScreenshot(chromePath, {
    name: 'apple-touch-icon',
    html: iconHtml(faviconSvg, 180, PAPER_COLOR),
    width: 180,
    height: 180
  });
  await copyToStatic(appleTouchIcon, 'apple-touch-icon.png');

  const icoImages = [];
  for (const size of [16, 32, 48]) {
    const icon = await takeScreenshot(chromePath, {
      name: `favicon-${size}`,
      html: iconHtml(faviconSvg, size, 'transparent'),
      width: size,
      height: size
    });
    icoImages.push({ size, bytes: await Bun.file(icon).bytes() });
  }
  const icoBytes = await Bun.write(resolve(STATIC_DIR, 'favicon.ico'), buildIco(icoImages));
  console.log(`Wrote ${icoBytes} bytes to static/favicon.ico`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
