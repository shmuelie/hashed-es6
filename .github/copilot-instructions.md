# Copilot Instructions for hashed-es6

`hashed-es6` is a TypeScript ES2020 port of [hashed](https://github.com/tschaub/hashed) that serializes application state from multiple independent providers into `location.hash` (`#/key/value/...`).

## Build and Verification Commands

`pnpm` is enforced via `package.json`'s `preinstall` hook (`only-allow pnpm`). CI (`.github/workflows/release.yml`) runs on Node 18.

- **Install dependencies**: `pnpm install`
- **Build package** (`clean` -> `ts-build` -> `minify`): `pnpm build`
- **Type-check only**: `pnpm exec tsc --noEmit`
- **Generate API docs** (TypeDoc -> `docs/`): `pnpm exec gulp docs`
- **Individual Gulp tasks** (`gulpfile.js`): `pnpm exec gulp clean`, `ts-build`, `minify`, `docs`, `build`

There is no automated test suite or linter configured in this repository; validate changes with `pnpm build` (or `pnpm exec tsc --noEmit`).

## Architecture

The library follows a layered pipeline from browser URL events down to per-field serialization:

- **Public entry point (`src/index.ts`)**: Exposes `register`, `unregister`, `serialize`, `reset`, and re-exports the public types (`FieldConfig`, `ProviderCallback`, `SchemaConfig`). Calling `reset()`—which runs automatically on module import—binds a singleton `Store` to `window` `"popstate"` events and persists only non-default values via `history.pushState(values, "", serializeHash(nonDefaults))`.
- **State coordination (`src/store.ts`)**: `Store` manages registered providers (`{ schema, callback }`). On `register()`, it checks for prefixed-key collisions and duplicate callbacks, initializes the provider by immediately calling its callback with deserialized hash values (falling back to defaults on missing/invalid entries), and returns an updater function bound to that provider. Both outgoing hash writes (`scheduleCallback`) and incoming `popstate` updates (`update`) are debounced with `setTimeout`, and providers are only notified of keys whose serialized values actually changed.
- **Schema and fields (`src/schema.ts`, `src/field.ts`)**: `Schema` turns a `SchemaConfig` into named `Field` instances and supports an optional `_` property to namespace keys as `<prefix>.<key>` for hash storage and conflict detection. `Field` accepts either a shorthand primitive (`string | number | boolean` via `isPrimative`) or an object with `default` and optional custom `serialize`/`deserialize` functions, falling back to built-in codecs keyed by `typeOf(default)`.
- **Hash encoding and codecs (`src/hash.ts`, `src/serializers.ts`, `src/utils.ts`)**: `hash.ts` converts between `#/k1/v1/...` strings and plain objects using `zip`/`unzip` in `utils.ts`. `serializers.ts` provides URL-encoded serializers/deserializers for `string`, `number`, `boolean` (`"1"`/`"0"`), `date`, `array`, and `object`, throwing for unsupported types (`bigint`, `symbol`, `undefined`, `function`).

## Key Conventions

- **Use `.js` extensions on all relative imports in `src/*.ts`**: Always import siblings as `./store.js`, `./utils.js`, etc. Both ES module resolution (`"type": "module"`, `"module": "ES2020"`) and `gulpfile.js`'s `minify` task depend on this exact `"./<name>.js"` pattern.
- **Keep source files flat in `src/`**: Both `tsconfig.json` (`"include": ["src/*.ts"]`) and `gulpfile.js` (`fsa.readdir("src/")`) only enumerate top-level `.ts` files in `src/`. Adding subdirectories requires updating both files.
- **Minified build rewrites imports to versioned unpkg URLs**: `gulp minify` reads `name` and `version` from `package.json` and rewrites every `./<module>.js` import in `dist/*.min.js` to `https://unpkg.com/<name>@<version>/dist/<module>.min.js`. `"main"` points to `./dist/index.min.js`, and `.npmignore` publishes only `dist/*.min.js` and `dist/*.d.ts` (excluding unminified `dist/*.js` and source maps).
- **Mark non-public exports with `@internal`**: `tsconfig.json` sets `"declaration": true` and `"stripInternal": true`, and `gulp docs` runs TypeDoc with `excludeInternal: true` and `excludePrivate: true` from `src/index.ts`. Annotate internal classes, interfaces, types, and functions with `/** @internal */` so they stay out of `.d.ts` output and generated docs, and re-export public types from `src/index.ts`.
- **Strict TypeScript checks**: `tsconfig.json` enforces `strict`, `noUnusedLocals`, `noUnusedParameters`, `noImplicitReturns`, `noFallthroughCasesInSwitch`, and `downlevelIteration`.
- **Build vs. docs artifacts**: `dist/` is gitignored and built during GitHub Release publishing (`.github/workflows/release.yml`). `docs/` is committed for GitHub Pages and excluded from npm via `.npmignore`—regenerate it with `pnpm exec gulp docs` when public APIs or JSDoc comments change.
- **Browser globals on import**: `src/index.ts` executes `reset()` at module evaluation time, requiring `window`, `location`, and `history` to exist in any runtime importing the entry point directly.
