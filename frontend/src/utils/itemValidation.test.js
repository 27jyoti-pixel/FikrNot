import assert from "node:assert/strict";
import test from "node:test";
import { CATEGORIES } from "./constants.js";
import {
  validateItemCategory,
  validateItemNameQuality,
  validateOptionalBrandQuality,
  validateReportItemFields,
  itemVocabulary,
} from "../../../shared/itemValidation.mjs";

test("item-name quality accepts common and plausible unfamiliar item names", () => {
  for (const itemName of ["Pen", "Notebook", "Laptop", "Water bottle", "Scientific calculator", "KiranCraft key case", "USB-C cable", "T-shirt"]) {
    assert.equal(validateItemNameQuality(itemName).valid, true, itemName);
  }
  for (const itemName of [
    "xyz", "abc", "qwerty", "asdf", "aaaaaa", "bbbbbb", "tyfcygjh", "zxqvbn",
    "12345", "!!!", "@@@", "pen12345", "abcdef", "zxqw",
  ]) {
    assert.equal(validateItemNameQuality(itemName).valid, false, itemName);
  }
});

test("known item categories and aliases are checked against FikrNot categories", () => {
  assert.ok(itemVocabulary.items.length < 50, "the vocabulary remains lightweight");
  assert.ok(itemVocabulary.items.every((item) => item.categories.every((category) => CATEGORIES.includes(category))));
  assert.equal(validateItemCategory("Pen", "Books/Stationery", CATEGORIES).valid, true);
  assert.equal(validateItemCategory("ballpoint pen", "Books/Stationery", CATEGORIES).valid, true);
  assert.equal(validateItemCategory("Pen", "Electronics", CATEGORIES).valid, false);
  assert.equal(validateItemCategory("Textbook", "Books/Stationery", CATEGORIES).valid, true);
  assert.equal(validateItemCategory("Laptop", "Electronics", CATEGORIES).valid, true);
  assert.equal(validateItemCategory("phone", "Electronics", CATEGORIES).valid, true);
  assert.equal(validateItemCategory("KiranCraft item", "Books/Stationery", CATEGORIES).valid, true);
  assert.equal(validateItemCategory("Scientific calculator", "Electronics", CATEGORIES).valid, true);
  assert.equal(validateItemCategory("Scientific calculator", "Books/Stationery", CATEGORIES).valid, true);
  assert.equal(validateItemCategory("Keys", "Accessories", CATEGORIES).valid, true);
});

test("brand quality stays optional and allows plausible uncommon brands", () => {
  for (const brand of ["Apple", "Samsung", "HP", "Parker", "", "   ", "KiranCraft"]) {
    assert.equal(validateOptionalBrandQuality(brand).valid, true, JSON.stringify(brand));
  }
  for (const brand of ["xyz", "aaaaaa", "12345", "!!!", "pen12345", "tyfcygjh"]) {
    assert.equal(validateOptionalBrandQuality(brand).valid, false, brand);
  }
});

test("frontend field feedback identifies item, category and brand errors", () => {
  assert.deepEqual(
    validateReportItemFields(
      { itemName: "xyz", category: "Books/Stationery", brand: "!!!" },
      CATEGORIES,
    ),
    {
      itemName: validateItemNameQuality("xyz").message,
      brand: validateOptionalBrandQuality("!!!").message,
    },
  );
  assert.match(
    validateReportItemFields({ itemName: "Pen", category: "Electronics" }, CATEGORIES).category,
    /appropriate category/i,
  );
});
