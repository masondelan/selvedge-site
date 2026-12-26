---
title: Attribution and decision memory for AI-written code
description: Compare Selvedge, AgentDiff, Origin, Git AI, BlamePrompt and Agent Trace by what they record, how they retrieve it, and what each record establishes.
lastUpdated: 2026-12-25
---

Line attribution, prompt receipts, agent-session history and explicit decision records can all help explain AI-written code. They are different kinds of evidence and often complement one another.

Selvedge records explanations that people or agents explicitly supply, during or after the work, against named entities. A recorded explanation is not proof of the original author’s intent, the correctness of a change, or complete coverage.

We maintain Selvedge. The comparison below uses source snapshots reviewed December 24 Pacific time (December 25, 2026 UTC). It is not a comparative reliability or performance test. See the broader [decision-memory landscape](/compare/decision-memory-tools/) for project journals, graph memory and architectural decision tools.

## The comparison table

| Tool | What is recorded | Retrieval and storage |
|---|---|---|
| **Selvedge** | Supplied rationale, entity paths (function, DB column, route, env var, etc.), changesets, explicit rejection/reversion and supersession | Local SQLite; CLI and MCP entity history, `prior_attempts`, constraints and revisit signals. |
| [AgentDiff (sunilmallya)](https://github.com/sunilmallya/agentdiff/blob/2b656460c71c3d1d12bf698ad132215f5c57d003/README.md) | Claude Code prompts, task context and line attribution, with LLM-assisted enrichment | Per-session JSONL and Git notes; blame JSON, log, session and tour views. |
| [AgentDiff (codeprakhar25)](https://github.com/codeprakhar25/agentdiff/blob/f9ffbd2b742826b27de7584e104da455d1635f64/README.md) | Multi-agent hook captures, commit-scoped Agent Trace v0.1 records, optional configured signing | Git refs and branch buffer; optional pre-push GitHub API and MCP cross-agent context/intent reporting. |
| [Origin](https://github.com/opsworks-co/origin-cli/blob/16351128690db6c84fd24b7876f53fc501ba027a/README.md) | Original prompt and diff receipts at agent turns, token/cost data, rework and cross-session continuity | Git notes and session records, developer queries and memory continuation briefs; optional sync. |
| [Git AI](https://github.com/git-ai-project/git-ai/blob/118f1084f47b0c8553773a4c1ad0cb7d14ab2f33/README.md) | Agent-invoked checkpoints, line attribution and associated metadata under its own Git AI standard | Git notes, CLI statistics/JSON and Git note inspection. Its README says it does not use Git hooks. |
| [BlamePrompt](https://github.com/Ekaanth/blameprompt/blob/baa0ac9c57f040ff79416c3d887f9597bbd5642a/README.md) | Prompt and response summaries, model/cost/token and file/range/receipt metadata | Git notes, optional SQLite cache, optional explicit cloud sync; VS Code/CLI search and audit JSON. |

An original prompt or session log can provide context for a reviewer. An inferred summary can be useful if it is labeled as inference. A supplied rationale can describe an alternative considered during the work, but it can also be incomplete, incorrect, or added later. Read these sources together when the distinction matters. See [recorded versus inferred reasoning](/concepts/captured-live-vs-inferred/).

## Why following the entity matters

The first question after `git blame` may be “What is the history of this column?” rather than “What is the history of this line?” Selvedge keys records to names such as `users.email`, `env/STRIPE_SECRET_KEY`, `api/v1/checkout` or `deps/stripe`. Explicitly recorded renames can link old and new identities. Git and attribution tools remain useful for inspecting the actual patch, surrounding code and provenance.

Use [git blame alongside Selvedge](/compare/git-blame/) to compare the recorded explanation with the underlying commit.

## Why a changeset can help

A billing rollout may touch tables, environment variables, routes, dependencies and functions across multiple files. In Selvedge, an explicit `changeset_id` can group these events under a named task and retrieve them later. Session and branch histories in other tools can provide useful grouping of their own. The choice depends on whether you need the conversation trail, the affected code, the structured decision history, or all three.

## Why a rejected approach matters

Before editing, an agent can ask `prior_attempts` for a recorded outcome about an entity, including a rejected approach or an implemented approach that was reverted. Review the supplied reason and whether the condition still applies; do not assume an empty result establishes that the approach was never tried.

Selvedge supports explicit supersession when new evidence warrants revisiting a decision. Available startup/lookup behavior depends on the client and adapter. A useful next step is the [worked rejection example](/guides/revisit-a-rejected-approach/), followed by an independent behavioral check. The agent may still ignore or misinterpret a retrieved record.

## Where to start

- **Need to attribute lines, find prompts and inspect agent sessions?** Start with the attribution and session tools above. Check their client coverage and privacy/sync settings.
- **Need to query recorded decisions by a specific entity?** Evaluate Selvedge and the peers on the [decision-memory comparison](/compare/decision-memory-tools/).
- **Need to review code quality or enforce rules?** Use a review tool, executable rules or a human reviewer. Attribution and memory do not replace code review.
- **Need a deterministic code graph?** See the [codebase memory MCP comparison](/compare/codebase-memory-mcp-servers/).

## Agent Trace interchange

[Agent Trace](https://agent-trace.dev/) publishes a v0.1.0 attribution-record format from January 2026. Different producers have different schemas, metadata, and ingestion behavior. For example, Git AI publishes its own [v3.0.0 standard](https://github.com/git-ai-project/git-ai/blob/118f1084f47b0c8553773a4c1ad0cb7d14ab2f33/specs/git_ai_standard_v3.0.0.md).

Selvedge supports opt-in Agent Trace v0.1.0 import/export. Its native 0.3.21 decision-state transfer contract is narrower than general trace compatibility; verify the actual receiving fields and linked history before relying on them. See [Agent Trace interop](/compare/agent-trace/).

## Sources

The table links to pinned repository documentation: AgentDiff (sunilmallya) v0.1.0, AgentDiff (codeprakhar25) v0.1.30, Origin [v0.20261129.453](https://github.com/opsworks-co/origin-cli/releases/tag/v0.20261129.453), Git AI v1.7.8, and BlamePrompt v1.0.1. The snapshots describe different capture mechanisms; the two AgentDiff projects are independent. For their current terms and compatibility, consult upstream.

Selvedge's comparison uses [v0.3.21](https://github.com/masondelan/selvedge/releases/tag/v0.3.21). See the [MCP reference](/reference/mcp-tools/) and the [CLI reference](/reference/cli/), including the fact that `selvedge stats` describes recorded calls and explanations, not unknown activity that was never logged.
