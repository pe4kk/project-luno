// Construction seule, page défilée : temps total et blocages (battement toutes les 10 ms)
const { chromium, devices } = require('playwright');
(async()=>{const [,,d]=process.argv;const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-accelerated-2d-canvas']});
const c=await b.newContext({...devices['iPhone 13'],deviceScaleFactor:1});const p=await c.newPage();let t0;
p.on('console',m=>{if(/\[palais\]/.test(m.text()))console.log(m.text())});
await p.addInitScript(d=>{localStorage.setItem('luno-palais-detail',d);window.LT=[];new PerformanceObserver(l=>l.getEntries().forEach(e=>LT.push([Math.round(e.startTime),Math.round(e.duration)]))).observe({type:'longtask',buffered:true})},d);
const s=await c.newCDPSession(p);await s.send('Profiler.enable');await s.send('Profiler.setSamplingInterval',{interval:2000});
await p.goto('http://localhost:3000/palais/');await s.send('Profiler.start');
await p.waitForEvent('console',{predicate:m=>/chambre construite/.test(m.text()),timeout:60000});
const {profile}=await s.send('Profiler.stop');const idle=new Set(profile.nodes.filter(n=>n.callFrame.functionName==='(idle)'||n.callFrame.functionName==='(program)').map(n=>n.id));
let id=0;profile.samples.forEach((x,i)=>{if(idle.has(x))id+=profile.timeDeltas[i]});
const l=await p.evaluate(()=>LT);console.log('détail',d,'durée',Math.round((profile.endTime-profile.startTime)/1000),'inoccupé',Math.round(id/1000),'pires',JSON.stringify(l.sort((a,b)=>b[1]-a[1]).slice(0,8)));
await b.close()})()
