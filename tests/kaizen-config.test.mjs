import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import nextConfigMjs from '../next.config.mjs';
import {
  EXPORT_SCHEMA_COLUMNS,
  buildSoftwareApplicationJsonLd,
  computeSha256Hex,
  encodeCsvField,
  generateExecutiveSummaryPdf,
  sanitizeCsvCell,
  serializeSafeCsv,
} from '../lib/safeExport.mjs';

const require = createRequire(import.meta.url);
const nextConfigCjs = require('../next.config.js');

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');

test('next.config.js and next.config.mjs preserve existing options and export OWASP + Vary: Accept headers', async () => {
  assert.equal(nextConfigCjs.reactStrictMode, true);
  assert.equal(nextConfigCjs.eslint?.ignoreDuringBuilds, true);

  for (const [label, cfg] of [
    ['next.config.js', nextConfigCjs],
    ['next.config.mjs', nextConfigMjs],
  ]) {
    assert.equal(cfg.output, undefined, `${label}: output: "export" must not be set`);
    assert.equal(cfg.typescript?.ignoreBuildErrors, true, `${label}: preserve typescript.ignoreBuildErrors`);
    assert.equal(cfg.images?.unoptimized, true, `${label}: preserve images.unoptimized`);
    assert.equal(typeof cfg.headers, 'function', `${label}: headers() must be defined`);

    const rules = await cfg.headers();
    const globalRule = rules.find((r) => r.source === '/:path*');
    assert.ok(globalRule, `${label}: expected /:path* rule`);

    const map = Object.fromEntries(globalRule.headers.map((h) => [h.key, h.value]));
    assert.equal(map['X-Content-Type-Options'], 'nosniff');
    assert.equal(map['Referrer-Policy'], 'strict-origin-when-cross-origin');
    assert.equal(map['X-Frame-Options'], 'SAMEORIGIN');
    assert.equal(map.Vary, 'Accept');
    assert.equal(map['Content-Security-Policy'], undefined);
  }
});

test('GEMINI.md, Antigravity /theme preset, robots.txt, llms.txt, .well-known/llms.txt, and sitemap.xml are valid', () => {
  const geminiMd = fs.readFileSync(path.join(REPO_ROOT, 'GEMINI.md'), 'utf8');
  assert.match(geminiMd, /gemini-helium/);
  assert.match(geminiMd, /v1\/interactions/);

  const theme = JSON.parse(
    fs.readFileSync(
      path.join(REPO_ROOT, '.agents', 'themes', 'bds-antigravity-theme.json'),
      'utf8',
    ),
  );
  assert.equal(typeof theme.name, 'string');
  assert.equal(typeof theme.colors?.accent, 'string');
  assert.equal(typeof theme.code?.keyword, 'string');

  const robots = fs.readFileSync(path.join(REPO_ROOT, 'public', 'robots.txt'), 'utf8');
  assert.match(robots, /User-agent:\s*\*/);
  assert.match(robots, /Allow:\s*\/llms\.txt/);
  assert.match(robots, /Allow:\s*\/\.well-known\/llms\.txt/);
  assert.match(robots, /Sitemap:\s*https:\/\/v48-pi\.vercel\.app\/sitemap\.xml/);

  const llms = fs.readFileSync(path.join(REPO_ROOT, 'public', 'llms.txt'), 'utf8');
  const wellKnownLlms = fs.readFileSync(
    path.join(REPO_ROOT, 'public', '.well-known', 'llms.txt'),
    'utf8',
  );
  assert.equal(wellKnownLlms, llms, '.well-known/llms.txt must match public/llms.txt');
  assert.match(llms, /^#\s+/m);
  assert.match(llms, /\/movimientos/);
  assert.match(llms, /\/proyectos/);

  const sitemap = fs.readFileSync(path.join(REPO_ROOT, 'public', 'sitemap.xml'), 'utf8');
  assert.match(sitemap, /^<\?xml version="1\.0" encoding="UTF-8"\?>/);
  assert.match(sitemap, /<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);
  for (const route of ['/', '/movimientos', '/movimientos/nuevo', '/proyectos', '/plantillas', '/plantillas/crear', '/graficos']) {
    assert.ok(
      sitemap.includes(`<loc>https://v48-pi.vercel.app${route}</loc>`),
      `sitemap.xml missing route ${route}`,
    );
  }
});

test('CSV Anti-Formula-Injection neutralizes =, +, -, @, \\t, \\r across movimientos, partidas, plantillas, proyectos', () => {
  assert.equal(sanitizeCsvCell('=CMD|\' /C calc\'!A0'), '\'=CMD|\' /C calc\'!A0');
  assert.equal(sanitizeCsvCell('+SUM(A1:A5)'), '\'+SUM(A1:A5)');
  assert.equal(sanitizeCsvCell('-HYPERLINK("http://evil")'), '\'-HYPERLINK("http://evil")');
  assert.equal(sanitizeCsvCell('@IMPORTXML(A1,A2)'), '\'@IMPORTXML(A1,A2)');
  assert.equal(sanitizeCsvCell('\t=1+1'), '\'\t=1+1');
  assert.equal(sanitizeCsvCell('\r=1+1'), '\'\r=1+1');
  assert.equal(sanitizeCsvCell('  =WEBSERVICE("http://evil")'), '\'  =WEBSERVICE("http://evil")');
  assert.equal(sanitizeCsvCell(-420000), '-420000');
  assert.equal(encodeCsvField('=A1,"quoted"'), '"\'=A1,""quoted"""');

  for (const entity of ['movimientos', 'partidas', 'plantillas', 'proyectos']) {
    assert.ok(Array.isArray(EXPORT_SCHEMA_COLUMNS[entity]) && EXPORT_SCHEMA_COLUMNS[entity].length >= 6);
  }

  const csv = serializeSafeCsv(
    [
      {
        id: 'PRJ-48',
        nombre: '@Condominio Santa Ana',
        cliente: '=Constructora Norte',
        estado: 'Activo',
        presupuesto: 12500000,
        ingresos: 8500000,
        egresos: 6200000,
        balance: 2300000,
      },
    ],
    { entity: 'proyectos' },
  );

  const lines = csv.trim().split('\r\n');
  assert.equal(lines.length, 2);
  assert.equal(lines[0], 'id,nombre,cliente,estado,presupuesto,ingresos,egresos,balance');
  assert.ok(lines[1].includes("'@Condominio Santa Ana"));
  assert.ok(lines[1].includes("'=Constructora Norte"));
});

test('Deterministic %PDF-1.4 Executive Summary generator emits valid PDF with verified SHA-256 seal and JSON-LD helper', () => {
  const sample = 'V48-BDS-SHA256-TEST';
  assert.equal(
    computeSha256Hex(sample),
    crypto.createHash('sha256').update(sample, 'utf8').digest('hex'),
  );

  const payload = {
    appName: 'IPSUM v48',
    appUrl: 'https://v48-pi.vercel.app',
    reportTitle: 'Resumen Ejecutivo de Proyectos',
    period: 'Diciembre 2026',
    currency: 'CRC',
    generatedAt: '2026-12-30T12:00:00Z',
    entity: 'proyectos',
    totals: { ingresos: 8500000, egresos: 6200000, balance: 2300000 },
    items: [
      { nombre: '@Condominio Santa Ana', estado: 'Activo', balance: 2300000 },
    ],
  };

  const first = generateExecutiveSummaryPdf(payload);
  const second = generateExecutiveSummaryPdf(payload);

  assert.equal(first.sha256Seal.length, 64);
  assert.equal(first.sha256Seal, second.sha256Seal);
  assert.deepEqual(first.pdfBytes, second.pdfBytes);

  const pdfText = Buffer.from(first.pdfBytes).toString('latin1');
  assert.ok(pdfText.startsWith('%PDF-1.4\n'));
  assert.ok(pdfText.trimEnd().endsWith('%%EOF'));
  assert.ok(pdfText.includes(`SHA-256 Seal: ${first.sha256Seal}`));
  assert.ok(pdfText.includes("'@Condominio Santa Ana"));

  const jsonLd = buildSoftwareApplicationJsonLd({
    name: 'IPSUM v48',
    url: 'https://v48-pi.vercel.app',
    description: 'Control de gastos e ingresos para proyectos de construccion',
  });
  assert.equal(jsonLd['@context'], 'https://schema.org');
  assert.equal(jsonLd['@type'], 'WebApplication');
});
