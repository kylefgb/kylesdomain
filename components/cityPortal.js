import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {CITY_W,CITY_H,CITY_ASPECT,CITY_FOV,CITY_BUILDINGS,CITY_COLORS,cityCameraOffset,cityDetail,cityRoofParts,CITY_CLOUDS,CLOUD_PUFFS,CITY_GROUND} from './cityLayout';
const mix=(a,b,t)=>new THREE.Color(a).lerp(new THREE.Color(b),t);
function makeFacade(row,style,night,detail){const canvas=document.createElement('canvas');canvas.width=128;canvas.height=256;const ctx=canvas.getContext('2d'),[light,dark]=CITY_COLORS[style];const haze=row===0?.37:row===1?.17:0;
 const wall=night?mix('#263c4e','#486172',haze).getStyle():mix(light,'#c2d5dc',haze).getStyle(),trim=night?'#304354':dark;
 ctx.fillStyle=wall;ctx.fillRect(0,0,128,256);ctx.fillStyle=trim;ctx.fillRect(0,0,5,256);ctx.fillRect(123,0,5,256);
 const columns=detail.cols,step=116/columns,floors=detail.floors,fh=248/floors;
 for(let r=0;r<floors;r++){const y=4+r*fh;ctx.fillStyle=trim;ctx.globalAlpha=.24;ctx.fillRect(5,y+fh-2,118,1.2);ctx.globalAlpha=1;
  for(let c=0;c<columns;c++){const x=6+c*step+(detail.glass?1:3),w=step-(detail.glass?2:6),h=fh-(detail.glass?2:5),lit=((r*13+c*7+style*11+row*5+detail.v*17)%13)<(detail.v===2?5:3);ctx.fillStyle='rgba(12,27,32,.25)';ctx.fillRect(x+1.5,y+2,w+.5,h+1);ctx.fillStyle=night?(lit?['#e5b86f','#f3d398','#d2ac76'][(r+c)%3]:'#182837'):(style===2?['#b7d6de','#799fb1','#9cbdc8'][(r+c)%3]:['#667e88','#86a2ac','#97b4ba'][(r+c+style)%3]);ctx.fillRect(x,y+1,w,h);ctx.fillStyle=night?(lit?'#95764e':'#385265'):'#c2d3d4';ctx.fillRect(x+w*.48,y+1,.9,h);ctx.fillStyle=trim;ctx.globalAlpha=.25;ctx.fillRect(x,y+h+2,w,1);ctx.globalAlpha=1;}}
 if(style===1||style===3){ctx.fillStyle=night?'#3c4753':'#e4dbc3';for(let c=1;c<columns;c++)ctx.fillRect(6+c*step-1,0,1.5,256);}
 if(detail.band){ctx.fillStyle=trim;ctx.globalAlpha=.38;for(let r=4;r<floors;r+=4)ctx.fillRect(0,4+r*fh-3,128,3);ctx.globalAlpha=1;}
 if(detail.glass){const g=ctx.createLinearGradient(0,0,128,0);g.addColorStop(0,'rgba(17,43,59,.14)');g.addColorStop(.46,'rgba(255,255,255,.08)');g.addColorStop(1,'rgba(11,29,45,.27)');ctx.fillStyle=g;ctx.fillRect(0,0,128,256);}
 const contact=ctx.createLinearGradient(0,0,0,17);contact.addColorStop(0,'rgba(8,20,32,.42)');contact.addColorStop(1,'rgba(8,20,32,0)');ctx.fillStyle=contact;ctx.fillRect(0,0,128,17);
 ctx.fillStyle=trim;ctx.fillRect(0,0,128,4);const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;tex.wrapT=THREE.RepeatWrapping;tex.anisotropy=2;return tex;}
function makeCloudTexture(variant){const canvas=document.createElement('canvas');canvas.width=256;canvas.height=128;const ctx=canvas.getContext('2d');
 for(const [i,[x,y,rx,ry]] of CLOUD_PUFFS.entries()){const px=variant===1?-x:x,py=y+(variant===2?(i%2?.055:-.045):0);ctx.save();ctx.translate(128+px*256,64+py*128);ctx.scale(rx*256,ry*128);const g=ctx.createRadialGradient(-.1,-.18,0,0,0,1);g.addColorStop(0,'rgba(255,255,255,.96)');g.addColorStop(.55,'rgba(236,245,248,.84)');g.addColorStop(1,'rgba(199,212,220,0)');ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(0,0,1,1,0,0,Math.PI*2);ctx.fill();ctx.restore();}
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;return texture;}
export function createCityPortal(){const scene=new THREE.Scene();scene.background=new THREE.Color('#b8d2de');const camera=new THREE.PerspectiveCamera(CITY_FOV,CITY_ASPECT,.1,190);camera.position.set(0,0,0);camera.lookAt(0,0,-1);
 const target=new THREE.WebGLRenderTarget(1000,Math.round(1000/CITY_ASPECT),{depthBuffer:true,stencilBuffer:false});target.texture.minFilter=THREE.LinearFilter;target.texture.magFilter=THREE.LinearFilter;
 const textures=new Map(),materials=new Map(),meshes=[];
 // One common ground level under every tower. Preserve the roof height and upper façade scale.
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(340,176),new THREE.MeshBasicMaterial({color:'#9ca8a7',toneMapped:false}));ground.rotation.x=-Math.PI/2;ground.position.set(0,CITY_GROUND,-92);scene.add(ground);
 function groundedGeometry(b){const geo=new THREE.BoxGeometry(b.w,b.h,b.thick),uv=geo.attributes.uv,pos=geo.attributes.position,scale=b.h/(b.top-b.facadeBase);for(let i=0;i<uv.count;i++){const v=1-(b.h/2-pos.getY(i))/b.h;uv.setY(i,1-(1-v)*scale);}uv.needsUpdate=true;return geo;}
 const cloudTextures=[0,1,2].map(makeCloudTexture),cloudMeshes=CITY_CLOUDS.map(c=>{const material=new THREE.MeshBasicMaterial({map:cloudTextures[c.variant],transparent:true,depthWrite:false,toneMapped:false,color:0xffffff,opacity:c.alpha});const mesh=new THREE.Mesh(new THREE.PlaneGeometry(c.w,c.h),material);mesh.position.set(c.x,c.y,-c.z);scene.add(mesh);return {mesh,c};});
 const get=(row,style,night,detail)=>{const key=[row,style,night,detail.v].join(':');if(materials.has(key))return materials.get(key);const tex=makeFacade(row,style,night,detail);textures.set(key,tex);const haze=row===0?.38:row===1?.18:0;
 const solid=(color)=>new THREE.MeshBasicMaterial({color,toneMapped:false});
 const top=solid(night?mix('#253542','#536070',haze):mix(CITY_COLORS[style][0],'#e1dac8',.22));
 const bottom=solid(night?'#182633':'#657879'),front=new THREE.MeshBasicMaterial({map:tex,toneMapped:false});
 const shadeSide=new THREE.MeshBasicMaterial({map:tex,color:night?0x8998a8:0x879ba5,toneMapped:false}),sunSide=new THREE.MeshBasicMaterial({map:tex,color:night?0xb1bdc8:0xf4e6cc,toneMapped:false});
 const solidShade=solid(night?'#263543':mix(CITY_COLORS[style][1],'#506a77',.38)),solidSun=solid(night?'#4d5a66':mix(CITY_COLORS[style][0],'#e8d9ba',.24)),solidFront=solid(night?'#405364':CITY_COLORS[style][1]);
 const mats=[shadeSide,sunSide,top,bottom,front,shadeSide];mats.roof=[solidShade,solidSun,top,bottom,solidFront,solidShade];materials.set(key,mats);return mats;};
 // Combine matching facade faces and roofs in world space. True 3D depth and
 // UV repetition stay intact, while orbiting no longer submits six draws per box.
 const batches=new Map();
 function append(geo,x,y,z,day,night){
   const non=geo.index?geo.toNonIndexed():geo;
   const pos=non.attributes.position,uv=non.attributes.uv;
   for(const g of non.groups){const dm=day[g.materialIndex],nm=night[g.materialIndex],key=dm.uuid+'|'+nm.uuid;let entry=batches.get(key);
     if(!entry){entry={day:dm,night:nm,geos:[]};batches.set(key,entry);}
     const f=new THREE.BufferGeometry(),pp=new Float32Array(g.count*3),uu=new Float32Array(g.count*2);
     for(let j=0;j<g.count;j++){const k=g.start+j;pp[j*3]=pos.getX(k)+x;pp[j*3+1]=pos.getY(k)+y;pp[j*3+2]=pos.getZ(k)+z;uu[j*2]=uv.getX(k);uu[j*2+1]=uv.getY(k);}
     f.setAttribute('position',new THREE.BufferAttribute(pp,3));f.setAttribute('uv',new THREE.BufferAttribute(uu,2));entry.geos.push(f);
   }if(non!==geo)non.dispose();geo.dispose();
 }
 for(const b of CITY_BUILDINGS){const detail=cityDetail(b),day=get(b.row,b.style,false,detail),night=get(b.row,b.style,true,detail);append(groundedGeometry(b),b.x,b.base+b.h/2,-b.z,day,night);
   for(const part of cityRoofParts(b))append(new THREE.BoxGeometry(part.w,part.h,part.d),part.x,part.y,-part.z,day.roof,night.roof);}
 // All solid roof / ground-facing materials can be one vertex-colored batch.
 const solids=[...batches.values()].filter(b=>!b.day.map),colored=[];
 for(const b of solids){for(const g of b.geos){g.deleteAttribute('uv');const n=g.attributes.position.count,dayColors=new Float32Array(n*3),nightColors=new Float32Array(n*3);for(let j=0;j<n;j++){b.day.color.toArray(dayColors,j*3);b.night.color.toArray(nightColors,j*3);}g.setAttribute('color',new THREE.BufferAttribute(dayColors,3));g.setAttribute('colorNight',new THREE.BufferAttribute(nightColors,3));colored.push(g);}}
 if(colored.length){const geometry=mergeGeometries(colored,false),day=geometry.attributes.color,night=geometry.attributes.colorNight;geometry.deleteAttribute('colorNight');const material=new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false});const mesh=new THREE.Mesh(geometry,material);scene.add(mesh);meshes.push({mesh,day:material,night:material,colorDay:day,colorNight:night});}
 for(const b of batches.values()){if(b.day.map){const geometry=mergeGeometries(b.geos,false),mesh=new THREE.Mesh(geometry,b.day);scene.add(mesh);meshes.push({mesh,day:b.day,night:b.night});}for(const g of b.geos)g.dispose();}
 let lastX=Infinity,lastY=Infinity,lastDark=null,lastDraw=-Infinity;return {texture:target.texture,update(renderer,officeCamera,dark){const o=cityCameraOffset(officeCamera.position,officeCamera.zoom);if(lastDark===dark&&Math.abs(o.x-lastX)<.025&&Math.abs(o.y-lastY)<.018)return false;const now=performance.now();if(lastDark===dark&&now-lastDraw<50)return false;lastDraw=now;
  if(lastDark!==dark){scene.background.set(dark?'#172b41':'#b8d2de');ground.material.color.set(dark?'#233743':'#9ca8a7');for(const {mesh,c} of cloudMeshes){mesh.material.color.set(dark?'#89a0c0':'#ffffff');mesh.material.opacity=c.alpha*(dark?.48:1);}for(const entry of meshes){entry.mesh.material=dark?entry.night:entry.day;if(entry.colorDay){entry.mesh.geometry.setAttribute('color',dark?entry.colorNight:entry.colorDay);entry.mesh.geometry.attributes.color.needsUpdate=true;}}}
  lastX=o.x;lastY=o.y;lastDark=dark;camera.position.set(o.x,o.y,0);camera.updateMatrixWorld(true);
  const prev=renderer.getRenderTarget(),shadows=renderer.shadowMap.enabled,auto=renderer.autoClear;renderer.shadowMap.enabled=false;renderer.autoClear=true;renderer.setRenderTarget(target);renderer.render(scene,camera);renderer.setRenderTarget(prev);renderer.shadowMap.enabled=shadows;renderer.autoClear=auto;return true;},dispose(){ground.geometry.dispose();ground.material.dispose();for(const {mesh} of cloudMeshes){mesh.geometry.dispose();mesh.material.dispose();}for(const tex of cloudTextures)tex.dispose();for(const {mesh,colorDay} of meshes){mesh.geometry.dispose();if(colorDay)mesh.material.dispose();}const all=new Set([...materials.values()].flatMap(m=>[...m,...m.roof]));for(const m of all)m.dispose();for(const tex of textures.values())tex.dispose();target.dispose();}};
}
