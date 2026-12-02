import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as sleep } from 'node:timers/promises';

const root = fileURLToPath(new URL('../', import.meta.url));
const out = join(root, 'artifacts');
const profile = await mkdtemp(join(root, '.chrome-test-'));
const chrome = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const browser = spawn(chrome, ['--headless', '--no-first-run', '--disable-background-networking', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
const files = {'/': ['index.html','text/html'], '/styles.css': ['styles.css','text/css'], '/app.js': ['app.js','text/javascript']};
const server = createServer(async (req,res) => {
  const entry = files[req.url];
  try {
    if (!entry) throw Error();
    const body = await readFile(join(root,'site',entry[0]));
    res.writeHead(200, {'Content-Type': `${entry[1]}; charset=utf-8`}).end(body);
  } catch { res.writeHead(404).end('Not found'); }
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url = `http://127.0.0.1:${server.address().port}/`;
let socket;
try {
  let port;
  for(let i=0;i<100 && !port;i++) {
    try { port=(await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0]; } catch { await sleep(100); }
  }
  assert.ok(port,'Chrome did not start');
  const targets=await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  socket=new WebSocket(targets.find(x=>x.type==='page').webSocketDebuggerUrl);
  await new Promise((ok,fail)=>{socket.onopen=ok;socket.onerror=fail;});
  let seq=0;
  const pending=new Map();
  const errors=[];
  socket.onmessage=({data})=>{
    const msg=JSON.parse(data);
    if(msg.method==='Runtime.exceptionThrown') errors.push(msg.params.exceptionDetails.exception?.description);
    const callback=pending.get(msg.id);
    if(callback){pending.delete(msg.id); callback(msg);}
  };
  const send=(method,params={})=>new Promise((resolve,reject)=>{
    const id=++seq; pending.set(id,m=>m.error?reject(Error(JSON.stringify(m.error))):resolve(m.result));
    socket.send(JSON.stringify({id,method,params}));
  });
  const ev=async expression=>{
    const v=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
    if(v.exceptionDetails) throw Error(v.exceptionDetails.exception?.description ?? v.exceptionDetails.text);
    return v.result.value;
  };
  const q=(s)=>`document.querySelector(${JSON.stringify(s)})`;
  const row=()=>ev(`Array.from(document.querySelectorAll('#channels tbody tr[data-channel]'), r=>[Number(r.dataset.channel),r.innerText])`);
  const center=async s=>ev(`(()=>{const r=${q(s)}.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);
  const cell=()=>ev(`${q('[data-player="bass"]')}.closest('[data-cell]').dataset.cell`);
  const drag=async touch=>{
    const start=await center('[data-player="bass"]');
    const end=await center('[data-cell="3"]');
    const mid={x:(start.x+end.x)/2,y:(start.y+end.y)/2};
    if(touch){
      for(const [type,touchPoints] of [['touchStart',[start]],['touchMove',[mid]],['touchMove',[end]],['touchEnd',[]]])
        await send('Input.dispatchTouchEvent',{type,touchPoints});
    } else {
      for(const [type,p,buttons] of [['mousePressed',start,1],['mouseMoved',mid,1],['mouseMoved',end,1],['mouseReleased',end,0]])
        await send('Input.dispatchMouseEvent',{type,...p,button:type==='mouseMoved'?'none':'left',buttons,clickCount:1});
    }
  };
  const add=async type=>ev(`${q('#signal-type')}.value=${JSON.stringify(type)};${q('#add-signal')}.click()`);
  const navigate=async ({reload=false}={})=>{
    const loaded=new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(Error('Page load timed out')),5000);
      socket.addEventListener('message',function listener({data}){if(JSON.parse(data).method==='Page.loadEventFired'){clearTimeout(timer);socket.removeEventListener('message',listener);resolve();}});
    });
    await send(reload?'Page.reload':'Page.navigate',reload?{}:{url}); await loaded;
  };
  const capture=async (name,fullPage=false)=>{
    await ev('document.fonts.ready.then(()=>true)');
    const {cssContentSize:{width,height}}=await send('Page.getLayoutMetrics');
    const options=fullPage?{captureBeyondViewport:true,clip:{x:0,y:0,width,height,scale:1}}:{};
    const {data}=await send('Page.captureScreenshot',{format:'png',...options});
    await writeFile(join(out,name),Buffer.from(data,'base64'));
  };
  const metrics=(width,height,mobile)=>send('Emulation.setDeviceMetricsOverride',{width,height,mobile,deviceScaleFactor:1});
  async function scenario(touch){
    const mode=touch?'Touch':'Desktop';
    await metrics(touch?390:1440,touch?920:1050,touch);
    await send('Emulation.setTouchEmulationEnabled',{enabled:touch});
    await navigate();
    assert.equal(await ev(`${q('#band')}?.value`),'Трио','opens with a working Trio instead of a blank page');
    assert.equal(await cell(),'5');
    const initial=await row();
    assert.deepEqual(initial.map(r=>r[0]),[1,2,3,4,5]);
    await ev(`window.pointerTrace=[]; for (const type of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture']) document.addEventListener(type,e=>window.pointerTrace.push([e.type,e.target.className?.baseVal ?? e.target.className,e.button,e.buttons,e.isPrimary,e.clientX,e.clientY,document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-cell]')?.dataset.cell]),true); true`);
    await drag(touch);
    assert.equal(await cell(),'3',`${mode}: bass crossed the stage — ${JSON.stringify(await ev('window.pointerTrace'))}`);
    assert.deepEqual(await row(),initial,`${mode}: moving did not reorder or renumber channels`);
    await add('vocal');
    const updated=await row();
    assert.equal(updated.length,initial.length+1);
    assert.match(updated.find(r=>r[0]===6)[1],/Вокал.*|микрофон/i);
    assert.match(updated.find(r=>r[0]===6)[1],/Миша/);
    await navigate({reload:true});
    assert.equal(await cell(),'3');
    assert.deepEqual(await row(),updated,`${mode}: reload keeps stage and connections`);
    assert.ok(await ev('document.documentElement.scrollWidth <= innerWidth'),`${mode}: no horizontal overflow`);
    await capture(touch?'soundcheck-mobile.png':'soundcheck-desktop.png',touch);
    if(touch){
      await metrics(320,800,true);
      assert.ok(await ev('document.documentElement.scrollWidth <= innerWidth'),'320px: no horizontal overflow');
      await metrics(390,920,true);
    }
    if(!touch){
      await ev('window.print=()=>window.printInvoked=true;document.querySelector("#print").click()');
      assert.equal(await ev('window.printInvoked'),true);
      const {data}=await send('Page.printToPDF',{preferCSSPageSize:true,printBackground:false,displayHeaderFooter:false});
      await writeFile(join(out,'soundcheck-trio.pdf'),Buffer.from(data,'base64'));
      const baseline=await ev('localStorage.getItem("soundcheck-v1")');
      const pageCounts=[];
      for(const size of [10,16]){
        await ev(`(()=>{const state=JSON.parse(${JSON.stringify(baseline)}); state.band='Ш'.repeat(42); const labels=(n)=>'Ш'.repeat(n); const templates=[...state.players,...Array.from({length:6},(_,i)=>({id:'extra-'+i}))]; state.players=Array.from({length:9},(_,cell)=>({...templates[cell],cell,name:labels(22),instrument:labels(24),signals:[]})); for(let n=0;n<${size};n++) state.players[n%9].signals.push({ch:n+1,kind:'vocal',label:labels(34)}); localStorage.setItem('soundcheck-v1',JSON.stringify(state));})()`);
        await navigate({reload:true});
        assert.equal((await row()).length,size);
        const max=await send('Page.printToPDF',{preferCSSPageSize:true,printBackground:false,displayHeaderFooter:false});
        pageCounts.push((Buffer.from(max.data,'base64').toString('latin1').match(/\/Type \/Page\b/g)||[]).length);
        if(pageCounts.at(-1)>1){
          await send('Emulation.setEmulatedMedia',{media:'print'});
          await metrics(680,1016,false);
          console.log(await ev(`Object.fromEntries(['.sheet','.sheet-header','#sheet-stage','.sheet-channels','#sheet-table','#sheet-table tbody tr'].map(s=>{const e=document.querySelector(s), b=e.getBoundingClientRect();return [s,[Math.round(b.top),Math.round(b.height),getComputedStyle(e).fontSize]]}))`));
          await metrics(1440,1050,false);
          await send('Emulation.setEmulatedMedia',{media:''});
        }
      }
      assert.deepEqual(pageCounts,[1,1],'10 and 16 channels, 9 musicians, all long labels fit');
      await ev(`localStorage.setItem('soundcheck-v1',${JSON.stringify(baseline)})`);
      await navigate({reload:true});
    }
    await ev(`${q('[data-player="bass"]')}.click();${q('#delete-player')}.click();${q('#confirm-delete')}.click()`);
    assert.deepEqual((await row()).map(r=>r[0]),[1,2,3,4]);
    assert.equal(await ev(`!!${q('[data-player="bass"]')}`),false);
    await ev(`${q('#add-player')}.click();${q('#person-name')}.value='Лена';${q('#person-name')}.dispatchEvent(new Event('input',{bubbles:true}));${q('#instrument')}.value='Клавиши';${q('#instrument')}.dispatchEvent(new Event('input',{bubbles:true}))`);
    assert.match(await ev('document.querySelector("#stage").innerText'),/Лена\s+Клавиши/);
    await ev('localStorage.clear()');
    console.log(`${mode}: drag, numbering, +1 vocal, reload, removal, add/edit passed`);
  }
  await mkdir(out,{recursive:true});
  await send('Page.enable'); await send('Runtime.enable');
  await scenario(false);
  await scenario(true);
  assert.deepEqual(errors,[]);
} finally {
  socket?.close();
  server.close();
  if(browser.exitCode===null){
    const done=new Promise(r=>browser.once('exit',r));
    browser.kill('SIGTERM'); await done;
  }
  await rm(profile,{recursive:true,force:true,maxRetries:4,retryDelay:200});
}
