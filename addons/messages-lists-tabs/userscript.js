export default async function ({ addon }) {
  const vm = addon.tab.traps.vm;
  let activeCustomTab = null; // null | "messages" | "lists"
  let selectedListKey = null;
  let panelEl = null, msgTabEl = null, listTabEl = null;

  const getAllMessages = () => {
    const msgs = new Map();
    for (const target of vm.runtime.targets) {
      for (const v of Object.values(target.variables)) {
        if (v.type === "broadcast_msg") msgs.set(v.id, { id: v.id, name: v.name, count: 0 });
      }
      for (const b of Object.values(target.blocks._blocks)) {
        const opt = b.fields?.BROADCAST_OPTION;
        if (opt?.id) {
          if (!msgs.has(opt.id)) msgs.set(opt.id, { id: opt.id, name: opt.value, count: 0 });
          msgs.get(opt.id).count++;
        }
      }
    }
    return [...msgs.values()];
  };

  const getAllLists = () => {
    const stage = vm.runtime.getTargetForStage();
    const editing = vm.editingTarget;
    const out = [];
    const collect = (t, scope) => {
      if (!t) return;
      for (const v of Object.values(t.variables)) {
        if (v.type === "list") out.push({ key: `${t.id}:${v.id}`, target: t, variable: v, scope });
      }
    };
    collect(stage, "All sprites");
    if (editing && editing !== stage) collect(editing, editing.getName());
    return out;
  };

  const renderPanel = () => {
    if (!panelEl) return;
    panelEl.style.display = activeCustomTab ? "flex" : "none";
    msgTabEl?.classList.toggle("sa-custom-tab-selected", activeCustomTab === "messages");
    listTabEl?.classList.toggle("sa-custom-tab-selected", activeCustomTab === "lists");
    if (!activeCustomTab) return;

    panelEl.innerHTML = "";
    if (activeCustomTab === "messages") {
      const header = Object.assign(document.createElement("div"), { className: "sa-ml-header" });
      const addBtn = Object.assign(document.createElement("button"), {
        className: "sa-ml-btn primary",
        textContent: "+ New Message",
        onclick: () => {
          const name = prompt("New broadcast message name:")?.trim();
          if (!name) return;
          const stage = vm.runtime.getTargetForStage();
          stage.createVariable("msg_" + Date.now().toString(36), name, "broadcast_msg");
          vm.runtime.emitProjectChanged?.();
          renderPanel();
        },
      });
      header.append(Object.assign(document.createElement("h3"), { textContent: "Broadcast Messages" }), addBtn);

      const list = Object.assign(document.createElement("div"), { className: "sa-ml-scroll" });
      const messages = getAllMessages();
      if (!messages.length) list.textContent = "No broadcast messages in this project yet.";

      messages.forEach((m) => {
        const row = Object.assign(document.createElement("div"), { className: "sa-ml-row" });
        const info = Object.assign(document.createElement("span"), {
          className: "sa-ml-title",
          textContent: `${m.name} `,
        });
        info.appendChild(Object.assign(document.createElement("small"), { textContent: `(${m.count} blocks)` }));

        const fireBtn = Object.assign(document.createElement("button"), {
          className: "sa-ml-btn",
          textContent: "▶ Broadcast",
          onclick: () => vm.runtime.startHats("event_whenbroadcastreceived", { BROADCAST_OPTION: m.name }),
        });

        const renameBtn = Object.assign(document.createElement("button"), {
          className: "sa-ml-btn",
          textContent: "Rename",
          onclick: () => {
            const next = prompt("Rename message:", m.name)?.trim();
            if (!next || next === m.name) return;
            for (const t of vm.runtime.targets) {
              if (t.variables[m.id]) t.variables[m.id].name = next;
              for (const b of Object.values(t.blocks._blocks)) {
                if (b.fields?.BROADCAST_OPTION?.id === m.id) b.fields.BROADCAST_OPTION.value = next;
              }
            }
            vm.runtime.emitProjectChanged?.();
            renderPanel();
          },
        });

        const delBtn = Object.assign(document.createElement("button"), {
          className: "sa-ml-btn danger",
          textContent: "Delete",
          onclick: () => {
            for (const t of vm.runtime.targets) delete t.variables[m.id];
            vm.runtime.emitProjectChanged?.();
            renderPanel();
          },
        });

        row.append(info, fireBtn, renameBtn, delBtn);
        list.appendChild(row);
      });
      panelEl.append(header, list);
    }

    if (activeCustomTab === "lists") {
      const lists = getAllLists();
      if (!lists.some((l) => l.key === selectedListKey)) selectedListKey = lists[0]?.key || null;

      const sidebar = Object.assign(document.createElement("div"), { className: "sa-ml-sidebar" });
      const newListBtn = Object.assign(document.createElement("button"), {
        className: "sa-ml-btn primary",
        textContent: "+ New List",
        onclick: () => {
          const name = prompt("New list name:")?.trim();
          if (!name) return;
          const isLocal = confirm("OK = For this sprite only\nCancel = For all sprites");
          const target = isLocal ? vm.editingTarget : vm.runtime.getTargetForStage();
          const id = "list_" + Date.now().toString(36);
          target.createVariable(id, name, "list");
          selectedListKey = `${target.id}:${id}`;
          vm.runtime.emitProjectChanged?.();
          renderPanel();
        },
      });
      sidebar.appendChild(newListBtn);

      lists.forEach((l) => {
        const item = Object.assign(document.createElement("button"), {
          className: `sa-ml-side-item ${l.key === selectedListKey ? "active" : ""}`,
          textContent: `${l.variable.name} (${l.variable.value.length}) — ${l.scope}`,
          onclick: () => { selectedListKey = l.key; renderPanel(); },
        });
        sidebar.appendChild(item);
      });

      const main = Object.assign(document.createElement("div"), { className: "sa-ml-main" });
      const active = lists.find((l) => l.key === selectedListKey);
      if (!active) {
        main.textContent = "Select or create a list to inspect and edit its items.";
      } else {
        const arr = active.variable.value;
        const top = Object.assign(document.createElement("div"), { className: "sa-ml-header" });
        const addItemBtn = Object.assign(document.createElement("button"), {
          className: "sa-ml-btn primary",
          textContent: "+ Add Item",
          onclick: () => { arr.push(""); vm.runtime.emitProjectChanged?.(); renderPanel(); },
        });
        const bulkBtn = Object.assign(document.createElement("button"), {
          className: "sa-ml-btn",
          textContent: "Bulk Edit",
          onclick: () => {
            const raw = prompt("Edit all items (one per line):", arr.join("\n"));
            if (raw === null) return;
            active.variable.value = raw === "" ? [] : raw.split("\n");
            vm.runtime.emitProjectChanged?.();
            renderPanel();
          },
        });
        const delListBtn = Object.assign(document.createElement("button"), {
          className: "sa-ml-btn danger",
          textContent: "Delete List",
          onclick: () => {
            active.target.deleteVariable(active.variable.id);
            vm.runtime.emitProjectChanged?.();
            renderPanel();
          },
        });
        top.append(
          Object.assign(document.createElement("h3"), { textContent: `${active.variable.name} (${arr.length} items)` }),
          addItemBtn,
          bulkBtn,
          delListBtn
        );

        const itemsBox = Object.assign(document.createElement("div"), { className: "sa-ml-scroll" });
        arr.forEach((val, idx) => {
          const row = Object.assign(document.createElement("div"), { className: "sa-ml-row" });
          const num = Object.assign(document.createElement("span"), { className: "sa-ml-idx", textContent: idx + 1 });
          const input = Object.assign(document.createElement("input"), {
            className: "sa-ml-input",
            value: val,
            oninput: () => { arr[idx] = input.value; vm.runtime.emitProjectChanged?.(); },
            onkeydown: (e) => e.stopPropagation(),
          });
          const rm = Object.assign(document.createElement("button"), {
            className: "sa-ml-btn danger",
            textContent: "✕",
            onclick: () => { arr.splice(idx, 1); vm.runtime.emitProjectChanged?.(); renderPanel(); },
          });
          row.append(num, input, rm);
          itemsBox.appendChild(row);
        });
        main.append(top, itemsBox);
      }

      const split = Object.assign(document.createElement("div"), { className: "sa-ml-split" });
      split.append(sidebar, main);
      panelEl.appendChild(split);
    }
  };

  const injectTabs = () => {
    if (addon.self.disabled) return;
    const tabList = document.querySelector('[class*="react-tabs_react-tabs__tab-list_"]');
    if (!tabList || tabList.querySelector(".sa-custom-editor-tab")) return;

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
};
vm.on("targetsUpdate", renderPanel);
vm.runtime.on("PROJECT_LOADED", renderPanel);
injectTabs();
const observer = new MutationObserver(injectTabs);
observer.observe(document.body, { childList: true, subtree: true });
}
