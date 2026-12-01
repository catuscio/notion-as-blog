import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const rows = [];
for (const [name, spec] of Object.entries({ ...pkg.dependencies, ...pkg.devDependencies })) {
  const alias = spec.match(/^npm:(.+)@([^@]+)$/);
  const registryName = alias?.[1] ?? name;
  const expected = alias?.[2] ?? spec;
  const latest = execFileSync('npm', ['view', `${registryName}@latest`, 'version'], { encoding: 'utf8' }).trim();
  const installed = JSON.parse(readFileSync(new URL(`../node_modules/${name}/package.json`, import.meta.url), 'utf8')).version;
  rows.push({ name, registryName, expected, installed, latest, pass: /^\d+\.\d+\.\d+$/.test(expected) && expected === installed && installed === latest });
}
console.log(JSON.stringify(rows, null, 2));
if (rows.some((row) => !row.pass)) process.exitCode = 1;
