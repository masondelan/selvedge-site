---
title: How much context do MCP tools advertise?
description: Reproduce the Selvedge 0.3.21 tool-schema byte baseline, distinguish metadata size from model cost, and follow the experiment to compress descriptions.
lastUpdated: 2026-12-26
---

Research note · December 26, 2026 · **Experiment** · Selvedge engineering journal

An agent needs to know what a tool does before deciding when to use it. That
means useful instructions, names, inputs, and sometimes output schemas. It also
means more metadata for clients to handle, even when the work itself is small.

For a local decision-memory tool, we want the right details to be obvious
without spending unnecessary context explaining them. The first question was
simple: how large are the tool definitions that Selvedge already advertises?

## Measure the released baseline

The [0.3.21 manifest](https://github.com/masondelan/selvedge/blob/v0.3.21/manifest.json)
contains eight tool definitions. Serialized as a compact UTF-8 JSON array, those
definitions total **22,432 bytes**. The largest are `log_change` (8,587 bytes)
and `prior_attempts` (3,897 bytes). Together they account for about 56% of the
sum of the individual definitions.

That makes them natural candidates for a closer look: one records the reason
for a change, the other recovers past attempts before an edit.

You can reproduce the static count without installing Selvedge, connecting an
agent, or calling a model. Download the tagged manifest from the link above as
`manifest.json`, and run this in the same directory with Python 3:

```python
import json
from pathlib import Path

tools = json.loads(Path("manifest.json").read_text(encoding="utf-8"))["tools"]

def encoded_size(value):
    return len(json.dumps(value, ensure_ascii=False,
                          separators=(",", ":")).encode("utf-8"))

print("All definitions:", encoded_size(tools), "bytes")
for tool in sorted(tools, key=encoded_size, reverse=True):
    print(tool["name"], encoded_size(tool))
```

The array total includes its brackets and separators. This is a static
measurement of metadata, not a captured protocol response or actual model input.
Clients may filter, transform, or defer definitions; provider tokenizers and
billing differ. A smaller file does not automatically mean a cheaper session.

## Can we express the same contract more clearly?

A [description-only candidate (PR #119)](https://github.com/masondelan/selvedge/pull/119)
keeps the eight tools, input and output field contracts and annotations while
shortening descriptions. At draft head `d085083`, the compact canonical tool-list
measurement is 18,085 bytes against the same 22,432-byte baseline (about 19%
smaller). The [December 26 CI run](https://github.com/masondelan/selvedge/actions/runs/52045383310)
passed all 13 jobs.

This is an **experiment**, not a release announcement. Scripted checks and
schema equivalence do not establish that an agent follows shorter guidance as
well, nor measure real model-token costs. That behavioral question remains open.

## What we need to protect

The point of Selvedge is not fewer words at any price. An agent must still be
able to record that an approach was rejected, retrieve its constraint before
editing, and distinguish a later revision from the original decision.

Try the released disposable MCP smoke test:

```bash
uvx --from 'selvedge==0.3.21' selvedge demo --mcp --json
```

It checks recording and retrieval across local processes using synthetic data,
not whether a real agent made a correct edit. The
[offline Decision Lab](/guides/evaluate-decision-memory/) explains how to keep
that separate from independent code behavior and fair comparisons.

## What we are exploring next

Smaller initialization instructions, optional compact result formats with
visible omissions, and [indexed retrieval in long decision histories](https://github.com/masondelan/selvedge/pull/121)
are related questions. None is a released saving today. We will compare actual
client behavior and timings before drawing stronger conclusions.

[Back to the engineering journal](/journal/) · [MCP tools reference](/reference/mcp-tools/)

*Selvedge engineering journal. Prepared with AI assistance.*
