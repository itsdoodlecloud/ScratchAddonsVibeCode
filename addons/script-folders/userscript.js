export default async function ({ addon }) {
  const vm = addon.tab.traps.vm;
  const Blockly = await addon.tab.traps.getBlockly();
  const PREFIX = "//SA_FOLDERS:";
  let activeId = "all", bar;

  const getData = (t = vm.editingTarget) => {
    const c = t && Object.values(t.comments).find((c) => c.text?.startsWith(PREFIX));
    return c ? JSON.parse(c.text.slice(PREFIX.length)) : { folders: [], map: {} };
  };

  const saveData = (data, t = vm.editingTarget) => {
    if (!t) return;
    const text = PREFIX + JSON.stringify(data);
    const c = Object.values(t.comments).find((c) => c.text?.startsWith(PREFIX));
    c ? (c.text = text) : t.createComment("sa_f_" + Date.now(), null, text, -9999, -9999, 10, 10, true);
    vm.runtime.emitProjectChanged?.();
    render();
  };

  const render = () => {
    if (!bar) return;
    const { folders, map } = getData();
    if (activeId !== "all" && !folders.some((f) => f.id === activeId)) activeId = "all";

    bar.innerHTML = "";
    const makeTab = (id, name, color) => {
      const btn = Object.assign(document.createElement("button"), {
        className: `sa-folder-tab ${activeId === id ? "active" : ""}`,
        textContent: name,
        onclick: () => { activeId = id; render(); },
        oncontextmenu: (e) => {
          if (id === "all") return;
          e.preventDefault();
          const data = getData(), f = data.folders.find((x) => x.id === id);
          const newName = prompt("Rename folder (leave blank to delete):", f.name);
          if (newName === null) return;
          if (!newName.trim()) {
            data.folders = data.folders.filter((x) => x.id !== id);
            Object.keys(data.map).forEach((k) => data.map[k] === id && delete data.map[k]);
          } else {
            f.name = newName.trim();
            f.color = prompt("Hex color (e.g. #4c97ff, #ff6680, #59c059):", f.color) || f.color;
          }
          saveData(data);
        },
      });
      if (color) btn.style.setProperty("--folder-color", color);
      bar.appendChild(btn);
    };

    makeTab("all", "All Scripts");
    folders.forEach((f) => makeTab(f.id, f.name, f.color));

    const add = Object.assign(document.createElement("button"), {
      className: "sa-folder-add-btn",
      textContent: "+ Folder",
      onclick: () => {
        const name = prompt("Folder name:");
        if (!name?.trim()) return;
        const color = prompt("Color (name or hex):", "#4c97ff") || "#4c97ff";
        const data = getData();
        const id = "f_" + Date.now().toString(36);
        data.folders.push({ id, name: name.trim(), color });
        activeId = id;
        saveData(data);
      },
    });
    bar.appendChild(add);

    Blockly.getMainWorkspace()?.getTopBlocks(false).forEach((b) => {
      const show = activeId === "all" || map[b.id] === activeId;
      if (b.getSvgRoot()) b.getSvgRoot().style.display = show ? "" : "none";
    });
  };

  addon.tab.createBlockContextMenu((items, block) => {
    const root = block.getRootBlock(), data = getData();
    if (data.map[root.id]) {
      items.push({ enabled: true, text: "Remove from folder", separator: true, callback: () => { delete data.map[root.id]; saveData(data); } });
    }
    data.folders.forEach((f, i) => items.push({
      enabled: data.map[root.id] !== f.id,
      text: `Folder: ${f.name}`,
      separator: i === 0 && !data.map[root.id],
      callback: () => { data.map[root.id] = f.id; saveData(data); },
    }));
    return items;
  }, { blocks: true });

  vm.on("targetsUpdate", render);
  vm.runtime.on("PROJECT_LOADED", () => { activeId = "all"; setTimeout(render, 50); });

  while (true) {
    const wrap = await addon.tab.waitForElement('[class*="gui_blocks-wrapper_"]', { markAsSeen: true });
    bar = Object.assign(document.createElement("div"), { className: "sa-script-folders-bar" });
    addon.tab.displayNoneWhileDisabled(bar);
    wrap.prepend(bar);
    render();
  }
}
