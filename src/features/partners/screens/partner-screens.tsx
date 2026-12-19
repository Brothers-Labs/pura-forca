import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import type { z } from 'zod';

import { getErrorMessage } from '@/core/errors/app-error';
import { StoreScreen } from '@/features/store/components/store-screen';
import { withBackendCapability } from '@/features/store/components/with-backend-capability';
import { AppText } from '@/shared/components/app-text';
import { Badge } from '@/shared/components/badge';
import { Button } from '@/shared/components/button';
import { FormTextField } from '@/shared/components/form-text-field';
import { Chip, RadioOption } from '@/shared/components/selection-controls';
import { Seo } from '@/shared/components/seo';
import {
  EmptyState,
  ErrorState,
  FormSkeleton,
  ListSkeleton,
  MetricsSkeleton,
} from '@/shared/components/state-views';
import { Surface, SummaryRow } from '@/shared/components/surface';
import { TextField } from '@/shared/components/text-field';
import { toast } from '@/shared/components/toast';
import { colors, radius, spacing } from '@/shared/theme';
import { formatDate } from '@/shared/utils/date';
import { formatPhone } from '@/shared/utils/document';
import { formatCurrency, maskCurrencyInput, parseCurrencyInputToCents } from '@/shared/utils/money';

import {
  benefitModelLabels,
  commissionStatusLabels,
  commissionStatusTones,
  partnerTypeLabels,
  transactionTypeLabels,
} from '../components/partner-labels';
import { PartnerShell } from '../components/partner-shell';
import {
  usePartnerApplication,
  usePartnerBenefitRequests,
  usePartnerCommissions,
  usePartnerCoupons,
  usePartnerDashboard,
  usePartnerProfile,
  usePartnerTransactions,
  useRequestBenefitChange,
  useRequestCreditConversion,
  useRequestWithdrawal,
} from '../hooks/use-partner';
import {
  partnerApplicationSchema,
  partnerTypeSchema,
  type BenefitModel,
  type PartnerApplication,
} from '../models/partner.schema';

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.metric}>
      <AppText variant="caption" color="textSecondary">
        {label}
      </AppText>
      <AppText variant="price">{value}</AppText>
    </View>
  );
}

function PartnerProgramPage() {
  const application = usePartnerApplication();
  const { control, handleSubmit, reset } = useForm<z.input<typeof partnerApplicationSchema>, unknown, PartnerApplication>({
    resolver: zodResolver(partnerApplicationSchema),
    defaultValues: { type: 'gym', name: '', contactName: '', email: '', phone: '', city: '', state: '', message: null },
  });
  const submit = handleSubmit((values) =>
    application.mutate(values, {
      onSuccess: () => {
        reset();
        toast.success('Solicitação enviada. Nossa equipe entrará em contato.');
      },
    }),
  );

  return (
    <StoreScreen>
      <Seo
        title="Seja um parceiro | Pura Força"
        description="Programa de parcerias para academias, personal trainers e influenciadores."
        path="/parceiros"
      />
      <AppText variant="heading1" role="heading" aria-level={1}>
        Sua academia pode fazer parte da Pura Força
      </AppText>
      <AppText color="textSecondary">
        Academias, personal trainers e influenciadores podem oferecer condições exclusivas aos alunos e seguidores. As
        regras comerciais são definidas em contrato com cada parceiro.
      </AppText>
      <Surface title="Solicitar parceria">
        <Controller
          control={control}
          name="type"
          render={({ field }) => (
            <View style={styles.chips} role="radiogroup" aria-label="Tipo de parceiro">
              {partnerTypeSchema.options.map((type) => (
                <Chip key={type} label={partnerTypeLabels[type]} isSelected={field.value === type} onToggle={() => field.onChange(type)} />
              ))}
            </View>
          )}
        />
        <View style={styles.row}>
          <FormTextField control={control} name="name" label="Nome da academia ou perfil" />
          <FormTextField control={control} name="contactName" label="Responsável" />
        </View>
        <View style={styles.row}>
          <FormTextField control={control} name="email" label="E-mail" keyboardType="email-address" autoCapitalize="none" />
          <FormTextField control={control} name="phone" label="Telefone" formatValue={formatPhone} keyboardType="phone-pad" />
        </View>
        <View style={styles.row}>
          <FormTextField control={control} name="city" label="Cidade" />
          <FormTextField control={control} name="state" label="UF" autoCapitalize="characters" maxLength={2} />
        </View>
        {application.isError ? <AppText color="danger" role="alert">{getErrorMessage(application.error)}</AppText> : null}
        <Button label="Seja um parceiro" isLoading={application.isPending} onPress={() => void submit()} />
      </Surface>
    </StoreScreen>
  );
}

function PartnerDashboardPage() {
  const { data, isPending, isError, error, refetch } = usePartnerDashboard();
  return (
    <PartnerShell title="Painel" path="/parceiros/painel">
      {isPending ? <MetricsSkeleton /> : null}
      {isError ? <ErrorState error={error} onRetry={() => void refetch()} /> : null}
      {data ? (
        <>
          <View style={styles.metrics}>
            <Metric label="Vendas atribuídas" value={formatCurrency(data.attributedSalesInCents)} />
            <Metric label="Pedidos" value={String(data.ordersCount)} />
            <Metric label="Ticket médio" value={formatCurrency(data.averageTicketInCents)} />
            <Metric
              label="Conversão"
              value={data.conversionRatePercentage === null ? 'Indisponível' : `${data.conversionRatePercentage}%`}
            />
            <Metric label="Comissões pendentes" value={formatCurrency(data.wallet.pendingInCents)} />
            <Metric label="Comissões aprovadas" value={formatCurrency(data.wallet.approvedInCents)} />
            <Metric label="Saldo disponível" value={formatCurrency(data.wallet.availableInCents)} />
            <Metric label="Crédito para compras" value={formatCurrency(data.wallet.storeCreditInCents)} />
          </View>
          <Surface title="Movimentações recentes">
            {data.recentTransactions.length === 0 ? <AppText color="textSecondary">Sem movimentações.</AppText> : null}
            {data.recentTransactions.map((transaction) => (
              <SummaryRow
                key={transaction.id}
                label={`${formatDate(transaction.createdAt)} · ${transactionTypeLabels[transaction.type]}`}
                value={formatCurrency(Math.abs(transaction.amountInCents)) + (transaction.amountInCents < 0 ? ' (débito)' : '')}
              />
            ))}
          </Surface>
          <AppText variant="caption" color="textSecondary">
            Comissões são aprovadas somente após a confirmação do pagamento e o cumprimento das regras comerciais. Dados
            pessoais dos compradores não são exibidos.
          </AppText>
        </>
      ) : null}
    </PartnerShell>
  );
}

function PartnerCouponsPage() {
  const { data, isPending, isError, error, refetch } = usePartnerCoupons();
  return (
    <PartnerShell title="Cupons" path="/parceiros/painel/cupons">
      {isPending ? <ListSkeleton /> : null}
      {isError ? <ErrorState error={error} onRetry={() => void refetch()} /> : null}
      {data?.length === 0 ? <EmptyState title="Nenhum cupom vinculado" /> : null}
      {data?.map((coupon) => (
        <Surface key={coupon.couponId}>
          <View style={styles.couponRow}>
            <View style={styles.couponInfo}>
              <View style={styles.inline}>
                <AppText variant="heading2">{coupon.code}</AppText>
                <Badge label={coupon.active ? 'Ativo' : 'Inativo'} tone={coupon.active ? 'success' : 'neutral'} />
              </View>
              <AppText color="textSecondary">{coupon.description}</AppText>
              <AppText variant="small">
                Utilizações: {coupon.usageCount}
                {coupon.usageLimit ? ` de ${coupon.usageLimit}` : ''}
                {coupon.expiresAt ? ` · válido até ${formatDate(coupon.expiresAt)}` : ' · sem data de expiração'}
              </AppText>
              <AppText variant="caption" selectable>
                Link personalizado: {coupon.referralUrl}
              </AppText>
            </View>
            <View style={styles.qr} accessibilityLabel={`QR Code do cupom ${coupon.code}`}>
              <QRCode value={coupon.referralUrl} size={120} color={colors.dark} backgroundColor={colors.background} />
            </View>
          </View>
        </Surface>
      ))}
    </PartnerShell>
  );
}

function PartnerCommissionsPage() {
  const { data, isPending, isError, error, refetch } = usePartnerCommissions();
  return (
    <PartnerShell title="Comissões" path="/parceiros/painel/comissoes">
      {isPending ? <ListSkeleton /> : null}
      {isError ? <ErrorState error={error} onRetry={() => void refetch()} /> : null}
      {data?.length === 0 ? <EmptyState title="Nenhuma comissão registrada" /> : null}
      {data?.map((commission) => (
        <Surface key={commission.id}>
          <View style={styles.inline}>
            <AppText variant="bodyStrong">Pedido {commission.orderNumber}</AppText>
            <Badge label={commissionStatusLabels[commission.status]} tone={commissionStatusTones[commission.status]} />
          </View>
          <SummaryRow label="Valor do pedido" value={formatCurrency(commission.orderTotalInCents)} />
          <SummaryRow label="Comissão" value={formatCurrency(commission.commissionInCents)} />
          <AppText variant="caption" color="textSecondary">
            Registrada em {formatDate(commission.createdAt)} · atualizada em {formatDate(commission.updatedAt)}
          </AppText>
        </Surface>
      ))}
    </PartnerShell>
  );
}

function WalletActions({ availableInCents }: { availableInCents: number }) {
  const [amount, setAmount] = useState('');
  const withdrawal = useRequestWithdrawal();
  const conversion = useRequestCreditConversion();
  const amountInCents = parseCurrencyInputToCents(amount);
  const error = withdrawal.error ?? conversion.error;
  const onSuccess = (message: string) => () => {
    setAmount('');
    toast.success(message);
  };

  return (
    <Surface title="Solicitar resgate ou crédito">
      <AppText variant="small" color="textSecondary">
        Saldo disponível: {formatCurrency(availableInCents)}. Resgates são analisados pela administração.
      </AppText>
      <TextField label="Valor" value={amount} onChangeText={setAmount} formatValue={maskCurrencyInput} keyboardType="number-pad" placeholder="R$ 0,00" />
      {error ? <AppText color="danger" role="alert">{getErrorMessage(error)}</AppText> : null}
      <View style={styles.inline}>
        <Button
          label="Solicitar resgate"
          isLoading={withdrawal.isPending}
          disabled={!amountInCents}
          onPress={() => withdrawal.mutate({ amountInCents }, { onSuccess: onSuccess('Resgate solicitado.') })}
        />
        <Button
          label="Converter em crédito"
          variant="secondary"
          isLoading={conversion.isPending}
          disabled={!amountInCents}
          onPress={() => conversion.mutate({ amountInCents }, { onSuccess: onSuccess('Saldo convertido em crédito.') })}
        />
      </View>
    </Surface>
  );
}

function PartnerStatementPage() {
  const dashboard = usePartnerDashboard();
  const transactions = usePartnerTransactions();
  return (
    <PartnerShell title="Extrato e carteira" path="/parceiros/painel/extrato">
      {dashboard.data ? <WalletActions availableInCents={dashboard.data.wallet.availableInCents} /> : null}
      {transactions.isPending ? <ListSkeleton rows={4} /> : null}
      {transactions.isError ? <ErrorState error={transactions.error} onRetry={() => void transactions.refetch()} /> : null}
      {transactions.data ? (
        <Surface title="Extrato">
          {transactions.data.map((transaction) => (
            <View key={transaction.id} style={styles.statementRow}>
              <View style={styles.couponInfo}>
                <AppText variant="small">{transaction.description}</AppText>
                <AppText variant="caption" color="textSecondary">
                  {formatDate(transaction.createdAt)} · {transactionTypeLabels[transaction.type]} ·{' '}
                  {transaction.status === 'requested' ? 'em análise' : transaction.status === 'rejected' ? 'recusado' : 'concluído'}
                </AppText>
              </View>
              <AppText variant="bodyStrong" color={transaction.amountInCents < 0 ? 'danger' : 'success'}>
                {transaction.amountInCents < 0 ? '- ' : '+ '}
                {formatCurrency(Math.abs(transaction.amountInCents))}
              </AppText>
            </View>
          ))}
        </Surface>
      ) : null}
    </PartnerShell>
  );
}

function PartnerBenefitsPage() {
  const profile = usePartnerProfile();
  const requests = usePartnerBenefitRequests();
  const change = useRequestBenefitChange();
  const [selected, setSelected] = useState<BenefitModel | null>(null);
  const [justification, setJustification] = useState('');
  const partner = profile.data;

  return (
    <PartnerShell title="Modalidade de benefício" path="/parceiros/painel/beneficios">
      {profile.isPending ? <FormSkeleton fields={2} /> : null}
      {profile.isError ? <ErrorState error={profile.error} onRetry={() => void profile.refetch()} /> : null}
      {partner ? (
        <Surface title={`Modalidade atual: ${benefitModelLabels[partner.benefitModel]}`}>
          <AppText variant="small" color="textSecondary">
            Somente modalidades autorizadas pela administração podem ser solicitadas. A alteração é analisada antes de
            entrar em vigor; percentuais não podem ser alterados pelo parceiro.
          </AppText>
          <View role="radiogroup" style={styles.options}>
            {partner.allowedBenefitModels.map((model) => (
              <RadioOption
                key={model}
                label={benefitModelLabels[model]}
                isSelected={selected === model}
                isDisabled={model === partner.benefitModel}
                onToggle={() => setSelected(model)}
              />
            ))}
          </View>
          <TextField label="Justificativa (opcional)" value={justification} onChangeText={setJustification} multiline />
          {change.isError ? <AppText color="danger" role="alert">{getErrorMessage(change.error)}</AppText> : null}
          <Button
            label="Solicitar alteração"
            disabled={!selected}
            isLoading={change.isPending}
            onPress={() =>
              change.mutate(
                { requestedModel: selected, justification: justification.trim() || null },
                {
                  onSuccess: () => {
                    setSelected(null);
                    setJustification('');
                    toast.success('Solicitação enviada para análise.');
                  },
                },
              )
            }
          />
        </Surface>
      ) : null}
      {requests.data && requests.data.length > 0 ? (
        <Surface title="Solicitações">
          {requests.data.map((request) => (
            <SummaryRow
              key={request.id}
              label={`${formatDate(request.createdAt)} · ${benefitModelLabels[request.requestedModel]}`}
              value={request.status === 'pending' ? 'Em análise' : request.status === 'approved' ? 'Aprovada' : 'Recusada'}
            />
          ))}
        </Surface>
      ) : null}
    </PartnerShell>
  );
}

export const PartnerProgramScreen = withBackendCapability('partnerProgram', PartnerProgramPage);
export const PartnerDashboardScreen = withBackendCapability('partnerProgram', PartnerDashboardPage);
export const PartnerCouponsScreen = withBackendCapability('partnerProgram', PartnerCouponsPage);
export const PartnerCommissionsScreen = withBackendCapability('partnerProgram', PartnerCommissionsPage);
export const PartnerStatementScreen = withBackendCapability('partnerProgram', PartnerStatementPage);
export const PartnerBenefitsScreen = withBackendCapability('partnerProgram', PartnerBenefitsPage);

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  metric: {
    flexGrow: 1,
    flexBasis: 200,
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.xs,
  },
  couponRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.lg, alignItems: 'center' },
  couponInfo: { flex: 1, minWidth: 220, gap: spacing.xs },
  inline: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm },
  qr: { padding: spacing.sm, backgroundColor: colors.background, borderRadius: radius.md },
  statementRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  options: { gap: spacing.sm },
});
