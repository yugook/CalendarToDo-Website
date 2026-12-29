import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { checkRelease, findRelease } from '../scripts/check-svgo-release.mjs';

const version = '4.2.0';
const fixed = { version, domutils: ['4.1.0'], 'css-what': ['8.1.0'] };
const registry = {
  name: 'svgo',
  versions: {
    '4.1.0': {}, '4.1.1': {}, '4.2.0': {}, '4.10.0': {},
    '4.11.0': { deprecated: 'withdrawn' }, '5.0.0-rc.1': {},
  },
  'dist-tags': { latest: '4.10.0' },
};

function packages(release = version) {
  return {
    '': { dependencies: { svgo: release } },
    'node_modules/svgo': { version: release },
    'node_modules/domutils': { version: '4.1.0' },
    'node_modules/css-what': { version: '8.1.0' },
  };
}

test('uses stable versions in numeric order, including fixes outside the latest tag', () => {
  const visited = [];
  const result = findRelease(registry, (v) => {
    visited.push(v);
    const lock = packages(v);
    if (v !== version) lock['node_modules/domutils'].version = '4.0.2';
    return lock;
  });
  assert.deepEqual(visited, ['4.10.0', version]);
  assert.deepEqual(result, fixed);
});

test('the baseline and release candidates cannot trigger the notification', () => {
  const versions = { '4.1.0': {}, '4.2.0-beta.1': {}, '3.3.6': {} };
  assert.equal(findRelease({ name: 'svgo', versions }, packages), null);
});

test('rejects any vulnerable copy, including nested dependencies and prereleases', () => {
  for (const [name, value] of [
    ['domutils', '3.2.2'], ['domutils', '4.0.2'], ['css-what', '7.0.0'],
    ['css-what', '8.0.9'], ['css-what', '8.1.0-rc.1'],
  ]) {
    const lock = packages();
    lock[`node_modules/css-select/node_modules/${name}`] = { version: value };
    assert.equal(checkRelease(version, lock), null);
  }
});

test('accepts later stable versions and removal of an affected dependency', () => {
  const lock = packages();
  delete lock['node_modules/domutils'];
  lock['node_modules/css-what'].version = '8.10.0';
  assert.deepEqual(checkRelease(version, lock), { version, domutils: [], 'css-what': ['8.10.0'] });
});

test('invalid registry data, resolution errors and mismatched lockfiles fail the check', () => {
  assert.throws(() => findRelease({}), /registry/);
  assert.throws(() => findRelease(registry, () => { throw new Error('offline'); }), /offline/);
  assert.throws(() => checkRelease(version, packages('4.1.0')), /lockfile/);
  assert.throws(() => checkRelease(version, {}), /lockfile/);
});

// Run the actual github-script step against an in-memory Issue and comment API.
const workflow = readFileSync(new URL('../.github/workflows/svgo-release.yml', import.meta.url), 'utf8');
const script = workflow.split('          script: |\n')[1].replace(/^ {12}/gm, '');
const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
const notify = new AsyncFunction('github', 'context', 'core', 'process', script);

function fixture() {
  const repo = { owner: 'renamed-owner', repo: 'example' };
  const issue = { state: 'open' };
  const comments = [];
  const issues = {
    get: async () => ({ data: issue }),
    listComments: () => {},
    createComment: async ({ owner, repo: name, issue_number, body }) => {
      assert.deepEqual([owner, name, issue_number], [repo.owner, repo.repo, 41]);
      comments.push({ user: { login: 'github-actions[bot]' }, body });
    },
  };
  const github = {
    rest: { issues },
    paginate: async (method, params) => {
      assert.equal(method, issues.listComments);
      assert.equal(params.issue_number, 41);
      return comments;
    },
  };
  const run = release => notify(github, { repo }, { info() {} }, {
    env: { RELEASE: JSON.stringify(release) },
  });
  return { issue, comments, run };
}

test('mentions the current owner once, even on rerun or a later release', async () => {
  const { run, comments } = fixture();
  await run({ ...fixed, published: Date.UTC(2026, 11, 31, 16), astroRange: '^4.1.0' });
  await run(fixed);
  await run({ ...fixed, version: '5.0.0' });
  assert.equal(comments.length, 1);
  assert.match(comments[0].body, /@renamed-owner \[SVGO 4\.2\.0\]/);
  assert.match(comments[0].body, /2027\/1\/1（日本時間）/);
  assert.ok(comments[0].body.includes('`^4.1.0`'));
  assert.match(comments[0].body, /domutils — 4\.1\.0/);
  assert.match(comments[0].body, /css-what — 8\.1\.0/);
});

test('a copied marker from a different author cannot suppress the bot', async () => {
  const { run, comments } = fixture();
  comments.push({ user: { login: 'someone' }, body: '<!-- svgo-release-41 -->' });
  await run(fixed);
  assert.equal(comments.length, 2);
});

test('no matching release, a closed issue or a pull request never receives a comment', async () => {
  const { issue, run, comments } = fixture();
  await run(null);
  issue.state = 'closed';
  await run(fixed);
  issue.state = 'open';
  issue.pull_request = {};
  await run(fixed);
  assert.equal(comments.length, 0);
});

test('rejects untrusted version text before rendering a comment', async () => {
  const { run, comments } = fixture();
  await assert.rejects(run({ ...fixed, version: '4.2.0\n@another-user' }), /Invalid version/);
  await assert.rejects(run({ ...fixed, domutils: ['@another-user'] }), /Invalid version/);
  assert.equal(comments.length, 0);
});
