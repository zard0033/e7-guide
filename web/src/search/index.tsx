// 搜尋（計畫 3.7）：殼從這裡收搜尋面板（web/src/shell/mounts.ts）。
import type { MountModule } from '@/shell/mounts.ts';
import { SearchPanel } from './SearchPanel.tsx';

export const mount: MountModule = { search: SearchPanel };
