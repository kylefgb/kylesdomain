'use client';
import {useEffect,useRef,useState,memo,useCallback} from 'react';
import {TEAM,STATUS,isBusy,isAvailable,breakMotion,socialVisit,MEETING_SPOTS,DESK_STYLES,DESK_POSITIONS,BREAK_SPOTS,HOME_SEATS,navigate,breakActivity,PARTITION_X,GLASS_SECTIONS,MEETING_TABLE,MEETING_CHAIRS,manilaClock,idleDeskMotion,teamMeeting,GAME_SEATS,TV_POSITION,TRASH_SPOT,agentBreak,isSofaSeat,monitorYaw,navigationPeers,NAP_SPOT,VISITOR_SPAWN,visitorTick,consumeVisitorHeld,deskMonitorPower,loungeVisit,markTVActivity,TABLE_DROP,COFFEE_TABLE_DROP} from './team';
import {screenArtwork,SCREEN_W,SCREEN_H,gameArtwork,portraitArtwork,poweredOffArtwork,televisionArtwork} from './screenArt';
import CityPerspectiveWindow from './CityPerspectiveWindow';
import {PAMASAHE_LOGO,LOGO_WIDTH,LOGO_HEIGHT,logoPath} from './pamasaheLogo';

const desks=DESK_POSITIONS;
const activities=BREAK_SPOTS;
const p=(x,y,z)=>[510+x*27-z*25,390+x*12+z*12-y*33];
const points=vertices=>vertices.map(v=>p(...v).join(',')).join(' ');
const poly=(vertices,fill,extra={})=><polygon points={points(vertices)} fill={fill} {...extra}/>;
const line=(a,b,stroke,width=1)=><line x1={p(...a)[0]} y1={p(...a)[1]} x2={p(...b)[0]} y2={p(...b)[1]} stroke={stroke} strokeWidth={width}/>;
function RawBox({x=0,y=0,z=0,w=1,h=1,d=1,top='#d5b380',front='#a9784e',side='#90613d',className,yaw=0,texture=null}){
  const a=x-w/2,b=x+w/2,c=z-d/2,e=z+d/2,t=y+h;
  const rotate=vs=>vs.map(([X,Y,Z])=>[x+(X-x)*Math.cos(yaw)+(Z-z)*Math.sin(yaw),Y,z-(X-x)*Math.sin(yaw)+(Z-z)*Math.cos(yaw)]);
  return <g className={className}>{poly(rotate([[a,y,e],[b,y,e],[b,t,e],[a,t,e]]),front)}{poly(rotate([[b,y,c],[b,y,e],[b,t,e],[b,t,c]]),side)}{poly(rotate([[a,t,c],[b,t,c],[b,t,e],[a,t,e]]),top)}{texture&&poly(rotate([[a,t,c],[b,t,c],[b,t,e],[a,t,e]]),'url(#office-'+texture+')',{opacity:.35,pointerEvents:'none'})}{texture&&h>.18&&poly(rotate([[a,y,e],[b,y,e],[b,t,e],[a,t,e]]),'url(#office-'+texture+')',{opacity:.24,pointerEvents:'none'})}</g>;
}
function RawCarpet({x,z,w,d,color='#899e80'}){return <g><Box x={x} z={z} y={.04} w={w} d={d} h={.035} top={color} front="#7e8c71" side="#7e8c71" texture="fabric"/>{Array.from({length:8},(_,j)=><g key={j}>{line([x-w/2+.15+j*(w-.3)/7,.085,z-d/2+.14],[x-w/2+.15+j*(w-.3)/7,.085,z+d/2-.14],'#e3d6b3',1)}</g>)}</g>}
function RawPlant({x,z,size=1,kind=0}){const [px,py]=p(x,.04,z);return <g transform={`translate(${px} ${py}) scale(${size})`}><ellipse rx="15" ry="6" fill="#3e3e2e" opacity=".16"/><path d="M-11,-1 L-9,-19 Q0,-23 10,-19 L11,-1 Q0,4 -11,-1" fill={['#ad7652','#c7c0a5','#849c89','#bd9870'][kind]}/><ellipse cy="-19" rx="10.5" ry="4" fill="#624e35"/>{Array.from({length:kind===1?8:7},(_,i)=>{const angle=(-75+i*24)*Math.PI/180,h=kind===1?40+(i%3)*8:kind===2?17+(i%3)*6:22+(i%3)*9,ex=Math.sin(angle)*h*.74,ey=-19-Math.cos(angle)*h;return <g key={i}><path d={`M0,-19 Q${(ex*.35)},${ey+12} ${ex},${ey}`} stroke="#66834f" strokeWidth="2" fill="none"/><ellipse cx={ex} cy={ey} rx={kind===1?3:kind===2?7:6} ry={kind===1?16:kind===2?8:12} transform={`rotate(${(i-3)*22} ${ex} ${ey})`} fill={['#769661','#4d7454','#91a96e'][i%3]}/></g>})}</g>}
function RawMonitorArt({x,z,y,w,h,index,secondary,status,time,mode,gameKind,playing,yaw=0,powered=true,tvPower=true}){
 const [px,py]=p(x-w/2*Math.cos(yaw),y,z+w/2*Math.sin(yaw)),sw=mode==="portrait"?100:SCREEN_W,sh=mode==="portrait"?160:SCREEN_H,{items,label}=!powered?poweredOffArtwork(sw,sh):mode==="tv"?televisionArtwork(tvPower,time,gameKind,playing?time:0):mode==="portrait"?portraitArtwork(status,time):mode==="game"?gameArtwork(gameKind||["Rally","Puzzle duel","Star arcade","Table tennis"][Math.floor(time/18)%4],time,true):screenArtwork(index,secondary,status,time);
 return <g transform={`matrix(${w*(27*Math.cos(yaw)+25*Math.sin(yaw))/sw} ${w*12*(Math.cos(yaw)-Math.sin(yaw))/sw} 0 ${h*33/sh} ${px} ${py})`} data-screen={label} className="monitor-illustration" aria-hidden="true">
 {items.map((v,k)=>v.type==='rect'?<rect key={k} x={v.x} y={v.y} width={v.w} height={v.h} fill={v.fill}/>:v.type==='text'?<text key={k} x={v.x} y={v.y} fill={v.fill} fontSize={v.size} fontWeight="700">{v.text}</text>:<polygon key={k} points={v.points.map(a=>a.join(',')).join(' ')} fill={v.fill}/>)}
 </g>;
}
function RawDeskLamp({x,z,index,dark}){
 const dx=[1.47,-1.43,1.43,-1.43,1.43,1.43][index],dz=index===5||index===0?.30:-.52,[px,py]=p(x+dx,1.70-TABLE_DROP,z+dz);
 const shade=['#50786c','#c0c9bb','#d4a1ae','#526d72','#7d9bb7','#b9aa75'][index],glow=dark?'#fff0bb':shade;
 return <g className="desk-lamp" data-lamp={index} transform={`translate(${px} ${py})`}>
 {dark&&<ellipse cx="0" cy="1" rx="23" ry="11" fill="url(#warmDeskGlow)" className="light-pool"/>}
 <ellipse cy="0" rx="6" ry="3" fill="#52696a"/><path d={index===1?'M0,0 Q-3,-11 0,-17 H-7':index===4?'M0,0 L4,-15':'M0,0 V-15'} stroke="#788f89" strokeWidth="2.4" fill="none"/>
 {index===0?<rect x="-7" y="-20" width="14" height="8" rx="2.5" fill={glow} className="lamp-shade"/>:index===2?<circle cx="0" cy="-17" r="6" fill={glow} className="lamp-shade"/>:index===3?<rect x="-3" y="-22" width="16" height="4" rx="1.5" fill={glow} className="lamp-shade"/>:index===5?<path d="M-6,-12 Q-6,-23 6,-23 L7,-12Z" fill={glow} className="lamp-shade"/>:<path d={index===1?'M-11,-20 L-2,-20 L2,-13 L-14,-13Z':'M0,-21 L7,-20 L11,-12 L-4,-12Z'} fill={glow} className="lamp-shade"/>}
 </g>
}
const monitorSpecs=i=>i===0?[{dx:-1.39,w:.61,h:1.09,y:2.49,mode:'portrait'},{dx:-.42,w:1.06,h:.66,y:2.32},{dx:.69,w:.92,h:.60,y:2.30},{dx:-.42,w:1.02,h:.60,y:3.12},{dx:.69,w:.92,h:.60,y:3.10,mode:'youtube'}]:DESK_STYLES[i].monitor.map((dx,j)=>({dx,w:j?.81:1.24,h:j?.57:.75,y:j?2.31:2.44}));
const Desk=memo(function RawDesk({x,z,index,status,time,dark,powered=true}){const style=DESK_STYLES[index];return <g data-desk-style={style.kind}>
 <Box x={x} z={z+1.55} y={.12} w={.34} d={.34} h={.50} top="#63786a" front="#536356" side="#3c5146"/>
 <Box x={x} z={z+1.55} y={.68} w={.9} d={.82} h={.17} top={style.chair} front={style.leg} side={style.edge}/>
 <Box x={x} z={z+1.94} y={.76} w={.9} d={.18} h={.8} top={style.mat} front={style.chair} side={style.leg}/>
 {[-.48,.48].map(dx=><g key={dx}><Box x={x+dx} z={z+1.61} y={.85} w={.07} d={.07} h={.32} top="#5f776e" front="#526862" side="#405c52"/><Box x={x+dx} z={z+1.58} y={1.15} w={.14} d={.42} h={.08} top="#84988d" front="#5a7469" side="#4e665d"/></g>)}
 {[-1.48,1.48].flatMap((dx,i)=>[-.61,.61].map((dz,j)=><Box key={`${i}${j}`} x={x+dx} z={z+dz} y={.12} w={.15} d={.15} h={1.36-TABLE_DROP} top={style.top} front={style.leg} side={style.edge}/>))}
 {(index===0||index===5)&&<g>{[0,1,2].map(j=><Box key={j} x={x+(index===0?-1.23:1.23)} z={z+.05} y={.18+j*.40} w={.64} d={1.18} h={.36} top={style.top} front={style.edge} side={style.leg} texture="wood"/> )}</g>}
 {index!==0&&index!==5&&<g><Box x={x-style.width/2+.51} z={z-.25} y={.17} w={.42} d={.61} h={.86} top="#708883" front="#485e5c" side="#3a5350"/>{[0,1,2,3].map(j=><g key={j}>{line([x-style.width/2+.37,.40+j*.12,z+.062],[x-style.width/2+.65,.40+j*.12,z+.062],"#9bb1a9",1)}</g>)}</g>}
 <Box x={x} z={z} y={1.45-TABLE_DROP} w={style.width} d={1.55} h={.20} top={style.top} front={style.edge} side={style.leg}/>
 <Box x={x-.12} z={z+.33} y={1.65-TABLE_DROP} w={1.25} d={.70} h={.015} top={style.mat} front={style.mat} side={style.mat}/>
 {monitorSpecs(index).map(({dx,w,h,y,mode},j)=><g key={j}>
  {j<3&&<Box x={x+dx} z={z-.33} y={1.65-TABLE_DROP} w={.43} d={.35} h={.07} top="#677b71" front="#41564d" side="#30483e"/>}
  <Box x={x+dx} z={z-.38} y={(j>2?y-.56:1.70)-TABLE_DROP} w={.10} d={.11} h={j>2?.44:.32} top="#63786f" front="#3f5b4d" side="#30493b"/>
  <Box x={x+dx} z={z-.39} y={y-h/2-.045-TABLE_DROP} w={w+.09} d={.12} h={h+.09} yaw={monitorYaw(index,dx)} top="#63766d" front="#334a40" side="#22392e"/>
  <MonitorArt x={x+dx+.075*Math.sin(monitorYaw(index,dx))} z={z-.39+.075*Math.cos(monitorYaw(index,dx))} yaw={monitorYaw(index,dx)} y={y+h/2-TABLE_DROP} w={w} h={h} index={index} secondary={j} status={status} time={time} mode={mode} powered={powered}/>
 </g>)}
 <Box x={x-.22} z={z+.58} y={1.65-TABLE_DROP} w={1.1} d={.26} h={.045} top="#e1dfce" front="#adb6a5" side="#9fa997"/>
 {Array.from({length:3},(_,row)=>Array.from({length:10},(_,j)=><g key={row+"-"+j}>{line([x-.66+j*.099,1.706-TABLE_DROP,z+.49+row*.077],[x-.59+j*.099,1.706-TABLE_DROP,z+.49+row*.077],"#7e9489",1.2)}</g>))}
 <Box x={x+.64} z={z+.58} y={1.65-TABLE_DROP} w={.24} d={.26} h={.09} top="#78887c" front="#627165" side="#455c50"/>
 <Box x={x+1.24} z={z+.38} y={1.65-TABLE_DROP} w={.39} d={.47} h={.04} top="#f5e9ca" front="#ab9b7e" side="#ab9b7e"/>
 {index===1&&[0,1,2,3].map(j=><Box key={j} x={x+1.05+j*.16} z={z-.34} y={1.65-TABLE_DROP} w={.15} d={.30} h={.32+(j%2)*.09} top={['#608b7b','#d5b67a','#8c705d','#c5cbac'][j]} front={style.edge} side={style.leg}/>)}
 {index===2&&<Box x={x+1.10} z={z+.33} y={1.70-TABLE_DROP} w={.58} d={.43} h={.055} top="#3d5158" front="#bf91b1" side="#925e70"/>}
 {index===3&&<Box x={x+1.35} z={z+.39} y={1.70-TABLE_DROP} w={.33} d={.43} h={.13} top="#b6c8c5" front="#617f7b" side="#465e66"/>}
 {index===4&&<g><Box x={x+1.06} z={z+.33} y={1.70-TABLE_DROP} w={.76} d={.47} h={.04} top="#f5ecd1" front="#8fa9c9" side="#7b9ab3"/>{[0,1,2].map(j=><g key={j}>{line([x+.80,1.75-TABLE_DROP,z+.18+j*.12],[x+1.32,1.75-TABLE_DROP,z+.18+j*.12],'#7899bc',1.4)}</g>)}</g>}
 {index===5&&<g><Box x={x-1.26} z={z-.39} y={1.65-TABLE_DROP} w={.28} d={.28} h={.24} top="#d9c7a5" front="#c5b08b" side="#a89677"/>{[0,1,2].map(j=><ellipse key={j} cx={p(x-1.26,2.10-TABLE_DROP,z-.39)[0]+(j-1)*5} cy={p(x-1.26,2.10-TABLE_DROP,z-.39)[1]+(j%2)*4} rx="5" ry="9" transform={`rotate(${(j-1)*28} ${p(x-1.26,2.10-TABLE_DROP,z-.39)[0]+(j-1)*5} ${p(x-1.26,2.10-TABLE_DROP,z-.39)[1]+(j%2)*4})`} fill={['#78985d','#557e50','#9bb47b'][j]}/>)}</g>}
 {index===0&&<g transform={`translate(${p(x-1.38,1.93-TABLE_DROP,z+.13).join(' ')})`} data-family-frame="true"><rect x="-9" y="-8" width="18" height="15" rx="1" fill="#ae8966" stroke="#d7bc97" strokeWidth="1.5"/><rect x="-7" y="-6" width="14" height="11" fill="#d9d0b3"/>{[-4,0,4].map((u,j)=><g key={j}><rect x={u-2} y="0" width="4" height="4" fill={['#6d9a92','#cf9ba1','#819bc2'][j]}/><circle cx={u} cy="-2" r="2" fill="#dbaa84"/></g>)}</g>}
 {index===2&&<g transform={`translate(${p(x-1.18,1.76-TABLE_DROP,z+.17).join(' ')})`} data-microphone="true"><ellipse rx="4" ry="2.1" fill="#526f66"/><path d="M0,0 V-10" stroke="#566e65" strokeWidth="2"/><rect x="-3" y="-16" width="6" height="8" rx="2.8" fill="#314f50"/><path d="M-2,-14 H2 M-2,-12 H2 M-2,-10 H2" stroke="#8fa9a0" strokeWidth=".7"/></g>}
 <DeskLamp x={x} z={z} index={index} dark={dark}/>
 <Box x={x+(index===0?-1.55:-1.29)} z={z+(index===0?.58:.21)} y={1.65-TABLE_DROP} w={.16} d={.19} h={.19} top="#52694e" front="#d8cda8" side="#b0a982"/>
 </g>});
function RawBookshelf(){const colors=['#426c66','#bd8849','#8b4f57','#48658b','#b6a66d','#6c495c','#557451','#a16848','#33485f'];return <g data-bookshelf="true">
 <Box x={-7.1} z={-7.51} y={.20} w={2.9} d={.18} h={3.66} top="#526565" front="#788b83" side="#526565"/>
 {[-1.35,1.35].map(x=><Box key={x} x={-7.1+x} z={-7.14} y={.2} w={.15} d={.98} h={3.7} top="#edf1ea" front="#bfcec3" side="#a2b4ab"/>)}
 {Array.from({length:4},(_,row)=>{let x=-8.29;const y=.36+row*.89;return <g key={row}><Box x={-7.1} z={-7.13} y={y-.12} w={2.85} d={1.04} h={.12} top="#eff3ee" front="#9eb0a7" side="#bbc9c2"/>
 {Array.from({length:8},(_,j)=>{const w=.17+((row*5+j*3)%4)*.035,h=.49+((row*2+j*5)%5)*.07,c=colors[(j+row*3)%colors.length],xx=x+w/2,z=-7.03,d=.47+((j+row)%3)*.05;x+=w+.045+(j===3?.07:0);return <g key={j} data-book-spine="true"><Box x={xx} z={z} y={y} w={w} d={d} h={h} top="#e6d8bb" front={c} side={c}/><Box x={xx} z={z+d/2} y={y} w={w} d={.035} h={h} top={c} front={c} side={c}/>{[.15,.82].map(k=>line([xx-w*.38,y+h*k,z+d/2+.022],[xx+w*.38,y+h*k,z+d/2+.022],"#e3ca95",1.1))}{line([xx-w*.28,y+h*.42,z+d/2+.023],[xx+w*.28,y+h*.42,z+d/2+.023],"#f3e0b3",2)}</g>})}</g>})}
 <Box x={-7.1} z={-7.15} y={3.86} w={2.92} d={1.09} h={.16} top="#526565" front="#526565" side="#415957"/></g>}
function RawGlassPartition({z,d}){const x=PARTITION_X,panel=Math.ceil(d/1.55),pw=d/panel;return <g data-glass-partition="true">
 {Array.from({length:panel},(_,j)=>{const a=z-d/2+j*pw,b=a+pw;return <g key={j}>{poly([[x,.22,a],[x,.22,b],[x,4.05,b],[x,4.05,a]],'#a4d3d8',{opacity:.23,stroke:'#f4f7f4',strokeWidth:2.3})}{line([x,.20,a],[x,4.08,a],'#f3f5f1',3)}</g>})}
 {line([x,.20,z+d/2],[x,4.08,z+d/2],'#f3f5f1',3)}{line([x,4.08,z-d/2],[x,4.08,z+d/2],'#e6eeeb',3.5)}
 </g>}
function RawMeetingChair({x,z,index}){const back=index<3?z-.4:z+.4;return <g>
 {[-.30,.30].flatMap((dx,j)=>[-.28,.28].map((dz,k)=><Box key={j+'-'+k} x={x+dx} z={z+dz} y={.1} w={.09} d={.09} h={.65} top="#4c6666" front="#364e50" side="#364e50"/>))}
 <Box x={x} z={z} y={.75} w={.84} d={.81} h={.15} top="#edf3ed" front="#b4c6be" side="#8fa8a0"/>
 <Box x={x} z={back} y={.81} w={.84} d={.16} h={.75} top="#f8faf4" front="#dce7e0" side="#a8bfb7"/>
 </g>}
function RawMeetingTable(){const {x,z,w,d}=MEETING_TABLE;return <g data-meeting-room="true">
 {[-1,1].map(s=><Box key={s} x={x+s*(w/2-.24)} z={z} y={.1} w={.20} d={d-.34} h={1.35-TABLE_DROP} top="#e9f0eb" front="#e8eeea" side="#b7c9c0"/>)}
 <Box x={x} z={z} y={1.45-TABLE_DROP} w={w} d={d} h={.20} top="#394c4e" front="#2f4345" side="#273e41" texture="wood"/>
 <Box x={x-.6} z={z} y={1.65-TABLE_DROP} w={1.06} d={.65} h={.05} top="#bbc9c5" front="#9aafaa" side="#788e8c"/>
 <Box x={x-.6} z={z-.31} y={1.70-TABLE_DROP} w={1.06} d={.10} h={.63} top="#657f82" front="#263e41" side="#3d5b5c"/>
 {[0,1,2].map(j=><Box key={j} x={x+.35+j*.47} z={z+(j%2?.43:-.33)} y={1.65-TABLE_DROP} w={.42} d={.38} h={.07} top={['#d89a82','#7faaa7','#e0cf93'][j]} front="#bbc9c4" side="#93a7a0"/>)}
 <Box x={x+1.21} z={z+.18} y={1.65-TABLE_DROP} w={.17} d={.17} h={.18} top="#81948b" front="#f5f1e5" side="#c8d4c7"/>
 </g>}
function RawSofa(){return <g><Box x={1.45} z={7} y={.25} w={3.65} d={1.23} h={.45} top="#7f9f83" front="#4c7860" side="#38614d" texture="fabric"/>
 {[-1.05,0,1.05].map((d,j)=><Box key={j} x={1.45+d} z={6.94} y={.67} w={1.01} d={.73} h={.23} top="#95b095" front="#6f9979" side="#51775b" texture="fabric"/>)}
 <Box x={1.45} z={7.52} y={.64} w={3.6} d={.23} h={.82} top="#8ca98d" front="#63876d" side="#446c56"/>{[-1.7,1.7].map((x,j)=><Box key={j} x={1.45+x} z={7.03} y={.60} w={.27} d={1.18} h={.45} top="#91a88a" front="#5b8069" side="#426a56"/>)}</g>}
function RawCoffee(){return <g><Box x={-10.35} z={-1.5} y={.1} w={1.1} d={2.45} h={1.37} top="#d5a975" front="#9b724c" side="#ac845a"/><Box x={-10.35} z={-2.0} y={1.47} w={.64} d={.7} h={.72} top="#657c6d" front="#33493f" side="#4c6659"/><Box x={-10.0} z={-2.0} y={1.50} w={.12} d={.32} h={.36} top="#b2b7a2" front="#657c6d" side="#233d31"/>{[0,1,2].map(j=><Box key={j} x={-10.25} z={-.45-j*.27} y={1.47} w={.19} d={.20} h={.2} top="#73664e" front="#f4e7c9" side="#c7bb9f"/>)}</g>}
function RawKitchen(){return <g data-kitchenette="true">
 <Box x={-10.3} z={.77} y={.1} w={1.15} d={1.94} h={1.37} top="#e5dbc5" front="#a6b298" side="#81947c"/>
 <Box x={-10.3} z={.77} y={1.42} w={1.17} d={1.96} h={.15} top="#f2e5cc" front="#c5b499" side="#cebea5"/>
 {[.3,1.22].map(z=><g key={z}><Box x={-9.70} z={z} y={.28} w={.06} d={.83} h={.86} top="#c5cfb3" front="#a7b99b" side="#a7b99b"/><Box x={-9.64} z={z} y={1.05} w={.08} d={.24} h={.055} top="#637a6a" front="#637a6a" side="#637a6a"/></g>)}
 <Box x={-10.35} z={.25} y={1.58} w={.71} d={.88} h={.57} top="#b4bfbd" front="#8e9d9a" side="#758684"/>
 {poly([[-9.97,1.68,.65],[-9.97,1.68,.03],[-9.97,2.08,.03],[-9.97,2.08,.65]],'#39494b')}{poly([[-9.95,1.72,.59],[-9.95,1.72,.10],[-9.95,2.04,.10],[-9.95,2.04,.59]],'#14282f')}
 {line([-9.94,2.01,.15],[-9.94,2.01,.52],'#668b93',1.3)}{line([-9.93,1.74,.065],[-9.93,2.04,.065],'#ccd6d2',2.4)}
 {poly([[-9.97,1.68,-.16],[-9.97,1.68,.02],[-9.97,2.08,.02],[-9.97,2.08,-.16]],'#60736f')}{line([-9.94,2.03,-.13],[-9.94,2.03,-.01],'#94dcb9',2.1)}
 {Array.from({length:4},(_,j)=><g key={'micro-key-'+j}>{line([-9.94,1.97-j*.045,-.13],[-9.94,1.97-j*.045,-.01],'#becbc8',1.3)}</g>)}
 <circle cx={p(-9.94,1.74,-.065)[0]} cy={p(-9.94,1.74,-.065)[1]} r="2" fill="#d2d9d6"/>
 {Array.from({length:5},(_,j)=><g key={'micro-vent-'+j}>{line([-10.45,2.16,.1+j*.08],[-10.28,2.16,.1+j*.08],'#71827f',1)}</g>)}
 <Box x={-10.40} z={1.24} y={1.58} w={.59} d={.62} h={.025} top="#6e8880" front="#667f77" side="#546d65"/><Box x={-10.64} z={1.24} y={1.61} w={.06} d={.06} h={.29} top="#c1cdc4" front="#acbcb1" side="#94a99f"/><Box x={-10.52} z={1.24} y={1.87} w={.27} d={.055} h={.06} top="#d5dfd5" front="#bdcbbf" side="#a8b8ad"/>
 <g transform={`translate(${p(-9.98,1.64,1.45).join(' ')})`}><ellipse rx="9" ry="4.5" fill="#bfae89"/><circle cx="-3" cy="-3" r="4" fill="#dc805e"/><circle cx="3" cy="-4" r="4" fill="#e4b761"/><circle cx="0" cy="-8" r="4" fill="#a8b36c"/></g>
 {[-.48,.48].map(dx=><g key={dx}>{line([-11.03,2.75,.77+dx],[-9.88,2.75,.77+dx],'#596964',3)}{line([-11.03,2.62,.77+dx],[-11.03,2.87,.77+dx],'#596964',4)}</g>)}
 <Box x={-9.88} z={.77} y={2.69} w={.22} d={1.28} h={.12} top="#778680" front="#536461" side="#4b5e59"/>

 </g>}
function RawLoungeTV({gameKind,playing,time,power}){const [x,z]=TV_POSITION;return <g data-lounge-tv="true">
 <Box x={x} z={z} y={.14} w={3.02} d={.48} h={.61} top="#d1c5a5" front="#748d80" side="#59746a"/>
 <Box x={x} z={z+.08} y={.78} w={.47} d={.25} h={.12} top="#48635c" front="#263f3d" side="#344b49"/>
 <Box x={x} z={z} y={.88} w={.22} d={.15} h={.30} top="#657e72" front="#455f55" side="#3a5651"/>
 <Box x={x} z={z} y={1.09} w={2.60} d={.14} h={1.50} top="#526b68" front="#2b4243" side="#2b4243"/>
 <MonitorArt x={x} z={z+.083} y={2.53} w={2.47} h={1.38} index={0} secondary={0} status="idle" time={time} mode="tv" gameKind={gameKind} playing={playing} tvPower={power}/>
 </g>}
function RawTrashBin({open,onToggle}){const [px,py]=p(-10.28,.15,-3.70);return <g data-trashbin="true" data-trash-open={open?'true':'false'} role="button" tabIndex="0" aria-label="Open or close trash bin" onClick={e=>{e.stopPropagation();onToggle()}} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onToggle()}}} transform={`translate(${px} ${py})`} style={{cursor:'pointer'}}>
 <ellipse rx="9" ry="4" fill="#334942" opacity=".22"/><path d="M-9,-24 L-7,-1 Q0,5 7,-1 L9,-24Z" fill="#708d82"/><ellipse cy="-24" rx="9" ry="4" fill="#314b44"/><rect x="-3" y="-1" width="6" height="3" fill="#b7c8ba"/>
 <ellipse cy="-25" rx="10" ry="4" fill="#b3c5b6" transform={open?'rotate(-55 -9 -25) translate(0 -3)':''}/>
 </g>}
function RawFridge({angle=0,onToggle}){
 const x=-10.32,z=4.87,hinge=[-9.69,4.29],width=1.10,tip=[hinge[0]+Math.sin(angle)*width,hinge[1]+Math.cos(angle)*width];
 const handle=[hinge[0]+Math.sin(angle)*.90,hinge[1]+Math.cos(angle)*.90];
 return <g data-fridge="true" data-fridge-open={angle>.45?'true':'false'} role="button" tabIndex="0" aria-label="Open or close refrigerator" onClick={e=>{e.stopPropagation();onToggle()}} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onToggle()}}} style={{cursor:'pointer'}}>
 <Box x={x} z={z} y={.1} w={1.13} d={1.22} h={2.75} top="#e4e9dc" front="#d7ded0" side="#becbbd"/>
 <Box x={-9.73} z={z} y={.20} w={.035} d={1.0} h={1.64} top="#48655c" front="#48655c" side="#48655c"/>
 {[.45,.93,1.41].map((y,i)=><g key={i}><Box x={-9.69} z={z} y={y} w={.09} d={1.0} h={.05} top="#e9f0df" front="#b9c8b8" side="#aab9a9"/>{[-.30,0,.30].map((dz,j)=><Box key={j} x={-9.63} z={z+dz} y={y+.05} w={.07} d={.18} h={.16+j%2*.08} top={['#dba56e','#8fb3a5','#c9d4d4'][(i+j)%3]} front="#c2d3bf" side={['#dba56e','#8fb3a5','#c9d4d4'][(i+j)%3]}/>)}</g>)}
 {poly([[hinge[0],.20,hinge[1]],[tip[0],.20,tip[1]],[tip[0],1.94,tip[1]],[hinge[0],1.94,hinge[1]]],'#edf2e6',{stroke:'#a8beb3',strokeWidth:1.2})}
 {line([handle[0]+.035,1.27,handle[1]],[handle[0]+.035,1.68,handle[1]],'#6a8477',2.5)}
 <Box x={-9.73} z={z} y={2.0} w={.06} d={1.14} h={.77} top="#f2f4e8" front="#dde4d7" side="#e4eade"/><Box x={-9.67} z={5.30} y={2.29} w={.05} d={.06} h={.26} top="#7e998a" front="#6a8477" side="#6a8477"/>
 </g>
}
function RawWater(){const [px,py]=p(-10.2,2.68,3.1);return <g data-water-dispenser="true">
 <Box x={-10.2} z={3.1} y={.1} w={.86} d={.85} h={1.58} top="#eaf0e3" front="#dce6db" side="#bdcdbf"/>
 <Box x={-9.75} z={3.1} y={.83} w={.045} d={.57} h={.53} top="#46645e" front="#46645e" side="#3d5550"/>
 <Box x={-9.63} z={3.1} y={.88} w={.27} d={.59} h={.075} top="#a2b5ac" front="#7d968a" side="#647f73"/>
 {[-.15,.15].map((z,i)=><g key={i}><Box x={-9.70} z={3.1+z} y={1.40} w={.12} d={.13} h={.12} top={i?"#7bb6dc":"#df9387"} front={i?"#5e9fc8":"#cb7b71"} side={i?"#5d94ae":"#b76f64"}/><Box x={-9.68} z={3.1+z} y={1.29} w={.09} d={.075} h={.13} top="#e0ece4" front="#a9beb1" side="#a9beb1"/></g>)}
 <g transform={`translate(${px} ${py})`}><ellipse cy="32" rx="10" ry="4" fill="#518c9b" opacity=".55"/><path d="M-10,29 Q-12,20 -11,9 Q-10,-1 0,-3 Q10,-1 11,9 L10,29 Q0,35 -10,29Z" fill="#87c7db" opacity=".82" stroke="#75aebe" strokeWidth="1"/><ellipse cy="5" rx="9" ry="3.3" fill="#c2eced" opacity=".70"/>{[11,17,23].map(y=><ellipse key={y} cy={y} rx="10" ry="2.8" fill="none" stroke="#c2e6e7" opacity=".65"/>)}<path d="M-6,7 Q-8,17 -6,25" fill="none" stroke="#e8fbef" opacity=".72" strokeWidth="2"/></g>
 </g>}
const Box=memo(RawBox);Box.displayName="Box";
const Carpet=memo(RawCarpet);Carpet.displayName="Carpet";
const Plant=memo(RawPlant);Plant.displayName="Plant";
const MonitorArt=memo(RawMonitorArt);MonitorArt.displayName="MonitorArt";
const DeskLamp=memo(RawDeskLamp);DeskLamp.displayName="DeskLamp";
Desk.displayName="Desk";
const Bookshelf=memo(RawBookshelf);Bookshelf.displayName="Bookshelf";
const GlassPartition=memo(RawGlassPartition);GlassPartition.displayName="GlassPartition";
const MeetingChair=memo(RawMeetingChair);MeetingChair.displayName="MeetingChair";
const MeetingTable=memo(RawMeetingTable);MeetingTable.displayName="MeetingTable";
const Sofa=memo(RawSofa);Sofa.displayName="Sofa";
const Coffee=memo(RawCoffee);Coffee.displayName="Coffee";
const Kitchen=memo(RawKitchen);Kitchen.displayName="Kitchen";
const LoungeTV=memo(RawLoungeTV);LoungeTV.displayName="LoungeTV";
const TrashBin=memo(RawTrashBin);TrashBin.displayName="TrashBin";
const Fridge=memo(RawFridge);Fridge.displayName="Fridge";
const Water=memo(RawWater);Water.displayName="Water";
function Person({agent,index,live,selected,onSelect,x,z,phase}){
 const state=live?agent.status:'offline',busy=isBusy(state),available=isAvailable(state),interacting=(phase.meeting||available)&&phase.interacting,moving=phase.moving,activity=phase.game?'game':phase.meeting?'meeting':phase.soloTV?'lounge':phase.tvOff?'tvOff':phase.social?'talk':phase.activity||agent.spot,sitting=phase.seated===true;
 const [px,py]=p(x,.045,z),stride=phase.gait||0,walk=moving&&!sitting;
 const skin=['#c68c68','#dba577','#dca47a','#d1a07c','#c88c65','#e1b38a'][index];
 const hair=['#292c2a','#513a29','#4b2731','#9b5934','#212e37','#74533d'][index];
 const shirt=agent.theme;const workingPose=busy&&sitting&&phase.atDesk;const [deskX,deskZ]=DESK_POSITIONS[index];
 const label=live?STATUS[state]?.label:'Unknown';
 const width=Math.max(62,agent.display_name.length*6+label.length*5+20);
 const sel=selected===agent.agent_id;
 const napping=state==='idle'&&interacting&&activity==='nap';
 const sofaSeated=sitting&&isSofaSeat([x,z]);
 if(napping)return <g transform={`translate(${px} ${py})`} className="fallback-person napping" tabIndex="0" role="button" aria-label={`${agent.display_name}, ${label}`} onClick={e=>{e.stopPropagation();onSelect(agent.agent_id)}} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onSelect(agent.agent_id)}}}>
  <ellipse rx="37" ry="12" transform="rotate(-26)" fill="#35453c" opacity=".24"/><g transform="rotate(154)">
  <rect x="-36" y="-15" width="76" height="30" fill="transparent"/>
  <g className="nap-breath"><path d="M-32,-8 L-6,-9 L-1,0 L-6,9 L-32,7Z" fill="#414e46"/><rect x="-36" y="-9" width="9" height="7" rx="2" fill="#303b35"/><rect x="-36" y="2" width="9" height="7" rx="2" fill="#303b35"/><rect x="-9" y="-12" width="29" height="24" rx="7" fill={shirt}/><path d="M-4,-7 L10,-9 L19,-2 M-4,7 L10,9 L19,2" stroke={skin} strokeWidth="5" strokeLinecap="round" fill="none"/></g>
  <ellipse cx="29" cy="-3" rx="10" ry="12" fill={hair}/><ellipse cx="27" cy="0" rx="12.5" ry="12" fill={skin}/><path d="M19,-8 Q28,-18 38,-7 L37,-1 Q28,-7 20,-6Z" fill={hair}/><path d="M28,-5 q3,3 5,0 M28,4 q3,3 5,0" stroke="#333f37" strokeWidth="1.3" fill="none" strokeLinecap="round"/>
  </g><g transform={`translate(${-width/2} -39)`}><rect width={width} height="20" rx="6" fill="#263d34" stroke={sel?'#f1d8a9':'#849a83'}/><text x={width/2} y="13.5" textAnchor="middle" fill="#f4eee0" fontSize="9.8" fontWeight="700">{agent.display_name} · {label}</text></g>
 </g>;
 return <g transform={`translate(${px} ${py})`} className={`fallback-person ${phase.deskIdle?.kind||"rest"} ${workingPose?'working':interacting?'available':moving?'walking':''} ${interacting?activity:''} ${phase.social?'social':''} ${phase.faceLeft?'facing-left':'facing-right'} ${sitting?'seated':''} ${sofaSeated?'sofa-seated':''}`} style={{'--phase':`${index*.11}s`}} onClick={e=>{e.stopPropagation();onSelect(agent.agent_id)}} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onSelect(agent.agent_id)}}} tabIndex="0" role="button" aria-label={`${agent.display_name}, ${label}`}>
  <rect x="-29" y="-76" width="58" height="81" fill="transparent"/><ellipse rx="24" ry="9" cy="1" fill={sel?'#f4e1b3':'#454b3e'} opacity={sel?.66:.24} stroke={sel?shirt:'none'} strokeWidth="2"/>
  <g className="fallback-person-body" opacity={(!live||state==='offline'||state==='stale')?.67:1}>
   {sitting?<g transform="translate(0 -1)"><path d="M-14,-29 L-14,-18 Q-14,-12 -5,-12 L-5,-3 L2,-3 L4,-15 Q8,-21 14,-21 L14,-29Z M6,-25 L12,-17 L12,-7 L19,-7 L19,-18 L16,-29Z" fill="#414e46"/><path d="M-5,-5 L3,-5 L5,0 L-8,0Z M12,-9 L20,-9 L23,-4 L12,-3Z" fill="#303b35"/></g>:<g>{[-1,1].map((side,j)=>{const wave=walk?Math.sin(stride+j*Math.PI):0,lift=walk?Math.max(0,wave)*7:0,dx=walk?Math.cos(stride+j*Math.PI)*8:0,fx=side*7+dx,fy=-lift;return <g key={side}><path d={`M${side*7},-27 Q${side*7+dx*.35},-15 ${fx},${fy-4}`} stroke="#414e46" strokeWidth="9" strokeLinecap="round" fill="none"/><ellipse cx={fx} cy={fy-2} rx="6" ry="3.7" fill="#303b35"/></g>})}</g>}
   <path d="M-15,-42 Q0,-48 15,-42 L17,-25 Q0,-19 -17,-25Z" fill={shirt}/>
   {workingPose?[-1,1].map((side,j)=>{const mouse=j===1&&Math.sin((phase.time||0)*.65)>.1;const [hx,hy]=p(deskX+(mouse?.68:j===0?-.42:.12),1.72-TABLE_DROP,deskZ+.58);const tx=hx-px,ty=hy-py,ex=(side*13+tx)*.5+side*4,ey=(-41+ty)*.5+4;return <g key={j} className="fallback-keyboard-hand"><path d={`M${side*13},-41 L${ex},${ey}`} stroke={shirt} strokeWidth="7" fill="none" strokeLinecap="round"/><path d={`M${ex},${ey} L${tx},${ty}`} stroke={skin} strokeWidth="6" fill="none" strokeLinecap="round"/><ellipse cx={tx} cy={ty} rx="4.4" ry="3" fill={skin}/></g>}):<g><g className="fallback-arm a"><path d="M-14,-41 L-21,-28" stroke={shirt} strokeWidth="8" strokeLinecap="round"/><path d="M-21,-28 L-12,-22" stroke={skin} strokeWidth="7" strokeLinecap="round"/></g><g className="fallback-arm b"><path d="M14,-41 L21,-28" stroke={shirt} strokeWidth="8" strokeLinecap="round"/><path d="M21,-28 L13,-22" stroke={skin} strokeWidth="7" strokeLinecap="round"/></g></g>}
   {index===0&&<g><path d="M-13,-43 L-11,-24 H11 L13,-43Z" fill="#495c61"/><path d="M-6,-43 L-4,-25 H4 L6,-43Z" fill="#f0e5d0"/><path d="M-12,-43 L-8,-31 L-4,-38 L-6,-43 M12,-43 L8,-31 L4,-38 L6,-43" fill="#344b50"/><path d="M0,-42 L-3,-36 L0,-28 L3,-36Z" fill="#e3bb75"/><rect x="-10" y="-34" width="5" height="2" fill="#f3e6be"/></g>}
   {index===1&&<g><path d="M-10,-44 L-5,-38 L0,-43 L5,-38 L10,-44" fill="#dae8dc"/><path d="M0,-39V-25" stroke="#4e847a" strokeWidth="1.3"/><rect x="7" y="-36" width="6" height="6" rx="1" fill="#5d9b8c"/><path d="M7,-35h6" stroke="#d1ded1"/><rect x="-7" y="-34" width="3" height="7" rx=".5" fill="#e5d4a8"/></g>}
   {index===2&&<g><path d="M-5,-44 L-4,-25 H4 L5,-44" fill="#f3ded8"/><path d="M-12,-43 L-8,-37 L-6,-26 M12,-43 L8,-37 L6,-26" fill="none" stroke="#b9758c" strokeWidth="3"/><path d="M-5,-43 Q0,-35 5,-43" fill="none" stroke="#f7e7d4" strokeWidth="1.7"/><circle cy="-36" r="1.7" fill="#ecc785"/></g>}
   {index===3&&<g><path d="M-13,-38 H13 M-13,-28 H13" stroke="#b47a40" strokeWidth="3"/><path d="M-6,-41 V-26 M6,-41 V-26" stroke="#e8b678" strokeWidth="1.2"/><rect x="7" y="-37" width="6" height="7" fill="#b98548"/></g>}
   {index===4&&<g><path d="M-11,-43 L-9,-25 H9 L11,-43" fill="#4b7193"/><path d="M-5,-43 L-3,-25 H3 L5,-43" fill="#e2e9ed"/><path d="M-11,-43 L-7,-33 L-4,-39 M11,-43 L7,-33 L4,-39" stroke="#7ca2bc" fill="none" strokeWidth="2"/><rect x="8" y="-32" width="5" height="7" rx="1" fill="#e7d6b1"/></g>}
   {index===5&&<g><path d="M-12,-43 L-10,-25 H10 L12,-43" fill="#6e906f"/><path d="M-8,-43 L0,-38 L8,-43" fill="#eae5d3"/><path d="M-8,-41V-27 M8,-41V-27 M-10,-27H10" stroke="#a5bd92" strokeWidth="1.3"/><circle cy="-33" r="1.15" fill="#e2cba4"/><circle cy="-29" r="1.15" fill="#e2cba4"/></g>}
   {index===4&&<ellipse cx="13" cy="-50" rx="7" ry="16" fill={hair}/>}
   {index===5&&<ellipse cy="-73" rx="9" ry="8" fill={hair}/>}
   <ellipse cy="-54" rx={[15,16,14.2,15.4,14.5,14][index]} ry={[16,15.7,15.2,16.3,16.8,17][index]} fill={skin}/>
   <path d={index===1?"M-16,-55 Q-19,-69 -1,-73 Q19,-71 16,-54 L7,-61 L-11,-64Z":index===2?"M-16,-51 Q-19,-70 -2,-72 Q17,-72 17,-51 L17,-43 L10,-43 L12,-60 Q0,-55 -12,-61 L-11,-43 L-16,-43Z":index===3?"M-15,-54 Q-17,-65 -4,-68 L-7,-74 L2,-71 L8,-75 L12,-69 Q18,-64 16,-53 L7,-60Z":"M-15,-54 Q-18,-69 -4,-71 Q18,-73 16,-53 L9,-60 Q-7,-60 -12,-55Z"} fill={hair}/>
   {index===0&&<path d="M-11,-65 Q-2,-70 9,-66" fill="none" stroke="#57544a" strokeWidth="1.4"/>}
   {index===1&&<g><path d="M-13,-65 Q-7,-71 5,-66 M-6,-67 Q7,-71 13,-63" fill="none" stroke="#79593d" strokeWidth="1.7"/><path d="M-3,-43 Q0,-40 3,-43" stroke="#725543" strokeWidth="2.2" fill="none"/></g>}
   {index===2&&<g><path d="M-12,-65 Q-5,-69 5,-64" stroke="#734653" strokeWidth="1.5" fill="none"/><rect x="10" y="-61" width="6" height="2.3" rx=".7" fill="#eac77b" transform="rotate(-23 13 -60)"/></g>}
   {index===3&&<g><path d="M-12,-65 Q-10,-72 -5,-68 M-3,-70 Q1,-75 5,-69 M8,-68 Q13,-69 15,-64" stroke="#c08a53" strokeWidth="1.5" fill="none"/><path d="M-4,-43 Q0,-40 4,-43" stroke="#a7744d" strokeWidth="2.5" fill="none"/></g>}
   {index===4&&<g><path d="M7,-68 Q14,-67 14,-61" stroke="#4f6170" strokeWidth="1.2" fill="none"/><rect x="11" y="-60" width="7" height="3" rx="1.3" fill="#b6a6d7"/></g>}
   {index===5&&<path d="M-15,-61 Q0,-69 15,-61" stroke="#95ac81" strokeWidth="2" fill="none"/>}
   {(index===2||index===5)&&<g><circle cx="-15" cy="-47" r="2" fill="#ffe2a7"/><circle cx="15" cy="-47" r="2" fill="#ffe2a7"/></g>}
   <g className="fallback-face"><ellipse cx="-6" cy="-52" rx="1.7" ry="2" fill="#35443b"/><ellipse cx="6" cy="-52" rx="1.7" ry="2" fill="#35443b"/><path d="M-3,-46 Q0,-44 3,-46" stroke="#8c594f" fill="none" strokeLinecap="round"/></g>
   {index===0&&<g fill="none" stroke="#4b5548" strokeWidth="1.5"><rect x="-10" y="-56" width="8" height="8" rx="2"/><rect x="2" y="-56" width="8" height="8" rx="2"/><path d="M-2,-52 H2"/></g>}{index===4&&<g fill="none" stroke="#435a73" strokeWidth="1.5"><circle cx="-6" cy="-52" r="4.7"/><circle cx="6" cy="-52" r="4.7"/><path d="M-1.3,-52 H1.3"/></g>}
   {interacting&&activity==='game'&&<g className="game-controller"><rect x="-12" y="-28" width="24" height="9" rx="4" fill="#40585b"/><circle cx="-6" cy="-24" r="2" fill="#b4c9bf"/><circle cx="6" cy="-24" r="2" fill="#e2b285"/></g>}
   {interacting&&activity==='trash'&&<circle cx="17" cy="-31" r="5" fill="#eee5d0" className="trash-paper"/>}
   {phase.deskIdle?.kind==='phone'&&<g className="fallback-phone"><rect x="12" y="-42" width="10" height="15" rx="2" fill="#344d4b"/><rect x="13.5" y="-40" width="7" height="11" rx="1" fill="#b2cec5"/></g>}
   {interacting&&['coffee','water'].includes(activity)&&<g className="fallback-mug"><rect x="11" y="-36" width="10" height="12" rx="2" fill="#f5e4be"/><path d="M21,-34 Q29,-34 21,-27" fill="none" stroke="#f8edc9" strokeWidth="2"/></g>}
   {interacting&&(activity==='snack'||activity==='fridge')&&<g className="fallback-snack"><path d="M9,-31 Q15,-39 22,-31 L22,-27 L9,-27Z" fill="#e7b977"/><rect x="9" y="-31" width="13" height="2.5" fill="#8dac67"/><rect x="9" y="-28" width="13" height="3" fill="#b97c4e"/></g>}
   {interacting&&activity==='plant'&&<g className="fallback-can"><rect x="12" y="-36" width="13" height="11" rx="3" fill="#719d8c"/><path d="M25,-33 L32,-38" stroke="#719d8c" strokeWidth="4"/><path d="M11,-33 Q3,-31 11,-27" fill="none" stroke="#719d8c" strokeWidth="2"/></g>}
   {interacting&&['books','table'].includes(activity)&&<g className="fallback-book"><path d="M-15,-29 L0,-25 L15,-29 L12,-39 L0,-35 L-12,-39Z" fill="#e9e1b9"/><path d="M0,-35 V-25" stroke="#998956"/></g>}
  </g>
  <g transform={`translate(${-width/2} -99)`}>
   <path d={`M${width/2-4},20 L${width/2},25 L${width/2+4},20`} fill="#263d34"/>
   <rect width={width} height="20" rx="6" fill="#263d34" stroke={sel?'#f1d8a9':busy?STATUS[state].color:'#849a83'} strokeWidth={sel?1.8:1}/>
   {busy&&<circle className="fallback-busy-dot" cx="8" cy="10" r="3" fill={STATUS[state].color}/>}
   <text x={width/2+(busy?4:0)} y="13.5" textAnchor="middle" fill="#f4eee0" fontSize="9.8" fontWeight="700">{agent.display_name} · {label}</text>
  </g>
  {interacting&&phase.line&&<g className="fallback-speech" transform={`translate(${-Math.max(82,phase.line.length*5.4+16)/2} -130)`}><rect width={Math.max(82,phase.line.length*5.4+16)} height="23" rx="6" fill="#fff8e8" stroke="#677e70" strokeWidth="1.4"/><path d={`M${Math.max(82,phase.line.length*5.4+16)/2-4},23 l4,6 4,-6`} fill="#fff8e8" stroke="#677e70" strokeWidth="1"/><text x={Math.max(82,phase.line.length*5.4+16)/2} y="15" textAnchor="middle" fill="#30463d" fontSize="9.5" fontWeight="700">{phase.line}</text></g>}
 </g>;
}
function VisitorSprite({nav}){const [px,py]=p(nav.position[0],.045,nav.position[1]);const stride=nav.gait||0,sit=nav.seatAmount||0,wave=Math.max(0,Math.min(1,(nav.waveTime||0)/.22,(2.8-(nav.waveTime||0))/.3));return <g className="local-visitor" transform={`translate(${px} ${py})`} role="img" aria-label="Visitor avatar" data-visitor="true">
  <ellipse rx="22" ry="9" fill="#34463d" stroke="#f5ba55" strokeWidth="2" opacity=".78"/>
  <g transform={`translate(0 ${nav.sofaSeat?-7*sit:0})`}>
  {sit>.25?<g><path d="M-14,-29 L-14,-18 Q-14,-12 -5,-12 L-5,-3 L2,-3 L4,-15 Q8,-21 14,-21 L14,-29Z M6,-25 L12,-17 L12,-7 L19,-7 L19,-18 L16,-29Z" fill="#355c82"/><path d="M-5,-5 L3,-5 L5,0 L-8,0Z M12,-9 L20,-9 L23,-4 L12,-3Z" fill="#253944"/></g>:<g>{[-1,1].map((side,j)=>{const swing=nav.moving?Math.sin(stride+j*Math.PI):0,lift=Math.max(0,swing)*6,dx=nav.moving?Math.cos(stride+j*Math.PI)*7:0;return <g key={side}><path d={`M${side*7},-27 Q${side*7+dx*.4},-15 ${side*7+dx},${-lift-4}`} stroke="#355c82" strokeWidth="9" strokeLinecap="round" fill="none"/><ellipse cx={side*7+dx} cy={-lift-2} rx="6" ry="3.5" fill="#253944"/></g>})}</g>}
  <path d="M-15,-42 Q0,-48 15,-42 L17,-25 Q0,-19 -17,-25Z" fill="#dfaa4b"/><path d="M-5,-43 L-3,-25 H3 L5,-43Z" fill="#f6e3b4"/>
  <path d="M-14,-41 L-21,-30 L-15,-23" stroke="#dfaa4b" strokeWidth="7" fill="none" strokeLinecap="round"/><circle cx="-15" cy="-23" r="3.5" fill="#d7a57e"/>
  {nav.wave?<g transform={`rotate(${-wave*44} 14 -41)`}><path d="M14,-41 L28,-35" stroke="#dfaa4b" strokeWidth="7" fill="none" strokeLinecap="round"/><g transform={`translate(28 -35) rotate(${-wave*(56+Math.sin((nav.waveTime||0)*11)*24)})`}><path d="M0,0 L6,-12" stroke="#d7a57e" strokeWidth="6" fill="none" strokeLinecap="round"/><circle cx="6" cy="-14" r="4.5" fill="#d7a57e"/></g></g>:<g><path d="M14,-41 L21,-30 L15,-23" stroke="#dfaa4b" strokeWidth="7" fill="none" strokeLinecap="round"/><circle cx="15" cy="-23" r="3.5" fill="#d7a57e"/></g>}
  <ellipse cy="-54" rx="15" ry="16" fill="#d7a57e"/><path d="M-15,-54 Q-18,-70 -4,-71 Q18,-73 16,-53 L9,-60 Q-7,-60 -12,-55Z" fill="#393e3c"/><ellipse cx="-6" cy="-52" rx="1.7" ry="2" fill="#283a35"/><ellipse cx="6" cy="-52" rx="1.7" ry="2" fill="#283a35"/><path d="M-3,-46 Q0,-44 3,-46" stroke="#885b4e" fill="none"/>
  {(nav.action==='coffee'||nav.action==='water')&&<g className="visitor-sip"><rect x="10" y="-37" width="11" height="12" rx="2" fill="#f8e6be" stroke="#967d58"/><path d="M21,-35 Q28,-35 21,-27" stroke="#f8e6be" strokeWidth="2" fill="none"/></g>}
  {nav.action==='fridge'&&<g className="visitor-sip"><path d="M10,-34 Q16,-41 23,-34 L23,-25 H10Z" fill="#e9b767"/><path d="M10,-31 H23" stroke="#86a766" strokeWidth="3"/></g>}
  {nav.action==='books'&&<g className="visitor-read"><path d="M-15,-34 L0,-30 L15,-34 V-43 L0,-39 L-15,-43Z" fill="#e8e0b3" stroke="#8e926e"/><path d="M0,-39 V-30" stroke="#8e926e"/></g>}
  {nav.action==='trash'&&<circle className="trash-paper" cx="17" cy="-31" r="5" fill="#ebe7d8"/>}
  {nav.action?.startsWith('plant')&&<g className="visitor-water-plant"><rect x="12" y="-36" width="13" height="11" rx="3" fill="#719d8c"/><path d="M25,-33 L32,-38" stroke="#719d8c" strokeWidth="4"/><circle cx="33" cy="-34" r="1.8" fill="#83c8de"/><circle cx="34" cy="-30" r="1.3" fill="#83c8de"/></g>}
  </g>
  {nav.actionLabel&&<g transform="translate(-66 -123)"><rect width="132" height="22" rx="7" fill="#fff3d1" stroke="#ab8748"/><text x="66" y="14" textAnchor="middle" fontSize="10" fill="#433a2c" fontWeight="700">{nav.actionLabel}</text></g>}
  <g transform="translate(-34 -94)"><rect width="68" height="20" rx="6" fill="#284f70" stroke="#e6bd6b" strokeWidth="1.5"/><text x="34" y="13.5" textAnchor="middle" fill="#ffe6a0" fontSize="10" fontWeight="800">Visitor</text></g>
  {nav.wave&&<g transform="translate(-61 -123)"><rect width="122" height="22" rx="7" fill="#fff3d1" stroke="#ab8748"/><text x="61" y="14" textAnchor="middle" fontSize="10" fill="#433a2c" fontWeight="700">Waving to {nav.waveName}</text></g>}
 </g>}
const Architecture=memo(function Architecture({dark,monitorMask,viewX,viewY,zoom,clockSecond}){const monitorOn=[...monitorMask].map(x=>x==='1'),view={x:viewX,y:viewY,zoom},clock=manilaClock(clockSecond*1000);return <>
 <g filter="url(#roomShadow)"><Box x={0} z={0} y={-.63} w={22.8} d={16.7} h={.66} top="#aebfb8" front="#52696c" side="#455c62"/></g>
 {Array.from({length:11},(_,r)=>Array.from({length:15},(_,j)=>{const x=-11.33+j*1.5,z=-8.25+r*1.5;return poly([[x,.045,z],[x+1.48,.045,z],[x+1.48,.045,z+1.48],[x,.045,z+1.48]],x<PARTITION_X?['#94a9a2','#9eb1a9','#9baeaa'][(r+j)%3]:['#bac9c3','#b2c2bc','#c0ccc6'][(r+j)%3],{key:`${r}-${j}`})}))}
 {poly([[-11.30,.051,-8.22],[11.12,.051,-8.22],[11.12,.051,8.22],[-11.30,.051,8.22]],'url(#office-stone)',{opacity:.34,pointerEvents:'none'})}
 {!dark&&<g className="morning-window-light" pointerEvents="none" data-morning-light="true">
 {Array.from({length:5},(_,j)=>{const x=-1.65+j*2.45,w=1.88,z0=-7.46,z1=-2.55,shift=-1.05;return poly([[x,.076,z0],[x+w,.076,z0],[x+w+shift,.076,z1],[x+shift,.076,z1]],'#ffce86',{key:j,opacity:.38})})}
 </g>}
 {dark&&<g className="night-light-pools" pointerEvents="none">{desks.map(([x,z],i)=>{const [px,py]=p(x,.065,z+.7);return <g key={i}><ellipse cx={px} cy={py} rx="52" ry="33" fill="url(#warmDeskGlow)"/>{monitorOn[i]&&<ellipse cx={px-13} cy={py-7} rx="36" ry="23" fill="url(#coolDeskGlow)"/>}</g>})}{[[3.75,6.75],[-6.5,3.45]].map(([x,z],i)=><ellipse key={i} cx={p(x,.065,z)[0]} cy={p(x,.065,z)[1]} rx="65" ry="39" fill="url(#warmDeskGlow)"/>)}</g>}
 <Box x={0} z={-8.18} y={.03} w={22.7} d={.26} h={5.65} top="#f9faf6" front="#e6ebe6" side="#b7c8c0"/>
 <Box x={-11.18} z={0} y={.03} w={.28} d={16.5} h={5.65} top="#f9faf6" front="#dfe7e0" side="#c2d0c7"/>
 <Box x={0} z={-8.0} y={.1} w={22.5} d={.11} h={.24} top="#a3b9ae" front="#849b94" side="#718d87"/>
 <Box x={-11.0} z={0} y={.1} w={.13} d={16.3} h={.24} top="#a3b9ae" front="#849b94" side="#718d87"/>
 <Box x={1.7} z={-7.98} y={2} w={14.35} d={.18} h={3.35} top="#e2ece8" front="#b7c9c4" side="#8ea9a6"/>
 {(()=>{const [left,top]=p(-5.35,5.19,-7.86);return <g transform={`matrix(${14.1*27/1500} ${14.1*12/1500} 0 ${3.05*33/310} ${left} ${top})`}><CityPerspectiveWindow dark={dark} viewX={view.x} viewY={view.y} zoom={view.zoom}/></g>})()}
 {Array.from({length:6},(_,j)=><g key={j}>{line([-5.4+j*2.84,2.09,-7.78],[-5.4+j*2.84,5.24,-7.78],'#f0f4f1',5)}</g>)}{line([-5.4,3.9,-7.77],[8.8,3.9,-7.77],'#f0f4f1',4)}
 <Box x={1.7} z={-7.79} y={1.94} w={14.7} d={.47} h={.17} top="#e8efeb" front="#bfcec7" side="#9bb5ad"/>
 {Array.from({length:11},(_,row)=>Array.from({length:9},(_,col)=>{const x=-11.0+col*.87+(row%2)*.43,y=.25+row*.45;return x>-3.45?null:poly([[x,y,-7.96],[x+.83,y,-7.96],[x+.83,y+.40,-7.96],[x,y+.40,-7.96]],['#c4c9c3','#d1d4cf','#bcc5c2'][(row+col)%3],{key:`brick${row}-${col}`})}))}
 {[-9.75,10.02].map(x=><g key={x}><Box x={x} z={-7.65} y={4.95} w={1.62} d={.42} h={.50} top="#f9fbf7" front="#edf3ed" side="#b7c9c3"/><Box x={x} z={-7.39} y={5.02} w={1.43} d={.06} h={.10} top="#91a9a2" front="#8c9c95" side="#869c96"/></g>)}
 <g transform={`translate(${p(-9.55,4.15,-7.88).join(' ')}) matrix(1 .445 0 1 0 0)`} data-wall-art="cityscape"><rect x="-23" y="-22" width="46" height="36" rx="1" fill="#42585a"/><rect x="-20" y="-19" width="40" height="30" fill="#e9dac0"/><circle cx="10" cy="-11" r="6" fill="#e9a776"/>{Array.from({length:7},(_,j)=>{const h=8+(j*7)%12;return <rect key={j} x={-18+j*5.2} y={8-h} width="4.3" height={h} fill={['#608c98','#385c68','#779e9b'][j%3]}/>})}<rect x="-20" y="8" width="40" height="3" fill="#5c9398"/></g>
 <Box x={-10.98} z={-5.5} y={.1} w={.11} d={2.48} h={3.73} top="#9ab1ac" front="#778e89" side="#607d7b"/>
 <Box x={-10.84} z={-5.5} y={.14} w={.09} d={2.08} h={3.49} top="#c4d2cb" front="#a9beb5" side="#8fa9a4"/>
 <circle cx={p(-10.76,1.8,-4.7)[0]} cy={p(-10.76,1.8,-4.7)[1]} r="3.8" fill="#e4c47e"/>
 <g data-pamasahe-sign="true" transform={`translate(${p(-10.95,4.66,-1.75).join(' ')}) matrix(1 -.48 0 1 0 0)`}><rect x="-55.75" y="-27.7" width="111.5" height="55.4" fill="#8c6549"/>{Array.from({length:23},(_,j)=><rect key={j} x={-55+j*4.9} y="-27.7" width="2.8" height="55.4" fill={['#b59069','#9e7958','#b18a66'][j%3]}/>)}<rect x="-52" y="-16" width="105" height="36" fill="#715b44" opacity=".65" transform="translate(2 2.4)"/><rect x="-52" y="-17.5" width="104" height="35" fill="#d4c0a5" stroke="#a48a70" strokeWidth="1"/><g transform={`translate(${-3.82*25/2} ${-3.82/LOGO_WIDTH*LOGO_HEIGHT*33/2}) scale(${3.82*25/LOGO_WIDTH} ${3.82*33/LOGO_WIDTH})`}><g transform="translate(7 10)" opacity=".65">{PAMASAHE_LOGO.map((region,i)=><path key={i} d={logoPath(region)} fill="#315567" fillRule="evenodd"/>)}</g>{PAMASAHE_LOGO.map((region,i)=><path key={i} d={logoPath(region)} fill={region.color} fillRule="evenodd"/>)}</g><rect x="-35.5" y="-29" width="71" height="3.5" rx="1" fill="#536461"/>{dark&&<rect x="-31" y="-27.6" width="62" height="1.5" fill="#ffe2b3"/>}</g>
 <g transform={`translate(${p(-10.94,4.63,-5.5).join(' ')}) matrix(1 -.48 0 1 0 0)`}><circle r="14" fill="#e9dfb5" stroke="#8b6946" strokeWidth="3"/>{Array.from({length:12},(_,i)=><path key={i} d="M0,-11 V-9" transform={`rotate(${i*30})`} stroke="#597064" strokeWidth=".7"/>)}<path d="M0,0 V-6" transform={`rotate(${clock.hour})`} stroke="#365451" strokeWidth="2" strokeLinecap="round"/><path d="M0,0 V-10" transform={`rotate(${clock.minute})`} stroke="#365451" strokeWidth="1.4" strokeLinecap="round"/><path d="M0,1 V-11" transform={`rotate(${clock.second})`} stroke="#ce785f" strokeWidth=".75"/></g>
 <g transform={`translate(${p(-10.95,4.75,5.12).join(' ')}) matrix(1 -.48 0 1 0 0)`}><rect x="-53" y="-22" width="106" height="44" rx="2" fill="#f7faf5" stroke="#86a29b" strokeWidth="2"/><text x="0" y="-2" textAnchor="middle" fill="#365951" fontSize="11" fontWeight="900">MEETING ROOM</text><text x="0" y="12" textAnchor="middle" fontSize="6.5" fill="#78918b" letterSpacing="1.5">COLLABORATION</text></g>
 <Box x={-10.89} z={1.93} y={3.02} w={.08} d={3.0} h={1.56} top="#fffefa" front="#edf4ef" side="#acc2b8"/>
 {Array.from({length:4},(_,j)=><g key={j}>{line([-10.83,4.25-j*.30,.96+j*.1],[-10.83,4.25-j*.30,2.73-j*.12],'#7fa39a',1.4)}</g>)}
 <Carpet x={1.45} z={5.2} w={7.7} d={4.65}/>
</>});
export default function OfficeFallback({agents,connection,selected,onSelect,dark,command,meeting,visitorMode,visitorCommand,visitorHeld}){
 const [view,setView]=useState({x:0,y:0,zoom:1});const dragging=useRef(null),fridgeAngle=useRef(0),visitorState=useRef({});const [manualFridge,setManualFridge]=useState(false),[manualTrash,setManualTrash]=useState(false);
 const toggleFridge=useCallback(()=>{if(visitorMode)visitorState.current.request={kind:'fixture',fixture:'fridge'};else setManualFridge(v=>!v)},[visitorMode]);
 const toggleTrash=useCallback(()=>{if(visitorMode)visitorState.current.request={kind:'fixture',fixture:'trash'};else setManualTrash(v=>!v)},[visitorMode]);
 const [motion,setMotion]=useState({time:0,reduced:true});const breaks=useRef(new Map()),socialState=useRef({}),meetingState=useRef({}),loungeState=useRef({}),deskPowers=useRef(TEAM.map(()=>({}))),paths=useRef(TEAM.map(()=>({}))),lastTick=useRef(0);
 useEffect(()=>{const media=window.matchMedia('(prefers-reduced-motion: reduce)');let hiddenAt=document.hidden?performance.now():null,hiddenTotal=0;const visibility=()=>{const now=performance.now();if(document.hidden){hiddenAt=now;}else if(hiddenAt!==null){hiddenTotal+=now-hiddenAt;hiddenAt=null;lastTick.current=0;}};document.addEventListener('visibilitychange',visibility);const tick=()=>{if(document.hidden)return;setMotion({time:(performance.now()-hiddenTotal)/1000,reduced:media.matches});};tick();const timer=setInterval(tick,40);return()=>{clearInterval(timer);document.removeEventListener('visibilitychange',visibility)}},[]);
 useEffect(()=>{if(!command.id)return;setView(v=>command.kind==='reset'?{x:0,y:0,zoom:1}:command.kind==='in'||command.kind==='out'?{...v,zoom:Math.max(.68,Math.min(2.1,v.zoom*(command.kind==='in'?1.15:1/1.15)))}:{...v,x:v.x+(command.kind==='left'?50:-50)})},[command]);
 const live=connection==='live';
 const roster=TEAM.map(t=>agents.find(a=>a.agent_id===t.agent_id)||t);
 const items=[{x:-10,z:-6.9,draw:<Plant x={-10} z={-6.9} size={1.2} kind={0}/>},{x:10.2,z:-6.7,draw:<Plant x={10.2} z={-6.7} kind={3}/>},{x:-10.35,z:-1.5,draw:<Coffee/>},{x:-10.3,z:.77,draw:<Kitchen/>},{x:-10.2,z:3.1,draw:<Water/>},{x:-7.1,z:-7.15,draw:<Bookshelf/>},{x:-10,z:6.75,draw:<Plant x={-10} z={6.75} size={.9} kind={2}/>},{x:1.45,z:7,draw:<Sofa/>},{x:1.45,z:4.65,draw:<g><Box x={1.45} z={4.65} y={.1} w={.22} d={.22} h={.73-COFFEE_TABLE_DROP} top="#956b49" front="#74573a" side="#614932"/><Box x={1.45} z={4.65} y={.83-COFFEE_TABLE_DROP} w={1.67} d={1.35} h={.10} top="#c9a46d" front="#9d7948" side="#85633d"/><Box x={1.30} z={4.50} y={.94-COFFEE_TABLE_DROP} w={.5} d={.37} h={.06} top="#d5a794" front="#ad7b66" side="#946353"/></g>},{x:-.8,z:6.1,draw:<Box x={-.8} z={6.1} y={.15} w={.94} d={.94} h={.48} top="#d4b979" front="#b79a60" side="#9e834f"/>},{x:4.25,z:7.25,draw:<g><Box x={4.25} z={7.25} y={.08} w={.62} d={.62} h={.08} top="#a38c63" front="#7b6845" side="#685639"/><Box x={4.25} z={7.25} y={.16} w={.08} d={.08} h={2.2} top="#a3875d" front="#795d3d" side="#715d42"/><Box x={4.25} z={7.25} y={2.34} w={.84} d={.84} h={.53} top="#f4e0ad" front="#d4bd8b" side="#c3aa79"/></g>}];
 GLASS_SECTIONS.forEach(([z,d])=>items.push({id:'glass'+z,x:PARTITION_X,z,draw:<GlassPartition z={z} d={d}/>}));
 items.push({id:'meeting-table',x:MEETING_TABLE.x,z:MEETING_TABLE.z,draw:<MeetingTable/>});
 MEETING_CHAIRS.forEach(([x,z],i)=>items.push({id:'meeting-chair'+i,x,z,draw:<MeetingChair x={x} z={z} index={i}/>}));
 const availableFlags=roster.map(a=>live&&isAvailable(a.status)&&!motion.reduced);
 availableFlags.forEach((available,i)=>{if(!available)breaks.current.delete(i);else if(!breaks.current.has(i))breaks.current.set(i,motion.time);});
 const positions=paths.current.map((p,i)=>p.position||HOME_SEATS[i]),idleFlags=roster.map(a=>live&&!motion.reduced&&a.status==="idle");
 const monitorOn=roster.map((a,i)=>deskMonitorPower(deskPowers.current[i],i,live?a.status:'offline',Math.hypot(positions[i][0]-HOME_SEATS[i][0],positions[i][1]-HOME_SEATS[i][1])<.12));
 desks.forEach(([x,z],i)=>items.push({x,z,draw:<Desk x={x} z={z} index={i} status={live?roster[i].status:"offline"} time={motion.reduced?0:Math.floor(motion.time*2)/2} dark={dark} powered={monitorOn[i]}/>}));
 const meetingMap=meeting?.id&&!motion.reduced?teamMeeting(motion.time,meeting,meetingState.current,positions):null;
 if(meetingMap){socialState.current.visit=null;socialState.current.game=null;}
 const socialFlags=availableFlags.map((ok,i)=>ok&&i!==loungeState.current.solo?.i);
 const baseVisits=meetingMap||socialVisit(motion.time,socialFlags,breaks.current,socialState.current,idleFlags,positions);
 const visits=loungeVisit(motion.time,idleFlags,positions,breaks.current,loungeState.current,baseVisits,{meeting:!!meetingMap,gameActive:[...baseVisits.values()].some(p=>p.game&&!p.returning),visitorWatching:visitorState.current.active&&visitorState.current.action==='tv',visitorSeat:visitorState.current.active?visitorState.current.seat:null,visitorPosition:visitorState.current.active?visitorState.current.nav?.position:null});
 const dt=lastTick.current?Math.min(.35,Math.max(0,motion.time-lastTick.current)):0;lastTick.current=motion.time;
 const vdelta=kind=>({up:[-.707,-.707],down:[.707,.707],left:[-.707,.707],right:[.707,-.707]}[kind]);
 const reservedSeats=[...visits.values()].flatMap(p=>p.spot&&!p.returning?[p.spot]:[]);if(availableFlags[0]&&!visits.has(0)){const ph=agentBreak(motion.time-breaks.current.get(0),0,roster[0].status);if((ph.moving||ph.interacting)&&!ph.returning&&breakActivity(0,ph).kind==='lounge')reservedSeats.push(BREAK_SPOTS[0]);}
 const visitorNav=visitorTick(visitorState.current,visitorMode,visitorCommand,motion.time,dt,positions,false,vdelta,consumeVisitorHeld(visitorHeld?.current,dt),{meeting:!!meetingMap,reserved:reservedSeats});
 const chooseAgent=id=>{if(visitorMode)visitorState.current.request={kind:'greet',index:TEAM.findIndex(a=>a.agent_id===id)};else onSelect(id);};
 if(visitorNav)items.push({id:'local-visitor',x:visitorNav.position[0],z:visitorNav.position[1],draw:<VisitorSprite nav={visitorNav}/>});
 let autoFridge=visitorNav?.action==='fridge',autoTrash=visitorNav?.action==='trash',coffeeActive=visitorNav?.action==='coffee',waterActive=visitorNav?.action==='water',gameKind=visitorNav?.action==='tv'?'Rally':null,gameElapsed=visitorNav?.action==='tv'?visitorNav.actionTime:0;roster.forEach((a,i)=>{const available=availableFlags[i];const phase=visits.get(i)||(available?agentBreak(motion.time-breaks.current.get(i),i,a.status):{progress:0,interacting:false,moving:false});const home=HOME_SEATS[i],act=breakActivity(i,phase),spot=phase.social?phase.spot:act.position;const target=(phase.meeting||available)&&(phase.hold||phase.moving&&!phase.returning||phase.interacting)?spot:home;const nav=navigate(paths.current[i],i,target,dt,navigationPeers(paths.current.map((p,j)=>p.position||HOME_SEATS[j]),i,false).concat(visitorNav?[visitorNav.position]:[]));const [x,z]=nav.position,atDesk=Math.hypot(x-home[0],z-home[1])<.12;if(phase.game&&phase.interacting&&nav.arrived){gameKind=phase.gameKind;gameElapsed=phase.elapsed;}if(available&&phase.interacting&&nav.arrived&&act.kind==="trash")autoTrash=true;if(available&&phase.interacting&&nav.arrived&&act.kind==="fridge"&&phase.elapsed<14)autoFridge=true;if(available&&phase.interacting&&nav.arrived&&act.kind==="coffee")coffeeActive=true;if(available&&phase.interacting&&nav.arrived&&act.kind==="water")waterActive=true;const visual={...phase,time:motion.time,atDesk,deskIdle:available&&atDesk&&nav.seated&&!phase.interacting?idleDeskMotion(motion.time,i):{kind:"rest",amount:0},activity:act.kind,gait:nav.gait,line:phase.social?phase.line:phase.elapsed%11<5?act.line:"",moving:nav.moving&&!nav.arrived,interacting:(phase.meeting||available)&&phase.interacting&&nav.arrived,seated:nav.seated};items.push({id:a.agent_id,x,z:z+.1,draw:<Person agent={a} index={i} live={live} selected={selected} onSelect={chooseAgent} x={x} z={z} phase={visual}/>})});
 markTVActivity(loungeState.current,motion.time,!!gameKind,visitorNav?.action==='tv');
 fridgeAngle.current+=( (manualFridge||autoFridge?1.33:0)-fridgeAngle.current)*Math.min(1,dt*6);items.push({id:"fridge",x:-10.32,z:4.87,draw:<Fridge angle={Math.round(fridgeAngle.current*200)/200} onToggle={toggleFridge}/>});items.push({id:"trash",x:-10.28,z:-3.70,draw:<TrashBin open={manualTrash||autoTrash} onToggle={toggleTrash}/>});items.push({id:"loungeTV",x:TV_POSITION[0],z:TV_POSITION[1],draw:<LoungeTV gameKind={gameKind} playing={!!gameKind} time={loungeState.current.power?Math.floor((gameKind?gameElapsed:motion.time)*(gameKind?6:2))/(gameKind?6:2):0} power={loungeState.current.power}/>});
 if(coffeeActive&&!motion.reduced){const [px,py]=p(-9.77,1.91,-2.0);items.push({id:"steam",x:-9.77,z:-1.99,draw:<g transform={`translate(${px} ${py})`} className="coffee-steam"><path d="M-4,-8 Q-9,-16 -3,-24 M1,-5 Q7,-13 3,-22 M6,-3 Q11,-12 7,-18" fill="none" stroke="#f2e7cf" strokeWidth="2" opacity=".82" strokeLinecap="round"/></g>});}
 if(waterActive&&!motion.reduced){items.push({id:"water-flow",x:-9.67,z:2.95,draw:<g>{line([-9.67,1.30,2.95],[-9.67,.94,2.95],"#9ee0ef",1.8)}</g>});}
 items.sort((a,b)=>a.x+a.z-b.x-b.z);
 return <div className={`fallback-office ${dark?'dark':''}`} data-renderer="2d"><svg viewBox="-20 -55 1060 755" preserveAspectRatio="xMidYMid meet" aria-label="Interactive isometric office, compatibility renderer" onWheel={e=>setView(v=>({...v,zoom:Math.max(.68,Math.min(2.1,v.zoom*(e.deltaY<0?1.07:1/1.07)))}))} onPointerDown={e=>{if(e.target.closest('[role=button]'))return;dragging.current={x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY};e.currentTarget.setPointerCapture(e.pointerId)}} onPointerMove={e=>{if(!dragging.current)return;if(visitorMode&&Math.hypot(e.clientX-dragging.current.startX,e.clientY-dragging.current.startY)<5)return;const matrix=e.currentTarget.getScreenCTM();const scale=matrix?1/matrix.a:1020/e.currentTarget.getBoundingClientRect().width;const dx=(e.clientX-dragging.current.x)*scale,dy=(e.clientY-dragging.current.y)*scale;dragging.current={...dragging.current,x:e.clientX,y:e.clientY};setView(v=>({...v,x:v.x+dx,y:v.y+dy}))}} onPointerUp={()=>{dragging.current=null}} onPointerCancel={()=>{dragging.current=null}}>
 <defs><pattern id="office-stone" width="13" height="13" patternUnits="userSpaceOnUse"><path d="M2,3h1 M8,6h2 M5,11h1 M11,2h1" stroke="#536b67" strokeWidth=".55" opacity=".55"/><path d="M1,8h2 M9,11h1" stroke="#f3f5ed" strokeWidth=".65" opacity=".7"/></pattern><pattern id="office-wood" width="24" height="7" patternUnits="userSpaceOnUse"><path d="M0,1 Q6,2 12,1 T24,1 M0,5 Q6,4 12,5 T24,5" fill="none" stroke="#344a45" strokeWidth=".7" opacity=".55"/><path d="M0,3 Q12,2 24,3" stroke="#f3e9cf" strokeWidth=".6" fill="none" opacity=".55"/></pattern><pattern id="office-fabric" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M0,0 H5 M0,0 V5" stroke="#344c43" strokeWidth=".55" opacity=".62"/><path d="M2.5,0 V5 M0,2.5 H5" stroke="#ebead7" strokeWidth=".45" opacity=".55"/></pattern><radialGradient id="warmDeskGlow"><stop stopColor="#ffe7a2" stopOpacity=".9"/><stop offset="1" stopColor="#ffe7a2" stopOpacity="0"/></radialGradient><radialGradient id="coolDeskGlow"><stop stopColor="#8fcfff" stopOpacity=".8"/><stop offset="1" stopColor="#8fcfff" stopOpacity="0"/></radialGradient><linearGradient id="officeBackdrop" x1="0" y1="0" x2="1" y2="1"><stop stopColor={dark?'#162831':'#e6cfae'}/><stop offset="1" stopColor={dark?'#162831':'#d9bb95'}/></linearGradient><filter id="roomShadow" x="-20%" y="-40%" width="150%" height="180%"><feDropShadow dx="5" dy="15" stdDeviation="14" floodColor="#3d453a" floodOpacity=".35"/></filter></defs>
 <rect x="-20" y="-55" width="1060" height="755" fill="url(#officeBackdrop)"/>
 <g transform={`translate(${510+view.x} ${335+view.y}) scale(${view.zoom}) translate(-510 -335)`} className={dark?'fallback-night':'fallback-morning'}>
 <Architecture dark={dark} monitorMask={monitorOn.map(x=>x?'1':'0').join('')} viewX={view.x} viewY={view.y} zoom={view.zoom} clockSecond={Math.floor(Date.now()/1000)}/>
 {items.map((o,i)=>{const fixture=o.draw.type===Coffee?'coffee':o.draw.type===Water?'water':o.draw.type===Bookshelf?'books':o.draw.type===Plant?'plant'+(o.draw.props.kind||0):o.draw.type===LoungeTV?'tv':o.draw.type===Sofa?'sofa':o.draw.type===MeetingChair?'chair'+o.draw.props.index:null;const click=()=>{visitorState.current.request={kind:'fixture',fixture};};return <g key={o.id||(o.draw.type.displayName||o.draw.type.name||o.draw.type.type?.name)+':'+o.x+':'+o.z} className={TEAM.some(t=>t.agent_id===o.id)?"avatar-item":""} pointerEvents={o.id==='meeting-table'?'none':undefined} {...(visitorMode&&fixture?{role:'button',tabIndex:0,'aria-label':'Interact with '+({coffee:'coffee machine',water:'water dispenser',books:'bookshelf',tv:'television',sofa:'sofa'}[fixture]||(fixture.startsWith('chair')?'meeting chair '+(Number(fixture.slice(5))+1):'plant')),style:{cursor:'pointer'},onClick:e=>{e.stopPropagation();click();},onKeyDown:e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();click();}}}:{})}>{o.draw}</g>})}
 {visitorMode&&MEETING_CHAIRS.map(([x,z],i)=>{const [px,py]=p(x,1.48,z+(i<3?-.4:.4));const choose=()=>{visitorState.current.request={kind:'seat',seat:'chair'+i}};return <g key={'seat-control-'+i} transform={`translate(${px} ${py})`} className="seat-control" role="button" tabIndex={0} aria-label={'Sit in meeting chair '+(i+1)} onClick={e=>{e.stopPropagation();choose()}} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose()}}}><title>Walk to meeting chair {i+1} and sit</title><circle r="10" fill="#335a60" opacity=".94" stroke="#f0d69e" strokeWidth="1.4"/><path d="M-3,-4 v5 h7 v4 M-3,1 v4 M-3,-4 h4" stroke="#fff1cd" strokeWidth="1.6" strokeLinecap="round" fill="none"/></g>})}

 </g>
 {dark&&<g transform={`translate(${510+view.x} ${335+view.y}) scale(${view.zoom}) translate(-510 -335)`} className="night-glow-overlay" pointerEvents="none">
  {desks.map(([x,z],i)=>{const [px,py]=p(x,.065,z+.7);return <g key={i}><ellipse cx={px} cy={py} rx="47" ry="27" fill="url(#warmDeskGlow)" opacity=".20"/>{monitorOn[i]&&<ellipse cx={px-13} cy={py-7} rx="31" ry="20" fill="url(#coolDeskGlow)" opacity=".19"/>}<DeskLamp x={x} z={z} index={i} dark={true}/>{monitorOn[i]&&monitorSpecs(i).map(({dx,w,h,y,mode},j)=><MonitorArt key={j} x={x+dx} z={z-.315} y={y+h/2-TABLE_DROP} w={w} h={h} index={i} secondary={j} status={live?roster[i].status:"offline"} time={motion.reduced?0:Math.floor(motion.time*2)/2} mode={mode}/>)}</g>})}
  <ellipse cx={p(3.75,.065,6.75)[0]} cy={p(3.75,.065,6.75)[1]} rx="44" ry="29" fill="url(#warmDeskGlow)" opacity=".28"/>
  {[{id:'food',source:[-9.88,2.75,.77],target:[-9.98,1.65,1.45],rx:34,ry:27,w:25,a:-26,o:.37},{id:'books-upper',source:[-7.1,3.71,-6.68],target:[-7.1,2.90,-6.77],rx:46,ry:30,w:45,a:24,o:.34},{id:'books-lower',source:[-7.1,1.18,-6.68],target:[-7.1,.76,-6.77],rx:39,ry:23,w:38,a:24,o:.25},{id:'painting',source:[-9.55,4.83,-7.61],target:[-9.55,4.15,-7.80],rx:28,ry:23,w:28,a:24,o:.32}].map(({id,source,target,rx,ry,w,a,o})=>{const [sx,sy]=p(...source),[tx,ty]=p(...target);return <g key={id} data-accent-light={id}><ellipse cx={tx} cy={ty} rx={rx} ry={ry} fill="url(#warmDeskGlow)" opacity={o}/><g transform={`translate(${sx} ${sy}) rotate(${a})`}><rect x={-w/2} y="-2.8" width={w} height="5.6" rx="1.5" fill="#536461"/><rect x={-w*.41} y="1" width={w*.82} height="2" rx=".8" fill="#ffdd9f"/></g></g>})}

 </g>}
 </svg><div className="fallback-badge">◇ &nbsp;2D compatibility view</div></div>;
}
