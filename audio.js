/* Original, pre-rendered Foley-style effects: shaped noise, impacts and resonances.
 * No speech, pitch-gliding buzzers, external music or runtime oscillator stacks. */
(() => {
  'use strict';
  function build(ctx) {
    let seed=43619;
    const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)*2-1;
    const sr=ctx.sampleRate;
    const result={};
    function make(key,duration,fn){
      const b=ctx.createBuffer(1,Math.ceil(duration*sr),sr),a=b.getChannelData(0);
      let low=0,mid=0,prev=0;
      for(let i=0;i<a.length;i++){
        const t=i/sr,n=rand();low+=.025*(n-low);mid+=.22*(n-mid);
        const high=n-mid; const body=fn(t,low,mid,high,prev);
        const edge=Math.min(1,t/.003,(duration-t)/.025);
        a[i]=Math.tanh(body*1.3)*Math.max(0,edge);prev=n;
      }
      result[key]=b;
    }
    const hit=(t,f,d)=>Math.sin(2*Math.PI*f*t)*Math.exp(-t*d);
    const pulse=(t,at,d)=>t<at?0:Math.exp(-(t-at)*d);
    const wind=(t,d)=>Math.sin(Math.PI*Math.min(1,t/d))**2*(t<d?1:0);
    make('staff',.24,(t,l,m,h)=>.68*m*Math.exp(-t*25)+.5*hit(t,110,28)+.18*hit(t,210,37));
    make('metal',.30,(t,l,m,h)=>.65*h*Math.exp(-t*65)+.20*hit(t,790,22)+.14*hit(t,1160,35)+.4*hit(t,145,28));
    make('arrow',.19,(t,l,m,h)=>.64*h*wind(t,.14)+.26*m*pulse(t,.055,46)+.14*hit(t,195,43));
    make('slash',.25,(t,l,m,h)=>.8*h*wind(t,.18)+.25*m*pulse(t,.13,28)+.18*hit(t,290,26));
    make('fire',.48,(t,l,m,h)=>.65*l*Math.exp(-t*9)+.64*m*Math.exp(-t*12)+.32*h*Math.exp(-t*21)+.15*hit(t,60,16));
    make('thunder',1.05,(t,l,m,h)=>.9*h*pulse(t,.008,65)+.75*m*pulse(t,.07,24)+1.6*l*Math.exp(-t*4)+.45*hit(t,47,4)+.35*hit(t,86,6)+.28*m*pulse(t,.25,12));
    make('frost',.85,(t,l,m,h)=>.47*h*wind(t,.32)+.46*m*pulse(t,.20,22)+.18*h*pulse(t,.43,34)+.12*hit(Math.max(0,t-.20),598,7)*Number(t>.20)+.09*hit(Math.max(0,t-.26),976,8)*Number(t>.26));
    make('dragon',1.12,(t,l,m,h)=>1.25*l*wind(t,.7)+.64*m*wind(t,.55)+.87*h*pulse(t,.35,15)+.4*hit(Math.max(0,t-.35),58,5)*Number(t>.35));
    make('magic',.3,(t,l,m,h)=>.50*m*wind(t,.19)+.12*hit(t,420,14)+.07*hit(t,670,17));
    make('chime',.26,(t,l,m,h)=>.10*hit(t,520,12)+.07*hit(t,810,16)+.12*h*Math.exp(-t*70));
    make('coin',.22,(t,l,m,h)=>.14*hit(t,640,23)+.07*hit(t,1035,25)+.18*h*pulse(t,.08,60));
    make('boss',.6,(t,l,m,h)=>.85*l*wind(t,.5)+.28*hit(t,49,5)+.18*m*Math.exp(-t*9));
    make('dragon_attack',.32,(t,l,m,h)=>.75*h*wind(t,.23)+.55*m*pulse(t,.14,24)+.23*hit(t,120,22));
    make('frost_attack',.28,(t,l,m,h)=>.58*h*wind(t,.16)+.24*m*pulse(t,.12,31)+.07*hit(t,610,26));
    result.monk=result.staff;result.archer=result.arrow;result.mage=result.fire;result.shaman=result.magic;result.sage=result.slash;result.warden=result.metal;result.swap=result.slash;result.expl_hi=result.fire;
    return result;
  }
  window.YTAudio={build};
})();
