// Plays every dream room with the real physics. Search is over landings (macro-jumps); rooms run in parallel processes.
const {execFile}=require('child_process'),os=require('os');
const L=require('./load')(['util','data','sleepers','world','physics','dreams']);const {T,World,buildDream,DREAMS,SEG,SLEEPER,sleeperOf,sleeperDream,newBody,stepBody,PH,HURT,SOLID}=L;
if(process.argv[2]==='away')process.env.AWAY=1;if(process.env.AWAY){DREAMS.length=0;for(let i=0;i<10;i++)for(const d of sleeperOf(i,28).d)DREAMS.push(sleeperDream(d))} // the other giants' dreams, and some of the endless ones
function solve(d){
  const w=buildDream(d);let goal;for(let i=0;i<w.t.length;i++)if(w.t[i]===T.goal)goal={x:i%w.w+.5,y:(i/w.w|0)+.5};
  for(let i=0;i<w.t.length;i++)if(w.t[i]===T.ghost)w.live[i]=1e9;
  const period=d.fast?1.1:1.6,hasBeat=w.t.some(t=>t===T.beatA||t===T.beatB);
  const clone=p=>({...p,ev:[]});
  // one tick; returns 1 won, -1 dead
  const tick=(p,inp,S)=>{if(!inp.fz)S.beat+=PH.dt/period;w.beat=S.beat;stepBody(p,inp,w);S.t+=PH.dt;let r=0;for(const e of p.ev)if(e==='sting'||e==='burn'||e==='drown')r=-1;p.ev.length=0;
    for(const k in w.live)if(w.t[k]===T.crumble&&w.live[k]>0){w.live[k]-=PH.dt;if(w.live[k]<=0)w.live[k]=-3}else if(w.t[k]===T.crumble&&w.live[k]<0){w.live[k]+=PH.dt;if(w.live[k]>=0)delete w.live[k]}
    if(w.get(Math.floor(p.x),Math.floor(p.y))===T.goal)return 1;if(p.y>w.h-1||p.y<-3)return -1;return r};
  if(d.wet){ // swim: search over velocity-target headings with air as a resource
    const f=new Float32Array(w.t.length).fill(1e6),q=[Math.floor(goal.y)*w.w+Math.floor(goal.x)];f[q[0]]=0;while(q.length){const i=q.shift(),x=i%w.w,y=i/w.w|0;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const n=w.ix(x+a,y+b);if(n>=0&&!SOLID[w.t[n]]&&!HURT[w.t[n]]&&f[n]>1e5){f[n]=f[i]+1;q.push(n)}}}
    const open=[{p:newBody(w.start.x,w.start.y),S:{t:0,beat:0}}],seen=new Set();let n=0;
    while(open.length&&n<200000){let bi=0;for(let i=1;i<open.length;i++)if(open[i].c<open[bi].c)bi=i;const cur=open.splice(bi,1)[0];
      for(const x of[-1,0,1])for(const y of[-1,0,1])for(const j of[0,1]){n++;const p=clone(cur.p),S={...cur.S};let r=0;for(let s=0;s<8&&!r;s++)r=tick(p,{x,y,jump:!!j,press:!!j&&s===0},S);if(r===1)return{ok:true,t:S.t,n};if(r<0)continue;
        const k=[Math.round(p.x*2),Math.round(p.y*2),Math.round(p.air/2),Math.round(p.vx/2),Math.round(p.vy/2)].join();if(seen.has(k))continue;seen.add(k);const c=f[w.ix(Math.floor(p.x),Math.floor(p.y))]??1e6;open.push({p,S,c:c-(p.air/20)})}}
    return{ok:false,n}}
  const open=[{p:newBody(w.start.x,w.start.y),S:{t:0,beat:0},g:0}],seen=new Set();let n=0,best=1e9;
  const pr=e=>d.flip?-(e.p.y>8.4?e.p.x:100-e.p.x):e.p.y*4+e.S.t*.05;
  while(open.length&&n<60000){let bi=0;for(let i=1;i<open.length;i++)if(open[i].c<open[bi].c)bi=i;const cur=open.splice(bi,1)[0];best=Math.min(best,cur.p.y);
    const add=(p,S)=>{const k=[Math.round(p.x*2.5),Math.round(p.y*2),p.g,hasBeat?Math.floor(S.beat%2*5):0].join();if(seen.has(k))return;seen.add(k);const e={p,S};e.c=pr(e);open.push(e)};
    if(hasBeat){const p=clone(cur.p),S={...cur.S};let r=0;for(let s=0;s<16&&!r;s++)r=tick(p,{x:0,y:0},S);if(r===1)return{ok:true,t:S.t,n};if(!r&&p.ground){const k='w'+Math.round(p.x*3)+','+Math.round(p.y*2)+','+Math.floor(S.beat%2*5);if(!seen.has(k)){seen.add(k);const e={p,S};e.c=pr(e)+.3;open.push(e)}}}
    for(const dir of[-1,1])for(const run of[0,5,10,18])for(const jmp of d.flip?[0,1]:[0,1,2])for(const steer of[4,10,18,28,99])for(const back of[0,-1])for(const gust of d.gust?[0,1,2]:[0])for(const fz of d.freeze&&hasBeat?[0,1]:[0]){
      if(steer===99&&back)continue;if(!jmp&&(gust||steer<99))continue;n++;
      for(const k in w.live)if(w.t[k]===T.crumble)delete w.live[k];
      const p=clone(cur.p),S={...cur.S};let r=0,s=0;for(;s<run&&!r;s++)r=tick(p,{x:dir,y:0,fz},S);if(r){if(r===1)return{ok:true,t:S.t,n};continue}
      if(jmp&&!p.ground)continue;const g0=p.g;let gl=gust;
      for(s=0;s<150&&!r;s++){const x=s<steer?dir:back*dir;if(gl&&(s===16||s===34)){gl--;p.vy=L.gustUp(p.vy);p.cut=true;p.ground=false}r=tick(p,{x,y:0,jump:!!jmp&&(jmp===1||s<5),press:!!jmp&&s===0,fz},S);if(p.ground&&s>3)break}
      if(r===1)return{ok:true,t:S.t,n};if(r<0||!p.ground)continue;add(p,S)}
  }
  return{ok:false,n,best}}
const jobs=[...DREAMS.keys()].map(i=>['d',i]);if(!process.env.AWAY)for(const a in SEG)if(a!=='wet')for(let i=0;i<SEG[a].length;i++)jobs.push(['p',a,i]);
if(process.argv[2]==='run'){const j=JSON.parse(process.argv[3]);let out=[];
  if(j[0]==='d'){const r=solve(DREAMS[j[1]]);out.push((r.ok?'ok   ':'FAIL ')+(j[1]+1)+' '+DREAMS[j[1]].n+'  solved in '+(r.t||0).toFixed(1)+'s of play, '+r.n+' tries '+(r.best??''))}
  else for(const b of['plain','bounce','ghost'])for(let k=0;k<3;k++){const r=solve({segs:[j[1],j[2],b,k],gust:j[1]==='gust',freeze:1});out.push((r.ok?'ok   ':'FAIL ')+'join '+j.slice(1)+'>'+b+k+' '+(r.best??''))}
  console.log(out.join('\n'));process.exit(0)}
let run=0,all=[];const next=()=>{if(!jobs.length){if(!run){const f=all.filter(l=>l.startsWith('FAIL'));console.log(all.filter(l=>!l.includes('join')).sort((a,b)=>a.slice(5)-b.slice(5)).join('\n'));console.log('joins ok:',all.filter(l=>l.includes('join')&&l.startsWith('ok')).length,'/',all.filter(l=>l.includes('join')).length);if(f.length)console.log(f.join('\n'));process.exit(f.length?1:0)}return}
  const j=jobs.shift();run++;execFile('node',[__filename,'run',JSON.stringify(j)],{timeout:55000},(e,o)=>{all.push(...(o.trim()||'FAIL timeout '+j).split('\n'));run--;next()})};
for(let i=0;i<Math.max(2,os.cpus().length);i++)next();
