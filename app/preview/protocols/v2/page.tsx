import {notFound} from 'next/navigation'
export const metadata = {robots:{index:false,follow:false}}
export default async function Page(){
  if(process.env.NODE_ENV!=='development') notFound()
  const {NetworkLab}=await import('@/components/tools/network-lab')
  return <NetworkLab/>
}
