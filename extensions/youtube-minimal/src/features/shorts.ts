/** Opens /shorts/ID in the normal player. */
export function redirectShorts(): void {
  const id = /^\/shorts\/([\w-]+)/.exec(location.pathname)?.[1];
  if (id) location.replace(`/watch?v=${id}`);
}
