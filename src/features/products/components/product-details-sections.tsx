import { ExternalLink } from 'lucide-react-native';
import type { PropsWithChildren } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import type { FaqItem } from '@/features/store/models/store-settings.schema';
import { AppText } from '@/shared/components/app-text';
import { Surface } from '@/shared/components/surface';
import { colors, spacing } from '@/shared/theme';
import { formatDate } from '@/shared/utils/date';

import type { Product } from '../models/product.schema';
import type { Review } from '../models/review.schema';
import { getFormatLabel } from '../utils/product-query';

const PENDING_LABEL_TEXT = 'Informação conforme rótulo oficial será publicada em breve.';

function Section({ title, children }: PropsWithChildren<{ title: string }>) {
  return <Surface title={title}>{children}</Surface>;
}

function TableRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.tableRow}>
      <AppText variant="small" color="textSecondary" style={styles.tableLabel}>
        {label}
      </AppText>
      <AppText variant="small" style={styles.tableValue}>
        {value}
      </AppText>
    </View>
  );
}

function LabelText({ value }: { value: string | null }) {
  return (
    <AppText color={value ? 'textPrimary' : 'textSecondary'}>{value ?? PENDING_LABEL_TEXT}</AppText>
  );
}

/**
 * Shows provenance only when documented. No seals or certifications are rendered unless
 * the data says the information was verified.
 */
export function AuthenticityPanel({ product }: { product: Product }) {
  const { authenticity } = product;
  return (
    <Section title="Procedência">
      <TableRow label="Fabricante" value={product.manufacturerName} />
      {authenticity.verified ? (
        <>
          {authenticity.originDescription ? (
            <TableRow label="Origem" value={authenticity.originDescription} />
          ) : null}
          {authenticity.batchInformation ? (
            <TableRow label="Lote" value={authenticity.batchInformation} />
          ) : null}
          {authenticity.manufacturerUrl ? (
            <Pressable
              accessibilityRole="link"
              onPress={() => void Linking.openURL(authenticity.manufacturerUrl ?? '')}
              style={styles.link}
            >
              <AppText variant="small" style={styles.underline}>
                Site oficial do fabricante
              </AppText>
              <ExternalLink size={14} color={colors.textPrimary} />
            </Pressable>
          ) : null}
        </>
      ) : (
        <AppText variant="small" color="textSecondary">
          A documentação de procedência deste produto ainda não foi publicada.
        </AppText>
      )}
    </Section>
  );
}

export function ProductDetailsSections({
  product,
  faq,
  reviews,
}: {
  product: Product;
  faq: readonly FaqItem[];
  reviews: readonly Review[];
}) {
  const { specifications, nutritionFacts, labelContent } = product;
  return (
    <View style={styles.container}>
      <Section title="Descrição">
        <AppText>{product.description}</AppText>
      </Section>
      <Section title="Características">
        <TableRow label="Marca" value={product.brandName} />
        <TableRow label="Categoria" value={product.categoryName} />
        <TableRow label="Conteúdo" value={specifications.netWeight} />
        <TableRow label="Formato" value={getFormatLabel(specifications.format)} />
        {specifications.flavor ? <TableRow label="Sabor" value={specifications.flavor} /> : null}
        {specifications.servings ? (
          <TableRow label="Porções" value={String(specifications.servings)} />
        ) : null}
      </Section>
      <Section title="Informações nutricionais">
        {nutritionFacts ? (
          <>
            <AppText variant="small" color="textSecondary">
              Porção de {nutritionFacts.servingSize} · {nutritionFacts.servingsPerContainer} porções
              por embalagem
            </AppText>
            {nutritionFacts.items.map((item) => (
              <TableRow
                key={item.name}
                label={item.name}
                value={`${item.amount}${item.dailyValuePercentage !== null ? ` · ${item.dailyValuePercentage}% VD` : ''}`}
              />
            ))}
            <AppText variant="caption" color="textSecondary">
              {nutritionFacts.source}
            </AppText>
          </>
        ) : (
          <LabelText value={null} />
        )}
      </Section>
      <Section title="Ingredientes">
        <LabelText value={labelContent.ingredients} />
      </Section>
      <Section title="Modo de uso">
        <LabelText value={labelContent.usage} />
      </Section>
      <Section title="Advertências">
        <LabelText value={labelContent.warnings} />
      </Section>
      <AuthenticityPanel product={product} />
      {reviews.length > 0 ? (
        <Section title="Avaliações">
          {reviews.map((review) => (
            <View key={review.id} style={styles.review}>
              <AppText variant="bodyStrong">
                {review.title} · {review.rating}/5
              </AppText>
              <AppText variant="small">{review.comment}</AppText>
              <AppText variant="caption" color="textSecondary">
                {review.authorName} · {formatDate(review.createdAt)}
                {review.isDemonstration ? ' · avaliação demonstrativa' : ''}
              </AppText>
            </View>
          ))}
        </Section>
      ) : null}
      {faq.length > 0 ? (
        <Section title="Perguntas frequentes">
          {faq.map((item) => (
            <View key={item.id} style={styles.review}>
              <AppText variant="bodyStrong">{item.question}</AppText>
              <AppText variant="small" color="textSecondary">
                {item.answer}
              </AppText>
            </View>
          ))}
        </Section>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.lg },
  tableRow: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingVertical: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tableLabel: { width: 160 },
  tableValue: { flex: 1 },
  link: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, minHeight: 44 },
  underline: { textDecorationLine: 'underline' },
  review: { gap: spacing.xxs, paddingVertical: spacing.xs },
});
