import type { HTMLAttributes, ReactNode } from 'react';

/**
 * 介面標示的外框（計畫 3.2）：樣張 C 另加的字（可組／缺 N、還沒有、配裝小標、前、這章用到誰、章節編號的報讀前綴…）
 * 放在有 id 的元素裡時，一律包在這裡面。它帶 data-chrome，tests/baseline/chrome-selectors.json 會把它排除在文字比對之外。
 * 放在 id 元素外面的標示不必包。
 */
export function Chrome({ as: Tag = 'span', children, ...rest }: { as?: 'span' | 'div' | 'p' | 'aside'; children?: ReactNode } & HTMLAttributes<HTMLElement>) {
  return <Tag data-chrome="" {...rest}>{children}</Tag>;
}
