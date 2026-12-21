# Pull request quality gates

Run the dependency-free path guard locally from the repository root:

```sh
node --test tests/check-sensitive-paths.test.cjs
node scripts/check-sensitive-paths.cjs origin/main HEAD
```

The second command compares changes since the merge base. It reports filenames only, fails closed if Git cannot resolve the refs, and exits nonzero when a likely credential, database or private export path is added, modified, copied or renamed. Deletion is permitted so that cleanup is not blocked. Safe environment-template filenames are allowed; do not put real credentials in templates.

This check is a filename-based prevention control, not a content scanner. It does not discover secrets within ordinary source files, remove existing tracked sensitive files or purge past Git history.

Before releasing:
- Audit already-tracked configuration, exports, local databases and logs without exposing their contents to logs or pull-request descriptions.
- Move operational configuration and private data to protected runtime storage.
- Rotate confirmed exposed credentials and coordinate any history cleanup separately.
- Review and test each change before merge. Keep required checks enabled once the initial workflow has been validated.

The CI also installs locked dependencies, checks TypeScript and attempts the production build without injecting deployment credentials.
