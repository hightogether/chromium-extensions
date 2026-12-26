const buffer = document.querySelector<HTMLTextAreaElement>("#buffer")!;

chrome.runtime.onMessage.addListener((message: { copy?: unknown }, _sender, sendResponse) => {
  if (typeof message.copy !== "string") return;
  buffer.value = message.copy;
  buffer.select();
  // navigator.clipboard needs a focused page, and this one is never visible.
  sendResponse(document.execCommand("copy"));
});
