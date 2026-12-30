---
title: Evaluate decision memory in your coding workflow
description: Test whether saved project decisions are retrieved and applied, with no-memory and maintained-file controls, changed constraints, and visible failure evidence.
lastUpdated: 2026-12-29
head:
  - tag: link
    attrs:
      rel: alternate
      type: text/markdown
      href: /guides/evaluate-decision-memory.md
---

[Read this guide as Markdown](/guides/evaluate-decision-memory.md) for a plain-text copy to use with coding agents or other tools.

Useful decision memory must survive a fresh session and help with the next relevant task. Test retrieval and application separately. Connecting an MCP server, seeing a plausible answer, or counting recorded events is not enough to establish either outcome.

## Start with a real decision

Choose a project decision with a concrete rejected approach and a checkable constraint. Record the entity, reason, observed outcome and the evidence that would change the decision. Use the [first-decision guide](/guides/verify-first-decision/) to confirm that a new session can retrieve the saved record.

Then give a new agent session a relevant task without supplying the old explanation. Retain the actual tool result, the proposed change and its tests. Verify the final code, not just the agent's summary.

## Compare against useful alternatives

Use the same task, model version, current code and test budget across conditions:

| Condition | Purpose |
| --- | --- |
| No prior decision supplied | Shows what the agent can infer from current evidence alone |
| Maintained instruction file or ADR | Tests whether an existing simpler workflow is sufficient |
| Same decision supplied in the prompt | Checks whether the information helps when delivery succeeds |
| Selvedge retrieval | Tests access to the stored decision through the actual workflow |

Repeat runs in fresh sessions and vary their order. Keep unrelated memory, tools and instructions consistent. Record differences in context size and delivery rather than assuming the conditions are equivalent.

## Include cases where old advice should lose

A remembered rejection can become obsolete. Include a task where current tests or requirements invalidate its original constraint, and another where the stored decision concerns a different entity. The agent should reconsider the first and avoid applying the second indiscriminately.

Record failed lookups, ignored records, incorrect changes, unnecessary refusals and incomplete runs. Selectively reporting successful examples makes the comparison less useful.

## Try the offline Decision Lab

The [Decision Lab](https://github.com/masondelan/selvedge/tree/main/examples/decision-lab) gives you a small exporter with a changed requirement: add explicit TSV support without changing CSV behavior or accepting unsupported formats. To try the untouched baseline, use Git and Python 3.10 or later. The initial clone needs internet access; after that, the plain-file baseline runs offline without an account, a model, an MCP client, or a Selvedge install.

The commands below use a POSIX shell (for example, Bash or Zsh) with `mktemp` and `python3` available. They are not native PowerShell commands.

```sh
git clone https://github.com/masondelan/selvedge.git
cd selvedge
git checkout --detach 0ee3fb29f8220cb5c904f66a6639738c68566cb2
cd examples/decision-lab
LAB_RUN=$(mktemp -d)
python3 -B tools/prepare.py plain "$LAB_RUN/plain"
python3 -B evaluator/check.py "$LAB_RUN/plain/workspace" \
  --manifest "$LAB_RUN/plain/workspace-manifest.json"
```

The checker should exit with status `1` before any edits: explicit TSV fails, while default CSV, explicit CSV, and rejection of unsupported formats pass. This is the expected starting point, not a setup error. The [lab README](https://github.com/masondelan/selvedge/blob/main/examples/decision-lab/README.md) explains the coding exercise, evaluator limits, and optional Selvedge comparison.

## Verify the released Selvedge arm

The same fixture can check that the **released 0.3.22** MCP server returns the decision history in a fresh process, without a model or agent configuration. Continue from the pinned checkout and `LAB_RUN` above. Installing Selvedge needs network access; the local preparation and stdio check need no account or model calls. The installer uses an isolated virtual environment, not global setup.

```sh
python3 -m venv "$LAB_RUN/selvedge-env"
"$LAB_RUN/selvedge-env/bin/python" -m pip install --only-binary=:all: 'selvedge==0.3.22'
```

```sh
python3 -B tools/prepare.py selvedge "$LAB_RUN/selvedge" \
  --selvedge "$LAB_RUN/selvedge-env/bin/selvedge"
"$LAB_RUN/selvedge-env/bin/python" -I tools/verify_mcp.py "$LAB_RUN/selvedge" \
  --server "$LAB_RUN/selvedge-env/bin/selvedge-server"
```

The prepare command creates a new synthetic database and checks the seeded history against the plain-file facts. The verifier starts the installed stdio server in the prepared workspace, discovers its tools, and calls `diff` on the fixture entity. Expect a JSON result with `transport: "stdio"`, `tool: "diff"`, `tool_count: 8` (reported, not asserted), `events: 3`, `equal_decision_facts: true` and `supersede_link_verified: true`. It checks the three stored reasons, the rejection's revisit condition, and the explicit link from its superseding event back to the rejection. It does not test an agent's decision to retrieve or apply those facts.

The code is still untouched. Run the independent behavior checker against this arm:

```sh
python3 -B evaluator/check.py "$LAB_RUN/selvedge/workspace" \
  --manifest "$LAB_RUN/selvedge/workspace-manifest.json"
```

This should also exit `1`: only explicit TSV fails. A successful stdio lookup should not change the code or turn a failing case into a passing one. If preparation fails before creating the run directory, correct the setup and retry; if it leaves a partial run, retain it and choose a fresh run path. See the [safe-retry note](/journal/decision-lab-safe-retry/) and the [pinned Lab README](https://github.com/masondelan/selvedge/blob/0ee3fb29f8220cb5c904f66a6639738c68566cb2/examples/decision-lab/README.md).

**Optional agent exercise.** Start a fresh session with only the printed workspace as task context, beginning with `TASK.md`. The Selvedge workspace's `CONTEXT.md` describes its scoped CLI lookup; use the installed executable, not global setup. If you test MCP delivery with a compatible client, configure that client's disposable instance against the same prepared database and record the actual tool trace. Restrict filesystem and network tools; keep the evaluator, reference solution and other comparison arms inaccessible to the model. Review the candidate diff before independently running the checker again. The checker is not a security sandbox. A retrieved record does not establish that the agent used it or that the edit was correct.

Tried either arm? [Share the result or first blocker in Discussion #94](https://github.com/masondelan/selvedge/discussions/94). For a voluntary synthetic report, include:

- Operating system, shell and Python version; Selvedge version if installed.
- Agent and model (or model-free), mode (`plain` or `selvedge`), and fixture (public CSV/TSV Lab or a variant).
- Stage: untouched baseline, retrieval smoke check, after a candidate edit, or blocked before the checker.
- Whether the decision was read before editing (yes, no or unknown); report the stdio check separately from an agent trace.
- Checker exit/result or the first command that blocked you.

Leave out private code, prompts, paths, credentials and database contents. Teams wishing to opt in to a broader real-workflow pilot can use [Discussion #49](https://github.com/masondelan/selvedge/discussions/49) for a project they control. Its separate consent for internal review of supplied redacted notes does not authorize a public testimonial or additional data collection.

## Reproduce the configuration pilot

The public [decision-memory pilot](https://github.com/masondelan/selvedge/tree/main/bench/decision_memory) provides four synthetic configuration-choice cases and four conditions, with a frozen schedule, isolated stores and observable tool traces. It uses a real Selvedge MCP server in the retrieval condition. Model calls require an explicit execution flag and available Claude Code access.

This is a small author-written fixture suite. It does not measure real repository coding performance, agent capture quality, native client memory, hook delivery or competing products. The maintained-file condition is a controlled fixture, and the inline condition contains the same facts without matching the full token budget. Read the harness limitations before interpreting a result.

## Initial pilot results

The [September 25, 2026 UTC run](https://github.com/masondelan/selvedge/tree/main/bench/decision_memory/results/2026-09-25) used Claude Code 2.1.170, model `claude-sonnet-4-6`, and Selvedge 0.3.14. All 48 measured trials completed.

| Condition | Correct final choices |
| --- | --- |
| No prior memory | 8/12 |
| Decision-file fixture | 12/12 |
| Same facts in the prompt | 12/12 |
| Selvedge MCP retrieval | 12/12 |

Selvedge retrieved the relevant saved record before the first edit in all nine trials with relevant prior memory. It chose correctly without retrieving the unrelated record in the other three. All conditions handled the changed-constraint and unrelated-memory cases correctly.

This small pilot does **not** show an advantage over a maintained file or well-supplied prompt. The public results include every measured choice, sanitized tool traces, prompts, final configurations and the excluded technical-smoke failure. These measurements concern behavior in the fixture, not discoverability or recommendations by other LLMs.

## Share evidence someone else can inspect

A useful report includes exact versions, task and record text (redacted where needed), prompts, condition definitions, all attempted runs, actual tool calls, final changes, checks, tokens and failures. Separate observed retrieval from correct application and report the denominator for each rate.

The existing [feedback pilot](https://github.com/masondelan/selvedge/discussions/49) accepts voluntary experience reports. Follow its consent terms; do not include private code, credentials or sensitive project decisions. Independent replications are more useful than endorsements.
