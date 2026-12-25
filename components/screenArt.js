// Original miniature UI illustrations; no external websites, videos, accounts or tracking.
// Both renderers use the same art so visual activity is not mistaken for actual browsing.
export const SCREEN_W=160,SCREEN_H=100;
const work=['Task board','Source research','Announcement feed','Data comparison','Edit plan','Quality checks'];
const idle=['Video player','Web browser','Video player','News reader','Photo gallery','Web browser'];
export function screenArtwork(i,j,status,time){
  const busy=status==='working'||status==='reviewing',available=status==='idle'||status==='completed';
  const items=[],r=(x,y,w,h,fill)=>items.push({type:'rect',x,y,w,h,fill}),t=(x,y,text,fill='#27413b',size=7)=>items.push({type:'text',x,y,text,fill,size}),p=(points,fill)=>items.push({type:'polygon',points,fill});
  const phase=Math.floor(time*2+i*2+j*3),accent=['#b8895b','#3b9f9a','#cb819d','#70a9c7','#877fc1','#86a76b'][i];
  if(!busy&&!available){r(0,0,160,100,'#263a35');r(62,40,36,20,'#314942');r(75,49,10,2,'#71877a');return {items,label:'Standby'};}
  const label=busy?(j?'Live activity':work[i]):(j?'Web browser':idle[i]);
  const video=available&&!j&&(i===0||i===2);
  const gallery=available&&!j&&i===4;
  if(video){
    r(0,0,160,100,'#1c2928');r(0,0,160,14,'#f5f1e8');r(5,4,12,7,'#dc534e');p([[9,5],[9,10],[14,7.5]],'#fff');t(21,10,'VIDEOS', '#293633',7);
    r(5,19,105,65,'#bfd4d3');r(5,55,105,29,'#739f93');p([[5,64],[35,32],[60,65]],'#768f81');p([[32,70],[74,24],[110,72]],'#507c70');p([[56,43],[74,24],[91,44]],'#e4e9cf');
    r(15+(phase%14)*4,60,22,3,'#d7eac7');r(5,78,105,6,'#344945');r(5,82,105,2,'#e0c8c1');r(5,82,20+phase%84,2,'#e65c53');
    for(let n=0;n<3;n++){r(116,20+n*22,36,17,['#8bad9b','#c8ae8e','#7398a5'][n]);r(116,38+n*22,27,2,'#a2b8ad');}
    t(6,94,'Now playing','#e5f0e3',6);return {items,label};
  }
  r(0,0,160,100,busy&&j?'#263b35':'#f1f2e8');
  r(0,0,160,15,busy?'#29443c':'#dbe5db');
  for(let k=0;k<3;k++)r(4+k*6,5,3,3,['#d9a38b','#e4cd91','#9bc3b2'][k]);
  r(26,3,105,9,busy?'#4e6d60':'#f9fbf5'); t(30,10,label,busy?'#e3f1df':'#53695e',6);
  if(busy&&j){
    for(let k=0;k<10;k++){r(7,21+k*7,8,2,'#769e88');r(20+(k%3)*5,21+k*7,35+(k*11+phase*3)%82,2,[accent,'#9bc8ad','#d6c282'][k%3]);}
    r(19+(phase%8)*12,90,3,4,'#f6e8bd');
  }else if(busy&&i===0){
    for(let c=0;c<3;c++){r(5+c*52,20,46,73,'#dfe8dd');r(8+c*52,24,40,6,accent);for(let k=0;k<3;k++){r(8+c*52,35+k*18,40,14,'#fff');r(11+c*52,39+k*18,15+(k*4+c*3)%22,2,'#778c80');r(11+c*52,45+k*18,(phase+k*11+c*5)%35,2,accent);}}
  }else if(busy&&i===3){
    r(6,19,148,73,'#fff');r(6,19,148,11,accent);
    for(let k=0;k<6;k++){r(6,32+k*10,148,1,'#d2ded8');for(let c=0;c<4;c++){r(10+c*36,35+k*10,14+(phase+k*c)%15,3,(k+c)%4===0?accent:'#a0b7b1');}}
    for(let c=1;c<4;c++)r(6+c*36,30,1,63,'#d2ded8');
  }else if(busy&&i===5){
    r(7,20,90,73,'#fff');for(let k=0;k<6;k++){r(12,25+k*10,6,6,k<=phase%6?'#65aa87':'#d1dad2');r(23,27+k*10,50+(k*3)%19,2,'#84978a');}
    r(108,20,45,73,'#d9e7d6');for(let k=0;k<5;k++)r(113+k*7,84-(10+(phase+k*13)%47),5,10+(phase+k*13)%47,accent);
  }else if(busy&&i===4){
    r(25,20,110,74,'#fff');r(34,25,67,5,accent);for(let k=0;k<8;k++)r(34+(k%3===1?6:0),36+k*6,40+(k*9+phase*2)%47,2,'#9ba9a1');r(86+phase%14,84,2,6,accent);
  }else if(gallery){
    for(let k=0;k<6;k++){const x=6+k%3*51,y=20+Math.floor(k/3)*38;r(x,y,46,33,['#b8cfca','#d8c6a4','#9bb6bb','#afb9a2','#c7b5c0','#d4cba2'][k]);p([[x,y+33],[x+19,y+7],[x+46,y+33]],['#70968c','#9c9873','#6d9497'][k%3]);r(x+29,y+5,7,7,'#ede6bf');}
  }else{
    r(5,20,150,13,available?'#a9c7b5':accent);r(11,24,52,4,'#f6f4e9');
    for(let k=0;k<3;k++){const y=38+k*19;r(6,y,148,17,'#fff');r(10,y+3,23,11,['#9ab6a7','#d5c0a0','#8fa9b8'][(k+i)%3]);r(38,y+4,64+(k*7+phase)%35,3,accent);r(38,y+10,74-(k*7)%22,2,'#a6b9ac');}
    r(5,96,30+(phase%120),2,accent);
  }
  return {items,label};
}
export function drawScreen(canvas,index,secondary,status,time){
  const ctx=canvas.getContext('2d'),{items}=screenArtwork(index,secondary,status,time);
  for(const item of items){ctx.fillStyle=item.fill;if(item.type==='rect')ctx.fillRect(item.x,item.y,item.w,item.h);else if(item.type==='text'){ctx.font='bold '+item.size+'px sans-serif';ctx.fillText(item.text,item.x,item.y);}else{ctx.beginPath();item.points.forEach(([x,y],n)=>n?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill();}}
}
