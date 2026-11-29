import {workshopScenes} from './workshop.js';
import {createRenderer} from './renderer.js';

import {mountCube} from './cube.js';
import {mountContacts} from './contacts.js';

const scenes=[
  {
    id:'sonar', name:'SonarShader', project:'Static Dread: The Submarine',
    description:'Щёлкните по дну, чтобы послать импульс. Когда кольцо достигнет корабля, его силуэт и рамка появятся на 10 секунд. Пока корабль скрыт, его можно найти по ряби.',
    notes:[
      ['Волна огибает рельеф','Плоское кольцо поверх картинки сохранило бы форму круга даже на склоне. Здесь шейдер для каждой вершины сравнивает её трёхмерное расстояние до источника с радиусом волны. Один фронт пересекает склон и впадину на разной высоте: по отклику можно читать форму дна.'],
      ['Два контакта на одной сетке','Игровая логика задаёт источник, возраст и амплитуду сигнала. GPU подсвечивает уже существующие точки дна для обоих энкаунтеров в одном вызове отрисовки рельефа. Не приходится создавать отдельное кольцо из объектов для каждого удара. В каждой точке складываются смещения от сканера и обоих кораблей. Встреча двух гребней даёт более высокий подъём, а впадина ослабляет встречный гребень.'],
      ['Ритм источника виден на дне','В веб-демо у каждой записи есть огибающая громкости с шагом в полсекунды. Она управляет яркостью и плотностью точек на фронте. У двигателя получается почти непрерывная рябь, у научного сонара — отдельные сильные всплески. Ритм каждого источника читается по высоте гребней.']
    ],
    controls:[['speed','Скорость импульса',1,80,1,30],['ringWidth','Ширина кольца',.5,40,.5,20],
      ['density','Плотность точек',0,1,.001,.527],
      ['lift','Высота ряби',0,3,.1,1],['patrol','Сигнал катера, %',0,150,1,100],
      ['research','Сигнал научного судна, %',0,150,1,100]]
  },{
    id:'highlight', name:'Highlight', project:'Survivors',
    description:'Тяните точку, чтобы сдвинуть отдельную вершину, или грань, чтобы вращать куб. Одна рамка охватывает изменённую форму, вторая следует за курсором. За краем карты она становится стрелкой.',
    notes:[
      ['Один вызов для списка целей','В Unity игровой код передаёт позиции, габариты и цвета целей одним буфером. Процедурный вызов рисует маркеры всего списка. Это сокращает работу по обновлению отдельных UI-элементов, когда одновременно видны десятки контактов.'],
      ['Рамка подстраивается под камеру','Вершинный шейдер проецирует восемь углов объёма цели на экран и ставит спрайты на крайние координаты. При повороте камеры рамка сразу учитывает новый силуэт ограничивающего объёма. Художнику достаточно одного атласа уголков для предметов разных размеров.'],
      ['Одна цель в кадре и за краем','Те же экранные координаты дают точку для краевой стрелки. Игровой код может хранить одну запись о цели при обоих состояниях. В веб-демо проекцию куба рассчитывает JavaScript. Курсор отслеживается независимо от куба. Преимущество пакетной отрисовки относится к игровой версии.']
    ],
    controls:[['size','Размер метки',20,84,1,40],['scale','Масштаб куба',.45,1.8,.05,1],['angle','Поворот, °',0,360,1,32]]
  },{
    id:'painting',name:'Глаз маяка',project:'Static Dread: The Lighthouse',
    description:'Чем выше паранормальность, тем яснее проступает глаз в фонаре. Его взгляд следует за указателем по всей странице.',
    notes:[
      ['Два рисунка вместо серии кадров','Материал смешивает обычный и изменённый маяк по непрерывному значению паранормальности. Для промежуточных состояний не нужны отдельные иллюстрации. Переход можно остановить или обратить в любой момент без скачка между кадрами.'],
      ['Зрачок остаётся частью живописи','Шейдер смещает координаты выборки только вокруг нарисованного глаза. Одного вектора направления достаточно для взгляда в любую сторону. Так сохраняются мазки оригинала, а художнику не приходится готовить набор спрайтов для каждого направления.'],
      ['Линза, волны и маска в одном проходе','В веб-версии фрагментный шейдер совмещает деформацию, смешивание рисунков и маску проёма. Для каждого эффекта не нужна отдельная полноэкранная копия изображения. Рама остаётся устойчивой даже на максимуме линзы, поэтому движение воспринимается как свойство полотна.']
    ],
    controls:[['level','Паранормальность',0,100,1,70],['lens','Сила искажения',0,1,.01,.3]]
  }, ...workshopScenes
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

const hints={
  sonar:['Щелчок по дну — импульс.','Коснитесь дна, чтобы послать импульс.'],
  highlight:['Тяните вершину для деформации, грань для вращения.','Тяните точку одним пальцем, чтобы изменить вершину. Тяните грань, чтобы вращать куб.'],
  painting:['Двигайте курсором даже за пределами полотна, чтобы изменить направление взгляда.','Коснитесь страницы и проведите пальцем: глаз повернётся вслед за касанием.'],
  outline:['Наведите на лампу для подсветки. Удерживайте и тяните, чтобы повернуть.','Прижмите палец к лампе для подсветки. Ведите в сторону для поворота.'],
  lightning:['Зажмите сцену минимум на секунду и отпустите для цепного разряда.','Удерживайте палец на сцене минимум секунду. Отпустите для разряда.'],
  welding:['Удерживайте кнопку и ведите сопло вдоль светлой трещины и её ветвей.','Прижмите палец к трещине и медленно проведите по обеим ветвям.']
};

function mount(scene,mode){
  const section=document.querySelector('#exhibit').content.firstElementChild.cloneNode(true);
  section.id=scene.id;
  const find=selector=>section.querySelector(selector);
  find('.project').textContent=scene.project;
  find('h2').textContent=scene.name;
  find('.description').textContent=scene.description;
  const hint=find('.gesture-hint');
  hint.id=scene.id+'-hint';
  const coarse=matchMedia('(pointer: coarse)');
  function showHint(){hint.textContent=hints[scene.id][coarse.matches?1:0];}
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
  const scanner=mode===0?mountContacts(find('.viewport')):null;
  function draw(){drawScene?.(params,time,gaze,scanner?.radii);}
  let initialized=false;
  function initialize(){
    if(initialized)return;
    initialized=true;
    try{drawScene=createRenderer(canvas,mode>=3?scene.id:mode,draw);}
    catch(error){console.error(error);find('.error').hidden=false;}
  }
  let lastBackground=0;
  function tick(now){
    frame=0;
    if(previous){
      const seconds=(now-previous)/1000;
      time+=seconds;
      scanner?.advance(seconds,params.speed);
    }
    previous=now;
    // The chart is a background layer; pointer and vertex feedback run independently.
    if(mode!==1||now-lastBackground>=33){draw();lastBackground=now;}
    schedule();
  }
  function schedule(){
    if(scene.id!=='outline'&&!paused&&visible&&!document.hidden&&drawScene){
      if(!frame)frame=requestAnimationFrame(tick);
    }else{cancelAnimationFrame(frame);frame=0;previous=0;}
  }
  function playback(){
    find('.pause').hidden=scene.id==='outline';
    find('.pause').textContent=paused?'Продолжить':'Пауза';
    schedule();
  }
  canvas.addEventListener('sceneinput',()=>{if(paused||scene.id==='outline')draw();});
  canvas.addEventListener('sceneactivate',()=>{if(mode>=3){paused=false;playback();}});
  if(scanner){
    const trigger=document.createElement('button');
    trigger.className='scan-trigger';
    trigger.setAttribute('aria-label','Послать импульс сонара');
    trigger.onclick=()=>{
      scanner.emit();
      paused=false;
      playback();
      draw();
    };
    find('.viewport').append(trigger);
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
      if(marker&&key==='size'){marker.style.setProperty('--size',input.value+'px');refreshPointer();}
    }
    input.oninput=()=>{sync();draw();};
    sync();find('.controls').append(label);
    return {reset(){input.value=start;sync();}};
  });
  let cube=null;
  if(marker){
    const angle=find('#highlight-2');
    cube=mountCube(find('.viewport'),params,value=>{
      angle.value=Math.round(value);params.angle=angle.valueAsNumber;angle.previousElementSibling.value=angle.value;
    });
    find('.controls').addEventListener('input',cube.draw);
  }
  find('.reset').onclick=()=>{inputs.forEach(item=>item.reset());scanner?.reset();cube?.reset();drawScene?.reset?.();time=0;previous=0;draw();};
  find('.pause').onclick=()=>{paused=!paused;playback();};
  function aim(){
    if(!visible||(mode!==1&&mode!==2))return;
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
  if(mode===1||mode===2)pointerObservers.push(aim);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible){initialize();aim();draw();}schedule();}).observe(canvas);
  new ResizeObserver(()=>{aim();draw();}).observe(canvas);
  document.addEventListener('visibilitychange',schedule);
  playback();draw();
}
scenes.forEach(mount);
