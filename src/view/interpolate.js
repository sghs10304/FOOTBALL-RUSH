// Draw between the last two fixed steps so motion stays even when frames and ticks drift.
const teams=['players','rivals'],solo=['ball','keeper','homeKeeper'];
const pick=o=>o&&{id:o.id,x:o.x,y:o.y,z:o.z,yaw:o.yaw};

export function capture(s){
 const out={};
 for(const k of teams)out[k]=s[k].map(pick);
 for(const k of solo)out[k]=pick(s[k]);
 return out;
}
function mix(a,b,t){
 if(!a||!b||a.id!==b.id||Math.abs(b.x-a.x)+Math.abs(b.z-a.z)>2)return b;
 const out={...b};
 for(const k of ['x','y','z'])if(b[k]!=null)out[k]=a[k]+(b[k]-a[k])*t;
 if(b.yaw!=null)out.yaw=a.yaw+Math.atan2(Math.sin(b.yaw-a.yaw),Math.cos(b.yaw-a.yaw))*t;
 return out;
}
export function blend(before,s,t){
 if(!before)return s;
 const out={...s};
 for(const k of teams)out[k]=s[k].map((p,i)=>mix(before[k][i],p,t));
 for(const k of solo)out[k]=mix(before[k],s[k],t);
 return out;
}
