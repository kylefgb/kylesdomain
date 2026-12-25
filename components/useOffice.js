'use client';
import {useEffect,useState} from 'react';
import {createClient} from '@supabase/supabase-js';
import {TEAM,normalizeStatus,isBusy} from './team';

const url=process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://gvbvxcchjudahplauriy.supabase.co';
const key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_r7HBVj8WwZK-FVAaR5g25g_IuBucV4R';
const initial=Object.fromEntries(TEAM.map(t=>[t.agent_id,{...t,status:'offline',stage:'No status report yet.',task_label:'',updated_at:null}]));
const stamp=a=>a?.updated_at?Date.parse(a.updated_at):NaN;
const isNewer=(a,b)=>Number.isFinite(stamp(a))&&Number.isFinite(stamp(b))&&stamp(a)<=Date.now()&&stamp(b)<=Date.now()&&stamp(a)>stamp(b);
const normalize=r=>{
  const base=TEAM.find(t=>t.agent_id===r?.agent_id);
  return base?{...base,display_name:r.display_name||base.display_name,role:r.role||base.role,status:normalizeStatus(r.status),stage:r.stage||'',task_label:typeof r.task_label==='string'?r.task_label.slice(0,120):'',updated_at:r.updated_at||null}:null;
};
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
    let generation=0,sequence=0,refreshing=false,pending=false,networkOnline=navigator.onLine,controller;
    let cache={...initial};const pushed=new Map();
    const publish=()=>{if(!disposed){setAgents({...cache});setClock(Date.now());setLastSync(new Date());}};
    const update=(a)=>{
      if(!a||disposed)return;
      const old=cache[a.agent_id];
      // Older event timestamps cannot rewind a confirmed newer report.
      if(isNewer(old,a))return;
      cache={...cache,[a.agent_id]:a};pushed.set(a.agent_id,++sequence);publish();
    };
    const refresh=async()=>{
      if(disposed||!client||!networkOnline)return;
      if(refreshing){pending=true;return;}
      refreshing=true;
      const generationAtStart=generation,sequenceAtStart=sequence;
      controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),15000);
      try{
        const {data,error:readError}=await client.from('office_agent_status').select('agent_id,display_name,role,status,stage,task_label,updated_at').abortSignal(controller.signal);
        // A snapshot from before the most recent subscription is not proof of a live feed.
        if(disposed||generation!==generationAtStart)return;
        if(readError)throw readError;
        const next={...initial};
        for(const r of data||[]){const a=normalize(r);if(a)next[a.agent_id]=a;}
        for(const id of Object.keys(initial)){
          // A push or deletion delivered during this snapshot always wins. Otherwise prefer
          // a reliably newer timestamp already in cache over an older row in the result.
          if((pushed.get(id)||0)>sequenceAtStart||isNewer(cache[id],next[id]))next[id]=cache[id];
        }
        cache=next;publish();setError('');setConnection(subscribed?'live':'reconnecting');
      }catch(e){
        if(disposed||generation!==generationAtStart)return;
        setError('Unable to refresh status records.');setConnection('reconnecting');
      }finally{
        clearTimeout(timeout);controller=undefined;refreshing=false;
        if(pending&&!disposed){pending=false;void refresh();}
      }
    };
    const resume=()=>{
      if(disposed)return;
      networkOnline=navigator.onLine;++generation;setConnection(networkOnline?'reconnecting':'disconnected');setError('');void refresh();
    };
    const visibility=()=>{if(document.visibilityState==='visible')resume();};
    const onOffline=()=>{if(disposed)return;networkOnline=false;++generation;controller?.abort();setConnection('disconnected');setError('Network connection unavailable.');};
    try {
      client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false},realtime:{params:{eventsPerSecond:10}}});
      channel=client.channel('kyles-domain-status')
        .on('postgres_changes',{event:'*',schema:'public',table:'office_agent_status'},(payload)=>{
          if(disposed)return;
          if(payload.eventType==='DELETE'){
            const id=payload.old?.agent_id;if(!Object.hasOwn(initial,id))return;
            cache={...cache,[id]:initial[id]};pushed.set(id,++sequence);publish();
          } else update(normalize(payload.new));
        })
        .subscribe((status)=>{
          if(disposed)return;
          if(status==='SUBSCRIBED'){subscribed=true;resume();}
          else if(status==='CHANNEL_ERROR'||status==='TIMED_OUT'||status==='CLOSED'){
            subscribed=false;++generation;setConnection('reconnecting');setError('Realtime connection interrupted.');
          }
        });
      void refresh();
      interval=setInterval(refresh,30000);
      window.addEventListener('online',resume);window.addEventListener('offline',onOffline);
      document.addEventListener('visibilitychange',visibility);
    }catch(e){setConnection('disconnected');setError('Status feed configuration could not connect.');}
    return ()=>{disposed=true;controller?.abort();clearInterval(interval);window.removeEventListener('online',resume);window.removeEventListener('offline',onOffline);document.removeEventListener('visibilitychange',visibility);if(client&&channel)client.removeChannel(channel);};
  },[]);
  return {agents:TEAM.map(t=>{
    const a=agents[t.agent_id],report=stamp(a);
    const stale=isBusy(a.status)&&(!Number.isFinite(report)||!clock||report>clock||clock-report>20*60*1000);
    return stale?{...a,reportedStatus:a.status,status:'stale'}:a;
  }),connection,lastSync,error};
}
