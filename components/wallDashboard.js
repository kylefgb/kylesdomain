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

// Original illustrated employee portraits: deliberately static artwork, not live status.
export function drawTeamPortrait(canvas,person,i){
 const c=canvas.getContext('2d'),W=canvas.width,H=canvas.height;
 const skin=['#c68c68','#dba577','#dca47a','#d1a07c','#c88c65','#e1b38a'][i],hair=['#292c2a','#513a29','#4b2731','#9b5934','#212e37','#74533d'][i];
 const bg=c.createLinearGradient(0,0,W,H);bg.addColorStop(0,'#f1e8d7');bg.addColorStop(1,person.theme);c.fillStyle=bg;c.fillRect(0,0,W,H);
 c.strokeStyle='#faf0d8';c.lineWidth=7;c.strokeRect(13,13,W-26,H-26);
 const ellipse=(x,y,rx,ry,fill)=>{c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=fill;c.fill();};
 const path=(fill,fn)=>{c.beginPath();fn(c);c.closePath();c.fillStyle=fill;c.fill();};
 ellipse(200,235,157,157,'#f5ecdd88');
 path(person.theme,q=>{q.moveTo(65,490);q.quadraticCurveTo(57,350,150,340);q.lineTo(250,340);q.quadraticCurveTo(340,350,340,490)});
 c.fillStyle=skin;c.fillRect(176,306,48,54);ellipse(200,353,32,13,skin);
 if(i===2){ellipse(200,246,98,129,hair);}if(i===4){ellipse(269,272,37,86,hair);}if(i===5){ellipse(200,122,53,45,hair);}
 ellipse(200,243,77,101,skin);ellipse(121,246,14,23,skin);ellipse(279,246,14,23,skin);
 path(hair,q=>{q.moveTo(122,243);q.quadraticCurveTo(91,135,174,128);q.quadraticCurveTo(267,107,284,215);q.lineTo(264,237);q.quadraticCurveTo(231,173,180,184);q.lineTo(132,227)});
 if(i===1||i===3){ellipse(179,149,66,28,hair);if(i===3)ellipse(221,129,38,23,hair);}
 for(const x of [169,231]){ellipse(x,245,6,8,'#2d3331');ellipse(x+2,242,1.8,2.3,'#fff4da');}
 c.strokeStyle='#8e574c';c.lineWidth=3;c.beginPath();c.moveTo(185,288);c.quadraticCurveTo(200,299,215,288);c.stroke();
 if(i===0||i===4){c.strokeStyle='#394846';c.lineWidth=5;for(const x of [169,231]){c.beginPath();c.roundRect(x-23,230,46,31,7);c.stroke();}c.beginPath();c.moveTo(192,244);c.lineTo(208,244);c.stroke();}
 if(i===0){path('#394846',q=>{q.moveTo(155,342);q.lineTo(200,440);q.lineTo(245,342);q.lineTo(275,374);q.lineTo(230,485);q.lineTo(170,485);q.lineTo(127,374)});path('#e7b67c',q=>{q.moveTo(194,355);q.lineTo(206,355);q.lineTo(215,425);q.lineTo(200,445);q.lineTo(185,425)});}
 c.fillStyle='#f4eadb';c.fillRect(20,494,W-40,96);
 c.textAlign='center';text(c,person.display_name,W/2,544,39,'#303d3c',800);text(c,'KYLE’S DOMAIN',W/2,570,14,'#7b7768',700);
 c.textAlign='left';
}
