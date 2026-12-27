# BongBot

![Build Status](https://img.shields.io/github/actions/workflow/status/PookieSoft/BongBot/deploy.yml?label=Production%20Deploy&logo=github)
![Coverage](https://codecov.io/gh/PookieSoft/BongBot/branch/main/graph/badge.svg)
![License](https://img.shields.io/github/license/PookieSoft/BongBot?v=2)
![Node Version](https://img.shields.io/badge/node-%3E%3D24.0.0-brightgreen?logo=node.js)

BongBot is a Discord bot made for fun. It has slash commands for quotes, image search and game server management, plus a chatbot with a spicy personality. To run it, see [Run with Docker](#run-with-docker).

## Features

- **AI chat**: Google AI (Gemini) or OpenAI GPT models
- **Media commands**: video and audio clips and responses
- **Quotes**: stored in a local SQLite database
- **Image search**: BongBot-Booru, using Safebooru or Gelbooru
- **Server management**: Pterodactyl registration, status and power controls
- **Live notifications**: tells Discord channels when a TikTok streamer goes live
- **Logs**: `/logs` shows the bot's recent logs, only to the owner of the Discord application or its team

It also shows user and server information. All commands are slash commands.

## Run with Docker

### Prerequisites

- [Docker](https://www.docker.com/get-started)
- A Discord bot token from the [Discord Developer Portal](https://discord.com/developers/applications)
- Credentials for the integrations you enable (see [Configure the environment](#configure-the-environment))
- To build from source only: `NODE_AUTH_TOKEN` exported in your shell. It must be a GitHub Packages token that can read the PookieSoft packages. The pre-built images do not need it.

### Set up the Discord application

1. Invite the bot with the `bot` and `applications.commands` scopes.
2. Enable Message Content Intent in the Discord developer portal.
3. In the channels it uses, grant View Channel, Send Messages, Read Message History, Embed Links and Attach Files. Live notifications also need Mention Everyone to notify everyone.

**Give this bot its own application.** Core registers global commands and replaces the application's command list. Do not share a token with standalone BongBot services.

### Start the bot

1. **Clone the repository**:

    ```bash
    git clone https://github.com/PookieSoft/BongBot.git
    cd BongBot
    ```

2. **Configure environment variables**. Copy the example file, then add your credentials:

    ```bash
    cp .env.example .env
    ```

    Edit `.env` and add your Discord bot token and other API keys:

    ```env
    DISCORD_API_KEY=your_discord_bot_token_here
    DISCORD_CHANNEL_ID=your_channel_id_here
    # The example leaves AI and live notifications disabled.
    # Configure the integrations you need using the tables below.
    ```

3. **Run with Docker**:

    ```bash
    # Create writable host directories before mounting them
    mkdir -p data logs
    # Build and run the container
    docker build --secret id=NODE_AUTH_TOKEN,env=NODE_AUTH_TOKEN -t bongbot .
    docker run --rm --user "$(id -u):$(id -g)" --env-file .env --volume ./data:/app/data --volume ./logs:/app/logs bongbot
    ```

    Or use the pre-built image:

    ```bash
    # Dev Build
    docker run --rm --user "$(id -u):$(id -g)" --env-file .env --volume ./data:/app/data --volume ./logs:/app/logs mirasi/bongbot-develop:latest
    ```

    ```bash
    # Release Build
    docker run --rm --user "$(id -u):$(id -g)" --env-file .env --volume ./data:/app/data --volume ./logs:/app/logs mirasi/bongbot:latest
    ```

### File ownership and data

The image runs as Distroless's `nonroot` user (UID/GID `65532:65532`). Application code stays owned by root.

- The run commands above use your host UID/GID, so bind mounts keep their owner's permissions.
- Run them as the non-root owner of `data/` and `logs/`. Create both directories as that user first.
- Existing database files must be writable by that user.
- On NAS/NFS mounts, the server can deny writes from container root. Use the directory owner's UID/GID.

**Keep `data/` and `logs/` mounted across container replacements.** Ptero stores registered servers and encrypted API keys in `data/`. Core writes logs under `logs/`. Keep the same `ENCRYPTION_KEY` with the Ptero database, or existing API keys cannot be read.

`NODE_AUTH_TOKEN` is a build and install secret, not a runtime setting.

## Deploy to production

Production runs from `daemons/prod/compose.yaml`. Each merge to `main` publishes `mirasi/bongbot:latest` once its release is approved. Auto-merged Dependabot updates need no approval, unless an earlier merge is still unreleased. [Watchtower](https://github.com/nicholas-fedor/watchtower) (`daemons/watchtower/compose.yaml`) pulls it and restarts the bot. CI does not connect to the host.

1. Copy both compose files to the host. Put `prod.env`, `data/` and `logs/` next to the BongBot one.
2. Give `data/` and `logs/` to the image's user: `sudo chown -R 65532:65532 data logs`.
3. Run `docker compose up -d` in the Watchtower folder, then in the BongBot folder.

Watchtower only updates containers labelled `com.centurylinklabs.watchtower.enable=true`. It keeps the container's existing environment, so after editing `prod.env`, run `docker compose up -d` in the BongBot folder.

**Back up `prod.env` with `data/`.** The Pterodactyl database cannot be read without its `ENCRYPTION_KEY`.

## Configure the environment

The defaults below apply when a variable is unset. `.env.example` explicitly selects Safebooru and the Europe/London timezone.

### Bot and logging

| Variable             | Requirement | Default / purpose                                                                                   |
| -------------------- | ----------- | --------------------------------------------------------------------------------------------------- |
| `DISCORD_API_KEY`    | Required    | Discord bot token.                                                                                  |
| `DISCORD_CHANNEL_ID` | Optional    | Deployment card channel. If omitted, Core logs an error and skips the card.                         |
| `DEFAULT_LOGGER`     | Optional    | `default` uses SQLite; `file` selects file logging, which `/logs` cannot read.                      |
| `BRANCH`             | Optional    | `main`; branch used when fetching deployment metadata.                                              |
| `ENV`                | Optional    | `prod` displays the release tag on the info card; other values display `dev build`.                 |
| `TZ`                 | Optional    | Process/container timezone; the example uses `Europe/London`. Affects live notification scheduling. |

Do not put these in `.env`:

- `SESSION_ID`: Core generates it at startup.
- `JEST_WORKER_ID`: the test runner supplies it.
- `DISCORD_BOT_USER_ID`: not used. BongBot gets its bot user ID from the connected client.

### AI chat

`/chat` comes from [`@pookiesoft/bongbot-ai`](https://github.com/PookieSoft/BongBot-AI#environment-variables). Its README covers every setting; these are the main ones.

| Variable              | Requirement           | Default / purpose                                                                                           |
| --------------------- | --------------------- | ----------------------------------------------------------------------------------------------------------- |
| `OPENAI_ACTIVE`       | Optional              | `false`; set exactly `true` to enable OpenAI.                                                               |
| `OPENAI_API_KEY`      | When OpenAI is active | OpenAI API key.                                                                                             |
| `OPENAI_MODEL`        | Optional              | `gpt-6-luna`.                                                                                               |
| `GOOGLEAI_ACTIVE`     | Optional              | `false`; set exactly `true` to enable Gemini.                                                               |
| `GOOGLEAI_API_KEY`    | When Gemini is active | Google AI API key.                                                                                          |
| `GOOGLEAI_MODEL`      | Optional              | `gemini-3.1-flash-lite`.                                                                                    |
| `AI_IMAGE_SEARCH`     | Optional              | What to search Safebooru for, to show a picture with each reply. Without it, replies use a bundled picture. |
| `AI_IMAGE_PROVIDER`   | Optional              | `booru`; set `gemini` to draw the pictures with `GOOGLEAI_IMAGE_MODEL` instead.                             |
| `AI_COOLDOWN_SECONDS` | Optional              | `10`; seconds each user waits between messages.                                                             |
| `AI_TIMEOUT_SECONDS`  | Optional              | `30`; seconds to wait for the model.                                                                        |
| `AI_DATABASE_PATH`    | Optional              | `./data/ai.db`; SQLite file that stores chat history.                                                       |

- OpenAI takes precedence if both providers are enabled.
- With neither enabled, `/chat` replies that no AI service is active.
- Each channel has its own history, which survives restarts if `data/` is on a persistent volume. A conversation is forgotten about an hour after its last message.

### Quotes

| Variable              | Requirement | Default / purpose                                   |
| --------------------- | ----------- | --------------------------------------------------- |
| `QUOTE_DATABASE_PATH` | Optional    | `./data/quotes.db`; SQLite file that stores quotes. |

`@pookiesoft/bongbot-quote` stores quotes in SQLite and creates the file on first use. **Keep `data/` on a persistent volume, or quotes are lost when the container is replaced.** `daemons/prod/compose.yaml` mounts `./data` at `/app/data`.

### Image search

| Variable           | Default     | Purpose                                                                            |
| ------------------ | ----------- | ---------------------------------------------------------------------------------- |
| `IMAGE_PROVIDER`   | `safebooru` | Select `safebooru` or `gelbooru`. If unset, `GELBOORU_SFW=false` selects Gelbooru. |
| `GELBOORU_SFW`     | `true`      | Restrict Gelbooru to general-rated posts; `false` permits all ratings.             |
| `GELBOORU_API_KEY` | unset       | Required when using Gelbooru.                                                      |
| `GELBOORU_USER_ID` | unset       | Positive integer user ID required when using Gelbooru.                             |
| `ALLOW_AI_IMAGES`  | `false`     | Exclude the `ai-generated` tag unless enabled.                                     |

- Image search uses `@pookiesoft/bongbot-booru`. Safebooru needs no credentials.
- Rating filtering depends on the board's tags.
- Invalid provider settings fail when commands initialise.
- The chatbot's pictures have their own settings (see [AI chat](#ai-chat)).

### Pterodactyl

| Variable                    | Requirement                        | Default / purpose                                                                                                  |
| --------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `SERVER_DATABASE`           | Optional                           | `pterodactyl.db`; filename under the working directory's `data/` folder.                                           |
| `ENCRYPTION_KEY`            | For storing/reading Ptero API keys | 32 random bytes encoded as 64 hexadecimal characters, used for AES-256-GCM.                                        |
| `PTERODACTYL_ALLOWED_HOSTS` | Optional                           | Comma-separated exact panel hostnames, without schemes or paths. Empty leaves the hostname allowlist unrestricted. |

1. Generate an encryption key once with `openssl rand -hex 32` and put it in `.env`.
2. Supply each panel's HTTPS URL and API key through `/pterodactyl register`. There is no global Pterodactyl API key setting.

Panel URLs must resolve to public IP addresses, even when their hostnames are allowlisted. Server registrations belong to the Discord user who creates them.

### Live notifications

These come from [`@pookiesoft/bongbot-tiktok`](https://github.com/PookieSoft/BongBot-TikTok#environment-variables). **BongBot stops at startup if a required setting is missing or the hours are not valid.**

| Variable                  | Requirement                    | Default / purpose                                                                          |
| ------------------------- | ------------------------------ | ------------------------------------------------------------------------------------------ |
| `TIKTOK_USERNAME`         | To enable notifications        | Empty disables monitoring.                                                                 |
| `TIKTOK_LIVE_CHANNEL_IDS` | When monitoring is enabled     | Comma-separated channel IDs.                                                               |
| `LIVE_DISPLAY_NAME`       | When monitoring is enabled     | Name displayed in notifications.                                                           |
| `LIVE_START_TIME`         | Optional                       | `15`; first polling hour, from 0 to 23.                                                    |
| `LIVE_END_TIME`           | Optional                       | `18`; last polling hour, from 0 to 23. Must not be before the first.                       |
| `TWITCH_STREAM`           | Optional                       | Leave empty to omit the Twitch link; any nonempty string enables it, including `false`.    |
| `TWITCH_USERNAME`         | When Twitch link is enabled    | Twitch username.                                                                           |
| `INSTA_STREAM`            | Optional                       | Leave empty to omit the Instagram link; any nonempty string enables it, including `false`. |
| `INSTA_USERNAME`          | When Instagram link is enabled | Instagram username.                                                                        |

The notifier polls TikTok every minute during the configured hours. It sends at most one live notification per local calendar day. The Twitch and Instagram settings only add links; BongBot does not monitor those services.

## Available Commands

| Command                                                                   | Purpose                                                       |
| ------------------------------------------------------------------------- | ------------------------------------------------------------- |
| `/help [command]`                                                         | List commands, or show help for a command or subcommand.      |
| `/ping`                                                                   | Check bot responsiveness.                                     |
| `/chat input:<message>`                                                   | Chat with AI; mentioning the bot with text also invokes chat. |
| `/usercard [target]`                                                      | Show user information.                                        |
| `/info`                                                                   | Show bot/server information.                                  |
| `/fox`, `/clown`                                                          | Find random Shirakami Fubuki or Omaru Polka images.           |
| `/booru search tag_1:<tag> [tag_2 … tag_5]`                               | Search the selected image board with tag autocomplete.        |
| `/quote create quote:<text> author:<name>`                                | Create a quote.                                               |
| `/quote recent [amount] [current_server_only]`                            | Get recent quotes; amount is 1–10, default 1.                 |
| `/quote random [amount] [current_server_only]`                            | Get random quotes; amount is 1–10, default 1.                 |
| `/pterodactyl register server_name:<name> server_url:<url> api_key:<key>` | Register a panel.                                             |
| `/pterodactyl list`                                                       | List your registered panels.                                  |
| `/pterodactyl manage [server_name]`                                       | Show server status and start/stop/restart controls.           |
| `/pterodactyl update server_name:<name> [server_url] [api_key]`           | Update a registration.                                        |
| `/pterodactyl remove server_name:<name>`                                  | Remove a registration.                                        |

Media commands: `/arab`, `/callirap`, `/cherry`, `/classic`, `/club_kid`, `/creeper`, `/cringe`, `/dance`, `/die`, `/funk`, `/hentai`, `/hoe`, `/mirasi`, `/no`, `/roll`, `/sea`, `/vape`, `/yes`, `/you`.

- `/booru search` takes `tag_1` to `tag_5`, with tag autocomplete. The first tag is required.
- Booru replies attach an image and link to its board post. The bot needs Attach Files and Embed Links.
- Some source filenames differ from command names: `/userinfo` registers `/usercard` and `/seachicken` registers `/sea`. `/fubuki` and `/polka` were source filenames, never commands.

**Quote a message by replying to it.** Reply to the message and mention the bot with no other text, and the bot saves it as a quote. A mention with extra text invokes chat, even in a reply to another message.

## Upgrade from older versions

- **AI chat:** pictures are no longer drawn by Gemini by default. Set `AI_IMAGE_SEARCH` to search for them, or `AI_IMAGE_PROVIDER=gemini` to keep drawing them. `/chat` no longer works in direct messages. Gemini models whose names end in `-preview` no longer work, so set `GOOGLEAI_MODEL` to a released one or remove it.
- **Quotes:** `/create_quote`, `/get_quotes` and `/get_random_quotes` are now `/quote` subcommands. Remove `QUOTEDB_URL`, `QUOTEDB_API_KEY` and `QUOTEDB_USER_ID` from your `.env`. Quotes stored in QuoteDB are not copied across; the SQLite database starts empty.
- **Image search:** Google Custom Search has been removed. Remove `GOOGLE_API_KEY` and `GOOGLE_CX` from your `.env`. `/fox` and `/clown` still work, now through Booru, and no command was lost.

## Local development

Use Node.js 24 or later. Export `NODE_AUTH_TOKEN` with access to the PookieSoft GitHub Packages registry configured in `.npmrc`:

```bash
npm ci
npm run build
npm test
```

- `npm run build` bundles the code and SQLite dependencies only.
- The Docker build also copies static media into the image. To run the complete bot with media, use the [Docker commands above](#start-the-bot).
- `npm run dev` creates the host directories, builds with the package token secret and runs with your host UID/GID.

## Testing

```bash
# Run all tests
npm test

# Run tests with coverage report
npm test -- --coverage

# Run specific test file
npm test -- tests/commands/ping.test.ts
```

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature-name`
3. Make your changes and add tests
4. Run tests: `npm test`
5. Commit your changes: `git commit -am 'Add feature'`
6. Push to the branch: `git push origin feature-name`
7. Submit a pull request

## License

This project is open source and available under the [MIT License](LICENSE).
