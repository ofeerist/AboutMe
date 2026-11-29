export const weldingScene={id:'welding',name:'Сварной шов',project:'Static Dread: The Submarine',
    description:'Заварите трещину на обшивке. Нагретый металл выпускает пузырьки и остывает. Как в мини-игре, ремонт засчитывается при закрытии 90% повреждения.',
    controls:[['brush','Радиус кисти',.01,.08,.005,.015],['cool','Остывание',.05,1.5,.05,.15]],
    notes:[['Состояние поверхности','В WeldingCompute красный канал хранит повреждение, зелёный — наплавленный металл, синий — жар. Кисть одновременно закрывает трещину и нагревает шов.'],['Перенос в WebGL','Вместо compute kernel браузер чередует две текстуры: проход читает прошлое состояние и записывает следующее. Остывание меняет только канал жара, поэтому готовый шов остаётся виден.']]};

const common=`precision highp float;
varying vec2 uv;
uniform vec2 viewport,aim,lastAim;
uniform float time,amount,extra,dt,pressed,init;
uniform sampler2D state,art,detail;
float line(vec2 p,vec2 a,vec2 b){vec2 e=b-a;return length(p-a-e*clamp(dot(p-a,e)/max(dot(e,e),.00001),0.,1.));}
float rand(vec2 v){return fract(sin(dot(v,vec2(41.3,289.1)))*43758.545);}
`;
const weldStep=common+`void main(){
 if(init>.5){float crack=texture2D(detail,uv).r;gl_FragColor=vec4(crack,0.,0.,smoothstep(0.,.1,crack));return;}
 vec4 s=texture2D(state,uv);
 float deposit=(1.-smoothstep(amount*.5,amount,line(uv,lastAim,aim)))*dt*3.*pressed;
 // Carry fractional cooling between frames on an RGBA8 simulation target.
 float cooling=(floor(time*extra*255.)-floor((time-dt)*extra*255.))/255.;
 gl_FragColor=vec4(max(0.,s.r-1.5*deposit),min(1.,s.g+deposit),clamp(s.b+2.*deposit-cooling,0.,1.),max(s.a,smoothstep(0.,.2,s.g+deposit)));
}`;
const weldDisplay=common+`// Keep the square game projector centered on the branching damage on any screen.
vec2 project(vec2 screen){
 return vec2(.655,.754)+(screen-.5)*viewport/min(viewport.x/.78,viewport.y/.62);
}
float valueNoise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(rand(i),rand(i+vec2(1,0)),f.x),mix(rand(i+vec2(0,1)),rand(i+1.),f.x),f.y);
}
float heightAt(vec2 p){return texture2D(state,p).g*sin(p.x);}
void main(){
 vec2 p=project(uv);
 vec3 col=texture2D(art,uv).rgb;
 vec4 s=texture2D(state,p);
 if(s.a>0. && all(greaterThanEqual(p,vec2(0))) && all(lessThanEqual(p,vec2(1)))){
   vec2 cell=floor(p*128.)*2.;
   float grain=.125*valueNoise(cell)+.25*valueNoise(cell*.5)+.5*valueNoise(cell*.25);
   float metal=clamp(s.g*grain,0.,1.);
   float crack=texture2D(state,(floor(p*512.)+.5)/512.).r*grain;
   vec3 base=mix(vec3(0.,.06667,.05882),vec3(0.),metal)+vec3(crack);
   float texel=1./512.;
   vec2 slope=vec2(heightAt(p+vec2(texel,0))-heightAt(p-vec2(texel,0)),
                   heightAt(p+vec2(0,texel))-heightAt(p-vec2(0,texel)));
   vec3 n=normalize(vec3(-.5*slope/(2.*texel),1.));
   vec3 light=normalize(vec3(-.5,.65,.75));
   float roughness=1.-mix(.5,1.,metal),metallic=mix(.8,1.,metal);
   vec3 r=reflect(vec3(0.,0.,-1.),n);
   float reflection=pow(max(0.,dot(r,light)),mix(38.,5.,roughness));
   vec3 surface=base*(.4+.6*max(0.,dot(n,light)))+mix(vec3(.04),base,metallic)*(.2+4.*reflection);
   float feather=16.*p.x*(1.-p.x)*p.y*(1.-p.y);
   surface*=feather;
   float emission=1024.*2.*pow(s.b,3.)*feather;
   surface.r+=emission/(1.+emission);
   col=mix(col,surface,s.a*feather);
 }
 // Approximate the HDR emission spilling onto the surrounding plate.
 float halo=0.;
 for(int i=0;i<8;i++){
   float angle=float(i)*.785398;
   vec2 dir=vec2(cos(angle),sin(angle));
   float nearHeat=texture2D(state,p+dir*.009).b;
   float farHeat=texture2D(state,p+dir*.022).b;
   halo+=nearHeat*nearHeat*.075+farHeat*farHeat*.033;
 }
 col+=vec3(.29,.012,.004)*halo;
 // Rising bubbles sample the residual heat directly below their current position.
 vec2 aspect=vec2(viewport.x/viewport.y,1.);
 for(int i=0;i<4;i++){
   float lane=float(i),phase=fract(time*1.2+lane*.253);
   vec2 origin=uv-vec2(.012*sin(phase*6.+lane),phase*.105)/aspect;
   vec2 cell=floor(origin*aspect*72.);
   vec2 center=(cell+vec2(.25+.5*rand(cell+lane),.5))/72.;
   vec2 sampleUV=center/aspect;
   float warmth=texture2D(state,clamp(project(sampleUV),0.,1.)).b;
   float ring=abs(length(origin*aspect-center)-mix(.001,.005,phase));
   col+=vec3(.28,.46,.48)*(1.-smoothstep(.0006,.002,ring))*warmth*(1.-phase)*step(.5,rand(cell+lane));
 }
 gl_FragColor=vec4(col,1.);
}`;

export function weldingRenderer(canvas,gl,makePass,invalidate){
  const display=makePass(weldDisplay),update=makePass(weldStep);
  const size=512;
  function target(){
    const texture=gl.createTexture(),buffer=gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,size,size,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    for(const key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,key,gl.LINEAR);
    gl.bindFramebuffer(gl.FRAMEBUFFER,buffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0);
    for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE);
    return {texture,buffer};
  }
  let front=target(),back=target(),previous=-1,pressed=false;
  const files=['diesel-plate.webp','crack.png'];
  let loaded=0,lastStroke=-Infinity;
  files.forEach((file,index)=>{
    const unit=index+1,texture=gl.createTexture(),image=new Image();
    for(const pass of [display,update]){
      const loc=pass?.uniforms[['art','detail'][index]];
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
    const scale=Math.min(box.width/.78,box.height/.62);
    aim[0]=.655+(e.clientX-box.left-box.width/2)/scale;
    aim[1]=.754-(e.clientY-box.top-box.height/2)/scale;
  }
  const status=canvas.closest('article').querySelector('.scene-status');
  let activeId=null,initialCount=0,lastCheck=-1,repair=0,needsCheck=false;
  const pixels=new Uint8Array(size*size*4);
  function report(text){if(status.textContent!==text)status.textContent=text;}
  function stop(){needsCheck=pressed;pressed=false;activeId=null;}
  canvas.onpointermove=e=>{if(e.pointerId===activeId)point(e);};
  canvas.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    point(e);activeId=e.pointerId;pressed=true;lastAim.splice(0,2,...aim);
    canvas.setPointerCapture(e.pointerId);
    canvas.dispatchEvent(new Event('sceneactivate'));
  };
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(e.pointerId===activeId)stop();};
  function countCracks(target){
    gl.bindFramebuffer(gl.FRAMEBUFFER,target.buffer);
    gl.readPixels(0,0,size,size,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
    let count=0;for(let i=0;i<pixels.length;i+=4)if(pixels[i]>229)count++;
    return count;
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
      const vals={time,dt,pressed:Number(pressed),init:Number(reset),amount:params.brush,extra:params.cool};
      for(const [key,v] of Object.entries(vals))if(u[key])gl.uniform1f(u[key],v);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    }
    if(pressed)lastStroke=time;
    if(reset||(dt>=1/45&&time-lastStroke<1/params.cool+.2)){
      pass(update,back,front.texture);[front,back]=[back,front];previous=time;lastAim[0]=aim[0];lastAim[1]=aim[1];
    }
    if(reset||needsCheck||(pressed&&time-lastCheck>=.5)){
      const count=countCracks(front);
      if(reset){initialCount=count;repair=0;}
      if(initialCount)repair=Math.max(repair,1-count/initialCount);
      report(repair>=.9?'Шов восстановлен':'Ремонт '+Math.round(repair*100)+'%');
      lastCheck=time;needsCheck=false;
    }
    pass(display,null,front.texture);
  }
  draw.reset=()=>{stop();previous=-1;lastStroke=-Infinity;};
  return draw;
}
