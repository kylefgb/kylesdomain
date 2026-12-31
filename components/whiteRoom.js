// A separate, local-only room. Uses the office's existing WebGL renderer and
// avatar, never a second WebGL context or an employee's navigation coordinates.
import * as THREE from 'three';
import {WHITE_ROOM} from './team';
import {TREE_NOTES} from './treeNotes';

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
 // Each individually numbered paper tag is suspended from an actual branch.
 const notes=[],noteTextures=[],twine=material(0xb19a6a);
 TREE_NOTES.forEach((note,i)=>{
   const j=note.branch,a=j*2.399,r=1.25+(j%2)*.25,tip=[Math.cos(a)*r,3.15+(j%3)*.38,Math.sin(a)*r];
   const y=1.92+(i%2)*.30,xx=tip[0]*1.15,zz=tip[2]*1.15;
   pipe(tip,[xx,y+.46,zz],.012,.012,twine);
   const canvas=document.createElement('canvas');canvas.width=192;canvas.height=256;const c=canvas.getContext('2d');
   c.fillStyle=note.color;c.fillRect(0,0,192,256);c.strokeStyle='#a99577';c.lineWidth=5;c.strokeRect(3,3,186,250);
   c.fillStyle='#786c4c';c.beginPath();c.arc(96,16,5,0,Math.PI*2);c.fill();
   c.textAlign='center';c.font='bold 62px Georgia, serif';c.fillText(String(i+1),96,89);
   c.strokeStyle='#8b866f';c.lineWidth=3;for(let l=0;l<4;l++){c.beginPath();c.moveTo(27,127+l*24);c.lineTo(l===3?120:165,127+l*24);c.stroke();}
   const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;noteTextures.push(tex);
   const paper=new THREE.Mesh(new THREE.PlaneGeometry(.69,.92),new THREE.MeshBasicMaterial({map:tex,toneMapped:false}));
   paper.position.set(xx,y,zz);paper.rotation.y=Math.atan2(xx,zz);paper.rotation.z=(i%2?-1:1)*.09;paper.userData.treeNote=note.id;paper.name='Tree note: '+note.title;tree.add(paper);notes.push(paper);
   // Identical printing on the back prevents mirrored writing as visitors walk around.
   const back=paper.clone();back.rotateY(Math.PI);tree.add(back);notes.push(back);
 });
 const soil=new THREE.Mesh(new THREE.CylinderGeometry(.87,.93,.08,32),material(0xd4d7cb));soil.position.y=.20;root.add(soil);
 // Lightweight, baked soft contact shadows; no extra shadow-map or reflection pass.
 const cn=document.createElement('canvas');cn.width=64;cn.height=64;const cx=cn.getContext('2d'),grad=cx.createRadialGradient(32,32,3,32,32,31);grad.addColorStop(0,'rgba(65,78,65,.30)');grad.addColorStop(.45,'rgba(66,80,66,.20)');grad.addColorStop(1,'rgba(65,78,65,0)');cx.fillStyle=grad;cx.fillRect(0,0,64,64);
 const shadowMap=new THREE.CanvasTexture(cn),shadowGeo=new THREE.PlaneGeometry(1,1);
 const contact=new THREE.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false,toneMapped:false});
 const treeShadow=new THREE.Mesh(shadowGeo,contact);treeShadow.rotation.x=-Math.PI/2;treeShadow.scale.set(5.6,4.8,1);treeShadow.position.set(.25,.164,.1);root.add(treeShadow);
 const visitorShadow=new THREE.Mesh(shadowGeo,contact);visitorShadow.rotation.x=-Math.PI/2;visitorShadow.scale.set(1.15,.85,1);visitorShadow.position.y=.165;root.add(visitorShadow);
 // A visitor-only birthday set. Static meshes keep the celebration lightweight.
 const party=group();party.name='Birthday celebration';party.visible=false;
 const colors=[0xf7c34f,0xf18ba9,0x9fcddd,0xb7a5e6,0x96d3ad];
 const balloonGeo=new THREE.SphereGeometry(1,18,12);
 const tubeGeo=new THREE.CylinderGeometry(.012,.012,1,6);
 for(const [cx,cz] of [[-x+1.6,-z+1.6],[x-1.6,-z+1.6],[x-1.6,z-1.6],[-x+1.6,z-1.6]]){
   for(let i=0;i<4;i++){const bx=cx+Math.cos(i*1.57)*.45,bz=cz+Math.sin(i*1.57)*.45,by=3.1+(i%3)*.42;
    const balloon=new THREE.Mesh(balloonGeo,material(colors[i]));balloon.position.set(bx,by,bz);balloon.scale.set(.39,.52,.39);party.add(balloon);
    const ribbon=new THREE.Mesh(tubeGeo,material(0xb48b72));ribbon.position.set(bx,(by-.5+.38)/2,bz);ribbon.scale.y=by-.88;party.add(ribbon);
   }
 }
 // A towering three-tier birthday cake, positioned beside the tree without hiding its notes.
 const cake=new THREE.Group();cake.position.set(4.3,.16,-3.7);cake.scale.setScalar(3.35);cake.name='Grand birthday cake';party.add(cake);
 const round=(radius,height,yy,c)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,height,32),material(c));m.position.y=yy;cake.add(m);};
 round(.56,.09,.045,0xf1ce8d);round(.47,.32,.24,0xf3a8b9);round(.47,.055,.43,0xfff9e9);round(.32,.21,.565,0xe8d6fb);round(.32,.055,.696,0xfff9e9);round(.215,.18,.81,0xd8b4f2);round(.215,.045,.924,0xfff9e9);
 for(let i=0;i<24;i++){const a=i*Math.PI/12;const pearl=new THREE.Mesh(balloonGeo,material(0xffefc1));pearl.scale.setScalar(.031);pearl.position.set(.47*Math.cos(a),.40,.47*Math.sin(a));cake.add(pearl);}
 for(let i=0;i<6;i++){const a=i*2*Math.PI/6,xx=Math.cos(a)*.14,zz=Math.sin(a)*.14;
   box(cake,.028,.17,.028,xx,1.03,zz,colors[i%colors.length]);const flame=new THREE.Mesh(balloonGeo,new THREE.MeshBasicMaterial({color:0xffb433}));flame.scale.set(.026,.06,.026);flame.position.set(xx,1.16,zz);cake.add(flame);
 }
 // Bunting is high on each wall and leaves the doorway and notes unobstructed.
 const flagGeo=new THREE.BufferGeometry();flagGeo.setAttribute('position',new THREE.Float32BufferAttribute([-.25,0,0,.25,0,0,0,-.43,0],3));flagGeo.computeVertexNormals();
 const flagMaterials=colors.map(c=>new THREE.MeshBasicMaterial({color:c,side:THREE.DoubleSide}));
 const bannerCanvas=document.createElement('canvas');bannerCanvas.width=1024;bannerCanvas.height=256;const bctx=bannerCanvas.getContext('2d');bctx.fillStyle='#fff2e4';bctx.fillRect(0,0,1024,256);bctx.strokeStyle='#e6b86f';bctx.lineWidth=10;bctx.strokeRect(10,10,1004,236);bctx.textAlign='center';bctx.fillStyle='#a45277';bctx.font='bold 100px Georgia';bctx.fillText('HAPPY BIRTHDAY!',512,161);
 const bannerTex=new THREE.CanvasTexture(bannerCanvas);bannerTex.colorSpace=THREE.SRGBColorSpace;
 const wallDecor=(wall,xx,zz,rotation)=>{const g=new THREE.Group();g.position.set(xx,4.9,zz);g.rotation.y=rotation;wall.add(g);
   const banner=new THREE.Mesh(new THREE.PlaneGeometry(6,1.5),new THREE.MeshBasicMaterial({map:bannerTex,toneMapped:false}));banner.position.y=-.98;g.add(banner);
   for(let i=0;i<15;i++){const flag=new THREE.Mesh(flagGeo,flagMaterials[i%colors.length]);flag.position.set((i-7)*.46,.43-.22*(1-((i-7)/7)**2),.015);g.add(flag);}return g;};
 const wallParties=[wallDecor(north,0,-z+.14,0),wallDecor(east,x-.14,0,-Math.PI/2),wallDecor(south,0,z-.14,Math.PI)];
 wallParties.forEach(g=>g.visible=false);
 let celebrating=false,finalShown=false;
 const setBirthday=(active,final=false)=>{final=!!active&&!!final;if(finalShown!==final){finalShown=final;bctx.clearRect(0,0,1024,256);bctx.fillStyle='#fff2e4';bctx.fillRect(0,0,1024,256);bctx.strokeStyle='#e6b86f';bctx.lineWidth=10;bctx.strokeRect(10,10,1004,236);bctx.fillStyle='#684298';bctx.font=final?'bold 82px Georgia':'bold 100px Georgia';if(final){bctx.fillText('Happy Birthday,',512,107);bctx.fillText('Nueva Anya!',512,201);}else bctx.fillText('HAPPY BIRTHDAY!',512,161);bannerTex.needsUpdate=true;}if(celebrating===active)return;celebrating=active;party.visible=active;wallParties.forEach(g=>g.visible=active);scene.background.set(active?0x7854ab:0xf7f8f7);material(0xffffff).color.set(active?0xe5d4ff:0xffffff);material(0xfdfefd).color.set(active?0xc5a7ee:0xfdfefd);material(0xe1e5e3).color.set(active?0xa187d1:0xe1e5e3);material(0xe6e9e7).color.set(active?0xa78ad5:0xe6e9e7);material(0xf1f4f2).color.set(active?0xd4bdf6:0xf1f4f2);env.color.set(active?0xf3eaff:0xffffff);sun.color.set(active?0xfff8ff:0xffffff);};
 const update=(camera,pos,firstPerson=false)=>{west.visible=firstPerson||camera.position.x>=-1;east.visible=firstPerson||camera.position.x<-1;north.visible=firstPerson||camera.position.z>=-1;south.visible=firstPerson||camera.position.z<-1;ceiling.visible=firstPerson;if(pos)visitorShadow.position.set(pos[0],.165,pos[1]);visitorShadow.visible=!!pos&&!firstPerson;};
 return {scene,root,notes,update,setBirthday,dispose(){scene.traverse(o=>{if(o.isMesh){o.geometry?.dispose();o.material?.dispose();}});plaqueTex.dispose();bannerTex.dispose();shadowMap.dispose();noteTextures.forEach(t=>t.dispose());}};
}
