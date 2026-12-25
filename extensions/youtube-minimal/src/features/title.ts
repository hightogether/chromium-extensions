const COUNT = /^\(\d+\+?\)\s+/;
let observer: MutationObserver | undefined;

/** YouTube also writes the notification count in the tab title: "(3) Video - YouTube". */
export function syncTitle(hideCount: boolean): void {
  observer?.disconnect();
  observer = undefined;
  const title = document.querySelector("title");
  if (!hideCount || !title) return;

  const clean = () => {
    if (COUNT.test(document.title)) document.title = document.title.replace(COUNT, "");
  };
  clean();
  observer = new MutationObserver(clean);
  observer.observe(title, { childList: true });
}
