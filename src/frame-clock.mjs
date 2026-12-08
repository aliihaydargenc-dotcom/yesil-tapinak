export function createFrameClock({step=1/60,maxSteps=3}={}) {
  let last=null, accumulator=0;
  return {
    reset(ts=null){last=ts; accumulator=0;},
    advance(ts,update){
      if(!Number.isFinite(ts))return 0;
      if(last===null||ts<last){last=ts;accumulator=0;return 0;}
      accumulator=Math.min(step*maxSteps,accumulator+(ts-last)/1000);last=ts;
      let count=0;
      while(count<maxSteps && accumulator+1e-9>=step){
        update(step);accumulator=Math.max(0,accumulator-step);count++;
      }
      return count;
    }
  };
}
