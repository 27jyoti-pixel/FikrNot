import itemVocabulary from "./itemVocabulary.json" with { type: "json" };

const disallowedCharacters = /[^\p{L}\p{N}\s&'’./+()\-]/u;
const letterCharacters = /\p{L}/gu;
const commonAcronyms = new Set([
  "ac", "cpu", "gpu", "hdmi", "hp", "ibm", "id", "jbl", "led", "lg", "pc",
  "ram", "sim", "ssd", "tv", "usb",
]);
const vowelFreeWords = new Set(["crypt", "crypts", "hymn", "hymns", "lynx", "myth", "myths", "rhythm", "rhythms", "sync"]);
const keyboardRows = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];

export const ITEM_NAME_QUALITY_MESSAGE =
  "Enter a meaningful item name, such as Pen, Laptop or Water bottle.";
export const ITEM_CATEGORY_MESSAGE =
  "This item doesn't appear to belong to the selected category. Please choose the appropriate category.";
export const BRAND_QUALITY_MESSAGE =
  "Enter a valid brand name or leave this field blank.";

function normalizePhrase(value) {
  return String(value ?? "")
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function qualityCheck(value, { optional = false, maxLength = 100 } = {}) {
  if (typeof value !== "string") return { valid: false };
  const text = value.trim().replace(/\s+/g, " ");
  if (optional && !text) return { valid: true };
  if (!text || text.length > maxLength || disallowedCharacters.test(text)) {
    return { valid: false };
  }

  const letters = text.match(letterCharacters) || [];
  if (!letters.length || (!optional && text.length < 2)) return { valid: false };

  const normalizedLetters = letters.join("").toLowerCase();
  const normalizedText = normalizePhrase(text);
  const digitRuns = text.match(/\d+/gu) || [];
  const digitCount = (text.match(/\d/gu) || []).length;
  const symbolCount = (text.match(/[^\p{L}\p{N}\s]/gu) || []).length;
  if (digitRuns.some((run) => run.length >= 4)) return { valid: false };
  if (digitCount >= 3 && digitCount / text.length >= 0.25) return { valid: false };
  if (symbolCount / text.length > 0.3) return { valid: false };

  // Detect keyboard walks and alphabet runs without relying on a short blacklist.
  if (/(?:abcdefghijklmnopqrstuvwxyz|zyxwvutsrqponmlkjihgfedcba)/u.test(normalizedLetters)) {
    return { valid: false };
  }
  if (keyboardRows.some((row) => {
    const reversed = [...row].reverse().join("");
    return [row, reversed].some((sequence) =>
      Array.from({ length: Math.max(0, sequence.length - 3) }, (_, index) =>
        normalizedLetters.includes(sequence.slice(index, index + 4)),
      ).some(Boolean),
    );
  })) return { valid: false };
  if (/([a-z])\1{3,}/u.test(normalizedLetters)) return { valid: false };
  for (let index = 0; index <= normalizedLetters.length - 3; index += 1) {
    const sequence = normalizedLetters.slice(index, index + 3);
    const codes = [...sequence].map((character) => character.codePointAt(0));
    if (codes.every((code, offset) => offset === 0 || code === codes[offset - 1] + 1)) {
      return { valid: false };
    }
  }
  if (normalizedLetters.length >= 6 && /^(\w{1,3})\1{1,}$/u.test(normalizedLetters)) {
    return { valid: false };
  }

  const uniqueRatio = new Set(normalizedLetters).size / normalizedLetters.length;
  if (normalizedLetters.length >= 8 && uniqueRatio < 0.3) return { valid: false };

  // Unknown names need recognizable word structure. Allow familiar technical
  // initialisms and established vowel-free words, but don't treat y alone as
  // sufficient evidence for a long, otherwise random consonant string.
  const words = normalizedText.split(" ").filter(Boolean);
  for (let index = 0; index < words.length; index += 1) {
    const word = words[index];
    if (/[aeiou]/u.test(word) || vowelFreeWords.has(word)) continue;
    if (word.length === 1 || commonAcronyms.has(word)) continue;
    // Short y-words such as "gym" and "dry" are plausible; longer unknown
    // strings without a conventional vowel are not.
    if (word.length <= 4 && /y/u.test(word)) continue;
    return { valid: false };
  }

  return { valid: true };
}

export function validateItemNameQuality(value) {
  const result = qualityCheck(value);
  return result.valid
    ? { valid: true, message: "" }
    : { valid: false, message: ITEM_NAME_QUALITY_MESSAGE };
}

export function validateOptionalBrandQuality(value) {
  if (value === undefined || value === null || value === "") {
    return { valid: true, message: "" };
  }
  const result = qualityCheck(value, { optional: true, maxLength: 80 });
  return result.valid
    ? { valid: true, message: "" }
    : { valid: false, message: BRAND_QUALITY_MESSAGE };
}

function getKnownItemCategories(value) {
  const text = ` ${normalizePhrase(value)} `;
  const matches = [];

  for (const item of itemVocabulary.items) {
    const names = [item.name, ...item.aliases];
    for (const name of names) {
      const phrase = normalizePhrase(name);
      if (!phrase) continue;
      const needle = ` ${phrase} `;
      let fromIndex = 0;
      while (true) {
        const start = text.indexOf(needle, fromIndex);
        if (start < 0) break;
        matches.push({
          start,
          end: start + needle.length,
          length: phrase.length,
          categories: item.categories,
        });
        fromIndex = start + 1;
      }
    }
  }

  const mostSpecific = matches.filter(
    (match) =>
      !matches.some(
        (candidate) =>
          candidate.length > match.length &&
          candidate.start <= match.start &&
          candidate.end >= match.end,
      ),
  );
  return new Set(mostSpecific.flatMap((match) => match.categories));
}

export function validateItemCategory(itemName, category, categories) {
  if (!categories.includes(category)) {
    return { valid: false, message: "Choose a valid item category." };
  }
  if (!validateItemNameQuality(itemName).valid) return { valid: true, message: "" };

  const knownCategories = getKnownItemCategories(itemName);
  if (!knownCategories.size || knownCategories.has(category)) {
    return { valid: true, message: "" };
  }
  return { valid: false, message: ITEM_CATEGORY_MESSAGE };
}

export function validateReportItemFields(
  { itemName = "", category = "", brand = "" } = {},
  categories,
) {
  const errors = {};
  const nameResult = validateItemNameQuality(itemName);
  if (!nameResult.valid) errors.itemName = nameResult.message;

  if (!category || !categories.includes(category)) {
    errors.category = "Choose an item category to continue.";
  } else if (nameResult.valid) {
    const categoryResult = validateItemCategory(itemName, category, categories);
    if (!categoryResult.valid) errors.category = categoryResult.message;
  }

  const brandResult = validateOptionalBrandQuality(brand);
  if (!brandResult.valid) errors.brand = brandResult.message;

  return errors;
}

export { itemVocabulary };
