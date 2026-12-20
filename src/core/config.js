// All units are metres, seconds, radians. Simulation never imports the renderer.
export const FIELD = Object.freeze({ width:42, length:68, goalWidth:7.32, goalHeight:2.44, goalDepth:2.2 });
export const BALL = Object.freeze({ radius:.155, gravity:9.81, bounce:.55, drag:.12, rollingDrag:.78, maxSpeed:34 });
export const PLAYER = Object.freeze({ speed:5.8, sprintSpeed:8.7, acceleration:18, braking:25, controlRadius:1.35, staminaDrain:24, staminaRecovery:18 });
export const STEP = 1/60;
export const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
