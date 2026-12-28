---
title: Selvedge 0.3.22 — faster recall in dense decision histories
description: A measured local retrieval improvement for dense decision histories, with synthetic warm stdio p95 results, unchanged contracts, and release availability.
lastUpdated: 2026-12-28
---

**Shipped · December 26, 2026 (Pacific time; December 27 UTC).**

The point of recording decisions is to make later work better. A history gets
more useful as it grows, but the agent should not have to pay for repeated
scans of that history every time it asks what was tried before.

[Selvedge 0.3.22](https://github.com/masondelan/selvedge/releases/tag/v0.3.22) improves
`prior_attempts` lookup on dense paths. It indexes candidate matching inside the
existing storage read snapshot and keeps the previous scan for small or unusual
histories. The CLI and MCP output contracts stay the same. There are no new
runtime dependencies, database migrations or MCP tools.

## What changed in the measurements

The [public benchmark record (#124)](https://github.com/masondelan/selvedge/pull/124) reports an alternating matched
baseline and candidate on one hosted Python 3.12 runner, using 30 warm local
stdio samples per arm and synthetic complete-chain histories. The benchmark
PR is closed without merging; the permanent retrieval implementation shipped
through [PR #121](https://github.com/masondelan/selvedge/pull/121).

| History size | Warm stdio p95 before | Warm stdio p95 candidate |
| --- | ---: | ---: |
| 100 events | 10.676 ms | 10.725 ms |
| 1,000 events | 55.899 ms | 16.804 ms |
| 10,000 events | 4,029.351 ms | 106.794 ms |

At 100 events the change was +0.46%, within the predeclared 10% small-history
guard. At 1,000 and 10,000 events the candidate reduced warm p95 by about 70%
and 97% respectively. The checked rows, reports and warnings matched, with
event/chain state unchanged. The [benchmark workflow](https://github.com/masondelan/selvedge/actions/runs/52048370396)
records the detailed methods, including cold CLI results and the earlier
small-path hold.

These are synthetic, matched-wrapper timings: a single runner, not two
separately installed releases or an actual agent workload. They are **not**
production latency, billed token savings, an SLA or improved agent correctness.
The [tool-description compression experiment](/journal/measure-mcp-context-overhead/)
is separate and did not ship in 0.3.22.

## Two narrower fixes

- [Agent Trace diagnostics (#113)](https://github.com/masondelan/selvedge/pull/113)
  now distinguish a missing supersession target from an ambiguous one. Invalid
  native transfers are still rejected atomically, not silently reinterpreted.
- [SDK validation warnings (#120)](https://github.com/masondelan/selvedge/pull/120)
  filter one identified malformed-request warning in SDK 1.x. The protocol
  error remains; this does not suppress every log or guarantee complete
  redaction.

## External smoke-test evidence (December 28, 2026)

[AddonAudit (addonaudit.com)](https://addonaudit.com/addon/io-github-masondelan-selvedge/)
reported all eight automated checks passing for the pinned PyPI package
`selvedge==0.3.22` on December 28, 2026 (18:51 UTC). Its network-disabled
sandbox completed the MCP handshake in 1,124 ms and listed eight tools without
real credentials. All three sampled no-argument read-only calls
(`history`, `prior_attempts`, `stale_decisions`) returned without protocol
errors. The report found no known advisories in its **one scanned PyPI
package**, no declared install scripts, and no credential-pattern matches in
the tested artifact.

This is a dated, automated third-party smoke test, not a security audit,
certification, full dependency assessment or evidence of adoption. The calls
used the sandbox's fallback database, so the report does not establish
project-store persistence, correct retrieval of a saved decision, or agent
behavior. AddonAudit re-tests weekly; consult the [public report](https://addonaudit.com/addon/io-github-masondelan-selvedge/),
[raw audit JSON](https://addonaudit.com/audits/io-github-masondelan-selvedge.json)
and [methodology](https://addonaudit.com/methodology/) for current scope and
results.

## Try the release

The Python release is published on [PyPI](https://pypi.org/project/selvedge/0.3.22/), [GitHub](https://github.com/masondelan/selvedge/releases/tag/v0.3.22)
and the [official MCP Registry](https://registry.modelcontextprotocol.io/v0.1/servers/io.github.masondelan%2Fselvedge/versions/latest). At release time, the
[npm shim](https://www.npmjs.com/package/selvedge-mcp) still reported 0.3.18.
Use PyPI for the new version rather than assuming an npm update.

For a local disposable save/restart check with uv installed:

```bash
uvx --from 'selvedge==0.3.22' selvedge demo --mcp --json
```

Alternatively, install `python -m pip install selvedge==0.3.22` in your
intended Python environment. See [upgrade instructions](/upgrade/) for
existing installations and pinned MCP launchers. This demo checks local
server persistence, not your actual client's activation or tool use.

*Selvedge engineering journal. Prepared with AI assistance.*
