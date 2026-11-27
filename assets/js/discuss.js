// Discuss page: draws the value curve, re-ranks priorities, previews the
// messaging, moves topics on the impact/effort grid and remembers the reader's
// picks in their browser (localStorage). The page reads fine without it.

const board = document.querySelector("[data-board]");
const dataEl = document.getElementById("board-data");

if (board && dataEl) {
  const data = JSON.parse(dataEl.textContent);
  // Interface text in the page's language (i18n/*.toml), with English fallbacks.
  const t = (key, fallback) => data.t?.[key] || fallback;
  // Saved picks point at items by position, so they are tied to this exact data:
  // when the data file changes, old picks are dropped instead of landing on the
  // wrong subject.
  let hash = 0;
  for (const ch of dataEl.textContent) hash = (Math.imul(hash, 31) + ch.codePointAt(0)) | 0;
  const storageKey = `tsachpina-discuss:${location.pathname}:${(hash >>> 0).toString(36)}`;
  const SVG = "http://www.w3.org/2000/svg";

  // ── Saved picks ────────────────────────────────────────────────────────────
  try {
    const prefix = `tsachpina-discuss:${location.pathname}`;
    for (const key of Object.keys(localStorage)) {
      if ((key === prefix || key.startsWith(`${prefix}:`)) && key !== storageKey) localStorage.removeItem(key);
    }
  } catch {
    // Storage blocked: nothing to tidy.
  }
  let state = {};
  try {
    state = JSON.parse(localStorage.getItem(storageKey) || "{}") || {};
  } catch {
    state = {};
  }
  const savedNote = board.querySelector("[data-saved]");
  const resetBtn = board.querySelector("[data-reset]");
  const save = () => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
      savedNote.hidden = false;
      resetBtn.hidden = false;
    } catch {
      // Storage blocked: picks last for this visit only.
    }
  };
  if (Object.keys(state).length) {
    savedNote.hidden = false;
    resetBtn.hidden = false;
  }
  resetBtn.addEventListener("click", () => {
    try {
      localStorage.removeItem(storageKey);
    } catch {
      // Nothing stored.
    }
    location.reload();
  });

  // ── Share ──────────────────────────────────────────────────────────────────
  const flash = (button, text) => {
    // Remember the real label once, so a second click during the message can't
    // make the message stick.
    button.dataset.label ??= button.textContent;
    clearTimeout(Number(button.dataset.timer));
    button.textContent = text;
    button.dataset.timer = String(setTimeout(() => (button.textContent = button.dataset.label), 1600));
  };
  const shareBtn = board.querySelector("[data-share]");
  if (navigator.share || navigator.clipboard) {
    shareBtn.hidden = false;
    shareBtn.addEventListener("click", async () => {
      const url = location.href.split("#")[0];
      try {
        if (navigator.share) await navigator.share({ title: document.title, url });
        else {
          await navigator.clipboard.writeText(url);
          flash(shareBtn, t("link_copied", "Link copied"));
        }
      } catch {
        // Cancelled by the reader.
      }
    });
  }

  // ── 1. Value curve ─────────────────────────────────────────────────────────
  const curve = data.curve;
  const chartEl = board.querySelector("[data-curve]");
  if (curve && chartEl) {
    state.series = state.series || {};
    const visible = (s) => (s.id in state.series ? state.series[s.id] : !s.hidden);

    const W = 1100;
    const H = 330;
    const L = 44;
    const R = 130;
    const top = 92;
    const bottom = H - 58;
    const n = curve.factors.length;
    const step = (W - L - R) / Math.max(n - 1, 1);
    const x = (i) => L + i * step;
    const y = (v) => bottom - (v / 5) * (bottom - top);

    const el = (name, attrs = {}, text) => {
      const node = document.createElementNS(SVG, name);
      for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
      if (text !== undefined) node.textContent = text;
      return node;
    };

    // Split a label into at most two balanced lines.
    const wrap = (label) => {
      const words = label.split(" ");
      if (words.length < 2) return [label];
      let best = [label];
      let bestDiff = Infinity;
      for (let i = 1; i < words.length; i++) {
        const a = words.slice(0, i).join(" ");
        const b = words.slice(i).join(" ");
        const diff = Math.abs(a.length - b.length);
        if (diff < bestDiff) {
          bestDiff = diff;
          best = [a, b];
        }
      }
      return best;
    };

    const draw = () => {
      const svg = el("svg", {
        viewBox: `0 0 ${W} ${H}`,
        class: "curve__svg",
        role: "img",
        "aria-labelledby": "curve-title",
      });

      // Zones
      for (const z of curve.zones || []) {
        const x0 = Math.max(x(z.from - 1) - step / 2 + 4, L - 20);
        const x1 = Math.min(x(z.to - 1) + step / 2 - 4, W - R + 20);
        svg.append(el("rect", { x: x0, y: 8, width: x1 - x0, height: bottom - 8 + 12, rx: 10, class: `zone zone--${z.kind}` }));
        // A label wider than its band (about 7.5 units a character) wraps to two lines.
        const labels = z.label.length * 7.5 > x1 - x0 - 14 ? wrap(z.label) : [z.label];
        labels.forEach((line, i) =>
          svg.append(el("text", { x: x0 + 10, y: 28 + i * 15, class: `zone__label zone__label--${z.kind}` }, line)),
        );
        const lines = wrap(z.note || "");
        const noteTop = 44 + (labels.length - 1) * 15;
        lines.forEach((line, i) => svg.append(el("text", { x: x0 + 10, y: noteTop + i * 14, class: "zone__note" }, line)));
      }

      // Grid
      for (let v = 0; v <= 5; v++) {
        svg.append(el("line", { x1: L - 8, x2: W - R + 8, y1: y(v), y2: y(v), class: "curve__grid" }));
        svg.append(el("text", { x: L - 30, y: y(v) + 4, class: "curve__tick" }, String(v)));
      }

      // Factor labels
      curve.factors.forEach((f, i) => {
        wrap(f.name).forEach((line, j) =>
          svg.append(el("text", { x: x(i), y: bottom + 26 + j * 15, class: "curve__factor", "text-anchor": "middle" }, line)),
        );
      });

      // Series: the primary one is drawn last so it sits on top.
      const shown = curve.series.filter(visible).sort((a, b) => (a.style === "primary") - (b.style === "primary"));
      const ends = [];
      for (const s of shown) {
        const pts = curve.factors.map((f, i) => [x(i), y(Number(f.scores[s.id] ?? 0))]);
        svg.append(el("polyline", { points: pts.map((p) => p.join(",")).join(" "), class: `curve__line curve__line--${s.style}` }));
        for (const [px, py] of pts) {
          svg.append(el("circle", { cx: px, cy: py, r: s.style === "primary" ? 6 : 4, class: `curve__dot curve__dot--${s.style}` }));
        }
        ends.push({ s, y: pts[pts.length - 1][1] });
      }

      // End labels, nudged apart so they never overlap.
      ends.sort((a, b) => a.y - b.y);
      for (let i = 1; i < ends.length; i++) {
        if (ends[i].y - ends[i - 1].y < 16) ends[i].y = ends[i - 1].y + 16;
      }
      for (const e of ends) {
        svg.append(el("text", { x: W - R + 18, y: e.y + 4, class: `curve__end curve__end--${e.s.style}` }, e.s.name));
      }

      chartEl.replaceChildren(svg);
    };

    for (const button of board.querySelectorAll("[data-series]")) {
      const s = curve.series.find((item) => item.id === button.dataset.series);
      if (!s) continue;
      button.setAttribute("aria-pressed", String(visible(s)));
      button.addEventListener("click", () => {
        state.series[s.id] = !visible(s);
        button.setAttribute("aria-pressed", String(state.series[s.id]));
        save();
        draw();
      });
    }
    draw();
  }

  // ── 2. Priorities: weights and scores both re-rank ─────────────────────────
  const prio = board.querySelector("[data-prio]");
  const P = data.priorities;
  if (prio && P) {
    state.prio = state.prio || {};
    state.weights = state.weights || {};
    const badgeText = prio.dataset.badge;
    const rows = [...prio.querySelectorAll(".prio__row")];
    const weights = P.criteria.map((c, j) => (j in state.weights ? Number(state.weights[j]) : Number(c.weight)));

    const computed = (i) => {
      const max = weights.reduce((sum, w) => sum + 5 * w, 0);
      if (!max) return 0;
      const sum = P.subjects[i].scores.reduce((acc, v, j) => acc + Number(v) * weights[j], 0);
      return Math.round((100 * sum) / max);
    };

    const setRow = (row, value) => {
      row.dataset.score = String(value);
      row.querySelector("input").value = String(value);
      row.querySelector("output").textContent = String(value);
    };

    const rank = () => {
      const sorted = rows.slice().sort((a, b) => Number(b.dataset.score) - Number(a.dataset.score));
      // Move rows only when the order changed, so focus stays on the slider.
      sorted.forEach((row, i) => {
        if (prio.children[i] !== row) prio.insertBefore(row, prio.children[i] || null);
      });
      for (const row of rows) row.querySelector(".prio__badge")?.remove();
      const first = sorted[0];
      if (first) {
        const badge = document.createElement("span");
        badge.className = "badge prio__badge";
        badge.textContent = badgeText;
        first.querySelector(".prio__name").after(badge);
      }
    };

    // Scores the reader dragged stay as set; the rest follow the weights.
    const refresh = () => {
      for (const row of rows) {
        const i = row.dataset.index;
        setRow(row, i in state.prio ? Number(state.prio[i]) : computed(Number(i)));
      }
      rank();
    };

    for (const row of rows) {
      const input = row.querySelector("input");
      const output = row.querySelector("output");
      input.addEventListener("input", () => (output.textContent = input.value));
      input.addEventListener("change", () => {
        state.prio[row.dataset.index] = Number(input.value);
        save();
        refresh();
        input.focus();
      });
    }

    for (const input of board.querySelectorAll("[data-weight]")) {
      const j = Number(input.dataset.weight);
      const output = input.closest(".weight").querySelector("output");
      const show = () => (output.textContent = `×${Number(input.value).toFixed(1)}`);
      input.value = String(weights[j]);
      show();
      input.addEventListener("input", () => {
        weights[j] = Number(input.value);
        show();
        refresh();
      });
      input.addEventListener("change", () => {
        state.weights[j] = Number(input.value);
        save();
        input.focus();
      });
    }
    refresh();
  }

  // ── 3. The case: copy as Markdown ──────────────────────────────────────────
  const copyBtn = board.querySelector("[data-copy]");
  if (copyBtn && data.case && navigator.clipboard) {
    copyBtn.hidden = false;
    copyBtn.addEventListener("click", async () => {
      const subject = data.case.subject;
      const lines = [`## ${data.case.title}${subject ? `: ${subject}` : ""}`, "", "| | |", "|---|---|"];
      for (const r of data.case.rows) lines.push(`| **${r.label}** | ${r.text.replace(/\|/g, "\\|")} |`);
      try {
        await navigator.clipboard.writeText(lines.join("\n") + "\n");
        flash(copyBtn, t("copied", "Copied"));
      } catch {
        flash(copyBtn, t("copy_failed", "Copy failed"));
      }
    });
  }

  // ── 4. Messaging ───────────────────────────────────────────────────────────
  const msg = board.querySelector("[data-msg]");
  if (msg) {
    const headline = board.querySelector("[data-preview-headline]");
    const sub = board.querySelector("[data-preview-sub]");
    const show = (radio) => {
      headline.textContent = radio.dataset.headline;
      sub.textContent = radio.dataset.sub;
    };
    const radios = [...msg.querySelectorAll("input[type=radio]")];
    const saved = radios.find((r) => r.value === String(state.msg));
    if (saved) saved.checked = true;
    show(radios.find((r) => r.checked) || radios[0]);
    msg.addEventListener("change", (event) => {
      show(event.target);
      state.msg = Number(event.target.value);
      save();
    });
  }

  // ── 6. Topics: drag between cells, tap to queue ────────────────────────────
  const grid = board.querySelector("[data-topics]");
  if (grid) {
    state.topics = state.topics || {};
    const impacts = ["high", "medium", "low"];
    const efforts = ["small", "medium", "large"];
    const cellFor = (impact, effort) => grid.querySelector(`[data-impact="${impact}"][data-effort="${effort}"]`);
    const remember = (topic) => {
      const cell = topic.parentElement;
      state.topics[topic.dataset.topic] = {
        impact: cell.dataset.impact,
        effort: cell.dataset.effort,
        queued: topic.getAttribute("aria-pressed") === "true",
      };
      save();
    };

    // Restore saved positions.
    for (const [index, t] of Object.entries(state.topics)) {
      const topic = grid.querySelector(`[data-topic="${index}"]`);
      const cell = cellFor(t.impact, t.effort);
      if (!topic || !cell) continue;
      cell.append(topic);
      topic.setAttribute("aria-pressed", String(Boolean(t.queued)));
    }

    const hint = board.querySelector("[data-topics-hint]");
    if (hint) hint.hidden = false;

    let drag = null;
    grid.addEventListener("pointerdown", (event) => {
      const topic = event.target.closest(".topic");
      if (!topic || event.button !== 0) return;
      drag = { topic, x: event.clientX, y: event.clientY, moved: false, pointer: event.pointerId };
    });
    grid.addEventListener("pointermove", (event) => {
      if (!drag || event.pointerId !== drag.pointer) return;
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 6) return;
      if (!drag.moved) {
        drag.moved = true;
        drag.topic.setPointerCapture(event.pointerId);
        drag.topic.classList.add("is-dragging");
        grid.classList.add("is-dragging");
      }
      drag.topic.style.setProperty("transform", `translate(${dx}px, ${dy}px)`);
      for (const c of grid.querySelectorAll(".is-target")) c.classList.remove("is-target");
      drag.topic.style.setProperty("visibility", "hidden");
      const under = document.elementFromPoint(event.clientX, event.clientY)?.closest(".topics__cell");
      drag.topic.style.removeProperty("visibility");
      under?.classList.add("is-target");
      event.preventDefault();
    });
    const endDrag = (event) => {
      if (!drag || event.pointerId !== drag.pointer) return;
      const { topic, moved } = drag;
      drag = null;
      if (!moved) return; // a plain tap: handled by click
      topic.classList.remove("is-dragging");
      grid.classList.remove("is-dragging");
      topic.style.removeProperty("transform");
      const target = grid.querySelector(".is-target");
      target?.classList.remove("is-target");
      if (target && event.type === "pointerup") {
        target.append(topic);
        remember(topic);
      }
      // Ignore the click that follows a drag, but only right after it: on touch
      // screens no click may follow, and a later tap must still work.
      topic.dataset.draggedAt = String(Date.now());
      topic.focus();
    };
    grid.addEventListener("pointerup", endDrag);
    grid.addEventListener("pointercancel", endDrag);

    grid.addEventListener("click", (event) => {
      const topic = event.target.closest(".topic");
      if (!topic) return;
      const draggedAt = Number(topic.dataset.draggedAt || 0);
      delete topic.dataset.draggedAt;
      if (Date.now() - draggedAt < 400) return;
      topic.setAttribute("aria-pressed", String(topic.getAttribute("aria-pressed") !== "true"));
      remember(topic);
    });

    // Arrow keys move the focused topic one cell.
    grid.addEventListener("keydown", (event) => {
      const topic = event.target.closest(".topic");
      if (!topic) return;
      const cell = topic.parentElement;
      let im = impacts.indexOf(cell.dataset.impact);
      let ef = efforts.indexOf(cell.dataset.effort);
      if (event.key === "ArrowUp") im--;
      else if (event.key === "ArrowDown") im++;
      else if (event.key === "ArrowLeft") ef--;
      else if (event.key === "ArrowRight") ef++;
      else return;
      event.preventDefault();
      if (im < 0 || im > 2 || ef < 0 || ef > 2) return;
      cellFor(impacts[im], efforts[ef]).append(topic);
      topic.focus();
      remember(topic);
    });
  }

  // ── Open decisions ─────────────────────────────────────────────────────────
  const decisions = board.querySelector("[data-decisions]");
  if (decisions) {
    state.decisions = state.decisions || {};
    for (const set of decisions.querySelectorAll("[data-decision]")) {
      const q = set.dataset.decision;
      const saved = set.querySelector(`input[value="${state.decisions[q]}"]`);
      if (saved) saved.checked = true;
      set.addEventListener("change", (event) => {
        state.decisions[q] = Number(event.target.value);
        save();
      });
    }
  }

  // ── Copy my picks: everything the reader chose, as text for a chat ──────────
  const picksBtn = board.querySelector("[data-copy-picks]");
  if (picksBtn && navigator.clipboard) {
    picksBtn.hidden = false;
    const text = (node) => node?.textContent.replace(/\s+/g, " ").trim() || "";
    picksBtn.addEventListener("click", async () => {
      const out = [`# ${t("my_picks", "My picks")}: ${data.title}`, location.href.split("#")[0], ""];

      const shown = [...board.querySelectorAll("[data-series][aria-pressed=true]")].map((b) => text(b).replace(/^\+/, ""));
      if (shown.length) out.push(`${t("curve_shows", "Curve shows")}: ${shown.join(", ")}`, "");

      if (data.priorities) {
        const w = [...board.querySelectorAll("[data-weight]")].map(
          (input) => `${data.priorities.criteria[input.dataset.weight].name} ×${Number(input.value).toFixed(1)}`,
        );
        out.push(`## ${t("priorities_md", "Priorities (out of 100)")}`, `${t("weights_md", "Weights")}: ${w.join(", ")}`);
        board.querySelectorAll(".prio__row").forEach((row, i) => {
          out.push(`${i + 1}. ${text(row.querySelector(".prio__name"))}: ${row.dataset.score}`);
        });
        out.push("");
      }

      const line = board.querySelector("[data-msg] input:checked");
      if (line) out.push(`## ${t("message_md", "Message line")}`, `${line.dataset.headline} ${line.dataset.sub}`, "");

      if (data.decisions) {
        out.push(`## ${t("decisions_md", "Open decisions")}`);
        data.decisions.list.forEach((d, qi) => {
          const picked = board.querySelector(`input[name="decision-${qi}"]:checked`);
          const answer = picked ? d.options[Number(picked.value)] : t("no_pick", "no pick");
          const rec = Number(picked?.value) + 1 === Number(d.recommended) ? ` (${t("recommended_md", "recommended")})` : "";
          out.push(`${qi + 1}. ${d.question} **${answer}**${rec}`);
        });
        out.push("");
      }

      if (grid) {
        out.push(`## ${t("topics_md", "Next topics")}`);
        for (const topic of grid.querySelectorAll(".topic")) {
          const cell = topic.parentElement;
          const queued = topic.getAttribute("aria-pressed") === "true" ? `, ${t("queued_md", "queued")}` : "";
          out.push(`- ${text(topic)}: ${t(`impact_${cell.dataset.impact}`, `${cell.dataset.impact} impact`)}, ${t(`effort_${cell.dataset.effort}`, `${cell.dataset.effort} effort`)}${queued}`);
        }
      }

      try {
        await navigator.clipboard.writeText(out.join("\n") + "\n");
        flash(picksBtn, t("copied", "Copied"));
      } catch {
        flash(picksBtn, t("copy_failed", "Copy failed"));
      }
    });
  }
}
