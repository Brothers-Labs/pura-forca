import { router, type Href } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/shared/components/app-text';
import { Button } from '@/shared/components/button';
import { colors, radius, spacing } from '@/shared/theme';

export function PartnersCta({
  title,
  description,
  buttonLabel,
  href,
}: {
  title: string;
  description: string;
  buttonLabel: string;
  href: string;
}) {
  return (
    <View style={styles.band}>
      <View style={styles.copy}>
        <AppText variant="heading2" role="heading" aria-level={2}>
          {title}
        </AppText>
        <AppText color="textSecondary">{description}</AppText>
      </View>
      <Button label={buttonLabel} onPress={() => router.push(href as Href)} />
    </View>
  );
}

const styles = StyleSheet.create({
  band: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.lg,
    padding: spacing.xl,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  copy: { flex: 1, minWidth: 240, gap: spacing.xs },
});
