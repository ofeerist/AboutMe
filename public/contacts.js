// Half-second RMS envelopes of the two looping, four-second game recordings.
export const contacts=[
  {id:'patrol',title:'Дружественный катер',x:-.20,z:.13,color:'#55ff34',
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
    mark.hidden=true;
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
  const distances=contacts.map((_,i)=>Math.hypot(...origins.slice(i*3,i*3+3)));
  const radii=new Float32Array(10).fill(-1);
  const fades=[];
  let nextSlot=0;
  return {
    radii,
    emit(){
      radii[nextSlot]=0;
      nextSlot=(nextSlot+1)%radii.length;
    },
    advance(seconds,speed){
      for(let slot=0;slot<radii.length;slot++){
        const start=radii[slot];
        if(start<0)continue;
        const end=start+seconds*speed;
        distances.forEach((distance,i)=>{
          if(start<distance&&distance<=end){
            icons[i].hidden=false;
            fades[i]?.cancel();
            fades[i]=icons[i].animate([{opacity:1},{opacity:1,offset:.72},{opacity:0}],10000);
            fades[i].onfinish=()=>{icons[i].hidden=true;};
          }
        });
        radii[slot]=end>500?-1:end;
      }
    },
    reset(){
      radii.fill(-1);
      nextSlot=0;
      icons.forEach((icon,i)=>{fades[i]?.cancel();icon.hidden=true;});
    }
  };
}
