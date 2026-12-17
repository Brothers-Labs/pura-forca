import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors, layout, radius, spacing } from '@/shared/theme';
import {
  formatCalendarDate,
  maskDateInput,
  parseCalendarDate,
  toStoreCalendarDate,
  type CalendarDate,
} from '@/shared/utils/date';

import { AppText } from './app-text';
import { IconButton } from './icon-button';
import { ModalDialog } from './modal-dialog';
import { TextField } from './text-field';

const WEEKDAY_LABELS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'] as const;
const DAYS_PER_WEEK = WEEKDAY_LABELS.length;

const monthFormatter = new Intl.DateTimeFormat('pt-BR', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

const dayLabelFormatter = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long', timeZone: 'UTC' });

interface VisibleMonth {
  readonly year: number;
  readonly month: number;
}

function toUtcDate({ year, month, day }: CalendarDate): Date {
  return new Date(Date.UTC(year, month - 1, day));
}

function shiftMonth({ year, month }: VisibleMonth, offset: number): VisibleMonth {
  const date = new Date(Date.UTC(year, month - 1 + offset, 1));
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1 };
}

function describeMonth(visibleMonth: VisibleMonth): string {
  const label = monthFormatter.format(toUtcDate({ ...visibleMonth, day: 1 }));
  return label.charAt(0).toUpperCase() + label.slice(1);
}

/** The month as weeks of seven cells; days of the neighboring months are left empty (null). */
function buildMonthWeeks({ year, month }: VisibleMonth): readonly (number | null)[][] {
  const leadingBlanks = toUtcDate({ year, month, day: 1 }).getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const cells: (number | null)[] = [
    ...Array.from({ length: leadingBlanks }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];
  while (cells.length % DAYS_PER_WEEK !== 0) cells.push(null);
  return Array.from({ length: cells.length / DAYS_PER_WEEK }, (_, week) =>
    cells.slice(week * DAYS_PER_WEEK, (week + 1) * DAYS_PER_WEEK),
  );
}

function isSameDay(left: CalendarDate | null, right: CalendarDate): boolean {
  return (
    left !== null &&
    left.year === right.year &&
    left.month === right.month &&
    left.day === right.day
  );
}

interface CalendarMonthProps {
  readonly selected: CalendarDate | null;
  readonly testID: string;
  readonly onSelect: (date: CalendarDate) => void;
}

function CalendarMonth({ selected, testID, onSelect }: CalendarMonthProps) {
  // Read when the dialog opens, never during the prerender, so "today" is the visitor's day.
  const [today] = useState(() => toStoreCalendarDate(new Date()));
  const [visibleMonth, setVisibleMonth] = useState<VisibleMonth>(() => {
    const { year, month } = selected ?? today;
    return { year, month };
  });

  return (
    <View style={styles.calendar} testID={`${testID}-calendar`}>
      <View style={styles.monthHeader}>
        <IconButton
          icon={ChevronLeft}
          accessibilityLabel="Mês anterior"
          onPress={() => setVisibleMonth((current) => shiftMonth(current, -1))}
          testID={`${testID}-previous-month`}
        />
        <AppText variant="bodyStrong" align="center" style={styles.monthLabel} aria-live="polite">
          {describeMonth(visibleMonth)}
        </AppText>
        <IconButton
          icon={ChevronRight}
          accessibilityLabel="Próximo mês"
          onPress={() => setVisibleMonth((current) => shiftMonth(current, 1))}
          testID={`${testID}-next-month`}
        />
      </View>
      <View style={styles.week}>
        {WEEKDAY_LABELS.map((label, index) => (
          <AppText
            key={index}
            variant="caption"
            color="textSecondary"
            align="center"
            style={styles.weekday}
          >
            {label}
          </AppText>
        ))}
      </View>
      {buildMonthWeeks(visibleMonth).map((week, weekIndex) => (
        <View key={weekIndex} style={styles.week}>
          {week.map((day, dayIndex) => {
            if (day === null) return <View key={dayIndex} style={styles.cell} />;
            const date: CalendarDate = { ...visibleMonth, day };
            const isSelected = isSameDay(selected, date);
            const isToday = isSameDay(today, date);
            return (
              <Pressable
                key={dayIndex}
                accessibilityRole="button"
                accessibilityLabel={dayLabelFormatter.format(toUtcDate(date))}
                accessibilityState={{ selected: isSelected }}
                onPress={() => onSelect(date)}
                testID={`${testID}-day-${day}`}
                style={({ pressed }) => [
                  styles.cell,
                  styles.day,
                  isToday && styles.today,
                  pressed && styles.pressed,
                  isSelected && styles.selected,
                ]}
              >
                <AppText variant="small" color={isSelected ? 'textInverse' : 'textPrimary'}>
                  {day}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

export interface DateFieldProps {
  readonly label: string;
  /** The typed text, DD/MM/AAAA; the owner converts it once it is a complete date. */
  readonly value: string;
  readonly onChangeText: (text: string) => void;
  readonly error?: string | null;
  readonly helperText?: string;
  readonly testID?: string;
}

/** Date input with a DD/MM/AAAA mask and a month calendar to pick the day from. */
export function DateField({
  label,
  value,
  onChangeText,
  error,
  helperText,
  testID = 'date-field',
}: DateFieldProps) {
  const [isCalendarVisible, setIsCalendarVisible] = useState(false);

  return (
    <>
      <TextField
        label={label}
        value={value}
        onChangeText={onChangeText}
        formatValue={maskDateInput}
        keyboardType="number-pad"
        placeholder="DD/MM/AAAA"
        maxLength={10}
        error={error}
        helperText={helperText}
        testID={testID}
        trailingAction={
          <IconButton
            icon={CalendarDays}
            variant="outlined"
            accessibilityLabel={`Abrir calendário: ${label}`}
            onPress={() => setIsCalendarVisible(true)}
            testID={`${testID}-open-calendar`}
          />
        }
      />
      <ModalDialog
        isVisible={isCalendarVisible}
        title={label}
        onClose={() => setIsCalendarVisible(false)}
      >
        {isCalendarVisible ? (
          <CalendarMonth
            selected={parseCalendarDate(value)}
            testID={testID}
            onSelect={(date) => {
              onChangeText(formatCalendarDate(date));
              setIsCalendarVisible(false);
            }}
          />
        ) : null}
      </ModalDialog>
    </>
  );
}

const CELL_SIZE = layout.minTouchTarget;

const styles = StyleSheet.create({
  calendar: { gap: spacing.xs, alignSelf: 'center' },
  monthHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  monthLabel: { flex: 1 },
  week: { flexDirection: 'row' },
  cell: { width: CELL_SIZE, height: CELL_SIZE },
  weekday: { width: CELL_SIZE, lineHeight: CELL_SIZE },
  day: { alignItems: 'center', justifyContent: 'center', borderRadius: radius.md },
  today: { borderWidth: 1, borderColor: colors.borderStrong },
  pressed: { backgroundColor: colors.surface },
  selected: { backgroundColor: colors.dark, borderColor: colors.dark },
});
