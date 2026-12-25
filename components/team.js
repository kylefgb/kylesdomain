export const TEAM = [
  {agent_id:'jonatan',display_name:'Jonatan',role:'Office manager',theme:'#dfad7c',job:'Coordinates the team',spot:'lounge'},
  {agent_id:'official',display_name:'Atlas',role:'Official sources',theme:'#63a6a4',job:'Verifies first-party information',spot:'coffee'},
  {agent_id:'social',display_name:'Mira',role:'Social updates',theme:'#cb86a2',job:'Tracks public announcements',spot:'water'},
  {agent_id:'compare',display_name:'Compass',role:'Data comparison',theme:'#e8b66d',job:'Reconciles current information',spot:'books'},
  {agent_id:'plan',display_name:'Nova',role:'Edit planning',theme:'#8eb1db',job:'Prepares exact changes',spot:'table'},
  {agent_id:'qa',display_name:'Sage',role:'Quality assurance',theme:'#9fac7f',job:'Checks formats and outcomes',spot:'plant'}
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
  const cycleLength=58+i*3;
  const cycle=Math.floor((elapsed-delay)/cycleLength);
  const phase=(elapsed-delay)%cycleLength;
  // Each idle cycle has a stable chance of a visual break; skipped cycles stay seated.
  // This only changes avatar choreography, never the reported live work status.
  const chance=Math.sin((cycle+1)*127.1+(i+1)*311.7)*43758.5453;
  if(cycle!==0 && chance-Math.floor(chance)>.70)return {progress:0,interacting:false,moving:false};
  const progress=phase<7?phase/7:phase<16?1:phase<23?1-(phase-16)/7:0;
  return {progress,interacting:phase>=7&&phase<16,moving:phase<7||(phase>=16&&phase<23),returning:phase>=16&&phase<23};
}
