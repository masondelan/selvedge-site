---
title: Record, retrieve, and revisit a rejected approach
description: A tested Selvedge CLI example for preserving a caching rejection and reopening it when the evidence changes.
structuredData:
  type: techarticle
---

The record, recall, and explicit supersede commands below were checked against released Selvedge [0.3.22](https://pypi.org/project/selvedge/0.3.22/) in a disposable database, using a separate CLI process for each command.

To reproduce on macOS or Linux, open a separate terminal for this fixture, with Python 3.11–3.14:

```bash
set -e
cd "$(mktemp -d)"
python3 -m venv .venv
source .venv/bin/activate
python -m pip install "selvedge==0.3.22"
export SELVEDGE_DB="$PWD/.selvedge/selvedge.db"
export SELVEDGE_TELEMETRY=0 SELVEDGE_NO_UPDATE_CHECK=1
selvedge --version
selvedge init
```

Use this isolated database throughout; do not point the example at your project. Close the scratch terminal when done. For other environments, see the [installation guide](/start/quickstart/#install).

A repository can show what the code does while leaving out why an apparently reasonable alternative was rejected. A later coding session then has the implementation but lacks the reason behind it.

One useful record contains four things: the affected part of the code, the approach considered, why it was rejected, and what would justify reconsidering it. An indexed Architecture Decision Record can hold that information. The important workflow is to retrieve the relevant record before changing the code and then assess whether it still applies.

Here is the same workflow using Selvedge's explicit decision records. This is a hypothetical example, not a customer result or a claim about preventing every repeated mistake.

## Record the reason and the condition for revisiting

Suppose `src/cache.py::load_profile` reads profiles from a shared database. You consider process-local caching but reject it because one worker could keep serving an old profile after another worker updates it. The team keeps the database read until shared invalidation has been implemented and tested.

Record that decision:

```bash
selvedge log src/cache.py::load_profile reject \
  --entity-type function \
  --reasoning "Process-local caching can serve an old profile after another worker updates it." \
  --constraint "Profile updates must be visible across workers." \
  --stale-when "Shared invalidation is implemented and covered by tests."
```

The constraint explains the requirement behind the rejection. The revisit condition prevents today's reasoning from becoming a permanent rule regardless of future evidence.

An agent can record the same information through Selvedge's `log_change` MCP tool. Capture is explicit: connecting the MCP server does not automatically record every decision. Use `revert` when an implemented approach was rolled back, and `reject` for an approach that was considered and declined.

## Retrieve it before the next edit

Use a fresh CLI process (or later agent session using the same database) to query the same entity:

```bash
selvedge prior-attempts src/cache.py::load_profile --json-report
```

The isolated lookup returned one entry in `attempts` with `outcome: "rejected"`, `confidence: "exact"`, and the original `reasoning`, `constraint`, and `stale_when`. Copy that entry's `id` for the next step. The report's integrity status was `intact`. Here, “exact” describes the explicit recorded rejection, and integrity describes the checked local history; neither proves the decision is correct or still applies.

Agents can use Selvedge's `prior_attempts` MCP tool for this lookup. Selvedge also provides [native lifecycle adapters](/guides/agent-lifecycle-hooks/) for its six setup targets. Capabilities vary: review and activate the generated hooks in your client, and verify their execution separately from MCP access.

## Reconsider explicitly when the evidence changes

Before reopening the decision, check whether its original constraint still holds. For this example, update a profile through one worker and verify that a different worker reads the new value. If there is no convincing test evidence of shared invalidation, keep the rejection.

Now suppose that check passes. The old rejection should remain in history with the new reason to revisit it. Replace the placeholder below with the exact rejected entry's ID from the prior report (not an ID from another decision):

```bash
REJECTED_ID='paste-the-rejected-entry-id-here'
selvedge supersede src/cache.py::load_profile \
  --supersedes "$REJECTED_ID" \
  --reasoning "Shared invalidation now passes the multi-worker tests; reconsider the earlier rejection." \
  --constraint "Profile updates must be visible across workers." \
  --json

selvedge prior-attempts src/cache.py::load_profile --json-report
selvedge history --entity src/cache.py::load_profile --json
```

In the released CLI check, the supersede linked the exact rejected ID. The next recall reported `outcome: "reopened"`, `superseded_by` pointing to the new event, and both the original and superseding reasons. History retained the original event unchanged. A second fixture with two rejections on the same entity also left the untargeted rejection in place.

These checks verify the decision records, not a working caching implementation: the reason about passing multi-worker tests is a hypothetical input. The actual behavioral test belongs in the project before reopening its decision.

Expiry conditions and stale-history hints request review. They do not automatically decide that an approach is now safe or change its verdict.

## Keep retrieval and compliance separate

A retrieved decision is evidence for the next task. It still needs a relevance check, a current applicability check, and tests for the proposed change. Neither a decision database nor a larger instruction file guarantees that an agent will follow the record.

The practical loop is small: record the reason, retrieve it before editing, check whether it still holds, and preserve the explanation when it changes.

Want to test a changed requirement against a real code fixture? [Run the offline Decision Lab](/guides/evaluate-decision-memory/#try-the-offline-decision-lab). Its plain-file baseline needs Git and Python and does not need Selvedge or a model; the separate [released Selvedge arm](/guides/evaluate-decision-memory/#verify-the-released-selvedge-arm) checks that a fresh local MCP session retrieves the decision evidence. Neither arm demonstrates a successful agent edit without the separate behavioral check.

References: [Selvedge 0.3.22 release](https://github.com/masondelan/selvedge/releases/tag/v0.3.22), [MCP tool reference](https://selvedge.sh/reference/mcp-tools/).

## Help test later-session retrieval

Trying this in a project you control? [Join the voluntary feedback pilot](https://github.com/masondelan/selvedge/discussions/49). We want to hear about failed or confusing setup and retrieval as well as successful lookups. Read the participation and consent details before replying; the discussion is public, so share only redacted, non-sensitive notes.
