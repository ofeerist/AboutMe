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
// LastPortRenderer settings and the upgrade pickup's HUD colour.
const surface = `precision highp float;
varying vec2 uv;
uniform sampler2D corners,arrow;
uniform vec2 viewport,distanceRange;
uniform float time,edgeInset,arrowSize,minScale,vertical,rotation;
uniform vec3 params;

vec3 water(vec2 p){
  vec2 texel=floor(p*240.)/240.;
  float wave=sin(texel.y*94.+sin(texel.x*12.+time*.5)*2.+time)
            +sin(texel.x*17.+texel.y*65.-time*.7);
  return mix(vec3(.028,.087,.109),vec3(.085,.205,.216),smoothstep(.5,1.95,wave));
}

// Orthographic six-sided crystal with a faceted cap and tapering foot.
vec3 mineral(vec2 p,float angle,vec3 sea){
  float width=1.-max(0.,(p.y-.35)/.65)-max(0.,(-.42-p.y)/.58);
  if(width<=0.)return sea;
  float front=100.,back=-100.,face=0.;
  for(int i=0;i<6;i++){
    float a=angle+float(i)*1.04719755;
    vec2 n=vec2(cos(a),sin(a));
    float z=(width*.77-n.x*p.x)/(abs(n.y)<.0001?.0001:n.y);
    if(n.y>0.&&z<front){front=z;face=a;}
    if(n.y<0.)back=max(back,z);
  }
  if(back>front)return sea;
  float light=.08+.62*max(0.,cos(face-2.4))+.24*step(.35,p.y);
  light*=mix(.52,1.,smoothstep(-1.,-.38,p.y));
  return vec3(.015,.12,.24)+vec3(.12,1.8,3.2)*light/(1.+light);
}
void main(){
  float aspect=viewport.x/viewport.y;
  vec2 ndc=uv*2.-1.;
  vec2 point=(uv-.5)*vec2(aspect,1.);
  vec2 target=vec2(params.z,vertical)*.01;
  vec2 center=target*vec2(aspect,1.)*.5;
  vec2 local=point-center;
  float size=.16*sqrt(65./params.y);
  vec2 extent=size*vec2(.56,1.);
  vec3 background=water(point);
  background*=1.-.42*exp(-length((local+vec2(0.,size*.96))/vec2(size*.65,.024)));
  vec3 scene=mineral(local/extent,time*.75+.25,background);
  float factor=mix(1.,minScale,smoothstep(distanceRange.x,distanceRange.y,params.y));
  vec4 icon=vec4(0.);
  if(max(abs(target.x),abs(target.y))<=1.){
    vec2 quadrant=step(vec2(0.),local);
    vec2 corner=clamp(center+sign(local)*extent,-.5*vec2(aspect,1.),.5*vec2(aspect,1.));
    vec2 sprite=(point-corner)/(params.x*factor)+.5;
    if(all(greaterThanEqual(sprite,vec2(0.)))&&all(lessThanEqual(sprite,vec2(1.))))
      icon=texture2D(corners,(quadrant+sprite)*.5);
  }else{
    vec2 edge=target/max(abs(target.x),abs(target.y))*(1.-edgeInset);
    vec2 offset=(ndc-edge)*.5*vec2(aspect,1.);
    float angle=atan(target.y,target.x*aspect)+radians(rotation);
    float c=cos(angle),s=sin(angle);
    vec2 sprite=vec2(c*offset.x+s*offset.y,-s*offset.x+c*offset.y)/(arrowSize*min(aspect,1.))+.5;
    if(all(greaterThanEqual(sprite,vec2(0.)))&&all(lessThanEqual(sprite,vec2(1.))))
      icon=texture2D(arrow,sprite);
    icon.a*=factor;
  }
  gl_FragColor=vec4(mix(scene,icon.rgb*vec3(.15,.85,1.),icon.a),1.);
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
  if(mode===0){
    for(let row=0;row<=190;row++)for(let col=0;col<=225;col++)
      coords.push(col/225*2.25-1.125,row/190*1.9-.95);
  }
  const bed=mode===0?mesh(terrainVertex,dots,coords):null;
  const overlay=mode===0?null:mesh(quad,mode===2?portrait:surface,[-1,-1,1,-1,-1,1,1,1]);
  if(overlay){
    overlay.bind();
    const urls=mode===1?['SolarSuitHighlightCorners.png','SolarSuitHighlightArrow.png']:['lighthouse.webp','lighthouse-eye.webp'];
    const samplers=mode===1?['corners','arrow']:['painting','hauntedPainting'];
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
  return (params,time,gaze)=>{
    const ratio=Math.min(devicePixelRatio,2);
    const w=Math.round(canvas.clientWidth*ratio),h=Math.round(canvas.clientHeight*ratio);
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT);
    if(mode===0){
      bed.bind();const u=bed.uniforms;
      gl.uniform2f(u.viewport,w,h);gl.uniform1f(u.pixelRatio,ratio);
      gl.uniform1f(u.time,time);
      const fields=['speed','ringWidth','density','baseDensity','boost','visibility','colorDistance','forceWidth','variation'];
      fields.forEach((key,index)=>gl.uniform1f(u[key],params[index]));
      gl.drawArrays(gl.POINTS,0,coords.length/2);
    }
    if(mode!==0){
      overlay.bind();const u=overlay.uniforms;
      gl.uniform2f(u.viewport,w,h);
      if(mode===1){
        gl.uniform3fv(u.params,params.slice(0,3));
        gl.uniform1f(u.time,time);gl.uniform1f(u.vertical,params[6]);
        gl.uniform1f(u.rotation,params[7]);gl.uniform2f(u.distanceRange,params[8],params[9]);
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
