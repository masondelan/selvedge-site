---
title: Database paths and configuration
description: How Selvedge resolves the SQLite database path, shares decision history safely, and applies environment variables and project configuration.
---

Selvedge has very few knobs by design. Since v0.3.10 the settings live in a first-class
`.selvedge/config.toml` (see [below](#selvedgeconfigtoml)), with environment variables
and CLI flags layered on top of it in a canonical precedence order. v0.3.11 adds no new
keys — the surface below is current.

## DB path resolution

Three sources, in order:

1. **`SELVEDGE_DB` environment variable** — explicit override. Wins everything.
2. **Walk-up from CWD** — the first `.selvedge/selvedge.db` found by walking up the
   directory tree from where `selvedge` (or the MCP server) was launched.
3. **`~/.selvedge/selvedge.db`** — global fallback. A one-time stderr warning is
   printed when this path is selected; suppress with `SELVEDGE_QUIET=1`.

`get_db_path` requires the DB **file** to exist, not just the `.selvedge/` directory. A
stray empty `.selvedge/` upstream won't hijack resolution.

`selvedge.config.resolve_db_path()` returns both the resolved path AND which precedence
step matched (`env`, `walkup`, or `global`). `selvedge doctor` uses this so the "which
DB are we using?" answer is unambiguous.

### Doctor exits zero but my decision is missing

A zero exit from `selvedge doctor` means no check reported `FAIL`. Warnings can still
be present. An existing database selected through `SELVEDGE_DB` can also look healthy
while pointing to the wrong project. In Selvedge 0.3.22, a missing database can report
`Schema version` as `WARN` rather than fail the command.

From your intended project directory, first check the working directory and override.
These shell commands do not write files (Bash or Zsh):

```bash
pwd
printf 'SELVEDGE_DB=%s\n' "${SELVEDGE_DB:-<unset>}"
test -f .selvedge/selvedge.db && echo 'Project database exists'
```

Then run `selvedge doctor --json` and inspect the `Database path` check, including its
resolution source. The diagnostic is not a strictly read-only filesystem operation:
on 0.3.22 it can create the parent directory for an override or global fallback, even
when no database exists. Do not initialize a new database to recover missing history.

If the override is unintentionally selecting a different store, correct it for the
intended session or client. After checking that the replacement path belongs to the
project, restart the client if its configuration changed. Confirm both sessions resolve
the same existing database, then replace the example below with your saved entity key:

```bash
selvedge history --entity 'src/export.py::write_rows' --json
selvedge prior-attempts 'src/export.py::write_rows' --json-report
```

Use `history` to inspect recorded events. Its entity filter matches a prefix and it
returns up to 50 entries by default; check the exact entity, saved record ID and
reasoning. `prior-attempts` is narrower by default: it surfaces high-confidence
rejections, reversions and standalone verdicts, not every ordinary decision.
`--all` widens recall but is not a complete history query. The recall command records
local tool use, so it is not a filesystem-read-only probe.

A `query_status` of `no_match` with `integrity.status` of `intact` is possible: the
local chain check does not establish that the queried store or entity is the one you
intended, or that the record qualifies for that recall query. Neither history nor
recall proves that a client activated its hooks or that an agent used the record.
For those checks, see [verify your first decision](/guides/verify-first-decision/)
and [agent lifecycle hooks](/guides/agent-lifecycle-hooks/).

### smolagents returns only one decision record

First confirm the selected database. In a [December 30, 2026 follow-up compatibility report](https://github.com/huggingface/smolagents/discussions/3624#discussioncomment-20899277), MURAD135 tested the Decision Lab with Selvedge 0.3.21 and 0.3.22, smolagents 1.26.2, mcpadapt 0.1.20 and MCP Python SDK 1.30.0 (Python 3.12.16, Debian 13.7 x86_64). Across four prepared databases and 24 separate adapter connections, all eight explicit structured-output calls preserved the three records, all returned fields and both supersession endpoints. Explicit text mode and omission both returned only the first record. The adapter warned about multiple content items; omission also produced a future-default warning. Warnings may not be visible in every client. Reconnection preserved the structured result; the event records and workspace manifests were unchanged.

[smolagents 1.26.2](https://github.com/huggingface/smolagents/blob/v1.26.2/src/smolagents/mcp_client.py) defaults to text mode. Set `structured_output=True` on `MCPClient` itself: [mcpadapt 0.1.20](https://github.com/grll/mcpadapt/blob/v0.1.20/src/mcpadapt/smolagents_adapter.py) then returns available structured content instead of selecting the first text item.

In our separate 0.3.22 raw SDK check, eight nonempty replies preserved all three records; two no-match replies had empty content and result lists. The independent follow-up tested nonempty adapter replies, not the no-match adapter path. The pinned adapter source checks empty content before structured data. Selvedge's maintainers have not independently run either 0.3.22 smolagents adapter path.

For a model-free reproduction, first prepare the [released Decision Lab arm](/guides/evaluate-decision-memory/#verify-the-released-selvedge-arm). Use a separate client environment with `smolagents[mcp]==1.26.2`, `mcpadapt==0.1.20` and `mcp==1.30.0`. In a synchronous script, construct `params` using the same `StdioServerParameters` as the pinned Lab's `tools/verify_mcp.py`: its absolute server path, synthetic workspace and explicit database override. Then run:

```python
from smolagents import MCPClient

with MCPClient(params, structured_output=True) as tools:
    diff = next(tool for tool in tools if tool.name == "diff")
    response = diff(entity_path="export.py")
rows = response.get("result") if isinstance(response, dict) else None
if not isinstance(rows, list) or len(rows) != 3:
    raise RuntimeError("Expected three decision records")
by_kind = {row["change_type"]: row for row in rows}
if set(by_kind) != {"reject", "modify", "supersede"}:
    raise RuntimeError("Missing decision kind")
rejected, superseding = by_kind["reject"], by_kind["supersede"]
if (len({row["id"] for row in rows}) != 3
    or any(row["entity_path"] != "export.py" for row in rows)
    or superseding["supersedes"] != rejected["id"]
    or rejected["superseded_by"] != superseding["id"]):
    raise RuntimeError("Missing exact supersession endpoints")
print("Three records and both link endpoints present")
```

Compare all fields with the raw SDK for full parity. Without structured data, the adapter may still select just the first item; inspect raw SDK content and its structured result before concluding history is missing. The probe records local tool use. These transport checks do not establish agent reasoning or correct edits.

## Environment variables

| Variable | Default | Effect |
|---|---|---|
| `SELVEDGE_DB` | unset | Path to a specific SQLite file. Overrides walk-up + global. |
| `SELVEDGE_LOG_LEVEL` | `WARNING` | `DEBUG` / `INFO` / `WARNING` / `ERROR`. Controls the `selvedge.*` logger namespace. |
| `SELVEDGE_QUIET` | unset | If set, suppresses the one-time stderr warning when the global fallback DB is used. |
| `SELVEDGE_HOOK_DISABLE` | unset | **v0.3.9.1.** If `1`, the PreToolUse enforcement hook (`selvedge-hook pretooluse`) bypasses and allows every tool call for that shell. |
| `SELVEDGE_DESTRUCTIVE` | unset | **v0.3.10.** **Required** for the one command that can permanently delete events (`selvedge prune --include-events`) — it must be set in the environment AND the command confirmed at the prompt. Neither gate alone is enough. |

### Enforcement-hook config — `.selvedge/config.toml` `[hook]` (v0.3.9.1)

The PreToolUse enforcement hook installed by `selvedge setup` reads one optional block. If
the file or block is absent, sensible defaults apply; a malformed file falls back to the
defaults rather than failing.

```toml
[hook]
# Which paths the hook treats as schema/migration territory. Replaces the
# defaults: **/migrations/**, **/alembic/**, **/schema*, **/*model*, **/*.sql
watch_globs = ["**/migrations/**", "db/**/*.sql"]
```

The `[hook]` block is deliberately separate from the first-class settings
[below](#selvedgeconfigtoml) — the hook cannot afford the config layer's import cost on
its hot path, so it reads this one block directly.

### Optional extras

`pip install "selvedge[semantic]"` (v0.3.9.1) adds the local embedding backend (model2vec)
used by `selvedge index` and `prior-attempts --fuzzy`. It is strictly optional — the core
never imports it, and Selvedge works identically without it (fuzzy queries fall back to
substring matching).

The destructive-action opt-in (v0.3.10) is a deliberate footgun defense — the most common
way event-deleting commands get triggered by accident is through `--yes` flags in cron
jobs or non-interactive scripts. `SELVEDGE_DESTRUCTIVE=1` is the second factor that
prevents that, gating `selvedge prune --include-events` behind both the env var and an
interactive confirmation: `--yes` in a cron entry defeats a prompt, and a shell profile
defeats an env var, so it takes both.

## Per-project initialization

```bash
cd your-project
selvedge init
```

Creates `.selvedge/selvedge.db` in the current directory, writes the schema, and
records the bootstrap migration. This is the canonical place to put a DB.

`.selvedge/` lives next to your code, not in a hidden home folder, so:

- It's checked-out alongside the project (or `.gitignore`d, your call)
- Walk-up finds it from any subdirectory
- Multiple projects on the same machine don't share a DB unintentionally

## Logging

All library modules log under the `selvedge.*` namespace. Entry points (`selvedge`
CLI, `selvedge-server` MCP) call `configure_logging()` once at startup.

Set `SELVEDGE_LOG_LEVEL=DEBUG` to see:

- DB connection lifecycle
- Migration runs
- Tool-call telemetry writes (and any swallowed errors from telemetry — these never
  crash the parent tool, but they do log under `DEBUG`)
- WAL pragma application

`record_tool_call()` exception handling still swallows errors so telemetry failures
never crash the parent tool, but everything routes through `logger.exception("…")`
so the failure is visible at `DEBUG`.

## Concurrency tunables

You probably don't want to change these, but for reference:

| Setting | Default | Where |
|---|---|---|
| WAL mode | on | Set on every connection |
| `busy_timeout` | 5000ms | `PRAGMA busy_timeout` on every connection |
| Connection-with-retry attempts | 5 | `selvedge.storage._with_retry` |
| Backoff cap | 1s | exponential, capped |

The defaults are tested via `tests/test_concurrency.py` — 8 threads writing 25 events
each, all 200 land. [SQLite WAL mode](https://sqlite.org/wal.html#concurrency) allows
readers to overlap a writer on the same local database, but serializes writes and can
still encounter contention. These tests do not establish safe multi-host writes.
Keep concurrent CI jobs on separate stores unless they intentionally access the
same database on one host. PostgreSQL is a [roadmap proposal](/project/roadmap/),
not a released storage option in v0.3.21.

## What lives in `.selvedge/`

```text
.selvedge/
├── selvedge.db          The SQLite DB (WAL mode → also -wal, -shm next to it)
├── config.toml          Optional project config (v0.3.10; [hook] block since v0.3.9.1)
├── backups/             Rotated snapshots from selvedge backup (kept out of git)
├── hook.log             Post-commit hook failure log (one line per failure)
├── prune.log            One line per prune run, surfaced by doctor
└── selvedge.db-journal  Transient — only present during a transaction
```

### Can I share the database between agents or CI checkouts?

Agents on the same machine can use the same local SQLite file by resolving the same
absolute `SELVEDGE_DB` path. Separate Git or CI checkouts normally have separate
copies. Committing a SQLite file to Git does not synchronize writes across them.
Do not share a live WAL database through a network filesystem or file-sync service.

Only commit a database when everyone with repository access should see its recorded
reasoning and diffs; public repositories expose that content, including earlier Git
history. For private records, add `.selvedge/` to `.gitignore` before first adding or
committing the database to Git. An ignore rule does not stop tracking a database
that Git already tracks, or erase records from earlier commits. Review who can
access the existing history before sharing or publishing it. To move a store, use
[`selvedge backup`](/reference/cli/#selvedge-backup---output-file---json) to create a
consistent snapshot, keep it in an appropriate private destination, and verify the
receiving database path before starting a new session. Do not assume that independent
copies can be merged automatically. See the [sharing FAQ](/project/faq/#can-i-commit-selvedge-to-git)
and [agent handoff guide](/guides/share-memory-between-agents/).

## `.selvedge/config.toml`

First-class project config, since **v0.3.10**: read on every entry point, backwards
compatible (a missing file means the defaults below). Keys are flat and top-level; each
also has an env-var override (`SELVEDGE_<KEY>` uppercased, e.g.
`SELVEDGE_RETENTION_DAYS_EVENTS`):

| Key | Default | Purpose |
|---|---|---|
| `retention_days_events` | 0 (never) | Event retention for `prune --include-events` (opt-in deletion — losing captured reasoning is the one thing this tool exists to prevent) |
| `retention_days_tool_calls` | 90 | Telemetry retention for `selvedge prune` |
| `backup_keep_last` | 7 | Snapshots kept by `selvedge backup` |
| `diff_bytes` | 65536 | Per-event diff truncation limit (truncates loudly, with a marker) |
| `reasoning_bytes` | 32768 | Per-event reasoning truncation limit |
| `db_size_warn_mb` | 500 | Doctor warns past this DB size |
| `stale_days` | 0 (off) | Fallback age for `stale_decisions` when a decision has no `revisit_after` |
| `digest_max_bytes` | 4096 | Hard cap on the SessionStart digest injected into agent context (0 disables the digest) |
| `redaction_patterns` | `[]` | Extra secret-shaped regexes to warn about at `log_change` time — extends the built-in set |

(The v0.3.11 tamper-evidence chain and `expires_when` evaluator run with zero
configuration — no keys govern them.)

**Precedence (canonical):** `SELVEDGE_DB` always wins for DB-path resolution. For every
other setting: CLI flags > env vars > project-local `.selvedge/config.toml` > global
`~/.selvedge/config.toml` > hardcoded defaults. `selvedge doctor` prints which
precedence step produced each effective setting.

## What's not configurable

By design:

- **Local storage in v0.3.x.** Selvedge reads and writes a local SQLite database;
  a hosted storage backend is not required. The Python package declares four
  direct runtime dependencies; those packages can have their own dependencies.
- **No LLM hops in core.** The reasoning quality validator is regex-and-length-based,
  not LLM-based. This is a hard rule; PRs that try to add LLM calls inside core get
  rejected.
- **Local tool-call records.** The `tool_calls` table stays in the local database.
  It is separate from the optional usage heartbeat, which is off by default and
  can be disabled with `SELVEDGE_TELEMETRY=0`. The heartbeat and the CLI's PyPI
  version check do not send code, entity paths, diffs, or reasoning. Set
  `SELVEDGE_NO_UPDATE_CHECK=1` to disable the version check. See the
  [product telemetry documentation](https://github.com/masondelan/selvedge/blob/main/docs/telemetry.md)
  for the exact fields and controls.

An MCP client can send retrieved records to its model provider. Local storage
does not change that client's data policy; see the [FAQ](/project/faq/#where-does-my-data-live).

## Next

- [**CLI reference →**](/reference/cli/) — every flag, every subcommand.
- [**FAQ →**](/project/faq/) — common gotchas and "why does it work this way".
