export default async function ({ addon }) {
  const root = document.documentElement;
  let collapsed = Boolean(addon.settings.get("startCollapsed"));

  const isEditor = () => location.pathname.includes("/editor");

  const syncVars = () => {
    if (addon.self.disabled || isEditor()) {
      root.classList.remove("sa-sidebar-active", "sa-sidebar-collapsed");
      return;
    }
    const expandedW = addon.settings.get("width") || 210;
    root.style.setProperty("--sa-sidebar-w", `${collapsed ? 56 : expandedW}px`);
    root.style.setProperty("--sa-sidebar-expanded-w", `${expandedW}px`);
    root.classList.add("sa-sidebar-active");
    root.classList.toggle("sa-sidebar-collapsed", collapsed);

    const btn = document.querySelector(".sa-sidebar-toggle-btn");
    if (btn) btn.textContent = collapsed ? "»" : "« Collapse";
  };

  const injectToggle = () => {
    if (addon.self.disabled || isEditor()) return;
    const navList = document.querySelector("#navigation .inner > ul, #topnav .innerwrap > ul");
    if (!navList || navList.querySelector(".sa-sidebar-toggle-item")) return;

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
  };

  syncVars();
  injectToggle();

  addon.settings.addEventListener("change", syncVars);
  addon.self.addEventListener("disabled", syncVars);
  addon.self.addEventListener("reenabled", () => {
    syncVars();
    injectToggle();
  });

  const observer = new MutationObserver(() => {
    syncVars();
    injectToggle();
  });
  observer.observe(document.body, { childList: true, subtree: true });
}
