// Component durability is independent: a tyre only fails after four points
// of damage on THAT tyre, not four hits scattered across the car.
export const WHEEL_HP=4;
export const CHASE_DURABILITY=Object.freeze({
 regular:Object.freeze({body:10,driver:5,commander:1}),
 boss:Object.freeze({body:30,driver:5,commander:15}),
});
export const chaseDurability=boss=>CHASE_DURABILITY[boss?'boss':'regular'];
export function initChaseDurability(car) {
 const hp=chaseDurability(car.bossVehicle);
 car.carMaxHp=car.carHp=hp.body;car.driverMaxHp=car.driverHp=hp.driver;
 car.wheelHp=[WHEEL_HP,WHEEL_HP,WHEEL_HP,WHEEL_HP];
 return car;
}
export function damageChaseHealth(car,hit){
 const damage=Math.max(0,Number(hit.damage??1)||0), hp=chaseDurability(car.bossVehicle);
 if(!Number.isFinite(car.carHp))car.carHp=hp.body;
 if(!Number.isFinite(car.driverHp))car.driverHp=hp.driver;
 if(!car.wheelHp)car.wheelHp=[WHEEL_HP,WHEEL_HP,WHEEL_HP,WHEEL_HP];
 if(hit.zone==='wheel'){
   if(car.bossVehicle)return {wrecked:false,partBroken:false,remaining:WHEEL_HP,max:WHEEL_HP,immune:true};
   const i=Number.isInteger(hit.wheelIndex)?hit.wheelIndex:-1;
   if(i<0||i>=car.wheelHp.length)return {wrecked:false,partBroken:false,remaining:null};
   car.wheelHp[i]=Math.max(0,car.wheelHp[i]-damage);
   const partBroken=car.wheelHp[i]===0;
   if(partBroken)car.carHp=0;
   return {wrecked:car.carHp<=0,partBroken,remaining:car.wheelHp[i],max:WHEEL_HP};
 }
 if(hit.zone==='driver'){
   if(car.bossVehicle)return {wrecked:false,partBroken:false,remaining:car.driverHp,max:hp.driver,immune:true};
   car.driverHp=Math.max(0,car.driverHp-damage);
   const partBroken=car.driverHp===0;if(partBroken)car.carHp=0;
   return {wrecked:car.carHp<=0,partBroken,remaining:car.driverHp,max:car.driverMaxHp||hp.driver};
 }
 car.carHp=Math.max(0,car.carHp-damage);
 return {wrecked:car.carHp<=0,partBroken:car.carHp===0,remaining:car.carHp,max:car.carMaxHp||hp.body};
}

export const CONVOY_PHASES=3;
export function convoyGroup(index,count){
 if(index===0)return -1;
 return Math.min(CONVOY_PHASES-1,Math.floor((index-1)*CONVOY_PHASES/Math.max(1,count-1)));
}
export function canRetreatConvoy(phase,actor){
 return !!actor&&!actor.down&&!actor.chaseRetreating&&phase<CONVOY_PHASES-1;
}
export function convoyRetreatOffset(t){const u=Math.min(1,Math.max(0,t/3.4));return 52*u*u*(3-2*u);}
