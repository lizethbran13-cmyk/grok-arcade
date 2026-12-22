import { pre, STORAGE } from './_lib.js';
export default function handler(req, res) { if (pre(req, res)) return; res.setHeader('Cache-Control', 'no-store'); res.status(200).json({ ok: true, app: 'bothub', storage: STORAGE, time: Date.now() }); }
