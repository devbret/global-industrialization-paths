export function firstExistingKey(obj, keys) {
  for (const k of keys) if (k in obj) return k;
  return null;
}

export function detectSchema(sample) {
  const codeKey = firstExistingKey(sample, [
    "code",
    "country_code",
    "area_code",
    "Area Code",
    "AreaCode",
    "id",
  ]);
  const nameKey = firstExistingKey(sample, [
    "area",
    "country",
    "name",
    "Area",
    "Country",
    "country_name",
  ]);
  const xKey = firstExistingKey(sample, ["x", "X", "xValue", "x_value"]);
  const yKey = firstExistingKey(sample, ["y", "Y", "yValue", "y_value"]);
  const rKey = firstExistingKey(sample, [
    "r",
    "R",
    "size",
    "radius",
    "bubble",
    "bubble_size",
    "value",
    "Value",
  ]);
  return { codeKey, nameKey, xKey, yKey, rKey };
}
