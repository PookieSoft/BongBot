---
name: typescript
description: TypeScript code style and preference standards - file naming (snake_case), casing, 4-space indentation, file layout order, early returns, interface vs type usage, type co-location, constant naming, parameter destructuring, dependency injection, TDD and arktype patterns. Use when writing, reviewing or refactoring TypeScript code, naming files, defining types or interfaces, creating constants, or working with arktype schemas.
---

# TypeScript Guidelines

## Preference Standards

These are the baseline standards for every TypeScript project. A project's own `CLAUDE.md`/`AGENTS.md` takes precedence where it is more specific.

### Naming and Casing

| Thing | Convention | Example |
|-------|------------|---------|
| File names | `snake_case` | `quote_service.ts`, `sqlite_quote_provider.ts`, `quote_service.test.ts` |
| Folder names | `snake_case` (single lowercase word preferred) | `providers/`, `commands/quotedb/shared/` |
| Classes | `PascalCase` | `SqliteQuoteProvider`, `QuoteStorageError` |
| Interfaces and types | `PascalCase`, no `I` prefix | `QuoteProvider`, `SqliteValue` |
| Variables and functions | `camelCase` | `createQuoteModule`, `generateId` |
| Exported / module-level constants | `SCREAMING_SNAKE_CASE` | `GET_LIMIT`, `MIGRATIONS`, `INSERT_SQL` |
| User / bot input names (slash command options, CLI flags, config keys) | `snake_case` | `server_id`, `quote_text` |

- Test files mirror the source path and name: `src/services/quote_service.ts` -> `tests/services/quote_service.test.ts`.
- Never use `kebab-case` or `camelCase` file names.

### Formatting

- 4-space indentation, never tabs or 2 spaces.
- Single quotes for strings; template literals only when interpolating or spanning lines.
- Semicolons always; 120-character line width.
- Trailing commas in multi-line array and object literals (Prettier `es5`), but not in function parameter lists.
- Always wrap arrow function parameters in parentheses: `(x) => x`.

### File Layout Order

Structure every file in this order:

1. `import` statements (value imports, then `import type`)
2. Constant declarations
3. The "main" function / class / export
4. Helper functions, in the order they are first used
5. Interface and type declarations

```typescript
import { randomUUID } from 'node:crypto';
import type { Quote, QuoteProvider } from './quote_provider.js';

const DEFAULT_LIMIT = 10;

export class SqliteQuoteProvider implements QuoteProvider {
    // ...uses toQuote() and clampLimit()
}

function toQuote(row: QuoteRow): Quote {
    // ...
}

function clampLimit(limit: number | undefined): number {
    // ...
}

export interface SqliteQuoteProviderOptions {
    now?: () => Date;
    generateId?: () => string;
}

interface QuoteRow {
    id: string;
    text: string;
}
```

### Early Returns

Use guard clauses and early returns instead of nesting. Extract a helper function if that is what it takes to keep the main path flat.

```typescript
// Bad - nested
function handle(interaction: Interaction) {
    if (interaction.isChatInputCommand()) {
        if (interaction.guildId) {
            // ...logic
        }
    }
}

// Good - early returns
function handle(interaction: Interaction) {
    if (!interaction.isChatInputCommand()) return;
    if (!interaction.guildId) return;
    // ...logic
}
```

### Design

- Functional code with object-oriented design where it aids reuse.
- Separate data access from business logic (e.g. a provider/repository class for the database, a service that uses it, commands that use the service).
- Use dependency injection: pass collaborators (database handles, clocks, ID generators, HTTP clients) in through constructors or options objects with sensible defaults, so each unit is small and testable.

```typescript
constructor(db: SqliteDatabase, options: SqliteQuoteProviderOptions = {}) {
    this.db = db;
    this.now = options.now ?? (() => new Date());
    this.generateId = options.generateId ?? randomUUID;
}
```

### Testing (TDD)

- Follow Red-Green-Refactor strictly: write a failing test first, confirm it fails for the right reason, write the minimum code to pass, then refactor with the suite green.
- Every new module gets an accompanying test file; aim for 100% coverage and never let coverage decrease.
- Test negative paths explicitly. If a branch seems unreachable, ask why; if it truly is, remove it.
- Never skip, delete or weaken a test to make a change pass.
- Commit after each completed Red-Green-Refactor increment.

## Core Rules

### `interface` vs `type`

- Use `interface` for object shapes and contracts (data models, options objects, class contracts such as `QuoteProvider`).
- Use `type` for everything an interface cannot express: unions, literal unions, tuples, mapped/conditional types and derived types (`Pick`, `Omit`, `(typeof X)[number]`).

```typescript
export interface Quote {
    id: string;
    text: string;
}

export type SqliteValue = string | number | null;
export type QuoteOperations = Pick<QuoteService, 'create' | 'recent' | 'random'>;
```

### Type Predicates

TypeScript 5.5+ automatically infers type predicates in `.filter()` callbacks. Don't add manual type assertions:

```typescript
// Good - TypeScript infers the narrowed type automatically
const filtered = items.filter((x) => x !== undefined);

// Bad - unnecessary type predicate
const filtered = items.filter((x): x is NonNullable<typeof x> => x !== undefined);
```

### Imports

- Use `import type` for type-only imports.
- With `module`/`moduleResolution` set to `nodenext`, relative imports must include the `.js` extension: `import { createQuoteModule } from './quote_module.js';`.
- If the project defines path aliases (e.g. `$lib`, `@/`), prefer them over long `../../..` chains, and update relative imports to the alias when moving files.

### Object Method Shorthand

When functions are only used in the return statement of a factory/creator function, use object method shorthand instead of defining them separately:

```typescript
// Bad
function myFunction() {
    const helper = () => {
        /* ... */
    };
    return { helper };
}

// Good
function myFunction() {
    return {
        helper() {
            /* ... */
        },
    };
}
```

# Type Co-location Principles

## Never Use Generic Type Buckets

Don't create generic type files like `src/types/models.ts`. This creates unclear dependencies and makes code harder to maintain.

### Bad Pattern

```typescript
// src/types/models.ts - Generic bucket for unrelated types
export interface LocalModelConfig { ... }
export interface UserModel { ... }
export interface SessionModel { ... }
```

### Good Pattern

```typescript
// src/services/transcription/local/types.ts - Co-located with service
export interface LocalModelConfig { ... }

// src/services/user/types.ts - Co-located with user service
export interface UserModel { ... }
```

## Co-location Rules

1. **Module-specific types**: Define at the bottom of the file that owns them (see File Layout Order).
2. **Service-specific types shared by several files**: Place in `[service_folder]/types.ts`.
3. **Shared domain types**: Place in the domain folder's `types.ts`.
4. **Cross-domain types**: Only if truly shared across multiple domains, place in `src/types/[specific_name].ts`.
5. **Ambient declarations** for untyped dependencies: `src/types/[module_name].d.ts`.

## Benefits

- Clear ownership and dependencies
- Easier refactoring and deletion
- Better code organization
- Reduces coupling between unrelated features

# Constant Array Naming Conventions

## Pattern Summary

| Pattern | Suffix | Description | Example |
|---------|--------|-------------|---------|
| Simple values (source of truth) | Plural noun with unit | Raw values array | `BITRATES_KBPS`, `SAMPLE_RATES` |
| Rich array (source of truth) | Plural noun | Contains all metadata | `PROVIDERS`, `RECORDING_MODE_OPTIONS` |
| IDs only (for validation) | `_IDS` | Derived from rich array | `PROVIDER_IDS` |
| UI options `{value, label}` | `_OPTIONS` | For dropdowns/selects/choices | `BITRATE_OPTIONS`, `SAMPLE_RATE_OPTIONS` |
| Label map | `_TO_LABEL` (singular) | `Record<Id, string>` | `LANGUAGES_TO_LABEL` |

## When to Use Each Pattern

### Pattern 1: Simple Values -> Derived Options

Use when the label can be computed from the value:

```typescript
// constants/audio/bitrate.ts
export const BITRATES_KBPS = ['16', '32', '64', '128'] as const;

export const BITRATE_OPTIONS = BITRATES_KBPS.map((bitrate) => ({
    value: bitrate,
    label: `${bitrate} kbps`,
}));
```

### Pattern 2: Simple Values + Metadata Object

Use when labels need richer information than the value alone:

```typescript
// constants/audio/sample_rate.ts
export const SAMPLE_RATES = ['16000', '44100', '48000'] as const;

const SAMPLE_RATE_METADATA: Record<SampleRate, { shortLabel: string; description: string }> = {
    '16000': { shortLabel: '16 kHz', description: 'Optimized for speech' },
    '44100': { shortLabel: '44.1 kHz', description: 'CD quality' },
    '48000': { shortLabel: '48 kHz', description: 'Studio quality' },
};

export const SAMPLE_RATE_OPTIONS = SAMPLE_RATES.map((rate) => ({
    value: rate,
    label: `${SAMPLE_RATE_METADATA[rate].shortLabel} - ${SAMPLE_RATE_METADATA[rate].description}`,
}));
```

### Pattern 3: Rich Array as Source of Truth

Use when options have extra fields beyond `value`/`label` (e.g., `icon`, `desktopOnly`):

```typescript
// constants/audio/recording_modes.ts
export const RECORDING_MODES = ['manual', 'vad', 'upload'] as const;
export type RecordingMode = (typeof RECORDING_MODES)[number];

export const RECORDING_MODE_OPTIONS = [
    { label: 'Manual', value: 'manual', icon: 'mic', desktopOnly: false },
    { label: 'Voice Activated', value: 'vad', icon: 'mic-voice', desktopOnly: false },
    { label: 'Upload File', value: 'upload', icon: 'upload', desktopOnly: false },
] as const satisfies { label: string; value: RecordingMode; icon: string; desktopOnly: boolean }[];

// Derive IDs for validation if needed
export const RECORDING_MODE_IDS = RECORDING_MODE_OPTIONS.map((o) => o.value);
```

## Choosing a Pattern

| Scenario | Pattern |
|----------|---------|
| Label = formatted value (e.g., "128 kbps") | Simple Values -> Derived |
| Label needs separate data (e.g., "16 kHz - Optimized for speech") | Values + Metadata |
| Options have extra UI fields (icon, description, disabled) | Rich Array |
| Platform-specific or runtime-conditional content | Keep inline where used |

## Naming Rules

### Source Arrays
- Use **plural noun**: `PROVIDERS`, `MODES`, `LANGUAGES`
- Add unit suffix when relevant: `BITRATES_KBPS`, `SAMPLE_RATES`
- Avoid redundant `_VALUES` suffix

### Derived/Options Arrays
- Use **plural noun** + `_OPTIONS` suffix: `BITRATE_OPTIONS`, `SAMPLE_RATE_OPTIONS`
- For IDs: **plural noun** + `_IDS` suffix: `PROVIDER_IDS`

### Label Maps
- Use **singular** `_TO_LABEL` suffix: `LANGUAGES_TO_LABEL`
- Describes the operation (id -> label), not the container
- Reads naturally: `LANGUAGES_TO_LABEL[lang]` = "get the label for this language"

### Constant Casing
- Always use `SCREAMING_SNAKE_CASE` for exported and module-level constants
- Never use `camelCase` for constant objects/arrays

## Co-location

Options arrays should be co-located with their source array in the same file. Avoid building options inline in UI components or command builders; import pre-defined options instead.

Exception: Keep options inline when they have platform-specific or runtime-conditional content that would require importing platform constants into the data module.

# Parameter Destructuring for Factory Functions

## Prefer Parameter Destructuring Over Body Destructuring

When writing factory functions that take options objects, destructure directly in the function signature instead of in the function body.

### Bad Pattern (Body Destructuring)

```typescript
// DON'T: Extra line of ceremony
function createSomething(opts: { foo: string; bar?: number }) {
    const { foo, bar = 10 } = opts; // Unnecessary extra line
    return { foo, bar };
}
```

### Good Pattern (Parameter Destructuring)

```typescript
// DO: Destructure directly in parameters
function createSomething({ foo, bar = 10 }: { foo: string; bar?: number }) {
    return { foo, bar };
}
```

### Why This Matters

1. **Fewer lines**: Removes the extra destructuring statement
2. **Defaults at API boundary**: Users see defaults in the signature, not hidden in the body
3. **Works with `const` generics**: TypeScript literal inference works correctly:
    ```typescript
    function select<const TOptions extends readonly string[]>({
        options,
        nullable = false,
    }: {
        options: TOptions;
        nullable?: boolean;
    }) { ... }
    ```
4. **Closures work identically**: Inner functions capture the same variables either way

### When Body Destructuring is Valid

- Need to distinguish "property missing" vs "property is `undefined`" (`'key' in opts`)
- Complex normalization/validation of the options object
- Need to pass the entire `opts` object to other functions (e.g. injected dependencies forwarded to a collaborator)

### Examples

```typescript
export function select<const TOptions extends readonly [string, ...string[]]>({
    options,
    nullable = false,
    default: defaultValue,
}: {
    options: TOptions;
    nullable?: boolean;
    default?: TOptions[number];
}): SelectColumnSchema<TOptions, boolean> {
    return { type: 'select', nullable, options, default: defaultValue };
}

export function createKeyRecorder({
    pressedKeys,
    onRegister,
    onClear,
}: {
    pressedKeys: PressedKeys;
    onRegister: (keyCombination: KeyboardEventSupportedKey[]) => void;
    onClear: () => void;
}) { ... }
```

# Arktype Optional Properties

## Never Use `| undefined` for Optional Properties

When defining optional properties in arktype schemas, always use the `'key?'` syntax instead of `| undefined` unions. This is critical for JSON Schema conversion (used by OpenAPI/MCP).

### Bad Pattern

```typescript
// DON'T: Explicit undefined union - breaks JSON Schema conversion
const schema = type({
    window_id: 'string | undefined',
    url: 'string | undefined',
});
```

This produces invalid JSON Schema with `anyOf: [{type: "string"}, {}]` because `undefined` has no JSON Schema equivalent.

### Good Pattern

```typescript
// DO: Optional property syntax - converts cleanly to JSON Schema
const schema = type({
    'window_id?': 'string',
    'url?': 'string',
});
```

This correctly omits properties from the `required` array in JSON Schema.

### Why This Matters

| Syntax | TypeScript Behavior | JSON Schema |
|--------|---------------------|-------------|
| `key: 'string \| undefined'` | Required prop, accepts string or undefined | Broken (triggers fallback) |
| `'key?': 'string'` | Optional prop, accepts string | Clean (omitted from `required`) |

Both behave similarly in TypeScript, but only the `?` syntax converts correctly to JSON Schema for OpenAPI documentation and MCP tool schemas.
