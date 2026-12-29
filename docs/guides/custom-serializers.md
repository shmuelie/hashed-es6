---
title: Custom Serializers and Codecs
description: Built-in type codecs and custom FieldConfig serialize/deserialize functions in hashed-es6.
---

# Custom Serializers and Codecs

Every field in a `SchemaConfig` can be specified either as a shorthand default value or as a `FieldConfig` object with `default` and optional `serialize` / `deserialize` callbacks.

## Built-in codecs

When you pass a shorthand default value (or omit `serialize`/`deserialize`), `hashed-es6` chooses a codec based on the runtime type of `default`:

| Type | URL representation |
| --- | --- |
| `string` | URL-encoded string |
| `number` | Numeric string |
| `boolean` | `"1"` (`true`) or `"0"` (`false`) |
| `Date` | ISO 8601 string (`Date.prototype.toISOString`) |
| `Array` | URL-encoded `JSON.stringify` / `JSON.parse` |
| Plain `object` | URL-encoded `JSON.stringify` / `JSON.parse` |

Unsupported types (`bigint`, `symbol`, `undefined`, `function`) throw an error when constructing a schema.

## Custom `serialize` and `deserialize`

Provide a `FieldConfig` object to produce shorter, human-readable URLs or handle custom classes:

```ts
import { register } from 'hashed-es6';

const update = register(
  {
    colors: {
      default: [] as string[],
      serialize: (colors: string[]) => colors.map(encodeURIComponent).join(','),
      deserialize: (raw: string) =>
        raw.length === 0 ? [] : raw.split(',').map(decodeURIComponent)
    }
  },
  (state) => {
    console.log('Selected colors:', state.colors);
  }
);

update({ colors: ['green', 'blue'] }); // URL hash becomes #/colors/green,blue
```

## Previewing hash strings with `serialize()`

Use `serialize(values)` to compute the hash string that a given set of values would produce without mutating `location.hash`:

```ts
import { serialize } from 'hashed-es6';

const hash = serialize({ colors: ['green', 'blue'] });
// "#/colors/green,blue"
```
