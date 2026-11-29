import {createRenderer} from './renderer.js';

const scenes=[
  {
    id:'sonar', name:'SonarShader', project:'Static Dread: The Submarine',
    description:'Акустический импульс прочерчивает карту морского дна. Подберите плотность точек, чтобы разглядеть рельеф между вспышками.',
    controls:[['speed','Скорость импульса',1,80,1,30],['ringWidth','Ширина кольца',.5,40,.5,20],
      ['density','Плотность точек',0,1,.001,.527]]
  },{
    id:'highlight', name:'Highlight', project:'Survivors',
    description:'Ведите курсор по морской карте, затем выведите его за край. Уголки сменятся стрелкой, которая покажет направление на курсор.',
    controls:[['size','Размер метки',20,84,1,40]]
  },{
    id:'painting',name:'Глаз маяка',project:'Static Dread: The Lighthouse',
    description:'Чем выше паранормальность, тем яснее проступает глаз в фонаре. Его взгляд следует за указателем по всей странице.',
    controls:[['level','Паранормальность',0,100,1,70],['lens','Сила искажения',0,1,.01,.3]]
  }
];

const pointer={x:0,y:0,active:false};
const pointerObservers=[];
let pending=0;
function refreshPointer(){
  if(pending)return;
  pending=requestAnimationFrame(()=>{
    pending=0;
    pointerObservers.forEach(update=>update());
  });
}
function track(event){
  if(!event.isPrimary)return;
  Object.assign(pointer,{x:event.clientX,y:event.clientY,active:true});
  refreshPointer();
}
function release(){pointer.active=false;refreshPointer();}
window.addEventListener('pointermove',track,{passive:true});
window.addEventListener('pointerdown',track,{passive:true});
window.addEventListener('pointerup',event=>{if(event.pointerType==='touch')release();});
window.addEventListener('pointercancel',release);
document.documentElement.addEventListener('pointerleave',release);
window.addEventListener('blur',release);
window.addEventListener('scroll',refreshPointer,{passive:true});

function mount(scene,mode){
  const section=document.querySelector('#exhibit').content.firstElementChild.cloneNode(true);
  section.id=scene.id;
  const find=selector=>section.querySelector(selector);
  find('.project').textContent=scene.project;
  find('h2').textContent=scene.name;
  find('.description').textContent=scene.description;
  const canvas=find('canvas');
  canvas.setAttribute('aria-label',scene.name+' — интерактивное превью');
  document.querySelector('#lab').append(section);
  const marker=mode===1?document.createElement('span'):null;
  if(marker){
    marker.className='cursor-highlight';
    marker.setAttribute('aria-hidden','true');
    marker.hidden=true;
    find('.viewport').append(marker);
  }
  const params={};
  const gaze=[0,0];
  let time=0,drawScene,paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let visible=false,previous=0,frame=0;
  function draw(){drawScene?.(params,time,gaze);}
  try{drawScene=createRenderer(canvas,mode,draw);}catch(error){
    console.error(error);
    find('.error').hidden=false;
  }
  function tick(now){
    frame=0;
    if(previous)time+=Math.min(.1,(now-previous)/1000);
    previous=now;draw();schedule();
  }
  function schedule(){
    if(!paused&&visible&&!document.hidden&&drawScene){
      if(!frame)frame=requestAnimationFrame(tick);
    }else{cancelAnimationFrame(frame);frame=0;previous=0;}
  }
  function playback(){
    find('.pause').textContent=paused?'Продолжить':'Пауза';
    schedule();
  }
  const inputs=scene.controls.map(([key,title,min,max,step,start],index)=>{
    const label=document.createElement('label'),input=document.createElement('input');
    const output=document.createElement('output');
    input.type='range';
    Object.assign(input,{min,max,step,value:start,id:scene.id+'-'+index});
    label.htmlFor=input.id;label.append(title,output,input);
    input.setAttribute('aria-label',title);
    function sync(){
      params[key]=input.valueAsNumber;
      output.value=input.value;
      if(marker){marker.style.setProperty('--size',input.value+'px');refreshPointer();}
    }
    input.oninput=()=>{sync();draw();};
    sync();find('.controls').append(label);
    return {reset(){input.value=start;sync();}};
  });
  find('.reset').onclick=()=>{inputs.forEach(item=>item.reset());time=0;draw();};
  find('.pause').onclick=()=>{paused=!paused;playback();};
  function aim(){
    if(!visible||mode===0)return;
    const rect=canvas.getBoundingClientRect();
    if(marker){
      marker.hidden=!pointer.active;
      if(pointer.active){
        const halfW=rect.width/2, halfH=rect.height/2;
        const dx=pointer.x-rect.left-halfW, dy=pointer.y-rect.top-halfH;
        const outside=Math.abs(dx)>halfW||Math.abs(dy)>halfH;
        // Intersect the centre-to-target ray with an inset preview rectangle.
        const inset=Math.max(params.size*.71+2,Math.min(halfW,halfH)*.05);
        const scale=outside?1/Math.max(Math.abs(dx)/(halfW-inset),Math.abs(dy)/(halfH-inset)):1;
        const angle=outside?Math.atan2(dy,dx)*180/Math.PI+90:0;
        marker.classList.toggle('edge-arrow',outside);
        marker.style.transform=`translate(${halfW+dx*scale}px,${halfH+dy*scale}px) translate(-50%,-50%) rotate(${angle}deg)`;
      }
    }
    if(!pointer.active){gaze.fill(mode===1?-10:0);}
    else if(mode===1){
      gaze[0]=(pointer.x-rect.left)/rect.width;
      gaze[1]=1-(pointer.y-rect.top)/rect.height;
    }else{
      const height=Math.min(rect.width,rect.height)*.86;
      const x=pointer.x-(rect.left+rect.width/2+.018*height);
      const y=(rect.top+rect.height/2-.36*height)-pointer.y;
      const distance=Math.max(height*.18,Math.hypot(x,y));
      gaze[0]=x/distance;gaze[1]=y/distance;
    }
    if(paused||!frame)draw();
  }
  if(mode!==0)pointerObservers.push(aim);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;aim();schedule();}).observe(canvas);
  new ResizeObserver(()=>{aim();draw();}).observe(canvas);
  document.addEventListener('visibilitychange',schedule);
  playback();draw();
}
scenes.forEach(mount);
