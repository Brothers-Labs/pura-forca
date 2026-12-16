import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View, type ViewStyle } from 'react-native';

import { AppText } from '@/shared/components/app-text';
import { Button } from '@/shared/components/button';
import { Chip } from '@/shared/components/selection-controls';
import { TextField } from '@/shared/components/text-field';
import { useBreakpoint } from '@/shared/hooks/use-breakpoint';
import { useInteractionState } from '@/shared/hooks/use-interaction-state';
import { colors, radius, spacing } from '@/shared/theme';

import {
  filterRows,
  paginateRows,
  sortRows,
  type SortValue,
  type TableSort,
} from '../utils/table-query';

export interface DataTableColumn<TRow> {
  readonly label: string;
  readonly render: (row: TRow) => ReactNode;
  readonly width?: number;
  /**
   * Sort and search key. Text columns use their text; columns rendering components (badges) or
   * formatted values (money, dates) should provide one to sort correctly.
   */
  readonly sortValue?: (row: TRow) => SortValue;
  /** Row actions: left out of search and sorting, and shown in the card header on phones. */
  readonly isActions?: boolean;
}

const DEFAULT_COLUMN_WIDTH = 160;
/** Fits the compact ActionMenu trigger, so the row actions never fall off the visible area. */
export const ACTIONS_COLUMN_WIDTH = 130;
export const DATA_TABLE_PAGE_SIZE = 20;

export function actionsColumn<TRow>(render: (row: TRow) => ReactNode): DataTableColumn<TRow> {
  return { label: 'Ações', width: ACTIONS_COLUMN_WIDTH, isActions: true, render };
}

/** Same sizing in header and body, so cells stay aligned while the columns stretch. */
function columnSizing<TRow>(column: DataTableColumn<TRow>): ViewStyle {
  const width = column.width ?? DEFAULT_COLUMN_WIDTH;
  return { flexBasis: width, flexGrow: width, flexShrink: 0, minWidth: width };
}

function sortKeyOf<TRow>(column: DataTableColumn<TRow>): ((row: TRow) => SortValue) | null {
  if (column.isActions) return null;
  if (column.sortValue) return column.sortValue;
  return (row) => {
    const content = column.render(row);
    return typeof content === 'string' ? content : null;
  };
}

function isSortable<TRow>(column: DataTableColumn<TRow>, sample: TRow | undefined): boolean {
  if (column.isActions) return false;
  if (column.sortValue) return true;
  return sample !== undefined && typeof column.render(sample) === 'string';
}

function searchTextOf<TRow>(columns: readonly DataTableColumn<TRow>[], row: TRow): string {
  return columns
    .map((column) => sortKeyOf(column)?.(row))
    .filter((value) => value !== null && value !== undefined)
    .join(' ');
}

function renderCellContent(content: ReactNode): ReactNode {
  return typeof content === 'string' ? <AppText variant="small">{content}</AppText> : content;
}

function SortIcon({ direction }: { direction: TableSort['direction'] | null }) {
  const Icon = direction === 'ascending' ? ArrowUp : direction === 'descending' ? ArrowDown : ArrowUpDown;
  return (
    <Icon size={14} strokeWidth={2} color={direction ? colors.textPrimary : colors.textMuted} />
  );
}

function SortableHeader({
  label,
  direction,
  onPress,
  testID,
}: {
  label: string;
  direction: TableSort['direction'] | null;
  onPress: () => void;
  testID: string;
}) {
  const { isHovered, isFocused, handlers } = useInteractionState();
  const nextOrder = direction === 'ascending' ? 'decrescente' : 'crescente';
  return (
    <Pressable
      {...handlers}
      accessibilityRole="button"
      accessibilityLabel={`Ordenar por ${label}, ordem ${nextOrder}`}
      onPress={onPress}
      testID={testID}
      style={[styles.sortButton, isHovered && styles.sortButtonHovered, isFocused && styles.focused]}
    >
      <AppText variant="label">{label}</AppText>
      <SortIcon direction={direction} />
    </Pressable>
  );
}

interface DataTableProps<TRow> {
  readonly rows: readonly TRow[];
  readonly columns: readonly DataTableColumn<TRow>[];
  readonly getKey: (row: TRow) => string;
  readonly pageSize?: number;
}

/**
 * Admin listing with search, sorting by column and pagination. On wide screens it fills the
 * card, columns growing in proportion to their base width (scrolling horizontally when the
 * viewport is narrower than the base widths); on phones each row becomes a card.
 */
export function DataTable<TRow>({
  rows,
  columns,
  getKey,
  pageSize = DATA_TABLE_PAGE_SIZE,
}: DataTableProps<TRow>) {
  const { isMobile } = useBreakpoint();
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<TableSort | null>(null);
  const [pageIndex, setPageIndex] = useState(0);

  const sortColumn = sort ? columns[sort.columnIndex] : undefined;
  const matchingRows = filterRows(rows, search, (row) => searchTextOf(columns, row));
  const sortedRows = sortRows(
    matchingRows,
    sortColumn ? sortKeyOf(sortColumn) : null,
    sort?.direction ?? 'ascending',
  );
  const page = paginateRows(sortedRows, pageIndex, pageSize);

  const changeSearch = (value: string) => {
    setSearch(value);
    setPageIndex(0);
  };

  const toggleSort = (columnIndex: number) => {
    setSort((current) =>
      current?.columnIndex === columnIndex && current.direction === 'ascending'
        ? { columnIndex, direction: 'descending' }
        : { columnIndex, direction: 'ascending' },
    );
    setPageIndex(0);
  };

  return (
    <View style={styles.container}>
      <TextField
        label="Buscar na lista"
        value={search}
        onChangeText={changeSearch}
        placeholder={`Buscar em ${rows.length} ${rows.length === 1 ? 'registro' : 'registros'}`}
        testID="data-table-search"
      />
      {page.totalRows === 0 ? (
        <AppText variant="small" color="textSecondary" testID="data-table-no-results">
          Nenhum registro encontrado para “{search.trim()}”.
        </AppText>
      ) : isMobile ? (
        <>
          <MobileSortChips columns={columns} sample={rows[0]} sort={sort} onToggle={toggleSort} />
          <DataTableCards rows={page.rows} columns={columns} getKey={getKey} />
        </>
      ) : (
        <ScrollView horizontal style={styles.wrapper} contentContainerStyle={styles.content}>
          <View role="table" style={styles.table}>
            <View style={[styles.row, styles.header]} role="row">
              {columns.map((column, columnIndex) => {
                const direction = sort?.columnIndex === columnIndex ? sort.direction : null;
                return (
                  <View
                    key={column.label}
                    style={[styles.cell, columnSizing(column)]}
                    role="columnheader"
                    aria-sort={direction ?? (isSortable(column, rows[0]) ? 'none' : undefined)}
                  >
                    {isSortable(column, rows[0]) ? (
                      <SortableHeader
                        label={column.label}
                        direction={direction}
                        onPress={() => toggleSort(columnIndex)}
                        testID={`data-table-sort-${columnIndex}`}
                      />
                    ) : (
                      <AppText variant="label">{column.label}</AppText>
                    )}
                  </View>
                );
              })}
            </View>
            {page.rows.map((row) => (
              <View key={getKey(row)} style={styles.row} role="row">
                {columns.map((column) => (
                  <View key={column.label} style={[styles.cell, columnSizing(column)]} role="cell">
                    {renderCellContent(column.render(row))}
                  </View>
                ))}
              </View>
            ))}
          </View>
        </ScrollView>
      )}
      {page.pageCount > 1 ? (
        <View style={styles.pagination} testID="data-table-pagination">
          <AppText variant="small" color="textSecondary">
            {page.firstRowNumber}–{page.lastRowNumber} de {page.totalRows}
          </AppText>
          <View style={styles.paginationButtons}>
            <Button
              label="Anterior"
              variant="secondary"
              size="sm"
              disabled={page.pageIndex === 0}
              onPress={() => setPageIndex(page.pageIndex - 1)}
              testID="data-table-previous"
            />
            <Button
              label="Próxima"
              variant="secondary"
              size="sm"
              disabled={page.pageIndex >= page.pageCount - 1}
              onPress={() => setPageIndex(page.pageIndex + 1)}
              testID="data-table-next"
            />
          </View>
        </View>
      ) : null}
    </View>
  );
}

/** Phones have no column headers, so the sortable columns are offered as chips above the cards. */
function MobileSortChips<TRow>({
  columns,
  sample,
  sort,
  onToggle,
}: {
  columns: readonly DataTableColumn<TRow>[];
  sample: TRow | undefined;
  sort: TableSort | null;
  onToggle: (columnIndex: number) => void;
}) {
  const sortableColumns = columns
    .map((column, columnIndex) => ({ column, columnIndex }))
    .filter(({ column }) => isSortable(column, sample));
  if (sortableColumns.length === 0) return null;
  return (
    <View style={styles.mobileSort} testID="data-table-mobile-sort">
      <AppText variant="label">Ordenar por</AppText>
      <View style={styles.mobileSortChips}>
        {sortableColumns.map(({ column, columnIndex }) => {
          const direction = sort?.columnIndex === columnIndex ? sort.direction : null;
          const arrow = direction === 'ascending' ? ' ↑' : direction === 'descending' ? ' ↓' : '';
          return (
            <Chip
              key={column.label}
              label={`${column.label}${arrow}`}
              isSelected={direction !== null}
              onToggle={() => onToggle(columnIndex)}
              testID={`data-table-mobile-sort-${columnIndex}`}
            />
          );
        })}
      </View>
    </View>
  );
}

/** Phone layout: the first column titles the card, actions sit beside it, the rest is labelled. */
function DataTableCards<TRow>({
  rows,
  columns,
  getKey,
}: Pick<DataTableProps<TRow>, 'rows' | 'columns' | 'getKey'>) {
  const actions = columns.find((column) => column.isActions);
  const [titleColumn, ...detailColumns] = columns.filter((column) => !column.isActions);
  return (
    <View role="list" style={styles.cards} testID="data-table-cards">
      {rows.map((row) => (
        <View key={getKey(row)} role="listitem" style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.cardTitle}>
              {titleColumn ? renderCardTitle(titleColumn.render(row)) : null}
            </View>
            {actions ? actions.render(row) : null}
          </View>
          {detailColumns.map((column) => (
            <View key={column.label} style={styles.cardField}>
              <AppText variant="caption" color="textSecondary">
                {column.label}
              </AppText>
              <View style={styles.cardValue}>{renderCellContent(column.render(row))}</View>
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

function renderCardTitle(content: ReactNode): ReactNode {
  return typeof content === 'string' ? <AppText variant="label">{content}</AppText> : content;
}

const styles = StyleSheet.create({
  container: { gap: spacing.md },
  content: { flexGrow: 1 },
  table: { flexGrow: 1 },
  wrapper: { backgroundColor: colors.background, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border },
  row: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: colors.border, alignItems: 'center' },
  header: { backgroundColor: colors.backgroundSecondary },
  cell: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, minHeight: 48, justifyContent: 'center' },
  sortButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    alignSelf: 'flex-start',
    paddingVertical: spacing.xxs,
    borderRadius: radius.sm,
  },
  sortButtonHovered: { opacity: 0.75 },
  focused: { outlineColor: colors.focus, outlineWidth: 2, outlineStyle: 'solid', outlineOffset: 2 },
  pagination: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  paginationButtons: { flexDirection: 'row', gap: spacing.sm },
  mobileSort: { gap: spacing.xs },
  mobileSortChips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  cards: { gap: spacing.sm },
  card: {
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  cardTitle: { flex: 1, minWidth: 0 },
  cardField: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  cardValue: { flexShrink: 1, alignItems: 'flex-end' },
});
