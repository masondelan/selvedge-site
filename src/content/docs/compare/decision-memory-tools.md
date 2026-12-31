---
title: Decision memory and AI coding tools, compared
description: A sourced comparison of coding-agent decision history, memory, trace capture, architecture governance and review tools, with a practical test for choosing between them.
lastUpdated: 2026-12-31
structuredData:
  type: techarticle
---

Coding agents and teams have more than one kind of memory to preserve: the code as it exists, the conversation that produced a patch, the reason an approach was accepted or rejected, and the rules a new change must satisfy.

The useful question is not which tool has the most features. It is **which record must survive a handoff, and what evidence will you need before trusting it?**

We maintain Selvedge. This is a documentation- and source-based comparison reviewed December 24 Pacific time (December 25, 2026 UTC; Second Brain added December 26; the Selvedge release, Entire Brain and adjacent migration workflows reviewed December 27; ADRFlow and Agent Memory Bridge reviewed December 31), using the specific [source snapshots below](#sources-and-scope). It is not an independent benchmark, a security audit, or a claim that one product is uniquely capable. Product features overlap, and availability may depend on a client, configuration, or plan.

## Where Selvedge fits today

Selvedge **0.3.22** is a local SQLite decision-history MCP server and CLI. Its distinctive use case is an explicitly recorded decision about an entity such as a function, database column, API route, environment variable, or dependency. A record can carry an explanation, rejected or reverted outcome, constraint, evidence reference, review condition, and explicit supersession.

- **Record and retrieve:** an agent or person calls `log_change` and later queries `prior_attempts` for the relevant entity. Empty results mean no qualifying record was found, not that the approach was never tried. The core storage and deterministic lookup need no model call.
- **Release context:** 0.3.22 improves dense prior-attempt retrieval while preserving the checked output contracts, with no new runtime dependencies or database migration. See the [release note and bounded synthetic benchmark](/journal/release-0-3-22-dense-recall/); this is not a comparison against other products or a production latency claim.
- **Reconsider:** supported dates, conditions and subsequent-change signals can surface a decision for review; they do not prove that an assumption is false or automatically reverse a rejection.
- **Transfer:** 0.3.21 native ordinary and collapsed Agent Trace transfers preserve explicit supersession targets and per-event times for complete, unambiguous linked trails into disjoint receiver history. Malformed or overlapping linked trails are rejected atomically. Foreign producer/consumer fidelity must be checked separately. This is not general lossless history merging, authenticity, or an independently verified decision passport.
- **Verify what you can:** optional integrity checks and the offline [Decision Lab](/guides/evaluate-decision-memory/#try-the-offline-decision-lab) address distinct questions. The event-chain check helps detect modification; it does not prove authorship, correctness, complete logging, or that an agent applied a decision. The Lab has independent behavioral probes for its synthetic code fixture.

Selvedge is MIT-licensed, with no account, payment card or API key required for the local core. Compatible clients may send retrieved data to their model providers; optional features and installation can involve network access. [Client adapters](/guides/agent-lifecycle-hooks/) vary; capture and retrieval are not automatic guarantees.

For the exact released scope, see [0.3.22](https://github.com/masondelan/selvedge/releases/tag/v0.3.22), the [0.3.21 transfer release](https://github.com/masondelan/selvedge/releases/tag/v0.3.21), [Agent Trace interop](/compare/agent-trace/) and the [MCP tools](/reference/mcp-tools/).

## Direct peers and adjacent tools

| Tool | What its sources describe | When to evaluate it |
|---|---|---|
| **Selvedge 0.3.22** | Explicit entity-keyed events, reject/revert and supersession history, revisit/expiry signals, local deterministic lookup, changesets and bounded native interchange. | A second agent needs the stated reason a particular code entity should or should not change, and the evidence to reconsider it. |
| **[ADRFlow](https://github.com/memvid/adrflow/blob/daa0e301e2d352397932d0a9e86b89ab1a64a69b/README.md)** | Apache-2.0; local Memvid file, explicit and agent-prompted decision capture, text search, status/category/date filters, acceptance, deprecation, supersession and Markdown ADR export. | You want an ADR-oriented MCP workflow with human-readable exports. Test whether the client offers to save decisions and whether rejected alternatives and current conditions are available on the next task. |
| **[Agent Memory Bridge](https://github.com/zzhang82/Agent-Memory-Bridge/blob/14e48d0cfefd6da3f68218631423aa03e0c4b5b1/README.md)** | MIT; shared project ADR records and revision trails, reminders to record or retrieve decisions, conflict review and optional GitHub Action. Its documented trigger coverage differs by client; the agent still performs the capture and retrieval. | You want agent-assisted upkeep of a project's decision record across clients, including reviewing changed or conflicting decisions. Test project namespacing, the actual client reminder path and the evidence carried into a new session. |
| **[PROJECTMEM v0.3.8](https://github.com/riponcm/projectmem/blob/v0.3.8/README.md)** | MIT; local append-only typed issue, hypothesis, attempt, fix, decision and note log. Explicit supersession, Git churn/staleness cues, import mapping/dry runs, and advisory precommit/edit hooks (documented as non-blocking). | You want a lightweight project journal for investigations, attempted fixes and decisions with Git-aware reminders. Compare its typed entries and handoff behavior to Selvedge's entity queries and linked transfer contract. |
| **[Repowise v0.65.0](https://github.com/repowise-dev/repowise/blob/v0.65.0/docs/layers/DECISIONS.md)** | AGPL-3.0 with separate commercial licensing; integrated code graph and governance, recorded/mined rationale and rejected alternatives, governed-file evidence, Git-change review signals, reaffirm/supersede/deprecate, tracked YAML export/import of in-force decisions and cross-repository queries. | You want decisions tied to an existing code-intelligence graph, governed files and review lifecycle. Local-only/manual workflows are available; inspect its optional models, telemetry and hosted sync settings. |
| **[Entire CLI v0.14.1](https://github.com/entireio/cli/blob/v0.14.1/README.md) + [Entire Brain v0.7.0](https://github.com/entireio/entire-brain/blob/v0.7.0/README.md)** | MIT-licensed CLI and Brain; CLI captures agent sessions/checkpoints in Git refs, supports search and resume; Brain retains durable authored or inferred facts, including past decisions, supports pre-task context and search, and offers terminal and offline graph browsing. Its verification checks retained source references rather than the correctness of a conclusion. The pinned CLI architecture describes removal of file-restoring rewind. | You need session provenance and handoff context, or durable facts derived from agent work. Check transcript push defaults/private-remote options and Brain's optional hosted sync and model-backed fact extraction before using private material. |
| **[AsDecided](https://github.com/asdecided/core/blob/afc99a024535b068cbbae3f61387f20c67f592e0/docs/federation.md)** | Apache-2.0; typed Markdown decisions, deterministic local validation, read-only MCP and a gate, plus exact content pins for inherited decision corpora with multiple parents, source-qualified overrides and conflict handling. | Different repositories or teams need reviewed decisions with explicit authority and inheritance. Federation and integrity of pinned sources address concerns beyond a single history database. |
| **[Archgate v0.63.1](https://github.com/archgate/cli/blob/v0.63.1/README.md)** | Apache-2.0; repository-local ADRs paired with executable TypeScript rules, file/line/ADR findings, CI and precommit checks. | The team needs an architectural rule enforced by a deterministic test, not merely a retrieved explanation. Existing rules and their coverage matter. |
| **[Graphiti v1.0.1](https://github.com/getzep/graphiti/blob/v1.0.1/README.md)** | Apache-2.0; temporal context graph with fact provenance, validity/invalidation and hybrid retrieval. Configured graph storage, LLM and embedding provider; local models are supported. | Information changes over time across multiple domains, and graph relationships or historical validity matter more than a compact project-specific decision log. |
| **[Second Brain 4.2.6](https://github.com/rahilp/second-brain-cloudflare/blob/installer-v4.2.6/README.md)** | MIT; shared MCP memory on a self-hosted Cloudflare Worker. Stores decisions and general context, with point-in-time recall, retained replacement history, explicit memory links, projects and personal layers plus one shared team. The `brief` tool surfaces due items, open commitments and stale memories; Memory Explorer offers read-only browsing in supported MCP Apps clients. | You want decisions and general context available across tools and devices, with visual browsing and separate sharing scopes. Check Cloudflare service and authentication requirements; for code-review decisions test entity-specific rejections, supersession and reconsideration evidence. |
| **[CodeRabbit](https://docs.coderabbit.ai/pr-reviews/review-instructions)** | PR review with repository/path instructions, knowledge-base learnings and configurable checks; review and blocking behavior depend on settings and plan. | You already review PRs and want repository conventions or automated review feedback at that stage. Inspect which learnings and checks are retained and how they affect later PRs. |
| **[jCodeMunch](https://github.com/jgravelle/jcodemunch-mcp/blob/5086bd562749f13fca91c1c21542a8321ec0ed6e/README.md)** | Local indexed symbol retrieval, call hierarchy and change-impact queries; documented network opt-outs. Free non-commercial use; paid commercial license. | The agent first needs to understand a codebase's structure and fetch relevant source. A code index and a decision log can complement each other. |
| **[projmem](https://github.com/m4ll0k/projmem/blob/b3ae44a126ef63929a8a8289128ec61eaa677251/README.md)** (m4ll0k; distinct from PROJECTMEM) | Local SQLite/tree-sitter, drift-aware typed and machine-checkable claims, live checks, selected Claude Code hook denial and advisory behavior elsewhere; PolyForm Noncommercial license (commercial licensing separate). | You want claims tested against code and an explicit hook to intervene in supported situations. Verify client coverage and the license for your use. |

These are starting points, not exclusive categories. For example, several peers already cover rejected alternatives, code-linked staleness, local-only retrieval, multi-project decisions, provenance or automated policy checks. A durable decision record does not by itself replace a policy evaluator or a PR reviewer.

For more source-navigation/session-memory products, see [codebase memory MCP servers](/compare/codebase-memory-mcp-servers/). For line attribution and prompt/response trails, see [attribution and decision memory](/compare/agent-tools/). Maintained [instruction files and ADRs](/compare/instructions-and-adrs/) are also an appropriate baseline.

## When the stack itself is changing

Modernization platforms already preserve parts of the migration record. They are adjacent to decision memory, rather than interchangeable with local MCP servers.

| Workflow | Documented continuity boundary | What to check before trusting a handoff |
|---|---|---|
| [GitHub Copilot upgrade](https://learn.microsoft.com/en-us/dotnet/core/porting/github-copilot-upgrade/overview#state-management) | Repository Markdown holds approved upgrade choices, persistent scenario guidance and per-task execution records across supported sessions and environments. | Can a different team find the earlier rejected option, its reason, the relevant source revision and the checks the next environment must rerun? |
| [AWS Transform custom](https://docs.aws.amazon.com/transform/latest/userguide/custom.html#custom-continual-learning-concept) | Curated lessons accumulated from multiple codebases can improve subsequent runs of one transformation definition. Lessons are scoped to that definition; shared account access and contributions can be configured. | Which prior lesson actually applies to this transformation, and what evidence would justify carrying its constraint into another stack or workflow? |
| Selvedge 0.3.22 | Local entity-keyed decision records and the bounded native Agent Trace transfer contract. | Can the receiving team preserve the stated reason, rejection and explicit revision, and separately revalidate the constraint against its new implementation? |

For example, an upgrade from Semantic Kernel to Microsoft Agent Framework may preserve a function's input/output contract but replace the mechanism that stores conversation history. Microsoft's [migration guide](https://learn.microsoft.com/en-us/agent-framework/migration-guide/from-semantic-kernel/) describes a tool compatibility adapter, and its [Python upgrade notes](https://learn.microsoft.com/en-us/agent-framework/support/upgrade/python-2026-significant-changes) distinguish session and history-provider changes. A passing single-process test is not evidence that history survives a restart with the new provider. Keep the requirement and its original reason visible while testing the new mechanism independently. This is an evaluation example, not a completed Selvedge migration.

Portable Markdown is a credible same-facts baseline, including the format documented by Copilot upgrade. Selvedge's [cross-stack entity mapping and migration validation](/project/roadmap/#decision-continuity-across-changing-software) remain proposed, not released. No migration platform or format here has been compared by running that example.

## Choose by the job, not by the label

| If the requirement is... | Compare... |
|---|---|
| Preserve a stated decision, rejection and later reconsideration about a specific code entity | Selvedge, PROJECTMEM, Repowise, ADRFlow, Agent Memory Bridge and maintained ADRs. |
| Carry decisions and authority across separately owned repositories | AsDecided federation, Repowise's cross-repository queries and Selvedge's bounded native transfer; test explicit links and conflict behavior. |
| Keep track of decisions and lessons when modernizing a stack | GitHub Copilot upgrade, AWS Transform custom, maintained ADRs and Selvedge's released recording and retrieval. Revalidate changed assumptions independently. |
| Recover sessions, receipts and an agent's working context | Entire CLI/Brain, Origin and other session/attribution tools. |
| Revalidate architecture or claims, or enforce an applicable rule | Archgate, projmem and configured PR checks. |
| Retrieve symbol source, impact and relationships | jCodeMunch, OpenLore, codebase-memory-mcp and Repowise. |
| Store changing general facts and relationships across agents | Graphiti, Second Brain and other general-memory systems; compare historical recall, storage and sharing boundaries. |

Check what is actually stored and what the next agent actually reads. Do not infer participation from an installed MCP server, a configured hook, a successful import or a retrieved record alone.

## A fair evaluation you can reproduce

Run the same task and provide the same decision facts to each workflow. Include an ordinary Markdown ADR or `DECISIONS.md` baseline with the same alternatives, entity names, evidence and review rules. Do not compare a richly recorded database against an intentionally incomplete file.

1. **Capture:** record one accepted approach, one rejected alternative, and the stated reason and condition that could reopen it.
2. **Handoff:** start a fresh agent or tool. Inspect whether it retrieves the correct entity/record, reason, outcome and source, without pasting the previous conversation.
3. **Apply the decision:** independently inspect the actual file diff and run behavior checks. Score retrieval separately from correct behavior and scope.
4. **Change a constraint:** arrange a case in which the old reason still holds and one in which it no longer does. Check whether each system helps preserve or reconsider the decision instead of blindly obeying or ignoring it.
5. **Check transfer:** export or share only intentionally selected synthetic records. Test preservation of explicit links, conflicting or incomplete records, and the receiver's treatment of provenance. Record unknowns rather than assuming fidelity.
6. **Measure operational cost:** installation and maintenance effort, privacy and model-provider dependencies, response size, latency, and false warnings. Do not equate the number of captured records to successful user adoption.

A concrete starting point is Selvedge's [offline Decision Lab](/guides/evaluate-decision-memory/#try-the-offline-decision-lab). Its synthetic CSV/TSV exercise checks behavior and file scope; the plain baseline does not require Selvedge. It is a bounded starting point, not comparative results for the products in this article.

## What this comparison does not claim

We do not claim that a saved explanation is the agent's original thought, an integrity digest establishes authenticity, or a product's source-described feature establishes comparative performance. The tools may be composed; define the authoritative record and the review step rather than duplicating every record in multiple systems.

Selvedge's [roadmap](/project/roadmap/) discusses future decision and verification improvements. A proposed implementation, private prototype or evaluation does not count as a shipped capability. This comparison describes the released 0.3.22 product, not a future release.

## Sources and scope

These source snapshots are linked to the claims above. Pinned commits or tagged releases establish what documentation we reviewed; they do not establish that each integration was exercised. Consult upstream for current permissions, versions, license terms and setup.

- ADRFlow: [pinned README](https://github.com/memvid/adrflow/blob/daa0e301e2d352397932d0a9e86b89ab1a64a69b/README.md) (reviewed December 31, 2026; source description only).
- Agent Memory Bridge: [pinned README](https://github.com/zzhang82/Agent-Memory-Bridge/blob/14e48d0cfefd6da3f68218631423aa03e0c4b5b1/README.md) (reviewed December 31, 2026; source description only).
- PROJECTMEM: [v0.3.8 README](https://github.com/riponcm/projectmem/blob/v0.3.8/README.md), [changelog](https://github.com/riponcm/projectmem/blob/v0.3.8/CHANGELOG.md).
- Repowise: [v0.65.0 README](https://github.com/repowise-dev/repowise/blob/v0.65.0/README.md), [decision layer](https://github.com/repowise-dev/repowise/blob/v0.65.0/docs/layers/DECISIONS.md).
- Entire: [CLI v0.14.1 README](https://github.com/entireio/cli/blob/v0.14.1/README.md), [CLI license](https://github.com/entireio/cli/blob/v0.14.1/LICENSE), [session/checkpoint architecture, pinned snapshot](https://github.com/entireio/cli/blob/360fff117acab8e1a1935e67522cd2207fb4d46f/docs/architecture/sessions-and-checkpoints.md), [Brain v0.7.0 README](https://github.com/entireio/entire-brain/blob/v0.7.0/README.md) (Brain reviewed December 27, 2026).
- AsDecided: [pinned README](https://github.com/asdecided/core/blob/afc99a024535b068cbbae3f61387f20c67f592e0/README.md), [federation](https://github.com/asdecided/core/blob/afc99a024535b068cbbae3f61387f20c67f592e0/docs/federation.md). This is a main-branch snapshot; not a version equivalence claim.
- Archgate: [v0.63.1 README](https://github.com/archgate/cli/blob/v0.63.1/README.md).
- Graphiti: [v1.0.1 README](https://github.com/getzep/graphiti/blob/v1.0.1/README.md).
- Second Brain: [4.2.6 release](https://github.com/rahilp/second-brain-cloudflare/releases/tag/installer-v4.2.6), [tagged README](https://github.com/rahilp/second-brain-cloudflare/blob/installer-v4.2.6/README.md), [changelog](https://github.com/rahilp/second-brain-cloudflare/blob/installer-v4.2.6/CHANGELOG.md), [license](https://github.com/rahilp/second-brain-cloudflare/blob/installer-v4.2.6/LICENSE) (reviewed December 26, 2026).
- CodeRabbit: [review instructions](https://docs.coderabbit.ai/pr-reviews/review-instructions), [learnings](https://docs.coderabbit.ai/knowledge-base/learnings), [knowledge base](https://docs.coderabbit.ai/knowledge-base/index); living documentation reviewed December 24 Pacific time.
- jCodeMunch: [pinned README](https://github.com/jgravelle/jcodemunch-mcp/blob/5086bd562749f13fca91c1c21542a8321ec0ed6e/README.md), [license](https://github.com/jgravelle/jcodemunch-mcp/blob/5086bd562749f13fca91c1c21542a8321ec0ed6e/LICENSE).
- projmem: [pinned README](https://github.com/m4ll0k/projmem/blob/b3ae44a126ef63929a8a8289128ec61eaa677251/README.md), [license](https://github.com/m4ll0k/projmem/blob/b3ae44a126ef63929a8a8289128ec61eaa677251/LICENSE).
- Migration workflows (living documentation reviewed December 27, 2026): [GitHub Copilot upgrade state management](https://learn.microsoft.com/en-us/dotnet/core/porting/github-copilot-upgrade/overview#state-management), [AWS Transform custom continual learning](https://docs.aws.amazon.com/transform/latest/userguide/custom.html#custom-continual-learning-concept), [Semantic Kernel to Agent Framework migration guide](https://learn.microsoft.com/en-us/agent-framework/migration-guide/from-semantic-kernel/), [Python upgrade notes](https://learn.microsoft.com/en-us/agent-framework/support/upgrade/python-2026-significant-changes).
- Selvedge: [v0.3.22 release](https://github.com/masondelan/selvedge/releases/tag/v0.3.22), [0.3.22 benchmark scope](/journal/release-0-3-22-dense-recall/), [v0.3.21 transfer release](https://github.com/masondelan/selvedge/releases/tag/v0.3.21), [native transfer contract](https://github.com/masondelan/selvedge/blob/v0.3.21/docs/agent-trace-interop.md), [CLI and MCP reference](/reference/mcp-tools/).
