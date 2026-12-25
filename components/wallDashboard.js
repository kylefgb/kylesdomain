// Original wall-screen artwork generated directly from public-safe reported agent status.
// No fabricated metrics, task content or additional network requests.
import {TEAM,STATUS,isBusy,manilaClock} from './team';
export const WALL_W=1320,WALL_H=450;
const colors={bg:'#13272c',header:'#1c363c',card:'#24434a',border:'#426067',text:'#f0f3ea',muted:'#a5c0bd',green:'#87dfad',gold:'#f3c170'};
const pad=(n)=>String(n).padStart(2,'0');
function clockLabel(){const c=manilaClock();return pad(c.h%12||12)+':'+pad(c.m)+' '+(c.h<12?'AM':'PM')+' PHT';}
function rounded(ctx,x,y,w,h,r,fill){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();}
function text(ctx,string,x,y,size=26,fill=colors.text,weight=600,maxWidth){
 ctx.fillStyle=fill;ctx.font=`${weight} ${size}px system-ui,sans-serif`;ctx.textBaseline='alphabetic';
 if(maxWidth)ctx.fillText(String(string),x,y,maxWidth);else ctx.fillText(String(string),x,y);
}
function trim(ctx,value,maxWidth){let s=String(value||'');if(ctx.measureText(s).width<=maxWidth)return s;while(s&&ctx.measureText(s+'…').width>maxWidth)s=s.slice(0,-1);return s+'…';}
function wrap(ctx,value,x,y,width,maxLines=2,size=24){
 ctx.font=`500 ${size}px system-ui,sans-serif`;
 const words=String(value||'').split(/\s+/);let line='',lines=[];
 for(const word of words){const next=line?line+' '+word:word;if(ctx.measureText(next).width>width&&line){lines.push(line);line=word;}else line=next;}
 if(line)lines.push(line);
 if(lines.length>maxLines){lines=lines.slice(0,maxLines);lines[maxLines-1]=trim(ctx,lines[maxLines-1]+'…',width)}
 lines.forEach((l,i)=>text(ctx,l,x,y+i*(size+4),size,colors.muted,500,width));
}
function dot(ctx,x,y,color,r=8){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();}
function teamRows(agents,live){return TEAM.map(t=>{const row=agents.find(a=>a.agent_id===t.agent_id)||t,status=live?(row.status||'offline'):'offline';return {...t,...row,status,displayStatus:live?(STATUS[status]?.label||'Unknown'):'Unknown',statusColor:live?(STATUS[status]?.color||'#778589'):'#778589'};});}
export function drawWallDashboard(canvas,kind,agents,connection){
 const ctx=canvas.getContext('2d'),live=connection==='live',rows=teamRows(agents,live),W=canvas.width,H=canvas.height;
 ctx.clearRect(0,0,W,H);ctx.fillStyle=colors.bg;ctx.fillRect(0,0,W,H);
 ctx.fillStyle=colors.header;ctx.fillRect(0,0,W,84);
 ctx.fillStyle='#76b9a0';ctx.fillRect(0,0,10,H);
 text(ctx,kind==='tasks'?'LIVE TASK BOARD':'TEAM ACTIVITY',35,50,36,colors.text,850);
 dot(ctx,kind==='tasks'?928:884,39,live?colors.green:'#d5a68f',8);
 text(ctx,live?'LIVE CONNECTION':'STATUS UNAVAILABLE',kind==='tasks'?946:901,47,20,colors.muted,750,230);
 text(ctx,clockLabel(),1174,49,19,colors.text,700,117);
 if(kind==='tasks'){
  for(let i=0;i<rows.length;i++){
   const a=rows[i],col=i%2,row=Math.floor(i/2),x=27+col*647,y=96+row*104;
   rounded(ctx,x,y,626,96,12,colors.card);
   rounded(ctx,x+12,y+12,59,61,10,a.theme);
   text(ctx,a.display_name[0],x+29,y+54,33,'#18343b',800);
   text(ctx,a.display_name,x+84,y+30,27,colors.text,760);
   dot(ctx,x+465,y+22,a.statusColor,7);text(ctx,a.displayStatus,x+480,y+30,22,a.statusColor,700,134);
   if(!live)wrap(ctx,'Live update unavailable',x+84,y+62,518,2,20);
   else wrap(ctx,(a.status==='idle'||a.status==='completed'?'Last: ':'')+(a.task_label||a.stage||'Available'),x+84,y+60,522,2,20);
  }
  text(ctx,'Actual coordinator-reported assignments · Task details are public-safe summaries',31,438,18,colors.muted,500,1260);
 }else{
  const metrics=[['Working',rows.filter(a=>isBusy(a.status)).length,'#87dfad'],['Available',rows.filter(a=>a.status==='idle'||a.status==='completed').length,'#a8cbca'],['Other',rows.filter(a=>!isBusy(a.status)&&!['idle','completed'].includes(a.status)).length,'#f3c170']];
  for(let i=0;i<3;i++){const [label,count,c]=metrics[i],x=28+i*425;rounded(ctx,x,99,404,116,14,colors.card);text(ctx,label.toUpperCase(),x+24,134,22,colors.muted,760);text(ctx,live?count:'—',x+26,194,60,c,850);text(ctx,'of 6 agents',x+137,191,20,colors.muted,500);}
  for(let i=0;i<6;i++){const a=rows[i],x=28+(i%3)*425,y=233+Math.floor(i/3)*88;rounded(ctx,x,y,404,77,11,colors.card);dot(ctx,x+25,y+28,a.statusColor,8);text(ctx,a.display_name,x+45,y+34,25,colors.text,760);text(ctx,a.displayStatus,x+238,y+34,20,a.statusColor,650,147);text(ctx,a.role,x+45,y+61,18,colors.muted,500,340);}
  text(ctx,'KYLE’S DOMAIN  ·  Status updates in real time; office animations are illustrative.',31,438,18,colors.muted,500,1260);
 }
}
