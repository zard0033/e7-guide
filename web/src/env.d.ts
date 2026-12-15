/// <reference types="vite/client" />

/** web/vite-content.ts 輸出的網站資料 JSON 檔名（相對於 BASE_URL；build 是 assets/content-<hash>.json） */
declare module 'virtual:e7-content' {
  const file: string;
  export default file;
}
