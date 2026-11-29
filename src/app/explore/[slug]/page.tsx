import {notFound} from "next/navigation";
import HorizonHome from "../../horizon-editorial";
import {chapters,destinations} from "../../horizon-content";
export const dynamicParams=false;
export const generateStaticParams=()=>destinations.map(slug=>({slug}));
type Props={params:Promise<{slug:string}>};
export async function generateMetadata({params}:Props){const {slug}=await params;const c=chapters.find(c=>c.id===slug||c.items.some(i=>i[0]===slug));const i=c?.items.find(i=>i[0]===slug);return {title:(i?.[1]??c?.name??(slug==="news"?"Financial news":"Find a service"))+" | Horizon Finance US",description:i?.[2]??c?.body};}
export default async function Page({params}:Props){const {slug}=await params;if(!destinations.includes(slug))notFound();return <HorizonHome key={slug} slug={slug}/>;}
