export default async function ({ addon }) {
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
      const r = Math.min(radius, Math.min(v1.length, v2.length) / 2);

      path.add(curr.add(v1.normalize(r)));
      path.quadraticCurveTo(curr, curr.add(v2.normalize(r)));
    }
    if (closed) path.closePath();
  }

  const attach = (topBar) => {
    if (topBar.parentElement?.querySelector(".sa-corner-round-wrap")) return;
    const wrap = Object.assign(document.createElement("div"), { className: "sa-corner-round-wrap" });
    addon.tab.displayNoneWhileDisabled(wrap);

    const label = Object.assign(document.createElement("span"), { textContent: "Radius:" });
    const input = Object.assign(document.createElement("input"), {
      type: "number",
      min: 0,
      max: 200,
      value: 12,
      className: "sa-corner-round-input",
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
      let changed = false;

      const items = paper.project.selectedItems || [];
      for (const item of items) {
        if (item.className === "Path") {
          roundPathCorners(item, r);
          changed = true;
        } else if (item.children) {
          item.children.forEach((c) => {
            if (c.className === "Path") {
              roundPathCorners(c, r);
              changed = true;
            }
          });
        }
      }

      if (changed) {
        paper.view.update();
        paper.view.element?.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }));
      }
    });

    wrap.append(label, input, applyBtn);
    topBar.insertAdjacentElement("afterend", wrap);
  };

  const tabsContainer = await addon.tab.waitForElement('[class*="react-tabs_react-tabs_"]');
  const initialBar = tabsContainer.querySelector('[class*="paint-editor_mode-selector_"]');
  if (initialBar) attach(initialBar);

  new MutationObserver(() => {
    const topBar = tabsContainer.querySelector('[class*="paint-editor_mode-selector_"]');
    if (topBar) attach(topBar);
  }).observe(tabsContainer, { childList: true, subtree: true });
}
