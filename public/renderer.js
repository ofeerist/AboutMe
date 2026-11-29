// TerrainScanner's distance pulse and density mask on an orthographic seabed.
const terrainVertex = `
attribute vec2 position;
uniform vec2 viewport;
uniform float time, density, ringWidth, speed, pixelRatio;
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
  float dist=length(p-vec2(-.25,.12));
  float delta=mod(time*speed*.24+.78-dist+2.,2.);
  float pulse=exp(-pow(min(delta,2.-delta)/ringWidth,2.));
  float trail=exp(-delta*5.)*(.5+.5*cos(delta*100.));
  float light=.26+.68*h+.4*trail;
  tint=mix(vec3(.24,.84,.72)*light,vec3(.95,1.,.48),pulse);
  float aspect=viewport.x/viewport.y;
  float zoom=min(1.,aspect/1.8);
  vec2 iso=vec2((p.x*.90-p.y*.76)/aspect,(p.x*.30+p.y*.37+h*.98)-.25)*zoom*1.68;
  gl_Position=vec4(iso,0.,1.);
  gl_PointSize=(1.15+.8*h+pulse*.9)*pixelRatio;
  if(hash(p)>density) gl_Position.x=3.;
}`;
const dots = `precision mediump float;varying vec3 tint;
void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(tint,1.-smoothstep(.3,.5,d));}`;
const quad = 'attribute vec2 position;varying vec2 uv;void main(){uv=position*.5+.5;gl_Position=vec4(position,0.,1.);}';
const surface = `precision highp float;
varying vec2 uv;
uniform sampler2D painting;
uniform vec2 viewport;
uniform vec3 params;
uniform float time,mode;
float box(vec2 p,vec2 halfSize){return max(abs(p.x)-halfSize.x,abs(p.y)-halfSize.y);}
void main(){
  float aspect=viewport.x/viewport.y;
  vec2 p=(uv-.5)*vec2(aspect,1.);
  if(mode>1.5){
    // ImageDistortion: lens displacement, time-driven wobble and effect blend.
    vec2 q=p/.82+.5;
    if(any(lessThan(q,vec2(0.)))||any(greaterThan(q,vec2(1.))))discard;
    vec2 v=q-.5;
    vec2 warped=q+params.z*(v*dot(v,v)*params.y+params.x*.24*
      vec2(sin(q.y*10.+time),cos(q.x*10.+time*.9)));
    gl_FragColor=texture2D(painting,clamp(warped,.001,.999));return;
  }
  // HighlightPass: four distance-scaled corner markers or a directional edge marker.
  float distanceScale=mix(.35,1.,1.-smoothstep(50.,200.,params.y));
  vec2 center=vec2(params.z*.01*aspect*.65,.06);
  vec2 local=p-center;
  float radius=.14*distanceScale;
  vec3 ink=vec3(.85,1.,.45);
  if(abs(center.x)>aspect*.5){
    vec2 a=p-vec2(sign(center.x)*(aspect*.5-.045),center.y);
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

export function createRenderer(canvas, invalidate){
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
  for(let row=0;row<=190;row++)for(let col=0;col<=225;col++)
    coords.push(col/225*2.25-1.125,row/190*1.9-.95);
  const bed=mesh(terrainVertex,dots,coords), overlay=mesh(quad,surface,[-1,-1,1,-1,-1,1,1,1]);
  const texture=gl.createTexture(), image=new Image();
  gl.bindTexture(gl.TEXTURE_2D,texture);
  for(const param of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,param,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  image.onload=()=>{
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,image);
    invalidate();
  };
  image.src='forest.webp';
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  return (mode,params,time)=>{
    const ratio=Math.min(devicePixelRatio,2);
    const w=Math.round(canvas.clientWidth*ratio),h=Math.round(canvas.clientHeight*ratio);
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT);
    if(mode!==2){
      bed.bind();const u=bed.uniforms;
      gl.uniform2f(u.viewport,w,h);gl.uniform1f(u.pixelRatio,ratio);
      gl.uniform1f(u.time,time);gl.uniform1f(u.speed,mode===0?params[0]:.18);
      gl.uniform1f(u.ringWidth,mode===0?params[1]*.008:.016);gl.uniform1f(u.density,mode===0?params[2]:.35);
      gl.drawArrays(gl.POINTS,0,coords.length/2);
    }
    if(mode!==0){
      overlay.bind();const u=overlay.uniforms;
      gl.uniform2f(u.viewport,w,h);gl.uniform1f(u.time,time);gl.uniform1f(u.mode,mode);
      gl.uniform3fv(u.params,params);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    }
  };
}
