/**
 * Typed schema.org vocabulary used by the storefront. Only the properties the store can state
 * truthfully are modelled: structured data that misrepresents the page violates Google's policy.
 */

export const SCHEMA_CONTEXT = 'https://schema.org';

export interface OrganizationSchema {
  readonly '@type': 'Organization';
  readonly name: string;
  readonly url: string;
  readonly logo?: string;
  readonly slogan?: string;
  readonly sameAs?: readonly string[];
}

/**
 * Feeds the site name shown in results. No SearchAction: Google retired the sitelinks search box
 * and the search page is noindex.
 */
export interface WebSiteSchema {
  readonly '@type': 'WebSite';
  readonly name: string;
  readonly url: string;
  readonly inLanguage: 'pt-BR';
}

export interface ListItemSchema {
  readonly '@type': 'ListItem';
  readonly position: number;
  readonly name: string;
  /** Omitted for the current page, as Google allows for the last breadcrumb. */
  readonly item?: string;
}

export interface BreadcrumbListSchema {
  readonly '@type': 'BreadcrumbList';
  readonly itemListElement: readonly ListItemSchema[];
}

export type ItemAvailability =
  'https://schema.org/InStock' | 'https://schema.org/OutOfStock' | 'https://schema.org/PreOrder';

export interface OfferSchema {
  readonly '@type': 'Offer';
  readonly url: string;
  readonly priceCurrency: 'BRL';
  /** Decimal string with two places, e.g. "99.90". */
  readonly price: string;
  readonly availability: ItemAvailability;
  readonly itemCondition: 'https://schema.org/NewCondition';
  readonly seller: { readonly '@type': 'Organization'; readonly name: string };
}

export interface ProductSchema {
  readonly '@type': 'Product';
  readonly name: string;
  readonly sku: string;
  readonly description: string;
  readonly url: string;
  readonly image?: readonly string[];
  readonly category: string;
  readonly brand: { readonly '@type': 'Brand'; readonly name: string };
  readonly offers: OfferSchema;
}

export type StructuredDataNode =
  OrganizationSchema | WebSiteSchema | BreadcrumbListSchema | ProductSchema;

export type StructuredData = StructuredDataNode & { readonly '@context': typeof SCHEMA_CONTEXT };

export function withSchemaContext(node: StructuredDataNode): StructuredData {
  return { '@context': SCHEMA_CONTEXT, ...node };
}

/** Serializes for a <script> tag: "<" is escaped so content cannot close the element. */
export function serializeStructuredData(data: StructuredData): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

export interface BreadcrumbEntry {
  readonly label: string;
  /** Absolute URL; null for the current page. */
  readonly url: string | null;
}

/**
 * Google requires `item` on every level but the last, so intermediate levels without their own
 * page (e.g. "Marcas") are left out and positions renumbered.
 */
export function buildBreadcrumbList(entries: readonly BreadcrumbEntry[]): BreadcrumbListSchema {
  const listed = entries.filter((entry, index) => entry.url || index === entries.length - 1);
  return {
    '@type': 'BreadcrumbList',
    itemListElement: listed.map((entry, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: entry.label,
      ...(entry.url ? { item: entry.url } : {}),
    })),
  };
}

export function buildWebSite(input: { name: string; siteUrl: string }): WebSiteSchema {
  return {
    '@type': 'WebSite',
    name: input.name,
    url: input.siteUrl,
    inLanguage: 'pt-BR',
  };
}

export function buildOrganization(input: {
  name: string;
  siteUrl: string;
  logoUrl: string;
  slogan: string | null;
  sameAs: readonly string[];
}): OrganizationSchema {
  return {
    '@type': 'Organization',
    name: input.name,
    url: input.siteUrl,
    logo: input.logoUrl,
    ...(input.slogan ? { slogan: input.slogan } : {}),
    ...(input.sameAs.length > 0 ? { sameAs: input.sameAs } : {}),
  };
}
