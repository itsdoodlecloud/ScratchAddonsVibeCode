export default async function ({ addon }) {
  const vm = addon.tab.traps.vm;

  function getListFromMonitor(monitorEl) {
    const headerEl = monitorEl.querySelector('[class*="monitor_header_"]');
    if (!headerEl) return null;
    const fullTitle = headerEl.textContent.trim();
    for (const target of vm.runtime.targets) {
      for (const variable of Object.values(target.variables)) {
        if (variable.type !== "list") continue;
        const expected = target.isStage ? variable.name : `${target.getName()}: ${variable.name}`;
        if (expected === fullTitle) return variable.value;
      }
    }
    return null;
  }

  function injectFindBar(monitorEl) {
    if (monitorEl.querySelector(".sa-list-find-bar")) return;
    const headerEl = monitorEl.querySelector('[class*="monitor_header_"]');
    const bodyEl = monitorEl.querySelector('[class*="monitor_list-body_"]');
    if (!headerEl || !bodyEl) return;

    const bar = Object.assign(document.createElement("div"), { className: "sa-list-find-bar" });
    addon.tab.displayNoneWhileDisabled(bar);

    const input = Object.assign(document.createElement("input"), {
      type: "text",
      placeholder: "Find in list...",
      className: "sa-list-find-input",
    });
    const countLabel = Object.assign(document.createElement("span"), { className: "sa-list-find-count" });
    const prevBtn = Object.assign(document.createElement("button"), {
      type: "button",
      className: "sa-list-find-btn",
      textContent: "▲",
    });
    const nextBtn = Object.assign(document.createElement("button"), {
      type: "button",
      className: "sa-list-find-btn",
      textContent: "▼",
    });

    bar.append(input, countLabel, prevBtn, nextBtn);
    headerEl.insertAdjacentElement("afterend", bar);

    let matches = [];
    let currentMatchIdx = -1;

    function scrollToMatch(idx) {
      if (!matches.length) return;
      currentMatchIdx = (idx + matches.length) % matches.length;
      const itemIdx = matches[currentMatchIdx];
      countLabel.textContent = `${currentMatchIdx + 1}/${matches.length}`;

      const scroller = bodyEl.querySelector('[class*="ReactVirtualized__Grid"]') || bodyEl;
      scroller.scrollTop = itemIdx * 24;

      requestAnimationFrame(() => {
        monitorEl.querySelectorAll(".sa-list-match-highlight").forEach((el) => el.classList.remove("sa-list-match-highlight"));
        for (const label of monitorEl.querySelectorAll('[class*="monitor_list-index_"]')) {
          if (Number(label.textContent.trim()) === itemIdx + 1) {
            label.closest('[class*="monitor_list-row_"]')?.classList.add("sa-list-match-highlight");
            break;
          }
        }
      });
    }

    input.addEventListener("input", () => {
      const q = input.value.toLowerCase();
      matches = [];
      currentMatchIdx = -1;
      monitorEl.querySelectorAll(".sa-list-match-highlight").forEach((el) => el.classList.remove("sa-list-match-highlight"));
      if (!q) {
        countLabel.textContent = "";
        return;
      }
      const listData = getListFromMonitor(monitorEl);
      if (!listData) return;
      listData.forEach((item, i) => {
        if (String(item).toLowerCase().includes(q)) matches.push(i);
      });
      matches.length ? scrollToMatch(0) : (countLabel.textContent = "0/0");
    });

    input.addEventListener("keydown", (e) => {
      e.stopPropagation();
      if (e.key === "Enter") {
        e.preventDefault();
        scrollToMatch(e.shiftKey ? currentMatchIdx - 1 : currentMatchIdx + 1);
      }
    });
    prevBtn.addEventListener("click", (e) => { e.stopPropagation(); scrollToMatch(currentMatchIdx - 1); });
    nextBtn.addEventListener("click", (e) => { e.stopPropagation(); scrollToMatch(currentMatchIdx + 1); });
  }

  // Wait for stage container safely instead of document.body at document-start
  const stageWrapper = await addon.tab.waitForElement('[class*="stage-wrapper_stage-wrapper_"], [class*="gui_stage-and-target-wrapper_"]');
  const scan = () => document.querySelectorAll('[class*="monitor_list-monitor_"]').forEach(injectFindBar);
  scan();
  new MutationObserver(scan).observe(stageWrapper, { childList: true, subtree: true });
}
