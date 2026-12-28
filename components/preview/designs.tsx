import { getSidebarTree, getSiteSettings, type SidebarCategory } from '@/lib/content'
import { SUBJECT_GROUPS } from '@/lib/subject-groups'
import { CATEGORY_ICONS } from '@/lib/category-icons'
import { t } from '@/lib/i18n'
import type { Locale } from '@/lib/types'
import { ArrowUpRight, ArrowDownRight } from 'lucide-react'
import { ContinueButton, ProgressLine, CategoryProgress } from '../continue-learning'
import { SubjectFilter } from '../subject-filter'
import { Studio, Sculpture, Cosmos } from './scenes'
import './designs.css'

export async function Designs({version,locale,part}:{version:string;locale:Locale;part?:number}) {
  const Page = part ? "div" : "main"
  const [all,settings] = await Promise.all([getSidebarTree(locale),getSiteSettings('home')])
  const cats = all.filter(c=>c.docs.length)
  const s=t(locale), bn=locale==='bn', prefix=bn?'/bn':''
  const copy = (settings[locale]??{}) as Record<string,string>
  const paths=cats.flatMap(c=>c.docs.map(d=>d.path))
  const groups:{key:string;label:string;items:SidebarCategory[]}[]=SUBJECT_GROUPS.map(g=>({
    key:g.key,label:g.label[locale],items:g.slugs.flatMap(slug=>cats.filter(c=>c.slug===slug))
  })).filter(g=>g.items.length)
  const extra=cats.filter(c=>!groups.some(g=>g.items.includes(c)))
  if(extra.length)groups.push({key:'more',label:bn?'আরও':'More',items:extra})
  const steps=groups.map(g=>({id:g.key,name:g.label,subjects:g.items.map(c=>c.title).join(' · ')}))
  const first=(cats.find(c=>c.slug==='basics')??cats[0])?.docs[0]
  const studio=version==='v2', museum=version==='v3'
  const heading=studio?(bn?['কোড লিখুন।','গড়ে তুলুন।']:['Write code.','Make things.']):museum?(bn?['ওয়েব তৈরির','শিল্প।']:['The art of','building.']):(bn?['জ্ঞানের','মহাকাশ।']:['A universe','of skills.'])
  return <Page className={'design '+version} lang={locale}>
    {(!part || part === 1) && <section className="scene">
      <div className="canvas">
        <div className="pitch">
          <small>{studio?'01 / WORKSPACE':museum?'FIG. 01  —  DIGITAL STUDIES':'LCA  /  MISSION 01'}</small>
          <h1>{copy.heroTitle1||heading[0]} <em>{copy.heroTitle2||heading[1]}</em></h1>
          <p>{copy.heroSub||(bn?s.heroSub:studio?'Learn web development by building. Start with the little robot on this page, then write your first program.':museum?'Explore design, code and the craft of making websites. A free collection of lessons in English and Bengali.':'Choose a planet to explore a subject group, or begin with the basics. Every lesson is free.')}</p>
          <div className="actions">{first&&<ContinueButton startHref={prefix+'/'+first.path} prefix={prefix} locale={locale}/>}
            <a href="#subjects">{s.browseSubjects} <ArrowDownRight size={16}/></a>
          </div>
          <ProgressLine paths={paths} prefix={prefix} locale={locale} subjectTitles={Object.fromEntries(cats.map(c=>[c.slug,c.title]))} fallback={s.freeLessonsSubjects(paths.length,cats.length)}/>
        </div>
        {studio?<Studio bn={bn}/>:museum?<Sculpture bn={bn}/>:<Cosmos steps={steps}/>}
      </div>
    </section>}
    {(!part || part === 2) && <section className="tracks canvas">
      <small>{studio?'02 / ROADMAP':museum?'FIG. 02  —  CHAPTERS':'LCA  /  FLIGHT PLAN'}</small>
      <h2>{bn?'শেখার পথ':studio?'Your build sequence':museum?'The syllabus':'Chart your course'}</h2>
      <div>{steps.map((step,i)=><a key={step.id} href={'#group-'+step.id} className="path-key-design">
        <b>0{i+1}</b><strong>{step.name}</strong><span>{step.subjects}</span><ArrowDownRight size={20}/>
      </a>)}</div>
    </section>}
    {(!part || part === 3) && <section id="subjects" className="canvas scroll-mt-24">
      <div className="directory-top"><h2>{s.subjectsTitleA}</h2><SubjectFilter placeholder={s.searchSubjects(cats.length)} emptyText={s.noSubjectMatch}/></div>
      {groups.map(g=><div key={g.key} data-subject-group id={'group-'+g.key} className="shelf scroll-mt-24">
        <h3>{g.label}</h3>
        <div>{g.items.map(c=>{
          const Icon=CATEGORY_ICONS[c.slug]
          return <div data-subject={(c.title+' '+c.slug).toLowerCase()} key={c.id}>
            <a href={prefix+'/'+c.slug}>{Icon&&<Icon className="size-6"/>}<span>{c.title}<small><CategoryProgress paths={c.docs.map(d=>d.path)} label={c.docs.length===1?s.lesson:s.lessons}/></small></span><ArrowUpRight size={16}/></a>
          </div>
        })}</div>
      </div>)}
    </section>}
    {(!part || part === 4) && <section className="closing"><div className="canvas"><h2>{copy.aboutBandTitle||s.aboutBandTitle}</h2><p>{copy.aboutBandBody||s.aboutBandBody}</p><a href="https://learncomputer.in">{s.aboutBandCta} ↗</a></div></section>}
  </Page>
}
