import { describe, expect, it } from 'vitest';
import { haQuanto } from '../src/lib/tempo';

describe('haQuanto', () => {
  it('escolhe a unidade certa', () => {
    expect(haQuanto(0)).toBe('agora');
    expect(haQuanto(59)).toBe('agora');
    expect(haQuanto(60)).toBe('há 1 min');
    expect(haQuanto(59 * 60 + 59)).toBe('há 59 min');
    expect(haQuanto(3600)).toBe('há 1 h');
    expect(haQuanto(23 * 3600)).toBe('há 23 h');
    expect(haQuanto(24 * 3600)).toBe('há 1 dia');
    expect(haQuanto(5 * 24 * 3600)).toBe('há 5 dias');
  });
});
