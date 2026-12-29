const tooltip = document.getElementById("tooltip");

export function showTooltip(html, mx, my) {
  tooltip.innerHTML = html;
  tooltip.classList.add("show");
  const pad = 14;
  const rect = tooltip.getBoundingClientRect();

  let left = mx + pad;
  let top = my + pad;

  if (left + rect.width > window.innerWidth - 10) left = mx - rect.width - pad;
  if (top + rect.height > window.innerHeight - 10) top = my - rect.height - pad;

  tooltip.style.left = `${left}px`;
  tooltip.style.top = `${top}px`;
}

export function hideTooltip() {
  tooltip.classList.remove("show");
}
