// One budget for all hostile aiming and firing, including specialist enemies.
import {difficultyRules} from './difficulty.js?v=sv107';
import {DANGER_MARKER_LEAD,DANGER_LEAD,VCOP_SHOOT_TIME} from './config.js?v=sv112';
export const MAX_AIMERS = 3; // default (Normal)
// A completed damaging/blocked shot creates a global hand-off interval.
// Existing aims can finish, but no empty slot is filled until the wait ends.
export function aimHandoffDelay(mode, random = Math.random) {
  return mode==='chase' ? 2+2*random() : mode==='vcop' ? 1+random() : 0;
}
export function stepAimHandoff(wait,dt) { return Math.max(0,(wait||0)-dt); }
export function recordAimHandoff(wait,mode,random=Math.random) {
  return Math.max(wait||0,aimHandoffDelay(mode,random));
}
export const CHASE_AIM_MULTIPLIER = 2;
export const chaseAimSeconds = seconds => seconds * CHASE_AIM_MULTIPLIER;
export const rocketCommander=c=>!!(c?.rocketChaseBoss||c?.rpgBoss);
export const isRocketActor=c=>!!(c?.rpgBoss||c?.rocketTrooper||c?.rocketChaseBoss);
// The added second is on the actual lock, not just the warning animation.
export function rocketLockSeconds(actor, mode, base){
  if(!isRocketActor(actor))return base;
  if(actor.rpgBoss)return 4.25;
  if(actor.rocketChaseBoss)return 3.8;
  return (base??(mode==='vcop'?VCOP_SHOOT_TIME:mode==='chase'?chaseAimSeconds(2.7):DANGER_LEAD))+1;
}
export function chasePeekFuse(actor, random = Math.random) {
  if (actor.mountedGunner) return chaseAimSeconds(2.7);
  return rocketLockSeconds(actor,'chase',chaseAimSeconds(actor.role === 'sniper' ? 1.8 + random() * .55 : 1.6 + random() * 2.6));
}
export function aimPriority(c) {
  return c.role === 'boss' || c.mountedGunner || c.rocketChaseBoss ? 2 : c.role === 'subboss' ? 1 : 0;
}
export function eligibleAim(c, {mode, section = 0, transition = false, awake = true, canSee = () => true} = {}) {
  if (transition || !c || !c.isTarget || c.down || c.escaped || c.pendingChase || c.chaseRetreating || c.pendingRoof || c.roofSheltered || c.roofEntering || c.hidden ||
      c.car || c.role === 'car' || c.role === 'contract' || c.aimWait > 0 ||
      c.coverMotion || c.runT > 0 || c.bossMove || c.bossRetreatMove ||
      c.bossWaitingClear || c.bossRetreating || c.vcopEntering ||
      c.coverState === 'run' || (c.hasCover && c.coverState === 'cover' && !c.popUp)) return false;
  if (mode === 'sniper' && !awake && c.role !== 'boss') return false;
  if (mode === 'vcop' && (c.roadGroup != null && c.roadGroup !== section ||
      c.hasCover && !c.sceneReady && c.role !== 'boss')) return false;
  if (c.shotgunner && (!c.sceneReady || !c.rushClose || c.rushWait > 0)) return false;
  return canSee(c);
}
export function releaseAimSlot(c) {
  c.aimSlot = false;
  c.vcopAimOn = false;
  c.aimQueueTime = 0;
}
export function selectAimSlots(chars, context, dt, onGrant = () => {}) {
  const ready = [];
  for (const c of chars) {
    if (!eligibleAim(c, context)) {
      c.aimSlot = false; c.vcopAimOn = false; c.aimQueueTime = 0;
      continue;
    }
    // Sniper awareness timers can prepare in parallel, but only a granted
    // shooter can begin their active countdown or fire.
    if (context.mode === 'sniper' && !aimPriority(c) && !isRocketActor(c) && Number.isFinite(c.aimT) &&
        c.aimT > context.dangerLead) {
      c.aimT = Math.max(context.dangerLead, c.aimT - dt);
      c.aimSlot = false; c.vcopAimOn = false;
      continue;
    }
    c.aimQueueTime = (c.aimQueueTime || 0) + dt;
    ready.push(c);
  }
  // The boss's reservation displaces a regular immediately when eligible.
  // Existing holders otherwise retain their slots; oldest queued rivals
  // receive the next vacant slot, rather than favouring list order forever.
  ready.sort((a,b) => aimPriority(b)-aimPriority(a) ||
    Number(!!b.aimSlot)-Number(!!a.aimSlot) || b.aimQueueTime-a.aimQueueTime);
  // During the hand-off no new actor (even a returning boss) may start
  // aiming. Once it expires, boss priority immediately applies again.
  const pool = context.handoffWait > 0 ? ready.filter(c=>c.aimSlot) : ready;
  const chosen = pool.slice(0, difficultyRules(context.difficulty).maxAim), selected = new Set(chosen);
  const newHolders = chosen.filter(c => !c.aimSlot);
  for (const c of chars) {
    c.aimSlot = selected.has(c);
    c.vcopAimOn = context.mode === 'vcop' && c.aimSlot;
    if (c.aimSlot) c.aimQueueTime = 0;
  }
  for (const c of newHolders) onGrant(c, chosen);
  return chosen;
}

// Qualitative arcade threat tell: a small amber muzzle cue while aiming,
// then a bright red danger cue for the final DANGER_MARKER_LEAD seconds
// before the actual damaging round. Timing stays exactly the same; this
// function only controls presentation.
export function arcadeThreatVisual(aimT, span) {
  const seconds=Math.max(0,Number(aimT)||0);
  const lead=DANGER_MARKER_LEAD;
  const urgent=seconds<=lead,elapsed=Math.max(0,lead-seconds),intensity=urgent?elapsed/lead:0;
  // Integral of rising frequency: phase remains continuous as pulses speed up.
  const hz=1.35+2.65*intensity;
  const phase=2*Math.PI*(1.35*elapsed+2.65*elapsed*elapsed/(2*lead));
  return {urgent,intensity,hz,pulse:.5+.5*Math.cos(phase)};
}
