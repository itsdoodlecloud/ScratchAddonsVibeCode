export default async function ({ addon }) {
  // Helper to grab the active Paper.js scope from Scratch's paint canvas React fiber
  function getPaperScope() {
    const canvas = document.querySelector('[class*="paint-editor_canvas-container_"] canvas');
    if (!canvas) return null;
    const fiberKey = Object.keys(canvas).find((k) => k.startsWith("__reactFiber$"));
    let fiber = canvas[fiberKey];
    while (fiber) {
      if (fiber.stateNode?.tool?.paper) return fiber.stateNode.tool.paper;
      if (fiber.memoizedProps?.paper) return fiber.memoizedProps.paper;
      fiber = fiber.return;
    }
    return window.paper || null;
  }

  // Rounds all sharp corners of a Paper.js Path by `radius` pixels
  function roundPathCorners(path, radius) {
    if (!path || !path.segments || path.segments.length < 3 || radius <= 0) return;
    const segs = path.segments.map((s) => s.point.clone());
    const n = segs.length;
    const closed = path.closed;

    path.removeSegments();
    for (let i = 0; i < n; i++) {
      const curr = segs[i];
      if (!closed && (i === 0 || i === n - 1)) {
        path.add(curr);
        continue;
      }
      const prev = segs[(i - 1 + n) % n];
      const next = segs[(i + 1) % n];

      const v1 = prev.subtract(curr);
      const v2 = next.subtract(curr);
      const maxR = Math.min(v1.length, v2.length) / 2;
      const r = Math.min(radius, maxR);

      const p1 = curr.add(v1.normalize(r));
      const p2 = curr.add(v2.normalize(r));

      path.add(p1);
      path.quadraticCurveTo(curr, p2);
    }
    if (closed) path.closePath();
  }

  while (true) {
    const topBar = await addon.tab.waitForElement('[class*="paint-editor_mode-selector_"]', {
      markAsSeen: true,
    });

    const wrap = Object.assign(document.createElement("div"), { className: "sa-corner-round-wrap" });
    addon.tab.displayNoneWhileDisabled(wrap);

    const label = Object.assign(document.createElement("span"), { textContent: "Radius:" });
    const input = Object.assign(document.createElement("input"), {
      type: "number",
      min: 0,
      max: 200,
      value: 12,
      className: "sa-corner-round-input",
      title: "Corner radius in pixels",
    });
    const applyBtn = Object.assign(document.createElement("button"), {
      type: "button",
      textContent: "Round",
      className: "sa-corner-round-btn",
    });

    input.addEventListener("keydown", (e) => e.stopPropagation());

    applyBtn.addEventListener("click", () => {
      const paper = getPaperScope();
      if (!paper?.project) return;
      const r = Math.max(0, Number(input.value) || 0);
      const selected = paper.project.selectedItems || [];

      let changed = false;
      for (const item of selected) {
        if (item.className === "Path") {
          roundPathCorners(item, r);
          changed = true;
        } else if (item.children) {
          item.children.forEach((child) => {
            if (child.className === "Path") {
              roundPathCorners(child, r);
              changed = true;
            }
          });
        }
      }

      if (changed) {
        paper.view.update();
        // Trigger Scratch's undo stack / costume commit via synthetic pointerup on canvas
        const canvas = paper.view.element;
        canvas?.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }));
      }
    });

    wrap.append(label, input, applyBtn);
    topBar.insertAdjacentElement("afterend", wrap);
  }
}
