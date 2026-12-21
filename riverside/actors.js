// Each cell is a complete painting. Cache overlapping pieces in the painting's coordinates.
const cast=[],calm=[],neutral=new Image(),sheet=new Image();
sheet.onload=()=>{
 for(let i=0;i<16;i++){
 const piece=(d)=>{
 const el=document.createElement('canvas');el.width=256;el.height=384;
 const ctx=el.getContext('2d');ctx.clip(new Path2D(d));ctx.drawImage(sheet,-256*(i%4),-384*Math.floor(i/4));return el
 };
 const skirt=i%2===0;

 // Inner edge of the trailing sleeve, cuff and hand for each costume.
 const [ax,ay,bx,by,cx,cy,dx,dy,fx,fy]=[
 [134,143,110,191,81,209,60,248,173,183],
 [108,145,82,188,65,201,46,250,169,180],
 [102,155,90,202,71,215,51,256,170,180],
 [107,150,78,193,65,212,50,250,169,179],
 [119,139,99,174,80,194,56,250,171,178],
 [121,137,75,189,56,220,42,248,180,180],
 [110,141,88,179,68,203,46,247,176,178],
 [117,138,84,187,65,207,48,250,172,179],
 [126,145,98,186,77,206,51,250,173,181],
 [112,141,79,184,60,207,41,247,166,180],
 [108,141,94,179,75,201,50,246,176,179],
 [112,142,81,190,62,209,45,250,175,184],
 [112,142,96,181,74,205,50,252,177,180],
 [107,145,73,190,57,219,39,254,188,180],
 [113,147,93,189,72,210,50,252,177,180],
 [115,145,80,195,62,210,45,254,181,180]][i];
 
 
 const split=skirt?[322,0,331,0,333,0,337,0,332,0,330,0,332,0,329,0][i]:263;
 const cut=skirt?14:3;
 const mx=(bx+cx)/2,my=(by+cy)/2;
 const start=my-12;
 const edge=' L'+(cx+3)+' '+cy+' L'+(dx+12)+' '+dy;
 const farX=fx+5;
 cast.push({sx:mx-10,sy:my-5,ex:fx,ey:fy+15,
 back:piece('M0 '+(split-cut-7)+' L114 '+split+' V384H0Z'),
 front:piece('M114 '+split+' L256 '+(split-cut-7)+' V384H114Z'),
 body:piece('M0 0H256V'+155+'H'+farX+'V216H256V'+(split-cut)+'L114 '+(split+2)+'L0 '+(split-cut)+'V'+dy+'H'+(dx+12)+'L'+(cx+3)+' '+cy+' '+(mx+1)+' '+my+'H0Z'),
 near:piece('M0 '+start+' L'+(mx+7)+' '+start+edge+'H0Z'),
 far:piece('M'+(farX-4)+' 155 H256V216H'+(farX-4)+'Z')
 })
 }
};
sheet.src='assets/cast.webp';
neutral.onload=()=>{
 for(let i=0;i<16;i++){
 const head=document.createElement('canvas');head.width=256;head.height=141;
 head.getContext('2d').drawImage(neutral,-256*(i%4),-384*Math.floor(i/4));calm.push(head)
 }
};
neutral.src='assets/calm.webp';
// Coat, hair, headwear, accent, complexion, height and work prop.
const wardrobe=[
['547faa','322621','bun','fff1c9','ecc092',1,'loaf'],
['839354','855036','straw','d4ac57','cb895b',1.07,'can'],
['ae5e45','3e2820','braid','ffe2a2','f1bf91',.95,'apple'],
['3c7378','67432b','cap','b67541','ac7049',1.09,'hammer'],
['cb816e','9a502e','bob','fbe8b4','f4c99d',.99,'flower'],
['526383','422f22','cap','e6a446','ba7e56',1.02,'letter'],
['847093','382d28','bun','e7d3ad','d89868',1.04,'cloth'],
['a47d40','473830','curl','f6e2c4','edbc86',1.06,'book'],
['678259','a65f3a','braid','c85741','efb17a',1,'apple'],
['875431','534239','straw','dfc698','b97e51',1.12,'hoe'],
['ce963d','45332b','bob','7b5247','985f42',1.03,'apple'],
['9dc967','392c29','curl','f07740','dda077',1.08,'loaf'],
['8d4857','75442a','straw','f2c375','f3c69a',.91,'flower'],
['3e6580','643e24','cap','b54e38','d39563',1.08,'rod'],
['6d9c90','352523','bun','cc7246','ad7147',.97,'can'],
['896f58','83746a','curl','eedaba','dfae83',1.13,'sack']];
export function actor(c,p,t,chosen){
 let [coat,hair,hat,trim,skin,size,job]=wardrobe[p.id];
 size*=1.15;const ink='#382321',tau=Math.PI*2,work=!p.walking&&p.node===p.work,social=p.action.includes('Golden Mug')&&!p.walking,prop=p.walking?'':social?'mug':p.action==='Fishing'?'rod':p.action.includes('bread')||p.action==='Buying provisions'?'loaf':p.action==='Selling apples'?'apple':p.action==='Lantern patrol'?'lamp':p.action==='Having lunch'?'loaf':work?job:'',u=Math.sin(t*(2.4+(p.id%5)*.34)+p.id),v=(1+u)/2;

 const oval=(x,y,w,h,color,edge=true)=>{c.fillStyle='#'+color;c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.fill();if(edge){c.strokeStyle=ink;c.lineWidth=.74;c.stroke()}};
 const line=(points,color,w)=>{c.strokeStyle='#'+color;c.lineWidth=w;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke()};
 const poly=(points,color)=>{c.fillStyle='#'+color;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();c.strokeStyle=ink;c.lineWidth=.8;c.stroke()};
 c.save();c.lineCap=c.lineJoin='round';c.translate(p.x,p.y);c.fillStyle='#38271e40';c.beginPath();c.ellipse(5,0,20,6,0,0,tau);c.fill();
 if(chosen){c.strokeStyle='#fff4a6';c.lineWidth=3;c.stroke()}
 c.scale((prop==='rod'?1:p.dir)*size,size);
 if(p.action==='Lantern patrol'){
 const g=c.createRadialGradient(12,-32,0,12,-32,67);g.addColorStop(0,'#ffce62bb');g.addColorStop(1,'#ffb44200');c.fillStyle=g;c.fillRect(-55,-99,134,134);oval(12,-32,5,8,'ffda73')
 }
 const art=cast[p.id];if(!art){c.restore();return}
 const cycle=p.distance*tau/(65*size),walk=p.walking,step=walk?Math.cos(cycle):0;
 const k=.242;
 c.save();c.scale(k,k);c.translate(-128,-373);
 function joint(im,x,y,r,lift=0){
 c.save();c.translate(x,y-lift);c.rotate(r);c.drawImage(im,-x,-y);c.restore()
 }
 const raise=walk?Math.sin(cycle):0;
 // Roll each boot off the ground on its return stroke.

 const skirt=p.id%2===0;
 function foot(im,side,up){
 const y=skirt?319:262,x=side<0?(skirt?65:99):(skirt?172:139);
 const angle=side*(skirt?.56:.42)*(1-step);
 c.save();c.translate(x,y);c.rotate(angle);
 c.scale(1,1-.10*up-.075*Math.sin(angle*2)**2);
 c.drawImage(im,-x,-y);c.restore()
 }
 foot(art.back,-1,Math.max(0,-raise));
 foot(art.front,1,Math.max(0,raise));
 c.translate(122,236);c.rotate(walk?.024*step:bendAngle());c.translate(-122,-236);
 function bendAngle(){return ['can','hoe','hammer'].includes(prop)?.045+.12*v:.018*u}
 const sip=Math.pow(.5+.5*Math.sin(t*1.12+p.id*2.3),3);
 const wrist=social?-.16-1.52*sip:prop==='hammer'?-.6+.95*v:prop==='loaf'&&!work?-.95*v:prop==='book'?-.28:prop?u*.22:walk?.33*(1-step):.57+.16*u;
 const {ex,ey,sx,sy}=art;
 joint(art.far,ex,ey,wrist);
 const beat=(t*(.88+.035*(p.id%5))+p.id*2.39)%10;
 const joyful=p.cheer||beat<(social?6:p.greet?5:walk?1.4:2.5);
 if(joyful||!calm[p.id])joint(art.body,122,233,0);
 else{
 c.drawImage(art.body,0,134,256,250,0,134,256,250);
 c.drawImage(calm[p.id],0,0,256,134,0,0,256,134)
 }
 
 joint(art.near,sx,sy,walk?-.65*(1-step):prop?-1.23+.24*u:-.59+.12*u);
 c.translate(ex,ey);c.rotate(wrist);c.translate(218-ex,-2);c.rotate(-wrist);c.scale(.78/k,.78/k);
 const x=0,y=-10;c.save();
 if(prop==='mug'){
 c.rotate(-.48*sip);oval(6,0,4,4,'b26d30');poly([[-6,-6],[5,-6],[5,6],[-6,6]],'ad5c26');line([[-5,4],[4,4]],'ffcc71',1.6);oval(0,-6,6,2,'fff1c5')
 }
 if(prop==='rod'){const r=(t*.6)%1;c.strokeStyle='rgba(230,252,255,'+(1-r)+')';c.beginPath();c.ellipse(49,39,r*16,r*6,0,0,tau);c.stroke()}
 if(prop==='hoe'){line([[-6,-10],[14,26-y]],'815734',3);line([[9,25-y],[18,26-y]],'515659',5)}
 if(prop==='hammer'){c.rotate(.87+.85*u);line([[0,7],[6,-18]],'795233',3);line([[0,-18],[13,-18]],'494a46',6)}
 if(prop==='can'){c.rotate(.6*v);poly([[-5,-2],[7,-2],[7,9],[-5,9]],'7a9289');line([[6,4],[17,-2]],'567575',4);for(let i=0;i<3;i++)oval(18+i*2,((t*20+i*5)%14),1,2,'96d4e0',false)}
 if(prop==='loaf'){oval(3,-4,10,5,'e5a04f');for(let i=-2;i<10;i+=5)line([[i,-7],[i-2,-4]],'ffdd95',1.7)}
 if(prop==='apple'){oval(3,-4,5,5,'b94230');oval(5,-10,3,1.5,'688447')}
 if(prop==='flower')for(let i=-1;i<=1;i++){line([[0,0],[i*6,-13]],'4e7440',2);oval(i*6,-13,4,4,i?'f0bb58':'da7058')}
 if(['cloth','book','letter'].includes(prop)){poly([[-7,-11],[9,-9],[10,0],[-6,-1]],prop==='cloth'?trim:'f8e6bc');line([[-6,-10],[2,-4],[9,-9]],'856b53',1)}
 if(prop==='book'){poly([[-8,-10],[-17,-14],[-17,-3],[-7,0]],'f4e6bc');line([[-7,-10],[-7,0]],'5d3722',2)}
 if(prop==='sack')oval(4,-5,9,12,'cba069');
 if(prop==='rod'){line([[0,0],[41,-28+u*3]],'594023',2);line([[41,-28+u*3],[49,39]],'665649',1);oval(49,39,2,3,'e37b42')}
 c.restore();c.restore();c.restore()
}
