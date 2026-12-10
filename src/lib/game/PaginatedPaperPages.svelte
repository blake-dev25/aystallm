<script lang="ts" generics="Block">
  import type { Snippet } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import PaperPage from './PaperPage.svelte';
  import { splitBlocksIntoPages, type MeasuredBlock } from './paper-page-breaks.ts';

  type PaginatedPaperPagesProps = {
    blocks: readonly Block[];
    blockKey: (block: Block) => string;
    keepWithNext: (block: Block) => boolean;
    renderBlock: Snippet<[Block]>;
    firstPageMarginDoodle?: Snippet;
  };

  let {
    blocks,
    blockKey,
    keepWithNext,
    renderBlock,
    firstPageMarginDoodle
  }: PaginatedPaperPagesProps = $props();

  let blockIndicesByPage = $state.raw<number[][] | null>(null);

  const pages = $derived(
    blockIndicesByPage === null
      ? [blocks]
      : blockIndicesByPage.map((blockIndices) =>
          blockIndices.flatMap((blockIndex) => {
            const block = blocks[blockIndex];
            return block === undefined ? [] : [block];
          })
        )
  );

  function measurePageBreaks(measuredBlocksElement: HTMLElement): void {
    const pageContentHeight = measuredBlocksElement.parentElement?.clientHeight ?? 0;
    const blockElements =
      measuredBlocksElement.querySelectorAll<HTMLElement>('[data-paginated-block]');
    const measuredBlocks: MeasuredBlock[] = Array.from(blockElements, (element, blockIndex) => {
      const block = blocks[blockIndex];
      return {
        top: element.offsetTop,
        bottom: element.offsetTop + element.offsetHeight,
        keepWithNext: block !== undefined && keepWithNext(block)
      };
    });
    blockIndicesByPage = splitBlocksIntoPages(measuredBlocks, pageContentHeight);
  }

  const remeasureOnResize: Attachment<HTMLElement> = (measuredBlocksElement) => {
    const observer = new ResizeObserver(() => measurePageBreaks(measuredBlocksElement));
    observer.observe(measuredBlocksElement);
    return () => observer.disconnect();
  };
</script>

<div class="page-measurer" inert>
  <PaperPage measuring>
    <div class="paginated-blocks" {@attach remeasureOnResize}>
      {#each blocks as block (blockKey(block))}
        <div data-paginated-block>{@render renderBlock(block)}</div>
      {/each}
    </div>
  </PaperPage>
</div>

{#each pages as pageBlocks, pageIndex (pageIndex)}
  <PaperPage marginDoodle={pageIndex === 0 ? firstPageMarginDoodle : undefined}>
    <div class="paginated-blocks">
      {#each pageBlocks as block (blockKey(block))}
        <div>{@render renderBlock(block)}</div>
      {/each}
    </div>
  </PaperPage>
{/each}

<style>
  .page-measurer {
    position: absolute;
    width: 0;
    height: 0;
    overflow: hidden;
    visibility: hidden;
  }

  .paginated-blocks {
    display: grid;
    gap: var(--space-4);
  }
</style>
