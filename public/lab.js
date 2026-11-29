import {createRenderer} from './renderer.js';

const scenes=[
  {
    id:'sonar', name:'SonarShader', project:'Static Dread: The Submarine',
    description:'Акустический импульс прочерчивает карту морского дна. Подберите плотность точек, чтобы разглядеть рельеф между вспышками.',
    controls:[['Скорость импульса',1,80,1,30],['Ширина кольца',.5,40,.5,20],
      ['Плотность разведки',0,1,.001,.527],['Базовая плотность',0,1,.001,.101],
      ['Усиление волны',0,8,.1,4],['Видимость',0,10,.01,3.18],
      ['Дальность цвета',5,250,.01,75.39],['Ширина уплотнения',.1,5,.01,.32],
      ['Разброс яркости',0,1,.01,1]]
  },{
    id:'highlight', name:'Highlight', project:'Survivors',
    description:'Кристалл улучшения отмечен голубыми уголками. Сдвиньте его за горизонтальную или вертикальную границу, чтобы увидеть игровой указатель.',
    controls:[['Размер уголков',.01,.12,.001,.045],['Дистанция',5,250,1,65],
      ['Положение X',-130,130,1,0],['Отступ от края',.01,.3,.01,.05],
      ['Размер стрелки',.01,.15,.001,.055],['Мин. масштаб вдали',.1,1,.01,.75],
      ['Положение Y',-130,130,1,0],['Поворот стрелки, °',-180,180,1,-90],
      ['Начало уменьшения',0,100,1,50],['Конец уменьшения',101,300,1,200]]
  },{
    id:'painting',name:'Глаз маяка',project:'Static Dread: The Lighthouse',
    description:'Поднимите паранормальность и проведите курсором по полотну. Взгляд следует за вами сквозь искажения краски.',
    controls:[['Паранормальность',0,100,1,70],['Проявление рисунка',0,1,.01,1],
      ['Ход зрачка',0,.6,.01,.2],['Масштаб зрачка',.65,1.5,.01,1],
      ['Область взгляда',.65,1.4,.01,1],['Амплитуда волн',0,.25,.01,.05],
      ['Частота волн',0,20,.1,1],['Скорость волн',0,2,.1,.7],
      ['Сила линзы',0,1,.01,.3],['Скорость линзы',0,2,.1,.4],
      ['Интенсивность шума',0,4,.1,3]]
  }
];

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
  const params=scene.controls.map(control=>control[4]);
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
  const inputs=scene.controls.map(([title,min,max,step,start],index)=>{
    const label=document.createElement('label'),input=document.createElement('input');
    const output=document.createElement('output');
    input.type='range';
    Object.assign(input,{min,max,step,value:start,id:scene.id+'-'+index});
    label.htmlFor=input.id;label.append(title,output,input);
    input.setAttribute('aria-label',title);
    function sync(){params[index]=input.valueAsNumber;output.value=input.value;}
    input.oninput=()=>{sync();draw();};
    sync();find('.controls').append(label);
    return {reset(){input.value=start;sync();}};
  });
  find('.reset').onclick=()=>{inputs.forEach(item=>item.reset());time=0;draw();};
  find('.pause').onclick=()=>{paused=!paused;playback();};
  if(mode===2){
    canvas.onpointermove=canvas.onpointerdown=event=>{
      const rect=canvas.getBoundingClientRect();
      const side=Math.min(rect.width,rect.height)*.86;
      const x=(event.clientX-rect.left-rect.width/2)/side-.023;
      const y=(rect.height/2-event.clientY+rect.top)/side-.392;
      const scale=Math.max(.35,Math.hypot(x,y));
      gaze[0]=x/scale;gaze[1]=y/scale;draw();
    };
    canvas.onpointerleave=()=>{gaze.fill(0);draw();};
  }
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule();}).observe(canvas);
  new ResizeObserver(draw).observe(canvas);
  document.addEventListener('visibilitychange',schedule);
  playback();draw();
}
scenes.forEach(mount);
