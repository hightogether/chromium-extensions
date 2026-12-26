/**
 * Lower case, without accents, with straight apostrophes and single spaces:
 * "  Señor  Café" -> "senor cafe". NFD and not NFKD, which would turn "Sony™" into "SonyTM".
 */
function simplify(text: string): string {
  return text.normalize("NFD").replace(/\p{M}/gu, "").replace(/’/g, "'").toLowerCase().replace(/\s+/g, " ").trim();
}

/** One brand per line or separated by commas, without repeats. */
export function parseBrands(text: string): string[] {
  const brands = new Map<string, string>();
  for (const line of text.split(/[\n,]/)) {
    const brand = line.replace(/\s+/g, " ").trim();
    const key = simplify(brand);
    if (key && !brands.has(key)) brands.set(key, brand);
  }
  return [...brands.values()];
}

/**
 * Amazon has no field with the brand, but titles start with it. A brand in the middle does not
 * count: "Case for Sony WH-1000XM5" is not a Sony product.
 */
export function startsWithBrand(title: string, brands: readonly string[]): boolean {
  const text = simplify(title);
  return brands.some((name) => {
    const brand = simplify(name);
    return brand !== "" && text.startsWith(brand) && !/^[\p{L}\p{N}]/u.test(text.slice(brand.length));
  });
}
