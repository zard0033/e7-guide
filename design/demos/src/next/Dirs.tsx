import { NextShell } from './Next'
import './next.css'
import './d.css'
import './e.css'
import './f.css'

export function DirD() {
  return <NextShell root="dir-d" brand={<><span className="n-brand-word">E7 LOOKBOOK</span><span className="n-brand-sub">第七史詩・原石鑄界</span></>} />
}

export function DirE() {
  return <NextShell root="dir-e" brand={<><span className="n-brand-word">原石鑄界攻略</span><span className="n-brand-sub">第七史詩</span></>} />
}

export function DirF() {
  return <NextShell root="dir-e dir-f" brand={<><span className="n-brand-word">E7 GUIDE</span><span className="n-brand-sub">第七史詩・原石鑄界</span></>} />
}
