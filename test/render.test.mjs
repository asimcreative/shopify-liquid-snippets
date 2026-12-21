// Renders the snippets with LiquidJS and checks what the customer would read.
// Two filters are adjusted to match Shopify: money (a small stand-in that prints
// "Rs.1,500.00") and divided_by, which is integer division for whole numbers.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { Liquid } from 'liquidjs';

const engine = new Liquid({ root: fileURLToPath(new URL('../snippets/', import.meta.url)), extname: '.liquid' });
engine.registerFilter('money', (cents) => `Rs.${(Number(cents) / 100).toLocaleString('en-US', { minimumFractionDigits: 2 })}`);

engine.registerFilter('divided_by', (a, b) => (Number.isInteger(a) && Number.isInteger(b) ? Math.floor(a / b) : a / b));

function textOf(html) {
  return html.replace(/<(style|script|svg)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

const render = (name, vars) => engine.renderFile(name, vars).then(textOf);

const product = (...prices) => ({ variants: prices.map(([price, compare]) => ({ price, compare_at_price: compare })) });

test('sale badge: one discount for every variant is printed without "up to"', async () => {
  const same = product([75000, 100000], [75000, 100000]);
  assert.equal(await render('sls-sale-badge', { product: same }), 'Save 25%');
  assert.equal(await render('sls-sale-badge', { product: same, mode: 'amount' }), 'Save Rs.250.00');
});

test('sale badge: percent mode says "up to" when percentages differ', async () => {
  assert.equal(await render('sls-sale-badge', { product: product([90000, 100000], [70000, 100000]) }), 'Save up to 30%');
  assert.equal(await render('sls-sale-badge', { product: product([90000, 100000], [70000, null]) }), 'Save up to 10%');
});

test('sale badge: amount mode compares amounts, not percentages', async () => {
  // 10% off both variants, but Rs 100 on one and Rs 200 on the other.
  assert.equal(await render('sls-sale-badge', { product: product([90000, 100000], [180000, 200000]), mode: 'amount' }), 'Save up to Rs.200.00');
  // Rs 100 off both variants, although the percentages are 10% and 5%.
  assert.equal(await render('sls-sale-badge', { product: product([90000, 100000], [190000, 200000]), mode: 'amount' }), 'Save Rs.100.00');
});

test('sale badge: a single variant is exact and no discount renders nothing', async () => {
  const [variant] = product([66600, 100000]).variants;
  assert.equal(await render('sls-sale-badge', { product: product([1, 2]), variant }), 'Save 33%');
  assert.equal(await render('sls-sale-badge', { product: product([100000, null], [100000, 100000]) }), '');
});

const phones = ['923001234567', '+92 300 1234567', '0092 300 1234567', '(0092) 300-1234567'];
const waNumber = (html) => html.match(/https:\/\/wa\.me\/([^"?]*)/)?.[1];

test('order button: every way to write an international number gives the same link', async () => {
  for (const phone of phones) {
    const html = await engine.renderFile('sls-whatsapp-order', { product: product([100000, null]), phone });
    assert.equal(waNumber(html), '923001234567', phone);
  }
});

// Sections contain tags LiquidJS does not know; only the markup is needed here.
const chatSource = (await readFile(new URL('../sections/sls-whatsapp-chat.liquid', import.meta.url), 'utf8'))
  .replace(/{% (schema|stylesheet) %}[\s\S]*?{% end\1 %}/g, '');
const chat = (phone, design_mode = false) => engine.parseAndRender(chatSource, { section: { settings: { phone, label: 'Chat' } }, request: { design_mode } });

test('chat button: every way to write an international number gives the same link', async () => {
  for (const phone of phones) assert.equal(waNumber(await chat(phone)), '923001234567', phone);
});

test('chat button: the theme editor warns about a local number, the storefront does not', async () => {
  assert.match(await chat('0300 1234567', true), /use the international format/);
  assert.doesNotMatch(await chat('0300 1234567'), /use the international format/);
  assert.doesNotMatch(await chat('0092 300 1234567', true), /use the international format/);
  assert.match(await chat('', true), /add a phone number/);
});
