#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import net from 'node:net';
import { randomUUID, createHash } from 'node:crypto';
import { execFileSync, spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { runJourney } from './journeys.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const evidenceRoot = path.join(root, 'artifacts/verification');
const inputs = ['src', 'public', 'scripts', 'package.json', 'package-lock.json', 'next.config.ts', 'postcss.config.mjs', 'tsconfig.json', 'eslint.config.mjs'];
const [command, id, feature = 'search'] = process.argv.slice(2);
function check(value, message) { if (!value) throw new Error(message); }
function digest(directory) {
  const hash = createHash('sha256');
  function walk(relative) {
    const file = path.join(directory, relative);
    const stat = fs.lstatSync(file);
    check(!stat.isSymbolicLink(), `Source symlink requires explicit review: ${relative}`);
    if (stat.isDirectory()) for (const name of fs.readdirSync(file).sort()) walk(path.join(relative, name));
    else hash.update(relative).update(fs.readFileSync(file));
  }
  inputs.forEach(walk);
  return hash.digest('hex');
}
function readRun(runId) {
  check(/^[0-9TZ-]+-[a-f0-9]{8}$/.test(runId ?? ''), 'Use the run ID printed by launch');
  const evidence = path.join(evidenceRoot, runId);
  const run = JSON.parse(fs.readFileSync(path.join(evidence, 'run.json'), 'utf8'));
  check(run.id === runId && run.evidence === evidence && run.root === root, 'Run manifest ownership mismatch');
  return run;
}
function save(run) { fs.writeFileSync(path.join(run.evidence, 'run.json'), JSON.stringify(run, null, 2) + '\n'); }
function alive(pid) { try { process.kill(pid, 0); return true; } catch (e) { if (e.code === 'ESRCH') return false; throw e; } }
function owned(run) {
  check(fs.realpathSync(run.scratch).startsWith(fs.realpathSync(os.tmpdir()) + path.sep + 'verify-notion-as-blog-'), 'Unexpected scratch directory');
  check(fs.readFileSync(path.join(run.scratch, '.verification-owner'), 'utf8') === run.id, 'Scratch ownership mismatch');
  if (run.pid && alive(run.pid)) {
    const started = execFileSync('ps', ['-p', String(run.pid), '-o', 'lstart='], { encoding: 'utf8' }).trim();
    check(!run.processStarted || started === run.processStarted, 'PID was reused; refusing to signal it');
    const cwdRecord = execFileSync('lsof', ['-a', '-p', String(run.pid), '-d', 'cwd', '-Fn'], { encoding: 'utf8' });
    const cwd = cwdRecord.split('\n').find((line) => line.startsWith('n'))?.slice(1);
    check(cwd && [run.scratch, path.join(run.scratch, '.next/standalone')].some((directory) => fs.realpathSync(directory) === fs.realpathSync(cwd)), 'PID does not belong to this scratch instance; refusing to signal it');
  }
}
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function cleanup(run) {
  if (run.cleaned) return;
  owned(run);
  if (run.pid && alive(run.pid)) {
    process.kill(run.pid, 'SIGTERM');
    for (let i = 0; i < 100 && alive(run.pid); i++) await pause(100);
    if (alive(run.pid)) { owned(run); process.kill(run.pid, 'SIGKILL'); await pause(200); }
    check(!alive(run.pid), 'Server still alive; scratch retained');
  }
  fs.rmSync(run.scratch, { recursive: true });
  run.cleaned = new Date().toISOString();
  run.sourceUnchanged = digest(root) === run.sourceHash;
  save(run);
  check(fs.existsSync(path.join(run.evidence, 'run.json')), 'Cleanup removed evidence');
}
async function doctor(run) {
  check(!run.cleaned, 'Run was cleaned up');
  owned(run);
  check(run.pid && alive(run.pid), 'Owned server is not running');
  const listener = execFileSync('lsof', ['-nP', '-a', '-p', String(run.pid), `-iTCP:${run.port}`, '-sTCP:LISTEN'], { encoding: 'utf8' });
  check(listener.includes(`127.0.0.1:${run.port}`), 'Owned PID is not listening on expected loopback port');
  check(fs.readFileSync(path.join(run.scratch, '.next/BUILD_ID'), 'utf8').trim() === run.buildId, 'Build changed');
  const response = await fetch(`${run.url}/api/search?q=workflow`, { signal: AbortSignal.timeout(5000) });
  check(response.ok, `Search API not ready: ${response.status}`);
  const results = await response.json();
  check(results.length === 1 && results[0].slug === 'preview-workflow', 'Wrong seed data or API response');
  const networkFile = path.join(run.evidence, 'network.jsonl');
  const network = fs.existsSync(networkFile) ? fs.readFileSync(networkFile, 'utf8').trim().split('\n').filter(Boolean).map(JSON.parse) : [];
  check(!network.some((event) => new URL(event.origin).hostname === 'api.notion.com'), 'Preview unexpectedly contacted Notion');
  return { ready: true, url: run.url, pid: run.pid, buildId: run.buildId, version: run.version, sourceHash: run.sourceHash, sourceStillMatches: digest(root) === run.sourceHash, observedHttpOrigins: [...new Set(network.map((event) => event.origin))] };
}
async function launch() {
  check(Number(process.versions.node.split('.')[0]) === 26, 'Node 26 required; activate .node-version before launching');
  const runId = new Date().toISOString().replace(/[:.]/g, '-').replace(/\d{3}Z$/, 'Z') + '-' + randomUUID().slice(0, 8);
  const evidence = path.join(evidenceRoot, runId);
  fs.mkdirSync(evidence, { recursive: true });
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'verify-notion-as-blog-'));
  const run = { id: runId, root, evidence, scratch, sourceHash: digest(root), node: process.version, created: new Date().toISOString() };
  fs.writeFileSync(path.join(scratch, '.verification-owner'), runId);
  save(run);
  try {
    for (const name of inputs) fs.cpSync(path.join(root, name), path.join(scratch, name), { recursive: true });
    const auditPreload = path.join(scratch, 'observe-http.mjs');
    fs.writeFileSync(auditPreload, `import {subscribe} from 'node:diagnostics_channel';\nimport {appendFileSync} from 'node:fs';\nsubscribe('undici:request:create', ({request}) => { appendFileSync(${JSON.stringify(path.join(evidence, 'network.jsonl'))}, JSON.stringify({at:new Date().toISOString(),origin:String(request.origin),method:request.method})+'\\n'); });\n`);
    const env = Object.fromEntries(['PATH', 'HOME', 'TMPDIR', 'SystemRoot'].filter((key) => process.env[key]).map((key) => [key, process.env[key]]));
    Object.assign(env, { BLOG_UI_PREVIEW: '1', NOTION_API_KEY: 'preview', NEXT_TELEMETRY_DISABLED: '1', NODE_OPTIONS: `--import=${auditPreload}` });
    for (const [stage, args] of [['install', ['ci', '--include=dev', '--ignore-scripts']], ['build', ['run', 'build']]]) {
      console.error(`${stage}: ${path.join(evidence, stage + '.log')}`);
      const log = fs.openSync(path.join(evidence, stage + '.log'), 'w');
      try { execFileSync('npm', args, { cwd: scratch, env, stdio: ['ignore', log, log], timeout: 240000 }); }
      finally { fs.closeSync(log); }
    }
    run.buildId = fs.readFileSync(path.join(scratch, '.next/BUILD_ID'), 'utf8').trim();
    run.version = JSON.parse(fs.readFileSync(path.join(scratch, 'node_modules/next/package.json'), 'utf8')).version;
    fs.cpSync(path.join(scratch, 'public'), path.join(scratch, '.next/standalone/public'), { recursive: true });
    fs.cpSync(path.join(scratch, '.next/static'), path.join(scratch, '.next/standalone/.next/static'), { recursive: true });
    const probe = net.createServer();
    await new Promise((resolve, reject) => { probe.once('error', reject); probe.listen(0, '127.0.0.1', resolve); });
    run.port = probe.address().port;
    await new Promise((resolve) => probe.close(resolve));
    run.url = `http://127.0.0.1:${run.port}`;
    const log = fs.openSync(path.join(evidence, 'server.log'), 'a');
    const child = spawn(process.execPath, [path.join(scratch, '.next/standalone/server.js')], {
      cwd: scratch, env: { ...env, HOSTNAME: '127.0.0.1', PORT: String(run.port) }, detached: true, stdio: ['ignore', log, log],
    });
    await new Promise((resolve, reject) => { child.once('spawn', resolve); child.once('error', reject); });
    run.pid = child.pid;
    run.processStarted = execFileSync('ps', ['-p', String(run.pid), '-o', 'lstart='], { encoding: 'utf8' }).trim();
    child.unref();
    fs.closeSync(log);
    save(run);
    let result;
    for (let i = 0; i < 30; i++) {
      try { result = await doctor(run); break; } catch (error) { if (i === 29) throw error; await pause(500); }
    }
    fs.writeFileSync(path.join(evidence, 'doctor-launch.json'), JSON.stringify(result, null, 2) + '\n');
    console.log(run.id);
  } catch (error) {
    fs.writeFileSync(path.join(evidence, 'launch-error.txt'), String(error));
    await cleanup(run);
    console.error(`Failed-run evidence: ${evidence}`);
    throw error;
  }
}
async function drive(run) {
  const health = await doctor(run);
  check(health.sourceStillMatches, 'Checkout changed since snapshot; launch a fresh run');
  const output = path.join(run.evidence, `${feature}-${Date.now()}`);
  fs.mkdirSync(output);
  const aside = process.env.ASIDE_BIN ?? '/Users/catuscio/.local/bin/aside';
  let available = false;
  try {
    const probe = execFileSync(aside, ['skills', 'list'], { encoding: 'utf8', timeout: 15000, stdio: ['ignore', 'pipe', 'pipe'] });
    fs.writeFileSync(path.join(output, 'aside-probe.txt'), probe);
    available = true;
  } catch (error) {
    const reason = `${error.message}\n${String(error.stderr ?? '')}`;
    fs.writeFileSync(path.join(output, 'aside-probe.txt'), reason);
    console.error('Aside unavailable; using installed Playwright Chromium. Reason saved in aside-probe.txt.');
  }
  if (available) {
    const captureName = `${run.id}-${feature}-${Date.now()}`;
    const code = `const verifyPage = await openTab(${JSON.stringify(run.url)});\nconst captureDirectory = path.join(pwd, 'artifacts', ${JSON.stringify(captureName)}); await fs.mkdir(captureDirectory,{recursive:true}); console.log('VERIFY_EVIDENCE:'+JSON.stringify({directory:captureDirectory}));\ntry {\nconst capture = async (label) => { const state = await snapshot(verifyPage); await fs.writeFile(path.join(captureDirectory,label+'.aria.txt'),state.tree); await verifyPage.screenshot({path:path.join(captureDirectory,label+'.png'),fullPage:true}); };\nconst result = await (${runJourney.toString()})(verifyPage, ${JSON.stringify(feature)}, ${JSON.stringify(run.url)}, capture);\nawait fs.writeFile(path.join(captureDirectory,'result.json'),JSON.stringify({status:'passed',driver:'aside',...result},null,2)); console.log('VERIFY_PASSED');\n} finally { await closeTab(verifyPage); }`;
    fs.writeFileSync(path.join(output, 'aside-drive.js'), code);
    const result = execFileSync(aside, ['repl', code], { encoding: 'utf8', timeout: 120000 });
    fs.writeFileSync(path.join(output, 'aside.log'), result);
    const marker = result.match(/^VERIFY_EVIDENCE:(\{.+\})$/m);
    const capabilityFailure = /Aside's Playwright API has no|Path escapes Project and session roots/.test(result);
    const sessionEvidence = marker ? JSON.parse(marker[1]).directory : null;
    const canCopy = sessionEvidence && path.basename(sessionEvidence) === captureName && fs.existsSync(sessionEvidence);
    if (capabilityFailure || (result.includes('VERIFY_PASSED') && !canCopy)) {
      available = false;
      fs.writeFileSync(path.join(output, 'aside-fallback-reason.txt'), capabilityFailure ? 'Aside lacks a required browser/filesystem API. See aside.log.\n' : 'Aside completed but its evidence cannot be copied on this host. See aside.log.\n');
      console.error('Aside capability failed; using Playwright. Details preserved in aside.log and aside-fallback-reason.txt.');
    } else {
      check(marker && canCopy, 'Aside journey failed or evidence is unavailable; inspect aside.log');
      fs.cpSync(sessionEvidence, output, { recursive: true });
      check(fs.existsSync(path.join(output, 'result.json')) && JSON.parse(fs.readFileSync(path.join(output, 'result.json'), 'utf8')).status === 'passed', 'Aside assertion failed; partial evidence and aside.log are preserved');
    }
  }
  if (!available) {
    const { chromium } = await import(pathToFileURL(path.join(run.scratch, 'node_modules/playwright-core/index.mjs')).href);
    const browser = await chromium.launch({ channel: 'chromium', headless: true });
    try {
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: 'light' });
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      context.on('request', (request) => fs.appendFileSync(path.join(output, 'browser-network.jsonl'), JSON.stringify({origin: new URL(request.url()).origin, method: request.method()}) + '\n'));
      await context.tracing.start({ screenshots: true, snapshots: true, sources: false });
      try {
        const capture = async (label) => {
          fs.writeFileSync(path.join(output, label + '.aria.txt'), await page.locator('body').ariaSnapshot());
          await page.screenshot({ path: path.join(output, label + '.png'), fullPage: true });
        };
        const result = await runJourney(page, feature, run.url, capture);
        check(errors.length === 0, `Browser runtime errors: ${errors.join('; ')}`);
        fs.writeFileSync(path.join(output, 'result.json'), JSON.stringify({ status: 'passed', driver: 'playwright-fallback', browser: browser.version(), ...result }, null, 2) + '\n');
      } catch (error) {
        fs.writeFileSync(path.join(output, 'failure.txt'), String(error));
        await page.screenshot({ path: path.join(output, 'failure.png'), fullPage: true }).catch(() => {});
        throw error;
      } finally { await context.tracing.stop({ path: path.join(output, 'trace.zip') }); }
    } finally { await browser.close(); }
  }
  console.log(output);
}
try {
  if (command === 'launch') await launch();
  else if (command === 'doctor') console.log(JSON.stringify(await doctor(readRun(id)), null, 2));
  else if (command === 'drive') await drive(readRun(id));
  else if (command === 'cleanup') { const run = readRun(id); await cleanup(run); console.log(JSON.stringify({ cleaned: true, evidence: run.evidence, sourceUnchanged: run.sourceUnchanged })); }
  else throw new Error('Usage: control.mjs launch | doctor RUN_ID | drive RUN_ID search|reading|browse|appearance|visibility | cleanup RUN_ID');
} catch (error) { console.error(error.stack); process.exitCode = 1; }
