'use client';
import {useEffect,useState} from 'react';
import {createClient} from '@supabase/supabase-js';
import {TEAM,normalizeStatus} from './team';

const url=process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://gvbvxcchjudahplauriy.supabase.co';
const key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_r7HBVj8WwZK-FVAaR5g25g_IuBucV4R';
const initial=Object.fromEntries(TEAM.map(t=>[t.agent_id,{...t,status:'offline',stage:'No status report yet.',updated_at:null}]));
export function useOffice() {
  const [agents,setAgents]=useState(initial);
  const [connection,setConnection]=useState(url&&key?'connecting':'unconfigured');
  const [lastSync,setLastSync]=useState(null);
  const [error,setError]=useState('');
  const [clock,setClock]=useState(0);
  useEffect(()=>{setClock(Date.now());const timer=setInterval(()=>setClock(Date.now()),30000);return ()=>clearInterval(timer);},[]);
  useEffect(()=>{
    if(!url||!key)return;
    let disposed=false,subscribed=false,client,channel,interval;
    const normalize=(r)=> {
      const base=TEAM.find(t=>t.agent_id===r.agent_id);
      return base ? {...base,display_name:r.display_name||base.display_name,role:r.role||base.role,status:normalizeStatus(r.status),stage:r.stage||'',updated_at:r.updated_at||null} : null;
    };
    const update=(row)=>{
      const a=normalize(row);
      if(!a||disposed)return;
      setAgents(prev=>{
        const old=prev[a.agent_id];
        if(old?.updated_at&&a.updated_at&&Date.parse(old.updated_at)>Date.parse(a.updated_at))return prev;
        return {...prev,[a.agent_id]:a};
      });
      setLastSync(new Date());
    };
    const refresh=async()=>{
      if(disposed||!client)return;
      const {data,error}=await client.from('office_agent_status').select('agent_id,display_name,role,status,stage,updated_at');
      if(disposed)return;
      if(error){setError('Unable to read status records.');setConnection('disconnected');return;}
      setAgents(prev=>{
        const next={...initial};
        for(const r of data||[]){const a=normalize(r);if(a)next[a.agent_id]=a;}
        // Preserve a newer push that arrived during the snapshot.
        for(const [id,a] of Object.entries(prev)){if(a.updated_at&&next[id].updated_at&&Date.parse(a.updated_at)>Date.parse(next[id].updated_at))next[id]=a;}
        return next;
      });
      setError('');
      setLastSync(new Date());
      setConnection(subscribed?'live':'reconnecting');
    };
    try {
      client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false},realtime:{params:{eventsPerSecond:10}}});
      channel=client.channel('kyles-domain-status')
        .on('postgres_changes',{event:'*',schema:'public',table:'office_agent_status'},(payload)=>{
          if(payload.eventType==='DELETE'){
            if(!disposed)setAgents(prev=>({...prev,[payload.old.agent_id]:initial[payload.old.agent_id]||prev[payload.old.agent_id]}));
            setLastSync(new Date());
          } else update(payload.new);
        })
        .subscribe((status)=>{
          if(disposed)return;
          if(status==='SUBSCRIBED'){subscribed=true;refresh();}
          else if(status==='CHANNEL_ERROR'||status==='TIMED_OUT'||status==='CLOSED'){
            subscribed=false;setConnection('reconnecting');
          }
        });
      refresh();
      interval=setInterval(refresh,30000);
    }catch(e){setConnection('disconnected');setError('Status feed configuration could not connect.');}
    return ()=>{disposed=true;clearInterval(interval);if(client&&channel)client.removeChannel(channel);};
  },[]);
  return {agents:TEAM.map(t=>{
    const a=agents[t.agent_id];
    const stale=Boolean(a.updated_at&&clock&&['working','reviewing'].includes(a.status)&&clock-Date.parse(a.updated_at)>20*60*1000);
    return stale?{...a,reportedStatus:a.status,status:'stale'}:a;
  }),connection,lastSync,error};
}
