import { Link, usePathname, type Href } from 'expo-router';
import { ChevronDown, ChevronRight, ChevronUp } from 'lucide-react-native';
import { useState, type ComponentType } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { useBreakpoint } from '@/shared/hooks/use-breakpoint';
import { useGuardedLinkPress } from '@/shared/hooks/use-guarded-link-press';
import { useInteractionState } from '@/shared/hooks/use-interaction-state';
import { colors, radius, spacing } from '@/shared/theme';
import { findActiveHref } from '@/shared/utils/active-route';
import { getInitials, slugify } from '@/shared/utils/text';
import {
  navigationGroupKey,
  useNavigationPreferencesStore,
} from '@/shared/store/navigation-preferences.store';
import { useUnsavedChangesStore } from '@/shared/store/unsaved-changes.store';

import { AppText } from './app-text';
import { Badge } from './badge';
import type { IconComponentProps } from './button';

type NavigationIcon = ComponentType<IconComponentProps>;

/** Items waiting for attention behind a link, e.g. 3 orders "em aberto". */
export interface SideNavigationBadge {
  readonly count: number;
  /** Completes the count for screen readers: "3 em aberto". */
  readonly description: string;
}

export interface SideNavigationItem {
  readonly href: Extract<Href, string>;
  readonly label: string;
  readonly icon: NavigationIcon;
  readonly badge?: SideNavigationBadge;
}

export interface SideNavigationGroup {
  readonly title?: string;
  readonly items: readonly SideNavigationItem[];
  /** Titled groups only: the title toggles the items. The group holding the current page opens. */
  readonly isCollapsible?: boolean;
}

export interface SideNavigationAction {
  readonly label: string;
  readonly icon: NavigationIcon;
  readonly onPress: () => void;
  readonly isLoading?: boolean;
  readonly testID?: string;
}

export interface SideNavigationProps {
  /** Accessible name of the landmark, e.g. "Minha conta". */
  readonly ariaLabel: string;
  /** Who is signed in: drives the avatar initials and the header text. */
  readonly header: { readonly title: string; readonly subtitle?: string | null };
  readonly groups: readonly SideNavigationGroup[];
  readonly actions?: readonly SideNavigationAction[];
}

const ICON_SIZE = 18;

/** Sum of the badges among `items`, shown where the links themselves are hidden. */
function countPending(items: readonly SideNavigationItem[]): number {
  return items.reduce((total, item) => total + (item.badge?.count ?? 0), 0);
}

/** The count is visual only: each control states it in its accessible name. */
function PendingCount({ count, testID }: { count: number; testID: string }) {
  if (count <= 0) return null;
  return (
    <View aria-hidden testID={testID}>
      <Badge label={String(count)} tone="danger" />
    </View>
  );
}

function NavigationLink({ item, isActive }: { item: SideNavigationItem; isActive: boolean }) {
  const { isHovered, isFocused, handlers } = useInteractionState();
  const Icon = item.icon;
  const foreground = isActive ? colors.textInverse : colors.textPrimary;
  const guardedPress = useGuardedLinkPress(item.href);
  const { badge } = item;
  const hasBadge = badge !== undefined && badge.count > 0;
  return (
    <Link href={item.href} asChild>
      <Pressable
        {...handlers}
        accessibilityLabel={
          hasBadge ? `${item.label} (${badge.count} ${badge.description})` : undefined
        }
        // On the child, not the Link: the Slot runs it before the Link's own handler, which skips
        // navigating once it is prevented. An `onPress` on the Link would replace that handler and
        // let the browser follow the anchor with a full page load.
        onPress={guardedPress}
        role="link"
        aria-current={isActive ? 'page' : undefined}
        // Link's Slot merges styles into a nested array that React Native Web cannot apply to
        // the anchor, so the child receives one flat style object.
        style={StyleSheet.flatten([
          styles.row,
          isHovered && !isActive && styles.rowHovered,
          isActive && styles.rowActive,
          isFocused && styles.focused,
        ])}
      >
        <Icon size={ICON_SIZE} color={foreground} strokeWidth={1.8} />
        <AppText
          variant={isActive ? 'label' : 'small'}
          color={isActive ? 'textInverse' : 'textPrimary'}
          numberOfLines={1}
          style={styles.rowLabel}
        >
          {item.label}
        </AppText>
        <PendingCount
          count={badge?.count ?? 0}
          testID={`side-navigation-badge-${slugify(item.label)}`}
        />
      </Pressable>
    </Link>
  );
}

function NavigationActionButton({ action }: { action: SideNavigationAction }) {
  const { isHovered, isFocused, handlers } = useInteractionState();
  const Icon = action.icon;
  const requestLeave = useUnsavedChangesStore((state) => state.requestLeave);
  return (
    <Pressable
      {...handlers}
      accessibilityRole="button"
      accessibilityState={{ busy: action.isLoading === true }}
      disabled={action.isLoading}
      onPress={() => requestLeave(action.onPress)}
      testID={action.testID}
      style={[styles.row, isHovered && styles.rowHovered, isFocused && styles.focused]}
    >
      {action.isLoading ? (
        <ActivityIndicator size="small" color={colors.danger} />
      ) : (
        <Icon size={ICON_SIZE} color={colors.danger} strokeWidth={1.8} />
      )}
      <AppText variant="small" style={[styles.rowLabel, styles.actionLabel]}>
        {action.label}
      </AppText>
    </Pressable>
  );
}

function NavigationHeader({ title, subtitle }: SideNavigationProps['header']) {
  return (
    <View style={styles.header}>
      <View style={styles.avatar} aria-hidden>
        <AppText variant="label" color="textInverse">
          {getInitials(title)}
        </AppText>
      </View>
      <View style={styles.headerText}>
        <AppText variant="bodyStrong" numberOfLines={1}>
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="caption" color="textSecondary" numberOfLines={1}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
    </View>
  );
}

function GroupToggle({
  title,
  pendingCount,
  isExpanded,
  onToggle,
}: {
  title: string;
  /** Shown while the group is closed, so pending items stay visible. */
  pendingCount: number;
  isExpanded: boolean;
  onToggle: () => void;
}) {
  const { isHovered, isFocused, handlers } = useInteractionState();
  const Chevron = isExpanded ? ChevronDown : ChevronRight;
  const visiblePendingCount = isExpanded ? 0 : pendingCount;
  return (
    <Pressable
      {...handlers}
      accessibilityRole="button"
      accessibilityLabel={
        visiblePendingCount > 0 ? `${title} (${visiblePendingCount} pendentes)` : title
      }
      aria-expanded={isExpanded}
      onPress={onToggle}
      testID={`side-navigation-group-${slugify(title)}`}
      style={[styles.groupToggle, isHovered && styles.rowHovered, isFocused && styles.focused]}
    >
      <AppText
        variant="caption"
        color="textMuted"
        uppercase
        numberOfLines={1}
        style={[styles.rowLabel, styles.groupTitleText]}
      >
        {title}
      </AppText>
      <PendingCount
        count={visiblePendingCount}
        testID={`side-navigation-group-badge-${slugify(title)}`}
      />
      <Chevron size={16} color={colors.textMuted} strokeWidth={1.8} />
    </Pressable>
  );
}

function NavigationGroupSection({
  group,
  activeHref,
  isExpanded,
  onToggle,
}: {
  group: SideNavigationGroup;
  activeHref: string | null;
  isExpanded: boolean;
  onToggle: () => void;
}) {
  const { title } = group;
  const isCollapsible = group.isCollapsible === true && title !== undefined;
  return (
    <View style={styles.group}>
      {isCollapsible ? (
        <GroupToggle
          title={title}
          pendingCount={countPending(group.items)}
          isExpanded={isExpanded}
          onToggle={onToggle}
        />
      ) : title ? (
        <AppText variant="caption" color="textMuted" uppercase style={styles.groupTitle}>
          {title}
        </AppText>
      ) : null}
      {!isCollapsible || isExpanded
        ? group.items.map((item) => (
            <NavigationLink key={item.href} item={item} isActive={item.href === activeHref} />
          ))
        : null}
    </View>
  );
}

function NavigationBody({
  groups,
  actions,
  activeHref,
  isGroupExpanded,
  onToggleGroup,
}: Pick<SideNavigationProps, 'groups' | 'actions'> & {
  activeHref: string | null;
  isGroupExpanded: (group: SideNavigationGroup) => boolean;
  onToggleGroup: (group: SideNavigationGroup) => void;
}) {
  return (
    <View style={styles.body}>
      {groups.map((group, index) => (
        <NavigationGroupSection
          key={group.title ?? `group-${index}`}
          group={group}
          activeHref={activeHref}
          isExpanded={isGroupExpanded(group)}
          onToggle={() => onToggleGroup(group)}
        />
      ))}
      {actions && actions.length > 0 ? (
        <View style={[styles.group, styles.actions]}>
          {actions.map((action) => (
            <NavigationActionButton key={action.label} action={action} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

/**
 * Navigation for signed-in areas (customer, partner and admin). On desktop it is a fixed
 * column; on smaller screens it collapses into a disclosure that names the current section,
 * so the page content is not pushed down by a long list of links.
 */
export function SideNavigation({ ariaLabel, header, groups, actions }: SideNavigationProps) {
  const pathname = usePathname();
  const { isDesktop } = useBreakpoint();
  const [isExpanded, setIsExpanded] = useState(false);
  // Only groups the user toggled are remembered (between sessions); the others follow the page.
  const expandedGroups = useNavigationPreferencesStore((state) => state.expandedGroups);
  const setGroupExpanded = useNavigationPreferencesStore((state) => state.setGroupExpanded);
  const toggle = useInteractionState();

  const items = groups.flatMap((group) => group.items);
  const activeHref = findActiveHref(
    pathname,
    items.map((item) => item.href),
  );
  const activeItem = items.find((item) => item.href === activeHref);
  const activeGroup = groups.find((group) => group.items.some((item) => item === activeItem));
  const isOpen = isDesktop || isExpanded;
  const ToggleIcon = isExpanded ? ChevronUp : ChevronDown;
  const ActiveIcon = activeItem?.icon;
  const pendingCount = isExpanded ? 0 : countPending(items);
  const toggleLabel = `${isExpanded ? 'Fechar' : 'Abrir'} menu: ${ariaLabel}`;

  const isGroupExpanded = (group: SideNavigationGroup) =>
    (group.title ? expandedGroups[navigationGroupKey(ariaLabel, group.title)] : undefined) ??
    group === activeGroup;

  const toggleGroup = (group: SideNavigationGroup) => {
    if (!group.title) return;
    setGroupExpanded(ariaLabel, group.title, !isGroupExpanded(group));
  };

  return (
    <View style={styles.card} role="navigation" aria-label={ariaLabel}>
      <NavigationHeader {...header} />
      {isDesktop ? null : (
        <Pressable
          {...toggle.handlers}
          accessibilityRole="button"
          accessibilityLabel={
            pendingCount > 0 ? `${toggleLabel} (${pendingCount} pendentes)` : toggleLabel
          }
          aria-expanded={isExpanded}
          onPress={() => setIsExpanded((current) => !current)}
          testID="side-navigation-toggle"
          style={[
            styles.toggle,
            toggle.isHovered && styles.rowHovered,
            toggle.isFocused && styles.focused,
          ]}
        >
          {ActiveIcon ? (
            <ActiveIcon size={ICON_SIZE} color={colors.textPrimary} strokeWidth={1.8} />
          ) : null}
          <View style={styles.rowLabel}>
            {activeGroup?.title ? (
              <AppText variant="caption" color="textMuted" uppercase numberOfLines={1}>
                {activeGroup.title}
              </AppText>
            ) : null}
            <AppText variant="label" numberOfLines={1}>
              {activeItem?.label ?? 'Menu'}
            </AppText>
          </View>
          <PendingCount count={pendingCount} testID="side-navigation-toggle-badge" />
          <ToggleIcon size={ICON_SIZE} color={colors.textSecondary} strokeWidth={1.8} />
        </Pressable>
      )}
      {isOpen ? (
        <NavigationBody
          groups={groups}
          actions={actions}
          activeHref={activeHref}
          isGroupExpanded={isGroupExpanded}
          onToggleGroup={toggleGroup}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.xs,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    backgroundColor: colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: { flex: 1, minWidth: 0 },
  toggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 44,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  body: {
    gap: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  group: { gap: spacing.xxs },
  groupTitle: { paddingHorizontal: spacing.md, paddingBottom: spacing.xs, letterSpacing: 0.6 },
  groupToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 36,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
  },
  groupTitleText: { letterSpacing: 0.6 },
  actions: { paddingTop: spacing.md, borderTopWidth: 1, borderTopColor: colors.border },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 44,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
  },
  rowHovered: { backgroundColor: colors.backgroundSecondary },
  rowActive: { backgroundColor: colors.dark },
  rowLabel: { flex: 1 },
  actionLabel: { color: colors.danger },
  focused: { outlineColor: colors.focus, outlineWidth: 2, outlineStyle: 'solid', outlineOffset: 1 },
});
