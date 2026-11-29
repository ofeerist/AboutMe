// Half-second RMS envelopes of the two looping, four-second game recordings.
export const contacts=[
  {id:'patrol',title:'Дружественный катер',x:-.47,z:.12,color:'#55ff34',
    phase:0,envelope:[.865,1,.956,.958,.84,.916,.93,.942]},
  {id:'research',title:'Научное судно',x:.43,z:-.22,color:'#00c1ff',
    phase:1.25,envelope:[.065,.217,.993,.371,.065,.123,1,.358]}
];

// Match the terrain vertex shader's world and camera transforms.
function terrainHeight(x,z){
  let h=0;
  for(let k=1;k<=4;k++)h+=Math.abs(Math.sin(x*k*3+Math.sin(z*3.1*k))*Math.cos(z*k*2.3))*.25/k;
  return h*(1.05*Math.exp(-1.7*(x*x+z*z))+.18);
}
export const origins=contacts.flatMap(({x,z})=>[x*95,terrainHeight(x,z)*.42*95,z*95]);

export function mountContacts(viewport){
  const icons=contacts.map(contact=>{
    const mark=document.createElement('div');
    mark.className='sonar-contact';
    mark.style.color=contact.color;
    const ship=new Image();
    ship.src='contacts/'+contact.id+'.webp';
    ship.alt=contact.title;
    mark.title=contact.title;
    mark.append(ship);
    viewport.append(mark);
    return mark;
  });
  new ResizeObserver(()=>{
    const aspect=viewport.clientWidth/viewport.clientHeight;
    const zoom=Math.min(1,aspect/1.8)*1.68;
    contacts.forEach(({x,z},i)=>{
      const h=origins[i*3+1]/(.42*95);
      icons[i].style.left=(.5+(.90*x-.76*z)*zoom/(2*aspect))*100+'%';
      icons[i].style.top=(.5-(.30*x+.37*z+.98*h-.25)*zoom/2)*100+'%';
    });
  }).observe(viewport);
}

export function encounterAudio(button,clock,isRunning,onEnable){
  let ctx,buffers,loading,enabled=false,sources=[];
  function stop(){for(const node of sources){node.stop();node.disconnect();}sources=[];}
  function sync(){
    if(!enabled||!buffers||!isRunning()){stop();return;}
    if(sources.length)return;
    sources=buffers.map((buffer,i)=>{
      const node=ctx.createBufferSource();
      node.buffer=buffer;node.loop=true;
      const pan=ctx.createStereoPanner();
      pan.pan.value=i===0?-.52:.52;
      const gain=ctx.createGain();gain.gain.value=.34;
      node.connect(pan).connect(gain).connect(ctx.destination);
      node.start(0,(clock()+contacts[i].phase)%buffer.duration);
      node.onended=()=>{pan.disconnect();gain.disconnect();};
      return node;
    });
  }
  button.onclick=async()=>{
    if(enabled){
      enabled=false;sync();button.textContent='Включить звук';button.setAttribute('aria-pressed','false');return;
    }
    button.disabled=true;
    try{
      ctx??=new AudioContext();
      await ctx.resume();
      loading??=Promise.all(contacts.map(async contact=>{
        const response=await fetch('contacts/'+contact.id+'.ogg');
        if(!response.ok)throw Error(response.statusText);
        return ctx.decodeAudioData(await response.arrayBuffer());
      }));
      buffers=await loading;
      enabled=true;button.textContent='Выключить звук';button.setAttribute('aria-pressed','true');
      onEnable();sync();
    }catch{
      loading=null;enabled=false;stop();button.textContent='Повторить загрузку звука';
    }finally{button.disabled=false;}
  };
  return sync;
}
