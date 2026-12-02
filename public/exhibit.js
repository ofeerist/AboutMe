export const language=['en','ru','kk'].includes(document.documentElement.lang)
  ? document.documentElement.lang : 'ru';
const ui={
  en:{pause:'Pause',resume:'Resume',preview:'interactive preview'},
  ru:{pause:'Пауза',resume:'Продолжить',preview:'интерактивное превью'},
  kk:{pause:'Кідірту',resume:'Жалғастыру',preview:'интерактивті көрініс'},
}[language];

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

export function mountExhibit(scene,createRenderer,setup){
  const section=document.querySelector('#exhibit').content.firstElementChild.cloneNode(true);
  section.id=scene.id;
  const find=selector=>section.querySelector(selector);
  find('.project').textContent=scene.project;
  find('h2').textContent=scene.name;
  find('.description').textContent=scene.description;
  const hint=find('.gesture-hint');
  hint.id=scene.id+'-hint';
  const coarse=matchMedia('(pointer: coarse)');
  function showHint(){hint.textContent=scene.hints[coarse.matches?1:0];}
  coarse.addEventListener('change',showHint);showHint();
  const notes=find('.tech-notes dl');
  for(const [title,explanation] of scene.notes){
    const item=document.createElement('div');
    const term=document.createElement('dt'),detail=document.createElement('dd');
    term.textContent=title;detail.textContent=explanation;
    item.append(term,detail);notes.append(item);
  }
  const canvas=find('canvas');
  canvas.setAttribute('aria-describedby',hint.id);
  canvas.setAttribute('aria-label',scene.name+' — '+ui.preview);
  document.getElementById(scene.id).replaceWith(section);
  const params={};
  const sliders={};
  let time=0,drawScene,paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let visible=false,previous=0,frame=0;
  for(const [key,min,max,step,start] of scene.controls){
    const label=document.createElement('label'),input=document.createElement('input');
    const output=document.createElement('output');
    input.type='range';
    Object.assign(input,{min,max,step,value:start,id:scene.id+'-'+key});
    label.htmlFor=input.id;label.append(scene.labels[key],output,input);
    input.setAttribute('aria-label',scene.labels[key]);
    function set(value){
      input.value=value;
      params[key]=input.valueAsNumber;
      output.value=input.value;
    }
    input.oninput=()=>{
      set(input.value);
      interaction.updateControls?.();
      draw();
    };
    set(start);find('.controls').append(label);
    sliders[key]={set,reset:()=>set(start)};
  }
  const interaction=setup({viewport:find('.viewport'),params,sliders,play});
  let initialized=false,lastBackground=0;
  function draw(){drawScene?.(params,time,interaction);}
  function initialize(){
    if(initialized)return;
    initialized=true;
    try{drawScene=createRenderer(canvas,draw);}
    catch(error){console.error(error);find('.error').hidden=false;}
  }
  function tick(now){
    frame=0;
    if(previous){
      const seconds=(now-previous)/1000;
      time+=seconds;
      interaction.advance?.(seconds,params.speed);
    }
    previous=now;
    if(now-lastBackground>=(scene.frameInterval??0)){
      draw();lastBackground=now;
    }
    schedule();
  }
  function schedule(){
    if(!paused&&visible&&!document.hidden&&drawScene){
      if(!frame)frame=requestAnimationFrame(tick);
    }else{cancelAnimationFrame(frame);frame=0;previous=0;}
  }
  function playback(){
    find('.pause').textContent=paused?ui.resume:ui.pause;
    schedule();
  }
  function play(){paused=false;playback();draw();}
  find('.reset').onclick=()=>{
    Object.values(sliders).forEach(slider=>slider.reset());
    interaction.reset?.();
    interaction.updateControls?.();
    time=0;previous=0;draw();
  };
  find('.pause').onclick=()=>{paused=!paused;playback();};
  function aim(){
    if(!visible||!interaction.pointAt)return;
    interaction.pointAt(pointer,canvas.getBoundingClientRect());
    if(paused||!frame)draw();
  }
  if(interaction.pointAt)pointerObservers.push(aim);
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    if(visible){initialize();aim();draw();}
    schedule();
  }).observe(canvas);
  new ResizeObserver(()=>{aim();draw();}).observe(canvas);
  document.addEventListener('visibilitychange',schedule);
  playback();
}
