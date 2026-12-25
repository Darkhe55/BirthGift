// Minimal Chrome DevTools Protocol helper for headless Edge/Chrome verification.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

export class CDP {
  constructor(ws) { this.ws = ws; this.id = 0; this.pending = new Map(); this.events = []; this.listeners = new Map(); ws.onmessage = (ev) => { this.onMessage(JSON.parse(ev.data)); }; }
  static connect(url) { return new Promise((resolve, reject) => { const ws = new WebSocket(url); ws.onopen = () => resolve(new CDP(ws)); ws.onerror = (e) => reject(new Error('WS error')); }); }
  onMessage(msg) {
    if (msg.id) { const p = this.pending.get(msg.id); if (p) { this.pending.delete(msg.id); if (msg.error) p.reject(new Error(JSON.stringify(msg.error))); else p.resolve(msg.result); } return; }
    if (msg.method) { this.events.push(msg); const ls = this.listeners.get(msg.method) || []; ls.slice().forEach((fn) => { try { fn(msg.params); } catch (e) {} }); }
  }
  send(method, params = {}) { const id = ++this.id; return new Promise((resolve, reject) => { this.pending.set(id, { resolve, reject }); this.ws.send(JSON.stringify({ id, method, params })); }); }
  waitEvent(method, timeout = 15000) { return new Promise((resolve, reject) => { const key = '__once_' + method; const fn = (p) => { clearTimeout(t); const arr = this.listeners.get(method) || []; this.listeners.set(method, arr.filter((x) => x !== fn)); resolve(p); }; const arr = this.listeners.get(method) || []; arr.push(fn); this.listeners.set(method, arr); const t = setTimeout(() => reject(new Error('timeout waiting ' + method)), timeout); }); }
  on(method, fn) { const arr = this.listeners.get(method) || []; arr.push(fn); this.listeners.set(method, arr); }
  async evaluate(expression, awaitPromise = true) { const r = await this.send('Runtime.evaluate', { expression, awaitPromise, returnByValue: true, userGesture: true }); if (r.exceptionDetails) throw new Error('Evaluate exception: ' + (r.exceptionDetails.exception && r.exceptionDetails.exception.description || r.exceptionDetails.text)); return r.result ? r.result.value : undefined; }
  async navigate(url) { const loaded = this.waitEvent('Page.loadEventFired', 20000).catch(() => {}); await this.send('Page.navigate', { url }); await loaded; await this.sleep(400); }
  async screenshot(file) { const r = await this.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false }); fs.writeFileSync(file, Buffer.from(r.data, 'base64')); return file; }
  sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }
  close() { try { this.ws.close(); } catch (e) {} }
}

export async function launchEdge(port = 9222, width = 1440, height = 1000, profileDir) {
  const edgeCandidates = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'];
  const exe = edgeCandidates.find((p) => fs.existsSync(p));
  if (!exe) throw new Error('No Edge/Chrome found');
  const dir = profileDir || path.join(os.tmpdir(), 'nocturne-edge-' + Date.now());
  fs.mkdirSync(dir, { recursive: true });
  const proc = spawn(exe, ['--headless=new', '--disable-gpu', '--disable-extensions', '--no-first-run', '--no-default-browser-check', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--autoplay-policy=no-user-gesture-required', '--remote-debugging-port=' + port, '--user-data-dir=' + dir, '--window-size=' + width + ',' + height, 'about:blank'], { stdio: 'ignore' });
  for (let i = 0; i < 80; i++) {
    try { const r = await fetch('http://127.0.0.1:' + port + '/json/list'); const arr = await r.json(); const page = arr.find((x) => x.type === 'page'); if (page) return { proc, dir, wsUrl: page.webSocketDebuggerUrl }; } catch (e) {}
    await new Promise((r) => setTimeout(r, 250));
  }
  try { proc.kill(); } catch (e) {}
  throw new Error('Edge CDP did not start');
}
