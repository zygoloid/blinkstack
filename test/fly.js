const L=require('./load')(['util','data','world','physics']);const{World,T,newBody,stepBody}=L;
const w=new World(64,60,true);for(let x=0;x<64;x++)w.set(x,50,T.stone);
for(const ab of[{},{hop:1},{hop:1,climb:1,kite:1},{hop:1,kite:1,wings:1},{hop:1,wings:1,kite:1,bigwings:1}]){const p=newBody(5,49.5);p.ab=ab;let top=99,air=0;for(let i=0;i<600;i++){stepBody(p,{x:0,y:0,jump:i>=10&&!(i>=30&&i<34),press:i===10||i===34},w);top=Math.min(top,p.y);if(!p.ground)air++}console.log(Object.keys(ab).join(),'height',(49.5-top).toFixed(1),'airtime',(air/60).toFixed(1))}
