export type MeasuredBlock = {
  top: number;
  bottom: number;
  keepWithNext: boolean;
};

function splitOffTrailingKeepWithNext(
  pageBlockIndices: readonly number[],
  blocks: readonly MeasuredBlock[]
): { staying: number[]; movingToNextPage: number[] } {
  let splitAt = pageBlockIndices.length;
  while (splitAt > 1) {
    const lastIndex = pageBlockIndices[splitAt - 1];
    if (lastIndex === undefined || !blocks[lastIndex]?.keepWithNext) {
      break;
    }
    splitAt--;
  }
  return {
    staying: pageBlockIndices.slice(0, splitAt),
    movingToNextPage: pageBlockIndices.slice(splitAt)
  };
}

export function splitBlocksIntoPages(
  blocks: readonly MeasuredBlock[],
  pageContentHeight: number
): number[][] {
  const pages: number[][] = [];
  let currentPage: number[] = [];
  let currentPageTop = 0;
  blocks.forEach((block, index) => {
    if (currentPage.length > 0 && block.bottom - currentPageTop > pageContentHeight) {
      const { staying, movingToNextPage } = splitOffTrailingKeepWithNext(currentPage, blocks);
      pages.push(staying);
      currentPage = movingToNextPage;
      const firstMovedIndex = movingToNextPage[0];
      currentPageTop =
        firstMovedIndex === undefined ? block.top : (blocks[firstMovedIndex]?.top ?? block.top);
    }
    if (currentPage.length === 0) {
      currentPageTop = block.top;
    }
    currentPage.push(index);
  });
  if (currentPage.length > 0) {
    pages.push(currentPage);
  }
  return pages;
}
