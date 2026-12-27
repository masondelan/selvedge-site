---
title: Roadmap
description: Selvedge's released decision-memory capabilities, current experiments and proposed direction for decision continuity across agents, tools and stacks.
lastUpdated: 2026-12-26
---

**Planning update: December 26, 2026 (Pacific time).** This updates the October 1
baseline without retiring the earlier architecture proposals. For released
behavior, see [What's New](/project/changelog/); for dated evidence and
experiments, follow the [engineering journal](/journal/).

The long-term direction is **decision continuity across agents, tools and stacks**.
When a team changes coding agents or migrates software, the reasons behind its
decisions, rejected alternatives and constraints should remain inspectable.
The goal is to identify which decisions still apply, which need fresh evidence
and which cannot transfer. Selvedge records and retrieves stated decisions today;
automatic cross-stack entity mapping and migration validation are research
questions, not released capabilities.

We prioritize a lightweight local core, explicit provenance and independently
checked outcomes. Work below has no promised release date or version. The
[architecture plan](https://github.com/masondelan/selvedge/blob/main/docs/architecture.md)
keeps the detailed designs, dependencies and acceptance criteria.

## Shipped

[v0.3.22](https://github.com/masondelan/selvedge/releases/tag/v0.3.22) improves dense prior-attempt
retrieval without adding runtime dependencies or migrations. Its matched
synthetic benchmark and limitations are in the [engineering release note](/journal/release-0-3-22-dense-recall/).

v0.3.21 improves scoped Agent Trace decision-state preservation and validation.
See [the release highlights](/project/changelog/#v0321--2026-12-24) for the exact scope.

**v0.3.16 makes recorded decisions easier to inspect and use in review.**

- **Decision ledger:** `selvedge ledger` shows actor/session attribution,
  explicit cross-agent revisions and snapshot chain verification. Actor labels
  are self-reported; a valid chain does not authenticate them.
- **Optional GitHub review comments:** the
  [review-context Action](https://github.com/masondelan/selvedge/blob/v0.3.16/docs/review-context.md)
  surfaces recorded history for changed files from a publication-approved base
  database. It must be enabled explicitly; it does not include decisions first
  recorded in the unmerged PR.
- **Client diagnostics:** `selvedge doctor --agent CLIENT` checks project hook
  configuration, executable availability and the bypass setting. A configured
  hook still needs activation and verification in its client.
- **A second published pilot:** 24 synthetic trials comparing no memory with
  injected Selvedge records, including stale and unrelated-memory controls.

The preceding releases delivered explicit six-client setup and a disposable demo
(v0.3.12), stale-decision corrections (v0.3.13), the MCP seven-day query-window fix
(v0.3.14), and five additional native lifecycle adapters plus the first 48-trial
pilot (v0.3.15). SQLite and the eight-tool MCP surface remain in place.
See [What's New](/project/changelog/) for the full release history.

## Next priorities

### Decision continuity across changing software

**Proposed direction, not a shipped migration tool.** The released
[Agent Trace transfer contract](/compare/agent-trace/) covers complete,
unambiguous native trails entering disjoint receiver history. It does not map
old entities to new systems, prove that the original explanation is accurate,
or establish that a migrated constraint remains valid. Explore explicit
transfer mapping and revalidation receipts, with fair same-facts decision-file
comparators and evidence gaps visible to a human reviewer.

### Make the record easier to inspect

**Proposed: local Decision Explorer.** [Research issue #122](https://github.com/masondelan/selvedge/issues/122)
describes an opt-in, local view from an explicitly selected repository or
scoped decision snapshot. The first slice would link recorded decisions,
rejected alternatives and revisions in a searchable list and woven timeline.
It would distinguish empty history from incomplete or failed reads, show scope
and evidence gaps, and never silently open a different project's database.
Keyboard and mobile interaction, isolation and a same-facts list comparator
are acceptance gates. A visual prototype is not a released product.

### Keep MCP setup and retrieval lightweight

**Ongoing experiment and shipped work.** Two engineering directions remain
separate:

- [Compact tool descriptions (#119)](https://github.com/masondelan/selvedge/pull/119)
  preserves the eight advertised tool contracts while measuring static
  definition footprint. See the reproducible
  [MCP context overhead note](/journal/measure-mcp-context-overhead/).
  Smaller metadata is not a measurement of billed model usage, agent correctness
  or actual latency.
- [Prior-attempt retrieval indexing (#121)](https://github.com/masondelan/selvedge/pull/121)
  shipped in v0.3.22 after synthetic matched comparisons. The
  [release note](/journal/release-0-3-22-dense-recall/) reports the measurements and boundaries; it
  does not establish production latency or model-token savings.

The shipped retrieval change adds no runtime dependency or schema migration;
the separate compression draft is not shipped. The
local [Decision Lab](/guides/evaluate-decision-memory/) remains a way to
evaluate application of recorded decisions independently of a successful lookup.

### Verify hooks in real clients

The native adapters are shipped. The next step is broader evidence that each
supported lifecycle event actually runs in each client and version: startup
context, watched edits, lookup/retry behavior and compaction notifications where
supported.

The [hook guide](/guides/agent-lifecycle-hooks/) distinguishes protocol tests
from observed client behavior. One Codex edit-gate/lookup/retry path has been
observed; startup/compaction and the other four new clients still need native
end-to-end validation. Windsurf/Cascade supports edit and command checks, without
the startup and compaction events available in the other adapters. Compaction
notifications are advisory, not automatic model context injection.

### Expand the evaluation

Both published pilots are small synthetic configuration-choice experiments.
The 48-trial pilot tied Selvedge, a decision-file fixture and inline facts at
12/12 correct choices each. The 24-trial injection pilot observed 4/6 eligible
rejected-path repeats without memory and 0/6 with injected records. These results
do not establish general coding performance or superiority over maintained files.

The remaining evaluation work includes real repository tasks, token-matched
baselines, capture and write-time costs, native delivery versus tool retrieval,
and file-level versus entity-level memory. Publish mixed and negative results
alongside positive results. See the [evaluation guide](/guides/evaluate-decision-memory/)
and [full pilot methods and results](https://github.com/masondelan/selvedge/tree/v0.3.16/bench/decision_memory).

### Design authenticated remote access

Today, agents on the same host can point at one local SQLite store. Remote
agents need an explicit relay; Selvedge does not yet provide an authenticated
remote service. A live SQLite WAL database should not be shared through a
network filesystem or file-sync service.

The next design must settle the client transport, authentication and actor
identity, project permissions, credential rotation and storage for concurrent
remote writers. The architecture plan's REST/API-key and PostgreSQL proposals
are inputs to that work; remote MCP compatibility is a separate design choice.
Local stdio access will remain part of the design. See
[sharing memory between agents](/guides/share-memory-between-agents/).

## Planned, without a release assignment

| Area | Remaining work and gate |
| --- | --- |
| Verifiable claims and interop | Git Notes import, no-network and retention code-path tests, git-import provenance and re-derivation checks. The MCP context-cost CI guard and event hash chain already ship. |
| Local cross-repo reads | An explicit link registry, per-project allowlists and read-only CLI queries. Add MCP parameters only after CLI usage shows demand; writes remain scoped to one project. |
| Developer reporting | Proposed `audit`, `digest` and `pr-comment` commands, plus a client-version compatibility contract. Reassess overlap with the shipped ledger, review Action and diagnostics before adding more interfaces. |
| Recovery | A `repair` salvage command only if reported corruption cases justify it. `backup` and `verify` already ship. |
| Standards participation | Separate follow-up after the review workflow, with no version assigned. |

Earlier roadmap entries assigned these features to v0.3.12–v0.3.16. Those
assignments are retired: the versions shipped different work, listed above.
The proposed commands and cross-repo capabilities are not available today.

## Later architecture and hosted work

The proposed v0.4.x cycle groups potentially breaking changes: a storage backend
interface and PostgreSQL option, an MCP tool-surface review, and tool-name
migration with a deprecation path. Authenticated HTTP access needs its own
protocol-level tests and design review. These are proposed groupings, not a
committed release schedule.

A hosted platform would build on that foundation: a dashboard, team/org
management, permissioned cross-user queries, per-tenant retention and webhooks.
Local cross-repo reads are a separate proposal and have not shipped either.
Agent Trace import/export already shipped in v0.3.9; it is not a future milestone.

## Product boundaries

Selvedge core keeps deterministic output and makes no model calls. It records
explicit decisions instead of asking another model to infer private reasoning
from diffs. It does not replace git or become a general source-code parser.

Track delivered behavior in [What's New](/project/changelog/), detailed design
work in the [architecture plan](https://github.com/masondelan/selvedge/blob/main/docs/architecture.md),
and bugs or feature requests in [GitHub issues](https://github.com/masondelan/selvedge/issues).
