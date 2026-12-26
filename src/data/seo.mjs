// Single source of truth for the programmatic setup + comparison pages.
//
// `scripts/gen-seo-pages.mjs` reads this file and writes:
//   - src/content/docs/mcp/<slug>.md            (one per `clients` entry)
//   - src/content/docs/compare/selvedge-vs-<slug>.md  (one per `comparisons` entry)
//   - src/data/seo-nav.mjs                       (sidebar groups, imported by astro.config.mjs)
//
// Each generated file carries a "do not edit by hand" banner. To change a page,
// edit this file and re-run `node scripts/gen-seo-pages.mjs`.
//
// Per-client config snippets were verified against each tool's current docs
// (June 2026). `selvedge-server` is the stdio command the Python package puts on
// your PATH after `pip install selvedge`. The MCP tool count/names referenced in
// the verify steps are owned by `selvedge/server.py` in the codebase repo — re-check
// there (not here) whenever the tool surface changes.

export const ONE_LINER =
  "Long-term memory for AI-coded codebases — including what was already tried and rejected. A git blame for AI agents, for the why rather than which model touched which line — explicitly recorded by an agent or person, during or after the work.";

/** @typedef {{name: string, text: string}} HowToStep */

export const clients = [
  {
    slug: "codex", name: "Codex",
    description: "Connect Selvedge to Codex with project MCP configuration and AGENTS.md. Recall rejected approaches and saved decisions in a new session.",
    blurb: "Selvedge gives Codex a local store for project decisions and rejected approaches. Run `selvedge setup --agent codex` (0.3.12+) to install project MCP configuration and instructions together.",
    oneClick: null, autoDetect: true,
    configPath: "`.codex/config.toml` in a trusted project, or `~/.codex/config.toml` for user-wide setup",
    configLang: "toml",
    configSnippet: `[mcp_servers.selvedge]
command = "uvx"
args = ["--from", "selvedge", "selvedge-server"]`,
    verify: "Restart Codex in the trusted project. Enable the Selvedge MCP server in Settings → MCP servers if needed. Ask Codex to record a real rejected approach with `log_change`, then retrieve it with `prior_attempts`. Start a new session and query the same entity.",
    gotcha: "Codex project configuration loads only for trusted projects. The setup wizard writes `.codex/config.toml` and installs instructions in `AGENTS.md`. Custom TOML entries must be reconciled manually. Make sure `uvx` (manual setup) or `selvedge-server` (wizard setup) is on the PATH Codex uses. As of 0.3.15, setup also installs .codex/hooks.json. Review and trust those definitions with /hooks.",
    docsUrl: "https://learn.chatgpt.com/docs/extend/mcp?surface=cli",
  },
  {
    slug: "gemini", name: "Gemini CLI",
    description: "Connect Selvedge to legacy Gemini CLI or try a manual Antigravity CLI stdio configuration. Save and recall recorded project decisions locally.",
    blurb: "**Which Google client do you use?** [Google’s May 19, 2026 announcement](https://developers.googleblog.com/an-important-update-transitioning-gemini-cli-to-antigravity-cli/) said free individual, Google AI Pro and Ultra requests would stop being served by Gemini CLI on June 18; Standard and Enterprise Code Assist licenses and paid API keys would retain access during the transition. Some older Gemini CLI docs still describe consumer authentication. Check the [current Gemini CLI homepage](https://geminicli.com/) for access and migration rather than assuming that an account or subscription works in the legacy client.\n\nFor supported legacy Gemini CLI accounts, first follow the [quickstart](/start/quickstart/) in a new disposable project with its own initialized database. In that project, run `selvedge setup --agent gemini` (0.3.12+) to write the MCP entry and GEMINI.md instructions. Selvedge stores explicitly recorded decisions and makes them available to subsequent sessions. If you use **Antigravity CLI**, skip the legacy configuration and setup wizard and follow the [manual configuration](#antigravity-cli-manual-configuration) below instead.",
    oneClick: null, autoDetect: true,
    howToScope: "Legacy Gemini CLI",
    howToInstallNote: " Work in a new disposable project with its own initialized database before changing project configuration or writing test decisions.",
    altInstall: {
      title: "Antigravity CLI (manual configuration)",
      lang: "json",
      snippet: "{\n  \"mcpServers\": {\n    \"selvedge\": {\n      \"command\": \"uvx\",\n      \"args\": [\n        \"--from\",\n        \"selvedge==0.3.21\",\n        \"selvedge-server\"\n      ],\n      \"cwd\": \"/absolute/path/to/your-project\",\n      \"env\": {\n        \"SELVEDGE_DB\": \"/absolute/path/to/your-project/.selvedge/selvedge.db\"\n      }\n    }\n  }\n}",
      note: "First test this in a new disposable project, not a live checkout. With uv installed, change into the disposable directory, run `uvx --from selvedge==0.3.21 selvedge init`, then `uvx --from selvedge==0.3.21 selvedge doctor`. Add this entry to that project’s `.agents/mcp_config.json` (merge into any existing `mcpServers`, rather than replacing the file). Replace `cwd` with its absolute directory path and `SELVEDGE_DB` with the actual absolute database path reported by doctor; confirm it is the new disposable database, not a global fallback. Do not use the example paths literally or commit machine-specific paths or private records. See [database path rules](/reference/configuration/#db-path-resolution). This example pins Selvedge 0.3.21; see [releases](https://github.com/masondelan/selvedge/releases) before changing versions.\n\nGoogle documents [workspace MCP configuration, local stdio and approval prompts](https://antigravity.google/docs/mcp/?tab=cli) and [migration details](https://antigravity.google/docs/cli/gcli-migration/). This is a documentation-based manual example, not a verified Antigravity activation or a Selvedge native hook integration. `selvedge setup --agent gemini` writes legacy Gemini CLI settings; do not use it to set up Antigravity. In the disposable project, run `uvx --from selvedge==0.3.21 selvedge prompt --install GEMINI.md`, open that trusted project in Antigravity CLI, inspect `/mcp`, approve only intended calls, and try saving a synthetic rejected decision and retrieving it in a fresh session. A successful lookup does not prove automatic use or enforcement.\n\nFor a real migration, separately back up the original project’s intended decision database, check release compatibility, and run `selvedge doctor` with the matching installed release before configuring the new client. Use the original project’s absolute `cwd` and the actual intended existing `SELVEDGE_DB` path, not the disposable example or an unintended global fallback. Review config and provider data handling before activation. If permitted, retrieve one known record in a fresh session first; do not write synthetic decisions into real history.\n\nA local Selvedge database does not make Antigravity offline. Retrieved records may be sent to its provider. Google’s [terms](https://antigravity.google/terms/) describe collection of interactions; review [telemetry and usage settings](https://antigravity.google/docs/settings/?tab=cli), including the option governing use of interactions for improvement, before sharing private data. Start with synthetic data.",
    },
    configPath: "`.gemini/settings.json` in your project",
    configLang: "json",
    configSnippet: `{
  "mcpServers": {
    "selvedge": {
      "command": "uvx",
      "args": ["--from", "selvedge", "selvedge-server"]
    }
  }
}`,
    verify: "For legacy Gemini CLI, first use a new disposable project and its own initialized database. Restart the client there, run `/mcp` and confirm Selvedge's tools are available. Ask the agent to save a synthetic rejected approach using `log_change` and retrieve it using `prior_attempts` in a fresh session. Do not put test records into real project history.",
    gotcha: "For legacy Gemini CLI, the agent must be able to find `uvx` (manual config) or `selvedge-server` (wizard setup). Review and approve the intended server if prompted. Legacy setup writes GEMINI.md so the agent knows when to use Selvedge; as of 0.3.15 it also offers native BeforeTool, SessionStart and PreCompress hooks. Review them in project settings. These are not Antigravity hooks.",
    docsUrl: "https://geminicli.com/docs/tools/mcp-server/",
  },
  {
    slug: "cursor",
    name: "Cursor",
    // Short, page-specific meta description (<= ~155 chars ideal).
    description:
      "Set up Selvedge decision memory in Cursor. Configure the local MCP server, install project instructions, and retrieve saved reasons in a new session.",
    blurb:
      "Cursor speaks MCP natively, so wiring in Selvedge takes one config file. Once it's connected, the agent can call `log_change` as it works and `prior_attempts` before it edits.",
    oneClick: null,
    configPath: "`~/.cursor/mcp.json` (all projects) or `.cursor/mcp.json` (this project only)",
    configLang: "json",
    configSnippet: `{
  "mcpServers": {
    "selvedge": {
      "command": "uvx",
      "args": ["--from", "selvedge", "selvedge-server"]
    }
  }
}`,
    autoDetect: true,
    verify:
      "Open **Cursor Settings → MCP**. `selvedge` should be listed with its 8 tools. Or run `selvedge watch` in a terminal and make a change — the event prints within a second.",
    gotcha:
      "These configs run the server with `uvx`, which ships with [uv](https://docs.astral.sh/uv/) — so the one prerequisite is `uv` on the PATH Cursor launches with (`curl -LsSf https://astral.sh/uv/install.sh | sh`). Prefer a global install instead? `pip install selvedge` and set `command` to `selvedge-server`.",
    docsUrl: "https://cursor.com/docs/mcp",
  },
  {
    slug: "vscode",
    name: "VS Code",
    description:
      "Set up Selvedge with GitHub Copilot in VS Code. Add the local MCP server, install project instructions, and verify saved decision memory.",
    blurb:
      "VS Code supports MCP servers natively, so wiring in Selvedge takes one config file. Once it's connected, Copilot's agent mode can call `log_change` as it works and `prior_attempts` before it edits.",
    oneClick: null,
    configPath:
      "`.vscode/mcp.json` (this workspace) — or your user `mcp.json` via the Command Palette's **MCP: Open User Configuration**",
    configLang: "json",
    configSnippet: `{
  "servers": {
    "selvedge": {
      "type": "stdio",
      "command": "uvx",
      "args": ["--from", "selvedge", "selvedge-server"]
    }
  }
}`,
    autoDetect: false,
    verify:
      "Open the **Chat** view, switch to **Agent** mode, and open the tools picker — `selvedge` should be listed with its 8 tools. Or run **MCP: List Servers** from the Command Palette and confirm `selvedge` shows as *Running*.",
    gotcha:
      "MCP tools only surface in the Chat view's **Agent** mode. The config runs the server with `uvx` (which ships with [uv](https://docs.astral.sh/uv/)), so make sure `uv` is on the PATH VS Code launches with (`curl -LsSf https://astral.sh/uv/install.sh | sh`). Prefer a global install? `pip install selvedge` and set `command` to `selvedge-server`.",
    docsUrl: "https://code.visualstudio.com/docs/agent-customization/mcp-servers",
  },
  {
    slug: "claude-code",
    name: "Claude Code",
    description:
      "Give Claude Code persistent decision memory with Selvedge. Set up the plugin or local MCP server, then verify a saved decision in a new session.",
    blurb:
      "Two ways in: the **plugin** (`/plugin install`, no separate Selvedge install — it bootstraps the server and ships a skill, the PreToolUse enforcement hook, and slash commands), or a single `claude mcp add` for just the MCP server. The auto-detecting `selvedge setup` wizard works too.",
    oneClick: null,
    command: {
      intro: "The fastest path — register the stdio server with one command:",
      lang: "bash",
      snippet: `claude mcp add selvedge -- uvx --from selvedge selvedge-server`,
      note: "Add `--scope user` to make it available across all your projects, or `--scope project` to write a shared `.mcp.json` you can commit so the whole team gets it. Local scope (the default) keeps it to you in the current project.",
    },
    altInstall: {
      title: "Install as a Claude Code plugin (no separate Selvedge install)",
      lang: "text",
      snippet: `/plugin marketplace add masondelan/selvedge
/plugin install selvedge@selvedge`,
      note: "Two commands — the plugin bootstraps the server via `uvx`/`pipx`, so no separate Selvedge install is needed. One install brings the MCP server, a skill that tells the agent when to use it, the PreToolUse enforcement hook, and the `/selvedge:status`, `blame`, `history`, and `prior-attempts` slash commands. Prefer a pinned install? `pip install selvedge` and the launcher uses it instead of uvx.",
    },
    configPath: "`~/.claude.json` (local/user scope) or `.mcp.json` at the project root (project scope)",
    configLang: "json",
    configSnippet: `{
  "mcpServers": {
    "selvedge": {
      "command": "uvx",
      "args": ["--from", "selvedge", "selvedge-server"]
    }
  }
}`,
    autoDetect: true,
    verify:
      "Run `/mcp` inside Claude Code (or `claude mcp list` in a terminal). `selvedge` should show as connected with its 8 tools.",
    gotcha:
      "If `claude mcp list` shows selvedge as *failed*, `uvx` (from uv) isn't on the PATH Claude Code spawns with — install uv, then re-run. Prefer a global install? Register `-- selvedge-server` after `pip install selvedge` instead.",
    docsUrl: "https://code.claude.com/docs/en/mcp",
  },
  {
    slug: "cline",
    name: "Cline",
    description:
      "Connect Cline to Selvedge for local decision memory. Configure MCP, install project instructions, and check recorded approaches before editing.",
    blurb:
      "Cline is the open-source autonomous agent for VS Code. It reads MCP servers from its own settings file, so Selvedge drops in with a small JSON block.",
    oneClick: null,
    configPath: "`cline_mcp_settings.json` — open it from **Cline → MCP Servers → Configure MCP Servers**",
    configLang: "json",
    configSnippet: `{
  "mcpServers": {
    "selvedge": {
      "command": "uvx",
      "args": ["--from", "selvedge", "selvedge-server"]
    }
  }
}`,
    autoDetect: false,
    verify:
      "Open Cline's **MCP Servers** panel — `selvedge` should appear with a green dot and its 8 tools listed. Then ask Cline to make a structural change and confirm it calls `log_change`.",
    gotcha:
      "Cline runs the command in your VS Code environment. If the server won't start, make sure `uv` is installed there (the config calls `uvx`, which ships with uv). Prefer a global install? `pip install selvedge` and set `command` to `selvedge-server`.",
    docsUrl: "https://docs.cline.bot/mcp/mcp-overview",
  },
  {
    slug: "windsurf",
    name: "Windsurf",
    description:
      "Set up Selvedge decision memory in Windsurf Cascade. Add the local MCP server, install project instructions, and verify the connection.",
    blurb:
      "Windsurf's Cascade agent loads MCP servers from a single JSON config. Add Selvedge there and Cascade gains the `log_change` / `prior_attempts` tools.",
    oneClick: null,
    configPath:
      "`~/.codeium/windsurf/mcp_config.json` — or open it from the **MCPs** icon in the Cascade panel → **Configure**",
    configLang: "json",
    configSnippet: `{
  "mcpServers": {
    "selvedge": {
      "command": "uvx",
      "args": ["--from", "selvedge", "selvedge-server"]
    }
  }
}`,
    autoDetect: true,
    verify:
      "Back in the Cascade **MCPs** panel, refresh the server list — `selvedge` should connect and expose its 8 tools.",
    gotcha:
      "After editing `mcp_config.json`, **fully quit and reopen Windsurf** — closing the window alone doesn't reload MCP servers. The config calls `uvx`, so make sure `uv` is installed (or `pip install selvedge` and use `command: selvedge-server`).",
    docsUrl: "https://docs.devin.ai/desktop/cascade/mcp",
  },
  {
    slug: "continue",
    name: "Continue",
    description:
      "Connect Continue to Selvedge with YAML MCP configuration. Save coding decisions locally and retrieve recorded reasons in later sessions.",
    blurb:
      "Continue configures MCP servers in YAML. Add a `selvedge` entry under `mcpServers` and the assistant can call Selvedge's tools in agent mode.",
    oneClick: null,
    configPath:
      "`~/.continue/config.yaml` (global) — or a workspace file under `.continue/mcpServers/`",
    configLang: "yaml",
    configSnippet: `mcpServers:
  - name: selvedge
    command: uvx
    args: ["--from", "selvedge", "selvedge-server"]`,
    autoDetect: false,
    verify:
      "Switch Continue to **Agent** mode and open its tools list — the `selvedge` tools should be available. (MCP tools are only callable in agent/chat-with-tools mode.)",
    gotcha:
      "Continue's YAML config supports stdio servers only (which is all Selvedge needs). Keep the two-space indentation exactly as shown — YAML is whitespace-sensitive. The config calls `uvx`, so `uv` must be installed (or `pip install selvedge` and use `command: selvedge-server`).",
    docsUrl: "https://docs.continue.dev/customize/deep-dives/mcp",
  },
];

export const comparisons = [
  {
    "slug": "openlore",
    "lastUpdated": "2026-12-25",
    "tool": "OpenLore",
    "description": "Selvedge vs. OpenLore: explicit decision history by entity alongside code intelligence, anchored decisions and lifecycle governance.",
    "summary": "OpenLore v3.11.2 and Selvedge 0.3.21 overlap on local-first developer context and decisions. OpenLore combines indexed code structure, proactive context, pre-edit checks, decision receipts and lifecycle controls. Selvedge focuses on explicit entity-keyed decision events, rejected or reverted approaches, and their reconsideration and transfer.",
    "them": {
      "reasoning": "Anchored notes and decisions, static analysis-derived context and durable lifecycle evidence",
      "granularity": "Code/symbol anchors with documented coverage of 21 languages and 13 infrastructure-as-code formats",
      "mechanism": "MCP, index, proactive context, edit checks and optional enforcement",
      "grouping": "Code relationships, session briefs and decision/spec context",
      "priorAttempts": "Lifecycle statuses, rejection annotations/tombstones and status ledger; inactive draft-store entries generally purged except durable conflicts",
      "storage": "Local-first index and decision/spec records; inspect optional feature configuration"
    },
    "differences": [
      "**Deterministic retrieval is shared ground.** Both projects emphasize local deterministic retrieval; this is not a unique advantage. Check the deployment and optional feature configuration separately.",
      "**What you need to look up.** OpenLore indexes code and anchors decisions to symbols and specifications, with rename/staleness evidence. Selvedge records events against an explicitly named entity, including non-code entities such as `users.email`, an environment variable or a dependency.",
      "**Rejected decisions and their lifecycle.** OpenLore's pinned store code generally purges inactive draft-store entries unless a durable lifecycle conflict exists, while its syncer preserves concurrent rejection tombstones and durable ADR/spec annotations. Its append-only lifecycle ledger records status transitions and associated metadata. This is not absence of negative decision history. Compare retrieval of a rejected approach, complete recorded rationale, review condition and explicit supersession in your own workflow.",
      "**Handoff and enforcement.** OpenLore documents session brief/compaction handoff, edit checks, code leases and optional enforcement. Selvedge's native client adapter capabilities vary, and an MCP lookup is not proof the next edit complies."
    ],
    "whenThem": "Choose OpenLore to evaluate code intelligence and proactive context together with anchored decisions and lifecycle checks. Choose Selvedge when the entity-keyed decision event, rejected/reverted outcomes, later reconsideration or bounded native history transfer is the primary record you need. You can also use both; decide which record is authoritative.",
    "sources": [
      "[OpenLore v3.11.2 source README](https://github.com/clay-good/OpenLore/blob/77eefd612802c51cb4ee01de2791df9a8e9adf46/README.md#what-your-agent-gets)",
      "[Decision store lifecycle](https://github.com/clay-good/OpenLore/blob/77eefd612802c51cb4ee01de2791df9a8e9adf46/src/core/decisions/store.ts#L265-L319)",
      "[Concurrent rejection handling](https://github.com/clay-good/OpenLore/blob/77eefd612802c51cb4ee01de2791df9a8e9adf46/src/core/decisions/syncer.ts#L138-L151) and [durable annotations](https://github.com/clay-good/OpenLore/blob/77eefd612802c51cb4ee01de2791df9a8e9adf46/src/core/decisions/syncer.ts#L697-L756)",
      "[Lifecycle ledger](https://github.com/clay-good/OpenLore/blob/77eefd612802c51cb4ee01de2791df9a8e9adf46/src/core/decisions/ledger.ts#L1-L49) (MIT project)"
    ]
  },
  {
    "slug": "agentdiff",
    "lastUpdated": "2026-12-25",
    "tool": "AgentDiff",
    "description": "Selvedge vs. AgentDiff: compare explicit entity decisions with Claude Code prompt, session and line-attribution capture. Disambiguate two projects named AgentDiff.",
    "summary": "This page compares Selvedge with sunilmallya/agentdiff v0.1.0. That AgentDiff records original Claude Code prompts and task context, line attribution, and LLM-assisted enrichment. Selvedge keeps descriptions supplied with entity-keyed decision events. A separate project, codeprakhar25/agentdiff, provides multi-agent traces and optional signing; it is not the same tool.",
    "them": {
      "reasoning": "Original prompts and task context plus LLM-assisted enrichment",
      "granularity": "Line and session",
      "mechanism": "Claude Code lifecycle capture",
      "grouping": "Session log, session and tour views",
      "priorAttempts": "Review past session and attribution context; test what prior outcomes the workflow can retrieve",
      "storage": "Per-session JSONL and Git notes"
    },
    "differences": [
      "**Recorded versus inferred evidence.** AgentDiff captures original prompts and session context and can enrich attribution using a model. Selvedge stores a supplied explanation, possibly entered retrospectively. Neither a summary nor an explanation proves the original author's intent or the correctness of a change.",
      "**Entity-oriented reads.** Selvedge records a named entity and explicit reject/revert events; `prior_attempts` can retrieve these records before another edit. Compare that with retrieving a relevant prompt, session, code line or attribution trail.",
      "**Feature scope.** Selvedge's `changeset_id` groups explicitly logged events across entities. AgentDiff documents session-level organization; compare which boundaries reflect your team's work.",
      "**Two tools with this name.** codeprakhar25/agentdiff v0.1.30 documents multi-agent live hooks, commit-scoped Agent Trace v0.1 records with optional configured signing, Git refs/branch buffer, optional pre-push GitHub API and MCP context/intent reporting. Do not generalize from one repository to the other."
    ],
    "whenThem": "Evaluate the sunilmallya project if you want Claude Code prompt and session capture with line attribution and developer views. Evaluate the codeprakhar25 project separately for its documented cross-agent trace workflow. If you primarily need entity-specific rejection history and reconsideration conditions, compare Selvedge and the other decision-memory tools.",
    "sources": [
      "[sunilmallya/agentdiff source README](https://github.com/sunilmallya/agentdiff/blob/2b656460c71c3d1d12bf698ad132215f5c57d003/README.md) (MIT, v0.1.0)",
      "[codeprakhar25/agentdiff source README](https://github.com/codeprakhar25/agentdiff/blob/f9ffbd2b742826b27de7584e104da455d1635f64/README.md) (v0.1.30; consult repository license terms)"
    ]
  },
  {
    "slug": "origin",
    "lastUpdated": "2026-12-25",
    "tool": "Origin",
    "description": "Selvedge vs. Origin: prompt and diff receipts, cross-session continuation context and explicit code-entity decision history.",
    "summary": "Origin records original prompt/diff receipts per agent turn, attribution, and cross-session continuation context. Selvedge stores explicitly supplied explanations, rejected and reverted approaches, and review conditions keyed to a named entity. Both can make previous context available later, by different mechanisms.",
    "them": {
      "reasoning": "Original turn prompt and diff, token/cost context and continuation brief",
      "granularity": "Line, turn and session",
      "mechanism": "Agent lifecycle hooks and Git notes",
      "grouping": "Session and branch trail views",
      "priorAttempts": "Rework detection and memory continuation briefs; inspect their context for the task",
      "storage": "Git notes and session records; optional sync"
    },
    "differences": [
      "**Receipts and stated reasons.** Origin preserves the original prompt and diff; Selvedge stores the explanation an agent or person explicitly supplies with an event. Both can illuminate a decision, but neither alone establishes why it was actually made.",
      "**Past attempts.** Origin documents rework signals and continuation memory enabled by default. Selvedge lets users record an explicit reject or revert, query the affected entity, and reopen that record explicitly when new evidence warrants reconsideration.",
      "**Entity scope.** A named function, column, route or dependency is the unit of Selvedge's history; Origin's receipts connect context and attribution to code and session activity.",
      "**Choose a read path.** Origin has developer queries and cross-session continuation briefs. Selvedge provides CLI/MCP entity queries and optional client-dependent lifecycle adapters. Verify retrieval and the subsequent behavior separately."
    ],
    "whenThem": "Evaluate Origin for prompt/diff receipts, line attribution, rework and cross-session continuity. Evaluate Selvedge for supplied rationale and explicit decision/attempt history keyed to entities. Inspect client coverage and optional sync settings before capturing private material.",
    "sources": [
      "[Origin source README](https://github.com/opsworks-co/origin-cli/blob/16351128690db6c84fd24b7876f53fc501ba027a/README.md) (MIT)",
      "[Origin v0.20261129.453 release](https://github.com/opsworks-co/origin-cli/releases/tag/v0.20261129.453)"
    ]
  },
  {
    "slug": "git-ai",
    "lastUpdated": "2026-12-25",
    "tool": "Git AI",
    "description": "Selvedge vs. Git AI: explicit entity decision records and changesets alongside checkpoint-based line attribution under the Git AI standard.",
    "summary": "Git AI v1.7.8 records AI line attribution through agent-invoked checkpoints and Git notes under its own Git AI standard. Selvedge is complementary: it records supplied explanations, rejected or reverted approaches and named entity histories, with opt-in Agent Trace v0.1.0 transfer.",
    "them": {
      "reasoning": "AI attribution and associated metadata",
      "granularity": "Line and checkpoint",
      "mechanism": "Agent-invoked checkpoints → Git notes at commit (README says no Git hooks)",
      "grouping": "Commit/checkpoint context",
      "priorAttempts": "Inspect attribution and checkpoint history; evaluate the available evidence for your decision",
      "storage": "Git notes"
    },
    "differences": [
      "**Reasoning and attribution.** Git AI identifies line attribution evidence; Selvedge preserves explicitly supplied reasons and decision outcomes for entities. Compare the actual patch and independent checks before trusting either record.",
      "**Query mechanisms.** Git AI has CLI statistics/JSON and Git note inspection, including `git log --show-notes=ai`. Selvedge provides entity-specific `blame`, `diff`, `history`, `changeset` and `search` queries.",
      "**Capture workflow.** Git AI's README states it does not rely on Git hooks; agent checkpoints record attribution into Git notes. Selvedge likewise depends on explicit recording, whether during or after a change.",
      "**Interchange.** Git AI publishes its own Git AI standard (v3.0.0 at the pinned snapshot). Selvedge supports Agent Trace v0.1.0; its [native transfer contract](/compare/agent-trace/) is bounded. Do not assume either system preserves the other's additional metadata."
    ],
    "whenThem": "Evaluate Git AI for line-level AI attribution that resides with Git history and its own query/statistics tooling. Use an explicit decision log alongside it if you also need rejected alternatives, reconsideration conditions and entity history.",
    "sources": [
      "[Git AI v1.7.8 source README](https://github.com/git-ai-project/git-ai/blob/118f1084f47b0c8553773a4c1ad0cb7d14ab2f33/README.md) (Apache-2.0)",
      "[Git AI Standard v3.0.0](https://github.com/git-ai-project/git-ai/blob/118f1084f47b0c8553773a4c1ad0cb7d14ab2f33/specs/git_ai_standard_v3.0.0.md)"
    ]
  },
  {
    "slug": "blameprompt",
    "lastUpdated": "2026-12-25",
    "tool": "BlamePrompt",
    "description": "Selvedge vs. BlamePrompt: explicit code-entity decisions alongside prompt/response attribution, receipts and audit history.",
    "summary": "BlamePrompt v1.0.1 records prompt and response summaries, model/cost/token and file/range/receipt metadata, with Git notes and search/audit workflows. Selvedge records supplied reasoning and outcomes for a named code entity, with changesets and explicit supersession.",
    "them": {
      "reasoning": "Prompt and response summaries with model/accounting and receipt information",
      "granularity": "File/range and related prompt/response activity",
      "mechanism": "Agent capture and Git note workflow",
      "grouping": "Relevant prompt/response and change receipts",
      "priorAttempts": "Search and audit prior prompts and context; test prior-outcome retrieval for your workflow",
      "storage": "Git notes, optional SQLite cache, optional explicit cloud sync"
    },
    "differences": [
      "**Explanations and receipts.** BlamePrompt keeps prompt/response context and more than the prompt alone. Selvedge's supplied explanation can capture a choice or a rationale for rejecting an alternative. It is not guaranteed original intent. Recorded quality flags in `selvedge stats` do not prove accuracy or completeness.",
      "**Entity queries.** Selvedge uses explicitly named functions, columns, dependencies, routes and other entities. BlamePrompt uses source/receipt metadata and provides VS Code/CLI search and audit views.",
      "**Retrieval before editing.** Selvedge's `prior_attempts` can return explicitly recorded rejected or reverted outcomes with supplied rationale. Test how the record is retrieved and how it changes subsequent behavior; connecting a tool alone does not guarantee use.",
      "**Data handling.** BlamePrompt documents optional cloud sync; inspect your configuration and what is shared. Selvedge local storage does not prevent connected agent providers receiving retrieved context."
    ],
    "whenThem": "Evaluate BlamePrompt if prompt/response provenance, model and usage context, and Git-linked receipts are what your team needs to inspect. Evaluate Selvedge when individual code-entity decisions and rejected approaches require structured retrieval and later reconsideration.",
    "sources": [
      "[BlamePrompt v1.0.1 source README](https://github.com/Ekaanth/blameprompt/blob/baa0ac9c57f040ff79416c3d887f9597bbd5642a/README.md) (MIT)"
    ]
  }
];
