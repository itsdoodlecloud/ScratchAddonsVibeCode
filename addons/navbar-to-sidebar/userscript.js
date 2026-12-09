export default async function ({ addon }) {
  const root = document.documentElement;
  let collapsed = Boolean(addon.settings.get("startCollapsed"));

  const isEditor = () => location.pathname.includes("/editor");

  const syncVars = () => {
    const shouldEnable = !addon.self.disabled && !isEditor();
    if (!shouldEnable) {
      if (root.classList.contains("sa-sidebar-active")) {
        root.classList.remove("sa-sidebar-active", "sa-sidebar-collapsed");
      }
      return;
    }
    const expandedW = addon.settings.get("width") || 210;
    const targetW = `${collapsed ? 56 : expandedW}px`;
    if (root.style.getPropertyValue("--sa-sidebar-w") !== targetW) {
      root.style.setProperty("--sa-sidebar-w", targetW);
    }
    root.style.setProperty("--sa-sidebar-expanded-w", `${expandedW}px`);
    root.classList.add("sa-sidebar-active");
    root.classList.toggle("sa-sidebar-collapsed", collapsed);

    const btn = document.querySelector(".sa-sidebar-toggle-btn");
    if (btn) btn.textContent = collapsed ? "»" : "« Collapse";
  };

  syncVars();
  addon.settings.addEventListener("change", syncVars);
  addon.self.addEventListener("disabled", syncVars);
  addon.self.addEventListener("reenabled", syncVars);

  // Wait safely for the navbar list using Scratch Addons' built-in helper
  const navList = await addon.tab.waitForElement("#navigation .inner > ul, #topnav .innerwrap > ul");
  if (!navList.querySelector(".sa-sidebar-toggle-item")) {
    const toggleLi = Object.assign(document.createElement("li"), { className: "sa-sidebar-toggle-item" });
    const toggleBtn = Object.assign(document.createElement("button"), {
      type: "button",
      className: "sa-sidebar-toggle-btn",
      textContent: collapsed ? "»" : "« Collapse",
      title: "Toggle sidebar",
      onclick: (e) => {
        e.preventDefault();
        e.stopPropagation();
        collapsed = !collapsed;
        syncVars();
      },
    });
    addon.tab.displayNoneWhileDisabled(toggleLi);
    toggleLi.appendChild(toggleBtn);
    navList.prepend(toggleLi);
  }
}
