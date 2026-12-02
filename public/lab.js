import {language,mountExhibit} from './exhibit.js';
import {mountContacts} from './contacts.js';
import {createSonarRenderer,createPaintingRenderer} from './renderer.js';
import {sonarCopy,paintingCopy} from './scene-copy.js';

const sonar=sonarCopy[language];
mountExhibit({
  id:'sonar',project:'Static Dread: The Submarine',...sonar,
  controls:[
    ['speed',1,80,1,30],['ringWidth',.5,40,.5,20],['density',0,1,.001,.527],
    ['lift',0,3,.1,1],['patrol',0,150,1,100],['research',0,150,1,100],
  ],
},createSonarRenderer,({viewport,play})=>{
  const scanner=mountContacts(viewport,sonar.contacts);
  const trigger=document.createElement('button');
  trigger.className='scan-trigger';
  trigger.setAttribute('aria-label',sonar.trigger);
  trigger.onclick=()=>{scanner.emit();play();};
  viewport.append(trigger);
  return scanner;
});

mountExhibit({
  id:'painting',project:'Static Dread: The Lighthouse',...paintingCopy[language],
  controls:[['level',0,100,1,70],['lens',0,1,.01,.3]],
},createPaintingRenderer,()=>({
  gaze:[0,0],
  pointAt(pointer,rect){
    if(!pointer.active){this.gaze.fill(0);return;}
    const height=Math.min(rect.width,rect.height)*.86;
    const x=pointer.x-(rect.left+rect.width/2+.018*height);
    const y=(rect.top+rect.height/2-.36*height)-pointer.y;
    const distance=Math.max(height*.18,Math.hypot(x,y));
    this.gaze[0]=x/distance;this.gaze[1]=y/distance;
  },
}));
