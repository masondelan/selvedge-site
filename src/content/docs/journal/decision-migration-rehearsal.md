---
title: When a decision survives migration but the change still fails
description: A reproducible 13-case synthetic migration rehearsal compares Selvedge 0.3.22 with independent Markdown decision records and checks the actual candidate code.
lastUpdated: 2026-12-29
---

Research note · December 29, 2026 · **Experiment** · Selvedge engineering journal

A developer rejects TSV output because the downstream parser cannot read it.
Months later, the parser reports a new version. The old rejection deserves
another look, but a version number cannot tell us whether TSV actually works.

That distinction matters when a team switches agents, upgrades dependencies,
or moves between stacks. Preserving the reason for a decision is one problem.
Knowing whether that reason still applies is another.

## The rehearsal

We froze 13 cases across three fictional projects: a report exporter, a retry
adapter and a payload serializer. Conditions included a dependency upgrade,
prerelease, missing version metadata, lockfile-only change, recorded and
unrecorded consumer changes, due date, manual review, explicit supersession
and a renamed symbol.

An earlier experiment generated its comparison Markdown from the native
receiver's records. That established reader parity, not independent transfer.
Both arms start from the same literal source decision, fixed before either
transfer. The Markdown sender writes and transfers its own artifact independently;
the native sender separately writes and exports the same fact to a different
fresh receiver. Selvedge 0.3.22 uses its
[ordinary Agent Trace export/import](/compare/agent-trace/); the alternative
is a small, maintained architecture decision record (ADR) with the same 18
recorded fields and original UUID. The harness passes the same predeclared
subsequent observations to both.

## What survived?

| Result (13 cases per arm) | Selvedge 0.3.22 | Independent Markdown |
| --- | ---: | ---: |
| Original ID and 18 canonical recorded fields preserved | 13/13 | 13/13 |
| Expected review state matched | 13/13 | 13/13 |
| Original record returned at target identity | 12/13 | 12/13 |
| Original record returned at explicitly known old identity | 13/13 | 13/13 |
| Scripted candidate passed all behavior checks | 9/13 | 9/13 |

Five decisions surfaced expired, two required manual review, and six had
neither flag. A renamed symbol did not silently inherit its old rejection in
either reader. Explicitly querying the known original identity recovered it.

Both readers matched the frozen expectations. Neither won this comparison.

## Review is not permission

Next, each receiver runs a real local code checker against its own small Git
repository. We deliberately test the untouched adapter, a patch that breaks the
default, and a patch that keeps the default while adding the requested mode.

Every untouched adapter fails the new-mode check. Every wrong-default patch
fails the default check. The intended patch preserves the default and rejects
unsupported modes in all cases, but four migrated consumers still cannot accept
the requested behavior.

**Two of the five expired decisions were still incompatible.** Conversely,
six of the nine compatible cases had no expired flag (including manual review
or a recorded supersession). Expiry is a reason to investigate, not a green
light. Missing expiry is not proof that the change cannot work.

That is the useful result for decision memory: show an agent what failed before
and what would justify reconsidering it, then check whether the proposed code
actually satisfies the constraints.

## How much moved?

The median single-source artifact was **1,635 bytes** for ordinary Agent Trace
and **778 bytes** for the Markdown ADR. Each forwarded artifact matched its
sender bytes within a predeclared 65,536-byte budget. The Markdown representation
was smaller in this fixture; the native format carries additional wire
structure. This is not an equivalent response-cost, token-cost or speed
comparison.

All 13 native receiver chains verified intact in the small fixture; the original
sender's events and chain were unchanged. The receiver has its own chain, not
the sender's provenance chain. These cases contain one source decision each
with an empty diff; they do not prove arbitrary or conflicting-history merges,
nor lossless transport of every possible record.

## Reproduce the experiment

Download the original [frozen cases](/research/migration-rehearsal-v1/oracle.json),
[transport protocol](/research/migration-rehearsal-v1/protocol.json),
[Python harness](/research/migration-rehearsal-v1/run.py), and
[observed JSONL receipt](/research/migration-rehearsal-v1/receipt.jsonl). The
receipt includes the 13 cases and 10 rejected malformed ADR controls. The
JSONL is synthetic, with no user repositories, credentials or model output.

Use Git and Python 3.10+ with a trusted, isolated installation or extracted wheel
of [Selvedge 0.3.22](https://pypi.org/project/selvedge/0.3.22/) from the
[tagged release](https://github.com/masondelan/selvedge/releases/tag/v0.3.22).
In a new disposable directory containing the three input files, set
`RELEASE_PATH` to that installation's site-packages or unpacked wheel directory:

```sh
PYTHONDONTWRITEBYTECODE=1 PYTHONPATH="$RELEASE_PATH" \
  python -B run.py > receipt.jsonl
```

The harness creates an exclusive `run-output` directory. The recorded run used
Python 3.12.16 and SQLite 3.55.0; its fixed date check assumes June 1, 2026 or
later. Its release wheel SHA-256 was
`5b5ae03fce4f10ceaba0f495f95688aca73f90c187cd5b3670b6d970c834e767`.
The tagged [expiry evaluator](https://github.com/masondelan/selvedge/blob/v0.3.22/selvedge/expires_when.py)
and [Agent Trace implementation](https://github.com/masondelan/selvedge/blob/v0.3.22/selvedge/exporters/agent_trace.py)
provide the version-pinned source. It generates only synthetic package metadata,
not installed competitor code. No model or network calls are needed at runtime. The separate receivers
run in a single local harness, not isolated operating-system sandboxes.

The [receipt](/research/migration-rehearsal-v1/receipt.jsonl) has SHA-256
`057ffc4bff7ef217a28548ca0a1390a492b876e04f150b91796c3236ec0049c8`.
We used scripted patches, not actual agent-generated edits. The subsequent
local event facts were written explicitly; this is not a native rename or
supersede writer test. The next question is whether retained decision context
improves real agent edits against an equal-facts baseline with the same behavior
checks. We have not established that yet.

Read the [decision-memory evaluation guide](/guides/evaluate-decision-memory/)
to separate recall, relevance and actual code behavior in your own trial.

*Selvedge engineering journal. Prepared with AI assistance.*
