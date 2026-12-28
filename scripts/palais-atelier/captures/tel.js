const { chromium, devices } = require('playwright');
(async()=>{const W=+process.argv[2];const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const c=await b.newContext({...devices['iPhone 13'],viewport:{width:W,height:664},deviceScaleFactor:1});const p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://localhost:3000/palais/?croquis&cuisson=0');await p.waitForFunction(()=>window.__palais,null,{timeout:110000});
const pose=()=>p.evaluate(()=>window.__palais.pose?window.__palais.pose():null);
const go=async t=>{await p.getByRole('button',{name:t,exact:true}).click();await p.waitForTimeout(2600)};
await go('Entrer dans la chambre');await p.screenshot({path:`n3/t${W}-entree.png`});console.log('entree',JSON.stringify(await pose()));
const j=await p.getByRole('group',{name:'Joystick pour marcher'}).boundingBox();console.log('joystick',JSON.stringify(j));
const s=await c.newCDPSession(p);const T=(type,pts)=>s.send('Input.dispatchTouchEvent',{type,touchPoints:pts});
const x=j.x+j.width/2,y=j.y+j.height/2;
await T('touchStart',[{x,y,id:1}]);await T('touchMove',[{x,y:y-40,id:1}]);await p.waitForTimeout(1500);
// deuxième pouce : regarder en marchant
await T('touchStart',[{x,y:y-40,id:1},{x:W-60,y:330,id:2}]);await T('touchMove',[{x,y:y-40,id:1},{x:W-130,y:330,id:2}]);await p.waitForTimeout(300);
await T('touchEnd',[]);const a=await pose();await p.waitForTimeout(1500);const z=await pose();console.log('marche',JSON.stringify(a),JSON.stringify(z));
await p.screenshot({path:`n3/t${W}-marche.png`});
for(const n of ['Biblio','Lit']){await go(n);console.log(n,JSON.stringify(await pose()));await p.screenshot({path:`n3/t${W}-${n}.png`})}
// pousser contre le lit 4 s
await T('touchStart',[{x,y,id:1}]);await T('touchMove',[{x,y:y-40,id:1}]);await p.waitForTimeout(3000);await T('touchEnd',[]);console.log('contre le lit',JSON.stringify(await pose()));
const q=async()=>JSON.stringify(await pose());await go('Entrée');const a1=await q();
await T('touchStart',[{x:W/2-20,y:300,id:3},{x:W/2+20,y:300,id:4}]);for(let i=1;i<=8;i++){await T('touchMove',[{x:W/2-20-i*8,y:300,id:3},{x:W/2+20+i*8,y:300,id:4}])}await T('touchEnd',[]);await p.waitForTimeout(600);console.log('pincer',a1,await q());
await p.getByRole('button',{name:'Quitter le plein écran'}).click();await p.waitForTimeout(500);await p.locator('button',{hasText:'Fable Nébuleuse'}).click();await p.waitForTimeout(2500);await p.screenshot({path:`n3/t${W}-objet.png`});
console.log('debord',await p.evaluate(()=>[innerWidth,visualViewport.width,document.documentElement.scrollWidth]));
await b.close()})()
