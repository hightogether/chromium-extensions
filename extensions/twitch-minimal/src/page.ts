/**
 * Runs in Twitch's own JavaScript world, where React keeps the data behind each element.
 * Chat events (hype train, poll, pinned message...) look alike in the page, and only that data
 * says which is which whatever the language, so this script copies their type to an attribute
 * for the CSS to use. It never changes anything else.
 */
import { APPEARED, CHAT_TYPE, EXTRA_TYPE, HOOKS, LEADERBOARD_TYPE } from "./lib/selectors";

/** How far up React's tree to look: the data is a few components above the element. */
const MAX_STEPS = 12;
/** How many components to look at inside an element. */
const MAX_INNER = 200;

interface Fiber {
  return: Fiber | null;
  child: Fiber | null;
  sibling: Fiber | null;
  memoizedProps: Record<string, any> | null;
}

function fiberOf(element: Element): Fiber | null {
  const key = Object.keys(element).find((name) => name.startsWith("__reactFiber$"));
  return key ? (element as any)[key] : null;
}

function findType(element: Element): string | undefined {
  let fiber = fiberOf(element);
  for (let step = 0; fiber && step < MAX_STEPS; step++, fiber = fiber.return) {
    const props = fiber.memoizedProps;
    const type = props?.highlight?.event?.type ?? props?.event?.type;
    if (typeof type === "string") return type;
  }
  return undefined;
}

/** Whether an element holds the rotating leaderboard, by an option only that component has. */
function hasLeaderboard(element: Element): boolean {
  const queue = [fiberOf(element)?.child];
  for (let step = 0; step < queue.length && step < MAX_INNER; step++) {
    const fiber = queue[step];
    if (!fiber) continue;
    if (fiber.memoizedProps && "showRotateToggles" in fiber.memoizedProps) return true;
    queue.push(fiber.child, fiber.sibling);
  }
  return false;
}

document.addEventListener("animationstart", ({ animationName, target }) => {
  if (animationName !== APPEARED || !(target instanceof Element)) return;
  if (target.matches(`${HOOKS.chatEvent}, ${HOOKS.chatNotice}`)) {
    const type = findType(target);
    if (type) target.setAttribute(CHAT_TYPE, type);
  }
  // The block can show up empty, so its buttons are noticed too.
  const top = target.closest(HOOKS.chatTop);
  if (top && hasLeaderboard(top)) top.setAttribute(CHAT_TYPE, LEADERBOARD_TYPE);
  // Without React's data, some extras still give themselves away by class name. This is not done
  // in the CSS because the rules for the cards would need a `:has()` inside another, which is
  // not allowed.
  if (target.matches(HOOKS.chatExtraPart)) {
    const event = target.closest(HOOKS.chatEvent);
    if (event && !event.hasAttribute(CHAT_TYPE)) event.setAttribute(CHAT_TYPE, EXTRA_TYPE);
  }
});
