import { run } from "./browser/actions";
import type { Action, Result } from "./lib/messages";

/** Actions run one by one, so two of them never write the same data at once. */
let last: Promise<unknown> = Promise.resolve();

// The work is done here because the popup closes, and stops, when another window opens.
chrome.runtime.onMessage.addListener((action: Action, _sender, respond: (result: Result) => void) => {
  const current = last.then(() => run(action));
  last = current.catch(() => undefined);
  current.then(respond, (error: unknown) => {
    console.error(`Could not run ${action.type}`, error);
    respond({ text: error instanceof Error ? error.message : "Something went wrong", failed: true });
  });
  return true;
});
