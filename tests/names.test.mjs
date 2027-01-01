// 內文角色名對到哪一隻（web/src/content/names.ts）
import { expect, test } from 'vitest';
import { nameIndex } from '../web/src/content/names.ts';
import { buildSiteData } from '../web/src/content/sitedata.ts';
import { validateContent } from '../web/src/content/validate.ts';
import { iconAssets, loadContent } from './content-load.mjs';

const { content } = validateContent(loadContent(), iconAssets);
const names = nameIndex(buildSiteData(content, iconAssets).heroes, content.aliases);
const codes = (text, prefer) => names.split(text, prefer).flatMap(s => (s.kind === 'hero' ? [s.code] : []));

test('同隊有維德瑞和執行官維德瑞時，各對到自己；只有執行官維德瑞時，簡稱算他', () => {
  expect(codes('執行官維德瑞、維德瑞接著打', ['c2007', 'c1007'])).toEqual(['c2007', 'c1007']);
  expect(codes('維德瑞接著打', ['c2007'])).toEqual(['c2007']);
});

test('屬性開頭的簡稱對到那個屬性的角色', () => {
  expect(codes('水魯特比、光伊莉娜芙、光修里')).toEqual(['c5069', 'c2113', 'c2020']);
});
