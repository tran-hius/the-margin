import { describe, expect, it } from 'vitest';
import { SlugUtil } from '../utils/SlugUtil.js';

describe('SlugUtil', () => {
  it('generates clean lowercase ASCII slugs from English titles', () => {
    expect(SlugUtil.generate('Swiss Typography & Grid Systems!')).toBe(
      'swiss-typography-grid-systems',
    );
  });

  it('folds Vietnamese diacritics accurately', () => {
    expect(SlugUtil.generate('Kiến Trúc Phần Mềm Hiện Đại — Độc Lập')).toBe(
      'kien-truc-phan-mem-hien-dai-doc-lap',
    );
  });

  it('collapses repeated separators and trims edges', () => {
    expect(SlugUtil.generate('  ---Hello   World---  ')).toBe('hello-world');
  });
});
