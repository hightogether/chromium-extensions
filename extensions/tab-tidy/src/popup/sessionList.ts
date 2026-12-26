import { type Action, count } from "../lib/messages";
import type { Session } from "../lib/sessions";

const DATE: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" };

/** With the year only when it is not the current one. */
export function formatDate(time: number): string {
  const thisYear = new Date(time).getFullYear() === new Date().getFullYear();
  return new Date(time).toLocaleString("en-GB", thisYear ? DATE : { ...DATE, year: "numeric" });
}

function createButton(label: string, onClick: () => unknown, description = label): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  button.setAttribute("aria-label", description);
  button.addEventListener("click", onClick);
  return button;
}

/** The saved sessions, with the renaming and the confirmation in the same row. */
export function createSessionList(list: HTMLElement, send: (action: Action) => unknown) {
  let shown = "";

  function createItem(session: Session): HTMLElement {
    const { id, name, savedAt, tabs } = session;
    const item = document.createElement("li");
    item.className = "session";

    const showNormal = () => {
      const open = createButton("", () => send({ type: "open-session", id }), `Open ${name} in a new window`);
      open.title = `Open in a new window\n${name}`;
      const title = document.createElement("span");
      title.className = "name";
      title.textContent = name;
      const detail = document.createElement("small");
      detail.textContent = `${count(tabs.length, "tab")} · ${formatDate(savedAt)}`;
      open.append(title, detail);
      item.replaceChildren(
        open,
        createButton("Rename", showRename, `Rename ${name}`),
        createButton("Delete", showDelete, `Delete ${name}`),
      );
    };

    const showRename = () => {
      const input = document.createElement("input");
      input.value = name;
      input.maxLength = 80;
      input.setAttribute("aria-label", "New name");
      const rename = async () => {
        await send({ type: "rename-session", id, name: input.value });
        showNormal();
      };
      input.addEventListener("keydown", (event) => {
        if (event.isComposing) return;
        if (event.key === "Enter") void rename();
        if (event.key === "Escape") {
          // Otherwise it closes the popup.
          event.preventDefault();
          showNormal();
        }
      });
      item.replaceChildren(input, createButton("Save", rename, "Save the new name"), createButton("Cancel", showNormal));
      input.select();
    };

    const showDelete = () => {
      const question = document.createElement("span");
      question.className = "name";
      question.textContent = `Delete ${name}?`;
      const cancel = createButton("Cancel", showNormal);
      item.replaceChildren(question, createButton("Delete", () => send({ type: "delete-session", id }), `Yes, delete ${name}`), cancel);
      cancel.focus();
    };

    showNormal();
    return item;
  }

  return {
    /** Only draws again when something changed, to keep a name that is being edited. */
    show(sessions: readonly Session[]): void {
      const text = JSON.stringify(sessions);
      if (text === shown) return;
      shown = text;
      list.replaceChildren(...sessions.map(createItem));
    },
  };
}
