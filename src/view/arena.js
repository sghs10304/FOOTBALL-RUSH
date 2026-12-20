import * as T from 'three';
import {FIELD} from '../core/config.js';
const material=(color)=>new T.MeshStandardMaterial({color,roughness:.85});
const basic=(color)=>new T.MeshBasicMaterial({color});
const boxGeo=new T.BoxGeometry(1,1,1);
function box(parent,mat,x,y,z,w,h,d){const m=new T.Mesh(boxGeo,mat);m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m;}
function lines(parent,coords,color=0xf4f9ef){const geometry=new T.BufferGeometry().setFromPoints(coords.map(([x,z])=>new T.Vector3(x,.027,z)));const line=new T.Line(geometry,new T.LineBasicMaterial({color}));parent.add(line);}
function rect(parent,x1,z1,x2,z2){lines(parent,[[x1,z1],[x2,z1],[x2,z2],[x1,z2],[x1,z1]]);}
function circle(parent,x,z,r){const c=[];for(let i=0;i<=64;i++){const a=i/64*Math.PI*2;c.push([x+Math.sin(a)*r,z+Math.cos(a)*r]);}lines(parent,c);}
export function buildArena(scene){
 const w=FIELD.width,l=FIELD.length,hw=w/2,hl=l/2,stadium=new T.Group();scene.add(stadium);
 const turf=[material(0x28794c),material(0x226d43)];const ground=material(0x142b2c),wall=material(0x243c46),trim=material(0x46616a),seat=material(0x35545d),neon=basic(0xbaf967);
 box(stadium,ground,0,-.22,0,w+14,.4,l+14);
 for(let i=0;i<12;i++)box(stadium,turf[i%2],0,-.025,-hl+(i+.5)*l/12,w,.05,l/12);
 rect(stadium,-hw,-hl,hw,hl);lines(stadium,[[-hw,0],[hw,0]]);circle(stadium,0,0,5);circle(stadium,0,0,.11);
 for(const s of [-1,1]){
  rect(stadium,-10,s*hl,10,s*(hl-11));rect(stadium,-5,s*hl,5,s*(hl-4));circle(stadium,0,s*(hl-7),.11);
  const z=s*hl,back=z+s*FIELD.goalDepth,goalMat=basic(0xf5fff6);
  for(const x of [-FIELD.goalWidth/2,FIELD.goalWidth/2]){box(stadium,goalMat,x,FIELD.goalHeight/2,z,.12,FIELD.goalHeight,.12);box(stadium,goalMat,x,.06,(z+back)/2,.10,.12,FIELD.goalDepth);box(stadium,goalMat,x,FIELD.goalHeight/2,back,.07,FIELD.goalHeight,.07);}
  box(stadium,goalMat,0,FIELD.goalHeight,z,FIELD.goalWidth,.12,.12);box(stadium,goalMat,0,FIELD.goalHeight,back,FIELD.goalWidth,.08,.08);
  const net=[];for(let i=0;i<=18;i++){let x=-FIELD.goalWidth/2+i*FIELD.goalWidth/18;net.push(x,0,back,x,FIELD.goalHeight,back,x,FIELD.goalHeight,back,x,FIELD.goalHeight,z);}for(let i=0;i<=7;i++){let y=i*FIELD.goalHeight/7;net.push(-FIELD.goalWidth/2,y,back,FIELD.goalWidth/2,y,back);for(const x of [-FIELD.goalWidth/2,FIELD.goalWidth/2])net.push(x,y,z,x,y,back);}
  const ng=new T.BufferGeometry();ng.setAttribute('position',new T.Float32BufferAttribute(net,3));stadium.add(new T.LineSegments(ng,new T.LineBasicMaterial({color:0x9abdb5,transparent:true,opacity:.65})));
  box(stadium,wall,0,.8,s*(hl+5),w+12,1.6,.5);
  for(let row=0;row<5;row++)box(stadium,row%2?seat:wall,0,.5+row*.54,s*(hl+5.8+row*.70),w+12,1+row*1.08,.68);
  box(stadium,neon,0,1.67,s*(hl+4.72),w+12,.07,.05);
 }
 for(const side of [-1,1]){
  box(stadium,wall,side*(hw+2.1),.75,0,.6,1.5,l+8);
  box(stadium,neon,side*(hw+1.77),1.54,0,.07,.06,l+8);
  for(let row=0;row<6;row++)box(stadium,row%2?seat:wall,side*(hw+3.3+row*.83),.5+row*.45,0,.8,1+row*.9,l+9);
  for(const z of [-hl*.75,0,hl*.75]){
   box(stadium,trim,side*(hw+8.2),5.6,z,.28,11.2,.28);
   box(stadium,wall,side*(hw+8.2),11.2,z,1.2,.65,3.3);
   box(stadium,basic(0xd9f7e5),side*(hw+7.56),11.2,z,.09,.38,2.9);
  }
 }
 return stadium;
}
