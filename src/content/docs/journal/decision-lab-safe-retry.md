---
title: Fix the lab before measuring agent memory
description: How Decision Lab now works with Selvedge 0.3.22, checks the executable before claiming a run directory, and keeps retrieval and code correctness separate.
lastUpdated: 2026-12-28
---

**Engineering note · December 28, 2026 (Pacific time).** This is a fix to
the repository's synthetic Decision Lab, not a new Selvedge package release.

The first question in an agent-memory experiment is not whether one system
wins. It is whether both groups get a fair test. If an experiment will not
start, or its retry silently overwrites an earlier run, there is no clean
measurement to compare.

Our [Decision Lab](/guides/evaluate-decision-memory/#try-the-offline-decision-lab)
starts with a report exporter. An old decision rejected TSV because the
downstream importer accepted only CSV. In the scenario, the importer changes.
The task now is to add explicit TSV while retaining the default and explicit
CSV behavior and rejecting unsupported formats. The original rejection has
been superseded in part, not erased.

Two preparations expose the same three decision facts: one through a maintained
JSON file, the other through a released Selvedge installation. That latter
workspace supplies a scoped lookup, not a plaintext copy of the history.

## A small fix that protects the experiment

[PR #130](https://github.com/masondelan/selvedge/pull/130) addressed a real
failure in the harness: the supported-version list stopped at 0.3.21, and
the requested run directory could be created before its executable was
checked.

The preparation script now accepts the exact released versions 0.3.19
through 0.3.22. It resolves the executable before changing directories and
checks its version from a disposable scratch directory and database. Only
after successful preflight does it create the new run directory exclusively.
An existing run or a dangling symlink at its path is rejected; a run created
by someone else during preflight is not overwritten.

For missing or unsupported executables, the intended path stays absent and
you can correct the installation and retry it. If a later step leaves a
partial run, retain it as evidence and use a new path. The preparation script
does not delete partial runs or rerun global setup. The plain arm still needs
only Python.

## What we actually checked

The public PR records the regression controls, including missing executables,
failed version commands, same-path retry, existing runs, creation races,
relative executable paths and dangling symlinks. Nine new regression tests
passed on the candidate; the simulated four-version test is not four separate
real installations.

We also checked two actual released installations in disposable offline
test environments. Both used MCP SDK 1.30.0.

| Check | Selvedge 0.3.21 (Python 3.12.16) | Selvedge 0.3.22 (Python 3.14.9) |
| --- | --- | --- |
| Fixture manifest | 10/10 checksums | 10/10 checksums |
| Seeded history | 3 equal decision facts | 3 equal decision facts |
| Fresh stdio verification | 8 tools, exact supersession | 8 tools, exact supersession |
| Untouched evaluator | Exit 1, explicit TSV fails as expected | Exit 1, explicit TSV fails as expected |

The untouched CSV and unsupported-format probes pass; explicit TSV is missing
by design. It would be a mistake to present this as an agent failing to use
memory, or as an agent succeeding in applying it. No model made a code edit
in these compatibility checks. No benchmark advantage over a maintained file,
or native client activation result, is claimed.

## Reproduce it in a fresh directory

Follow the [exact merged lab README](https://github.com/masondelan/selvedge/blob/62b693ab6e5d8479c96b1b2ad9132513dea8b79d/examples/decision-lab/README.md)
for the offline baseline and optional Selvedge arm. Use a new checkout, keep
the evaluator outside the agent's accessible workspace, and use a disposable
environment. The evaluator is not an execution sandbox; do not run untrusted code.

For the optional arm, from the lab root in a POSIX shell with an exact
supported Selvedge installation on PATH:

```sh
LAB_RUN=$(mktemp -d)
python3 -B tools/prepare.py selvedge "$LAB_RUN/selvedge" \
  --selvedge "$LAB_RUN/missing"
# Expected: exit 2; the requested run path has not been created.
python3 -B tools/prepare.py selvedge "$LAB_RUN/selvedge"
python3 -B evaluator/check.py "$LAB_RUN/selvedge/workspace" \
  --manifest "$LAB_RUN/selvedge/workspace-manifest.json"
# Expected: exit 1 on the untouched fixture; only explicit TSV fails.
```

The [README's stdio verification command](https://github.com/masondelan/selvedge/blob/62b693ab6e5d8479c96b1b2ad9132513dea8b79d/examples/decision-lab/README.md#optional-released-selvedge-same-facts)
uses the Python interpreter and server executable from the same installed
environment. Keep each comparison arm's workspace, client permissions, and
model settings separate and consistent.

When the time comes to measure model behavior, record whether the relevant
record was actually returned **before** editing, which code changed, and what
the independent checks say. A completed lookup is one observation; a correct
edit is another. Report failures as well as successes.

[Share a redacted synthetic lab result or blocker](https://github.com/masondelan/selvedge/discussions/94),
or read the [evaluation guide](/guides/evaluate-decision-memory/) for a set of
controls you can apply to your own workflow.

*Selvedge engineering journal. Prepared with AI assistance.*
