---
title: Guides
description: Guides for managing URL hash state across multiple independent providers with hashed-es6.
---

# Guides

`hashed-es6` encodes non-default state values as key/value path segments inside `location.hash` (for example, `#/count/43/color/red`). Multiple components can each register their own schema and receive callbacks only for fields whose values changed.

## Available guides

- [State Providers and Schemas](state-providers.md) — Registering and unregistering providers, prefixing schemas with `_` to avoid key collisions, and resetting global state in tests.
- [Custom Serializers and Codecs](custom-serializers.md) — How built-in codecs handle primitives, dates, arrays, and objects, and how to write custom `serialize` / `deserialize` codecs.
