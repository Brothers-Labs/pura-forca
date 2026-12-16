import { Platform } from 'react-native';

const FOCUSABLE_SELECTOR = 'input, textarea, select, button, [tabindex]:not([tabindex="-1"])';

/**
 * Brings the first field marked `aria-invalid` inside `container` (a rendered View) into view
 * and focuses it, so the user lands on what blocks saving. Document order is the form order.
 * Web only: native forms keep the inline messages.
 */
export function focusFirstInvalidField(container: unknown): void {
  if (Platform.OS !== 'web' || !(container instanceof HTMLElement)) return;
  const invalid = container.querySelector<HTMLElement>('[aria-invalid="true"]');
  if (!invalid) return;
  invalid.scrollIntoView({ block: 'center' });
  const target = invalid.matches(FOCUSABLE_SELECTOR)
    ? invalid
    : invalid.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
  target?.focus({ preventScroll: true });
}
