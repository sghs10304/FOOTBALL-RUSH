import * as T from 'three';
import {gates,halfWidth} from '../core/course.js';

export function courseMarkers(scene){
 const cone=new T.CylinderGeometry(.055,.17,.52,10);
 const stripe=new T.CylinderGeometry(.10,.12,.085,10);
 const line=new T.BoxGeometry(halfWidth*2,.012,.10);
 const white=new T.MeshBasicMaterial({color:0xf3fffa});
 const markers=gates.map(({x,z})=>{
  const group=new T.Group(),paint=new T.MeshBasicMaterial();
  group.position.set(x,.04,z);scene.add(group);
  for(const sign of [-1,1]){
   const post=new T.Mesh(cone,paint),band=new T.Mesh(stripe,white);
   post.position.set(sign*halfWidth,.26,0);band.position.set(sign*halfWidth,.32,0);
   group.add(post,band);
  }
  group.add(new T.Mesh(line,paint));
  return {group,paint};
 });
 return course=>markers.forEach(({group,paint},i)=>{
  group.visible=!!course&&i>=course.next;
  if(group.visible)paint.color.setHex(i===course.next?(course.miss?0xff544b:0xd6ff36):0x76c6db);
 });
}
