'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const inventory = require('../lib/inventory');
const orders = require('../lib/orders');

function product(stock, reserved) {
  return { id: 7, sku: 'TEST-007', name: 'Test product', stock, reserved };
}

function routeOrderItem(qty) {
  return {
    id: 7,
    sku: 'TEST-007',
    name: 'Test product',
    hsn: '1006',
    price: 10,
    qty
  };
}

test('CURRENT BEHAVIOUR: inventory.check allows buying exactly the last sellable unit', () => {
  const p = product(1, 0);
  assert.equal(inventory.getSellableStock(p), 1);
  const result = inventory.check([p], [{ id: 7, qty: 1 }]);

  assert.deepEqual(result, { ok: true });
});

test('CURRENT BEHAVIOUR: inventory.check rejects quantities above stock but accepts zero', () => {
  const p = product(1, 0);

  assert.equal(inventory.check([p], [{ id: 7, qty: 2 }]).ok, false);
  assert.deepEqual(inventory.check([p], [{ id: 7, qty: 0 }]), { ok: true });
});

test('CURRENT BEHAVIOUR: reserved units are excluded from the sellable quantity', () => {
  const p = product(4, 3);

  assert.equal(inventory.getSellableStock(p), 1);
  assert.deepEqual(inventory.check([p], [{ id: 7, qty: 1 }]), { ok: true });
  assert.equal(inventory.check([p], [{ id: 7, qty: 2 }]).ok, false);
});

test('CURRENT BEHAVIOUR: cancelling a pending route-shaped order restores stock once', () => {
  const p = product(10, 3);
  const item = routeOrderItem(2);
  const db = {
    products: [p],
    orders: [{ id: 50, status: 'pending', paymentMode: 'cash', items: [item], total: 20 }]
  };
  const before = { stock: p.stock, reserved: p.reserved };

  inventory.reserve(db.products, db.orders[0].items);
  const afterReserve = { stock: p.stock, reserved: p.reserved };
  const result = orders.cancel(db, 50, 'test cancellation');
  const afterCancel = { stock: p.stock, reserved: p.reserved };

  assert.deepEqual(before, { stock: 10, reserved: 3 });
  assert.deepEqual(afterReserve, { stock: 8, reserved: 3 });
  assert.equal(result.ok, true);
  assert.equal(result.order.status, 'cancelled');
  assert.deepEqual(afterCancel, { stock: 10, reserved: 3 });
});

test('FIXED BEHAVIOUR: inventory.check allows exactly the remaining sellable quantity', () => {
  const p = product(1, 0);
  assert.deepEqual(inventory.check([p], [{ id: 7, qty: 1 }]), { ok: true });
  assert.equal(inventory.check([p], [{ id: 7, qty: 2 }]).ok, false);
});

test('FIXED BEHAVIOUR: inventory.check allows stock minus reserved quantity exactly', () => {
  const p = product(4, 3);
  assert.equal(inventory.getSellableStock(p), 1);
  assert.deepEqual(inventory.check([p], [{ id: 7, qty: 1 }]), { ok: true });
  assert.equal(inventory.check([p], [{ id: 7, qty: 2 }]).ok, false);
});

test('FIXED BEHAVIOUR: cancellation restores deducted stock exactly once', () => {
  const p = product(10, 3);
  const item = routeOrderItem(2);
  const db = {
    products: [p],
    orders: [{ id: 50, status: 'pending', paymentMode: 'cash', items: [item], total: 20 }]
  };

  inventory.reserve(db.products, db.orders[0].items);
  assert.deepEqual({ stock: p.stock, reserved: p.reserved }, { stock: 8, reserved: 3 });
  const firstCancel = orders.cancel(db, 50, 'test cancellation');
  assert.equal(firstCancel.ok, true);
  assert.deepEqual({ stock: p.stock, reserved: p.reserved }, { stock: 10, reserved: 3 });
  const secondCancel = orders.cancel(db, 50, 'duplicate cancellation');
  assert.equal(secondCancel.ok, false);
  assert.deepEqual({ stock: p.stock, reserved: p.reserved }, { stock: 10, reserved: 3 });
});
