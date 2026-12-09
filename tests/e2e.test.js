const {chromium}=require('playwright');
const MOCK=(init)=>`
window.__store=${JSON.stringify(init)};window.__dl=[];window.__writes=0;
const subs=[];const snap=()=>({metadata:{fromCache:false,hasPendingWrites:false},docs:Object.keys(window.__store).map(k=>({id:k,exists:true,data:()=>Object.freeze(JSON.parse(JSON.stringify(window.__store[k])))}))});
const db={collection:p=>({path:p,doc:k=>({set:async d=>{window.__writes++;window.__store[k]=JSON.parse(JSON.stringify(d));setTimeout(()=>subs.forEach(f=>f(snap())),10)}}),onSnapshot:(n,e)=>{subs.push(n);setTimeout(()=>n(snap()),50);return()=>{}}})};
window.claude={use:async n=>n==='db'?db:n==='user'?{id:async()=>'u1'}:n==='downloads'?{save:async o=>{window.__dl.push(o)}}:null};`;
(async()=>{
const br=await chromium.launch({});
const ctx=await br.newContext({viewport:{width:1280,height:900}});
let page=await ctx.newPage();const errs=[];page.on('pageerror',e=>errs.push(e.message));page.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await page.addInitScript(MOCK({}));
const url='file://'+require('path').resolve(__dirname,'../index.html');
await page.goto(url);await page.waitForTimeout(400);
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m)};
ok(await page.isVisible('#onb'),'onboarding shown on empty db');
await page.fill('#ob_s','2026-12-09');await page.click('#onb button[type=submit]');await page.waitForTimeout(1000);
let st=await page.evaluate(()=>window.__store);
ok(st.settings&&st.settings.startDate==='2026-12-09','settings saved to db');
ok(st['m-2026-12']&&st['m-2026-12'].tasks.length===29,'week1 tasks saved: '+(st['m-2026-12']||{tasks:[]}).tasks.length);
ok(st.milestones.items.length===12,'12 milestones');
const today=await page.evaluate(()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')});
console.log('today',today, await page.textContent('h1'));
await page.screenshot({path:'dash.png',fullPage:true});
// planner add task
await page.click('[data-a=go][data-v=plan]');await page.waitForTimeout(100);
const n0=await page.locator('.task').count();
await page.click('button.p[data-a=newTask]');
await page.fill('#f_title','Test task ABC');await page.fill('#f_est','50');await page.selectOption('#f_cat','ml');await page.fill('#f_deliv','notebook.ipynb');
await page.click('#mf button[type=submit]');await page.waitForTimeout(900);
ok(await page.locator('.task').count()===n0+1,'task added ('+n0+'→'+await page.locator('.task').count()+')');
st=await page.evaluate(()=>window.__store);
const mk='m-'+today.slice(0,7);
ok(JSON.stringify(st[mk]).includes('Test task ABC'),'new task persisted');
// edit
let row=page.locator('.task',{hasText:'Test task ABC'});await row.locator('[data-a=x]').click();
await row.locator('[data-a=editTask]').click();await page.fill('#f_title','Test task EDITED');await page.click('#mf button[type=submit]');await page.waitForTimeout(200);
ok(await page.locator('.task',{hasText:'Test task EDITED'}).count()===1,'task edited');
// complete -> progress
const p0=await page.textContent('.kpi .v');
row=page.locator('.task',{hasText:'Test task EDITED'});
await row.locator('select').selectOption('done');await page.waitForTimeout(200);
const p1=await page.textContent('.kpi .v');ok(p0!==p1,'completion % changed '+p0+' → '+p1);
// actual time
row=page.locator('.task',{hasText:'Test task EDITED'});
await row.locator('input[data-c=tact]').fill('45');await row.locator('input[data-c=tact]').press('Tab');await page.waitForTimeout(200);
ok((await page.textContent('main')).includes('Thực tế 0,8 h'),'actual time summed');
// review status
const others=page.locator('.task select');await others.first().selectOption('review');await page.waitForTimeout(100);
// reschedule
row=page.locator('.task',{hasText:'Test task EDITED'});await row.locator('[data-a=tomorrow]').click();await page.waitForTimeout(200);
ok(await page.locator('.task',{hasText:'Test task EDITED'}).count()===0,'rescheduled away from today');
await page.click('[data-a=day][data-n="1"]');await page.waitForTimeout(100);
ok(await page.locator('.task',{hasText:'Test task EDITED'}).count()===1,'appears next day');
// delete
await page.locator('.task',{hasText:'Test task EDITED'}).locator('[data-a=editTask]').click();
await page.click('[data-a=delTask]');ok(await page.isVisible('#ov'),'delete needs confirm');await page.click('[data-a=delTask]');await page.waitForTimeout(900);
ok(await page.locator('.task',{hasText:'Test task EDITED'}).count()===0,'task deleted');
st=await page.evaluate(()=>window.__store);ok(!JSON.stringify(st).includes('EDITED'),'deletion persisted');
// list filter
await page.click('[data-a=pm][data-v=list]');await page.fill('#fq','sigmoid');await page.waitForTimeout(150);
ok(await page.locator('.task').count()===1,'search filter works ('+await page.locator('.task').count()+')');
ok(await page.evaluate(()=>document.activeElement.id)==='fq','search keeps focus');
await page.click('[data-a=fclear]');await page.selectOption('#fst','review');await page.waitForTimeout(100);
ok(await page.locator('.task').count()===1,'status filter');
// skills
await page.click('[data-a=go][data-v=skills]');
await page.locator('tr',{hasText:'Linear Algebra'}).locator('[data-a=skill]').click();
await page.fill('#f_score','15');await page.click('#mf button[type=submit]');await page.waitForTimeout(100);
ok(await page.isVisible('#ov'),'evidence required (modal stays open)');
await page.fill('#f_ev','Làm 12 bài vector, đúng 10/12 (file vector_ex.py)');await page.click('#mf button[type=submit]');await page.waitForTimeout(900);
st=await page.evaluate(()=>window.__store);const la=st.skills.items.find(s=>s.id==='la');
ok(la.score===15&&la.hist.length===2,'skill score updated with evidence: '+la.score);
const py0=st.skills.items.find(s=>s.id==='py').score;
// complete a prog task, verify skills unchanged
await page.click('[data-a=go][data-v=plan]');await page.click('[data-a=pm][data-v=day]');await page.click('[data-a=day][data-n="0"]');
await page.locator('.cat',{hasText:'Lập trình'}).locator('select').first().selectOption('done');await page.waitForTimeout(900);
st=await page.evaluate(()=>window.__store);ok(st.skills.items.find(s=>s.id==='py').score===py0,'skill not auto-increased after task completion');
// dashboard
await page.click('[data-a=go][data-v=dash]');await page.waitForTimeout(200);
console.log('DASH KPIs:',(await page.locator('.kpi').allTextContents()).join(' | '));
// week
await page.click('[data-a=go][data-v=week]');await page.evaluate(()=>document.querySelectorAll('details.sec').forEach(d=>d.open=true));await page.waitForTimeout(50);await page.fill('#w_mastered','chain rule');await page.locator('#w_mastered').press('Tab');
await page.click('[data-a=genWeek]');await page.waitForTimeout(200);
const ach=await page.inputValue('#w_ach');ok(ach.includes('Hoàn thành')&&ach.includes('chain rule'),'weekly draft generated');
await page.click('[data-a=genWeek]');ok((await page.textContent('[data-a=genWeek]')).includes('ghi đè'),'overwrite needs confirm');
// research paper
await page.click('[data-a=go][data-v=research]');await page.click('[data-a=ritem]:not([data-id])');
await page.fill('#f_title','Overcoming catastrophic forgetting in neural networks');await page.fill('#f_year','2017');await page.fill('#f_doi','10.1073/pnas.1611835114');await page.fill('#f_limitations','test limit');
await page.click('#mf button[type=submit]');await page.waitForTimeout(200);
ok((await page.textContent('main')).includes('catastrophic'),'paper added');
ok(await page.locator('a[href="https://doi.org/10.1073/pnas.1611835114"]').count()===1,'DOI link');
await page.click('[data-a=rg][data-v=exp]');await page.click('[data-a=rs][data-v=baselines]');await page.click('[data-a=ritem]:not([data-id])');await page.fill('#f_title','EWC');await page.fill('#f_reported','0.9');await page.fill('#f_reproduced','0.85');await page.click('#mf button[type=submit]');await page.waitForTimeout(200);
ok((await page.textContent('main')).includes('-0.05'),'baseline delta');
// milestones
await page.click('[data-a=go][data-v=miles]');await page.locator('.ms').first().locator('[data-a=x]').click();await page.locator('.ms').first().locator('[data-a=mile]').click();await page.fill('#f_prog','40');await page.click('#mf button[type=submit]');await page.waitForTimeout(200);
ok((await page.locator('.ms').first().textContent()).includes('40%'),'milestone progress edited');
await page.screenshot({path:'miles.png',fullPage:false});
// export
await page.click('[data-a=go][data-v=data]');await page.waitForTimeout(100);
await page.click('[data-a=dl]');await page.waitForTimeout(200);
const dl=await page.evaluate(()=>window.__dl);ok(dl.length===1&&JSON.parse(dl[0].data).data.tasks.length>=29,'download export');
await page.click('[data-a=showJ]');const json=await page.textContent('#jout');
await page.waitForTimeout(900);
// reset
await page.evaluate(()=>document.querySelectorAll('details.sec').forEach(d=>d.open=true));await page.waitForTimeout(50);await page.click('[data-a=reset]');await page.click('[data-a=reset]');await page.waitForTimeout(900);
st=await page.evaluate(()=>window.__store);ok(st['m-2026-12'].tasks.length===0&&st.settings.init===false,'reset cleared db');
// import
await page.fill('#impt',json);await page.click('[data-a=impCheck]');ok((await page.textContent('main')).includes('Hợp lệ'),'import validated');
await page.click('[data-a=impDo]');await page.click('[data-a=impDo]');await page.waitForTimeout(900);
st=await page.evaluate(()=>window.__store);ok(JSON.stringify(st).includes('catastrophic')&&st.skills.items.find(s=>s.id==='la').score===15,'import restored data');
await page.fill('#impt','{bad');await page.click('[data-a=impCheck]');ok((await page.textContent('main')).includes('JSON không hợp lệ'),'bad import rejected');
// reload persistence
const saved=await page.evaluate(()=>window.__store);
const p2=await ctx.newPage();p2.on('pageerror',e=>errs.push(e.message));await p2.addInitScript(MOCK(saved));await p2.goto(url+'#skills');await p2.waitForTimeout(500);
ok((await p2.textContent('main')).includes('Linear Algebra')&&!(await p2.isVisible('#onb')),'reload shows stored data');
await p2.setViewportSize({width:390,height:844});await p2.goto(url+'#plan');await p2.waitForTimeout(500);
await p2.screenshot({path:'mobile.png',fullPage:false});
const sw=await p2.evaluate(()=>document.documentElement.scrollWidth);ok(sw<=390,'no horizontal overflow on mobile ('+sw+')');
// no-db fallback
const p3=await ctx.newPage();p3.on('pageerror',e=>errs.push(e.message));await p3.goto(url);await p3.waitForTimeout(500);
console.log('fallback stat:',await p3.textContent('#stat'));
console.log('ERRORS:',errs);
await br.close();})();
