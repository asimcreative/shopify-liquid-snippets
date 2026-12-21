// Renders the snippets with LiquidJS and checks what the customer would read.
// Two filters are adjusted to match Shopify: money (a small stand-in that prints
// "Rs.1,500.00") and divided_by, which is integer division for whole numbers.

import { test } from 'node:test';
import assert from 'node:assert/strict';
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
