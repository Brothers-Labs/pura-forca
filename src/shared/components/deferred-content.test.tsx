import { Text } from 'react-native';

import {
  getByTextInDom,
  isHiddenInDom,
  renderInDom,
  type DomRenderResult,
} from '../../../tests/helpers/dom-render';

import { DeferredContent } from './deferred-content';

function renderDeferred(isReady: boolean): Promise<DomRenderResult> {
  return renderInDom(
    <DeferredContent isReady={isReady} fallback={<Text>Carregando vitrine</Text>}>
      <Text>Whey Protein</Text>
    </DeferredContent>,
  );
}

describe('DeferredContent', () => {
  let rendered: DomRenderResult | null = null;

  afterEach(() => {
    rendered?.unmount();
    rendered = null;
  });

  it('shows the fallback and keeps the content in the markup, hidden, while not ready', async () => {
    rendered = await renderDeferred(false);

    expect(isHiddenInDom(getByTextInDom(rendered.container, 'Carregando vitrine'))).toBe(false);
    expect(isHiddenInDom(getByTextInDom(rendered.container, 'Whey Protein'))).toBe(true);
  });

  it('shows only the content once ready', async () => {
    rendered = await renderDeferred(true);

    expect(rendered.container.textContent).not.toContain('Carregando vitrine');
    expect(isHiddenInDom(getByTextInDom(rendered.container, 'Whey Protein'))).toBe(false);
  });
});
