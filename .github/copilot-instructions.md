# Copilot Instructions for hashed-es6

`hashed-es6` is a TypeScript ES2020 port of [hashed](https://github.com/tschaub/hashed) that serializes application state from multiple independent providers into `location.hash` (`#/key/value/...`).

## Build and Verification Commands

`pnpm` is enforced via `package.json`'s `preinstall` hook (`only-allow pnpm`). CI (`.github/workflows/ci.yml` and `.github/workflows/release.yml`) runs on Node 24.

- **Install dependencies**: `pnpm install`
- **Build package** (`clean` -> `tsc` -> `scripts/minify.mjs`): `pnpm build`
- **Type-check only**: `pnpm exec tsc --noEmit`
- **Run all tests** (Vitest + `jsdom`): `pnpm test`
- **Run a single test file or test name**: `pnpm test test/hashed.test.ts` or `pnpm test -t "round-trips primitives"`
- **Generate API docs** (TypeDoc Markdown -> `docs/api/`): `pnpm run docs:api`
- **Build DocFX documentation site**: `dotnet tool restore` then `pnpm run docs:build`

## Architecture

The library follows a layered pipeline from browser URL events down to per-field serialization:

- **Public entry point (`src/index.ts`)**: Exposes `register`, `unregister`, `serialize`, `reset`, and re-exports the public types (`FieldConfig`, `ProviderCallback`, `SchemaConfig`). Calling `reset()`—which runs automatically on module import—binds a singleton `Store` to `window` `"popstate"` events and persists only non-default values via `history.pushState(values, "", serializeHash(nonDefaults))`.
- **State coordination (`src/store.ts`)**: `Store` manages registered providers (`{ schema, callback }`). On `register()`, it checks for prefixed-key collisions and duplicate callbacks, initializes the provider by immediately calling its callback with deserialized hash values (falling back to defaults on missing/invalid entries), and returns an updater function bound to that provider. Both outgoing hash writes (`scheduleCallback`) and incoming `popstate` updates (`update`) are debounced with `setTimeout`, and providers are only notified of keys whose serialized values actually changed.
- **Schema and fields (`src/schema.ts`, `src/field.ts`)**: `Schema` turns a `SchemaConfig` into named `Field` instances and supports an optional `_` property to namespace keys as `<prefix>.<key>` for hash storage and conflict detection. `Field` accepts either a shorthand default (`string | number | boolean | Date | Array | plain object`) or an object with `default` and optional custom `serialize`/`deserialize` functions, falling back to built-in codecs keyed by `typeOf(default)`.
- **Hash encoding and codecs (`src/hash.ts`, `src/serializers.ts`, `src/utils.ts`)**: `hash.ts` converts between `#/k1/v1/...` strings and plain objects using `zip`/`unzip` in `utils.ts`. `serializers.ts` provides URL-encoded serializers/deserializers for `string`, `number`, `boolean` (`"1"`/`"0"`), `date`, `array`, and `object`, throwing for unsupported types (`bigint`, `symbol`, `undefined`, `function`).

## Key Conventions

- **Use `.js` extensions on all relative imports in `src/*.ts`**: Always import siblings as `./store.js`, `./utils.js`, etc. Both ES module resolution (`"type": "module"`, `"module": "ES2020"`) and `scripts/minify.mjs` depend on this `"./<name>.js"` pattern.
- **Keep source files flat in `src/`**: `tsconfig.json` (`"include": ["src/*.ts"]`) only enumerates top-level `.ts` files in `src/`. Adding subdirectories requires updating `tsconfig.json`.
- **Minified build rewrites imports to relative `./<name>.min.js`**: `scripts/minify.mjs` uses `esbuild` to minify `dist/*.js` (excluding `*.min.js`) into `dist/*.min.js` with matching `.min.js.map` sourcemaps and relative `./<name>.min.js` imports. `"main"` points to `./dist/index.js` and `"files": ["dist"]` publishes all `dist/` outputs (`*.js`, `*.min.js`, `*.map`, `*.d.ts`).
- **Mark non-public exports with `@internal`**: `tsconfig.json` sets `"declaration": true` and `"stripInternal": true`, and `typedoc.json` sets `excludeInternal: true` and `excludePrivate: true` from `src/index.ts`. Annotate internal classes, interfaces, types, and functions with `/** @internal */` so they stay out of `.d.ts` output and generated API docs, and re-export public types from `src/index.ts`.
- **Strict TypeScript checks**: `tsconfig.json` enforces `strict`, `noUnusedLocals`, `noUnusedParameters`, `noImplicitReturns`, `noFallthroughCasesInSwitch`, `downlevelIteration`, and `"types": []` so browser library code does not pull in `@types/node` globals.
- **Build vs. docs artifacts**: `dist/`, `docs/api/`, and `docs/_site/` are gitignored and built during CI/release (`.github/workflows/ci.yml`, `.github/workflows/release.yml`, `.github/workflows/pages.yml`). Conceptual docs live under `docs/` and are excluded from npm via `"files": ["dist"]`.
- **Browser globals on import**: `src/index.ts` executes `reset()` at module evaluation time, requiring `window`, `location`, and `history` to exist in any runtime importing the entry point directly.
