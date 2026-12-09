const {chromium}=require('playwright');
(async()=>{
const br=await chromium.launch();
const url='file://'+require('path').resolve(__dirname,'../index.html');
let gist=null,seq=0,calls=[];const TOKEN='tok_good';
const stamp=()=>new Date(Date.UTC(2026,11,9,5,0,seq++)).toISOString();
async function route(ctx){await ctx.route('https://api.github.com/**',async r=>{const req=r.request(),u=new URL(req.url()),m=req.method();calls.push(m+' '+u.pathname);
 if(req.headers()['authorization']!=='Bearer '+TOKEN)return r.fulfill({status:401,body:'{}'});
 const J=o=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(o),headers:{'access-control-allow-origin':'*'}});
 if(u.pathname==='/gists'&&m==='GET')return J(gist?[{id:gist.id,files:{'ai-research-lms.json':{}}}]:[]);
 if(u.pathname==='/gists'&&m==='POST'){const b=JSON.parse(req.postData());gist={id:'g123',files:b.files,updated_at:stamp(),public:b.public};return J(gist)}
 if(u.pathname==='/gists/g123'&&gist){if(m==='PATCH'){const b=JSON.parse(req.postData());gist.files=b.files;gist.updated_at=stamp()}return J(gist)}
 return r.fulfill({status:404,body:'{}'})})}
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);const errs=[];
// device A
const A=await br.newContext();await route(A);const a=await A.newPage();a.on('pageerror',e=>errs.push(e.message));
await a.goto(url);await a.waitForTimeout(300);
await a.click('#onb button[type=submit]');await a.waitForTimeout(200);
await a.click('[data-a=go][data-v=data]');await a.evaluate(()=>document.querySelectorAll('details.sec').forEach(d=>d.open=true));await a.waitForTimeout(50);
await a.fill('#g_tok','bad');await a.click('#gistf button[type=submit]');await a.waitForTimeout(400);
ok((await a.textContent('main')).includes('Token không hợp lệ'),'bad token error');
await a.fill('#g_tok',TOKEN);await a.click('#gistf button[type=submit]');await a.waitForTimeout(600);
ok(gist&&gist.public===false&&JSON.parse(gist.files['ai-research-lms.json'].content).data.tasks.length===29,'secret gist created with data');
ok((await a.textContent('#stat')).includes('Đã đồng bộ Gist'),'sidebar shows synced');
// edit -> auto push
await a.click('[data-a=go][data-v=plan]');await a.locator('.task select').first().selectOption('done');
ok((await a.textContent('#stat')).includes('Chờ'),'pending status after edit');
await a.waitForTimeout(3500);
ok(JSON.parse(gist.files['ai-research-lms.json'].content).data.tasks.some(t=>t.status==='done'),'auto push after edit');
// device B: fresh, connect finds existing gist
const B=await br.newContext();await route(B);const b=await B.newPage();b.on('pageerror',e=>errs.push(e.message));
await b.goto(url+'#data');await b.waitForTimeout(300);
await b.fill('#g_tok',TOKEN);await b.click('#gistf button[type=submit]');await b.waitForTimeout(700);
await b.click('[data-a=go][data-v=dash]');
ok((await b.textContent('main')).includes('Hôm nay')&&(await b.textContent('.kpi:nth-child(1) .v'))==='20%','device B pulled data from gist');
// B edits -> pushes; A reloads (not dirty) -> gets B data
await b.click('[data-a=go][data-v=plan]');await b.locator('.task select').nth(1).selectOption('done');await b.waitForTimeout(3500);
await a.reload();await a.waitForTimeout(800);await a.click('[data-a=go][data-v=dash]');
ok((await a.textContent('.kpi:nth-child(1) .v'))==='40%','A reload pulls B changes');
// conflict: A edits (pending), B edits & pushes first
await b.locator('.task select').nth(3).selectOption('done');await b.waitForTimeout(3500);
await a.click('[data-a=go][data-v=plan]');await a.locator('.task select').nth(2).selectOption('review');
await a.waitForTimeout(3500);
ok((await a.textContent('#stat')).includes('Xung đột'),'conflict detected on A');
await a.click('[data-a=go][data-v=data]');await a.evaluate(()=>document.querySelectorAll('details.sec').forEach(d=>d.open=true));await a.waitForTimeout(50);await a.click('[data-a=gRemote]');await a.click('[data-a=gRemote]');await a.waitForTimeout(300);
await a.click('[data-a=go][data-v=dash]');
ok((await a.textContent('.kpi:nth-child(1) .v'))==='60%'&&!(await a.textContent('#stat')).includes('Xung'),'resolved with remote');
// local wins path
await b.reload();await b.waitForTimeout(600);await b.click('[data-a=go][data-v=plan]');await b.locator('.task select').nth(0).selectOption('todo');await b.waitForTimeout(3500);
await a.click('[data-a=go][data-v=plan]');await a.locator('.task select').nth(4).selectOption('done');
await a.waitForTimeout(3500);await a.click('[data-a=go][data-v=data]');await a.evaluate(()=>document.querySelectorAll('details.sec').forEach(d=>d.open=true));await a.waitForTimeout(50);await a.click('[data-a=gLocal]');await a.click('[data-a=gLocal]');await a.waitForTimeout(600);
const d=JSON.parse(gist.files['ai-research-lms.json'].content).data;ok(d.tasks.filter(t=>t.date===d.settings.startDate)[4].status==='done','resolved with local (gist overwritten)');
// disconnect
await a.click('[data-a=gOff]');await a.click('[data-a=gOff]');await a.waitForTimeout(200);
ok(await a.evaluate(()=>localStorage.getItem('airlms-gist'))===null&&(await a.isVisible('#g_tok')),'disconnect removes token');
console.log('calls',calls.length,'ERRORS',errs);await br.close()})();
