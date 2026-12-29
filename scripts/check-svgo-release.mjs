import { execFileSync } from 'node:child_process';
import { appendFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const baseline = '4.1.0';
const minimum = { domutils: '4.1.0', 'css-what': '8.1.0' };
const stable = /^(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/;
const { compare } = new Intl.Collator('en', { numeric: true });

// Resolve the published package in isolation. Never install or run its code.
function resolveRelease(version) {
  const cwd = mkdtempSync(join(tmpdir(), 'svgo-check-'));
  try {
    writeFileSync(join(cwd, 'package.json'), JSON.stringify({
      private: true, dependencies: { svgo: version },
    }));
    execFileSync('npm', [
      'install', '--package-lock-only', '--ignore-scripts', '--no-audit', '--no-fund',
      '--registry=https://registry.npmjs.org/', '--fetch-retries=1',
    ], { cwd, timeout: 90_000, stdio: ['ignore', 'ignore', 'inherit'] });
    return JSON.parse(readFileSync(join(cwd, 'package-lock.json'), 'utf8')).packages;
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}

export function checkRelease(version, packages) {
  if (!stable.test(version) || packages?.['node_modules/svgo']?.version !== version) {
    throw new Error('Unexpected SVGO lockfile');
  }
  const versions = { domutils: [], 'css-what': [] };
  for (const [path, pkg] of Object.entries(packages)) {
    if (!path) continue;
    const name = pkg.name ?? path.split('/').at(-1);
    if (!Object.hasOwn(minimum, name)) continue;
    if (typeof pkg.version !== 'string') throw new Error('Missing dependency version');
    if (!stable.test(pkg.version) || compare(pkg.version, minimum[name]) < 0) return null;
    versions[name].push(pkg.version);
  }
  // A dependency removed from every path also satisfies the corresponding advisories.
  return { version, ...versions };
}

export function findRelease(registry, resolve = resolveRelease) {
  if (registry?.name !== 'svgo' || !registry.versions?.[baseline]) {
    throw new Error('Unexpected npm registry response for svgo');
  }
  const candidates = Object.keys(registry.versions)
    .filter((v) => stable.test(v) && compare(v, baseline) > 0 && !registry.versions[v].deprecated)
    .sort((a, b) => compare(b, a));

  // Exercise npm resolution even when the only available release is the baseline.
  if (!candidates.length) checkRelease(baseline, resolve(baseline));
  for (const version of candidates) {
    const release = checkRelease(version, resolve(version));
    if (release) return release;
  }
  return null;
}

if (import.meta.main) {
  const response = await fetch('https://registry.npmjs.org/svgo', {
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`npm registry returned HTTP ${response.status}`);
  const registry = await response.json();
  const release = findRelease(registry);
  if (release) {
    release.published = Date.parse(registry.time?.[release.version]);
    const lock = JSON.parse(readFileSync(new URL('../package-lock.json', import.meta.url), 'utf8'));
    release.astroRange = lock.packages['node_modules/astro']?.dependencies?.svgo;
  }
  const status = release
    ? `SVGO ${release.version} — #41 の更新候補を確認しました。`
    : 'SVGO — #41 の修正条件を満たす新しい正式版はありません。';
  console.log(status);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, status + '\n');
  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(process.env.GITHUB_OUTPUT, `release=${JSON.stringify(release)}\n`);
  }
}
