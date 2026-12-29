import { STEP_YEARS, TICK_MS } from "./config.js";
import { state } from "./state.js";
import { renderYear } from "./chart.js";

const playBtn = document.getElementById("playBtn");
const pauseBtn = document.getElementById("pauseBtn");
const yearSlider = document.getElementById("yearSlider");

export function setButtons(isPlaying) {
  playBtn.disabled = isPlaying;
  pauseBtn.disabled = !isPlaying;
}

function stopTimer() {
  if (state.timer) clearInterval(state.timer);
  state.timer = null;
  setButtons(false);
}

function startTimer() {
  stopTimer();
  setButtons(true);

  state.timer = setInterval(() => {
    state.yearIndex = (state.yearIndex + STEP_YEARS) % state.years.length;
    yearSlider.value = state.yearIndex;
    renderYear(state.years[state.yearIndex], true);
  }, TICK_MS);
}

export function syncSlider() {
  yearSlider.min = 0;
  yearSlider.max = Math.max(0, state.years.length - 1);
  yearSlider.value = state.yearIndex;
}

export function initControls() {
  playBtn.addEventListener("click", startTimer);
  pauseBtn.addEventListener("click", stopTimer);

  yearSlider.addEventListener("input", (e) => {
    state.yearIndex = +e.target.value;
    renderYear(state.years[state.yearIndex], false);
  });
}
