import { CircleAlert, PackageOpen, WifiOff } from 'lucide-react-native';
import type { ComponentType, ReactNode } from 'react';
import {
  ActivityIndicator,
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

export function LoadingIndicator({ label = 'Carregando…' }: { label?: string }) {
  return (
    <View style={styles.centered} accessibilityRole="progressbar" accessibilityLabel={label}>
      <ActivityIndicator color={colors.textPrimary} />
      <AppText variant="small" color="textSecondary">
        {label}
      </AppText>
    </View>
  );
}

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
});
