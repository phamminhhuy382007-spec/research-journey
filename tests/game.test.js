const {chromium}=require('playwright');
const MOCK=(init)=>`
window.__store=${JSON.stringify(init)};window.__dl=[];
const subs=[];const snap=()=>({metadata:{fromCache:false,hasPendingWrites:false},docs:Object.keys(window.__store).map(k=>({id:k,exists:true,data:()=>Object.freeze(JSON.parse(JSON.stringify(window.__store[k])))}))});
const db={collection:p=>({path:p,doc:k=>({set:async d=>{window.__store[k]=JSON.parse(JSON.stringify(d));setTimeout(()=>subs.forEach(f=>f(snap())),10)}}),onSnapshot:(n,e)=>{subs.push(n);setTimeout(()=>n(snap()),50);return()=>{}}})};
window.claude={use:async n=>n==='db'?db:n==='user'?{id:async()=>'u1'}:n==='downloads'?{save:async o=>{window.__dl.push(o)}}:null};`;
let pass=0,fail=0;const ok=(c,m)=>{c?pass++:fail++;console.log((c?'PASS ':'FAIL ')+m)};
(async()=>{
const br=await chromium.launch({});
const errs=[];const APP=require('path').resolve(__dirname,'../index.html');
async function open(store,file,w=1280){const ctx=await br.newContext({viewport:{width:w,height:900}});const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});await p.addInitScript(MOCK(store));await p.goto('file://'+file);await p.waitForTimeout(500);return p}
// 1. create AI-only data (no game track yet) with an AI skill evidence entry
let p=await open({},APP);
await p.fill('#ob_s','2026-12-09');await p.click('#onb button[type=submit]');await p.waitForTimeout(900);
await p.click('[data-v=skills]');await p.click('button[data-a=skill][data-id=py]');await p.fill('#f_score','15');await p.fill('#f_ev','Làm đúng 10/12 bài Python ngày 1');await p.click('#mf button[type=submit]');await p.waitForTimeout(900);
const old=await p.evaluate(()=>window.__store);await p.context().close();
const oldTasks=Object.keys(old).filter(k=>k.startsWith('m-')).reduce((n,k)=>n+old[k].tasks.length,0);
// 2. new app loads old data
p=await open(old,APP);
ok(!(await p.isVisible('#trsel')),'no track switcher before game track');
await p.click('details[data-k=gm_add] > summary');ok(await p.isVisible('#gamef'),'dashboard offers game track');
ok((await p.textContent('main')).includes('Ngày 1 ·'),'AI dashboard unchanged');
await p.fill('#gm_s','2026-12-09');await p.fill('#gm_h','1.5');await p.click('#gamef button[type=submit]');await p.waitForTimeout(1200);
let st=await p.evaluate(()=>window.__store);
const all=Object.keys(st).filter(k=>k.startsWith('m-')).flatMap(k=>st[k].tasks);
ok(st.settings.game&&st.settings.game.start==='2026-12-09'&&st.settings.game.hours===1.5,'game settings saved');
ok(st.milestones.items.length===24&&st.milestones.items.filter(m=>m.tr==='game').length===12,'12 game milestones added (24 total)');
ok(all.length===oldTasks+16&&all.filter(t=>t.tr==='game').length===16,'16 game tasks added, '+oldTasks+' AI tasks kept');
ok(all.filter(t=>t.tr==='ai').length===oldTasks,'old tasks migrated to tr=ai');
ok(st.skills.items.length===39,'39 skills (26 AI + 13 game): '+st.skills.items.length);
const py=st.skills.items.find(s=>s.id==='py');ok(py.score===15&&py.hist.length===2,'AI skill score/history intact');
ok(st.papers.items.filter(x=>x.tr==='game').length===4&&st.papers.items.filter(x=>x.tr==='ai').length===2,'4 game papers, 2 AI papers');
ok(await p.isVisible('#trsel'),'track switcher visible');
ok((await p.textContent('.brand')).includes('AI & Game Research'),'brand updated');
ok((await p.$$('.ms')).length===24,'milestones page shows both tracks');
// switch to game
await p.selectOption('#trsel','game');await p.waitForTimeout(200);
await p.click('[data-v=miles]');ok((await p.$$('.ms')).length===12,'game view: 12 milestones');
await p.click('[data-v=plan]');
const dayTasks=await p.$$eval('.task .tt',e=>e.map(x=>x.textContent));
ok(dayTasks.length===2&&dayTasks.some(t=>t.includes('pygame')),'game view plan shows 2 game tasks today: '+dayTasks.length);
ok(!(await p.textContent('main')).includes('vượt quỹ'),'no over-budget warning with 1.5 h game budget');
await p.click('[data-v=skills]');ok((await p.$$('table.stack tbody tr')).length===13,'game view: 13 skills');
await p.click('[data-v=research]');ok((await p.$$('.card')).length===4,'game view: 4 papers');
// add task in game view
await p.click('[data-v=plan]');await p.click('.row button[data-a=newTask]');
ok(await p.inputValue('#f_tr')==='game','task form defaults to game track');
await p.fill('#f_title','Thử Godot');await p.click('#mf button[type=submit]');await p.waitForTimeout(900);
st=await p.evaluate(()=>window.__store);ok(st['m-2026-12'].tasks.some(t=>t.title==='Thử Godot'&&t.tr==='game'),'new game task persisted with tr=game');
await p.selectOption('.task select[data-c=tst] >> nth=0','done');await p.waitForTimeout(900);
st=await p.evaluate(()=>window.__store);ok(st.skills.items.find(s=>s.id==='gloop').score===0,'game skill not auto-increased');
// switch to AI
await p.selectOption('#trsel','ai');await p.waitForTimeout(200);
const aiDay=await p.$$eval('.task .tt',e=>e.map(x=>x.textContent));ok(aiDay.length===5&&!aiDay.some(t=>t.includes('pygame')),'AI view hides game tasks: '+aiDay.length);
await p.click('[data-v=skills]');ok((await p.$$('table.stack tbody tr')).length===26,'AI view: 26 skills');
// all view dashboard
await p.selectOption('#trsel','all');await p.click('[data-v=dash]');let txt=await p.textContent('main');
ok(txt.includes('cả hai lộ trình')&&(txt.match(/Tháng 1\./g)||[]).length>=2&&txt.includes('Game Research'),'all view header lists both current milestones');
ok(txt.includes('/8 nhiệm vụ'),'all view today has 8 tasks');
// week review on game
await p.selectOption('#trsel','game');await p.click('[data-v=week]');ok((await p.textContent('main')).includes('Số liệu: Game Research'),'week view labelled by track');
await p.click('details[data-k=w_rev] > summary');await p.click('button[data-a=genWeek]');await p.waitForTimeout(600);ok((await p.inputValue('#w_ach')).includes('nhiệm vụ'),'game weekly draft generated');
// settings keep game
await p.click('[data-v=data]');await p.click('details[data-k=x_set] > summary');await p.fill('#s_gh','2');await p.click('#setf button[type=submit]');await p.waitForTimeout(900);
st=await p.evaluate(()=>window.__store);ok(st.settings.game.hours===2&&st.settings.hours===3.5,'settings save keeps both tracks');
await p.click('button[data-a=dl]');await p.waitForTimeout(300);const dl=await p.evaluate(()=>window.__dl[0]);const ex=JSON.parse(dl.data);
ok(ex.version===2&&ex.data.settings.game&&ex.data.tasks.some(t=>t.tr==='game'),'export includes game data');
ok(await p.evaluate(()=>localStorage.getItem('airlms-track'))==='game','track choice stored');
await p.context().close();
// v1 import
p=await open({},APP);
const v1={app:'ai-research-lms',version:1,data:{settings:{name:'H',startDate:'2026-12-09',hours:3.5},tasks:[{id:'a',date:'2026-12-09',cat:'math',title:'x',status:'todo'}],skills:[],milestones:[{id:'m',n:1,title:'M',start:'2026-12-09',end:'2027-01-08'}],papers:[],research:{},weeks:{}}};
await p.click('[data-v=data]');await p.fill('#impt',JSON.stringify(v1));await p.click('button[data-a=impCheck]');await p.click('button[data-a=impDo]');await p.click('button[data-a=impDo]');await p.waitForTimeout(900);
st=await p.evaluate(()=>window.__store);ok(st['m-2026-12']&&st['m-2026-12'].tasks[0].tr==='ai'&&!st.settings.game,'v1 import works, tasks default to AI');
await p.context().close();
// onboarding with both tracks + mobile
p=await open({},APP,390);
await p.fill('#ob_s','2026-12-09');await p.check('#ob_g');await p.click('#onb button[type=submit]');await p.waitForTimeout(1000);
st=await p.evaluate(()=>window.__store);ok(st.milestones.items.length===24&&st.settings.game.hours===1.5,'onboarding with game checkbox creates both');
let over=0;for(const v of ['dash','plan','week','skills','research','miles','data']){await p.evaluate(v=>location.hash=v,v);await p.waitForTimeout(250);const w=await p.evaluate(()=>document.documentElement.scrollWidth);if(w>392){over++;console.log('overflow',v,w)}}
ok(over===0,'no mobile overflow with track switcher');await p.evaluate(()=>location.hash='dash');await p.waitForTimeout(250);
await p.context().close();
console.log('RESULT',pass,'pass',fail,'fail','ERRORS',JSON.stringify(errs));await br.close();if(fail||errs.length)process.exit(1)})();
