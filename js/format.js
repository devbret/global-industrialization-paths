const fmtNum = d3.format(",.2f");
const fmtInt = d3.format(",");

export function niceValue(v) {
  if (v == null || Number.isNaN(v)) return "-";
  if (Math.abs(v) >= 1000) return fmtInt(v);
  return fmtNum(v);
}
