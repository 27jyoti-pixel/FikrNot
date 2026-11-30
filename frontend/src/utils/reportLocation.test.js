import test from "node:test";
import assert from "node:assert/strict";
import {
  buildReportLocation,
  clearReportLocation,
  switchReportLocationMode,
  updateReportLocationArea,
  validateReportLocation,
} from "./reportLocation.js";

test("manual landmarks validate after trimming; optional details are separate", () => {
  assert.equal(validateReportLocation({ mode: "manual", area: "  Library  " }), "");
  assert.match(validateReportLocation({ mode: "manual", area: "   " }), /landmark/);
  assert.match(validateReportLocation({ mode: "", area: "", description: "college" }), /method/);
});

test("map locations require a confirmed, valid point and landmark", () => {
  assert.match(validateReportLocation({ mode: "map", coordinates: [73.3, 22.2], confirmed: false }), /confirm/);
  assert.match(validateReportLocation({ mode: "map", area: "Library", coordinates: [181, 22], confirmed: true }), /map/);
  assert.equal(validateReportLocation({ mode: "map", coordinates: [73.3, 22.2], confirmed: true }), "");
});

test("manual entry remains independent from map coordinates", () => {
  assert.equal(validateReportLocation({ mode: "manual", area: "Library", coordinates: null }), "");
  assert.match(validateReportLocation({ mode: "manual", area: "", coordinates: [73.3, 22.2], confirmed: true }), /landmark/);
});

test("payload trims location labels and only sends coordinates for map mode", () => {
  assert.deepEqual(buildReportLocation({ mode: "manual", area: " Library " }), { area: "Library" });
  assert.deepEqual(buildReportLocation({ mode: "map", area: " Library ", coordinates: ["73.3", "22.2"] }), {
    area: "Library", type: "Point", coordinates: [73.3, 22.2],
  });
  assert.deepEqual(buildReportLocation({ mode: "map", area: "", coordinates: [73.3, 22.2] }), {
    area: "Map point (22.200000, 73.300000)", type: "Point", coordinates: [73.3, 22.2],
  });
});

test("switching methods preserves independent drafts and map coordinates", () => {
  const mapped = {
    mode: "map", area: "Near library", mapArea: "Near library", coordinates: [73.3, 22.2],
    confirmed: true, mapConfirmed: true,
  };
  const manual = switchReportLocationMode(mapped, "manual");
  assert.equal(manual.area, "");
  assert.deepEqual(manual.coordinates, [73.3, 22.2]);
  const withManualDraft = updateReportLocationArea(manual, "Hostel Block A");
  const backToMap = switchReportLocationMode(withManualDraft, "map");
  assert.equal(backToMap.area, "Near library");
  assert.deepEqual(backToMap.coordinates, [73.3, 22.2]);
  assert.equal(validateReportLocation(backToMap), "");
  assert.equal(switchReportLocationMode(backToMap, "manual").area, "Hostel Block A");
});

test("editing a map description invalidates confirmation but keeps the chosen point", () => {
  const edited = updateReportLocationArea({ mode: "map", area: "Old", coordinates: [73.3, 22.2], confirmed: true, mapConfirmed: true }, "New");
  assert.deepEqual(edited.coordinates, [73.3, 22.2]);
  assert.equal(edited.area, "New");
  assert.match(validateReportLocation(edited), /confirm/);
  assert.deepEqual(buildReportLocation(edited), { area: "New", type: "Point", coordinates: [73.3, 22.2] });
});

test("clearing location removes both drafts and coordinates without changing the active method", () => {
  const cleared = clearReportLocation({ mode: "map", area: "Near library", manualArea: "Hostel", mapArea: "Near library", coordinates: [73.3, 22.2], confirmed: true, mapConfirmed: true });
  assert.equal(cleared.mode, "map");
  assert.equal(cleared.area, "");
  assert.equal(cleared.manualArea, "");
  assert.equal(cleared.mapArea, "");
  assert.equal(cleared.coordinates, null);
  assert.equal(cleared.confirmed, false);
});
