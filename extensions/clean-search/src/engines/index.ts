import type { Engine } from "../lib/engine";
import { bing } from "./bing";
import { google } from "./google";

const ENGINES: readonly Engine[] = [google, bing];

export function findEngine(url: URL): Engine | undefined {
  return ENGINES.find((engine) => engine.hosts.includes(url.hostname) && !engine.ignores?.(url));
}
