import { expect, it, vi } from 'vitest';
vi.mock('server-only', () => ({}));
const { covers } = await import('../lib/calibres');

it('matches one calibre against the way Citizen groups them', () => {
  expect(covers('B020/B030', 'b030')).toBe(true);
  expect(covers('B110～B119', 'B114')).toBe(true);
  expect(covers('B110～B119', 'B120')).toBe(false);
  expect(covers('051x (excluding 0510)', '0512')).toBe(true);
  expect(covers('051x (excluding 0510)', '0510')).toBe(false);
  expect(covers('B023', 'B0')).toBe(false);
});
