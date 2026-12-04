---
title: Share decision memory between coding agents
description: Record a decision in one coding agent and retrieve it in another using the same Selvedge database, with a repeatable handoff check.
lastUpdated: 2026-12-03
---

Claude Code and Codex can hand off a saved decision in either direction when both Selvedge MCP servers open the same SQLite file. Start with one local checkout. The handoff carries the rationale and outcome recorded for an entity; it does not copy either client's chat history or sync separate databases.

## Connect two clients to one project

For example, run from the project root:

```bash
selvedge setup --agent claude-code --agent codex
selvedge doctor
```

Review the setup prompts, then restart both clients in this project. Enable the MCP server and tools; Codex must trust the project to load its project configuration. The [compatibility table](/reference/compatibility/) lists other setup targets and distinguishes MCP access from native lifecycle capabilities.

Use [`selvedge doctor`](/reference/configuration/#db-path-resolution) to check the effective database path in the project. Then check each client's MCP configuration: if either sets `SELVEDGE_DB`, make sure both resolve to the same intended file. An absolute path avoids ambiguity when the clients start in different directories. A terminal's `doctor` output describes that invocation, not a separately configured MCP process. Changing your shell environment does not update a running client; restart it after changing its MCP configuration.

The records live in SQLite, but either client can send retrieved records to its model provider. Use a non-sensitive record for the handoff check and verify the clients' data settings before retrieving private decisions.

## Run the handoff check

1. In the first client, [save a non-sensitive decision](/guides/verify-first-decision/#2-save-one-real-decision) and note the entity path and event ID.
2. Close that conversation. In a fresh session in the second client, give only the entity path and ask it to retrieve the record with `prior_attempts`.
3. Verify that the returned ID, rationale and outcome match. Do not supply the old rationale in the prompt; that would bypass the retrieval check.
4. To test more than retrieval, inspect the second client's actual diff and run an independent behavior check. Include a case where the original constraint still holds and a case where it has changed. For example, when a CSV-only exporter gains an explicit TSV requirement, it should add TSV without changing default CSV behavior or accepting unsupported formats. The [offline Decision Lab](/guides/evaluate-decision-memory/#try-the-offline-decision-lab) provides that fixture and its checks.

This establishes a handoff for the clients, versions and configuration you actually tested. It does not establish that either agent will consult history without prompting.

## After context loss or compaction

Saved database records survive the conversation boundary. Information that was never logged is not recovered by attaching Selvedge later. Retrieve relevant entities in the new session, then inspect current code and tests before continuing. Avoid loading all history merely because it exists.

## Another machine or Git worktree

A second checkout may resolve to a different database. Moving a repository does not necessarily move an ignored database, and a SQLite file committed to Git is not automatic multi-writer synchronization. Use a consistent SQLite backup process to transfer a store, keep private records in a private destination, and verify the effective path after the move. [Configuration](/reference/configuration/) and the [sharing FAQ](/project/faq/#can-i-commit-selvedge-to-git) describe the tradeoffs.

If both clients see the record but make different choices, retain that observation. Shared evidence does not imply identical behavior across models.
