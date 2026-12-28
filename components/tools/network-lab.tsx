'use client'

import {useCallback,useEffect,useState} from 'react'
import {useReducedMotion} from 'motion/react'
import {Network, Play, Pause, Maximize, RotateCcw, SkipBack, SkipForward, Library, Radio, X} from 'lucide-react'
import {Browser} from './protocols-demo'
import {ProtocolScene} from './protocols-scene'
import {Inspector} from './protocols-inspector'
import {FIRST_LESSONS,loadAllLessons} from '@/lib/protocols/lessons'
import type {Lesson} from '@/lib/protocols/net'
import {pvs} from '@/lib/protocols-i18n'
import './network-lab.css'

const routes = [
  {title:'Open a website',ids:['dns','tcp','https'],question:'Which protocol looks up the server address?',answer:'dns'},
  {title:'Join Wi-Fi',ids:['wifi','dhcp','dns'],question:'Which protocol assigns a local address?',answer:'dhcp'},
  {title:'Send an email',ids:['dns','smtp','imap'],question:'Which protocol sends mail?',answer:'smtp'},
]

export function NetworkLab({locale='en'}:{locale?:'en'|'bn'}){
  const bn=locale==='bn', s=pvs(locale)
  const [lessons,load]=useState(FIRST_LESSONS)
  const [id,choose]=useState('dhcp')
  const [open,toggle]=useState(false)
  const [wide,expand]=useState(false)
  const [route,setRoute]=useState(-1)
  const [answer,check]=useState('')
  useEffect(()=>{
    const sync=()=>choose(location.hash.slice(1)||'dhcp')
    const esc=(e:KeyboardEvent)=>{if(e.key==='Escape'){expand(false);toggle(false)}}
    sync()
    window.addEventListener('hashchange',sync)
    window.addEventListener('keydown',esc)
    loadAllLessons().then(load)
    return ()=>{window.removeEventListener('hashchange',sync);window.removeEventListener('keydown',esc)}
  },[])
  const lesson=lessons.find(l=>l.id===id)??lessons[0]
  const track=routes[route]
  const sequence=track?.ids.flatMap(k=>lessons.filter(l=>l.id===k))??[]
  const next=sequence[sequence.indexOf(lesson)+1]
  function select(k:string){location.hash=k;choose(k);toggle(false)}
  return <main className="netlab" data-wide={wide}>
    <header>
      <h1><Network/> {bn?'নেটওয়ার্ক ল্যাব':'Network Lab'}</h1>
      <button onClick={()=>toggle(!open)}><Library size={16}/>{s.protocol}</button>
      <select aria-label="Scenario" value={route} onChange={e=>{
        const i=+e.target.value
        setRoute(i);check('')
        if(i>=0)select(routes[i].ids[0])
      }}>
        <option value={-1}>{bn?'নিজে দেখুন':'Explore freely'}</option>
        {routes.map((r,i)=><option key={i} value={i}>{bn?['ওয়েবসাইট খুলুন','Wi-Fi সংযোগ','ইমেল পাঠান'][i]:r.title}</option>)}
      </select>
      <button aria-label="Presentation mode" aria-pressed={wide} onClick={()=>expand(!wide)}>{wide?<X/>:<Maximize size={17}/>}</button>
    </header>
    {track&&<div className="trip">{sequence.map((item,i)=><button key={item.id} aria-pressed={item===lesson} onClick={()=>select(item.id)}>{i+1} · {item.name}</button>)}</div>}
    <div className="netbody" data-open={open}>
      <aside><Browser lessons={lessons} current={lesson.id} locale={locale} onPick={k=>{setRoute(-1);select(k)}}/></aside>
      <div className="min-w-0">
        <Simulation locale={locale} lesson={lesson} key={lesson.id}/>
        {track&&<section className="trip">
          {next?<button onClick={()=>select(next.id)}>{bn?'পরবর্তী':'Continue to'} {next.name} →</button>:<>
            <strong>{bn?['কোন প্রোটোকল সার্ভারের ঠিকানা খুঁজে দেয়?','কোন প্রোটোকল স্থানীয় ঠিকানা দেয়?','কোন প্রোটোকল ইমেল পাঠায়?'][route]:track.question}</strong>
            {sequence.map(l=><button key={l.id} aria-pressed={answer===l.id} onClick={()=>check(l.id)}>{l.name}</button>)}
            <span role="status">{answer && (answer===track.answer?(bn?'সঠিক!':'Correct!'):(bn?'আবার চেষ্টা করুন':'Try again'))}</span>
          </>}
        </section>}
      </div>
    </div>
  </main>
}

function Simulation({lesson,locale}:{lesson:Lesson;locale:'en'|'bn'}){
  const bn=locale==='bn', s=pvs(locale)
  const [i,move]=useState(0)
  const [run,replay]=useState(0)
  const [playing,play]=useState(false)
  const [paused,freeze]=useState(false)
  const [speed,rate]=useState(1)
  const [follow,focus]=useState(false)
  const [zoom,scale]=useState(1)
  const [lost,drop]=useState(false)
  const [arrived,land]=useState(false)
  const [layer,inspect]=useState(0)
  const reduced=!!useReducedMotion()
  const step=lesson.steps[i], last=lesson.steps.length-1
  const go=useCallback((n:number,auto=false,loss=false)=>{
    freeze(false);play(auto);move(n);land(false);drop(loss);inspect(0);replay(k=>k+1)
  },[])
  const done=useCallback(()=>land(true),[])
  useEffect(()=>{
    if(!playing || (step.to&&!arrived))return
    const timer=setTimeout(()=>i<last?go(i+1,true):play(false),(step.to?1600:2500)/speed)
    return ()=>clearTimeout(timer)
  },[playing,step,arrived,speed,i,last,go])
  useEffect(()=>{
    const key=(e:KeyboardEvent)=>{
      if((e.target as HTMLElement).closest('select,input,textarea,button'))return
      if(e.key==='ArrowRight'&&i<last)go(i+1)
      if(e.key==='ArrowLeft'&&i>0)go(i-1)
    }
    window.addEventListener('keydown',key)
    return ()=>window.removeEventListener('keydown',key)
  },[go,i,last])
  const topo=lesson.topo
  return <>
    <div className="netgrid">
      <section className="viewer">
        <div className="netbar">
          <strong>{lesson.name}</strong><span>{lesson.tagline[locale]}</span>
          <button aria-pressed={follow} onClick={()=>focus(!follow)}>{follow?s.whole:s.follow}</button>
          <select aria-label="Zoom" value={zoom} onChange={e=>scale(+e.target.value)}>
            {[1,1.25,1.5,2].map(z=><option key={z} value={z}>{z===1?(bn?'পুরো দৃশ্য':'Fit'):100*z+'%'}</option>)}
          </select>
        </div>
        <div className="netcanvas"><div style={{width:zoom*100+'%',height:zoom*100+'%'}}>
          <ProtocolScene topo={topo} paused={paused} step={lost?{...step,lost:true}:step} sceneKey={lesson.id} runKey={run} speed={speed} locale={locale} lostText={s.lost} follow={follow} reduced={reduced} arrived={arrived} onDone={done} label={step.title[locale]}/>
        </div></div>
        <div className="scrub">{lesson.steps.map((st,n)=><button key={n} title={st.title[locale]} aria-label={st.title[locale]} data-past={n<=i} onClick={()=>go(n)}/>)}</div>
        <div className="transport">
          <button title={s.prev} disabled={!i} onClick={()=>go(i-1)}><SkipBack size={16}/></button>
          <button className="go" onClick={()=>{
            if(lost)go(i,true)
            else if(i===last&&!playing&&!paused)go(0,true)
            else {freeze(playing);play(!playing)}
          }}>{playing?<Pause size={16}/>:<Play size={16}/>}{playing?s.pause:s.play}</button>
          <button title={s.next} disabled={i===last} onClick={()=>go(i+1)}><SkipForward size={16}/></button>
          <button title={s.replay} onClick={()=>go(i)}><RotateCcw size={16}/></button>
          <button onClick={()=>go(0)}>{s.restart}</button>
          <select aria-label="Speed" value={speed} onChange={e=>{rate(+e.target.value);go(i,playing,lost)}}>
            {[0.5,1,1.5,2,3].map(n=><option key={n} value={n}>{n}×</option>)}
          </select>
        </div>
        <div className="caption" aria-live="polite">
          <small>{s.step} {i+1} / {last+1}</small>
          <h2>{lost?(bn?'প্যাকেট হারানোর উদাহরণ':'Simulated packet loss'):step.title[locale]}</h2>
          <p>{lost?(bn?'প্যাকেটটি গন্তব্যে পৌঁছায়নি। আবার পাঠিয়ে দেখুন।':'The packet stops before its destination. The normal sequence is paused. Retry to see the expected delivery.'):step.body[locale]}</p>
          {step.to&&!step.lost&&<button className="loss" onClick={()=>go(i,false,!lost)}>{lost?(bn?'আবার পাঠান':'Retry delivery'):(bn?'প্যাকেট হারালে কী হয়':'Simulate packet loss')}</button>}
        </div>
      </section>
      <section className="netsteps">
        <small><Radio size={16}/> {s.steps}</small>
        {lesson.steps.map((st,n)=><button key={n} aria-current={n===i?'step':undefined} onClick={()=>go(n)}>
          <b>{String(n+1).padStart(2,'0')}</b><span>{st.title[locale]}{st.to&&<small>{lesson.topo.nodes[st.from].label[locale]} → {lesson.topo.nodes[st.to].label[locale]}</small>}</span>
        </button>)}
        {step.layers&&<div className="packet-stack">
          <small>{bn?'প্যাকেটের স্তর':'PACKET LAYERS'}</small>
          {step.layers.map((l,n)=><button key={n} aria-pressed={layer===n} onClick={()=>inspect(n)}>{l.name} <span>{l.fields.length} fields</span></button>)}
          <p>{step.layers[layer]?.fields.map(f=>f.name).join(' · ')}</p>
        </div>}
      </section>
    </div>
    <section className="netinspect"><h2>{s.inspector}</h2>
      {step.layers?<Inspector key={i} layers={step.layers} locale={locale}/>:<p>{s.noPacket}</p>}
      <p className="mt-3 text-xs text-muted-foreground">{s.captureNote}</p>
      <details><summary>{bn?'পরিচিতি':'About'} {lesson.name}</summary>{lesson.intro[locale]}</details>
    </section>
  </>
}
