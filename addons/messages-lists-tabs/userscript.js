  vm.on("targetsUpdate", renderPanel);
  vm.runtime.on("PROJECT_LOADED", renderPanel);

  // Wait for the editor tab bar safely
  const tabList = await addon.tab.waitForElement('[class*="react-tabs_react-tabs__tab-list_"]');
  const tabsContainer = tabList.parentElement;

  const makeTab = (label, id) => {
    const li = Object.assign(document.createElement("li"), {
      className: `${tabList.firstElementChild?.className || ""} sa-custom-editor-tab`,
      textContent: label,
      onclick: () => {
        activeCustomTab = id;
        renderPanel();
      },
    });
    addon.tab.displayNoneWhileDisabled(li);
    tabList.appendChild(li);
    return li;
  };

  msgTabEl = makeTab("Messages", "messages");
  listTabEl = makeTab("Lists", "lists");

  tabList.querySelectorAll("li:not(.sa-custom-editor-tab)").forEach((nativeTab) => {
    nativeTab.addEventListener("click", () => {
      activeCustomTab = null;
      renderPanel();
    });
  });

  panelEl = Object.assign(document.createElement("div"), { className: "sa-ml-panel" });
  addon.tab.displayNoneWhileDisabled(panelEl);
  tabsContainer.style.position = "relative";
  tabsContainer.appendChild(panelEl);
  renderPanel();
}
