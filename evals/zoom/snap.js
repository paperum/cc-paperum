#!/usr/bin/env node
// Copies mod/hooks as it is at a git ref (or as it is now, with "work") into evals/zoom/data/variants/<name>/,
// so two versions of the ZOOM can be run side by side.
// Usage: node evals/zoom/snap.js <git-ref|work> <name>
//   then: node evals/zoom/run.js --variant evals/zoom/data/variants/<name>
import { execSync } from 'node:child_process';
import { cpSync, mkdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const [ref, name] = process.argv.slice(2);
if (!ref || !name) { console.error('usage: snap.js <git-ref|work> <name>'); process.exit(1); }
const out = fileURLToPath(new URL(`./data/variants/${name}/`, import.meta.url));
const root = execSync('git rev-parse --show-toplevel').toString().trim();
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
if (ref === 'work') cpSync(`${root}/mod/hooks`, out, { recursive: true });
else execSync(`git archive ${ref} mod/hooks | tar -x --strip-components 2 -C '${out}'`, { cwd: root, shell: '/bin/sh' });
console.log(`mod/hooks at ${ref} -> ${out}`);
