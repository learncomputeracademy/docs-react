'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Columns2, EyeOff, Monitor, Tablet, Smartphone, Palette, SunMoon, SlidersHorizontal } from 'lucide-react'
import { setTheme } from '@/lib/theme'
import './dock.css'

const names = ['Original', 'Workstation', 'Museum', 'Universe']
export default function DesignDock() {
  const path = usePathname()
  const prefix = path.startsWith('/bn') ? '/bn' : ''
  const mix = path.match(/m(\d{4})$/)?.[1]
  const current = mix ? 0 : Number(path.match(/v(\d)$/)?.[1] || 1)
  const [editing, edit] = useState(false)
  const [parts, setParts] = useState((mix || String(current).repeat(4)).split(''))
  const [width, size] = useState(0)
  const [second, compare] = useState(0)
  const [hidden, hide] = useState(false)
  const url = (n:number) => !n ? path : n===1 ? prefix || '/' : prefix+'/preview/v'+n
  const framed = window.self !== window.top
  useEffect(()=>{
    if (framed) return
    function key(e:KeyboardEvent) {
      if (e.target instanceof HTMLElement && e.target.closest('input,textarea,select,[contenteditable]')) return
      if (e.altKey && /^[1-4]$/.test(e.key)) location.assign(url(Number(e.key)))
      if (e.key==='Escape') { size(0);compare(0);hide(false);edit(false) }
    }
    window.addEventListener('keydown',key)
    return ()=>window.removeEventListener('keydown',key)
  })
  if (framed) return null
  function theme() {
    const mode = document.documentElement.classList.contains('dark')?'light':'dark'
    setTheme(mode)
    document.querySelectorAll<HTMLIFrameElement>('.design-frames iframe').forEach(frame=>{
      frame.contentDocument?.documentElement.classList.toggle('dark', mode==='dark')
      frame.contentWindow?.dispatchEvent(new CustomEvent('lca-theme',{detail:{mode}}))
    })
  }
  return <>
    {!!(width || second) && <div className="design-frames">
      {(second?[current,second]:[current]).map((n,i)=><div key={i}>
        <label>{n ? 'V'+n+' · '+names[n-1] : 'Mix '+mix}</label>
        <iframe title={'Preview '+(names[n-1]||'Mix')} src={url(n)} style={{width:width||'100%'}} />
      </div>)}
    </div>}
    <nav className="design-dock" aria-label="Local design preview">
      {hidden?<button title="Show designs" onClick={()=>hide(false)}><Palette size={17}/></button>:<>
        {names.map((name,i)=><a key={name} href={url(i+1)} title={name+' · Alt+'+(i+1)} aria-current={current===i+1?'page':undefined}>V{i+1}</a>)}
        <hr/>
        {([Monitor,Tablet,Smartphone]).map((Icon,i)=><button key={i} title={['Full width','Tablet 768','Phone 390'][i]} aria-pressed={width===[0,768,390][i]} onClick={()=>size([0,768,390][i])}><Icon size={16}/></button>)}
        <button title="Toggle theme" onClick={theme}><SunMoon size={16}/></button>
        <button title="Mix sections" aria-pressed={editing} onClick={()=>edit(!editing)}><SlidersHorizontal size={16}/></button>
        {editing && <div className="mix-options">
          {['Hero','Learning path','Subjects','About'].map((label,i)=><label key={label}>{label}
            <select value={parts[i]} onChange={e=>setParts(parts.map((v,j)=>i===j?e.target.value:v))}>
              {names.map((name,j)=><option key={name} value={j+1}>V{j+1} · {name}</option>)}
            </select>
          </label>)}
          <a href={prefix+'/preview/m'+parts.join('')}>Preview mix ↗</a>
        </div>}
        <button title="Compare" aria-pressed={!!second} onClick={()=>compare(second?0:current===1?2:1)}><Columns2 size={16}/></button>
        {!!second && <select aria-label="Compare with" value={second} onChange={e=>compare(+e.target.value)}>
          {names.map((name,i)=>i+1!==current && <option key={name} value={i+1}>V{i+1}</option>)}
        </select>}
        <button title="Hide controls" onClick={()=>hide(true)}><EyeOff size={16}/></button>
      </>}
    </nav>
  </>
}
