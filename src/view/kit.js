import {dress} from './uniform.js';
import haaland from './star1.js';
import salah from './star2.js';
import vini from './star3.js';
import jude from './star4.js';
import {additions} from '../players.js';
import {roster} from '../core/roster.js';
const faces={haaland,salah,vini,jude};
import {addHead} from './head.js';
import crAtlas from './cr7.js';
import atlas from './portrait.js';
import * as T from 'three';

// Cross sections in millimetres, bottom to top. One indexed mesh per rigid bone.
const material=new T.MeshLambertMaterial({vertexColors:true});
material.userData.shared=true;
function builder(parent,detail,kit){
 const dyes=[];
 function dye(role,fallback,rows,x=0,n=16){
  const first=pos.length/3;
  loft(kit?.[role]??fallback,rows,x,n);
  if(kit)dyes.push({role,first,count:pos.length/3-first});
 }
 const pos=[],rgb=[],indices=[];
 function loft(color,rows,x=0,n=16){
  if(!detail)n=Math.min(n,9);
  const tint=new T.Color(color),base=pos.length/3;
  for(const [y,w,d,z=0,offset=0] of rows){
   for(let i=0;i<n;i++){
    const a=i*2*Math.PI/n;
    pos.push((x+offset+w*Math.sin(a))/1000,y/1000,(z+d*Math.cos(a))/1000);
    rgb.push(tint.r,tint.g,tint.b);
   }
  }
  for(let r=1;r<rows.length;r++)for(let i=0;i<n;i++){
   const a=base+(r-1)*n+i,b=base+(r-1)*n+(i+1)%n;
   indices.push(a,b,a+n,b,b+n,a+n);
  }
  const top=base+n*(rows.length-1);
  for(let i=1;i<n-1;i++)indices.push(base,base+i+1,base+i,top,top+i,top+i+1);
 }
 function oval(c,x,y,z,w,h,d,n=10){
  if(!detail&&Math.min(w,h,d)<12)return;
  if(!detail)n=6;
  loft(c,(detail?[-.99,-.76,-.4,0,.4,.76,.99]:[-.94,0,.94]).map(t=>[y+t*h,w*Math.sqrt(1-t*t),d*Math.sqrt(1-t*t),z]),x,n);
 }
 function finish(){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  if(dyes.length)geo.userData.kitDyes=dyes;
  geo.setIndex(indices);geo.computeVertexNormals();
  parent.add(new T.Mesh(geo,material));
 }
 function print(x,y,w,h){
  const start=pos.length/3;
  const steps=detail?8:2;
  for(let i=0;i<=steps;i++)for(let j=0;j<=steps;j++){
   const u=x+w*(j*2/steps-1),v=y+h*(i*2/steps-1);
   const t=Math.min(1,(v-1210)/115),depth=108+19*t+Math.max(0,v-1325)/65;
   pos.push(u/1000,v/1000,-(depth*Math.sqrt(1-(u/(160+42*t))**2)+1.5)/1000);
   rgb.push(1,1,1);
   const k=start+i*(steps+1)+j;
   if(i&&j)indices.push(k-steps-2,k-1,k,k-steps-2,k,k-steps-1);
  }
 }
 return {loft,oval,dye,finish,print};
}
const ink=0x102637,lime=0xcaff61,white=0xf5fff7;
const looks={
 ...Object.fromEntries(additions.map(p=>[p.id,[p.skin,p.hair,p.boot]])),
 haaland:[0xd19a7d,0xb29466,0xbdf65c],salah:[0xa76642,0x201719,0xeaeaff],
 vini:[0x653927,0x16141a,0xcaff38],jude:[0x955d42,0x231c19,0xffffff],
 ronaldo:[0xc58665,0x211b19,0xffffff],
 mbappe:[0xa86f53,0x211b19,0xf9ffff],
 7:[0xad6749,0x291d20,0xff6845],
 10:[0xe1a077,0x392523,0xf6fff4],
 11:[0x744331,0x19161b,0xe3ff42]
};
function portrait({loft,oval},id,skin,hair){
 loft(skin,[[1460,71,67,-14],[1550,56,58,-12],[1630,57,58,-5]]);
 loft(skin,[[1566,29,33,51],[1581,52,58,29],[1610,72,82,8],[1662,83,95],[1710,82,93,-3],[1750,69,78,-4],[1777,30,42,-5]],0,24);
 const shade=new T.Color(skin).multiplyScalar(.52);
 for(const s of [-1,1]){
  oval(skin,s*82,1650,-4,13,24,14);
  oval(shade,s*87,1651,5,6,13,5);
  oval(0xf4dfce,s*32,1668,86,15,5,5);
  oval(hair,s*31,1668,90,5,5,3);
  loft(hair,[[1677,18,5,86],[1684,21,6,86],[1687,10,4,86]],s*32,8);
  oval(hair,s*78,1694,-8,10,41,44);
 }
 loft(skin,[[1633,11,9,93],[1641,14,13,100],[1678,6,6,91]],0,10);
 oval(shade,0,1613,91,23,3,4);
 loft(hair,[[1630,55,44,-56],[1687,86,80,-23],[1719,89,102,-4],[1757,79,95,-6],[1786,51,68,-9],[1793,20,30,-6]]);
 if(id===7)loft(hair,[[1715,69,48,43],[1758,84,73,33,-5],[1793,69,65,21,-18],[1809,36,36,3,-27]]);
 if(id===10)for(let i=-3;i<=3;i++)oval(hair,20*i,1735+i*6,65-i*i*3,26,41,36);
 if(id===11)for(let i=0;i<24;i++){
  const a=i*2.4,r=Math.sqrt(i/24);
  oval(hair,74*r*Math.cos(a),1798-65*r*r,89*r*Math.sin(a),26,34,28,8);
 }
}

function jersey(mesh,id,teal){
 const {loft,oval}=mesh;

 loft(teal,[[974,172,115],[1000,174,116],[1021,162,110],[1045,169,113],[1120,153,104],[1210,160,108],[1325,202,127],[1390,214,128],[1450,207,104],[1480,173,88],[1513,76,74]],0,32);
 loft(ink,[[1493,128,96],[1517,83,82]]);
 loft(lime,[[1510,103,91],[1518,85,83]]);
 for(const s of [-1,1]){
  oval(ink,s*155,1111,0,9,116,36);
  oval(lime,s*156,1459,34,61,12,25);
 }
 loft(ink,[[1335,2,3,121],[1352,21,7,118],[1384,22,7,118]],-69,8);
 oval(lime,-69,1367,125,10,11,3);
 oval(white,71,1368,120,19,5,5);
 // Back print follows the curved fabric without a rectangular backing.
 const digits={3:'1111001',6:'1011111',8:'1111111',5:'1011011',9:'1111011',4:"0110011",2:'1101101',0:'1111110',1:'0110000',7:'1110000'};
 for(const [i,d] of [...String(id)].entries()){
  const x=(id>=10&&id!==11)?(i===0?-83:22):id===11?(i===0?-64:4):0;
  for(const [k,[dx,y,w,h]] of [[0,1386,39,9],[30,1343,10,45],[30,1262,10,45],[0,1220,39,9],[-30,1262,10,45],[-30,1343,10,45],[0,1303,39,9]].entries()){
   if(digits[d][k]==='0')continue;
   mesh.print(-(x+dx),y,w,h);
  }
 }
 mesh.finish();
}
function joint(parent,x,y){
 const g=new T.Group();g.position.set(x,y,0);parent.add(g);return g;
}
// Lengths are ratios of the base rig. Height stays fixed when proportions change.
export const profiles={
 ...Object.fromEntries(additions.map(p=>[p.id,{...p,face:p.id}])),
 ...Object.fromEntries(['haaland','salah','vini','jude'].map((face,i)=>[31+i,{
  heightCm:roster[31+i][3],weightKg:[94,72,73,79][i],armLength:[1.09,1,1.01,1.06][i],
  legLength:[1.08,1,1.03,1.06][i],face,number:[9,11,7,5][i]}])),
 2:{heightCm:191,weightKg:85,armLength:1.08,legLength:1.04,face:10,number:1},
 4:{heightCm:187,weightKg:83,armLength:1.03,legLength:1.04,face:7},
 22:{heightCm:176,weightKg:72,armLength:1,legLength:1,face:10},
 24:{heightCm:186,weightKg:82,armLength:1.02,legLength:1,face:7},
 17:{heightCm:182,weightKg:78,armLength:1,legLength:1,face:7},
 21:{heightCm:179,weightKg:76,armLength:1,legLength:1,face:11},
 1:{heightCm:193,weightKg:88,armLength:1.09,legLength:1.06,face:11},
 7:{heightCm:178,weightKg:75,armLength:1.04,legLength:1.025,face:'mbappe',number:10},
 10:{heightCm:187,weightKg:83,armLength:1.045,legLength:1.045,face:'ronaldo',number:7},
 11:{heightCm:181,weightKg:72,armLength:1.02,legLength:1.03,face:11}
};
export function makeKit(body,id,profile=profiles[id]||profiles[7],detail=true,uniform){
 const sculpt=parent=>builder(parent,detail,uniform?.kit);
 const {heightCm,weightKg,armLength,legLength,face}=profile;
 const [skin,hair,boot]=looks[face]||looks[7];
 const teal=id===2||profiles[id]?.keeper?0x874bff:id===1?0xff6423:id>=17&&id<35?0xe43252:0x0ab39b;
 const width=Math.sqrt(weightKg/76*181/heightCm);
 const offset=.91*(legLength-1);
 body.scale.set(width,heightCm/(181+offset*100),width);
 const pelvis=sculpt(body);
 pelvis.dye('shorts',ink,[[857,176,109,-8],[933,184,127,-8],[995,154,102],[1030,137,91]]);
 pelvis.finish();body.children.at(-1).position.y=offset;
 const spine=joint(body,0,.98+offset),chest=joint(spine,0,-.98);
 const neck=joint(chest,0,1.52),head=joint(neck,0,.08),faceRoot=joint(head,0,-1.60);
 const torso=sculpt(faceRoot);
 if(face>=35||faces[face]||face==='mbappe'||face==='ronaldo'){
  torso.loft(skin,[[1460,89,78,-7],[1510,74,72,-12],[1540,59,62,-10],[1600,56,63,-9],[1655,61,73,-14]]);
  if(face===48)torso.oval(hair,0,1693,-120,35,36,35);
  addHead(T,faceRoot,faces[face]||(face==='ronaldo'?crAtlas:atlas),face!=='mbappe',detail,face);
  if(face==='haaland')torso.oval(hair,0,1720,-119,34,33,36);
  if(['jude','salah','vini'].includes(face)){
   const count=detail?285:14;
   const volume=face==='salah'?1.19:face==='vini'?1:.88;
   for(let i=0;i<count;i++){
    const a=i*2.4,r=Math.sqrt((i+.5)/count);
    const noise=Math.sin(i*79.31);
    const size=detail?(10+noise*3)*volume:17;
    const color=hair+(noise>.45?0x070707:noise<-.45?-0x060606:0);
    const top=1790+volume*28-(face==='salah'?60:43)*r*r;
    torso.oval(color,80*volume*r*Math.cos(a),top+noise*6,91*volume*r*Math.sin(a)-16,size,size+(face==='vini'?9:1),size,6);
   }
  }
 }else portrait(torso,face,skin,hair);
 torso.finish();
 if(uniform?.kit)dress(chest,detail,uniform);
 else jersey(sculpt(chest),profile.number??id,teal);
 const legs=[],arms=[];
 for(const s of [-1,1]){
  const hip=joint(body,s*.102,.91+offset),knee=joint(hip,0,-.422);
  hip.scale.y=legLength;
  const thigh=sculpt(hip),shin=sculpt(knee);
  thigh.loft(skin,[[-458,47,49,7],[-415,62,69,6],[-352,68,73],[-260,84,94],[-160,86,97]]);
  thigh.dye('shorts',ink,[[-248,93,103],[-193,96,113],[-93,103,124,-9],[5,98,113,-5],[44,79,92]]);
  thigh.dye('accent',lime,[[-244,96,107],[-232,97,109]]);
  if(uniform?.kit)thigh.dye('accent',teal,[[-235,7,26,-5],[-36,7,23,-4]],s*96,6);
  else thigh.oval(teal,s*96,-132,-5,8,104,24);
  thigh.finish();
  shin.loft(skin,[[-143,50,54,-13],[-64,51,56],[-12,61,65,6],[26,52,55]]);
  shin.oval(skin,0,-6,53,36,43,19);
  shin.dye('socks',0xe2f7ef,[[-424,39,43],[-350,38,44,-7],[-272,45,52,-13],[-175,61,72,-21],[-136,61,69,-18],[-92,57,61,-9]]);
  shin.dye('accent',teal,[[-126,64,71,-15],[-91,59,63,-9]]);
  shin.dye('collar',ink,[[-117,65,72,-13],[-109,64,71,-12]]);
  shin.finish();
  const ankle=joint(knee,0,-.4),shoe=sculpt(joint(ankle,0,.4));
  shoe.loft(boot,[[-468,54,132,70],[-447,59,136,70],[-422,55,125,65],[-396,49,78,23],[-376,43,49,0]]);
  shoe.loft(ink,[[-474,52,129,70],[-463,56,134,70]]);
  for(const z of [-22,103,155])for(const x of [-26,26])shoe.oval(ink,x,-479,z,8,9,9,6);
  for(let j=0;j<4;j++)shoe.oval(ink,0,-396-j*6,90+13*j,31,4,5,8);
  shoe.finish();legs.push({hip,knee,ankle});
  const shoulder=joint(chest,s*.201,1.404),elbow=joint(shoulder,0,-.294);
  shoulder.scale.y=armLength;shoulder.rotation.z=s*.155;
  const wrist=joint(elbow,0,-.245),arm=sculpt(shoulder),sleeve=sculpt(elbow),hand=detail||id<=2?sculpt(joint(wrist,0,.245)):sleeve;
  arm.loft(skin,[[-329,37,41],[-286,45,46],[-218,54,62,3],[-139,57,61]]);
  arm.dye('sleeve',teal,[[-183,67,77],[-90,72,85],[-19,76,88],[30,65,72],[57,39,50,-3,-s*14],[65,18,28,0,-s*32]]);
  arm.dye('collar',ink,[[-188,69,79],[-160,70,81]]);
  arm.dye('accent',lime,[[-178,72,83],[-171,72,83]]);
  arm.finish();
  sleeve.loft(skin,[[-263,29,32],[-206,32,36],[-98,46,51],[-54,48,53],[12,39,42]]);
  if(s===-1)sleeve.loft(white,[[-253,32,35],[-218,34,38]]);
  if(hand!==sleeve)sleeve.finish();
  hand.oval(skin,0,-291,0,28,57,43);
  hand.oval(skin,-s*17,-301,36,16,39,18);
  for(let j=0;j<4;j++)hand.oval(skin,-s*5,-335,24-16*j,17,32-j*2,11,8);
  if(id<=2||profile.keeper)hand.oval(white,0,-345,0,86,139,74);
  hand.finish();arms.push({shoulder,elbow,wrist});
 }
 return {legs,arms,spine,neck,head};
}
