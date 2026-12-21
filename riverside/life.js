export const names='Mila Finn Ivy Theo Clara Hugo Nora Elliot Ada Otis Hazel Leo Poppy Rowan Alba Oscar'.split(' ')
export const jobs='Baker|Gardener|Shopkeeper|Carpenter|Florist|Messenger|Seamstress|Teacher|Orchard keeper|Farmer|Trader|Grocer|Herbalist|Fisher|River keeper|Miller'.split('|')
export const talk=[
['I saved the first warm loaf for you.','I miss the sound of a full bakery. Shall we start with one small batch?'],
['I can smell mint all the way down the lane.','The beds look tired. I’ve kept a few seeds safe.'],
['I traded a basket of apples for a whole jar of honey!','It’s quiet here. I’ve set out the best fruit we have left.'],
['Hear that? My new gate closes without a squeak.','I’ll start with the leaky roof. Will you help me tomorrow?'],
['I’ve got marigold petals in both my pockets.','I wish I’d pressed the last blooms before they faded.'],
['I beat the morning bell on my rounds today!','I’m carrying more repair requests than letters these days.'],
['I stitched a tiny bee into the corner of my apron.','I can patch an awning. The roof needs Theo.'],
['Today we counted every sunflower in the field.','A bad week is a lesson, too. We can try again.'],
['I found a pear shaped exactly like a little bell.','The branches feel so light this week.'],
['Fresh earth under my boots. Best feeling there is.','I’m worried about the next harvest. One row at a time.'],
['I love it when the whole square smells of fresh bread.','I’m stretching our stores until the next delivery.'],
['There’s barely room on the shelves for another jar.','I keep checking the pantry. I hope the grain lasts.'],
['The bees found my thyme before I did.','I’m saving the strongest roots for replanting.'],
['A silver trout just leapt clean over my line!','The river keeps going. I reckon we can too.'],
['The water looks like a thousand tiny mirrors.','I’ve been thinking about the empty stalls all day.'],
['There’s flour in my whiskers again, isn’t there?','I miss the low hum of a busy mill.']]
export const homes=[[554,440],[284,125],[1297,369],[151,369],[1404,230],[1505,456],[1112,391],[1026,343],[143,478],[121,220],[1532,322],[1534,136],[1217,96],[158,604],[422,177],[814,93]]
export const plots=[[138,807],[283,774],[312,861],[1268,737],[1430,760],[1365,853],[1253,252]]
export const inns=[[781,560],[827,584],[868,587],[910,607],[814,550],[952,610],[991,637],[1044,655]]
const work=[[1164,446],[1149,191],[1320,429],[483,538],[738,502],[1391,516],[1104,401],[1293,569],[245,431],[258,299],[1219,433],[1363,515],[528,475],[986,757],[1019,745],[717,283]]
const square=[[1251,483],[1246,539],[1391,516],[1304,456],[1303,570],[1356,557],[1170,532],[1122,488],[1222,466],[1273,429],[1411,501],[1269,566],[1351,529],[1160,413],[1285,448],[1182,520]]
export function target(i,m,n){
 const at=(xy,a)=>[...xy,a]
 if(i===13&&m>=300&&m<1155||i===14&&(m<375||m>=1080))return at(work[i],'Fishing')
 if(i<8&&(m>=1110+i*6||m<60+i*7))return at(inns[i],'Sharing a drink · Golden Mug')
 if((i===3||i===7)&&m>=60&&m<382)return at(inns[i],'Lantern patrol')
 if(m<340+i*4||m>1200+i*5)return at(homes[i],'Resting at home')
 if(i===0&&m<805)return at(work[i],'Selling bread')
 if(i===2&&m>=735&&m<1110)return at(work[i],'Selling apples')
 if(i===9&&m<1095)return at(work[i],'Tending the fields')
 let block=Math.floor((m+i*7)/14)
 if(block%4===0||i===14||i===13)return at([work[12],inns[6],work[5],work[8],work[15],inns[3],work[3],work[1]][i%8],'Meeting neighbours')
 if((i+Math.floor(m/24))%16<n*2)return at(square[i],'Buying provisions')
 if(m>=720&&m<785)return at(inns[i%8],'Having lunch')
 if(m>1030)return at(square[i],'Evening stroll')
 return at(work[i],['Baking bread','Watering seedlings','Selling apples','Mending fences','Arranging flowers','Delivering letters','Sewing','Reading','Picking fruit','Tending the fields','Serving customers','Stocking bread','Gathering herbs','Fishing','Watering plants','Milling grain'][i])
}
const pts=[],edges=[]
function road(...row){
 let prev
 for(const p of row){
 let i=pts.findIndex(q=>q[0]===p[0]&&q[1]===p[1])
 if(i<0){i=pts.push(p)-1;edges[i]=[]}
 if(prev!==undefined){edges[i].push(prev);edges[prev].push(i)}
 prev=i
 }
}
road(homes[13],[215,641],[268,614],[267,574],[169,529],[191,490],[244,454],[252,421],[192,375],[213,340],[264,302],[249,269],[175,234],[182,211],[234,190],[308,166],[319,139],homes[1])
road(homes[13],[186,557],[169,529]);road(homes[8],[191,490]);road(homes[3],[192,375]);road(homes[9],[175,234])
road([308,166],[362,184],homes[14],[480,154],[510,119],[562,106],[620,117],[687,93],[758,126],homes[15],[884,71],[951,85],[1002,125],[1044,143],[1112,163],work[1],[1200,152],homes[12],[1311,90],[1398,56],[1474,91],homes[11])
road(homes[14],[469,193],[519,218],[564,255],[562,301],[538,325])
road([687,93],[756,144],[683,207],[672,257],work[15])
road(work[1],[1159,232],[1258,281],[1244,328],[1261,379],[1269,412],[1251,483],[1246,539],[1293,569],[1356,557],[1391,516],[1445,467],[1399,401],[1425,340],[1416,275],homes[4])
road(homes[11],[1566,165],[1542,196],[1474,222],[1416,275]);road(homes[10],[1482,356],[1425,340]);road(homes[5],[1445,467])
road(homes[2],[1261,379]);road([1269,412],[1320,429],[1304,456],[1251,483]);road([1304,456],[1351,529],[1391,516]);road([1246,539],[1170,532],[1122,488],[1118,458],[1071,420],[1017,388],homes[7],[937,304],[952,260],[994,233])
road(homes[6],[1071,420]);road([1122,488],[1164,446],[1219,433],[1251,483])
road([1170,532],[1127,568],[1094,626],[1058,659],[1070,692],[1040,731],work[14],work[13])
road([1058,659],inns[7],inns[6],inns[5],inns[3],inns[2],inns[1],inns[0],[752,535],[738,502],[708,477],[659,457],[609,466],[586,459],homes[0],[528,475],[488,521],work[3])
road([752,535],[770,569],[729,590],[674,585],[624,610])
road([1293,569],[1170,532]);road([1391,516],[1445,467],[1490,497],[1415,553],[1410,593],[1502,624])
road([244,454],[285,414],[347,414],[404,426],[464,447],[528,475]);road([538,325],[484,328],[404,426]);road([562,301],[588,344],[599,399],[586,459])
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
export function route(a,b){
 const closest=p=>pts.reduce((k,q,i)=>dist(p,q)<dist(p,pts[k])?i:k,0)
 let start=closest(a),end=closest(b),cost=pts.map(()=>Infinity),prev=[],todo=new Set(pts.keys());cost[start]=0
 while(todo.size){let u=[...todo].reduce((i,j)=>cost[i]<cost[j]?i:j);if(u===end)break;todo.delete(u)
 for(let v of edges[u]){let d=cost[u]+dist(pts[u],pts[v]);if(d<cost[v]){cost[v]=d;prev[v]=u}}}
 let path=[b];for(let i=end;i!==undefined;i=prev[i])path.unshift(pts[i]);return path
}
