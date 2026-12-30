import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import nextConfigMjs from '../next.config.mjs';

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

test('GEMINI.md, Antigravity /theme preset, robots.txt, and llms.txt are valid', () => {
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

  const llms = fs.readFileSync(path.join(REPO_ROOT, 'public', 'llms.txt'), 'utf8');
  assert.match(llms, /^#\s+/m);
  assert.match(llms, /\/movimientos/);
  assert.match(llms, /\/proyectos/);
});
