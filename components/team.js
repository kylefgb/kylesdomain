export const TEAM = [
  {agent_id:'jonatan',display_name:'Jonatan',gender:'Male',style:'executive',role:'Office manager',theme:'#dfad7c',job:'Coordinates the team',spot:'lounge'},
  {agent_id:'official',display_name:'Atlas',gender:'Male',style:'swept',role:'Official sources',theme:'#63a6a4',job:'Verifies first-party information',spot:'coffee'},
  {agent_id:'social',display_name:'Mira',gender:'Female',style:'bob',role:'Social updates',theme:'#cb86a2',job:'Tracks public announcements',spot:'water'},
  {agent_id:'compare',display_name:'Compass',gender:'Male',style:'quiff',role:'Data comparison',theme:'#e8b66d',job:'Reconciles current information',spot:'books'},
  {agent_id:'plan',display_name:'Nova',gender:'Female',style:'ponytail',role:'Edit planning',theme:'#8eb1db',job:'Prepares exact changes',spot:'table'},
  {agent_id:'qa',display_name:'Sage',gender:'Female',style:'bun',role:'Quality assurance',theme:'#9fac7f',job:'Checks formats and outcomes',spot:'plant'}
];
export const STATUS = {
  working:{label:'Working',color:'#7ddcaa'},reviewing:{label:'Reviewing',color:'#f3c170'},
  idle:{label:'Idle',color:'#a5b3b4'},completed:{label:'Completed',color:'#7cb8e9'},
  blocked:{label:'Blocked',color:'#f39b86'},stale:{label:'Unverified',color:'#d6b78f'},offline:{label:'Offline',color:'#778589'}
};
export const isBusy = s => s==='working'||s==='reviewing';
export const normalizeStatus = value => Object.hasOwn(STATUS,value)&&value!=='stale'?value:'offline';
// Visual break activity only. Availability does not imply actual task execution.
export const isAvailable=s=>s==='idle'||s==='completed';
export function breakMotion(elapsed,i){
  const delay=8+i*4;
  if(elapsed<delay)return {progress:0,interacting:false,moving:false};
  const cycleLength=72+i*3;
  const cycle=Math.floor((elapsed-delay)/cycleLength);
  const phase=(elapsed-delay)%cycleLength;
  // Each idle cycle has a stable chance of a visual break; skipped cycles stay seated.
  // This only changes avatar choreography, never the reported live work status.
  const chance=Math.sin((cycle+1)*127.1+(i+1)*311.7)*43758.5453;
  if(cycle!==0 && chance-Math.floor(chance)>.70)return {progress:0,interacting:false,moving:false};
  const progress=phase<10?phase/10:phase<21?1:phase<31?1-(phase-21)/10:0;
  return {progress,interacting:phase>=10&&phase<21,moving:phase<10||(phase>=21&&phase<31),returning:phase>=21&&phase<31,cycle,elapsed:phase};
}

// Playful scripted dialogue is illustrative, never an actual conversation transcript.
const LINES=[
 ["Hey! How’s your break?","Pretty good, thanks!","Catch you later!"],
 ["Coffee break soon?","That sounds nice!","See you around."],
 ["Nice to see you!","Hey, you too!","Enjoy your break."],
 ["Need a stretch?","A little fresh air sounds great.","Back to our desks!"],
 ["Taking a quick break?","Just a few minutes.","Have a good one!"]
];
export function deskVisitSpot(visitor,host){
  const [x,z]=HOME_SEATS[host];
  const candidates=[[x-1.48,z+.12],[x+1.48,z+.12],[x-1.28,z+.72],[x+1.28,z+.72],[x,z+1.55]];
  return candidates.find(q=>clearFloor(...q,visitor)&&walkPath(HOME_SEATS[visitor],q,visitor).length>0)||null;
}
export const SPAR_PAIR=[2,3];
export const SPAR_SPOTS=[[5.80,-2.04],[6.92,-2.04]];
export function manilaClock(timestamp=Date.now()){
  const d=new Date(timestamp+8*3600000),h=d.getUTCHours(),m=d.getUTCMinutes(),sec=d.getUTCSeconds();
  return {hour:(h%12+m/60+sec/3600)*30,minute:(m+sec/60)*6,second:sec*6,h,m};
}
export function socialVisit(t,available,breaks,state,idle=available){
  if(!state.initialized){state.initialized=true;state.next=t+16;state.visit=null;state.round=0;state.sparNext=t+6;state.spar=null;}
  const bothIdle=SPAR_PAIR.every(i=>!!idle[i]&&!!available[i]);
  const sparMap=new Map();
  if(state.spar&&(!bothIdle||t-state.spar.start>=13)){
    for(const i of SPAR_PAIR)if(available[i])breaks.set(i,t);
    if(!bothIdle)state.sparNext=t+20;
    state.spar=null;
  }
  if(bothIdle){
    // Reserve the pair for brief scripted matches; desk visits for other coworkers continue.
    if(state.visit?.pair.some(i=>SPAR_PAIR.includes(i))){
      for(const i of state.visit.pair)if(available[i])breaks.set(i,t);
      state.visit=null;
    }
    if(!state.spar&&t>=state.sparNext){state.spar={start:t};state.sparNext=t+20;}
    if(state.spar){
      const elapsed=t-state.spar.start,chatting=elapsed>=3&&elapsed<8;
      const beat=Math.floor((elapsed-3)/.83),f=((elapsed-3)/.83)%1;
      const punch=chatting?Math.max(0,Math.sin(Math.PI*Math.min(1,Math.max(0,(f-.16)/.52)))):0;
      for(let side=0;side<2;side++){
        const i=SPAR_PAIR[side],leave=side===0?0:.7,ret=side===0?8.7:8,started=elapsed>=leave,returning=elapsed>=ret,attack=chatting&&beat%2===side;
        sparMap.set(i,{social:true,spar:true,side,spot:SPAR_SPOTS[side],face:side===0?-Math.PI/2:Math.PI/2,faceLeft:side===1,interacting:chatting,moving:started&&!chatting&&(elapsed<3||returning),returning,hold:started&&!returning,progress:started&&!returning?1:0,elapsed,punch:attack?punch:0,recoil:chatting&&!attack?punch:0,speaking:attack&&punch>.6,line:attack&&punch>.6?(side===0?'POW!':'BOP!'):''});
      }
    }else{
      for(const i of SPAR_PAIR)sparMap.set(i,{progress:0,interacting:false,moving:false,returning:false});
    }
  }
  if(state.visit){
    const v=state.visit,elapsed=t-v.start;
    if(v.pair.some(i=>!available[i])||elapsed>=32){
      for(const i of v.pair)if(available[i])breaks.set(i,t);state.visit=null;state.next=t+18;
    }else{
      const interacting=elapsed>=10&&elapsed<22,returning=elapsed>=22,turn=Math.floor((elapsed-10)/4);
      return new Map([...sparMap,...v.pair.map((i,side)=>{
        const guest=side===0,host=v.desk&&side===1,spot=v.spots[side],other=v.spots[1-side];
        const face=Math.atan2(-(other[0]-spot[0]),-(other[1]-spot[1]));
        const speaking=interacting&&(turn%2===side);
        return [i,{progress:elapsed<10?elapsed/10:elapsed<22?1:1-(elapsed-22)/10,interacting,moving:!host&&(elapsed<10||returning),returning:!host&&returning,social:true,desk:v.desk,host,side,spot,face,faceLeft:(other[0]-spot[0])*27-(other[1]-spot[1])*25<0,line:speaking?LINES[v.round%LINES.length][Math.min(turn,2)]:"",speaking,elapsed}];
      })]);
    }
  }
  if(t>=state.next){
    const ready=available.flatMap((a,i)=>a&&!sparMap.has(i)&&breaks.has(i)&&!breakMotion(t-breaks.get(i),i).moving&&breakMotion(t-breaks.get(i),i).progress===0?[i]:[]);
    if(ready.length>=2){
      const a=state.round%ready.length,b=(a+1+(state.round%Math.max(1,ready.length-1)))%ready.length;
      const pair=[ready[a],ready[b]],q=state.round%2===1?deskVisitSpot(pair[0],pair[1]):null;
      state.visit={pair,start:t,round:state.round,desk:!!q,spots:q?[q,HOME_SEATS[pair[1]]]:MEETING_SPOTS};state.round++;
      return socialVisit(t,available,breaks,state);
    }
    state.next=t+2;
  }
  return sparMap;
}
// Glass meeting room on the left, employee workstation floor on the right.
export const PARTITION_X=-3.05;
export const GLASS_SECTIONS=[[-4.95,6.05],[4.70,6.25]]; // center Z, length, with an open doorway in between
export const MEETING_TABLE={x:-6.5,z:3.45,w:3.9,d:2.0};
export const MEETING_CHAIRS=[[-7.69,1.72],[-6.50,1.72],[-5.31,1.72],[-7.69,5.18],[-6.50,5.18],[-5.31,5.18]];
export const MEETING_SPOTS=[MEETING_CHAIRS[0],MEETING_CHAIRS[5]];

export const DESK_STYLES=[
  {top:'#394d4f',edge:'#263f41',leg:'#dce9e3',chair:'#806c51',mat:'#bda88d',kind:'executive',width:3.66,monitor:[-.40,.88]},
  {top:'#c5d5cc',edge:'#9fb8ac',leg:'#f0f5ef',chair:'#658276',mat:'#9fb6a2',kind:'research',width:3.52,monitor:[-.40]},
  {top:'#e4d8dc',edge:'#ad929f',leg:'#f4f3ee',chair:'#917183',mat:'#cba2b3',kind:'studio',width:3.52,monitor:[-.40]},
  {top:'#536f76',edge:'#3c575e',leg:'#e5eee9',chair:'#9f885c',mat:'#aababb',kind:'analytics',width:3.52,monitor:[-.40,.88]},
  {top:'#abc7d4',edge:'#719cae',leg:'#edf4f0',chair:'#698298',mat:'#a7bdd2',kind:'planning',width:3.52,monitor:[-.40]},
  {top:'#a5bcaf',edge:'#7b9d8b',leg:'#e7f0e9',chair:'#6d8c65',mat:'#b4c2a5',kind:'quality',width:3.52,monitor:[-.40,.88]}
];
export const DESK_POSITIONS=[[-.35,.05],[-.35,-4.9],[4.10,-4.9],[8.55,-4.9],[4.10,.05],[8.55,.05]];
export const BREAK_SPOTS=[[3.65,6.95],[-8.7,-1.5],[-8.8,3.15],[-7.1,-5.63],[1.55,5.1],[7.4,5.85]];
export const KITCHEN_SPOTS=[[-8.65,.32],[-8.65,1.50]];
export function breakActivity(i,phase){
  const cycle=phase.cycle||0;
  if((i===2&&cycle%2===0)||(cycle>0&&(i+cycle)%3===0))return cycle%2===0?{kind:'fridge',position:[-8.77,5.14],rotation:Math.PI/2,line:'Let’s get a snack!'}:{kind:'snack',position:KITCHEN_SPOTS[i%2],rotation:Math.PI/2,line:'Snack time!'};
  const kinds=['lounge','coffee','water','books','books','plant'],lines=['A little rest.','Coffee time!','Staying hydrated.','A good read.','Quick reading break.','Time to water the plant!'];
  return {kind:kinds[i],position:BREAK_SPOTS[i],rotation:[0,Math.PI/2,Math.PI/2,0,-Math.PI/2,-Math.PI/2][i],line:lines[i]};
}
export const HOME_SEATS=DESK_POSITIONS.map(([x,z])=>[x,z+1.55]);
const rect=(x,z,w,d)=>[x-w/2,z-d/2,x+w/2,z+d/2];
const furnishing=[
  ...DESK_POSITIONS.map(([x,z],i)=>rect(x,z,DESK_STYLES[i].width,1.55)),
  rect(-10.35,-1.5,1.1,2.45),rect(-10.3,.77,1.15,1.94),rect(-10.32,4.87,1.13,1.22),rect(-10.2,3.1,.9,.9),
  rect(-7.1,-7.15,2.9,1.0),rect(3.65,7,3.65,1.22),
  ...GLASS_SECTIONS.map(([z,d])=>rect(PARTITION_X,z,.16,d)),
  rect(MEETING_TABLE.x,MEETING_TABLE.z,MEETING_TABLE.w,MEETING_TABLE.d),
  ...MEETING_CHAIRS.map(([x,z])=>rect(x,z,.87,.92)),
  rect(3.25,4.55,1.9,1.9),rect(1.4,6.1,1.1,1.1),
  rect(5.95,6.75,.86,.86),rect(6.45,7.25,.7,.7),
  ...[[-10,-6.9],[10.2,-6.7],[9.7,6.7],[-10,6.75]].map(([x,z])=>rect(x,z,.9,.9))
];
const chairs=HOME_SEATS.map(([x,z])=>rect(x,z,1.02,.90));
export function clearFloor(x,z,i,space=.31){
  if(x < -10.75+space||x > 10.74-space||z < -7.72+space||z > 7.81-space)return false;
  return ![...furnishing,...chairs.filter((_,j)=>j!==i)].some(([l,t,r,b])=>x>l-space&&x<r+space&&z>t-space&&z<b+space);
}
// Exact segment-versus-expanded-rectangle intersection, including corner grazing.
const lineClear=(a,b,i)=>{
  if(!clearFloor(...a,i)||!clearFloor(...b,i))return false;
  for(const r of [...furnishing,...chairs.filter((_,j)=>j!==i)]){
    let lo=0,hi=1;
    for(let k=0;k<2;k++){
      const low=r[k]-.315,high=r[k+2]+.315,d=b[k]-a[k];
      if(Math.abs(d)<1e-9){if(a[k]<low||a[k]>high){lo=1;hi=0;break;}}
      else{const t0=(low-a[k])/d,t1=(high-a[k])/d;lo=Math.max(lo,Math.min(t0,t1));hi=Math.min(hi,Math.max(t0,t1));if(lo>hi)break;}
    }
    if(lo<=hi)return false;
  }
  return true;
};
// Sofa entry is approached from the unobstructed front; only the assigned seat is a permitted endpoint.
const sofaSeat=BREAK_SPOTS[0],sofaEntry=[3.65,6.02];
const seatAccess=[{seat:sofaSeat,entry:sofaEntry},...MEETING_SPOTS.map(([x,z],j)=>({seat:[x,z],entry:[x,z+(j===0?-.90:.90)]}))];
const inSeatLane=(point,seat,entry)=>Math.abs(point[0]-seat[0])<.09&&point[1]>=Math.min(seat[1],entry[1])-.03&&point[1]<=Math.max(seat[1],entry[1])+.03;
const at=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<.03;
export function walkPath(start,end,i){
  const from=seatAccess.find(({seat,entry})=>at(start,seat)||(!clearFloor(...start,i)&&inSeatLane(start,seat,entry)));
  const to=seatAccess.find(({seat})=>at(end,seat));
  const a=from?from.entry:start,b=to?to.entry:end;
  let path;
  if(lineClear(a,b,i))path=[b];
  else{
    const step=.25,key=(x,z)=>x+','+z,grid=(p)=>[Math.round(p[0]/step),Math.round(p[1]/step)],world=(g)=>g.map(v=>v*step);
    function nearest(p){const [x,z]=grid(p);let best=null,dist=Infinity;for(let dx=-3;dx<=3;dx++)for(let dz=-3;dz<=3;dz++){const q=[x+dx,z+dz],w=world(q),d=Math.hypot(w[0]-p[0],w[1]-p[1]);if(d<dist&&lineClear(p,w,i)){best=q;dist=d;}}return best;}
    const source=nearest(a),dest=nearest(b);
    if(!source||!dest)return [];
    const k0=key(...source),kd=key(...dest),open=[{g:source,c:0,f:Math.hypot(source[0]-dest[0],source[1]-dest[1])}],cost=new Map([[k0,0]]),parent=new Map();let found=false;
    while(open.length){open.sort((a,b)=>b.f-a.f);const cur=open.pop(),k=key(...cur.g);if(cur.c!==cost.get(k))continue;if(k===kd){found=true;break;}
      for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const g=[cur.g[0]+dx,cur.g[1]+dz],kk=key(...g),c=cur.c+Math.hypot(dx,dz);if(c>=(cost.get(kk)??Infinity)||!lineClear(world(cur.g),world(g),i))continue;cost.set(kk,c);parent.set(kk,k);open.push({g,c,f:c+Math.hypot(g[0]-dest[0],g[1]-dest[1])});}
    }
    if(!found)return [];
    const raw=[b];let k=kd;while(k!==k0){raw.push(world(k.split(',').map(Number)));k=parent.get(k);}raw.push(world(source));raw.reverse();
    path=[];let anchor=a;for(let j=0;j<raw.length;){let q=raw.length-1;while(q>j&&!lineClear(anchor,raw[q],i))q--;path.push(raw[q]);anchor=raw[q];j=q+1;}
  }
  return [...(from?[from.entry]:[]),...path,...(to?[to.seat]:[])];
}
export function navigate(state,i,target,dt){
  if(!state.position)state.position=[...HOME_SEATS[i]];
  if(!state.target||!at(state.target,target)){state.target=[...target];state.path=walkPath(state.position,target,i);}
  let remaining=dt*2.65;
  const prev=[...state.position];
  while(state.path?.length&&remaining>0){const q=state.path[0],d=Math.hypot(q[0]-state.position[0],q[1]-state.position[1]);if(d<=remaining){state.position=[...q];state.path.shift();remaining-=d;}else{state.position=state.position.map((v,j)=>v+(q[j]-v)*remaining/d);remaining=0;}}
  const advance=Math.hypot(state.position[0]-prev[0],state.position[1]-prev[1]);state.distance=(state.distance||0)+advance;
  if(advance>.001)state.heading=Math.atan2(-(state.position[0]-prev[0]),-(state.position[1]-prev[1]));
  return {position:state.position,moving:advance>.001,arrived:at(state.position,target),seated:at(state.position,HOME_SEATS[i])||seatAccess.some(({seat})=>at(state.position,seat)),gait:state.distance/1.18*2*Math.PI,heading:state.heading||0};
}
