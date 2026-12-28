import { TERMS_TEXT } from './terms.js';

type Block = { t: string; text?: string; items?: string[] };

describe('términos de la constancia', () => {
  it('coinciden con los que muestra la página', async () => {
    const page = new URL('../../../on-set-workshop/src/app/features/legal/legal-content.ts', import.meta.url).href;
    const { TERMS } = (await import(/* @vite-ignore */ page)) as { TERMS: { blocks: Block[] } };
    expect(TERMS_TEXT).toEqual(TERMS.blocks.flatMap((b) => b.items ?? [b.text]));
  });
});
