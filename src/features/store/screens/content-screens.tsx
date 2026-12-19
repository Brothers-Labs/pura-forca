import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { isAppErrorWithCode } from '@/core/errors/app-error';
import { AppText } from '@/shared/components/app-text';
import { Badge } from '@/shared/components/badge';
import { Breadcrumb } from '@/shared/components/navigation-elements';
import { Seo } from '@/shared/components/seo';
import {
  EmptyState,
  ErrorState,
  ListSkeleton,
  PageSkeleton,
} from '@/shared/components/state-views';
import { Surface } from '@/shared/components/surface';
import { spacing } from '@/shared/theme';
import { formatDate } from '@/shared/utils/date';
import { formatPhone } from '@/shared/utils/document';

import { StoreScreen } from '../components/store-screen';
import { useFaq, useInstitutionalPage, useStoreSettings } from '../hooks/use-store';

export function SupportScreen() {
  const settings = useStoreSettings();
  const faq = useFaq();
  const contact = settings.data?.contact;
  const contactLines = [
    contact?.email ? `E-mail: ${contact.email}` : null,
    contact?.phone ? `Telefone: ${formatPhone(contact.phone)}` : null,
    contact?.whatsapp ? `WhatsApp: ${formatPhone(contact.whatsapp)}` : null,
    contact?.businessHours ? `Horário: ${contact.businessHours}` : null,
  ].filter((line): line is string => line !== null);

  return (
    <StoreScreen>
      <Seo
        title="Atendimento | Pura Força"
        description="Fale com a Pura Força e veja as dúvidas frequentes."
        path="/atendimento"
      />
      <Breadcrumb items={[{ label: 'Início', href: '/' }, { label: 'Atendimento' }]} />
      <AppText variant="heading1" role="heading" aria-level={1}>
        Atendimento
      </AppText>
      <Surface title="Fale conosco">
        {contactLines.length > 0 ? (
          contactLines.map((line) => <AppText key={line}>{line}</AppText>)
        ) : (
          <AppText color="textSecondary">
            Os canais oficiais de atendimento serão publicados em breve.
          </AppText>
        )}
      </Surface>
      <View nativeID="duvidas" style={styles.faq}>
        <AppText variant="heading2" role="heading" aria-level={2}>
          Dúvidas frequentes
        </AppText>
        {faq.isPending ? <ListSkeleton rows={4} /> : null}
        {faq.isError ? <ErrorState error={faq.error} onRetry={() => void faq.refetch()} /> : null}
        {faq.data?.map((item) => (
          <Surface key={item.id}>
            <AppText variant="bodyStrong">{item.question}</AppText>
            <AppText color="textSecondary">{item.answer}</AppText>
          </Surface>
        ))}
      </View>
    </StoreScreen>
  );
}

export function InstitutionalScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const page = useInstitutionalPage(typeof slug === 'string' ? slug : '');

  return (
    <StoreScreen>
      {page.data ? (
        <Seo
          title={`${page.data.title} | Pura Força`}
          description={page.data.summary}
          path={`/institucional/${page.data.slug}`}
        />
      ) : null}
      {page.isPending ? <PageSkeleton /> : null}
      {page.isError ? (
        isAppErrorWithCode(page.error, 'NOT_FOUND') ? (
          <EmptyState title="Página não encontrada" />
        ) : (
          <ErrorState error={page.error} onRetry={() => void page.refetch()} />
        )
      ) : null}
      {page.data ? (
        <View style={styles.page}>
          <Breadcrumb items={[{ label: 'Início', href: '/' }, { label: page.data.title }]} />
          <AppText variant="heading1" role="heading" aria-level={1}>
            {page.data.title}
          </AppText>
          {page.data.requiresLegalReview ? (
            <Badge label="Conteúdo em revisão jurídica" tone="warning" />
          ) : null}
          {page.data.sections.map((section, index) => (
            <Surface
              key={`${section.heading ?? 'section'}-${index}`}
              title={section.heading ?? undefined}
            >
              {section.paragraphs.map((paragraph) => (
                <AppText key={paragraph}>{paragraph}</AppText>
              ))}
            </Surface>
          ))}
          <AppText variant="caption" color="textSecondary">
            Atualizado em {formatDate(page.data.updatedAt)}
          </AppText>
        </View>
      ) : null}
    </StoreScreen>
  );
}

const styles = StyleSheet.create({
  faq: { gap: spacing.md },
  page: { gap: spacing.lg, maxWidth: 860 },
});
