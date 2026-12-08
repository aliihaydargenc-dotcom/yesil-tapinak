// A controlled elemental combo: fire + frost on a direct unit strike, at most once per 1.5 simulation seconds.
export function thermalShock(enemy,effective,time,source){
 if(!source||!(enemy.burnTimer>0)||!(enemy.stunTimer>0||enemy.slowTimer>0)||time<(enemy.nextThermalShockAt||0))return 0;
 return Math.max(0,Math.min(enemy.isBoss?35:80,Math.round(effective*(enemy.isBoss?.06:.12))));
}
