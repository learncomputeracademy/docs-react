'use client'

import {useEffect,useState,useMemo} from 'react'
import Link from 'next/link'
import {Keyboard, GraduationCap} from 'lucide-react'
import {TypingTestApp,type StudioView} from './typing-test-app'
import './typing-studio.css'

const rows=['`1234567890-=','qwertyuiop[]\\',"asdfghjkl;'",'zxcvbnm,./']
const shifted='~!@#$%^&*()_+{}|:"<>?'
const plain="`1234567890-=[]\\;',./"
function keyOf(key:string){
  if(key==='\n')return 'Enter'
  const i=shifted.indexOf(key)
  return i<0?key.toLowerCase():plain[i]
}
function Keys({expected}:{expected:string}){
  const [press,mark]=useState({key:'',correct:false})
  useEffect(()=>{
    function down(e:KeyboardEvent){
      if(!(e.target instanceof HTMLInputElement||e.target instanceof HTMLTextAreaElement))return
      if(e.key.length>1&&e.key!=='Enter')return
      mark({key:keyOf(e.key==='Enter'?'\n':e.key),correct:!expected||e.key===expected||(e.key==='Enter'&&expected==='\n')})
    }
    const up=()=>mark({key:'',correct:false})
    window.addEventListener('keydown',down)
    window.addEventListener('keyup',up)
    window.addEventListener('blur',up)
    return ()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',up)}
  },[expected])
  const next=keyOf(expected)
  const shift=expected!==expected.toLowerCase()||shifted.includes(expected)&&!!expected
  function cap(k:string){
    return <kbd key={k} data-next={k===next||(k==='Shift'&&shift)} data-press={press.key===k?(press.correct?'hit':'miss'):undefined}>{k===' '?'space':k}</kbd>
  }
  return <div className="keybed" aria-hidden="true">
    {rows.map((r,i)=><div key={r}>{i>0&&cap(['','Tab','Caps','Shift'][i])}{[...r].map(cap)}{i!==1&&cap(['Delete','','Enter','⇧'][i])}</div>)}
    <div>{cap('Ctrl')}{cap('Alt')}{cap(' ')}{cap('Alt Gr')}{cap('Fn')}</div>
  </div>
}

const samples={
  Python:'def greet(name):\n    return "Hello " + name\n\nprint(greet("world"))',
  JavaScript:'const double = n => n * 2;\nconsole.log(double(21));',
  HTML:'<article>\n  <h1>Hello, world!</h1>\n</article>',
  CSS:'.card {\n  display: grid;\n  gap: 16px;\n}',
  PHP:'<?php\n$name = "Saturn";\necho $name;',
  SQL:'SELECT name, score\nFROM students\nORDER BY score DESC;',
  React:'function Welcome() {\n  return <h1>Hello!</h1>;\n}',
  Terminal:'mkdir website\ncd website\ngit init',
  'বাংলা':'আমি প্রতিদিন একটু একটু করে টাইপ করা শিখছি। আজ আকাশ নীল আর বাতাস বেশ ঠান্ডা।',
}
const graphemes=(value:string)=>Array.from(new Intl.Segmenter('bn',{granularity:'grapheme'}).segment(value.normalize()),p=>p.segment)
function Practice({name,target,keyboard}:{name:string;target:string;keyboard:boolean}){
  const [input,type]=useState('')
  const [start,begin]=useState(0)
  const [elapsed,tick]=useState(0)
  const [errors,count]=useState(0)
  const [composing,compose]=useState(false)
  const bn=name==='বাংলা'
  const goal=graphemes(target),typed=graphemes(input)
  const done=!composing&&input.normalize()===target.normalize()
  useEffect(()=>{
    if(!start||done)return
    const id=setInterval(()=>tick(Date.now()-start),250)
    return ()=>clearInterval(id)
  },[start,done])
  function update(value:string,ime:boolean){
    if(!start)begin(Date.now())
    if(!ime&&!bn&&value.length>input.length&&!target.startsWith(value))count(n=>n+1)
    type(value)
    tick(start?Date.now()-start:0)
  }
  return <section className="practice">
    <div className="practice-head"><strong>{name} · {done?'Complete':'Practice'}</strong><span>{(elapsed/1000).toFixed(1)}s · {typed.length} / {goal.length} {bn?'graphemes':'characters'}</span></div>
    <pre lang={bn?'bn':'en'}>{goal.map((c,i)=><span key={i} data-state={i===typed.length?'next':i>=typed.length?'pending':typed[i]===c?'ok':'miss'}>{c}</span>)}</pre>
    <textarea aria-label="Practice text" autoFocus rows={4} placeholder={bn?'বাংলা কিবোর্ড দিয়ে লিখুন…':'Match the text above, including spaces and line breaks…'} value={input} readOnly={done} spellCheck={false} autoCapitalize="off" autoCorrect="off"
      onCompositionStart={()=>compose(true)} onCompositionEnd={()=>compose(false)}
      onChange={e=>update(e.target.value,composing)} onPaste={e=>e.preventDefault()}/>
    {done&&<p role="status">Complete · {Math.round(goal.length*60000/Math.max(1000,elapsed))} {bn?'graphemes':'characters'}/min {!bn&&' · '+errors+' off-target keystrokes'}</p>}
    {!done&&!bn&&keyboard&&<Keys expected={target[input.length]??''}/>}
    <button onClick={()=>{type('');begin(0);tick(0);count(0)}}>↻ Restart</button>
  </section>
}

export function TypingStudio({locale='en'}:{locale?:'en'|'bn'}){
  const [mode,pick]=useState('English')
  const [theme,paint]=useState('Signature')
  const [keys,show]=useState(true)
  const [weak,setWeak]=useState('')
  const studio=useMemo<StudioView>(()=>({
    dark:theme==='Signature'?undefined:['Carbon','Midnight','Terminal'].includes(theme),
    keyboard:expected=>keys?<Keys expected={expected}/>:null,
    dashboard:({clock,wpm,accuracy,best,progress,streak})=><div className="type-metrics">
      <div><b>{clock}</b><small>{clock.includes(':')?'Elapsed time':clock.endsWith('s')?'Time':'Word'}</small></div>
      <div><b>{wpm}</b><small>WPM</small></div><div><b>{accuracy}%</b><small>Accuracy</small></div>
      <div><b>{streak}</b><small>Streak</small></div>
      <div><b>{best??'—'}</b><small>Best WPM</small></div>
      <progress value={progress||0} max={1}/>
      {!!best&&!!wpm&&<small className="race">{wpm>=best?'+':''}{wpm-best} WPM vs best pace · Blue marker</small>}
    </div>,
    drill:letters=>{setWeak([letters.join(''),letters.slice().reverse().join(''),...letters.map(c=>c.repeat(3))].join(' '));pick('Missed keys')}
  }),[keys,theme])
  return <main className="typing-lab" data-theme={theme}>
    <div className="studio-nav">
      <h1><Keyboard/>Typing Studio</h1>
      <Link href={locale==='bn'?'/bn/typing-test/lessons':'/typing-test/lessons'}><GraduationCap size={18}/>Lessons</Link>
      <button aria-pressed={keys} onClick={()=>show(!keys)}>Keyboard</button>
      <select aria-label="Theme" value={theme} onChange={e=>paint(e.target.value)}>
        {['Signature','Midnight','Carbon','Matcha','Terminal','Lavender','Minimal','Paper'].map(n=><option key={n}>{n}</option>)}
      </select>
    </div>
    <div className="practice-mode">
      <button aria-pressed={mode==='English'} onClick={()=>pick('English')}>English</button>
      <select aria-label="Code practice" value={mode in samples && mode!=='বাংলা'?mode:''} onChange={e=>pick(e.target.value)}>
        <option disabled value="">Code</option>{Object.keys(samples).slice(0,-1).map(n=><option key={n}>{n}</option>)}
      </select>
      <button aria-pressed={mode==='বাংলা'} onClick={()=>pick('বাংলা')}>বাংলা</button>
    </div>
    {mode==='English'?<TypingTestApp locale={locale} studio={studio}/>:<Practice key={mode} name={mode} target={mode==='Missed keys'?weak:samples[mode as keyof typeof samples]} keyboard={keys}/>}
  </main>
}
