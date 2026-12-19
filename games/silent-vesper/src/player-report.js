// Original synthesized gun reports are available even if the compressed
// recording is unavailable or the browser does not support its codec.
export function reportSamples(kind='rifle',rate=44100){
  const rifle=kind==='rifle',shotgun=kind==='shotgun',duration=shotgun?.54:rifle?.63:.34;
  const a=new Float32Array(Math.ceil(duration*rate));
  let seed=shotgun?927411:rifle?193927:13287,low=0,prev=0;
  for(let i=0;i<a.length;i++){
    const t=i/rate;
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const white=seed/2147483648-1;
    low+=.16*(white-low);
    const crack=(white-prev)*.42*Math.exp(-t/(rifle?.026:.018));
    const pressure=(shotgun?.92:.63)*low*Math.exp(-t/(rifle?.095:.046));
    const bass=.38*Math.sin(2*Math.PI*(shotgun?76:rifle?98:141)*t-140*t*t)*Math.exp(-t/.065);
    const tail=(white*.12+low*.45)*Math.exp(-t/(rifle?.17:.085));
    a[i]=Math.max(-.96,Math.min(.96,(crack+pressure+bass+tail)*1.45))*Math.min(1,i/10,(a.length-i)/300);
    prev=white;
  }
  return a;
}
export function reportWav(samples,rate=44100){
  const out=new ArrayBuffer(44+samples.length*2),v=new DataView(out);
  const tag=(offset,s)=>{for(let i=0;i<s.length;i++)v.setUint8(offset+i,s.charCodeAt(i));};
  tag(0,'RIFF');v.setUint32(4,out.byteLength-8,true);tag(8,'WAVE');tag(12,'fmt ');
  v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);
  v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);
  tag(36,'data');v.setUint32(40,samples.length*2,true);
  for(let i=0;i<samples.length;i++)v.setInt16(44+i*2,Math.round(samples[i]*32767),true);
  return out;
}
