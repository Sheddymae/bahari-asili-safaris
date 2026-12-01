#!/usr/bin/env node
/*
  Fails when colours or fonts appear outside the design-token files.
  Add to package.json:  "check:design": "node scripts/check-design-tokens.mjs"
  Run in CI and before every commit.
*/
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, extname, relative } from 'node:path';

const ROOTS = ['app', 'components', 'contexts', 'hooks', 'lib', 'types'];
const EXTS = new Set(['.ts', '.tsx', '.js', '.jsx', '.css', '.mdx']);
const ALLOWED_FILES = new Set([
  'app/tokens.css',
  'design/tailwind-theme.ts',
  'lib/pdf-theme.ts',
  'lib/email-theme.ts', // mail clients have no CSS variables, so the values live here
  'lib/pdf-stamp.ts', // stamp is intentionally untouched
  'components/flags/SvgFlags.tsx', // national flags are content, not UI chrome
  'app/manifest.ts', // PWA manifest is JSON: values mirror app/tokens.css by hand
  'components/AuthModal.tsx', // Google sign-in mark must keep its official colours
]);

const PALETTE =
  'red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|slate|gray|zinc|neutral|stone';

const RULES = [
  { name: 'hex colour', re: /#[0-9a-fA-F]{3,8}\b(?![0-9a-zA-Z_-])/g },
  { name: 'rgb()/hsl() literal', re: /\b(?:rgb|rgba|hsl|hsla)\(\s*\d/g },
  {
    name: 'Tailwind palette class',
    re: new RegExp(
      `\\b(?:bg|text|border|ring|from|to|via|fill|stroke|divide|outline|decoration|accent|caret|shadow)-(?:${PALETTE})-\\d{2,3}\\b`,
      'g'
    ),
  },
  { name: 'PDF literal colour', re: /\bset(?:Text|Fill|Draw)Color\(\s*\d/g },
  { name: 'other font import', re: /from\s+['"]next\/font\/google['"]/g, onlyOutside: ['lib/fonts.ts'] },
  { name: 'font-family literal', re: /font-family\s*:/g, onlyOutside: ['app/tokens.css'] },
];

const walk = dir => {
  let out = [];
  let entries = [];
  try { entries = readdirSync(dir) } catch { return out }
  for (const name of entries) {
    if (name === 'node_modules' || name.startsWith('.')) continue;
    const p = join(dir, name);
    const s = statSync(p);
    if (s.isDirectory()) out = out.concat(walk(p));
    else if (EXTS.has(extname(p))) out.push(p);
  }
  return out;
};

let problems = 0;
for (const file of ROOTS.flatMap(walk)) {
  const rel = relative('.', file).replaceAll('\\', '/');
  if (ALLOWED_FILES.has(rel)) continue;
  const lines = readFileSync(file, 'utf8').split('\n');
  lines.forEach((line, i) => {
    for (const rule of RULES) {
      if (rule.onlyOutside?.includes(rel)) continue;
      rule.re.lastIndex = 0;
      const m = rule.re.exec(line);
      if (m) {
        problems++;
        console.log(`${rel}:${i + 1}  [${rule.name}]  ${m[0]}`);
      }
    }
  });
}

if (problems) {
  console.log(`\n${problems} design-token violation(s). Use tokens (bg-primary, text-foreground, …) or lib/pdf-theme.ts.`);
  process.exit(1);
}
console.log('Design tokens: clean.');
