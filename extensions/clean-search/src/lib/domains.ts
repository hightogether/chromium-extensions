/** "https://www.Example.com/page" -> "example.com". Undefined when it is not a host name. */
export function parseDomain(text: string): string | undefined {
  const host = text
    .trim()
    .toLowerCase()
    .replace(/^[a-z]+:\/\//, "")
    .replace(/^(\*\.|www\.)/, "")
    .split(/[/?#:\s]/)[0]!;
  return /^([\p{L}\p{N}-]+\.)+[\p{L}\p{N}-]{2,}$/u.test(host) ? host : undefined;
}

export function isBlocked(host: string, blocked: readonly string[]): boolean {
  return blocked.some((domain) => host === domain || host.endsWith(`.${domain}`));
}
