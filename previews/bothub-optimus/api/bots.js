// GET /api/bots -> public bot list (no keys)
import { pre, BOTS, STORAGE } from './_lib.js';
export default function handler(req, res) { if (pre(req, res)) return; res.setHeader('Cache-Control', 's-maxage=300'); res.status(200).json({ ok: true, storage: STORAGE, bots: BOTS }); }
