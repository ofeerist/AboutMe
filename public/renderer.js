// TerrainScanner's distance pulse and density mask on an orthographic seabed.
const terrainVertex = `
attribute vec2 position;
uniform vec2 viewport;
uniform float time, density, ringWidth, speed, pixelRatio, baseDensity;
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
  // Sonar.unity allows a ping every five seconds, out to 500 world units.
  float period=5.*speed;
  float radius=mod(time*speed+55.,period);
  float gap=500.;
  for(int i=0;i<10;i++){
    float r=radius+float(i)*period;
    if(r<=500.)gap=min(gap,abs(dist-r));
  }
  float pulse=1.-smoothstep(0.,ringWidth,gap);
  float discovery=.8*(1.-smoothstep(10.,105.,dist));
  float probability=(baseDensity+discovery*(density-baseDensity)*1.4)
                    *pow(max(0.,1.-cameraDistance/800.),1.41);
  if(gap<forceWidth)probability+=boost;
  float depth=clamp((cameraDistance-1.)/(colorDistance-1.),0.,1.);
  vec3 color=mix(vec3(.093372,1.,0.),vec3(1.,.440732,.127359),depth);
  if(pulse>.01)color=vec3(1.,.12549,0.);
  float alpha=visibility*(1.-hash(p.yx)*variation)*(1.+pulse*3.)*(1.+discovery*1.45);
  tint=color*clamp(alpha,0.,1.);
  float aspect=viewport.x/viewport.y;
  float zoom=min(1.,aspect/1.8);
  vec2 iso=vec2((p.x*.90-p.y*.76)/aspect,(p.x*.30+p.y*.37+h*.98)-.25)*zoom*1.68;
  gl_Position=vec4(iso,0.,1.);
  gl_PointSize=(1.15+.8*h+pulse*.9)*pixelRatio;
  if(hash(p)>probability) gl_Position.x=3.;
}`;
const dots = `precision mediump float;varying vec3 tint;
void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(tint,1.-smoothstep(.3,.5,d));}`;
const quad = 'attribute vec2 position;varying vec2 uv;void main(){uv=position*.5+.5;gl_Position=vec4(position,0.,1.);}';
const surface = `precision highp float;
varying vec2 uv;
uniform float edgeInset, arrowSize, minScale;
uniform vec2 viewport;
uniform vec3 params;
uniform float time,mode;
float box(vec2 p,vec2 halfSize){return max(abs(p.x)-halfSize.x,abs(p.y)-halfSize.y);}
void main(){
  float aspect=viewport.x/viewport.y;
  vec2 p=(uv-.5)*vec2(aspect,1.);
  // HighlightPass: four distance-scaled corner markers or a directional edge marker.
  float distanceScale=mix(minScale,1.,1.-smoothstep(50.,200.,params.y));
  vec2 center=vec2(params.z*.01*aspect*.65,.06);
  vec2 local=p-center;
  float radius=.14*distanceScale;
  vec3 ink=vec3(.85,1.,.45);
  if(abs(center.x)>aspect*.5){
    vec2 a=p-vec2(sign(center.x)*(aspect*(.5-edgeInset)),center.y);
    a/=arrowSize;
    float shape=abs(a.y)+sign(center.x)*a.x;
    if(shape>.016||sign(center.x)*a.x<-.012)discard;
    gl_FragColor=vec4(ink,distanceScale);return;
  }
  float body=length(local/vec2(.8,1.));
  vec2 frame=abs(local)-vec2(radius*.8,radius)-.012;
  float arm=params.x*.005*distanceScale;
  float line=min(box(frame+vec2(arm*.5,0.),vec2(arm*.5,.0025)),
                 box(frame+vec2(0.,arm*.5),vec2(.0025,arm*.5)));
  if(line<0.){gl_FragColor=vec4(ink,1.);return;}
  if(body>radius)discard;
  vec2 n=local/vec2(.8,1.)/radius;
  float z=sqrt(max(0.,1.-dot(n,n)));
  float light=max(0.,dot(vec3(n,z),normalize(vec3(-.6,.8,.5))));
  float grooves=step(.88,abs(sin((n.y+.1*n.x)*17.)));
  gl_FragColor=vec4(mix(vec3(.08,.19,.19),vec3(.72,.88,.66),light)*(1.-.4*grooves),1.);
}`;

// The eye is painted directly on Pic6. Move its pupil inside the lantern.
const portrait = `precision highp float;
varying vec2 uv;
uniform sampler2D painting, hauntedPainting;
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
  vec2 q=(uv-.5)*viewport/side+.5;
  vec2 edge=abs(q-.5);
  if(max(edge.x,edge.y)>.514)discard;
  if(max(edge.x,edge.y)>.5){
    float bevel=step(edge.x,edge.y)*.07+.08;
    gl_FragColor=vec4(vec3(.9,.75,.52)*bevel,1.);return;
  }
  float wave=amplitude*sin(q.x*frequency+time*wobbleSpeed);
  vec2 v=q+wave-.5;
  float k=lens*sin(time*lensSpeed);
  vec2 distorted=q-.5+length(v)*v*k;
  vec2 warped=.5+distorted/(1.+k*.5);
  vec2 coord=mix(q,warped,level);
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
  const coords=[];
  if(mode!==2){
    for(let row=0;row<=190;row++)for(let col=0;col<=225;col++)
      coords.push(col/225*2.25-1.125,row/190*1.9-.95);
  }
  const bed=mode===2?null:mesh(terrainVertex,dots,coords);
  const overlay=mode===0?null:mesh(quad,mode===2?portrait:surface,[-1,-1,1,-1,-1,1,1,1]);
  if(mode===2){
    overlay.bind();
    ['lighthouse.webp','lighthouse-eye.webp'].forEach((url,index)=>{
      const texture=gl.createTexture(), image=new Image();
      gl.uniform1i(overlay.uniforms[['painting','hauntedPainting'][index]],index);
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
  return (params,time,gaze)=>{
    const ratio=Math.min(devicePixelRatio,2);
    const w=Math.round(canvas.clientWidth*ratio),h=Math.round(canvas.clientHeight*ratio);
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT);
    if(mode!==2){
      bed.bind();const u=bed.uniforms;
      gl.uniform2f(u.viewport,w,h);gl.uniform1f(u.pixelRatio,ratio);
      gl.uniform1f(u.time,time);
      const sonarParams=mode===0?params:[30,20,.3,.1,4,1,75,.32,1];
      const fields=['speed','ringWidth','density','baseDensity','boost','visibility','colorDistance','forceWidth','variation'];
      fields.forEach((key,index)=>gl.uniform1f(u[key],sonarParams[index]));
      gl.drawArrays(gl.POINTS,0,coords.length/2);
    }
    if(mode!==0){
      overlay.bind();const u=overlay.uniforms;
      gl.uniform2f(u.viewport,w,h);
      if(mode===1){
        gl.uniform3fv(u.params,params.slice(0,3));
        gl.uniform1f(u.edgeInset,params[3]);gl.uniform1f(u.arrowSize,params[4]);gl.uniform1f(u.minScale,params[5]);
      }else{
        gl.uniform1f(u.time,time);gl.uniform2fv(u.gaze,gaze);
        const names=['level','eyeAlpha','travel','pupilSize','outlineSize','amplitude','frequency','wobbleSpeed','lens','lensSpeed','grain'];
        names.forEach((name,index)=>gl.uniform1f(u[name],index===0?params[index]/100:params[index]));
      }
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    }
  };
}
