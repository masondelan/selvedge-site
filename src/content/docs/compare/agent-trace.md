---
title: Agent Trace interop
description: Selvedge Agent Trace v0.1.0 import and export, decision-state preservation in v0.3.21, and cross-tool transfer limits.
lastUpdated: 2026-12-25
---

[Agent Trace](https://agent-trace.dev/) is an open wire format for AI code
attribution traces, published by Cursor as an RFC in January 2026.

The [published specification](https://agent-trace.dev/) identifies the record
format as v0.1.0 (January 2026 RFC). The documentation snapshot was reviewed
December 24 Pacific time (December 25, 2026 UTC). Selvedge vendors the schema;
other tools can choose different formats or ignore producer-specific metadata.
The schema URL's path is not a separate declaration of the record version.

Since **v0.3.9**, `selvedge export --format agent-trace` and `selvedge import
--format agent-trace` support exchanging Agent Trace **v0.1.0** records.
Agent Trace is a wire format; Selvedge provides explicit recording + query tools
and can emit it, with no runtime dependency on the upstream project.

## Why both layers exist

Agent Trace standardizes the **transport** — how attribution data crosses tool
boundaries. It doesn't prescribe how individual agents capture that data, and it
doesn't provide a query layer.

Selvedge provides both recording and retrieval:

- **Capture** — the MCP-server contract that agents call as they work
- **Query** — the CLI + MCP read tools (`blame`, `diff`, `history`, `changeset`,
`search`)

The two layers are orthogonal. You can have Selvedge without Agent Trace (you do, by
default). You can have Agent Trace without Selvedge (consume from another producer).
The format makes recorded history portable, but the receiver must preserve the
metadata needed to recreate the decisions.

## What `selvedge export --format agent-trace` emits

Selvedge conforms to the **real** Agent Trace v0.1.0 record shape: line ranges live
*inside* each file's `conversations[]`, wrapped in a `tool` / `vcs` envelope, with all
Selvedge-specific data under the reverse-domain `metadata["dev.selvedge"]` namespace
(there is no top-level `contributors[]` or `extensions`). The full mapping is in
[`docs/agent-trace-interop.md`](https://github.com/masondelan/selvedge/blob/main/docs/agent-trace-interop.md).

```json
{
  "version": "0.1.0",
  "id": "<uuid>",
  "timestamp": "<rfc3339>",
  "vcs": { "type": "git", "revision": "<sha>" },
  "tool": { "name": "selvedge", "version": "<v>" },
  "files": [
    {
      "path": "<repo-relative path>",
      "conversations": [
        { "contributor": { "type": "ai" }, "ranges": [ { "start_line": 42, "end_line": 67 } ] }
      ]
    }
  ],
  "metadata": { "dev.selvedge": {} }
}
```

The mapping from a Selvedge `ChangeEvent`:

- `git_commit` → `vcs.revision` (`vcs.type = "git"`)
- producer identity → `tool = { name: "selvedge", version }`
- `agent` → `conversations[].contributor.type` (`ai`, else `unknown`); the agent *name* lands in `metadata["dev.selvedge"].agent`. `model_id` is **not** fabricated — Selvedge stores an agent name, not a models.dev id
- `entity_path` (file-typed) → `files[].path`; `diff` → `conversations[].ranges[]` via unified-diff hunk extraction
- `entity_path` (non-file: column, env var, dependency, route) → `metadata["dev.selvedge"].entity` with an empty `files[]` — no native Agent Trace concept
- `change_type`, `reasoning`, `session_id`, `changeset_id`, `project`, extra `metadata` — all under `metadata["dev.selvedge"]`

**Honest fidelity.** Entity-level events (a DB column, env var, dependency) and
migration-imported events have no line range, so they carry
`metadata["dev.selvedge"].range_unknown: true` and an empty `files[]` rather than a
fabricated `[1, 1]` placeholder. `--ndjson` streams one record per line for large
histories; `--collapse-by-session` merges a session's events into a single record.

## Decision-state preservation in v0.3.21

Ordinary and collapsed native Agent Trace export/import now carry
`revisit_after`, `expires_when`, `constraint` and `stale_when`. An overdue
rejection remains visible in the receiving store's stale-decision report.
A complete, unambiguous native decision trail can be transferred into a
receiver with disjoint history while retaining explicit supersession targets
and per-event timestamps. In collapsed exports, timestamps remain attached to
individual events rather than only the session. The importer maps the target
identity to its corresponding receiving event instead of guessing which verdict
to reopen.

Malformed or overlapping linked trails fail atomically, without writing a
partial linked trail. Older exports without target identities cannot recover
those original links. This does not guarantee arbitrary history merges, the
completeness of a supplied export, or the authenticity of its contents.
See the [released transfer contract](https://github.com/masondelan/selvedge/blob/v0.3.21/docs/agent-trace-interop.md#explicit-supersession-and-collapsed-timestamps).

## Cross-tool observability

The local SQLite file is the canonical store. `selvedge export --format agent-trace`
is an opt-in way to carry saved history in a documented format. Foreign producers
import on a best-effort basis, and foreign consumers may ignore Selvedge-specific
metadata. Verify the fields and outcomes in the receiving tool before relying on
an exchanged record. Format support alone is not evidence that an observability,
agent, or audit product integrates with Selvedge.

## Why not just use Agent Trace directly?

You can. If you have a tool that already speaks Agent Trace and you don't need the
local query layer, skip Selvedge.

Consider Selvedge alongside your existing trace workflow when:

1. **You want recorded-explanation checks.** Agent Trace does not prescribe
reasoning-quality validation. Selvedge can flag weak or empty supplied explanations
via `selvedge stats`; this does not verify their truth or original timing.
2. **You want changesets.** Agent Trace v0.1.0 doesn't define first-class changeset
semantics. Selvedge does, and carries them in
`metadata["dev.selvedge"].changeset_id`.
3. **You want entity-oriented CLI queries.** `selvedge blame`, `selvedge diff`,
and `selvedge changeset` operate on recorded entity events. Other trace tools
can provide their own query interfaces.
4. **You need a local decision store.** Selvedge core storage/query use local
SQLite, but connected agents can send retrieved context to model providers.

## Released support and proposed roadmap

The v0.4.x and v1.0.0 entries below are planned, not released capabilities.

- **v0.3.x** — Selvedge native MCP + CLI interface
- **v0.3.9** — `selvedge export --format agent-trace` **and** `selvedge import --format agent-trace` shipped (Agent Trace v0.1.0, opt-in and additive). Selvedge both emits and ingests Agent Trace v0.1.0; import is best-effort for foreign producers.
- **v0.3.12** — `selvedge import --format git-notes` — read-only one-way reader for Git-Notes-style attribution (interop, not substitute).
- **v0.3.21** — scoped native decision-state preservation and atomic linked-trail validation, as described above.
- **v0.4.0** — PostgreSQL backend + the MCP tool-rename/consolidation
- **v0.4.1** — HTTP transport + auth (Phase 3.1)
- **v1.0.0** — webhook events on schema changes, optional Agent-Trace-native push to a remote sink

## Where to read more

- [**Agent Trace spec**](https://agent-trace.dev/) — the published v0.1.0 specification
- [**Selvedge → Agent Trace mapping doc**](https://github.com/masondelan/selvedge/blob/main/docs/agent-trace-interop.md) — the shipped mapping + design notes
- [**Attribution and decision memory →**](/compare/agent-tools/) — compare trace and decision records.
- [**Decision-memory tools →**](/compare/decision-memory-tools/) — compare overlapping memory and governance approaches.
