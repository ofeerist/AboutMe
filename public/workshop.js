import {createLamp} from './lamp.js';
// Browser studies of the original HDRP passes, Shader Graph materials and weld compute kernels.
export const workshopScenes=[
  {id:'outline',name:'Selection Outline',project:'Static Dread: The Lighthouse',
    description:'Игровая модель керосиновой лампы стоит за банкой кофе. При выборе предмета контур повторяет его текущий силуэт.',
    controls:[['width','Толщина контура, px',1,12,1,4],['behind','За препятствием',0,1,.05,.35]],
    notes:[['Два прохода','Первый проход записывает силуэт игровой лампы в текстуру. Второй ищет границу по соседним пикселям. Толщина задаётся в экранных пикселях и сохраняется при изменении размеров окна.'],['Видимость за препятствием','В игровом HDRP Custom Pass сравниваются глубина выбранного объекта и глубина камеры. В веб-сцене передний слой задан игровой банкой кофе. Один ползунок ослабляет только скрытый участок контура.']]},
  {id:'lightning',name:'Разряд',project:'Static Dread: The Submarine',
    description:'Дрон накапливает заряд между контактами. После отпускания электрическая цепь переходит с ближайшего нароста на соседние.',
    controls:[['strength','Сила шума',0,.6,.01,.3],['glow','Свечение ядра',1,30,1,15]],
    notes:[['Одна дуга, разные формы','Анимированный шум меняет поперечное смещение вдоль разряда. Вдоль полосы прокручивается градиентный шум. Поперечный профиль определяет прозрачность и свечение ядра.'],['Параметры материала','Начальные значения силы шума и свечения взяты из игрового материала Lightning. В браузере ореол рассчитывается по расстоянию до канала, без постобработки HDRP.']]},
  {id:'welding',name:'Сварной шов',project:'Static Dread: The Submarine',
    description:'Заварите трещину на обшивке. Нагретый металл выпускает пузырьки и остывает. Как в мини-игре, ремонт засчитывается при закрытии 90% повреждения.',
    controls:[['brush','Радиус кисти',.01,.08,.005,.015],['cool','Остывание',.05,1.5,.05,.15]],
    notes:[['Состояние поверхности','В WeldingCompute красный канал хранит повреждение, зелёный — наплавленный металл, синий — жар. Кисть одновременно закрывает трещину и нагревает шов.'],['Перенос в WebGL','Вместо compute kernel браузер чередует две текстуры: проход читает прошлое состояние и записывает следующее. Остывание меняет только канал жара, поэтому готовый шов остаётся виден.']]}
];

const common=`precision highp float;
varying vec2 uv;
uniform vec2 viewport,aim,lastAim;
uniform float time,amount,extra,dt,pressed,init,hovered,charge,shot;
uniform sampler2D state,art,detail,tool;
vec2 space(vec2 v){return (v-.5)*vec2(viewport.x/viewport.y,1.);}
float line(vec2 p,vec2 a,vec2 b){vec2 e=b-a;return length(p-a-e*clamp(dot(p-a,e)/max(dot(e,e),.00001),0.,1.));}
float coat(float d){return 1.-smoothstep(-.001,.002,d);}
float rand(vec2 v){return fract(sin(dot(v,vec2(41.3,289.1)))*43758.545);}
float jitter(float x,float t){float k=floor(x),f=fract(x);return mix(rand(vec2(k,t)),rand(vec2(k+1.,t)),f*f*(3.-2.*f))-.5;}
vec3 wall(vec2 p){float light=exp(-dot(p,p)*2.);
return mix(vec3(.025,.045,.055),vec3(.12,.17,.18),light)+.018*rand(floor(p*480.));}
vec3 iron(float d){return mix(vec3(.12,.20,.20),vec3(.6,.67,.55),smoothstep(.0,.012,-d));}
`;

const sprites=common+`
vec4 sprite(sampler2D tex,vec2 q){
 if(any(lessThan(q,vec2(0.)))||any(greaterThan(q,vec2(1.))))return vec4(0.);
 return texture2D(tex,q);
}
`;
const outline=sprites+`void main(){
 vec4 lamp=texture2D(state,uv);
 vec3 col=mix(wall(space(uv)),lamp.rgb,lamp.a);
 vec4 jar=sprite(detail,(space(uv)-vec2(.14,-.23))/vec2(.23,.31)+.5);
 col=mix(col,jar.rgb,jar.a);
 vec4 blocker=sprite(detail,(space(aim)-vec2(.14,-.23))/vec2(.23,.31)+.5);
 if(hovered>.5&&blocker.a<.5&&texture2D(state,aim).a>.5){
   float outer=0.;
   for(int i=0;i<16;i++){float a=float(i)*.3926991;
     outer=max(outer,texture2D(state,uv+vec2(cos(a),sin(a))*amount/viewport).a);}
   col=mix(col,vec3(.91,1.,.56),max(0.,outer-lamp.a)*mix(1.,extra,jar.a));
 }
 gl_FragColor=vec4(col,1.);
}`;
const lightning=sprites+`
vec2 gradient(vec2 cell){
 float phase=6.283185*rand(cell);
 return vec2(cos(phase),sin(phase));
}
float gradientNoise(vec2 p){
 vec2 i=floor(p),f=fract(p),t=f*f*f*(f*(f*6.-15.)+10.);
 float a=dot(gradient(i),f),b=dot(gradient(i+vec2(1,0)),f-vec2(1,0));
 float c=dot(gradient(i+vec2(0,1)),f-vec2(0,1)),d=dot(gradient(i+1.),f-1.);
 return .5+mix(mix(a,b,t.x),mix(c,d,t.x),t.y);
}
float bolt(vec2 p,vec2 a,vec2 b,float age,float seed){
 if(age<0.||age>.4)return 0.;
 vec2 axis=b-a;float t=dot(p-a,axis)/dot(axis,axis);
 if(t<0.||t>1.)return 0.;
 float segment=min(floor(t*8.),7.),u=t*8.-segment;
 float frame=floor(time*24.);vec2 norm=normalize(vec2(-axis.y,axis.x));
 float j0=segment<.5?0.:rand(vec2(segment+seed,frame))-.5;
 float j1=segment>6.5?0.:rand(vec2(segment+1.+seed,frame))-.5;
 float jitter=(mix(j0,j1,u)+.28*(gradientNoise(vec2(t*10.+time*30.,seed))-.5))*amount*.18;
 float d=abs(dot(p-a,norm)-jitter);
 return pow(max(0.,1.-d/.036),extra)*(1.-age/.4);
}
void main(){
 float scale=min(1.,viewport.x/viewport.y/1.45);
 vec2 p=space(uv)/scale;
 vec3 col=wall(space(uv));vec2 source=vec2(-.39,-.075);
 vec4 head=sprite(art,vec2(1.,0.)+(p-vec2(-.60,-.12))/vec2(-.42,.25)+vec2(-.5,.5));
 col=mix(col,head.rgb,head.a);
 vec2 nodes[4];nodes[0]=vec2(-.14,.09);nodes[1]=vec2(.13,-.07);
 nodes[2]=vec2(.36,.12);nodes[3]=vec2(.61,.005);
 float power=0.;vec2 start=source;
 for(int i=0;i<4;i++){
   vec2 end=nodes[i];float age=shot-float(i)*.08;
   vec4 tissue=sprite(detail,(p-end)/vec2(.245,.20)+.5);
   col=mix(col,tissue.rgb*(.8+.8*max(0.,1.-abs(age-.08)*3.)),tissue.a);
   power+=bolt(p,start,end,age,float(i)*11.);
   start=end;
 }
 if(pressed>.5){float interval=mix(.30,.05,charge*charge);
   power+=bolt(p,source,source-vec2(.01,.12),mod(time,interval)*.4/interval,37.);}
 col+=1.-exp(-vec3(.003,152.688,766.996)*power*power*.10);
 gl_FragColor=vec4(col+vec3(.8,.9,1.)*power,1.);
}`;
const weldStep=common+`void main(){
 if(init>.5){float crack=texture2D(detail,uv).r;gl_FragColor=vec4(crack,0.,0.,smoothstep(0.,.1,crack));return;}
 vec4 s=texture2D(state,uv);
 float deposit=(1.-smoothstep(amount*.5,amount,line(uv,lastAim,aim)))*dt*3.*pressed;
 gl_FragColor=vec4(max(0.,s.r-1.5*deposit),min(1.,s.g+deposit),clamp(s.b+2.*deposit-extra*dt,0.,1.),max(s.a,smoothstep(0.,.2,s.g+deposit)));
}`;
const weldDisplay=sprites+`void main(){
 vec4 s=texture2D(state,uv);
 vec3 plate=texture2D(art,uv).rgb;
 vec2 cell=floor(uv*128.);float grain=.125*rand(cell*2.)+.25*rand(cell)+.5*rand(floor(cell*.5));
 float fill=clamp(s.g*(.65+grain)*2.,0.,1.);
 float ridges=sin(uv.x+uv.y);
 vec2 gradient=vec2(texture2D(state,uv+vec2(.002,0)).g-s.g,texture2D(state,uv+vec2(0,.002)).g-s.g);
 vec3 n=normalize(vec3(-gradient*14.+vec2(ridges*s.g*.5),1.));
 float spec=pow(max(0.,dot(n,normalize(vec3(-.4,.3,1.)))),22.);
 vec3 bead=mix(vec3(0.,.0667,.0588),vec3(.003),fill)+spec*(.12+.45*fill);
 float damage=clamp(s.r*(.55+grain)*1.6,0.,1.);
 vec3 decal=bead+damage*vec3(.86,.91,.87);
 float feather=clamp(uv.x*(1.-uv.x)*uv.y*(1.-uv.y)*16.,0.,1.);
 vec3 col=mix(plate,decal,s.a*feather);
 float heat=pow(s.b,3.)*2.*feather;
 col+=vec3(1.-exp(-1024.*heat),.13*(1.-exp(-12.*heat)),.018*heat)*s.a;
 if(hovered>.5){
   vec2 tip=space(uv)-space(aim);vec4 nozzle=sprite(tool,tip/vec2(.30,.23)+vec2(.035,.69));
   col=mix(col,nozzle.rgb,nozzle.a);
   if(pressed>.5){
     float r=length(tip);col+=vec3(.55,.68,.78)*exp(-r*140.);
   }
 }
 // Rising bubbles sample the residual heat directly below their current position.
 vec2 aspect=vec2(viewport.x/viewport.y,1.);
 for(int i=0;i<4;i++){
   float lane=float(i),phase=fract(time*1.2+lane*.253);
   vec2 origin=uv-vec2(.012*sin(phase*6.+lane),phase*.105)/aspect;
   vec2 cell=floor(origin*aspect*72.);
   vec2 center=(cell+vec2(.25+.5*rand(cell+lane),.5))/72.;
   vec2 sampleUV=center/aspect;
   float warmth=texture2D(state,clamp(sampleUV,0.,1.)).b;
   float ring=abs(length(origin*aspect-center)-mix(.001,.005,phase));
   col+=vec3(.28,.46,.48)*(1.-smoothstep(.0006,.002,ring))*warmth*(1.-phase)*step(.5,rand(cell+lane));
 }
 gl_FragColor=vec4(col,1.);
}`;

export function workshopRenderer(canvas,gl,makePass,id,invalidate,program){
  const outlineMode=id==='outline',weld=id==='welding';
  const display=makePass({outline,lightning,welding:weldDisplay}[id]);
  const update=weld?makePass(weldStep):null;
  const paintLamp=outlineMode?createLamp(gl,program,()=>{maskAspect=0;invalidate();}):null;
  const size=weld?256:512;
  function target(){
    const texture=gl.createTexture(),buffer=gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,size,size,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    for(const key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,key,gl.LINEAR);
    gl.bindFramebuffer(gl.FRAMEBUFFER,buffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0);
    if(outlineMode){
      const depth=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
      gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,size,size);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
    }
    return {texture,buffer};
  }
  let front=(weld||outlineMode)?target():null,back=weld?target():null,previous=-1,pressed=false;
  const files={outline:['lamp-atlas.webp','coffee.webp'],lightning:['prong.webp','growth.webp'],welding:['diesel-plate.webp','crack.png','welder.webp']}[id];
  let loaded=0,maskAspect=0,lastStroke=-Infinity;
  files.forEach((file,index)=>{
    const unit=index+1,texture=gl.createTexture(),image=new Image();
    for(const pass of [display,update]){
      const loc=pass?.uniforms[['art','detail','tool'][index]];
      if(loc){pass.bind();gl.uniform1i(loc,unit);}
    }
    image.onload=()=>{
      gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
      for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      gl.activeTexture(gl.TEXTURE0);loaded++;invalidate();
    };
    image.src='materials/'+file;
  });
  const aim=[.64,.56],lastAim=aim.slice();
  function point(e){
    const box=canvas.getBoundingClientRect();
    aim[0]=(e.clientX-box.left)/box.width;aim[1]=1-(e.clientY-box.top)/box.height;
  }
  const lightningMode=id==='lightning';
  const status=canvas.closest('article').querySelector('.scene-status');
  let hover=false,yaw=.5,pitch=.13,drag=null,chargeStart=0,shotStart=-100,clock=0,charge=0,activeId=null;
  let initialCount=0,lastCheck=-1,repair=0,needsCheck=false;
  const pixels=weld?new Uint8Array(size*size*4):null;
  function report(text){if(status.textContent!==text)status.textContent=text;}
  function stop(cancelled){
    if(lightningMode&&pressed){
      if(!cancelled&&charge>=1/3){shotStart=clock;report('Разряд');}
      else report('Заряд сброшен');
    }
    if(weld&&pressed)needsCheck=true;
    pressed=false;drag=null;activeId=null;
  }
  canvas.onpointermove=e=>{
    if(!e.isPrimary)return;
    point(e);hover=true;
    if(drag){yaw=drag.yaw+(e.clientX-drag.x)*.012;pitch=Math.max(-.7,Math.min(.7,drag.pitch+(e.clientY-drag.y)*.008));maskAspect=0;}
    canvas.dispatchEvent(new Event('sceneinput'));
  };
  canvas.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    point(e);hover=true;activeId=e.pointerId;
    canvas.setPointerCapture(e.pointerId);
    if(outlineMode){drag={x:e.clientX,y:e.clientY,yaw,pitch};}
    else {pressed=true;chargeStart=clock;charge=0;lastAim.splice(0,2,...aim);}
    canvas.dispatchEvent(new Event(outlineMode?'sceneinput':'sceneactivate'));
  };
  canvas.onpointerup=e=>{
    if(e.pointerId!==activeId)return;
    stop(false);if(e.pointerType==='touch')hover=false;
    canvas.dispatchEvent(new Event('sceneinput'));
  };
  canvas.onpointercancel=()=>{stop(true);hover=false;invalidate();};
  canvas.onlostpointercapture=()=>{if(activeId!==null)stop(true);};
  canvas.onpointerleave=()=>{if(activeId===null){hover=false;invalidate();}};
  function countCracks(target){
    gl.bindFramebuffer(gl.FRAMEBUFFER,target.buffer);
    gl.readPixels(0,0,size,size,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
    let count=0;for(let i=0;i<pixels.length;i+=4)if(pixels[i]>229)count++;
    return count;
  }
  function draw(params,time){
    if(loaded!==files.length)return;
    clock=time;
    if(lightningMode&&pressed){charge=Math.min(1,(time-chargeStart)/3);
      report(charge<1/3?'Заряд '+Math.floor(charge*100)+'%':'Готов к разряду · '+Math.floor(charge*100)+'%');}

    const ratio=Math.min(devicePixelRatio,1.5,Math.sqrt(800000/(canvas.clientWidth*canvas.clientHeight)));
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
      if(u.lastAim)gl.uniform2fv(u.lastAim,lastAim);
      const vals={time,dt,hovered:Number(hover),charge,shot:time-shotStart,pressed:Number(pressed),init:Number(reset),
        amount:params.width*ratio||params.brush||params.strength||0,
        extra:params.behind??params.cool??params.glow??params.strength};
      for(const [key,v] of Object.entries(vals))if(u[key])gl.uniform1f(u[key],v);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    }
    if(pressed)lastStroke=time;
    if(weld&&(reset||(dt>=1/45&&time-lastStroke<1/params.cool+.2))){
      pass(update,back,front.texture);[front,back]=[back,front];previous=time;lastAim[0]=aim[0];lastAim[1]=aim[1];
    }
    if(weld&&(reset||needsCheck||(pressed&&time-lastCheck>=.5))){
      const count=countCracks(front);
      if(reset){initialCount=count;repair=0;}
      if(initialCount)repair=Math.max(repair,1-count/initialCount);
      report(repair>=.9?'Шов восстановлен':'Ремонт '+Math.round(repair*100)+'%');
      lastCheck=time;needsCheck=false;
    }
    if(outlineMode&&maskAspect!==w/h){
      if(paintLamp(front,size,w,h,yaw,pitch))maskAspect=w/h;
    }
    pass(display,null,front?.texture);
  }
  draw.reset=()=>{stop(true);previous=-1;shotStart=-100;charge=0;yaw=.5;pitch=.13;maskAspect=0;hover=false;report('');aim[0]=.64;aim[1]=.56;};
  return draw;
}
