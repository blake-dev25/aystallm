import { existsSync, readdirSync, realpathSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import {
  buildModelPageUrl,
  CANDIDATE_MODELS,
  HUGGING_FACE_URL
} from '../src/lib/inference/candidate-models.ts';

const ROOT = resolve(import.meta.dir, '..');
const OUTPUTS = [
  resolve(ROOT, 'THIRD_PARTY_LICENSES'),
  resolve(ROOT, 'static/third-party-licenses.txt')
];
const WRITE_FLAG = '--write';
const args = process.argv.slice(2);
const WRITE = args.includes(WRITE_FLAG);

const SITE_NAME = 'Are You Smarter Than a Large Language Model?';
const SHIPPED_DEV_DEPENDENCIES = ['svelte', '@sveltejs/kit'];
const PACKAGES_NOT_SHIPPED = new Set(['sharp', 'onnxruntime-node', 'guid-typescript']);
const LICENSE_FILE = /^(licen[sc]e|copying)([-.].*)?$/i;
const NOTICE_FILE = /^notice([-.].*)?$/i;

// *** For dual/multi-licensed packages (SPDX "X OR Y"), the licensee picks which
// terms to comply with. We record our choice here so the attribution states a
// single, unambiguous license instead of the raw disjunction. Keyed by the
// exact SPDX string from package.json.
const LICENSE_ELECTIONS: Record<string, string> = {};

interface UpstreamSource {
  repository: string;
  buildCommitFile: string;
  licenseFile: string;
  thirdPartyNoticesFile: string | null;
}

const FILES_FROM_UPSTREAM: Record<string, UpstreamSource> = {
  'onnxruntime-common': {
    repository: 'microsoft/onnxruntime',
    buildCommitFile: '__commit.txt',
    licenseFile: 'LICENSE',
    thirdPartyNoticesFile: null
  },
  'onnxruntime-web': {
    repository: 'microsoft/onnxruntime',
    buildCommitFile: '__commit.txt',
    licenseFile: 'LICENSE',
    thirdPartyNoticesFile: 'ThirdPartyNotices.txt'
  }
};

const GIT_COMMIT_SHA = /^[0-9a-f]{40}$/;

interface PkgJson {
  name?: string;
  version?: string;
  license?: unknown;
  licenses?: unknown;
  author?: string | { name?: string };
  dependencies?: Record<string, string>;
  optionalDependencies?: Record<string, string>;
}

interface Attribution {
  name: string;
  version: string | null;
  license: string;
  copyright: string;
  licenseText: string;
  notice: string | null;
  thirdPartyNotices: string | null;
}

interface UpstreamFiles {
  licenseText: string;
  thirdPartyNotices: string | null;
}

// *** Canonical SPDX license bodies, substituted when a package declares a
// license in package.json but ships no LICENSE file in its npm tarball. The
// package's copyright line is preserved in its attribution block above the
// texts.
const KNOWN_LICENSE_TEXTS: Record<string, string> = {
  MIT: [
    'MIT License',
    '',
    'Permission is hereby granted, free of charge, to any person obtaining a copy',
    'of this software and associated documentation files (the "Software"), to deal',
    'in the Software without restriction, including without limitation the rights',
    'to use, copy, modify, merge, publish, distribute, sublicense, and/or sell',
    'copies of the Software, and to permit persons to whom the Software is',
    'furnished to do so, subject to the following conditions:',
    '',
    'The above copyright notice and this permission notice shall be included in',
    'all copies or substantial portions of the Software.',
    '',
    'THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR',
    'IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,',
    'FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE',
    'AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER',
    'LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,',
    'OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE',
    'SOFTWARE.'
  ].join('\n')
};

// *** Attributions for third-party works vendored directly into the source
// (not installed via npm), so the node_modules walk can't discover them.
const VENDORED_ATTRIBUTIONS: Attribution[] = [
  {
    name: 'Teak Veneer (desk texture)',
    version: null,
    license: 'CC0-1.0',
    copyright:
      'Created by Jenelle van Heerden for Poly Haven (https://polyhaven.com/a/teak_veneer)',
    licenseText: [
      'CC0 1.0 Universal (CC0 1.0) Public Domain Dedication',
      '',
      'https://creativecommons.org/publicdomain/zero/1.0/'
    ].join('\n'),
    notice: null,
    thirdPartyNotices: null
  }
];

function assertKnownFlags(): void {
  const unknown = args.filter((arg) => arg !== WRITE_FLAG);
  if (unknown.length > 0) {
    throw new Error(`Unknown arguments: ${unknown.join(', ')}. Supported: ${WRITE_FLAG}`);
  }
}

async function readJson<T>(path: string): Promise<T | null> {
  const file = Bun.file(path);
  if (!(await file.exists())) return null;
  return JSON.parse(await file.text()) as T;
}

function normalizeText(text: string): string {
  return text.replace(/\r\n/g, '\n').trim();
}

async function readText(path: string): Promise<string> {
  return normalizeText(await Bun.file(path).text());
}

async function readBuildCommit(name: string, dir: string, source: UpstreamSource): Promise<string> {
  const path = resolve(dir, source.buildCommitFile);
  if (!existsSync(path)) {
    throw new Error(
      `Package "${name}" has no ${source.buildCommitFile}, so its upstream files can't be matched to the commit it was built from.`
    );
  }
  const commit = await readText(path);
  if (!GIT_COMMIT_SHA.test(commit)) {
    throw new Error(`${path} should hold a 40-character commit hash, but holds "${commit}".`);
  }
  return commit;
}

async function fetchText(url: string): Promise<string> {
  const response = await fetch(url).catch((cause: unknown) => {
    throw new Error(`Could not reach ${url}.`, { cause });
  });
  if (!response.ok) {
    throw new Error(`Fetching ${url} failed with HTTP ${response.status}.`);
  }
  const text = normalizeText(await response.text());
  if (!text) throw new Error(`${url} is empty.`);
  return text;
}

async function collectModelAttributions(): Promise<Attribution[]> {
  const licenseText = await fetchText('https://www.apache.org/licenses/LICENSE-2.0.txt');
  return Promise.all(
    CANDIDATE_MODELS.map(async (model) => {
      const { huggingFaceRepository, revision } = model;
      const metadataUrl = `${HUGGING_FACE_URL}api/models/${huggingFaceRepository}/revision/${revision}`;
      const { cardData }: { cardData?: { license?: unknown; base_model?: unknown } } = JSON.parse(
        await fetchText(metadataUrl)
      );
      const source = cardData?.base_model;
      const sources = Array.isArray(source) ? source : [source];
      if (
        cardData?.license !== 'apache-2.0' ||
        !sources.length ||
        !sources.every((id) => typeof id === 'string' && id.length > 0)
      ) {
        throw new Error(`Review the model license and source declared at ${metadataUrl}.`);
      }
      return {
        name: `${model.displayName} (4-bit ONNX)`,
        version: revision,
        license: 'Apache-2.0',
        copyright: [
          ...sources.map((id) => `Original model: ${HUGGING_FACE_URL}${id}`),
          `Quantized model: ${buildModelPageUrl(model)}/tree/${revision}`
        ].join('\n'),
        licenseText,
        notice: null,
        thirdPartyNotices: null
      };
    })
  );
}

async function fetchUpstreamFiles(name: string, dir: string): Promise<UpstreamFiles | null> {
  const source = FILES_FROM_UPSTREAM[name];
  if (!source) return null;
  const commit = await readBuildCommit(name, dir, source);
  const baseUrl = `https://raw.githubusercontent.com/${source.repository}/${commit}/`;
  const [licenseText, thirdPartyNotices] = await Promise.all([
    fetchText(baseUrl + source.licenseFile),
    source.thirdPartyNoticesFile ? fetchText(baseUrl + source.thirdPartyNoticesFile) : null
  ]);
  return { licenseText, thirdPartyNotices };
}

function findInstalledDir(name: string, fromDir: string): string | null {
  let dir = fromDir;
  for (;;) {
    const candidate = resolve(dir, 'node_modules', name);
    if (existsSync(resolve(candidate, 'package.json'))) {
      return realpathSync(candidate);
    }
    const parent = dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

async function collectPackageDirs(): Promise<string[]> {
  const root = await readJson<PkgJson>(resolve(ROOT, 'package.json'));
  if (!root) throw new Error(`No package.json in ${ROOT}`);
  const seen = new Set<string>();
  const queue: string[] = [];

  const enqueue = (dep: string, fromDir: string, requiredBy: string, optional: boolean) => {
    if (PACKAGES_NOT_SHIPPED.has(dep)) return;
    const depDir = findInstalledDir(dep, fromDir);
    if (!depDir) {
      if (optional) return;
      throw new Error(
        `Package "${dep}" (required by ${requiredBy}) not found in node_modules - run bun install first.`
      );
    }
    if (seen.has(depDir)) return;
    seen.add(depDir);
    queue.push(depDir);
  };

  const enqueueDependencies = (json: PkgJson, fromDir: string) => {
    const requiredBy = json.name ?? fromDir;
    for (const dep of Object.keys(json.dependencies ?? {})) {
      enqueue(dep, fromDir, requiredBy, dep in (json.optionalDependencies ?? {}));
    }
    for (const dep of Object.keys(json.optionalDependencies ?? {})) {
      enqueue(dep, fromDir, requiredBy, true);
    }
  };

  enqueueDependencies(root, ROOT);
  for (const dep of SHIPPED_DEV_DEPENDENCIES) {
    enqueue(dep, ROOT, 'SHIPPED_DEV_DEPENDENCIES', false);
  }
  for (let dir = queue.pop(); dir !== undefined; dir = queue.pop()) {
    const json = await readJson<PkgJson>(resolve(dir, 'package.json'));
    if (!json?.name) throw new Error(`No package name in ${dir}`);
    enqueueDependencies(json, dir);
  }
  return [...seen];
}

async function readMatchingFiles(dir: string, pattern: RegExp): Promise<string | null> {
  const names = readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && pattern.test(entry.name))
    .map((entry) => entry.name)
    .sort();
  const texts: string[] = [];
  for (const name of names) {
    const text = await readText(resolve(dir, name));
    if (text) texts.push(names.length > 1 ? `[${name}]\n\n${text}` : text);
  }
  return texts.length > 0 ? texts.join('\n\n') : null;
}

function declaredLicense(json: PkgJson): string | null {
  const typeOf = (value: unknown): string | null => {
    if (typeof value === 'string') return value;
    if (value && typeof value === 'object' && 'type' in value) {
      return typeof value.type === 'string' ? value.type : null;
    }
    return null;
  };
  const single = typeOf(json.license);
  if (single) return single;
  if (!Array.isArray(json.licenses)) return null;
  const types = json.licenses.flatMap((entry) => typeOf(entry) ?? []);
  if (types.length === 0) return null;
  return types.length === 1 ? types[0] : `(${types.join(' OR ')})`;
}

function authorName(author: PkgJson['author']): string | undefined {
  if (!author) return undefined;
  return typeof author === 'string' ? author : author.name;
}

function deriveCopyright(licenseText: string | null, author?: string): string {
  if (licenseText) {
    const line = licenseText
      .split('\n')
      .map((l) => l.trim())
      .find((l) => /^copyright\s+(\(c\)|©|\d)/i.test(l));
    if (line) return line.replace(/\.$/, '');
  }
  if (author) return `Copyright ${author}`;
  return 'Copyright held by the package author(s).';
}

async function buildAttribution(dir: string): Promise<Attribution> {
  const json = (await readJson<PkgJson>(resolve(dir, 'package.json')))!;
  const name = json.name!;
  const upstream = await fetchUpstreamFiles(name, dir);
  const licenseText = upstream?.licenseText ?? (await readMatchingFiles(dir, LICENSE_FILE));
  const declared = declaredLicense(json);
  if (!declared) {
    throw new Error(`Package "${name}" declares no license in its package.json.`);
  }
  const license = LICENSE_ELECTIONS[declared] ?? declared;
  if (/\sOR\s/.test(license)) {
    throw new Error(
      `Package "${name}" is offered under "${declared}" - record the license we rely on in LICENSE_ELECTIONS.`
    );
  }
  const resolvedText = licenseText ?? KNOWN_LICENSE_TEXTS[license];
  if (!resolvedText) {
    throw new Error(
      `Package "${name}" ships no LICENSE file and declares "${declared}", which has no entry in KNOWN_LICENSE_TEXTS.`
    );
  }
  return {
    name,
    version: json.version ?? null,
    license,
    copyright: deriveCopyright(licenseText, authorName(json.author)),
    licenseText: resolvedText,
    notice: await readMatchingFiles(dir, NOTICE_FILE),
    thirdPartyNotices: upstream?.thirdPartyNotices ?? null
  };
}

function mergeVersions(attributions: Attribution[]): Attribution[] {
  const byName = new Map<string, Map<string, Attribution>>();
  for (const a of attributions) {
    const terms = JSON.stringify([
      a.license,
      a.copyright,
      a.licenseText,
      a.notice,
      a.thirdPartyNotices
    ]);
    const distinct = byName.get(a.name) ?? new Map<string, Attribution>();
    if (!distinct.has(terms)) distinct.set(terms, a);
    byName.set(a.name, distinct);
  }
  return [...byName.values()].flatMap((distinct) =>
    distinct.size === 1
      ? [...distinct.values()]
      : [...distinct.values()].map((a) => ({ ...a, name: `${a.name} ${a.version}` }))
  );
}

function render(attributions: Attribution[]): string {
  const title = `${SITE_NAME} Third-Party Licenses`;
  const lines: string[] = [];
  lines.push(title);
  lines.push('='.repeat(title.length));
  lines.push('');
  lines.push('This site is built from the following third-party works: its runtime');
  lines.push('dependencies, their dependencies, its artwork, and the models downloaded');
  lines.push('by your browser. Each entry identifies the work, its attribution, and its license.');
  lines.push('The full text of each distinct license, followed by additional notices, is at');
  lines.push('the bottom.');
  lines.push('');
  lines.push('This file is generated by scripts/gen-third-party-licenses.ts - do not');
  lines.push('edit by hand.');
  lines.push('');

  for (const a of attributions) {
    lines.push('');
    lines.push(a.name);
    lines.push('-'.repeat(a.name.length));
    lines.push(a.copyright);
    lines.push(`Licensed under: ${a.license}`);
    if (a.notice) {
      lines.push('');
      lines.push('NOTICE:');
      lines.push(a.notice);
    }
  }

  const byLicense = new Map<string, Attribution[]>();
  for (const a of attributions) {
    const arr = byLicense.get(a.licenseText) ?? [];
    arr.push(a);
    byLicense.set(a.licenseText, arr);
  }

  for (const [text, pkgs] of byLicense) {
    pushSection(lines, `License text for: ${pkgs.map((p) => p.name).join(', ')}`, text);
  }

  for (const a of attributions) {
    if (a.thirdPartyNotices) {
      pushSection(lines, `Third-party notices for: ${a.name}`, a.thirdPartyNotices);
    }
  }

  return lines.join('\n') + '\n';
}

function pushSection(lines: string[], heading: string, text: string): void {
  lines.push('');
  lines.push('');
  lines.push('='.repeat(70));
  lines.push(heading);
  lines.push('='.repeat(70));
  lines.push('');
  lines.push(text);
}

async function main(): Promise<void> {
  assertKnownFlags();
  const dirs = await collectPackageDirs();
  const packages = await Promise.all(dirs.map(buildAttribution));
  const models = await collectModelAttributions();
  const attributions = [...mergeVersions(packages), ...VENDORED_ATTRIBUTIONS, ...models].sort(
    (a, b) => a.name.localeCompare(b.name)
  );

  console.log(`Resolved ${attributions.length} attributions:`);
  for (const a of attributions) {
    console.log(`  ${a.name} - ${a.license}`);
  }

  const content = render(attributions);
  if (WRITE) {
    for (const out of OUTPUTS) {
      const bytes = await Bun.write(out, content);
      console.log(`Wrote ${bytes} bytes to ${out}`);
    }
  } else {
    console.log(`\n(dry run - pass ${WRITE_FLAG} to update the license files)`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
