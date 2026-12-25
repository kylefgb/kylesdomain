// Original miniature UI illustrations; no external websites, videos, accounts or tracking.
// Both renderers use the same art so visual activity is not mistaken for actual browsing.
export const SCREEN_W=160,SCREEN_H=100;
const work=['Task board','Source research','Announcement feed','Data comparison','Edit plan','Quality checks'];
const idle=['Video player','Web browser','News reader','Photo gallery','Calendar','Puzzle game','Music library','Weather app','Map explorer'];
function legacyScreenArtwork(i,j,status,time){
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

// Original panoramic city artwork, with architectural façades and depth.
// Shared SVG texture: consistent view in both the 3D office and SVG fallback.
const cityCache=new Map();
export function cityWindowData(night=false){
 const key=night?'night':'day';if(cityCache.has(key))return cityCache.get(key);
 const W=1500,H=310,defs=`<linearGradient id="sky" x2="0" y2="1"><stop stop-color="${night?'#101e36':'#75b6ce'}"/><stop offset=".66" stop-color="${night?'#344c67':'#b8d6dc'}"/><stop offset="1" stop-color="${night?'#715d72':'#f1d7b2'}"/></linearGradient><linearGradient id="glass" x2="1" y2="1"><stop stop-color="${night?'#263d56':'#a6c6d1'}"/><stop offset=".54" stop-color="${night?'#24364c':'#648da5'}"/><stop offset="1" stop-color="${night?'#13263a':'#466b83'}"/></linearGradient><linearGradient id="haze" x2="0" y2="1"><stop offset=".55" stop-color="${night?'#544f6a':'#ecd9c6'}" stop-opacity="0"/><stop offset="1" stop-color="${night?'#544f6a':'#ecd9c6'}" stop-opacity=".26"/></linearGradient>`;
 const parts=[`<rect width="${W}" height="${H}" fill="url(#sky)"/>`];
 const rng=n=>{const f=Math.sin(n*127.1+78.233)*43758.5453;return f-Math.floor(f);};
 if(night){parts.push('<circle cx="1250" cy="49" r="16" fill="#f6ebcf" opacity=".88"/>');for(let j=0;j<55;j++)parts.push(`<circle cx="${Math.round(rng(j+52)*W)}" cy="${Math.round(rng(j+673)*125)}" r="${(rng(j+41)*.8+.15).toFixed(1)}" fill="#fff6df" opacity=".52"/>`);}
 else{parts.push('<circle cx="1287" cy="53" r="53" fill="#ffe4b7" opacity=".35"/>');for(let j=0;j<7;j++){let x=j*218+rng(j+80)*90;parts.push(`<path d="M${x} ${56+j%3*23} q34 -8 80 1 t110 0" fill="none" stroke="#f5f3e8" stroke-width="4" stroke-linecap="round" opacity=".36"/>`);}}
 // Distant towers soften into the horizon, with aerial perspective.
 for(let j=0;j<40;j++){const x=j*40-20,w=28+Math.round(rng(j+22)*22),h=34+Math.round(rng(j+44)*85),y=310-h;const col=night?['#405064','#48566b','#506173'][j%3]:['#a0b4bb','#b1bfc3','#96adb6'][j%3];parts.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${col}" opacity=".87"/><rect x="${x+4}" y="${y-4}" width="${w-8}" height="5" fill="${col}"/>`);if(j%5===0)parts.push(`<path d="M${x+w/2} ${y}v-13" stroke="${col}" stroke-width="1.4"/>`);}
 const palettes=night?[['#394858','#26394c','#637182'],['#515365','#343b4c','#727185'],['#283f57','#182d40','#56758a'],['#5b5158','#34333d','#7c6a66']]:[['#d1c4ad','#a99d8e','#f0e2c9'],['#bec6c6','#909fa5','#e2e7df'],['#88a8b8','#5c7e93','#c8dce1'],['#b9947e','#8e756c','#dfc4ac']];
 const buildings=[[-30,94,138,0],[68,100,190,2],[169,90,116,3],[256,122,219,1],[377,79,139,0],[455,112,245,2],[562,88,167,1],[650,102,189,3],[752,113,143,0],[862,100,225,2],[958,91,158,1],[1053,110,201,0],[1160,100,133,3],[1254,116,230,2],[1370,97,169,1],[1454,90,118,0]];
 for(let i=0;i<buildings.length;i++){
   let [x,w,h,k]=buildings[i],y=H-h,side=Math.max(8,Math.round(w*.13)),[front,dark,light]=palettes[k],roofY=y-7;
   parts.push(`<path d="M${x} ${y} l${side} -7 h${w} l-${side} 7z" fill="${light}"/><path d="M${x+w} ${y} l${side} -7 V${H} h-${side}z" fill="${dark}"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${k===2?'url(#glass)':front}"/>`);
   if(k===2){ // Contemporary glass towers, reflective bands and mechanical crown.
     for(let v=1;v<6;v++)parts.push(`<path d="M${x+v*w/6} ${y+9}V${H}" stroke="${dark}" stroke-width="1.2"/>`);
     parts.push(`<rect x="${x+4}" y="${y-13}" width="${w-8}" height="12" fill="${dark}"/><path d="M${x+10} ${y-13}h${w-20}" stroke="${light}" stroke-width="2"/>`);
     if(i%3===1)parts.push(`<path d="M${x+w*.5} ${y-13}v-19" stroke="${dark}" stroke-width="2"/><circle cx="${x+w*.5}" cy="${y-32}" r="2" fill="${night?'#ed9987':light}"/>`);
   }else{
     parts.push(`<rect x="${x-2}" y="${y+2}" width="${w+3}" height="5" fill="${light}"/><rect x="${x+8}" y="${y-9}" width="${w*.32}" height="9" fill="${dark}"/>`);
     for(let floor=y+24;floor<H;floor+=24)parts.push(`<path d="M${x+2} ${floor}h${w-4}" stroke="${light}" opacity=".60" stroke-width="2"/>`);
     if(k===0&&i%2===1)parts.push(`<rect x="${x+w*.28}" y="${y-15}" width="${w*.4}" height="9" fill="${front}"/>`);
   }
   const cols=k===2?6:k===3?4:5,stepX=w/cols,stepY=k===2?16:24,winW=Math.min(stepX-5,k===2?stepX-3:11),winH=k===2?11:15;
   for(let row=0;y+11+row*stepY+winH<H;row++)for(let c=0;c<cols;c++){
      const xx=x+c*stepX+(stepX-winW)/2,yy=y+11+row*stepY,lit=night&&rng(i*1000+row*19+c)>.68,window=night?(lit?['#f4d19a','#eac17d','#d4b994'][(row+c)%3]:'#273849'):(k===2?['#bad9df','#668ea4','#91b7c6'][(row+c+i)%3]:'#5d7b87');
      parts.push(`<rect x="${xx.toFixed(1)}" y="${yy}" width="${winW.toFixed(1)}" height="${winH}" rx=".6" fill="${window}"/><path d="M${(xx+winW/2).toFixed(1)} ${yy}v${winH}" stroke="${dark}" stroke-width=".55" opacity=".6"/>`);
   }
   if(k!==2&&i%4===0)for(let f=0;f<3;f++){let yy=y+16+f*46;if(yy<H-10)parts.push(`<rect x="${x+w*.15}" y="${yy+17}" width="${w*.7}" height="3" fill="${dark}"/><path d="M${x+w*.15} ${yy+12}h${w*.7}v5" stroke="${light}" fill="none" stroke-width=".8"/>`);}
 }
 parts.push('<rect width="1500" height="310" fill="url(#haze)"/>');
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>${defs}</defs>${parts.join('')}</svg>`;
 const uri='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);cityCache.set(key,uri);return uri;
}

export function poweredOffArtwork(w=SCREEN_W,h=SCREEN_H){return {label:'Powered off',items:[{type:'rect',x:0,y:0,w,h,fill:'#131d20'},{type:'rect',x:0,y:0,w,h:Math.max(2,h*.035),fill:'#1c292c'}]};}
export function televisionArtwork(power,time,gameKind=null,gameElapsed=0){
 if(!power)return poweredOffArtwork();if(gameKind)return gameArtwork(gameKind,gameElapsed,true);
 const items=[],r=(x,y,w,h,fill)=>items.push({type:'rect',x,y,w,h,fill}),p=(points,fill)=>items.push({type:'polygon',points,fill}),t=(x,y,text,fill='#f8f1d9',size=7)=>items.push({type:'text',x,y,text,fill,size});
 const clock=Math.max(0,Number.isFinite(time)?time:0),clip=Math.floor(clock/14)%4,q=clock%14;
 const disk=(x,y,radius,color,n=10)=>p(Array.from({length:n},(_,i)=>[x+Math.cos(i*Math.PI*2/n)*radius,y+Math.sin(i*Math.PI*2/n)*radius]),color);
 const star=(x,y,radius,color)=>p(Array.from({length:10},(_,i)=>{const a=-Math.PI/2+i*Math.PI/5,d=radius*(i%2?.42:1);return [x+Math.cos(a)*d,y+Math.sin(a)*d]}),color);
 const pine=(x,y,w,h,col='#245d57')=>{r(x-1.5,y-9,3,9,'#755647');for(let k=0;k<3;k++){const yy=y-h*.22-k*h*.24,ww=w*(1-k*.22);p([[x,yy-h*.43],[x-ww/2,yy],[x+ww/2,yy]],col);p([[x,yy-h*.43],[x-ww*.17,yy-h*.15],[x,yy-h*.19],[x+ww*.05,yy-h*.1]],'#c3dbe0');}};
 const snow=(n=22)=>{for(let i=0;i<n;i++){const x=(i*43.73+q*(1.1+(i%3)*.3)+Math.sin(q*.6+i)*2+160)%160,y=(i*19.27+q*(4+(i%4)))%88;r(x,y,i%6===0?2:1,i%6===0?2:1,i%4?'#e4f0ee':'#fff9e9');}};
 const gift=(x,y,w,h,color)=>{r(x,y,w,h,color);r(x+w*.43,y,w*.15,h,'#e5c67a');r(x,y+h*.35,w,h*.13,'#e5c67a');};
 const labels=['Snowy Christmas village','Cozy fireplace','Christmas tree lights','Holiday train'];
 if(clip===0){
   r(0,0,160,100,'#223f60');r(0,44,160,48,'#92b8c5');disk(128,19,9,'#f7efc9');p([[0,52],[27,20],[54,55],[82,29],[117,57],[146,22],[160,42],[160,75],[0,75]],'#688fac');p([[0,67],[37,38],[80,70],[116,44],[160,66],[160,86],[0,86]],'#abbfcf');p([[0,73],[53,67],[117,70],[160,62],[160,89],[0,89]],'#e1e8e7');
   for(const [x,y,w,h,c] of [[25,75,25,22,'#a35753'],[75,80,29,25,'#607d88'],[117,72,23,20,'#b48a67']]){r(x-w/2,y-h,w,h,c);p([[x-w*.62,y-h+1],[x,y-h-13],[x+w*.62,y-h+1]],'#563b49');p([[x-w*.64,y-h-1],[x,y-h-15],[x+w*.64,y-h-1],[x+w*.42,y-h-2],[x,y-h-10],[x-w*.42,y-h-2]],'#edf1eb');r(x+5,y-h-10,5,10,'#745451');r(x-3,y-10,6,10,'#4c443e');for(const dx of [-w*.33,w*.17]){r(x+dx,y-h+6,5,7,'#efcd88');r(x+dx+2,y-h+6,1,7,'#9a7657');}for(let j=0;j<3;j++){const sy=y-h-12-((q*2+j*5)%13);disk(x+8+j*1.4,sy,1.6+j*.45,'#a3b9c5',8);}}
   pine(8,84,15,35);pine(52,80,13,29);pine(145,86,18,37);snow();
 }else if(clip===1){
   r(0,0,160,100,'#4c3440');r(0,75,160,20,'#70494a');r(33,17,94,68,'#8e6a5b');for(let y=19;y<84;y+=8){r(34,y,91,1,'#b3907a');for(let x=36+(Math.floor(y/8)%2)*12;x<125;x+=24)r(x,y,1,7,'#b3907a');}r(46,37,68,47,'#34242c');p([[46,37],[59,29],[101,29],[114,37]],'#34242c');r(27,15,106,7,'#5e3e35');r(25,21,110,4,'#ae7950');r(29,84,102,5,'#5d433c');
   for(let i=0;i<3;i++){const x=49+i*27;r(x-4,24,9,5,'#eae0c7');p([[x-4,29],[x+5,29],[x+4,40],[x+10,42],[x+9,47],[x-5,46]],i%2?'#548b72':'#bd424a');}
   for(let i=0;i<4;i++){const x=59+i*13,hh=14+Math.sin(q*3+i*1.6)*6+(i%2)*7;p([[x-9,81],[x-7,72],[x-4,79-hh],[x,70-hh*.5],[x+4,78-hh*.65],[x+8,74],[x+10,81]],'#db673e');p([[x-5,81],[x-2,76],[x+1,75-hh*.57],[x+4,78],[x+6,81]],'#f7c36c');}p([[52,78],[83,73],[107,79],[105,83],[52,83]],'#775040');p([[56,80],[68,77],[92,83],[57,85]],'#9c5a34');
   for(let j=0;j<10;j++)r(61+(j*11)%41+Math.sin(q+j)*2,73-(j*11+q*9)%35,1,2,j%2?'#f8cf77':'#d97747');gift(10,67,18,17,'#648b78');gift(131,73,20,13,'#b84c53');
 }else if(clip===2){
   r(0,0,160,100,'#6a4650');r(0,73,160,20,'#976853');r(103,6,47,57,'#2e496a');r(105,8,43,53,'#6b91ac');disk(137,19,7,'#e6e0c1');p([[105,45],[119,31],[144,48],[148,39],[148,61],[105,61]],'#bed3d9');for(let i=0;i<11;i++)r(106+(i*13.3)%40,10+(i*19+q*5)%48,1,1,'#e8f1eb');r(126,6,2,57,'#b4886d');r(103,32,47,2,'#b4886d');r(100,61,53,4,'#b4886d');
   r(66,73,8,11,'#77513f');for(let k=0;k<5;k++){const y=79-k*12,w=69-k*12;p([[70,y-32],[70-w/2,y],[70+w/2,y]],['#255f49','#327757','#246a51','#3d895f','#4a9266'][k]);for(let j=0;j<6-k;j++){const x=70-w*.31+j*w*.62/Math.max(1,5-k),yy=y-5-(j%2)*4,lit=(Math.floor(q*2)+j+k)%3!==0;disk(x,yy,lit?2.5:1.7,['#e3bd62','#c84e53','#fbebc2'][(j+k)%3],8);}}star(70,9,7,'#f4cf69');gift(30,76,17,12,'#ca4c56');gift(48,79,16,9,'#ad825c');gift(91,72,13,16,'#4c8871');gift(108,78,18,10,'#c94c56');
 }else{
   r(0,0,160,100,'#455c7e');disk(130,14,8,'#e8e4c7');p([[0,53],[42,17],[72,50],[119,25],[160,49],[160,72],[0,72]],'#7596b2');p([[32,28],[42,17],[54,30],[43,26]],'#eef3ed');p([[108,35],[119,25],[131,35],[120,33]],'#eef3ed');r(0,56,160,35,'#d9e7e6');for(let i=0;i<7;i++)pine(8+i*25,73,15+(i%3)*5,31+(i%2)*11);r(0,79,160,2,'#586d78');r(0,85,160,2,'#586d78');for(let x=0;x<160;x+=10)r(x,81,6,4,'#8f8280');
   const x=q/14*260-90;for(let car=2;car>=0;car--){const xx=x-car*30;if(xx>165||xx+27<0)continue;r(xx,65,27,15,car?'#317c68':'#bd4149');r(xx,63,27,3,'#dfc184');if(car){for(let j=0;j<3;j++)r(xx+4+j*7,68,4,6,'#eed28c');}else{r(xx+4,56,11,10,'#b84b4f');r(xx+18,58,5,9,'#48565b');r(xx+21,70,6,6,'#efd28a');for(let j=0;j<3;j++)disk(xx+20-j*3,53-((q*7+j*5)%13),2+j,'#e4e9e7',8);}for(const dx of [6,20]){disk(xx+dx,80,4,'#34434d',8);disk(xx+dx,80,1.5,'#d3b67d',8);}}snow(17);
 }
 r(0,89,160,11,'#253b3d');star(7,94,3,'#efca72');t(13,97,labels[clip].toUpperCase(),'#f5eed9',6);r(144,95,12,1,'#5b7775');r(144,95,12*q/14,1,'#e9c36b');
 return {items,label:'Christmas video: '+labels[clip]};
}
function paintLocalScreen(canvas,art){const ctx=canvas.getContext('2d');for(const v of art.items){ctx.fillStyle=v.fill;if(v.type==='rect')ctx.fillRect(v.x,v.y,v.w,v.h);else if(v.type==='text'){ctx.font='bold '+v.size+'px sans-serif';ctx.fillText(v.text,v.x,v.y);}else{ctx.beginPath();v.points.forEach(([x,y],n)=>n?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill();}}}
export function drawPoweredOff(canvas){paintLocalScreen(canvas,poweredOffArtwork(canvas.width,canvas.height));}
export function drawTelevision(canvas,power,time,gameKind=null,gameElapsed=0){paintLocalScreen(canvas,televisionArtwork(power,time,gameKind,gameElapsed));}
// Distinct original miniature UI programs, explicitly illustrative.
const ROLE_PROGRAMS=[
 {1:[['kanban','Operations board'],['timeline','Dispatch timeline']],2:[['charts','Fleet analytics'],['map','Service overview']],3:[['console','Task console'],['log','Review log']]},
 {0:[['search','Source research'],['document','Operator reference'],['map','Route research']]},
 {0:[['feed','Announcement feed'],['search','Public notices'],['calendar','Advisory calendar']]},
 {0:[['table','Route comparison'],['charts','Data reconciliation']],1:[['diff','Difference report'],['log','Discrepancy log']]},
 {0:[['checklist','QA checklist'],['table','Fare validation'],['charts','Quality report']]},
 {0:[['document','Route editor'],['table','Schedule edits']],1:[['kanban','Publishing queue'],['timeline','Update checklist']]}
];
const QUIET_PROGRAMS=[['calendar','Calendar'],['gallery','Photo gallery'],['map','Travel map'],['weather','Weather'],['music','Music library'],['document','Notebook'],['search','Web search'],['feed','News reader'],['puzzle','Puzzle game'],['log','Reading journal'],['charts','Personal dashboard'],['checklist','Daily planner'],['timeline','Upcoming events']];
const programColors=['#b8895b','#3b9f9a','#cb819d','#70a9c7','#877fc1','#86a76b'];
export function youtubeArtwork(status,time){
 if(!['working','reviewing','idle','completed'].includes(status))return legacyScreenArtwork(0,4,status,time);
 const items=[],r=(x,y,w,h,fill)=>items.push({type:'rect',x,y,w,h,fill}),t=(x,y,text,fill='#f3f1ed',size=7)=>items.push({type:'text',x,y,text,fill,size}),p=(points,fill)=>items.push({type:'polygon',points,fill});
 r(0,0,160,100,'#172025');r(0,0,160,15,'#222b2f');r(5,4,13,8,'#e74240');p([[10,5],[10,11],[15,8]],'#ffffff');t(21,10,'YouTube','#ffffff',9);r(72,3,81,9,'#384347');t(77,9,'Search videos','#a5b4b6',5);
 r(5,19,104,59,'#a5d1dc');p([[5,57],[31,29],[53,57],[72,34],[109,55],[109,78],[5,78]],'#5d9388');p([[30,33],[31,29],[37,35]],'#e9efcc');r(5,58,104,20,'#519aa8');
 const x=9+(time*5.4)%76,y=66+Math.sin(time*2)*1.3;
 r(x-3,y+5,23,1,'#d1edeb');r(x-7,y+7,20,1,'#abdce0');p([[x,y],[x+23,y],[x+21,y+6],[x+3,y+6]],'#e8e3c9');r(x+4,y-5,15,5,'#f7efe1');r(x+7,y-9,8,4,'#ece5cc');r(x+10,y-8,4,2,'#487b90');r(x+19,y-3,5,3,'#d98752');
 for(let k=0;k<3;k++){const cx=8+(time*2+k*37)%85;r(cx,24+k*3,13,2,'#e8efdf');}
 r(5,73,104,5,'#20292a');r(5,76,104,2,'#6b7577');r(5,76,12+(time*2.5)%92,2,'#ee3538');r(7,73,1,2,'#ffffff');r(10,73,1,2,'#ffffff');t(89,75,'HD','#ebefe9',4);
 t(5,86,'Island ferry views • Original','#f5f3ec',6.5);t(5,94,'Kyle’s travel studio','#aab9b7',5.5);r(82,90,27,7,'#374647');t(86,95,'SIMULATED','#d5ddda',3.8);
 for(let k=0;k<3;k++){const yy=19+k*26;r(114,yy,41,15,['#87aab6','#98bca4','#c1a47d'][k]);p([[114,yy+15],[127,yy+3],[139,yy+15],[150,yy+7],[155,yy+15]],['#5f8584','#6c9278','#806e58'][k]);r(114,yy+17,38,2,'#c5cdcc');r(114,yy+20,25,2,'#6f8383');}
 return {items,label:'YouTube · simulated video'};
}
function interfaceArtwork(type,label,i,j,time){const items=[],a=programColors[i]||'#759888',n=Math.floor(time*3+i*7+j*13),r=(x,y,w,h,fill)=>items.push({type:'rect',x,y,w,h,fill}),t=(x,y,text,fill='#31443f',size=6)=>items.push({type:'text',x,y,text,fill,size}),p=(points,fill)=>items.push({type:'polygon',points,fill});
 const dark=['console','diff','puzzle','music'].includes(type);r(0,0,160,100,dark?'#202e34':'#edf0eb');r(0,0,160,13,dark?'#314448':'#365953');t(5,9,label,'#f5f4e6',7.5);r(135,4,4,4,'#7bd0a0');r(143,4,4,4,'#dfb57d');r(151,4,4,4,'#cf887e');
 const lines=(x,y,w,count,color='#879a90')=>{for(let k=0;k<count;k++)r(x,y+k*5,Math.max(7,w-((k*9+n)%21)),2,color);};
 switch(type){
 case 'kanban':for(let c=0;c<3;c++){const x=4+c*51;r(x,17,47,79,'#d9e5dc');r(x,17,47,8,[a,'#7aab98','#b7a578'][c]);t(x+3,23,['TO DO','ACTIVE','REVIEW'][c],'#eef4ed',5);for(let k=0;k<3;k++){const y=29+k*20;r(x+3,y,41,16,'#fff');r(x+5,y+2,3,11,[a,'#8bb69c','#cea87f'][(c+k)%3]);lines(x+10,y+4,28,2);}}break;
 case 'charts':for(let k=0;k<3;k++){r(4+k*51,17,47,17,'#fbfcf7');t(7+k*51,23,['STATUS','REVIEW','TREND'][k],a,5);t(8+k*51,31,String(10+(k*17+n%8)), '#3a514a',8);}r(4,39,98,57,'#fff');for(let k=0;k<8;k++){const h=10+(k*9+n%11)%38;r(11+k*11,91-h,7,h,k%2?a:'#88ae9f');}r(108,39,48,57,'#f8faf6');for(let k=0;k<6;k++){r(112,43+k*8,5,5,a);r(120,44+k*8,18+(k*3+n)%15,2,'#778f85');}break;
 case 'console':r(4,17,152,78,'#152a2d');for(let k=0;k<12;k++){t(7,23+k*6,String(k+1).padStart(2,'0'),'#7a918c',5);r(20+(k%3)*7,21+k*6,25+(k*11+n*2)%96,2,[a,'#9bd6b9','#d9c48c'][k%3]);}r(20+(n%12)*8,92,5,2,'#9ceabe');break;
 case 'timeline':r(4,17,152,78,'#fff');for(let c=0;c<7;c++){const x=44+c*15;r(x,19,1,70,'#d9e3db');t(x+2,24,String(c+1),'#6d8178',5);}for(let k=0;k<7;k++){const y=30+k*9;r(8,y,26+(k*3)%8,2,'#718b81');r(44+(k*7+n%4)%35,y-1,17+(k*11)%48,5,[a,'#90bca4','#c4ad83'][k%3]);}break;
 case 'map':r(4,17,152,78,'#bad0bd');for(let k=0;k<7;k++){r(4,24+k*10,152,2,'#f5f0df');r(20+k*20,17,2,78,'#f5f0df');}p([[4,82],[36,50],[84,61],[115,27],[156,36],[156,17],[4,17]],'#8fb9c5');p([[14,89],[39,57],[83,67],[112,34],[152,41],[152,45],[113,38],[84,72],[40,61],[16,93]],a);for(let k=0;k<5;k++)r(19+k*29,52+(k*7)%25,5,5,'#e9bf80');r(42+n%55,61,6,5,'#e87a69');break;
 case 'search':r(7,18,146,12,'#fff');r(11,22,93,4,a);r(133,18,20,12,'#7eaa99');for(let k=0;k<4;k++){const y=34+k*15;r(7,y,146,13,'#fff');r(10,y+2,41+(k*13)%40,3,'#4e879d');lines(10,y+7,98,1);r(132,y+3,15,7,['#90b4b0','#a1bfa2','#c7b089'][k%3]);}break;
 case 'feed':r(4,17,24,78,'#d4e2d8');for(let k=0;k<7;k++){r(7,21+k*10,5,5,a);r(14,23+k*10,10,2,'#8c9b92');}for(let k=0;k<3;k++){const y=17+k*27;r(32,y,124,24,'#fff');r(35,y+3,7,7,[a,'#7ea993','#c6ae83'][k]);r(45,y+4,48,2,'#708d7f');lines(36,y+13,70,2);r(118,y+4,34,16,['#adc4b5','#aac0cb','#d5c3a7'][k]);}break;
 case 'table':r(4,17,152,78,'#fff');r(4,17,152,10,a);for(let c=1;c<5;c++)r(4+c*30,27,1,68,'#d5dfd7');for(let k=0;k<8;k++){const y=29+k*8;if(k===n%8)r(4,y,152,7,'#e1ead7');for(let c=0;c<5;c++)r(8+c*30,y+2,8+(k*7+c*9)%17,2,c===4?a:'#91a79e');r(4,y+7,152,1,'#dfe6df');}break;
 case 'diff':for(let c=0;c<2;c++){const x=4+c*77;r(x,17,73,78,'#263a39');t(x+4,24,c?'PROPOSED':'CURRENT',c?'#a4d3a9':'#e1a49b',6);for(let k=0;k<10;k++){const y=28+k*6;r(x+3,y,67,5,k%3===c?(c?'#355e46':'#634247'):'#293f40');r(x+7,y+1,19+(k*9+n)%38,2,k%3===c?(c?'#a5d7ad':'#e0a8a1'):'#92a9a3');}}break;
 case 'document':r(16,17,128,78,'#fff');r(25,23,67,6,a);for(let k=0;k<11;k++)r(25,35+k*5,63+(k*17+n)%45,2,'#879d92');r(25+((n%8)*11),92,5,2,a);break;
 case 'checklist':r(4,17,100,78,'#fff');r(109,17,47,78,'#dce7df');for(let k=0;k<8;k++){const y=22+k*9;r(8,y,6,6,k<=n%8?'#6da98c':'#d3ddd4');lines(19,y+2,75,1);}t(113,27,'CHECKED',a,5);t(116,43,String(45+n%50)+'%',a,12);for(let k=0;k<4;k++)r(114,63+k*6,13+(k*7+n)%23,3,a);break;
 case 'log':r(5,17,150,78,'#fff');for(let k=0;k<8;k++){const y=21+k*9;r(9,y,6,6,k%3===0?'#80b194':k%3===1?'#e4bd7f':'#a7b7b0');r(21,y+1,22,2,'#8b9d92');r(49,y+1,43+(k*7+n)%49,2,a);r(137,y+1,12,3,'#a9bdb1');}break;
 case 'calendar':for(let k=0;k<35;k++){const x=5+k%7*22,y=17+Math.floor(k/7)*15;r(x,y,20,13,k===n%35?'#bad8b7':'#fff');t(x+3,y+8,String(k+1),'#748a80',5);}break;
 case 'gallery':for(let k=0;k<6;k++){const x=5+k%3*51,y=17+Math.floor(k/3)*39;r(x,y,48,35,['#a6c9c9','#a2bea0','#c2b4a0'][k%3]);p([[x+2,y+31],[x+20,y+7],[x+45,y+29]],'#688f81');r(x+31,y+5,6,6,'#f5dca3');}break;
 case 'weather':r(5,17,150,42,'#a8d3df');t(11,44,'28°','#294854',23);r(111,27,18,13,'#f1e3b7');r(104,35,37,8,'#dce9e6');for(let k=0;k<5;k++){r(6+k*30,63,27,31,'#fff');t(10+k*30,74,['MON','TUE','WED','THU','FRI'][k],a,5);r(12+k*30,80,14,5,'#b4d1cf');}break;
 case 'music':r(5,17,62,62,'#779d90');r(18,30,36,36,'#283f3c');r(29,41,14,14,'#d9be8d');for(let k=0;k<6;k++){r(75,21+k*10,6,6,k===n%6?'#c7d99e':'#7d9b92');r(86,23+k*10,35+(k*11)%29,2,'#b8d2c2');}r(5,89,150,3,'#607d72');r(5,89,15+n%130,3,'#a5d2b4');break;
 case 'puzzle':for(let k=0;k<50;k++){const x=5+k%10*15,y=19+Math.floor(k/10)*15;r(x,y,13,13,['#d4a48d','#77a9a6','#99b88f','#9bb4ce'][Math.floor(k+n/3)%4]);}break;
 default:r(5,17,150,78,'#fff');lines(10,23,122,12,a);
 }return {items,label};}
export function screenArtwork(i,j,status,time){const busy=status==='working'||status==='reviewing',available=status==='idle'||status==='completed';if(i===0&&j===4)return youtubeArtwork(status,time);if(!busy&&!available)return legacyScreenArtwork(i,j,status,time);const programs=busy?(ROLE_PROGRAMS[i]?.[j]||ROLE_PROGRAMS[i]?.[0]||[['document','Task notes']]):QUIET_PROGRAMS;const slot=busy?Math.floor(time/23+i+j)%programs.length:(i*2+j*4+Math.floor(time/18))%programs.length;const [type,label]=programs[slot];return interfaceArtwork(type,label,i,j,time);}
