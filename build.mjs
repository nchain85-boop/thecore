// npm run build: runs the tests, bundles both pages into dist/ and stops on any warning or missing file.
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
execFileSync(process.execPath, ['--test', '--test-reporter=dot', 'tests/rules.test.mjs'], { stdio: 'inherit' });
rmSync('dist', { recursive: true, force: true });
const r = await build({ entryPoints: ['js/app.js', 'slides/slides.js', 'css/app.css', 'css/slides.css', ...['css/plan.css', 'css/board.css'].filter(existsSync)], outdir: 'dist', outbase: '.', bundle: true, minify: true, format: 'esm', target: 'es2022', external: ['*.woff2'], logLevel: 'warning' });
if (r.warnings.length) process.exit(1);
for (const f of [...['img'].filter(existsSync), 'index.html', 'slides/index.html', 'fonts', 'icon.svg', 'touch.png', 'share.jpg']) if (existsSync(f)) cpSync(f, join('dist', f), { recursive: true }); else { console.error('Missing', f); process.exit(1); }
let bad = 0;
for (const page of ['index.html', 'slides/index.html']) for (const [, u] of readFileSync(join('dist', page), 'utf8').matchAll(/(?:src|href)="([^"#?]+)"/g)) if (!/^(https?:|data:)/.test(u) && !u.endsWith('/') && !existsSync(join('dist', dirname(page), u))) { console.error('Broken link in', page, u); bad++; }
for (const f of ['app.css', 'slides.css']) for (const [, u] of readFileSync(join('dist/css', f), 'utf8').matchAll(/url\(([^)]+)\)/g)) if (!u.startsWith('data:') && !existsSync(join('dist/css', u.replace(/["']/g, '')))) { console.error('Missing font', f, u); bad++; }
if (bad) process.exit(1);
const size = (d) => readdirSync(d).reduce((n, f) => n + (statSync(join(d, f)).isDirectory() ? size(join(d, f)) : statSync(join(d, f)).size), 0);
console.log(`Built dist/ with no errors or warnings, ${Math.round(size('dist') / 1024)} KB`);
