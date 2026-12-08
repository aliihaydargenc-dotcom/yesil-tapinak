// Bounded frame interval summary; informational, not a hardware benchmark.
export function createFrameMetrics(capacity=240){
 const samples=new Float64Array(capacity);let index=0,count=0,last=null;
 return {reset(){last=null;},sample(ts){if(last!==null&&ts>last){samples[index]=(ts-last);index=(index+1)%capacity;count=Math.min(capacity,count+1);}last=ts;},
 summary(){if(!count)return null;const values=Array.from(samples.slice(0,count)).sort((a,b)=>a-b);
 const mean=values.reduce((a,b)=>a+b,0)/count;return {samples:count,fps:1000/mean,p95:values[Math.ceil(count*.95)-1]};}};
}
