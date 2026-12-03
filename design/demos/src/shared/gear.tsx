import { Fragment } from 'react'
import { artIcon, setIcon, slotIcon, type Gear } from './data'

const SLOTS = [['neck', '項鍊', 'necklace'], ['ring', '戒指', 'ring'], ['boots', '鞋子', 'boots']] as const

/** 配裝內容：套裝、神器、目標、主屬性。外框由各方向自己畫 */
export function GearBody({ g }: { g: Gear }) {
  return (
    <div className="gear-body">
      {g.builds.map(b => (
        <section className="build" key={b.name}>
          <header className="build-h">
            <h4>{b.name}</h4>
            <span className="build-use">{b.use}</span>
          </header>
          <dl className="build-grid">
            <div className="brow">
              <dt>套裝</dt>
              <dd className="sets">
                {b.sets.map((s, i) => (
                  <span className="set" key={i}>
                    {s.opts.map((o, j) => (
                      <Fragment key={o}>
                        {j > 0 && <span className="or">或</span>}
                        <span className="set-one"><img src={setIcon(o)} width={22} height={22} alt="" />{o}</span>
                      </Fragment>
                    ))}
                    <span className="set-n">{s.note || `${s.n} 件`}</span>
                  </span>
                ))}
              </dd>
            </div>
            <div className="brow">
              <dt>神器</dt>
              <dd className="art">
                {b.artIcon && <img src={artIcon(b.artIcon)} width={28} height={28} alt="" />}
                <span>{b.art}</span>
              </dd>
            </div>
            <div className="brow">
              <dt>目標</dt>
              <dd className="tgt">
                {b.tgt.map(([k, v]) => (
                  <span className="stat" key={k}><span className="k">{k}</span><span className="v">{v}</span></span>
                ))}
              </dd>
            </div>
            {b.main && (
              <div className="brow">
                <dt>主屬性</dt>
                <dd className="bmain">
                  {SLOTS.map(([k, zh]) => b.main?.[k] && <span key={k}><b>{zh}</b>{b.main[k]}</span>)}
                  <span className="src-tag">Game8</span>
                </dd>
              </div>
            )}
          </dl>
          <p className="why">{b.why}</p>
        </section>
      ))}
      {g.mains.length > 0 && (
        <section className="mains">
          <h4>主屬性</h4>
          <div className="mains-scroll">
            <table>
              <thead>
                <tr>
                  <th scope="col">出處</th>
                  {SLOTS.map(([k, zh, f]) => (
                    <th scope="col" key={k}><img src={slotIcon(f)} width={18} height={18} alt="" />{zh}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {g.mains.map(m => (
                  <Fragment key={m.src + m.build}>
                    <tr>
                      <th scope="row">
                        <a href={m.url} target="_blank" rel="noopener noreferrer">{m.src}</a>
                        <span className="mains-build">{m.build}</span>
                      </th>
                      <td>{m.neck ?? '—'}</td>
                      <td>{m.ring ?? '—'}</td>
                      <td>{m.boots ?? '—'}</td>
                    </tr>
                    {m.note && (
                      <tr className="mains-note"><td colSpan={4}>{m.note}</td></tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      {g.author.map(a => (
        <p className="author" key={a.text}>
          <a href={a.url} target="_blank" rel="noopener noreferrer">{a.who}</a>
          {a.text}
        </p>
      ))}
    </div>
  )
}
