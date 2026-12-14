"use client";
import type { ReactNode } from 'react';
import EditorialWordmark from "@/components/EditorialWordmark";
import Link from 'next/link';
import { ArrowLeft, LockKeyhole } from 'lucide-react';
import './dashboard.css';
import styles from './auth-polish.module.css';
type Mode='signin'|'recovery'|'verify'|'profile';
const copy={signin:{title:'Welcome back.',step:'01 / 02 · Sign in'},recovery:{title:'Account recovery.',step:'Account recovery'},verify:{title:'Verify your email.',step:'02 / 02 · Verification'},profile:{title:'Create your profile.',step:'Profile setup'}};
export function AuthFrame({children,mode='profile'}:{children:ReactNode;mode?:Mode}){const c=copy[mode];return <div className={`hd-auth ${styles.frame}`}><aside className={styles.aside}><EditorialWordmark className={styles.brand}/><div className={styles.story}><h1>{c.title}</h1></div><div className={styles.asideFooter}>Horizon</div></aside><main className={styles.main}><header className={styles.top}><div className={styles.mobileBrand}><EditorialWordmark className={styles.brand}/></div><Link href="/" className={styles.back}><ArrowLeft size={15}/> Back to home</Link><span className={styles.step}><LockKeyhole size={14}/> {c.step}</span></header><div className={styles.center}><section className={`hd-auth-card ${styles.card}`}><div style={{background:"#bce6ff",color:"#04112c",padding:"12px 16px",borderRadius:12,marginBottom:20,textAlign:"center"}}><strong style={{fontSize:20}}>Product preview</strong><br/>Use test credentials only. No real banking services.</div>{children}</section></div><footer className={styles.footer}><span>Horizon Finance US</span></footer></main></div>}
