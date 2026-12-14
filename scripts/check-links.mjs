#!/usr/bin/env node
// Controleert alle interne links en ankers in site/, dat de vaste downloads er staan, en de OpenAPI-specificatie.
// Externe links worden overgeslagen.
// Gebruik: node scripts/check-links.mjs
import { readFile, readdir } from 'node:fs/promises';
import { existsSync, statSync } from 'node:fs';
import { join, dirname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = join(ROOT, 'site');
const BASE = process.env.DOCS_BASE ?? '/mini-engine-docs/';
const BUILD = await readFile(join(ROOT, 'build.mjs'), 'utf8');
const constant = (name) => BUILD.match(new RegExp(`^const ${name} = '([^']+)';$`, 'm'))[1];
const OPENAPI = constant('OPENAPI');
const DOWNLOADS = BUILD.match(/^const DOWNLOADS = \[([^\]]*)\];$/m)[1]
  .split(',')
  .map((item) => item.trim())
  .map((item) => (/^[A-Z_]+$/.test(item) ? constant(item) : item.replace(/^'|'$/g, '')));

if (!existsSync(SITE)) {
  console.error('site/ bestaat niet. Draai eerst: node build.mjs');
  process.exit(1);
}

async function walk(dir, extension = '.html') {
  const files = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(full, extension)));
    else if (entry.name.endsWith(extension)) files.push(full);
  }
  return files;
}

const pages = await walk(SITE);
const SITE_URL = BUILD.match(/^const SITE_URL = '([^']+)';$/m)[1];
const idCache = new Map();
async function idsOf(file) {
  if (!idCache.has(file)) {
    const html = await readFile(file, 'utf8');
    idCache.set(file, new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])));
  }
  return idCache.get(file);
}

const problems = [];
let checked = 0;

for (const file of DOWNLOADS) {
  if (!existsSync(join(SITE, file))) problems.push(`vaste download ontbreekt: ${file}`);
}

for (const page of pages) {
  const html = await readFile(page, 'utf8');
  const rel = relative(SITE, page).split(sep).join('/');
  for (const match of html.matchAll(/\s(?:href|src|srcset)="([^"]*)"/g)) {
    const raw = match[1].replace(/&amp;/g, '&');
    if (!raw || /^(https?:|mailto:|data:)/.test(raw)) continue;
    checked++;
    const [pathPart, hash] = raw.split('#');
    let target;
    if (!pathPart) target = page;
    else if (pathPart.startsWith('/')) {
      if (!pathPart.startsWith(BASE)) {
        problems.push(`${rel}: absolute link buiten BASE (${BASE}): ${raw}`);
        continue;
      }
      target = join(SITE, decodeURIComponent(pathPart.slice(BASE.length)));
    } else {
      target = resolve(dirname(page), decodeURIComponent(pathPart));
    }
    if (!target.startsWith(SITE)) {
      problems.push(`${rel}: link wijst buiten site/: ${raw}`);
      continue;
    }
    if (existsSync(target) && statSync(target).isDirectory()) target = join(target, 'index.html');
    if (!existsSync(target)) {
      problems.push(`${rel}: ontbrekend doel: ${raw}`);
      continue;
    }
    if (hash && target.endsWith('.html')) {
      const ids = await idsOf(target);
      if (!ids.has(decodeURIComponent(hash))) problems.push(`${rel}: onbekend anker #${hash} in ${raw}`);
    }
  }
}

// De Markdown voor agents linkt absoluut, naar SITE_URL: elk zo'n adres moet in site/ bestaan.
const agentFiles = [...(await walk(SITE, '.md')), join(SITE, 'llms.txt'), join(SITE, 'llms-full.txt')];
for (const file of agentFiles) {
  const rel = relative(SITE, file).split(sep).join('/');
  if (!existsSync(file)) {
    problems.push(`agentbestand ontbreekt: ${rel}`);
    continue;
  }
  const text = await readFile(file, 'utf8');
  // Een adres eindigt bij een haakje, spatie, anker, aanhalingsteken, backtick of `<` (zoals in `<pagina>.md`).
  for (const match of text.matchAll(new RegExp(`${SITE_URL.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^)\\s#<>"\\x60]*)`, 'g'))) {
    checked++;
    const target = join(SITE, decodeURIComponent(match[1]) || 'index.html');
    if (!existsSync(target)) problems.push(`${rel}: ontbrekend doel: ${match[0]}`);
  }
}

// De instructies voor agents in agent/ staan niet op de site maar op GitHub; de plakprompt op start-met-ai wijst naar
// hun vaste adres op main. Elk adres naar deze repository op GitHub, in de site en in die instructies, moet naar een
// bestand in de repository wijzen, en elk adres op de site in die instructies moet in site/ bestaan.
const REPO_URL = /https:\/\/(?:raw\.githubusercontent\.com\/Casb02\/mini-engine-docs\/main|github\.com\/Casb02\/mini-engine-docs\/blob\/main)\/([^)\s#<>"'\x60]+)/g;
const SITE_ADDRESS = new RegExp(`${SITE_URL.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^)\\s#<>"\\x60]*)`, 'g');
const instructions = existsSync(join(ROOT, 'agent')) ? await walk(join(ROOT, 'agent'), '.md') : [];
// In gewone zinnen staat er soms een leesteken achter een adres; dat hoort er niet bij.
const pathOf = (match) => decodeURIComponent(match[1].replace(/[.,;:!?]+$/, ''));
for (const file of [...pages, ...agentFiles.filter((path) => existsSync(path)), ...instructions]) {
  const rel = relative(ROOT, file).split(sep).join('/');
  const text = await readFile(file, 'utf8');
  for (const match of text.matchAll(REPO_URL)) {
    checked++;
    if (!existsSync(join(ROOT, pathOf(match)))) problems.push(`${rel}: ${match[0]} wijst naar een bestand dat niet in deze repository staat`);
  }
  if (!instructions.includes(file)) continue;
  for (const match of text.matchAll(SITE_ADDRESS)) {
    checked++;
    if (!existsSync(join(SITE, pathOf(match) || 'index.html'))) problems.push(`${rel}: ontbrekend doel: ${match[0]}`);
  }
}

// De OpenAPI-specificatie (OPENAPI in build.mjs; dat hij bestaat, staat al bij de downloads): geldige JSON, een
// OpenAPI 3-document met info en paden, unieke operationId's, elke $ref wijst ergens naar in het document, en
// elk adres op de site, zoals een docs-pagina of de pdf, bestaat, ankers inbegrepen.
let operations = 0;
if (existsSync(join(SITE, OPENAPI))) {
  const text = await readFile(join(SITE, OPENAPI), 'utf8');
  let spec;
  try {
    spec = JSON.parse(text);
  } catch (error) {
    problems.push(`${OPENAPI}: geen geldige JSON: ${error.message}`);
  }
  if (spec) {
    if (!/^3\.\d+\.\d+$/.test(String(spec.openapi))) problems.push(`${OPENAPI}: "openapi" is geen versie 3.x.y`);
    if (typeof spec.info?.title !== 'string' || typeof spec.info?.version !== 'string') problems.push(`${OPENAPI}: info.title of info.version ontbreekt`);
    if (!spec.paths || !Object.keys(spec.paths).length) problems.push(`${OPENAPI}: geen paths`);
    const methods = ['get', 'put', 'post', 'delete', 'options', 'head', 'patch', 'trace', 'query'];
    const ids = new Set();
    for (const [path, item] of Object.entries(spec.paths ?? {})) {
      for (const [method, operation] of Object.entries(item)) {
        if (!methods.includes(method)) continue;
        operations++;
        if (!operation.operationId) problems.push(`${OPENAPI}: ${method.toUpperCase()} ${path} heeft geen operationId`);
        else if (ids.has(operation.operationId)) problems.push(`${OPENAPI}: operationId ${operation.operationId} staat er twee keer in`);
        ids.add(operation.operationId);
      }
    }
    const target = (ref) =>
      ref
        .slice(2)
        .split('/')
        .map((part) => part.replace(/~1/g, '/').replace(/~0/g, '~'))
        .reduce((node, key) => (node !== null && typeof node === 'object' ? node[key] : undefined), spec);
    const refs = (node) => {
      if (node === null || typeof node !== 'object') return;
      if (typeof node.$ref === 'string') {
        checked++;
        if (!node.$ref.startsWith('#/') || target(node.$ref) === undefined) problems.push(`${OPENAPI}: $ref wijst niet naar iets in het document: ${node.$ref}`);
      }
      Object.values(node).forEach(refs);
    };
    refs(spec);
  }
  const address = new RegExp(`${SITE_URL.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^)\\s#<>"\\x60]*)(?:#([^)\\s<>"\\x60]+))?`, 'g');
  for (const match of text.matchAll(address)) {
    checked++;
    const file = join(SITE, decodeURIComponent(match[1]) || 'index.html');
    if (!existsSync(file)) problems.push(`${OPENAPI}: ontbrekend doel: ${match[0]}`);
    else if (match[2] && file.endsWith('.html') && !(await idsOf(file)).has(decodeURIComponent(match[2]))) problems.push(`${OPENAPI}: onbekend anker in ${match[0]}`);
  }
}

const unique = (list) => [...new Set(list)];
if (problems.length) {
  for (const problem of unique(problems)) console.error(`fout  ${problem}`);
  console.error(`\n${unique(problems).length} probleem/problemen in ${pages.length} pagina's.`);
  process.exit(1);
}
console.log(`Geen kapotte interne links: ${checked} links, ankers en $refs in ${pages.length} pagina's en ${OPENAPI} (${operations} operaties) gecontroleerd, ${DOWNLOADS.length} vaste downloads aanwezig.`);
