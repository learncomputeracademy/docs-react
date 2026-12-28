'use client'

import {useState} from 'react'
import {RotateCcw,ArrowDownRight} from 'lucide-react'

export function Studio({bn}:{bn:boolean}) {
  const [color,set]=useState('#ff752e')
  const [round,shape]=useState(26)
  const [happy,smile]=useState(true)
  return <div className="studio">
    <div className="studio-title"><span>● ● ●</span> robot.css <button aria-label="Reset" onClick={()=>{set('#ff752e');shape(26);smile(true)}}><RotateCcw size={16}/></button></div>
    <div className="robot-pad">
      <button aria-label={bn?'মুখ বদলান':'Change expression'} className="robot" style={{backgroundColor:color,borderRadius:round}} onClick={()=>smile(!happy)}>
        <span><i/><i/><b>{happy?'◡':'—'}</b></span>
      </button>
      <small>● LIVE</small>
    </div>
    <div className="console">
      <b>.robot {'{'}</b>
      <label>background: <span>{color};</span><input type="color" value={color} onChange={e=>set(e.target.value)}/></label>
      <label>border-radius: <span>{round}px;</span><input type="range" value={round} max={70} onChange={e=>shape(+e.target.value)}/></label>
      <b>{'}'}</b>
    </div>
  </div>
}

export function Sculpture({bn}:{bn:boolean}) {
  const [angle,rotate]=useState(36)
  return <div className="sculpture">
    <svg viewBox="0 0 520 480" role="img" aria-label={bn?'ঘূর্ণমান রেখাচিত্র':'A twisted ribbon of elliptical lines'}>
      <g transform={`rotate(${angle-55} 260 240)`}>
        {Array.from({length:96},(_,i)=>{
          const t=2*Math.PI*i/96
          const x=260+138*Math.cos(t), y=240+116*Math.sin(t)
          return <ellipse key={i} cx={x} cy={y} rx={105} ry={45} transform={`rotate(${i*3.75+angle+42*Math.sin(t*3)} ${x} ${y})`} fill="none" stroke={i<68?'#ff580b':'currentColor'} strokeWidth="2.25"/>
        })}
      </g>
    </svg>
    <label>{bn?'ঘোরান':'Rotate'} <input type="range" value={angle} max={180} onChange={e=>rotate(+e.target.value)}/>{angle}°</label>
  </div>
}

const locations=[[23,27],[73,18],[87,55],[61,83],[17,71],[46,9]]
const colors=['#ff973e','#bc9bff','#56c2ff','#ef6d91','#60dcb8','#ffe0a1']
export function Cosmos({steps}:{steps:{id:string;name:string;subjects:string}[]}) {
  const [active,pick]=useState(0)
  return <div className="cosmos">
    <div className="map">
      <span className="sun-core"/>
      {steps.map((s,i)=><button key={s.id} aria-pressed={i===active} onClick={()=>pick(i)} style={{left:locations[i][0]+'%',top:locations[i][1]+'%'}}>
        <i style={{backgroundColor:colors[i]}}/>{s.name}
      </button>)}
    </div>
    {steps[active]&&<a href={'#group-'+steps[active].id} className="path-key-design" aria-live="polite">
      <strong>{steps[active].name}</strong><span>{steps[active].subjects}</span><ArrowDownRight/>
    </a>}
  </div>
}
