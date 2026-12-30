// A separate, local-only room. Uses the office's existing WebGL renderer and
// avatar, never a second WebGL context or an employee's navigation coordinates.
import * as THREE from 'three';
import {WHITE_ROOM} from './team';

export function createWhiteRoom(){
 const scene=new THREE.Scene();scene.background=new THREE.Color(0xf7f8f7);
 const env=new THREE.HemisphereLight(0xffffff,0xb8c0b5,1.65),sun=new THREE.DirectionalLight(0xffffff,2.15);sun.position.set(8,12,6);scene.add(env,sun);
 const root=new THREE.Group();root.name='White room';scene.add(root);
 const mats=new Map(),material=color=>{if(!mats.has(color))mats.set(color,new THREE.MeshLambertMaterial({color}));return mats.get(color);};
 const box=(p,w,h,d,x,y,z,c)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material(c));m.position.set(x,y,z);p.add(m);return m;};
 const group=()=>{const g=new THREE.Group();root.add(g);return g;};
 const {halfX:x,halfZ:z,doorZ}=WHITE_ROOM;
 box(root,x*2+.55,.38,z*2+.55,0,-.11,0,0xe6e9e7);box(root,x*2+.10,.10,z*2+.10,0,.11,0,0xffffff);
 // Four proper walls, with camera-facing cutaways. Slightly distinct whites
 // reveal the architecture without filling the room with decoration.
 const west=group(),east=group(),north=group(),south=group();
 const wallHeight=6.10;const wall=(p,w,d,xx,zz)=>{box(p,w,wallHeight,d,xx,.16+wallHeight/2,zz,0xfdfefd);box(p,w+.01,.13,d+.04,xx,.23,zz,0xe1e5e3);box(p,w+.03,.10,d+.03,xx,wallHeight+.21,zz,0xffffff);};
 wall(north,x*2+.23,.23,0,-z);wall(south,x*2+.23,.23,0,z);wall(east,.23,z*2, x,0);wall(west,.23,z*2,-x,0);
 // A ceiling is only needed when viewed from inside. Keep the original open cutaway in overview.
 const ceiling=group();box(ceiling,x*2,.18,z*2,0,6.35,0,0xf1f4f2);
 const skylight=new THREE.Mesh(new THREE.PlaneGeometry(6.6,5.2),new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false}));skylight.rotation.x=Math.PI/2;skylight.position.set(0,6.249,0);ceiling.add(skylight);ceiling.visible=false;
 // An unmistakable return threshold, positioned exactly on the visitor exit.
 box(west,.11,3.48,2.17,-x+.13,1.90,doorZ,0xcad2ce);box(west,.13,3.28,1.93,-x+.20,1.80,doorZ,0xf5f7f6);
 const handle=new THREE.Mesh(new THREE.SphereGeometry(.07,10,7),material(0x9a8a6a));handle.position.set(-x+.30,1.72,doorZ+.76);west.add(handle);
 const plaque=document.createElement('canvas');plaque.width=256;plaque.height=96;const ctx=plaque.getContext('2d');ctx.fillStyle='#eef1ed';ctx.fillRect(0,0,256,96);ctx.fillStyle='#54665c';ctx.textAlign='center';ctx.font='bold 32px sans-serif';ctx.fillText('OFFICE',128,42);ctx.font='18px sans-serif';ctx.fillText('RETURN',128,72);
 const plaqueTex=new THREE.CanvasTexture(plaque);plaqueTex.colorSpace=THREE.SRGBColorSpace;
 const sign=new THREE.Mesh(new THREE.PlaneGeometry(1.3,.50),new THREE.MeshBasicMaterial({map:plaqueTex,toneMapped:false}));sign.rotation.y=Math.PI/2;sign.position.set(-x+.26,3.95,doorZ);west.add(sign);
 // Grounded tree: branch forks and irregular green crowns instead of a cone.
 const tree=new THREE.Group();tree.name='Central living tree';root.add(tree);
 const crownMat=[0x356c42,0x4f874e,0x63965a,0x7fa964,0x4b8049].map(material);
 const olive=material(0x766047),bark=material(0x84694c);
 const pipe=(a,b,r1,r2,m)=>{const from=new THREE.Vector3(...a),to=new THREE.Vector3(...b),dir=to.clone().sub(from),part=new THREE.Mesh(new THREE.CylinderGeometry(r2,r1,dir.length(),9),m);part.position.copy(from).add(to).multiplyScalar(.5);part.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());tree.add(part);};
 pipe([0,.17,0],[.03,2.90,.03],.27,.16,bark);pipe([.03,2.90,.03],[-.13,4.15,.06],.16,.045,olive);
 const leafGeo=new THREE.IcosahedronGeometry(1,1);
 for(let j=0;j<7;j++){const a=j*2.399,base=1.82+(j%3)*.37,r=1.25+(j%2)*.25,tip=[Math.cos(a)*r,3.15+(j%3)*.38,Math.sin(a)*r];pipe([.02,base,.02],tip,.105,.032,bark);
   for(let k=0;k<3;k++){const q=new THREE.Mesh(leafGeo,crownMat[(j+k)%crownMat.length]),ang=a+k*2.1;q.position.set(tip[0]+Math.cos(ang)*.49,tip[1]+.11+(k%2)*.29,tip[2]+Math.sin(ang)*.49);q.scale.set(.82+(k%2)*.21,.71+(j%3)*.09,.83+(j%2)*.12);q.rotation.set(j*.22,k*.73,j*.25);tree.add(q);}
 }
 for(let j=0;j<5;j++){const a=j*2.399,m=new THREE.Mesh(leafGeo,crownMat[j]);m.position.set(Math.cos(a)*.55,4.15+(j%2)*.22,Math.sin(a)*.55);m.scale.set(.87,.72,.88);m.rotation.y=j*.72;tree.add(m);}
 const soil=new THREE.Mesh(new THREE.CylinderGeometry(.87,.93,.08,32),material(0xd4d7cb));soil.position.y=.20;root.add(soil);
 // Lightweight, baked soft contact shadows; no extra shadow-map or reflection pass.
 const cn=document.createElement('canvas');cn.width=64;cn.height=64;const cx=cn.getContext('2d'),grad=cx.createRadialGradient(32,32,3,32,32,31);grad.addColorStop(0,'rgba(65,78,65,.30)');grad.addColorStop(.45,'rgba(66,80,66,.20)');grad.addColorStop(1,'rgba(65,78,65,0)');cx.fillStyle=grad;cx.fillRect(0,0,64,64);
 const shadowMap=new THREE.CanvasTexture(cn),shadowGeo=new THREE.PlaneGeometry(1,1);
 const contact=new THREE.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false,toneMapped:false});
 const treeShadow=new THREE.Mesh(shadowGeo,contact);treeShadow.rotation.x=-Math.PI/2;treeShadow.scale.set(5.6,4.8,1);treeShadow.position.set(.25,.164,.1);root.add(treeShadow);
 const visitorShadow=new THREE.Mesh(shadowGeo,contact);visitorShadow.rotation.x=-Math.PI/2;visitorShadow.scale.set(1.15,.85,1);visitorShadow.position.y=.165;root.add(visitorShadow);
 const update=(camera,pos,firstPerson=false)=>{west.visible=firstPerson||camera.position.x>=-1;east.visible=firstPerson||camera.position.x<-1;north.visible=firstPerson||camera.position.z>=-1;south.visible=firstPerson||camera.position.z<-1;ceiling.visible=firstPerson;if(pos)visitorShadow.position.set(pos[0],.165,pos[1]);visitorShadow.visible=!!pos&&!firstPerson;};
 return {scene,root,update,dispose(){scene.traverse(o=>{if(o.isMesh){o.geometry?.dispose();o.material?.dispose();}});plaqueTex.dispose();shadowMap.dispose();}};
}
