// 生成最终预览图（桌面端 1440×1000）
import { openWorld, go, scrollToSel, rect, mouseDrag, mouseClick } from './helpers.mjs';
import fs from 'node:fs'; import path from 'node:path';
const out = path.resolve('exports/preview'); fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
const shot = async (cdp, name) => { await cdp.sleep(280); await cdp.screenshot(path.join(out, name + '.png')); };

// 入场券
{
  const { cdp, edge } = await openWorld({ profile: false, port: 9224 });
  await cdp.sleep(800); await shot(cdp, '00-threshold');
  cdp.close(); edge.proc.kill();
}
const { cdp, edge, errors } = await openWorld({ name: '星河', birth: '1998-12-17', dedicatedBy: '爱你的人' });
await cdp.sleep(3300);
await shot(cdp, '01-home');
await scrollToSel(cdp, '#prologue', 86, 700); await shot(cdp, '01b-home-prologue');
await scrollToSel(cdp, '#world', 86, 700); await shot(cdp, '02-home-world');
await scrollToSel(cdp, '#stars', 86, 700); await shot(cdp, '03-ten-nights');
await scrollToSel(cdp, '#free', 126, 700); await shot(cdp, '04-free-fields');

// 星穹志（初探，灯楼未亮）
await go(cdp, '#/codex', 1200); await shot(cdp, '05-codex-top');
await scrollToSel(cdp, '.codex-atlas', 100, 650); await shot(cdp, '06-codex-map-locked');
await go(cdp, '#/home', 800);

// 第一夜
await go(cdp, '#/night/1', 1200); await shot(cdp, '07-night1-hero');
await scrollToSel(cdp, '.arrival-strip', 86, 500); await shot(cdp, '08-night1-arrival');
await scrollToSel(cdp, '.reading-block', 86, 500); await shot(cdp, '09-night1-reading');
await cdp.evaluate(`(() => { const p = document.querySelector('.reading-text p'); const r = document.createRange(); r.setStart(p.firstChild, 0); r.setEnd(p.firstChild, 34); const s = window.getSelection(); s.removeAllRanges(); s.addRange(r); document.dispatchEvent(new Event('selectionchange')); })()`);
await cdp.sleep(600); await shot(cdp, '09b-keep-pill');
await cdp.evaluate('document.getElementById("keepPill").click()'); await cdp.sleep(500);
await scrollToSel(cdp, '.guide-note', 130, 600); await shot(cdp, '10-night1-guide');
await scrollToSel(cdp, '#practiceMount .light-stage', 86, 500);
await cdp.evaluate('document.getElementById("lightAuto").click()'); await cdp.sleep(4700); await shot(cdp, '11-first-light');
await cdp.sleep(7500);
await scrollToSel(cdp, '#night-ritual', 105, 600);
await shot(cdp, 'rite-01-collect-initial');
await cdp.evaluate('document.querySelectorAll("#night-ritual .rite-mote").forEach(m => m.click())'); await cdp.sleep(600);
await shot(cdp, 'rite-01-collect-done');
await cdp.evaluate('document.getElementById("finishBtn").click()'); await cdp.sleep(750); await shot(cdp, '12-completion-modal');
await cdp.evaluate('document.querySelector("[data-modal-close]").click()'); await cdp.sleep(300);

// 首页：带着第一夜的回声回来
await go(cdp, '#/home', 1100); await cdp.sleep(700); await shot(cdp, '12b-home-progress');
await scrollToSel(cdp, '#stars', 86, 650); await shot(cdp, '12c-home-river-echo');
await cdp.evaluate('document.getElementById("starCount").click()'); await cdp.sleep(480); await shot(cdp, '12d-lamp-river');
await cdp.evaluate('window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))'); await cdp.sleep(300);

// 第二夜：昨夜来笺
await go(cdp, '#/night/2', 1200);
await cdp.evaluate('document.querySelector(".night-ferry-previous").open = true'); await cdp.sleep(300);
await scrollToSel(cdp, '.night-ferry-previous', 96, 500); await shot(cdp, '13-night2-ferry-letter');
await scrollToSel(cdp, '#night-ritual', 105, 600);
let rHold = await rect(cdp, '#riteHold');
await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: rHold.cx, y: rHold.cy, button: 'none', buttons: 0 });
await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: rHold.cx, y: rHold.cy, button: 'left', buttons: 1, clickCount: 1 });
await cdp.sleep(1400); await shot(cdp, 'rite-02-hold-mid');
await cdp.sleep(1900);
await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: rHold.cx, y: rHold.cy, button: 'left', buttons: 0, clickCount: 1 });
await cdp.sleep(500); await shot(cdp, 'rite-02-hold-done');

// 第五夜：七扇门与花园
await go(cdp, '#/night/5', 1100);
for (let d = 0; d < 7; d++) {
  await cdp.evaluate(`document.querySelectorAll('.door-card')[${d}].click()`); await cdp.sleep(160);
  await cdp.evaluate(`document.querySelectorAll('.door-choice')[${(d * 2 + 1) % 3}].click()`); await cdp.sleep(220);
  if (d === 0) { await shot(cdp, '14-door-guide'); }
  await cdp.evaluate('document.querySelector(".door-actions .btn--gold").click()'); await cdp.sleep(180);
}
await cdp.sleep(900); await scrollToSel(cdp, '.garden-wrap', 120, 1200); await cdp.evaluate('window.scrollBy(0, -150)'); await cdp.sleep(350); await shot(cdp, '15-garden');
await scrollToSel(cdp, '#night-ritual', 105, 600);
await shot(cdp, 'rite-05-trace-initial');
await cdp.evaluate('document.querySelectorAll(".rite-trace-node").forEach(n => n.click())'); await cdp.sleep(700);
await shot(cdp, 'rite-05-trace-done');

// 第六夜：静海听息
await go(cdp, '#/night/6', 1100); await scrollToSel(cdp, '#practiceMount .sea-stage', 86, 600);
await cdp.evaluate('document.getElementById("seaStart").click()'); await cdp.sleep(1900); await shot(cdp, '16-silent-sea');
await cdp.evaluate('document.getElementById("seaStop").click()'); await cdp.sleep(250);
await scrollToSel(cdp, '#night-ritual', 105, 600);
let rBreath = await rect(cdp, '#riteBreathBtn');
async function pressAt(r) { await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: r.cx, y: r.cy, button: 'none', buttons: 0 }); await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: r.cx, y: r.cy, button: 'left', buttons: 1, clickCount: 1 }); }
async function releaseAt(r) { await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: r.cx, y: r.cy, button: 'left', buttons: 0, clickCount: 1 }); }
await pressAt(rBreath); await cdp.sleep(900); await shot(cdp, 'rite-06-breathe');
await cdp.sleep(600); await releaseAt(rBreath); await cdp.sleep(1900);
for (let k = 0; k < 2; k++) { await pressAt(rBreath); await cdp.sleep(1850); await releaseAt(rBreath); await cdp.sleep(1950); }
await shot(cdp, 'rite-06-breathe-done');

// 第七夜：梦境炼金炉
await go(cdp, '#/night/7', 1100); await scrollToSel(cdp, '#practiceMount .exp', 86, 500);
await cdp.evaluate(`['whale','moon','mirror'].forEach(id => document.querySelector('.ingredient[data-id="'+id+'"]').click()); document.getElementById('dreamForge').click();`); await cdp.sleep(900); await shot(cdp, '17-dream-forge');
await scrollToSel(cdp, '#practiceEcho', 140, 500); await shot(cdp, '17b-dream-echo');
await scrollToSel(cdp, '#night-ritual', 105, 600);
await cdp.evaluate('document.querySelectorAll(".rite-trace-node").forEach(n => n.click())'); await cdp.sleep(700);
await shot(cdp, 'rite-07-trace-done');

// 第九夜：落花庭
await go(cdp, '#/night/9', 1100); await scrollToSel(cdp, '#petalStage', 86, 600);
let r = await rect(cdp, '#petalInk');
const pts = [[0.5, 0.14], [0.64, 0.28], [0.7, 0.45], [0.63, 0.62], [0.5, 0.69], [0.37, 0.62], [0.3, 0.45], [0.36, 0.28], [0.5, 0.14], [0.5, 0.5], [0.62, 0.38], [0.5, 0.26], [0.38, 0.38], [0.5, 0.5]];
for (let i = 1; i < pts.length; i++) await mouseDrag(cdp, { x: r.x + r.w * pts[i-1][0], y: r.y + r.h * pts[i-1][1] }, { x: r.x + r.w * pts[i][0], y: r.y + r.h * pts[i][1] }, 14, 13);
await cdp.sleep(350); await shot(cdp, '18-petal-garden');
await scrollToSel(cdp, '#night-ritual', 105, 600);
let rFlower = await rect(cdp, '#riteHold');
await pressAt(rFlower); await cdp.sleep(2650); await shot(cdp, 'rite-09-bloom-full');
await releaseAt(rFlower); await shot(cdp, 'rite-09-bloom-falling'); await cdp.sleep(1000);

// 第十夜：加冕、祝歌、星命书
// 先把第二至第九夜礼成，好让加冕证书与礼成卡片呈现十枚星火全亮的模样
for (const i of [2, 3, 4, 5, 6, 7, 8, 9]) {
  await go(cdp, '#/night/' + i, 850);
  if (i === 3) {
    await scrollToSel(cdp, '#night-ritual', 105, 500); await shot(cdp, 'rite-03-wipe-initial');
    await cdp.evaluate('(() => { const p = document.getElementById("riteWipePad"); p.focus(); for (let k = 0; k < 3; k++) p.dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true })); })()');
    await cdp.sleep(700); await shot(cdp, 'rite-03-wipe-done');
  }
  if (i === 4) {
    await scrollToSel(cdp, '#night-ritual', 105, 500);
    let rAmber = await rect(cdp, '#riteHold'); await pressAt(rAmber); await cdp.sleep(2850); await releaseAt(rAmber); await cdp.sleep(500);
    await shot(cdp, 'rite-04-hold-done');
  }
  if (i === 8) {
    await scrollToSel(cdp, '#night-ritual', 105, 500);
    for (let k = 0; k < 3; k++) { const rr = await rect(cdp, '#riteSendBtn'); await mouseClick(cdp, rr.cx, rr.cy); await cdp.sleep(830); }
    await cdp.sleep(450); await shot(cdp, 'rite-08-send-done');
  }
  await cdp.evaluate('document.getElementById("finishBtn").click()'); await cdp.sleep(500);
  await cdp.evaluate('document.querySelector("[data-modal-close]").click()'); await cdp.sleep(220);
}
await go(cdp, '#/night/10', 1400);
await scrollToSel(cdp, '#crownBtn', 360, 500);
await cdp.evaluate(`(() => { const b=document.getElementById('crownBtn'); b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:1,pointerType:'mouse'})); })()`);
await cdp.sleep(3100);
await cdp.evaluate(`(() => { const b=document.getElementById('crownBtn'); b.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:1,pointerType:'mouse'})); })()`);
await cdp.sleep(850); await shot(cdp, '19-crowned');
await scrollToSel(cdp, '#songBtn', 130, 500);
await cdp.evaluate('document.getElementById("songBtn").click()'); await cdp.sleep(5400); await shot(cdp, '20-ode');
await cdp.evaluate('document.getElementById("songBtn").click()'); await cdp.sleep(300);
await cdp.evaluate(`(() => { const e=document.getElementById('wishInput'); e.value='愿我此后的每一步，都更靠近自己。'; e.dispatchEvent(new Event('input',{bubbles:true})); document.getElementById('wishAdd').click(); const f=document.getElementById('futureLetter'); f.value='亲爱的明年的我：今晚我决定，不再把自己活成别人的答案。'; f.dispatchEvent(new Event('input',{bubbles:true})); document.getElementById('futureSeal').click(); })()`); await cdp.sleep(3300);
await scrollToSel(cdp, '#night-ritual', 105, 600);
await shot(cdp, 'rite-10-collect-initial');
await cdp.evaluate('document.querySelectorAll("#night-ritual .rite-mote").forEach(m => m.click())'); await cdp.sleep(650);
await shot(cdp, 'rite-10-crown-done');
await cdp.evaluate('document.getElementById("finishBtn").click()'); await cdp.sleep(800); await shot(cdp, '22-finale-modal');
await cdp.evaluate('document.querySelector("[data-modal-close]").click()'); await cdp.sleep(300);
await scrollToSel(cdp, '.finale-cert', 150, 650); await shot(cdp, '21-certificate');

await cdp.sleep(2600);
await go(cdp, '#/codex', 1200); await shot(cdp, '23-codex-all-lit');
await scrollToSel(cdp, '.codex-atlas', 100, 650); await shot(cdp, '24-codex-map-full');
await scrollToSel(cdp, '.codex-afterword', 130, 650); await shot(cdp, '25-codex-afterword');
await scrollToSel(cdp, '.codex-cast-grid', 100, 500); await shot(cdp, '26-codex-cast');
await go(cdp, '#/home', 1200); await cdp.sleep(700); await shot(cdp, '26b-home-complete');
await scrollToSel(cdp, '#stars', 86, 650); await shot(cdp, '26c-home-river-full');

// 自由星域
await go(cdp, '#/free/oracle', 1100); await cdp.evaluate('document.getElementById("oracleDrawBtn").click()'); await cdp.sleep(550); await scrollToSel(cdp, '.exp-oracle', 86, 450); await shot(cdp, '27-oracle');
await cdp.evaluate('document.querySelector(".oracle-tabs button[data-mode=weave]").click()'); await cdp.sleep(650); await shot(cdp, '28-oracle-weave');
await go(cdp, '#/free/radio', 1100); await scrollToSel(cdp, '.radio-shell', 86, 600); await shot(cdp, '29-radio');
await go(cdp, '#/free/canvas', 1100); await scrollToSel(cdp, '#starStage', 86, 550);
r = await rect(cdp, '#starCanvas');
for (const p of [[0.25,0.36],[0.41,0.25],[0.55,0.42],[0.72,0.3],[0.66,0.6],[0.45,0.69],[0.32,0.58]]) { await cdp.send('Input.dispatchMouseEvent', {type:'mousePressed', x:r.x+r.w*p[0], y:r.y+r.h*p[1], button:'left', buttons:1, clickCount:1}); await cdp.send('Input.dispatchMouseEvent', {type:'mouseReleased', x:r.x+r.w*p[0], y:r.y+r.h*p[1], button:'left', buttons:0, clickCount:1}); await cdp.sleep(170); }
await shot(cdp, '30-free-canvas');
await go(cdp, '#/journal', 1100); await cdp.sleep(500); await shot(cdp, '31-journal');
await scrollToSel(cdp, '.journal-keepsakes', 130, 550); await shot(cdp, '31b-kept-quotes');
await scrollToSel(cdp, '.journal-backup', 160, 550); await shot(cdp, '32-journal-backup');
console.log('errors:', errors.length ? errors : 'none');
cdp.close(); edge.proc.kill(); process.exit(errors.length ? 1 : 0);
