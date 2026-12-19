'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const orders = require('../lib/orders');
const dates = require('../lib/dates');
const ledger = require('../lib/ledger');

function sampleOrders() {
  return {
    orders: [
      { id: 1, date: '15/03/2022' },
      { id: 2, date: '30/01/2022' },
      { id: 3, date: '28/12/2021' }
    ]
  };
}

function sampleCustomer() {
  return {
    id: 1,
    name: 'Meera Joshi',
    openingBalance: 450,
    totalBilled: 1982.01,
    totalSettled: 1200,
    balance: 1232.01
  };
}

function sampleLedgerDb(customer) {
  return { customers: [customer || sampleCustomer()], nextSettlementId: 501, settlements: [] };
}

test('CURRENT BEHAVIOUR: orders.list sorts mixed DD/MM/YYYY dates chronologically', () => {
  const result = orders.list(sampleOrders());
  assert.deepEqual(result.map((order) => order.id), [1, 2, 3]);
});

test('CURRENT BEHAVIOUR: YYYY-MM-DD from/to filters select the inclusive real date range', () => {
  const db = sampleOrders();
  const fromOnly = orders.list(db, { from: '2022-01-01' });
  const throughFebruary = orders.list(db, { to: '2022-02-01' });
  const range = orders.list(db, { from: '2022-01-01', to: '2022-02-01' });

  assert.deepEqual(fromOnly.map((order) => order.id), [1, 2]);
  assert.deepEqual(throughFebruary.map((order) => order.id), [2, 3]);
  assert.deepEqual(range.map((order) => order.id), [2]);
});

test('CURRENT BEHAVIOUR: dates.normalizeDateKey converts picker dates to DD/MM/YYYY', () => {
  assert.equal(dates.normalizeDateKey('2022-03-15'), '15/03/2022');
  assert.equal(dates.normalizeDateKey(' 15/03/2022 '), '15/03/2022');
  assert.equal(dates.normalizeDateKey(''), '');
});

test('CURRENT BEHAVIOUR: numeric settlement amount reduces Meera balance correctly', () => {
  const customer = sampleCustomer();
  const result = ledger.recordSettlement(sampleLedgerDb(customer), 1, 500, 'cash');

  assert.equal(result.ok, true);
  assert.equal(customer.totalSettled, 1700);
  assert.equal(customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('CURRENT BEHAVIOUR: numeric-string settlement is added as a number', () => {
  const customer = sampleCustomer();
  const result = ledger.recordSettlement(sampleLedgerDb(customer), 1, '500', 'cash');

  assert.equal(result.ok, true);
  assert.equal(customer.totalSettled, 1700);
  assert.equal(customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('CURRENT BEHAVIOUR: zero settlement is rejected without changing the customer', () => {
  const customer = sampleCustomer();
  const result = ledger.recordSettlement(sampleLedgerDb(customer), 1, 0, 'cash');

  assert.equal(result.ok, false);
  assert.equal(customer.totalSettled, 1200);
  assert.equal(customer.balance, 1232.01);
});

test('CURRENT BEHAVIOUR: negative settlement is rejected without changing the customer', () => {
  const customer = sampleCustomer();
  const result = ledger.recordSettlement(sampleLedgerDb(customer), 1, -25, 'cash');

  assert.equal(result.ok, false);
  assert.equal(customer.totalSettled, 1200);
  assert.equal(customer.balance, 1232.01);
});

test('CURRENT BEHAVIOUR: non-numeric settlement string is rejected without changing the customer', () => {
  const customer = sampleCustomer();
  const result = ledger.recordSettlement(sampleLedgerDb(customer), 1, 'not-money', 'cash');

  assert.equal(result.ok, false);
  assert.equal(customer.totalSettled, 1200);
  assert.equal(customer.balance, 1232.01);
});

test('FIXED BEHAVIOUR: orders.list sorts mixed dates newest first chronologically', () => {
  const result = orders.list(sampleOrders());
  assert.deepEqual(result.map((order) => order.id), [1, 2, 3]);
});

test('FIXED BEHAVIOUR: YYYY-MM-DD from/to filters select the inclusive real date range', () => {
  const db = sampleOrders();
  const fromOnly = orders.list(db, { from: '2022-01-01' });
  const throughFebruary = orders.list(db, { to: '2022-02-01' });
  const range = orders.list(db, { from: '2022-01-01', to: '2022-02-01' });

  assert.deepEqual(fromOnly.map((order) => order.id), [1, 2]);
  assert.deepEqual(throughFebruary.map((order) => order.id), [2, 3]);
  assert.deepEqual(range.map((order) => order.id), [2]);
});

test('FIXED BEHAVIOUR: numeric-string settlement reduces Meera balance as 500', () => {
  const customer = sampleCustomer();
  const result = ledger.recordSettlement(sampleLedgerDb(customer), 1, '500', 'cash');

  assert.equal(result.ok, true);
  assert.equal(customer.totalSettled, 1700);
  assert.equal(customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('FIXED BEHAVIOUR: zero, negative, and non-numeric settlements are rejected unchanged', () => {
  for (const amount of [0, -25, 'not-money']) {
    const customer = sampleCustomer();
    const result = ledger.recordSettlement(sampleLedgerDb(customer), 1, amount, 'cash');

    assert.equal(result.ok, false, `amount ${String(amount)} should be rejected`);
    assert.equal(customer.totalSettled, 1200);
    assert.equal(customer.balance, 1232.01);
  }
});
