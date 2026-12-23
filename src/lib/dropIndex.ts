/** Row index under a dragged row: it passes a neighbour once it covers more than half of it. */
export function dropIndex(sizes: number[], from: number, offset: number): number {
  let index = from;
  let left = Math.abs(offset);
  const step = offset < 0 ? -1 : 1;
  while (index + step >= 0 && index + step < sizes.length && left > sizes[index + step] / 2) {
    left -= sizes[index + step];
    index += step;
  }
  return index;
}
