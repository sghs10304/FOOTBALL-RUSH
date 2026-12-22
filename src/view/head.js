import {sculptFace} from '../playerHeads.js';
const textures=new Map();
import {shape} from './ronaldo.js';
// Cross sections from the supplied front and profile references.
// Image row, half width, front and back contours in reference pixels.
const sections=[
 [8,1,1260,1261],[12,39,1220,1300],[26,82,1175,1360],
 [50,110,1142,1410],[82,130,1111,1448],[114,141,1099,1473],
 [150,146,1093,1488],[175,146,1087,1490],[194,145,1096,1489],
 [212,144,1104,1485],[232,143,1096,1480],[255,141,1091,1474],
 [277,137,1093,1464],[295,133,1081,1454],[317,129,1084,1438],
 [330,125,1081,1410],[343,121,1086,1373],[353,116,1083,1330],
 [367,109,1094,1280],[382,101,1090,1250],[400,88,1089,1220],
 [415,68,1096,1192],[428,42,1110,1171],[434,16,1130,1156],[435,0,1141,1141]
];
export function surface(u,y){
 const i=Math.max(1,sections.findIndex(a=>a[0]>=y));
 const a=sections[i-1],b=sections[i],t=(y-a[0])/(b[0]-a[0]);
 const [,w,f,r]=a.map((n,j)=>n+(b[j]-n)*t);
 const theta=(u-.5)*Math.PI*2,cos=Math.cos(theta);
 let x=w*Math.sin(theta);
 const bell=(a,b)=>Math.exp(-(a*a+b*b));
 let z=(f+r)/2-(r-f)/2*cos;
 if(cos>0){
  // Flatter cheeks, recessed sockets and a separate nasal bridge.
  z-=cos*(1-cos)*59;
  z+=10*bell((Math.abs(x)-65)/30,(y-206)/18);
  z-=27*bell(x/34,(y-270)/23)+15*bell(x/25,(y-244)/42);
  z-=15*bell(x/44,(y-333)/21);
 }
 if(Math.abs(cos)<.56)x+=Math.sign(x)*17*bell((z-1312)/31,(y-257)/40);
 return {x,z,cos};
}
export function addHead(T,chest,atlas,cr=false,detail=true,name){
 if(name>=35)return fittedHead(T,chest,name,detail);
 const pos=[],uv=[],indices=[],n=detail?80:24,rows=detail?68:22;
 for(let i=0;i<=rows;i++)for(let j=0;j<=n;j++){
  if(cr){
   const y=12+317*i/rows,{x,z}=shape(j/n,y);
   const width=({haaland:1.09,salah:1.02,vini:1.05,jude:.98})[name]||1;
   pos.push(x*width*.00075,1.81-(y-12)*.00078,(953-z)*.00075);
  }else{
   const y=8+427*i/rows,{x,z}=surface(j/n,y);
   pos.push(x*.00055,1.81-(y-8)*.00058,(1272-z)*.00055);
  }
  uv.push(j/n,1-i/rows);
  const k=i*(n+1)+j;
  if(i&&j)indices.push(k-n-2,k-1,k,k-n-2,k,k-n-1);
 }
 const mesh=new T.BufferGeometry();
 mesh.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 mesh.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 mesh.setIndex(indices);mesh.computeVertexNormals();
 if(!textures.has(name))textures.set(name,new T.TextureLoader().load(atlas));
 const texture=textures.get(name);
 texture.colorSpace=T.SRGBColorSpace;
 const face=new T.Mesh(mesh,new T.MeshBasicMaterial({map:texture}));
 face.userData.freeHead=()=>face.material.dispose();
 chest.add(face);
}

// Both detail levels share one lazily loaded atlas. The material owns a lease
// on its LOD geometry so match and studio instances can coexist independently.
const heads=new Map();
function fittedHead(T,parent,id,detail){
 if(!heads.has(id)){
  const texture=new T.TextureLoader().load(new URL('../../art/faces/head-'+id+'.svg',import.meta.url).href);
  texture.colorSpace=T.SRGBColorSpace;
  const material=new T.MeshBasicMaterial({map:texture});
  material.userData.shared=true;
  heads.set(id,{texture,material,levels:new Map()});
 }
 const {texture,material,levels}=heads.get(id);
 if(!levels.has(detail)){
  const n=detail?80:24,rows=detail?64:20,pos=[],uv=[],index=[];
  for(let i=0;i<=rows;i++)for(let j=0;j<=n;j++){
   pos.push(...sculptFace(id,j/n,i/rows));
   uv.push(j/n,1-i/rows);
   const k=i*(n+1)+j;
   if(i&&j)index.push(k-n-2,k-1,k,k-n-2,k,k-n-1);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  geometry.userData.shared=true;
  levels.set(detail,{geometry,uses:0});
 }
 const level=levels.get(detail);
 level.uses++;
 const face=new T.Mesh(level.geometry,material);
 face.userData.freeHead=()=>{
  delete face.userData.freeHead;
  if(--level.uses>0)return;
  level.geometry.dispose();levels.delete(detail);
  if(!levels.size){material.dispose();texture.dispose();heads.delete(id);}
 };
 face.name='head-'+id;
 parent.add(face);
}
