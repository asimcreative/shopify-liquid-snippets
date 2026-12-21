# Changelog

All notable changes to this project are documented in this file. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [1.0.2] - 2026-12-21

### Fixed

- `sls-whatsapp-order` and `sls-whatsapp-chat`: a number written with the `00` prefix (`0092 300 1234567`) kept the zeros, which `wa.me` links do not accept. The prefix is now removed, like `+` already was. In the theme editor, the chat section also shows a notice when a local number (`0300 1234567`) is entered.
- `sls-sale-badge` with `mode: 'amount'` decided whether to print "up to" by comparing percentages. Two variants at 10% off, one saving Rs 100 and the other Rs 200, were both labelled "Save Rs.200.00"; the badge now says "Save up to Rs.200.00". Variants that save the same amount no longer get a needless "up to".
- `sls-announcement-countdown`: an end time typed with a space instead of the `T` (`2026-12-31 23:59:00+05:00`) is now normalised before parsing. ECMAScript only defines the `T` form, so the space form parsed in some browsers and returned `NaN` in others, which left the timer hidden there.

## [1.0.1] - 2026-12-16

### Fixed

- `sls-whatsapp-order` and `sls-whatsapp-chat` printed the phone number into `href` and `data-phone` without escaping. Only `+`, spaces, dashes and brackets were removed, so a value with quotes or other characters could break the markup. The number now goes through `| url_encode` in `wa.me` links and `| escape` in the `data-phone` attribute, and the order button's script encodes it with `encodeURIComponent()` when it rebuilds the link.

### Added

- `npm test` fails when a `{{ }}` output prints a phone variable without `| escape` or `| url_encode`.

## [1.0.0] - 2026-12-16

### Added

- Sections: `sls-whatsapp-chat` (floating WhatsApp chat button), `sls-announcement-countdown` (announcement bar with optional countdown), `sls-trust-badges` (trust badge row with blocks).
- Snippets: `sls-free-shipping-bar`, `sls-cod-note`, `sls-delivery-estimate`, `sls-stock-urgency`, `sls-sale-badge`, `sls-size-chart`, `sls-whatsapp-order`.
- `scripts/check.mjs` (`npm test`): checks usage headers, balanced Liquid block tags, no `{% include %}`, and valid section `{% schema %}` JSON.
