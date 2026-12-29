const statusEl = document.getElementById("status");
const statusTitle = document.getElementById("statusTitle");
const statusDetail = document.getElementById("statusDetail");

export function showLoading(title, detail) {
  statusEl.classList.remove("error");
  statusEl.setAttribute("aria-live", "polite");
  statusTitle.textContent = title;
  statusDetail.textContent = detail ?? "";
  statusEl.hidden = false;
}

export function showError(title, detail) {
  statusEl.classList.add("error");
  statusEl.setAttribute("aria-live", "assertive");
  statusTitle.textContent = title;
  statusDetail.textContent = detail ?? "";
  statusEl.hidden = false;
}

export function hideStatus() {
  statusEl.hidden = true;
}
