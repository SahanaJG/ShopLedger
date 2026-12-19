'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

const cases = [
  {
    name: 'CURRENT BEHAVIOUR: #1001 mixed 5% and 12% HSN items without coupon',
    order: {
      id: 1001,
      coupon: '',
      items: [
        { name: 'Rice', sku: 'GRN-001', hsn: '1006', gstRate: 5, price: 640, qty: 1 },
        { name: 'Ghee', sku: 'DRY-001', hsn: '0405', gstRate: 12, price: 450, qty: 1 }
      ]
    },
    expectedInvoice: { subtotal: 1090, discount: 0, tax: 86, cgst: 43, sgst: 43, total: 1176, gst: [5, 12], lineTax: [32, 54] }
  },
  {
    name: 'CURRENT BEHAVIOUR: #1002 SAVE10 discount is capped and deducted before GST',
    order: {
      id: 1002,
      coupon: 'SAVE10',
      items: [{ name: 'Tea', sku: 'BEV-001', hsn: '0902', gstRate: 18, price: 500, qty: 1 }]
    },
    expectedInvoice: { subtotal: 500, discount: 50, tax: 81, cgst: 40.5, sgst: 40.5, total: 531, gst: [18], lineTax: [81] }
  },
  {
    name: 'CURRENT BEHAVIOUR: #1004 SAVE10 respects the ₹150 cap before GST',
    order: {
      id: 1004,
      coupon: 'SAVE10',
      items: [{ name: 'Groundnut Oil', sku: 'OIL-002', hsn: '1508', gstRate: 5, price: 1120, qty: 2 }]
    },
    expectedInvoice: { subtotal: 2240, discount: 150, tax: 104.5, cgst: 52.25, sgst: 52.25, total: 2194.5, gst: [5], lineTax: [104.5] }
  },
  {
    name: 'CURRENT BEHAVIOUR: #1008 18% item without coupon',
    order: {
      id: 1008,
      coupon: '',
      items: [{ name: 'Tea', sku: 'BEV-001', hsn: '0902', gstRate: 18, price: 590, qty: 1 }]
    },
    expectedInvoice: { subtotal: 590, discount: 0, tax: 106.2, cgst: 53.1, sgst: 53.1, total: 696.2, gst: [18], lineTax: [106.2] }
  }
];

for (const scenario of cases) {
  test(scenario.name, () => {
    const checkout = pricing.computeTotals(scenario.order.items, scenario.order.coupon);
    const actual = invoice.computeInvoiceFigures(scenario.order);

    assert.ok(checkout, 'checkout calculation is exercised on the same items and coupon');
    assert.deepEqual({
      subtotal: actual.subtotal,
      discount: actual.discount,
      tax: actual.tax,
      cgst: actual.cgst,
      sgst: actual.sgst,
      total: actual.total,
      gst: actual.rows.map((row) => row.gstPercent),
      lineTax: actual.rows.map((row) => row.lineTax)
    }, scenario.expectedInvoice);
  });
}

for (const scenario of cases) {
  test(`FIXED BEHAVIOUR: #${scenario.order.id} invoice figures match checkout`, () => {
    const checkout = pricing.computeTotals(scenario.order.items, scenario.order.coupon);
    const actual = invoice.computeInvoiceFigures(scenario.order);

    assert.deepEqual({
      subtotal: actual.subtotal,
      discount: actual.discount,
      tax: actual.tax,
      cgst: actual.cgst,
      sgst: actual.sgst,
      total: actual.total,
      gst: actual.rows.map((row) => row.gstPercent),
      lineTax: actual.rows.map((row) => row.lineTax)
    }, {
      subtotal: checkout.subtotal,
      discount: checkout.discount,
      tax: checkout.tax,
      cgst: checkout.cgst,
      sgst: checkout.sgst,
      total: checkout.total,
      gst: checkout.lines.map((line) => line.gstPercent),
      lineTax: checkout.lines.map((line) => line.tax)
    });
  });
}
