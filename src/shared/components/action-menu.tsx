import { ChevronDown } from 'lucide-react-native';
import { useRef, useState, type ComponentRef } from 'react';
import { Modal, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';

import { useInteractionState } from '@/shared/hooks/use-interaction-state';
import { colors, radius, spacing } from '@/shared/theme';

import { AppText } from './app-text';
import { Button } from './button';

export interface ActionMenuItem {
  readonly label: string;
  readonly onPress: () => void;
  readonly isDestructive?: boolean;
  readonly testID?: string;
}

interface ActionMenuProps {
  readonly items: readonly ActionMenuItem[];
  /** Names the row the actions belong to, e.g. the product name, for screen readers. */
  readonly accessibilityLabel: string;
  readonly label?: string;
  readonly testID?: string;
}

interface MenuAnchor {
  readonly top: number;
  readonly right: number;
}

const MENU_GAP = 4;
const MENU_MIN_WIDTH = 200;

/**
 * Compact "Ações" trigger that opens the row actions in a popover. The popover lives in a
 * Modal, so it is never clipped by scrollable containers such as the admin tables.
 */
export function ActionMenu({
  items,
  accessibilityLabel,
  label = 'Ações',
  testID,
}: ActionMenuProps) {
  const triggerRef = useRef<ComponentRef<typeof View>>(null);
  const [anchor, setAnchor] = useState<MenuAnchor | null>(null);
  const { width: windowWidth } = useWindowDimensions();

  const open = () => {
    triggerRef.current?.measureInWindow((x, y, width, height) => {
      // Right-aligned with the trigger, kept inside the viewport.
      const right = Math.max(spacing.sm, windowWidth - (x + width));
      setAnchor({ top: y + height + MENU_GAP, right });
    });
  };
  const close = () => setAnchor(null);

  const select = (item: ActionMenuItem) => {
    close();
    item.onPress();
  };

  return (
    <View ref={triggerRef} collapsable={false}>
      <Button
        label={label}
        size="sm"
        variant="secondary"
        icon={ChevronDown}
        accessibilityLabel={`${label}: ${accessibilityLabel}`}
        aria-haspopup="menu"
        aria-expanded={anchor !== null}
        onPress={open}
        testID={testID}
      />
      <Modal visible={anchor !== null} transparent animationType="none" onRequestClose={close}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={close}
          accessibilityRole="button"
          accessibilityLabel="Fechar menu"
        />
        {anchor ? (
          <View
            role="menu"
            aria-label={`${label}: ${accessibilityLabel}`}
            style={[styles.menu, { top: anchor.top, right: anchor.right }]}
          >
            {items.map((item) => (
              <ActionMenuOption key={item.label} item={item} onSelect={select} />
            ))}
          </View>
        ) : null}
      </Modal>
    </View>
  );
}

function ActionMenuOption({
  item,
  onSelect,
}: {
  readonly item: ActionMenuItem;
  readonly onSelect: (item: ActionMenuItem) => void;
}) {
  const { isHovered, isFocused, handlers } = useInteractionState();
  return (
    <Pressable
      {...handlers}
      role="menuitem"
      onPress={() => onSelect(item)}
      testID={item.testID}
      style={({ pressed }) => [
        styles.option,
        (isHovered || pressed) && styles.optionHovered,
        isFocused && styles.optionFocused,
      ]}
    >
      <AppText variant="small" color={item.isDestructive ? 'danger' : 'textPrimary'}>
        {item.label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  menu: {
    position: 'absolute',
    minWidth: MENU_MIN_WIDTH,
    paddingVertical: spacing.xs,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
  },
  option: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    minHeight: 40,
    justifyContent: 'center',
  },
  optionHovered: { backgroundColor: colors.backgroundSecondary },
  optionFocused: {
    outlineColor: colors.focus,
    outlineWidth: 2,
    outlineStyle: 'solid',
    outlineOffset: -2,
  },
});
