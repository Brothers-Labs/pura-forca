import type { ListboxProps } from './listbox';

/**
 * React Native's `role` typing has no "listbox", which a combobox popup must expose on the web
 * for screen readers to announce its options; a plain element carries it.
 */
export function Listbox({ id, label, children }: ListboxProps) {
  return (
    <div role="listbox" id={id} aria-label={label}>
      {children}
    </div>
  );
}
