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

/** Links write "españa.es" as "xn--espaa-rta.es", so both forms are compared as the second one. */
function toAscii(host: string): string {
  if (/^[a-z\d.-]*$/.test(host)) return host;
  try {
    return new URL(`https://${host}`).hostname;
  } catch {
    return host;
  }
}

export function isBlocked(host: string, blocked: readonly string[]): boolean {
  const name = toAscii(host);
  return blocked.map(toAscii).some((domain) => name === domain || name.endsWith(`.${domain}`));
}
