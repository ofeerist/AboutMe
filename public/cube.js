// Project the same eight vertices for both the mesh and its screen-space marker.
export function mountCube(viewport,params,onRotate){
  const canvas=document.createElement('canvas');
  canvas.className='cube-view';
  canvas.setAttribute('aria-label','Куб с экранной рамкой');
  viewport.append(canvas);
  const ctx=canvas.getContext('2d');
  const faces=[[0,2,3,1],[4,5,7,6],[0,1,5,4],[2,6,7,3],[0,4,6,2],[1,3,7,5]];
  const colors=['#376869','#67a49d','#497b79','#a9cbb7','#558e88','#83aea1'];
  let drag=null;
  canvas.onpointerdown=e=>{drag={x:e.clientX,angle:params.angle};canvas.setPointerCapture(e.pointerId);};
  canvas.onpointermove=e=>{if(drag)onRotate(((drag.angle+(e.clientX-drag.x)*.7)%360+360)%360);};
  canvas.onlostpointercapture=()=>{drag=null;};
  function draw(){
    const w=viewport.clientWidth,h=viewport.clientHeight;
    if(!w||!h||canvas.hidden)return;
    const ratio=Math.min(devicePixelRatio,2);
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    ctx.scale(ratio,ratio);
    const a=params.angle*Math.PI/180;
    const points=Array.from({length:8},(_,i)=>{
      const x=(i&1)?1:-1,y=(i&2)?1:-1,z=(i&4)?1:-1;
      const u=x*Math.cos(a)+z*Math.sin(a),v=z*Math.cos(a)-x*Math.sin(a);
      const depth=v*.94+y*.342;
      const scale=Math.min(w,h)*params.scale*.13/(1-depth*.075);
      return {x:w/2+u*scale,y:h/2-(y*.94-v*.342)*scale,z:depth};
    });
    const depth=f=>f.reduce((sum,i)=>sum+points[i].z,0);
    for(const face of [...faces].sort((a,b)=>depth(a)-depth(b))){
      ctx.beginPath();
      face.forEach((i,n)=>ctx[n?'lineTo':'moveTo'](points[i].x,points[i].y));
      ctx.closePath();ctx.fillStyle=colors[faces.indexOf(face)];ctx.fill();
      ctx.strokeStyle='#d1e9d577';ctx.stroke();
    }
    const xs=points.map(p=>p.x),ys=points.map(p=>p.y);
    ctx.strokeStyle='#26d9ff';ctx.lineWidth=3;
    for(const sx of [-1,1])for(const sy of [-1,1]){
      const x=(sx<0?Math.min(...xs):Math.max(...xs))+sx*5;
      const y=(sy<0?Math.min(...ys):Math.max(...ys))+sy*5;
      ctx.beginPath();ctx.moveTo(x-sx*params.size*.32,y);ctx.lineTo(x,y);ctx.lineTo(x,y-sy*params.size*.32);ctx.stroke();
    }
  }
  new ResizeObserver(draw).observe(viewport);
  return {canvas,draw};
}
