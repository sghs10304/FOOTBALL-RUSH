import {clamp} from './config.js';
import {stat} from './ratings.js';

// Stamina is available for the next burst. Load builds over a half and
// affects recovery only. Neither meter disables movement or skills.
export function fatigue(p){
 const t=clamp(1-(p.stamina??100)/42,0,1);
 return t*t*(3-2*t);
}
export function spend(p,cost){
 const fitness=stat(p,'endurance')/80;
 p.stamina=Math.max(0,p.stamina-cost/fitness);
 if(p.role)p.load=Math.min(100,(p.load||0)+cost*.07/fitness);
}
export function recover(p,dt,rate=23){
 const fitness=stat(p,'endurance')/80;
 p.stamina=Math.min(100,p.stamina+dt*rate*fitness*(1-.22*(p.load||0)/100));
}
export function exert(p,speed,top,dt,cut,start){
 const ratio=clamp(speed/top,0,1.12);
 // Below a sprint, replenish even while tracking back or close dribbling.
 const work=clamp((ratio-.64)/.36,0,1);
 const rate=6.35*ratio**2.25*work;
 if(rate)spend(p,rate*dt);
 if(ratio<.78)recover(p,dt,Math.min(1,(.78-ratio)/.12)*(25-11*Math.min(1,ratio/.6)));
 if(start)spend(p,.6);
 if(cut)spend(p,.7);
}
