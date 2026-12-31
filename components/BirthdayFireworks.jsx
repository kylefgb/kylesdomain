'use client';
import {useEffect,useRef} from 'react';

const SHOW_MS=10000;
const COLORS=['#ffcf6d','#ff86c8','#b8a4ff','#88e3ff','#fff0b0','#e8cbff'];
const BURSTS=[
 [.55,.28,.31,0], [1.35,.70,.27,1], [2.18,.47,.20,2],
 [2.95,.19,.44,3], [3.55,.81,.40,4], [4.35,.56,.30,5],
 [5.15,.34,.19,1], [5.85,.76,.23,0], [6.60,.20,.35,2],
 [7.25,.65,.19,3], [8.05,.42,.40,4], [8.75,.78,.32,5]
];
const muted=()=>{try{return localStorage.getItem('office-jazz-muted')==='yes';}catch{return false;}};

function createFireworkSound(){
 let context,noise;
 try{
   const Ctx=window.AudioContext||window.webkitAudioContext;
   if(!Ctx||muted())return null;
   context=new Ctx();
   noise=context.createBuffer(1,Math.floor(context.sampleRate*.85),context.sampleRate);
   const samples=noise.getChannelData(0);
   // A short decaying crackle, with tiny irregular secondary pops.
   let low=0;
   for(let i=0;i<samples.length;i++){
     const t=i/context.sampleRate;
     const n=Math.random()*2-1;low=.74*low+.26*n;
     const pop=Math.pow(Math.max(0,Math.sin(t*113+Math.sin(t*21)*4)),8);
     samples[i]=(.65*n+.35*low)*(.5+.5*pop)*Math.exp(-t*5.5);
   }
   context.resume().catch(()=>{});
 }catch{context?.close().catch(()=>{});return null;}
 return {
   burst(pan=0){
     if(context.state!=='running'||muted())return;
     const t=context.currentTime+.005;
     const source=context.createBufferSource();source.buffer=noise;
     const lowpass=context.createBiquadFilter();lowpass.type='lowpass';lowpass.frequency.setValueAtTime(4800,t);lowpass.frequency.exponentialRampToValueAtTime(650,t+.6);
     const envelope=context.createGain();envelope.gain.setValueAtTime(.001,t);envelope.gain.linearRampToValueAtTime(.19,t+.008);envelope.gain.exponentialRampToValueAtTime(.001,t+.82);
     source.connect(lowpass).connect(envelope);
     const output=context.createGain();output.gain.value=.8;
     if(context.createStereoPanner){const stereo=context.createStereoPanner();stereo.pan.value=pan;envelope.connect(stereo).connect(output);}else envelope.connect(output);
     output.connect(context.destination);
     source.start(t);source.stop(t+.84);
     // Bass pressure pulse, kept short and beneath the birthday music.
     const boom=context.createOscillator(),pulse=context.createGain();boom.type='sine';boom.frequency.setValueAtTime(146,t);boom.frequency.exponentialRampToValueAtTime(43,t+.19);pulse.gain.setValueAtTime(.001,t);pulse.gain.linearRampToValueAtTime(.11,t+.012);pulse.gain.exponentialRampToValueAtTime(.001,t+.24);boom.connect(pulse).connect(output);boom.start(t);boom.stop(t+.25);
     source.onended=()=>{source.disconnect();lowpass.disconnect();envelope.disconnect();output.disconnect();};
     boom.onended=()=>{boom.disconnect();pulse.disconnect();};
   },
   close(){if(context.state!=='closed')context.close().catch(()=>{});}
 };
}

export default function BirthdayFireworks({controller}){
 const canvasRef=useRef(null);
 useEffect(()=>{
   const canvas=canvasRef.current,ctx=canvas?.getContext('2d');
   if(!canvas||!ctx)return;
   let frame=0,timer=0,started=0,last=0,burstIndex=0,sound=null,particles=[],width=1,height=1,dpr=1;
   const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
   const resize=()=>{
     width=Math.max(1,canvas.clientWidth);height=Math.max(1,canvas.clientHeight);dpr=Math.min(1.5,window.devicePixelRatio||1);
     canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
   };
   const stop=()=>{
     cancelAnimationFrame(frame);clearTimeout(timer);frame=timer=0;started=0;particles=[];burstIndex=0;sound?.close();sound=null;
     canvas.dataset.fireworksActive='false';ctx.clearRect(0,0,width,height);
   };
   const addBurst=(x,y,color)=>{
     const scale=Math.max(.75,Math.min(1.45,Math.min(width,height)/670)),n=reduced.matches?32:84;
     for(let j=0;j<n;j++){
       const a=(j/n)*Math.PI*2+(Math.random()-.5)*.23,speed=(82+Math.random()*135)*scale;
       particles.push({x,y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,age:0,life:1.05+Math.random()*.75,color:Math.random()<.18?'#fff5d7':COLORS[color],r:1.15+Math.random()*1.45});
     }
   };
   const draw=now=>{
     if(!started)return;
     const elapsed=(now-started)/1000;if(elapsed>=SHOW_MS/1000){stop();return;}
     const dt=Math.min(.065,Math.max(0,(now-last)/1000));last=now;
     ctx.clearRect(0,0,width,height);ctx.globalCompositeOperation='source-over';
     ctx.globalAlpha=1;
     const fade=Math.min(1,Math.max(0,(10-elapsed)/.45));
     ctx.globalAlpha=fade*Math.min(1,elapsed/.25)*.33;ctx.fillStyle='#24123d';ctx.fillRect(0,0,width,height);ctx.globalAlpha=1;
     // Visible ascending rocket trails before each burst.
     for(let i=burstIndex;i<BURSTS.length;i++){
       const [at,x,y,color]=BURSTS[i],remaining=at-elapsed;
       if(remaining>.52)break;
       if(remaining>0){
         const p=1-remaining/.52,px=width*x+(1-p)*(width*.5-width*x)*.21,py=height*y+(1-p)*(height*.82-height*y);
         ctx.globalAlpha=fade*.88;ctx.strokeStyle=COLORS[color];ctx.lineCap='round';ctx.lineWidth=2;
         ctx.beginPath();ctx.moveTo(px,py+24*(1-p)+5);ctx.lineTo(px,py);ctx.stroke();
         ctx.fillStyle='#fff1d4';ctx.beginPath();ctx.arc(px,py,2.3,0,Math.PI*2);ctx.fill();
       }
     }
     while(burstIndex<BURSTS.length&&BURSTS[burstIndex][0]<=elapsed){
       const [at,x,y,color]=BURSTS[burstIndex++];if(elapsed-at<.65){addBurst(width*x,height*y,color);sound?.burst((x-.5)*1.3);}
     }
     for(const p of particles){
       p.age+=dt;if(p.age>=p.life)continue;
       const oldX=p.x,oldY=p.y;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=Math.exp(-dt*.75);p.vy=p.vy*Math.exp(-dt*.75)+dt*48;
       const opacity=Math.pow(Math.max(0,1-p.age/p.life),.5)*fade;ctx.globalAlpha=opacity;ctx.strokeStyle=p.color;ctx.lineCap='round';ctx.lineWidth=p.r*1.7;
       ctx.beginPath();ctx.moveTo(oldX-p.vx*.045,oldY-p.vy*.045);ctx.lineTo(p.x,p.y);ctx.stroke();
       ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill();
     }
     particles=particles.filter(p=>p.age<p.life);ctx.globalAlpha=1;
     frame=requestAnimationFrame(draw);
   };
   const start=()=>{
     stop();canvas.dataset.fireworksActive='true';resize();started=performance.now();last=started;
     sound=createFireworkSound();timer=window.setTimeout(stop,SHOW_MS);frame=requestAnimationFrame(draw);
   };
   const onVisibility=()=>{if(document.hidden&&started)stop();};
   controller.current={start,stop};
   window.addEventListener('resize',resize);document.addEventListener('visibilitychange',onVisibility);
   return()=>{stop();controller.current=null;window.removeEventListener('resize',resize);document.removeEventListener('visibilitychange',onVisibility);};
 },[controller]);
 return <canvas ref={canvasRef} className="birthday-fireworks" data-fireworks-active="false" aria-hidden="true"/>;
}
