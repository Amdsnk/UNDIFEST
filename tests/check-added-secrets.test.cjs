'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { matchingRules, scanAddedLines, scanChanges, formatFinding } = require('../scripts/check-added-secrets.cjs');

// Build synthetic values dynamically; no actual credentials are present.
const fixtureToken = 'ghp_' + 'A'.repeat(36);
const fixturePrivateKey = '-----BEGIN ' + 'PRIVATE KEY-----';
const fixtureAwsId = 'AKIA' + 'C'.repeat(16);

test('recognizes high-confidence synthetic credential signatures and allows placeholders', () => {
  assert.deepEqual(matchingRules(fixtureToken), ['GITHUB_TOKEN']);
  assert.deepEqual(matchingRules(fixturePrivateKey), ['PRIVATE_KEY']);
  assert.deepEqual(matchingRules(fixtureAwsId), ['AWS_ACCESS_KEY_ID']);
  for (const safe of ['process.env.API_KEY', 'YOUR_TOKEN_HERE', 'ghp_PLACEHOLDER', 'public configuration']) {
    assert.deepEqual(matchingRules(safe), []);
  }
});

test('reports added lines with correct new-file line numbers and ignores deleted/context text', () => {
  const patch = [
    'diff --git a/test.txt b/test.txt',
    '--- a/test.txt', '+++ b/test.txt',
    '@@ -5,2 +5,3 @@',
    '-' + fixtureToken,
    ' ' + fixturePrivateKey,
    '+ordinary',
    '+' + fixtureAwsId,
  ].join('\n');
  assert.deepEqual(scanAddedLines(patch), [{ line: 7, rule: 'AWS_ACCESS_KEY_ID' }]);
});

test('checks a real Git diff without reporting unchanged or removed credentials', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'added-secret-test-'));
  const git = (...args) => execFileSync('git', args, {
    cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
  try {
    git('init', '-b', 'main');
    git('config', 'user.name', 'Test Fixture');
    git('config', 'user.email', 'fixture@example.invalid');
    git('config', 'commit.gpgsign', 'false');
    fs.writeFileSync(path.join(dir, 'existing.txt'), fixtureToken + '\n');
    fs.writeFileSync(path.join(dir, 'removed.txt'), fixtureToken + '\n');
    git('add', '.');
    git('commit', '-m', 'fixture base');
    const base = git('rev-parse', 'HEAD');
    fs.writeFileSync(path.join(dir, 'existing.txt'), fixtureToken + '\nordinary change\n');
    fs.unlinkSync(path.join(dir, 'removed.txt'));
    fs.writeFileSync(path.join(dir, 'file name.txt'), 'safe line\n' + fixturePrivateKey + '\n');
    git('add', '-A');
    git('commit', '-m', 'fixture changes');
    const head = git('rev-parse', 'HEAD');
    assert.deepEqual(scanChanges(base, head, dir), [
      { file: 'file name.txt', line: 2, rule: 'PRIVATE_KEY' },
    ]);
    assert.deepEqual(scanChanges(head, head, dir), []);
    assert.throws(() => scanChanges('--help', head, dir));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('diagnostics never include a matched credential or a credential-shaped filename', () => {
  const message = formatFinding({ file: fixtureToken, line: 3, rule: 'GITHUB_TOKEN' });
  assert.equal(message, '"[redacted filename]":3 [GITHUB_TOKEN]');
  assert.equal(message.includes(fixtureToken), false);
});
