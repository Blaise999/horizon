import Link from "next/link";
export function HorizonMark({size=44}:{size?:number}) {
 return <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true" focusable="false"><path d="M9 18 22 24V51L9 57V18ZM55 18 42 24V51L55 57V18Z" fill="currentColor"/><path d="M4 42Q32 24 60 42" stroke="#A58A55" strokeWidth="4"/><path d="M22 34a10 10 0 0 1 20 0" fill="#A58A55"/><path d="M32 3v13M25.5 9.5h13" stroke="#A58A55" strokeWidth="2"/></svg>;
}
export default function HorizonIdentity({light=false}:{light?:boolean}) {
 return <Link href="/" aria-label="Horizon Finance US home" className="horizon-identity" style={{display:"inline-flex",alignItems:"center",gap:9,textDecoration:"none",color:light?"#fff":"#14283c",flexShrink:0}}><HorizonMark/><span style={{display:"grid",gap:4,lineHeight:1}}><span style={{fontFamily:"Georgia, 'Times New Roman', serif",fontSize:28,fontWeight:400,letterSpacing:"-.045em"}}>Horizon</span><small style={{fontFamily:"Arial,sans-serif",fontSize:8,fontWeight:600,letterSpacing:".24em",color:light?"#d0ba8e":"#76613d"}}>FINANCE US</small></span></Link>;
}
