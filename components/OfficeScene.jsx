'use client';
import {useRef,useEffect,useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {TEAM,STATUS,isBusy,isAvailable,breakMotion,socialVisit,horseVisit,horseRoam,horseVisitorHold,releaseHorseVisitor,MEETING_SPOTS,DESK_STYLES,DESK_POSITIONS,BREAK_SPOTS,HOME_SEATS,navigate,breakActivity,PARTITION_X,GLASS_SECTIONS,MEETING_TABLE,MEETING_CHAIRS,manilaClock,idleDeskMotion,teamMeeting,GAME_SEATS,TV_POSITION,TRASH_SPOT,agentBreak,isSofaSeat,monitorYaw,navigationPeers,NAP_SPOT,VISITOR_SPAWN,visitorTick,consumeVisitorHeld,deskMonitorPower,loungeVisit,markTVActivity,TABLE_DROP,COFFEE_TABLE_DROP,HORSE_CENTER,HORSE_PET_SPOT,HORSE_PET_TARGET} from './team';
import {createWhiteRoom} from './whiteRoom';
import {TREE_NOTES,BIRTHDAY_WISH} from './treeNotes';
import OfficeFallback from './OfficeFallback';
import {PAMASAHE_LOGO,LOGO_WIDTH,LOGO_HEIGHT} from './pamasaheLogo';
import {createCityPortal} from './cityPortal';
import {SCREEN_W,SCREEN_H,drawScreen,drawGameScreen,drawPortraitScreen,drawPoweredOff,drawTelevision} from './screenArt';
import {WALL_W,WALL_H,drawWallDashboard,drawTeamPortrait} from './wallDashboard';
import {SURFACE,makeOfficeSurfaceAtlas,addSurfaceAttribute,addSurfaceShader} from './officeSurfaces';

const C={cream:0xf5f4eb,wall:0xe6e9e5,wood:0xb1beb2,darkWood:0x7b8b88,green:0x355d4d,metal:0x35464a,light:0xf1f4ef,ink:0x233b33,glass:0x9ccbd3};
const DESKS=DESK_POSITIONS;
const ACTIVITIES=[
  {position:BREAK_SPOTS[0],rotation:0,kind:'lounge'},
  {position:[-8.7,-1.5],rotation:Math.PI/2,kind:'coffee'},
  {position:[-8.8,3.15],rotation:Math.PI/2,kind:'water'},
  {position:BREAK_SPOTS[3],rotation:-Math.PI/2,kind:'books'},
  {position:[4.45,4.90],rotation:-Math.PI/2,kind:'books'},
  {position:[9.1,-6.7],rotation:-Math.PI/2,kind:'plant'}
];
// A world-space baked light volume: each lamp's spatial contribution is
// calculated once, not ray-traced or evaluated as a scene light during play.
// Static illumination is accumulated once and the handful of switchable
// screen/cutaway contributions are added/subtracted from the same lightmap.
// Both moving characters and stationary geometry sample this map, so camera
// orbiting never needs to re-bake the room's lights.
function createOfficeLightField(sceneData){
  const nx=64,ny=20,nz=48,lo=new THREE.Vector3(-11.7,-.1,-8.6),hi=new THREE.Vector3(11.7,6.3,8.6);
  const cells=nx*ny*nz,data=new Uint8Array(cells*4),sum=new Float32Array(cells*3);
  const tex=new THREE.Data3DTexture(data,nx,ny,nz);
  tex.format=THREE.RGBAFormat;tex.type=THREE.UnsignedByteType;tex.minFilter=tex.magFilter=THREE.LinearFilter;tex.unpackAlignment=1;tex.needsUpdate=true;
  const enabled={value:0},lightMap={value:tex},min={value:lo},inv={value:new THREE.Vector3(1/(hi.x-lo.x),1/(hi.y-lo.y),1/(hi.z-lo.z))};
  const materials=new Set();sceneData.room.traverse(o=>{if(o.isMesh&&o.material?.isMeshLambertMaterial)materials.add(o.material);});
  for(const mat of materials){
    mat.onBeforeCompile=shader=>{
      if(mat.userData.officeAtlas)addSurfaceShader(shader,mat.userData.officeAtlas);
      Object.assign(shader.uniforms,{officeNight:enabled,officeLightField:lightMap,officeLightMin:min,officeLightInv:inv});
      shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vOfficePosition;').replace('#include <project_vertex>','#include <project_vertex>\nvOfficePosition = (modelMatrix * vec4(transformed,1.0)).xyz;');
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vOfficePosition;\nuniform float officeNight;\nuniform highp sampler3D officeLightField;\nuniform vec3 officeLightMin;\nuniform vec3 officeLightInv;')
      .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nif(officeNight > 0.5){vec3 uvw=clamp((vOfficePosition-officeLightMin)*officeLightInv,0.0,1.0);vec3 field=texture(officeLightField,uvw).rgb*3.0;reflectedLight.indirectDiffuse += diffuseColor.rgb * field'+(mat.userData.officeAtlas?' * (vSurface.z > 4.5 ? 0.28 : 1.0)':'')+';}');
    };
    mat.customProgramCacheKey=()=>mat.userData.officeAtlas?'office-baked-lightmap-textured-v4':'office-baked-lightmap-v3';mat.needsUpdate=true;
  }
  const started=performance.now(),p=new THREE.Vector3(),dx=(hi.x-lo.x)/nx,dy=(hi.y-lo.y)/ny,dz=(hi.z-lo.z)/nz;
  const range=(v,r,l,d,n)=>[Math.max(0,Math.ceil((v-r-l)/d-.5)),Math.min(n-1,Math.floor((v+r-l)/d-.5))];
  const visibleParent=l=>{for(let o=l.parent;o;o=o.parent)if(!o.visible)return false;return true;};
  const movable=new Set([sceneData.tvLight,...sceneData.people.map(a=>a.desk.monitorLight)]);
  const wallRoots=new Set([...sceneData.wallBack,...sceneData.wallLeft,sceneData.eastWall,sceneData.southWall]);
  const wallControlled=l=>{for(let o=l.parent;o;o=o.parent)if(wallRoots.has(o))return true;return false;};
  sceneData.room.updateMatrixWorld(true);
  let staticSources=0,switchableSources=0,bakedCells=0,compositions=0,composeMs=0;
  function add(source,delta){
    if(!delta)return;
    const [r,g,b]=source.color,indices=source.indices,weights=source.weights;
    for(let j=0;j<indices.length;j++){const o=indices[j],f=weights[j]*delta;sum[o]+=r*f;sum[o+1]+=g*f;sum[o+2]+=b*f;}
  }
  const channels=[];
  for(const {light:l,power} of sceneData.lights){
    l.getWorldPosition(p);
    const radius=l.distance,rr=radius*radius,indices=[],weights=[];
    const [x0,x1]=range(p.x,radius,lo.x,dx,nx),[y0,y1]=range(p.y,radius,lo.y,dy,ny),[z0,z1]=range(p.z,radius,lo.z,dz,nz);
    for(let z=z0;z<=z1;z++){const zz=lo.z+(z+.5)*dz-p.z;
      for(let y=y0;y<=y1;y++){const yy=lo.y+(y+.5)*dy-p.y;
        for(let x=x0;x<=x1;x++){const xx=lo.x+(x+.5)*dx-p.x,d2=xx*xx+yy*yy+zz*zz;if(d2>=rr)continue;
          const f=1-d2/rr;indices.push((z*ny*nx+y*nx+x)*3);weights.push(f*f/(1.65+d2)*.36*85);}
      }
    }
    const source={light:l,color:[l.color.r,l.color.g,l.color.b],indices:new Uint32Array(indices),weights:new Float32Array(weights),applied:0};
    bakedCells+=indices.length;
    if(movable.has(l)||wallControlled(l)){channels.push(source);switchableSources++;}
    else{add(source,power);staticSources++;}
  }
  const bakeMs=performance.now()-started;
  let dirty=true;
  return {stats:()=>({staticSources,switchableSources,bakedCells,bakeMs,compositions,composeMs}),update(dark){
    enabled.value=dark?1:0;if(!dark)return false;
    const ts=performance.now();let changed=dirty;
    for(const channel of channels){const value=visibleParent(channel.light)?channel.light.intensity:0;
      if(value===channel.applied)continue;add(channel,value-channel.applied);channel.applied=value;changed=true;}
    if(!changed)return false;
    for(let i=0,j=0;i<data.length;i+=4,j+=3){
      data[i]=Math.min(255,Math.max(0,Math.round(sum[j])));data[i+1]=Math.min(255,Math.max(0,Math.round(sum[j+1])));data[i+2]=Math.min(255,Math.max(0,Math.round(sum[j+2])));data[i+3]=255;
    }
    dirty=false;tex.needsUpdate=true;compositions++;composeMs=performance.now()-ts;return true;
  },dispose(){tex.dispose();}};
}
function buildOffice(scene){
  const mats=new Map(),geometryCache=new Map();
  const textured=(mesh,kind,strength=1)=>{mesh.userData.surface=kind;mesh.userData.surfaceStrength=strength;return mesh;};
  const mat=(color,emissive=0)=>{const key=color+':'+emissive;if(!mats.has(key))mats.set(key,new THREE.MeshLambertMaterial({color,emissive,emissiveIntensity:emissive?.22:0}));return mats.get(key);};
  const box=(parent,w,h,d,x,y,z,color,opts={})=>{
    const soft=opts.round!==false&&w>=.22&&h>=.22&&d>=.22&&Math.max(w,h,d)<=4.4;
    const radius=soft?Math.min(.075,w*.20,h*.22,d*.20):0,key=[w,h,d,radius].join(':');
    if(!geometryCache.has(key))geometryCache.set(key,soft?new RoundedBoxGeometry(w,h,d,1,radius):new THREE.BoxGeometry(w,h,d));
    const mesh=new THREE.Mesh(geometryCache.get(key),opts.material||mat(color,opts.emissive));
    mesh.position.set(x,y,z);mesh.castShadow=opts.shadow!==false;mesh.receiveShadow=opts.receive!==false;parent.add(mesh);return textured(mesh,opts.surface||SURFACE.smooth,opts.strength??1);
  };
  const cylinder=(parent,top,bottom,height,x,y,z,color,radial=12)=>{
    const key=["c",top,bottom,height,radial].join(":");if(!geometryCache.has(key))geometryCache.set(key,new THREE.CylinderGeometry(top,bottom,height,radial));const m=new THREE.Mesh(geometryCache.get(key),mat(color));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
  };
  const sphere=(parent,r,x,y,z,color,sx=1,sy=1,sz=1,segments=10)=>{
    const key=["s",r,segments].join(":");if(!geometryCache.has(key))geometryCache.set(key,new THREE.SphereGeometry(r,segments,6));const m=new THREE.Mesh(geometryCache.get(key),mat(color));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;parent.add(m);return m;
  };
  const group=(p,x=0,y=0,z=0)=>{const g=new THREE.Group();g.position.set(x,y,z);p.add(g);return g};
  const festive=[0xb82f3b,0x2d6b4d,0xe2b65b,0xece3c9];
  function bunting(parent,x,y,z,yaw,length){
    const g=group(parent,x,y,z);g.rotation.y=yaw;const n=Math.round(length/.65),step=length/n,sag=u=>-.17*Math.sin(Math.PI*u);
    for(let j=0;j<n;j++){const a=-length/2+j*step,b=a+step,ya=sag(j/n),yb=sag((j+1)/n);const cord=box(g,Math.hypot(step,yb-ya),.027,.035,(a+b)/2,(ya+yb)/2,0,0xb39560,{shadow:false});cord.rotation.z=Math.atan2(yb-ya,step);
      const cx=(a+b)/2,cy=(ya+yb)/2-.035;const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute([cx-.23,cy,.025,cx,cy-.30,.025,cx+.23,cy,.025],3));geo.setIndex([0,1,2]);geo.computeVertexNormals();const flag=new THREE.Mesh(geo,mat(festive[j%4]));flag.receiveShadow=true;g.add(flag);box(g,.33,.023,.02,cx,cy-.035,.04,0xe9c77b,{shadow:false});}
    return g;
  }
  function santa(parent,x,y,z,s=1,variant=0){
    const g=group(parent,x,y,z);g.scale.setScalar(s);g.rotation.y=(variant%3-1)*.18;const red=[0xbb3036,0xd34342,0x922c3e][variant%3],cream=0xfaf0dd;
    for(const dx of [-.09,.09]){box(g,.125,.095,.17,dx,.047,.025,0x303f3e);cylinder(g,.07,.08,.12,dx,.14,0,red,8);}
    sphere(g,.18,0,.30,0,red,1,1.23,.77,10);cylinder(g,.157,.163,.043,0,.27,0,0x3e3835,10);box(g,.075,.055,.02,0,.27,.137,0xe6b64d);sphere(g,.106,0,.49,.012,0xe0aa82);sphere(g,.108,0,.445,.087,cream,1,.91,.55);sphere(g,.046,0,.485,.106,0xe7ba96,1,.8,1);for(const dx of [-.039,.039])sphere(g,.012,dx,.526,.098,0x3f3d36);
    cylinder(g,.111,.112,.037,0,.568,0,cream,10);const hat=cylinder(g,.012,.107,.15,0,.655,0,red,10);hat.rotation.z=-.2;sphere(g,.042,.02,.73,0,cream);
    for(const dx of [-.15,.15]){const arm=sphere(g,.068,dx,.34,.015,red,.75,1.35,.85);arm.rotation.z=dx>0?.4:-.4;sphere(g,.043,dx*1.2,.274,.045,cream);}
    if(variant===1){box(g,.13,.13,.12,.21,.26,.067,0x3d7f58);box(g,.024,.135,.125,.21,.26,.07,0xe6ba62);box(g,.135,.024,.125,.21,.26,.07,0xe6ba62);}if(variant===2)sphere(g,.12,-.19,.25,-.04,0xc29054,.83,1.2,.75);
    return g;
  }
  function globe(parent,x,y,z,s=1,variant=0){
    const g=group(parent,x,y,z);g.scale.setScalar(s);cylinder(g,.16,.19,.10,0,.05,0,[0x9e4946,0x527564,0x91734d][variant%3],12);cylinder(g,.166,.166,.024,0,.109,0,0xe4be6b,12);cylinder(g,.145,.153,.04,0,.135,0,0xf6f5ed,12);
    if(variant%2===0){cylinder(g,.018,.023,.16,0,.24,0,0x987651,8);cylinder(g,0,.10,.15,0,.24,0,0x327657,10);cylinder(g,0,.067,.135,0,.32,0,0x4d9465,8);sphere(g,.019,0,.395,0,0xe5c25c);}else{sphere(g,.072,0,.214,0,0xf6f5e9);sphere(g,.055,0,.306,0,0xf6f5e9);cylinder(g,.04,.04,.045,0,.365,0,0x454d48,8);cylinder(g,.062,.062,.012,0,.343,0,0x454d48,8);sphere(g,.015,0,.31,.052,0xe39b50);}
    for(let j=0;j<8;j++){const a=j*2.399,r=.10+(j%2)*.02;sphere(g,.008,Math.cos(a)*r,.20+(j%3)*.05,Math.sin(a)*r,0xffffff);}
    const dome=new THREE.Mesh(new THREE.SphereGeometry(.17,12,8),new THREE.MeshBasicMaterial({color:0xbbe4ec,transparent:true,opacity:.24,depthWrite:false}));dome.position.y=.274;dome.castShadow=false;g.add(dome);sphere(g,.014,-.101,.365,.103,0xffffff,.55,2.5,.55);return g;
  }
  const room=group(scene),lights=[];
  function softLight(parent,color,x,y,z,power,range){const l=new THREE.Object3D();l.name='Baked light source';l.color=new THREE.Color(color);l.intensity=0;l.distance=range;l.position.set(x,y,z);parent.add(l);lights.push({light:l,power});return l;}
  function lampShade(color,emissive){return new THREE.MeshLambertMaterial({color,emissive,emissiveIntensity:0});}
  const shades=[];
  function accent(parent,x,y,z,w,power,range){
    const housing=box(parent,w,.12,.22,x,y,z,0x536461,{shadow:false});
    const bulb=box(parent,w*.82,.045,.10,x,y-.075,z+.025,0xffe1b0,{shadow:false});
    bulb.material=lampShade(0xf1d4a5,0xffca82);shades.push(bulb.material);
    if(power>0)softLight(parent,0xffd9a5,x,y-.18,z+.12,power,range);return housing;
  }
  box(room,22.8,.65,16.7,0,-.35,0,0x455d61);
  box(room,22.6,.12,16.5,0,.04,0,0x9eaea7,{surface:SURFACE.floor,strength:.07});
  // Modern floor tiles in two coordinated shades, separated by the glass partition.
  for(let row=0;row<11;row++)for(let col=0;col<15;col++){
    const x=-10.58+col*1.5,z=-7.5+row*1.5,west=x<PARTITION_X;
    box(room,1.48,.055,1.48,x,.135,z,west?[0x94a9a2,0x9eb1a9,0x9baeaa][(row+col)%3]:[0xbac9c3,0xb2c2bc,0xc0ccc6][(row+col)%3],{shadow:false,surface:SURFACE.floor,strength:.07});
  }
  // Matte floor: no fake window reflections or glossy floor overlays.
  // Architectural envelope, baseboards and caps.
  box(room,22.7,5.9,.28,0,3.02,-8.15,C.wall,{shadow:false,surface:SURFACE.stone,strength:.12});
  box(room,.28,5.9,16.35,-11.2,3.02,0,C.wall,{shadow:false,surface:SURFACE.stone,strength:.12});
  box(room,22.8,.15,.43,0,6.04,-8.12,0xf7f8f5);
  box(room,.43,.15,16.5,-11.2,6.04,0,0xf7f8f5);
  box(room,22.5,.28,.18,0,.29,-7.97,C.darkWood);
  box(room,.18,.28,16.3,-11.0,.29,0,C.darkWood);
  // Tall, luminous windows across the back, timber mullions and outdoor scene.
  box(room,14.7,3.25,.19,1.6,3.85,-7.93,C.darkWood);
  const cityPortal=createCityPortal();
  const sky=new THREE.Mesh(new THREE.PlaneGeometry(14.3,2.9),new THREE.MeshBasicMaterial({map:cityPortal.texture,toneMapped:false}));sky.position.set(1.6,3.85,-7.735);sky.name='Static city window aperture';room.add(sky);
  for(let j=0;j<6;j++)box(room,.17,3.1,.30,-5.55+j*2.87,3.85,-7.68,C.darkWood);
  box(room,14.65,.16,.36,1.6,4.06,-7.6,C.darkWood);
  box(room,14.65,.22,.53,1.6,2.19,-7.63,C.darkWood);
  for(let side of [-1,1]){let xx=1.6+side*7.25;for(let i=0;i<5;i++)box(room,.19,3.25,.13,xx-side*i*.16,3.85,-7.49,i%2?0xb9b69a:0xd8d2b6)}
  box(room,15.7,.12,.12,1.6,5.48,-7.55,0x555d4d);
  // Four-sided virtual room. Near walls hide; matching far walls appear at every orbit angle.
  // South and east are separate cutaway groups and never change navigation bounds.
  const southWall=group(room),eastWall=group(room);
  southWall.name='South exterior cutaway';eastWall.name='East exterior cutaway';
  box(southWall,22.7,5.9,.28,0,3.02,8.15,C.wall,{shadow:false,surface:SURFACE.stone,strength:.12});
  box(southWall,22.8,.15,.43,0,6.04,8.12,0xf7f8f5,{shadow:false});
  box(southWall,22.5,.28,.18,0,.29,7.97,C.darkWood,{shadow:false,surface:SURFACE.wood,strength:.38});
  // Two wall-mounted live dashboards replace the auxiliary windows.
  const wallDisplays=[];
  function wallDisplay(parent,kind,x,y,z,rotation,width,height){
    const frame=group(parent,x,y,z);frame.rotation.y=rotation;
    box(frame,width+.24,height+.24,.18,0,0,0,0x263b3e,{shadow:false});
    box(frame,width+.10,height+.10,.042,0,0,.104,0x101e21,{shadow:false});
    const canvas=document.createElement('canvas');canvas.width=WALL_W;canvas.height=WALL_H;drawWallDashboard(canvas,kind,[],'connecting');
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
    const screen=new THREE.Mesh(new THREE.PlaneGeometry(width,height),new THREE.MeshBasicMaterial({map:texture,toneMapped:false}));
    screen.position.z=.133;frame.add(screen);wallDisplays.push({canvas,texture,kind,parent,last:''});
    box(frame,.09,.04,.026,width/2-.13,-height/2-.059,.125,0x7bbd9d,{shadow:false});
    softLight(frame,0x9bd1d6,0,-.60,.42,7,4.8);
  }
  wallDisplay(southWall,'tasks',3.99,3.90,7.89,Math.PI,11.95,3.54);
  // Meeting side panel with original geometric art and wall molding.
  box(southWall,4.3,1.72,.08,-6.74,4.17,7.94,0x597579,{shadow:false});
  box(southWall,4.10,1.52,.055,-6.74,4.17,7.86,0xe9dbc5,{shadow:false});
  for(let j=0;j<6;j++){const h=.43+(j*7%4)*.25;box(southWall,.48,h,.04,-8.29+j*.61,3.48+h/2,7.81,[0x64898f,0x466b73,0xb78d74][j%3],{shadow:false});}
  const muralLamp=group(southWall,-6.74,5.19,7.64);muralLamp.rotation.y=Math.PI;accent(muralLamp,0,0,.06,2.7,3.4,3.0);
  // East cutaway wall: status overview display instead of a second window.
  box(eastWall,.28,5.9,16.35,11.2,3.02,0,C.wall,{shadow:false,surface:SURFACE.stone,strength:.12});
  box(eastWall,.43,.15,16.5,11.2,6.04,0,0xf7f8f5,{shadow:false});
  box(eastWall,.18,.28,16.3,10.99,.29,0,C.darkWood,{shadow:false,surface:SURFACE.wood,strength:.38});
  // Six original character portraits, individually framed rather than a backlit display.
  const portraitMaterials=[],portraitLights=[];
  const gallery=group(eastWall,10.96,3.85,-.2);gallery.rotation.y=-Math.PI/2;
  TEAM.forEach((person,i)=>{
    const frame=group(gallery,(i-2.5)*1.86,0,0);
    box(frame,1.70,2.62,.15,0,0,0,0x82705c,{shadow:false});
    box(frame,1.52,2.44,.05,0,0,.087,0xeaddc7,{shadow:false});
    const canvas=document.createElement('canvas');canvas.width=400;canvas.height=610;drawTeamPortrait(canvas,person,i);
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
    const picture=new THREE.Mesh(new THREE.PlaneGeometry(1.38,2.21),new THREE.MeshLambertMaterial({map:texture}));
    picture.position.z=.124;frame.add(picture);
    accent(frame,0,1.46,.30,1.07,0,0);
    // Broad warm gallery wash, with soft bounced fill across the whole portrait.
    portraitLights.push(softLight(frame,0xffe1c2,0,.15,1.65,7.5,3.15));
    picture.material.emissiveMap=texture;picture.material.emissive.setHex(0xffffff);picture.material.emissiveIntensity=0;portraitMaterials.push(picture.material);
  });
  southWall.visible=false;eastWall.visible=false;
  // White-framed glass divider with an unobstructed doorway.
  // All panes lie in the same plane. A single unlit tinted mask preserves the
  // clear view through the partition without PBR, reflections, back-face
  // overdraw or one draw call per pane. The existing frames define the glass.
  const glassMat=new THREE.MeshBasicMaterial({color:0xa6c6ca,transparent:true,opacity:.21,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true});
  const panes=[];
  for(const [z,len] of GLASS_SECTIONS){
    const panels=Math.ceil(len/1.55),pw=len/panels;
    for(let n=0;n<panels;n++){const zz=z-len/2+pw*(n+.5),pane=new THREE.PlaneGeometry(pw-.06,3.70);pane.rotateY(Math.PI/2);pane.translate(PARTITION_X,2.05,zz);panes.push(pane);}
    for(let n=0;n<=panels;n++)box(room,.14,3.94,.10,PARTITION_X,2.10,z-len/2+pw*n,0xf3f6f3,{shadow:false});
    box(room,.19,.13,len,PARTITION_X,.21,z,0xe6ece7);box(room,.19,.13,len,PARTITION_X,4.05,z,0xe6ece7);
  }
  const dividerGlass=new THREE.Mesh(mergeGeometries(panes),glassMat);dividerGlass.name='Single-pass matte glass partition';room.add(dividerGlass);for(const pane of panes)pane.dispose();
  // A neat glass doorway header; no collision plane across the passage.
  box(room,.19,.17,3.0,PARTITION_X,4.05,-.18,0xe6ece7);
  // Exposed painted brick feature wall.
  for(let row=0;row<11;row++)for(let col=0;col<9;col++){const xx=-10.9+col*.87+(row%2)*.43;if(xx>-3.45)continue;box(room,.83,.40,.045,xx,.48+row*.44,-7.979,[0xc4c9c3,0xd1d4cf,0xbcc5c2][(row+col)%3],{shadow:false});}
  // Compact wall air conditioners, facade vents.
  for(const xx of [-9.75,10.02]){box(room,1.62,.50,.42,xx,5.20,-7.65,0xf5f7f2);box(room,1.43,.10,.06,xx,5.02,-7.39,0x8c9b98);for(let k=0;k<7;k++)box(room,.13,.024,.06,xx-.60+k*.20,5.03,-7.34,0xdce5df);}
  // Left wall door; centered brass plaque.
  box(room,.15,3.7,2.25,-10.99,1.98,-5.55,0x566f70);
  box(room,.19,3.5,2.03,-10.85,1.92,-5.55,0xb7c5bd);
  box(room,.23,.10,2.42,-10.84,3.82,-5.55,0x6d8281);
  sphere(room,.10,-10.68,1.8,-4.76,0xd0ae63);
  // Wall feature label via a generated CanvasTexture (original lettering).
  function plaque(str,small,w,h,x,y,z,orient){
    const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=512;let ctx=canvas.getContext('2d');ctx.fillStyle='#e8eeeb';ctx.fillRect(0,0,1024,512);ctx.fillStyle='#355548';ctx.font='bold 103px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(str,512,205);ctx.font='bold 36px sans-serif';ctx.letterSpacing='8px';ctx.fillStyle='#65878b';ctx.fillText(small,512,320);const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex}));m.position.set(x,y,z);m.rotation.y=orient;room.add(m);}
  plaque('WHITE ROOM','VISITOR ONLY',1.57,.38,-10.68,3.98,-5.55,Math.PI/2);
  // A warm slatted feature wall, shallow mounted plaque and raised exact brand shapes.
  const brand=group(room,-10.99,4.66,-1.75);brand.rotation.y=Math.PI/2;brand.name='Pamasahe dimensional wall sign';
  box(brand,4.46,1.68,.06,0,0,.015,0x8c6549,{shadow:false,round:false});
  for(let j=0;j<23;j++)box(brand,.11,1.68,.045,-2.16+j*.196,0,.054,[0xb59069,0x9e7958,0xb18a66][j%3],{shadow:false,round:false});
  box(brand,4.20,1.11,.12,0,0,.107,0x9e8469,{shadow:true,round:false,surface:SURFACE.wood,strength:.85});
  box(brand,4.13,1.04,.05,0,0,.186,0xd4c0a5,{shadow:true,round:false,surface:SURFACE.wood,strength:.60});
  const logoScale=3.82/LOGO_WIDTH;
  for(const region of PAMASAHE_LOGO){
    const makeRing=(points,ShapeType)=>{const path=new ShapeType();points.forEach(([x,y],i)=>{const px=(x-LOGO_WIDTH/2)*logoScale,py=(LOGO_HEIGHT/2-y)*logoScale;i?path.lineTo(px,py):path.moveTo(px,py);});path.closePath();return path;};
    const shape=makeRing(region.rings[0],THREE.Shape);for(const hole of region.rings.slice(1))shape.holes.push(makeRing(hole,THREE.Path));
    const g=new THREE.ExtrudeGeometry(shape,{depth:.067,bevelEnabled:true,bevelSize:.008,bevelThickness:.008,bevelSegments:1,curveSegments:1,steps:1});
    const color=Number.parseInt(region.color.slice(1),16),m=new THREE.Mesh(g,mat(color));m.position.z=.224;m.castShadow=true;m.receiveShadow=true;brand.add(m);
  }
  accent(brand,0,.84,.16,2.9,3.8,2.9);
  plaque('MEETING ROOM','COLLABORATION',3.9,1.45,-10.98,4.7,5.05,Math.PI/2);
  // Clock face and hands.
  const clock=group(room,-10.98,4.63,-5.5);clock.rotation.z=-Math.PI/2;
  cylinder(clock,.60,.60,.13,0,0,0,0x684f35,18);
  cylinder(clock,.52,.52,.15,0,.04,0,0xe7e0c4,18);
  for(let j=0;j<12;j++){const a=j*Math.PI/6;const tick=box(clock,.04,.05,.1,Math.cos(a)*.43,.13,Math.sin(a)*.43,0x4f5b4b);tick.rotation.y=-a+Math.PI/2}
  const hourHand=group(clock,0,.14,0),minuteHand=group(clock,0,.16,0),secondHand=group(clock,0,.18,0);
  box(hourHand,.28,.035,.055,-.13,0,0,0x365451);box(minuteHand,.42,.028,.037,-.20,0,0,0x365451);box(secondHand,.47,.020,.018,-.21,0,0,0xce785f);
  cylinder(clock,.045,.045,.035,0,.20,0,0x52716a,12);
  // Warm art prints in shallow wooden frames.
  // Original framed abstract cityscape, warm sun over teal skyline.
  function art(x,y,z,orient){const a=group(room,x,y,z);a.rotation.y=orient;box(a,1.72,1.30,.13,0,0,0,0x42585a);box(a,1.52,1.1,.025,0,0,.086,0xe9dac0);
    sphere(a,.22,.39,.23,.11,0xe9a776,1,1,.06);
    for(let j=0;j<7;j++){const h=.35+((j*7)%5)*.12;box(a,.18,h,.027,-.59+j*.19,-.48+h/2,.12,[0x608c98,0x385c68,0x779e9b][j%3]);for(let k=0;k<3;k++)if(.07+k*.105<h)box(a,.042,.040,.016,-.59+j*.19,-.43+k*.105,.14,0xf4ddaa,{shadow:false});}
    box(a,1.48,.11,.028,0,-.49,.14,0x5c9398);
    accent(a,0,.68,.36,1.08,2.4,2.3);
  }
  art(-9.55,4.15,-7.95,0);
  function plant(x,z,size=1,kind=0){
    const p=group(room,x,.14,z);p.scale.setScalar(size);
    const pots=[0xa56f4d,0xd1c6a7,0x778e82,0xc38b6b];cylinder(p,.31,.22,.55,0,.275,0,pots[kind],18);cylinder(p,.29,.29,.045,0,.57,0,0x4b4a2d);
    for(let j=0;j<(kind===1?8:6);j++){
      const a=j*2.399,ht=kind===1?1.05+(j%3)*.22:kind===2?.43+(j%3)*.18:.78+(j%3)*.27;
      const g=group(p,0,.57,0);g.rotation.y=a;
      if(kind===1){const leaf=sphere(g,.14,.15,ht*.50,.07,j%2?0x6f9469:0x93a777,.63,ht*4.3,.36);leaf.rotation.z=(j%2?.18:-.20);}
      else if(kind===2){const leaf=sphere(g,.20,0,.30,.15,j%2?0x8caf86:0x659780,.8,1.6,.58);leaf.rotation.x=.62;}
      else{const stem=cylinder(g,.025,.036,ht,0,ht/2,.06,0x597c4a,7);stem.rotation.x=.22;const leaf=sphere(g,.23,0,ht*.82,.23,j%2?0x5d824f:0x7b9a60,kind===3?.85:1.25,kind===3?1.85:1.3,.44);leaf.rotation.x=.65;sphere(g,.14,.04,ht*.50,.25,0x426d54,.75,1.3,.55).rotation.z=.7;}
    }
    return p;
  }
  const plants=[plant(-10,-6.9,1.1,0),null,plant(-10,6.75,.8,2),plant(10.18,-6.7,.75,3)];
  // Bookshelf / built-in storage.
  const shelf=group(room,-7.1,0,-7.15);shelf.rotation.y=0;
  box(shelf,2.8,3.6,.25,0,1.95,-.27,0x526565);
  for(let side of [-1,1])box(shelf,.17,3.75,1.0,side*1.35,1.97,.05,0xf2f4ef);
  const bookColors=[0x426c66,0xbd8849,0x8b4f57,0x48658b,0xb6a66d,0x6c495c,0x557451,0xa16848,0x33485f];
  for(let j=0;j<4;j++){
    const yy=.35+j*1.0;box(shelf,2.85,.16,1.05,0,yy,.10,0xe3e9e4);
    let x=-1.18;
    for(let k=0;k<8;k++){
      const w=.17+((j*5+k*3)%4)*.035,h=.51+((j*2+k*5)%5)*.071,depth=.43+((k+j)%3)*.06,col=bookColors[(k+j*3)%bookColors.length],z=.10;
      const book=group(shelf,x+w/2,yy+.08+h/2,z);
      box(book,w,h,depth,0,0,0,col,{round:false});
      box(book,w-.045,h-.048,depth-.045,0,0,-.009,0xe7d9b8,{round:false});
      box(book,w,h,.042,0,0,depth/2-.002,col,{round:false});
      for(const band of [-.34,.30])box(book,w*.79,.019,.009,0,h*band,depth/2+.024,0xe8c985,{round:false,shadow:false});
      box(book,w*.62,.085,.012,0,-h*.13,depth/2+.026,0xd9c8a0,{round:false,shadow:false});
      box(book,.024,h,.018,-w/2+.018,0,depth/2+.017,col,{round:false,shadow:false});
      x+=w+.045+(k===3?.07:0);
    }
  }
  box(shelf,2.9,.20,1.13,0,3.87,.09,0x526565);
  accent(shelf,0,3.71,.47,2.35,4.2,3.1);accent(shelf,0,1.18,.47,2.15,2.2,2.1);
  cylinder(shelf,.18,.18,.28,-.63,4.11,.10,0xcbbd8c);
  box(shelf,.47,.12,.39,.33,4.03,.1,0x6d8670);
  const christmasTree=group(room,-4.38,.16,-7.0);christmasTree.name='Christmas tree';
  const treeLightPositions=[],treeLightColors=[],treeLightPhase=[];const treeLightPalette=[0xffd274,0xff595b,0x65f0ca,0x88bfff,0xffebbd];
  cylinder(christmasTree,.68,.74,.28,0,.14,0,0x9d393d,16);cylinder(christmasTree,.15,.23,.69,0,.40,0,0x74523e,10);
  for(let j=0;j<5;j++){const radius=.79-j*.125,height=1.16-j*.09,base=.49+j*.61;const cone=cylinder(christmasTree,.07,radius,height,0,base+height/2,0,[0x235e49,0x2e7352,0x28664d,0x3b8058,0x468a62][j],16);cone.rotation.y=j*.31;
    for(let k=0;k<9-j;k++){const a=k*2*Math.PI/(9-j)+j*.57,r=radius*.78,oy=base+.24+(k%2)*.12;sphere(christmasTree,.069,Math.cos(a)*r,oy,Math.sin(a)*r,festive[(k+j)%4],1,1,1,8);sphere(christmasTree,.035,Math.cos(a+.25)*radius*.68,base+.38,Math.sin(a+.25)*radius*.68,0xffd98b,1,1,1,8);}
    for(let k=0;k<12;k++){const a=k*Math.PI/6+j*.21,r=radius*.94,yy=base+.14+(k%2)*.055,light=treeLightPalette[(k+j*2)%treeLightPalette.length];sphere(christmasTree,.037,Math.cos(a)*r,yy,Math.sin(a)*r,light,1,1,1,7);
      treeLightPositions.push(Math.cos(a)*r,yy,Math.sin(a)*r);new THREE.Color(light).toArray(treeLightColors,treeLightColors.length);treeLightPhase.push((k*2.4+j*.71)%6.28);}

  }
  const starShape=new THREE.Shape();for(let j=0;j<10;j++){const a=Math.PI/2+j*Math.PI/5,r=j%2?.13:.32;const x=Math.cos(a)*r,y=Math.sin(a)*r;j?starShape.lineTo(x,y):starShape.moveTo(x,y);}starShape.closePath();const star=new THREE.Mesh(new THREE.ExtrudeGeometry(starShape,{depth:.08,bevelEnabled:false}),mat(0xe7be56));star.position.set(0,4.02,-.04);star.castShadow=true;christmasTree.add(star);
  for(const [xx,zz,w,h,c] of [[-.43,.42,.37,.29,0xd54140],[.39,.48,.36,.49,0xe7c56c],[.34,-.38,.32,.25,0x4e7e6a]]){box(christmasTree,w,h,w,xx,h/2,zz,c);box(christmasTree,.065,h+.012,w+.012,xx,h/2,zz,0xece0ac);box(christmasTree,w+.012,h+.012,.06,xx,h/2,zz,0xece0ac);box(christmasTree,.17,.06,.10,xx,h+.04,zz,0xece0ac);}
  // Entire string of animated bulbs draws once, including in daytime. The
  // bright cores and gentle halo are independent of the room's lighting mode.
  treeLightPositions.push(0,4.15,.07);new THREE.Color(0xffe396).toArray(treeLightColors,treeLightColors.length);treeLightPhase.push(0);
  const treeLightGeo=new THREE.BufferGeometry();treeLightGeo.setAttribute('position',new THREE.Float32BufferAttribute(treeLightPositions,3));treeLightGeo.setAttribute('bulbColor',new THREE.Float32BufferAttribute(treeLightColors,3));treeLightGeo.setAttribute('phase',new THREE.Float32BufferAttribute(treeLightPhase,1));
  const treeLightMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:true,toneMapped:false,uniforms:{elapsed:{value:0},pointSize:{value:7}},
    vertexShader:`attribute vec3 bulbColor; attribute float phase; varying vec3 color; varying float pulse; uniform float elapsed; uniform float pointSize;
      void main(){color=bulbColor;pulse=.82+.18*sin(elapsed*2.1+phase);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);gl_PointSize=pointSize*(.9+.2*pulse);}`,
    fragmentShader:`varying vec3 color; varying float pulse; void main(){float d=length(gl_PointCoord-vec2(.5));if(d>.5)discard;float core=1.0-smoothstep(.14,.24,d);float halo=(1.0-smoothstep(.16,.50,d))*.40;vec3 c=mix(color,vec3(1.0,.97,.86),core*.60);gl_FragColor=vec4(c,(core*.96+halo*(1.0-core))*pulse);
      #include <colorspace_fragment>
      }`});
  const treeGlow=new THREE.Points(treeLightGeo,treeLightMat);treeGlow.name='Day and night twinkling Christmas lights';christmasTree.add(treeGlow);
  softLight(christmasTree,0xffce80,0,2.1,.30,3.2,3.4);
  bunting(room,1.55,5.86,-7.78,0,13.2);bunting(room,-10.78,5.86,2.30,Math.PI/2,9.8);
  bunting(southWall,-6.5,5.88,7.77,Math.PI,6.8);bunting(eastWall,10.79,5.88,0,-Math.PI/2,13.6);
  const wallStrings=[];
  function holidayString(parent,x,y,z,yaw,length){
    const g=group(parent,x,y,z);g.rotation.y=yaw;g.name='Hanging Christmas lights';
    const pos=[],colors=[],phase=[],n=Math.ceil(length/.55),step=length/n,arc=u=>-.20*Math.sin(Math.PI*u*3)**2;
    for(let j=0;j<n;j++){
      const a=-length/2+j*step,b=a+step,ya=arc(j/n),yb=arc((j+1)/n),cx=(a+b)/2,cy=(ya+yb)/2;
      const cord=box(g,Math.hypot(step,yb-ya),.027,.027,cx,cy,0,0x375c4b,{shadow:false});cord.rotation.z=Math.atan2(yb-ya,step);
      box(g,.034,.09,.035,cx,cy-.05,.018,0x365347,{shadow:false});
      const color=treeLightPalette[j%treeLightPalette.length],yy=cy-.13;
      sphere(g,.059,cx,yy,.027,color,.70,1.2,.70,8).castShadow=false;
      pos.push(cx,yy,.066);new THREE.Color(color).toArray(colors,colors.length);phase.push((j*.83+yaw)%6.28);
    }
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('bulbColor',new THREE.Float32BufferAttribute(colors,3));geo.setAttribute('phase',new THREE.Float32BufferAttribute(phase,1));
    const glow=new THREE.Points(geo,treeLightMat);glow.name='Wall fairy-light glow';g.add(glow);wallStrings.push(glow);return g;
  }
  holidayString(room,1.55,5.43,-7.48,0,13.6);
  holidayString(room,-10.70,5.55,2.30,Math.PI/2,10.7);
  holidayString(southWall,-6.50,5.49,7.62,Math.PI,7.4);
  holidayString(eastWall,10.70,5.51,0,-Math.PI/2,14.4);
  // Flat, hand-cut paper decorations between the glass mullions.
  const paper=group(room,1.55,3.9,-7.40);paper.name='Christmas paper window cutouts';
  function paperBar(parent,x,y,length,width,a,color){const m=box(parent,width,length,.014,x,y,0,color,{shadow:false,round:false});m.rotation.z=a;return m;}
  function snowflake(x,y,r,angle=0){const g=group(paper,x-1.55,y-3.9,0);g.rotation.z=angle;const c=0xf8f5e9;for(let j=0;j<6;j++){const a=j*Math.PI/3,ray=group(g);ray.rotation.z=a;paperBar(ray,0,r*.5,r,.032,0,c);for(const s of [-1,1]){paperBar(ray,s*r*.13,r*.56,r*.35,.026,-s*.76,c);paperBar(ray,s*r*.095,r*.79,r*.23,.024,-s*.76,c);}}box(g,.09,.09,.016,0,0,.002,c,{shadow:false});}
  function paperStar(x,y,r,color){const shape=new THREE.Shape();for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,d=r*(i%2?.40:1),xx=Math.cos(a)*d,yy=Math.sin(a)*d;i?shape.lineTo(xx,yy):shape.moveTo(xx,yy);}shape.closePath();const mesh=new THREE.Mesh(new THREE.ShapeGeometry(shape),mat(color));mesh.position.set(x-1.55,y-3.9,.005);mesh.castShadow=false;mesh.receiveShadow=false;paper.add(mesh);}
  function paperTree(x,y,s){const g=group(paper,x-1.55,y-3.9,0);g.scale.setScalar(s);box(g,.10,.12,.015,0,-.25,0,0xa77b56,{shadow:false});for(let j=0;j<3;j++){const w=.31-j*.07,b=-.18+j*.17;const shape=new THREE.Shape();shape.moveTo(-w,b);shape.lineTo(w,b);shape.lineTo(0,b+.38);shape.closePath();const m=new THREE.Mesh(new THREE.ShapeGeometry(shape),mat([0x4e896c,0x74a186,0x88b49a][j]));m.position.z=.003+j*.002;m.castShadow=false;g.add(m);}for(let j=0;j<4;j++){const a=box(g,.058,.058,.016,(j%2?1:-1)*(.13-j*.018),-.09+j*.095,.016,festive[j],{shadow:false});a.rotation.z=.5;}}
  snowflake(-4.17,4.68,.30,.15);snowflake(-1.37,3.24,.37,.27);snowflake(1.66,4.63,.42,-.1);snowflake(4.43,3.18,.30,.32);snowflake(7.43,4.69,.33,.12);
  paperStar(-3.66,3.23,.17,0xeccc79);paperStar(.95,3.37,.155,0xf3dca0);paperStar(5.12,4.62,.18,0xeccc79);paperStar(7.06,3.24,.14,0xf8f4e7);
  paperTree(-.71,4.73,.65);paperTree(3.83,4.7,.60);paperTree(6.95,2.89,.59);


  // A standing chestnut horse, away from the entrance door. Four articulated
  // leg silhouettes and a long neck/mane read clearly from the isometric camera.
  const horse=group(room,HORSE_CENTER[0],.16,HORSE_CENTER[1]);horse.name='Standing chestnut horse';
  const coat=0x9c603d,mane=0x4f3429,hoof=0x392f2b,blaze=0xead8ba;
  sphere(horse,.39,-.12,.88,0,coat,1.43,.75,.77,16);
  sphere(horse,.32,-.48,.87,.015,0xaa6f48,.90,.95,.94,14);
  sphere(horse,.29,.28,.89,0,coat,1.02,1.03,.95,14);
  const horseLegs=[];
  for(const side of [-1,1])for(const front of [-1,1]){
    const xx=front===1?.31:-.47,zz=side*.20,hind=front===-1,leg=group(horse,xx,.69,zz);
    sphere(leg,.115,0,-.07,0,coat,.80,1.55,.85,10);
    const upper=cylinder(leg,.084,.066,.36,hind?-.035:0,-.26,0,coat,9);upper.rotation.z=hind?.12:-.04;
    const lower=cylinder(leg,.061,.053,.28,hind?.01:0,-.50,0,front===1&&side===1?blaze:0x875333,9);lower.rotation.z=hind?-.06:.025;
    box(leg,.15,.11,.17,hind?.01:0,-.625,0,hoof);horseLegs.push({leg,side,front});
  }
  const tail=sphere(horse,.125,-.70,.77,.035,mane,.63,1.65,.75,12);tail.rotation.z=-.34;
  sphere(horse,.12,-.80,.49,.06,mane,.72,1.25,.70,10);sphere(horse,.085,-.86,.28,.08,mane,.72,1.22,.7,10);
  const neck=sphere(horse,.25,.39,1.13,0,coat,.94,1.51,.78,14);neck.rotation.z=-.38;
  for(let j=0;j<5;j++)sphere(horse,.095,.28+j*.065,1.34+j*.077,-.11,mane,.78,1.18,.78,10);
  const horseHead=group(horse,.57,1.36,0);horseHead.rotation.z=-.12;
  sphere(horseHead,.205,.03,.075,0,coat,.91,1.02,.77,14);
  const muzzle=sphere(horseHead,.155,.19,-.055,0,0xb27851,1.08,.87,.91,14);muzzle.rotation.z=-.5;
  sphere(horseHead,.118,.252,-.10,0,blaze,.98,.80,.91,12);
  sphere(horseHead,.076,.127,.115,0,blaze,.69,1.18,.40,10);
  for(const side of [-1,1]){
    sphere(horseHead,.036,.015,.125,side*.151,0x34271d,1,1.1,.53,10);sphere(horseHead,.011,.006,.137,side*.165,0xffead7,1,1,.38,8);
    sphere(horseHead,.020,.268,-.092,side*.095,0x4a352d,1,.70,.52,8);
    const ear=sphere(horseHead,.055,-.035,.275,side*.102,coat,.63,1.65,.50,9);ear.rotation.z=.15;
    sphere(horseHead,.028,-.03,.283,side*.12,0x764b37,.58,1.3,.32,8);
  }
  for(let j=0;j<3;j++)sphere(horseHead,.066,-.07+j*.046,.23,-.02,mane,.92,.66,1,8);
  // The horse looks toward a petting hand, then returns to a relaxed standing pose.
  // Pedal bin near entrance and coffee station; lid opens for clicks or cleanup.
  const trash=group(room,-10.28,.15,-3.70);trash.rotation.y=Math.PI/2;
  cylinder(trash,.29,.25,.79,0,.40,0,0x526c67,18);
  cylinder(trash,.30,.30,.064,0,.79,0,0x263f3e,18);
  box(trash,.17,.055,.20,0,.06,.27,0xa8bdb2);
  const trashLid=group(trash,0,.84,-.25);cylinder(trashLid,.32,.32,.065,0,.02,.25,0xa6b9ae,18);
  trash.traverse(o=>{if(o.isMesh)o.userData.trash=true;});
  // Coffee bar and machine, with a stack of cups.
  const coffee=group(room,-10.23,0,-1.65);coffee.rotation.y=Math.PI/2;
  box(coffee,2.3,1.35,.9,0,.80,0,0x876c48,{surface:SURFACE.wood});
  box(coffee,2.46,.17,1.04,0,1.54,0,0xcba16b,{surface:SURFACE.wood,strength:1.15});
  box(coffee,2.05,.72,.04,0,.92,.48,0xb18d60,{surface:SURFACE.wood});
  for(let j of [-.51,.51])box(coffee,.38,.06,.07,j,1.1,.53,0x453f31);
  box(coffee,.68,.77,.62,-.5,2.01,0,C.metal);box(coffee,.58,.20,.69,-.5,2.31,.02,0x354741);box(coffee,.45,.39,.04,-.5,1.89,.34,0x232e29);
  for(let j=0;j<3;j++)cylinder(coffee,.12,.08,.17,.25+j*.26,1.72,.08,0xf2ead5);
  cylinder(coffee,.14,.13,.33,.88,1.80,-.15,0x637b66);
  // Espresso head, drip tray, buttons and animated steaming cup.
  box(coffee,.54,.055,.42,-.50,1.64,.32,0x9aa9a1);box(coffee,.13,.10,.17,-.50,1.91,.42,0xc0c9c3);
  for(let j=0;j<3;j++)sphere(coffee,.045,-.69+j*.18,2.24,.40,[0x7a9e84,0xe3b978,0xd4d8cb][j]);
  const coffeeCup=cylinder(coffee,.10,.075,.15,-.50,1.74,.42,0xf6eedf);
  const steam=group(coffee,-.50,1.85,.42);steam.visible=false;
  const steamMat=new THREE.MeshBasicMaterial({color:0xf5eee3,transparent:true,opacity:.24,depthWrite:false});
  for(let j=0;j<3;j++){const puff=new THREE.Mesh(new THREE.SphereGeometry(.065,8,6),steamMat.clone());puff.position.set((j-1)*.04,j*.10,0);steam.add(puff);}
  // Compact kitchenette: cabinet, stone worktop, microwave, sink, fruit and fridge.
  const kitchen=group(room,-10.3,0,.77);kitchen.rotation.y=Math.PI/2;
  box(kitchen,1.94,1.35,1.10,0,.8,0,0x9ba98c);
  box(kitchen,1.96,.16,1.15,0,1.54,0,0xeaddc3,{surface:SURFACE.stone,strength:.65});
  for(const xx of [-.46,.46]){box(kitchen,.87,.96,.06,xx,.81,.57,0xb7c2a5);box(kitchen,.25,.055,.075,xx,1.16,.63,0x647764);}
  // Diffuse brushed-metal finish and an inset tinted door; fixed highlight strip.
  const steel=mat(0x969fa0),glass=mat(0x17292e);
  box(kitchen,.84,.57,.67,-.47,1.91,-.12,0x9fa9a6,{material:steel});
  box(kitchen,.64,.43,.048,-.55,1.91,.235,0x39494b);
  box(kitchen,.53,.34,.026,-.57,1.91,.266,0x13272d,{material:glass});
  box(kitchen,.42,.024,.006,-.57,2.045,.282,0x688995,{shadow:false});
  box(kitchen,.035,.31,.043,-.285,1.91,.30,0xb9c3c1,{shadow:false});
  for(const yy of [1.78,2.04])box(kitchen,.05,.05,.07,-.285,yy,.30,0x71837f,{shadow:false});
  box(kitchen,.16,.44,.055,-.145,1.91,.24,0x546565);
  box(kitchen,.115,.085,.012,-.145,2.055,.276,0x193538,{shadow:false});
  for(let j=0;j<3;j++)box(kitchen,.024,.013,.008,-.179+j*.033,2.055,.285,0x93dcba,{shadow:false});
  for(let j=0;j<4;j++)box(kitchen,.088,.025,.012,-.145,1.99-j*.04,.277,0xaab5b1,{shadow:false,round:false});
  const dial=cylinder(kitchen,.045,.045,.04,-.145,1.80,.292,0xd2d9d6);dial.rotation.x=Math.PI/2;
  for(let j=0;j<6;j++)box(kitchen,.040,.009,.17,-.80+j*.052,2.201,-.17,0x647774,{shadow:false,round:false});
  box(kitchen,.73,.035,.57,.51,1.64,.03,0x849a94);box(kitchen,.61,.04,.43,.51,1.665,.03,0x536b65);
  box(kitchen,.07,.27,.07,.51,1.79,-.23,0xb6c5bd);box(kitchen,.07,.07,.28,.51,1.94,-.13,0xb6c5bd);
  cylinder(kitchen,.23,.15,.10,.48,1.72,.43,0xdcc8a2);
  for(let j=0;j<4;j++)sphere(kitchen,.10,.36+(j%2)*.14,1.83+(j%2)*.04,.35+Math.floor(j/2)*.13,[0xcb7862,0xe3b760,0x8eaa60,0xbc875f][j]);
  // Two wall plates and cantilever arms support the task light.
  for(const x of [-.48,.48]){box(kitchen,.16,.27,.10,x,2.75,-.70,0x596964,{shadow:false});box(kitchen,.09,.09,1.12,x,2.75,-.14,0x596964,{shadow:false});}
  accent(kitchen,0,2.75,.42,1.28,5.5,3.3);
  // Refrigerator with interior shelves, snacks and a hinged door.
  const fridge=group(room,-10.32,0,4.87);fridge.rotation.y=Math.PI/2;
  box(fridge,1.15,2.75,1.10,0,1.5,0,0xd9ddd0);
  box(fridge,.98,1.66,.034,0,1.08,.565,0x526561,{shadow:false});
  for(let j=0;j<3;j++){
    const y=.45+j*.48;box(fridge,.97,.055,.10,0,y,.59,0xe8eee6);
    for(let k=0;k<3;k++)box(fridge,.19,.16+(k%2)*.08,.08,-.31+k*.30,y+.12,.60,[0xe0a066,0x92b7a1,0xc9d4d4,0xc47e6a][(j+k)%4]);
  }
  const fridgeDoor=group(fridge,.55,0,.63);
  box(fridgeDoor,1.10,1.76,.085,-.55,1.08,0,0xe6ebdd);
  box(fridgeDoor,.06,.48,.09,-.94,1.42,.08,0x70847b);
  box(fridge,1.10,.77,.08,0,2.40,.57,0xe1e6d9);box(fridge,.06,.29,.08,.42,2.41,.66,0x70847b);
  fridge.traverse(o=>{if(o.isMesh)o.userData.fridge=true;});
  // Water dispenser: translucent blue jug, molded ridges, tap controls and recessed cup tray.
  const water=group(room,-10.12,0,3.12);water.rotation.y=Math.PI/2;
  box(water,.86,1.49,.82,0,.89,0,0xe9ece1);box(water,.88,.15,.84,0,1.66,0,0xd4e0d6);
  box(water,.55,.48,.075,0,1.13,.43,0x394e4b);
  box(water,.54,.075,.40,0,.88,.50,0x8da39a);
  for(let j=0;j<5;j++)box(water,.46,.012,.024,0,.924,.35+j*.07,0x526c66);
  for(let j=0;j<2;j++){const xx=j?.16:-.16;box(water,.14,.12,.15,xx,1.42,.48,j?0x5f99c0:0xca746b);box(water,.07,.15,.085,xx,1.29,.49,0xb7c9c2);}
  box(water,.55,.36,.07,0,.54,.44,0xd0d9cd);box(water,.25,.045,.07,0,.67,.49,0x82978a);
  const jugMat=new THREE.MeshLambertMaterial({color:0x82c5d9,transparent:true,opacity:.78,depthWrite:false});
  const jug=new THREE.Mesh(new THREE.CylinderGeometry(.28,.31,.65,24),jugMat);jug.position.set(0,2.13,0);water.add(jug);
  const shoulders=new THREE.Mesh(new THREE.SphereGeometry(.30,20,10),jugMat);shoulders.scale.set(1,.48,1);shoulders.position.set(0,2.46,0);water.add(shoulders);
  cylinder(water,.105,.12,.15,0,1.74,0,0x6d9eab);
  for(let j=0;j<3;j++){const band=new THREE.Mesh(new THREE.TorusGeometry(.297,.015,6,20),mat(0xa9dce6));band.rotation.x=Math.PI/2;band.position.set(0,1.93+j*.18,0);water.add(band);}
  cylinder(water,.10,.08,.14,.29,1.77,.24,0xf8f2e1);
  // Water stream is visible only while a teammate fills a cup.
  const waterFlow=group(water,-.16,1.22,.52);waterFlow.visible=false;
  const streamMat=new THREE.MeshBasicMaterial({color:0xb4e6f3,transparent:true,opacity:.68});
  const flow=new THREE.Mesh(new THREE.CylinderGeometry(.018,.025,.32,8),streamMat);flow.position.y=-.14;waterFlow.add(flow);
  // Lounge area: rug, sofa facing desk, round coffee table, pouf, lamp.
  box(room,7.7,.055,4.7,1.45,.18,5.20,0x849d83,{surface:SURFACE.fabric,strength:1.3});
  box(room,7.4,.065,4.4,1.45,.19,5.20,0x9caf91,{surface:SURFACE.fabric,strength:1.4});
  for(let j=0;j<7;j++){box(room,.06,.023,4.17,-1.75+j, .232,5.20,0xcbd2ae,{shadow:false})}
  const sofa=group(room,1.45,0,7.0);sofa.rotation.y=Math.PI;
  box(sofa,3.5,.50,1.15,0,.64,0,C.green,{surface:SURFACE.fabric,strength:1.1});box(sofa,3.5,.81,.25,0,1.05,-.49,0x416c59,{surface:SURFACE.fabric,strength:1.15});
  for(let j=-1;j<=1;j++){
    box(sofa,1.02,.25,.82,j*1.09,.98,.05,0x648b70,{surface:SURFACE.fabric,strength:1.3});
    // stitched piping and soft inset back cushions
    box(sofa,.94,.58,.15,j*1.09,1.19,-.37,0x527c66,{surface:SURFACE.fabric,strength:1.05});
    box(sofa,.86,.028,.035,j*1.09,.99,.47,0x78977c,{shadow:false});
  }
  for(let j of [-1,1]){box(sofa,.30,.57,1.15,j*1.7,.88,0,0x4a725c);box(sofa,.25,.09,1.03,j*1.7,1.18,0,0x729178);for(let k of [-.43,.43])box(sofa,.12,.30,.12,j*1.5,.28,k,C.darkWood);}
  for(let j of [-1,1]){const cushion=box(sofa,.55,.48,.15,j*.83,1.27,-.27,j===1?0xc9a178:0xe0cc9a,{surface:SURFACE.fabric,strength:1.3});cushion.rotation.z=j*.13;}
  textured(cylinder(room,.95,.95,.10,1.45,.85-COFFEE_TABLE_DROP,4.65,0xc29c5f,24),SURFACE.wood,1.2);cylinder(room,.13,.25,.59-COFFEE_TABLE_DROP,1.45,.50-COFFEE_TABLE_DROP/2,4.65,C.darkWood);cylinder(room,.39,.43,.08,1.45,.19,4.65,C.darkWood);
  // Book on table and mug.
  box(room,.55,.08,.35,1.30,.96-COFFEE_TABLE_DROP,4.5,0xb47d66).rotation.y=.35;cylinder(room,.105,.08,.15,1.92,.99-COFFEE_TABLE_DROP,4.60,0xf5e8cd);
  cylinder(room,.54,.48,.43,-.8,.41,6.1,0xd4b979,16);
  // Standing lamp.
  cylinder(room,.37,.42,.08,3.75,.22,6.75,C.darkWood);cylinder(room,.045,.05,2.20,3.75,1.33,6.75,0x635d46);
  const loungeShade=cylinder(room,.22,.48,.51,3.75,2.43,6.75,0xe8d8a5);loungeShade.material=lampShade(0xe8d8a5,0xffcd87);shades.push(loungeShade.material);
  softLight(room,0xffd29c,3.75,2.20,6.75,11,5.5);
  softLight(room,0xffdfb0,-6.5,4.1,3.45,19,8);
  const tv=group(room,TV_POSITION[0],.15,TV_POSITION[1]);
  box(tv,3.02,.59,.47,0,.33,0,0x687d74);box(tv,3.05,.08,.49,0,.67,0,0xd4c7a7);
  for(let j=0;j<2;j++){box(tv,1.0,.38,.045,-.84+j*1.68,.34,.253,0xaab9a8);box(tv,.23,.038,.035,-.84+j*1.68,.37,.29,0x50685e);}
  box(tv,.45,.11,.24,0,.76,.04,0x344b49);box(tv,.30,.026,.04,0,.825,.16,0x82bba9);
  box(tv,2.60,1.50,.14,0,1.66,0,0x2b4243);box(tv,.22,.28,.15,0,.80,0,0x405d59);
  const tvCanvas=document.createElement('canvas');tvCanvas.width=SCREEN_W;tvCanvas.height=SCREEN_H;drawTelevision(tvCanvas,false,0);
  const tvTex=new THREE.CanvasTexture(tvCanvas);tvTex.generateMipmaps=false;tvTex.minFilter=THREE.LinearFilter;tvTex.colorSpace=THREE.SRGBColorSpace;const tvDisplay=new THREE.Mesh(new THREE.PlaneGeometry(2.47,1.38),new THREE.MeshBasicMaterial({map:tvTex,toneMapped:false}));tvDisplay.position.set(0,1.66,.078);tv.add(tvDisplay);
  const tvLight=softLight(tv,0x84bde0,0,1.60,.35,4.0,5);
  // Low-profile tabletop accessories add depth without occupying walking lanes.
  const cupHandle=new THREE.Mesh(new THREE.TorusGeometry(.065,.018,6,12),mat(0xf5e8cd));cupHandle.position.set(2.04,.99-COFFEE_TABLE_DROP,4.60);cupHandle.rotation.y=0;room.add(cupHandle);
  const vase=cylinder(room,.12,.15,.28,0.87,1.04-COFFEE_TABLE_DROP,4.40,0x91afa4);
  for(let j=0;j<3;j++){const st=box(room,.025,.32,.025,0.87+(j-1)*.06,1.32-COFFEE_TABLE_DROP,4.40,0x739573);st.rotation.z=(j-1)*.15;sphere(room,.07,0.87+(j-1)*.10,1.48-COFFEE_TABLE_DROP,4.40,[0xe2b77d,0xe2d2a8,0xc9988d][j],.65,1,.65);}
  santa(room,1.72,.90-COFFEE_TABLE_DROP,4.97,.55,2);globe(room,1.03,.90-COFFEE_TABLE_DROP,4.95,.68,0);
  // Dedicated meeting room: six chairs around a charcoal conference table.
  const mt=MEETING_TABLE,meeting=group(room,mt.x,0,mt.z);
  box(meeting,mt.w,.17,mt.d,0,1.62,0,0x37464a,{surface:SURFACE.wood,strength:.7});
  box(meeting,mt.w-.12,.09,mt.d-.1,0,1.49,0,0x596b6b);
  for(const dx of [-mt.w/2+.24,mt.w/2-.24])box(meeting,.20,1.29-TABLE_DROP,mt.d-.34,dx,.79-TABLE_DROP/2,0,0xf0f2ef);
  box(meeting,1.06,.055,.66,-.64,1.76,0,0xb9c8c4);
  box(meeting,.44,.035,.21,0,1.74,.05,0x20383b);for(let k=0;k<3;k++)box(meeting,.07,.015,.07,-.13+k*.13,1.766,.05,0x74908b);
  box(meeting,.38,.055,.29,-1.32,1.76,.40,0xf4ebd6);box(meeting,.31,.022,.025,-1.32,1.80,.40,0x456563).rotation.y=.22;
  box(meeting,1.06,.63,.065,-.64,2.02,-.30,0x253b40).rotation.x=-.15;
  for(let j=0;j<3;j++){const folio=box(meeting,.48,.055,.38,.58+j*.48,1.76,j%2?.40:-.33,[0xd89a82,0x7faaa7,0xe0cf93][j]);folio.rotation.y=(j-1)*.14;}
  cylinder(meeting,.105,.08,.16,1.21,1.82,.18,0xf6f1df);
  santa(meeting,-1.64,1.71,.02,.70,1);globe(meeting,1.65,1.71,-.03,.78,1);
  // Keep objects and the tabletop full-sized, simply move them downward.
  for(const item of meeting.children)if(item.position.y>=1.30)item.position.y-=TABLE_DROP;
  const visitorMeetingChairs=[];
  for(let j=0;j<MEETING_CHAIRS.length;j++){
    const [x,z]=MEETING_CHAIRS[j],chair=group(room,x,.13,z);chair.rotation.y=j<3?Math.PI:0;visitorMeetingChairs.push(chair);
    for(const xx of [-.32,.32])for(const zz of [-.30,.30])box(chair,.095,.64,.095,xx,.32,zz,0x3a5154);
    box(chair,.84,.18,.81,0,.76,0,[0xf0f3ef,0xd0d9d5][j%2]);
    box(chair,.84,.75,.16,0,1.15,.40,[0xf0f3ef,0xd0d9d5][j%2]);box(chair,.72,.09,.69,0,.88,0,0xd9e1d8);
  }
  // Whiteboard in the meeting room.
  box(room,.10,1.58,3.1,-10.97,3.84,1.93,0xf7faf6);
  box(room,.12,.10,3.22,-10.89,3.04,1.93,0x829894);
  for(let k=0;k<4;k++)box(room,.025,.065,1.99-k*.18,-10.90,4.24-k*.31,1.77,0x91a99d,{shadow:false});
  // Furniture including workstations. Each monitor has its own emissive material for real state-driven glow.
  function desk(x,z,i){
    const d=group(room,x,0,z),style=DESK_STYLES[i],w=style.width, color=k=>parseInt(k.slice(1),16);
    box(d,w,.17,1.53,0,1.63,0,color(style.top),{surface:[SURFACE.wood,SURFACE.wood,SURFACE.stone,SURFACE.wood,SURFACE.metal,SURFACE.wood][i],strength:i===4?.7:1.05});
    box(d,w-.12,.12,1.42,0,1.48,0,color(style.edge),{surface:SURFACE.wood,strength:.6});
    for(let xx of [-w/2+.20,w/2-.20])for(let zz of [-.60,.60])box(d,.16,1.29-TABLE_DROP,.16,xx,.80-TABLE_DROP/2,zz,color(style.leg));
    // Under-desk cable channel and compact tower, inside existing furniture footprint.
    box(d,w*.72,.10,.16,0,1.36,-.58,0x50615e);
    if(i!==0&&i!==5){box(d,.42,.86,.61,-w/2+.51,.60,-.25,0x485e5c);for(let k=0;k<5;k++)box(d,.30,.022,.025,-w/2+.51,.41+k*.09,.065,0x90a49c,{shadow:false});sphere(d,.035,-w/2+.51,.97,.077,0x72b8a8);}
    const displays=[];
    function display(w,h,x,y,z,j,mode="default",yaw=0){
      const canvas=document.createElement('canvas');canvas.width=mode==="portrait"?100:SCREEN_W;canvas.height=mode==="portrait"?160:SCREEN_H;
      if(mode==='game')drawGameScreen(canvas,'Rally',0,true);else if(mode==='portrait')drawPortraitScreen(canvas,'offline',0);else drawScreen(canvas,i,j,'offline',0);
      const texture=new THREE.CanvasTexture(canvas);texture.generateMipmaps=false;texture.minFilter=THREE.LinearFilter;texture.colorSpace=THREE.SRGBColorSpace;
      const material=new THREE.MeshBasicMaterial({map:texture,toneMapped:false});
      const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),material);mesh.position.set(x,y,z);mesh.rotation.y=yaw;d.add(mesh);displays.push({canvas,texture,j,mode,last:''});
    }
    function monitor(w,h,x,y,j,mode='default',mounted=false){
      if(!mounted){box(d,.48,.05,.34,x,1.75,-.30,C.metal);box(d,.09,.38,.09,x,1.94,-.48,C.metal);}
      else box(d,.09,.67,.09,x,y-.52,-.48,C.metal);
      const yaw=monitorYaw(i,x);const bezel=box(d,w+.09,h+.09,.12,x,y,-.43,C.metal);bezel.rotation.y=yaw;display(w,h,x+.065*Math.sin(yaw),y,-.43+.065*Math.cos(yaw),j,mode,yaw);
    }
    if(i===0){
      monitor(.61,1.09,-1.39,2.49,0,'portrait');
      monitor(1.06,.66,-.42,2.32,1);
      monitor(.92,.60,.69,2.30,2);
      monitor(1.02,.60,-.42,3.12,3,'default',true);
      monitor(.92,.60,.69,3.10,4,'youtube',true);
    }else{
      monitor(1.24,.75,-.40,2.44,0);
      if(style.monitor.length===2)monitor(.81,.57,.85,2.31,1);
    }
    box(d,1.08,.06,.26,-.22,1.77,.58,[0x55646a,0xc5c5ac,0xd6becb,0x4e6265,0xe0e5dc,0xa7c5b0][i]);
    for(let row=0;row<3;row++)for(let j=0;j<10;j++)box(d,.085,.020,.064,-.67+j*.099,1.813,.49+row*.077,[0x879997,0x8f9d91,0xc398ad,0x7f9391,0xa8b8b8,0x819f87][i],{shadow:false});
    box(d,.35,.018,.041,-.22,1.816,.68,0xb9c5b7,{shadow:false});
    sphere(d,.13,.68,1.80,.58,0x52665d,.75,.32,1.2);
    const notes=box(d,.36,.05,.36,i===5||i===0?1.02:1.23,1.77,.30,[0xd2bd92,0xf3e8cf,0xd9c3cd,0xe2cbb0,0xc1d6df,0xe1e8ce][i]);notes.rotation.y=.16;
    cylinder(d,.095,.075,.17,i===0?-1.55:-1.27,1.85,i===0?.58:.33,0xc8ccab);
    // Role-specific furniture and small desktop accessories.
    box(d,1.25,.025,.70,-.12,1.744,.33,color(style.mat),{shadow:false,surface:SURFACE.fabric,strength:.75});
    if(i===0||i===5){const drawerX=i===0?-1.23:1.23;box(d,.64,1.06,1.15,drawerX,.72,0,color(style.edge));for(let j=0;j<3;j++){box(d,.60,.28,.06,drawerX,.40+j*.33,.60,color(style.top));box(d,.22,.04,.05,drawerX,.40+j*.33,.65,0xc9b082);}}
    if(i===1){for(let j=0;j<4;j++)box(d,.15,.33+(j%2)*.08,.30,1.08+j*.16,1.91,-.33,[0x608b7b,0xd5b67a,0x8c705d,0xc5cbac][j]);}
    if(i===2){box(d,.66,.046,.50,1.06,1.77,.33,0xcc91aa);const tablet=box(d,.58,.04,.43,1.06,1.80,.33,0x394c50);tablet.rotation.y=.12;cylinder(d,.13,.11,.22,-1.31,1.86,-.34,0xa66d84);for(let j=0;j<3;j++)box(d,.035,.32,.035,-1.37+j*.06,2.04,-.34,[0xa8c19a,0xe3a26e,0xf2dbbf][j]);}
    if(i===3){box(d,.33,.20,.43,1.37,1.84,.35,0xa5b9b5);for(let j=0;j<3;j++)box(d,.28,.028,.08,1.37,1.952,.22+j*.13,0x637f7a);}
    if(i===4){box(d,.78,.025,.48,1.05,1.77,.25,0xf3eccf).rotation.y=.10;for(let j=0;j<3;j++)box(d,.48,.012,.025,1.05,1.80,.12+j*.13,0x82a2bf);box(d,.42,.025,.035,1.25,1.81,.51,0x526f94).rotation.y=.3;}
    if(i===5){cylinder(d,.18,.13,.23,-1.25,1.87,-.38,0xe3d6bd);for(let j=0;j<5;j++)sphere(d,.13,-1.25+Math.sin(j*2.4)*.11,2.10+(j%2)*.07,-.38+Math.cos(j*2.4)*.1,0x6d955b,.8,1.2,.8);}
    if(i===0){
      const picture=group(d,-1.38,1.91,.13);picture.rotation.y=.20;
      box(picture,.49,.37,.075,0,0,0,0xb28d68);
      const photo=document.createElement('canvas');photo.width=128;photo.height=96;const ctx=photo.getContext('2d');ctx.fillStyle='#d7c4a2';ctx.fillRect(0,0,128,96);ctx.fillStyle='#aac5bb';ctx.fillRect(0,49,128,47);
      [32,63,94].forEach((x,j)=>{ctx.fillStyle=['#6c8a88','#d69ca1','#9ba7c9'][j];ctx.fillRect(x-13,49+(j===2?10:0),26,33);ctx.fillStyle='#ddb08a';ctx.beginPath();ctx.ellipse(x,37+(j===2?11:0),12,15,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#55413a';ctx.beginPath();ctx.ellipse(x,29+(j===2?11:0),12,10,0,0,Math.PI*2);ctx.fill();});const tex=new THREE.CanvasTexture(photo);tex.colorSpace=THREE.SRGBColorSpace;const img=new THREE.Mesh(new THREE.PlaneGeometry(.43,.31),new THREE.MeshBasicMaterial({map:tex}));img.position.z=.043;picture.add(img);box(picture,.08,.22,.08,0,-.14,-.07,0x785c44);
    }
    if(i===2){const mic=group(d,-1.18,1.76,.17);cylinder(mic,.10,.12,.055,0,.024,0,0x374f4d);box(mic,.055,.28,.055,0,.17,0,0x607c74);const head=box(mic,.14,.24,.13,0,.34,0,0x263e41);for(let j=0;j<5;j++)box(mic,.13,.015,.018,0,.25+j*.04,.07,0x86a39e);}
    // Six individually modeled lamps: banker, gooseneck, globe, slim bar, angled cone and dome.
    const lampX=[1.47,-1.43,1.43,-1.43,1.43,1.43][i],lampZ=i===5||i===0?.30:-.52;
    const lamp=group(d,lampX,1.74,lampZ),cols=[0x50786c,0xc0c9bb,0xd4a1ae,0x526d72,0x7d9bb7,0xb9aa75],lc=cols[i];
    cylinder(lamp,.17,.19,.055,0,.025,0,0x455b59);
    let shade;const glow=lampShade(lc,0xffd59b);shades.push(glow);
    if(i===0){box(lamp,.055,.43,.055,0,.24,0,0xb8ad75);shade=box(lamp,.37,.17,.23,0,.49,0,lc,{material:glow});}
    if(i===1){box(lamp,.05,.56,.05,0,.30,0,lc).rotation.z=.10;box(lamp,.20,.05,.05,-.06,.57,0,lc);shade=cylinder(lamp,.10,.17,.18,-.15,.58,0,lc);shade.material=glow;}
    if(i===2){box(lamp,.055,.31,.055,0,.17,0,0xaa808a);shade=sphere(lamp,.17,0,.43,0,lc,1,1,1,16);shade.material=glow;}
    if(i===3){box(lamp,.048,.61,.048,0,.33,0,lc);shade=box(lamp,.32,.075,.18,.075,.65,0,lc,{material:glow});}
    if(i===4){box(lamp,.06,.48,.06,0,.26,0,lc).rotation.z=-.18;shade=cylinder(lamp,.085,.18,.22,.08,.50,0,lc);shade.rotation.z=-.34;shade.material=glow;}
    if(i===5){box(lamp,.05,.33,.05,0,.18,0,lc);shade=sphere(lamp,.17,0,.39,0,lc,1,.65,1,12);shade.material=glow;}
    softLight(lamp,0xffd2a0,0,.43,.22,5.6,3.5);
    // Screens emit cool localized fill, not extra expensive shadow maps.
    const monitorLight=softLight(d,0xa5d3ff,-.25,2.42,.02,3.6,3.1);
    if(i%2===0)santa(d,1.17,1.715,-.07,.54+(i%3)*.04,i/2);else globe(d,-1.02,1.715,-.05,.78,i%3);
    // Keep all desk items the same size and lower their placement with the tabletop.
    for(const item of d.children)if(item.position.y>=1.30)item.position.y-=TABLE_DROP;
    // Chair behind keyboard, tucked in; seat geometry already fits seated hip height.
    const chair=group(room,x,.13,z+1.55);
    cylinder(chair,.15,.20,.47,0,.36,0,C.metal);
    for(let j=0;j<5;j++){const sp=group(chair);sp.rotation.y=j*Math.PI*2/5;box(sp,.095,.07,.58,0,.09,.24,C.metal);sphere(sp,.10,0,.13,.51,0x3a443d,1,.8,.65)}
    box(chair,.89,.19,.83,0,.78,0,[0x806c51,0x658276,0x917183,0x9f885c,0x698298,0x6d8c65][i],{surface:SURFACE.fabric});
    box(chair,.89,.83,.19,0,1.18,.43,[0x806c51,0x658276,0x917183,0x9f885c,0x698298,0x6d8c65][i],{surface:SURFACE.fabric});
    box(chair,.72,.43,.095,0,1.17,.31,[0x9f8c70,0x84a092,0xb38ca1,0xb7a274,0x8da6bd,0x8eab85][i],{surface:SURFACE.fabric});
    if(i===0){box(chair,.62,.12,.11,0,1.58,.40,0x947a59,{surface:SURFACE.fabric});box(chair,.46,.18,.14,0,1.69,.41,0xa98c64,{surface:SURFACE.fabric});}
    else if(i===1||i===3){for(let q=0;q<4;q++)box(chair,.63,.035,.036,0,1.01+q*.13,.54,0x57746e,{shadow:false});}
    else if(i===2){box(chair,.58,.31,.045,0,1.23,.54,0xb08b9e,{surface:SURFACE.fabric});}
    else if(i===4||i===5){box(chair,.12,.48,.055,0,1.16,.54,0x526b6b,{shadow:false});}
    for(const dx of [-.47,.47]){box(chair,.065,.32,.065,dx,.94,.13,0x4c625e);box(chair,.13,.09,.44,dx,1.11,.09,0x687f75);}
    return {displays,chair,monitorLight};
  }
  const desks=DESKS.map(([x,z],i)=>desk(x,z,i));
  const character=(t,i)=>{
    const g=group(room,DESKS[i][0],.16,DESKS[i][1]+1.55);
    const body=group(g);
    const skin=[0xc68c68,0xdba577,0xdca47a,0xd1a07c,0xc88c65,0xe1b38a][i];
    const hair=[0x292c2a,0x513a29,0x4b2731,0x9b5934,0x212e37,0x74533d][i];
    const shirt=[0xc29976,0x79aea3,0xc78aa0,0xdca25d,0x789bc7,0x92a779][i];
    const trouser=[0x374353,0x455853,0x59616d,0x48584f,0x353c50,0x5a5c45][i];
    const torso=box(body,.60,.60,.40,0,1.38,0,shirt,{surface:SURFACE.fabric,strength:.6});box(body,.44,.12,.35,0,1.09,0,0x4b5b50);
    box(body,.25,.085,.39,0,1.70,0,0xede3cc);
    // Tailored outfits, varied silhouette and original accessories. These details
    // are baked with each torso/head, preserving the animated joint count.
    if(i===0){
      box(body,.48,.50,.04,0,1.36,-.202,0x495c61,{surface:SURFACE.fabric});box(body,.27,.43,.045,0,1.40,-.23,0xf1e8d2);box(body,.059,.29,.045,0,1.41,-.257,0xcfa568);
      for(const sign of [-1,1]){const lapel=box(body,.125,.30,.045,sign*.16,1.48,-.25,0x374b50);lapel.rotation.z=sign*.36;}
      box(body,.10,.045,.035,-.17,1.37,-.258,0xf4e6bf);box(body,.032,.032,.025,.13,1.24,-.25,0xb8a16d);
    }
    if(i===1){
      for(const sign of [-1,1]){const collar=box(body,.14,.105,.04,sign*.09,1.62,-.21,0xdbe9dc);collar.rotation.z=sign*.35;}
      box(body,.025,.34,.035,0,1.40,-.213,0x4d847a);box(body,.14,.115,.035,.17,1.43,-.22,0x5e9a8e);box(body,.105,.025,.038,.17,1.49,-.24,0xbad0ba);
      box(body,.055,.13,.025,-.09,1.30,-.23,0xe6d7ad);
    }
    if(i===2){
      box(body,.26,.47,.04,0,1.40,-.206,0xf2dfd7);for(const sign of [-1,1]){box(body,.11,.47,.035,sign*.22,1.39,-.225,0xb9758c,{surface:SURFACE.fabric});const lapel=box(body,.095,.18,.035,sign*.10,1.57,-.24,0xd5a3b3);lapel.rotation.z=sign*.37;}
      box(body,.24,.05,.032,0,1.57,-.24,0xf8e5dd);sphere(body,.032,0,1.48,-.25,0xe8c783);box(body,.026,.026,.028,.19,1.22,-.24,0xf0c5cf);
    }
    if(i===3){
      box(body,.50,.09,.036,0,1.58,-.205,0xb47a40);box(body,.52,.055,.036,0,1.28,-.212,0xa76e38);box(body,.08,.31,.035,0,1.40,-.226,0xe7b97b);
      box(body,.145,.13,.04,.17,1.44,-.23,0xb98548);box(body,.033,.16,.03,.12,1.49,-.257,0xf2dbad);
      for(const sign of [-1,1])box(body,.035,.27,.02,sign*.12,1.39,-.227,0xe2aa66);
    }
    if(i===4){
      box(body,.46,.48,.04,0,1.40,-.205,0x4b7193,{surface:SURFACE.fabric});box(body,.22,.42,.035,0,1.43,-.23,0xdce4ec);
      for(const sign of [-1,1]){const lapel=box(body,.13,.26,.045,sign*.13,1.53,-.25,0x678dab);lapel.rotation.z=sign*.42;}box(body,.10,.13,.03,.18,1.31,-.26,0xe9d8b0);box(body,.07,.027,.03,.18,1.35,-.28,0x6c8da9);
    }
    if(i===5){
      box(body,.49,.43,.04,0,1.37,-.205,0x6c8f6c,{surface:SURFACE.fabric,strength:1.3});box(body,.25,.11,.035,0,1.60,-.23,0xe7e4cf);box(body,.49,.052,.04,0,1.22,-.232,0x9db88e);
      for(const sign of [-1,1])box(body,.045,.36,.028,sign*.13,1.38,-.23,0x85a27b);for(let j=0;j<2;j++)sphere(body,.021,0,1.33+j*.12,-.25,0xd7c49a,1,1,.45,8);
    }
    // Back-of-outfit detail stays visible while agents face their monitors.
    box(body,.42,.055,.026,0,1.57,.207,[0x425259,0x5c9286,0xb9758c,0xb98248,0x526f93,0x6c8f6c][i]);
    if(i===0||i===4)box(body,.023,.38,.022,0,1.37,.214,i===0?0x52686a:0x5b7f9d);
    if(i===1||i===3)for(const sign of [-1,1])box(body,.03,.25,.022,sign*.15,1.38,.207,i===1?0x6ea89c:0xd7a263);
    if(i===2||i===5)box(body,.34,.07,.029,0,1.21,.216,i===2?0xdba5b7:0x859d77,{surface:SURFACE.fabric});
    const head=group(body,0,2.02,-.04);
    // Rounded low-poly head with square cheeks, nose, expressive pupils and hair shape.
    sphere(head,.34,0,0,0,skin,[.96,1.02,.93,1.00,.94,.90][i],[1.05,1.01,.99,1.04,1.10,1.09][i],.94,16);
    sphere(head,.13,-.29,-.03,0,skin,.40,.8,.7);
    sphere(head,.13,.29,-.03,0,skin,.40,.8,.7);
    sphere(head,.30,0,.15,.035,hair,[1.08,1.12,1.01,1.10,1.04,1.02][i],[.76,.88,.81,.93,.74,.80][i],1.01,14);
    box(head,.58,.08,.46,0,.12,-.026,hair);
    const eyes=[sphere(head,.062,-.118,-.015,-.294,0x211f1b,.65,.85,.7),sphere(head,.062,.118,-.015,-.294,0x211f1b,.65,.85,.7)];
    for(const x of [-.118,.118]){sphere(head,.019,x-.012,.001,-.332,0xf6eee3,1,1,.45,8);const brow=box(head,.105,.021,.026,x,.089,-.297,hair,{shadow:false});brow.rotation.z=x<0?.10:-.10;}
    if(i===2||i===4||i===5){sphere(head,.065,-.20,-.095,-.284,0xda9b8f,1,.53,.15,8);sphere(head,.065,.20,-.095,-.284,0xda9b8f,1,.53,.15,8);}
    sphere(head,.06,0,-.09,-.32,skin,.65,.6,.9);
    box(head,.11,.022,.015,0,-.154,-.29,[0x86564a,0x92604c,0xae6570,0x986047,0xa9666d,0xa56b68][i]);
    if(i===0){ // Executive combed side-part and square glasses.
      for(const xx of [-.12,.12]){const a=group(head,xx,.005,-.323);box(a,.18,.024,.018,0,.09,0,0x3d3e36);box(a,.18,.024,.018,0,-.09,0,0x3d3e36);box(a,.024,.18,.018,-.09,0,0,0x3d3e36);box(a,.024,.18,.018,.09,0,0,0x3d3e36);}box(head,.08,.025,.025,0,.035,-.327,0x3d3e36);
      const sweep=sphere(head,.235,-.055,.242,-.035,hair,1.22,.43,.91,12);sweep.rotation.z=-.22;const streak=sphere(head,.145,-.07,.283,-.045,0x4a4840,1.45,.16,.68,8);streak.rotation.z=-.21;
    }
    if(i===1){ // Swept chestnut hair and neat sideburns.
      for(let j=0;j<3;j++){const tuft=sphere(head,.15,-.11+j*.11,.23+(j===0?.05:0),-.06,j===1?0x6c4d35:hair,1.25,.65,.91,10);tuft.rotation.z=-.33;}
      for(const sign of [-1,1])sphere(head,.075,sign*.277,.01,.015,hair,.42,1.25,.75,8);
      sphere(head,.075,0,-.225,-.263,0x6e513c,1.12,.38,.38,8);
    }
    if(i===2){ // Rounded dark rose bob and side clip.
      for(const sign of [-1,1])sphere(head,.22,sign*.24,-.065,.06,hair,.61,1.47,.86,12);
      const fringe=sphere(head,.17,-.08,.16,-.19,0x603748,1.30,.58,.66,10);fringe.rotation.z=-.40;
      box(head,.12,.035,.035,.235,.13,-.17,0xecc67b).rotation.z=-.35;
      for(const sign of [-1,1])sphere(head,.048,sign*.30,-.11,-.06,0xeac784,1,1,.55,8);
    }
    if(i===3){ // Copper quiff and subtle beard.
      for(let j=0;j<4;j++){const tuft=sphere(head,.145,-.16+j*.095,.27+((j+1)%3)*.045,-.055,j===2?0xb77742:hair,.87,1.02,.82,10);tuft.rotation.z=(j-1)*.17;}
      sphere(head,.11,0,-.215,-.258,0x9b6846,1.18,.31,.35,8);
    }
    if(i===4){ // Round glasses, ponytail and lavender hair band.
      for(const xx of [-.12,.12]){const lenses=new THREE.Mesh(new THREE.TorusGeometry(.093,.013,6,16),mat(0x3c4c64));lenses.position.set(xx,.005,-.327);head.add(lenses);}box(head,.065,.021,.02,0,.03,-.332,0x3c4c64);
      sphere(head,.19,0,.095,.31,hair,.82,1.73,.83,12);sphere(head,.078,0,.225,.32,0xb6a6d7,1,.58,.8,8);
      const fringe=sphere(head,.16,.11,.15,-.18,0x394452,1.19,.48,.65,8);fringe.rotation.z=.35;
    }
    if(i===5){ // High bun, sage headband and pearl earrings.
      sphere(head,.19,0,.38,.08,hair,1.02,.92,.89,12);sphere(head,.145,0,.40,.13,0x8c6245,.95,.70,.88,10);
      const band=sphere(head,.278,0,.14,-.012,0x95ac81,1.01,.135,.99,12);band.rotation.x=.21;
      for(const sign of [-1,1])sphere(head,.045,sign*.30,-.09,0,0xf0e5c5,1,1,.65,8);
    }
    const arms=[],legs=[],workArms=[],longSleeve=[0,4,5].includes(i),foreColor=longSleeve?shirt:skin,shoeColor=[0x343d40,0x44574d,0x584b50,0x514838,0x38485f,0x455c46][i];
    for(let sign of [-1,1]){
      const arm=group(body,sign*.38,1.60,-.005);
      box(arm,.20,.30,.23,0,-.12,0,shirt,{surface:SURFACE.fabric,strength:.7});sphere(arm,.10,0,-.025,0,shirt,1.05,.8,1.0,10);
      const fore=group(arm,0,-.26,0);
      box(fore,.15,.26,.16,0,-.1,0,foreColor,{surface:longSleeve?SURFACE.fabric:SURFACE.smooth});sphere(fore,.093,0,-.23,.0,skin,1,.8,.8);
      arms.push({arm,fore});
      const upper=box(body,.19,1,.20,0,0,0,shirt),lower=box(body,.15,1,.16,0,0,0,foreColor),hand=sphere(body,.095,0,0,0,skin,1,.55,1.2);
      upper.visible=lower.visible=hand.visible=false;workArms.push({upper,lower,hand,sign});
      const leg=group(body,sign*.17,1.09,.025);
      box(leg,.23,.42,.27,0,-.18,0,trouser);
      const shin=group(leg,0,-.36,0);box(shin,.21,.39,.23,0,-.17,0,trouser,{surface:SURFACE.fabric,strength:.65});box(shin,.25,.14,.38,0,-.37,-.09,shoeColor);legs.push({leg,shin});
    }
    const held=group(arms[1].fore,0,-.26,-.04);
    const mug=cylinder(held,.10,.08,.20,0,-.04,-.10,0xf1e2ba);mug.visible=false;
    const snack=group(held,0,-.06,-.1);box(snack,.26,.08,.18,0,0,0,0xc78e56);box(snack,.25,.035,.18,0,.06,0,0x8ca762);box(snack,.26,.055,.18,0,.11,0,0xe8bf79);snack.visible=false;
    const can=group(held,0,-.05,-.10);cylinder(can,.105,.12,.19,0,0,0,0x6c9c8c);box(can,.05,.24,.05,0,.02,-.17,0x6c9c8c).rotation.x=-.85;can.visible=false;
    const book=group(body,0,1.23,-.46);book.visible=false;book.rotation.x=.40;
    box(book,.48,.065,.30,0,0,0,0x8da692);box(book,.46,.028,.28,0,.046,0,0xf4ecd5);
    const page=group(book,0,.071,0);box(page,.22,.012,.27,-.11,0,0,0xf4eedb);
    const controller=group(body,0,1.23,-.42);box(controller,.37,.09,.23,0,0,0,0x40585b);for(const x of [-.12,.12])sphere(controller,.037,x,.054,0,0x9ab5ab,.8,.5,.8);sphere(controller,.034,.14,.053,.07,0xd2a16b,.8,.5,.8);controller.visible=false;
    const paper=sphere(held,.075,0,-.06,-.10,0xe9e4d1,.92,.82,1.04,8);paper.visible=false;
    const phone=group(held,0,-.055,-.085);box(phone,.18,.29,.055,0,0,0,0x35494a);box(phone,.151,.25,.012,0,0,-.034,0xa5c5bd);phone.visible=false;
    const droplets=group(can,0,.015,-.26);droplets.visible=false;for(let j=0;j<4;j++)sphere(droplets,.027,0,-.12-j*.085,0,0x9bcde0,.65,1.3,.65,8);
    const napShadow=new THREE.Mesh(new THREE.CircleGeometry(1,28),new THREE.MeshBasicMaterial({color:0x2d3a33,transparent:true,opacity:.20,depthWrite:false}));napShadow.rotation.x=-Math.PI/2;napShadow.scale.set(.49,1.28,1);napShadow.position.y=.020;napShadow.visible=false;g.add(napShadow);
    const ring=new THREE.Mesh(new THREE.RingGeometry(.48,.56,26),new THREE.MeshBasicMaterial({color:t.theme,transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.y=.024;g.add(ring);
    g.traverse(o=>{if(o.isMesh)o.userData.agent_id=t.agent_id});
    return {g,body,head,eyes,arms,workArms,legs,ring,napShadow,mug,book,page,phone,controller,paper,droplets,snack,can,desk:desks[i],home:DESKS[i],activity:ACTIVITIES[i],team:t};
  };
  const people=TEAM.map(character);
  const vg=group(room,VISITOR_SPAWN[0],.16,VISITOR_SPAWN[1]),vb=group(vg,0,-.29,0);vg.visible=false;
  const vskin=0xd7a57e,vshirt=0xdfaa4b,vblue=0x355c82;
  box(vb,.59,.61,.38,0,1.38,0,vshirt);box(vb,.25,.47,.045,0,1.39,-.21,0xf6e3b4);box(vb,.50,.12,.39,0,1.09,0,vblue);
  sphere(vb,.34,0,2.02,-.04,vskin,.96,1.05,.94,12);sphere(vb,.3,0,2.19,-.015,0x393e3c,1.06,.82,1,10);box(vb,.57,.07,.46,0,2.13,-.05,0x393e3c);
  for(const sign of [-1,1])sphere(vb,.048,sign*.118,2.01,-.33,0x263032,.68,1,.72,8);
  box(vb,.11,.022,.015,0,1.865,-.33,0x885b4e);
  const va=[],vl=[];for(const sign of [-1,1]){const arm=group(vb,sign*.37,1.6,0);box(arm,.19,.30,.23,0,-.12,0,vshirt);const fore=group(arm,0,-.26,0);box(fore,.15,.26,.16,0,-.10,0,vskin);sphere(fore,.09,0,-.22,0,vskin,1,.8,.8);va.push({arm,fore});const leg=group(vb,sign*.16,1.09,.025);box(leg,.23,.42,.27,0,-.18,0,vblue);const shin=group(leg,0,-.36,0);box(shin,.21,.39,.23,0,-.17,0,vblue);box(shin,.25,.14,.38,0,-.37,-.09,0x253944);vl.push({leg,shin});}
  const vRing=new THREE.Mesh(new THREE.RingGeometry(.48,.57,26),new THREE.MeshBasicMaterial({color:0xffc75a,transparent:true,opacity:.85,side:THREE.DoubleSide}));vRing.rotation.x=-Math.PI/2;vRing.position.y=.024;vg.add(vRing);
  const vheld=group(va[1].fore,0,-.26,-.03),vmug=cylinder(vheld,.11,.09,.22,0,-.035,-.08,0xf2e8cf);vmug.visible=false;
  const vsnack=box(vheld,.24,.12,.19,0,-.035,-.08,0xd6a667);vsnack.visible=false;
  const vpaper=sphere(vheld,.10,0,-.035,-.08,0xf4ede0);vpaper.visible=false;
  const vcan=group(vheld,0,-.045,-.075);cylinder(vcan,.12,.12,.19,0,0,0,0x79a98c);box(vcan,.05,.06,.27,0,.04,-.18,0x79a98c);vcan.visible=false;
  const vbook=group(vb,0,1.22,-.45);box(vbook,.50,.065,.32,0,0,0,0x74978a);box(vbook,.47,.025,.29,0,.044,0,0xf3eed8);vbook.visible=false;
  const visitor={g:vg,body:vb,arms:va,legs:vl,mug:vmug,snack:vsnack,paper:vpaper,can:vcan,book:vbook};
  const visitorFixtures={fridge,trash,coffee,water,books:shelf,tv,sofa,horse,...Object.fromEntries(visitorMeetingChairs.map((chair,i)=>["chair"+i,chair])),...Object.fromEntries(plants.flatMap((plant,i)=>plant?[['plant'+i,plant]]:[]))};Object.entries(visitorFixtures).forEach(([id,g])=>g.traverse(o=>{if(o.isMesh)o.userData.visitorFixture=id;}));
  let wallBack=room.children.filter(o=>o.position.z < -7.30&&o.position.y>=.18);
  let wallLeft=room.children.filter(o=>o.position.x < -10.60&&o.position.y>=.18);
  // Bake stationary colored geometry into a handful of vertex-colored meshes.
  // Respect cutaway visibility, picking boundaries and individually animated parts.
  const baseMaterials=new Set(mats.values()), bakedMaterial=new THREE.MeshLambertMaterial({color:0xffffff,vertexColors:true});
  const surfaceAtlas=makeOfficeSurfaceAtlas();bakedMaterial.userData.officeAtlas=surfaceAtlas;
  const dynamicRoots=new Set([hourHand,minuteHand,secondHand,fridgeDoor,trashLid,steam,waterFlow,horse,horseHead,...horseLegs.map(p=>p.leg),vg,...people.map(p=>p.g)]);
  const scopes=new Set([room,southWall,eastWall,...Object.values(visitorFixtures)]);
  const backSet=new Set(wallBack),leftSet=new Set(wallLeft);
  let staticSaved=0;
  room.updateMatrixWorld(true);
  function bake(scope,children,cut='fixed',excluded=new Set(),tag=null,agent=null){
    const buckets=new Map(),inv=new THREE.Matrix4().copy(scope.matrixWorld).invert(),transform=new THREE.Matrix4();
    function scan(o){
      if(excluded.has(o)||dynamicRoots.has(o)||!o.visible)return;
      if(o.isMesh&&baseMaterials.has(o.material)&&o.material.emissive.getHex()===0&&!o.material.transparent&&!o.material.map){
        const key=o.castShadow+'|'+o.receiveShadow;
        if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(o);
      }
      for(const c of o.children)scan(c);
    }
    for(const c of children)scan(c);
    const created=[];
    for(const list of buckets.values()){
      if(list.length<2)continue;
      const geos=list.map(o=>{
        let g=o.geometry.clone();
        for(const attr of Object.keys(g.attributes))if(attr!=='position'&&attr!=='normal')g.deleteAttribute(attr);
        if(!g.index){const welded=mergeVertices(g,1e-5);g.dispose();g=welded;}
        addSurfaceAttribute(g,o.userData.surface||SURFACE.smooth,o.userData.surfaceStrength??1);
        g.applyMatrix4(transform.multiplyMatrices(inv,o.matrixWorld));
        const c=o.material.color,arr=new Float32Array(g.attributes.position.count*3);
        for(let j=0;j<arr.length;j+=3){arr[j]=c.r;arr[j+1]=c.g;arr[j+2]=c.b;}
        g.setAttribute('color',new THREE.BufferAttribute(arr,3));return g;
      });
      const merged=mergeGeometries(geos,false);for(const g of geos)g.dispose();if(!merged)continue;
      const m=new THREE.Mesh(merged,bakedMaterial);m.castShadow=list[0].castShadow;m.receiveShadow=list[0].receiveShadow;m.name='Baked office '+cut;
      if(tag)m.userData.visitorFixture=tag;if(agent)m.userData.agent_id=agent;
      for(const o of list)o.removeFromParent();scope.add(m);created.push(m);staticSaved+=list.length-1;
    }
    return created;
  }
  const fixedChildren=[...room.children].filter(o=>!backSet.has(o)&&!leftSet.has(o)&&!scopes.has(o));
  const excluded=new Set([...scopes,...dynamicRoots]);excluded.delete(room);
  const backBatches=bake(room,[...backSet].filter(o=>!leftSet.has(o)&&!scopes.has(o)),'back',excluded);
  const leftBatches=bake(room,[...leftSet].filter(o=>!scopes.has(o)),'left',excluded);
  bake(room,fixedChildren,'fixed',excluded);
  // Individual fixture scopes retain raycast identity; animated doors/lids are excluded from their stationary shell.
  for(const [id,g] of Object.entries(visitorFixtures))bake(g,[...g.children],id,new Set([...scopes].filter(o=>o!==g)),id);
  bake(horseHead,[...horseHead.children],'horse head',new Set(),'horse');for(const {leg} of horseLegs)bake(leg,[...leg.children],'horse leg',new Set(),'horse');
  for(const g of [southWall,eastWall]){g.visible=true;bake(g,[...g.children],g.name,excluded);g.visible=false;}
  for(const p of people){
    const agent=p.team.agent_id,skip=new Set(p.body.children.filter(o=>!o.isMesh));
    bake(p.body,[...p.body.children],'torso',skip,null,agent);
    bake(p.head,[...p.head.children],'head',new Set(p.eyes),null,agent);
    for(const {arm,fore} of p.arms){bake(arm,[...arm.children],'upper arm',new Set([fore]),null,agent);bake(fore,[...fore.children],'forearm',new Set(fore.children.filter(o=>!o.isMesh)),null,agent);}
    for(const {leg,shin} of p.legs)bake(shin,[...shin.children],'shoe and lower leg',new Set(),null,agent);
  }
  wallBack=wallBack.filter(m=>m.parent===room).concat(backBatches);wallLeft=wallLeft.filter(m=>m.parent===room).concat(leftBatches);

  // Static geometry can be cached with depth when the visitor is not orbiting.
  // Keep every animated element, dynamic canvas screen and transparent surface
  // in the live pass. Glass is rendered after people so intervening panes remain visible.
  const dynamicMaps=new Set([...wallDisplays.map(p=>p.texture),tvTex,...desks.flatMap(d=>d.displays.map(p=>p.texture))]);
  room.traverse(o=>{
    if(!o.isMesh)return;
    let movable=false;for(let a=o;a&&a!==room;a=a.parent)if(dynamicRoots.has(a)||a===hourHand||a===minuteHand||a===secondHand){movable=true;break;}
    if(!movable&&!o.material.transparent&&!dynamicMaps.has(o.material.map))o.layers.set(1);
  });

  return {horse,horseHead,horseLegs,treeGlow,wallStrings,surfaceAtlas,staticSaved,dividerGlass,glassPanes:panes.length,people,visitor,visitorFixtures,sky,cityPortal,room,loungeShade,lights,shades,hourHand,minuteHand,secondHand,wallBack,wallLeft,southWall,eastWall,wallDisplays,portraitMaterials,portraitLights,fridge,fridgeDoor,steam,waterFlow,trash,trashLid,tvCanvas,tvTex,tvLight};
}

export default function OfficeScene({agents,connection,selected,onSelect,dark,command,meeting,visitorMode,visitorPerspective,visitorCommand,visitorHeld,onReadNote,birthdayActive,birthdayFinal,onRoomChange,onRendererChange}){
  const host=useRef(null),tags=useRef({}),world=useRef(null),visitorTag=useRef(null);
  const latest=useRef({agents,connection,selected,onSelect,dark,meeting,visitorMode,visitorPerspective,visitorCommand,visitorHeld,onReadNote,birthdayActive,birthdayFinal,onRoomChange,onRendererChange});
  latest.current={agents,connection,selected,onSelect,dark,meeting,visitorMode,visitorPerspective,visitorCommand,visitorHeld,onReadNote,birthdayActive,birthdayFinal,onRoomChange,onRendererChange};
  const [failed,setFailed]=useState(false),[location,setLocation]=useState('office');
  useEffect(()=>{if(failed)onRendererChange?.('2d');},[failed,onRendererChange]);
  useEffect(()=>{
    const el=host.current;if(!el)return;
    let renderer,controls,scene,camera,disposed=false,frame=0,observer,down;
    let sceneData,ambient,sun,fill;
    try{
      scene=new THREE.Scene();scene.background=new THREE.Color(0xf7faf8);scene.fog=new THREE.Fog(0xf7faf8,55,110);
      const cameraPosition=new THREE.Vector3(27,29,31),whiteCameraPosition=new THREE.Vector3(24,25,28);
      camera=new THREE.OrthographicCamera(-15,15,12,-12,.1,150);
      const fpCamera=new THREE.PerspectiveCamera(65,1,.06,110);fpCamera.layers.enable(1);let fpActive=false,yaw=-Math.PI/2,pitch=0,lookDrag=null,bobWeight=0;const activeCamera=()=>fpActive?fpCamera:camera;
      renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
      const maxDpr=Math.max(1,Math.min(window.devicePixelRatio||1,1.55)),minDpr=Math.min(maxDpr,window.devicePixelRatio>1?1.25:1);let renderDpr=maxDpr;renderer.setPixelRatio(renderDpr);renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;el.prepend(renderer.domElement);
      camera.position.copy(cameraPosition);camera.lookAt(0,1.5,0);
      controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,1.7,0);controls.enableDamping=true;controls.dampingFactor=.065;controls.minZoom=.64;controls.maxZoom=2.1;controls.minPolarAngle=.38;controls.maxPolarAngle=1.20;controls.minAzimuthAngle=-Infinity;controls.maxAzimuthAngle=Infinity;controls.enablePan=true;controls.screenSpacePanning=true;controls.update();
      ambient=new THREE.HemisphereLight(0xffd6a1,0xaa947a,1.4);scene.add(ambient);
      sun=new THREE.DirectionalLight(0xffc783,3.0);sun.position.set(8,18,-13);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-18;sun.shadow.camera.right=18;sun.shadow.camera.top=16;sun.shadow.camera.bottom=-16;sun.shadow.camera.near=.5;sun.shadow.camera.far=65;sun.shadow.bias=-.0006;sun.shadow.normalBias=.04;scene.add(sun);
      fill=new THREE.DirectionalLight(0xc5dfeb,.65);fill.position.set(14,8,-5);scene.add(fill);
      sceneData=buildOffice(scene);
      camera.layers.enable(1);ambient.layers.enable(1);sun.layers.enable(1);fill.layers.enable(1);
      const lightField=createOfficeLightField(sceneData);let whiteRoom=null,officeView=null,inWhite=false;
      let hostW=1,hostH=1;const resize=()=>{let w=Math.max(el.clientWidth,1),h=Math.max(el.clientHeight,1);hostW=w;hostH=h;let aspect=w/h;let vertical= Math.max(23.3,32.4/aspect);camera.left=-vertical*aspect/2;camera.right=vertical*aspect/2;camera.top=vertical/2;camera.bottom=-vertical/2;camera.updateProjectionMatrix();fpCamera.aspect=aspect;fpCamera.updateProjectionMatrix();renderer.setSize(w,h,false);};
      observer=new ResizeObserver(resize);observer.observe(el);resize();
      const pointer=new THREE.Vector2(),ray=new THREE.Raycaster();ray.layers.enable(1);let manualFridge=false,manualTrash=false;const visitorState={};
      const onDown=e=>{if(e.pointerType==="mouse"&&e.button!==0)return;down=[e.clientX,e.clientY];if(fpActive){lookDrag={id:e.pointerId,x:e.clientX,y:e.clientY,distance:0};try{renderer.domElement.setPointerCapture(e.pointerId)}catch{} }};
      const onMove=e=>{if(!fpActive||!lookDrag||lookDrag.id!==e.pointerId)return;const dx=e.clientX-lookDrag.x,dy=e.clientY-lookDrag.y;lookDrag.x=e.clientX;lookDrag.y=e.clientY;lookDrag.distance+=Math.hypot(dx,dy);if(lookDrag.distance>3){yaw-=dx*.004;pitch=THREE.MathUtils.clamp(pitch-dy*.004,-1.24,1.24);}};
      const cancelLook=()=>{lookDrag=null;down=null;};
      const onUp=e=>{const dragged=lookDrag?.distance>5;lookDrag=null;if(dragged||!down||Math.hypot(down[0]-e.clientX,down[1]-e.clientY)>5){down=null;return;}down=null;const rect=renderer.domElement.getBoundingClientRect();pointer.x=(e.clientX-rect.left)/rect.width*2-1;pointer.y=-(e.clientY-rect.top)/rect.height*2+1;ray.setFromCamera(pointer,activeCamera());if(inWhite){const paper=ray.intersectObjects(whiteRoom?.notes||[],false)[0];if(paper&&latest.current.visitorMode)latest.current.onReadNote?.(paper.object.userData.treeNote);return;}const hit=ray.intersectObjects(sceneData.people.map(p=>p.g),true).find(h=>h.object.userData.agent_id);if(hit){if(latest.current.visitorMode){visitorState.request={kind:"greet",index:TEAM.findIndex(a=>a.agent_id===hit.object.userData.agent_id)};}else latest.current.onSelect(hit.object.userData.agent_id);return;}if(latest.current.visitorMode){const fixture=ray.intersectObjects(Object.values(sceneData.visitorFixtures),true).find(h=>h.object.userData.visitorFixture);if(fixture){visitorState.request={kind:"fixture",fixture:fixture.object.userData.visitorFixture};return;}}if(ray.intersectObject(sceneData.fridge,true).length){manualFridge=!manualFridge;return;}if(ray.intersectObject(sceneData.trash,true).length){manualTrash=!manualTrash;return;}};
      const onContextLost=e=>{e.preventDefault();disposed=true;cancelAnimationFrame(frame);setFailed(true);};
      renderer.domElement.addEventListener('webglcontextlost',onContextLost);
      renderer.domElement.addEventListener('pointerdown',onDown);renderer.domElement.addEventListener('pointermove',onMove);renderer.domElement.addEventListener('pointerup',onUp);renderer.domElement.addEventListener('pointercancel',cancelLook);renderer.domElement.addEventListener('lostpointercapture',cancelLook);
      world.current={camera,controls,fpActive:()=>fpActive,fpCommand:kind=>{if(kind==='reset'){yaw=-Math.PI/2;pitch=0;fpCamera.fov=65;}else if(kind==='in'||kind==='out'){fpCamera.fov=THREE.MathUtils.clamp(fpCamera.fov+(kind==='in'?-5:5),45,85);}else if(kind==='left'||kind==='right'){yaw+=(kind==='left'?1:-1)*.22;}fpCamera.updateProjectionMatrix();},reset:()=>{camera.position.copy(inWhite?whiteCameraPosition:cameraPosition);camera.zoom=inWhite?.98:1;controls.target.set(0,1.7,0);camera.updateProjectionMatrix();controls.update();},renderer};
      // Cache a full-depth static room pass on slow devices. Dynamic avatars,
      // props, screens and glass are still rendered each frame over its real depth.
      const cachedRenderSupported=renderer.extensions.has('EXT_color_buffer_float');
      const cacheTarget=new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType,depthBuffer:true,stencilBuffer:false,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});
      cacheTarget.depthTexture=new THREE.DepthTexture(1,1,THREE.UnsignedIntType);
      // Antialias stationary geometry as well as the live avatar pass. The static
      // MSAA buffer is only resolved when the room cache changes.
      const gl=renderer.getContext();
      let cacheSamples=0;try{
        const colorSamples=Array.from(gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES)||[]);
        const depthSamples=Array.from(gl.getInternalformatParameter(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,gl.SAMPLES)||[]);
        cacheSamples=[4,2].find(n=>colorSamples.includes(n)&&depthSamples.includes(n)&&n<=renderer.capabilities.maxSamples)||0;
      }catch{}
      cacheTarget.samples=cacheSamples;
      renderer.domElement.dataset.antialias=String(gl.getContextAttributes()?.antialias||false);
      renderer.domElement.dataset.staticSamples=String(cacheSamples);
      const copyScene=new THREE.Scene(),copyCamera=new THREE.Camera(),copyGeo=new THREE.PlaneGeometry(2,2);
      const copyMat=new THREE.ShaderMaterial({uniforms:{colorTex:{value:cacheTarget.texture},depthTex:{value:cacheTarget.depthTexture}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}',fragmentShader:'varying vec2 vUv;uniform sampler2D colorTex;uniform sampler2D depthTex;void main(){gl_FragColor=texture2D(colorTex,vUv);gl_FragDepth=texture2D(depthTex,vUv).r;\nif(gl_FragDepth<.999999){\n#include <tonemapping_fragment>\n}\n#include <colorspace_fragment>\n}',depthWrite:true,depthTest:true,depthFunc:THREE.AlwaysDepth,toneMapped:true});
      const copyMesh=new THREE.Mesh(copyGeo,copyMat);copyMesh.frustumCulled=false;copyScene.add(copyMesh);
      let cacheStamp='',cacheValid=false,lastView='',viewChangedAt=0;const bufferSize=new THREE.Vector2();
      function renderCached(dark,lightChanged,quality,cut){
        // Normal GPUs use the ordinary full scene. Only weak renderers reuse pixels.
        const view=activeCamera();if(!quality||!cachedRenderSupported){view.layers.enable(0);view.layers.enable(1);renderer.render(scene,view);return;}
        renderer.getDrawingBufferSize(bufferSize);
        const w=bufferSize.x,h=bufferSize.y;
        if(cacheTarget.width!==w||cacheTarget.height!==h){cacheTarget.setSize(w,h);cacheValid=false;}
        const stamp=[view.position.x,view.position.y,view.position.z,view.quaternion.x,view.quaternion.y,view.quaternion.z,view.zoom,view.isPerspectiveCamera?view.fov:view.left,view.isPerspectiveCamera?view.aspect:view.top].map(v=>v.toFixed(3)).join('|')+'|'+dark+'|'+cut+'|'+fpActive;
        const background=scene.background,autoClear=renderer.autoClear;
        const now=performance.now();if(stamp!==lastView){lastView=stamp;viewChangedAt=now;cacheValid=false;}if(now-viewChangedAt<180){view.layers.enable(0);view.layers.enable(1);renderer.render(scene,view);return;}
        // Invalidate on camera, lighting and architectural shadow changes.
        if(!cacheValid||stamp!==cacheStamp||lightChanged||renderer.shadowMap.needsUpdate){
          view.layers.set(1);renderer.setRenderTarget(cacheTarget);renderer.autoClear=true;renderer.render(scene,view);renderer.setRenderTarget(null);cacheStamp=stamp;cacheValid=true;
        }
        renderer.autoClear=true;renderer.render(copyScene,copyCamera);
        scene.background=null;renderer.autoClear=false;view.layers.set(0);renderer.render(scene,view);
        view.layers.enable(1);scene.background=background;renderer.autoClear=autoClear;
      }
      const v=new THREE.Vector3(), breaks=new Map(), socialState={}, meetingState={}, loungeState={}, horseState={}, horseMotion={}, deskPowers=TEAM.map(()=>({})), paths=sceneData.people.map(()=>({})), lastFrame={t:0};
      let lastShadow=-Infinity,shadowCut=null,perfAt=0,frameSum=0,frameCount=0,fastFrames=0,performanceMode=false,lastPerformanceSwitch=-Infinity,lastDoor=-9,lastLid=-9;
      // Characters are rendered live in both quality modes. A throttled sun
      // shadow map freezes their old silhouettes for ~180ms, then jumps. Keep
      // architecture in the cached map and draw smooth live actor shadows instead.
      const shadowCanvas=document.createElement('canvas');shadowCanvas.width=64;shadowCanvas.height=64;
      const ctx=shadowCanvas.getContext('2d'),gradient=ctx.createRadialGradient(32,32,1,32,32,31);
      gradient.addColorStop(0,'rgba(16,24,25,.92)');gradient.addColorStop(.62,'rgba(16,24,25,.83)');gradient.addColorStop(.86,'rgba(16,24,25,.34)');gradient.addColorStop(1,'rgba(16,24,25,0)');ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);
      const contactTex=new THREE.CanvasTexture(shadowCanvas),contactGeo=new THREE.PlaneGeometry(1,1);
      const contactMat=new THREE.MeshBasicMaterial({map:contactTex,transparent:true,depthWrite:false,depthTest:true,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2});
      const rugMat=contactMat.clone();
      // The carpet is raised above the floor; draw a second clipped live patch on
      // its plane. No floating shadow, abrupt height jump or spill past the rug.
      rugMat.onBeforeCompile=shader=>{
        shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vShadowWorld;').replace('#include <begin_vertex>','#include <begin_vertex>\nvec4 shadowPos=vec4(position,1.0);\n#ifdef USE_INSTANCING\nshadowPos=instanceMatrix*shadowPos;\n#endif\nvShadowWorld=(modelMatrix*shadowPos).xyz;');
        shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vShadowWorld;').replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(vShadowWorld.x < -2.40 || vShadowWorld.x > 5.30 || vShadowWorld.z < 2.85 || vShadowWorld.z > 7.55) discard;');
      };
      rugMat.customProgramCacheKey=()=> 'rug-contact-shadow-v2';
      const movingActors=[...sceneData.people.map(p=>p.g),sceneData.visitor.g];
      for(const g of [...movingActors,sceneData.horse])g.traverse(o=>{if(o.isMesh)o.castShadow=false;});
      // All actor shadows share two instanced draws (floor and clipped rug),
      // rather than adding a separate draw call for each moving employee.
      const floorShadows=new THREE.InstancedMesh(contactGeo,contactMat,movingActors.length*13);
      const rugShadows=new THREE.InstancedMesh(contactGeo,rugMat,movingActors.length*13);
      for(const m of [floorShadows,rugShadows]){m.count=0;m.frustumCulled=false;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);sceneData.room.add(m);}
      floorShadows.name='Live floor actor shadows';rugShadows.name='Live rug actor shadows';
      const shadowTransform=new THREE.Object3D(),shadowPoint=new THREE.Vector3();
      // Expose only non-sensitive diagnostic metrics for deterministic browser QA.
      renderer.domElement.dataset.actorShadows='continuous';
      function setPerformanceMode(value){if(performanceMode===value)return;performanceMode=value;lastPerformanceSwitch=performance.now()/1000;renderer.domElement.dataset.quality=value?'performance':'quality';}
      renderer.domElement.dataset.quality='quality';renderer.domElement.dataset.staticDrawsSaved=String(sceneData.staticSaved||0);renderer.domElement.dataset.glassPanes=String(sceneData.glassPanes);renderer.domElement.dataset.glassDrawCalls='1';renderer.domElement.dataset.reflectionMode='matte';renderer.domElement.dataset.floorMode='matte-no-reflections';renderer.domElement.dataset.visitorLocation='office';renderer.domElement.dataset.minDpr=minDpr.toFixed(2);
      const colorDay=new THREE.Color(0xe2c8a6),colorNight=new THREE.Color(0x162831),sunDay=new THREE.Color(0xffc783),sunNight=new THREE.Color(0x8aa8cc),ambDay=new THREE.Color(0xffd6a1),ambNight=new THREE.Color(0x7595b4);
      const footScratch=new THREE.Vector3(),destination=new THREE.Vector3(),elbowScratch=new THREE.Vector3(),segmentScratch=new THREE.Vector3(),axisY=new THREE.Vector3(0,1,0),inverseBody=new THREE.Matrix4();let clockSecond=-1,boardMinute=-1,boardAgents=null,boardConnection='',boardStamp='';
      const putLabel=(label,point)=>{const transform=`translate3d(${((point.x*.5+.5)*hostW).toFixed(1)}px,${((-point.y*.5+.5)*hostH).toFixed(1)}px,0) translate(-50%,-50%)`;if(label.style.transform!==transform)label.style.transform=transform;const visible=point.z<1&&Math.abs(point.x)<1.1&&Math.abs(point.y)<1.1?'visible':'hidden';if(label.style.visibility!==visible)label.style.visibility=visible;};
      const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
      // Transfer only the visitor object into a separate scene. The office's
      // employee objects, navigation and reported statuses stay untouched.
      const direction=kind=>{if(fpActive){const f=[-Math.sin(yaw),-Math.cos(yaw)],right=[Math.cos(yaw),-Math.sin(yaw)];return kind==='up'?f:kind==='down'?[-f[0],-f[1]]:kind==='right'?right:[-right[0],-right[1]];}const vec=new THREE.Vector3();if(kind==='left'||kind==='right')vec.setFromMatrixColumn(camera.matrix,0).multiplyScalar(kind==='left'?-1:1);else camera.getWorldDirection(vec).multiplyScalar(kind==='down'?-1:1);vec.y=0;vec.normalize();return [vec.x,vec.z];};
      function updateFirstPerson(nav,blend=1){if(!fpActive||!nav)return;const walking=!!nav.moving&&!nav.seated&&!reduced.matches;bobWeight=reduced.matches?0:THREE.MathUtils.lerp(bobWeight,walking?1:0,Math.min(1,blend*2));if(bobWeight<.005)bobWeight=0;const stride=nav.gait||0,sway=Math.sin(stride)*.035*bobWeight,bob=(Math.cos(stride*2)-1)*.048*bobWeight,roll=Math.sin(stride)*.009*bobWeight;const eye=2.05-.55*(nav.seatAmount||0)+bob;fpCamera.position.set(nav.position[0]+Math.cos(yaw)*sway,eye,nav.position[1]-Math.sin(yaw)*sway);fpCamera.rotation.set(pitch+Math.sin(stride*2)*.006*bobWeight,yaw,roll,'YXZ');renderer.domElement.dataset.visitorCameraBob=bob.toFixed(4);fpCamera.updateMatrixWorld();renderer.domElement.dataset.visitorCameraPosition=fpCamera.position.toArray().map(n=>n.toFixed(3)).join(',');renderer.domElement.dataset.visitorCameraYaw=yaw.toFixed(4);}
      function syncPerspective(shouldUse){if(fpActive===shouldUse)return;fpActive=shouldUse;bobWeight=0;controls.enabled=!fpActive;lookDrag=null;down=null;cacheValid=false;if(fpActive){yaw=Number.isFinite(visitorState.nav?.heading)?visitorState.nav.heading:-Math.PI/2;pitch=0;updateFirstPerson(visitorState.nav);}renderer.domElement.dataset.visitorView=fpActive?'first-person':'overview';}
      renderer.domElement.dataset.visitorView='overview';
      function switchRoom(enter){
        if(enter===inWhite)return;
        inWhite=enter;const vp=sceneData.visitor;
        if(enter){whiteRoom??=createWhiteRoom();officeView={position:camera.position.clone(),target:controls.target.clone(),zoom:camera.zoom};whiteRoom.root.add(vp.g);camera.position.copy(whiteCameraPosition);controls.target.set(0,1.75,0);camera.zoom=.98;if(fpActive){yaw=-Math.PI/2;pitch=0;bobWeight=0;}for(const tag of Object.values(tags.current))if(tag)tag.style.visibility='hidden';}
        else{sceneData.room.add(vp.g);if(fpActive){yaw=-Math.PI/2;pitch=0;bobWeight=0;}if(officeView){camera.position.copy(officeView.position);controls.target.copy(officeView.target);camera.zoom=officeView.zoom;}else{camera.position.copy(cameraPosition);controls.target.set(0,1.7,0);camera.zoom=1;}}
        camera.updateProjectionMatrix();if(!fpActive)controls.update();camera.updateMatrixWorld();cacheValid=false;renderer.shadowMap.needsUpdate=true;
        renderer.domElement.dataset.visitorLocation=enter?'white':'office';if(!enter){renderer.domElement.dataset.birthday='false';renderer.domElement.dataset.birthdayFinal='false';}setLocation(enter?'white':'office');latest.current.onRoomChange?.(enter?'white':'office');
      }
      function poseVisitor(visitorNav,t,blend){
        const vp=sceneData.visitor;vp.g.visible=!!visitorNav&&!fpActive;updateFirstPerson(visitorNav,blend);
        if(visitorNav){vp.g.position.set(visitorNav.position[0],.16,visitorNav.position[1]);const angle=((visitorNav.face-vp.g.rotation.y+Math.PI*3)%(2*Math.PI))-Math.PI;vp.g.rotation.y+=angle*blend;
          const stride=reduced.matches?0:visitorNav.gait,sit=visitorNav.seatAmount||0,petVisitor=visitorNav.action==='horse';
          const floorHeight=-.29+(visitorNav.moving?Math.abs(Math.sin(stride))*.028:0);vp.body.position.y=THREE.MathUtils.lerp(floorHeight,visitorNav.sofaSeat?-.055:-.26,sit);vp.body.rotation.x=petVisitor?.065:0;
          const wave=visitorNav.wave?Math.max(0,Math.min(1,(visitorNav.waveTime||0)/.22,(2.8-(visitorNav.waveTime||0))/.3)):0;
          vp.arms.forEach(({arm,fore},j)=>{arm.rotation.x=visitorNav.moving?Math.sin(stride+j*Math.PI)*.54:j===1&&wave?-.12:.65*sit;arm.rotation.z=j===1?wave*2.12:0;fore.rotation.x=.5*sit;fore.rotation.z=j===1?wave*(.65+(reduced.matches?0:Math.sin((visitorNav.waveTime||0)*11)*.43)):0;});
          const action=visitorNav.action,drinking=action==='coffee'||action==='water',watering=action?.startsWith('plant');
          vp.mug.visible=drinking;vp.snack.visible=action==='fridge';vp.paper.visible=action==='trash';vp.can.visible=!!watering;vp.book.visible=action==='books';
          if(action){const sip=.5+.5*Math.sin(t*2.6);vp.arms.forEach(({arm,fore},j)=>{if(drinking||action==='fridge'){arm.rotation.x=j===1?.75+.45*sip:.20;fore.rotation.x=j===1?.50+.85*sip:.20;}else if(action==='books'){arm.rotation.x=.85;fore.rotation.x=.65;}else if(action==='trash'||watering){arm.rotation.x=j===1?.82+.25*Math.sin(t*2):.15;fore.rotation.x=.55;}else if(action==='horse'){arm.rotation.x=j===1?.83+.12*Math.sin(t*5):.12;fore.rotation.x=j===1?.45:.12;}});}
          vp.legs.forEach(({leg,shin},j)=>{const step=Math.sin(stride+j*Math.PI);leg.rotation.x=visitorNav.moving?step*.60:1.44*sit;shin.rotation.x=visitorNav.moving?-Math.max(0,-step)*.8:-1.44*sit;});
          let low=Infinity;for(const {shin} of vp.legs){const foot=shin.localToWorld(footScratch.set(0,-.44,-.09));low=Math.min(low,foot.y);}if(sit===0)vp.body.position.y+=THREE.MathUtils.clamp(.163-low,-.16,.16);
          vp.g.updateWorldMatrix(true,false);if(visitorTag.current){if(fpActive)visitorTag.current.style.visibility='hidden';else{v.set(0,2.39,0).applyMatrix4(vp.g.matrixWorld).project(camera);putLabel(visitorTag.current,v);}const caption=visitorNav.wave?'Visitor · Waving to '+visitorNav.waveName:visitorNav.actionLabel?'Visitor · '+visitorNav.actionLabel:'Visitor';if(visitorTag.current.textContent!==caption)visitorTag.current.textContent=caption;}
        }else if(visitorTag.current)visitorTag.current.style.visibility='hidden';
        if(visitorNav)renderer.domElement.dataset.visitorPosition=visitorNav.position.map(n=>n.toFixed(3)).join(',');
        renderer.domElement.dataset.visitorMoving=String(!!visitorNav?.moving);
      }
      function renderWhite(nav){
        lightField.update(false);const view=activeCamera();whiteRoom.setBirthday(!!latest.current.birthdayActive,!!latest.current.birthdayFinal);renderer.domElement.dataset.birthday=String(!!latest.current.birthdayActive);renderer.domElement.dataset.birthdayFinal=String(!!latest.current.birthdayFinal);whiteRoom.update(view,nav?.position,fpActive);renderer.autoClear=true;view.layers.set(0);renderer.render(whiteRoom.scene,view);view.layers.enable(1);
      }
      function draw(ms){
        if(disposed)return;frame=requestAnimationFrame(draw);if(document.hidden){lastFrame.t=0;return;}const t=ms*.001;const elapsed=lastFrame.t?Math.max(0,t-lastFrame.t):.016;const dt=Math.min(.06,elapsed),visitorDt=Math.min(.20,elapsed);lastFrame.t=t;
        const {agents,connection,selected,dark,meeting,visitorMode,visitorPerspective,visitorCommand,visitorHeld}=latest.current;
        syncPerspective(!!visitorMode&&!!visitorPerspective);
        if(inWhite){
          if(!fpActive)controls.update();camera.updateMatrixWorld();
          const nav=visitorTick(visitorState,visitorMode,visitorCommand,t,visitorDt,[],false,direction,consumeVisitorHeld(visitorHeld?.current,visitorDt));
          if(nav?.location==='white'){poseVisitor(nav,t,1-Math.exp(-dt*6));renderWhite(nav);return;}
          switchRoom(false);sceneData.visitor.g.visible=!!nav&&!fpActive;return;
        }
        const live=connection==='live';
        const dayTint=dark?colorNight:colorDay;
        scene.background.copy(dayTint);scene.fog.color.copy(scene.background);
        ambient.intensity=dark?.43:1.35;
        sun.intensity=dark?.17:2.55;
        sun.color.copy(dark?sunNight:sunDay);
        sceneData.dividerGlass.material.color.setHex(dark?0x3a565e:0xa6c6ca);sceneData.dividerGlass.material.opacity=dark?.18:.21;

        fill.intensity=dark?.20:.38;
        ambient.color.copy(dark?ambNight:ambDay);
        for(const {light,power} of sceneData.lights)light.intensity=dark?power:0;
        for(const mat of sceneData.shades)mat.emissiveIntensity=dark?.85:.02;
        const sec=Math.floor(Date.now()/1000);if(sec!==clockSecond){clockSecond=sec;const clock=manilaClock(sec*1000);sceneData.hourHand.rotation.y=-clock.hour*Math.PI/180;sceneData.minuteHand.rotation.y=-clock.minute*Math.PI/180;sceneData.secondHand.rotation.y=-clock.second*Math.PI/180;}
        if(!fpActive)controls.update();camera.updateMatrixWorld();
        sceneData.treeGlow.material.uniforms.elapsed.value=reduced.matches?0:t;sceneData.treeGlow.material.uniforms.pointSize.value=Math.max(5,Math.min(16,hostH/(camera.top-camera.bottom)*camera.zoom*renderDpr*.31));renderer.domElement.dataset.treeLights=String(sceneData.treeGlow.geometry.attributes.position.count);renderer.domElement.dataset.wallLights=String(sceneData.wallStrings.reduce((n,g)=>n+g.geometry.attributes.position.count,0));
        if(sceneData.cityPortal.update(renderer,camera,dark))renderer.domElement.dataset.cityRenderCount=String((Number(renderer.domElement.dataset.cityRenderCount)||0)+1);renderer.domElement.dataset.cityParallax='disabled';
        for(const o of sceneData.wallBack)o.visible=fpActive||camera.position.z>=-1;
        for(const o of sceneData.wallLeft)o.visible=fpActive||camera.position.x>=-1;
        sceneData.southWall.visible=fpActive||camera.position.z<-1;sceneData.eastWall.visible=fpActive||camera.position.x<-1;
        for(const mat of sceneData.portraitMaterials)mat.emissiveIntensity=dark && sceneData.eastWall.visible ? .12 : 0;
        for(const lamp of sceneData.portraitLights)lamp.intensity=dark && sceneData.eastWall.visible ? 7.5 : 0;
        const minute=Math.floor(Date.now()/60000);if(agents!==boardAgents||connection!==boardConnection||minute!==boardMinute){boardAgents=agents;boardConnection=connection;boardMinute=minute;boardStamp=connection+'|'+minute+'|'+agents.map(a=>[a.agent_id,a.status,a.stage,a.task_label,a.updated_at].join(':')).join('|');}
        for(const board of sceneData.wallDisplays)if(board.parent.visible&&board.last!==boardStamp){drawWallDashboard(board.canvas,board.kind,agents,connection);board.texture.needsUpdate=true;board.last=boardStamp;}
        const blend=1-Math.exp(-dt*6);
        const availableFlags=sceneData.people.map(p=>live&&!reduced.matches&&isAvailable(agents.find(a=>a.agent_id===p.team.agent_id)?.status));
        availableFlags.forEach((available,i)=>{if(!available)breaks.delete(i);else if(!breaks.has(i))breaks.set(i,t);});
        const positions=paths.map((p,i)=>p.position||HOME_SEATS[i]),idleFlags=sceneData.people.map(p=>live&&!reduced.matches&&agents.find(a=>a.agent_id===p.team.agent_id)?.status==="idle");
        const meetingMap=meeting?.id&&!reduced.matches?teamMeeting(t,meeting,meetingState,positions):null;
        if(meetingMap){socialState.visit=null;socialState.game=null;}
        const socialFlags=availableFlags.map((ok,i)=>ok&&i!==loungeState.solo?.i&&i!==horseState.visit?.i);
        const baseVisits=meetingMap||socialVisit(t,socialFlags,breaks,socialState,idleFlags,positions);
        const wantsHorse=horseVisitorHold(visitorState,visitorMode,t,!!visitorHeld?.current?.size);
        const horseNav=horseRoam(horseMotion,t,dt,!!horseState.visit||wantsHorse,reduced.matches);
        sceneData.horse.position.set(horseNav.position[0],.16,horseNav.position[1]);sceneData.horse.rotation.y=horseNav.heading;
        sceneData.horseLegs.forEach(({leg,side,front})=>{const target=horseNav.moving?Math.sin(horseNav.gait+(side*front<0?Math.PI:0))*.34:0;leg.rotation.z=THREE.MathUtils.lerp(leg.rotation.z,target,blend);});
        releaseHorseVisitor(visitorState,horseNav.home);
        renderer.domElement.dataset.horseMoving=String(horseNav.moving);renderer.domElement.dataset.horseHome=String(horseNav.home);
        renderer.domElement.dataset.horsePosition=horseNav.position.map(x=>x.toFixed(3)).join(',');
        const horseVisits=horseVisit(t,idleFlags,positions,breaks,horseState,baseVisits,{meeting:!!meetingMap,homeReady:horseNav.home,loungeAgent:loungeState.solo?.i,visitorPosition:visitorState.active?visitorState.nav?.position:null});
        const visits=loungeVisit(t,idleFlags,positions,breaks,loungeState,horseVisits,{meeting:!!meetingMap,gameActive:[...baseVisits.values()].some(p=>p.game&&!p.returning),visitorWatching:visitorState.active&&visitorState.action==='tv',visitorSeat:visitorState.active?visitorState.seat:null,visitorPosition:visitorState.active?visitorState.nav?.position:null});
        const reservedSeats=[...visits.values()].flatMap(p=>p.spot&&!p.returning?[p.spot]:[]);
        if(availableFlags[0]&&!visits.has(0)){const ph=agentBreak(t-breaks.get(0),0,agents.find(a=>a.agent_id==='jonatan')?.status);if((ph.moving||ph.interacting)&&!ph.returning&&breakActivity(0,ph).kind==='lounge')reservedSeats.push(BREAK_SPOTS[0]);}
        const visitorNav=visitorTick(visitorState,visitorMode,visitorCommand,t,visitorDt,positions,false,direction,consumeVisitorHeld(visitorHeld?.current,visitorDt),{meeting:!!meetingMap,reserved:reservedSeats});
        if(visitorNav?.location==='white'){switchRoom(true);poseVisitor(visitorNav,t,blend);renderWhite(visitorNav);return;}
        poseVisitor(visitorNav,t,blend);
        let horsePetting=visitorNav?.action==='horse';
        let autoFridge=visitorNav?.action==='fridge',autoTrash=visitorNav?.action==='trash',coffeeActive=visitorNav?.action==='coffee',waterActive=visitorNav?.action==='water',gameMode=visitorNav?.action==='tv'?'Rally':null,gameElapsed=visitorNav?.action==='tv'?visitorNav.actionTime:0;
        for(let i=0;i<sceneData.people.length;i++){
          const p=sceneData.people[i],a=agents.find(a=>a.agent_id===p.team.agent_id)||p.team;
          const status=live?a.status:'offline',working=isBusy(status),available=isAvailable(status),home=[p.home[0],p.home[1]+1.55];
          const phase=visits.get(i)||(available&&!reduced.matches?agentBreak(t-breaks.get(i),i,status):{progress:0,interacting:false,moving:false});
          const act=breakActivity(i,phase);
          const spot=phase.social?phase.spot:act.position;
          const activity=phase.game?'game':phase.meeting?'meeting':phase.soloTV?'lounge':phase.tvOff?'tvOff':phase.horse?'horse':phase.social?'talk':act.kind;
          const location=(phase.meeting||available&&!reduced.matches)&&(phase.hold||phase.moving&&!phase.returning||phase.interacting)?spot:home;
          const oldX=p.g.position.x,oldZ=p.g.position.z;
          const peerPositions=paths.map((p,j)=>p.position||HOME_SEATS[j]);const peers=navigationPeers(peerPositions,i,false);if(visitorNav)peers.push(visitorNav.position);const nav=navigate(paths[i],i,location,dt,peers);
          p.g.position.set(nav.position[0],.16,nav.position[1]);
          const targetRotation=nav.moving?nav.heading:nav.arrived&&location===spot?(phase.social?phase.face:act.rotation):0;
          const rotDelta=((targetRotation-p.g.rotation.y+Math.PI*3)%(2*Math.PI))-Math.PI;
          p.g.rotation.y+=rotDelta*blend;
          const walking=nav.moving&&!nav.arrived;const gait=nav.gait;
          const interacting=(phase.meeting||available)&&phase.interacting&&nav.arrived;
          if(interacting&&activity==="fridge"&&phase.elapsed<14)autoFridge=true;
          const napping=interacting&&activity==="nap"&&status==="idle",petting=interacting&&activity==="horse";horsePetting=horsePetting||petting;
          const onSofa=nav.seated&&isSofaSeat(nav.position);
          if(p.wasNapping&&!napping){p.body.position.set(0,-.29,0);p.body.rotation.x=0;}p.wasNapping=napping;
          const sitting=nav.seated&&!walking,atDesk=Math.hypot(nav.position[0]-home[0],nav.position[1]-home[1])<.12,workingAtDesk=working&&atDesk;const deskIdle=available&&atDesk&&sitting&&!interacting&&!reduced.matches?idleDeskMotion(t,i):{kind:"rest",amount:0};
          p.body.position.y=THREE.MathUtils.lerp(p.body.position.y,napping?.46:sitting?(onSofa?-.055:-.26):-.29+(walking?Math.abs(Math.sin(gait))*.028:0),napping?1:blend);
          p.body.rotation.x=napping?Math.PI/2:petting?.06:0;
          p.body.rotation.z=napping?0:walking?Math.sin(gait)*.026:interacting&&!reduced.matches?Math.sin(t+i)*.016:0;
          p.body.position.z=THREE.MathUtils.lerp(p.body.position.z,napping?-1.10:workingAtDesk&&sitting?-.22:0,napping?1:blend);
          p.head.rotation.y=THREE.MathUtils.lerp(p.head.rotation.y,deskIdle.kind==='look'?Math.sin(t*1.1+i)*.39:interacting&&activity==='talk'?Math.sin(t*1.5)*.2:working?Math.sin(t*.9+i)*.045:0,blend);
          p.head.rotation.x=THREE.MathUtils.lerp(p.head.rotation.x,deskIdle.kind==='phone'?.27:working?.065:interacting&&activity==='books'?.24:interacting&&activity==='talk'?Math.sin(t*3+i)*.15:0,blend); const blink=reduced.matches?1:Math.max(.08,Math.min(1,Math.abs(((t+i*.57)%4.7)-.18)*16));for(const eye of p.eyes)eye.scale.y=napping?.06:.85*blink;
          p.arms.forEach(({arm,fore},j)=>{
            let swing=walking?Math.sin(gait+j*Math.PI)*.58:0;
            let targetX=sitting?.80:swing,targetFore=sitting?.60:0;
            if(workingAtDesk&&!walking&&!reduced.matches){targetX=1.02+Math.sin(t*12+j*1.5)*.093;targetFore=.55+Math.sin(t*15+j*2)*.115;}
            else if(interacting){
              targetX=.12;targetFore=.20;
              if(activity==='coffee'||activity==='water'||activity==='snack'||activity==='fridge'){const sip=.5+.5*Math.sin(t*2.1);targetX=j===1?.65+.55*sip:.25;targetFore=j===1?.50+.90*sip:.25;}
              if(activity==='books'){targetX=.85;targetFore=.65;}
              if(activity==='talk'||activity==='meeting'){targetX=phase.speaking&&j===1?.75+Math.sin(t*4)*.44:.22;targetFore=phase.speaking?.70:.28;}
              
              if(activity==='plant'){targetX=j===1?.87+Math.sin(t*1.7)*.27:.20;targetFore=.65;}
              if(activity==='lounge'){targetX=.65;targetFore=.50;}if(activity==='tvOff'){targetX=j===1?.88+.13*Math.sin(t*5):.16;targetFore=.58;}
              if(activity==='game'){targetX=.87+Math.sin(t*8+j)*.055;targetFore=.72+Math.sin(t*11+j)*.050;}
              if(activity==='trash'){targetX=j===1?.85+Math.sin(t*2.4)*.68:.18;targetFore=.57;}
              if(activity==='horse'){targetX=j===1?.42+.12*Math.sin(t*4):.12;targetFore=.33;}
            }
            if(napping){targetX=.18;targetFore=.25;}
            if(deskIdle.kind==='phone'){targetX=j===1?1.08:.74;targetFore=j===1?1.05:.50;}
            if(deskIdle.kind==='stretch'){targetX=.75+deskIdle.amount*1.6;targetFore=.70+deskIdle.amount*.20;}
            arm.rotation.z=THREE.MathUtils.lerp(arm.rotation.z,deskIdle.kind==='stretch'?(j===0?-1:1)*deskIdle.amount*.48:0,blend);
            arm.rotation.x=THREE.MathUtils.lerp(arm.rotation.x,targetX,blend);fore.rotation.x=THREE.MathUtils.lerp(fore.rotation.x,targetFore,blend);
          });
          const reaching=workingAtDesk&&sitting&&!walking;if(reaching||petting){p.body.updateWorldMatrix(true,false);inverseBody.copy(p.body.matrixWorld).invert();}
          p.workArms.forEach(({upper,lower,hand,sign},j)=>{
            const reachArm=reaching||petting&&j===1;upper.visible=lower.visible=hand.visible=reachArm;p.arms[j].arm.visible=!reachArm;
            if(!reachArm)return;
            const mouse=j===1&&Math.sin(t*.65)>.1,keyX=mouse?.68:j===0?-.42:.12,keyZ=mouse?.58:.58;
            if(petting)destination.set(HORSE_PET_TARGET[0],HORSE_PET_TARGET[1]+.035*Math.sin(t*4),HORSE_PET_TARGET[2]+.045*Math.sin(t*4)).applyMatrix4(inverseBody);else destination.set(p.home[0]+keyX,1.83-TABLE_DROP+(reduced.matches?0:Math.max(0,Math.sin(t*13+j*2))*.025),p.home[1]+keyZ).applyMatrix4(inverseBody);
            const shoulder=p.arms[j].arm.position,elbow=elbowScratch.copy(shoulder).lerp(destination,.47);elbow.y-=.10;elbow.x+=sign*.10;
            const segment=(mesh,a,b)=>{const delta=segmentScratch.copy(b).sub(a);mesh.position.copy(a).lerp(b,.5);mesh.scale.y=Math.max(.06,delta.length());mesh.quaternion.setFromUnitVectors(axisY,delta.normalize());};
            segment(upper,shoulder,elbow);segment(lower,elbow,destination);hand.position.copy(destination);
          });
          p.legs.forEach(({leg,shin},j)=>{const stride=Math.sin(gait+j*Math.PI);leg.rotation.x=THREE.MathUtils.lerp(leg.rotation.x,sitting?1.44:walking?stride*.64:0,blend);shin.rotation.x=THREE.MathUtils.lerp(shin.rotation.x,sitting?-1.44:walking?-Math.max(0,-stride)*.84:0,blend);});
          // Ground-contact IK correction: lowest shoe touches the room floor on every standing frame.
          if(!sitting&&!napping){let low=Infinity;for(const {shin} of p.legs){const foot=shin.localToWorld(footScratch.set(0,-.44,-.09));low=Math.min(low,foot.y);}p.body.position.y+=THREE.MathUtils.clamp(.163-low,-.16,.16);}
          p.snack.visible=interacting&&(activity==='snack'||activity==='fridge');p.can.visible=interacting&&activity==='plant';
          p.mug.visible=interacting&&['coffee','water'].includes(activity);
          p.phone.visible=deskIdle.kind==='phone';p.controller.visible=interacting&&activity==='game';p.paper.visible=interacting&&activity==='trash'&&phase.elapsed<15;if(interacting&&activity==='trash')autoTrash=true;if(interacting&&phase.game){gameMode=phase.gameKind;gameElapsed=phase.elapsed;}p.droplets.visible=interacting&&activity==='plant'&&Math.sin(t*2)>0;
          p.page.rotation.z=interacting&&activity==='books'?Math.max(0,Math.sin(t*1.8))*.9:0;
          coffeeActive=coffeeActive||(interacting&&activity==='coffee');waterActive=waterActive||(interacting&&activity==='water');
          p.book.visible=interacting&&activity==='books';
          p.napShadow.visible=napping;
          p.ring.material.opacity=napping?0:selected===p.team.agent_id ? .90 : working ? .45 : 0;
          const monitorOn=deskMonitorPower(deskPowers[i],i,status,atDesk);
          p.desk.monitorLight.intensity=dark&&monitorOn?(isBusy(status)?4.7:isAvailable(status)?2.5:0):0;
          p.desk.displays.forEach(display=>{const fps=performanceMode?(display.mode==='youtube'?3:1.5):(display.mode==='youtube'?4:2),animated=isBusy(status)||isAvailable(status);const step=reduced.matches||!animated?0:Math.floor(t*fps+(i*1.618+display.j*.381)%1);const stamp=monitorOn?status+':'+step:'off';if(stamp!==display.last){if(!monitorOn)drawPoweredOff(display.canvas);else if(display.mode==="game")drawGameScreen(display.canvas,["Rally","Puzzle duel","Star arcade","Table tennis"][Math.floor(t/18)%4],step/fps,true);else if(display.mode==="portrait")drawPortraitScreen(display.canvas,status,step/fps);else drawScreen(display.canvas,i,display.j,status,step/fps);display.texture.needsUpdate=true;display.last=stamp;}});
          const label=tags.current[p.team.agent_id];
          if(label){const speech=label.querySelector('.scene-speech');const line=interacting?(phase.social?phase.line:(phase.elapsed%11<5?act.line:"")):"";if(speech){if(speech.textContent!==(line||""))speech.textContent=line||"";if(speech.hidden!==!line)speech.hidden=!line;}p.g.updateWorldMatrix(true,false);v.set(0,napping?.83:2.62+p.body.position.y,napping?.6:0).applyMatrix4(p.g.matrixWorld).project(activeCamera());putLabel(label,v);}
        }
        sceneData.horseHead.rotation.z=THREE.MathUtils.lerp(sceneData.horseHead.rotation.z,horsePetting?.10+.027*Math.sin(t*4):horseNav.moving?-.06+.045*Math.sin(horseNav.gait):horseNav.resting?-.15+.014*Math.sin(t*1.5):-.08,blend);
        sceneData.horseHead.position.y=1.36+(horsePetting?.018*Math.sin(t*4):horseNav.moving?.014*Math.sin(horseNav.gait):.008*Math.sin(t*1.8));
        renderer.domElement.dataset.horsePetting=String(horsePetting);
        sceneData.horse.updateWorldMatrix(true,false);v.set(-.12,.87,0).applyMatrix4(sceneData.horse.matrixWorld).project(activeCamera());renderer.domElement.dataset.horseScreenX=String((v.x*.5+.5)*hostW);renderer.domElement.dataset.horseScreenY=String((-v.y*.5+.5)*hostH);
        sceneData.steam.visible=coffeeActive&&!reduced.matches;sceneData.waterFlow.visible=waterActive&&!reduced.matches;
        if(coffeeActive){sceneData.steam.children.forEach((p,j)=>{const q=(t*.60+j*.26)%1;p.position.y=.08+q*.44;p.position.x=Math.sin(t*.8+j)*.035;p.scale.setScalar(.6+q*.8);p.material.opacity=(1-q)*.32;});}
        markTVActivity(loungeState,t,!!gameMode,visitorNav?.action==='tv');
        const tvStep=gameMode?Math.floor(gameElapsed*8):Math.floor(t*2),tvStamp=loungeState.power?(gameMode||'program')+':'+tvStep:'off';if(sceneData.tvStamp!==tvStamp){drawTelevision(sceneData.tvCanvas,loungeState.power,t,gameMode,gameElapsed);sceneData.tvTex.needsUpdate=true;sceneData.tvStamp=tvStamp;}
        sceneData.tvLight.intensity=dark&&loungeState.power?5:0;
        sceneData.trashLid.rotation.x=THREE.MathUtils.lerp(sceneData.trashLid.rotation.x,(manualTrash||autoTrash)?-1.22:0,blend);
        sceneData.fridgeDoor.rotation.y=THREE.MathUtils.lerp(sceneData.fridgeDoor.rotation.y,(manualFridge||autoFridge)?1.33:0,blend);
        // Refresh architectural shadows only for changed fixtures, cutaway walls
        // or lighting. Actor patches update after navigation every rendered frame.
        const cut=fpActive?'interior':(camera.position.z>=-1?'b':'s')+(camera.position.x>=-1?'l':'e');
        const door=sceneData.fridgeDoor.rotation.y,lid=sceneData.trashLid.rotation.x;
        const fixtureChanged=Math.abs(door-lastDoor)>.30||Math.abs(lid-lastLid)>.30;
        if((fixtureChanged&&t-lastShadow>=(performanceMode?.5:.18))||shadowCut!==cut){renderer.shadowMap.needsUpdate=true;lastShadow=t;shadowCut=cut;lastDoor=door;lastLid=lid;}
        // Project a low-poly silhouette from the actual animated body and limb
        // pivots. Unlike a frozen shadow map, the cast shape changes every frame.
        contactMat.opacity=rugMat.opacity=dark?.43:.67;
        let shadowError=0,floorCount=0,rugCount=0,shadowActorCount=0;
        const projectShadow=(obj,x=0,y=0,z=0)=>{
          obj.localToWorld(shadowPoint.set(x,y,z));
          const h=Math.max(0,shadowPoint.y-.171)*(dark?.58:1);
          return [shadowPoint.x-h*8/18,shadowPoint.z+h*13/18];
        };
        const shadowPatch=(a,b,width,extra=width)=>{
          const dx=b[0]-a[0],dz=b[1]-a[1],x=(a[0]+b[0])*.5,z=(a[1]+b[1])*.5,len=Math.hypot(dx,dz)+extra;
          shadowTransform.rotation.set(-Math.PI/2,0,Math.atan2(dx,dz));shadowTransform.scale.set(width,len,1);
          shadowTransform.position.set(x,.172,z);shadowTransform.updateMatrix();floorShadows.setMatrixAt(floorCount++,shadowTransform.matrix);
          if(x>-2.40-len&&x<5.30+len&&z>2.85-len&&z<7.55+len){shadowTransform.position.y=.249;shadowTransform.updateMatrix();rugShadows.setMatrixAt(rugCount++,shadowTransform.matrix);}
        };
        for(const actor of [...sceneData.people,sceneData.visitor]){
          if(!actor.g.visible)continue;
          shadowActorCount++;const g=actor.g,b=actor.body,x=g.position.x,z=g.position.z,root=[x,z];
          shadowPatch(root,root,.84,.75);
          shadowError=Math.max(shadowError,Math.abs(shadowTransform.matrix.elements[12]-x),Math.abs(shadowTransform.matrix.elements[14]-z));
          const head=projectShadow(b,0,2.02,-.04);shadowPatch(head,head,.67,.67);
          shadowPatch(projectShadow(b,0,1.08,0),projectShadow(b,0,1.65,0),.62,.52);
          if(actor.workArms?.[0]?.upper.visible){
            for(const {upper,lower} of actor.workArms){shadowPatch(projectShadow(upper,0,-.5,0),projectShadow(upper,0,.5,0),.24,.22);shadowPatch(projectShadow(lower,0,-.5,0),projectShadow(lower,0,.5,0),.23,.21);}
          }else for(const {arm,fore} of actor.arms){shadowPatch(projectShadow(arm),projectShadow(fore),.26,.23);shadowPatch(projectShadow(fore),projectShadow(fore,0,-.25,0),.23,.21);}
          for(const {leg,shin} of actor.legs){shadowPatch(projectShadow(leg),projectShadow(shin),.29,.26);shadowPatch(projectShadow(shin),projectShadow(shin,0,-.44,-.09),.28,.25);}
        }
        // The wandering horse's shadow is part of the same two live draws.
        const h=sceneData.horse;
        shadowPatch(projectShadow(h,-.55,.85,0),projectShadow(h,.28,.86,0),.66,.55);
        shadowPatch(projectShadow(h,.35,.96,0),projectShadow(sceneData.horseHead,.11,.10,0),.40,.38);
        const ponyHead=projectShadow(sceneData.horseHead,.14,0,0);shadowPatch(ponyHead,ponyHead,.48,.40);
        for(const {leg} of sceneData.horseLegs)shadowPatch(projectShadow(leg),projectShadow(leg,0,-.62,0),.17,.17);
        floorShadows.count=floorCount;rugShadows.count=rugCount;
        floorShadows.instanceMatrix.needsUpdate=rugShadows.instanceMatrix.needsUpdate=true;
        renderer.domElement.dataset.shadowOffsetError=shadowError.toFixed(5);
        renderer.domElement.dataset.shadowActors=String(shadowActorCount);
        renderer.domElement.dataset.shadowPatches=String(floorCount);
        const lightChanged=lightField.update(dark);
        if(lightChanged||!renderer.domElement.dataset.bakedStaticLights){const stats=lightField.stats();Object.assign(renderer.domElement.dataset,{lighting:'baked-volume',bakedStaticLights:String(stats.staticSources),bakedSwitchableLights:String(stats.switchableSources),bakedLightCells:String(stats.bakedCells),bakedLightMs:stats.bakeMs.toFixed(2),lightmapCompositions:String(stats.compositions),lightmapComposeMs:stats.composeMs.toFixed(2)});}
        renderCached(dark,lightChanged,performanceMode,cut);
        if(elapsed>0&&elapsed<4){frameSum+=elapsed;frameCount++;}if(t-perfAt>2&&frameCount>2){const ms=1000*frameSum/frameCount;renderer.domElement.dataset.frameMs=ms.toFixed(1);renderer.domElement.dataset.renderCalls=String(renderer.info.render.calls);renderer.domElement.dataset.triangles=String(renderer.info.render.triangles);renderer.domElement.dataset.renderDpr=renderDpr.toFixed(2);if(ms>60){setPerformanceMode(true);fastFrames=0;if(renderDpr>minDpr){renderDpr=Math.max(minDpr,renderDpr*.90);renderer.setPixelRatio(renderDpr);}}else if(ms<32){fastFrames++;if(renderDpr<maxDpr&&fastFrames>=6){renderDpr=Math.min(maxDpr,renderDpr*1.08);renderer.setPixelRatio(renderDpr);fastFrames=0;}else if(renderDpr>=maxDpr&&fastFrames>=6&&performanceMode&&t-lastPerformanceSwitch>=45){setPerformanceMode(false);fastFrames=0;}else if(renderDpr>=maxDpr&&!performanceMode){fastFrames=0;}}else fastFrames=0;perfAt=t;frameSum=0;frameCount=0;}

      }
      frame=requestAnimationFrame(draw);latest.current.onRendererChange?.('3d');
      return ()=>{disposed=true;cancelAnimationFrame(frame);observer?.disconnect();renderer.domElement.removeEventListener('webglcontextlost',onContextLost);renderer.domElement.removeEventListener('pointerdown',onDown);renderer.domElement.removeEventListener('pointermove',onMove);renderer.domElement.removeEventListener('pointerup',onUp);renderer.domElement.removeEventListener('pointercancel',cancelLook);renderer.domElement.removeEventListener('lostpointercapture',cancelLook);controls.dispose();if(whiteRoom){sceneData.room.add(sceneData.visitor.g);whiteRoom.dispose();}scene.traverse(o=>{if(o.isMesh){o.geometry?.dispose();if(o.material?.map&&o.material.map!==sceneData?.cityPortal?.texture)o.material.map.dispose();o.material?.dispose();}});sceneData?.cityPortal?.dispose();sceneData?.surfaceAtlas?.dispose();sceneData?.wallStrings?.forEach(o=>o.geometry.dispose());sceneData?.treeGlow?.geometry.dispose();sceneData?.treeGlow?.material.dispose();lightField.dispose();cacheTarget.dispose();copyGeo.dispose();copyMat.dispose();renderer.dispose();renderer.domElement.remove();world.current=null;};
    }catch(e){console.error('Office renderer:',e);setFailed(true);renderer?.dispose();renderer?.domElement.remove();return ()=>{disposed=true;cancelAnimationFrame(frame);observer?.disconnect();controls?.dispose();};}
  },[]);
  useEffect(()=>{
    const w=world.current;if(!w||!command.id)return;
    const {camera,controls}=w;if(w.fpActive())return w.fpCommand(command.kind);
    if(command.kind==='reset')return w.reset();
    if(command.kind==='in'||command.kind==='out'){camera.zoom=THREE.MathUtils.clamp(camera.zoom*(command.kind==='in'?1.15:1/1.15),.64,2.1);camera.updateProjectionMatrix();}
    if(command.kind==='left'||command.kind==='right'){let v=new THREE.Vector3().setFromMatrixColumn(camera.matrix,0).multiplyScalar(command.kind==='left'?-1:1);camera.position.add(v);controls.target.add(v);}
    controls.update();
  },[command]);
  const live=connection==='live';
  if(failed)return <OfficeFallback {...{agents,connection,selected,onSelect,dark,command,meeting,visitorMode,visitorPerspective,visitorCommand,visitorHeld,onReadNote,birthdayActive,birthdayFinal,onRoomChange}}/>;
  return <div ref={host} className="scene-container" data-visitor-location={location} role="group" aria-label={visitorMode&&visitorPerspective?'First-person visitor view of the office':'An isometric 3D office showing six AI teammate avatars and their reported statuses'}>
    {visitorMode&&visitorPerspective&&<span className="first-person-reticle" aria-hidden="true"/>}
    {location==='white'&&<div className={"white-room-caption"+(birthdayActive?" birthday-caption":"")}><b>{birthdayFinal?BIRTHDAY_WISH:birthdayActive?"HAPPY BIRTHDAY!":"THE WHITE ROOM"}</b><span>{birthdayActive?"A little celebration just for you.":"Tap a hanging note to read it."}</span><span>Walk through the return door to go back.</span><div className="tree-note-index" aria-label="Read a tree note">{TREE_NOTES.map((note,i)=><button key={note.id} style={{"--note-color":note.color}} aria-label={"Read note "+(i+1)+": "+note.title} title={note.title} onClick={()=>onReadNote(note.id)}>{i+1}</button>)}</div></div>}
    {<div className="scene-labels">
      {visitorMode&&<div ref={visitorTag} className="scene-tag visitor-tag" style={{visibility:"hidden"}}>Visitor</div>}
      {agents.map(a=>{const s=live?a.status:'offline';const busy=isBusy(s);return <div key={a.agent_id} ref={e=>{tags.current[a.agent_id]=e}} className={`scene-tag ${busy?'busy':s==='offline'?'offline':''} ${selected===a.agent_id?'selected':''}`} style={{'--status':STATUS[s]?.color,visibility:'hidden'}}><span className="scene-speech" hidden/>{busy&&<i/>}{a.display_name} · {live?STATUS[s].label:'Unknown'}</div>})}
    </div>}
  </div>;
}
