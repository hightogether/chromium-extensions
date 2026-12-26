/** Every way to copy a link, in the order the popup shows them. */
export const FORMATS = [
  { key: "link", label: "Link only" },
  { key: "markdown", label: "Markdown" },
  { key: "title", label: "Title and link" },
] as const;

export type Format = (typeof FORMATS)[number]["key"];

/** Escapes what Markdown would read as formatting, HTML or the end of the title. */
function escapeTitle(title: string): string {
  return title.replace(/[\\`*_~[\]<>]|&(?=#?\w+;)/g, "\\$&");
}

/** Percent-encoded, as not every Markdown app understands "\)" inside a link. */
function escapeLink(link: string): string {
  return link.replace(/[()\\`]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`);
}

export function formatLink(format: Format, link: string, pageTitle: string): string {
  const title = pageTitle.replace(/\s+/g, " ").trim();
  if (format === "markdown") return `[${escapeTitle(title || link)}](${escapeLink(link)})`;
  if (format === "title" && title) return `${title}\n${link}`;
  return link;
}
