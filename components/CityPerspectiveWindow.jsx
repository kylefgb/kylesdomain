'use client';
import {memo} from 'react';
import {CITY_W,CITY_H,CITY_BUILDINGS,CITY_COLORS,projectCityPoint,cityFallbackOffset} from './cityLayout';
const shade=(hex,f)=>{const n=parseInt(hex.slice(1),16),v=[n>>16,(n>>8)&255,n&255].map(x=>Math.max(0,Math.min(255,Math.round(x*f))));return '#'+v.map(x=>x.toString(16).padStart(2,'0')).join('');};
export default memo(function CityPerspectiveWindow({dark,viewX,viewY,zoom}){const offset=cityFallbackOffset({x:viewX,y:viewY,zoom});const project=(x,y,z)=>projectCityPoint(x,y,z,offset.x,offset.y);const xy=(q)=>q.join(',');return <g data-window-skyline="true" data-city-parallax="depth-projected" clipPath="url(#cityWindowClip)">
 <defs><clipPath id="cityWindowClip"><rect width={CITY_W} height={CITY_H}/></clipPath><linearGradient id="citySkyBackdrop" x1="0" y1="0" x2="0" y2="1"><stop stopColor={dark?'#172b41':'#a7c9dc'}/><stop offset="1" stopColor={dark?'#45576b':'#d9e5df'}/></linearGradient></defs>
 <rect width={CITY_W} height={CITY_H} fill="url(#citySkyBackdrop)"/>
 {CITY_BUILDINGS.map(b=>{const nearZ=b.z-b.thick/2,farZ=b.z+b.thick/2,lo=b.x-b.w/2,hi=b.x+b.w/2,[L,T]=project(lo,b.top,nearZ),[R,B]=project(hi,b.base,nearZ);if(R<-120||L>CITY_W+120||T>CITY_H)return null;const W=R-L,H=B-T,style=b.style,light=CITY_COLORS[style][0],trim=CITY_COLORS[style][1],wall=dark?['#405465','#34485a','#293b4c'][b.row]:shade(light,b.row===0?1.08:b.row===1?1.03:1),side=dark?shade(wall,.72):shade(trim,.84);const edge=offset.x<b.x?lo:hi,frontA=project(edge,b.top,nearZ),frontB=project(edge,b.base,nearZ),backA=project(edge,b.top,farZ),backB=project(edge,b.base,farZ);const cols=style===2?6:style===1?4:5,rows=b.row===0?9:style===2?16:13,dx=W/(cols+.5),dy=H/rows;
  return <g key={b.id} data-depth={b.row} data-building={b.id}>
   <polygon points={[frontA,frontB,backB,backA].map(xy).join(' ')} fill={side}/><rect x={L} y={T} width={W} height={H} fill={wall}/>
   {Array.from({length:rows},(_,r)=>{const yy=T+(r+.18)*dy;if(yy>CITY_H+5)return null;return <g key={r}><path d={`M${L+W*.04},${yy+dy*.80} H${R-W*.04}`} stroke={shade(wall,.82)} opacity=".50" strokeWidth="1"/>{Array.from({length:cols},(_,c)=>{const xx=L+(c+.30)*dx,lit=(r*13+c*7+style*11+b.row)%9<3;return <g key={c}><rect x={xx} y={yy} width={dx*.68} height={dy*.62} fill={dark?(lit?['#e5b86f','#f3d398','#d2ac76'][(r+c)%3]:'#182837'):['#668b9e','#b4cfd4','#91b3be'][(r+c+style)%3]}/><path d={`M${xx+dx*.34},${yy}v${dy*.62}`} stroke={dark?(lit?'#95764e':'#385265'):'#b7ccd0'} strokeWidth=".8"/></g>})}</g>})}
   <rect x={L} y={T} width={W} height={Math.max(2,H*.012)} fill={dark?'#566575':trim}/>
   {b.cap&&<rect x={L+W*.18} y={T-W*.16} width={W*.60} height={W*.16} fill={dark?shade(wall,1.15):trim}/>}
   {b.antenna&&<path d={`M${L+W*.65},${T}v${-W*.30}h${W*.08}`} stroke={dark?'#74889a':'#617784'} strokeWidth="1.5" fill="none"/>}
  </g>})}
 </g>});
