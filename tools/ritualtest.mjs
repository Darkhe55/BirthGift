// 守灯添油 · 十种亲手仪式全量交互测试（真实鼠标按住、拖动、松开；键盘旁路另验）
import { openWorld, go, scrollToSel, mouseClick, check } from './helpers.mjs';
import fs from 'node:fs';
import path from 'node:path';

const shotDir = path.join(process.cwd(), 'exports', 'rite');
fs.mkdirSync(shotDir, { recursive: true });
const { cdp, edge, errors } = await openWorld({ name: '星河', birth: '1998-12-17', dedicatedBy: '爱你的人' });
await cdp.sleep(2200);
const shot = async (name) => { await cdp.screenshot(path.join(shotDir, name + '.png')); };
const st = (expr) => cdp.evaluate('(() => { const s = window.__NOCTURNE__.state; return (' + expr + '); })()');
const center = (sel) => cdp.evaluate(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, left: r.left, top: r.top, right: r.right, bottom: r.bottom, w: r.width, h: r.height }; })()`);
async function press(x, y) {
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: 'none', buttons: 0 });
  await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', buttons: 1, clickCount: 1 });
}
async function release(x, y) { await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', buttons: 0, clickCount: 1 }); }
async function dragLine(cdp2, x0, y0, x1, y1, steps = 18) {
  await cdp2.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x0, y: y0, button: 'none', buttons: 0 });
  await cdp2.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: x0, y: y0, button: 'left', buttons: 1, clickCount: 1 });
  for (let i = 1; i <= steps; i++) {
    const x = x0 + (x1 - x0) * i / steps, y = y0 + (y1 - y0) * i / steps;
    await cdp2.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: 'left', buttons: 1 });
    await cdp2.sleep(14);
  }
  await cdp2.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: x1, y: y1, button: 'left', buttons: 0, clickCount: 1 });
}
const riteState = () => cdp.evaluate(`(() => { const s = document.querySelector('#night-ritual'); const card = s && s.querySelector('.rite-card'); return { mode: card && card.dataset.mode, outcome: !!(s && s.querySelector('#riteOutcome') && !s.querySelector('#riteOutcome').hidden), status: s && s.querySelector('#riteStatus') ? s.querySelector('#riteStatus').textContent : '', count: s && s.querySelector('#riteCount') ? s.querySelector('#riteCount').textContent : '', done: !!(card && card.classList.contains('is-done')), p: card ? card.style.getPropertyValue('--rite-p') : '', replay: s && s.querySelector('#riteReplay') ? s.querySelector('#riteReplay').textContent : '' }; })()`);
async function enter(id, wait = 1250) { await go(cdp, '#/night/' + id, wait); await cdp.sleep(250); await scrollToSel(cdp, '#night-ritual', 105, 600); await cdp.sleep(350); }

check('旧静观计时已退场', await cdp.evaluate(`!document.getElementById('ritualClock') && !document.body.textContent.includes('静观计时')`));

/* ---------- 1 · 明曦楼：拢光（七粒光点） ---------- */
await enter(1);
let rs = await riteState();
check('守灯说明：不是十分钟静坐，做完为灯楼添一滴灯油', await cdp.evaluate(`(() => { const s = document.querySelector('#night-ritual'); return !s.querySelector('#ritualClock') && s.textContent.includes('守灯添油') && s.textContent.includes('不是十分钟的静坐') && s.textContent.includes('添一滴灯油') && s.textContent.includes('加冕证书'); })()`));
check('守灯 1 · 拢光初始：七粒光可触、三步入场', rs.mode === 'collect' && await cdp.evaluate('document.querySelectorAll("#night-ritual .rite-mote").length === 7 && document.querySelectorAll("#riteSteps li").length === 3 && document.querySelector("#riteSteps li.is-current") !== null'), rs);
await shot('01-collect-initial');
for (let i = 0; i < 7; i++) {
  const m = await center('.rite-mote[data-rite-mote="' + i + '"]');
  await mouseClick(cdp, m.x, m.y);
  await cdp.sleep(90);
  if (i === 2) { rs = await riteState(); check('守灯 1 · 拢光中段：粒子回灯、进度与步骤递进', !rs.outcome && rs.p.includes('42') && rs.count.includes('3 / 7') && await cdp.evaluate('document.querySelector(".rite-mote[data-rite-mote=\\"0\\"]").classList.contains("is-gathered") && document.querySelectorAll("#riteSteps li.is-done").length >= 1'), rs); }
}
await cdp.sleep(450);
rs = await riteState();
check('守灯 1 · 七粒归位：礼成小笺、灯油 +1 入状态', rs.outcome && rs.done && (await st(`s.relics['1'].rite && s.relics['1'].rite.done && s.relics['1'].rite.oil === 1`)) && rs.count === '已添灯油', rs);
await shot('01b-collect-done');

/* ---------- 2 · 漏刻楼：注水（按住） ---------- */
await enter(2);
rs = await riteState();
check('守灯 2 · 注水初始：按住式乐器', rs.mode === 'hold' && (await cdp.evaluate('!!document.getElementById("riteHold") && document.getElementById("riteOutcome").hidden')));
let p = await center('#riteHold');
await press(p.x, p.y); await cdp.sleep(1200); await shot('02-hold-mid');
rs = await riteState();
const pMid = parseFloat(rs.p || '0');
check('守灯 2 · 注水中段：水位与进度上升，尚未落定', !rs.outcome && pMid > 20 && pMid < 85 && rs.count.includes('已蓄'), rs);
await cdp.sleep(2150); await release(p.x, p.y); await cdp.sleep(450);
rs = await riteState();
check('守灯 2 · 水满落定：灯油 +1', rs.outcome && rs.done && (await st(`s.relics['2'].rite && s.relics['2'].rite.done`)), rs);
await shot('02b-hold-done');

/* ---------- 3 · 鉴心楼：拭镜（拂雾画布） ---------- */
await enter(3);
rs = await riteState();
check('守灯 3 · 拭镜初始：镜面蒙雾、有可操作提示', rs.mode === 'wipe' && (await cdp.evaluate('!!document.getElementById("riteWipePad") && document.querySelectorAll(".rite-wipe-pad canvas").length === 2')));
await shot('03-wipe-initial');
let pad = await center('#riteWipePad');
await dragLine(cdp, pad.left + pad.w * 0.15, pad.top + pad.h * 0.4, pad.right - pad.w * 0.15, pad.top + pad.h * 0.46, 30);
await cdp.sleep(350);
rs = await riteState();
if (!rs.outcome) {
  check('守灯 3 · 拭镜第一道：雾开一半、尚未见字', parseFloat(rs.p) > 40 && !rs.outcome, rs);
  await dragLine(cdp, pad.right - pad.w * 0.16, pad.top + pad.h * 0.64, pad.left + pad.w * 0.16, pad.top + pad.h * 0.58, 30);
  await cdp.sleep(500);
  rs = await riteState();
} else { check('守灯 3 · 拭镜第一道即见字', true, rs); }
check('守灯 3 · 雾散见字：灯油 +1', rs.outcome && rs.done && (await st(`s.relics['3'].rite && s.relics['3'].rite.done`)), rs);
await shot('03b-wipe-done');
// 重来 + 键盘空格轻拭三次；重守不重复计油
await cdp.evaluate('document.getElementById("riteReplay").click()'); await cdp.sleep(420);
await cdp.evaluate(`(() => { const p = document.getElementById('riteWipePad'); p.focus(); for (let k = 0; k < 3; k++) p.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true })); })()`);
await cdp.sleep(650);
rs = await riteState();
check('守灯 3 · 重来可用空格分三次拭开；重守不重复计油', rs.outcome && rs.done && (await st(`s.relics['3'].rite.oil === 1 && Object.keys(s.relics).filter(k => s.relics[k].rite && s.relics[k].rite.done).length === 3`)) && await cdp.evaluate('document.getElementById("riteOilBadge").textContent.includes("不会重复计数")'), rs);

/* ---------- 4 · 藏温阁：焙珀（可中途松手，再按住续温） ---------- */
await enter(4);
p = await center('#riteHold');
await press(p.x, p.y); await cdp.sleep(800); await release(p.x, p.y); await cdp.sleep(250);
rs = await riteState();
const pausedP = parseFloat(rs.p || '0');
check('守灯 4 · 中途松手：温度保留、礼成未触发', !rs.outcome && pausedP > 15 && pausedP < 65 && rs.status.includes('凉'), rs);
await press(p.x, p.y); await cdp.sleep(900); await shot('04-hold-resume');
await cdp.sleep(1500); await release(p.x, p.y); await cdp.sleep(450);
rs = await riteState();
check('守灯 4 · 续温至满：琥珀暖了、灯油 +1', rs.outcome && rs.done && (await st(`s.relics['4'].rite && s.relics['4'].rite.done`)), rs);

/* ---------- 5 · 岔路园：过桥（按住拖过四粒路星） ---------- */
await enter(5);
rs = await riteState();
check('守灯 5 · 过桥初始：四粒路星与光桥', rs.mode === 'trace' && (await cdp.evaluate('document.querySelectorAll(".rite-trace-node").length === 4 && document.getElementById("riteTraceGlow") !== null')));
await shot('05-trace-initial');
let nodes = [];
for (let i = 0; i < 4; i++) nodes.push(await center('.rite-trace-node[data-rite-node="' + i + '"]'));
await press(nodes[0].x, nodes[0].y);
await cdp.sleep(120);
for (let i = 1; i < 4; i++) {
  const a = nodes[i - 1], b = nodes[i];
  for (let k = 1; k <= 12; k++) {
    const x = a.x + (b.x - a.x) * k / 12, y = a.y + (b.y - a.y) * k / 12;
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: 'left', buttons: 1 });
    await cdp.sleep(16);
  }
  await cdp.sleep(150);
  if (i === 1) { rs = await riteState(); check('守灯 5 · 拖过两粒星：光桥亮起第一段', !rs.outcome && await cdp.evaluate('document.querySelectorAll(".rite-trace-node.is-lit").length >= 2'), rs); }
}
await release(nodes[3].x, nodes[3].y); await cdp.sleep(500);
rs = await riteState();
check('守灯 5 · 走到桥尾：一程走稳、灯油 +1', rs.outcome && rs.done && (await st(`s.relics['5'].rite && s.relics['5'].rite.done`)), rs);
await shot('05b-trace-done');

/* ---------- 6 · 听潮台：三息（按住吸、松开呼，三次） ---------- */
await enter(6);
rs = await riteState();
check('守灯 6 · 三息初始：潮心与三粒息点', rs.mode === 'breathe' && (await cdp.evaluate('document.querySelectorAll("#riteBreathCycles i").length === 3 && document.getElementById("riteBreathWord").textContent === "息"')));
let orb = await center('#riteBreathBtn');
await press(orb.x, orb.y); await cdp.sleep(520); await release(orb.x, orb.y); await cdp.sleep(260);
rs = await riteState();
check('守灯 6 · 半息松手：不算数，可重新这一息', !rs.outcome && rs.status.includes('没关系') && (await cdp.evaluate('document.getElementById("riteBreathWord").textContent === "息"')));
for (let c = 0; c < 3; c++) {
  await press(orb.x, orb.y);
  await cdp.sleep(c === 0 ? 750 : 500);
  if (c === 0) await shot('06-breathe-inhale');
  await cdp.sleep(1850 - (c === 0 ? 750 : 500));
  rs = await riteState();
  if (c === 0) check('守灯 6 · 吸满：提示松手呼尽', !rs.outcome && rs.status.includes('松开') && (await cdp.evaluate('document.getElementById("riteBreathWord").textContent === "停"')), rs);
  await release(orb.x, orb.y);
  await cdp.sleep(1950);
  rs = await riteState();
  if (c < 2) check('守灯 6 · 第 ' + (c + 1) + ' 息完成：下一息可继续', !rs.outcome && (await cdp.evaluate('document.querySelectorAll("#riteBreathCycles i.is-lit").length === ' + (c + 1))), rs);
}
rs = await riteState();
check('守灯 6 · 三息皆过：潮汐完整、灯油 +1', rs.outcome && rs.done && (await st(`s.relics['6'].rite && s.relics['6'].rite.done`)), rs);
await shot('06b-breathe-done');

/* ---------- 7 · 蝶梦庐：牵线（依序点亮四粒梦星；错序无效） ---------- */
await enter(7);
for (let i = 0; i < 4; i++) nodes[i] = await center('.rite-trace-node[data-rite-node="' + i + '"]');
await mouseClick(cdp, nodes[2].x, nodes[2].y); await cdp.sleep(260);
check('守灯 7 · 牵线错序：不点亮、不催促', await cdp.evaluate('document.querySelectorAll(".rite-trace-node.is-lit").length === 0'));
await shot('07-trace-weave');
for (let i = 0; i < 4; i++) {
  await mouseClick(cdp, nodes[i].x, nodes[i].y);
  await cdp.sleep(260);
  if (i === 1) { rs = await riteState(); check('守灯 7 · 依次牵起两粒：梦线第一段亮起', !rs.outcome && await cdp.evaluate('document.querySelectorAll(".rite-trace-node.is-lit").length === 2'), rs); }
}
await cdp.sleep(450);
rs = await riteState();
check('守灯 7 · 四粒连成：梦线成形、灯油 +1', rs.outcome && rs.done && (await st(`s.relics['7'].rite && s.relics['7'].rite.done`)), rs);
await shot('07b-trace-done');

/* ---------- 8 · 对星桥：递光（轻触自己的星，递三次） ---------- */
await enter(8);
rs = await riteState();
check('守灯 8 · 递光初始：你与彼两星、三次息点', rs.mode === 'send' && (await cdp.evaluate('!!document.getElementById("riteSendBtn") && document.querySelectorAll("#riteSendDots i").length === 3 && document.querySelector(".rite-twin--other").classList.contains("is-received") === false')));
let sbtn = await center('#riteSendBtn');
await mouseClick(cdp, sbtn.x, sbtn.y); await cdp.sleep(300); await shot('08-send-flight');
await cdp.sleep(520);
rs = await riteState();
check('守灯 8 · 第一次递光：光抵达、对面回应、计数 1/3', !rs.outcome && (await cdp.evaluate('document.querySelectorAll("#riteSendDots i.is-lit").length === 1 && document.querySelector(".rite-twin--other").classList.contains("is-received")')) && rs.count.includes('1 / 3'), rs);
for (let i = 0; i < 2; i++) { await mouseClick(cdp, sbtn.x, sbtn.y); await cdp.sleep(880); }
rs = await riteState();
check('守灯 8 · 三次递光：有回音、灯油 +1', rs.outcome && rs.done && (await st(`s.relics['8'].rite && s.relics['8'].rite.done`)), rs);
await shot('08b-send-done');

/* ---------- 9 · 落花庭：开落（按住至开满，再松手让它落） ---------- */
await enter(9);
p = await center('#riteHold');
await press(p.x, p.y); await cdp.sleep(2700);
rs = await riteState();
check('守灯 9 · 开满未松手：等待松手，不抢着完成', !rs.outcome && await cdp.evaluate('document.getElementById("riteHold").classList.contains("is-armed") && document.getElementById("riteOutcome").hidden'));
await shot('09-hold-full');
await release(p.x, p.y); await cdp.sleep(300); await shot('09b-hold-falling'); await cdp.sleep(760);
rs = await riteState();
check('守灯 9 · 松手看它落：花落灯亮、灯油 +1', rs.outcome && rs.done && (await st(`s.relics['9'].rite && s.relics['9'].rite.done`)), rs);

/* ---------- 10 · 无极殿：安放（五点微光）＋ 重来不重复计油 ---------- */
await enter(10);
for (let i = 0; i < 5; i++) { const m = await center('.rite-mote[data-rite-mote="' + i + '"]'); await mouseClick(cdp, m.x, m.y); await cdp.sleep(100); }
await cdp.sleep(480);
rs = await riteState();
check('守灯 10 · 五点安进星冕：灯油 +1', rs.outcome && rs.done && (await st(`s.relics['10'].rite && s.relics['10'].rite.done && s.relics['10'].rite.oil === 1`)), rs);
check('守灯 10 · 十种仪式全部落定，灯油合计 10 滴', (await st(`Object.keys(s.relics).filter(k => s.relics[k].rite && s.relics[k].rite.done).length`)) === 10);
check('守灯 10 · 星命书当场补写第十滴灯油（无需刷新重进）', await cdp.evaluate('!!document.getElementById("certCanvas") && document.getElementById("certCanvas").dataset.oil === "10" && document.getElementById("certCanvas").dataset.kept === "0"'));
await shot('10-collect-done');
// 重来一次：可再守，但不重复计油
await cdp.evaluate('document.getElementById("riteReplay").click()'); await cdp.sleep(450);
rs = await riteState();
check('守灯 · 再守一次：回到可操作初始，灯油不重复计', !rs.outcome && !rs.done && (await st(`Object.keys(s.relics).filter(k => s.relics[k].rite && s.relics[k].rite.done).length`)) === 10, rs);
for (let i = 0; i < 5; i++) { const m = await center('.rite-mote[data-rite-mote="' + i + '"]'); await mouseClick(cdp, m.x, m.y); await cdp.sleep(90); }
await cdp.sleep(420);
check('守灯 · 重守后提示不重复计油，状态仍为一份', await cdp.evaluate('document.getElementById("riteOilBadge").textContent.includes("不会重复计数") && document.getElementById("riteStatus").textContent.includes("安好")') && (await st(`s.relics['10'].rite.oil === 1`)));

/* ---------- 重访：已守状态自动呈现（每种乐器各验一次，不重复计油） ---------- */
for (const n of [1, 2, 3, 5, 6, 8, 9]) {
  await go(cdp, '#/night/' + n, 1050); await scrollToSel(cdp, '#night-ritual', 105, 500);
  const rv = await cdp.evaluate(`(() => { const s = document.getElementById('night-ritual'); const c = s.querySelector('.rite-card'), st = s.querySelector('.rite-instrument'), o = s.querySelector('#riteOutcome'); return { mode: c.dataset.mode, done: c.classList.contains('is-done'), inst: st.classList.contains('is-done'), out: !o.hidden, status: s.querySelector('#riteStatus').textContent, replay: s.querySelector('#riteReplay').textContent, gathered: s.querySelectorAll('.rite-mote.is-gathered').length, motes: s.querySelectorAll('.rite-mote').length, litNodes: s.querySelectorAll('.rite-trace-node.is-lit').length, cycles: s.querySelectorAll('#riteBreathCycles i.is-lit').length, received: (s.querySelector('.rite-twin--other') || {classList:{contains:()=>false}}).classList.contains('is-received') }; })()`);
  const ok = rv.done && rv.inst && rv.out && rv.replay === '再守一次' && rv.status === (await cdp.evaluate(`(window.NRites[${n}].doneTitle)`)) && (rv.mode !== 'collect' || (rv.gathered === rv.motes && rv.motes >= 5)) && (rv.mode !== 'trace' || rv.litNodes === 4) && (rv.mode !== 'breathe' || rv.cycles === 3) && (rv.mode !== 'send' || rv.received);
  check('重访第 ' + n + ' 夜 · 已守状态自动呈现（' + rv.mode + '）', ok, rv);
}
check('重访后 · 灯油仍为 10 滴、无重复计油', (await st(`Object.keys(s.relics).filter(k => s.relics[k].rite && s.relics[k].rite.done).length`)) === 10);

/* ---------- 联动：首页灯油、灯河与手帐 ---------- */
await go(cdp, '#/home', 1100); await cdp.sleep(950);
check('联动 · 首页十滴灯油入口', await cdp.evaluate('Array.from(document.querySelectorAll(".hero-chip")).some(c => c.textContent.includes("灯油 10 滴"))'));
await cdp.evaluate('window.scrollTo(0, 0)'); await cdp.sleep(500); await cdp.evaluate('document.getElementById("starCount").click()'); await cdp.sleep(500);
check('联动 · 灯河浮层页脚记入十滴灯油', await cdp.evaluate('document.querySelector(".lamp-river-foot").textContent.includes("灯油 10 滴") && document.querySelectorAll(".lamp-river-item").length === 10'));
await shot('11-lamp-river-oil'); await cdp.evaluate('document.querySelector(".lamp-river-panel [data-river-close]").click()'); await cdp.sleep(300);
await go(cdp, '#/journal', 1100); await cdp.sleep(600);
check('联动 · 手帐星火卡显示十滴灯油', await cdp.evaluate('document.querySelector(".journal-stats").textContent.includes("灯油 10 滴")'));

console.log('ERRORS:', errors.length ? errors : 'none');
cdp.close(); edge.proc.kill();
if (errors.length) process.exitCode = 1;
