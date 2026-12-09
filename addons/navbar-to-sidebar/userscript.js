export default async function ({ addon }) {
  const root = document.documentElement;
  let collapsed = addon.settings.get("startCollapsed");

  const syncVars = () => {
    const expandedW = addon.settings.get("width") || 210;
    root.style.setProperty("--sa-sidebar-w", `${collapsed ? 60 : expandedW}px`);
    root.style.setProperty("--sa-sidebar-expanded-w", `${expandedW}px`);
    root.classList.toggle("sa-sidebar-collapsed", collapsed);
  };

  syncVars();
  addon.settings.addEventListener("change", syncVars);

  // Inject collapse/expand toggle button into either Scratch 3.0 (#navigation) or 2.0 (#topnav)
  const nav = await addon.tab.waitForElement("#navigation .inner > ul, #topnav .innerwrap > ul");
  const toggleLi = Object.assign(document.createElement("li"), { className: "sa-sidebar-toggle-item" });
  const toggleBtn = Object.assign(document.createElement("button"), {
    type: "button",
    className: "sa-sidebar-toggle-btn",
    textContent: collapsed ? "»" : "« Collapse",
    title: "Toggle sidebar",
    onclick: () => {
      collapsed = !collapsed;
      toggleBtn.textContent = collapsed ? "»" : "« Collapse";
      syncVars();
    },
  });

  addon.tab.displayNoneWhileDisabled(toggleLi);
  toggleLi.appendChild(toggleBtn);
  nav.prepend(toggleLi);
}
