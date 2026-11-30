function hasPoint(location = {}) {
  return Array.isArray(location.coordinates) && location.coordinates.length === 2;
}

/** Switch the active location method while retaining each method's in-progress draft. */
export function switchReportLocationMode(location = {}, mode) {
  const currentMode = location.mode || (hasPoint(location) ? "map" : location.area ? "manual" : "");
  const manualArea = typeof location.manualArea === "string"
    ? location.manualArea
    : currentMode === "manual" || (!currentMode && !hasPoint(location)) ? String(location.area || "") : "";
  const mapArea = typeof location.mapArea === "string"
    ? location.mapArea
    : currentMode === "map" ? String(location.area || "") : "";
  const mapConfirmed = typeof location.mapConfirmed === "boolean"
    ? location.mapConfirmed
    : currentMode === "map" && Boolean(location.confirmed);
  const area = mode === "map" ? mapArea : manualArea;

  return {
    ...location,
    mode,
    area,
    manualArea,
    mapArea,
    mapConfirmed,
    confirmed: mode === "map" ? mapConfirmed : Boolean(area.trim()),
  };
}

/** Update the active method's text without discarding the other method's draft or point. */
export function updateReportLocationArea(location = {}, area) {
  if (location.mode === "map") {
    return { ...location, area, mapArea: area, mapConfirmed: false, confirmed: false };
  }
  return { ...location, area, manualArea: area, confirmed: Boolean(String(area).trim()) };
}

export function clearReportLocation(location = {}) {
  return {
    ...location,
    area: "",
    manualArea: "",
    mapArea: "",
    coordinates: null,
    confirmed: false,
    mapConfirmed: false,
  };
}

export function validateReportLocation(location = {}) {
  if (location.mode !== "manual" && location.mode !== "map") {
    return "Choose a location method.";
  }

  if (location.mode === "manual") {
    return String(location.area || "").trim()
      ? ""
      : "Enter a place or nearby landmark.";
  }

  const coordinates = location.coordinates;
  const validCoordinates =
    Array.isArray(coordinates) &&
    coordinates.length === 2 &&
    Number.isFinite(Number(coordinates[0])) &&
    Number.isFinite(Number(coordinates[1])) &&
    Math.abs(Number(coordinates[0])) <= 180 &&
    Math.abs(Number(coordinates[1])) <= 90;

  if (!validCoordinates || !location.confirmed) {
    return "Choose a valid point on the map and confirm the location.";
  }
  return "";
}

export function buildReportLocation(location = {}) {
  if (location.mode === "map") {
    const coordinates = location.coordinates.map(Number);
    return {
      area:
        String(location.area || "").trim() ||
        `Map point (${coordinates[1].toFixed(6)}, ${coordinates[0].toFixed(6)})`,
      type: "Point",
      coordinates,
    };
  }
  return { area: String(location.area || "").trim() };
}
