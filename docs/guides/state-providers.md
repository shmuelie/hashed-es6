---
title: State Providers and Schemas
description: Registering state providers, namespacing keys with schema prefixes, unregistering callbacks, and resetting the store in hashed-es6.
---

# State Providers and Schemas

Each component that participates in URL hash state defines a `SchemaConfig` and registers a `ProviderCallback` with `register()`.

## Registering a provider

```ts
import { register } from 'hashed-es6';

const update = register(
  {
    page: 1,
    filter: 'all'
  },
  (state) => {
    console.log('Changed fields:', state);
  }
);

update({ page: 2 }); // URL hash becomes #/page/2
```

When `register()` is called:

1. The store validates that none of the schema's prefixed keys collide with an already registered provider and that the callback is not already registered.
2. Your callback is invoked immediately with deserialized values from `location.hash` (falling back to defaults when a field is missing or fails to deserialize).
3. `register()` returns an updater function. Calling it merges updates into the hash, omitting any field equal to its default value.

## Namespacing keys across multiple providers

Add a `_` property to `SchemaConfig` to prefix every field in that schema as `<prefix>.<key>` in the URL hash:

```ts
import { register } from 'hashed-es6';

const updateMap = register(
  {
    _: 'map',
    zoom: 10,
    lat: 40.7128
  },
  (state) => {
    // Receives unprefixed keys: { zoom, lat }
    console.log(state.zoom, state.lat);
  }
);

updateMap({ zoom: 12 }); // URL hash becomes #/map.zoom/12
```

## Unregistering and resetting

- Call `unregister(callback)` when a component unmounts to stop receiving `popstate` notifications and release its schema keys.
- Call `reset()` to clear all registered providers and re-initialize the singleton store from the current `location.hash` (useful between unit tests).
