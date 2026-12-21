#!/usr/bin/env node
'use strict';

const { execFileSync } = require('node:child_process');
const path = require('node:path');

// Filename-only guard: deliberately never reads or logs file contents.
// Templates are allowed, but a separate secret scanner should inspect content.
function isSensitivePath(filename) {
  const basename = path.posix.basename(filename).toLowerCase();
  if (/^\.env(?:\.|$)/.test(basename)) {
    return !/\.(?:example|sample|template)$/.test(basename);
  }
  if (/\.(?:pem|key|pfx|p12|sqlite|sqlite3|db)$/.test(basename)) return true;
  if (/^(?:id_rsa|id_ed25519|credentials\.json|service-account\.json)$/.test(basename)) return true;
  if (/^(?:users(?:-data)?|transactions-data|pending-data|trades-data)\.json$/.test(basename)) return true;
  if (/^supabase-export(?:-.*)?\.json$/.test(basename)) return true;
  return false;
}

function git(args, cwd) {
  return execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe']
  });
}

function resolveCommit(ref, cwd) {
  if (!ref || ref.startsWith('-')) throw new Error('A valid commit ref is required');
  const sha = git(['rev-parse', '--verify', '--end-of-options', ref + '^{commit}'], cwd).trim();
  if (!/^(?:[0-9a-f]{40}|[0-9a-f]{64})$/.test(sha)) {
    throw new Error('Unable to resolve a valid commit');
  }
  return sha;
}

function findSensitiveChanges(base, head, cwd = process.cwd()) {
  const baseSha = resolveCommit(base, cwd);
  const headSha = resolveCommit(head, cwd);
  return git([
    'diff', '--no-ext-diff', '--name-only', '--diff-filter=ACMR',
    '--find-renames', '-z', baseSha + '...' + headSha, '--'
  ], cwd).split('\0').filter(Boolean).filter(isSensitivePath);
}

if (require.main === module) {
  try {
    if (process.argv.length !== 4) {
      throw new Error('Usage: node scripts/check-sensitive-paths.cjs <base> <head>');
    }
    const blocked = findSensitiveChanges(process.argv[2], process.argv[3]);
    if (blocked.length > 0) {
      console.error('Potential credential or private-data paths changed:');
      for (const name of blocked) console.error('  ' + JSON.stringify(name));
      console.error('Remove these paths from the change and use protected configuration or storage.');
      process.exitCode = 1;
    } else {
      console.log('Sensitive path check passed.');
    }
  } catch (error) {
    console.error('Sensitive path check could not complete: ' + error.message.split('\n')[0]);
    process.exitCode = 2;
  }
}

module.exports = { isSensitivePath, findSensitiveChanges };
