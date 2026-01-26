const UI_URL = chrome.runtime.getURL("ui.html");

async function openOrFocusWindow() {
  const wins = await chrome.windows.getAll({ populate: true });
  const existing = wins.find(w =>
    w.type === "popup" &&
    w.tabs &&
    w.tabs.some(t => (t.url || "").startsWith(UI_URL))
  );

  if (existing) {
    await chrome.windows.update(existing.id, { focused: true });
    return;
  }

  await chrome.windows.create({
    url: UI_URL,
    type: "popup",
    width: 460,
    height: 780
  });
}

chrome.action.onClicked.addListener(() => {
  openOrFocusWindow().catch(console.error);
});
