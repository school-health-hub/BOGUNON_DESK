# GC-08 product integration candidate

- Product base: `codex/beta16-rc-01` at `c77f717abceffff70a57bee219240f5be941fb1b`.
- Calendar source: `d9a2d16f80eac774eb1992527493c3168113a9ec`.
- Common ancestor: `3e8905e52be22b4197074e389b6fd4b47cec4fc0`.

The candidate applies the calendar code and tests as a scoped patch on the
beta.16 base. It preserves the beta.16 workflow and Guardian commits. The
shared Main, Preload, settings and Dashboard entry points gain calendar wiring.
The existing layout IDs, storage contracts and update implementation remain
in place. The earlier QA branch and isolated profile remain available for GC-07.

## Release configuration

In an approved release build with a fresh output directory, set
`BOGUNON_GOOGLE_PRODUCT_OAUTH_CONFIG` to the path of the release-owned,
untracked Desktop OAuth JSON. The file has exactly four fields: `version`
(number 1), `channel` (string product), `clientId` (Google Desktop client ID),
and `clientSecret` (matching Desktop client secret). Use a product client
distinct from the QA client. The environment variable supplies a path only.
The build validates and copies the approved fields into the runtime root as
`google-calendar-product-oauth.json`.

The existing builder includes the product file at the ASAR root, where Main
reads it through Electron's app path for installed and Portable releases.
The QA filename and unpackaged QA environment path are separate. With a
missing or invalid product file, Google connectivity is disabled while the
rest of DESK can start. Desktop configuration distributed inside the app
can be extracted. User access and refresh tokens are held separately in
the encrypted vault and are never part of the product configuration.
Packaged sessions require a matching client ID before restore or refresh.
Legacy or mismatched sessions prompt for reconnection.

Actual product credentials, publication in Google Cloud, installed and Portable
launch verification, and live product OAuth are separate approval steps.
GC-07 live edits/deletion, reverse sync and offline verification retain their
previous status. The prior limited ASAR result applies to the GC-07 revision.

## Candidate verification

Main/Preload and Renderer type checks passed. The first focused run passed
13 files and identified a release-schema field-order defect and two old UI test
fixtures that did not supply the optional Desktop Panel context or confirm the
shared confirmation dialog. After correcting them, all three affected files
passed (22 tests). Together these runs cover all 16 selected files and 67
distinct tests, including the local calendar, settings, Dashboard routes and
synthetic profile protection.

The production runtime build was held at 1,007 MiB available RAM against the
1,024 MiB Vite start gate. End-to-end release injection, this candidate's ASAR
and Windows GUI were not run. The existing GC-07 runtime and isolated profile
remain separate. No actual product credentials or external calendar writes were
used by this candidate.
