#!/usr/bin/env node
'use strict';

const { execFileSync } = require('node:child_process');

// High-confidence signatures only. This is not a comprehensive secret scanner.
const RULES = [
  ['PRIVATE_KEY', /-----BEGIN (?:RSA |EC |DSA |OPENSSH |ENCRYPTED )?PRIVATE KEY-----/],
  ['GITHUB_TOKEN', /\b(?:gh[pousr]_[A-Za-z0-9]{30,255}|github_pat_[A-Za-z0-9_]{40,255})\b/],
  ['AWS_ACCESS_KEY_ID', /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/],
  ['SLACK_TOKEN', /\bxox[baprs]-[0-9A-Za-z-]{16,}\b/],
  ['STRIPE_SECRET', /\bsk_(?:live|test)_[A-Za-z0-9]{16,}\b/],
  ['SERVICE_API_KEY', /\bsk-(?:proj|svcacct)-[A-Za-z0-9_-]{24,}\b/],
];

function matchingRules(line) {
  return RULES.filter(([, pattern]) => pattern.test(line)).map(([id]) => id);
}

function scanAddedLines(diff) {
  const findings = [];
  let nextLine = null;
  for (const line of diff.split('\n')) {
    const hunk = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(line);
    if (hunk) {
      nextLine = Number(hunk[1]);
      continue;
    }
    if (line.startsWith('diff --git ')) {
      nextLine = null;
      continue;
    }
    if (nextLine === null) continue;
    if (line.startsWith('+')) {
      for (const rule of matchingRules(line.slice(1))) {
        findings.push({ line: nextLine, rule });
      }
      nextLine++;
    } else if (line.startsWith(' ')) {
      nextLine++;
    }
  }
  return findings;
}

function git(cwd, args) {
  return execFileSync('git', args, {
    cwd, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

function resolveCommit(cwd, ref) {
  if (typeof ref !== 'string' || !ref || ref.startsWith('-')) {
    throw new Error('Invalid commit ref');
  }
  const sha = git(cwd, ['rev-parse', '--verify', '--end-of-options', ref + '^{commit}']).trim();
  if (!/^(?:[0-9a-f]{40}|[0-9a-f]{64})$/.test(sha)) throw new Error('Invalid commit hash');
  return sha;
}

function scanChanges(base, head, cwd = process.cwd()) {
  const baseSha = resolveCommit(cwd, base);
  const headSha = resolveCommit(cwd, head);
  const range = baseSha + '...' + headSha;
  const files = git(cwd, [
    'diff', '--name-only', '--no-renames', '--diff-filter=ACMRT', '-z', range, '--',
  ]).split('\0').filter(Boolean);
  const findings = [];
  for (const file of files) {
    const patch = git(cwd, [
      '--literal-pathspecs', 'diff', '--no-ext-diff', '--no-textconv',
      '--no-color', '--no-renames', '--unified=0', range, '--', file,
    ]);
    for (const finding of scanAddedLines(patch)) findings.push({ file, ...finding });
  }
  return findings;
}

function formatFinding(finding) {
  // Never print a matched value or a filename that itself resembles a secret.
  const file = matchingRules(finding.file).length ? '[redacted filename]' : finding.file;
  return JSON.stringify(file) + ':' + finding.line + ' [' + finding.rule + ']';
}

if (require.main === module) {
  try {
    if (process.argv.length !== 4) throw new Error('Expected base and head commits');
    const findings = scanChanges(process.argv[2], process.argv[3]);
    if (findings.length) {
      console.error('Potential credential material in newly added lines:');
      for (const finding of findings) console.error(formatFinding(finding));
      console.error('Remove the value, use protected configuration, and review rotation if exposed.');
      process.exitCode = 1;
    } else {
      console.log('Added-line credential check passed.');
    }
  } catch {
    // Child-process errors can contain diff contents. Never log raw errors.
    console.error('Credential check could not complete. Check Git refs and diff size.');
    process.exitCode = 2;
  }
}

module.exports = { matchingRules, scanAddedLines, scanChanges, formatFinding };
