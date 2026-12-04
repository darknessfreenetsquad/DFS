# DFS

DFS is a WhatsApp connection toolkit designed to be reused across independent bot projects.

The existing root application is kept separate. New reusable libraries live under `packages/`.

## Packages

| Package | Purpose | Status |
|---|---|---|
| `@dfs/core` | Platform-neutral adapter registry, lifecycle and messaging API | Foundation |
| `@dfs/baileys` | Adapter for an existing Baileys socket | Foundation |
| `@dfs/bridge` | Telegram-to-WhatsApp and WhatsApp-to-Telegram bridge | Planned |

## Principles

- JavaScript-first, with TypeScript declarations.
- Node.js 18 or newer.
- Adapter-based architecture: core does not depend on a WhatsApp library.
- Host applications retain ownership of sockets, authentication and credentials.
- No bot-specific commands or plugins inside the shared core.

## Local tests

```sh
cd packages/core
npm test
npm run check

cd ../baileys
npm test
npm run check
```

## Current Baileys integration

The Baileys adapter wraps a socket created by the host bot. It does not create a second login or take ownership of the auth folder.

```js
const { DFSClient } = require('@dfs/core');
const { BaileysAdapter } = require('@dfs/baileys');

const dfs = new DFSClient();
dfs.registerAdapter('whatsapp', new BaileysAdapter(existingSocket));
await dfs.connect('whatsapp');

dfs.on('message', ({ adapter, message }) => {
  console.log(adapter, message.chatId, message.id);
});

await dfs.sendMessage('whatsapp', '123456789@s.whatsapp.net', {
  text: 'Hello from DFS'
});
```

The example assumes `existingSocket` has already been created and authenticated by the host application.

## NPM publishing checklist

1. Confirm ownership/availability of the `@dfs` npm scope.
2. Run tests and type checks for both packages.
3. Publish `@dfs/core` first.
4. Publish `@dfs/baileys` after the core version is available.
5. Tag the matching Git commit and create release notes.

Do not publish credentials, session files, QR codes, or private keys.
