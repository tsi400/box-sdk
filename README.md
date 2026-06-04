# @tsi400/box-sdk

Shared Box SDK wrapper for TSI products. Retry-aware uploads, folder hierarchy helpers, typed responses.

Used by [myLMS](https://github.com/tsi400/myLMS) and [myJarvis](https://github.com/tsi400/myJarvis); usable in any TypeScript/Node app that needs a friendlier face on `box-node-sdk`.

## Install

GitHub Packages requires authentication for npm package reads (even public ones), so consumers need a GitHub PAT with `read:packages` scope in their `.npmrc`:

```bash
# ~/.npmrc (one-time, per machine)
@tsi400:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=ghp_your_personal_access_token
```

Then:

```bash
pnpm add @tsi400/box-sdk
```

In CI, use the built-in `GITHUB_TOKEN` instead of a PAT:

```yaml
- uses: actions/setup-node@v4
  with:
    node-version: "22"
    registry-url: "https://npm.pkg.github.com"
    scope: "@tsi400"
- run: pnpm install
  env:
    NODE_AUTH_TOKEN: ${{ secrets.GITHUB_TOKEN }}
```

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
