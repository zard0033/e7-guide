// @radix-ui/react-dialog 的替身（web/vite.config.ts 的 resolve.alias 指到這裡）。
// cmdk 1.1 用 `import * as` 整包引入 Radix dialog，只為了它的 Command.Dialog，所以沒用到也 tree-shake 不掉；
// 這個站的搜尋面板用 Base UI Dialog（command.tsx），從不畫 Command.Dialog。換成替身後，Radix dialog 連同它的焦點圈、捲動鎖都不進 bundle。
// cmdk 只碰 Root、Portal、Overlay、Content 這四個。真的被畫出來就丟錯，不默默畫成空的。
const unused = (name: string) =>
  function RadixDialogStub(): never {
    throw new Error(`@radix-ui/react-dialog 的 ${name} 被畫出來了：它已換成替身（web/src/search/radix-dialog-stub.ts）。要用 cmdk 的 Command.Dialog，先拿掉 web/vite.config.ts 的 alias`);
  };

export const Root = unused('Root');
export const Portal = unused('Portal');
export const Overlay = unused('Overlay');
export const Content = unused('Content');
