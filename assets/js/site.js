// Site-wide behaviour: shows the cookie notice until it is acknowledged,
// closes the language menu and switches between light and dark. Without
// JavaScript the notice stays hidden and the theme follows the system.

const notice = document.querySelector(".cookie-notice");
const storageKey = "tsachpina-cookie-notice";

if (notice) {
  let seen = false;
  try {
    seen = localStorage.getItem(storageKey) === "ok";
  } catch {
    // Storage blocked: show the notice each visit.
  }
  // Leave room at the bottom while the notice is up, so it never covers the footer.
  const reserve = () => {
    const space = notice.hidden ? 0 : notice.offsetHeight + 24;
    document.documentElement.style.setProperty("--notice-space", `${space}px`);
  };
  if (!seen) {
    notice.hidden = false;
    reserve();
    if ("ResizeObserver" in window) new ResizeObserver(reserve).observe(notice);
  }

  notice.querySelector("button")?.addEventListener("click", () => {
    notice.hidden = true;
    document.documentElement.style.setProperty("--notice-space", "0px");
    try {
      localStorage.setItem(storageKey, "ok");
    } catch {
      // Nothing to remember it in; the notice returns next visit.
    }
  });
}

// The 文A menu is a <details> element; close it on an outside click or Escape.
const languageMenu = document.querySelector("details.lang");
if (languageMenu) {
  document.addEventListener("click", (event) => {
    if (languageMenu.open && !languageMenu.contains(event.target)) languageMenu.open = false;
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && languageMenu.open) {
      languageMenu.open = false;
      languageMenu.querySelector("summary").focus();
    }
  });
}

// Sun/moon button: switch between light and dark and remember the choice.
// Until a choice is made, the site follows the system setting.
const themeToggle = document.querySelector(".theme-toggle");
if (themeToggle) {
  const root = document.documentElement;
  const systemDark = window.matchMedia("(prefers-color-scheme: dark)");
  const current = () => root.dataset.theme || (systemDark.matches ? "dark" : "light");
  const label = () => {
    const offer = themeToggle.dataset[current() === "dark" ? "light" : "dark"];
    themeToggle.setAttribute("aria-label", offer);
    themeToggle.title = offer;
  };

  // Tint Safari's toolbar (theme-color) to match a theme the visitor chose.
  const tint = () => {
    if (!root.dataset.theme) return;
    const colour = root.dataset.theme === "dark" ? "#111311" : "#fafafa";
    for (const meta of document.querySelectorAll('meta[name="theme-color"]')) meta.content = colour;
  };

  themeToggle.hidden = false;
  label();
  tint();
  themeToggle.addEventListener("click", () => {
    const next = current() === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    try {
      localStorage.setItem("tsachpina-theme", next);
    } catch {
      // Not remembered; the choice lasts for this page.
    }
    label();
    tint();
  });
  systemDark.addEventListener("change", label);
}
