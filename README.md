# Shopify Liquid Snippets: WhatsApp order button, free shipping bar and COD snippets for Online Store 2.0

Shopify Liquid Snippets is a free, open-source collection of copy-paste Online Store 2.0 sections and snippets for Shopify cash-on-delivery stores (Pakistan and similar markets): WhatsApp chat and order buttons, a free-shipping progress bar, COD and delivery notes, honest stock urgency, sale badges and a size chart modal. Built by [Muhammad Asim Saleem](https://www.asimsaleem.dev).

```bash
git clone https://github.com/asimcreative/shopify-liquid-snippets.git
```

[![CI](https://github.com/asimcreative/shopify-liquid-snippets/actions/workflows/ci.yml/badge.svg)](https://github.com/asimcreative/shopify-liquid-snippets/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

## Features

- **No apps, no external JS libraries.** Plain Liquid, scoped CSS and a few lines of vanilla JS where needed.
- **Accessible markup.** Real buttons and links, `role="status"` / `role="progressbar"` where it helps, a native `<dialog>` for the modal, visible focus styles.
- **Scoped styles.** Every class starts with `sls-` (for example `.sls-fsb__fill`), so nothing leaks into your theme.
- **Respects `prefers-reduced-motion`.** Transitions and animations only run under `prefers-reduced-motion: no-preference`.
- **Documented in the file.** Each file starts with a header comment that lists its settings or parameters, where to render it and a usage example.

## What's included

### Sections (`sections/`)

| File | What it does |
| --- | --- |
| `sls-whatsapp-chat.liquid` | Floating WhatsApp chat button using `https://wa.me/<number>?text=`. Settings: phone (international format), prefilled message, label, position (left/right), offset, colors, hide on cart page. |
| `sls-announcement-countdown.liquid` | Announcement bar with an optional countdown to an ISO 8601 end time. Hides itself or shows "Offer ended" when the timer reaches zero. |
| `sls-trust-badges.liquid` | Row of up to 6 trust badges (COD, delivery, returns, secure checkout, support, original) as blocks, with built-in inline SVG icons. |

### Snippets (`snippets/`)

| File | What it does |
| --- | --- |
| `sls-free-shipping-bar.liquid` | "Add Rs.1,800.00 more for free delivery" with a progress bar, from `cart.total_price` and a `threshold` parameter. Amounts use `\| money`. |
| `sls-cod-note.liquid` | "Cash on delivery available" note on the product page. Optional subtext, excluded product tag and maximum price. |
| `sls-delivery-estimate.liquid` | "Estimated delivery: Fri, 18 Dec - Tue, 22 Dec", computed from `'now' \| date: '%s'` plus days, optionally skipping Sundays. |
| `sls-stock-urgency.liquid` | "Only 3 left in stock" from `variant.inventory_quantity`, shown only when `inventory_management` is `shopify` and stock is low. Follows variant changes. |
| `sls-sale-badge.liquid` | "Save 25%" or "Save Rs.500.00" from `compare_at_price`. On product cards it shows "Save up to X%" (or "Save up to Rs.500.00") when variants differ. Rounds down. |
| `sls-size-chart.liquid` | "Size chart" button that opens a native `<dialog>`. Content comes from the `custom.size_chart` product metafield (rich text, page reference or multi-line text) or a fallback page. |
| `sls-whatsapp-order.liquid` | "Order on WhatsApp" button that prefills product title, selected variant, quantity, price and product URL. |

## Installation

1. In Shopify admin, go to **Online Store > Themes**.
2. On your theme, choose **... > Duplicate** first. Work on the copy, then publish it when you are happy.
3. On the copy, choose **... > Edit code**.
4. For a **section**: in the `sections` folder, click **Add a new section**, name it exactly like the file (for example `sls-whatsapp-chat`), replace the contents with the file from this repo and save.
5. For a **snippet**: in the `snippets` folder, click **Add a new snippet**, name it exactly like the file (for example `sls-free-shipping-bar`), paste the contents and save.
6. Render it where you need it (see below). Sections can also be added from the theme editor (**Customize > Add section**).

If you use Shopify CLI, copy the files into your theme's `sections/` and `snippets/` folders and run `shopify theme dev` or `shopify theme push`.

## Render examples

```liquid
{%- comment -%} layout/theme.liquid, just before </body> {%- endcomment -%}
{% section 'sls-whatsapp-chat' %}

{%- comment -%} Cart drawer or cart page {%- endcomment -%}
{% render 'sls-free-shipping-bar', threshold: 3000 %}

{%- comment -%} Product page (Dawn: sections/main-product.liquid, or a "Custom Liquid" block) {%- endcomment -%}
{%- assign sls_form_id = 'product-form-' | append: section.id -%}
{% render 'sls-sale-badge', product: product, variant: product.selected_or_first_available_variant %}
{% render 'sls-stock-urgency', product: product, threshold: 5, form_id: sls_form_id %}
{% render 'sls-cod-note', product: product, subtext: 'Pay in cash when your parcel arrives' %}
{% render 'sls-delivery-estimate', min_days: 2, max_days: 5 %}
{% render 'sls-size-chart', product: product, page_handle: 'size-chart' %}
{% render 'sls-whatsapp-order', product: product, phone: '923001234567', form_id: sls_form_id %}

{%- comment -%} Product cards (Dawn: snippets/card-product.liquid) {%- endcomment -%}
{% render 'sls-sale-badge', product: card_product %}
```

> In a **Custom Liquid** block, `section.id` refers to the section that contains the block, so the `form_id` example above works there too.

## Theme compatibility

- Written for **Online Store 2.0** themes and designed around the structure of **Dawn** and Dawn-based themes (such as Sense, Craft, Refresh and Studio). Other OS 2.0 themes work too; only the placement and the product form lookup may differ.
- Uses `{% render %}` only (never the deprecated `{% include %}`), and documented Liquid objects and filters.
- Sections use `{% stylesheet %}` / `{% javascript %}` so their CSS and JS are loaded once. Snippets use small inline `<style>` and `<script>` blocks (scripts guard against running twice).
- **Variant changes.** `sls-stock-urgency` and `sls-whatsapp-order` read the selected variant from the product form's `[name="id"]` input. That is how Dawn and most OS 2.0 themes work. If your theme stores the variant elsewhere, pass the correct `form_id` or adapt the small `findForm()` function.
- **Multi-currency.** `sls-free-shipping-bar` compares `cart.total_price` (customer currency) with a fixed threshold. On stores with several currencies, pass a per-market threshold or use it on a single-currency store.
- **Page caching.** Shopify caches storefront HTML, so `sls-delivery-estimate` uses the time the page was rendered. That is fine for a day-level range but not for exact cut-off timers.
- **WhatsApp icon.** The buttons use a neutral chat-bubble icon. If you want the official WhatsApp logo, follow WhatsApp's brand guidelines and swap the inline SVG.

## Checks

```bash
npm install
npm test
```

`scripts/check.mjs` has no dependencies. For every file in `sections/` and `snippets/` it checks that:

- the file starts with a `{% comment %}` usage header that includes a `Usage:` example;
- Liquid block tags are balanced, including tags inside `{% liquid %}`;
- `{% include %}` is not used;
- phone numbers are never printed raw: every `{{ }}` that outputs a phone variable uses `| escape` (HTML attributes) or `| url_encode` (URLs);
- each section has exactly one `{% schema %}` whose body is valid JSON and follows basic rules (name of 25 characters or fewer, unique setting ids, valid `range` defaults and step counts, `select` defaults that exist in `options`, preset blocks that exist). Snippets must not have a schema.

`npm test` then renders the sale badge and the WhatsApp buttons with [LiquidJS](https://liquidjs.com/) (a development dependency, so run `npm install` first) and compares the text and links with what the customer should get.

Inside a full theme you can also run Shopify's own linter with `shopify theme check`.

## Contributing

Issues and pull requests are welcome. Please keep new snippets in the same style: one file per feature, an `sls-` class prefix, a usage header, no external libraries, accessible markup, and motion only under `prefers-reduced-motion: no-preference`. Run `npm test` before opening a pull request.

## FAQ

### Are these Shopify snippets free?

Yes. They are open source under the MIT licence, so you can use them in your own and client stores.

### Do I need a Shopify app to use them?

No. Every feature is plain Liquid with scoped CSS and, where needed, a few lines of vanilla JavaScript. Nothing loads from an external library or service.

### How do I add an "Order on WhatsApp" button to a Shopify product page?

Add `snippets/sls-whatsapp-order.liquid` to your theme and render it in the product section with `{% render 'sls-whatsapp-order', product: product, phone: '923001234567' %}` (the phone number in international format, digits only). The message is prefilled with the product title, selected variant, quantity, price and product URL.

### How do I show a free shipping progress bar in the cart?

Render `{% render 'sls-free-shipping-bar', threshold: 3000 %}` in the cart drawer or cart page. It compares `cart.total_price` with the threshold and shows how much more is needed for free delivery.

### Which Shopify themes do they work with?

They are written for Online Store 2.0 themes and designed around Dawn and Dawn-based themes such as Sense, Craft, Refresh and Studio. Other OS 2.0 themes work too; only the placement and the product form lookup may differ.

### Does the stock urgency message show real stock?

Yes. `sls-stock-urgency` reads `variant.inventory_quantity` and only shows when Shopify tracks inventory for the variant and stock is at or below your threshold. It updates when the customer changes variant.

## License

[MIT](LICENSE) © 2026 Muhammad Asim Saleem. Built by [Muhammad Asim Saleem](https://www.asimsaleem.dev).
