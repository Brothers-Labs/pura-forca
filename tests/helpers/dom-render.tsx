import { act, type ReactElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean | undefined;
}

export interface DomRenderResult {
  readonly container: HTMLElement;
  readonly unmount: () => void;
}

/**
 * Renders through react-native-web into jsdom. The web Jest preset emits DOM elements, which the
 * React Native renderer used by Testing Library cannot host. jsdom never measures layout, so
 * `onLayout` does not fire: the result matches the statically rendered HTML.
 */
export async function renderInDom(element: ReactElement): Promise<DomRenderResult> {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const container = document.createElement('div');
  document.body.appendChild(container);
  let root: Root | null = null;
  await act(async () => {
    root = createRoot(container);
    root.render(element);
  });
  return {
    container,
    unmount: () => {
      act(() => root?.unmount());
      container.remove();
    },
  };
}

/** True when the element or one of its ancestors is removed from the layout. */
export function isHiddenInDom(element: Element): boolean {
  for (let node: Element | null = element; node; node = node.parentElement) {
    if (window.getComputedStyle(node).display === 'none') return true;
  }
  return false;
}

export function getByTextInDom(container: HTMLElement, text: string): HTMLElement {
  const match = [...container.querySelectorAll<HTMLElement>('*')].find(
    (node) => node.childElementCount === 0 && node.textContent === text,
  );
  if (!match) throw new Error(`Text "${text}" not found in the rendered markup`);
  return match;
}

export function getAllByTestIdInDom(container: HTMLElement, testId: string): HTMLElement[] {
  return [...container.querySelectorAll<HTMLElement>(`[data-testid="${testId}"]`)];
}
