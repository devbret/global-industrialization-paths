import { FORCE_LINEAR_X, MARGIN, TRANSITION_MS } from "./config.js";
import { state } from "./state.js";
import { niceValue } from "./format.js";
import { showTooltip, hideTooltip } from "./tooltip.js";

const svg = d3.select("#chart");

let innerW = 0;
let innerH = 0;

const x = (FORCE_LINEAR_X ? d3.scaleLinear() : d3.scaleLog()).clamp(true);
const y = d3.scaleLinear().clamp(true);
const r = d3.scaleSqrt().clamp(true);

const g = svg.append("g");
const gridX = g.append("g").attr("class", "grid");
const gridY = g.append("g").attr("class", "grid");
const gx = g.append("g").attr("class", "axis");
const gy = g.append("g").attr("class", "axis");

const nodesLayer = g.append("g");

const xLabel = svg
  .append("text")
  .attr("text-anchor", "middle")
  .attr("fill", "rgba(230,237,243,0.85)")
  .attr("font-size", 12)
  .text("x");

const yLabel = svg
  .append("text")
  .attr("text-anchor", "middle")
  .attr("fill", "rgba(230,237,243,0.85)")
  .attr("font-size", 12)
  .text("y");

const yearReadout = document.getElementById("yearReadout");
const watermark = document.getElementById("watermark");

function safeX(val) {
  if (val == null || !isFinite(val)) return null;
  if (FORCE_LINEAR_X) return +val;
  if (+val <= 0) return null;
  return +val;
}

function safeY(val) {
  if (val == null || !isFinite(val)) return null;
  return +val;
}

export function resize() {
  const rect = document.getElementById("app").getBoundingClientRect();
  const width = Math.max(320, Math.floor(rect.width));
  const height = Math.max(320, Math.floor(rect.height));

  svg.attr("viewBox", `0 0 ${width} ${height}`);

  innerW = width - MARGIN.left - MARGIN.right;
  innerH = height - MARGIN.top - MARGIN.bottom;

  x.range([0, innerW]);
  y.range([innerH, 0]);
  r.range([2, Math.max(14, Math.min(36, innerW / 24))]);

  g.attr("transform", `translate(${MARGIN.left},${MARGIN.top})`);
  gx.attr("transform", `translate(0,${innerH})`);

  xLabel.attr("x", MARGIN.left + innerW / 2).attr("y", height - 18);
  yLabel
    .attr("x", 18)
    .attr("y", MARGIN.top + innerH / 2)
    .attr("transform", `rotate(-90 18 ${MARGIN.top + innerH / 2})`);

  if (state.hasDomains) {
    renderAxesAndGrid();
    renderYear(state.years[state.yearIndex], false);
  }
}

window.addEventListener("resize", resize);

function renderAxesAndGrid() {
  const xAxis = FORCE_LINEAR_X
    ? d3.axisBottom(x).ticks(10)
    : d3.axisBottom(x).ticks(10, "~s");
  const yAxis = d3.axisLeft(y).ticks(10);

  gx.call(xAxis);
  gy.call(yAxis);

  gridX
    .attr("transform", `translate(0,${innerH})`)
    .call(
      (FORCE_LINEAR_X ? d3.axisBottom(x).ticks(10) : d3.axisBottom(x).ticks(10))
        .tickSize(-innerH)
        .tickFormat(""),
    );

  gridY.call(d3.axisLeft(y).ticks(10).tickSize(-innerW).tickFormat(""));

  gridX.select(".domain").remove();
  gridY.select(".domain").remove();
}

export function computeDomains() {
  const allPoints = [];
  for (const yStr of Object.keys(state.data.byYear)) {
    const arr = state.data.byYear[yStr] || [];
    for (const d of arr) allPoints.push(d);
  }

  const xVals = allPoints
    .map((d) => (state.keys.xKey ? d[state.keys.xKey] : null))
    .map((v) => +v)
    .filter((v) => isFinite(v) && (FORCE_LINEAR_X ? true : v > 0));

  const yVals = allPoints
    .map((d) => (state.keys.yKey ? d[state.keys.yKey] : null))
    .map((v) => +v)
    .filter((v) => isFinite(v));

  const rVals = allPoints
    .map((d) => (state.keys.rKey ? d[state.keys.rKey] : null))
    .map((v) => +v)
    .filter((v) => isFinite(v) && v >= 0);

  const xMin = d3.min(xVals),
    xMax = d3.max(xVals);
  const yMin = d3.min(yVals),
    yMax = d3.max(yVals);
  const rMin = d3.min(rVals),
    rMax = d3.max(rVals);

  if (FORCE_LINEAR_X) x.domain([xMin, xMax]).nice();
  else x.domain([xMin, xMax]);

  y.domain([yMin, yMax]).nice();
  r.domain([rMin ?? 0, rMax ?? 1]);

  state.hasDomains = true;
  renderAxesAndGrid();
}

function keyForDatum(d) {
  const code = state.keys.codeKey ? d[state.keys.codeKey] : null;
  const name = state.keys.nameKey ? d[state.keys.nameKey] : null;
  return String(code ?? name ?? "");
}

function bubbleR(d) {
  const rv = state.keys.rKey ? +d[state.keys.rKey] : NaN;
  const val = rv != null && isFinite(rv) ? rv : 0;
  return Math.max(2, r(val));
}

function fontSizeForRadius(radiusPx) {
  return Math.max(9, Math.min(16, radiusPx * 0.42));
}

function nodeTransform(d) {
  const xv = state.keys.xKey ? d[state.keys.xKey] : null;
  const yv = state.keys.yKey ? d[state.keys.yKey] : null;
  const sx = safeX(+xv);
  const sy = safeY(+yv);
  if (sx == null || sy == null) return "translate(-9999,-9999)";
  return `translate(${x(sx)},${y(sy)})`;
}

function labelText(d) {
  const s = state.keys.nameKey ? (d[state.keys.nameKey] ?? "") : "";
  const MAX = 18;
  const str = String(s);
  return str.length > MAX ? str.slice(0, MAX - 3) + "..." : str;
}

function flagNote(d, valueKey) {
  if (!valueKey) return "";
  const code = d[`${valueKey}f`];
  if (!code) return "";
  const desc = state.data?.meta?.flags?.[code] ?? code;
  return ` <span class="flag">${desc}</span>`;
}

export function setAxisLabels(xText, yText) {
  xLabel.text(xText);
  yLabel.text(yText);
}

export function renderYear(year, animate) {
  const yStr = String(year);
  const frame = state.data.byYear[yStr] || [];

  yearReadout.textContent = year;
  watermark.textContent = year;

  const t = animate
    ? svg.transition().duration(TRANSITION_MS).ease(d3.easeCubicOut)
    : null;

  const join = nodesLayer
    .selectAll("g.node")
    .data(frame, (d) => keyForDatum(d));

  join
    .exit()
    .transition(t || undefined)
    .duration(250)
    .style("opacity", 0)
    .remove();

  const enter = join
    .enter()
    .append("g")
    .attr("class", "node")
    .style("opacity", 0);

  enter.append("circle").attr("r", 0);
  enter.append("text").text(labelText);

  const merged = enter
    .merge(join)
    .on("mousemove", (event, d) => {
      const k = keyForDatum(d);
      const html = `
            <div class="title">${
              state.keys.nameKey ? d[state.keys.nameKey] : "-"
            } <span class="muted">(${k})</span></div>
            <div class="row"><span class="muted">x:</span> ${niceValue(
              state.keys.xKey ? +d[state.keys.xKey] : null,
            )}${flagNote(d, state.keys.xKey)}</div>
            <div class="row"><span class="muted">y:</span> ${niceValue(
              state.keys.yKey ? +d[state.keys.yKey] : null,
            )}${flagNote(d, state.keys.yKey)}</div>
            <div class="row"><span class="muted">r:</span> ${niceValue(
              state.keys.rKey ? +d[state.keys.rKey] : null,
            )}${flagNote(d, state.keys.rKey)}</div>
          `;
      showTooltip(html, event.clientX, event.clientY);
    })
    .on("mouseleave", hideTooltip);

  if (t) {
    merged
      .transition(t)
      .style("opacity", 0.92)
      .attr("transform", nodeTransform);

    merged
      .select("circle")
      .transition(t)
      .attr("r", (d) => bubbleR(d));

    merged
      .select("text")
      .transition(t)
      .text(labelText)
      .style("font-size", (d) => `${fontSizeForRadius(bubbleR(d))}px`);
  } else {
    merged.style("opacity", 0.92).attr("transform", nodeTransform);

    merged.select("circle").attr("r", (d) => bubbleR(d));
    merged
      .select("text")
      .text(labelText)
      .style("font-size", (d) => `${fontSizeForRadius(bubbleR(d))}px`);
  }
}
