import { Html } from '@/blocks/Html.tsx';
import './teams.css';

/** 打法一行一件事（content 用 <br> 分行）；不編號，免得看成順序 */
export function PlayList({ html }: { html: string }) {
  return <ul className="play-list">{html.split('<br>').map((x, i) => <li key={i}><Html html={x} /></li>)}</ul>;
}
