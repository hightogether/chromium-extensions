/** What the popup asks the background to do. */
export type Action =
  | { type: "close-duplicates"; windowId: number }
  | { type: "group"; windowId: number }
  | { type: "ungroup"; windowId: number }
  | { type: "undo"; windowId: number }
  | { type: "save"; windowId: number; name: string; close: boolean }
  | { type: "open-session"; id: string }
  | { type: "rename-session"; id: string; name: string }
  | { type: "delete-session"; id: string }
  | { type: "dismiss-missing" };

export interface Result {
  text: string;
  failed?: boolean;
}

export function count(amount: number, noun: string): string {
  return `${amount} ${noun}${amount === 1 ? "" : "s"}`;
}
