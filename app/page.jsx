'use client';
import dynamic from 'next/dynamic';
import {useState,useEffect,useRef,useCallback} from 'react';
import {useOffice} from '../components/useOffice';
import {STATUS,isBusy} from '../components/team';
import {installVisitorInput} from '../components/visitorInput';
import {TREE_NOTES} from '../components/treeNotes';
const OfficeScene=dynamic(()=>import('../components/OfficeScene'),{ssr:false,loading:()=> <div className="scene-loading"><span>✦</span> Opening the office…</div>});
const fmtStamp=d=>d&&Number.isFinite(Date.parse(d))?new Intl.DateTimeFormat('en-PH',{timeZone:'Asia/Manila',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:true}).format(new Date(d)):'Not reported';
const OFFICE_TRACKS=[
 {id:'christmas',name:'Christmas at Kyle’s',file:'office-jazz.mp3?v=christmas-swing-2026',style:'Original holiday swing'},
 {id:'snowfall',name:'Snowfall at Midnight',file:'snowfall-midnight.mp3?v=1',style:'Original winter jazz waltz'},
 {id:'cocoa',name:'Cocoa by the Window',file:'cocoa-by-window.mp3?v=1',style:'Original cozy holiday bossa'},
 {id:'starlit',name:'Starlit Avenue',file:'starlit-avenue.mp3?v=1',style:'Original festive piano jazz'}
];
// Birthday tune: Mildred J. Hill, Good-Morning to All, Song Stories for the Kindergarten (1893), public-domain score.
const BIRTHDAY_TRACK={id:'birthday',name:'Happy Birthday!',file:'birthday-song.mp3?v=1',style:'Instrumental · M. J. Hill (1893)'};
function OfficeMusic({birthdayController,birthdayActive,noteOpen}){
 const player=useRef(null),enabled=useRef(true),startRef=useRef(null),switchRef=useRef(null),version=useRef(0),birthday=useRef(false),birthdayNoteOpen=useRef(false),[mode,setMode]=useState('ready'),[trackId,setTrackId]=useState(OFFICE_TRACKS[0].id);
 const track=birthdayActive?BIRTHDAY_TRACK:OFFICE_TRACKS.find(t=>t.id===trackId)||OFFICE_TRACKS[0];
 useEffect(()=>{let disposed=false;let initial=OFFICE_TRACKS[0];try{enabled.current=localStorage.getItem('office-jazz-muted')!=='yes';initial=OFFICE_TRACKS.find(t=>t.id===localStorage.getItem('office-jazz-track'))||initial;}catch{}
 setTrackId(initial.id);const audio=new Audio(new URL(initial.file,window.location.href).href);audio.loop=false;audio.volume=.38;audio.preload='auto';player.current=audio;if(!enabled.current)setMode('muted');
 const start=()=>{if(!enabled.current||disposed||document.hidden||(birthday.current&&!birthdayNoteOpen.current))return;const request=++version.current;audio.play().then(()=>{if(!disposed&&enabled.current&&request===version.current)setMode('playing')}).catch(()=>{if(!disposed&&enabled.current&&request===version.current)setMode('ready')})};startRef.current=start;
 let current=initial.id;const switchTrack=next=>{if(!next||disposed)return;version.current++;audio.pause();audio.src=new URL(next.file,window.location.href).href;audio.load();current=next.id;setTrackId(next.id);try{localStorage.setItem('office-jazz-track',next.id)}catch{}if(enabled.current){setMode('ready');start()}else setMode('muted')};switchRef.current=switchTrack;
 let savedTime=0;
 const birthdayStart=()=>{if(disposed)return;birthdayNoteOpen.current=true;if(!birthday.current){version.current++;savedTime=audio.currentTime;birthday.current=true;audio.pause();audio.loop=true;audio.src=new URL(BIRTHDAY_TRACK.file,window.location.href).href;audio.load();setMode(enabled.current?'ready':'muted');}start();};
 const birthdayPause=()=>{if(disposed||!birthday.current)return;birthdayNoteOpen.current=false;version.current++;audio.pause();setMode(enabled.current?'ready':'muted');};
 const birthdayStop=()=>{if(!birthday.current||disposed)return;version.current++;birthday.current=false;birthdayNoteOpen.current=false;audio.pause();audio.loop=false;const saved=OFFICE_TRACKS.find(t=>t.id===current)||initial;audio.src=new URL(saved.file,window.location.href).href;audio.load();try{audio.currentTime=savedTime}catch{}setMode(enabled.current?'ready':'muted');start();};
 birthdayController.current={start:birthdayStart,pause:birthdayPause,stop:birthdayStop};
 const advance=()=>{if(birthday.current){setMode(enabled.current?'ready':'muted');return;}switchTrack(OFFICE_TRACKS[(OFFICE_TRACKS.findIndex(t=>t.id===current)+1)%OFFICE_TRACKS.length]);};audio.addEventListener('ended',advance);
 const unlock=e=>{if(birthday.current||e.target?.closest?.('.office-music-widget')||!audio.paused)return;start();};
 const visibility=()=>{if(document.hidden){version.current++;audio.pause();if(enabled.current)setMode('ready')}else start();};window.addEventListener('pointerdown',unlock);window.addEventListener('keydown',unlock);document.addEventListener('visibilitychange',visibility);start();
 return()=>{disposed=true;version.current++;audio.pause();audio.src='';audio.removeEventListener('ended',advance);birthdayController.current=null;player.current=null;startRef.current=null;switchRef.current=null;window.removeEventListener('pointerdown',unlock);window.removeEventListener('keydown',unlock);document.removeEventListener('visibilitychange',visibility)}},[]);
 const selectSong=e=>{if(birthday.current)return;const next=OFFICE_TRACKS.find(t=>t.id===e.target.value);if(next&&next.id!==trackId)switchRef.current?.(next)};
 const toggle=()=>{const audio=player.current;if(!audio)return;if(mode==='playing'){version.current++;enabled.current=false;audio.pause();setMode('muted');try{localStorage.setItem('office-jazz-muted','yes')}catch{}}else{enabled.current=true;try{localStorage.removeItem('office-jazz-muted')}catch{}startRef.current?.();}};
 return <div className="office-music-widget"><div className="office-music-row"><button className="office-music" onClick={toggle} disabled={birthdayActive&&!noteOpen} aria-label={birthdayActive&&!noteOpen?'Open a note to hear birthday music':mode==='playing'?(birthdayActive?'Mute birthday music':'Mute jazz music'):(birthdayActive?'Play birthday music':'Play jazz music')} aria-pressed={mode==='playing'} title={birthdayActive?'Birthday music':mode==='playing'?'Mute Christmas jazz':'Play Christmas jazz'}>{birthdayActive?(!noteOpen?'♪ Open a note':mode==='playing'?'♫ Birthday on':mode==='muted'?'♪ Birthday muted':'♪ Play birthday'):mode==='playing'?'♫ Jazz on':mode==='muted'?'♪ Jazz muted':'♪ Play jazz'}</button>{!birthdayActive&&<select className="office-track-select" aria-label="Select Christmas jazz song" value={trackId} onChange={selectSong}>{OFFICE_TRACKS.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select>}</div><a className="office-music-credit" href={track.file} target="_blank" rel="noopener noreferrer" title={birthdayActive?'Public-domain melody, 1893 score':'Original jazz by Jonatan · '+track.name}>{track.name}<br/><span>{track.style}</span></a></div>;
}
function TreeNoteReader({note,onClose,birthdayActive}){
 const ref=useRef(null);
 useEffect(()=>{const el=ref.current;if(el&&!el.open)el.showModal();return()=>{if(el?.open)el.close();}},[]);
 const index=TREE_NOTES.indexOf(note)+1;
 return <dialog ref={ref} className={"tree-note-reader"+(birthdayActive?" birthday-reader":"")} aria-labelledby="note-title" aria-describedby="note-body" onCancel={e=>{e.preventDefault();onClose()}} onClick={e=>{if(e.target===e.currentTarget)onClose()}}>
  <article className="tree-note-paper" style={{"--note-color":note.color}}>
   <button className="tree-note-close" aria-label="Close note" onClick={onClose} autoFocus>×</button>
   <span className="tree-note-kicker">{birthdayActive?"HAPPY BIRTHDAY! · ":"THE WHITE ROOM · "}NOTE {index} OF {TREE_NOTES.length}</span>
   <h2 id="note-title">{note.title}</h2><p id="note-body">{note.body}</p>
   <button className="tree-note-return" onClick={onClose}>Return to the tree</button>
  </article>
 </dialog>;
}
export default function Page(){
 const {agents,connection,lastSync,error}=useOffice();
 const [selected,setSelected]=useState(null),[lighting,setLighting]=useState('auto'),[command,setCommand]=useState({kind:'reset',id:0}),[menu,setMenu]=useState(true),[meeting,setMeeting]=useState(null),[now,setNow]=useState(null);
 useEffect(()=>{setNow(new Date());const interval=setInterval(()=>setNow(new Date()),15000);return()=>clearInterval(interval)},[]);
 useEffect(()=>{const handler=e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]')){setMenu(false);setSelected(null)}};window.addEventListener('keydown',handler);return()=>window.removeEventListener('keydown',handler)},[]);
 const [visitorMode,setVisitorMode]=useState(true),[visitorPerspective,setVisitorPerspective]=useState(false),[visitorCommand,setVisitorCommand]=useState({id:0});const visitorHeld=useRef(new Map()),lastPadPointer=useRef(0);
 const [treeNote,setTreeNote]=useState(null),[rendererKind,setRendererKind]=useState('loading'),[birthdayActive,setBirthdayActive]=useState(false),[birthdayFinal,setBirthdayFinal]=useState(false);const birthdayController=useRef(null);
 const onRendererChange=useCallback(kind=>{setRendererKind(kind);if(kind!=='3d')setVisitorPerspective(false)},[]);
 const openTreeNote=useCallback(id=>{const note=TREE_NOTES.find(n=>n.id===id);if(!note)return;visitorHeld.current.clear();birthdayController.current?.start();setBirthdayActive(true);if(note.id==='letter-6')setBirthdayFinal(true);setTreeNote(note)},[]);
 const closeTreeNote=useCallback(()=>{visitorHeld.current.clear();birthdayController.current?.pause();setTreeNote(null)},[]);
 const onRoomChange=useCallback(location=>{if(location!=='white'){birthdayController.current?.stop();setBirthdayActive(false);setBirthdayFinal(false);setTreeNote(null);}},[]);
 const visitorMove=kind=>setVisitorCommand(c=>({id:c.id+1,kind}));
 const clearHeld=()=>visitorHeld.current.clear();
 useEffect(()=>{if(!visitorMode||treeNote){clearHeld();return;}return installVisitorInput(visitorHeld.current,lastPadPointer);},[visitorMode,treeNote]);
 const active=agents.filter(a=>isBusy(a.status)).length,hasLive=connection==='live',agent=agents.find(a=>a.agent_id===selected);
 const stateLabels={live:'Live connection',connecting:'Connecting…',reconnecting:'Reconnecting',disconnected:'Disconnected',unconfigured:'Not connected'};
 const hour=now?Number(new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Manila',hour:'numeric',hourCycle:'h23'}).format(now)):12;
 const dark=lighting==='night'||(lighting==='auto'&&(hour<5||hour>=19));
 const emit=kind=>setCommand(p=>({kind,id:p.id+1}));
 const choose=id=>{setSelected(id);setMenu(true)};
 const fullscreen=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}};
 return <main className={'immersive-office '+(dark?'night':'day')+(menu?' menu-open':'')} suppressHydrationWarning>
   <OfficeMusic birthdayController={birthdayController} birthdayActive={birthdayActive} noteOpen={!!treeNote}/>
   <section className="scene-wrap immersive-scene" aria-label="Kyle’s Domain AI office">
     <OfficeScene agents={agents} connection={connection} selected={selected} onSelect={choose} dark={dark} command={command} meeting={meeting} visitorMode={visitorMode} visitorPerspective={visitorPerspective} visitorCommand={visitorCommand} visitorHeld={visitorHeld} onReadNote={openTreeNote} birthdayActive={birthdayActive} birthdayFinal={birthdayFinal} onRoomChange={onRoomChange} onRendererChange={onRendererChange}/>
     {!hasLive&&<div className="scene-notice"><span className="signal"/> {stateLabels[connection]} {error&&<span>{error}</span>} <span>Live status may be unavailable.</span></div>}
   </section>
   <div className="visitor-tools"><button className="dashboard-toggle" aria-label={menu?'Close dashboard':'Open dashboard'} aria-expanded={menu} onClick={()=>{setMenu(x=>!x);if(menu)setSelected(null)}}><span aria-hidden="true">▦</span> {menu?'Close Dashboard':'Dashboard'}</button><button className="visitor-toggle" aria-pressed={visitorMode} onClick={()=>{clearHeld();setVisitorMode(v=>!v);setVisitorPerspective(false);setTreeNote(null);onRoomChange('office')}}>{visitorMode?'Exit visitor':'▶ Play as visitor'}</button>{visitorMode&&<><button className="visitor-camera" aria-label="First-person camera" aria-pressed={visitorPerspective} disabled={rendererKind!=='3d'} title={rendererKind==='2d'?'First person requires a 3D-capable browser':undefined} onClick={()=>{clearHeld();setVisitorPerspective(v=>!v)}}>{rendererKind==='2d'?'◉ 3D view unavailable':visitorPerspective?"◈ Overview":"◉ First person"}</button><div className="visitor-help">{visitorPerspective?"WASD or D-pad to walk. Drag to look around; tap objects to interact. Walk through the entrance to visit the white room.":"Hold WASD, arrows or the D-pad to walk; release to stop. Walk through the entrance to visit the white room. Tap objects to interact."}</div><div className="visitor-pad" aria-label="Visitor movement">{[['up','↑'],['left','←'],['down','↓'],['right','→']].map(([k,label])=><button key={k} className={'visitor-dir '+k} aria-label={'Move visitor '+k} data-visitor-direction={k} onClick={e=>{if(e.detail===0&&Date.now()-lastPadPointer.current>450)visitorMove(k)}}>{label}</button>)}</div></>}</div>
   <button className="office-menu-button" aria-label={menu?'Close office controls':'Open office controls'} aria-expanded={menu} onClick={()=>{setMenu(x=>!x);if(menu)setSelected(null)}} title="Live status, team and view controls"><span className={hasLive?'signal live':'signal'}/><span>{stateLabels[connection]}</span><span className="office-menu-count">{hasLive?active+' working':'—'}</span><span aria-hidden="true">{menu?'×':'⋯'}</span></button>
   {menu&&<aside className="office-flyout" aria-label="Office controls">
     <div className="office-flyout-title"><strong>Team &amp; view</strong><button aria-label="Close panel" onClick={()=>{setMenu(false);setSelected(null)}}>×</button></div>
     <div className="office-status-summary"><span className={hasLive?'signal live':'signal'}/> {stateLabels[connection]} · {hasLive?active+' working':'Status unknown'}</div>
     <div className="staff-list">{agents.map(a=>{const s=STATUS[a.status];return <button key={a.agent_id} className={'staff-row '+(selected===a.agent_id?'selected':'')} onClick={()=>setSelected(a.agent_id)}><span className="staff-avatar" style={{'--person':a.theme}}><b>{a.display_name.charAt(0)}</b></span><div className="staff-identity"><strong>{a.display_name}</strong><small>{a.role} · {a.gender}</small>{a.task_label&&<small className="agent-task" title={a.task_label}>{a.status==="idle"?"Last: ":""}{a.task_label}</small>}</div><span className="staff-status" style={{'--status':hasLive?s.color:'#778589'}}><i/>{hasLive?s.label:'Unknown'}</span></button>})}</div>
     {agent&&<div className="detail"><div className="detail-title"><span style={{background:agent.theme}}/>{agent.display_name}</div><div className="detail-role">{agent.job} · {agent.gender}</div>{agent.task_label&&<div className="detail-task"><b>{agent.status==="idle"||agent.status==="completed"?"Last task":"Current task"}</b><p>{agent.task_label}</p></div>}<div className="detail-status"><i style={{background:hasLive?STATUS[agent.status].color:'#778589'}}/>{hasLive?STATUS[agent.status].label:'Status not live'}</div><p>{hasLive?(agent.status==='stale'?'Last reported '+STATUS[agent.reportedStatus].label.toLowerCase()+'. Current activity has not been confirmed.':agent.stage||'Awaiting next assignment.'):agent.updated_at?'Last report: '+agent.stage:'Awaiting a status report.'}</p><div className="detail-time">Last reported: {fmtStamp(agent.updated_at)}</div></div>}
     <button className="call-meeting" onClick={()=>{setMeeting({id:Date.now()});setMenu(false);setSelected(null)}} aria-label="Call team meeting">Call team meeting</button><div className="office-view-controls"><label htmlFor="lighting">Lighting</label><select id="lighting" value={lighting} onChange={e=>setLighting(e.target.value)}><option value="auto">Follow Manila (5 AM–7 PM)</option><option value="day">Daylight</option><option value="night">Night shift</option></select></div>
     <div className="zoom-controls"><button title="Zoom in" aria-label="Zoom in" onClick={()=>emit('in')}>＋</button><button title="Zoom out" aria-label="Zoom out" onClick={()=>emit('out')}>−</button><button title="Move view left" aria-label="Move view left" onClick={()=>emit('left')}>←</button><button title="Move view right" aria-label="Move view right" onClick={()=>emit('right')}>→</button><button title="Reset view" aria-label="Reset view" onClick={()=>emit('reset')}>↺</button><button title="Fullscreen" aria-label="Toggle fullscreen" onClick={fullscreen}>⛶</button></div>
     <div className="office-flyout-note">Last sync: {fmtStamp(lastSync)}<br/>Screens, idle activities and dialogue are illustrative. Status is live when connected.</div>
   </aside>}
   {treeNote&&<TreeNoteReader note={treeNote} birthdayActive={birthdayActive} onClose={closeTreeNote}/>}
 </main>
}
