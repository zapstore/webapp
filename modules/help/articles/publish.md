Use `zsp` to publish apps to Zapstore. It fetches the APK, fills in metadata, signs the listing, and publishes it.

For most developers, the fastest path is the wizard:

```bash
zsp publish --wizard
```

The wizard walks through the source, metadata, signing, and publish. It writes a `zapstore.yaml` in your repo root. Commit that file.

## Install

```bash
go install github.com/zapstore/zsp@latest
```

Or download a binary from the [zsp releases page](https://github.com/zapstore/zsp/releases).

## Publish without the wizard

```bash
zsp publish
```

That reads `zapstore.yaml`. A local APK is `release_source` in that file. Flags and advanced use are in the [`zsp` README](https://github.com/zapstore/zsp).

## Where the APK comes from

`zsp` detects the source from the URL.

**GitHub, GitLab, Codeberg, Gitea, or Forgejo** — release assets:

```yaml
repository: https://github.com/your-org/your-app
```

**F-Droid or IzzyOnDroid** — their APK, with richer metadata from GitHub or the Play Store:

```yaml
repository: https://github.com/AntennaPod/AntennaPod
release_source: https://f-droid.org/packages/de.danoeh.antennapod
```

**A local file:**

```yaml
release_source: ./build/outputs/apk/release/app-release.apk
repository: https://github.com/your-org/your-app
```

**Any URL that points at an APK:**

```yaml
release_source: https://example.com/downloads/app.apk
```

## Metadata

`zsp` can fill in metadata from other sources. Fields you set in `zapstore.yaml` always win. Metadata is fetched for new releases; pass `--skip-metadata` to skip it.

| Source | What it reads |
| --- | --- |
| `github` | Name, description, topics, license, website |
| `gitlab` | Name, description, topics, license |
| `fdroid` | Name, description, categories, icon, screenshots |
| `playstore` | Name, description, icon, screenshots |

```yaml
metadata_sources:
  - playstore
  - github
```

## Prove the repository is yours

The first time you publish, the relay checks that you control the repository. A new key is often rejected until that check passes. You don't apply for access.

1. Run the wizard. It writes `zapstore.yaml` with your repository and publishing key.
2. Commit `zapstore.yaml`.
3. Publish again. The relay reads the file, checks the key matches, and accepts later publishes from that key.

This works for GitHub, GitLab, Codeberg, and self-hosted Gitea or Forgejo.

## Link your signing certificate

On the first publish, `zsp` asks you to link the APK signing certificate to your publishing key. That proof (NIP-C1) is what lets users see that the person publishing the listing holds the key Android uses for updates. You need the keystore (`.jks`, `.p12`, or `.pem`) once.

Your publishing key signs the listing. It does not replace the APK certificate.

### Claim with your best key

Link the certificate to the Nostr key people already know you by: the one with your follows, your reputation, and your Lightning address. Don't make a new key just for publishing.

- The relay checks that key's web of trust score. A key with a history usually passes, so publishing needs nothing else. A new key usually does not, and then it pays a one-time fee to be whitelisted.
- Zaps for your app go to the key on the proof. Lightning is that key's profile `lud16`. A listing has no zap field, and a delegate key receives nothing.
- People who follow you see your app under the name they recognise.

For CI or a build machine, keep that key off the machine and give the machine a delegate of it instead (see below).

## How you sign

Set `SIGN_WITH` before `zsp publish`.

| Method | Value |
| --- | --- |
| Publishing key | `SIGN_WITH=nsec1...` |
| Hex key | `SIGN_WITH=0123456789abcdef...` |
| Remote signer | `SIGN_WITH=bunker://pubkey?relay=...&secret=...` |
| Browser extension | `SIGN_WITH=browser` |

In CI, store a remote-signer URL as a secret. Don't put a raw key in the environment on a shared machine. It can leak through process listings and shell history.

For CI, a delegate key can publish the release without authority over the APK itself. Create the delegate from the key on your proof, so trust and zaps still follow that key.
