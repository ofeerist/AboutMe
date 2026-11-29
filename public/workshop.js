// Browser studies of the original HDRP passes, Shader Graph materials and weld compute kernels.
export const workshopScenes=[
  {id:'outline',name:'Selection Outline',project:'Static Dread: The Lighthouse',
    description:'Керосиновая лампа частично скрыта за удочкой. Меняйте толщину контура и видимость скрытой части.',
    controls:[['width','Толщина контура, px',1,12,1,4],['behind','За препятствием',0,1,.05,.35]],
    notes:[['Два прохода','Первый проход записывает силуэт игровой лампы в текстуру. Второй ищет границу по соседним пикселям. Толщина задаётся в экранных пикселях и сохраняется при изменении размеров окна.'],['Видимость за препятствием','В игровом HDRP Custom Pass сравниваются глубина выбранного объекта и глубина камеры. В веб-сцене передний слой задан спрайтом удочки. Один ползунок ослабляет только скрытый участок контура.']]},
  {id:'lightning',name:'Разряд',project:'Static Dread: The Submarine',
    description:'Разряд проходит между контактами игровой модели ShockTest. Подберите силу шума и яркость ядра, чтобы увидеть, как меняется форма канала.',
    controls:[['strength','Сила шума',0,.6,.01,.3],['glow','Свечение ядра',1,30,1,15]],
    notes:[['Одна дуга, разные формы','Анимированный шум меняет поперечное смещение вдоль разряда. Вдоль полосы прокручивается градиентный шум. Поперечный профиль определяет прозрачность и свечение ядра.'],['Параметры материала','Начальные значения силы шума и свечения взяты из игрового материала Lightning. В браузере ореол рассчитывается по расстоянию до канала, без постобработки HDRP.']]},
  {id:'welding',name:'Сварной шов',project:'Static Dread: The Submarine',
    description:'Зажмите кнопку мыши или проведите пальцем вдоль трещины. След остывает, а наплавленный металл остаётся на пластине.',
    controls:[['brush','Радиус кисти',.015,.11,.005,.05],['cool','Остывание',.15,1.5,.05,.45]],
    notes:[['Состояние поверхности','В WeldingCompute красный канал хранит повреждение, зелёный — наплавленный металл, синий — жар. Кисть одновременно закрывает трещину и нагревает шов.'],['Перенос в WebGL','Вместо compute kernel браузер чередует две текстуры: проход читает прошлое состояние и записывает следующее. Остывание меняет только канал жара, поэтому готовый шов остаётся виден.']]}
];

const common=`precision highp float;
varying vec2 uv;
uniform vec2 viewport,aim,lastAim;
uniform float time,amount,extra,dt,pressed,init;
uniform sampler2D state,art,detail;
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
vec4 lantern(){return sprite(art,space(uv)/vec2(.432,.685)+.5);}
`;
const mask=sprites+`void main(){gl_FragColor=vec4(lantern().a,0.,0.,1.);}`;
const outline=sprites+`void main(){
 vec2 p=space(uv);vec4 lamp=lantern();float outer=0.;
 for(int i=0;i<16;i++){float a=float(i)*.3926991;
   outer=max(outer,texture2D(state,uv+vec2(cos(a),sin(a))*amount/viewport).r);}
 vec3 col=mix(wall(p),lamp.rgb,lamp.a);
 vec4 rod=sprite(detail,(p-vec2(.12+.035*sin(time*.5),-.025))/vec2(.69,.85)+.5);
 col=mix(col,rod.rgb,rod.a);
 gl_FragColor=vec4(mix(col,vec3(.91,1.,.56),max(0.,outer-lamp.a)*mix(1.,extra,rod.a)),1.);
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
void main(){
 float w=min(1.18,viewport.x/viewport.y*.85);
 vec2 dims=vec2(w,w*245./418.);
 vec2 q=space(uv)/dims+.5;
 vec4 head=sprite(art,q);vec3 col=mix(wall(space(uv)),head.rgb,head.a);
 float along=(q.y-.09)/.82, across=(q.x-.055)/.21+.5;
 if(along>=0.&&along<=1.&&across>-.5&&across<1.5){
   float n=gradientNoise(vec2(along*10.+time*30.,across)*.4);
   float channel=clamp(1.-2.*abs(across+n*amount-.5),0.,1.);
   float intensity=pow(channel,extra);
   vec3 hdr=vec3(.003,152.68846,766.99615)*intensity*intensity;
   col+=1.-exp(-hdr*.10);
   col+=vec3(.85,.88,1.)*intensity;
 }
 gl_FragColor=vec4(col,1.);
}`;
const weldStep=common+`void main(){
 if(init>.5){float crack=texture2D(detail,uv).r;gl_FragColor=vec4(crack,0.,0.,smoothstep(0.,.1,crack));return;}
 vec4 s=texture2D(state,uv);
 float deposit=(1.-smoothstep(amount*.5,amount,line(uv,lastAim,aim)))*dt*1.2*pressed;
 gl_FragColor=vec4(max(0.,s.r-1.5*deposit),min(1.,s.g+deposit),clamp(s.b+2.*deposit-extra*dt,0.,1.),max(s.a,smoothstep(0.,.2,s.g+deposit)));
}`;
const weldDisplay=common+`void main(){
 vec4 s=texture2D(state,uv);
 vec3 plate=texture2D(art,uv).rgb;
 float grain=rand(floor(uv*245.));
 float fill=clamp(s.g*(.65+grain)*2.,0.,1.);
 float ridges=sin(uv.x*560.+uv.y*220.);
 vec2 gradient=vec2(texture2D(state,uv+vec2(.002,0)).g-s.g,texture2D(state,uv+vec2(0,.002)).g-s.g);
 vec3 n=normalize(vec3(-gradient*14.+vec2(ridges*s.g*.5),1.));
 float spec=pow(max(0.,dot(n,normalize(vec3(-.4,.3,1.)))),22.);
 vec3 bead=mix(vec3(0.,.0667,.0588),vec3(.003),fill)+spec*(.12+.45*fill);
 float damage=clamp(s.r*(.55+grain)*1.6,0.,1.);
 vec3 decal=bead+damage*vec3(.86,.91,.87);
 float feather=clamp(uv.x*(1.-uv.x)*uv.y*(1.-uv.y)*24.,0.,1.);
 vec3 col=mix(plate,decal,s.a*feather);
 float heat=pow(s.b,3.)*2.;
 col+=vec3(1.-exp(-1024.*heat),.13*(1.-exp(-12.*heat)),.018*heat)*s.a;
 gl_FragColor=vec4(col,1.);
}`;

export function workshopRenderer(canvas,gl,makePass,id,invalidate){
  const outlineMode=id==='outline',weld=id==='welding';
  const display=makePass({outline,lightning,welding:weldDisplay}[id]);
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
  const files={outline:['lamp.webp','rod.webp'],lightning:['prong.webp'],welding:['diesel-plate.webp','crack.png']}[id];
  let loaded=0,maskAspect=0,lastStroke=-Infinity;
  files.forEach((file,index)=>{
    const unit=index+1,texture=gl.createTexture(),image=new Image();
    for(const pass of [display,update]){
      const loc=pass?.uniforms[index===0?'art':'detail'];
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
  if(weld){
    canvas.onpointermove=e=>{point(e);canvas.dispatchEvent(new Event('sceneinput'));};
    canvas.onpointerdown=e=>{point(e);lastAim.splice(0,2,...aim);pressed=true;canvas.setPointerCapture(e.pointerId);canvas.dispatchEvent(new Event('sceneactivate'));};
    canvas.onlostpointercapture=()=>{pressed=false;};
  }
  function draw(params,time){
    if(loaded!==files.length)return;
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
      const vals={time,dt,pressed:Number(pressed),init:Number(reset),
        amount:params.width*ratio||params.brush||params.strength||0,
        extra:params.behind??params.cool??params.glow??params.strength};
      for(const [key,v] of Object.entries(vals))if(u[key])gl.uniform1f(u[key],v);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    }
    if(pressed)lastStroke=time;
    if(weld&&(reset||(dt>=1/45&&time-lastStroke<1/params.cool+.2))){
      pass(update,back,front.texture);[front,back]=[back,front];previous=time;lastAim[0]=aim[0];lastAim[1]=aim[1];
    }
    if(outlineMode&&maskAspect!==w/h){pass(update,front,null);maskAspect=w/h;}
    pass(display,null,front?.texture);
  }
  draw.reset=()=>{previous=-1;aim[0]=.64;aim[1]=.56;};
  return draw;
}
