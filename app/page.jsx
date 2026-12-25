'use client';
import dynamic from 'next/dynamic';
import {useState,useEffect} from 'react';
import {useOffice} from '../components/useOffice';
import {STATUS,isBusy} from '../components/team';
const OfficeScene=dynamic(()=>import('../components/OfficeScene'),{ssr:false,loading:()=> <div className="scene-loading"><span>✦</span> Opening the office…</div>});
const fmtStamp=d=>d&&Number.isFinite(Date.parse(d))?new Intl.DateTimeFormat('en-PH',{timeZone:'Asia/Manila',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:true}).format(new Date(d)):'Not reported';
export default function Page(){
 const {agents,connection,lastSync,error}=useOffice();
 const [selected,setSelected]=useState(null),[lighting,setLighting]=useState('auto'),[command,setCommand]=useState({kind:'reset',id:0}),[menu,setMenu]=useState(false),[meeting,setMeeting]=useState(null),[now,setNow]=useState(()=>new Date());
 useEffect(()=>{const interval=setInterval(()=>setNow(new Date()),15000);return()=>clearInterval(interval)},[]);
 useEffect(()=>{const handler=e=>{if(e.key==='Escape'){setMenu(false);setSelected(null)}};window.addEventListener('keydown',handler);return()=>window.removeEventListener('keydown',handler)},[]);
 const [visitorMode,setVisitorMode]=useState(false),[visitorCommand,setVisitorCommand]=useState({id:0});
 const visitorMove=kind=>setVisitorCommand(c=>({id:c.id+1,kind}));
 useEffect(()=>{if(!visitorMode)return;const key=e=>{if(e.target?.matches?.('input,textarea,select,[contenteditable=true]'))return;const k={w:'up',a:'left',s:'down',d:'right',ArrowUp:'up',ArrowLeft:'left',ArrowDown:'down',ArrowRight:'right'}[e.key.length===1?e.key.toLowerCase():e.key];if(k){e.preventDefault();setVisitorCommand(c=>({id:c.id+1,kind:k}));}};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[visitorMode]);
 const active=agents.filter(a=>isBusy(a.status)).length,hasLive=connection==='live',agent=agents.find(a=>a.agent_id===selected);
 const stateLabels={live:'Live connection',connecting:'Connecting…',reconnecting:'Reconnecting',disconnected:'Disconnected',unconfigured:'Not connected'};
 const hour=Number(new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Manila',hour:'numeric',hourCycle:'h23'}).format(now));
 const dark=lighting==='night'||(lighting==='auto'&&(hour<6||hour>=18));
 const emit=kind=>setCommand(p=>({kind,id:p.id+1}));
 const choose=id=>{setSelected(id);setMenu(true)};
 const fullscreen=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}};
 return <main className={'immersive-office '+(dark?'night':'day')} suppressHydrationWarning>
   <section className="scene-wrap immersive-scene" aria-label="Kyle’s Domain AI office">
     <OfficeScene agents={agents} connection={connection} selected={selected} onSelect={choose} dark={dark} command={command} meeting={meeting} visitorMode={visitorMode} visitorCommand={visitorCommand}/>
     {!hasLive&&<div className="scene-notice"><span className="signal"/> {stateLabels[connection]} {error&&<span>{error}</span>} <span>Live status may be unavailable.</span></div>}
   </section>
   <div className="visitor-tools"><button className="visitor-toggle" aria-pressed={visitorMode} onClick={()=>setVisitorMode(v=>!v)}>{visitorMode?'Exit visitor':'▶ Play as visitor'}</button>{visitorMode&&<><div className="visitor-help">Tap the floor or use WASD / arrows. Tap a teammate to wave (visual only).</div><div className="visitor-pad" aria-label="Visitor movement">{[['up','↑'],['left','←'],['down','↓'],['right','→']].map(([k,label])=><button key={k} className={'visitor-dir '+k} aria-label={'Move visitor '+k} onClick={()=>visitorMove(k)}>{label}</button>)}</div></>}</div>
   <button className="office-menu-button" aria-label={menu?'Close office controls':'Open office controls'} aria-expanded={menu} onClick={()=>{setMenu(x=>!x);if(menu)setSelected(null)}} title="Live status, team and view controls"><span className={hasLive?'signal live':'signal'}/><span>{stateLabels[connection]}</span><span className="office-menu-count">{hasLive?active+' working':'—'}</span><span aria-hidden="true">{menu?'×':'⋯'}</span></button>
   {menu&&<aside className="office-flyout" aria-label="Office controls">
     <div className="office-flyout-title"><strong>Team &amp; view</strong><button aria-label="Close panel" onClick={()=>{setMenu(false);setSelected(null)}}>×</button></div>
     <div className="office-status-summary"><span className={hasLive?'signal live':'signal'}/> {stateLabels[connection]} · {hasLive?active+' working':'Status unknown'}</div>
     <div className="staff-list">{agents.map(a=>{const s=STATUS[a.status];return <button key={a.agent_id} className={'staff-row '+(selected===a.agent_id?'selected':'')} onClick={()=>setSelected(a.agent_id)}><span className="staff-avatar" style={{'--person':a.theme}}><b>{a.display_name.charAt(0)}</b></span><div className="staff-identity"><strong>{a.display_name}</strong><small>{a.role} · {a.gender}</small>{a.task_label&&<small className="agent-task" title={a.task_label}>{a.status==="idle"?"Last: ":""}{a.task_label}</small>}</div><span className="staff-status" style={{'--status':hasLive?s.color:'#778589'}}><i/>{hasLive?s.label:'Unknown'}</span></button>})}</div>
     {agent&&<div className="detail"><div className="detail-title"><span style={{background:agent.theme}}/>{agent.display_name}</div><div className="detail-role">{agent.job} · {agent.gender}</div>{agent.task_label&&<div className="detail-task"><b>{agent.status==="idle"||agent.status==="completed"?"Last task":"Current task"}</b><p>{agent.task_label}</p></div>}<div className="detail-status"><i style={{background:hasLive?STATUS[agent.status].color:'#778589'}}/>{hasLive?STATUS[agent.status].label:'Status not live'}</div><p>{hasLive?(agent.status==='stale'?'Last reported '+STATUS[agent.reportedStatus].label.toLowerCase()+'. Current activity has not been confirmed.':agent.stage||'Awaiting next assignment.'):agent.updated_at?'Last report: '+agent.stage:'Awaiting a status report.'}</p><div className="detail-time">Last reported: {fmtStamp(agent.updated_at)}</div></div>}
     <button className="call-meeting" onClick={()=>{setMeeting({id:Date.now()});setMenu(false);setSelected(null)}} aria-label="Call team meeting">Call team meeting</button><div className="office-view-controls"><label htmlFor="lighting">Lighting</label><select id="lighting" value={lighting} onChange={e=>setLighting(e.target.value)}><option value="auto">Follow Manila</option><option value="day">Daylight</option><option value="night">Night shift</option></select></div>
     <div className="zoom-controls"><button title="Zoom in" aria-label="Zoom in" onClick={()=>emit('in')}>＋</button><button title="Zoom out" aria-label="Zoom out" onClick={()=>emit('out')}>−</button><button title="Move view left" aria-label="Move view left" onClick={()=>emit('left')}>←</button><button title="Move view right" aria-label="Move view right" onClick={()=>emit('right')}>→</button><button title="Reset view" aria-label="Reset view" onClick={()=>emit('reset')}>↺</button><button title="Fullscreen" aria-label="Toggle fullscreen" onClick={fullscreen}>⛶</button></div>
     <div className="office-flyout-note">Last sync: {fmtStamp(lastSync)}<br/>Screens, idle activities and dialogue are illustrative. Status is live when connected.</div>
   </aside>}
 </main>
}
