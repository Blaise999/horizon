"use client";
import { useCallback,useEffect,useRef,useState } from "react";
import { getCustomerData, type CustomerData } from "@/libs/horizon";
import { useWorkspaceProfile } from "./useWorkspaceProfile";
export function useCustomer(){
 const {profile}=useWorkspaceProfile();
 const id=profile?.id;
 const [data,setData]=useState<CustomerData|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState("");
 const version=useRef(0);
 const refresh=useCallback(async()=>{
   if(!id)return;
   const n=++version.current;setError("");setLoading(true);
   try{const value=await getCustomerData();if(n===version.current&&value.profile.id===id)setData(value)}
   catch(e){if(n===version.current)setError(e instanceof Error?e.message:"Could not fetch account data.")}
   finally{if(n===version.current)setLoading(false)}
 },[id]);
 useEffect(()=>{setData(null);setError("");if(id)void refresh();return()=>{version.current++}},[id,refresh]);
 return {data:data?.profile.id===id?data:null,loading:!id||loading,error,refresh};
}
