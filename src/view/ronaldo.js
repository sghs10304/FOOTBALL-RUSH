// Cross sections measured against the supplied neutral front and side views.
// y, temple/jaw radius, front and back contour in the profile image.
const rings=[
 [12,0,973,973],[16,35,922,1020],[26,65,876,1051],[45,88,858,1077],
 [65,98,853,1091],[90,107,846,1107],[115,111,841,1112],
 [132,111,830,1113],[147,110,832,1111],[160,107,845,1111],
 [182,103,840,1106],[201,101,834,1099],[222,98,816,1086],
 [241,94,813,1073],[257,92,816,1064],[275,89,824,1047],
 [289,83,822,1006],[305,68,825,956],[319,49,837,918],[326,27,859,900],[329,0,878,878]
];
export function shape(u,y){
 const i=Math.max(1,rings.findIndex(r=>r[0]>=y)),a=rings[i-1],b=rings[i];
 const [,w,front,back]=a.map((v,k)=>v+(b[k]-v)*(y-a[0])/(b[0]-a[0]));
 const theta=(u-.5)*Math.PI*2,c=Math.cos(theta);
 let x=w*Math.sin(theta),z=front+(back-front)*(1-c)/2;
 const bell=(a,b)=>Math.exp(-a*a-b*b);
 if(c>0){
  z-=c*(1-c)*55;
  z+=9*bell((Math.abs(x)-46)/21,(y-158)/13);
  z-=35*bell(x/18,(y-205)/17)+18*bell(x/13,(y-177)/35);
  z-=7*bell(x/34,(y-249)/15)+8*bell((Math.abs(x)-52)/34,(y-190)/24);
  z-=6*bell(x/35,(y-300)/14);
 }
 if(Math.abs(c)<.6)x+=Math.sign(x)*23*bell((z-989)/24,(y-201)/35);
 return {x,z,c};
}
