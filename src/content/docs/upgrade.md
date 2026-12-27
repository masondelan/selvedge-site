---
title: Upgrading Selvedge
description: Upgrade Selvedge with your existing installer, update pinned MCP launchers, and verify the result.
structuredData:
  type: howto
  steps:
    - name: Upgrade the package
      text: "Use your existing method: uv tool upgrade selvedge for an unpinned uv install, pipx upgrade selvedge for pipx, or python -m pip install --upgrade selvedge in the existing Python environment. Update any explicit version pin separately."
    - name: Verify the version
      text: "Run selvedge --version in the environment you upgraded, or check the exact version specified in your uvx launcher."
    - name: Run the health check
      text: "Run selvedge doctor and selvedge demo --mcp for local checks. Restart and verify your actual client separately."
---

If you landed here from a one-line stderr notice like

```
selvedge: vX.Y.Z available (you're on A.B.C) — https://selvedge.sh/upgrade
```

…that's the background version check that ships with Selvedge v0.3.6+. It runs at
most once every 24 hours, never inside the MCP server (the agent's stdio stays
quiet), and the line above is the only place it points at the web. This page is what
it points at.

## The short version

Upgrade with the same installer you already use. Check
[GitHub Latest](https://github.com/masondelan/selvedge/releases/latest) for the
current version. If you are not sure which installer you used, check
`uv tool list` and `pipx list` before installing a second copy.

## By install channel

<a id="pypi--pip-or-pipx"></a>

### PyPI — `uv`, `pip`, or `pipx`

| Existing install | Upgrade command |
|---|---|
| Unpinned `uv tool install selvedge` | `uv tool upgrade selvedge` |
| `pipx install selvedge` | `pipx upgrade selvedge` |
| `pip install selvedge` | `python -m pip install --upgrade selvedge` in that environment |

Update any explicit Selvedge version pin before upgrading. For a project that
uses a lockfile, update the requirement and regenerate the lockfile with the
same package manager. Back up your SQLite database before upgrading if you may
need to roll back; applicable migrations run on first use.

At the 0.3.22 release, the [npm shim](https://www.npmjs.com/package/selvedge-mcp)
was still at 0.3.18. To obtain the current Python release directly, use
`python -m pip install --upgrade selvedge==0.3.22` in your intended environment
or the explicit uvx launcher below. Check the actual package version rather
than assuming all publication channels are synchronized.

### MCP clients using `uvx`

`uvx` and a persistent `uv tool install` use separate environments. If your
client launches `uvx --from selvedge selvedge-server`, its package resolves
independently of the installed CLI. To select v0.3.22 explicitly:

```bash
uvx --from 'selvedge==0.3.22' selvedge-server
```

For a client config with separate command and arguments, use command `uvx`
with arguments `["--from", "selvedge==0.3.22", "selvedge-server"]`. Keep the
existing working directory and database path, then restart your client. Plain
`uvx selvedge` starts the CLI, not the MCP server.
See [Quickstart](/start/quickstart/) for setup.

### Smithery

Do not rely on Smithery to upgrade Selvedge. Its
[legacy connection services ended](https://www.smithery.ai/future), and
v0.3.20 did not publish a Smithery bundle. Use the local PyPI/stdio launcher
above. If your existing SQLite store is local, keep the client pointed to it.
Switching launchers does not copy over a remote store.

### Glama

A catalog entry does not upgrade the running process. For a local install from
PyPI, follow the steps above for the installer you used.

### From source

For anyone running off a clone of
[masondelan/selvedge](https://github.com/masondelan/selvedge):

```bash
cd path/to/selvedge
git pull
pip install -e .
```

The editable install means subsequent `git pull`s pick up code changes without
reinstalling, but you'll want to re-run `pip install -e .` whenever
`pyproject.toml`'s dependencies change.

Note: editable installs intentionally suppress the update-check notice (the version
string contains `.dev` / `+` / `rc` markers), so if you're hacking on Selvedge
you'll never see the prompt that brought you here.

## Verify the upgrade

```bash
selvedge --version
selvedge doctor
selvedge demo --mcp
```

`selvedge doctor` runs a single-command health check across DB resolution, hook
installation, agent-tool wiring, and (in v0.3.6+) the last prune timestamp. If
anything regressed in the upgrade, `doctor` is the fastest way to find it.
`selvedge demo --mcp` exercises save, restart and readback on a disposable local
database. It does not prove that your actual client invoked a tool; check that
in the client after restarting.

## Compatibility for v0.3.22

Selvedge v0.3.22 retains the MCP SDK requirement introduced in v0.3.20: `>=1.21.1,<2.0.0`. Update any separate SDK pin
below 1.21.1 before upgrading. Default prior-attempt recall still returns a
list; the advertised MCP output schema now also allows an object for opt-in
`report-v1`. If you generate client types from that schema, regenerate and
validate them. See the [recall output contract](https://github.com/masondelan/selvedge/blob/v0.3.22/docs/recall-output.md).

No new runtime dependency or schema migration in v0.3.22. The dense prior-attempt lookup keeps the existing output contracts; see the [release note](/journal/release-0-3-22-dense-recall/). For Agent Trace
transfers, export fresh records using the upgraded version where possible;
older exports cannot be assumed to contain the restored decision fields and
link identities. Use a separate receiving store or disjoint history and inspect
the result rather than assuming a lossless merge. See [Agent Trace
interop](/compare/agent-trace/).

## Coming from 0.3.10? What changes at 0.3.11

Nothing you have to do: no migration, no config changes, no new keys in
`.selvedge/config.toml`. Two behaviors are worth knowing about before you run
`selvedge verify` or script against `prior-attempts`:

**The event log becomes tamper-evident on its own.** The first write after the
upgrade starts a SHA-256 hash chain over new events — genesis is automatic, there is
no command to run. From then on, `selvedge verify` recomputes the chain end to end
(`chain_intact`, a hard failure if a chained row was edited or deleted out-of-band)
and counts rows the chain doesn't cover yet (`chain_coverage`, a warning only).
**`chain_coverage` WILL warn on every upgraded install** — all your pre-0.3.11 rows
predate the chain, and that is expected: they are *unchained, not invalid*. The
warning never fails the command and never breaks CI. Scope worth stating honestly:
the chain detects casual and accidental modification; it is not proof against a
motivated local attacker, who controls the file and can recompute every digest.

**`prior_attempts` confidence values move.** An attempt closed by an explicit
`revert` or `reject` event now reports `confidence: "exact"` — the outcome is stated
in the log, not inferred — and the proximity heuristic becomes the tiebreaker. The
API shape is unchanged, but rows that used to report `proximity_high` can now report
`exact`, so anything filtering on `proximity_high` should accept `exact` alongside it.

## If the upgrade breaks something

1. Check [the changelog](/project/changelog/) for the version you installed.
2. Run `selvedge doctor --json` and check for private paths or configuration
   before sharing its output.
3. File a [GitHub issue](https://github.com/masondelan/selvedge/issues) with your
   previous version, install method and the relevant redacted output.

To roll back, install the previous package version using the same installer,
or revert the version in the MCP launcher and restart the client. Retain the
current store separately and use a compatible backup if the database was
migrated. Reinstalling an older version does not undo schema migrations.

## Silencing the update notice

The check is opt-out via several signals — most users never need to think about
this because at least one already applies (CI environments, redirected output,
agent stdio).

Disable it explicitly with any of:

| Environment variable | Effect |
|---|---|
| `SELVEDGE_NO_UPDATE_CHECK=1` | The dedicated kill switch. |
| `SELVEDGE_QUIET=1` | Silences the update notice *and* the one-time global-DB-fallback warning. |
| `CI=1` | Standard CI signal — matches `gh` and `npm`. Set by GitHub Actions / GitLab CI / etc. by default. |

The check is also auto-disabled when:

- `stderr` isn't a TTY — anything piping, redirecting, or running over the MCP
  stdio channel never sees the notice.
- The install is editable / dev (`pip install -e .` where the version contains
  `.dev` / `+` / `rc`).
- The cached fetch is less than 24 hours old (the daemon thread doesn't even
  start).

The cache lives at `~/.selvedge/update_check.json` if you want to inspect or
delete it.

## Why this page exists

The notice points here instead of hard-coding an installer command so you can
follow the instructions that match your existing setup.

## Next

- [**What's new →**](/project/changelog/) — recent highlights and the canonical release notes.
- [**Configuration →**](/reference/configuration/) — every environment variable,
including the suppression flags above.
- [**FAQ →**](/project/faq/) — common gotchas and "why does it work this way".
