import { z } from 'zod';

import { assignErrorsToFields, validateDraft } from './form-validation';

const schema = z.object({
  name: z.string().min(1),
  code: z.string().min(3).max(5),
  slug: z.string().regex(/^[a-z]+$/, 'Use apenas letras minúsculas.'),
  website: z.url().nullable(),
  position: z.number().int().min(0),
  tags: z.array(z.string()).min(1),
  kind: z.enum(['a', 'b']),
  seo: z.object({ title: z.string().min(1) }),
});

const validDraft = {
  name: 'Marca',
  code: 'ABC',
  slug: 'marca',
  website: null,
  position: 0,
  tags: ['x'],
  kind: 'a',
  seo: { title: 'Marca' },
};

describe('form validation', () => {
  it('returns no errors for a valid draft', () => {
    expect(validateDraft(schema, validDraft)).toEqual({});
  });

  it('collects every invalid field with Brazilian Portuguese messages', () => {
    const errors = validateDraft(schema, {
      ...validDraft,
      name: '',
      code: 'ABCDEFG',
      website: 'site',
      position: -1,
      tags: [],
      kind: 'c',
      seo: { title: '' },
    });
    expect(errors).toEqual({
      name: 'Preencha este campo.',
      code: 'Use no máximo 5 caracteres.',
      website: 'Informe um endereço completo, começando com https://.',
      position: 'Informe um valor a partir de 0.',
      tags: 'Selecione pelo menos uma opção.',
      kind: 'Escolha uma das opções.',
      'seo.title': 'Preencha este campo.',
    });
  });

  it('keeps the messages written in the schema', () => {
    expect(validateDraft(schema, { ...validDraft, slug: 'Marca 1' })).toEqual({
      slug: 'Use apenas letras minúsculas.',
    });
  });

  it('tells a missing value from a value of the wrong type', () => {
    expect(validateDraft(schema, { ...validDraft, position: undefined }).position).toBe(
      'Preencha este campo.',
    );
    expect(validateDraft(schema, { ...validDraft, position: Number.NaN }).position).toBe(
      'Valor inválido.',
    );
    expect(validateDraft(schema, { ...validDraft, code: 'AB' }).code).toBe(
      'Use pelo menos 3 caracteres.',
    );
  });

  it('assigns nested errors to the field that edits them and keeps the rest apart', () => {
    const { byField, unassigned } = assignErrorsToFields(
      {
        'images.0.url': 'Formato inválido.',
        'seo.title': 'Preencha este campo.',
        id: 'Preencha este campo.',
      },
      ['images', 'seo.title', 'seo.description'],
    );
    expect(byField).toEqual({ images: 'Formato inválido.', 'seo.title': 'Preencha este campo.' });
    expect(unassigned).toEqual(['Preencha este campo.']);
  });
});
