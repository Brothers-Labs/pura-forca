import { toInstitutionalPage } from '@/infrastructure/supabase/mappers/content.mapper';

import institutionalPages from '../src/mocks/data/institutional-pages.json';

import {
  buildInstitutionalPagesSeed,
  toInstitutionalMarkdown,
  type SourceInstitutionalPage,
} from './institutional-seed';

const page: SourceInstitutionalPage = {
  slug: 'politica-de-entrega',
  title: 'Política de entrega',
  summary: "Como entregamos o seu pedido d'ouro.",
  sections: [
    { heading: null, paragraphs: ['Abertura.'] },
    { heading: '1. Prazo', paragraphs: ['Dias úteis.', 'Contados do pagamento.'] },
  ],
  requiresLegalReview: false,
  updatedAt: '2026-12-16T12:00:00Z',
};

describe('toInstitutionalMarkdown', () => {
  it('writes headings and paragraphs separated by blank lines', () => {
    expect(toInstitutionalMarkdown(page)).toBe(
      'Abertura.\n\n## 1. Prazo\n\nDias úteis.\n\nContados do pagamento.',
    );
  });

  it('rejects text that would break the format', () => {
    const withBreak = { ...page, sections: [{ heading: null, paragraphs: ['Um\nDois'] }] };
    expect(() => toInstitutionalMarkdown(withBreak)).toThrow('single line');
    const withHeading = { ...page, sections: [{ heading: null, paragraphs: ['## Falso'] }] };
    expect(() => toInstitutionalMarkdown(withHeading)).toThrow('cannot start with');
  });

  it('round-trips every page through the Supabase mapper', () => {
    for (const source of institutionalPages as SourceInstitutionalPage[]) {
      const row = {
        id: source.slug,
        slug: source.slug,
        title: source.title,
        content: toInstitutionalMarkdown(source),
        content_format: 'markdown',
        seo_title: null,
        seo_description: source.summary,
        active: true,
        published_at: source.updatedAt,
        created_at: source.updatedAt,
        updated_at: source.updatedAt,
      };
      expect(toInstitutionalPage(row).sections).toEqual(source.sections);
    }
  });
});

describe('buildInstitutionalPagesSeed', () => {
  it('upserts the pages by slug, escaping quotes', () => {
    const sql = buildInstitutionalPagesSeed([page]);
    expect(sql).toContain("'Como entregamos o seu pedido d''ouro.'");
    expect(sql).toContain("'2026-12-16T12:00:00Z'::timestamptz");
    expect(sql).toContain('ON CONFLICT ("slug") DO UPDATE');
    expect(sql.startsWith('-- Institutional pages')).toBe(true);
    expect(sql.trimEnd().endsWith('COMMIT;')).toBe(true);
  });

  it('stores a page under legal review unpublished', () => {
    const sql = buildInstitutionalPagesSeed([{ ...page, requiresLegalReview: true }]);
    expect(sql).toContain("'markdown', 'Política de entrega | Pura Força'");
    expect(sql).toMatch(/true, NULL\)/);
  });

  it('refuses an empty list', () => {
    expect(() => buildInstitutionalPagesSeed([])).toThrow('No institutional pages');
  });
});
