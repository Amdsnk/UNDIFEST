'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { isSensitivePath, findSensitiveChanges } = require('../scripts/check-sensitive-paths.cjs');

test('blocks credential, database and private export filenames at any depth', () => {
  for (const name of [
    '.env', 'app/.env.production', '.env.local', 'keys/signing.pem',
    'server/service-account.json', 'users.json', 'data/users-data.json',
    'transactions-data.json', 'pending-data.json', 'trades-data.json',
    'supabase-export-123.json', 'metachrome.db', 'cache/test.sqlite'
  ]) assert.equal(isSensitivePath(name), true, name);
});

test('allows safe template names and normal source and configuration files', () => {
  for (const name of [
    '.env.example', 'config/.env.production.template', '.env.sample',
    'src/database.ts', 'README.md', 'package-lock.json', 'database/schema.sql',
    'public/logo.svg', 'environment.config.js'
  ]) assert.equal(isSensitivePath(name), false, name);
});

test('checks actual Git changes, permits removal, preserves unusual filenames and rejects bad refs', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sensitive-path-test-'));
  const git = (...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  const write = (name, body) => {
    const target = path.join(dir, name);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, body);
  };
  try {
    git('init', '-b', 'main');
    git('config', 'user.name', 'Test Fixture');
    git('config', 'user.email', 'fixture@example.invalid');
    git('config', 'commit.gpgsign', 'false');
    write('.env', 'fixture');
    write('legacy.db', 'fixture');
    write('safe.txt', 'ordinary text');
    git('add', '.');
    git('commit', '-m', 'fixture base');
    const base = git('rev-parse', 'HEAD');
    fs.unlinkSync(path.join(dir, '.env'));
    write('legacy.db', 'modified fixture');
    write('nested/private data.db', 'fixture');
    write('nested/new\nline.key', 'fixture');
    write('.env.example', 'PLACEHOLDER=');
    write('src/index.js', 'module.exports = 1;');
    git('mv', 'safe.txt', 'credentials.json');
    git('add', '-A');
    git('commit', '-m', 'fixture changes');
    const head = git('rev-parse', 'HEAD');
    assert.deepEqual(findSensitiveChanges(base, head, dir).sort(), [
      'credentials.json', 'legacy.db', 'nested/new\nline.key', 'nested/private data.db'
    ].sort());
    assert.deepEqual(findSensitiveChanges(head, head, dir), []);
    assert.throws(() => findSensitiveChanges('--help', head, dir));
    assert.throws(() => findSensitiveChanges('not-a-real-ref', head, dir));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
