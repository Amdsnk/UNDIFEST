# Added-line credential checks

The PR quality gate checks newly introduced text lines for a narrow set of recognizable credential signatures. It never prints matching values or raw Git diff contents.

Run the same check locally:

```sh
node --test tests/check-added-secrets.test.cjs
node scripts/check-added-secrets.cjs origin/main HEAD
```

Exit status zero means no matching signature was found; one means a potential credential was found; two means the scan could not run. Review reported source locations, remove the value, use protected runtime configuration, and rotate any confirmed exposed credential.

This is a preventive control, not proof that the repository contains no secrets. It does not read historical commits, detect every credential format, inspect binary contents, or delete already tracked material. Existing secret remediation and rotation require a separate review. Diagnostic output includes only a rule identifier and a location, with credential-shaped filenames redacted.
