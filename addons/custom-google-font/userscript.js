export default async function ({ addon }) {
  const link = Object.assign(document.createElement("link"), { rel: "stylesheet" });
  addon.tab.displayNoneWhileDisabled(link);
  document.head.appendChild(link);

  const updateFont = () => {
    const font = (addon.settings.get("fontName") || "").trim();
    if (!font) return;
    link.href = `https://googleapis.com{encodeURIComponent(font)}:wght@400;500;600;700&display=swap`;
    document.documentElement.style.setProperty("--sa-custom-font", `"${font}"`);
  };

  updateFont();
  addon.settings.addEventListener("change", updateFont);
}
