import { CircleAlert, PackageOpen, WifiOff } from 'lucide-react-native';
import type { ComponentType, PropsWithChildren, ReactNode } from 'react';
import {
  StyleSheet,
  View,
  type DimensionValue,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { AppError, getErrorMessage } from '@/core/errors/app-error';
import { colors, radius, spacing } from '@/shared/theme';

import { AppText } from './app-text';
import { Button, type IconComponentProps } from './button';

const LOADING_LABEL = 'Carregando…';
/** Varied widths make placeholder text read as text instead of a striped block. */
const TEXT_LINE_WIDTHS: readonly DimensionValue[] = ['100%', '94%', '86%', '97%', '78%'];

/** Static placeholder block: no shimmer animation, consistent with the no-flashy-effects rule. */
export function Skeleton({
  width = '100%',
  height,
  style,
}: {
  width?: DimensionValue;
  height: DimensionValue;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View
      style={[styles.skeleton, { width, height }, style]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    />
  );
}

/**
 * Wraps the placeholders of one loading region, announced once to assistive technology. Every
 * screen shows the shape of the content it is loading instead of a spinner.
 */
export function SkeletonGroup({
  label = LOADING_LABEL,
  style,
  testID = 'loading-skeleton',
  children,
}: PropsWithChildren<{ label?: string; style?: StyleProp<ViewStyle>; testID?: string }>) {
  return (
    <View
      style={[styles.group, style]}
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      aria-busy
      testID={testID}
    >
      {children}
    </View>
  );
}

export function TextSkeleton({ lines = 3 }: { lines?: number }) {
  return (
    <View style={styles.text}>
      {Array.from({ length: lines }, (_, index) => (
        <Skeleton
          key={index}
          height={14}
          width={
            index === lines - 1 && lines > 1
              ? '60%'
              : TEXT_LINE_WIDTHS[index % TEXT_LINE_WIDTHS.length]
          }
        />
      ))}
    </View>
  );
}

/** Text content such as institutional pages and details: a heading and paragraphs. */
export function PageSkeleton({ label, paragraphs = 3 }: { label?: string; paragraphs?: number }) {
  return (
    <SkeletonGroup label={label}>
      <Skeleton height={28} width="45%" />
      {Array.from({ length: paragraphs }, (_, index) => (
        <TextSkeleton key={index} lines={4} />
      ))}
    </SkeletonGroup>
  );
}

/** Stacked cards, such as orders, addresses, questions or options. */
export function ListSkeleton({ label, rows = 3 }: { label?: string; rows?: number }) {
  return (
    <SkeletonGroup label={label}>
      {Array.from({ length: rows }, (_, index) => (
        <View key={index} style={styles.card}>
          <Skeleton height={18} width="40%" />
          <TextSkeleton lines={2} />
        </View>
      ))}
    </SkeletonGroup>
  );
}

/** Admin data tables: a header and rows with the given number of columns. */
export function TableSkeleton({
  label,
  rows = 6,
  columns = 4,
}: {
  label?: string;
  rows?: number;
  columns?: number;
}) {
  const renderRow = (height: number, key: string, isHeader: boolean) => (
    <View key={key} style={[styles.tableRow, isHeader && styles.tableHeader]}>
      {Array.from({ length: columns }, (_, column) => (
        <Skeleton key={column} height={height} style={styles.tableCell} />
      ))}
    </View>
  );
  return (
    <SkeletonGroup label={label} style={styles.card}>
      {renderRow(12, 'header', true)}
      {Array.from({ length: rows }, (_, row) => renderRow(16, `row-${row}`, false))}
    </SkeletonGroup>
  );
}

/** Indicator tiles of dashboards and reports. */
export function MetricsSkeleton({ label, count = 4 }: { label?: string; count?: number }) {
  return (
    <SkeletonGroup label={label} style={styles.metrics}>
      {Array.from({ length: count }, (_, index) => (
        <View key={index} style={[styles.card, styles.metric]}>
          <Skeleton height={12} width="60%" />
          <Skeleton height={28} width="45%" />
        </View>
      ))}
    </SkeletonGroup>
  );
}

/** Forms being filled from loaded data: label and field pairs. */
export function FormSkeleton({ label, fields = 4 }: { label?: string; fields?: number }) {
  return (
    <SkeletonGroup label={label} style={styles.card}>
      {Array.from({ length: fields }, (_, index) => (
        <View key={index} style={styles.field}>
          <Skeleton height={12} width="30%" />
          <Skeleton height={44} />
        </View>
      ))}
      <Skeleton height={44} width={160} />
    </SkeletonGroup>
  );
}

interface MessageStateProps {
  readonly title: string;
  readonly description?: string | null;
  readonly icon?: ComponentType<IconComponentProps>;
  readonly action?: ReactNode;
}

function MessageState({ title, description, icon: Icon = PackageOpen, action }: MessageStateProps) {
  return (
    <View style={styles.centered}>
      <Icon size={36} color={colors.textMuted} strokeWidth={1.4} />
      {/* Level 2: without it the web renders an <h1>, competing with the page's own title. */}
      <AppText variant="heading3" align="center" role="heading" aria-level={2}>
        {title}
      </AppText>
      {description ? (
        <AppText variant="body" color="textSecondary" align="center" style={styles.description}>
          {description}
        </AppText>
      ) : null}
      {action}
    </View>
  );
}

export function EmptyState(props: MessageStateProps) {
  return <MessageState {...props} />;
}

export function ErrorState({
  error,
  onRetry,
  title,
}: {
  error: unknown;
  onRetry?: () => void;
  title?: string;
}) {
  const isOffline =
    error instanceof AppError && ['NETWORK_UNAVAILABLE', 'TIMEOUT'].includes(error.code);
  return (
    <View role="alert">
      <MessageState
        icon={isOffline ? WifiOff : CircleAlert}
        title={title ?? (isOffline ? 'Sem conexão' : 'Não foi possível carregar')}
        description={getErrorMessage(error)}
        action={
          onRetry ? <Button label="Tentar novamente" variant="secondary" onPress={onRetry} /> : null
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  centered: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    paddingVertical: spacing.xxxl,
    paddingHorizontal: spacing.lg,
  },
  description: { maxWidth: 480 },
  skeleton: { backgroundColor: colors.surface, borderRadius: radius.md },
  group: { gap: spacing.lg },
  text: { gap: spacing.sm },
  card: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.xl,
    gap: spacing.md,
  },
  tableRow: { flexDirection: 'row', gap: spacing.lg, paddingVertical: spacing.xs },
  tableHeader: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingBottom: spacing.md,
  },
  tableCell: { flex: 1 },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  metric: { flexGrow: 1, flexBasis: 200, gap: spacing.sm },
  field: { gap: spacing.xs },
});
