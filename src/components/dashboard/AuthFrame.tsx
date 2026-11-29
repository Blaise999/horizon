"use client";
import type { ReactNode } from "react";
import { Brand } from "./Shell";
import "./dashboard.css";
export function AuthFrame({children}:{children:ReactNode}){return <div className="hd-auth"><aside className="hd-auth-aside"><Brand light/><div style={{position:"relative",zIndex:1}}><div className="hd-eyebrow" style={{color:"#a6b8ff",marginBottom:22}}>HORIZON FINANCE US</div><h1>Account access.</h1><p>Your account activity, requests and correspondence in one place.</p></div><div style={{color:"#8497b8",fontSize:12}}>Horizon Finance US</div></aside><main className="hd-auth-content"><div className="hd-auth-card">{children}</div></main></div>}
