const {open,play}=require('./lib');(async()=>{const{b,p,shot,cdp}=await open();await p.waitForTimeout(500);await shot('title');
const T=(t,x,y)=>cdp.send('Input.dispatchTouchEvent',{type:t,touchPoints:t==='touchEnd'?[]:[{x,y}]});
await T('touchStart',195,491);await p.waitForTimeout(1500);await T('touchEnd');await p.waitForTimeout(700);console.log(await p.evaluate(()=>G.mode));await shot('intro');await p.evaluate(()=>UI.skipTalk());await p.waitForTimeout(400);await shot('start');console.log(await p.evaluate(()=>[G.mode,G.p.x,G.p.y,G.w.spots[0].bed]));await b.close()})()
