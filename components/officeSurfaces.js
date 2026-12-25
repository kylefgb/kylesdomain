// A tiny deterministic material atlas. Four monochrome signals share one texture
// and one sampling operation, so material variety does not break scene batching.
import * as THREE from 'three';
export const SURFACE={smooth:0,wood:1,fabric:2,stone:3,metal:4,floor:5};
const TAU=Math.PI*2;
export function makeOfficeSurfaceAtlas(){
  const size=128,data=new Uint8Array(size*size*4);
  const hash=(x,y)=>{let z=Math.imul(x+23,1597334677)^Math.imul(y+91,3812015801);z=Math.imul(z^(z>>>15),2246822519);return (z>>>0)/4294967295;};
  const wave=(x,y)=>Math.sin(TAU*(x*3+y*.0))*.5+Math.sin(TAU*(y*2+x))* .25;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=x/size,v=y/size,noise=hash(x,y)-.5;
    const grain=Math.sin(TAU*(v*13+.22*Math.sin(TAU*u)+.09*Math.cos(TAU*(2*u+v*3))));
    const fine=Math.sin(TAU*(v*37+.15*Math.sin(TAU*(u*3+v))));
    const woven=Math.sin(TAU*u*23)*Math.sin(TAU*v*23);
    const speck=hash(Math.floor(x/2),Math.floor(y/2))>.88?-.26:0;
    const vein=Math.sin(TAU*(u*2+v*3+.22*Math.sin(TAU*(v*2-u))));
    const brushed=Math.sin(TAU*v*52)*.07+noise*.06;
    const i=(y*size+x)*4,clamp=n=>Math.round(255*Math.min(1,Math.max(0,n)));
    data[i]=clamp(.60+.22*grain+.07*fine+.06*noise);
    data[i+1]=clamp(.58+.18*woven+.09*noise);
    data[i+2]=clamp(.63+.12*vein+.08*wave(u,v)+speck+.12*noise);
    data[i+3]=clamp(.66+brushed);
  }
  const tex=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.generateMipmaps=true;tex.minFilter=THREE.LinearMipmapLinearFilter;tex.magFilter=THREE.LinearFilter;tex.needsUpdate=true;
  return tex;
}
// Compute physically scaled, face-aligned coordinates before the static geometry
// is transformed/merged (chair/desk orientation and rotating limbs retain grain).
export function addSurfaceAttribute(geometry,kind,strength=1){
  const p=geometry.attributes.position,n=geometry.attributes.normal;
  const result=new Float32Array(p.count*4);
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i)),nz=Math.abs(n.getZ(i));
    let u,v;if(ny>=nx&&ny>=nz){u=x;v=z;}else if(nz>=nx){u=x;v=y;}else{u=z;v=y;}
    const scale=kind===SURFACE.fabric?2.0:kind===SURFACE.wood?1.35:kind===SURFACE.metal?1.7:1.1;
    result[i*4]=u*scale;result[i*4+1]=v*scale;result[i*4+2]=kind;result[i*4+3]=kind?strength:0;
  }
  geometry.setAttribute('officeSurface',new THREE.BufferAttribute(result,4));
}
export function addSurfaceShader(shader,texture){
  shader.uniforms.officeSurfaceAtlas={value:texture};
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 officeSurface; varying vec4 vSurface;').replace('#include <begin_vertex>','#include <begin_vertex>\nvSurface = officeSurface;');
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vSurface; uniform sampler2D officeSurfaceAtlas;')
    .replace('#include <color_fragment>','#include <color_fragment>\nif(vSurface.w > 0.005){vec4 texel=texture2D(officeSurfaceAtlas,vSurface.xy);float signal=vSurface.z<1.5?texel.r:vSurface.z<2.5?texel.g:vSurface.z<3.5||vSurface.z>4.5?texel.b:texel.a;float shade=1.0+(signal-.60)*vSurface.w;diffuseColor.rgb *= shade;}');
}
