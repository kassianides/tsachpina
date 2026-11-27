// Dot field for the 404 page. Every grid point is a dot; the ones that fall
// inside the "404" glyphs are lit and twinkle, and dots near the pointer swell.

const canvas = document.querySelector(".lost__canvas");

if (canvas) {
  const ctx = canvas.getContext("2d");
  const text = canvas.dataset.text || "404";
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const darkScheme = window.matchMedia("(prefers-color-scheme: dark)");

  let dots = [];
  let colors = {};
  let width = 0;
  let height = 0;
  let gap = 10;
  let pointer = null;
  let frame = 0;

  const readColors = () => {
    const style = getComputedStyle(document.body);
    colors = {
      lit: style.getPropertyValue("--dot-lit").trim(),
      dim: style.getPropertyValue("--dot-dim").trim(),
    };
  };

  // Rasterise the text once, offscreen, then keep the grid points it covers.
  const build = () => {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width;
    height = rect.height;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    gap = Math.max(7, Math.min(12, width / 110));

    const mask = document.createElement("canvas");
    mask.width = Math.ceil(width);
    mask.height = Math.ceil(height);
    const mctx = mask.getContext("2d", { willReadFrequently: true });
    const family = getComputedStyle(document.body).getPropertyValue("--display") || "sans-serif";

    mctx.font = `700 100px ${family}`;
    const measured = mctx.measureText(text).width || 1;
    const size = Math.min((width * 0.84 * 100) / measured, height * 0.9);
    mctx.font = `700 ${size}px ${family}`;
    mctx.textAlign = "center";
    mctx.textBaseline = "middle";
    mctx.fillStyle = "#000";
    mctx.fillText(text, width / 2, height / 2 + size * 0.04);
    // Thicken the strokes so the glyphs catch a few rows of dots.
    mctx.strokeStyle = "#000";
    mctx.lineWidth = gap * 1.1;
    mctx.lineJoin = "round";
    mctx.strokeText(text, width / 2, height / 2 + size * 0.04);

    const pixels = mctx.getImageData(0, 0, mask.width, mask.height).data;
    const cols = Math.floor(width / gap);
    const rows = Math.floor(height / gap);
    const offsetX = (width - (cols - 1) * gap) / 2;
    const offsetY = (height - (rows - 1) * gap) / 2;

    dots = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = offsetX + c * gap;
        const y = offsetY + r * gap;
        const alpha = pixels[(Math.round(y) * mask.width + Math.round(x)) * 4 + 3];
        dots.push({
          x,
          y,
          lit: alpha > 128,
          phase: Math.random() * Math.PI * 2,
          speed: 0.6 + Math.random() * 1.8,
        });
      }
    }
  };

  const draw = (time) => {
    const t = time / 1000;
    const still = reduceMotion.matches;
    const reach = gap * 9;
    ctx.clearRect(0, 0, width, height);

    for (const dot of dots) {
      let alpha;
      let radius;
      if (dot.lit) {
        const twinkle = still ? 1 : 0.55 + 0.45 * Math.sin(t * dot.speed + dot.phase);
        alpha = 0.35 + 0.65 * twinkle;
        radius = gap * 0.19;
      } else {
        alpha = still ? 0.45 : 0.38 + 0.12 * Math.sin(t * dot.speed * 0.5 + dot.phase);
        radius = gap * 0.1;
      }

      if (pointer) {
        const d = Math.hypot(dot.x - pointer.x, dot.y - pointer.y);
        if (d < reach) {
          const boost = 1 - d / reach;
          radius += gap * 0.14 * boost;
          alpha = Math.min(1, alpha + 0.5 * boost);
        }
      }

      ctx.globalAlpha = alpha;
      ctx.fillStyle = dot.lit ? colors.lit : colors.dim;
      ctx.beginPath();
      ctx.arc(dot.x, dot.y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  };

  const loop = (time) => {
    draw(time);
    frame = reduceMotion.matches ? 0 : requestAnimationFrame(loop);
  };

  const restart = () => {
    cancelAnimationFrame(frame);
    readColors();
    build();
    frame = requestAnimationFrame(loop);
  };

  let resizeTimer;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(restart, 150);
  });

  canvas.parentElement.addEventListener("pointermove", (event) => {
    const rect = canvas.getBoundingClientRect();
    pointer = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    if (reduceMotion.matches) draw(performance.now());
  });
  canvas.parentElement.addEventListener("pointerleave", () => {
    pointer = null;
    if (reduceMotion.matches) draw(performance.now());
  });

  darkScheme.addEventListener("change", restart);
  reduceMotion.addEventListener("change", restart);

  // Wait for the display face so the glyph shapes match the rest of the site.
  const ready = document.fonts ? document.fonts.load('700 100px "FiraGO"').catch(() => {}) : Promise.resolve();
  ready.then(restart);
}
