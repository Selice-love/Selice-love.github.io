function initializePaperMotion() {
  const panels = Array.from(document.querySelectorAll([
    ".orbit-viewport",
    ".spiral-layout",
    ".sticker-canvas",
    ".reflection-pixel-stage",
    ".reflection-paper",
    ".featured-preview",
    ".archive-panel",
  ].join(", "))).filter((panel) => !panel.classList.contains("paper-motion-panel"));

  if (!panels.length) return;

  const svgNamespace = "http://www.w3.org/2000/svg";
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const visiblePanels = new Set();
  const pointers = new Map();
  let frameRequest = 0;

  function createFrame(panel) {
    const frame = document.createElement("span");
    frame.className = "paper-motion-frame";
    frame.setAttribute("aria-hidden", "true");

    const outline = document.createElementNS(svgNamespace, "svg");
    outline.setAttribute("class", "paper-motion-outline");
    outline.setAttribute("width", "100%");
    outline.setAttribute("height", "100%");
    outline.setAttribute("focusable", "false");

    ["paper-motion-ink", "paper-motion-highlight"].forEach((className) => {
      const rect = document.createElementNS(svgNamespace, "rect");
      rect.setAttribute("class", className);
      rect.setAttribute("width", "100%");
      rect.setAttribute("height", "100%");
      rect.setAttribute("rx", "5");
      rect.setAttribute("pathLength", "1");
      outline.append(rect);
    });
    frame.append(outline);

    ["top", "right", "bottom", "left"].forEach((side) => {
      const edge = document.createElement("span");
      edge.className = "paper-motion-edge paper-motion-edge-" + side;
      frame.append(edge);
    });

    ["tl", "tr", "br", "bl"].forEach((corner) => {
      const fold = document.createElement("span");
      fold.className = "paper-motion-fold paper-motion-fold-" + corner;
      frame.append(fold);
    });

    if (getComputedStyle(panel).position === "static") {
      panel.classList.add("paper-motion-positioned");
    }
    panel.classList.add("paper-motion-panel");
    panel.append(frame);
  }

  function updateDrift() {
    frameRequest = 0;

    visiblePanels.forEach((panel) => {
      const bounds = panel.getBoundingClientRect();
      const center = bounds.top + bounds.height / 2;
      const scrollProgress = Math.max(-1, Math.min(1, (center - window.innerHeight / 2) / window.innerHeight));
      const pointer = pointers.get(panel);
      const pointerX = pointer
        ? Math.max(-1, Math.min(1, ((pointer.x - bounds.left) / bounds.width - 0.5) * 2))
        : 0;
      const pointerY = pointer
        ? Math.max(-1, Math.min(1, ((pointer.y - bounds.top) / bounds.height - 0.5) * 2))
        : 0;

      panel.style.setProperty("--paper-drift-x", (pointerX * 18).toFixed(2) + "px");
      panel.style.setProperty("--paper-drift-y", (pointerY * 14 + scrollProgress * 18).toFixed(2) + "px");
    });
  }

  function requestDrift() {
    if (!reducedMotion.matches && visiblePanels.size && !frameRequest) {
      frameRequest = requestAnimationFrame(updateDrift);
    }
  }

  function clearDrift(panel) {
    pointers.delete(panel);
    panel.style.removeProperty("--paper-drift-x");
    panel.style.removeProperty("--paper-drift-y");
  }

  panels.forEach((panel) => {
    createFrame(panel);

    panel.addEventListener("pointermove", (event) => {
      if (event.pointerType === "touch" || reducedMotion.matches || !visiblePanels.has(panel)) return;
      pointers.set(panel, { x: event.clientX, y: event.clientY });
      requestDrift();
    }, { passive: true });

    panel.addEventListener("pointerleave", () => {
      pointers.delete(panel);
      requestDrift();
    }, { passive: true });
  });

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(({ target, isIntersecting }) => {
        target.classList.toggle("paper-motion-visible", isIntersecting);

        if (isIntersecting) {
          visiblePanels.add(target);
          target.classList.add("paper-motion-entered");
        } else {
          visiblePanels.delete(target);
          clearDrift(target);
        }
      });
      requestDrift();
    }, { rootMargin: "56px 0px", threshold: 0 });

    panels.forEach((panel) => observer.observe(panel));
  } else {
    panels.forEach((panel) => {
      visiblePanels.add(panel);
      panel.classList.add("paper-motion-visible", "paper-motion-entered");
    });
  }

  window.addEventListener("scroll", requestDrift, { passive: true });
  window.addEventListener("resize", requestDrift, { passive: true });
  reducedMotion.addEventListener("change", () => {
    if (reducedMotion.matches) {
      if (frameRequest) cancelAnimationFrame(frameRequest);
      frameRequest = 0;
      panels.forEach(clearDrift);
    } else {
      requestDrift();
    }
  });

  requestDrift();
}
