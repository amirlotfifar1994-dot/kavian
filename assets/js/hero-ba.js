/* ===== Kavico v28: Draggable Before/After (split reveal via clip-path + subtle wavy divider) ===== */
(() => {
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  const wavePath = (xPct) => {
    const x = xPct;
    const A = 2.2;   // subtle wave amplitude (a bit more visible)
    const steps = 44;
    let d = `M ${x} 0`;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const y = 100 * t;
      const w = Math.sin(t * Math.PI * 4) * A;
      d += ` L ${x + w} ${y}`;
    }
    return d;
  };

  const init = (el) => {
    const fxPath = el.querySelector(".ba__wavePath");
    const handle = el.querySelector(".ba__handle");
    if (!fxPath) return;

    
// v48: Shared stage so both images pan/zoom together (and always fill)
const beforeImg = el.querySelector(".ba__img--before");
const afterWrap = el.querySelector(".ba__after");
if (beforeImg && afterWrap) {
  let stage = el.querySelector(".ba__stage");
  if (!stage) {
    stage = document.createElement("div");
    stage.className = "ba__stage";
    // Put stage behind FX/handle
    el.insertBefore(stage, el.firstChild);
    stage.appendChild(beforeImg);
    stage.appendChild(afterWrap);
  }
}

let isDown = false;
    let pos = 50;

    const render = () => {
      el.style.setProperty("--pos", `${pos}%`);
      fxPath.setAttribute("d", wavePath(pos));
      if (handle) handle.setAttribute("aria-valuenow", String(Math.round(pos)));
    };

    const setFromEvent = (e) => {
      const r = el.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * 100;
      pos = clamp(x, 0, 100);
      render();
    };

    const onDown = (e) => { window.dispatchEvent(new Event('ba:active'));
      isDown = true;
      el.classList.add("is-dragging");
      try { if (el.setPointerCapture) el.setPointerCapture(e.pointerId); } catch (_) {}
      setFromEvent(e);
      if (e.cancelable) e.preventDefault();
    };

    const onMove = (e) => {
      if (!isDown) return;
      setFromEvent(e);
      if (e.cancelable) e.preventDefault();
    };

    const onUp = () => { window.dispatchEvent(new Event('ba:idle'));
      isDown = false;
      el.classList.remove("is-dragging");
    };

    const onKey = (e) => {
      const step = e.shiftKey ? 10 : 2;
      const k = e.key;
      if (k === "ArrowLeft" || k === "ArrowDown") pos = clamp(pos - step, 0, 100);
      if (k === "ArrowRight" || k === "ArrowUp") pos = clamp(pos + step, 0, 100);
      if (k === "Home") pos = 0;
      if (k === "End") pos = 100;
      if (k === "ArrowLeft" || k === "ArrowRight" || k === "ArrowUp" || k === "ArrowDown" || k === "Home" || k === "End") {
        e.preventDefault();
        e.stopPropagation();
      }
      render();
    };

    el.addEventListener("pointerdown", onDown, { passive: false });
    window.addEventListener("pointermove", onMove, { passive: false });
    window.addEventListener("pointerup", onUp, { passive: true });
    window.addEventListener("pointercancel", onUp, { passive: true });
    if (handle) handle.addEventListener("keydown", onKey);

    el.addEventListener("click", (e) => {
      if (isDown) return;
      setFromEvent(e);
    });

    render();
  };

  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll(".ba").forEach(init);
  });
})();
