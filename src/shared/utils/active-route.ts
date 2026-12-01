/**
 * The navigation entry that owns the current path: an exact match or the longest parent
 * prefix, so "/minha-conta/pedidos/123" activates "/minha-conta/pedidos" and not "/minha-conta".
 */
export function findActiveHref(pathname: string, hrefs: readonly string[]): string | null {
  let activeHref: string | null = null;
  for (const href of hrefs) {
    const isMatch = pathname === href || pathname.startsWith(`${href}/`);
    if (isMatch && (activeHref === null || href.length > activeHref.length)) activeHref = href;
  }
  return activeHref;
}
