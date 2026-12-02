export const quad = 'attribute vec2 position;varying vec2 uv;void main(){uv=position*.5+.5;gl_Position=vec4(position,0.,1.);}';
export const quadVertices = [-1,-1,1,-1,-1,1,1,1];

export function createContext(canvas, maxRatio=1.5){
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

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  function prepareFrame(){
    const ratio=Math.min(devicePixelRatio,maxRatio,Math.sqrt(900000/(canvas.clientWidth*canvas.clientHeight)));
    const w=Math.round(canvas.clientWidth*ratio),h=Math.round(canvas.clientHeight*ratio);
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT);
    return {w,h,ratio};
  }
  return {gl,mesh,prepareFrame};
}
