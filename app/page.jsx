'use client';
import dynamic from 'next/dynamic';
import {useState,useEffect,useRef} from 'react';
import {useOffice} from '../components/useOffice';
import {STATUS,isBusy} from '../components/team';
const OfficeScene=dynamic(()=>import('../components/OfficeScene'),{ssr:false,loading:()=> <div className="scene-loading"><span>✦</span> Opening the office…</div>});
const fmtStamp=d=>d&&Number.isFinite(Date.parse(d))?new Intl.DateTimeFormat('en-PH',{timeZone:'Asia/Manila',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:true}).format(new Date(d)):'Not reported';
function OfficeMusic(){
 const player=useRef(null),enabled=useRef(true),[mode,setMode]=useState('ready');
 useEffect(()=>{let disposed=false;const audio=new Audio(new URL('office-jazz.mp3?v=christmas-swing-2026',window.location.href).href);audio.loop=true;audio.volume=.38;audio.preload='auto';player.current=audio;
 try{enabled.current=localStorage.getItem('office-jazz-muted')!=='yes';}catch{}if(!enabled.current)setMode('muted');
 const start=()=>{if(!enabled.current||disposed||document.hidden)return;audio.play().then(()=>{if(!disposed&&enabled.current)setMode('playing')}).catch(()=>{if(!disposed&&enabled.current)setMode('ready')})};
 const unlock=e=>{if(e.target?.closest?.('.office-music-widget')||!audio.paused)return;start();};
 const visibility=()=>{if(document.hidden){audio.pause();if(enabled.current)setMode('ready')}else start();};
 window.addEventListener('pointerdown',unlock);window.addEventListener('keydown',unlock);document.addEventListener('visibilitychange',visibility);start();
 return()=>{disposed=true;audio.pause();audio.src='';player.current=null;window.removeEventListener('pointerdown',unlock);window.removeEventListener('keydown',unlock);document.removeEventListener('visibilitychange',visibility)}},[]);
 const toggle=()=>{const audio=player.current;if(!audio)return;
 if(mode==='playing'){enabled.current=false;audio.pause();setMode('muted');try{localStorage.setItem('office-jazz-muted','yes')}catch{}}
 else{enabled.current=true;try{localStorage.removeItem('office-jazz-muted')}catch{}audio.play().then(()=>setMode('playing')).catch(()=>setMode('ready'));}
 };
 return <div className="office-music-widget"><button className="office-music" onClick={toggle} aria-label={mode==='playing'?'Mute jazz music':'Play jazz music'} aria-pressed={mode==='playing'} title={mode==='playing'?'Christmas jazz · mute':'Christmas jazz · play'}>{mode==='playing'?'♫ Jazz on':mode==='muted'?'♪ Jazz muted':'♪ Play jazz'}</button><a className="office-music-credit" href="office-jazz.mp3?v=christmas-swing-2026" target="_blank" rel="noopener noreferrer" title="Original holiday swing by Jonatan">Christmas at Kyle’s<br/><span>Original holiday jazz</span></a></div>;
}
export default function Page(){
 const {agents,connection,lastSync,error}=useOffice();
 const [selected,setSelected]=useState(null),[lighting,setLighting]=useState('auto'),[command,setCommand]=useState({kind:'reset',id:0}),[menu,setMenu]=useState(false),[meeting,setMeeting]=useState(null),[now,setNow]=useState(()=>new Date());
 useEffect(()=>{const interval=setInterval(()=>setNow(new Date()),15000);return()=>clearInterval(interval)},[]);
 useEffect(()=>{const handler=e=>{if(e.key==='Escape'){setMenu(false);setSelected(null)}};window.addEventListener('keydown',handler);return()=>window.removeEventListener('keydown',handler)},[]);
 const [visitorMode,setVisitorMode]=useState(false),[visitorCommand,setVisitorCommand]=useState({id:0});const visitorHeld=useRef(new Map());
 const visitorMove=kind=>setVisitorCommand(c=>({id:c.id+1,kind}));
 const clearHeld=()=>visitorHeld.current.clear();
 useEffect(()=>{if(!visitorMode){clearHeld();return;}const keyStarts=new Map();const map={KeyW:'up',KeyA:'left',KeyS:'down',KeyD:'right',ArrowUp:'up',ArrowLeft:'left',ArrowDown:'down',ArrowRight:'right'};const down=e=>{if(e.target?.matches?.('input,textarea,select,[contenteditable=true]'))return;const k=map[e.code]||map[e.key];if(k){e.preventDefault();if(!visitorHeld.current.has('key:'+e.code))keyStarts.set(e.code,performance.now());visitorHeld.current.set('key:'+e.code,k);}};const up=e=>{const k=map[e.code]||map[e.key];if(k){const started=keyStarts.get(e.code);const held=visitorHeld.current.delete('key:'+e.code);keyStarts.delete(e.code);if(held&&started!=null&&performance.now()-started<80)setVisitorCommand(c=>({id:c.id+1,kind:k}));e.preventDefault();}};const hidden=()=>{if(document.hidden)clearHeld();};window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',clearHeld);document.addEventListener('visibilitychange',hidden);return()=>{clearHeld();window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',clearHeld);document.removeEventListener('visibilitychange',hidden)}},[visitorMode]);
 const active=agents.filter(a=>isBusy(a.status)).length,hasLive=connection==='live',agent=agents.find(a=>a.agent_id===selected);
 const stateLabels={live:'Live connection',connecting:'Connecting…',reconnecting:'Reconnecting',disconnected:'Disconnected',unconfigured:'Not connected'};
 const hour=Number(new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Manila',hour:'numeric',hourCycle:'h23'}).format(now));
 const dark=lighting==='night'||(lighting==='auto'&&(hour<6||hour>=18));
 const emit=kind=>setCommand(p=>({kind,id:p.id+1}));
 const choose=id=>{setSelected(id);setMenu(true)};
 const fullscreen=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}};
 return <main className={'immersive-office '+(dark?'night':'day')} suppressHydrationWarning>
   <OfficeMusic/>
   <section className="scene-wrap immersive-scene" aria-label="Kyle’s Domain AI office">
     <OfficeScene agents={agents} connection={connection} selected={selected} onSelect={choose} dark={dark} command={command} meeting={meeting} visitorMode={visitorMode} visitorCommand={visitorCommand} visitorHeld={visitorHeld}/>
     {!hasLive&&<div className="scene-notice"><span className="signal"/> {stateLabels[connection]} {error&&<span>{error}</span>} <span>Live status may be unavailable.</span></div>}
   </section>
   <div className="visitor-tools"><button className="visitor-toggle" aria-pressed={visitorMode} onClick={()=>setVisitorMode(v=>!v)}>{visitorMode?'Exit visitor':'▶ Play as visitor'}</button>{visitorMode&&<><div className="visitor-help">Hold WASD, arrows or the D-pad to walk. Tap objects or chairs to interact; tap teammates to wave. Visual only.</div><div className="visitor-pad" aria-label="Visitor movement">{[['up','↑'],['left','←'],['down','↓'],['right','→']].map(([k,label])=><button key={k} className={'visitor-dir '+k} aria-label={'Move visitor '+k} onPointerDown={e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);visitorHeld.current.set('pad:'+e.pointerId,k);e.currentTarget.dataset.downAt=String(performance.now());}} onPointerUp={e=>{visitorHeld.current.delete('pad:'+e.pointerId);if(performance.now()-Number(e.currentTarget.dataset.downAt||0)<80)visitorMove(k)}} onPointerCancel={e=>visitorHeld.current.delete('pad:'+e.pointerId)} onLostPointerCapture={e=>visitorHeld.current.delete('pad:'+e.pointerId)} onClick={e=>{if(e.detail===0)visitorMove(k)}}>{label}</button>)}</div></>}</div>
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
