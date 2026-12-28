import { HomeContent } from '../home-content'
import { Designs } from './designs'
import type { Locale } from '@/lib/types'

export function Mix({version,locale}:{version:string;locale:Locale}) {
  return <main>{version.slice(1).split('').map((v,i)=>v==='1'
    ? <HomeContent key={i} locale={locale} part={i+1}/>
    : <Designs key={i} version={'v'+v} locale={locale} part={i+1}/>)}</main>
}
