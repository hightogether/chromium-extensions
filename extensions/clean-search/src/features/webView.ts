const ALL_VIEW_KEY = "clean-search-all";

/**
 * Opens a normal Google search in the "Web" view. Any other tab has its own `udm` or `tbm`.
 * Google adds `source=lnms` when the user picks a tab, so choosing "All" is respected, and
 * remembered for that query to keep its pages and filters working.
 */
export function openWebView(): void {
  const url = new URL(location.href);
  const params = url.searchParams;
  const query = params.get("q");
  if (!query || ["udm", "tbm", "ibp"].some((name) => params.has(name))) return;

  if (params.get("source") === "lnms") sessionStorage.setItem(ALL_VIEW_KEY, query);
  if (sessionStorage.getItem(ALL_VIEW_KEY) === query) return;

  params.set("udm", "14");
  location.replace(url);
}
