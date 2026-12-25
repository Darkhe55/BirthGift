// 端到端交互验证：逐夜体验、收藏、手帐、自由星域、设置、导入导出、持久化
import { openWorld, go, scrollToSel, rect, mouseClick, mouseDrag, check } from './helpers.mjs';
import fs from 'node:fs';
import path from 'node:path';

const out = path.resolve('exports/flow'); fs.mkdirSync(out, { recursive: true });
const dl = path.resolve('exports/downloads'); fs.rmSync(dl, { recursive: true, force: true }); fs.mkdirSync(dl, { recursive: true });
const { cdp, edge, errors } = await openWorld({ downloadPath: dl, name: '星河', birth: '1998-12-17', dedicatedBy: '爱你的人' });
const shot = async (name) => { await cdp.screenshot(path.join(out, name + '.png')); };
const st = async (expr) => await cdp.evaluate(`(() => { const s = window.__NOCTURNE__.state; return (${expr}); })()`);
const finishCurrent = async () => {
  await cdp.evaluate('document.getElementById("finishBtn").click()'); await cdp.sleep(420);
  const info = await cdp.evaluate(`(() => { const m = document.querySelector('.completion-modal'); const l = m && m.querySelector('.completion-letter'); const e = m && m.querySelector('.completion-echo'); return { ok: !!m, bridge: !!l, bridgeText: l ? l.textContent : '', actions: m ? m.querySelectorAll('.completion-actions .btn').length : 0, echo: e ? e.textContent : '' }; })()`);
  await cdp.evaluate('document.querySelector("[data-modal-close]").click()'); await cdp.sleep(260);
  return info;
};

try {
  check('入场后进入封面', (await cdp.evaluate('location.hash')) === '#/home');
  check('封面序章/十夜/自由星域存在', await cdp.evaluate('!!document.querySelector("#prologue") && document.querySelectorAll(".night-card").length === 10 && document.querySelectorAll(".free-card").length === 4'));
  check('首页自由星域图标已绘制', await cdp.evaluate('Array.from(document.querySelectorAll(".free-card-icon use")).every(u => u.getAttribute("href") && u.getAttribute("href") !== "#i-i-quill")'));
  check('封面 · 拾夜城世界缘起与守灯人', await cdp.evaluate('!!document.querySelector("#world .world-guide") && document.querySelector(".world-guide h3").textContent === "闻灯" && document.querySelector(".hero-lead").textContent.includes("拾夜城")'));
  check('封面 · 设计时长显示为十一小时四十四分', await cdp.evaluate('document.querySelector(".hero-meta").textContent.includes("11 小时 44 分") && document.querySelector(".stars-progress").textContent.includes("11 小时 44 分")'));
  check('封面 · 夜航电台与十六封信说明', await cdp.evaluate('Array.from(document.querySelectorAll(".free-card")).some(c => c.textContent.includes("夜航电台") && c.textContent.includes("十六封"))'));
  check('封面 · 生日与星座对应正确（12 月 17 日 · 射手座）', await cdp.evaluate('document.querySelector(".hero-eyebrow").textContent.includes("12 月 17 日") && document.querySelector(".hero-eyebrow").textContent.includes("射手座")'));
  check('封面 · 内嵌灯河十楼与闻灯低语', await cdp.evaluate('document.querySelectorAll("#homeLampRiver .river-node").length === 10 && document.querySelector(".hero-whisper").textContent.includes("灯刚亮") && document.getElementById("homeLampRiver").querySelectorAll(".river-node.is-lit").length === 0'));

  /* ---------- Codex (before journey) ---------- */
  await go(cdp, '#/codex', 1100);
  check('星穹志 · 收录十座灯楼与三段故人', await cdp.evaluate('document.querySelectorAll(".codex-node").length === 10 && document.querySelectorAll(".codex-person").length === 3 && document.querySelectorAll(".codex-relic").length === 4'));
  check('星穹志 · 未启程时灯楼皆暗、卷终封存', await cdp.evaluate('document.querySelectorAll(".codex-node.is-lit").length === 0 && !!document.querySelector(".codex-sealed")'));
  await cdp.evaluate('document.querySelectorAll(".codex-node")[9].click()'); await cdp.sleep(320);
  check('星穹志 · 可点选灯楼并读到闻灯留言', await cdp.evaluate('document.querySelector("#codexTowerDetail h3").textContent === "无极殿" && !!document.querySelector(".codex-whisper") && document.querySelector(".codex-tower-locked")'));
  await scrollToSel(cdp, '.codex-atlas', 100, 550); await shot('00-codex');
  await go(cdp, '#/home', 900);
  check('回到封面', (await cdp.evaluate('location.hash')) === '#/home');

  /* ---------- Night 1 ---------- */
  await go(cdp, '#/night/1', 1000);
  check('第一夜 · 入楼场景', await cdp.evaluate('document.querySelector(".arrival-title").textContent === "潮退之后，第一盏灯" && document.querySelectorAll(".arrival-body p").length === 2 && document.querySelector(".guide-whisper").textContent.includes("灯不替你亮")'));
  check('第一夜 · 四卷阅读与引诗', await cdp.evaluate('document.querySelectorAll(".reading-block").length === 4 && document.querySelector(".night-poem h3").textContent === "第一盏灯" && document.querySelector(".guide-note h3").textContent.includes("先把自己站在光里")'));
  await scrollToSel(cdp, '.reading-block', 110, 500);
  await cdp.evaluate(`(() => { const p = document.querySelector('.reading-text p'); const r = document.createRange(); r.setStart(p.firstChild, 0); r.setEnd(p.firstChild, 28); const s = window.getSelection(); s.removeAllRanges(); s.addRange(r); document.dispatchEvent(new Event('selectionchange')); })()`);
  await cdp.sleep(520);
  check('第一夜 · 划选书页浮现「拾起这一句」', await cdp.evaluate('!!document.getElementById("keepPill") && !document.getElementById("keepPill").hidden && (() => { const r = document.getElementById("keepPill").getBoundingClientRect(); return r.top >= 0 && r.top < window.innerHeight && r.left >= 0 && r.right <= window.innerWidth; })()'));
  await cdp.evaluate('document.getElementById("keepPill").click()'); await cdp.sleep(450);
  const keptText = await st(`s.free.keptQuotes[0] && s.free.keptQuotes[0].text`);
  const keptSource = await st(`s.free.keptQuotes[0] && s.free.keptQuotes[0].source`);
  check('第一夜 · 拾光收入拾光集并标注出处', (await st(`s.free.keptQuotes.length`)) === 1 && !!keptText && keptSource.includes('卷一'), { keptText, keptSource });
  check('第一夜 · 初光画布挂载', await cdp.evaluate('!!document.querySelector(".light-stage canvas")'));
  await scrollToSel(cdp, '#practiceMount .light-stage', 88, 700);
  let r = await rect(cdp, '#lightCanvas');
  await mouseDrag(cdp, { x: r.x + r.w * 0.22, y: r.y + r.h * 0.3 }, { x: r.x + r.w * 0.58, y: r.y + r.h * 0.7 }, 26, 18);
  await mouseDrag(cdp, { x: r.x + r.w * 0.45, y: r.y + r.h * 0.25 }, { x: r.x + r.w * 0.82, y: r.y + r.h * 0.62 }, 22, 18);
  await cdp.sleep(900);
  const lightPct = await st(`s.relics['1'].lightPct`);
  check('第一夜 · 拖动可以点亮初光', lightPct > 0, 'pct=' + lightPct);
  await shot('01-firstlight');
  await cdp.evaluate('document.getElementById("lightAuto").click()'); await cdp.sleep(1200);
  const litHint = await cdp.evaluate('document.getElementById("lightPct").textContent');
  check('第一夜 · 自动生长生效', parseInt(litHint.replace(/\D/g, ''), 10) > lightPct, litHint);
  await cdp.evaluate('document.getElementById("lightReset").click()'); await cdp.sleep(250);
  check('第一夜 · 回到太初重置', (await cdp.evaluate('document.getElementById("lightPct").textContent')).includes('0%'));
  // journal + ritual + finish
  await cdp.evaluate(`(() => { const ta = document.querySelector('.journal-input'); ta.value = '我在此刻，愿意存在。'; ta.dispatchEvent(new Event('input', {bubbles:true})); })()`);
  await cdp.sleep(750);
  check('第一夜 · 星笺自动保存', (await st(`s.journals['1:j1']`)) === '我在此刻，愿意存在。');
  await cdp.evaluate('document.getElementById("focusToggle").click()'); await cdp.sleep(500);
  check('第一夜 · 沉浸阅读悬浮按钮固定在视口内', await cdp.evaluate('document.body.classList.contains("focus-mode") && (() => { const r = document.getElementById("focusExit").getBoundingClientRect(); return r.top >= 0 && r.top < 80 && r.left > window.innerWidth / 2 && getComputedStyle(document.getElementById("focusExit")).display !== "none"; })()'));
  await shot('01b-focus-mode');
  await cdp.evaluate('window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))'); await cdp.sleep(280);
  check('第一夜 · Esc 收回沉浸阅读', await cdp.evaluate('!document.body.classList.contains("focus-mode")'));
  await cdp.evaluate('window.dispatchEvent(new KeyboardEvent("keydown", { key: "f", bubbles: true }))'); await cdp.sleep(300);
  check('第一夜 · F 键进入沉浸阅读', await cdp.evaluate('document.body.classList.contains("focus-mode")'));
  await cdp.evaluate('window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))'); await cdp.sleep(250);
  await scrollToSel(cdp, '#night-ritual', 105, 600);
  check('第一夜 · 静观计时退场，守灯说明与三步入场', await cdp.evaluate('!document.getElementById("ritualClock") && !document.querySelector("#night-ritual").textContent.includes("静观计时") && document.querySelector("#night-ritual").textContent.includes("不是十分钟的静坐") && document.querySelectorAll("#riteSteps li").length === 3 && !!document.querySelector("#riteSteps li.is-current")'));
  check('第一夜 · 守灯 · 拢光七粒光点', await cdp.evaluate('document.querySelector("#night-ritual .rite-card").dataset.mode === "collect" && document.querySelectorAll("#night-ritual .rite-mote").length === 7 && document.getElementById("riteOutcome").hidden'));
  await cdp.evaluate('document.querySelectorAll("#night-ritual .rite-mote")[0].click()'); await cdp.sleep(220);
  check('第一夜 · 拢光起手：进度 1/7 与当前步点亮', await cdp.evaluate('document.getElementById("riteCount").textContent.includes("1 / 7") && document.getElementById("riteOutcome").hidden && document.querySelectorAll("#riteSteps li.is-current").length === 1 && document.querySelectorAll("#riteSteps li.is-done").length === 0'));
  await cdp.evaluate('document.querySelectorAll("#night-ritual .rite-mote").forEach(m => m.click())'); await cdp.sleep(550);
  check('第一夜 · 拢光礼成：灯油 +1、添油小笺与状态', await cdp.evaluate('!document.getElementById("riteOutcome").hidden && document.getElementById("riteStatus").textContent.includes("七粒初光") && document.getElementById("riteOilBadge").textContent.includes("1 滴")') && (await st(`s.relics['1'].rite && s.relics['1'].rite.done && s.relics['1'].rite.oil === 1`)));
  await shot('01c-rite-collect');
  const f1 = await finishCurrent();
  check('第一夜 · 礼成弹层、夜航笺与完成记录', f1.ok && f1.bridge && f1.bridgeText.includes('漏刻楼') && f1.actions === 2 && (await st(`s.progress['1'].completed`)));
  check('第一夜 · 礼成回声记录初光与灯油，并落“礼成”印', f1.echo.includes('初光') && f1.echo.includes('添灯油 1 滴') && String(f1.echo).length > 3);
  await shot('02-completion-modal');

  /* ---------- Home echoes + Lamp River ---------- */
  await go(cdp, '#/home', 1000);
  check('首页 · 回声随第一夜点亮', await cdp.evaluate('!!document.querySelector(".stars-echo") && document.querySelector(".stars-echo").textContent.includes("初光") && document.querySelectorAll("#homeLampRiver .river-node.is-lit").length === 1'));
  check('首页 · 闻灯低语与拾光/灯油入口随进度更新', await cdp.evaluate('document.querySelector(".hero-whisper").textContent.includes("第一楼") && document.querySelector(".hero-whisper").textContent.includes("漏刻楼") && Array.from(document.querySelectorAll(".hero-chip")).some(c => c.textContent.includes("拾光 1 句")) && Array.from(document.querySelectorAll(".hero-chip")).some(c => c.textContent.includes("灯油 1 滴"))'));
  await shot('02b-home-progress');
  await cdp.evaluate('document.getElementById("starCount").click()'); await cdp.sleep(420);
  check('灯河浮层 · 十楼、已亮第一楼与下一座、回声与灯油', await cdp.evaluate('document.querySelectorAll(".lamp-river-item").length === 10 && document.querySelector(".lamp-river-item.is-lit").textContent.includes("明曦楼") && document.querySelector(".lamp-river-item.is-lit").textContent.includes("初光") && document.querySelector(".lamp-river-item.is-lit").textContent.includes("添灯油 1 滴") && document.querySelector(".lamp-river-item.is-next").textContent.includes("下一座") && document.getElementById("starCount").getAttribute("aria-expanded") === "true" && document.querySelector(".lamp-river-foot").textContent.includes("灯油 1 滴") && Array.from(document.querySelectorAll(".lamp-river-item")).every(el => el.scrollWidth <= el.clientWidth + 1)'));
  await shot('02c-lamp-river');
  await cdp.evaluate('document.querySelector(".lamp-river-item[data-river-night=\\"2\\"]").click()'); await cdp.sleep(1000);
  check('灯河浮层 · 点击第二楼直接入夜', (await cdp.evaluate('location.hash')) === '#/night/2');

  /* ---------- Night 2 ---------- */
  await go(cdp, '#/night/2', 1000);
  check('第二夜 · 带入上一夜的夜航笺', await cdp.evaluate('!!document.querySelector(".night-ferry-previous") && document.querySelector(".night-ferry-body").textContent.includes("漏刻楼") && document.querySelector(".arrival-title").textContent === "一百只钟，没有一只准时"'));
  await cdp.evaluate(`(() => { const set=(id,v)=>{const e=document.getElementById(id); e.value=v; e.dispatchEvent(new Event('input',{bubbles:true}));}; set('loomYear','2014'); set('loomTitle','第一次看见海'); set('loomText','风把盐味吹到脸上，我忽然觉得世界很大，而我可以慢慢长大。'); })()`);
  await cdp.evaluate('document.getElementById("loomAdd").click()'); await cdp.sleep(650);
  check('第二夜 · 记忆已织入星河', (await st(`s.relics['2'].memories.length`)) === 1);
  await cdp.sleep(350);
  check('第二夜 · 星室回声即时收录新记忆', await cdp.evaluate('document.getElementById("practiceEcho").textContent.includes("第一次看见海")'));
  check('第二夜 · 记忆节点与列表出现', await cdp.evaluate('document.querySelectorAll(".loom-item").length >= 3 && document.querySelector(".loom-item.is-active") && document.getElementById("loomReadout").textContent.includes("第一次看见海")'));
  await scrollToSel(cdp, '#practiceMount .loom-stage', 86, 500);
  await shot('03-loom');
  await cdp.evaluate('document.querySelectorAll(".loom-item-main")[0].click()'); await cdp.sleep(250);
  check('第二夜 · 可回望任意节点', (await cdp.evaluate('document.getElementById("loomReadout").textContent')).includes('你来到世界'));
  const f2 = await finishCurrent(); check('第二夜 · 礼成与今夜回声', f2 && f2.echo.includes('第一次看见海'));

  /* ---------- Night 3 ---------- */
  await go(cdp, '#/night/3', 1000);
  for (let q = 0; q < 3; q++) {
    await cdp.evaluate('document.querySelector(".mirror-option:nth-child(1), .mirror-options .mirror-option").click()'); await cdp.sleep(220);
    check('第三夜 · 镜灵回应 ' + (q + 1), await cdp.evaluate('!!document.querySelector(".mirror-reply--spirit")'));
    await cdp.evaluate('document.querySelector(".mirror-actions .btn").click()'); await cdp.sleep(260);
  }
  await cdp.sleep(450);
  const mirrorTitle = await st(`s.relics['3'].title`);
  check('第三夜 · 镜中尊名生成并保存', !!(await st(`s.relics['3'].completedAt`)) && !!mirrorTitle, mirrorTitle);
  check('第三夜 · 铭牌与诗出现', await cdp.evaluate('!!document.querySelector(".mirror-plaque") && document.querySelectorAll(".mirror-poem p").length >= 4'));
  await cdp.evaluate('document.getElementById("mirrorBurst").click()'); await cdp.sleep(450);
  await shot('04-mirror');
  const f3 = await finishCurrent(); check('第三夜 · 礼成', f3);

  /* ---------- Night 4 ---------- */
  await go(cdp, '#/night/4', 1000);
  await cdp.evaluate(`(() => { const set=(id,v)=>{const e=document.getElementById(id); e.value=v; e.dispatchEvent(new Event('input',{bubbles:true}));}; set('amberTitle','晒过太阳的棉布'); set('amberText','午后三点的光落在床边，空气里有一种被好好爱过的味道。'); })()`);
  await cdp.evaluate('document.querySelectorAll("#amberSwatches .swatch")[1].click(); document.getElementById("amberMake").click()'); await cdp.sleep(550);
  check('第四夜 · 琥珀凝结并上架', (await st(`s.relics['4'].ambers.length`)) === 1 && await cdp.evaluate('!!document.querySelector(".amber-card .amber-orb")'));
  await cdp.evaluate('document.querySelector(".amber-orb").click()'); await cdp.sleep(150);
  check('第四夜 · 点击琥珀展开全文', await cdp.evaluate('document.querySelector(".amber-card").classList.contains("is-open") && document.querySelector(".amber-full p").textContent.includes("午后三点")'));
  // memory match auto-play via DOM
  const matchResult = await cdp.evaluate(`(async () => {
    const pairs = window.NGames.matchPairs; const cards = Array.from(document.querySelectorAll('.match-card'));
    const find = (text, cls) => cards.findIndex(c => { const n = c.querySelector('.' + cls); return n && n.textContent.trim() === text; });
    for (const p of pairs) {
      const i = find(p.term, 'match-term'), j = find(p.echo, 'match-echo');
      if (i < 0 || j < 0) return {error:'not found', term:p.term, echo:p.echo};
      cards[i].click(); cards[j].click();
      await new Promise(r => setTimeout(r, 760));
    }
    await new Promise(r => setTimeout(r, 900));
    return { moves: document.getElementById('matchMoves').textContent, found: document.getElementById('matchFound').textContent, msg: document.getElementById('matchMessage').textContent };
  })()`);
  check('第四夜 · 星屑配对可完成', matchResult && matchResult.found === '8 / 8' && !!(await st(`s.relics['4'].matchBest`)), matchResult);
  await scrollToSel(cdp, '.amber-shelf', 96, 500); await shot('05-amber');
  const f4 = await finishCurrent(); check('第四夜 · 礼成', f4);

  /* ---------- Night 5 ---------- */
  await go(cdp, '#/night/5', 1000);
  for (let d = 0; d < 7; d++) {
    await cdp.evaluate(`document.querySelectorAll('.door-card')[${d}].click()`); await cdp.sleep(200);
    await cdp.evaluate(`document.querySelectorAll('.door-choice')[${d % 3}].click()`); await cdp.sleep(230);
    const ep = await cdp.evaluate('!!document.querySelector(".door-epilogue")'); if (!ep) check('第五夜 · 门内尾声 ' + d, false);
    await cdp.evaluate('document.querySelector(".door-actions .btn--gold").click()'); await cdp.sleep(220);
  }
  await cdp.sleep(500);
  check('第五夜 · 七扇门均已作答', Object.keys(await st(`s.relics['5'].doors`)).length === 7 && await cdp.evaluate('!document.getElementById("doorSummary").hidden && document.getElementById("doorSummary").textContent.includes("七门已过")'));
  await scrollToSel(cdp, '.garden-wrap', 120, 1100); await shot('06-garden');
  const f5 = await finishCurrent(); check('第五夜 · 礼成', f5);

  /* ---------- Night 6 ---------- */
  await go(cdp, '#/night/6', 1000);
  await scrollToSel(cdp, '.sea-stage', 86, 700);
  await shot('07-sea-idle');
  await cdp.evaluate('document.getElementById("seaStart").click()'); await cdp.sleep(1650);
  check('第六夜 · 静海呼吸启动', (await cdp.evaluate('document.getElementById("seaStart").textContent')).includes('暂停') && ['吸气', '停留', '呼气'].includes(await cdp.evaluate('document.getElementById("breathPhase").textContent')));
  check('第六夜 · 声景引擎已启动', await cdp.evaluate('!!(window.NocturneAudio && window.NocturneAudio.ctx)'));
  await shot('08-sea-breathing');
  await cdp.evaluate('document.getElementById("seaStop").click()'); await cdp.sleep(450);
  check('第六夜 · 结束呼吸并复位', (await cdp.evaluate('document.getElementById("seaStart").textContent')).includes('开始聆听'));
  await cdp.evaluate('document.getElementById("seaSilence").click()'); await cdp.sleep(450);
  check('第六夜 · 33秒寂静模式', (await cdp.evaluate('document.getElementById("breathPhase").textContent')).includes('聆听'));
  const f6 = await finishCurrent(); check('第六夜 · 礼成', f6);

  /* ---------- Night 7 ---------- */
  await go(cdp, '#/night/7', 1000);
  await cdp.evaluate(`['whale','moon','mirror'].forEach(id => document.querySelector('.ingredient[data-id="'+id+'"]').click())`); await cdp.sleep(250);
  check('第七夜 · 三种意象入炉', (await cdp.evaluate('document.querySelectorAll(".ingredient.is-selected").length')) === 3 && !(await cdp.evaluate('document.getElementById("dreamForge").disabled')));
  await cdp.evaluate('document.getElementById("dreamForge").click()'); await cdp.sleep(700);
  check('第七夜 · 鲸/月/镜生成《月下镜鲸》', (await cdp.evaluate('document.querySelector(".dream-title").textContent')).includes('月下镜鲸') && (await st(`Object.keys(s.relics['7'].dreams).length`)) === 1);
  await scrollToSel(cdp, '#practiceMount .dream-right', 100, 700); await shot('09-dream');
  await cdp.evaluate(`document.getElementById('dreamClear').click(); ['rain','whale','clock'].forEach(id => document.querySelector('.ingredient[data-id="'+id+'"]').click()); document.getElementById('dreamForge').click();`); await cdp.sleep(650);
  const dreamInfo = await st(`Object.values(s.relics['7'].dreams).map(d=>({title:d.title,curated:d.curated}))`);
  check('第七夜 · 自由组合生成夜风手记', Array.isArray(dreamInfo) && dreamInfo.length === 2 && dreamInfo.some(d => d.curated === false), dreamInfo);
  const f7 = await finishCurrent(); check('第七夜 · 礼成', f7);

  /* ---------- Night 8 ---------- */
  await go(cdp, '#/night/8', 1000);
  await scrollToSel(cdp, '.twin-stage', 86, 650);
  await cdp.evaluate('document.getElementById("twinStart").click()'); await cdp.sleep(2300);
  check('第八夜 · TA 的光环呼唤出现', !(await cdp.evaluate('document.getElementById("twinRespond").disabled')) && (await cdp.evaluate('document.getElementById("twinCall").textContent')).includes('呼唤'));
  await cdp.evaluate('document.getElementById("twinRespond").click()'); await cdp.sleep(300);
  check('第八夜 · 回应后和鸣计数增加', (await cdp.evaluate('document.getElementById("twinTarget").textContent')).includes('1 / 12'), await cdp.evaluate('document.getElementById("twinTarget").textContent'));
  await shot('10-twin');
  await cdp.evaluate(`(() => { const set=(id,v)=>{const e=document.getElementById(id); e.value=v; e.dispatchEvent(new Event('input',{bubbles:true}));}; set('letterTo','妈妈'); set('letterText','谢谢你把我带到这个世界。我会好好长大，也会好好爱你。'); })()`);
  await cdp.evaluate('document.getElementById("letterSave").click()'); await cdp.sleep(400);
  check('第八夜 · 星笺信箱保存', (await st(`s.relics['8'].letters.length`)) === 1 && await cdp.evaluate('document.querySelector(".letter-card .letter-body").textContent.includes("好好长大")'));
  const f8 = await finishCurrent(); check('第八夜 · 礼成', f8);

  /* ---------- Night 9 ---------- */
  await go(cdp, '#/night/9', 1000);
  await scrollToSel(cdp, '#petalStage', 86, 650);
  r = await rect(cdp, '#petalInk');
  await mouseDrag(cdp, { x: r.x + r.w * 0.28, y: r.y + r.h * 0.62 }, { x: r.x + r.w * 0.5, y: r.y + r.h * 0.22 }, 22, 18);
  await mouseDrag(cdp, { x: r.x + r.w * 0.5, y: r.y + r.h * 0.22 }, { x: r.x + r.w * 0.74, y: r.y + r.h * 0.58 }, 22, 18);
  await mouseDrag(cdp, { x: r.x + r.w * 0.74, y: r.y + r.h * 0.58 }, { x: r.x + r.w * 0.36, y: r.y + r.h * 0.78 }, 22, 18);
  await cdp.sleep(450);
  check('第九夜 · 对称花已盛开', !(await cdp.evaluate('document.getElementById("petalRelease").disabled')) && (await cdp.evaluate('document.getElementById("petalHint").textContent')).includes('花已盛开'));
  await shot('11-petal');
  await cdp.evaluate('document.getElementById("petalRelease").click()'); await cdp.sleep(4700);
  check('第九夜 · 让风带走完成', (await st(`s.relics['9'].releasedCount`)) === 1 && (await cdp.evaluate('document.getElementById("petalHint").textContent')).includes('归于风'));
  const f9 = await finishCurrent(); check('第九夜 · 礼成', f9);

  /* ---------- Night 10 ---------- */
  await go(cdp, '#/night/10', 1400);
  check('第十夜 · 九枚星火已归位', await cdp.evaluate('document.getElementById("finaleStarCount").textContent.includes("9 / 10")'));
  await scrollToSel(cdp, '#crownBtn', 410, 700);
  r = await rect(cdp, '#crownBtn');
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: r.cx, y: r.cy, button: 'none', buttons: 0 });
  await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: r.cx, y: r.cy, button: 'left', buttons: 1, clickCount: 1 });
  await cdp.sleep(3150);
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: r.cx, y: r.cy, button: 'left', buttons: 0, clickCount: 1 });
  await cdp.sleep(500);
  check('第十夜 · 长按完成加冕', await st(`s.relics['10'].crowned === true`) && (await cdp.evaluate('document.getElementById("crownBtnText").textContent')).includes('星冕已落定'));
  await shot('12-crowned');
  await scrollToSel(cdp, '#wishInput', 280, 400);
  await cdp.evaluate(`(() => { const e = document.getElementById('wishInput'); e.value = '愿我此后的每一步，都更靠近自己。'; e.dispatchEvent(new Event('input', {bubbles:true})); document.getElementById('wishAdd').click(); })()`); await cdp.sleep(350);
  check('第十夜 · 愿望升空', (await st(`s.relics['10'].wishes.length`)) === 1 && await cdp.evaluate('!!document.querySelector(".wish-light")'));
  await scrollToSel(cdp, '#futureLetter', 280, 400);
  await cdp.evaluate(`(() => { const e = document.getElementById('futureLetter'); e.value = '亲爱的明年的我：今晚我决定，不再把自己活成别人的答案。'; e.dispatchEvent(new Event('input', {bubbles:true})); document.getElementById('futureSeal').click(); })()`); await cdp.sleep(400);
  check('第十夜 · 给未来的信封存', (await st(`s.relics['10'].futureLetters.length`)) === 1 && await cdp.evaluate('!!document.querySelector(".future-item")'));
  await scrollToSel(cdp, '#songBtn', 120, 450);
  await cdp.evaluate('document.getElementById("songBtn").click()'); await cdp.sleep(1100);
  check('第十夜 · 原创祝歌开始播放', await cdp.evaluate('!!(window.NocturneAudio && window.NocturneAudio.song)') && (await cdp.evaluate('document.getElementById("songBtnText").textContent')).includes('暂停'));
  check('第十夜 · 歌词同步高亮', await cdp.evaluate('!!document.querySelector(".lyric-line.is-active")'));
  await shot('13-song');
  await cdp.evaluate('document.getElementById("songBtn").click()'); await cdp.sleep(350);
  await cdp.evaluate('document.getElementById("songBtn").click()'); await cdp.sleep(900);
  check('第十夜 · 祝歌可重新播放', await cdp.evaluate('!!(window.NocturneAudio && window.NocturneAudio.song)'));
  await cdp.evaluate('document.getElementById("songBtn").click()'); await cdp.sleep(300);
  await scrollToSel(cdp, '.certificate-frame', 140, 500);
  check('第十夜 · 星命书已绘制', await cdp.evaluate(`(() => { const c = document.getElementById('certCanvas'); const d = c.getContext('2d').getImageData(800, 470, 20, 20).data; let s=0; for(let i=0;i<d.length;i+=4) s+=d[i]+d[i+1]+d[i+2]+d[i+3]; return s > 0; })()`));
  check('第十夜 · 星命书统计已写入第一夜灯油 1 滴与拾光 1 句', await cdp.evaluate('document.getElementById("certCanvas").dataset.oil === "1" && document.getElementById("certCanvas").dataset.kept === "1" && document.getElementById("certCanvas").dataset.statline.includes("灯油 1 滴") && document.getElementById("certCanvas").dataset.statline.includes("拾光 1 句")'));
  await shot('14-certificate');
  await cdp.evaluate('document.getElementById("certSave").click()'); await cdp.sleep(1000);
  const f10 = await finishCurrent();
  check('第十夜 · 礼成', f10 && (await st(`s.progress['10'].completed`)) && await cdp.evaluate('document.getElementById("finaleStarCount").textContent.includes("10 / 10")'));
  check('第十夜 · 夜航笺以送行作结', f10.ok && f10.bridge && f10.bridgeText.includes('拾夜城要退了') && f10.bridgeText.includes('于退潮之前'));

  /* ---------- Codex (after journey) ---------- */
  await go(cdp, '#/codex', 1100);
  check('星穹志 · 十座灯楼全部点亮', await cdp.evaluate('document.querySelectorAll(".codex-node.is-lit").length === 10'));
  check('星穹志 · 卷终《灯不在殿里》已显字', await cdp.evaluate('!!document.querySelector(".codex-afterword.is-open") && document.querySelector(".codex-afterword").textContent.includes("灯不在殿里") && !document.querySelector(".codex-sealed")'));
  await scrollToSel(cdp, '.codex-afterword', 130, 650); await shot('19-codex-afterword');

  /* ---------- Oracle ---------- */
  await go(cdp, '#/free/oracle', 1000);
  check('诗坊 · 六组主题与二十四支诗签', await cdp.evaluate('document.querySelectorAll("#oracleThemes button").length === 6 && window.NContent.oracleThemes.reduce((n, t) => n + t.cards.length, 0) === 24'));
  await cdp.evaluate('document.getElementById("oracleDrawBtn").click()'); await cdp.sleep(650);
  check('诗坊 · 抽签生成诗卡', await cdp.evaluate('!!document.querySelector(".oracle-card .oracle-title") && document.querySelectorAll(".oracle-lines p").length >= 4'));
  await cdp.evaluate('document.getElementById("oracleSaveBtn").click()'); await cdp.sleep(300);
  check('诗坊 · 抄入星笺', (await st(`s.free.notes.length`)) === 1);
  await cdp.evaluate('document.querySelector(".oracle-tabs button[data-mode=weave]").click()'); await cdp.sleep(650);
  check('诗坊 · 夜风织诗生成', await cdp.evaluate('!!document.querySelector("#oracleWeaveStage .oracle-card") && document.querySelectorAll("#oracleWeaveStage .oracle-lines p").length >= 4'));
  await cdp.evaluate('document.getElementById("oracleWeaveSave").click()'); await cdp.sleep(300);
  check('诗坊 · 织诗可保存', (await st(`s.free.notes.length`)) === 2);
  await scrollToSel(cdp, '.exp-oracle', 84, 400); await shot('15-oracle');
  await cdp.evaluate('document.querySelector(".oracle-tabs button[data-mode=draw]").click()'); await cdp.sleep(300);
  check('诗坊 · 切回抽签仍保留已抽结果', await cdp.evaluate('!!document.querySelector("#oracleDrawStage .oracle-card") && document.getElementById("oracleSaveBtn").textContent.includes("已抄入")'));

  /* ---------- Free Breath ---------- */
  await go(cdp, '#/free/breath', 1000);
  check('静海长息 · 自由模式 3–45 分钟选项', await cdp.evaluate('document.querySelectorAll("#seaPresets button").length === 4 && document.querySelector("#seaPresets button:last-child").textContent.includes("45")'));
  await cdp.evaluate('document.getElementById("seaStart").click()'); await cdp.sleep(1500);
  check('静海长息 · 呼吸循环运行', await cdp.evaluate('document.getElementById("seaStart").textContent.includes("暂停") && ["吸气","停留","呼气"].includes(document.getElementById("breathPhase").textContent)'));
  await shot('16-free-breath');
  await cdp.evaluate('document.getElementById("seaStop").click()'); await cdp.sleep(350);

  /* ---------- Radio ---------- */
  await go(cdp, '#/free/radio', 1000);
  check('夜航电台 · 十六封给夜行者的信', await cdp.evaluate('document.querySelectorAll(".radio-item").length === 16'));
  await cdp.evaluate('document.querySelectorAll(".radio-item")[2].click()'); await cdp.sleep(300);
  check('夜航电台 · 切换第 03 封', (await cdp.evaluate('document.querySelector(".radio-title").textContent')) === '写给害怕失去的你：抱紧此刻，松开以后');
  await cdp.evaluate('document.getElementById("radioMark").click()'); await cdp.sleep(350);
  check('夜航电台 · 收进今晚', (await st(`s.free.radioRead.length`)) === 1 && await cdp.evaluate('document.querySelectorAll(".radio-item.is-read").length === 1'));
  await shot('17-radio');

  /* ---------- Free Canvas ---------- */
  await go(cdp, '#/free/canvas', 1000);
  await scrollToSel(cdp, '#starStage', 85, 650);
  r = await rect(cdp, '#starCanvas');
  for (const p of [[0.25, 0.35], [0.48, 0.25], [0.7, 0.5], [0.42, 0.7]]) { await mouseClick(cdp, r.x + r.w * p[0], r.y + r.h * p[1]); await cdp.sleep(170); }
  check('星穹画布 · 点击落星', (await cdp.evaluate('document.getElementById("canvasStarCount").textContent')).includes('4 颗星'));
  await cdp.evaluate('document.getElementById("starConnect").click()'); await cdp.sleep(150);
  check('星穹画布 · 连线开关', (await cdp.evaluate('document.getElementById("starConnect").textContent')).includes('关'));
  await cdp.evaluate('document.getElementById("starConnect").click()'); await cdp.sleep(150);
  await shot('18-free-canvas');
  await cdp.evaluate('document.getElementById("starSave").click()'); await cdp.sleep(1000);

  /* ---------- Drawer ---------- */
  await cdp.evaluate('document.getElementById("menuBtn").click()'); await cdp.sleep(450);
  check('抽屉 · 导航与设置打开', await cdp.evaluate('!!document.querySelector(".drawer") && document.getElementById("menuBtn").getAttribute("aria-expanded") === "true"'));
  check('抽屉 · 含星穹志、世界缘起与沉浸阅读入口', await cdp.evaluate('Array.from(document.querySelectorAll(".drawer-nav button")).some(b => b.textContent.includes("星穹志")) && Array.from(document.querySelectorAll(".drawer-nav button")).some(b => b.textContent.includes("世界缘起")) && !!document.getElementById("optFocusMode")'));
  await shot('19-drawer');
  await cdp.evaluate(`(() => { const d = document.getElementById('optDeep'); d.click(); })()`); await cdp.sleep(250);
  check('设置 · 深度密卷可关闭', (await st(`s.settings.deepMode`)) === false && await cdp.evaluate('document.body.classList.contains("no-deep")'));
  const rmBefore = await st(`s.settings.reducedMotion`);
  await cdp.evaluate(`(() => { const d = document.getElementById('optDeep'); d.click(); const m = document.getElementById('optMotion'); ${rmBefore ? '' : 'm.click();'} })()`); await cdp.sleep(250);
  const rmDebug = { state: await st(`s.settings.reducedMotion`), cls: await cdp.evaluate('document.body.classList.contains("reduce-motion")'), checked: await cdp.evaluate('document.getElementById("optMotion").checked') };
  check('设置 · 动态效果可减少', rmDebug.state === true && rmDebug.cls === true, rmDebug);
  await cdp.evaluate(`(() => { const m = document.getElementById('optMotion'); m.click(); const v = document.getElementById('optVolume'); v.value = '35'; v.dispatchEvent(new Event('input', {bubbles:true})); })()`); await cdp.sleep(220);
  check('设置 · 音量可调整', Math.abs((await st(`s.settings.volume`)) - 0.35) < 0.001);
  await cdp.evaluate('document.getElementById("drawerClose").click()'); await cdp.sleep(250);
  check('抽屉 · 可关闭', await cdp.evaluate('!document.querySelector(".drawer")'));

  /* ---------- Journal & export ---------- */
  await go(cdp, '#/journal', 1100);
  check('手帐 · 显示全部星笺与完成足迹', (await cdp.evaluate('document.querySelectorAll(".journal-entry").length')) >= 1 && (await cdp.evaluate('document.querySelectorAll(".footprint.is-done").length')) === 10);
  check('手帐 · 以拾夜城设计时长呈现，并记入守灯灯油', await cdp.evaluate('document.querySelector(".journal-stats").textContent.includes("11 小时 44 分") && document.querySelector(".journal-stats").textContent.includes("灯油 1 滴")'));
  check('手帐 · 拾光集收录书页句子与出处', await cdp.evaluate('document.querySelectorAll(".kept-quote").length === 1 && document.querySelector(".kept-quote").textContent.includes("卷一")'));
  await shot('20-journal-top');
  await scrollToSel(cdp, '.journal-backup', 180, 600);
  await cdp.evaluate('document.getElementById("journalMd").click()'); await cdp.sleep(300);
  await cdp.evaluate('document.getElementById("journalJson").click()'); await cdp.sleep(1100);
  const downloaded = fs.readdirSync(dl);
  check('导出 · 星命书 / 星穹画布 / 手帐 / 备份均已下载', ['星命书', '星穹画布', '手帐', '.json'].every((k) => downloaded.some((f) => f.includes(k))), downloaded);
  // rename profile
  await go(cdp, '#/threshold/edit', 900);
  check('改写星图 · 表单回填现有名字与生日', (await cdp.evaluate('document.getElementById("profileName").value')) === '星河' && (await cdp.evaluate('document.getElementById("profileBirth").value')) === '1998-12-17');
  await cdp.evaluate(`(() => { const n=document.getElementById('profileName'), b=document.getElementById('profileBirth'); n.value='星河测试'; n.dispatchEvent(new Event('input',{bubbles:true})); b.value='2000-02-29'; b.dispatchEvent(new Event('input',{bubbles:true})); document.getElementById('profileForm').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})); })()`);
  await cdp.sleep(1000);
  check('改写星图 · 新名字与生日立即生效', (await st(`s.profile.name`)) === '星河测试' && (await cdp.evaluate('document.title')).includes('星河测试') && (await cdp.evaluate('document.querySelector(".hero-eyebrow").textContent')).includes('星河测试'));
  check('改写星图 · 首页展示新日期', (await cdp.evaluate('document.querySelector(".hero-eyebrow").textContent')).includes('2 月 29 日'));
  check('改写星图 · 星座随生日更新（2 月 29 日 · 双鱼座）', (await cdp.evaluate('document.querySelector(".hero-eyebrow").textContent')).includes('双鱼座'));
  await go(cdp, '#/journal', 900);
  // import backup from before rename
  const backupFile = path.join(dl, downloaded.find((f) => f.includes('.json')));
  await cdp.send('DOM.enable'); const doc = await cdp.send('DOM.getDocument'); const q = await cdp.send('DOM.querySelector', { nodeId: doc.root.nodeId, selector: '#journalImport' });
  if (q && q.nodeId) {
    await cdp.send('DOM.setFileInputFiles', { files: [backupFile], nodeId: q.nodeId });
    await cdp.sleep(650);
    const hasConfirm = await cdp.evaluate('!!document.querySelector(".confirm-modal")');
    if (hasConfirm) { await cdp.evaluate('document.querySelector("[data-confirm-ok]").click()'); await cdp.sleep(1100); }
    check('导入备份 · 覆盖后可恢复原名字与进度', (await st(`s.profile.name`)) === '星河' && (await st(`s.progress['10'].completed`)) === true && (await cdp.evaluate('location.hash')) === '#/home');
  } else { check('导入备份 · 文件输入控件存在', false); }

  // reload persistence
  await cdp.send('Page.reload'); await cdp.sleep(1900);
  check('刷新后 · 进度/名字/祝愿/拾光/灯油仍在', (await st(`s.profile.name`)) === '星河' && (await st(`s.progress['10'].completed`)) === true && (await st(`s.relics['10'].wishes.length`)) === 1 && (await st(`s.free.keptQuotes.length`)) === 1 && (await st(`s.relics['1'].rite && s.relics['1'].rite.done`)) === true && (await cdp.evaluate('location.hash')) === '#/home');

  console.log('\nDOWNLOADED FILES:', downloaded.join(' | '));
  const mdFile = downloaded.find((f) => f.includes('手帐') && f.endsWith('.md'));
  if (mdFile) { const txt = fs.readFileSync(path.join(dl, mdFile), 'utf8'); check('手帐 Markdown 内容完整（含守灯灯油与拾光集）', txt.includes('第一夜 · 太初之光') && txt.includes('我在此刻，愿意存在。') && txt.includes('第六夜') && txt.includes('生日愿望') && txt.includes('## 拾光集') && txt.includes(keptText) && txt.includes('守灯灯油：1 / 10 滴') && txt.includes('已为明曦楼添灯油 1 滴')); }
  const certFile = downloaded.find((f) => f.startsWith('星命书'));
  if (certFile) { const stt = fs.statSync(path.join(dl, certFile)); check('星命书 PNG 文件大小合理', stt.size > 50000, stt.size); }
} catch (err) {
  console.error('TEST ERROR:', err && err.stack || err);
  process.exitCode = 1;
} finally {
  console.log('\nBROWSER ERRORS:', errors.length ? '\n' + errors.join('\n') : 'none');
  check('全流程无浏览器报错', errors.length === 0, errors.length);
  try { console.log('STATE SUMMARY:', JSON.stringify(await st(`({name:s.profile.name, birth:s.profile.birthDate, done:Object.values(s.progress).filter(p=>p.completed).length, notes:s.free.notes.length, wishes:s.relics['10'].wishes.length, read:s.free.radioRead.length, time:s.activeTimeSec})`))); } catch (e) {}
  cdp.close(); try { edge.proc.kill(); } catch (e) {}
  process.exit(process.exitCode || 0);
}
