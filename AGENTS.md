# Project: BongBot

## Project Description

A Discord bot built in TypeScript, running on Node in Docker. It has its own commands (media clips, user info and more) and composes PookieSoft microbot packages for AI chat (`@pookiesoft/bongbot-ai`), quotes (`@pookiesoft/bongbot-quote`), Pterodactyl server management (`@pookiesoft/bongbot-ptero`), image search (`@pookiesoft/bongbot-booru`) and TikTok live notifications (`@pookiesoft/bongbot-tiktok`). Shared infrastructure (start-up, command registration, HTTP client, embeds) lives in the `@pookiesoft/bongbot-core` package.

## Tech Stack:

- Bot: TypeScript, Node 26 (distroless Docker image)
- Bundler: esbuild
- Testing: Vitest (`@vitest/coverage-v8`), MSW
- Core Library: @pookiesoft/bongbot-core

## Code Conventions

Follow the TypeScript conventions in [`.claude/skills/typescript/SKILL.md`](.claude/skills/typescript/SKILL.md): naming and casing (including `snake_case` file names), formatting, file layout order, early returns, `interface` vs `type`, imports, type co-location, constant naming and dependency injection. Read it before writing or reviewing code.

The rules in this file are specific to this project and take precedence over the skill where they are more detailed.

- Some older files use camelCase names (e.g. `buildCommands.ts`, `embedBuilder.ts`). Name new files in `snake_case`, and do not rename existing files as part of an unrelated change.

## Project Structure

- `src/` - Main source code
    - `index.ts` - Entry point: starts the bot and registers event handlers
    - `commands/` - Slash commands
        - `buildCommands.ts` - Builds the command list, including microbot commands
    - `config/` - Environment variable config (`index.ts`) and `validateRequiredConfig`
    - `helpers/` - Local helpers (`select_chat_model.ts`, `errorBuilder.ts`, `embedBuilder.ts`, `randomFile.ts`, `interfaces.ts`)
    - `files/`, `clubkid/` - Media files used by commands
    - `responses/` - Media files used by the chatbot and error responses
- `tests/` - Test files, mirroring the `src/` layout
    - `utils/` - Shared test helpers for command structure and scenarios
    - `mocks/` - MSW server and default HTTP handlers
- `daemons/` - Deployment files
    - `prod/compose.yaml`, `watchtower/compose.yaml` - Production, updated by Watchtower when `mirasi/bongbot:latest` changes
    - `bongbot-develop@.service` - systemd unit for per-branch dev deployments (started over SSH by PR CI)
- `data/`, `logs/` - Runtime data and logs (in `.gitignore`, never commit)

## Shared Code (bongbot-core)

The following are imported from `@pookiesoft/bongbot-core` and should NOT be duplicated locally:

- `startWithFunctions` - Bot start-up and lifecycle
- `commandBuilder` - Registers commands into `bot.commands`
- `Caller` - HTTP client wrapper with SSRF protection
- `buildError`, `buildUnknownError` - Standardized error response formatting
- `EMBED_BUILDER` - Discord embed construction utilities
- `LOGS_COMMAND` - The owner-only `/logs` command. Core also handles its buttons and menu
- `LOGGER` - Logging service (DefaultLogger, BunLogger + FileLogger)
- `generateCard` - GitHub info card embed generator
- `validateRequiredConfig` - Config validation utility
- `ExtendedClient`, `Logger` - TypeScript interfaces

`src/helpers/` (`errorBuilder.ts`, `embedBuilder.ts`) still holds local copies that predate bongbot-core. Use the core versions in new code, and migrate existing callers when you touch them.

## Microbot Packages

Microbot features are installed as packages, not copied into this repo:

- `@pookiesoft/bongbot-ai` - `chatbot.getData(model)` (the `/chat` command). `selectChatModel` picks the model from `OPENAI_ACTIVE` and `GOOGLEAI_ACTIVE`; the package reads its other settings itself.
- `@pookiesoft/bongbot-quote` - `quotedb` (the `/quote` command). Mention-to-quote replies call `executeReply` on the command named `quote`.
- `@pookiesoft/bongbot-ptero` - `pterodactyl`
- `@pookiesoft/bongbot-booru` - `buildCommands`, `createProvider`, `HttpImageDownloader`, `RetryingCaller`
- `@pookiesoft/bongbot-tiktok` - `startLiveNotifier(bot, { logger })`, called in `src/index.ts`. It has no commands and reads its settings itself.

See each package's README for its setup, environment variables and storage needs.

## Important Notes

- API calls should use `Caller` from `@pookiesoft/bongbot-core`
- New components should have an accompanying test file and aim for 100% coverage
- Dependency Injection should be used to reduce individual complexity

## Test-Driven Development (Mandatory)

Every change in behaviour MUST strictly follow TDD using the Red-Green-Refactor cycle, however small or trivial it seems.

Tests assert behaviour, not implementation. A change that does not alter behaviour (e.g. re-architecting a service) needs no new failing test. The existing tests must cover the code and pass before and after, without changing what they assert. If coverage is missing, first add tests for the current behaviour.

1. **Red** - Write a failing test first that describes the desired behaviour. Run it and confirm it fails for the expected reason (not a syntax/import error) before writing any production code.
2. **Green** - Write the minimum production code needed to make the failing test pass. Do not add untested behaviour, speculative features, or extra branches.
3. **Refactor** - With all tests green, clean up the code and tests while keeping the full suite passing. Re-run tests after every refactor. Read the whole diff for the cycle, looking for duplication, dead branches, needless types and overlapping tests.

Rules:

- Never change behaviour in `src/` without a failing test that requires the change.
- Work in small increments: one behaviour per Red-Green-Refactor cycle.
- Bug fixes start with a test that reproduces the bug and fails before the fix is applied.
- Do not delete, skip (`.skip`, `xit`, `.todo`), or weaken existing tests to make a change pass. If a test is genuinely wrong, fix the test as its own explicit step and explain why.
- Run the relevant test file after each step, and run the full suite (`npm test`) before considering a task complete. Coverage must not decrease.
- When reporting work, state the test(s) written, that they were observed failing, and that they now pass.
- Commit each cycle in three steps: the test as one commit, the code that passes it as the second, then a separate `refactor:` commit.
- Every cycle needs its `refactor:` commit. If there is nothing to refactor, add an empty one that says so: `git commit --allow-empty -m "refactor: nothing to refactor in <cycle>"`.
- A PR that changes behaviour without a `refactor:` commit for each cycle will be rejected.
- Negative paths must be explicitly tested. If a branch is unreachable, ask "why". If it is truly unreachable, remove it.

### Final pass: remove verbosity

After complete, validate all code with a sub agent for verbose logic, and refactor away any verbosity as a final pass to ensure minimal code is the final output.

The sub agent gives an unbiased review, because it starts with a fresh context and has this one task.

## Build and Development Commands

```bash
# Build for production (minified)
npm run build

# Build and run in Docker for dev (requires docker and NODE_AUTH_TOKEN)
npm run dev

# Run all tests with coverage
npm test

# Run a single test file
npx vitest run tests/commands/ping.test.ts

# Run tests matching a pattern
npx vitest run -t "should return"

# Watch mode
npx vitest
```

### Entry Point and Bot Lifecycle

`src/index.ts` bootstraps the bot:

1. Calls bongbot-core's `startWithFunctions` with `buildCommands`, which populates the `bot.commands` Collection
2. Validates BongBot's additional config with `validateRequiredConfig()` from `src/config`
3. Starts the TikTok live notifier with `startLiveNotifier`, which throws if its settings are wrong
4. On `interactionCreate`, forwards autocomplete interactions (used by Booru tag search and `/help`); core handles slash commands
5. On `messageCreate`, handles mentions: a mention with no other text creates a quote from the replied-to message (`executeReply`); a mention with text goes to the chatbot (`executeLegacy`)

On `SIGINT` or `SIGTERM`, core runs the cleanup that each package registered with its `onShutdown`, then disconnects and exits.

### Command Structure

Commands follow a consistent pattern with required exports:

- `data`: SlashCommandBuilder definition
- `execute(interaction, bot)`: Main handler for slash commands
- `fullDesc`: Object with `description` and `options` for the help command

Optional command methods:

- `executeReply(message, bot)`: For mention-based invocation without content (used by quote creation)
- `executeLegacy(message, bot)`: For mention-based invocation with content (used by chat)
- `autocomplete(interaction)`: For option autocomplete (used by Booru and `/help`)

Commands are registered in `src/commands/buildCommands.ts` - add new commands to the `commandsArray`. It is passed to bongbot-core's `commandBuilder`, and Booru's commands are appended from its own `buildCommands`.

### Configuration

`src/config/index.ts` centralises BongBot's own environment variables. `media.file_root` switches between `./src/` (tests) and `./dist/` (production) based on `JEST_WORKER_ID`, which `vitest.config.ts` sets for the test run.

### Testing Setup

Tests use **Vitest** (not Jest; the project migrated away from Jest) with MSW for HTTP mocking. Configuration lives in `vitest.config.ts`:

- `tests/setup.ts`: Global MSW server lifecycle (listen/reset/close), and a silent logger registered over core's `default` logger so tests never write to `logs/`
- `tests/mocks/server.ts`: MSW server instance
- `tests/mocks/handlers.ts`: Default HTTP handlers
- `tests/utils/`: Shared helpers for command structure tests and test scenarios

Vitest conventions:

- Import test APIs explicitly from `vitest` (`import { vi, describe, it, expect } from 'vitest'`); globals are not enabled. Do not use `jest.*` or `@jest/globals`.
- Mock modules with `vi.doMock(path, factory)` followed by `await import(...)` of the module under test, or with hoisted `vi.mock` plus `vi.hoisted` for shared mock state.
- Mocks used with `new` need `function` implementations (`mockImplementation(function () { ... })`); arrow functions cannot be constructed.
- `clearMocks` is disabled (matching Jest's default): call history persists across tests until a test clears it, so call `vi.clearAllMocks()` in `beforeEach` where needed.
- For tests requiring custom handlers, import `setupServer` from `msw/node` and create a local server.
- Use `vi.useFakeTimers()` for time-dependent tests.
- `npm test` writes `coverage/coverage-summary.json`, `coverage/lcov.info` and `test-results/junit.xml`, which the shared CI reads. Keep those reporters when changing the config.
