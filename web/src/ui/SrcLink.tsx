// 出處連結（plan.js:7-9）：網址開新分頁並標 epic7tools，其他是站內條目 id。養成順序與首頁共用。
export function SrcLink({ id, label = '出處' }: { id: string; label?: string }) {
  return /^https?:/.test(id)
    ? <a className="src-link" href={id} target="_blank" rel="noopener" title="粉絲站資料，官方只公布截圖">epic7tools</a>
    : <a className="src-link" href={`#${id}`}>{label}</a>;
}
