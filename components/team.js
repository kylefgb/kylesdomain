export const TEAM = [
  {agent_id:'jonatan',display_name:'Jonatan',role:'Office manager',theme:'#dfad7c',job:'Coordinates the team',spot:'lounge'},
  {agent_id:'official',display_name:'Atlas',role:'Official sources',theme:'#63a6a4',job:'Verifies first-party information',spot:'coffee'},
  {agent_id:'social',display_name:'Mira',role:'Social updates',theme:'#cb86a2',job:'Tracks public announcements',spot:'water'},
  {agent_id:'compare',display_name:'Compass',role:'Data comparison',theme:'#e8b66d',job:'Reconciles current information',spot:'books'},
  {agent_id:'plan',display_name:'Nova',role:'Edit planning',theme:'#8eb1db',job:'Prepares exact changes',spot:'talk'},
  {agent_id:'qa',display_name:'Sage',role:'Quality assurance',theme:'#9fac7f',job:'Checks formats and outcomes',spot:'plant'}
];
export const STATUS = {
  working:{label:'Working',color:'#7ddcaa'},reviewing:{label:'Reviewing',color:'#f3c170'},
  idle:{label:'Idle',color:'#a5b3b4'},completed:{label:'Completed',color:'#7cb8e9'},
  blocked:{label:'Blocked',color:'#f39b86'},stale:{label:'Unverified',color:'#d6b78f'},offline:{label:'Offline',color:'#778589'}
};
export const isBusy = s => s==='working'||s==='reviewing';
export const normalizeStatus = value => Object.hasOwn(STATUS,value)&&value!=='stale'?value:'offline';
