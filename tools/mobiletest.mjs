// 移动端视觉巡检 + 横向溢出检查
import { openWorld, go, scrollToSel, check, rect } from './helpers.mjs';
import fs from 'node:fs'; import path from 'node:path';
const out = path.resolve('exports/mobile'); fs.mkdirSync(out, { recursive: true });
const { cdp, edge, errors } = await openWorld({ width: 390, height: 844, mobile: true, dpr: 2, name: '星河', birth: '1998-12-17' });
const shot = async (n) => cdp.screenshot(path.join(out, n + '.png'));
async function pressAt(r) { await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: r.cx, y: r.cy, button: 'none', buttons: 0 }); await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: r.cx, y: r.cy, button: 'left', buttons: 1, clickCount: 1 }); }
async function releaseAt(r) { await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: r.cx, y: r.cy, button: 'left', buttons: 0, clickCount: 1 }); }
const overflow = async () => await cdp.evaluate('Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - window.innerWidth');
check('移动端 · 封面无横向溢出', (await overflow()) <= 2, await overflow());
await shot('00-home-top');
check('移动端 · 首页灯河与低语可见', await cdp.evaluate('document.querySelectorAll("#homeLampRiver .river-node").length === 10 && !!document.querySelector(".hero-whisper")'));
await cdp.evaluate('document.getElementById("starCount").click()'); await cdp.sleep(450);
check('移动端 · 灯河浮层无横向溢出且面板在屏内', (await overflow()) <= 2 && await cdp.evaluate('(() => { const r = document.querySelector(".lamp-river-panel").getBoundingClientRect(); return r.left >= 0 && r.right <= window.innerWidth && r.top >= 0; })()'));
await shot('00a-lamp-river');
await cdp.evaluate('document.querySelector(".lamp-river-panel [data-river-close].icon-btn").click()'); await cdp.sleep(350);
await scrollToSel(cdp, '#prologue', 70, 700); await shot('00a-home-prologue');
check('移动端 · 序章无横向溢出', (await overflow()) <= 2, await overflow());
await scrollToSel(cdp, '#world', 70, 700); await shot('00b-home-world');
check('移动端 · 世界缘起无横向溢出', (await overflow()) <= 2, await overflow());
await scrollToSel(cdp, '#stars', 70, 900); await shot('01-home-stars');
check('移动端 · 星图无横向溢出', (await overflow()) <= 2, await overflow());
await go(cdp, '#/codex', 1000);
check('移动端 · 星穹志首页无横向溢出', (await overflow()) <= 2, await overflow()); await shot('codex-top');
await scrollToSel(cdp, '.codex-atlas', 70, 650);
check('移动端 · 星穹志城图无横向溢出', (await overflow()) <= 2, await overflow()); await shot('codex-map');
await cdp.evaluate('document.querySelectorAll(".codex-node")[6].click()'); await cdp.sleep(450);
check('移动端 · 星穹志灯楼详情无横向溢出', (await overflow()) <= 2, await overflow()); await shot('codex-tower');
await scrollToSel(cdp, '.codex-glossary', 70, 650);
check('移动端 · 星穹志词典无横向溢出', (await overflow()) <= 2, await overflow()); await shot('codex-glossary');
for (const i of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) {
  await go(cdp, '#/night/' + i, 950);
  const ov1 = await overflow();
  await scrollToSel(cdp, '#practiceMount', 70, 750);
  const ov2 = await overflow();
  check('移动端 · 第' + i + '夜无横向溢出', ov1 <= 2 && ov2 <= 2, ov1 + '/' + ov2);
  await shot('night-' + String(i).padStart(2, '0') + '-practice');
  if (i === 1) {
    await scrollToSel(cdp, '.arrival-strip', 70, 500);
    check('移动端 · 入楼场景无横向溢出', (await overflow()) <= 2, await overflow()); await shot('night-01-arrival');
    await cdp.evaluate('document.getElementById("focusToggle").click()'); await cdp.sleep(450);
    check('移动端 · 沉浸阅读无横向溢出', (await overflow()) <= 2, await overflow()); await shot('night-01-focus');
    await cdp.evaluate('document.getElementById("focusExit").click()'); await cdp.sleep(300);
    await cdp.evaluate('window.scrollTo(0, 0)'); await cdp.sleep(250);
    await scrollToSel(cdp, '.reading-block', 100, 500);
    await cdp.evaluate(`(() => { const p = document.querySelector('.reading-text p'); const r = document.createRange(); r.setStart(p.firstChild, 0); r.setEnd(p.firstChild, 20); const s = window.getSelection(); s.removeAllRanges(); s.addRange(r); document.dispatchEvent(new Event('selectionchange')); })()`);
    await cdp.sleep(520);
    check('移动端 · 划选浮钮在屏内且无横向溢出', await cdp.evaluate('!!document.getElementById("keepPill") && !document.getElementById("keepPill").hidden && (() => { const r = document.getElementById("keepPill").getBoundingClientRect(); return r.left >= 0 && r.right <= window.innerWidth && r.top >= 0 && r.bottom <= window.innerHeight; })()') && (await overflow()) <= 2);
    await shot('night-01-keep-pill');
    await cdp.evaluate('document.getElementById("keepPill").click()'); await cdp.sleep(420);
    check('移动端 · 拾光收入并隐藏浮钮', (await cdp.evaluate('window.__NOCTURNE__.state.free.keptQuotes.length')) === 1);
    await scrollToSel(cdp, '#practiceMount', 70, 500);
    await scrollToSel(cdp, '#night-ritual', 80, 550);
    check('移动端 · 守灯拢光无横向溢出且乐器在屏内', (await overflow()) <= 2 && await cdp.evaluate('(() => { const r = document.querySelector(".rite-instrument").getBoundingClientRect(); const c = document.querySelector(".rite-card").getBoundingClientRect(); return r.left >= -1 && r.right <= window.innerWidth + 1 && c.right <= window.innerWidth + 1 && document.querySelectorAll(".rite-mote").length === 7; })()'));
    await shot('night-01-rite');
    await cdp.evaluate('document.querySelectorAll("#night-ritual .rite-mote").forEach(m => m.click())'); await cdp.sleep(600);
    check('移动端 · 拢光礼成小笺与按钮在屏内、无溢出', (await overflow()) <= 2 && await cdp.evaluate('(() => { const o = document.getElementById("riteOutcome"); if (o.hidden) return false; const r = o.getBoundingClientRect(); return r.left >= 0 && r.right <= window.innerWidth && Array.from(o.querySelectorAll(".btn")).every(b => { const br = b.getBoundingClientRect(); return br.left >= 0 && br.right <= window.innerWidth; }); })()'));
    await shot('night-01-rite-done');
  }
  if (i === 10) { await scrollToSel(cdp, '#crownBtn', 360, 500); await shot('night-10-crown'); }
  if (i !== 1) {
    await scrollToSel(cdp, '#night-ritual', 80, 550);
    const rinfo = await cdp.evaluate(`(() => { const c = document.querySelector('.rite-card').getBoundingClientRect(); const ins = document.querySelector('.rite-instrument').getBoundingClientRect(); return { ok: c.left >= 0 && c.right <= window.innerWidth + 1 && ins.left >= 0 && ins.right <= window.innerWidth + 1 && ins.height >= 280, card: Math.round(c.right), inst: Math.round(ins.right), vw: window.innerWidth }; })()`);
    check('移动端 · 第' + i + '夜守灯（' + (await cdp.evaluate('document.querySelector(".rite-card").dataset.mode')) + '）无横向溢出且乐器在屏内', (await overflow()) <= 2 && rinfo.ok, rinfo);
    await shot('night-' + String(i).padStart(2, '0') + '-rite');
    if (i === 2) {
      await scrollToSel(cdp, '#riteHold', 320, 550);
      const rh = await rect(cdp, '#riteHold');
      await pressAt(rh); await cdp.sleep(3250); await releaseAt(rh); await cdp.sleep(1250);
      const ro = await cdp.evaluate(`(() => { const o = document.getElementById('riteOutcome').getBoundingClientRect(); return { visible: !document.getElementById('riteOutcome').hidden, top: Math.round(o.top), bottom: Math.round(o.bottom), vh: window.innerHeight, oil: window.__NOCTURNE__.state.relics['2'].rite && window.__NOCTURNE__.state.relics['2'].rite.done }; })()`);
      check('移动端 · 第 2 夜真实按住注水完成、礼成小笺自动入屏且无溢出', (await overflow()) <= 2 && ro.visible && ro.oil && ro.top >= 0 && ro.bottom <= ro.vh + 1, ro);
      await shot('night-02-rite-done');
    }
  }
}
await go(cdp, '#/journal', 950); check('移动端 · 手帐无横向溢出', (await overflow()) <= 2, await overflow()); await shot('journal');
check('移动端 · 手帐记入守灯灯油 2 滴', await cdp.evaluate('document.querySelector(".journal-stats").textContent.includes("灯油 2 滴")'));
for (const k of ['oracle', 'breath', 'radio', 'canvas']) {
  await go(cdp, '#/free/' + k, 950); const ov = await overflow();
  check('移动端 · 自由星域 ' + k + ' 无横向溢出', ov <= 2, ov);
  await shot('free-' + k);
}
await go(cdp, '#/home', 800);
await cdp.evaluate('document.getElementById("menuBtn").click()'); await cdp.sleep(450); await shot('drawer');
check('移动端 · 抽屉无横向溢出', (await overflow()) <= 2, await overflow());
console.log('errors', errors.length ? errors : 'none');
cdp.close(); edge.proc.kill(); process.exit(process.exitCode || 0);
