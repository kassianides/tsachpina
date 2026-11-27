// Applies the visitor's saved light/dark choice before the page paints, so
// there is no flash of the wrong theme. Loaded (blocking) from the <head>.
try {
  const saved = localStorage.getItem("tsachpina-theme");
  if (saved === "light" || saved === "dark") document.documentElement.dataset.theme = saved;
} catch {
  // Storage blocked: follow the system setting.
}
