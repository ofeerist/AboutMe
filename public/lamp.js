// The textured low-poly lamp extracted from the lighthouse room mesh.
export function createLamp(gl,program,invalidate){
  const shader=program(`attribute vec3 vertex,normal;attribute vec2 texcoord;
    uniform vec2 angles;uniform float aspect;varying vec2 st;varying float shade;
    void main(){
      float c=cos(angles.x),s=sin(angles.x),cp=cos(angles.y),sp=sin(angles.y);
      vec3 p=vec3(vertex.x*c-vertex.y*s,vertex.z,vertex.x*s+vertex.y*c);
      gl_Position=vec4(p.x*1.53/aspect,(p.y*cp-p.z*sp)*1.53,-(p.z*cp+p.y*sp),1.);
      st=texcoord;shade=.72+.42*max(0.,dot(vec3(normal.x*c-normal.y*s,normal.z,normal.x*s+normal.y*c),normalize(vec3(-.6,.7,.6))));
    }`,`precision mediump float;uniform sampler2D art;varying vec2 st;varying float shade;
    void main(){gl_FragColor=vec4(texture2D(art,st).rgb*shade,1.);}`);
  const attrs=['vertex','normal','texcoord'].map(key=>gl.getAttribLocation(shader,key));
  const angles=gl.getUniformLocation(shader,'angles'),aspect=gl.getUniformLocation(shader,'aspect');
  const buffer=gl.createBuffer();
  let count=0;
  gl.useProgram(shader);gl.uniform1i(gl.getUniformLocation(shader,'art'),1);
  fetch('materials/lamp-mesh.bin').then(r=>{if(!r.ok)throw Error('Lamp mesh unavailable');return r.arrayBuffer();}).then(bytes=>{
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(bytes),gl.STATIC_DRAW);
    count=bytes.byteLength/32;invalidate();
  });
  return (target,size,w,h,yaw,pitch)=>{
    gl.bindFramebuffer(gl.FRAMEBUFFER,target.buffer);gl.viewport(0,0,size,size);
    gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);gl.useProgram(shader);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.uniform2f(angles,yaw,pitch);gl.uniform1f(aspect,w/h);
    attrs.forEach((loc,i)=>{gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,i===2?2:3,gl.FLOAT,false,32,i*12);});
    if(count)gl.drawArrays(gl.TRIANGLES,0,count);
    attrs.forEach(loc=>gl.disableVertexAttribArray(loc));gl.disable(gl.DEPTH_TEST);
    return count>0;
  };
}
