import type { Engine } from "../lib/engine";
import { google } from "./google";

const ENGINES: readonly Engine[] = [google];

export function findEngine(url: URL): Engine | undefined {
  return ENGINES.find((engine) => engine.hosts.includes(url.hostname) && !engine.ignores?.(url));
}
