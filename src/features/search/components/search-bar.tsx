import { router, useLocalSearchParams } from 'expo-router';
import { Search } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { IconButton } from '@/shared/components/icon-button';
import { colors, fontFamilies, layout, radius, spacing } from '@/shared/theme';

const MAX_QUERY_LENGTH = 120;

export function SearchBar() {
  const params = useLocalSearchParams<{ q?: string }>();
  const urlQuery = typeof params.q === 'string' ? params.q : '';
  const [query, setQuery] = useState(urlQuery);
  const [syncedUrlQuery, setSyncedUrlQuery] = useState(urlQuery);

  // Keeps the input in sync when navigation changes ?q= (derived state, no effect needed).
  if (urlQuery !== syncedUrlQuery) {
    setSyncedUrlQuery(urlQuery);
    setQuery(urlQuery);
  }

  const submit = () => {
    const trimmed = query.trim().slice(0, MAX_QUERY_LENGTH);
    if (!trimmed) return;
    router.push({ pathname: '/busca', params: { q: trimmed } });
  };

  return (
    <View style={styles.container} accessibilityRole="search">
      <TextInput
        value={query}
        onChangeText={setQuery}
        onSubmitEditing={submit}
        placeholder="O que você procura?"
        placeholderTextColor={colors.textMuted}
        accessibilityLabel="Buscar produtos"
        returnKeyType="search"
        maxLength={MAX_QUERY_LENGTH}
        style={styles.input}
        testID="search-input"
      />
      <IconButton
        icon={Search}
        accessibilityLabel="Buscar"
        onPress={submit}
        testID="search-submit"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    paddingLeft: spacing.lg,
    minHeight: layout.minTouchTarget,
    flex: 1,
  },
  input: {
    flex: 1,
    minHeight: layout.minTouchTarget,
    fontFamily: fontFamilies.regular,
    fontSize: 15,
    color: colors.textPrimary,
  },
});
