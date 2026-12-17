import { benefitModelLabels, partnerTypeLabels } from '@/features/partners/components/partner-labels';
import { isProductOnSale } from '@/features/products/utils/product-pricing';
import { getFormatLabel } from '@/features/products/utils/product-query';
import { formatDate, nowIso } from '@/shared/utils/date';
import { formatInternationalPhone } from '@/shared/utils/document';
import { generateId } from '@/shared/utils/id';
import { formatCurrency } from '@/shared/utils/money';

import type { FieldSection, SelectOption } from '../components/entity-form';
import type { ReferenceOption } from '../models/reference-option';
import type { QuickFilter, SortValue } from '../utils/table-query';
import { getAtPath } from '../utils/object-path';
import type { AdminEntityMap, AdminResource } from '../repositories/admin.repository';

/** Products link to a top-level category; subcategories are chosen in their own field. */
const isRootCategory = (option: ReferenceOption): boolean => option.parentId === null;

const isSubcategoryOfDraftCategory = (option: ReferenceOption, draft: unknown): boolean =>
  option.parentId !== null && option.parentId === getAtPath(draft, 'categoryId');

/** Only top-level categories can be parents, and a category is never its own parent. */
const isPossibleParentCategory = (option: ReferenceOption, draft: unknown): boolean =>
  option.parentId === null && option.value !== getAtPath(draft, 'id');

const benefitModelOptions = Object.entries(benefitModelLabels).map(([value, label]) => ({ value, label }));

/** A partner's current model must be one of the models the administration authorized. */
const isAuthorizedBenefitModel = (option: SelectOption, draft: unknown): boolean => {
  const authorized = getAtPath(draft, 'allowedBenefitModels');
  return Array.isArray(authorized) && authorized.includes(option.value);
};

export interface ResourceColumn<TEntity> {
  readonly label: string;
  readonly render: (entity: TEntity) => string;
  /** Sorts formatted values (money, dates, counts) by their raw value instead of the text. */
  readonly sortValue?: (entity: TEntity) => SortValue;
}

/** How a record is switched on and off, which enables the batch Ativar/Desativar actions. */
export interface ActivationRule<TEntity> {
  readonly isActive: (entity: TEntity) => boolean;
  readonly withActive: (entity: TEntity, isActive: boolean) => TEntity;
  /** Wording of switching off; partners are suspended rather than deactivated. */
  readonly deactivation?: { readonly label: string; readonly pastParticiple: string };
}

/** Records with a top-level `active` flag. */
function activeFlagRule<TEntity extends { readonly active: boolean }>(): ActivationRule<TEntity> {
  return {
    isActive: (entity) => entity.active,
    withActive: (entity, isActive) => ({ ...entity, active: isActive }),
  };
}

export interface AdminResourceDefinition<Resource extends AdminResource> {
  readonly resource: Resource;
  readonly title: string;
  readonly singular: string;
  /** Explicit because Portuguese gender varies: "Nova marca", "Novo produto". */
  readonly createLabel: string;
  readonly columns: readonly ResourceColumn<AdminEntityMap[Resource]>[];
  readonly quickFilters?: readonly QuickFilter<AdminEntityMap[Resource]>[];
  readonly activation?: ActivationRule<AdminEntityMap[Resource]>;
  readonly sections: readonly FieldSection[];
  readonly createEmpty: () => AdminEntityMap[Resource];
}

const seoFields = (prefix = 'seo') =>
  [
    { kind: 'text', path: `${prefix}.title`, label: 'Título SEO' },
    { kind: 'multiline', path: `${prefix}.description`, label: 'Descrição SEO' },
  ] as const;

const yesNo = (value: boolean) => (value ? 'Sim' : 'Não');

const productFormatOptions = (['powder', 'capsule', 'tablet', 'liquid', 'bar', 'gummy', 'accessory'] as const).map(
  (value) => ({ value, label: getFormatLabel(value) }),
);

const products: AdminResourceDefinition<'products'> = {
  resource: 'products',
  title: 'Produtos',
  singular: 'produto',
  createLabel: 'Novo produto',
  activation: {
    isActive: (product) => product.flags.active,
    withActive: (product, isActive) => ({ ...product, flags: { ...product.flags, active: isActive } }),
  },
  columns: [
    { label: 'Produto', render: (product) => product.name },
    { label: 'SKU', render: (product) => product.sku },
    { label: 'Preço', render: (product) => formatCurrency(product.pricing.priceInCents), sortValue: (product) => product.pricing.priceInCents },
    { label: 'Estoque', render: (product) => String(product.inventory.availableQuantity), sortValue: (product) => product.inventory.availableQuantity },
    { label: 'Ativo', render: (product) => yesNo(product.flags.active) },
  ],
  quickFilters: [
    { key: 'ativos', label: 'Ativos', matches: (product) => product.flags.active },
    { key: 'inativos', label: 'Inativos', matches: (product) => !product.flags.active },
    // Same rule as the dashboard metric, so the counts match.
    { key: 'estoque-baixo', label: 'Estoque baixo ou esgotado', matches: (product) => product.inventory.status !== 'in_stock' },
    { key: 'em-oferta', label: 'Em oferta', matches: isProductOnSale },
  ],
  sections: [
    {
      title: 'Identificação',
      fields: [
        { kind: 'text', path: 'name', label: 'Nome' },
        { kind: 'text', path: 'sku', label: 'SKU' },
        { kind: 'text', path: 'slug', label: 'Slug' },
        {
          kind: 'reference',
          path: 'categoryId',
          label: 'Categoria',
          resource: 'categories',
          filterOptions: isRootCategory,
          clearsPaths: ['subcategoryId'],
        },
        {
          kind: 'reference',
          path: 'subcategoryId',
          label: 'Subcategoria',
          resource: 'categories',
          isOptional: true,
          filterOptions: isSubcategoryOfDraftCategory,
        },
        { kind: 'reference', path: 'brandId', label: 'Marca', resource: 'brands' },
        { kind: 'reference', path: 'manufacturerId', label: 'Fabricante', resource: 'manufacturers' },
        { kind: 'text', path: 'shortDescription', label: 'Descrição curta' },
        { kind: 'multiline', path: 'description', label: 'Descrição' },
        { kind: 'list', path: 'tags', label: 'Tags' },
      ],
    },
    {
      title: 'Preço e estoque',
      fields: [
        { kind: 'money', path: 'pricing.priceInCents', label: 'Preço' },
        { kind: 'nullableMoney', path: 'pricing.compareAtPriceInCents', label: 'Preço anterior (promoção)' },
        { kind: 'integer', path: 'inventory.availableQuantity', label: 'Quantidade em estoque' },
        {
          kind: 'select',
          path: 'inventory.status',
          label: 'Situação do estoque',
          options: [
            { value: 'in_stock', label: 'Em estoque' },
            { value: 'low_stock', label: 'Baixo' },
            { value: 'out_of_stock', label: 'Esgotado' },
            { value: 'preorder', label: 'Pré-venda' },
          ],
        },
      ],
    },
    {
      title: 'Especificações e dimensões',
      fields: [
        { kind: 'text', path: 'specifications.netWeight', label: 'Peso líquido / conteúdo' },
        { kind: 'select', path: 'specifications.format', label: 'Formato', options: productFormatOptions },
        { kind: 'nullableText', path: 'specifications.flavor', label: 'Sabor' },
        { kind: 'nullableInteger', path: 'specifications.servings', label: 'Porções' },
        { kind: 'integer', path: 'dimensions.weightInGrams', label: 'Peso da embalagem (g)' },
        { kind: 'integer', path: 'dimensions.heightInCm', label: 'Altura (cm)' },
        { kind: 'integer', path: 'dimensions.widthInCm', label: 'Largura (cm)' },
        { kind: 'integer', path: 'dimensions.lengthInCm', label: 'Comprimento (cm)' },
      ],
    },
    {
      title: 'Rótulo oficial',
      fields: [
        { kind: 'nullableText', path: 'labelContent.ingredients', label: 'Ingredientes' },
        { kind: 'nullableText', path: 'labelContent.usage', label: 'Modo de uso' },
        { kind: 'nullableText', path: 'labelContent.warnings', label: 'Advertências' },
      ],
    },
    {
      title: 'Procedência',
      fields: [
        { kind: 'boolean', path: 'authenticity.verified', label: 'Procedência documentada' },
        { kind: 'nullableText', path: 'authenticity.manufacturerUrl', label: 'Link oficial do fabricante' },
        { kind: 'nullableText', path: 'authenticity.originDescription', label: 'Origem' },
        { kind: 'nullableText', path: 'authenticity.batchInformation', label: 'Informações de lote' },
      ],
    },
    {
      title: 'Vitrines e status',
      fields: [
        { kind: 'boolean', path: 'flags.active', label: 'Ativo' },
        { kind: 'boolean', path: 'flags.featured', label: 'Destaque' },
        { kind: 'boolean', path: 'flags.newRelease', label: 'Lançamento' },
        { kind: 'boolean', path: 'flags.bestSeller', label: 'Mais vendido' },
      ],
    },
    { title: 'SEO', fields: seoFields() },
  ],
  createEmpty: () => {
    const timestamp = nowIso();
    return {
      id: generateId('prd'),
      sku: '',
      slug: '',
      name: '',
      shortDescription: '',
      description: '',
      brandId: '',
      manufacturerId: '',
      categoryId: '',
      subcategoryId: null,
      pricing: { currency: 'BRL', priceInCents: 0, compareAtPriceInCents: null },
      inventory: { availableQuantity: 0, status: 'out_of_stock' },
      images: [],
      dimensions: { weightInGrams: 100, heightInCm: 10, widthInCm: 10, lengthInCm: 10 },
      specifications: { netWeight: '', format: 'powder', flavor: null, servings: null },
      nutritionFacts: null,
      labelContent: { ingredients: null, usage: null, warnings: null },
      authenticity: { verified: false, manufacturerUrl: null, originDescription: null, batchInformation: null },
      flags: { featured: false, newRelease: false, bestSeller: false, active: false },
      salesCount: 0,
      tags: [],
      seo: { title: '', description: '' },
      createdAt: timestamp,
      updatedAt: timestamp,
    };
  },
};

const categories: AdminResourceDefinition<'categories'> = {
  resource: 'categories',
  title: 'Categorias',
  singular: 'categoria',
  createLabel: 'Nova categoria',
  activation: activeFlagRule(),
  columns: [
    { label: 'Nome', render: (category) => category.name },
    { label: 'Slug', render: (category) => category.slug },
    { label: 'No menu', render: (category) => yesNo(category.showInMenu) },
    { label: 'Ordem', render: (category) => String(category.position) },
  ],
  sections: [
    {
      title: 'Categoria',
      fields: [
        { kind: 'text', path: 'name', label: 'Nome' },
        { kind: 'text', path: 'slug', label: 'Slug' },
        {
          kind: 'reference',
          path: 'parentId',
          label: 'Categoria pai (preencha para criar uma subcategoria)',
          resource: 'categories',
          isOptional: true,
          filterOptions: isPossibleParentCategory,
        },
        { kind: 'nullableText', path: 'description', label: 'Descrição' },
        { kind: 'integer', path: 'position', label: 'Ordem' },
        { kind: 'boolean', path: 'showInMenu', label: 'Exibir no menu' },
        { kind: 'boolean', path: 'active', label: 'Ativa' },
      ],
    },
    { title: 'SEO', fields: seoFields() },
  ],
  createEmpty: () => ({
    id: generateId('cat'),
    slug: '',
    name: '',
    description: null,
    parentId: null,
    position: 99,
    showInMenu: false,
    active: true,
    seo: { title: '', description: '' },
  }),
};

const brands: AdminResourceDefinition<'brands'> = {
  resource: 'brands',
  title: 'Marcas',
  singular: 'marca',
  createLabel: 'Nova marca',
  activation: activeFlagRule(),
  columns: [
    { label: 'Nome', render: (brand) => brand.name },
    { label: 'Slug', render: (brand) => brand.slug },
    { label: 'Destaque', render: (brand) => yesNo(brand.featured) },
  ],
  sections: [
    {
      title: 'Marca',
      fields: [
        { kind: 'text', path: 'name', label: 'Nome' },
        { kind: 'text', path: 'slug', label: 'Slug' },
        { kind: 'reference', path: 'manufacturerId', label: 'Fabricante', resource: 'manufacturers' },
        { kind: 'nullableText', path: 'logoUrl', label: 'Logo (caminho ou URL autorizada)' },
        { kind: 'integer', path: 'position', label: 'Ordem' },
        { kind: 'boolean', path: 'featured', label: 'Exibir em Principais Marcas' },
        { kind: 'boolean', path: 'active', label: 'Ativa' },
      ],
    },
  ],
  createEmpty: () => ({
    id: generateId('brand'),
    slug: '',
    name: '',
    manufacturerId: '',
    logoUrl: null,
    featured: false,
    position: 99,
    active: true,
  }),
};

const manufacturers: AdminResourceDefinition<'manufacturers'> = {
  resource: 'manufacturers',
  title: 'Fabricantes',
  singular: 'fabricante',
  createLabel: 'Novo fabricante',
  activation: activeFlagRule(),
  columns: [
    { label: 'Nome', render: (manufacturer) => manufacturer.name },
    { label: 'País', render: (manufacturer) => manufacturer.country },
    { label: 'Parceria documentada', render: (manufacturer) => yesNo(manufacturer.partnershipVerified) },
  ],
  sections: [
    {
      title: 'Fabricante',
      fields: [
        { kind: 'text', path: 'name', label: 'Nome' },
        { kind: 'nullableText', path: 'website', label: 'Site oficial' },
        { kind: 'text', path: 'country', label: 'País (sigla)' },
        { kind: 'boolean', path: 'partnershipVerified', label: 'Parceria comercial documentada' },
        { kind: 'boolean', path: 'active', label: 'Ativo' },
      ],
    },
  ],
  createEmpty: () => ({
    id: generateId('manufacturer'),
    name: '',
    website: null,
    country: 'BR',
    partnershipVerified: false,
    active: true,
  }),
};

const bannerActionOptions = [
  { value: 'category', label: 'Categoria' },
  { value: 'product', label: 'Produto' },
  { value: 'brand', label: 'Marca' },
  { value: 'search', label: 'Busca' },
  { value: 'offers', label: 'Ofertas' },
  { value: 'internal', label: 'Página interna' },
];

const banners: AdminResourceDefinition<'banners'> = {
  resource: 'banners',
  title: 'Banners',
  singular: 'banner',
  createLabel: 'Novo banner',
  activation: activeFlagRule(),
  columns: [
    { label: 'Título', render: (banner) => banner.title },
    { label: 'Posição', render: (banner) => (banner.placement === 'hero' ? 'Carrossel' : 'Secundário') },
    { label: 'Ordem', render: (banner) => String(banner.position) },
    { label: 'Ativo', render: (banner) => yesNo(banner.active) },
  ],
  sections: [
    {
      title: 'Conteúdo',
      fields: [
        {
          kind: 'select',
          path: 'placement',
          label: 'Posição',
          options: [
            { value: 'hero', label: 'Carrossel principal' },
            { value: 'secondary', label: 'Banner secundário' },
          ],
        },
        { kind: 'text', path: 'title', label: 'Título' },
        { kind: 'nullableText', path: 'subtitle', label: 'Subtítulo' },
        { kind: 'text', path: 'buttonLabel', label: 'Texto do botão' },
        { kind: 'select', path: 'action.type', label: 'Destino', options: bannerActionOptions },
        { kind: 'text', path: 'action.target', label: 'Alvo do destino (slug, termo ou caminho)' },
        { kind: 'integer', path: 'position', label: 'Ordem' },
        { kind: 'boolean', path: 'active', label: 'Ativo' },
      ],
    },
    {
      title: 'Imagens',
      fields: [
        { kind: 'nullableText', path: 'desktopImage', label: 'Imagem desktop' },
        { kind: 'nullableText', path: 'mobileImage', label: 'Imagem mobile' },
        { kind: 'nullableText', path: 'productImage', label: 'Imagem do produto' },
        { kind: 'text', path: 'imageAlt', label: 'Texto alternativo' },
      ],
    },
  ],
  createEmpty: () => ({
    id: generateId('banner'),
    placement: 'hero',
    title: '',
    subtitle: null,
    desktopImage: null,
    mobileImage: null,
    productImage: null,
    imageAlt: '',
    buttonLabel: 'CONFIRA',
    action: { type: 'offers', target: 'ofertas' },
    position: 99,
    active: false,
    startsAt: null,
    endsAt: null,
  }),
};

const benefits: AdminResourceDefinition<'benefits'> = {
  resource: 'benefits',
  title: 'Benefícios',
  singular: 'benefício',
  createLabel: 'Novo benefício',
  activation: activeFlagRule(),
  columns: [
    { label: 'Título', render: (benefit) => benefit.title },
    { label: 'Descrição', render: (benefit) => benefit.description },
    { label: 'Ordem', render: (benefit) => String(benefit.position) },
  ],
  sections: [
    {
      title: 'Benefício',
      fields: [
        { kind: 'text', path: 'title', label: 'Título' },
        { kind: 'text', path: 'description', label: 'Descrição' },
        {
          kind: 'select',
          path: 'icon',
          label: 'Ícone',
          options: [
            { value: 'original', label: 'Original' },
            { value: 'delivery', label: 'Entrega' },
            { value: 'installments', label: 'Parcelamento' },
            { value: 'secure', label: 'Compra segura' },
            { value: 'support', label: 'Suporte' },
          ],
        },
        { kind: 'integer', path: 'position', label: 'Ordem' },
        { kind: 'boolean', path: 'active', label: 'Ativo' },
      ],
    },
  ],
  createEmpty: () => ({
    id: generateId('benefit'),
    icon: 'original',
    title: '',
    description: '',
    position: 99,
    active: true,
  }),
};

const couponTypeOptions = [
  { value: 'percentage', label: 'Percentual' },
  { value: 'fixed_amount', label: 'Valor fixo' },
  { value: 'free_shipping', label: 'Frete grátis' },
];

const couponOriginOptions = [
  { value: 'store', label: 'Loja' },
  { value: 'first_purchase', label: 'Primeira compra' },
  { value: 'gym', label: 'Academia' },
  { value: 'influencer', label: 'Influenciador' },
  { value: 'personal_trainer', label: 'Personal trainer' },
  { value: 'campaign', label: 'Campanha' },
];

const couponSalesChannelOptions = [
  { value: 'all', label: 'Site e WhatsApp' },
  { value: 'site', label: 'Somente site' },
  { value: 'whatsapp', label: 'Somente WhatsApp' },
];

const coupons: AdminResourceDefinition<'coupons'> = {
  resource: 'coupons',
  title: 'Cupons',
  singular: 'cupom',
  createLabel: 'Novo cupom',
  activation: activeFlagRule(),
  columns: [
    { label: 'Código', render: (coupon) => coupon.code },
    { label: 'Tipo', render: (coupon) => couponTypeOptions.find((option) => option.value === coupon.type)?.label ?? coupon.type },
    { label: 'Canal', render: (coupon) => couponSalesChannelOptions.find((option) => option.value === coupon.salesChannel)?.label ?? coupon.salesChannel },
    { label: 'Uso', render: (coupon) => `${coupon.usageCount}${coupon.usageLimit ? `/${coupon.usageLimit}` : ''}`, sortValue: (coupon) => coupon.usageCount },
    { label: 'Validade', render: (coupon) => (coupon.expiresAt ? formatDate(coupon.expiresAt) : 'Sem expiração'), sortValue: (coupon) => coupon.expiresAt },
    { label: 'Ativo', render: (coupon) => yesNo(coupon.active) },
  ],
  quickFilters: [
    { key: 'ativos', label: 'Ativos', matches: (coupon) => coupon.active },
    { key: 'inativos', label: 'Inativos', matches: (coupon) => !coupon.active },
    { key: 'expirados', label: 'Expirados', matches: (coupon) => coupon.expiresAt !== null && new Date(coupon.expiresAt) < new Date() },
  ],
  sections: [
    {
      title: 'Regra',
      fields: [
        { kind: 'text', path: 'code', label: 'Código (maiúsculas)' },
        { kind: 'text', path: 'description', label: 'Descrição' },
        { kind: 'select', path: 'type', label: 'Tipo', options: couponTypeOptions },
        { kind: 'select', path: 'origin', label: 'Origem', options: couponOriginOptions },
        { kind: 'select', path: 'salesChannel', label: 'Canal de compra', options: couponSalesChannelOptions },
        { kind: 'nullableInteger', path: 'discount.percentage', label: 'Percentual (%)' },
        { kind: 'nullableMoney', path: 'discount.fixedAmountInCents', label: 'Desconto fixo' },
        { kind: 'nullableMoney', path: 'minimumOrderInCents', label: 'Pedido mínimo' },
        { kind: 'nullableMoney', path: 'maximumDiscountInCents', label: 'Desconto máximo' },
      ],
    },
    {
      title: 'Limites e elegibilidade',
      fields: [
        { kind: 'nullableInteger', path: 'usageLimit', label: 'Limite total de usos' },
        { kind: 'nullableInteger', path: 'usageLimitPerCustomer', label: 'Limite por cliente' },
        { kind: 'boolean', path: 'firstPurchaseOnly', label: 'Somente primeira compra' },
        { kind: 'boolean', path: 'combinableWithPromotions', label: 'Vale para produtos em promoção' },
        { kind: 'referenceList', path: 'eligibleCategoryIds', label: 'Categorias elegíveis', resource: 'categories' },
        { kind: 'referenceList', path: 'eligibleProductIds', label: 'Produtos elegíveis', resource: 'products' },
        { kind: 'referenceList', path: 'eligibleManufacturerIds', label: 'Fabricantes elegíveis', resource: 'manufacturers' },
        { kind: 'reference', path: 'partnerId', label: 'Parceiro vinculado', resource: 'partners', isOptional: true },
        { kind: 'nullableText', path: 'campaignName', label: 'Campanha' },
        { kind: 'nullableDate', path: 'startsAt', label: 'Início', boundary: 'start' },
        { kind: 'nullableDate', path: 'expiresAt', label: 'Expiração', boundary: 'end' },
        { kind: 'boolean', path: 'active', label: 'Ativo' },
      ],
    },
  ],
  createEmpty: () => ({
    id: generateId('coupon'),
    code: '',
    description: '',
    type: 'percentage',
    origin: 'store',
    discount: { percentage: 10, fixedAmountInCents: null },
    minimumOrderInCents: null,
    maximumDiscountInCents: null,
    usageLimit: null,
    usageCount: 0,
    usageLimitPerCustomer: 1,
    firstPurchaseOnly: false,
    partnerId: null,
    campaignName: null,
    eligibleCategoryIds: [],
    eligibleProductIds: [],
    eligibleManufacturerIds: [],
    combinableWithPromotions: false,
    stackable: false,
    salesChannel: 'all',
    active: false,
    startsAt: null,
    expiresAt: null,
  }),
};

const promotions: AdminResourceDefinition<'promotions'> = {
  resource: 'promotions',
  title: 'Promoções',
  singular: 'promoção',
  createLabel: 'Nova promoção',
  activation: activeFlagRule(),
  columns: [
    { label: 'Nome', render: (promotion) => promotion.name },
    { label: 'Produtos', render: (promotion) => String(promotion.productIds.length) },
    { label: 'Ativa', render: (promotion) => yesNo(promotion.active) },
  ],
  sections: [
    {
      title: 'Campanha',
      fields: [
        { kind: 'text', path: 'name', label: 'Nome' },
        { kind: 'multiline', path: 'description', label: 'Descrição' },
        { kind: 'referenceList', path: 'productIds', label: 'Produtos', resource: 'products' },
        { kind: 'referenceList', path: 'categoryIds', label: 'Categorias', resource: 'categories' },
        { kind: 'nullableDate', path: 'startsAt', label: 'Início', boundary: 'start' },
        { kind: 'nullableDate', path: 'endsAt', label: 'Fim', boundary: 'end' },
        { kind: 'boolean', path: 'active', label: 'Ativa' },
      ],
    },
  ],
  createEmpty: () => ({
    id: generateId('promotion'),
    name: '',
    description: '',
    productIds: [],
    categoryIds: [],
    active: false,
    startsAt: null,
    endsAt: null,
  }),
};

const partnerStatusLabels = { active: 'Ativo', pending: 'Em análise', suspended: 'Suspenso' } as const;

const partners: AdminResourceDefinition<'partners'> = {
  resource: 'partners',
  title: 'Parceiros',
  singular: 'parceiro',
  createLabel: 'Novo parceiro',
  // Pending partners become active too: activating is how the administration approves them.
  activation: {
    isActive: (partner) => partner.status === 'active',
    withActive: (partner, isActive) => ({ ...partner, status: isActive ? 'active' : 'suspended' }),
    deactivation: { label: 'Suspender', pastParticiple: 'suspenso' },
  },
  columns: [
    { label: 'Nome', render: (partner) => partner.name },
    { label: 'Tipo', render: (partner) => partnerTypeLabels[partner.type] },
    { label: 'Modalidade', render: (partner) => benefitModelLabels[partner.benefitModel] },
    { label: 'Comissão', render: (partner) => `${partner.commissionPercentage}%`, sortValue: (partner) => partner.commissionPercentage },
    { label: 'Situação', render: (partner) => partnerStatusLabels[partner.status] },
  ],
  quickFilters: [
    { key: 'ativos', label: 'Ativos', matches: (partner) => partner.status === 'active' },
    { key: 'em-analise', label: 'Em análise', matches: (partner) => partner.status === 'pending' },
    { key: 'suspensos', label: 'Suspensos', matches: (partner) => partner.status === 'suspended' },
  ],
  sections: [
    {
      title: 'Parceiro',
      fields: [
        { kind: 'text', path: 'name', label: 'Nome' },
        {
          kind: 'select',
          path: 'type',
          label: 'Tipo',
          options: Object.entries(partnerTypeLabels).map(([value, label]) => ({ value, label })),
        },
        { kind: 'text', path: 'contactEmail', label: 'E-mail' },
        { kind: 'text', path: 'city', label: 'Cidade' },
        { kind: 'text', path: 'state', label: 'UF' },
        { kind: 'text', path: 'referralSlug', label: 'Slug do link de indicação' },
        {
          kind: 'select',
          path: 'status',
          label: 'Situação',
          options: [
            { value: 'active', label: 'Ativo' },
            { value: 'pending', label: 'Em análise' },
            { value: 'suspended', label: 'Suspenso' },
          ],
        },
      ],
    },
    {
      title: 'Condições comerciais (somente administração)',
      fields: [
        {
          kind: 'select',
          path: 'benefitModel',
          label: 'Modalidade vigente',
          options: benefitModelOptions,
          filterOptions: isAuthorizedBenefitModel,
        },
        { kind: 'multiSelect', path: 'allowedBenefitModels', label: 'Modalidades autorizadas', options: benefitModelOptions },
        { kind: 'integer', path: 'commissionPercentage', label: 'Comissão (%)' },
      ],
    },
  ],
  createEmpty: () => ({
    id: generateId('partner'),
    type: 'gym',
    name: '',
    contactEmail: '',
    city: '',
    state: 'SP',
    status: 'pending',
    benefitModel: 'commission',
    allowedBenefitModels: ['commission'],
    commissionPercentage: 5,
    referralSlug: '',
    createdAt: nowIso(),
  }),
};

const whatsAppChannels: AdminResourceDefinition<'whatsAppChannels'> = {
  resource: 'whatsAppChannels',
  title: 'WhatsApp de vendas',
  singular: 'número de WhatsApp',
  createLabel: 'Novo número de WhatsApp',
  activation: activeFlagRule(),
  columns: [
    { label: 'Identificação', render: (channel) => channel.label },
    { label: 'Número', render: (channel) => formatInternationalPhone(channel.phoneNumber) },
    { label: 'Ordem', render: (channel) => String(channel.position) },
    { label: 'Ativo', render: (channel) => yesNo(channel.active) },
  ],
  sections: [
    {
      title: 'Número de WhatsApp',
      fields: [
        { kind: 'text', path: 'label', label: 'Identificação exibida ao cliente (ex.: Equipe de vendas)' },
        { kind: 'text', path: 'phoneNumber', label: 'Número com DDI e DDD (ex.: 55 47 99965-8995)' },
        { kind: 'integer', path: 'position', label: 'Ordem de exibição' },
        { kind: 'boolean', path: 'active', label: 'Ativo' },
      ],
    },
  ],
  createEmpty: () => ({
    id: generateId('whatsapp'),
    label: '',
    phoneNumber: '',
    active: false,
    position: 1,
  }),
};

export type ListedAdminResource = Exclude<AdminResource, 'homeSections'>;

export const adminResourceDefinitions: {
  readonly [Resource in ListedAdminResource]: AdminResourceDefinition<Resource>;
} = {
  products,
  categories,
  brands,
  manufacturers,
  banners,
  benefits,
  coupons,
  promotions,
  partners,
  whatsAppChannels,
};
