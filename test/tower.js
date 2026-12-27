// renders the whole tower unrolled, to look at the level design
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch(),p=await b.newPage();p.on('pageerror',e=>console.log(e.message));
await p.goto('file://'+__dirname+'/sheet.html');await p.addScriptTag({path:__dirname+'/../src/world.js'});
const out=process.argv[2]||__dirname+'/shots/';
for(let f=0;f<9;f+=3){await p.evaluate(([f,seed])=>{document.body.innerHTML='';const w=genTower(seed);const c=mkCanvas(64*8*3,48*8*2*1);c.width=1590;c.height=48*11;const g=c.getContext('2d');g.imageSmoothingEnabled=false;document.body.append(c);
for(let k=0;k<3;k++){const t=floorTop(f+k);const S=w.spots[f+k];const s=8.2;g.save();g.translate(k*530,0);const q=g.createLinearGradient(0,0,0,528);q.addColorStop(0,FLOOR[f+k].sky[0]);q.addColorStop(1,FLOOR[f+k].sky[1]);g.fillStyle=q;g.fillRect(0,0,525,528);
for(let y=0;y<48;y++)for(let x=0;x<64;x++){const i=(t+y)*64+x;const B=w.bg[i],F=w.t[i];if(B)g.drawImage(A.wall[B][0],x*s,y*11,s+.5,11.5);if(F)g.drawImage(A.tile[F][0],x*s,y*11,s+.5,11.5);if(F===T.wind){g.fillStyle='#b9f8';g.fillRect(x*s,y*11,s,11)}if(F===T.door){g.fillStyle='#f0f';g.fillRect(x*s,y*11,s,11)}}
const dot=(o,c,n)=>{g.fillStyle=c;g.beginPath();g.arc(o.x*s+4,(o.y-t)*11+5,8,0,7);g.fill();g.fillStyle='#000';g.font='bold 11px sans-serif';g.fillText(n,o.x*s,(o.y-t)*11+9)};
dot(S.statue,'#ff0','P');dot(S.shard,'#0ff','A');dot(S.gate,'#f55','G');dot(S.door,'#f0f','D');dot(S.bed,'#fff','B');S.chests.forEach(q=>dot(q,'#fa0','c'));g.restore()}
},[f,+(process.argv[3]||1)]);await p.setViewportSize({width:1590,height:528});await p.screenshot({path:out+'t'+f+'.png'})}
await b.close()})()
