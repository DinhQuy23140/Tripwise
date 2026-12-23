import { dropIndex } from '@/lib/dropIndex';

test('finds the row a dragged item lands on', () => {
  const sizes = [50, 50, 100, 50];
  expect(dropIndex(sizes, 0, 20)).toBe(0);
  expect(dropIndex(sizes, 0, 30)).toBe(1);
  expect(dropIndex(sizes, 0, 90)).toBe(1);
  expect(dropIndex(sizes, 0, 101)).toBe(2);
  expect(dropIndex(sizes, 0, 5000)).toBe(3);
  expect(dropIndex(sizes, 3, -60)).toBe(2);
  expect(dropIndex(sizes, 3, -5000)).toBe(0);
});
