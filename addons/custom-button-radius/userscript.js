export default async function ({ addon }) {
  const update = () => {
    document.documentElement.style.setProperty("--sa-btn-radius", `${addon.settings.get("radius")}px`);
  };

  update();
  addon.settings.addEventListener("change", update);
}
