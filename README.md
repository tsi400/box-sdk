# @tsi400/box-sdk

Shared Box SDK wrapper for TSI products. Retry-aware uploads, folder hierarchy helpers, typed responses.

Used by [myLMS](https://github.com/tsi400/myLMS) and [myJarvis](https://github.com/tsi400/myJarvis); usable in any TypeScript/Node app that needs a friendlier face on `box-node-sdk`.

## Install

```bash
# Configure pnpm/npm to read @tsi400 from GitHub Packages (one-time, per machine or per repo):
echo "@tsi400:registry=https://npm.pkg.github.com" >> ~/.npmrc

pnpm add @tsi400/box-sdk
```

The package is published publicly on GitHub Packages — no auth token required to install.

## Quick start

```ts
import {
  initializeBoxClient,
  uploadFileAuto,
  findOrCreateFolder,
} from "@tsi400/box-sdk";

await initializeBoxClient(); // reads BOX_* env vars

const folder = await findOrCreateFolder(rootFolderId, "2026-06");
const file = await uploadFileAuto(folder.id, "meeting.wav", buffer);
console.log(file.id, file.url);
```

## Environment variables

The SDK reads JWT-app credentials from the environment by default:

| Variable | Description |
|---|---|
| `BOX_CLIENT_ID` | Box app client ID |
| `BOX_CLIENT_SECRET` | Box app client secret |
| `BOX_ENTERPRISE_ID` | Box enterprise ID |
| `BOX_JWT_KEY_ID` | JWT key ID |
| `BOX_JWT_PRIVATE_KEY` | JWT private key (raw PEM or base64-encoded) |
| `BOX_JWT_PASSPHRASE` | JWT private key passphrase |

You can also pass a `BoxConfig` object explicitly to `initializeBoxClient(config)`.

## Surface

- `client` — connection setup, config validation, health check
- `files` — upload (simple + chunked + auto-routing), download, copy/move/rename, search
- `folders` — create, list, copy/move/rename, `findOrCreateFolder`, `ensureFolderPath`
- `sharing` — shared links, collaborators

See [`src/index.ts`](src/index.ts) for the full export list.

## Build

```bash
pnpm install
pnpm build
```

## Publish

Publishing is automated by `.github/workflows/publish.yml` — push a `v*` tag and the workflow publishes to GitHub Packages.

```bash
git tag v0.1.1
git push --tags
```

## License

MIT © Technology Services, Inc.
