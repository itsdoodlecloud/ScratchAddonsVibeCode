export default async function ({ addon }) {
  const vm = addon.tab.traps.vm;

  function getListFromMonitor(monitorEl) {
    const headerEl = monitorEl.querySelector('[class*="monitor_header_"]');
    if (!headerEl) return null;

    const fullTitle = headerEl.textContent.trim();
    for (const target of vm.runtime.targets) {
      for (const variable of Object.values(target.variables)) {
        if (variable.type !== "list") continue;
        const expectedTitle = target.isStage ? variable.name : `${target.getName()}: ${variable.name}`;
        if (expectedTitle === fullTitle) {
          return variable.value;
        }
      }
    }
    return null;
  }

  function injectFindBar(monitorEl) {
    if (monitorEl.querySelector(".sa-list-find-bar")) return;

    const headerEl = monitorEl.querySelector('[class*="monitor_header_"]');
    const bodyEl = monitorEl.querySelector('[class*="monitor_list-body_"]');
    if (!headerEl || !bodyEl) return;

    const bar = document.createElement("div");
    bar.className = "sa-list-find-bar";
    addon.tab.displayNoneWhileDisabled(bar);

    const input = document.createElement("input");
    input.type = "text";
    input.placeholder = "Find in list...";
    input.className = "sa-list-find-input";

    const countLabel = document.createElement("span");
    countLabel.className = "sa-list-find-count";

    const prevBtn = document.createElement("button");
    prevBtn.type = "button";
    prevBtn.className = "sa-list-find-btn";
    prevBtn.textContent = "▲";
    prevBtn.title = "Previous match";

    const nextBtn = document.createElement("button");
    nextBtn.type = "button";
    nextBtn.className = "sa-list-find-btn";
    nextBtn.textContent = "▼";
    nextBtn.title = "Next match";

    bar.append(input, countLabel, prevBtn, nextBtn);
    headerEl.insertAdjacentElement("afterend", bar);

    let matches = [];
    let currentMatchIdx = -1;

    function scrollToMatch(matchArrayIndex) {
      if (matches.length === 0) return;
      currentMatchIdx = (matchArrayIndex + matches.length) % matches.length;
      const listItemIndex = matches[currentMatchIdx];

      countLabel.textContent = `${currentMatchIdx + 1}/${matches.length}`;

      const scrollContainer = bodyEl.querySelector('[class*="ReactVirtualized__Grid"]') || bodyEl;
      scrollContainer.scrollTop = listItemIndex * 24;

      requestAnimationFrame(() => {
        monitorEl.querySelectorAll(".sa-list-match-highlight").forEach((el) => {
          el.classList.remove("sa-list-match-highlight");
        });

        const indexLabels = monitorEl.querySelectorAll('[class*="monitor_list-index_"]');
        for (const label of indexLabels) {
          if (Number(label.textContent.trim()) === listItemIndex + 1) {
            const row = label.closest('[class*="monitor_list-row_"]');
            if (row) row.classList.add("sa-list-match-highlight");
            break;
          }
        }
      });
    }

    function runSearch() {
      const query = input.value.toLowerCase();
      matches = [];
      currentMatchIdx = -1;

      monitorEl.querySelectorAll(".sa-list-match-highlight").forEach((el) => {
        el.classList.remove("sa-list-match-highlight");
      });

      if (!query) {
        countLabel.textContent = "";
        return;
      }

      const listData = getListFromMonitor(monitorEl);
      if (!listData) return;

      listData.forEach((item, idx) => {
        if (String(item).toLowerCase().includes(query)) {
          matches.push(idx);
        }
      });

      if (matches.length > 0) {
        scrollToMatch(0);
      } else {
        countLabel.textContent = "0/0";
      }
    }

    input.addEventListener("input", runSearch);
    input.addEventListener("keydown", (e) => {
      e.stopPropagation();
      if (e.key === "Enter") {
        e.preventDefault();
        scrollToMatch(e.shiftKey ? currentMatchIdx - 1 : currentMatchIdx + 1);
      }
    });

    prevBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      scrollToMatch(currentMatchIdx - 1);
    });

    nextBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      scrollToMatch(currentMatchIdx + 1);
    });
  }

  let scheduled = false;
  const scan = () => {
    scheduled = false;
    if (addon.self.disabled) return;
    document.querySelectorAll('[class*="monitor_list-monitor_"]').forEach(injectFindBar);
  };

  const observer = new MutationObserver(() => {
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(scan);
    }
  });

  scan();
  observer.observe(document.body, { childList: true, subtree: true });
}
