import { formatClock, parseClock } from '@/lib/clock';

test('formats and parses clock times', () => {
  expect(formatClock(480)).toBe('08:00');
  expect(parseClock('08:00')).toBe(480);
  expect(parseClock('7:45')).toBe(465);
  for (const text of ['', '8', '08:6', '24:00', '10:60', 'ab:cd']) expect(parseClock(text)).toBeNull();
});
