'use client';
import dynamic from 'next/dynamic';
import {useState,useEffect} from 'react';
import {useOffice} from '../components/useOffice';
import {STATUS,isBusy} from '../components/team';
const OfficeScene=dynamic(()=>import('../components/OfficeScene'),{ssr:false,loading:()=> <div className="scene-loading"><span>✦</span> Opening the office…</div>});
const fmtTime=d=>d?new Intl.DateTimeFormat('en-PH',{timeZone:'Asia/Manila',hour:'2-digit',minute:'2-digit',hour12:true}).format(new Date(d)):'—';
const fmtStamp=d=>d?new Intl.DateTimeFormat('en-PH',{timeZone:'Asia/Manila',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:true}).format(new Date(d)):'Not reported';
export default function Page(){
  const {agents,connection,lastSync,error}=useOffice();
  const [selected,setSelected]=useState('jonatan');
  const [lighting,setLighting]=useState('auto');
  const [command,setCommand]=useState({kind:'reset',id:0});
  const [hideRoster,setHideRoster]=useState(false);
  const [now,setNow]=useState(()=>new Date());
  useEffect(()=>{const timer=setInterval(()=>setNow(new Date()),15000);return()=>clearInterval(timer);},[]);
  const active=agents.filter(a=>isBusy(a.status)).length;
  const idle=agents.filter(a=>a.status==='idle'||a.status==='completed').length;
  const hasLive=connection==='live';
  const statusLabels={live:'Live connection',connecting:'Connecting…',reconnecting:'Reconnecting',disconnected:'Disconnected',unconfigured:'Not connected'};
  const hour=Number(new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Manila',hour:'numeric',hourCycle:'h23'}).format(now));
  const dark=lighting==='night'||(lighting==='auto'&&(hour<6||hour>=18));
  const agent=agents.find(a=>a.agent_id===selected);
  const emit=kind=>setCommand(p=>({kind,id:p.id+1}));
  return <main className={dark?'app night':'app'} suppressHydrationWarning>
    <header className="topbar">
      <div className="brand"><span className="brand-icon"><i/><i/><i/><i/></span><div><div className="eyebrow">YOUR AI WORKSPACE</div><h1>Kyle's Domain<span>.</span></h1></div></div>
      <div className="top-right"><div className="connection"><span className={hasLive?'signal live':'signal'}/>{statusLabels[connection]}</div><div className="time"><span>MANILA</span><strong suppressHydrationWarning>{fmtTime(now)}</strong></div></div>
    </header>
    <section className="workspace">
      <div className="office-panel">
        <div className="room-heading"><div><div className="eyebrow">THE VIRTUAL OFFICE</div><h2>Team floor</h2><p>Six teammates. One shared workspace.</p></div><div className="room-count"><span className="green-dot"/><b>{hasLive?active:'—'}</b> active <span className="dot-sep">·</span> {hasLive?idle:'—'} available</div></div>
        <div className="scene-wrap">
          <OfficeScene agents={agents} connection={connection} selected={selected} onSelect={setSelected} dark={dark} command={command}/>
          {!hasLive&&<div className="scene-notice"><span className="signal"/> {connection==='unconfigured'?'Status provider not configured.':connection==='connecting'?'Getting the latest team status…':'Live status unavailable. Last reported data may be outdated.'} {error&&<span>{error}</span>}</div>}
          <div className="scene-caption"><span className="orbit-hint">Drag to orbit</span><span className="pan-hint">Drag to pan</span> <i/> Scroll to zoom <i/> Click a teammate</div>
        </div>
        <div className="room-bottom"><div className="control-group"><label htmlFor="lighting">☀ &nbsp;Lighting</label><select id="lighting" value={lighting} onChange={e=>setLighting(e.target.value)}><option value="auto">Follow Manila</option><option value="day">Daylight</option><option value="night">Night shift</option></select></div>
          <div className="zoom-controls"><button title="Zoom in" aria-label="Zoom in" onClick={()=>emit('in')}>＋</button><button title="Zoom out" aria-label="Zoom out" onClick={()=>emit('out')}>−</button><button title="Move view left" aria-label="Move view left" onClick={()=>emit('left')}>←</button><button title="Move view right" aria-label="Move view right" onClick={()=>emit('right')}>→</button><button title="Reset view" aria-label="Reset view" onClick={()=>emit('reset')}>↺</button></div></div>
      </div>
      <aside className="sidebar">
        <div className="sidebar-title"><div><div className="eyebrow">TEAM DIRECTORY</div><h2>Who's in office</h2></div><button className="collapse" onClick={()=>setHideRoster(x=>!x)} aria-label={hideRoster?'Show staff':'Hide staff'}>{hideRoster?'▾':'▴'}</button></div>
        {!hideRoster&&<div className="staff-list">{agents.map(a=>{let s=STATUS[a.status];return <button key={a.agent_id} className={'staff-row '+(selected===a.agent_id?'selected':'')} onClick={()=>setSelected(a.agent_id)}><span className="staff-avatar" style={{'--person':a.theme}}><i/><b>{a.display_name.charAt(0)}</b></span><div className="staff-identity"><strong>{a.display_name}</strong><small>{a.role}</small></div><span className="staff-status" style={{'--status':hasLive?s.color:'#778589'}}><i/>{hasLive?s.label:'Unknown'}</span></button>})}</div>}
        {agent&&<div className="detail"><div className="detail-label">SELECTED TEAMMATE <span>↗</span></div><div className="detail-title"><span style={{background:agent.theme}}/>{agent.display_name}</div><div className="detail-role">{agent.job}</div><div className="detail-status"><i style={{background:hasLive?STATUS[agent.status].color:'#778589'}}/>{hasLive?STATUS[agent.status].label:'Status not live'}</div><p>{hasLive?(agent.status==='stale'?'Last reported '+STATUS[agent.reportedStatus].label.toLowerCase()+'. Current activity has not been confirmed.':agent.stage||'Awaiting next assignment.'):agent.updated_at?'Last report: '+agent.stage:'Awaiting a status report from the coordinator.'}</p><div className="detail-time">Last reported: {fmtStamp(agent.updated_at)}</div></div>}
        <div className="feed-note"><span className={hasLive?'signal live':'signal'}/><div><b>{hasLive?'Live status feed':'Status feed offline'}</b><small>Updated: {lastSync?fmtTime(lastSync):'No sync yet'}</small><small>Visual office activities represent reported states.</small></div></div>
      </aside>
    </section>
    <footer className="footer"><div><strong>KD</strong> <span>Made for the team.</span></div><div className="legend"><span><i style={{background:'#7ddcaa'}}/>Working</span><span><i style={{background:'#f3c170'}}/>Reviewing</span><span><i style={{background:'#a5b3b4'}}/>Idle</span><span><i style={{background:'#778589'}}/>Offline</span></div><div>Supabase Realtime <span>·</span> Philippines</div></footer>
  </main>;
}
