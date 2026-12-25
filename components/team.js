export const TEAM = [
  {agent_id:'jonatan',display_name:'Jonatan',gender:'Male',style:'executive',role:'Office manager',theme:'#dfad7c',job:'Coordinates the team',spot:'lounge'},
  {agent_id:'official',display_name:'Atlas',gender:'Male',style:'swept',role:'Official sources',theme:'#63a6a4',job:'Verifies first-party information',spot:'coffee'},
  {agent_id:'social',display_name:'Mira',gender:'Female',style:'bob',role:'Email management',theme:'#cb86a2',job:'Reviews and prioritizes incoming email',spot:'water'},
  {agent_id:'compare',display_name:'Compass',gender:'Male',style:'quiff',role:'Pamasahe research',theme:'#e8b66d',job:'Researches and verifies Pamasahe routes',spot:'books'},
  {agent_id:'plan',display_name:'Nova',gender:'Female',style:'ponytail',role:'Pamasahe QA and publishing',theme:'#8eb1db',job:'Checks and publishes route updates',spot:'table'},
  {agent_id:'qa',display_name:'Sage',gender:'Female',style:'bun',role:'Pamasahe route editing',theme:'#9fac7f',job:'Edits Pamasahe schedules and fares',spot:'plant'}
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
export function manilaClock(timestamp=Date.now()){
  const d=new Date(timestamp+8*3600000),h=d.getUTCHours(),m=d.getUTCMinutes(),sec=d.getUTCSeconds();
  return {hour:(h%12+m/60+sec/3600)*30,minute:(m+sec/60)*6,second:sec*6,h,m};
}
export const GAME_SEATS=[[.42,6.95],[2.48,6.95]];
export const GAME_KINDS=['Rally','Puzzle duel','Star arcade','Table tennis'];
export const TRASH_SPOT=[-8.85,-3.70];
// The standing horse is farther into the entrance area, clear of the door and all desk routes.
export const HORSE_CENTER=[-6.30,-3.00],HORSE_PET_SPOT=[-4.90,-3.00],HORSE_PET_TARGET=[-5.50,1.46,-3.00];
export const TV_POSITION=[1.45,3.24];
export function horsePetTarget(position){const x=position[0]-HORSE_CENTER[0],z=position[1]-HORSE_CENTER[1];return x>.65?HORSE_PET_TARGET:[HORSE_CENTER[0]+.04,1.10,HORSE_CENTER[1]+Math.sign(z||1)*.30];}
export const HORSE_ROAM_LOOP=[HORSE_CENTER,[-7.40,-4.40],[-5.60,-4.25],[-4.75,-3.10],[-5.25,-1.35],[-7.10,-.85],[-7.55,-2.00],HORSE_CENTER];
// The horse wanders on a checked furniture-free loop. It is intentionally not
// a collision obstacle or peer for employee/visitor navigation.
export function horseRoam(state,t,dt,hold=false,reduced=false){
 if(!state.position){Object.assign(state,{position:[...HORSE_CENTER],heading:0,distance:0,next:t+11,round:0,path:[],visited:[HORSE_CENTER],pauseUntil:0,returning:false});}
 const home=()=>Math.hypot(state.position[0]-HORSE_CENTER[0],state.position[1]-HORSE_CENTER[1])<.025;
 if((hold||reduced)&&state.path.length&&!state.returning){
   state.returning=true;state.pauseUntil=0;
   if(state.visited.length<5)state.path=[...state.visited].reverse().map(q=>[...q]);
 }
 if(!hold&&!reduced&&!state.path.length&&home()&&t>=state.next){
   const sample=Math.sin((state.round+1)*97.23)*43758.5453,choose=state.round===0||sample-Math.floor(sample)<.70;state.round++;
   if(choose){const route=state.round%2?HORSE_ROAM_LOOP:[...HORSE_ROAM_LOOP].reverse();state.path=route.slice(1).map(q=>[...q]);state.visited=[HORSE_CENTER];state.returning=false;state.pauseUntil=0;}
   else state.next=t+8+(state.round%4)*5;
 }
 let moving=false,desired=home()&&!state.path.length?0:state.heading;
 let remaining=Math.min(.12,Math.max(0,dt))*.83;
 while(!reduced&&state.path.length&&remaining>0&&t>=state.pauseUntil){
   const target=state.path[0],dx=target[0]-state.position[0],dz=target[1]-state.position[1],d=Math.hypot(dx,dz);
   if(d<.001){state.position=[...target];state.path.shift();state.visited.push(target);if(state.path.length&&!state.returning&&state.visited.length%3===0){state.pauseUntil=t+1.2;break;}continue;}
   const step=Math.min(d,remaining);desired=Math.atan2(-dz,dx);state.position[0]+=dx/d*step;state.position[1]+=dz/d*step;state.distance+=step;remaining-=step;moving=moving||step>.0001;
   if(step>=d-.00001){state.position=[...target];state.path.shift();state.visited.push(target);if(state.path.length&&!state.returning&&state.visited.length%3===0){state.pauseUntil=t+1.2;break;}}
 }
 if(!state.path.length&&home()){state.position=[...HORSE_CENTER];desired=0;if(state.returning||moving){state.next=t+24+(state.round%5)*4;state.returning=false;state.restAt=t;}}
 const delta=((desired-state.heading+Math.PI*3)%(2*Math.PI))-Math.PI;state.heading+=delta*Math.min(1,Math.max(0,dt)*4);
 // Resting means the horse has returned home; no teleport and no navigation obstruction.
 return {position:[...state.position],heading:state.heading,moving,home:home()&&!state.path.length,resting:home()&&!state.path.length&&!moving,gait:state.distance*8.2};
}
export function horseVisitorHold(state,enabled,t,manual=false){
 if(!enabled||manual){state.horseQueued=null;return false;}
 if(state.request?.kind==='fixture'&&state.request.fixture==='horse'){state.horseQueued={at:t};state.request=null;}
 else if(state.request)state.horseQueued=null;
 if(state.horseQueued&&t-state.horseQueued.at>48)state.horseQueued=null;
 return !!state.horseQueued||state.fixture==='horse'||state.action==='horse';
}
export function releaseHorseVisitor(state,ready){
 if(ready&&state.horseQueued){state.request={kind:'fixture',fixture:'horse'};state.horseQueued=null;}
}

const near=(a,b)=>a&&b&&Math.hypot(a[0]-b[0],a[1]-b[1])<.12;
export function socialVisit(t,available,breaks,state,idle=available,positions=[]){
  if(!state.initialized){state.initialized=true;state.next=t+13;state.visit=null;state.round=0;state.gameNext=t+20;state.gameRound=0;state.game=null;}
  // Gaming is a visual leisure activity. Only two independently idle coworkers can participate.
  if(state.game){
    const g=state.game,eligible=g.pair.every(i=>idle[i]&&available[i]),elapsed=t-g.start;
    if(!eligible||(!g.playStart&&elapsed>18)){for(const i of g.pair)if(available[i])breaks.set(i,t);state.game=null;state.gameNext=t+40;}
    else{
      if(g.playStart==null&&g.pair.every((i,j)=>near(positions[i],GAME_SEATS[j])))g.playStart=t;
      const playing=g.playStart!=null&&t-g.playStart<20;
      if(g.playStart!=null&&t-g.playStart>=20)g.returnAt??=t;
      const returning=g.returnAt!=null;
      if(returning&&(g.pair.every(i=>near(positions[i],HOME_SEATS[i]))||t-g.returnAt>15)){for(const i of g.pair)if(available[i])breaks.set(i,t);state.game=null;state.gameNext=t+36;}
      else return new Map(g.pair.map((i,j)=>[i,{social:true,game:true,gameKind:g.kind,spot:GAME_SEATS[j],face:0,interacting:playing,moving:!playing&&(elapsed>=j*.9),hold:elapsed>=j*.9&&!returning,returning,progress:playing?1:0,elapsed:playing?t-g.playStart:elapsed,line:playing&&t-g.playStart<2&&j===0?'Game on!':''}]));
    }
  }
  if(!state.game&&!state.visit&&t>=state.gameNext){
    const ready=idle.flatMap((ok,i)=>ok&&available[i]&&near(positions[i],HOME_SEATS[i])?[i]:[]);
    const chance=state.gameRound===0||Math.sin(t*1.23+state.gameRound*3.7)>.0;
    if(ready.length>=2&&chance){const pair=[ready[state.gameRound%ready.length],ready[(state.gameRound+1)%ready.length]];state.game={pair,start:t,kind:GAME_KINDS[state.gameRound%GAME_KINDS.length],playStart:null};state.gameRound++;return socialVisit(t,available,breaks,state,idle,positions);}
    state.gameNext=t+7;
  }
  if(state.visit){
    const v=state.visit,elapsed=t-v.start;
    if(v.pair.some(i=>!available[i])||elapsed>=32){
      for(const i of v.pair)if(available[i])breaks.set(i,t);state.visit=null;state.next=t+18;
    }else{
      const interacting=elapsed>=10&&elapsed<22,returning=elapsed>=22,turn=Math.floor((elapsed-10)/4);
      return new Map(v.pair.map((i,side)=>{
        const guest=side===0,host=v.desk&&side===1,spot=v.spots[side],other=v.spots[1-side];
        const face=Math.atan2(-(other[0]-spot[0]),-(other[1]-spot[1]));
        const speaking=interacting&&(turn%2===side);
        return [i,{progress:elapsed<10?elapsed/10:elapsed<22?1:1-(elapsed-22)/10,interacting,moving:!host&&(elapsed<10||returning),returning:!host&&returning,social:true,desk:v.desk,host,side,spot,face,faceLeft:(other[0]-spot[0])*27-(other[1]-spot[1])*25<0,line:speaking?LINES[v.round%LINES.length][Math.min(turn,2)]:"",speaking,elapsed}];
      }));
    }
  }
  if(t>=state.next){
    const ready=available.flatMap((a,i)=>a&&breaks.has(i)&&!breakMotion(t-breaks.get(i),i).moving&&breakMotion(t-breaks.get(i),i).progress===0?[i]:[]);
    if(ready.length>=2){
      const a=state.round%ready.length,b=(a+1+(state.round%Math.max(1,ready.length-1)))%ready.length;
      const pair=[ready[a],ready[b]],q=state.round%2===1?deskVisitSpot(pair[0],pair[1]):null;
      state.visit={pair,start:t,round:state.round,desk:!!q,spots:q?[q,HOME_SEATS[pair[1]]]:MEETING_SPOTS};state.round++;
      return socialVisit(t,available,breaks,state,idle,positions);
    }
    state.next=t+2;
  }
  return new Map();
}
// A protected idle-only petting visit waits for real arrival (not a hard-coded
// ten-second walk), then offers seven seconds of petting before returning.
export function horseVisit(t,idle,positions,breaks,state,visits,options={}){
 if(!state.initialized){state.initialized=true;state.next=t+8;state.round=0;state.visit=null;}
 const {meeting=false,visitorPosition=null,loungeAgent=null,homeReady=true}=options;
 let v=state.visit;
 if(v&&(meeting||!idle[v.i]||visits.has(v.i))){if(idle[v.i])breaks.set(v.i,t);state.visit=null;state.next=t+14;v=null;}
 if(meeting)return visits;
 if(v){
  if(!v.returning&&v.arrivedAt==null&&near(positions[v.i],HORSE_PET_SPOT))v.arrivedAt=t;
  if(!v.returning&&((v.arrivedAt!=null&&t-v.arrivedAt>=7)||(v.arrivedAt==null&&t-v.start>40))){v.returning=true;v.returnAt=t;}
  if(v.returning&&(near(positions[v.i],HOME_SEATS[v.i])||t-v.returnAt>35)){breaks.set(v.i,t);state.visit=null;state.next=t+34;return visits;}
  const petting=v.arrivedAt!=null&&!v.returning,merged=new Map(visits);
  merged.set(v.i,{horse:true,social:true,spot:HORSE_PET_SPOT,face:Math.PI/2,interacting:petting,moving:!petting,hold:!v.returning,returning:!!v.returning,elapsed:petting?t-v.arrivedAt:t-v.start,line:petting&&t-v.arrivedAt<3?'Good horse!':''});
  return merged;
 }
 if(t<state.next||!homeReady)return visits;
 const ready=idle.flatMap((ok,i)=>ok&&i!==loungeAgent&&!visits.has(i)&&near(positions[i],HOME_SEATS[i])?[i]:[]);
 if(!ready.length){state.next=t+4;return visits;}
 if(visitorPosition&&Math.hypot(visitorPosition[0]-HORSE_PET_SPOT[0],visitorPosition[1]-HORSE_PET_SPOT[1])<.90){state.next=t+5;return visits;}
 for(let j=0;j<ready.length;j++){const i=ready[(state.round+j)%ready.length],peers=navigationPeers(positions,i).concat(visitorPosition?[visitorPosition]:[]);
   if(walkPath(positions[i],HORSE_PET_SPOT,i,peers).length){state.visit={i,start:t,arrivedAt:null,returning:false};state.round++;return horseVisit(t,idle,positions,breaks,state,visits,options);}
 }
 state.next=t+6;return visits;
}
// Local visual team meeting. Work state is never changed by this choreography.
export function teamMeeting(t,command,state,positions){
  if(command?.id&&state.id!==command.id){state.id=command.id;state.start=t;state.seatedAt=null;state.returnAt=null;state.active=true;}
  if(!state.active)return null;
  const elapsed=t-state.start;
  if(state.seatedAt==null&&MEETING_CHAIRS.every((q,i)=>near(positions[i],q)))state.seatedAt=t;
  if(state.seatedAt!=null&&t-state.seatedAt>=15)state.returnAt??=t;
  if(state.seatedAt==null&&elapsed>50)state.returnAt??=t;
  if(state.returnAt!=null&&(HOME_SEATS.every((q,i)=>near(positions[i],q))||t-state.returnAt>25)){state.active=false;return null;}
  const seated=state.seatedAt!=null&&state.returnAt==null,returning=state.returnAt!=null;
  return new Map(TEAM.map((_,i)=>[i,{meeting:true,social:true,spot:MEETING_CHAIRS[i],face:i<3?Math.PI:0,interacting:seated,moving:!seated&&(returning||elapsed>=i*1.8),hold:!returning&&elapsed>=i*1.8,returning,elapsed:seated?t-state.seatedAt:elapsed,line:seated&&i===0&&t-state.seatedAt<3?'Team meeting.':''}]));
}
export function idleDeskMotion(t,i){
  const cycle=(Math.max(0,t)+i*3.3)%32;
  if(cycle>=6&&cycle<12)return {kind:'phone',amount:Math.sin(Math.PI*(cycle-6)/6)};
  if(cycle>=17&&cycle<21)return {kind:'stretch',amount:Math.sin(Math.PI*(cycle-17)/4)};
  if(cycle>=25&&cycle<29)return {kind:'look',amount:Math.sin(Math.PI*(cycle-25)/4)};
  return {kind:'rest',amount:0};
}
// Glass meeting room on the left, employee workstation floor on the right.
export const PARTITION_X=-3.05;
export const GLASS_SECTIONS=[[-4.95,6.05],[4.70,6.25]]; // center Z, length, with an open doorway in between
export const MEETING_TABLE={x:-6.5,z:3.45,w:3.9,d:2.0};
export const MEETING_CHAIRS=[[-7.69,1.72],[-6.50,1.72],[-5.31,1.72],[-7.69,5.18],[-6.50,5.18],[-5.31,5.18]];
export const MEETING_SPOTS=[MEETING_CHAIRS[0],MEETING_CHAIRS[5]];

// Vertical furniture adjustment only; collision footprints and seat elevations stay fixed.
export const TABLE_DROP=.22, COFFEE_TABLE_DROP=.10;
export const DESK_STYLES=[
  {top:'#394d4f',edge:'#263f41',leg:'#dce9e3',chair:'#806c51',mat:'#bda88d',kind:'executive',width:3.66,monitor:[-.40,.88]},
  {top:'#c5d5cc',edge:'#9fb8ac',leg:'#f0f5ef',chair:'#658276',mat:'#9fb6a2',kind:'research',width:3.52,monitor:[-.40]},
  {top:'#e4d8dc',edge:'#ad929f',leg:'#f4f3ee',chair:'#917183',mat:'#cba2b3',kind:'studio',width:3.52,monitor:[-.40]},
  {top:'#536f76',edge:'#3c575e',leg:'#e5eee9',chair:'#9f885c',mat:'#aababb',kind:'analytics',width:3.52,monitor:[-.40,.88]},
  {top:'#abc7d4',edge:'#719cae',leg:'#edf4f0',chair:'#698298',mat:'#a7bdd2',kind:'planning',width:3.52,monitor:[-.40]},
  {top:'#a5bcaf',edge:'#7b9d8b',leg:'#e7f0e9',chair:'#6d8c65',mat:'#b4c2a5',kind:'quality',width:3.52,monitor:[-.40,.88]}
];
// Jonatan occupies the central workstation; Mira takes the former manager row and Nova takes Mira's row.
// Offset the left desks to widen the entrance and provide a clear route through the glass doorway.
export const DESK_POSITIONS=[[2.55,-.65],[8.70,4.65],[.20,-4.9],[8.70,-4.9],[4.45,-4.9],[8.70,.05]];
export const NAP_SPOT=[-1.55,5.3];
export const isSofaSeat=p=>[BREAK_SPOTS[0],...GAME_SEATS].some(q=>Math.hypot(q[0]-p[0],q[1]-p[1])<.12);
export const monitorYaw=(i,dx)=>i===0?Math.atan2(-dx,1.94):0;
export const BREAK_SPOTS=[[1.45,6.95],[-8.7,-1.5],[-8.8,3.15],[-7.1,-5.63],[4.45,4.90],[9.10,-6.70]];
export const KITCHEN_SPOTS=[[-8.65,.32],[-8.65,1.50]];
export function breakActivity(i,phase){
  if(i===4&&phase.nap)return {kind:"nap",position:NAP_SPOT,rotation:0,line:""};
  const cycle=phase.cycle||0;
  if(cycle>0&&(i+cycle)%5===0)return {kind:'trash',position:TRASH_SPOT,rotation:Math.PI/2,line:'Tidying up.'};
  if((i===2&&cycle%2===0)||(cycle>0&&(i+cycle)%3===0))return cycle%2===0?{kind:'fridge',position:[-8.77,5.14],rotation:Math.PI/2,line:'Let’s get a snack!'}:{kind:'snack',position:KITCHEN_SPOTS[i%2],rotation:Math.PI/2,line:'Snack time!'};
  if(i===0)return {kind:'books',position:[-7.1,-5.63],rotation:0,line:'A little reading break.'};
  const kinds=['lounge','coffee','water','books','books','plant'],lines=['A little rest.','Coffee time!','Staying hydrated.','A good read.','Quick reading break.','Time to water the plant!'];
  return {kind:kinds[i],position:BREAK_SPOTS[i],rotation:[0,Math.PI/2,Math.PI/2,0,-Math.PI/2,-Math.PI/2][i],line:lines[i]};
}
export const HOME_SEATS=DESK_POSITIONS.map(([x,z])=>[x,z+1.55]);
const rect=(x,z,w,d)=>[x-w/2,z-d/2,x+w/2,z+d/2];
const furnishing=[
  ...DESK_POSITIONS.map(([x,z],i)=>rect(x,z,DESK_STYLES[i].width,1.55)),
  rect(-10.35,-1.5,1.1,2.45),rect(-10.28,-3.70,.62,.62),rect(...TV_POSITION,3.02,.48),rect(-10.3,.77,1.15,1.94),rect(-10.32,4.87,1.13,1.22),rect(-10.2,3.1,.9,.9),
  rect(-7.1,-7.15,2.9,1.0),rect(-4.38,-7.0,1.78,1.78),rect(1.45,7,3.65,1.22),
  ...GLASS_SECTIONS.map(([z,d])=>rect(PARTITION_X,z,.16,d)),
  rect(MEETING_TABLE.x,MEETING_TABLE.z,MEETING_TABLE.w,MEETING_TABLE.d),
  ...MEETING_CHAIRS.map(([x,z])=>rect(x,z,.87,.92)),
  rect(1.45,4.65,1.9,1.9),rect(-.8,6.1,1.1,1.1),
  rect(3.75,6.75,.86,.86),rect(4.25,7.25,.7,.7),
  ...[[-10,-6.9],[10.2,-6.7],[-10,6.75]].map(([x,z])=>rect(x,z,.9,.9))
];
const chairs=HOME_SEATS.map(([x,z])=>rect(x,z,1.02,.90));
const obstaclesByAgent=[...HOME_SEATS.map((_,i)=>[...furnishing,...chairs.filter((_,j)=>j!==i)]),[...furnishing,...chairs]];
const obstaclesFor=i=>obstaclesByAgent[i]||obstaclesByAgent[HOME_SEATS.length];
export function clearFloor(x,z,i,space=.31){
  if(x < -10.75+space||x > 10.74-space||z < -7.72+space||z > 7.81-space)return false;
  return !obstaclesFor(i).some(([l,t,r,b])=>x>l-space&&x<r+space&&z>t-space&&z<b+space);
}
// Exact segment-versus-expanded-rectangle intersection, including corner grazing.
const lineClear=(a,b,i)=>{
  if(!clearFloor(...a,i)||!clearFloor(...b,i))return false;
  for(const r of obstaclesFor(i)){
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
const sofaSeat=BREAK_SPOTS[0],sofaEntry=[1.45,6.02];
const seatAccess=[{seat:sofaSeat,entry:sofaEntry},...MEETING_CHAIRS.map(([x,z],j)=>({seat:[x,z],entry:[x,z+(j<3?-.90:.90)]})),...GAME_SEATS.map(([x,z])=>({seat:[x,z],entry:[x,6.02]}))];
const inSeatLane=(point,seat,entry)=>Math.abs(point[0]-seat[0])<.09&&point[1]>=Math.min(seat[1],entry[1])-.03&&point[1]<=Math.max(seat[1],entry[1])+.03;
const at=(a,b)=>!!a&&!!b&&Math.hypot(a[0]-b[0],a[1]-b[1])<.03;
// Optional live peers become temporary circular obstacles during a detour.
const peerLineClear=(a,b,peers=[])=>{
  const dx=b[0]-a[0],dz=b[1]-a[1],len=dx*dx+dz*dz;
  return peers.every(q=>{
    if(!q)return true;
    const startDist=Math.hypot(a[0]-q[0],a[1]-q[1]),endDist=Math.hypot(b[0]-q[0],b[1]-q[1]);
    if(startDist<.78&&endDist>startDist+.015&&((a[0]-q[0])*dx+(a[1]-q[1])*dz)>=-1e-6)return true;
    const u=len?Math.max(0,Math.min(1,((q[0]-a[0])*dx+(q[1]-a[1])*dz)/len)):0;
    return Math.hypot(a[0]+u*dx-q[0],a[1]+u*dz-q[1])>=.78;
  });
};
export function navigationPeers(positions,i,novaSleeping=false){
 const peers=positions.map((p,j)=>j===i?null:p);
 if(novaSleeping&&i!==4){peers.push([NAP_SPOT[0],NAP_SPOT[1]-.80],[NAP_SPOT[0],NAP_SPOT[1]+.80]);}
 return peers;
}
// Grid geometry is fixed; memoize static neighbor checks, but always check live peers.
const gridEdgeCaches=Array.from({length:HOME_SEATS.length+1},()=>new Map());
const gridDirections=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
function priorityQueue(){
  const heap=[];let next=0;const better=(a,b)=>a.f<b.f||(a.f===b.f&&a.order>b.order);
  return {get length(){return heap.length;},push(item){item.order=next++;let n=heap.length;heap.push(item);while(n){const p=(n-1)>>1;if(!better(heap[n],heap[p]))break;[heap[n],heap[p]]=[heap[p],heap[n]];n=p;}},pop(){const top=heap[0],last=heap.pop();if(heap.length){heap[0]=last;let n=0;while(true){let a=n*2+1,b=a+1;if(a>=heap.length)break;let c=b<heap.length&&better(heap[b],heap[a])?b:a;if(!better(heap[c],heap[n]))break;[heap[c],heap[n]]=[heap[n],heap[c]];n=c;}}return top;}};
}
export function walkPath(start,end,i,peers=[]){
  const from=seatAccess.find(({seat,entry})=>at(start,seat)||(!clearFloor(...start,i)&&inSeatLane(start,seat,entry)));
  const to=seatAccess.find(({seat})=>at(end,seat));
  const a=from?from.entry:start,b=to?to.entry:end;
  const pass=(a,b)=>lineClear(a,b,i)&&peerLineClear(a,b,peers);
  if(peers.length&&!peerLineClear(b,b,peers))return [];
  let path;
  if(pass(a,b))path=[b];
  else{
    const step=.25,key=(x,z)=>x+','+z,grid=(p)=>[Math.round(p[0]/step),Math.round(p[1]/step)],world=(g)=>g.map(v=>v*step);
    function nearest(p){const [x,z]=grid(p);let best=null,dist=Infinity;for(let dx=-3;dx<=3;dx++)for(let dz=-3;dz<=3;dz++){const q=[x+dx,z+dz],w=world(q),d=Math.hypot(w[0]-p[0],w[1]-p[1]);if(d<dist&&pass(p,w)){best=q;dist=d;}}return best;}
    const source=nearest(a),dest=nearest(b);
    if(!source||!dest)return [];
    const k0=key(...source),kd=key(...dest),open=priorityQueue(),cost=new Map([[k0,0]]),parent=new Map();open.push({g:source,c:0,f:Math.hypot(source[0]-dest[0],source[1]-dest[1])});let found=false;
    const edges=gridEdgeCaches[i]||gridEdgeCaches[HOME_SEATS.length];if(edges.size>45000)edges.clear();
    const gridPass=(a,b,dir)=>{const k=((a[0]+60)*128+(a[1]+60))*8+dir;const u=world(a),v=world(b);let ok=edges.get(k);if(ok===undefined){ok=lineClear(u,v,i);edges.set(k,ok);}return ok&&peerLineClear(u,v,peers);};
    while(open.length){const cur=open.pop(),k=key(...cur.g);if(cur.c!==cost.get(k))continue;if(k===kd){found=true;break;}
      for(let dir=0;dir<gridDirections.length;dir++){const [dx,dz]=gridDirections[dir],g=[cur.g[0]+dx,cur.g[1]+dz],kk=key(...g),c=cur.c+Math.hypot(dx,dz);if(c>=(cost.get(kk)??Infinity)||!gridPass(cur.g,g,dir))continue;cost.set(kk,c);parent.set(kk,k);open.push({g,c,f:c+Math.hypot(g[0]-dest[0],g[1]-dest[1])});}
    }
    if(!found)return [];
    const raw=[b];let k=kd;while(k!==k0){raw.push(world(k.split(',').map(Number)));k=parent.get(k);}raw.push(world(source));raw.reverse();
    path=[];let anchor=a;for(let j=0;j<raw.length;){let q=raw.length-1;while(q>j&&!pass(anchor,raw[q]))q--;path.push(raw[q]);anchor=raw[q];j=q+1;}
  }
  return [...(from?[from.entry]:[]),...path,...(to?[to.seat]:[])];
}
export function navigate(state,i,target,dt,peers=[]){
  if(!state.position)state.position=[...HOME_SEATS[i]];
  if(!state.target||!at(state.target,target)){state.target=[...target];state.path=walkPath(state.position,target,i);state.blocked=0;state.retry=0;}
  state.retry=Math.max(0,(state.retry||0)-dt);
  let remaining=dt*2.65,prev=[...state.position];
  const neighborClear=(candidate,origin)=>peers.every(q=>!q||Math.hypot(candidate[0]-q[0],candidate[1]-q[1])>=.76-1e-6||Math.hypot(candidate[0]-q[0],candidate[1]-q[1])>=Math.hypot(origin[0]-q[0],origin[1]-q[1])-.000001);
  // A seat occupied by another avatar is a waiting destination. Replan when it clears.
  if(!at(state.position,target)&&(!state.path?.length||state.blocked>.32)&&state.retry<=0){
    const detour=walkPath(state.position,target,i,peers);
    if(detour.length){state.path=detour;state.blocked=0;}
    else if(!state.path?.length&&peerLineClear(target,target,peers))state.path=walkPath(state.position,target,i);
    state.retry=.55+i*.07;
  }
  while(state.path?.length&&remaining>0){
    const q=state.path[0],d=Math.hypot(q[0]-state.position[0],q[1]-state.position[1]),step=Math.min(d,remaining);
    if(d<.001){state.path.shift();continue;}
    const origin=[...state.position],dx=(q[0]-origin[0])/d,dz=(q[1]-origin[1])/d,candidate=[origin[0]+dx*step,origin[1]+dz*step];
    if(!neighborClear(candidate,origin)){
      state.blocked=(state.blocked||0)+dt;
      // Give paths room to recalculate instead of continually resetting a tiny sidestep.
      if(state.blocked>.85&&state.retry<=0){
        const vectors=i%2?[[dz,-dx],[-dz,dx],[-dx,-dz]]:[[-dz,dx],[dz,-dx],[-dx,-dz]];
        const alts=vectors.map(([vx,vz])=>[origin[0]+vx*.62,origin[1]+vz*.62]);
        const alt=alts.find(p=>neighborClear(p,origin)&&lineClear(origin,p,i)&&peerLineClear(origin,p,peers));
        if(alt){state.path=[alt,...(walkPath(alt,target,i,peers)||[])];state.retry=.65+i*.07;}
      }
      break;
    }
    state.blocked=0;state.position=candidate;remaining-=step;if(step>=d-.000001)state.path.shift();
  }
  const advance=Math.hypot(state.position[0]-prev[0],state.position[1]-prev[1]);state.distance=(state.distance||0)+advance;
  if(advance>.001)state.heading=Math.atan2(-(state.position[0]-prev[0]),-(state.position[1]-prev[1]));
  return {position:state.position,moving:advance>.001,arrived:at(state.position,target),seated:at(state.position,HOME_SEATS[i])||seatAccess.some(({seat})=>at(state.position,seat)),gait:state.distance/1.18*2*Math.PI,heading:state.heading||0};
}
// All idle characters use the normal desk, social and furniture break schedule.
export function agentBreak(elapsed,i,status){return breakMotion(elapsed,i);}
// Local visitor: this movement is never a reported employee or database status.
export const VISITOR_SPAWN=[-9.5,-5.55];
const visitorIndex=TEAM.length;
const visitorSafe=(q,peers)=>clearFloor(q[0],q[1],visitorIndex,.34)&&!(Math.abs(q[0]-PARTITION_X)<.85&&q[1]>-1.92&&q[1]<1.62)&&peers.every(p=>!p||Math.hypot(q[0]-p[0],q[1]-p[1])>=.88);
function visitorGoal(from,wanted,peers,radius=1.8){
 const candidates=[wanted];for(let r=.35;r<=radius;r+=.35)for(let j=0;j<12;j++){const a=j*Math.PI/6;candidates.push([wanted[0]+r*Math.cos(a),wanted[1]+r*Math.sin(a)])}
 for(const q of candidates){if(!visitorSafe(q,peers))continue;if(walkPath(from,q,visitorIndex,peers).length)return q;}return null;
}

export const VISITOR_FIXTURES={
 fridge:{label:'Getting a snack',center:[-10.32,4.87],spots:[[-8.77,5.14],[-8.78,5.48]],duration:5},
 trash:{label:'Using the bin',center:[-10.28,-3.70],spots:[[-8.85,-3.7],[-8.8,-3.25]],duration:3},
 coffee:{label:'Coffee break',center:[-10.23,-1.65],spots:[[-8.7,-1.5],[-8.7,-2]],duration:5},
 water:{label:'Drinking water',center:[-10.12,3.12],spots:[[-8.8,3.15],[-8.8,2.7]],duration:4},
 books:{label:'Reading a book',center:[-7.1,-7.15],spots:[[-7.1,-5.63],[-6.4,-5.6]],duration:7},
 horse:{label:'Petting the horse',center:HORSE_CENTER,spots:[HORSE_PET_SPOT,[-6.30,-4.05],[-6.30,-1.95]],duration:7},
 plant0:{label:'Watering the plant',center:[-10,-6.9],spots:[[-9.1,-6.2],[-9.1,-6.9]],duration:5},
 plant2:{label:'Watering the plant',center:[-10,6.75],spots:[[-9,6.4],[-9,6.8]],duration:5},
 plant3:{label:'Watering the plant',center:[10.18,-6.7],spots:[[9.1,-6.7]],duration:5},
 tv:{label:'Watching TV',center:TV_POSITION,spots:[[2.90,3.9],[-.20,3.8]],duration:8}
};
function horseApproach(from,spots,peers){
 let best=null,bestDistance=Infinity;
 const inside=q=>Math.abs(q[0]-HORSE_CENTER[0])<1.04&&Math.abs(q[1]-HORSE_CENTER[1])<.54;
 for(const q of spots){
  if(!visitorSafe(q,peers))continue;const path=walkPath(from,q,visitorIndex,peers);if(!path.length)continue;
  let a=from,dist=0,entered=false,left=!inside(from);for(const b of path){const len=Math.hypot(b[0]-a[0],b[1]-a[1]);dist+=len;const n=Math.max(1,Math.ceil(len/.10));for(let i=1;i<=n;i++){const pt=[a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n];if(!inside(pt))left=true;else if(left)entered=true;}a=b;}
  if(!entered&&dist<bestDistance){best=q;bestDistance=dist;}
 }
 return best;
}
export function moveVisitorDirect(nav,vector,dt,peers=[]){
 const len=Math.hypot(...vector);if(len<.00001)return {...nav,moving:false,heading:nav.heading||0,gait:(nav.distance||0)/1.18*2*Math.PI};
 const dx=vector[0]/len,dz=vector[1]/len,origin=[...nav.position];let travel=Math.min(.25,Math.max(0,dt))*3.3;
 while(travel>1e-5){const step=Math.min(travel,.075),a=nav.position;const candidates=[[dx,dz],[dx,0],[0,dz],...[-.45,.45,-.9,.9].map(angle=>[dx*Math.cos(angle)-dz*Math.sin(angle),dx*Math.sin(angle)+dz*Math.cos(angle)])];
  const next=candidates.map(([x,z])=>[a[0]+x*step,a[1]+z*step]).find(q=>Math.hypot(q[0]-a[0],q[1]-a[1])>.00001&&lineClear(a,q,visitorIndex)&&peerLineClear(a,q,peers));if(!next)break;nav.position=next;travel-=step;
 }
 const d=Math.hypot(nav.position[0]-origin[0],nav.position[1]-origin[1]);nav.distance=(nav.distance||0)+d;if(d>.00001)nav.heading=Math.atan2(-(nav.position[0]-origin[0]),-(nav.position[1]-origin[1]));return {position:nav.position,moving:d>.00001,arrived:false,seated:false,gait:nav.distance/1.18*2*Math.PI,heading:nav.heading||0};
}
export const VISITOR_SEATS={sofa:{seat:BREAK_SPOTS[0],entry:sofaEntry,face:0,label:'Sitting on the sofa',sofa:true},...Object.fromEntries(MEETING_CHAIRS.map((seat,i)=>['chair'+i,{seat,entry:[seat[0],seat[1]+(i<3?-.90:.90)],face:i<3?Math.PI:0,label:'Sitting in the meeting room'}]))};
const getVisitorSeat=q=>Object.values(VISITOR_SEATS).find(v=>at(q,v.seat)||(!clearFloor(...q,visitorIndex)&&inSeatLane(q,v.seat,v.entry)));
const seatIsFree=(seat,peers,reserved=[])=>peers.every(q=>!q||Math.hypot(q[0]-seat.seat[0],q[1]-seat.seat[1])>=.78)&&!reserved.some(q=>q&&Math.hypot(q[0]-seat.seat[0],q[1]-seat.seat[1])<.30);
// Consume input only on a real movement tick. The release handler can offer a
// single step for taps that fell entirely between slow mobile render frames.
export function consumeVisitorHeld(entries,dt){
  const dirs=[],now=typeof performance!=='undefined'?performance.now():Date.now();for(const [id,value] of entries||[]){if(typeof value==='string'){dirs.push(value);continue;}if(value?.expiresAt!=null&&now>=value.expiresAt){entries.delete(id);continue;}if(value?.direction){dirs.push(value.direction);if(dt>0)value.consumed=true;}}return dirs;
}
function officeVisitorTick(state,enabled,command,t,dt,positions,sleeping,delta,held=[],options={}){
 if(!enabled){state.active=false;state.request=null;state.pending=null;state.fixture=null;state.action=null;state.seat=null;state.exitSeat=null;state.queued=null;return null;}
 const peers=navigationPeers(positions,visitorIndex,sleeping);
 if(!state.active){const spawn=[VISITOR_SPAWN,[-9.1,-5.65],[-9.6,-4.7],[-8.5,-5.1],[-8.2,-4.1]].find(q=>visitorSafe(q,peers));if(!spawn)return null;Object.assign(state,{active:true,nav:{position:[...spawn]},goal:spawn,pending:null,fixture:null,action:null,waveUntil:0,lastId:command?.id,manual:false,seat:null,exitSeat:null,queued:null});}
 let request=state.request;state.request=null;
 if(command?.id&&command.id!==state.lastId){state.lastId=command.id;request=command;}
 const from=state.nav.position;
 const vector=[0,0];for(const k of new Set(held)){const d=delta(k);if(d){vector[0]+=d[0];vector[1]+=d[1];}}

 const activeSeat=state.seat?VISITOR_SEATS[state.seat]:null,manualInput=Math.hypot(...vector)>.001,reserved=options.reserved||[];
 const yieldSeat=!!activeSeat&&((options.meeting&&!activeSeat.sofa)||!seatIsFree(activeSeat,peers,reserved));
 if(activeSeat&&(request||manualInput||yieldSeat)){
  if(request)state.queued=request;
  const lane=getVisitorSeat(from);
  state.seat=null;state.action=null;state.pending=null;state.waveUntil=0;state.fixture=null;
  if(yieldSeat){state.queued=null;state.yielding=true;}
  if(lane){state.exitSeat=lane;state.standAt=t;state.nav.target=null;state.nav.path=[];state.goal=lane.entry;}
  else if(yieldSeat){const safe=visitorGoal(from,[-9.1,-5.45],peers);if(safe){state.goal=safe;state.nav.target=null;}state.yielding=false;}
 }
 if(state.exitSeat){if(request&&!state.yielding)state.queued=request;
  const ex=state.exitSeat,stand=Math.max(0,1-(t-state.standAt)/.22);
  if(stand>0){return {position:from,moving:false,arrived:false,seated:true,seatAmount:stand,sofaSeat:!!ex.sofa,gait:(state.nav.distance||0)/1.18*2*Math.PI,heading:ex.face,face:ex.face,wave:false,action:null};}
  const nav=navigate(state.nav,visitorIndex,ex.entry,dt,peers);
  if(nav.arrived){state.exitSeat=null;if(state.yielding){const safe=visitorGoal(nav.position,[-9.1,-5.45],peers);if(safe)state.goal=safe;state.yielding=false;}}
  return {...nav,seated:false,seatAmount:0,wave:false,face:nav.heading,action:null};
 }
 if(state.queued){request=state.queued;state.queued=null;}
 if(Math.hypot(...vector)>.001){state.pending=null;state.fixture=null;state.action=null;state.waveUntil=0;state.manual=true;state.nav.target=null;state.nav.path=[];const nav=moveVisitorDirect(state.nav,vector,dt,peers);state.goal=[...nav.position];return {...nav,wave:false,face:nav.heading,action:null};}
 if(state.manual){state.manual=false;state.goal=[...from];state.nav.target=null;state.nav.path=[];}
 if(request){state.pending=null;state.fixture=null;state.action=null;state.waveUntil=0;
  if(request.kind==='seat'||request.kind==='fixture'&&VISITOR_SEATS[request.fixture]){const id=request.seat||request.fixture,seat=VISITOR_SEATS[id];if(seat&&(!options.meeting||seat.sofa)&&seatIsFree(seat,peers,reserved)&&walkPath(from,seat.seat,visitorIndex,peers).length){state.seat=id;state.goal=seat.seat;state.nav.target=null;state.sitAt=null;}}
  else if(request.kind==='fixture'&&VISITOR_FIXTURES[request.fixture]){const f=VISITOR_FIXTURES[request.fixture];const target=request.fixture==='horse'?horseApproach(from,f.spots,peers):f.spots.find(q=>visitorSafe(q,peers)&&walkPath(from,q,visitorIndex,peers).length);if(target){state.goal=target;state.fixture=request.fixture;state.requestAt=t;state.travelElapsed=0;}}
  else if(request.kind==='greet'&&positions[request.index]){const q=positions[request.index];if(!(request.index===4&&sleeping)){state.pending=request.index;state.greetAt=t;state.greetReplan=t+.5;if(Math.hypot(q[0]-from[0],q[1]-from[1])<=1.85)state.goal=from;else{const target=visitorGoal(from,q,peers);if(target)state.goal=target;}}}
  else if(request.kind==='point'){const target=visitorGoal(from,request.point,peers);if(target)state.goal=target;}
  else if(['up','down','left','right'].includes(request.kind)){const d=delta(request.kind);state.manual=true;state.nav.target=null;state.nav.path=[];const nav=moveVisitorDirect(state.nav,d,Math.min(.065,Math.max(.035,dt)),peers);state.goal=[...nav.position];return {...nav,wave:false,face:nav.heading,action:null};}
 }
 if(state.pending!=null){const q=positions[state.pending];if((state.pending===4&&sleeping)||t-(state.greetAt||t)>24)state.pending=null;else if(q&&Math.hypot(q[0]-from[0],q[1]-from[1])<=1.85){state.waveUntil=t+2.8;state.waveStart=t;state.waveName=TEAM[state.pending].display_name;state.face=Math.atan2(-(q[0]-from[0]),-(q[1]-from[1]));state.goal=[...from];state.pending=null;}else if(q&&t>=(state.greetReplan||0)){const goal=visitorGoal(from,q,peers);if(goal)state.goal=goal;state.greetReplan=t+.75;}}
 const nav=navigate(state.nav,visitorIndex,state.goal,dt,peers);
 if(state.seat&&nav.arrived){const seat=VISITOR_SEATS[state.seat];state.sitAt??=t;const amount=Math.min(1,(t-state.sitAt)/.28);return {...nav,seated:true,seatAmount:amount,sofaSeat:!!seat.sofa,face:seat.face,wave:false,action:null,actionLabel:seat.label};}
 if(state.fixture){state.travelElapsed=(state.travelElapsed||0)+dt;if(nav.arrived){const f=VISITOR_FIXTURES[state.fixture];state.action=state.fixture;state.actionStart=t;state.actionUntil=t+f.duration;state.face=Math.atan2(-(f.center[0]-nav.position[0]),-(f.center[1]-nav.position[1]));state.fixture=null;}else if(state.travelElapsed>22){state.fixture=null;state.goal=[...nav.position];}}
 if(state.action&&t>=state.actionUntil)state.action=null;
 return {...nav,wave:t<state.waveUntil,waveTime:t-(state.waveStart||t),waveName:state.waveName,face:t<state.waveUntil||state.action?state.face:nav.heading,action:state.action,actionLabel:state.action?VISITOR_FIXTURES[state.action].label:null,actionTime:state.action?t-state.actionStart:0};
}

// The entrance portal is local to the visitor. No employee path or database
// state can enter this separate coordinate space.
export const OFFICE_PORTAL={x:-10.23,z:-5.55,halfWidth:1.0};
export const WHITE_ROOM={halfX:6.2,halfZ:5.25,doorX:-5.84,doorZ:-2.75,doorHalfWidth:.89,spawn:[-5.00,-2.75],treeRadius:1.05};
const PORTAL_DIRECTIONS=new Set(['up','down','left','right']);
function inputVector(held,delta){const v=[0,0];for(const k of new Set(held)){const d=delta(k);if(d){v[0]+=d[0];v[1]+=d[1];}}return v;}
function resetAcrossPortal(state,location,command){
 const pos=location==='white'?[...WHITE_ROOM.spawn]:[...VISITOR_SPAWN];
 Object.assign(state,{location,active:true,nav:{position:pos,heading:-Math.PI/2,distance:0},goal:pos,request:null,pending:null,fixture:null,action:null,seat:null,exitSeat:null,queued:null,manual:false,waveUntil:0,portalLock:true,portalIntent:false,lastId:command?.id});
 return {position:pos,location,moving:false,arrived:true,seated:false,gait:0,heading:-Math.PI/2,face:-Math.PI/2,wave:false,action:null};
}
const insideDoor=(q,x,z,w)=>q[0]<=x&&Math.abs(q[1]-z)<=w;
// Test the swept movement segment, not only a frame's final coordinates. A
// low-FPS phone can otherwise step past the doorway opening in one frame.
function crossedDoor(from,to,x,z,w){if(insideDoor(to,x,z,w))return true;if(!from||from[0]<=x||to[0]>x||from[0]===to[0])return false;const t=(x-from[0])/(to[0]-from[0]),atZ=from[1]+(to[1]-from[1])*t;return Math.abs(atZ-z)<=w;}
const whiteClear=q=>Math.abs(q[0])<WHITE_ROOM.halfX-.28&&Math.abs(q[1])<WHITE_ROOM.halfZ-.28&&Math.hypot(...q)>WHITE_ROOM.treeRadius;
function whiteStep(nav,v,dt){const magnitude=Math.hypot(...v),from=[...nav.position];if(magnitude>1e-5){const dx=v[0]/magnitude,dz=v[1]/magnitude;let len=Math.min(.25,Math.max(0,dt))*3.3;
 while(len>1e-5){const d=Math.min(.075,len),a=nav.position;const next=[[dx,dz],[dx,0],[0,dz]].map(([x,z])=>[a[0]+x*d,a[1]+z*d]).find(q=>whiteClear(q)&&Math.hypot(q[0]-a[0],q[1]-a[1])>.00001);if(!next)break;nav.position=next;len-=d;}}
 const moved=Math.hypot(nav.position[0]-from[0],nav.position[1]-from[1]);nav.distance=(nav.distance||0)+moved;if(moved>1e-5)nav.heading=Math.atan2(-(nav.position[0]-from[0]),-(nav.position[1]-from[1]));
 return {position:nav.position,location:'white',moving:moved>1e-5,arrived:false,seated:false,gait:nav.distance/1.18*2*Math.PI,heading:nav.heading||0,face:nav.heading||0,wave:false,action:null};
}
export function visitorTick(state,enabled,command,t,dt,positions,sleeping,delta,held=[],options={}){
 if(!enabled){state.location='office';state.portalLock=false;state.portalIntent=false;return officeVisitorTick(state,false,command,t,dt,positions,sleeping,delta,held,options);}
 const vector=inputVector(held,delta),manual=Math.hypot(...vector)>1e-5;
 if(state.portalLock){if(held.length){state.lastId=command?.id;return {position:state.nav.position,location:state.location,moving:false,arrived:true,seated:false,gait:0,heading:state.nav.heading||0,face:state.nav.heading||0,wave:false,action:null};}state.portalLock=false;}
 const newDirection=command?.id&&command.id!==state.lastId&&PORTAL_DIRECTIONS.has(command.kind),tap=newDirection?delta(command.kind):null;
 if(state.location==='white'){
  state.request=null;state.lastId=command?.id;
  const v=manual?vector:tap||[0,0],before=[...state.nav.position],nav=whiteStep(state.nav,v,manual?dt:tap?Math.min(.065,Math.max(.035,dt)):0);
  if(v[0]<-.005&&crossedDoor(before,nav.position,WHITE_ROOM.doorX,WHITE_ROOM.doorZ,WHITE_ROOM.doorHalfWidth))return resetAcrossPortal(state,'office',command);
  return nav;
 }
 state.location='office';
 const v=manual?vector:tap||[0,0],before=state.nav?.position?[...state.nav.position]:null;
 const nav=officeVisitorTick(state,true,command,t,dt,positions,sleeping,delta,held,options);
 if(nav&&v[0]<-.005&&!nav.seated&&crossedDoor(before,nav.position,OFFICE_PORTAL.x,OFFICE_PORTAL.z,OFFICE_PORTAL.halfWidth))return resetAcrossPortal(state,'white',command);
 return nav?{...nav,location:'office'}:null;
}

// Monitor power is a local visual detail, not a reported work state.
export function deskMonitorPower(state,index,status,atDesk){
 if(state.atDesk===undefined){state.atDesk=true;state.leaves=0;state.off=false;}
 if(atDesk||status!=='idle')state.off=false;
 else if(state.atDesk){state.leaves++;const r=Math.sin((index+1)*91.73+state.leaves*173.31)*43758.5453;state.off=r-Math.floor(r)<.62;}
 state.atDesk=atDesk;return !state.off;
}
export const TV_OFF_SPOTS=[[2.9,3.9],[-.2,3.8]];
const tvSeat=()=>BREAK_SPOTS[0];
const loungePhase=(v,t)=>({social:true,soloTV:v.kind==='watch',tvOff:v.kind==='off',spot:v.spot,face:v.kind==='watch'?0:Math.atan2(-(TV_POSITION[0]-v.spot[0]),-(TV_POSITION[1]-v.spot[1])),hold:!v.returning,moving:!v.arrivedAt||v.returning,interacting:v.arrivedAt!=null&&!v.returning,returning:!!v.returning,elapsed:v.arrivedAt!=null?t-v.arrivedAt:t-v.start,line:v.arrivedAt!=null&&!v.returning&&t-v.arrivedAt<3?(v.kind==='watch'?'Watching TV.':'Turning off the TV.'):''});
export function markTVActivity(state,t,gameActive,visitorWatching){
 if(gameActive||visitorWatching){state.power=true;state.offAfter=t+20;state.lastViewer=null;}
}
export function loungeVisit(t,idle,positions,breaks,state,visits,options={}){
 if(!state.initialized){state.initialized=true;state.power=true;state.next=t+12;state.offAfter=t+80;state.round=0;state.solo=null;state.lastViewer=null;state.offCheck=0;state.watchCheck=0;}
 const {meeting=false,gameActive=false,visitorWatching=false,visitorSeat=null,visitorPosition=null}=options;
 const blocked=visitorSeat==='sofa'||near(visitorPosition,tvSeat())||positions.some((q,i)=>i!==state.solo?.i&&near(q,tvSeat()));
 if(meeting){if(state.solo)breaks.set(state.solo.i,t);state.solo=null;state.next=t+15;return visits;}
 let v=state.solo;
 if(v){
  const eligible=idle[v.i]&&!visits.has(v.i);
  if(!eligible){breaks.set(v.i,t);state.solo=null;state.next=t+12;if(state.power&&v.kind==='watch')state.offAfter=t+20;return visits;}
  if((gameActive||visitorWatching||v.kind==='watch'&&blocked)&&!v.returning){v.returning=true;v.returnAt=t;}
  if(!v.returning&&v.arrivedAt==null&&near(positions[v.i],v.spot)){v.arrivedAt=t;if(v.kind==='watch'){state.power=true;state.lastViewer=v.i;state.offAfter=Infinity;}else{state.power=false;state.offAfter=Infinity;state.next=t+15;}}
  if(!v.returning&&((v.arrivedAt!=null&&t-v.arrivedAt>=(v.kind==='watch'?15:2.3))||(v.arrivedAt==null&&t-v.start>24))){v.returning=true;v.returnAt=t;if(v.kind==='watch'&&state.power)state.offAfter=t+18;}
  if(v.returning&&(near(positions[v.i],HOME_SEATS[v.i])||t-v.returnAt>25)){breaks.set(v.i,t);state.solo=null;state.next=t+14;if(v.kind==='watch'&&state.power&&!Number.isFinite(state.offAfter))state.offAfter=t+18;return visits;}
  const merged=new Map(visits);merged.set(v.i,loungePhase(v,t));return merged;
 }
 if(gameActive||visitorWatching)return visits;
 let kind=state.power&&t>=state.offAfter?'off':!state.power&&t>=state.next?'watch':null;
 if(!kind||kind==='watch'&&blocked)return visits;
 if(t<(state.tryAt||0))return visits;state.tryAt=t+2;
 const ready=idle.flatMap((ok,i)=>ok&&!visits.has(i)&&near(positions[i],HOME_SEATS[i])&&(kind!=='off'||i!==state.lastViewer)?[i]:[]);
 if(!ready.length)return visits;
 // Chance-based checks; if no one chooses a visit, leave the TV powered.
 const sample=Math.sin((state.round+1)*27.72+(kind==='off'?++state.offCheck:++state.watchCheck)*161.13)*43758.5453;
 if(sample-Math.floor(sample)>(kind==='off'?.42:.68)){if(kind==='off')state.offAfter=t+9;else state.next=t+6;return visits;}
 const peersFor=i=>positions.map((p,j)=>i===j?null:p).concat(visitorPosition?[visitorPosition]:[]);
 const choices=ready.map((_,j)=>ready[(j+state.round)%ready.length]);
 for(const i of choices){const spot=(kind==='watch'?[tvSeat()]:TV_OFF_SPOTS).find(q=>peersFor(i).every(p=>!p||Math.hypot(q[0]-p[0],q[1]-p[1])>=.80)&&walkPath(positions[i],q,i,peersFor(i)).length);if(!spot)continue;state.solo={i,kind,spot,start:t,arrivedAt:null,returning:false};state.round++;const merged=new Map(visits);merged.set(i,loungePhase(state.solo,t));return merged;}
 if(kind==='off')state.offAfter=t+4;else state.next=t+3;return visits;
}
