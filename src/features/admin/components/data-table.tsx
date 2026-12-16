import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View, type ViewStyle } from 'react-native';

import { AppText } from '@/shared/components/app-text';
import { Button } from '@/shared/components/button';
import { Checkbox, Chip } from '@/shared/components/selection-controls';
import { TextField } from '@/shared/components/text-field';
import { toast } from '@/shared/components/toast';
import { useBreakpoint } from '@/shared/hooks/use-breakpoint';
import { useInteractionState } from '@/shared/hooks/use-interaction-state';
import { colors, radius, spacing } from '@/shared/theme';
import { buildCsv, CSV_BYTE_ORDER_MARK } from '@/shared/utils/csv';
import { formatStoreDateStamp } from '@/shared/utils/date';
import { canDownloadFiles, downloadTextFile } from '@/shared/utils/download-file';
import { slugify } from '@/shared/utils/text';

import { useTableUrlState } from '../hooks/use-table-url-state';
import { useUrlSearchInput } from '../hooks/use-url-search-input';
import type { TableUrlState } from '../utils/table-url-state';
import {
  filterRows,
  paginateRows,
  sortRows,
  type QuickFilter,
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

/** An action over the selected rows, shown in the bar that appears once rows are selected. */
export interface DataTableBatchAction<TRow> {
  readonly key: string;
  readonly label: string;
  readonly isDestructive?: boolean;
  readonly isLoading?: boolean;
  /** Receives the selected rows still in the list; `clearSelection` once the action is done. */
  readonly onPress: (rows: readonly TRow[], clearSelection: () => void) => void;
}

const DEFAULT_COLUMN_WIDTH = 160;
const SELECTION_COLUMN_WIDTH = 52;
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

/** Identifies the column in the URL (`?ordem=preco`); labels are unique within a list. */
function columnKeyOf<TRow>(column: DataTableColumn<TRow>): string {
  return slugify(column.label);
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

/** Spreadsheet text of a cell: what the column shows, or its sort value for badges and icons. */
function exportTextOf<TRow>(column: DataTableColumn<TRow>, row: TRow): string {
  const content = column.render(row);
  if (typeof content === 'string') return content;
  const value = column.sortValue?.(row);
  return value === null || value === undefined ? '' : String(value);
}

/** Names the row for screen readers, e.g. "Selecionar Creatina 300g". */
function rowTitleOf<TRow>(columns: readonly DataTableColumn<TRow>[], row: TRow, key: string): string {
  const titleColumn = columns.find((column) => !column.isActions);
  const title = titleColumn ? exportTextOf(titleColumn, row) : '';
  return title === '' ? key : title;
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
  /** One-tap subsets shown as chips above the list, each with its count. */
  readonly quickFilters?: readonly QuickFilter<TRow>[];
  /** Base of the exported file name: "produtos" downloads produtos-2026-12-16.csv. */
  readonly exportFileName: string;
  /** Actions over selected rows; when given, each row gets a checkbox. */
  readonly batchActions?: readonly DataTableBatchAction<TRow>[];
}

/**
 * Admin listing with quick filters, search, sorting by column and pagination, all kept in the
 * URL, plus CSV export of the listed rows and optional batch actions over selected rows. On wide
 * screens it fills the card, columns growing in proportion to their base width
 * (scrolling horizontally when the viewport is narrower than the base widths); on phones each
 * row becomes a card.
 */
export function DataTable<TRow>({
  rows,
  columns,
  getKey,
  pageSize = DATA_TABLE_PAGE_SIZE,
  quickFilters = [],
  exportFileName,
  batchActions = [],
}: DataTableProps<TRow>) {
  const { isMobile } = useBreakpoint();
  const [selectedKeys, setSelectedKeys] = useState<ReadonlySet<string>>(() => new Set());
  const { state, updateState } = useTableUrlState();
  const searchInput = useUrlSearchInput(state.search, (search) =>
    updateState({ search, page: 1 }),
  );
  const searchText = searchInput.text;
  // Page, filter and sort changes write the field's text too, so a search still waiting for its
  // delayed URL write is neither lost nor allowed to reset them afterwards.
  const updateListState = (changes: Partial<TableUrlState>) =>
    updateState({ ...changes, search: searchInput.takeText() });

  // Keys the list does not know (an old or edited link) are ignored rather than emptying it.
  const activeFilter = quickFilters.find((filter) => filter.key === state.filterKey);
  const sortColumnIndex =
    state.sortKey === null
      ? -1
      : columns.findIndex(
          (column) => isSortable(column, rows[0]) && columnKeyOf(column) === state.sortKey,
        );
  const sort: TableSort | null =
    sortColumnIndex >= 0 ? { columnIndex: sortColumnIndex, direction: state.sortDirection } : null;
  const sortColumn = sort ? columns[sort.columnIndex] : undefined;

  const scopedRows = activeFilter ? rows.filter(activeFilter.matches) : rows;
  const matchingRows = filterRows(scopedRows, searchText, (row) => searchTextOf(columns, row));
  const sortedRows = sortRows(
    matchingRows,
    sortColumn ? sortKeyOf(sortColumn) : null,
    state.sortDirection,
  );
  // A new search starts on the first page, even before the URL catches up with the field.
  const pageIndex = searchText === state.search ? state.page - 1 : 0;
  const page = paginateRows(sortedRows, pageIndex, pageSize);
  const hasSearch = searchText.trim() !== '';

  const isSelectable = batchActions.length > 0;
  // Only rows still listed count: a filter or search can hide part of an earlier selection.
  const selectedRows = isSelectable ? sortedRows.filter((row) => selectedKeys.has(getKey(row))) : [];
  const pageKeys = page.rows.map(getKey);
  const isPageSelected = pageKeys.length > 0 && pageKeys.every((key) => selectedKeys.has(key));
  const clearSelection = () => setSelectedKeys(new Set());
  const toggleRow = (key: string) =>
    setSelectedKeys((current) => {
      const next = new Set(current);
      if (!next.delete(key)) next.add(key);
      return next;
    });
  const togglePage = () =>
    setSelectedKeys((current) => {
      const next = new Set(current);
      for (const key of pageKeys) {
        if (isPageSelected) next.delete(key);
        else next.add(key);
      }
      return next;
    });
  const selectAllListed = () => setSelectedKeys(new Set(sortedRows.map(getKey)));
  const selection: RowSelection<TRow> | null = isSelectable
    ? {
        isSelected: (row) => selectedKeys.has(getKey(row)),
        toggle: (row) => toggleRow(getKey(row)),
        labelOf: (row) => `Selecionar ${rowTitleOf(columns, row, getKey(row))}`,
      }
    : null;

  // The selection when there is one, otherwise everything listed (every page).
  const exportRows = selectedRows.length > 0 ? selectedRows : sortedRows;
  const exportCsv = () => {
    const exportColumns = columns.filter((column) => !column.isActions);
    const csv = buildCsv([
      exportColumns.map((column) => column.label),
      ...exportRows.map((row) => exportColumns.map((column) => exportTextOf(column, row))),
    ]);
    downloadTextFile(
      `${exportFileName}-${formatStoreDateStamp(new Date())}.csv`,
      CSV_BYTE_ORDER_MARK + csv,
      'text/csv;charset=utf-8',
    );
    toast.success(
      exportRows.length === 1 ? '1 registro exportado.' : `${exportRows.length} registros exportados.`,
    );
  };

  const changeFilter = (filterKey: string | null) => updateListState({ filterKey, page: 1 });
  const changePage = (pageIndex: number) => updateListState({ page: pageIndex + 1 });

  const toggleSort = (columnIndex: number) => {
    const column = columns[columnIndex];
    if (!column) return;
    const isAscending = sort?.columnIndex === columnIndex && sort.direction === 'ascending';
    updateListState({
      sortKey: columnKeyOf(column),
      sortDirection: isAscending ? 'descending' : 'ascending',
      page: 1,
    });
  };

  return (
    <View style={styles.container}>
      {quickFilters.length > 0 ? (
        <QuickFilterChips
          rows={rows}
          filters={quickFilters}
          activeKey={activeFilter?.key ?? null}
          onChange={changeFilter}
        />
      ) : null}
      <TextField
        label="Buscar na lista"
        value={searchText}
        onChangeText={searchInput.changeText}
        placeholder={`Buscar em ${scopedRows.length} ${scopedRows.length === 1 ? 'registro' : 'registros'}`}
        testID="data-table-search"
      />
      <View style={styles.toolbar}>
        {isSelectable && page.rows.length > 0 ? (
          <Checkbox
            label="Selecionar todos desta página"
            isSelected={isPageSelected}
            onToggle={togglePage}
            testID="data-table-select-page"
          />
        ) : null}
        {canDownloadFiles && sortedRows.length > 0 ? (
          <View style={styles.toolbarEnd}>
            <Button
              label={selectedRows.length > 0 ? `Exportar selecionados (${selectedRows.length})` : 'Exportar CSV'}
              variant="secondary"
              size="sm"
              onPress={exportCsv}
              testID="data-table-export"
            />
          </View>
        ) : null}
      </View>
      {selectedRows.length > 0 ? (
        <BatchBar
          selectedCount={selectedRows.length}
          listedCount={sortedRows.length}
          actions={batchActions}
          onRun={(action) => action.onPress(selectedRows, clearSelection)}
          onSelectAll={selectAllListed}
          onClear={clearSelection}
        />
      ) : null}
      {page.totalRows === 0 ? (
        <AppText variant="small" color="textSecondary" testID="data-table-no-results">
          {hasSearch
            ? `Nenhum registro encontrado para “${searchText.trim()}”.`
            : 'Nenhum registro neste filtro.'}
        </AppText>
      ) : isMobile ? (
        <>
          <MobileSortChips columns={columns} sample={rows[0]} sort={sort} onToggle={toggleSort} />
          <DataTableCards rows={page.rows} columns={columns} getKey={getKey} selection={selection} />
        </>
      ) : (
        <ScrollView horizontal style={styles.wrapper} contentContainerStyle={styles.content}>
          <View role="table" style={styles.table}>
            <View style={[styles.row, styles.header]} role="row">
              {selection ? <View style={[styles.cell, styles.selectionCell]} role="columnheader" aria-label="Seleção" /> : null}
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
              <View key={getKey(row)} style={[styles.row, selection?.isSelected(row) && styles.rowSelected]} role="row">
                {selection ? (
                  <View style={[styles.cell, styles.selectionCell]} role="cell">
                    <Checkbox
                      label={selection.labelOf(row)}
                      isLabelVisible={false}
                      isSelected={selection.isSelected(row)}
                      onToggle={() => selection.toggle(row)}
                      testID={`data-table-select-${getKey(row)}`}
                    />
                  </View>
                ) : null}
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
              onPress={() => changePage(page.pageIndex - 1)}
              testID="data-table-previous"
            />
            <Button
              label="Próxima"
              variant="secondary"
              size="sm"
              disabled={page.pageIndex >= page.pageCount - 1}
              onPress={() => changePage(page.pageIndex + 1)}
              testID="data-table-next"
            />
          </View>
        </View>
      ) : null}
    </View>
  );
}

function QuickFilterChips<TRow>({
  rows,
  filters,
  activeKey,
  onChange,
}: {
  rows: readonly TRow[];
  filters: readonly QuickFilter<TRow>[];
  activeKey: string | null;
  onChange: (filterKey: string | null) => void;
}) {
  return (
    <View role="group" aria-label="Filtros rápidos" style={styles.chipRow} testID="data-table-filters">
      <Chip
        label={`Todos (${rows.length})`}
        isSelected={activeKey === null}
        onToggle={() => onChange(null)}
        testID="data-table-filter-all"
      />
      {filters.map((filter) => (
        <Chip
          key={filter.key}
          label={`${filter.label} (${rows.filter(filter.matches).length})`}
          isSelected={filter.key === activeKey}
          onToggle={() => onChange(filter.key)}
          testID={`data-table-filter-${filter.key}`}
        />
      ))}
    </View>
  );
}

interface RowSelection<TRow> {
  readonly isSelected: (row: TRow) => boolean;
  readonly toggle: (row: TRow) => void;
  readonly labelOf: (row: TRow) => string;
}

function BatchBar<TRow>({
  selectedCount,
  listedCount,
  actions,
  onRun,
  onSelectAll,
  onClear,
}: {
  selectedCount: number;
  listedCount: number;
  actions: readonly DataTableBatchAction<TRow>[];
  onRun: (action: DataTableBatchAction<TRow>) => void;
  onSelectAll: () => void;
  onClear: () => void;
}) {
  return (
    <View role="toolbar" aria-label="Ações em lote" style={styles.batchBar} testID="data-table-batch-bar">
      <AppText variant="label" style={styles.batchCount}>
        {selectedCount === 1 ? '1 selecionado' : `${selectedCount} selecionados`}
      </AppText>
      {actions.map((action) => (
        <Button
          key={action.key}
          label={action.label}
          variant={action.isDestructive ? 'danger' : 'secondary'}
          size="sm"
          isLoading={action.isLoading}
          onPress={() => onRun(action)}
          testID={`data-table-batch-${action.key}`}
        />
      ))}
      {selectedCount < listedCount ? (
        <Button
          label={`Selecionar todos os ${listedCount}`}
          variant="ghost"
          size="sm"
          onPress={onSelectAll}
          testID="data-table-select-all"
        />
      ) : null}
      <Button label="Limpar seleção" variant="ghost" size="sm" onPress={onClear} testID="data-table-clear-selection" />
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
      <View style={styles.chipRow}>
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
  selection,
}: Pick<DataTableProps<TRow>, 'rows' | 'columns' | 'getKey'> & { selection: RowSelection<TRow> | null }) {
  const actions = columns.find((column) => column.isActions);
  const [titleColumn, ...detailColumns] = columns.filter((column) => !column.isActions);
  return (
    <View role="list" style={styles.cards} testID="data-table-cards">
      {rows.map((row) => (
        <View key={getKey(row)} role="listitem" style={[styles.card, selection?.isSelected(row) && styles.rowSelected]}>
          <View style={styles.cardHeader}>
            {selection ? (
              <Checkbox
                label={selection.labelOf(row)}
                isLabelVisible={false}
                isSelected={selection.isSelected(row)}
                onToggle={() => selection.toggle(row)}
                testID={`data-table-select-${getKey(row)}`}
              />
            ) : null}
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
  rowSelected: { backgroundColor: colors.backgroundSecondary },
  selectionCell: { flexBasis: SELECTION_COLUMN_WIDTH, flexGrow: 0, flexShrink: 0, minWidth: SELECTION_COLUMN_WIDTH },
  toolbar: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm },
  toolbarEnd: { marginLeft: 'auto' },
  batchBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.background,
  },
  batchCount: { marginRight: spacing.xs },
  pagination: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  paginationButtons: { flexDirection: 'row', gap: spacing.sm },
  mobileSort: { gap: spacing.xs },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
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
