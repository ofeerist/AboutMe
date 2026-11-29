import { createRenderer } from './renderer.js';

const exhibits=[
  {name:'SonarShader',project:'Static Dread: The Submarine',description:'Импульс проходит по морскому дну и проявляет рельеф облаком точек.',controls:[
    ['Скорость импульса',0,3,.05,1],['Ширина кольца',.1,20,.1,4],['Плотность точек',.05,1,.01,.82]]},
  {name:'Highlight',project:'Survivors',description:'Переместите цель за край экрана, чтобы рамка сменилась указателем направления.',controls:[
    ['Размер маркера',2,15,.5,7],['Дистанция',0,220,1,65],['Положение цели',-100,100,1,0]]},
  {name:'ImageDistortion',short:'Картина',project:'Static Dread: The Lighthouse',description:'Картина из игры оживает. Смешивайте исходное изображение с движущимся искажением.',controls:[
    ['Амплитуда волн',0,.5,.01,.1],['Сила линзы',0,2,.01,.2],['Смешивание',0,1,.01,.8]]}
];
const get=id=>document.getElementById(id);
const values=exhibits.map(scene=>scene.controls.map(control=>control[4]));
let mode=0, time=0, previous=0, frame=0, visible=true;
let paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
let render;
function draw(){render?.(mode,values[mode],time);}
function tick(now){
  frame=0;
  if(!previous)previous=now;
  time+=Math.min(.1,(now-previous)/1000);
  previous=now;draw();schedule();
}
function schedule(){
  if(!paused&&visible&&!document.hidden&&render){
    if(!frame)frame=requestAnimationFrame(tick);
  }else{cancelAnimationFrame(frame);frame=0;previous=0;}
}
function setPlayback(){
  get('pause').textContent=paused?'▷  Продолжить':'Ⅱ  Пауза';
  schedule();
}
function select(index){
  mode=index;
  const scene=exhibits[index];
  get('name').textContent=scene.name;get('project').textContent=scene.project.toUpperCase();
  get('desc').textContent=scene.description;
  document.querySelectorAll('.switches button').forEach((button,i)=>button.setAttribute('aria-pressed',String(i===mode)));
  get('controls').replaceChildren();
  scene.controls.forEach(([title,min,max,step],i)=>{
    const label=document.createElement('label'),input=document.createElement('input'),value=document.createElement('output');
    label.textContent=title;input.type='range';input.setAttribute('aria-label',title);
    Object.assign(input,{min,max,step,value:values[index][i]});
    value.textContent=input.value;
    input.oninput=()=>{values[index][i]=input.valueAsNumber;value.textContent=input.value;draw();};
    label.append(value,input);get('controls').append(label);
  });
  draw();
}
exhibits.forEach((scene,i)=>{
  const button=document.createElement('button');
  button.textContent=scene.short||scene.name;button.onclick=()=>select(i);
  document.querySelector('.switches').append(button);
});
try{render=createRenderer(get('view'),draw);}catch(error){console.error(error);get('error').hidden=false;}
get('pause').onclick=()=>{paused=!paused;setPlayback();};
get('reset').onclick=()=>{values[mode]=exhibits[mode].controls.map(control=>control[4]);select(mode);};
new ResizeObserver(draw).observe(get('view'));
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule();}).observe(get('view'));
document.addEventListener('visibilitychange',schedule);
select(0);setPlayback();
