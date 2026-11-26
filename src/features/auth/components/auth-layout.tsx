import type { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';

import { StoreScreen } from '@/features/store/components/store-screen';
import { AppText } from '@/shared/components/app-text';
import { Seo } from '@/shared/components/seo';
import { Surface } from '@/shared/components/surface';
import { spacing } from '@/shared/theme';

export function AuthLayout({
  title,
  description,
  path,
  children,
}: PropsWithChildren<{ title: string; description?: string; path: string }>) {
  return (
    <StoreScreen>
      <Seo title={`${title} | Pura Força`} description={title} path={path} noIndex />
      <View style={styles.wrapper}>
        <Surface>
          <AppText variant="heading1" role="heading" aria-level={1}>
            {title}
          </AppText>
          {description ? <AppText color="textSecondary">{description}</AppText> : null}
          {children}
        </Surface>
      </View>
    </StoreScreen>
  );
}

const styles = StyleSheet.create({
  wrapper: { width: '100%', maxWidth: 480, alignSelf: 'center', gap: spacing.lg },
});
