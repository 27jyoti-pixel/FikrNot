const assert = require('node:assert/strict');
const test = require('node:test');
const { validationResult } = require('express-validator');
const { reportValidator } = require('./validators');

const validReport = {
  itemName: 'Blue Samsung phone',
  category: 'Electronics',
  brand: 'Samsung',
  location: { area: 'Student hostel' },
};

async function getReportErrors(overrides = {}) {
  const request = { body: { ...validReport, ...overrides } };
  await Promise.all(reportValidator.map((validator) => validator.run(request)));
  return validationResult(request).array();
}

test('report API validation accepts quality item names and optional valid or blank brands', async () => {
  for (const itemName of ['Pen', 'Notebook', 'Laptop', 'Water bottle', 'Scientific calculator', 'KiranCraft gizmo', 'USB-C cable', 'T-shirt']) {
    const category = itemName === 'Pen' || itemName === 'Notebook' || itemName === 'Scientific calculator'
      ? 'Books/Stationery'
      : itemName === 'Water bottle'
        ? 'Accessories'
        : itemName === 'T-shirt'
          ? 'Clothing'
      : 'Electronics';
    assert.deepEqual(await getReportErrors({ itemName, category, brand: '' }), [], itemName);
  }
});

test('report API validation rejects meaningless item names', async () => {
  for (const itemName of [
    'xyz', 'abc', 'qwerty', 'asdf', 'aaaaaa', 'bbbbbb', 'tyfcygjh', 'zxqvbn',
    '12345', '!!!', '@@@', 'pen12345', 'abcdef', '@@##', 'zxqw',
  ]) {
    const errors = await getReportErrors({ itemName });
    assert.ok(errors.some((error) => error.path === 'itemName'), itemName);
  }
});

test('report API validation rejects known category mismatches and accepts aliases', async () => {
  assert.ok((await getReportErrors({ itemName: 'Pen', category: 'Electronics' }))
    .some((error) => error.path === 'category'));
  assert.deepEqual(await getReportErrors({ itemName: 'ballpoint pen', category: 'Books/Stationery' }), []);
  assert.deepEqual(await getReportErrors({ itemName: 'Textbook', category: 'Books/Stationery' }), []);
  assert.deepEqual(await getReportErrors({ itemName: 'Charger', category: 'Electronics' }), []);
});

test('report API validation rejects gibberish brands but accepts unknown plausible brands', async () => {
  for (const brand of ['xyz', 'aaaaaa', '12345', '!!!', 'pen12345', 'tyfcygjh']) {
    const errors = await getReportErrors({ brand });
    assert.ok(errors.some((error) => error.path === 'brand'), brand);
  }
  assert.deepEqual(await getReportErrors({ brand: '' }), []);
  assert.deepEqual(await getReportErrors({ brand: 'KiranCraft' }), []);
});
