// Reference fits in millimetres. Temple width (radius), depth, chin height,
// eye and mouth lines, jaw taper, nose projection, cheekbone, crown lift,
// fringe direction, curl amplitude, beard length. The UV seam is at the nape.
export const fits={
 35:[79,100,232,.44,.75,.78,19,4,3,1,2,4],
 36:[82,105,248,.47,.76,.82,22,3,9,-1,3,0],
 37:[81,98,227,.49,.77,.87,17,5,7,1,5,0],
 38:[83,106,247,.39,.67,.85,18,5,1,0,1,14],
 39:[84,106,240,.45,.75,.84,21,3,6,-1,1,0],
 40:[78,107,251,.48,.76,.83,23,2,9,1,1,6],
 41:[81,103,250,.51,.76,.77,14,6,14,0,8,0],
 42:[78,102,235,.49,.77,.82,18,3,12,-1,5,0],
 43:[78,104,237,.45,.74,.76,19,4,4,0,2,4],
 44:[85,108,258,.45,.70,.87,21,4,13,1,5,12],
 45:[77,103,244,.46,.73,.80,22,3,9,1,2,8],
 46:[81,102,239,.48,.76,.79,15,6,10,-1,2,0],
 47:[79,105,245,.50,.76,.80,19,2,11,1,2,3],
 48:[82,107,239,.43,.75,.84,18,5,2,0,1,4],
 49:[80,105,243,.48,.76,.81,22,3,7,-1,2,0]
};
const bell=(x,y)=>Math.exp(-x*x-y*y);
export function sculptFace(id,u,t){
 const [w,d,h,eyes,lips,jaw,nose,cheek,lift,sweep,curl,beard]=fits[id];
 const a=2*Math.PI*(u-.5),c=Math.cos(a),s=Math.sin(a);
 const cap=Math.sqrt(Math.max(0,1-Math.max(0,1-t/.36)**2));
 const lower=Math.max(0,(t-.60)/.40);
 const width=cap*(1-(1-jaw)*lower**1.34)*Math.sqrt(Math.max(0,1-Math.max(0,(t-.81)/.19)**2));
 const hair=Math.max(0,1-t/(.30-.17*c));
 const locks=hair*(curl*Math.sin(21*a+54*t)*Math.sin(13*a-57*t)*cap+lift*(1+sweep*s*.55*cap));
 let x=w*s*width+s*locks;
 const y=1810-h*t+locks-beard*lower**3;
 const recess=1-Math.sqrt(Math.max(0,1-Math.max(0,(t-.574)/.426)**1.4));
 let z=-10+d*(c*cap*(1-recess)+recess*.79)+locks*c;
 if(c>0){
  const eye=Math.abs(x)-.44*w;
  const tip=eyes+(lips-eyes)*.61;
  z+=c*(1-c)*34+cheek*bell(eye/28,(t-eyes-.11)/.074);
  z-=8*bell(eye/21,(t-eyes)/.044);
  z+=nose*(.79*bell(x/17,(t-tip)/.048)+.39*bell(x/13,(t-tip+.07)/.096));
  z+=8*bell(x/32,(t-lips)/.059)+10*bell(x/36,(t-.92)/.06);
 }
 x+=Math.sign(s)*14*bell((z+10)/19,((t-eyes-.10)/.118)**2);
 return [x*.001,y*.001,z*.001];
}
