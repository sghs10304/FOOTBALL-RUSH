import {BALL, FIELD, clamp} from './config.js';

export function passPlan(ball, receiver, action, modifier, power) {
  const through = action === 'through';
  const high = action === 'cross' || (through && modifier === 'lob');
  const driven = action === 'pass' && modifier === 'drive';
  const x = clamp(receiver.x + receiver.vx * .18, -19, 19);
  const z = clamp(receiver.z - (through ? 2.5 + 2 * power : 0), -32, 32);
  const dx = x - ball.x, dz = z - ball.z;
  const distance = Math.hypot(dx, dz);
  let speed = clamp(distance * BALL.rollingDrag + (driven ? 10 : 4) + power * 4, 8, driven ? 31 : 26);
  let loft = 0;
  if (high) {
    // First landing at the receiving point, allowing for exponential air drag.
    const flight = clamp(distance / 15 + .38 - power * .14, .7, 2);
    loft = BALL.gravity * flight / 2;
    speed = Math.min(BALL.maxSpeed, distance * BALL.drag / -Math.expm1(-BALL.drag * flight));
  }
  return {aim:Math.atan2(dx,dz),speed,loft,spin:0,x,z};
}

export function shotPlan(ball, aim, modifier, power) {
  const curve = modifier === 'curve', chip = modifier === 'chip';
  const speed = (11 + 21 * Math.max(.08,power)) * (curve ? .92 : chip ? .73 : 1);
  const distance = Math.max(.5, FIELD.length / 2 + ball.z);
  const side = Math.sign(ball.x) || 1;
  const corner = Math.abs(Math.sin(aim)) > .4 ? Math.sign(Math.sin(aim)) * 2.5 : 0;
  // Guide forward shots into the goal mouth. Backward shots remain manual.
  const forward = Math.cos(aim) < -.4;
  if (forward) aim = Math.atan2(corner - ball.x, -distance);
  const spin = curve ? -side * .82 : 0;
  if (curve && forward) {
    const t = Math.min(2.5, Math.hypot(distance,corner-ball.x)/speed);
    aim += spin * .42 * (1 + Math.expm1(-t)/t);
  }
  return {aim,speed,loft:chip ? 7.6 : curve ? 3.5 : 1.6 + power * 1.8,spin};
}
