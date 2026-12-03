// A6 1920＋捲軸：Chromium 預設帶 --hide-scrollbars，捲軸不佔寬度，要拿掉這個參數才量得到 15px 捲軸下有沒有溢出。
import { test } from '@playwright/test';
import { layoutSuite } from './a06-shared.mjs';

test.use({ launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] } });
layoutSuite({ name: '1920+捲軸', width: 1920, height: 1080, browser: 'chromium', scrollbar: true });
