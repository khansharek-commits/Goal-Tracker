import {actor} from './actors.js'
import {conversation,worriedAbout} from './talk.js'
import {names,jobs,talk,homes,plots,inns,target,route} from './life.js'
import {HABITS,PEOPLE,village,ymd,countsOn,addDays} from '../scoring.js'
const $=id=>document.getElementById(id),canvas=$('world'),embedded=window.parent!==window&&location.search.includes('tracker'),key='honeybell.1'+(embedded?'.shared':'')
let c=canvas.getContext('2d'),land;let day=()=>ymd(new Date()),data,blocked=false
try{data=JSON.parse(localStorage.getItem(key))}catch{blocked=true}
data??={startedAt:day(),log:{},stock:18,plots:[],tick:Math.floor(Date.now()/900000),health:1}
function save(){try{if(!blocked)localStorage.setItem(key,JSON.stringify(data))}catch{blocked=true}}
let shared=null,paused=false,score=.55,minute=0,stalls=2,weather='',damage=0,now,zoom=innerWidth<720?2.25:1,cx=836,cy=470,scale,ox,oy,chosen=-1
if(embedded){
 document.body.className='embed';$('daily').hidden=true
 window.onmessage=e=>{if(e.source===parent&&e.origin===location.origin&&e.data?.type==='vale'&&typeof e.data.score==='number'){shared=e.data;sync()}}
 parent.postMessage({type:'readyVale'},location.origin)
 // tell the app how tall the village is, so there's no empty gap below it
 new ResizeObserver(()=>parent.postMessage({type:'valeHeight',h:Math.ceil(document.querySelector('main').getBoundingClientRect().height)},location.origin)).observe(document.querySelector('main'))
}
const people=names.map((name,id)=>({name,id,dir:1,distance:0,path:[],x:0,y:0}))
// Villagers your habits cheered up today: { name, by, habit }
const cheered=id=>(shared?.cheer||[]).find(c=>c.name===names[id])
const comforted=id=>!!(shared?.talks||{})[names[id]]
const worried=id=>!cheered(id)&&(score<.45||!!worriedAbout(names[id],shared?.habits||[]))
function mood(id){return cheered(id)?'Joyful':worried(id)?(comforted(id)?'Comforted':'Worried'):''}
const THANKS={gym:'{by}’s gym session got me moving too!',bed:'{by} is getting good sleep, so I’ll keep the lanterns lit.',spanish:'¡Hola! {by} has been practising Spanish at my stall.',honest:'You two had a real heart-to-heart. It shows!',cook:'{by} cooked tonight. The whole lane smells wonderful!',host:'{by} threw a party! I haven’t stopped dancing.'}
function outcome(date){return shared?.history?.[date]||shared||village(data,date)}
function sync(){
 now=new Date();minute=now.getHours()*60+now.getMinutes()
 let v=outcome(day());paused=!!v.paused
 let tick=Math.floor(+now/900000)
 if((!embedded||shared)&&!paused){
 for(let j=Math.max(data.tick+1,tick-672);j<=tick;j++){
 const d=new Date(j*900000),o=outcome(ymd(d))
 if(o.paused)continue
 const h=d.getHours(),open=h>=6&&h<19
 let yieldCount=(j%3===0&&open)?(o.scene==='rough'?0:o.scene==='great'?8:5):0
 data.stock=Math.max(0,Math.min(48,data.stock+yieldCount-(open?1+(o.scene==='great'?1:0):j%5===0?1:0)))
 data.health=Math.max(0,Math.min(1,data.health+(o.scene==='rough'?-.035:.018)))
 }
 if(tick!==data.tick){data.tick=tick;save()}
 }
 if(paused)data.tick=tick; if(!paused){score=v.festival?1:v.score;data.score=score}else score=data.score??.55
 damage=score<.45?Math.max(1,Math.ceil(5*(1-data.health))):Math.floor(5*(1-data.health))
 stalls=score>=.8?4:score>=.45?2:1
 weather=['Sunny','Cloudy','Showers','Clear','Breezy','Rain','Clear'][Math.abs(Math.floor(+now/3600000)*31%7)]
 if(minute<370||minute>1120)weather=weather==='Sunny'?'Clear':weather
 $('date').textContent=now.toLocaleDateString(undefined,{weekday:'long',month:'short',day:'numeric'})
 $('sky').textContent=now.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})+' · '+weather
 $('news').textContent=blocked?'Storage unavailable · session only':paused?'Travel pause · village protected':(score>=.8?'Market day':score<.45?'Wilting fields':damage?'Repairs underway':'Steady harvest')+' · '+stalls+' stalls · '+(damage?damage+' cottages need care':'All homes sound')
 $('stock').textContent='Pantry '+data.stock+'/48  ·  '+(16+data.plots.length)+' homes'
 for(const p of people){
 let dest=target(p.id,minute,stalls)
 const sec=minute*60+now.getSeconds(),stage=Math.floor((sec+p.id*11)/17)
 if(!['Resting at home','Fishing','Selling bread','Selling apples','Tending the fields'].includes(dest[2])){
 if(dest[2]==='Lantern patrol')dest=[[609,466],[781,560],[1058,659],[1251,483],[1445,467]][(Math.floor(sec/35)+p.id)%5].concat('Lantern patrol')
 else if(dest[2].includes('Golden')){
 if(stage%7===0)dest=[810+p.id*9,573,'Getting another round']
 }else if(stage%5===0)dest=[...[[658,457],[488,521],[1251,483],[1293,569],[1070,692],[937,304],[244,454],[1164,446]][(p.id+stage)%8],'Running an errand']
 }
 const [x,y,a]=dest
 if(!p.dest||Math.abs(+now-(p.last||0))>90000){p.x=x;p.y=y;p.path=[]}
 else if(p.dest.join()!=dest.join())p.path=route([p.x,p.y],dest)
 p.dest=dest;p.last=+now
 }
}
sync();setInterval(sync,2000);document.onvisibilitychange=()=>{if(!document.hidden)sync()}
const load=async n=>{let a=new Image();a.src='assets/'+n+'.webp';await a.decode();return a}
const [bg,kit,inn]=await Promise.all(['riverside','kit','inn'].map(load))
const tau=2*Math.PI,rand=i=>Math.abs(Math.sin(i*58.87)*1271)%1
function oval(x,y,w,h,color){c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.fillStyle=color;c.fill()}
function line(x,y,X,Y,color,w){c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()}
function glow(x,y,r,f){let g=c.createRadialGradient(x,y,1,x,y,r);g.addColorStop(0,'rgba(255,197,76,'+f+')');g.addColorStop(1,'#ffac3600');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)}
function sprite(i,x,y,w,h=w){
 const a=kit.width/4,b=kit.height/4
 oval(x,y-4,w*.48,h*.09,'#55331845');c.drawImage(kit,i%4*a+3,Math.floor(i/4)*b+3,a-6,b-6,x-w/2,y-h,w,h)
}

function paintLand(){
 c.drawImage(bg,0,0,1672,941)
 for(let [i,[x,y]] of plots.entries()){
 if(data.plots.includes(i))sprite((i+5)%12,x,y,93)
 else{oval(x,y-20,13,13,'#fff0c4ce');line(x-6,y-20,x+6,y-20,'#604528',2);line(x,y-26,x,y-14,'#604528',2)}
 }
}
let last=0
function frame(ms){
 const t=ms/1000,dt=Math.min(.08,t-last);last=t
 const W=canvas.width,H=canvas.height
 scale=Math.min(W/1672,H/941)*zoom
 cx=Math.max(0,Math.min(1672,cx));cy=Math.max(0,Math.min(941,cy))
 ox=W/2-cx*scale;oy=H/2-cy*scale
 function bound(v,w,a){return w>a?(w-a)/2:Math.min(0,Math.max(w-a,v))}
 ox=bound(ox,W,1672*scale);oy=bound(oy,H,941*scale)
 c.imageSmoothingQuality="high";c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,W,H);c.save();c.setTransform(scale,0,0,scale,ox,oy);c.beginPath();c.rect(0,0,1672,941);c.clip()
 if(!land||land.key!==data.plots.join()){const layer=document.createElement("canvas");layer.width=1672;layer.height=941;const main=c;c=layer.getContext("2d");paintLand();c=main;land=layer;land.key=data.plots.join()}c.drawImage(land,0,0,1672,941);c.lineCap="round"
 const items=[],put=(y,f)=>items.push([y,f])

 for(let i=0;i<8;i++){
 const x=1236+(i%4)*30+(i>3?11:0),y=215+(i%4)*4+(i>3?16:0)
 const wilt=damage>i||score<.45&&i%2===0,growth=((Date.now()/900000+i)%3)/3
 oval(x,y,17,7,'#80502b')
 for(let j=-1;j<=1;j++){let X=x+j*10,Y=y+j,h=wilt?2:4+growth*8
 if(score<.45&&data.health<.5&&wilt)continue
 line(X,Y,X+1,Y-h,wilt?'#67411d':'#447136',2)
 oval(X-3,Y-h*.75,4,2,wilt?'#ba7838':'#749434');oval(X+3,Y-h*.6,4,2,wilt?'#884f21':'#597628')
 if(growth>.6&&!wilt)oval(X,Y-h,3,3,'#ec872b')}
 }
 for(let i=0;i<16;i++){let [x,y]=homes[i]
 if([2,11,6,8,13].slice(0,damage).includes(i)){
 for(let j=0;j<12;j++)oval(x-25+rand(j)*50,y-4+rand(j+8)*9,6,3,'#897157')
 for(let k of [-1,1])line(x-10,y-20+k*6,x+10,y-20-k*6,'#794a29',4)
 line(x-17,y-49,x-10,y-40,'#4e321c',3);line(x-10,y-40,x-17,y-32,'#4e321c',2)
 }else if(i%3===0)for(let j=0;j<3;j++){let f=(t*.14+j/3)%1;oval(x+9+10*Math.sin(f*3),y-77-f*38,3+5*f,5+3*f,'rgba(255,250,220,'+(.52-.52*f)+')')}
 }
 c.drawImage(inn,0,0,627,627,961,493,48,48)
 for(let [x,y] of [[848,587],[974,630]])put(y,()=>c.drawImage(inn,0,627,627,627,x-24,y-46,48,48))
 for(let [i,[x,y]] of [[1194,453],[1343,451],[1184,523],[1375,531]].entries()){
 if(i<stalls&&data.stock>i*2)put(y,()=>c.drawImage(inn,627,0,627,627,x-23,y-34,46,36))
 else{
 const [X,Y,dx,dy]=[[1154,422,97,-35],[1301,394,63,24],[1167,492,48,-18],[1345,468,54,23]][i]
 c.save();c.transform(1,dy/dx,0,1,X,Y-16)
 for(let j=0;j<dx;j+=6){c.fillStyle=j%12?'#986133':'#ae7843';c.fillRect(j,0,6,22);c.strokeStyle='#56361d';c.lineWidth=.65;c.strokeRect(j,0,6,22)}
 line(0,3,dx,3,'#58311d',2);line(0,19,dx,19,'#58311d',2);c.restore()
 }
 }
 for(let [x,y] of [[1022,784],[930,801],[681,527],[572,161],[761,705],[567,267]]){
 let r=(t*.46+x)%1;c.beginPath();c.ellipse(x,y,5+r*23,1+r*7,0,0,tau);c.strokeStyle='rgba(255,255,248,'+(.75-r*.75)+')';c.lineWidth=1.5;c.stroke()
 }
 for(let p of people){
 const [X,Y,task]=p.dest
 if(p.path.length){let [x,y]=p.path[0],a=x-p.x,b=y-p.y,d=Math.hypot(a,b),s=Math.min(d,dt*(39+p.id%6*3));if(d){p.x+=s*a/d;p.y+=s*b/d;p.distance+=s/.49;if(a)p.dir=Math.sign(a)}if(d<=s)p.path.shift()}
 p.walking=!!p.path.length;p.action=p.walking?'Walking · '+task:task
 p.node=1;p.work=['Fishing','Tending the fields','Baking bread','Watering seedlings','Selling apples','Mending fences','Arranging flowers','Delivering letters','Sewing','Reading','Picking fruit','Serving customers','Stocking bread','Gathering herbs','Milling grain'].includes(task)?1:0
 p.greet=people.some(q=>!q.hidden&&q!==p&&Math.hypot(q.x-p.x,q.y-p.y)<84)
 if(!p.walking&&task.includes('Golden'))p.dir=p.x%120<60?1:-1
 p.hidden=p.action==='Resting at home'
 if(!p.hidden)put(p.y,()=>{const happy=!!cheered(p.id);c.save();c.translate(p.x,p.y);c.scale(.49,.49);actor(c,{...p,x:0,y:0,cheer:happy},t,p.id===chosen);c.restore()
 const m=happy?'Joyful':mood(p.id),y=p.y-64+3*Math.sin(t*2.2+p.id)
 if(m==='Joyful'||m==='Comforted'){c.save();c.translate(p.x,y);c.fillStyle=m==='Joyful'?'#e05a6b':'#f2c14e';c.strokeStyle='#fff8ec';c.lineWidth=1.6;c.beginPath();c.moveTo(0,5);c.bezierCurveTo(-11,-3,-7,-12,0,-6);c.bezierCurveTo(7,-12,11,-3,0,5);c.fill();c.stroke();c.restore()}
 else if(m==='Worried'&&worriedAbout(p.name,shared?.habits||[])){c.save();c.translate(p.x+9,y+4);c.fillStyle='#7fb3d9';c.strokeStyle='#fff8ec';c.lineWidth=1.4;c.beginPath();c.moveTo(0,-9);c.bezierCurveTo(6,-1,6,5,0,5);c.bezierCurveTo(-6,5,-6,-1,0,-9);c.fill();c.stroke();c.restore()}})
 }
 items.sort((a,b)=>a[0]-b[0]).forEach(a=>a[1]())
 let dark=Math.max(0,Math.min(1,(Math.abs(minute-750)-325)/100))
 c.fillStyle='rgba(22,33,71,'+(dark*.5+(/Rain|Showers|Cloudy/.test(weather)?.1:0))+')';c.fillRect(0,0,1672,941)
 if(dark){for(let [x,y] of [...homes,[848,598],[974,651],[1194,440],[1335,431],[827,528],[746,280]])glow(x,y-26,67,dark*(.72+.05*Math.sin(t*3+x)))}
 if(/Rain|Showers/.test(weather))for(let i=0;i<(weather==='Rain'?500:240);i++){let y=(rand(i)*960+t*410)%960,x=rand(i+100)*1640-y*.11;line(x,y,x+3,y-12,'#e3f6ff88',1.5)}
 for(let i=0;i<36;i++){let x=(rand(i)*1672+t*(weather==='Breezy'?53:10))%1672,y=rand(i+30)*941+13*Math.sin(t+i);oval(x,y,3,1.6,dark?'#ffda67':'#fff5c1')}
 c.restore();requestAnimationFrame(frame)
}
function resize(){let r=canvas.getBoundingClientRect(),d=Math.min(2,devicePixelRatio);canvas.width=Math.round(r.width*d);canvas.height=Math.round((innerWidth<741?r.height:r.width*9/16)*d)}
canvas.style.aspectRatio='16/9';resize();window.onresize=resize;requestAnimationFrame(frame)
const popup=$('popup'),show=html=>{$('content').innerHTML=html;if(!popup.open)popup.showModal()}
$('close').onclick=()=>popup.close()
popup.onclose=()=>{chosen=-1}
const DAY=['I set aside a loaf for the night patrol.','I water the smallest shoots first.','I count each basket before the bell.','I check the roof beams every morning.','I take a bunch of daisies to the inn.','I know every shortcut between these cottages.','I mend the red awnings by hand.','I’m teaching the children to read the clouds.','I keep the windfalls for cider.','I plant in rows so something is always ready.','I trade for grain when our shelves get low.','I put the oldest bread out first.','I hang herbs in the rafters to dry.','Alba takes the late shift on the pier.','Rowan relieves me just after dawn.','I keep the millstones turning for Mila.']
function meet(i){
 chosen=i;let p=people[i],made=cheered(i),feel=mood(i)||(score>=.8||p.greet?'Joyful':'Content'),joy=feel==='Joyful'||feel==='Comforted'
 show('<canvas id="face" width="180" height="220"></canvas><h2>'+p.name+'</h2><p>'+jobs[i]+' · Cottage '+(i+1)+'<br><b id="feel">'+feel+'</b> · '+p.action+'</p><div id="chat" aria-live="polite"></div><div id="replies"></div><button id="find" class="quiet">Show on map</button>')
 // the conversation: the villager speaks, you choose a reply
 const steps=conversation({name:p.name,job:jobs[i],happyLine:talk[i][0],sadLine:talk[i][1],dayLine:DAY[i],mood:feel==='Worried'?'worried':feel==='Joyful'?'joyful':'content'},shared||{})
 const keptVow=(shared?.promises||[]).some(v=>v.friend===p.name&&v.state==='kept'&&v.byName===shared?.meName)
 if(made&&!keptVow)steps.start={say:THANKS[made.habit].replace('{by}',made.by)+' '+talk[i][0],options:[{label:'That makes me so happy 😊',next:null,act:'comfort'}]}
 const chat=$('chat'),replies=$('replies'),bubble=(cls,text)=>{const b=document.createElement('div');b.className=cls;b.textContent=text;chat.append(b);b.scrollIntoView({block:'nearest'})}
 const tell=(kind,extra)=>{if(embedded)parent.postMessage({type:'valeSave',kind,villager:p.name,...extra},location.origin)}
 function step(key){
  const st=steps[key];if(!st){popup.close();return}
  bubble('say','“'+st.say+'”');replies.innerHTML=''
  st.options.forEach(o=>{const b=document.createElement('button');b.textContent=o.label;b.onclick=()=>{
   bubble('me',o.label)
   if(o.act==='comfort'){tell('talk');if(feel==='Worried')$('feel').textContent='Comforted'}
   if(o.act==='promise'){tell('talk');tell('promise',{habit:o.habit});$('feel').textContent='Hopeful'}
   if(o.next)step(o.next);else{replies.innerHTML='';setTimeout(()=>popup.open&&popup.close(),1400)}
  };replies.append(b)})
 }
 step('start')
 let g=$('face').getContext('2d');g.scale(1.8,1.8);actor(g,{...p,x:47,y:112,dir:1,walking:false,action:'',work:-1},((joy?1:8)-i*2.39+40)/(.88+.035*(i%5)),false)
 $('find').onclick=()=>{popup.close();cx=p.x;cy=p.y-40;zoom=innerWidth<741?4:2.3}
 
}
$('list').onclick=()=>{show('<h2>Neighbours</h2><p>'+people.filter(p=>!p.hidden).length+' outside · 16 residents</p>'+people.map(p=>'<button data-person="'+p.id+'">'+p.name+' · '+p.action+'</button>').join(' '));document.querySelectorAll('[data-person]').forEach(b=>b.onclick=()=>meet(+b.dataset.person))}
function journal(date=day()){
 show('<h2>Daily habits</h2><p>Local check-ins · '+Math.round(score*100)+'% village score</p><input type=date id="when" value="'+date+'" min="'+addDays(day(),-6)+'" max="'+day()+'">'+Object.entries(HABITS).map(([who,hs])=>'<p><b>'+PEOPLE[who]+'</b></p>'+hs.filter(h=>countsOn(h,date)).map(h=>'<label><input type=checkbox data-who="'+who+'" data-id="'+h.id+'" '+(data.log[date]?.[who]?.[h.id]?'checked':'')+'> '+h.short+'</label>').join('')).join('')+'<p>Seven-day pace fills stalls at 80%. Below 45%, plants wilt and cottages wear down. Recover to start repairs. Hosting brings a festival.</p>')
 $('when').onchange=e=>{if(e.target.value&&e.target.validity.valid)journal(e.target.value)}
 document.querySelectorAll('[data-who]').forEach(e=>e.onchange=()=>{let row=data.log[date]??={};(row[e.dataset.who]??={})[e.dataset.id]=e.checked;if(data.startedAt>date)data.startedAt=date;sync();save();journal(date)})
}
$('daily').onclick=()=>journal()
$('fit').onclick=()=>{zoom=1;cx=836;cy=470}
function zoomBy(f){zoom=Math.max(1,Math.min(6,zoom*f))}
$('plus').onclick=()=>zoomBy(1.4);$('minus').onclick=()=>zoomBy(1/1.4)
let drag
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,cx,cy]}
canvas.onpointermove=e=>{if(!drag)return;const k=canvas.width/canvas.clientWidth/scale;cx=drag[2]+(drag[0]-e.clientX)*k;cy=drag[3]+(drag[1]-e.clientY)*k}
canvas.onpointercancel=()=>drag=null
canvas.onpointerup=e=>{
 if(!drag)return;const d=Math.hypot(drag[0]-e.clientX,drag[1]-e.clientY);drag=null;if(d>5)return
 const r=canvas.getBoundingClientRect(),x=((e.clientX-r.left)*canvas.width/r.width-ox)/scale,y=((e.clientY-r.top)*canvas.height/r.height-oy)/scale
 let p=people.filter(p=>!p.hidden).sort((a,b)=>b.y-a.y).find(p=>Math.abs(p.x-x)<19&&y<p.y+6&&y>p.y-52)
 if(p)return meet(p.id)
 let i=homes.findIndex(([X,Y])=>Math.abs(X-x)<47&&y<Y+4&&y>Y-87);if(i>=0)return meet(i)
 let j=plots.findIndex(([X,Y])=>Math.abs(X-x)<51&&y<Y+4&&y>Y-68)
 if(j>=0){const built=data.plots.includes(j);show('<h2>Building plot · '+(j+1)+'</h2><p>'+(built?'This cottage is ready for a future resident.':'Reserve this plot for a new neighbour by building a cottage.')+'</p><button id="build">'+(built?'Return to meadow':'Build cottage')+'</button>');$('build').onclick=()=>{data.plots=built?data.plots.filter(id=>id!==j):[...data.plots,j];save();sync();popup.close()};return}
 if(y>180&&y<805)show('<h2>'+(y>662?'River landing':x<540||y<274?'Kitchen garden':x>1100?'Market square':'The Golden Mug')+'</h2><p>Harvests arrive every 45 minutes between 6 am and 7 pm. Meals and market sales use supplies through the day. At night the pantry feeds the patrol.</p><p>'+ $('stock').textContent+' · '+Math.round(score*100)+'% habit pace</p>')
}
save()

$('district').onchange=e=>{
 const i=e.target.selectedIndex
 if(!i){$('fit').click();return}
 ;[cx,cy]=[[0,0],[731,239],[300,367],[1274,430],[888,509],[869,728],[1315,740]][i]
 zoom=innerWidth<741?3.8:2.15;e.target.selectedIndex=0
}
