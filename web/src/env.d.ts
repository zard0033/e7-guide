/// <reference types="vite/client" />

/** web/vite-content.ts 建置時組好的網站資料 */
declare module 'virtual:e7-content' {
  const data: import('./content/sitedata.ts').SiteData;
  export default data;
}
