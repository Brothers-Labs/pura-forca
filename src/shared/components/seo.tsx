import Head from 'expo-router/head';

import { env } from '@/core/config/env';

export interface SeoProps {
  readonly title: string;
  readonly description: string;
  /** Path relative to the site root, e.g. "/produto/creatina". */
  readonly path: string;
  readonly imageUrl?: string | null;
  readonly type?: 'website' | 'product';
  readonly noIndex?: boolean;
}

export function buildCanonicalUrl(path: string): string {
  return `${env.siteUrl.replace(/\/+$/, '')}${path.startsWith('/') ? path : `/${path}`}`;
}

/** Title, description, canonical and Open Graph tags for indexable pages. */
export function Seo({
  title,
  description,
  path,
  imageUrl,
  type = 'website',
  noIndex = false,
}: SeoProps) {
  const canonicalUrl = buildCanonicalUrl(path);
  return (
    <Head>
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
      {noIndex ? <meta name="robots" content="noindex, nofollow" /> : null}
    </Head>
  );
}

/** Serializes structured data safely: "<" is escaped so content cannot close the script tag. */
export function JsonLd({ data }: { data: Readonly<Record<string, unknown>> }) {
  const json = JSON.stringify(data).replace(/</g, '\\u003c');
  return (
    <Head>
      <script type="application/ld+json">{json}</script>
    </Head>
  );
}
