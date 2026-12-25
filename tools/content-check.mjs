// 文案与结构自检：验证十夜、星穹志、诗坊、电台与游戏数据完整
import fs from 'node:fs';
import vm from 'node:vm';
const ctx = { window: {} };
vm.createContext(ctx);
for (const f of ['scripts/rites.js', 'scripts/content.js', 'scripts/content2.js', 'scripts/codex.js', 'scripts/games-data.js']) {
  vm.runInContext(fs.readFileSync(f, 'utf8'), ctx, { filename: f });
}
const { site, chapters, radio, oracleThemes, poemBank } = ctx.window.NContent;
const { NGames, NCodex } = ctx.window;
const NRites = ctx.window.NRites;
let fail = 0;
const check = (name, cond, extra) => { console.log((cond ? 'PASS ' : 'FAIL ') + name + (extra !== undefined ? ' :: ' + extra : '')); if (!cond) fail++; };
const cjk = (s) => (String(s).match(/[\u4e00-\u9fff]/g) || []).length;
const allText = chapters.map((c) => JSON.stringify(c)).join('');
check('十夜与序章', chapters.length === 10 && chapters.every((c, i) => c.id === i + 1));
check('十夜均有入楼场景、四卷、四张星笺、引诗、批注、密卷与夜航笺', chapters.every((c) => c.arrival && c.arrival.paragraphs.length === 2 && c.readings.length === 4 && c.journal.length === 4 && c.poem && c.poem.lines.length >= 4 && c.guideNote && c.guideNote.paragraphs.length === 2 && c.deepScroll && c.deepScroll.paragraphs.length === 3 && c.bridge && c.bridge.length === 2));
check('每卷至少有 3 段正文', chapters.every((c) => c.readings.every((r) => r.paragraphs.length >= 3)));
check('时长合计与展示一致', chapters.reduce((n, c) => n + c.minutes, 0) + site.prologueMinutes === site.totalMinutes, `${chapters.map((c) => c.minutes).join('+')}+${site.prologueMinutes}=${site.totalMinutes} 分钟`);
check('游戏数据：镜灵 3 问、配对 8 对、七门各 3 选并带闻灯批注', NGames.mirrorQuestions.length === 3 && NGames.matchPairs.length === 8 && NGames.sevenDoors.length === 7 && NGames.sevenDoors.every((d) => d.choices.length === 3 && d.guide));
check('游戏数据：梦境材料 12 种、配方 30 个', NGames.dreamIngredients.length === 12 && NGames.dreamRecipes.length === 30);
check('游戏数据：配方无重复组合', new Set(NGames.dreamRecipes.map((r) => r.items.slice().sort().join('|'))).size === NGames.dreamRecipes.length);
const modes = ['collect', 'hold', 'wipe', 'trace', 'breathe', 'send'];
check('十夜守灯：十件亲手仪式、各三步、六种操作、各有点睛结语', Object.keys(NRites).length === 10 && Object.keys(NRites).every((k, i) => { const r = NRites[k]; return r.title && r.lead && r.steps && r.steps.length === 3 && modes.includes(r.mode) && r.idle && r.doneTitle && r.doneText && (r.mode !== 'collect' || r.count >= 5) && (r.mode !== 'hold' || r.holdMs >= 2000) && (r.mode !== 'trace' || r.total === 4) && (r.mode !== 'breathe' || r.cycles === 3) && (r.mode !== 'send' || r.count === 3); }), Object.values(NRites).map((r) => r.mode).join(','));
check('旧静观计时数据已移除，总时长更新为 11 小时 44 分', chapters.every((c) => !c.ritual) && site.totalMinutes === 704 && chapters.reduce((n, c) => n + c.minutes, 0) + site.prologueMinutes === 704);
check('夜航电台：16 封、每封 4 段、均有落款', radio.length === 16 && radio.every((r) => r.paragraphs.length === 4 && r.closing));
check('星屑诗坊：6 组主题、24 支诗签、每签至少 4 行', oracleThemes.length === 6 && oracleThemes.reduce((n, t) => n + t.cards.length, 0) === 24 && oracleThemes.every((t) => t.cards.every((c) => c.lines.length >= 4)));
check('织诗素材完整', poemBank.openings.length >= 8 && poemBank.images.length >= 16 && poemBank.blessings.length >= 12);
check('星穹志：世界缘起、10 灯楼、3 故人、4 旧物、8 词条、卷终', NCodex.origin.paragraphs.length >= 4 && NCodex.towers.length === 10 && NCodex.cast.length === 3 && NCodex.artifacts.length === 4 && NCodex.glossary.length === 8 && NCodex.afterword.paragraphs.length === 4 && NCodex.map.nodes.length === 10);
const chapterCJK = chapters.reduce((n, c) => n + cjk(JSON.stringify(c)), 0) + cjk(JSON.stringify(NRites));
const codexCJK = cjk(JSON.stringify(NCodex));
const radioCJK = radio.reduce((n, r) => n + cjk(JSON.stringify(r)), 0);
console.log(`CJK 字数：十夜（含守灯）${chapterCJK} · 星穹志 ${codexCJK} · 电台 ${radioCJK} · 合计（含游戏数据）约 ${chapterCJK + codexCJK + radioCJK + cjk(JSON.stringify(NGames)) + cjk(JSON.stringify(oracleThemes)) + cjk(JSON.stringify(poemBank))}`);
console.log(fail ? `FAILED: ${fail}` : 'ALL CONTENT CHECKS PASSED');
process.exit(fail ? 1 : 0);
