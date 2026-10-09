Android decides whether an update may replace an installed app by comparing signing certificates. Zapstore treats that certificate as the thing a reputation belongs to, and shows the evidence instead of a score.

## What you see before installing

- **Same certificate.** Every release on record was signed with the same certificate.
- **First release.** One release is on record, so there is no earlier certificate to compare.
- **Certificate changed.** Releases were signed with more than one certificate. Android will not install the new certificate as an update over the old one. Treat a change as a reason to check with the developer.
- **No certificate on record.** The signer could not be read from the files yet.

A certificate's history applies to every app that certificate signs. The evidence behind a verdict is on the app page: the release count, the certificate, and who published the listing.

## What is checked at install

Zapstore refuses a file when:

- its hash doesn't match the listing
- its Android signature doesn't match the listing
- a linked certificate proof is present and doesn't match the APK

The listing can come from the developer or from the Zapstore indexer. Either way, the app checks the file itself.

## Indexed and claimed listings

The indexer follows public release sources and publishes listings for apps whose developers haven't shown up yet. A developer can claim that listing. A claim is free. It gives them the metadata, their own releases, analytics, and zaps, and it proves they hold the signing key.

## What the relay refuses

The default catalog is open: there is no approval queue for an app to be listed. The relay and its checks can still reject malware, impersonation, and anything in the [Terms of Service](/terms). A refusal on Zapstore's relay doesn't stop a developer publishing the same app to another catalog. Users choose which catalogs to read.
