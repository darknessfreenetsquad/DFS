# DFS packages

DFS is a reusable WhatsApp development toolkit. Packages are intentionally independent from any one bot repository.

## Current foundation

- `@dfs/core`: adapter registry, connection state, common events and message sending.
- `@dfs/baileys`: wraps an existing Baileys socket without taking ownership of authentication or lifecycle.

## Local development

Run tests from each package directory:

```sh
cd packages/core && npm test
cd ../baileys && npm test
```

Node.js 18 or newer is required.

## Design rule

Adapters translate platform-specific clients into the DFS contract. The core must not import Baileys, Telegram libraries, bot-specific plugins, credentials, or session files.

## Publishing

The package names use the `@dfs` npm scope provisionally. Before publishing, confirm that the npm account or organization controls that scope. Publish `@dfs/core` first, then `@dfs/baileys`. Do not publish until tests pass and the scope is confirmed.
