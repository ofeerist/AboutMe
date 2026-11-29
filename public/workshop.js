// Browser studies of the original HDRP passes, Shader Graph materials and weld compute kernels.
export const workshopScenes=[
  {id:'outline',name:'Selection Outline',project:'Static Dread: The Lighthouse',
    description:'Часть вращающегося вентиля скрыта за трубой. Меняйте толщину контура и видимость скрытой части.',
    controls:[['width','Толщина контура, px',1,12,1,4],['behind','За препятствием',0,1,.05,.35]],
    notes:[['Два прохода','Первый проход записывает силуэт выбранного вентиля в текстуру. Второй ищет границу по соседним пикселям. Толщина задаётся в экранных пикселях и сохраняется при изменении размеров окна.'],['Видимость за препятствием','В игровом HDRP Custom Pass сравниваются глубина выбранного объекта и глубина камеры. В веб-сцене передний слой задан трубой. Один ползунок ослабляет только скрытый участок контура.']]},
  {id:'lightning',name:'Разряд',project:'Static Dread: The Submarine',
    description:'Дуга соединяет два электрода. Подберите силу шума и яркость ядра, чтобы увидеть, как меняется форма канала.',
    controls:[['strength','Сила шума',0,.6,.01,.3],['glow','Свечение ядра',1,30,1,15]],
    notes:[['Одна дуга, разные формы','Анимированный шум меняет поперечное смещение вдоль разряда. Смещение уменьшается у электродов, поэтому дуга сохраняет контакт при изменении формы.'],['Параметры материала','Начальные значения силы шума и свечения взяты из игрового материала Lightning. В браузере ореол рассчитывается по расстоянию до канала, без постобработки HDRP.']]},
  {id:'drone-arm',name:'Рука дрона',project:'Static Dread: The Submarine',
    description:'Ведите курсором внутри окна. Два звена тянутся к указателю, а электрическая дуга держится между шарнирами.',
    controls:[['reach','Вылет руки',.6,1.2,.02,1],['strength','Шум разряда',0,.6,.01,.2]],
    notes:[['Захват цели','DroneLauncher ограничивает положение IK-цели суммарной длиной звеньев. В плоской веб-сцене угол локтя вычисляется из длин двух сегментов, поэтому недостижимая цель вытягивает манипулятор до предела.'],['Материал руки','Здесь используется вариант LightningArm: у него более мелкий узор шума и усиленное ядро. Концы разряда рассчитываются из положения шарниров и следуют за движением руки.']]},
  {id:'welding',name:'Сварной шов',project:'Static Dread: The Submarine',
    description:'Зажмите кнопку мыши или проведите пальцем вдоль трещины. След остывает, а наплавленный металл остаётся на пластине.',
    controls:[['brush','Радиус кисти',.015,.11,.005,.05],['cool','Остывание',.15,1.5,.05,.45]],
    notes:[['Состояние поверхности','В WeldingCompute красный канал хранит повреждение, зелёный — наплавленный металл, синий — жар. Кисть одновременно закрывает трещину и нагревает шов.'],['Перенос в WebGL','Вместо compute kernel браузер чередует две текстуры: проход читает прошлое состояние и записывает следующее. Остывание меняет только канал жара, поэтому готовый шов остаётся виден.']]}
];

const common=`precision highp float;
varying vec2 uv;
uniform vec2 viewport,aim;
uniform float time,amount,extra,dt,pressed,init;
uniform sampler2D state;
vec2 space(vec2 v){return (v-.5)*vec2(viewport.x/viewport.y,1.);}
float line(vec2 p,vec2 a,vec2 b){vec2 e=b-a;return length(p-a-e*clamp(dot(p-a,e)/max(dot(e,e),.00001),0.,1.));}
float coat(float d){return 1.-smoothstep(-.001,.002,d);}
float rand(vec2 v){return fract(sin(dot(v,vec2(41.3,289.1)))*43758.545);}
float jitter(float x,float t){float k=floor(x),f=fract(x);return mix(rand(vec2(k,t)),rand(vec2(k+1.,t)),f*f*(3.-2.*f))-.5;}
vec3 wall(vec2 p){float light=exp(-dot(p,p)*2.);
return mix(vec3(.025,.045,.055),vec3(.12,.17,.18),light)+.018*rand(floor(p*480.));}
vec3 iron(float d){return mix(vec3(.12,.20,.20),vec3(.6,.67,.55),smoothstep(.0,.012,-d));}
`;

const mask=common+`void main(){
  vec2 p=space(uv);float r=length(p),a=atan(p.y,p.x)+time*.32;
  float rim=abs(r-.19)-.021;
  float ribs=max(abs(sin(3.*a))*r-.013,r-.19);
  float d=min(min(rim,ribs),r-.048);
  gl_FragColor=vec4(coat(d),clamp(-d*45.,0.,1.),0.,1.);
}`;
const outline=common+`void main(){
  vec2 p=space(uv);vec4 center=texture2D(state,uv);float outer=0.;
  for(int i=0;i<16;i++){float a=float(i)*.3926991;
    outer=max(outer,texture2D(state,uv+vec2(cos(a),sin(a))*amount/viewport).r);}
  vec3 col=mix(wall(p),mix(vec3(.20,.095,.045),vec3(.7,.29,.09),center.g),center.r);
  float pipe=abs(p.x+.08*p.y-.078);
  col=mix(col,vec3(.07,.11,.12)+vec3(.21)*exp(-pow((pipe-.02)*58.,2.)),coat(pipe-.041));
  float edge=max(0.,outer-center.r);
  gl_FragColor=vec4(mix(col,vec3(.91,1.,.56),edge*mix(extra,1.,smoothstep(.04,.043,pipe))),1.);
}`;

const electricity=common+`
vec3 arc(vec2 p,vec2 a,vec2 b,float strength,float glow,float tiling){
 vec2 e=b-a;float span=length(e);vec2 axis=e/max(span,.0001);
 vec2 rel=p-a;float x=dot(rel,axis)/max(span,.0001);
 float t=floor(time*30.);float phase=clamp(x,0.,1.);
 float wobble=(jitter(phase*tiling,t)+.35*jitter(phase*tiling*4.,t))*
   strength*.32*sin(phase*3.14159);
 float d=length(vec2(max(max(-x,x-1.),0.)*span,dot(rel,vec2(-axis.y,axis.x))-wobble));
 return vec3(.08,.66,1.)*exp(-d*78.)*glow*.09+vec3(.85,.98,1.)*exp(-d*600.);
}
`;
const lightning=electricity+`void main(){
 vec2 p=space(uv);float span=min(.44,.36*viewport.x/viewport.y);
 vec2 a=vec2(-span,.07),b=vec2(span,-.05);vec3 col=wall(p);
 for(int i=0;i<2;i++){
   vec2 tip=i==0?a:b;float side=i==0?-1.:1.;
   vec2 local=p-tip;float stem=line(local,vec2(0.),vec2(side*.24,0.))-.023;
   col=mix(col,iron(stem),coat(stem));
   float fin=max(abs(local.y)-.055,abs(fract(local.x*49.)-.5)*.022-.007);
   col=mix(col,vec3(.22,.28,.29),coat(fin)*step(.025,local.x*side)*step(local.x*side,.14));
 }
 gl_FragColor=vec4(col+arc(p,a,b,amount,extra,10.),1.);
}`;
const arm=electricity+`void main(){
 vec2 p=space(uv);float aspect=viewport.x/viewport.y;
 vec2 root=vec2(-min(.42,aspect*.29),-.24);
 vec2 direction=space(aim)-root;float l1=.33*amount,l2=.29*amount;
 float dist=clamp(length(direction),abs(l1-l2)+.001,l1+l2-.001);
 vec2 u=length(direction)>.001?normalize(direction):vec2(1.,0.);
 vec2 tip=root+u*dist;float along=(l1*l1+dist*dist-l2*l2)/(2.*dist);
 vec2 elbow=root+u*along+vec2(-u.y,u.x)*sqrt(max(0.,l1*l1-along*along));
 vec3 col=wall(p);
 float bar=min(line(p,root,elbow)-.033,line(p,elbow,tip)-.026);
 col=mix(col,iron(bar),coat(bar));
 float pin=min(length(p-root)-.047,min(length(p-elbow)-.044,length(p-tip)-.026));
 col=mix(col,vec3(.3,.23,.14)+vec3(.56,.35,.09)*smoothstep(-.018,-.006,pin),coat(pin));
 gl_FragColor=vec4(col+arc(p,elbow,tip,extra,30.,5.),1.);
}`;

const weldStep=common+`void main(){
 float seam=.5+.065*sin(uv.x*13.)+.02*sin(uv.x*38.);
 float crack=(1.-smoothstep(.003,.012,abs(uv.y-seam)))*step(.09,uv.x)*step(uv.x,.91);
 vec4 s=init>.5?vec4(crack,0.,0.,1.):texture2D(state,uv);
 float deposit=(1.-smoothstep(amount*.5,amount,length(space(uv)-space(aim))))*dt*1.2*pressed;
 gl_FragColor=vec4(max(0.,s.r-1.5*deposit),min(1.,s.g+deposit),clamp(s.b+2.*deposit-extra*dt,0.,1.),1.);
}`;
const weldDisplay=common+`void main(){
 vec2 p=space(uv);vec3 s=texture2D(state,uv).rgb;
 vec3 base=wall(p)+vec3(.08,.07,.055)+.018*sin(p.y*850.);
 vec2 bolts=abs(uv-.5)-vec2(.44,.41);float head=length(bolts);
 base=mix(base,iron(head-.015),coat(head-.015));
 base=mix(base,vec3(.015,.018,.017),s.r);
 base=mix(base,vec3(.42,.39,.32)+.075*sin(p.x*290.+p.y*40.),smoothstep(0.,.5,s.g));
 gl_FragColor=vec4(base+vec3(1.,.27,.035)*s.b*2.+vec3(.8,.72,.38)*pow(s.b,4.),1.);
}`;

export function workshopRenderer(canvas,gl,makePass,id){
  const outlineMode=id==='outline',weld=id==='welding';
  const display=makePass({outline,lightning,'drone-arm':arm,welding:weldDisplay}[id]);
  const update=outlineMode?makePass(mask):weld?makePass(weldStep):null;
  const size=512;
  function target(){
    const texture=gl.createTexture(),buffer=gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,size,size,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    for(const key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,key,gl.LINEAR);
    gl.bindFramebuffer(gl.FRAMEBUFFER,buffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0);
    return {texture,buffer};
  }
  let front=update?target():null,back=weld?target():null,previous=-1,pressed=false;
  const aim=[.64,.56];
  function point(e){
    const box=canvas.getBoundingClientRect();
    aim[0]=(e.clientX-box.left)/box.width;aim[1]=1-(e.clientY-box.top)/box.height;
  }
  if(id==='drone-arm'||weld){
    canvas.onpointermove=e=>{point(e);canvas.dispatchEvent(new Event('sceneinput'));};
    canvas.onpointerdown=e=>{point(e);pressed=true;canvas.setPointerCapture(e.pointerId);canvas.dispatchEvent(new Event('sceneactivate'));};
    canvas.onlostpointercapture=()=>{pressed=false;};
  }
  function draw(params,time){
    const ratio=Math.min(devicePixelRatio,2);
    const w=Math.max(1,Math.round(canvas.clientWidth*ratio)),h=Math.max(1,Math.round(canvas.clientHeight*ratio));
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    const reset=previous<0||time<previous;
    const dt=reset?0:Math.min(.12,time-previous);
    function pass(program,destination,texture){
      gl.bindFramebuffer(gl.FRAMEBUFFER,destination?.buffer??null);
      gl.viewport(0,0,destination?size:w,destination?size:h);
      gl.bindTexture(gl.TEXTURE_2D,texture??null);
      program.bind();const u=program.uniforms;
      if(u.viewport)gl.uniform2f(u.viewport,w,h);
      if(u.aim)gl.uniform2fv(u.aim,aim);
      const vals={time,dt,pressed:Number(pressed),init:Number(reset),
        amount:params.width*ratio||params.brush||params.reach||params.strength||0,
        extra:params.behind??params.cool??params.glow??params.strength};
      for(const [key,v] of Object.entries(vals))if(u[key])gl.uniform1f(u[key],v);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    }
    if(weld&&(reset||dt>=1/45)){
      pass(update,back,front.texture);[front,back]=[back,front];previous=time;
    }
    if(outlineMode)pass(update,front,null);
    pass(display,null,front?.texture);
  }
  draw.reset=()=>{previous=-1;aim[0]=.64;aim[1]=.56;};
  return draw;
}
