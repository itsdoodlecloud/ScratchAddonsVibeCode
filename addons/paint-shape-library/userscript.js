export default async function ({ addon }) {
  const SHAPES = [
    { name: "Triangle", d: "M 50 8 L 94 88 L 6 88 Z" },
    { name: "Right Triangle", d: "M 12 10 L 90 88 L 12 88 Z" },
    { name: "5-Point Star", d: "M 50 5 L 63 35 L 96 38 L 71 60 L 78 92 L 50 75 L 22 92 L 29 60 L 4 38 L 37 35 Z" },
    { name: "Starburst", d: "M 50 2 L 60 24 L 84 12 L 76 36 L 98 46 L 76 58 L 88 82 L 62 74 L 50 98 L 38 74 L 12 82 L 24 58 L 2 46 L 24 36 L 16 12 L 40 24 Z" },
    { name: "Right Arrow", d: "M 6 34 L 56 34 L 56 14 L 94 50 L 56 86 L 56 66 L 6 66 Z" },
    { name: "Double Arrow", d: "M 4 50 L 28 22 L 28 38 L 72 38 L 72 22 L 96 50 L 72 78 L 72 62 L 28 62 L 28 78 Z" },
    { name: "Pentagon", d: "M 50 6 L 95 39 L 78 91 L 22 91 L 5 39 Z" },
    { name: "Hexagon", d: "M 50 5 L 91 28 L 91 72 L 50 95 L 9 72 L 9 28 Z" },
    { name: "Heart", d: "M 50 88 C 50 88 8 60 8 30 C 8 15 20 6 33 6 C 42 6 48 11 50 17 C 52 11 58 6 67 6 C 80 6 92 15 92 30 C 92 60 50 88 50 88 Z" },
    { name: "Cross", d: "M 35 8 L 65 8 L 65 35 L 92 35 L 92 65 L 65 65 L 65 92 L 35 92 L 35 65 L 8 65 L 8 35 L 35 35 Z" },
  ];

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

  function insertShape(pathData) {
    const paper = getPaperScope();
    if (!paper?.project) return;
    const swatches = document.querySelectorAll('[class*="color-button_color-button-swatch_"]');
    const fill = swatches[0]?.style.backgroundColor || "#9966ff";
    const stroke = swatches[1]?.style.backgroundColor || "#000000";

    const path = new paper.Path(pathData);
    path.fillColor = fill === "transparent" ? null : fill;
    path.strokeColor = stroke === "transparent" ? null : stroke;
    path.strokeWidth = stroke === "transparent" ? 0 : 2;
    path.position = paper.view.center;

    paper.project.deselectAll();
    path.selected = true;
    paper.view.update();
    paper.view.element?.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }));
  }

  const attach = (toolbar) => {
    if (toolbar.querySelector(".sa-shape-lib-wrap")) return;
    const container = Object.assign(document.createElement("div"), { className: "sa-shape-lib-wrap" });
    addon.tab.displayNoneWhileDisabled(container);

    const toggleBtn = Object.assign(document.createElement("button"), {
      type: "button",
      className: "sa-shape-lib-btn",
      textContent: "★ Shapes",
    });

    const popover = Object.assign(document.createElement("div"), { className: "sa-shape-lib-popover" });
    popover.style.display = "none";

    SHAPES.forEach((shape) => {
      const item = Object.assign(document.createElement("button"), {
        type: "button",
        className: "sa-shape-lib-item",
        title: shape.name,
      });
      item.innerHTML = `<svg viewBox="0 0 100 100" width="28" height="28"><path d="${shape.d}" fill="#9966ff" stroke="#575e75" stroke-width="5"/></svg><span>${shape.name}</span>`;
      item.addEventListener("click", () => {
        insertShape(shape.d);
        popover.style.display = "none";
      });
      popover.appendChild(item);
    });

    toggleBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      popover.style.display = popover.style.display === "none" ? "grid" : "none";
    });
    document.addEventListener("click", (e) => {
      if (!container.contains(e.target)) popover.style.display = "none";
    });

    container.append(toggleBtn, popover);
    toolbar.appendChild(container);
  };

  const tabsContainer = await addon.tab.waitForElement('[class*="react-tabs_react-tabs_"]');
  const initialToolbar = tabsContainer.querySelector('[class*="paint-editor_mode-selector_"]');
  if (initialToolbar) attach(initialToolbar);

  new MutationObserver(() => {
    const toolbar = tabsContainer.querySelector('[class*="paint-editor_mode-selector_"]');
    if (toolbar) attach(toolbar);
  }).observe(tabsContainer, { childList: true, subtree: true });
}
