import { Platform } from 'react-native';

import { env } from '@/core/config/env';
import { buildSiteUrl } from '@/shared/utils/site-url';
import {
  serializeStructuredData,
  withSchemaContext,
  type StructuredDataNode,
} from '@/shared/utils/structured-data';

import { DocumentHead } from './document-head';

export interface SeoProps {
  readonly title: string;
  readonly description: string;
  /** Path relative to the site root, e.g. "/produto/creatina". */
  readonly path: string;
  /** Absolute public URL; omitted when the page has no publishable image. */
  readonly imageUrl?: string | null;
  readonly imageAlt?: string;
  readonly type?: 'website' | 'product';
  readonly noIndex?: boolean;
}

/** Title, description, canonical, Open Graph and Twitter tags. */
export function Seo({
  title,
  description,
  path,
  imageUrl,
  imageAlt,
  type = 'website',
  noIndex = false,
}: SeoProps) {
  const canonicalUrl = buildSiteUrl(path);
  return (
    <DocumentHead>
      <title>{title}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={canonicalUrl} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:type" content={type} />
      <meta property="og:locale" content="pt_BR" />
      <meta property="og:site_name" content={env.appName} />
      {imageUrl ? <meta property="og:image" content={imageUrl} /> : null}
      {imageUrl && imageAlt ? <meta property="og:image:alt" content={imageAlt} /> : null}
      <meta name="twitter:card" content={imageUrl ? 'summary_large_image' : 'summary'} />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      {imageUrl ? <meta name="twitter:image" content={imageUrl} /> : null}
      {noIndex ? <meta name="robots" content="noindex, nofollow" /> : null}
    </DocumentHead>
  );
}

/** Structured data for search engines; it has no meaning in the native apps. */
export function JsonLd({ data }: { data: StructuredDataNode }) {
  if (Platform.OS !== 'web') return null;
  return (
    <DocumentHead>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeStructuredData(withSchemaContext(data)) }}
      />
    </DocumentHead>
  );
}
