---
title: Engineering journal
description: Follow Selvedge's progress on lightweight MCP, local decision memory, and continuity across tools. Released results, experiments, and proposals are kept separate.
lastUpdated: 2026-12-29
---

## Why keep a journal?

You can change editors, agents, and even programming languages. The reasons behind
your engineering choices should not have to start over each time.

Selvedge records those reasons alongside decisions and rejected approaches, where
the context is still available. This journal follows the work to make that record
more useful and portable without making the local core heavier.

**Shipped** means available in a released version. **Experiment** means evidence
exists for a candidate, but it is not released. **Proposed** means the first
implementation or acceptance test is still ahead of us.

[Download the dated evidence index (JSON)](/evidence/v1.json) or its [schema](/evidence/v1.schema.json).
The index records exact versions, measured values and denominators, comparison
conditions, and links to published limitations. Source reports remain authoritative;
an automated check is not a security audit, and the historical configuration pilot
does not show an advantage over a maintained decision file.

## December 29, 2026 (Pacific time)

### Experiment · [When a decision survives migration but the change still fails](/journal/decision-migration-rehearsal/)

A 13-case synthetic rehearsal compared independently transferred Selvedge 0.3.22
and Markdown decision records. Both preserved the same recorded facts and
matched the same review and scripted-code outcomes. Two of five expired
decisions still failed the behavior check. Download the frozen cases, harness
and receipt to reproduce the bounded comparison.

## December 28, 2026 (Pacific time)

### Engineering note · [Fix the lab before measuring agent memory](/journal/decision-lab-safe-retry/)

The Decision Lab now accepts the released 0.3.22 package and checks the
executable before creating a new, exclusive run directory. Actual 0.3.21 and
0.3.22 synthetic checks preserved all three decision facts and exact
supersession over stdio. The untouched fixture still fails explicit TSV by
design; this is compatibility evidence, not a model-behavior result.

### External evidence · AddonAudit tests Selvedge 0.3.22

The December 28 [AddonAudit report](https://addonaudit.com/addon/io-github-masondelan-selvedge/)
records eight automated passes, an offline stdio handshake listing eight tools,
and three no-argument read-only calls without errors. Read the [scope and
limitations](/journal/release-0-3-22-dense-recall/#external-smoke-test-evidence-december-28-2026).
This is not a security certification or evidence of agent adoption.

## December 26, 2026 (Pacific time)

### Shipped · [Faster recall in Selvedge 0.3.22](/journal/release-0-3-22-dense-recall/)

Dense decision histories now use indexed prior-attempt matching. A matched
synthetic CI benchmark measured lower warm stdio p95 at 1,000 and 10,000
events with unchanged checked outputs. This is released on PyPI, GitHub and
the official MCP Registry; see the [release note](/journal/release-0-3-22-dense-recall/) for actual
numbers, small-history guards and distribution limits.

### Experiment · [How much context do MCP tools advertise?](/journal/measure-mcp-context-overhead/)

Before an agent can call a server, it may need to learn the tool definitions.
We measured the published Selvedge 0.3.21 manifest at 22,432 bytes of compact JSON.
The latest draft reduces that footprint without changing the advertised tool
contracts; the effect on real agent behavior is still being evaluated.

[Read the measurement and reproduce it with Python.](/journal/measure-mcp-context-overhead/)

### Experiment · The prior-attempt lookup that became 0.3.22

[Indexed retrieval (PR #121)](https://github.com/masondelan/selvedge/pull/121)
was initially held for behavior and latency checks. A follow-up matched
[benchmark (#124)](https://github.com/masondelan/selvedge/pull/124) passed its small-history guard and preserved
checked outputs. The approach subsequently shipped in 0.3.22; read the
[release note](/journal/release-0-3-22-dense-recall/) for the evidence and its boundaries.

### Proposed · Open a project’s decision history

[Decision Explorer research milestone (#122)](https://github.com/masondelan/selvedge/issues/122)
asks what it would take to make decisions navigable from an explicitly selected
local repository. We want people to see the reasons, rejected branches, evidence,
and what needs another look, without exposing another project's data.

The proposed first slice is an offline read-only view, not a new hosted service.
It must distinguish a missing history from an empty one; Git alone cannot
recover a decision's reasoning. This is a research milestone, not a released UI.

## December 23, 2026 (Pacific time)

### Shipped · Decision portability in 0.3.21

The [0.3.21 release](https://github.com/masondelan/selvedge/releases/tag/v0.3.21)
preserves explicit links and timing for complete, unambiguous native decision
trails imported into disjoint receiver history. It also preserves `revisit_after`, `expires_when`, `constraint`, and
`stale_when` in native ordinary and session-collapsed Agent Trace round trips. Malformed or
overlapping linked trails are rejected rather than silently reinterpreted.

That is a narrower guarantee than moving arbitrary histories or knowing whether
the original reasoning was correct. See [Agent Trace interchange](/compare/agent-trace/)
for scope and limitations.

## Follow the work

Start with the [current release notes](/project/changelog/) or try the
[Decision Lab](/guides/evaluate-decision-memory/) to compare recorded rationale
with an independently checked change. The journal documents the next questions,
including mixed or negative results, as work evolves.

*Selvedge engineering journal. Prepared with AI assistance.*
