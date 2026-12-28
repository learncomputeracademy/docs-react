'use client'

import { useEffect, useRef, useState } from 'react'
import { Pause, Play, Scan, Orbit } from 'lucide-react'
import { SNIPPETS } from './animated-code-snippets'
import type { CodeTokens } from '@/lib/shiki'

export function AnimatedCode({ tokens, bn }: { tokens: CodeTokens[]; bn: boolean }) {
  const [index, choose] = useState(0)
  const [count, type] = useState<number>(SNIPPETS[0].code.length)
  const [paused, pause] = useState(false)
  const [flat, flatten] = useState(false)
  const [visible, show] = useState(false)
  const [hover, highlight] = useState(-1)
  const [replay, restart] = useState(0)
  const stage = useRef<HTMLDivElement>(null)
  const {code, filename} = SNIPPETS[index]
  const done = count >= code.length
  const line = code.slice(0,count).split('\n').length - 1
  const title = paused ? (bn?'চালান':'Play') : (bn?'থামান':'Pause')

  useEffect(() => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const reduce = () => { if (motion.matches) pause(true) }
    reduce()
    motion.addEventListener('change',reduce)
    const observer = new IntersectionObserver(([entry]) => show(entry.isIntersecting))
    observer.observe(stage.current!)
    return () => { observer.disconnect(); motion.removeEventListener('change',reduce) }
  }, [])

  useEffect(() => {
    if (!visible || paused) return
    const timer = setTimeout(() => {
      if (done) {
        restart(0)
        choose((index+1)%SNIPPETS.length)
        type(0)
      } else type(Math.min(count+3,code.length))
    }, done ? 3600 : 55)
    return () => clearTimeout(timer)
  }, [visible, paused, done, count, code, index])

  const planets = index===2 ? Math.min(3,Math.max(0,line-2)) : 1
  const sphere = index!==0 || line>=4
  const paint = index!==0 || line>=8
  const ring = index!==3 || line>=3

  return <div ref={stage} className="orbit-demo" data-flat={flat}>
    <div className="orbit-shell">
      <div className="orbit-bar">
        <span aria-hidden="true" className="lights">● ● ●</span>
        <span>{filename}</span>
        <button aria-label={title} title={title} onClick={()=>pause(!paused)}>{paused?<Play size={16}/>:<Pause size={16}/>}</button>
        <button aria-label={bn?'সমতল দৃশ্য':'Flat view'} aria-pressed={flat} onClick={()=>flatten(!flat)}><Scan size={17}/></button>
      </div>
      <div className="orbit-tabs">
        {['CSS','JavaScript','React','HTML','Python','PHP'].map((name,i)=>
          <button key={name} aria-pressed={i===index} onClick={()=>{restart(0); choose(i); type(SNIPPETS[i].code.length); pause(true)}}>{name}</button>)}
      </div>
      <pre className="orbit-source" onMouseLeave={()=>highlight(-1)}><code>{tokens[index].lines.map((row,i)=>{
        const length = code.split('\n',i).join('\n').length + (i?1:0)
        let remaining = count-length
        return <span key={i} className="orbit-row" onMouseEnter={()=>highlight(i)} data-current={line===i}>
          <span aria-hidden="true">{i+1}</span>
          {row.map((token,j)=>{
            const text = token.content.slice(0,Math.max(0,remaining))
            remaining -= token.content.length
            const color = token.style.match(/--shiki-dark:([^;]+)/)?.[1]
            return text && <span key={j} style={{color}}>{text}</span>
          })}
          {line===i && <i/>}
        </span>
      })}</code></pre>
      <div className="orbit-status"><Orbit size={14}/> {paused ? (bn?'বিরতি':'Paused') : (bn?'স্বয়ংক্রিয়':'Auto play')}</div>
    </div>
    <div className="orbit-preview">
      <div><i/>{bn?'সরাসরি প্রিভিউ':'Live preview'}</div>
      <div className="star-field" data-highlight={hover>=0} data-lang={SNIPPETS[index].lang}>
        {Array.from({length:planets},(_,i)=>
          <button key={i} className="orbit-planet" aria-label={bn?'উপগ্রহের কক্ষপথ দেখুন':'Show moon orbit'} data-round={sphere} data-color={paint}
            onClick={()=>restart(n=>n+1)}>{ring && <span/>}</button>)}
        {((index===1 && done) || replay>0) &&
          <span key={replay} className="moon" onAnimationEnd={()=>{if(index!==1) restart(0)}}/>}
        {index===3 && line>=5 && <strong>Saturn</strong>}
        {index===4 && <div className="moon-output">{done && ['Titan','Rhea','Dione'].map((name,i)=>
          <div key={name}>{i+1}. {name}</div>)}</div>}
        {index===5 && <div className="moon-output">{line>=6 && <b>Saturn</b>}{done && <p>Gas giant</p>}</div>}
      </div>
    </div>
  </div>
}
