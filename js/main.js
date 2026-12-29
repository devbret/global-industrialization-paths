import { DATA_URL } from "./config.js";
import { state } from "./state.js";
import { detectSchema } from "./schema.js";
import { showLoading, showError, hideStatus } from "./status.js";

if (typeof d3 === "undefined") {
  showError(
    "D3 failed to load.",
    "The chart library is served from cdn.jsdelivr.net and could not be reached. Check your network connection and reload.",
  );
  throw new Error("D3 failed to load; aborting startup.");
}

const { resize, computeDomains, setAxisLabels, renderYear } = await import(
  "./chart.js"
);
const { initControls, setButtons, syncSlider } = await import("./controls.js");

initControls();

(async function init() {
  showLoading("Loading data", "Reading bubble_data.json.");
  resize();

  try {
    let res;
    try {
      res = await fetch(DATA_URL);
    } catch (err) {
      console.error(err);
      showError(
        "Could not reach the data file.",
        `Fetching ${DATA_URL} failed. Serve this page over HTTP (python3 -m http.server) rather than opening the file directly.`,
      );
      return;
    }

    if (!res.ok) {
      showError(
        `Could not load the data file (${res.status}).`,
        `${DATA_URL} was not found. Run "python3 -m py" to generate it, then reload.`,
      );
      return;
    }

    try {
      state.data = await res.json();
    } catch (err) {
      console.error(err);
      showError(
        "The data file could not be parsed.",
        `${DATA_URL} is not valid JSON. Re-run "python3 -m py" to regenerate it.`,
      );
      return;
    }

    state.years = (state.data.years || []).filter(
      (y) => (state.data.byYear?.[String(y)] || []).length > 0,
    );

    let sample = null;
    for (const y of state.years) {
      const frame = state.data.byYear?.[String(y)] || [];
      if (frame.length) {
        sample = frame[0];
        break;
      }
    }
    if (!sample) {
      showError(
        "No data found.",
        "bubble_data.json contains no records under byYear.",
      );
      return;
    }

    state.keys = detectSchema(sample);

    const missing = [];
    if (!state.keys.nameKey) missing.push("country name key (area/country/name)");
    if (!state.keys.xKey) missing.push("x key");
    if (!state.keys.yKey) missing.push("y key");
    if (!state.keys.codeKey && !state.keys.nameKey) missing.push("id key (code or name)");

    if (missing.length) {
      showError("Schema detection failed.", `Missing ${missing.join(", ")}.`);
      console.log("Sample datum:", sample);
      console.log("Detected keys:", state.keys);
      return;
    }

    state.yearIndex = 0;
    syncSlider();

    computeDomains();

    const ind = state.data.meta?.indicators;
    if (ind) {
      setAxisLabels(
        `${ind.x.Item} - ${ind.x.Element} (${ind.x.Unit})`,
        `${ind.y.Item} - ${ind.y.Element} (${ind.y.Unit})`,
      );
    } else {
      setAxisLabels(state.keys.xKey, state.keys.yKey);
    }

    renderYear(state.years[0], false);
    setButtons(false);
    hideStatus();
  } catch (err) {
    console.error(err);
    showError("Something went wrong while building the chart.", err.message);
  }
})();
