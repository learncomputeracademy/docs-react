'use client'

import './workshop.css'

export function EditorStage({children}:{children:React.ReactNode}) {
  return <div className="editor-stage" onPointerMove={event=>{
    if (event.pointerType !== 'mouse') return
    if (event.target instanceof Element && event.target.closest('button')) return
    const stage = event.currentTarget
    const box = stage.getBoundingClientRect()
    stage.style.setProperty('--light', (event.clientX-box.left)/box.width*100+'%')
    stage.style.setProperty('--yaw', ((event.clientX-box.left)/box.width-.5)*10+'deg')
    stage.style.setProperty('--pitch', (.5-(event.clientY-box.top)/box.height)*8+'deg')
  }} onPointerLeave={event=>{
    event.currentTarget.style.removeProperty('--light')
    event.currentTarget.style.removeProperty('--yaw')
    event.currentTarget.style.removeProperty('--pitch')
  }}>
    <div className="editor-window">{children}</div>
  </div>
}
