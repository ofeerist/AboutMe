// Orthographic view. Vertex dragging unprojects the pointer at its original view depth.
export function mountCube(viewport,params,onRotate){
  const canvas=document.createElement('canvas');
  canvas.className='cube-view';
  canvas.setAttribute('aria-label','Тяните вершины за точки. Тяните грань, чтобы повернуть куб.');
  viewport.append(canvas);
  const ctx=canvas.getContext('2d');
  const corners=()=>Array.from({length:8},(_,i)=>[(i&1)?1:-1,(i&2)?1:-1,(i&4)?1:-1]);
  let vertices=corners(),pitch=.35,points=[],drag=null,frame=0,w=1,h=1;
  const faces=[[0,2,3,1],[4,5,7,6],[0,1,5,4],[2,6,7,3],[0,4,6,2],[1,3,7,5]];
  const colors=['#376869','#67a49d','#497b79','#a9cbb7','#558e88','#83aea1'];
  function paint(){
    frame=0;
    const ratio=Math.min(devicePixelRatio,2);
    const width=Math.round(w*ratio),height=Math.round(h*ratio);
    if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
    ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,w,h);
    const a=params.angle*Math.PI/180,k=Math.min(w,h)*params.scale*.13;
    points=vertices.map(([x,y,z],i)=>{
      const u=x*Math.cos(a)+z*Math.sin(a),v=z*Math.cos(a)-x*Math.sin(a);
      return {x:w/2+k*u,y:h/2-k*(y*Math.cos(pitch)-v*Math.sin(pitch)),z:v*Math.cos(pitch)+y*Math.sin(pitch),i};
    });
    const depth=f=>f.reduce((sum,i)=>sum+points[i].z,0);
    ctx.lineWidth=1;
    for(const face of [...faces].sort((a,b)=>depth(a)-depth(b))){
      ctx.beginPath();face.forEach((i,n)=>ctx[n?'lineTo':'moveTo'](points[i].x,points[i].y));
      ctx.closePath();ctx.fillStyle=colors[faces.indexOf(face)];ctx.fill();
      ctx.strokeStyle='#d1e9d577';ctx.stroke();
    }
    for(const pt of [...points].sort((a,b)=>a.z-b.z)){
      ctx.beginPath();ctx.arc(pt.x,pt.y,4,0,2*Math.PI);ctx.fillStyle=pt.z>0?'#ebffeb':'#638886';ctx.fill();
      ctx.strokeStyle='#162929';ctx.stroke();
    }
    const xs=points.map(p=>p.x),ys=points.map(p=>p.y);
    ctx.strokeStyle='#26d9ff';ctx.lineWidth=3;
    for(const sx of [-1,1])for(const sy of [-1,1]){
      const x=(sx<0?Math.min(...xs):Math.max(...xs))+sx*6;
      const y=(sy<0?Math.min(...ys):Math.max(...ys))+sy*6;
      ctx.beginPath();ctx.moveTo(x-sx*params.size*.32,y);ctx.lineTo(x,y);ctx.lineTo(x,y-sy*params.size*.32);ctx.stroke();
    }
  }
  function draw(){if(!frame)frame=requestAnimationFrame(paint);}
  new ResizeObserver(([entry])=>{w=entry.contentRect.width;h=entry.contentRect.height;draw();}).observe(viewport);
  canvas.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    const box=canvas.getBoundingClientRect(),x=e.clientX-box.left,y=e.clientY-box.top;
    const hit=[...points].sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0];
    const vertex=hit&&Math.hypot(hit.x-x,hit.y-y)<(e.pointerType==='touch'?20:12)?hit.i:-1;
    drag={x:e.clientX,y:e.clientY,angle:params.angle,pitch,vertex,start:vertices[vertex]?.slice()};
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove=e=>{
    if(!drag||!canvas.hasPointerCapture(e.pointerId))return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(drag.vertex<0){
      pitch=drag.pitch+dy*.008;
      onRotate(((drag.angle+dx*.7)%360+360)%360);
    }else{
      const k=Math.min(w,h)*params.scale*.13,a=params.angle*Math.PI/180;
      const u=dx/k,b=-dy/k,v=-b*Math.sin(pitch);
      const delta=[u*Math.cos(a)-v*Math.sin(a),b*Math.cos(pitch),u*Math.sin(a)+v*Math.cos(a)];
      vertices[drag.vertex]=drag.start.map((n,i)=>Math.min(2.5,Math.max(-2.5,n+delta[i])));
    }
    draw();
  };
  canvas.onlostpointercapture=()=>{drag=null;};
  return {draw,reset(){vertices=corners();pitch=.35;draw();}};
}
