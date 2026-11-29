import {workshopRenderer} from './workshop.js';
import {contacts,origins} from './contacts.js';

// TerrainScanner's distance pulse and density mask on an orthographic seabed.
const terrainVertex = `
attribute vec2 position;
uniform vec2 viewport;
uniform vec3 sources[2];
uniform vec2 waveA[10],waveB[10];
uniform float scanRadii[10];
uniform float lift, density, ringWidth, pixelRatio, baseDensity;
uniform float boost, visibility, colorDistance, forceWidth, variation;
varying vec3 tint;
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*4375.5453);}
void main(){
  vec2 p=position;
  float h=0.;
  for(int i=0;i<4;i++){
    float k=float(i)+1.;
    h+=abs(sin(p.x*k*3.+sin(p.y*3.1*k))*cos(p.y*k*2.3))*.25/k;
  }
  h*=1.05*exp(-1.7*dot(p,p))+.18;
  vec3 world=vec3(p.x,h*.42,p.y)*95.;
  float dist=length(world);
  float cameraDistance=distance(world,vec3(0.,18.,-48.));
  float gap=500.;
  float scanDisplacement=0.;
  for(int i=0;i<10;i++){
    float r=scanRadii[i];
    if(r<0.)continue;
    float offset=dist-r;
    gap=min(gap,abs(offset));
    float envelope=1.-smoothstep(0.,ringWidth,abs(offset));
    scanDisplacement+=envelope*cos(3.14159*offset/ringWidth);
  }
  float pulse=1.-smoothstep(0.,ringWidth,gap);
  float discovery=.8*(1.-smoothstep(10.,105.,dist));
  float probability=(baseDensity+discovery*(density-baseDensity)*1.4)
                    *pow(max(0.,1.-cameraDistance/800.),1.41);
  if(gap<forceWidth)probability+=boost;
  float depth=clamp((cameraDistance-1.)/(colorDistance-1.),0.,1.);
  vec3 color=mix(vec3(.093372,1.,0.),vec3(1.,.440732,.127359),depth);
  if(pulse>.01)color=vec3(1.,.12549,0.);
  // ModelSoundSource: radius = age * 10, cubic amplitude fade over 50 units.
  vec2 range=vec2(distance(world,sources[0]),distance(world,sources[1]));
  vec2 echo=vec2(0.);
  for(int i=0;i<10;i++){
    vec2 radii=vec2(waveA[i].x,waveB[i].x);
    vec2 amplitude=vec2(waveA[i].y,waveB[i].y);
    vec2 offset=range-radii;
    vec2 packet=1.-smoothstep(vec2(0.),vec2(4.),abs(offset));
    echo+=packet*amplitude*cos(offset*1.25);
  }
  // Add signed heights before deriving brightness so opposite phases cancel.
  float field=.65*scanDisplacement+echo.x+echo.y;
  float signal=abs(field);
  h+=.0105*lift*clamp(field,-2.,2.);
  probability+=signal*2.5;
  vec2 weights=abs(echo);
  vec3 echoColor=(weights.x*vec3(.30,1.,.80)+weights.y*vec3(.22,.76,1.))/max(.001,weights.x+weights.y);
  color=mix(color,echoColor,smoothstep(.01,.45,abs(echo.x+echo.y))*min(1.,signal*2.));
  float alpha=visibility*(1.-hash(p.yx)*variation)*(1.+pulse*3.)*(1.+discovery*1.45);
  tint=color*clamp(alpha+signal,0.,1.);
  float aspect=viewport.x/viewport.y;
  float zoom=min(1.,aspect/1.8);
  vec2 iso=vec2((p.x*.90-p.y*.76)/aspect,(p.x*.30+p.y*.37+h*.98)-.25)*zoom*1.68;
  gl_Position=vec4(iso,0.,1.);
  gl_PointSize=(1.15+.8*h+pulse*.9+signal*1.3)*pixelRatio;
  if(hash(p)>probability) gl_Position.x=3.;
}`;
const dots = `precision mediump float;varying vec3 tint;
void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(tint,1.-smoothstep(.3,.5,d));}`;
const quad = 'attribute vec2 position;varying vec2 uv;void main(){uv=position*.5+.5;gl_Position=vec4(position,0.,1.);}';
const surface = `precision highp float;
varying vec2 uv;
uniform vec2 viewport, pointer;
uniform float time;
void main(){
  vec2 aspect=vec2(viewport.x/viewport.y,1.);
  vec2 p=(uv-.5)*aspect;
  // A fictional archipelago, surveyed as nested isobaths on a plotting chart.
  vec2 q=mat2(.87,-.50,.50,.87)*p;
  float ridge=q.y+.13*sin(q.x*6.)+.036*sin(q.x*17.);
  float height=.36*exp(-18.*ridge*ridge)*( .72+.35*cos(q.x*8.))
              +.027*sin(q.y*29.+q.x*8.)+.012*cos(q.x*41.-q.y*24.);
  float band=abs(fract(height*28.+.5)-.5);
  float contour=1.-smoothstep(.014,.072,band);
  float land=smoothstep(.325,.335,height);
  vec3 sea=mix(vec3(.038,.085,.105),vec3(.095,.215,.23),clamp(height*2.3,0.,1.));
  vec3 color=mix(sea,vec3(.29,.31,.24),land);
  color+=contour*mix(vec3(.09,.17,.16),vec3(.13,.12,.07),land);
  vec2 cell=abs(fract(p*8.+.5)-.5);
  color+=.036*(1.-smoothstep(.002,.014,min(cell.x,cell.y)));
  float d=length((uv-pointer)*aspect);
  float echo=exp(-d*14.)*(.5+.5*cos(d*65.-time*2.));
  gl_FragColor=vec4(color+echo*vec3(.015,.10,.09),1.);
}`;

// The eye is painted directly on Pic6. Move its pupil inside the lantern.
const portrait = `precision highp float;
varying vec2 uv;
uniform sampler2D painting, hauntedPainting, frame;
uniform vec2 viewport, gaze;
uniform float time, level, amplitude, frequency, wobbleSpeed, lens, lensSpeed;
uniform float eyeAlpha, pupilSize, outlineSize, travel, grain;
float random(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){
  vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(random(i),random(i+vec2(1,0)),f.x),
             mix(random(i+vec2(0,1)),random(i+1.),f.x),f.y);
}
void main(){
  float side=min(viewport.x,viewport.y)*.86;
  vec2 framed=(uv-.5)*viewport/(side*vec2(.691,1.))+.5;
  if(any(lessThan(framed,vec2(0.)))||any(greaterThan(framed,vec2(1.))))discard;
  vec4 wood=texture2D(frame,framed);
  if(wood.a<.25)discard;
  if(wood.a>.70){gl_FragColor=vec4(wood.rgb,1.);return;}
  // Frame.6-image uses only the portrait strip of the square game texture.
  vec2 q=mix(vec2(.205,.025),vec2(.815,.976),(framed-vec2(.09,.05))/vec2(.82,.89));
  float wave=amplitude*sin(q.x*frequency+time*wobbleSpeed);
  vec2 v=q+wave-.5;
  float k=lens*sin(time*lensSpeed);
  vec2 distorted=q-.5+length(v)*v*k;
  vec2 warped=.5+distorted/(1.+k*.5);
  vec2 margin=min(q-vec2(.185,.012),vec2(.825,.99)-q);
  float interior=smoothstep(0.,.07,min(margin.x,margin.y));
  vec2 coord=clamp(mix(q,warped,level*interior),vec2(.19,.015),vec2(.82,.985));
  vec3 base=texture2D(painting,q).rgb;
  vec2 eyeCenter=vec2(.523,.892);
  vec2 eye=coord-eyeCenter;
  float mask=1.-smoothstep(.45,1.,length(eye/(vec2(.067,.039)*outlineSize)));
  vec2 pupilUV=coord+mask*(eye*(1./pupilSize-1.)-gaze*travel*.07);
  vec3 haunted=texture2D(hauntedPainting,clamp(pupilUV,0.,1.)).rgb;
  vec3 patina=vec3(.040,.302,0.)*(noise(distorted*50.+time*.1)*.125+noise(distorted*25.+time*.05)*.25+noise(distorted*12.5+time*.025)*.5)*grain;
  gl_FragColor=vec4(mix(base,haunted+patina,level*eyeAlpha),1.);
}`;

export function createRenderer(canvas, mode, invalidate){
  const gl=canvas.getContext('webgl',{alpha:true,antialias:false});
  if(!gl) throw Error('WebGL unavailable');
  function program(vertex,fragment){
    const result=gl.createProgram();
    for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,source);
      gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(result,shader);
    }
    gl.linkProgram(result);
    if(!gl.getProgramParameter(result,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(result));
    return result;
  }
  function mesh(vertex,fragment,coords){
    const shader=program(vertex,fragment), buffer=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(coords),gl.STATIC_DRAW);
    const uniforms={};
    for(let i=0;i<gl.getProgramParameter(shader,gl.ACTIVE_UNIFORMS);i++){
      const name=gl.getActiveUniform(shader,i).name;
      uniforms[name]=gl.getUniformLocation(shader,name);
    }
    const pos=gl.getAttribLocation(shader,'position');
    return {uniforms,bind(){
      gl.useProgram(shader);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
    }};
  }
  if(typeof mode==='string'){
    return workshopRenderer(canvas,gl,fragment=>mesh(quad,fragment,[-1,-1,1,-1,-1,1,1,1]),mode,invalidate,program);
  }
  const coords=[];
  if(mode===0){
    for(let row=0;row<=190;row++)for(let col=0;col<=225;col++)
      coords.push(col/225*2.25-1.125,row/190*1.9-.95);
  }
  const bed=mode===0?mesh(terrainVertex,dots,coords):null;
  const waves=contacts.map(()=>new Float32Array(20));
  if(bed){
    bed.bind();
    gl.uniform3fv(bed.uniforms['sources[0]'],origins);
  }
  const overlay=mode===0?null:mesh(quad,mode===2?portrait:surface,[-1,-1,1,-1,-1,1,1,1]);
  if(mode===2){
    overlay.bind();
    const urls=['lighthouse.webp','lighthouse-eye.webp','frame-6.png'];
    const samplers=['painting','hauntedPainting','frame'];
    urls.forEach((url,index)=>{
      const texture=gl.createTexture(), image=new Image();
      gl.uniform1i(overlay.uniforms[samplers[index]],index);
      image.onload=()=>{
        gl.activeTexture(gl.TEXTURE0+index);
        gl.bindTexture(gl.TEXTURE_2D,texture);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
        for(const parameter of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])
          gl.texParameteri(gl.TEXTURE_2D,parameter,gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
        invalidate();
      };
      image.src=url;
    });
  }
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  return (params,time,gaze,radii)=>{
    const ratio=Math.min(devicePixelRatio,mode===1?1:1.5,Math.sqrt(900000/(canvas.clientWidth*canvas.clientHeight)));
    const w=Math.round(canvas.clientWidth*ratio),h=Math.round(canvas.clientHeight*ratio);
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT);
    if(mode===0){
      bed.bind();const u=bed.uniforms;
      gl.uniform2f(u.viewport,w,h);gl.uniform1f(u.pixelRatio,ratio);
      gl.uniform1fv(u['scanRadii[0]'],radii);
      contacts.forEach(({id,phase,envelope},source)=>{
        const elapsed=time+phase;
        const beat=Math.floor(elapsed*2);
        for(let i=0;i<10;i++){
          const radius=(elapsed-(beat-i)*.5)*10;
          const strength=envelope[((beat-i)%8+8)%8]*params[id]/100;
          waves[source][2*i]=radius;
          waves[source][2*i+1]=strength*(1-(radius/50)**3);
        }
        gl.uniform2fv(u[source===0?'waveA[0]':'waveB[0]'],waves[source]);
      });
      const values={lift:params.lift,ringWidth:params.ringWidth,density:params.density,
        baseDensity:.101,boost:4,visibility:3.18,colorDistance:75.39,forceWidth:.32,variation:1};
      for(const [name,value] of Object.entries(values))gl.uniform1f(u[name],value);
      gl.drawArrays(gl.POINTS,0,coords.length/2);
    }
    if(mode!==0){
      overlay.bind();const u=overlay.uniforms;
      gl.uniform2f(u.viewport,w,h);
      gl.uniform1f(u.time,time);
      if(mode===1){
        gl.uniform2fv(u.pointer,gaze);
      }else{
        gl.uniform2fv(u.gaze,gaze);
        const values={level:params.level/100,lens:params.lens,eyeAlpha:1,travel:.30,
          pupilSize:1,outlineSize:1,amplitude:.05,frequency:1,wobbleSpeed:.7,lensSpeed:.4,grain:3};
        for(const [name,value] of Object.entries(values))gl.uniform1f(u[name],value);
      }
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    }
  };
}
