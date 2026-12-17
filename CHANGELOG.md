# Changelog

All notable changes to this project are documented in this file. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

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
