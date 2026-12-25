// Native input handling, not React pointer capture. iOS can cancel touches or
// suppress a pointerup during gestures, and desktop keyup can be lost on focus
// changes. Every hold has a bounded lease and every lifecycle release clears it.
const KEYS={KeyW:'up',KeyA:'left',KeyS:'down',KeyD:'right',ArrowUp:'up',ArrowLeft:'left',ArrowDown:'down',ArrowRight:'right',w:'up',a:'left',s:'down',d:'right'};
const KEY_LEASE=1800, REPEAT_LEASE=1100, PAD_LEASE=5500;
const dirOf=el=>el?.closest?.('[data-visitor-direction]')?.dataset.visitorDirection;
const keyDir=e=>KEYS[e.code]||KEYS[e.key]||KEYS[e.key?.toLowerCase()];
export function installVisitorInput(entries,lastGesture){
 const now=()=>performance.now(),touchIds=new Set(),padIds=new Set(),listeners=[];
 const on=(el,event,fn,opts=true)=>{el.addEventListener(event,fn,opts);listeners.push(()=>el.removeEventListener(event,fn,opts));};
 const clear=()=>{entries.clear();touchIds.clear();padIds.clear();};
 const dropPrefix=prefix=>{for(const id of entries.keys())if(id.startsWith(prefix))entries.delete(id);};
 const lease=(id,d,ms)=>{const before=entries.get(id);entries.set(id,{direction:d,expiresAt:now()+ms,consumed:before?.consumed||false});};
 const keyId=e=>'key:'+(e.code||e.key?.toLowerCase());
 const down=e=>{const d=keyDir(e);if(!d||e.target?.closest?.('input,textarea,select,[contenteditable=true]')||e.altKey||e.ctrlKey||e.metaKey)return;e.preventDefault();lease(keyId(e),d,e.repeat?REPEAT_LEASE:KEY_LEASE);};
 const up=e=>{const d=keyDir(e);if(!d)return;e.preventDefault();const id=keyId(e);if(!entries.delete(id)){for(const [k,v] of entries)if(k.startsWith('key:')&&v.direction===d)entries.delete(k);}};
 const actualTouchSupported='ontouchstart' in window&&navigator.maxTouchPoints>0;
 const touchSync=e=>{const touches=Array.from(e.touches||[]),live=new Set(touches.map(t=>t.identifier));for(const id of [...touchIds])if(!live.has(id)){touchIds.delete(id);entries.delete('touch:'+id);}
  for(const t of touches){if(!touchIds.has(t.identifier))continue;const d=dirOf(document.elementFromPoint(t.clientX,t.clientY));if(!d){entries.delete('touch:'+t.identifier);continue;}const k='touch:'+t.identifier;if(e.type==='touchmove'||!entries.has(k))lease(k,d,PAD_LEASE);}
 };
 const touchStart=e=>{let control=false;for(const t of Array.from(e.changedTouches||[])){const d=dirOf(t.target);if(!d)continue;control=true;touchIds.add(t.identifier);lease('touch:'+t.identifier,d,PAD_LEASE);}
  touchSync(e);if(control){lastGesture.current=Date.now();dropPrefix('pointer:');padIds.clear();if(e.cancelable)e.preventDefault();}
 };
 const touchMove=e=>{if(!touchIds.size)return;lastGesture.current=Date.now();touchSync(e);if(e.cancelable)e.preventDefault();};
 const touchEnd=e=>{const had=touchIds.size>0;touchSync(e);if(had){lastGesture.current=Date.now();for(const t of Array.from(e.changedTouches||[])){touchIds.delete(t.identifier);entries.delete('touch:'+t.identifier);}if(e.cancelable)e.preventDefault();}};
 const touchCancel=e=>{if(touchIds.size)lastGesture.current=Date.now();dropPrefix('touch:');touchIds.clear();};
 const pointerDown=e=>{const d=dirOf(e.target);if(!d||(e.pointerType==='touch'&&actualTouchSupported)||(e.pointerType==='mouse'&&e.button!==0))return;lastGesture.current=Date.now();if(e.cancelable)e.preventDefault();
  // One mouse/pen pointer must replace any stale hold from a previous click.
  if(e.pointerType!=='touch'){dropPrefix('pointer:');padIds.clear();}padIds.add(e.pointerId);lease('pointer:'+e.pointerId,d,PAD_LEASE);
 };
 const pointerMove=e=>{if(!padIds.has(e.pointerId))return;lastGesture.current=Date.now();const k='pointer:'+e.pointerId;if(e.pointerType==='mouse'&&e.buttons===0){padIds.delete(e.pointerId);entries.delete(k);return;}const d=dirOf(document.elementFromPoint(e.clientX,e.clientY));if(d)lease(k,d,PAD_LEASE);else entries.delete(k);};
 const pointerEnd=e=>{if(!padIds.has(e.pointerId))return;lastGesture.current=Date.now();padIds.delete(e.pointerId);entries.delete('pointer:'+e.pointerId);if(e.pointerType==='mouse'){dropPrefix('pointer:');padIds.clear();}};
 const touchOptions={capture:true,passive:false};
 on(window,'keydown',down);on(window,'keyup',up);
 on(window,'touchstart',touchStart,touchOptions);on(window,'touchmove',touchMove,touchOptions);on(window,'touchend',touchEnd,touchOptions);on(window,'touchcancel',touchCancel,touchOptions);
 on(window,'pointerdown',pointerDown);on(window,'pointermove',pointerMove);on(window,'pointerup',pointerEnd);on(window,'pointercancel',pointerEnd);on(window,'lostpointercapture',pointerEnd);
 on(window,'blur',clear);on(window,'pagehide',clear);on(window,'pageshow',clear);on(document,'visibilitychange',clear);on(window,'contextmenu',clear);
 // Mouse leaves the entire viewport without the platform sending pointerup.
 on(document,'pointerleave',e=>{if(!e.relatedTarget&&(e.pointerType==='mouse'||e.pointerType==='pen')){dropPrefix('pointer:');padIds.clear();}});
 return ()=>{clear();listeners.forEach(off=>off());};
}
