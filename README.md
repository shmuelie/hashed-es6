# hashed-es6

[![hashed-es6 — Serialize state from multiple providers using location.hash](https://shmuelie.github.io/hashed-es6/images/social-preview.png)](https://shmuelie.github.io/hashed-es6/)

[![View this project on npm](https://img.shields.io/npm/v/hashed-es6.svg)](https://www.npmjs.com/package/hashed-es6)
![Monthly downloads](https://img.shields.io/npm/dm/hashed-es6.svg)
![Issues Count](https://img.shields.io/github/issues/shmuelie/hashed-es6)
![License](https://img.shields.io/github/license/shmuelie/hashed-es6)
![Type Definitions](https://img.shields.io/npm/types/hashed-es6)

[Documentation](https://shmuelie.github.io/hashed-es6/) · [Guides](https://shmuelie.github.io/hashed-es6/guides/) · [API reference](https://shmuelie.github.io/hashed-es6/api/)

Serialize application state from independent providers into `location.hash` (`#/key/value/...`). Each component registers its own fields, reads them when the page loads, and receives changes when the user navigates Back or Forward.

A TypeScript ES2020 port of [hashed](https://github.com/tschaub/hashed) with no runtime dependencies.

## Installation

```sh
npm install hashed-es6
```

Or with pnpm:

```sh
pnpm add hashed-es6
```

## Quick start

Import the library in a browser module. The callback receives the initial state immediately, then only the fields that change on navigation.

```ts
import { register } from 'hashed-es6';

const update = register({ count: 42, color: 'blue' }, (state) => {
  console.log('State updated:', state);
});

// Starting with an empty hash, the default color stays out of the URL.
update({ count: 43 }); // #/count/43
```

The built-in codecs handle strings, numbers, booleans, dates, arrays and plain objects. To give multiple components a field with the same name, [namespace their schemas with `_`](https://shmuelie.github.io/hashed-es6/guides/state-providers.html).

## Custom serializers

For a shorter URL, [supply your own codecs](https://shmuelie.github.io/hashed-es6/guides/custom-serializers.html). This standalone example encodes each color separately so a comma or slash inside a name survives the round trip.

```ts
import { register } from 'hashed-es6';

const update = register(
  {
    colors: {
      default: [] as string[],
      serialize: (colors: string[]) => colors.map(encodeURIComponent).join(','),
      deserialize: (raw: string) =>
        raw === '' ? [] : raw.split(',').map(decodeURIComponent)
    }
  },
  (state) => console.log('Selected colors:', state.colors)
);

update({ colors: ['green', 'blue'] }); // #/colors/green,blue
```
