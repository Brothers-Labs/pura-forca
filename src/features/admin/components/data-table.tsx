import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type ViewStyle } from 'react-native';

import { AppText } from '@/shared/components/app-text';
import { colors, radius, spacing } from '@/shared/theme';

export interface DataTableColumn<TRow> {
  readonly label: string;
  readonly render: (row: TRow) => ReactNode;
  readonly width?: number;
}

const DEFAULT_COLUMN_WIDTH = 160;
/** Fits the compact ActionMenu trigger, so the row actions never fall off the visible area. */
export const ACTIONS_COLUMN_WIDTH = 130;

/** Same sizing in header and body, so cells stay aligned while the columns stretch. */
function columnSizing<TRow>(column: DataTableColumn<TRow>): ViewStyle {
  const width = column.width ?? DEFAULT_COLUMN_WIDTH;
  return { flexBasis: width, flexGrow: width, flexShrink: 0, minWidth: width };
}

/**
 * Fills the card width, with columns growing in proportion to their base width; when the
 * viewport is narrower than the base widths, the table scrolls horizontally instead.
 */
export function DataTable<TRow>({
  rows,
  columns,
  getKey,
}: {
  rows: readonly TRow[];
  columns: readonly DataTableColumn<TRow>[];
  getKey: (row: TRow) => string;
}) {
  return (
    <ScrollView horizontal style={styles.wrapper} contentContainerStyle={styles.content}>
      <View role="table" style={styles.table}>
        <View style={[styles.row, styles.header]} role="row">
          {columns.map((column) => (
            <View key={column.label} style={[styles.cell, columnSizing(column)]} role="columnheader">
              <AppText variant="label">{column.label}</AppText>
            </View>
          ))}
        </View>
        {rows.map((row) => (
          <View key={getKey(row)} style={styles.row} role="row">
            {columns.map((column) => {
              const content = column.render(row);
              return (
                <View key={column.label} style={[styles.cell, columnSizing(column)]} role="cell">
                  {typeof content === 'string' ? <AppText variant="small">{content}</AppText> : content}
                </View>
              );
            })}
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1 },
  table: { flexGrow: 1 },
  wrapper: { backgroundColor: colors.background, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border },
  row: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: colors.border, alignItems: 'center' },
  header: { backgroundColor: colors.backgroundSecondary },
  cell: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, minHeight: 48, justifyContent: 'center' },
});
