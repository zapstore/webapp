Android decides whether an update may replace an installed app by comparing signing certificates. Zapstore treats that certificate as the thing a reputation belongs to, and shows the evidence instead of a score.

## What you see before installing

The app page shows the signing certificate on the current release. Android will not install an update signed with a different certificate over the app already on the phone.

## What is checked at install

Zapstore refuses a file when:

- its hash doesn't match the listing
- its Android signature doesn't match the listing
- a linked certificate proof is present and doesn't match the APK

The listing can come from the developer or from the Zapstore indexer. Either way, the app checks the file itself.

## Indexed and claimed listings

The indexer follows public release sources and publishes listings for apps whose developers haven't shown up yet. A developer can claim that listing. A claim is free. It gives them the metadata, their own releases, and zaps to the pubkey on that proof, and it proves they hold the signing key.

## What the relay refuses

The default catalog is open: there is no approval queue for an app to be listed. The relay and its checks can still reject malware, impersonation, and anything in the [Terms of Service](/terms). A refusal on Zapstore's relay doesn't stop a developer publishing the same app to another catalog. Users choose which catalogs to read.
