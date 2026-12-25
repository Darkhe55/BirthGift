import { CDP, launchEdge } from './cdp-lib.mjs';
import fs from 'node:fs';
import path from 'node:path';

export const BASE = 'http://127.0.0.1:4173/';

export async function openWorld(opts = {}) {
  const width = opts.width || 1440, height = opts.height || 1000;
  const edge = await launchEdge(opts.port || 9222, width, height);
  const cdp = await CDP.connect(edge.wsUrl);
  const errors = [];
  cdp.on('Runtime.exceptionThrown', (p) => {
    const u = (p.exceptionDetails && (p.exceptionDetails.url || (p.exceptionDetails.stackTrace && p.exceptionDetails.stackTrace.callFrames && p.exceptionDetails.stackTrace.callFrames[0] && p.exceptionDetails.stackTrace.callFrames[0].url))) || '';
    if (String(u).startsWith('chrome-extension://')) return;
    errors.push('EXCEPTION: ' + (p.exceptionDetails && p.exceptionDetails.exception && p.exceptionDetails.exception.description || p.exceptionDetails.text) + ' @ ' + u);
  });
  cdp.on('Runtime.consoleAPICalled', (p) => {
    const u = (p.stackTrace && p.stackTrace.callFrames && p.stackTrace.callFrames[0] && p.stackTrace.callFrames[0].url) || '';
    if (p.type === 'error' && !String(u).startsWith('chrome-extension://')) errors.push('CONSOLE: ' + p.args.map((a) => a.value || a.description || '').join(' ') + ' @ ' + u);
  });
  cdp.on('Log.entryAdded', (p) => { if (p.entry.level === 'error' && !String(p.entry.url || '').startsWith('chrome-extension://')) errors.push('LOG: ' + p.entry.text + ' ' + (p.entry.url || '')); });
  await cdp.send('Page.enable'); await cdp.send('Runtime.enable'); await cdp.send('Log.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: opts.dpr || 1, mobile: !!opts.mobile });
  if (opts.downloadPath) {
    fs.mkdirSync(opts.downloadPath, { recursive: true });
    try { await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: path.resolve(opts.downloadPath), eventsEnabled: true }); } catch (e) {}
  }
  await cdp.navigate(BASE);
  await cdp.sleep(1000);
  if (opts.profile !== false) {
    const name = opts.name || '星河', birth = opts.birth || '1998-12-17', ded = opts.dedicatedBy || '爱你的人';
    await cdp.evaluate(`(() => {
      const n = document.getElementById('profileName'), b = document.getElementById('profileBirth'), d = document.getElementById('profileDed');
      if (!n) return;
      n.value = ${JSON.stringify(name)}; n.dispatchEvent(new Event('input', {bubbles:true}));
      b.value = ${JSON.stringify(birth)}; b.dispatchEvent(new Event('input', {bubbles:true}));
      d.value = ${JSON.stringify(ded)}; d.dispatchEvent(new Event('input', {bubbles:true}));
      document.getElementById('profileForm').dispatchEvent(new Event('submit', {bubbles:true, cancelable:true}));
    })()`);
    await cdp.sleep(1400);
  }
  return { cdp, edge, errors, width, height };
}

export async function go(cdp, hash, wait = 1000) { await cdp.evaluate(`location.hash = ${JSON.stringify(hash)}`); await cdp.sleep(wait); }

export async function rect(cdp, selector) {
  return await cdp.evaluate(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) return null; const r = el.getBoundingClientRect(); return {x:r.left,y:r.top,w:r.width,h:r.height,cx:r.left+r.width/2,cy:r.top+r.height/2}; })()`);
}

export async function scrollToSel(cdp, selector, offset = 80, wait = 600) {
  await cdp.evaluate(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (el) { const y = el.getBoundingClientRect().top + window.scrollY - ${offset}; document.documentElement.style.scrollBehavior = 'auto'; window.scrollTo(0, y); } })()`);
  await cdp.sleep(wait);
}

export async function mouseClick(cdp, x, y, holdMs = 60) {
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: 'none', buttons: 0 });
  await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', buttons: 1, clickCount: 1 });
  if (holdMs) await cdp.sleep(holdMs);
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', buttons: 0, clickCount: 1 });
}

export async function mouseDrag(cdp, from, to, steps = 18, stepDelay = 18) {
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: from.x, y: from.y, button: 'none', buttons: 0 });
  await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: from.x, y: from.y, button: 'left', buttons: 1, clickCount: 1 });
  for (let i = 1; i <= steps; i++) {
    const x = from.x + (to.x - from.x) * i / steps, y = from.y + (to.y - from.y) * i / steps;
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: 'left', buttons: 1 });
    await cdp.sleep(stepDelay);
  }
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: to.x, y: to.y, button: 'left', buttons: 0, clickCount: 1 });
}

export function check(name, cond, extra) { console.log((cond ? 'PASS ' : 'FAIL ') + name + (extra !== undefined ? ' :: ' + (typeof extra === 'string' ? extra : JSON.stringify(extra)) : '')); if (!cond) process.exitCode = 1; return !!cond; }
