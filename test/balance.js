// How hard are tussles? A clumsy bot (picks a decent chain, not the best) plays each floor with a plausible team.
const L=require('./load')(['util','data','battlecore']);const {Tussle,FLOOR,wildLevel,xpNeed,xpShare,DEX,RIVAL,statHP}=L;
function fight(team,cfg,skill){const t=new Tussle(team,cfg);let n=0;while(n<80){n++;for(let i=0;i<t.team.length;i++)if(t.team[i].ch>=9&&!(t.team[i].e===0&&t.hp>t.maxhp*.7))t.skill(i);if(t.foe.hp<=0){if(!t.next())return{w:1,n,hp:t.hp/t.maxhp};continue}
 let p=t.best();if(Math.random()>skill&&p.length>3)p=p.slice(0,3);t.play(p);if(t.foe.hp<=0){if(!t.next())return{w:1,n,hp:t.hp/t.maxhp};continue}t.foeTurn();if(t.hp<=0)return{w:0,n,hp:0}}return{w:0,n,hp:0}}
const N=100,avg=(f)=>{let w=0,n=0,h=0;for(let i=0;i<N;i++){const r=f();w+=r.w;n+=r.n;h+=r.hp}return`win ${(w/N*100).toFixed(0)}% turns ${(n/N).toFixed(1)} left ${(h/N*100).toFixed(0)}%`};
let party=[{id:0,lv:3,xp:0}],tot=0;
for(let f=0;f<9;f++){const wl=()=>FLOOR[f].wild[Math.random()*FLOOR[f].wild.length|0];
 const gain=(xp,fl)=>party.forEach(b=>{b.xp+=xpShare(xp,b.lv,fl);while(b.xp>=xpNeed(b.lv)){b.xp-=xpNeed(b.lv);b.lv++}while(DEX[b.id].evo&&b.lv>=DEX[b.id].evo[1])b.id=DEX[b.id].evo[0]});
 console.log('\nfloor',f+1,'party',party.map(b=>DEX[b.id].n+' '+b.lv).join(', '));
 console.log(' wild  ',avg(()=>fight(party,{kind:'wild',floor:f,foes:[{id:wl(),lv:wildLevel(f)}]},.5)));
 const fights=4;for(let i=0;i<fights;i++){const lv=wildLevel(f);gain(14+lv*8,lv);if(party.length<3)party.push({id:wl(),lv,xp:0})}
 if(RIVAL[f]){console.log(' rival ',avg(()=>fight(party,{kind:'rival',floor:f,foes:RIVAL[f].team.map(([id,lv])=>({id,lv}))},.5)));gain(RIVAL[f].team.reduce((a,q)=>a+14+q[1]*8,0)*1.2,wildLevel(f)+1)}
 const lv=wildLevel(f)+3+(f===8?4:0);console.log(' boss  ',party.map(b=>b.lv).join('/'),'vs',lv,avg(()=>fight(party,{kind:f===8?'final':'boss',floor:f,foes:[{id:FLOOR[f].boss,lv}]},.5)),'| skilled',avg(()=>fight(party,{kind:f===8?'final':'boss',floor:f,foes:[{id:FLOOR[f].boss,lv}]},1)));gain((14+lv*8)*3,lv)}
