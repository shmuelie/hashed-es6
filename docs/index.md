---
_layout: landing
title: hashed-es6
description: TypeScript ES2020 library for serializing application state from multiple independent providers into location.hash.
---

# hashed-es6

Serialize application state from multiple independent providers into `location.hash` (`#/key/value/...`). When a page loads or the user navigates with the browser's Back and Forward buttons, registered providers are automatically notified of changed values.

TypeScript ES2020 port of [hashed](https://github.com/tschaub/hashed).

## Highlights

- **Independent state providers:** Multiple components can register separate schemas against one shared URL hash without coupling to each other.
- **Built-in codecs:** Automatically encodes and decodes `string`, `number`, `boolean`, `Date`, `Array`, and plain objects—while keeping default values out of the URL.
- **Custom serializers & prefixes:** Override `serialize` / `deserialize` per field for compact URLs and use `_` prefixes to namespace keys across providers.
- **History integration:** Synchronizes state through `history.pushState` and `window` `popstate` events with zero runtime dependencies.

## Installation

```bash
npm install hashed-es6
```

```bash
pnpm add hashed-es6
```

## Quick start

```ts
import * as hashed from 'hashed-es6';

const schema = {
  count: 42,
  color: 'blue'
};

const update = hashed.register(schema, (newState) => {
  // Called immediately with initial state and on subsequent hash changes
  console.log('State updated:', newState);
});

// Only non-default values are written to location.hash: #/count/43
update({ count: 43 });
```

## Documentation

- [Guides Overview](guides/index.md) — Core concepts and URL hash format.
- [State Providers and Schemas](guides/state-providers.md) — Registering providers, namespacing keys with `_`, unregistering, and resetting.
- [Custom Serializers and Codecs](guides/custom-serializers.md) — Built-in type codecs, custom `FieldConfig` functions, and `serialize()`.
- [API Reference](api/index.md) — Generated TypeScript API documentation.
