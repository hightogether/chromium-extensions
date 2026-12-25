import type { Engine } from "../lib/engine";
import { bing } from "./bing";
import { duckduckgo } from "./duckduckgo";
import { google } from "./google";

const ENGINES: readonly Engine[] = [google, bing, duckduckgo];

export function findEngine(url: URL): Engine | undefined {
  return ENGINES.find((engine) => engine.hosts.includes(url.hostname) && !engine.ignores?.(url));
}
