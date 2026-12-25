// Original miniature UI illustrations; no external websites, videos, accounts or tracking.
// Both renderers use the same art so visual activity is not mistaken for actual browsing.
export const SCREEN_W=160,SCREEN_H=100;
const work=['Task board','Source research','Announcement feed','Data comparison','Edit plan','Quality checks'];
const idle=['Video player','Web browser','News reader','Photo gallery','Calendar','Puzzle game','Music library','Weather app','Map explorer'];
export function screenArtwork(i,j,status,time){
  const busy=status==='working'||status==='reviewing',available=status==='idle'||status==='completed';
  const items=[],r=(x,y,w,h,fill)=>items.push({type:'rect',x,y,w,h,fill}),t=(x,y,text,fill='#27413b',size=7)=>items.push({type:'text',x,y,text,fill,size}),p=(points,fill)=>items.push({type:'polygon',points,fill});
  const phase=Math.floor(time*2+i*2+j*3),accent=['#b8895b','#3b9f9a','#cb819d','#70a9c7','#877fc1','#86a76b'][i];
  if(!busy&&!available){r(0,0,160,100,'#263a35');r(62,40,36,20,'#314942');r(75,49,10,2,'#71877a');return {items,label:'Standby'};}
  const label=busy?(j?'Live activity':work[i]):idle[(i*2+j*3+Math.floor(time/14))%idle.length];
  const video=available&&label==='Video player';
  const gallery=available&&label==='Photo gallery';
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
  }else if(available&&label==='Calendar'){
    for(let k=0;k<35;k++){const x=6+k%7*21,y=22+Math.floor(k/7)*14;r(x,y,19,12,k===phase%35?'#c2d7c5':'#fff');t(x+3,y+9,k+1,'#71877a',6);}
  }else if(available&&label==='Puzzle game'){
    r(4,20,152,74,'#223942');for(let n=0;n<40;n++){const x=7+n%10*14,y=24+Math.floor(n/10)*17;r(x,y,11,13,['#d69f85','#7fb9a9','#dabd70','#87a6bf'][Math.floor(n+phase/4)%4]);}
  }else if(available&&label==='Music library'){
    r(6,22,58,58,'#6e8d85');r(17,33,36,36,'#263d37');r(30,46,10,10,'#d9bd85');for(let k=0;k<6;k++)r(73,24+k*10,32+(k*7+phase)%46,4,'#90ac9e');r(8,91,phase%140,3,'#6fb8a3');
  }else if(available&&label==='Weather app'){
    r(5,19,150,45,'#a8d3df');t(13,46,'28°', '#294952',23);r(95,25,27,22,'#ead391');r(111,42,32,10,'#e7eadf');for(let n=0;n<5;n++){r(8+n*30,70,25,22,'#fff');t(12+n*30,85,25+n%3+'°','#628078',8);}
  }else if(available&&label==='Map explorer'){
    r(5,20,150,72,'#b8d0b5');for(let k=0;k<6;k++){r(10,24+k*11,143,2,'#f4eddb');r(12+k*22,20,2,72,'#f3e9d4');}p([[22,83],[50,44],[88,57],[121,25],[152,40],[152,46],[121,31],[88,63],[50,50],[22,89]],'#799dbb');r(47+phase%80,40,4,7,'#d27b6a');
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

// Original illustrative games for the lounge console and Jonatan's game display.
export function gameArtwork(kind,time,playing=true){
 const items=[],r=(x,y,w,h,fill)=>items.push({type:'rect',x,y,w,h,fill}),p=(points,fill)=>items.push({type:'polygon',points,fill}),t=(x,y,text,fill='#eff5e9',size=7)=>items.push({type:'text',x,y,text,fill,size});
 const phase=Math.floor(time*12);
 if(!playing){r(0,0,160,100,'#172b30');t(14,45,'KYLE’S LOUNGE','#cce1d4',12);t(31,62,'Console standby','#91b1a7',8);return {items,label:'Console standby'};}
 r(0,0,160,100,'#14272e');t(6,10,kind.toUpperCase(),'#e9e9d9',8);t(121,10,'2 PLAYERS','#a5d5b9',6);
 if(kind==='Rally'){r(4,15,152,78,'#91bdc4');p([[59,15],[101,15],[150,94],[10,94]],'#53615e');r(78,17,4,76,'#d8d1a4');for(let k=0;k<7;k++)r(77,15+(k*12+phase)%78,5,5,'#efead0');r(49+Math.sin(time)*10,57,18,28,'#de8a68');r(100+Math.cos(time*.8)*10,49,18,28,'#79b8cf');}
 else if(kind==='Puzzle duel'){for(let side=0;side<2;side++){r(6+side*78,16,72,77,'#29404b');for(let n=0;n<35;n++){const x=8+side*78+n%7*9,y=18+Math.floor(n/7)*14;r(x,y,8,12,['#ce987e','#7db5a3','#d9bb70','#8baccc'][Math.floor(n+phase/8+side)%4]);}}}
 else if(kind==='Star arcade'){r(4,16,152,79,'#192d4b');for(let n=0;n<22;n++)r((n*37)%148+6,(n*19+phase)%76+17,2,2,'#c7e0e5');p([[40,70],[29,88],[51,88]],'#d9a074');p([[120,64],[108,84],[132,84]],'#8fb7d9');for(let n=0;n<4;n++)r(39+n*24,18+(phase+n*13)%60,4,8,'#eedf9c');}
 else{r(7,18,146,75,'#426f78');r(78,18,2,75,'#d7e6de');r(11,34+Math.sin(time)*15,6,25,'#d7bb84');r(143,36+Math.cos(time)*15,6,25,'#a4d3c4');r(16+((phase*5)%124),45+Math.sin(time*2)*23,6,6,'#fff1cc');}
 return {items,label:kind};
}
export function drawGameScreen(canvas,kind,time,playing=true){const ctx=canvas.getContext('2d'),{items}=gameArtwork(kind,time,playing);for(const item of items){ctx.fillStyle=item.fill;if(item.type==='rect')ctx.fillRect(item.x,item.y,item.w,item.h);else if(item.type==='text'){ctx.font='bold '+item.size+'px sans-serif';ctx.fillText(item.text,item.x,item.y);}else{ctx.beginPath();item.points.forEach(([x,y],n)=>n?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill();}}}
export function portraitArtwork(status,time){
 const live=status==='working'||status==='reviewing',available=status==='idle'||status==='completed',items=[],r=(x,y,w,h,fill)=>items.push({type:'rect',x,y,w,h,fill}),t=(x,y,text,fill='#29443c',size=7)=>items.push({type:'text',x,y,text,fill,size});
 r(0,0,100,160,live||available?'#e9eee4':'#263a35');if(!live&&!available)return {items,label:'Portrait standby'};
 r(0,0,100,15,'#31554b');t(5,10,live?'TASK NOTES':'READING LIST','#e9f0e5',7);
 for(let row=0;row<8;row++){const y=20+row*17;r(4,y,92,15,'#fff');r(8,y+3,10,9,['#86b5a0','#d6bea0','#a8bfd0'][row%3]);r(22,y+4,46+(row*13+Math.floor(time*2))%20,2,'#679388');r(22,y+9,49+(row*3)%17,2,'#a3b5a9');}
 return {items,label:live?'Portrait task notes':'Portrait reading list'};
}
export function drawPortraitScreen(canvas,status,time){const ctx=canvas.getContext('2d'),{items}=portraitArtwork(status,time);for(const o of items){ctx.fillStyle=o.fill;if(o.type==='rect')ctx.fillRect(o.x,o.y,o.w,o.h);else{ctx.font='bold '+o.size+'px sans-serif';ctx.fillText(o.text,o.x,o.y);}}}
