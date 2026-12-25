import * as THREE from 'three';
import {CITY_W,CITY_H,CITY_ASPECT,CITY_FOV,CITY_BUILDINGS,CITY_COLORS,cityCameraOffset} from './cityLayout';
const mix=(a,b,t)=>new THREE.Color(a).lerp(new THREE.Color(b),t);
function makeFacade(row,style,night){const canvas=document.createElement('canvas');canvas.width=128;canvas.height=256;const ctx=canvas.getContext('2d'),[light,dark]=CITY_COLORS[style];const haze=row===0?.37:row===1?.17:0;
 const wall=night?mix('#263c4e','#486172',haze).getStyle():mix(light,'#c2d5dc',haze).getStyle(),trim=night?'#304354':dark;
 ctx.fillStyle=wall;ctx.fillRect(0,0,128,256);ctx.fillStyle=trim;ctx.fillRect(0,0,5,256);ctx.fillRect(123,0,5,256);
 const columns=style===2?7:style===1?4:5,step=116/columns,floors=style===2?18:14,fh=248/floors;
 for(let r=0;r<floors;r++){const y=4+r*fh;ctx.fillStyle=trim;ctx.globalAlpha=.24;ctx.fillRect(5,y+fh-2,118,1.2);ctx.globalAlpha=1;
  for(let c=0;c<columns;c++){const x=6+c*step+2,w=step-4,h=fh-5,lit=((r*13+c*7+style*11+row)%9)<3;ctx.fillStyle=night?(lit?['#e5b86f','#f3d398','#d2ac76'][(r+c)%3]:'#182837'):(style===2?['#b7d6de','#799fb1','#9cbdc8'][(r+c)%3]:['#667e88','#86a2ac','#97b4ba'][(r+c+style)%3]);ctx.fillRect(x,y+1,w,h);ctx.fillStyle=night?(lit?'#95764e':'#385265'):'#c2d3d4';ctx.fillRect(x+w*.48,y+1,.9,h);ctx.fillStyle=trim;ctx.globalAlpha=.25;ctx.fillRect(x,y+h+2,w,1);ctx.globalAlpha=1;}}
 if(style===1||style===3){ctx.fillStyle=night?'#3c4753':'#e4dbc3';for(let c=1;c<columns;c++)ctx.fillRect(6+c*step-1,0,1.5,256);}
 ctx.fillStyle=trim;ctx.fillRect(0,0,128,4);const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=2;return tex;}
export function createCityPortal(){const scene=new THREE.Scene();scene.background=new THREE.Color('#b8d2de');const camera=new THREE.PerspectiveCamera(CITY_FOV,CITY_ASPECT,.1,190);camera.position.set(0,0,0);camera.lookAt(0,0,-1);
 const target=new THREE.WebGLRenderTarget(1240,Math.round(1240/CITY_ASPECT),{depthBuffer:true,stencilBuffer:false});target.texture.minFilter=THREE.LinearFilter;target.texture.magFilter=THREE.LinearFilter;
 const textures=new Map(),materials=new Map(),meshes=[];
 const get=(row,style,night)=>{const key=[row,style,night].join(':');if(materials.has(key))return materials.get(key);const tex=makeFacade(row,style,night);textures.set(key,tex);const haze=row===0?.38:row===1?.18:0;const top=new THREE.MeshBasicMaterial({color:night?mix('#253542','#536070',haze):mix(CITY_COLORS[style][1],'#b5cbd2',haze),toneMapped:false});const front=new THREE.MeshBasicMaterial({map:tex,toneMapped:false});const side=new THREE.MeshBasicMaterial({map:tex,color:night?0xb2bbc4:0xd1dcdf,toneMapped:false});const mats=[side,side,top,top,front,side];materials.set(key,mats);return mats;};
 for(const b of CITY_BUILDINGS){const mesh=new THREE.Mesh(new THREE.BoxGeometry(b.w,b.h,b.thick),get(b.row,b.style,false));mesh.position.set(b.x,b.base+b.h/2,-b.z);scene.add(mesh);meshes.push({mesh,b,roof:false});
  if(b.cap){const cap=new THREE.Mesh(new THREE.BoxGeometry(b.w*.60,b.w*.16,b.thick*.72),get(b.row,b.style,false)[2]);cap.position.set(b.x-b.w*.06,b.top+b.w*.08,-b.z);scene.add(cap);meshes.push({mesh:cap,b,roof:true});}
  if(b.antenna){const mast=new THREE.Mesh(new THREE.BoxGeometry(Math.max(.035,b.w*.025),b.w*.30,.06),get(b.row,b.style,false)[2]);mast.position.set(b.x+b.w*.15,b.top+b.w*.15,-b.z);scene.add(mast);meshes.push({mesh:mast,b,roof:true});}}
 let lastX=Infinity,lastY=Infinity,lastDark=null;return {texture:target.texture,update(renderer,officeCamera,dark){const o=cityCameraOffset(officeCamera.position,officeCamera.zoom);if(lastDark===dark&&Math.abs(o.x-lastX)<.025&&Math.abs(o.y-lastY)<.018)return false;
  if(lastDark!==dark){scene.background.set(dark?'#172b41':'#b8d2de');for(const {mesh,b,roof} of meshes){const m=get(b.row,b.style,dark);mesh.material=roof?m[2]:m;}}
  lastX=o.x;lastY=o.y;lastDark=dark;camera.position.set(o.x,o.y,0);camera.updateMatrixWorld(true);
  const prev=renderer.getRenderTarget(),shadows=renderer.shadowMap.enabled,auto=renderer.autoClear;renderer.shadowMap.enabled=false;renderer.autoClear=true;renderer.setRenderTarget(target);renderer.render(scene,camera);renderer.setRenderTarget(prev);renderer.shadowMap.enabled=shadows;renderer.autoClear=auto;return true;},dispose(){for(const {mesh} of meshes)mesh.geometry.dispose();const all=new Set([...materials.values()].flat());for(const m of all)m.dispose();for(const tex of textures.values())tex.dispose();target.dispose();}};
}
