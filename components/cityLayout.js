export const CITY_W=1500,CITY_H=310,CITY_ASPECT=CITY_W/CITY_H,CITY_FOV=14;
const TAN=Math.tan(CITY_FOV*Math.PI/360);
const rng=n=>{const q=Math.sin(n*127.1+31.77)*43758.5453;return q-Math.floor(q);};
export const CITY_COLORS=[['#b5c4c2','#7c9699'],['#d5c9ab','#8e9385'],['#83a8b6','#526f83'],['#c7b89f','#8c8076'],['#a6b0bd','#6c7e91'],['#a8bdae','#688c80']];
export function cityBuildings(){const list=[];const depths=[96,55,29];for(let row=0;row<3;row++){const d=depths[row],extent=d*TAN*CITY_ASPECT+14;let left=-extent,j=0;while(left<extent){const seed=900+row*131+j*13,w=d*(.052+rng(seed)*.047),gap=d*(.012+rng(seed+1)*.028),top=d*((row===2?-.018:row===1?-.005:.002)+rng(seed+2)*.070),base=-d*.165,thick=w*(.45+rng(seed+3)*.45),style=Math.floor(rng(seed+4)*CITY_COLORS.length);list.push({id:row+'-'+j,row,x:left+w/2,z:d+rng(seed+5)*3,w,h:top-base,base,top,thick,style,cap:j%3===0,antenna:j%7===0});left+=w+gap;j++;}}return list;}
export const CITY_BUILDINGS=cityBuildings();
export function projectCityPoint(x,y,z,offsetX=0,offsetY=0){const scale=CITY_H/(2*z*TAN);return [CITY_W/2+(x-offsetX)*scale,CITY_H/2-(y-offsetY)*scale];}
export function cityCameraOffset(position,zoom=1){return {x:Math.max(-7,Math.min(7,position.x*.18)),y:Math.max(-2.5,Math.min(2.5,(position.y-29)*.15+(zoom-1)*.35))};}
export function cityFallbackOffset(view){return {x:Math.max(-7,Math.min(7,-view.x*.026+(view.zoom-1)*.8)),y:Math.max(-2.5,Math.min(2.5,view.y*.013+(view.zoom-1)*.35))};}
