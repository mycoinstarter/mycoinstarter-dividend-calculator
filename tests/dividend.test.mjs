import { test } from 'node:test';
import assert from 'node:assert/strict';
import { project, capitalFor } from '../js/dividend-math.js';
import { readFileSync } from 'node:fs';
const base = {
    initial: 10000,
    monthly: 0,
    years: 1,
    yieldRate: 6,
    growth: 0,
    price: 0,
    tax: 20,
    inflation: 0,
};
const near = (x, y) => assert.ok(Math.abs(x - y) < 1e-7, x + ' vs ' + y);
test('Income goal uses net annual yield and handles zero yield', () => {
    near(capitalFor(1000, 4, 0), 300000);
    near(capitalFor(1000, 4, 25), 400000);
    assert.equal(capitalFor(0, 0, 100), 0);
    assert.equal(capitalFor(1, 4, 100), null);
    assert.equal(capitalFor(1, 0, 0), null);
});
test('Tax precedes reinvestment, payouts stay separate from the portfolio', () => {
    const { cash, drip } = project(base)[1];
    near(drip.balance, 10000 * 1.004 ** 12);
    near(drip.cash, 0);
    near(cash.balance, 10000);
    near(cash.cash, 480);
    near(cash.annual, 480);
    near(cash.yoc, 0.048);
});
test('Month-end purchases start paying next month', () => {
    const { cash, paid } = project({ ...base, initial: 0, monthly: 100 })[1];
    near(paid, 1200);
    near(cash.cash, 100 * 66 * 0.004);
    near(cash.annual, 1200 * 0.048);
});
test('Price changes do not multiply DPS, inflation adjusts buying power', () => {
    const { cash } = project({ ...base, price: 20, growth: 5, inflation: 5 })[1];
    near(cash.balance, 12000);
    near(cash.annual, 504);
    near(cash.real, 40);
});
test('Zero amounts and impossible inputs', () => {
    const { cash } = project({ ...base, initial: 0 })[1];
    assert.equal(cash.yoc, null);
    assert.throws(() => project({ ...base, years: 1.5 }));
    assert.throws(() => project({ ...base, tax: 101 }));
    assert.throws(() => project({ ...base, price: -50, years: 80 }));
});

const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
test('18 supported currencies, USD first', () => {
    const options = [...page.matchAll(/<option>([A-Z]{3})<\/option>/g)].map((m) => m[1]);
    assert.deepEqual(
        options,
        'USD EUR GBP RON AED AUD BRL CAD CHF EGP IDR INR JPY MXN PLN SAR TRY VND'.split(' '),
    );
});
test('Full withholding leaves no income or reinvestment', () => {
    const { cash, drip } = project({ ...base, tax: 100, years: 80 })[80];
    assert.deepEqual(cash, drip);
    assert.equal(cash.annual, 0);
});
test('The starting point excludes future contributions', () => {
    const rows = project({ ...base, monthly: 200, years: 10 });
    assert.equal(rows.length, 11);
    near(rows[0].paid, 10000);
    near(rows[0].cash.real, 40);
    near(rows[10].paid, 34000);
});
test('Offline assets exist and preview metadata references a local PNG', () => {
    for (const [, path] of page.matchAll(/(?:src|href)="((?:assets|js|css)\/[^"]+)"/g))
        assert.ok(readFileSync(new URL('../' + path, import.meta.url)).length);
    const png = readFileSync(new URL('../assets/dividend-preview.png', import.meta.url));
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1280, 640]);
    assert.equal(page.split('/assets/dividend-preview.png').length, 3);
    assert.ok(page.includes('rel="canonical" href="https://mycoinstarter.com/dividend-income-calculator"'));
});
