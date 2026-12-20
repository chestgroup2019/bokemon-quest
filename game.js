// ===== v14 デモ用サクサク設定（本番化時はここだけ調整） =====
const DEMO_CFG = {
  mobKillsNeed: 3,    // 雑魚の事務所入所に必要な討伐数（本番目安: 20）
  bossKillsNeed: 1,   // ボスの事務所入所に必要な討伐数（本番目安: 3）
  mobSignCost: 3,     // 雑魚の契約金（ボケネタ）
  bossSignCost: 8,    // ボスの契約金（ボケネタ）
  breakFans: 100000,  // トレカ化（大ブレイク）目標ファン数
  maxActiveJobs: 3,   // 同時営業できる上限
  fleaNormalCost: 3,  // フリマ交換：一般フィギュア必要枚数
  fleaBossCost: 10    // フリマ交換：ボスフィギュア必要枚数
};
const OFFICE_JOBS = [
  { id:'flyer', name:'🎤ビラ配り', reqFans:0,     sec:15, baseFans:12000, rewardType:'neta', rewardVal:2 },
  { id:'local', name:'🏮地方営業', reqFans:10000, sec:30, baseFans:24000, rewardType:'neta', rewardVal:5 },
  { id:'radio', name:'📻深夜ラジオ', reqFans:30000, sec:60, baseFans:40000, rewardType:'bath', rewardVal:1 },
  { id:'tv',    name:'📺特番出演', reqFans:60000, sec:90, baseFans:60000, rewardType:'bath', rewardVal:2 }
];
function getOfficeRank(fans) {
  if (fans >= DEMO_CFG.breakFans) return { name:'大ブレイク', star:true };
  if (fans >= 60000) return { name:'人気芸人', star:false };
  if (fans >= 30000) return { name:'中堅', star:false };
  if (fans >= 10000) return { name:'若手', star:false };
  return { name:'下積み', star:false };
}
function getHireReq(b) {
  return {
    kills: b.isBoss ? DEMO_CFG.bossKillsNeed : DEMO_CFG.mobKillsNeed,
    cost:  b.isBoss ? DEMO_CFG.bossSignCost  : DEMO_CFG.mobSignCost
  };
}
function getHireSpeech(b) {
  if (b.isBoss) return `「お前のツッコミ、見事だったぞ！この${b.name}を御社の看板にしてみろ！」`;
  const map = {
    slime: '「つるっとスベる前に拾ってください！御社で売れっ子になりたいっス！」',
    bear:  '「ドッシリ構えた人気者になります！ぜひ御社でデビューさせてください！」',
    rabbit:'「ぴょんぴょん跳ねるようなキレ芸を見せます！採用お願いします！」',
    food:  '「おいしいボケを毎日お届けします！事務所に入れてください！」',
    bug:   '「細かいツッコミなら任せてください！即戦力で働きます！」',
    ghost: '「うらめし……じゃなくて、ぜひ御社に入れてくださいぃぃ！」',
    golem: '「ドッシリ構えた大物芸人を目指します！採用お願いします！」',
    robo:  '「爆笑アルゴリズム搭載完了！御社への所属を申請します！」',
    angel: '「会場に笑顔の奇跡を届けます！ぜひ私を採用してください！」',
    devil: '「ククク…お前のネタ、気に入ったぜ。契約してやってもいいぜ！」',
    dragon:'「我が伝説のボケを世に広めるため、力を貸してやろう！」'
  };
  return map[b.sprite] || '「さっきのツッコミに惚れました！ぜひ御社に入れてください！」';
}

// ===== 共通ドット描画（隙間ゼロ整数描画＋2重縁取り＋スポットライト背景） =====
function drawHero(c, fKey, cx, cy, px, fl) {
  const g = HERO_SP[fKey] || HERO_SP.hero0;
  const p = Math.max(1, Math.round(px));
  const sx = Math.round(cx - (g[0].length * p) / 2), sy = Math.round(cy - (g.length * p) / 2);
  if (!fl) {
    c.fillStyle = '#090d16';
    for (let y = 0; y < g.length; y++) for (let x = 0; x < g[y].length; x++) {
      if (g[y][x] === '.') continue;
      c.fillRect(sx + x * p - 1, sy + y * p - 1, p + 2, p + 2);
    }
  }
  for (let y = 0; y < g.length; y++) for (let x = 0; x < g[y].length; x++) {
    const ch = g[y][x]; if (ch === '.') continue;
    c.fillStyle = fl ? '#fff' : (HERO_PAL[ch] || '#fff');
    c.fillRect(sx + x * p, sy + y * p, p, p);
  }
}
function drawSprite(c, key, c1, c2, cx, cy, px, flip, fl, sil, withRim = true) {
  const g = SPRITES[key] || SPRITES.slime;
  const p = Math.max(1, Math.round(px));
  const pal = sil ? {'1':'#1e293b','2':'#0f172a','3':'#1e293b','4':'#0f172a','5':'#1e293b'}
    : fl ? {'1':'#fff','2':'#fff','3':'#fff','4':'#fff','5':'#fff'}
    : {'1':c1,'2':c2,'3':'#ffffff','4':'#0f172a','5':'#fde047'};
  const w = g[0].length, h = g.length;
  const sx = Math.round(cx - (w * p) / 2), sy = Math.round(cy - (h * p) / 2);
  const ol = Math.max(1, Math.round(p * 0.25));
  const rim = ol + 1;

  if (withRim || sil) {
    c.fillStyle = sil ? 'rgba(148,163,184,0.45)' : 'rgba(248,250,252,0.68)';
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (g[y][x] === '.') continue;
      const dx = sx + (flip ? (w - 1 - x) : x) * p, dy = sy + y * p;
      c.fillRect(dx - rim, dy - rim, p + rim * 2, p + rim * 2);
    }
  }
  if (!fl && !sil) {
    c.fillStyle = '#090d16';
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (g[y][x] === '.') continue;
      const dx = sx + (flip ? (w - 1 - x) : x) * p, dy = sy + y * p;
      c.fillRect(dx - ol, dy - ol, p + ol * 2, p + ol * 2);
    }
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const ch = g[y][x]; if (ch === '.') continue;
    const dx = sx + (flip ? (w - 1 - x) : x) * p, dy = sy + y * p;
    c.fillStyle = pal[ch] || c1;
    c.fillRect(dx, dy, p, p);
  }
}
function drawFigureSpotlight(c, w, h, isBoss, unlocked = true) {
  c.clearRect(0, 0, w, h);
  if (!unlocked) return;
  const g = c.createRadialGradient(w * 0.5, h * 0.45, 2, w * 0.5, h * 0.48, w * 0.52);
  g.addColorStop(0, isBoss ? 'rgba(250,204,21,0.34)' : 'rgba(148,163,184,0.32)');
  g.addColorStop(1, 'rgba(15,23,42,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
}
function drawFigureStand(c, cx, cy, rx, ry, isBoss) {
  c.save();
  c.fillStyle = isBoss ? '#92400e' : '#334155';
  c.beginPath(); c.ellipse(cx, cy + 3, rx, ry, 0, 0, 6.28); c.fill();
  c.fillStyle = isBoss ? '#facc15' : '#cbd5e1';
  c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, 6.28); c.fill();
  c.strokeStyle = isBoss ? '#fef08a' : '#f8fafc'; c.lineWidth = 1.5; c.stroke();
  c.restore();
}
function drawWeaponHand(c, eq, cx, cy, ang) {
  if (!eq) return;
  const g = WEAPON_SP[eq.w.cat] || WEAPON_SP.melee;
  const cols = ['#e5e7eb','#4ade80','#60a5fa','#c084fc','#facc15','#ff5f6d'];
  const pal = {'1':cols[eq.rIdx]||'#e5e7eb','2':eq.rIdx===5?'#38bdf8':'#78350f','3':'#fff','5':'#ef4444'};
  c.save(); c.translate(cx + 16, cy + 4); c.rotate(ang);
  for (let y = 0; y < g.length; y++) for (let x = 0; x < g[y].length; x++) {
    const ch = g[y][x]; if (ch === '.') continue;
    c.fillStyle = pal[ch]; c.fillRect((x - 2) * 3, (y - 4) * 3, 3, 3);
  }
  c.restore();
}
function drawBulletShape(c, b) {
  const ang = Math.atan2(b.vy || 0, b.vx || 1);
  c.save();
  if (b.shape === 'sword') {
    c.translate(b.x, b.y); c.rotate(ang);
    c.strokeStyle = b.col; c.lineWidth = 7; c.beginPath(); c.arc(-6, 0, b.sz * 1.4, -1.1, 1.1); c.stroke();
    c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.beginPath(); c.arc(-4, 0, b.sz * 1.3, -1.0, 1.0); c.stroke();
  } else if (b.shape === 'fist') {
    c.translate(b.x, b.y); c.rotate(ang);
    c.fillStyle = b.col; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, b.sz, 0, 6.28); c.fill(); c.stroke();
    c.font = `${Math.round(b.sz * 1.35)}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('👊', 0, 1);
  } else if (b.shape === 'note') {
    c.font = `bold ${Math.round(b.sz * 2.2)}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.strokeStyle = '#111827'; c.lineWidth = 3; c.strokeText('♪', b.x, b.y); c.fillStyle = b.col; c.fillText('♪', b.x, b.y);
  } else if (b.shape === 'missile') {
    c.translate(b.x, b.y); c.rotate(ang);
    c.fillStyle = '#ef4444'; c.fillRect(-b.sz, -b.sz * 0.5, b.sz * 1.8, b.sz);
    c.fillStyle = '#fde047'; c.beginPath(); c.moveTo(b.sz * 0.8, -b.sz * 0.5); c.lineTo(b.sz * 1.6, 0); c.lineTo(b.sz * 0.8, b.sz * 0.5); c.fill();
    c.fillStyle = '#fb923c'; c.beginPath(); c.arc(-b.sz - 3, 0, 4 + Math.sin(animTime * 30) * 1.5, 0, 6.28); c.fill();
  } else if (b.shape === 'fire') {
    c.fillStyle = '#ef4444'; c.beginPath(); c.arc(b.x, b.y, b.sz, 0, 6.28); c.fill();
    c.fillStyle = '#fde047'; c.beginPath(); c.arc(b.x, b.y, b.sz * 0.55, 0, 6.28); c.fill();
  } else if (b.shape === 'square') {
    c.fillStyle = b.col; c.strokeStyle = '#fff'; c.lineWidth = 1.5;
    c.fillRect(b.x - b.sz, b.y - b.sz, b.sz * 2, b.sz * 2); c.strokeRect(b.x - b.sz, b.y - b.sz, b.sz * 2, b.sz * 2);
  } else if (b.shape === 'ring') {
    c.beginPath(); c.arc(b.x, b.y, b.sz + 2, 0, 6.28); c.strokeStyle = b.col; c.lineWidth = 3; c.stroke();
  } else if (b.shape === 'spike' || b.shape === 'star') {
    c.fillStyle = b.col; c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.beginPath();
    for (let k = 0; k < 5; k++) {
      const a = k * 1.256 + animTime * 6, r = k % 2 === 0 ? b.sz + 3 : b.sz * 0.6;
      if (k === 0) c.moveTo(b.x + Math.cos(a) * r, b.y + Math.sin(a) * r); else c.lineTo(b.x + Math.cos(a) * r, b.y + Math.sin(a) * r);
    }
    c.closePath(); c.fill(); c.stroke();
  } else {
    c.fillStyle = b.col; c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.beginPath(); c.arc(b.x, b.y, b.sz, 0, 6.28); c.fill(); c.stroke();
  }
  c.restore();
}

// ===== 漫才コンボ（シナジー）＆武器カテゴリ =====
const MANZAI_COMBOS = [
  { id:'oudo',   name:'🎤 王道漫才コンボ',       wids:[1, 8],   desc:'攻撃+18%',          atkPct:0.18, hp:0,  def:0,  spd:0, cdPct:0 },
  { id:'gold',   name:'✨ 黄金ゴールデンコンビ', wids:[5, 10],  desc:'攻撃+25% / CT12%減', atkPct:0.25, hp:0,  def:0,  spd:0, cdPct:0.12 },
  { id:'speed',  name:'🔨 スピード連打コンビ',   wids:[3, 6],   desc:'速さ+8 / CT10%減',   atkPct:0,    hp:0,  def:0,  spd:8, cdPct:0.10 },
  { id:'ice',    name:'❄️ 絶対零度スベリ芸',     wids:[7, 9],   desc:'攻撃+15% / 速さ+5',  atkPct:0.15, hp:0,  def:0,  spd:5, cdPct:0 },
  { id:'tv',     name:'📺 バラエティ収録セット', wids:[2, 12],  desc:'攻撃+12% / 防御+8',  atkPct:0.12, hp:0,  def:8,  spd:0, cdPct:0 },
  { id:'meshi',  name:'🍱 楽屋メシフルコース',   wids:[16, 17], desc:'HP+45 / 防御+6',     atkPct:0,    hp:45, def:6,  spd:0, cdPct:0 },
  { id:'bento',  name:'🔥 激辛スタミナ弁当',     wids:[18, 19], desc:'HP+65 / 攻撃+15%',   atkPct:0.15, hp:65, def:0,  spd:0, cdPct:0 },
  { id:'ogosho', name:'👑 大御所の貫禄セット',   wids:[14, 15], desc:'防御+15 / HP+55',    atkPct:0,    hp:55, def:15, spd:0, cdPct:0 }
];
const CAT_META = { melee:{ icon:'🗡', label:'近接' }, range:{ icon:'📢', label:'遠距離' }, guard:{ icon:'🛡', label:'ガード' }, heal:{ icon:'🍱', label:'回復' } };
function getCatBadge(cat) { const m = CAT_META[cat] || CAT_META.melee; return `<span class="cat-badge ${cat}">${m.icon}${m.label}</span>`; }
function getCombosForWeapon(wid) { return MANZAI_COMBOS.filter(c => c.wids.includes(wid)); }
function getEquippedWidSet() {
  const set = new Set();
  for (let i = 0; i < 4; i++) if (isSlotUnlocked(i) && state.slots[i]) set.add(Number(state.slots[i].split('_')[0]));
  return set;
}
function getActiveCombos() { const eq = getEquippedWidSet(); return MANZAI_COMBOS.filter(c => c.wids.every(id => eq.has(id))); }
function getComboTotals() {
  const active = getActiveCombos();
  return active.reduce((a, c) => { a.atkPct += c.atkPct; a.hp += c.hp; a.def += c.def; a.spd += c.spd; a.cdPct += c.cdPct; return a; }, { atkPct:0, hp:0, def:0, spd:0, cdPct:0, list:active });
}

// ===== スロット解放＆オート移動モード =====
const SLOT_UNLOCK_LVS = [1, 5, 10, 20];
function isSlotUnlocked(idx) { return state.lv >= SLOT_UNLOCK_LVS[idx]; }
function getUnlockedSlotCount() { return SLOT_UNLOCK_LVS.filter(lv => state.lv >= lv).length; }
const AUTO_MODES = [
  { id:'off', label:'自動移動: OFF' }, { id:'aggro', label:'自動: ガンガン' },
  { id:'balance', label:'自動: バランス' }, { id:'kite', label:'自動: 離れて戦う' }
];

// ===== セーブ＆オーディオ =====
const SAVE_KEY = 'bokemon_quest_v10';
function defState() {
  return {
    lv:1, exp:0, neta:6, tickets:0, bathTickets:0,
    fleaTickets:{ 1:0, 2:0, 3:0, 4:0, 5:0 },
    bonus:{ hp:0, atk:0, def:0, spd:0 }, pendingLvPts:0,
    cleared:{}, dex:{}, figures:{}, office:{}, cards:{}, richDex:{},
    bag:[{wid:1,rIdx:0},{wid:6,rIdx:0},{wid:11,rIdx:0},{wid:16,rIdx:0}],
    slots:['1_0', null, null, null],
    autoMode:'off', muted:false, seenStories:{},
    playerName:'新人芸人', oshiId:null, totalKills:0,
    lastLoginDate:'', loginDays:0
  };
}
let state = (() => {
  try {
    const r = localStorage.getItem(SAVE_KEY);
    const s = r ? { ...defState(), ...JSON.parse(r) } : defState();
    s.bonus = { hp:0, atk:0, def:0, spd:0, ...(s.bonus || {}) };
    s.fleaTickets = { 1:0, 2:0, 3:0, 4:0, 5:0, ...(s.fleaTickets || {}) };
    s.figures = s.figures || {}; s.office = s.office || {}; s.cards = s.cards || {};
    if (s.richDex) Object.keys(s.richDex).forEach(id => { if (s.richDex[id]) s.figures[id] = true; });
    if (typeof s.pendingLvPts !== 'number') s.pendingLvPts = 0;
    if (!s.autoMode) s.autoMode = s.auto ? 'aggro' : 'off';
    if (!s.totalKills) s.totalKills = Object.values(s.dex || {}).reduce((a, b) => a + b, 0);
    const used = new Set();
    for (let i = 0; i < 4; i++) {
      if (s.lv < SLOT_UNLOCK_LVS[i]) { s.slots[i] = null; continue; }
      const k = s.slots[i], wid = k ? Number(k.split('_')[0]) : null;
      if (!k || used.has(wid)) {
        const alt = s.bag.find(b => !used.has(b.wid));
        if (alt) { s.slots[i] = `${alt.wid}_${alt.rIdx}`; used.add(alt.wid); } else s.slots[i] = null;
      } else used.add(wid);
    }
    return s;
  } catch { return defState(); }
})();
function saveState() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch {} }

let audioCtx = null;
function playTone(freq, dur, type = 'square', vol = 0.07, slide = null) {
  if (state.muted) return;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, audioCtx.currentTime);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, audioCtx.currentTime + dur);
    g.gain.setValueAtTime(vol, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    o.connect(g); g.connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime + dur);
  } catch {}
}

// ===== ステージ順次解放＆難易度ロック判定 =====
function getClearedCnt(d) { let c = 0; for (let s = 1; s <= 10; s++) if (state.cleared[`${s}_${d}`]) c++; return c; }
function isDiffCleared(d) { return getClearedCnt(d) >= 10; }
function isDiffUnlocked(d) { return d === 0 || (d === 1 && isDiffCleared(0)) || (d === 2 && isDiffCleared(1)); }
function isStageUnlocked(sIdx, dIdx) {
  if (!isDiffUnlocked(dIdx)) return false;
  if (sIdx === 0) return true;
  return !!state.cleared[`${STAGES[sIdx - 1].id}_${dIdx}`];
}
function isStageClearedAny(stageId) { return !!(state.cleared[`${stageId}_0`] || state.cleared[`${stageId}_1`] || state.cleared[`${stageId}_2`]); }
function getNextRecommendedStage() {
  for (let d = 0; d < 3; d++) {
    if (!isDiffUnlocked(d)) break;
    for (let s = 0; s < 10; s++) if (!state.cleared[`${STAGES[s].id}_${d}`]) return { sIdx: s, dIdx: d };
  }
  return { sIdx: 9, dIdx: isDiffUnlocked(2) ? 2 : isDiffUnlocked(1) ? 1 : 0 };
}

// ===== 現実時間リンク＆配信コメント弾幕 =====
function getTodayKey() { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; }
function isWeekendLive() { const day = new Date().getDay(); return day === 0 || day === 6; }
function checkDailyLoginBonus() {
  const today = getTodayKey();
  if (state.lastLoginDate === today) return;
  state.lastLoginDate = today; state.loginDays = (state.loginDays || 0) + 1;
  state.neta += 5; state.bathTickets += 1; saveState(); renderAllUI();
  document.getElementById('loginDayTitle').textContent = `${state.loginDays}日目ログイン達成！`;
  document.getElementById('loginWeekendMsg').classList.toggle('hidden', !isWeekendLive());
  document.getElementById('loginModal').classList.remove('hidden');
  playTone(587, .12, 'triangle', .1); setTimeout(() => playTone(880, .2, 'triangle', .1), 110);
}

let danmaku = [], danmakuCd = 0, ambientDanmakuT = 4;
const DANMAKU_POOL = {
  big:   ['ナイスツッコミw', 'キレ良すぎ！', '草生える', '神回確定！！', 'スパチャ50,000G！', '会場沸いたw'],
  fever: ['大爆笑フィーバーきたあああ！！', '腹ちぎれるwwwww', '草草草草草', '888888888888', 'スパチャ連打！！'],
  hurt:  ['うわスベったw', 'ドンマイ！', 'あぶない！', '空気冷えてて草', '避けてー！'],
  boss:  ['ボスきたあああ！', '大物登場w', '待機してました', 'これ勝てる？', '88888888'],
  clear: ['88888888', '天才芸人！', '爆笑したわw', 'アンコール！', '神プレイ！'],
  lvup:  ['おめでとう！', '成長えぐいw', '覚醒きたー！', 'ナイスLvUP！'],
  idle:  ['初見です！', 'がんばえー！', '今日もキレてるね', '草', 'ボケ鍋まだ？']
};
function pushDanmaku(type = 'idle', count = 1) {
  const pool = DANMAKU_POOL[type] || DANMAKU_POOL.idle;
  for (let i = 0; i < count; i++) {
    if (danmaku.length > 22) danmaku.shift();
    const col = (type === 'fever' || type === 'big') ? '#fde047' : type === 'hurt' ? '#fca5a5' : type === 'clear' ? '#86efac' : '#ffffff';
    danmaku.push({ text: pool[Math.floor(Math.random() * pool.length)], x: 615 + i * 70 + Math.random() * 40, y: 52 + Math.floor(Math.random() * 5) * 22, spd: (type === 'fever' ? 135 : 95) + Math.random() * 55, col, sz: (type === 'fever' ? 17 : 14) + (Math.random() < 0.25 ? 3 : 0) });
  }
}

// ===== 縦スクロールストーリー =====
let storyPlaying = false, storyFast = false, storyY = 0, storyH = 0, storyCb = null, storyLT = 0, storyRaf = null;
function playStory(id, cb = null) {
  const s = STORIES.find(x => x.id === id); if (!s) { if (cb) cb(); return; }
  state.seenStories[id] = true; saveState();
  const tr = document.getElementById('storyTrack'), vp = document.getElementById('storyViewport');
  tr.innerHTML = `<div class="story-chapter-tag">${s.tag}</div><div class="story-title">${s.title}</div>` +
    s.lines.map(([t, v]) => t === 'l' ? `<p class="story-line">${v}</p>` : t === 'g' ? `<div class="story-gap"></div>` : t === 'e' ? `<div class="story-emphasis">${v}</div>` : t === 'p' ? `<div class="story-punchline">${v.replace(/\n/g, '<br>')}</div>` : `<div class="story-banner-end">${v}</div>`).join('');
  document.getElementById('storyModal').classList.remove('hidden');
  storyPlaying = true; storyFast = false; storyCb = cb;
  storyY = vp.clientHeight + 20; storyH = tr.scrollHeight;
  tr.style.transform = `translateY(${storyY}px)`; storyLT = performance.now();
  if (storyRaf) cancelAnimationFrame(storyRaf);
  storyRaf = requestAnimationFrame(stepStory);
}
function stepStory(now) {
  if (!storyPlaying) return;
  const dt = Math.min(0.05, (now - storyLT) / 1000); storyLT = now;
  storyY -= (storyFast ? 175 : 45) * dt;
  document.getElementById('storyTrack').style.transform = `translateY(${storyY}px)`;
  if (storyY < -(storyH + 40)) { finishStory(); return; }
  storyRaf = requestAnimationFrame(stepStory);
}
function finishStory() {
  if (!storyPlaying) return;
  storyPlaying = false; storyFast = false;
  if (storyRaf) cancelAnimationFrame(storyRaf);
  document.getElementById('storyModal').classList.add('hidden');
  const cb = storyCb; storyCb = null; if (cb) cb();
}
function setStoryFast(f) {
  if (!storyPlaying) return; storyFast = f;
  const h = document.getElementById('storyHint');
  h.textContent = f ? '⏩ 早送り中…' : '画面を長押しで早送り ⏩'; h.classList.toggle('fast', f);
}
function openStoryList() {
  document.getElementById('storyListContent').innerHTML = STORIES.map(s => {
    const ok = !!state.seenStories[s.id] || (s.id === 1 && isDiffCleared(0)) || (s.id === 2 && isDiffCleared(1)) || (s.id === 3 && isDiffCleared(2));
    return `<div class="story-list-item ${ok ? '' : 'locked'}"><div><div style="font-size:15px;font-weight:bold;">${ok ? s.title : '🔒 ？？？'}</div><div style="font-size:12px;color:#cbd5e1;">${s.cond}</div></div><button class="story-play-btn" ${ok ? '' : 'disabled'} onclick="replayStory(${s.id})">${ok ? '▶ 再生' : '未解放'}</button></div>`;
  }).join('');
  document.getElementById('storyListModal').classList.remove('hidden');
}
window.replayStory = id => { document.getElementById('storyListModal').classList.add('hidden'); playStory(id); };

// ===== 🚪 事務所入所イベント＆営業派遣 =====
let knockCurMon = null, dismissedKnockIds = new Set();
function getHireCandidates() {
  return B_DATA.filter(b => state.figures[b.id] && !state.office[b.id] && (state.dex[b.id] || 0) >= getHireReq(b).kills);
}
function checkOfficeKnock(force = false) {
  if (storyPlaying || levelUpOpen) return;
  const list = getHireCandidates().filter(b => force || !dismissedKnockIds.has(b.id));
  if (list.length > 0) openKnockModal(list[0]);
}
function openKnockModal(b) {
  knockCurMon = b; const req = getHireReq(b);
  document.getElementById('knockTitle').textContent = `${b.name} が事務所にやってきた！`;
  document.getElementById('knockSpeech').textContent = getHireSpeech(b);
  document.getElementById('knockCond').textContent = `条件達成：フィギュア所持 ＆ 討伐 ${state.dex[b.id] || 0}/${req.kills}体`;
  document.getElementById('btnHireConfirm').textContent = `🤝 採用する（ボケネタ ${req.cost}個）`;
  const cv = document.getElementById('knockCanvas');
  if (cv) {
    const kctx = cv.getContext('2d');
    drawFigureSpotlight(kctx, 96, 96, b.isBoss, true);
    drawFigureStand(kctx, 48, 78, 30, 9, b.isBoss);
    drawSprite(kctx, b.sprite, b.c1, b.c2, 48, 44, 5, false, false, false, true);
  }
  playTone(190, .09, 'triangle', .12); setTimeout(() => playTone(190, .09, 'triangle', .12), 140);
  document.getElementById('knockModal').classList.remove('hidden');
}
function confirmHireMon() {
  const b = knockCurMon; if (!b) return;
  const req = getHireReq(b);
  if (state.neta < req.cost) return alert(`ボケネタが足りません（必要：${req.cost}個）`);
  state.neta -= req.cost;
  state.office[b.id] = { fans: 0, hot: false, job: null };
  if (!state.oshiId) state.oshiId = b.id;
  dismissedKnockIds.delete(b.id); saveState();
  document.getElementById('knockModal').classList.add('hidden'); knockCurMon = null;
  playTone(523, .1, 'triangle', .1); setTimeout(() => playTone(659, .1, 'triangle', .1), 90); setTimeout(() => playTone(784, .22, 'triangle', .11), 180);
  renderAllUI();
  alert(`🎉 ${b.name} がお笑い事務所に入所しました！\n「🏢 事務所」タブから営業へ派遣したり、⭐推しとしてバトルに同行させられます！`);
  setTimeout(() => checkOfficeKnock(false), 200);
}
function getActiveJobCount() { return Object.values(state.office).filter(m => m && m.job).length; }
window.startOfficeJob = function(monId, jobId) {
  const mem = state.office[monId], job = OFFICE_JOBS.find(j => j.id === jobId);
  if (!mem || !job) return;
  if (mem.job) return alert('すでに営業中です！');
  if (getActiveJobCount() >= DEMO_CFG.maxActiveJobs) return alert(`同時営業は最大${DEMO_CFG.maxActiveJobs}体までです！`);
  if (mem.fans < job.reqFans) return alert(`必要ファン数（${job.reqFans.toLocaleString()}人）に達していません！`);
  mem.job = { jobId: job.id, endAt: Date.now() + job.sec * 1000 };
  playTone(520, .1, 'triangle', .09, 760); saveState(); renderOffice();
};
function addFansToMember(monId, amount) {
  const mem = state.office[monId]; if (!mem) return false;
  const before = !!state.cards[monId];
  mem.fans = Math.min(DEMO_CFG.breakFans, mem.fans + amount);
  if (!before && mem.fans >= DEMO_CFG.breakFans) { state.cards[monId] = true; state.richDex[monId] = true; return true; }
  return false;
}
window.claimOfficeJob = function(monId) {
  const mem = state.office[monId], b = B_DATA.find(x => x.id === monId);
  if (!mem || !mem.job || !b || Date.now() < mem.job.endAt) return;
  const job = OFFICE_JOBS.find(j => j.id === mem.job.jobId) || OFFICE_JOBS[0];
  mem.job = null;
  const r = Math.random(), buzz = mem.hot ? 0.70 : 0.22, slip = mem.hot ? 0.05 : 0.18;
  let mult = 1.0, resLabel = '😄 ウケた！（通常）';
  if (r < buzz) { mult = 2.0; resLabel = '🔥 大バズり！！（ファン2倍）'; }
  else if (r > 1 - slip) { mult = 0.5; resLabel = '🥶 ちょいスベり…（ファン0.5倍）'; }
  mem.hot = false;
  const gainFans = Math.round(job.baseFans * mult * (0.9 + Math.random() * 0.2));
  const brokeNow = addFansToMember(monId, gainFans);
  const rewardTxt = job.rewardType === 'neta' ? (state.neta += job.rewardVal, `ボケネタ +${job.rewardVal}個`) : (state.bathTickets += job.rewardVal, `🛁 バスボム券 +${job.rewardVal}枚`);
  saveState(); renderAllUI(); playTone(mult >= 2 ? 880 : 587, .2, 'triangle', .1);
  let msg = `【${b.name}：${job.name} 結果】\n${resLabel}\nファン +${gainFans.toLocaleString()}人（計 ${mem.fans.toLocaleString()}人）\n報酬：${rewardTxt}`;
  if (brokeNow) {
    playTone(523, .12, 'square', .1); setTimeout(() => playTone(784, .12, 'square', .1), 100); setTimeout(() => playTone(1046, .32, 'square', .12), 200);
    msg += `\n\n🎉🎉 大ブレイク達成！！ 🎉🎉\n🃏 美麗トレーディングカード（リッチ図鑑）解放！（全能力+1%永続UP）`;
  }
  alert(msg);
};
function renderOffice() {
  const ids = Object.keys(state.office).map(Number), cardCnt = Object.keys(state.cards).length, waitCnt = getHireCandidates().length;
  const setT = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  setT('officeCount', ids.length); setT('offMemberCnt', ids.length); setT('offCardCnt', cardCnt); setT('offBonusPct', cardCnt);
  const btnK = document.getElementById('btnOpenKnock');
  if (btnK) { btnK.classList.toggle('hidden', waitCnt === 0); setT('knockWaitCnt', waitCnt); }
  const listEl = document.getElementById('officeList'); if (!listEl) return;
  if (ids.length === 0) {
    listEl.innerHTML = `<div style="text-align:center;color:#9ca3af;font-size:13px;padding:18px;line-height:1.6;">まだ事務所所属ボケモンがいません。<br>①「🛁 湯」でフィギュアを入手<br>②バトルで討伐（雑魚${DEMO_CFG.mobKillsNeed}体 / ボス${DEMO_CFG.bossKillsNeed}体）<br>すると入所イベントが発生します！</div>`;
    return;
  }
  const now = Date.now(), activeCnt = getActiveJobCount();
  listEl.innerHTML = ids.map(id => {
    const b = B_DATA.find(x => x.id === id), mem = state.office[id]; if (!b || !mem) return '';
    const rk = getOfficeRank(mem.fans), pct = Math.min(100, Math.floor((mem.fans / DEMO_CFG.breakFans) * 100));
    const isCard = !!state.cards[id], isOshi = state.oshiId === id;
    let jobArea = '';
    if (mem.job) {
      const job = OFFICE_JOBS.find(j => j.id === mem.job.jobId) || OFFICE_JOBS[0], rem = Math.ceil((mem.job.endAt - now) / 1000);
      jobArea = rem <= 0
        ? `<div class="job-status"><span>✨ ${job.name} 完了！</span><button class="job-claim-btn" onclick="claimOfficeJob(${id})">🎉 結果を見る</button></div>`
        : `<div class="job-status"><span>🏃 ${job.name} 営業中…</span><b>残り ${rem}秒</b></div>`;
    } else {
      jobArea = `<div class="job-row">` + OFFICE_JOBS.map(j => {
        const locked = mem.fans < j.reqFans || activeCnt >= DEMO_CFG.maxActiveJobs;
        const sub = mem.fans < j.reqFans ? `🔒${(j.reqFans / 1000).toFixed(0)}k人〜` : `${j.sec}秒`;
        return `<button class="job-btn" ${locked ? 'disabled' : ''} onclick="startOfficeJob(${id},'${j.id}')">${j.name}<br><span style="font-size:10px;color:#93c5fd;">${sub}</span></button>`;
      }).join('') + `</div>`;
    }
    return `<div class="office-card ${isCard ? 'break-done' : ''} ${mem.hot ? 'hot' : ''}">
      <div class="off-head">
        <canvas id="offC_${id}" width="52" height="52" class="pixel-canvas" style="flex-shrink:0;"></canvas>
        <div class="off-info">
          <div class="off-name-row"><span>${b.name}</span><span class="rank-pill ${isCard ? 'star' : ''}">${isCard ? '🃏 大ブレイク' : rk.name}</span>${mem.hot ? '<span class="hot-pill">🔥ノリノリ</span>' : ''}</div>
          <div class="fan-bar-wrap"><div class="fan-bar" style="width:${pct}%"></div></div>
          <div class="fan-meta">ファン ${mem.fans.toLocaleString()} / ${DEMO_CFG.breakFans.toLocaleString()}人 (${pct}%)</div>
        </div>
        <button class="mini-btn" style="${isOshi ? 'background:#be185d;border-color:#f472b6;' : ''}" onclick="setOshiFromOffice(${id})">${isOshi ? '⭐同行中' : '⭐推し'}</button>
      </div>${jobArea}</div>`;
  }).join('');
  ids.forEach(id => {
    const b = B_DATA.find(x => x.id === id), cv = document.getElementById(`offC_${id}`);
    if (b && cv) {
      const octx = cv.getContext('2d');
      drawFigureSpotlight(octx, 52, 52, b.isBoss, true);
      drawFigureStand(octx, 26, 43, 18, 5, b.isBoss);
      drawSprite(octx, b.sprite, b.c1, b.c2, 26, 24, 3, false, false, false, true);
    }
  });
}
window.setOshiFromOffice = id => {
  state.oshiId = id; saveState(); renderAllUI();
  const b = B_DATA.find(x => x.id === id);
  if (b) alert(`⭐「${b.name}」を推しに設定しました！バトル同行＆クリア時ファンUPが有効になります。`);
};

// ===== 4スロット装備＆ステータス＆レベルアップ =====
let activeSlotIdx = 0, levelUpOpen = false, newlyUnlockedSlots = [];
function getSlotEq(slotIdx) {
  if (!isSlotUnlocked(slotIdx)) return null;
  const k = state.slots[slotIdx]; if (!k) return null;
  const [wid, rIdx] = k.split('_').map(Number);
  const w = WEAPONS.find(x => x.id === wid) || WEAPONS[0], r = RARITIES[rIdx] || RARITIES[0];
  return { w, r, rIdx, atk: Math.round(w.baseAtk * r.mult) };
}
function getPS() {
  let sumAtk = 0, cnt = 0;
  for (let i = 0; i < 4; i++) { const eq = getSlotEq(i); if (eq) { sumAtk += eq.atk; cnt++; } }
  const avgAtk = cnt > 0 ? sumAtk / cnt : 10, slotBonus = 1.0 + cnt * 0.17;
  const lvUp = state.lv - 1, b = state.bonus || { hp:0, atk:0, def:0, spd:0 }, cb = getComboTotals();
  const officeMult = 1 + Object.keys(state.cards || {}).length * 0.01;
  const rawAtk = Math.round(avgAtk * slotBonus) + lvUp * 2 + b.atk;
  return {
    maxHp: Math.round((115 + lvUp * 18 + b.hp + cb.hp) * officeMult),
    atk: Math.round(rawAtk * (1 + cb.atkPct) * officeMult),
    def: Math.round((8 + lvUp * 2 + b.def + cb.def) * officeMult),
    spd: 10 + lvUp * 1 + b.spd + cb.spd, cdPct: cb.cdPct, handEq: getSlotEq(0)
  };
}
function getExpNeed(lv) { return Math.floor(80 * Math.pow(1.32, lv - 1)); }
function autoFillUnlockedSlots() {
  const used = new Set();
  for (let i = 0; i < 4; i++) if (isSlotUnlocked(i) && state.slots[i]) used.add(Number(state.slots[i].split('_')[0]));
  for (let i = 0; i < 4; i++) {
    if (isSlotUnlocked(i) && !state.slots[i]) {
      const alt = state.bag.find(b => !used.has(b.wid));
      if (alt) { state.slots[i] = `${alt.wid}_${alt.rIdx}`; used.add(alt.wid); }
    }
  }
}
window.autoEquip = function(mode) {
  if (battleActive) return alert('戦闘中は編成を変更できません！（拠点・クリア後・リタイア後に使えます）');
  const maxSlots = getUnlockedSlotCount(), bestMap = new Map();
  state.bag.forEach(it => { const p = bestMap.get(it.wid); if (!p || it.rIdx > p.rIdx) bestMap.set(it.wid, it); });
  const pool = [...bestMap.values()].map(it => { const w = WEAPONS.find(x => x.id === it.wid), r = RARITIES[it.rIdx]; return { ...it, w, r, atk: Math.round(w.baseAtk * r.mult), key: `${it.wid}_${it.rIdx}` }; });
  const picked = [], usedWids = new Set();
  const addPick = item => { if (!item || usedWids.has(item.wid) || picked.length >= maxSlots) return; picked.push(item); usedWids.add(item.wid); };
  if (mode === 'atk') { [...pool].sort((a, b) => b.atk - a.atk).forEach(addPick); }
  else if (mode === 'combo') {
    MANZAI_COMBOS.filter(c => c.wids.every(id => bestMap.has(id)))
      .map(c => ({ c, score: c.wids.reduce((s, id) => s + pool.find(p => p.wid === id).atk, 0) }))
      .sort((a, b) => b.score - a.score)
      .forEach(ac => { if (picked.length + 2 <= maxSlots && ac.c.wids.every(id => !usedWids.has(id))) ac.c.wids.forEach(id => addPick(pool.find(p => p.wid === id))); });
    [...pool].sort((a, b) => b.atk - a.atk).forEach(addPick);
  } else if (mode === 'balance') {
    (maxSlots === 1 ? ['melee','range'] : maxSlots === 2 ? ['melee','heal','range'] : ['melee','range','heal','guard']).forEach(cat => addPick(pool.filter(p => p.w.cat === cat && !usedWids.has(p.wid)).sort((a, b) => b.atk - a.atk)[0]));
    [...pool].sort((a, b) => b.atk - a.atk).forEach(addPick);
  } else if (mode === 'speed') { [...pool].sort((a, b) => (a.w.cd - b.w.cd) || (b.atk - a.atk)).forEach(addPick); }
  for (let i = 0; i < 4; i++) state.slots[i] = i < picked.length ? picked[i].key : null;
  saveState(); renderAllUI(); playTone(660, .1, 'triangle', .09, 990);
  const activeNames = getActiveCombos().map(c => c.name);
  alert(`【${{ atk:'⚔️ 火力最強', combo:'🤝 コンボ優先', balance:'🛡 バランス', speed:'⚡ 回転重視' }[mode]}】で自動編成！\n装備：${picked.map(p => p.w.name).join(' / ')}` + (activeNames.length ? `\n✨発動コンボ：${activeNames.join('・')}` : ''));
};
function gainExp(amount) {
  state.exp += amount; let gainedLv = 0; const prevSlots = getUnlockedSlotCount();
  while (state.exp >= getExpNeed(state.lv)) { state.exp -= getExpNeed(state.lv); state.lv++; state.pendingLvPts++; gainedLv++; }
  const newSlots = getUnlockedSlotCount();
  if (newSlots > prevSlots) { for (let i = prevSlots; i < newSlots; i++) newlyUnlockedSlots.push(i + 1); autoFillUnlockedSlots(); }
  if (gainedLv > 0) {
    const ps = getPS();
    if (player) { player.maxHp = ps.maxHp; player.hp = Math.min(player.maxHp, player.hp + gainedLv * 25); addTxt(player.x, player.y - 44, `🎉 LEVEL UP! Lv.${state.lv}`, '#fde047', 19); spawnP(player.x, player.y, '#facc15', 24, 180, 5); }
    pushDanmaku('lvup', 2); playTone(523, .1, 'triangle', .1); setTimeout(() => playTone(659, .1, 'triangle', .1), 90); setTimeout(() => playTone(784, .22, 'triangle', .11), 180);
    saveState(); renderAllUI(); openLevelUpModal();
  }
  return gainedLv;
}
function openLevelUpModal() {
  if (state.pendingLvPts <= 0) return;
  levelUpOpen = true; inputDir.up = inputDir.down = inputDir.left = inputDir.right = false;
  document.querySelectorAll('.dpad-btn').forEach(b => b.classList.remove('pressed'));
  document.getElementById('lvupTitle').textContent = `Lv.${state.lv} になった！`;
  const slotMsgEl = document.getElementById('lvupSlotMsg');
  if (slotMsgEl) {
    if (newlyUnlockedSlots.length > 0) { slotMsgEl.textContent = `🔓 武器スロット「枠${newlyUnlockedSlots.join('・枠')}」が解放された！`; slotMsgEl.classList.remove('hidden'); }
    else slotMsgEl.classList.add('hidden');
  }
  document.getElementById('lvupRemain').textContent = `追加強化する能力を1つ選んでください（残り ${state.pendingLvPts}pt）`;
  document.getElementById('levelUpModal').classList.remove('hidden');
}
window.pickLevelBonus = function(stat) {
  if (state.pendingLvPts <= 0) return;
  const adds = { hp:32, atk:5, def:4, spd:3 }, labels = { hp:'❤️最大HP+32', atk:'⚔️攻撃+5', def:'🛡防御+4', spd:'⚡速さ+3' };
  state.bonus[stat] = (state.bonus[stat] || 0) + adds[stat]; state.pendingLvPts--;
  const ps = getPS();
  if (player) { player.maxHp = ps.maxHp; if (stat === 'hp') player.hp = Math.min(player.maxHp, player.hp + Math.round(player.maxHp * 0.3) + adds.hp); addTxt(player.x, player.y - 36, `✨${labels[stat]}!`, '#fde047', 16); }
  playTone(880, .14, 'sine', .1, 1180); saveState(); updateHud();
  if (state.pendingLvPts > 0) document.getElementById('lvupRemain').textContent = `追加強化する能力を1つ選んでください（残り ${state.pendingLvPts}pt）`;
  else { newlyUnlockedSlots = []; levelUpOpen = false; document.getElementById('levelUpModal').classList.add('hidden'); }
};

// ===== 障害物＆迂回AI =====
let obstacles = [], bgScrollX = 0;
function genObstacles(sIdx, waveNum) {
  if (waveNum === 4) { obstacles = [{ x:255, y:50, w:50, h:55 }, { x:255, y:255, w:50, h:55 }]; return; }
  const layouts = [
    [{ x:225, y:125, w:56, h:92 }, { x:395, y:58, w:52, h:64 }],
    [{ x:205, y:62, w:56, h:70 }, { x:285, y:222, w:64, h:66 }],
    [{ x:270, y:135, w:62, h:80 }, { x:155, y:240, w:52, h:56 }, { x:410, y:220, w:52, h:60 }]
  ];
  obstacles = layouts[(sIdx + waveNum) % layouts.length].map(o => ({ ...o }));
}
function pointHitsObs(px, py, rad) {
  if (px < 22 || px > 578 || py < 32 || py > 338) return true;
  for (const o of obstacles) if (px + rad > o.x && px - rad < o.x + o.w && py + rad > o.y && py - rad < o.y + o.h) return true;
  return false;
}
function moveWithAvoidance(e, desiredAng, spd, dt) {
  if (e.bData && e.bData.passWall) { e.x = Math.max(22, Math.min(578, e.x + Math.cos(desiredAng) * spd * dt)); e.y = Math.max(32, Math.min(338, e.y + Math.sin(desiredAng) * spd * dt)); return; }
  const rad = e.rad || 16, probe = rad + 18, s = e.avoidDir || 1;
  const offsets = [0, 0.65 * s, -0.65 * s, 1.25 * s, -1.25 * s, 1.85 * s, -1.85 * s, Math.PI];
  let chosen = desiredAng;
  for (let i = 0; i < offsets.length; i++) {
    const a = desiredAng + offsets[i];
    if (!pointHitsObs(e.x + Math.cos(a) * probe, e.y + Math.sin(a) * probe, rad * 0.85)) { chosen = a; if (i > 0) e.avoidDir = offsets[i] >= 0 ? 1 : -1; break; }
  }
  e.x += Math.cos(chosen) * spd * dt; e.y += Math.sin(chosen) * spd * dt; resolveObs(e, rad);
}
function resolveObs(ent, rad) {
  for (const o of obstacles) {
    const cx = Math.max(o.x, Math.min(ent.x, o.x + o.w)), cy = Math.max(o.y, Math.min(ent.y, o.y + o.h));
    const dx = ent.x - cx, dy = ent.y - cy, d = Math.hypot(dx, dy);
    if (d < rad) { if (d === 0) ent.x -= rad; else { const p = rad - d; ent.x += (dx / d) * p; ent.y += (dy / d) * p; } }
  }
  ent.x = Math.max(22, Math.min(578, ent.x)); ent.y = Math.max(32, Math.min(338, ent.y));
}
function isBlocked(x1, y1, x2, y2) {
  for (let i = 1; i < 14; i++) {
    const t = i / 14, px = x1 + (x2 - x1) * t, py = y1 + (y2 - y1) * t;
    for (const o of obstacles) if (px >= o.x && px <= o.x + o.w && py >= o.y && py <= o.y + o.h) return true;
  }
  return false;
}
function pointSegDist(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy;
  if (l2 === 0) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / l2));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

// ===== バトル状態＆拠点＆推し同行＆爆笑フィーバー =====
const inputDir = { up:false, down:false, left:false, right:false };
let canvas, ctx, curStageIdx = 0, curDiffIdx = 0, viewDiffIdx = 0, curWave = 1;
let waveTimer = 60, spawnTimer = 0, walkTimer = 0, walking = false, battleActive = false, inBase = true, animTime = 0;
let paused = false, timeModeOverride = 'auto', officeTimerTick = 0;
let feverGauge = 0, feverT = 0, feverDanmakuT = 0, shakeT = 0, shakeP = 0, flashT = 0, flashCol = '#fff';
let player, partner = null, enemies = [], texts = [], effects = [], particles = [], aoes = [], bullets = [], zones = [], pBullets = [], eTraps = [], eLasers = [], eZones = [];
let skillCds = [0,0,0,0], skillDurs = [0,0,0,0], skillTicks = [0,0,0,0];

function addFever(amt) {
  if (feverT > 0 || !battleActive || inBase) return;
  const wasReady = feverGauge >= 100; feverGauge = Math.min(100, feverGauge + amt);
  if (!wasReady && feverGauge >= 100) { addTxt(player.x, player.y - 54, '🔥 爆笑フィーバー準備OK!!', '#fde047', 17); playTone(784, .14, 'triangle', .1, 1046); }
}
function activateFever() {
  if (!battleActive || inBase || walking || storyPlaying || levelUpOpen || paused || feverT > 0 || feverGauge < 100) return;
  feverGauge = 0; feverT = 10.0; feverDanmakuT = 0.2;
  for (let i = 0; i < 4; i++) skillCds[i] = Math.min(skillCds[i], 0.1);
  shake(10, .3); flash('#fde047', .2);
  spawnP(player.x, player.y, '#facc15', 30, 220, 6); spawnP(player.x, player.y, '#ec4899', 24, 200, 5);
  addTxt(300, 120, '🔥 大爆笑フィーバー発動！！(CT半減&火力UP)', '#fde047', 19); pushDanmaku('fever', 6);
  playTone(523, .1, 'square', .1); setTimeout(() => playTone(659, .1, 'square', .1), 80); setTimeout(() => playTone(784, .1, 'square', .1), 160); setTimeout(() => playTone(1046, .28, 'square', .12), 240);
  updateHud();
}
function getTimePeriod() {
  if (timeModeOverride !== 'auto') return timeModeOverride;
  const h = new Date().getHours(); return (h >= 6 && h < 17) ? 'day' : (h >= 17 && h < 19) ? 'evening' : 'night';
}
function toggleTimeOverride() {
  const order = ['auto','day','evening','night']; timeModeOverride = order[(order.indexOf(timeModeOverride) + 1) % order.length]; updateHud();
}
function togglePause() {
  if (!battleActive || storyPlaying || levelUpOpen) return;
  paused = !paused;
  if (paused) { inputDir.up = inputDir.down = inputDir.left = inputDir.right = false; document.querySelectorAll('.dpad-btn').forEach(b => b.classList.remove('pressed')); }
  const po = document.getElementById('pauseOverlay'); if (po) po.classList.toggle('hidden', !paused);
  updateHud();
}

window.enterBase = function() {
  inBase = true; battleActive = false; paused = false; walking = false; feverGauge = 0; feverT = 0; partner = null;
  const po = document.getElementById('pauseOverlay'); if (po) po.classList.add('hidden');
  enemies = []; bullets = []; aoes = []; zones = []; pBullets = []; eTraps = []; eLasers = []; eZones = []; danmaku = [];
  const ps = getPS();
  player = { x:260, y:235, rad:16, avoidDir:1, hp:ps.maxHp, maxHp:ps.maxHp, guardT:0, guardCut:0.35, invT:0, reflectT:0, buffT:0, slowT:0, flash:0, swingT:0, lastEq:ps.handEq };
  document.getElementById('stageBanner').textContent = '🏠 ボケモン楽屋（拠点）';
  const next = getNextRecommendedStage(), st = STAGES[next.sIdx], df = DIFFS[next.dIdx];
  const wkHtml = isWeekendLive() ? `<div style="font-size:13px;color:#fde047;margin-top:4px;">🎤 週末お笑いライブ開催中（獲得EXP 1.5倍）</div>` : '';
  const ov = document.getElementById('battleOverlay');
  ov.innerHTML = `<div style="font-size:21px;color:#fde047;">🎭 ボケモン楽屋（拠点）</div>
    <div style="font-size:13px;color:#e2e8f0;margin-top:4px;">装備・ボケ鍋・爆笑の湯・事務所を整えてから出撃しよう！</div>${wkHtml}
    <div class="clear-actions">
      <button class="act-btn next" onclick="startQuest(${next.sIdx},${next.dIdx})">⚔️ 出撃：${st.id}.${st.name}（${df.name}）</button>
      <button class="act-btn bag" onclick="goTab('office')">🏢 事務所</button>
      <button class="act-btn pot" onclick="goTab('pot')">🍲 ボケ鍋</button>
      <button class="act-btn bath" onclick="goTab('bath')">🛁 爆笑の湯</button>
    </div>`;
  ov.classList.remove('hidden');
  renderAllUI();
  setTimeout(() => checkOfficeKnock(false), 250);
};

function shake(p = 6, t = 0.2) { shakeP = Math.max(shakeP, p); shakeT = Math.max(shakeT, t); }
function flash(c = '#fff', t = 0.1) { flashCol = c; flashT = t; }
function spawnP(x, y, col, cnt = 12, sp = 150, sz = 4) {
  for (let i = 0; i < cnt; i++) { const a = Math.random() * 6.28, v = sp * (0.4 + Math.random() * 0.8); particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, col, sz: sz * (0.7 + Math.random() * 0.6), life: 0.4 + Math.random() * 0.3 }); }
}
function addTxt(x, y, text, col = '#fff', sz = 15) { texts.push({ x, y, text, col, sz, life: 0.95 }); }

function startQuest(sIdx, dIdx) {
  if (!isStageUnlocked(sIdx, dIdx)) {
    if (!isDiffUnlocked(dIdx)) return alert(`${DIFFS[dIdx].name}Lvは、${DIFFS[dIdx - 1].name}Lvの全10ステージクリアで解放されます！`);
    return alert(`ステージ${STAGES[sIdx - 1].id}（${STAGES[sIdx - 1].name}）をクリアすると解放されます！`);
  }
  inBase = false; curStageIdx = sIdx; curDiffIdx = dIdx; curWave = 1; bgScrollX = 0; feverGauge = 0; feverT = 0;
  const st = STAGES[sIdx], df = DIFFS[dIdx], ps = getPS();
  document.getElementById('stageBanner').textContent = `${st.id}. ${st.name}（${df.name}）`;
  document.getElementById('battleOverlay').classList.add('hidden'); paused = false;
  const po = document.getElementById('pauseOverlay'); if (po) po.classList.add('hidden');
  player = { x:110, y:180, rad:16, avoidDir:1, hp:ps.maxHp, maxHp:ps.maxHp, guardT:0, guardCut:0.35, invT:0, reflectT:0, buffT:0, slowT:0, flash:0, swingT:0, lastEq:ps.handEq };
  const oshiMon = state.oshiId && state.office[state.oshiId] ? B_DATA.find(b => b.id === state.oshiId) : null;
  partner = oshiMon ? { bData: oshiMon, x: 74, y: 198, cd: 3.5 } : null;
  skillCds = [0.2, 0.5, 0.8, 1.1]; skillDurs = [0,0,0,0]; skillTicks = [0,0,0,0];
  texts = []; effects = []; particles = []; aoes = []; bullets = []; zones = []; pBullets = []; eTraps = []; eLasers = []; eZones = []; danmaku = [];
  startWave(1); battleActive = true; walking = false; renderAllUI();
}
window.startQuest = startQuest;

function makeEnemy(b, x, y, sc, asc, isB) {
  const arc = ARCHETYPES[b.sprite] || ARCHETYPES.slime, met = b.id === 86, bHp = isB ? 230 : 38;
  return {
    bData:b, arc, name:b.name, x, y,
    hp: met ? 15 : Math.round(bHp * sc * arc.hpM), maxHp: met ? 15 : Math.round(bHp * sc * arc.hpM),
    atk: Math.round((isB ? 14 : 7) * asc * arc.atkM), spd: met ? 95 : arc.spd,
    px: isB ? Math.max(4, Math.round(arc.px)) : Math.round(arc.px), rad: isB ? Math.max(22, arc.rad) : arc.rad,
    isBoss: isB, atkCd: 0.6 + Math.random() * 0.6, skillCd: 1.5 + Math.random() * 1.5, bossSpCd: 3.4, bossStep: 0,
    slowT:0, defDeb:0, flash:0, vx:0, vy:0, phase: Math.random() * 6.28, dashT:0, dashAng:0, avoidDir: Math.random() < 0.5 ? 1 : -1
  };
}
function startWave(wNum) {
  curWave = wNum; enemies = []; aoes = []; bullets = []; zones = []; pBullets = []; eTraps = []; eLasers = []; eZones = [];
  genObstacles(curStageIdx, wNum);
  const st = STAGES[curStageIdx], df = DIFFS[curDiffIdx];
  const sc = Math.pow(1.32, curStageIdx) * df.hpM * (0.8 + wNum * 0.12), asc = Math.pow(1.25, curStageIdx) * df.atkM;
  if (wNum < 4) {
    waveTimer = 60; spawnTimer = 0.3; for (let i = 0; i < 4; i++) spawnSurvivalMob();
    addTxt(300, 130, `⚔ WAVE ${wNum}：60秒生き延びろ！`, '#fde047', 20);
  } else {
    waveTimer = 0; const boss = B_DATA.find(b => b.stageId === st.id && b.isBoss);
    enemies.push(makeEnemy(boss, 510, 180, sc, asc, true));
    shake(10, 0.35); flash('#ef4444', 0.16); playTone(150, 0.35, 'sawtooth', 0.12, 90); pushDanmaku('boss', 3);
    addTxt(300, 120, `👑 BOSS決戦！${boss.name}`, '#f87171', 21);
  }
}
function spawnSurvivalMob() {
  const st = STAGES[curStageIdx], df = DIFFS[curDiffIdx], mobs = B_DATA.filter(b => b.stageId === st.id && !b.isBoss), period = getTimePeriod();
  const isNight = (b, idx) => (b.sprite === 'ghost' || b.sprite === 'devil' || b.sprite === 'dragon' || idx >= 5);
  const dayPool = mobs.filter((b, i) => !isNight(b, i)), nightPool = mobs.filter((b, i) => isNight(b, i));
  let pool = mobs;
  if (period === 'day' && dayPool.length && Math.random() < 0.8) pool = dayPool;
  else if (period === 'night' && nightPool.length && Math.random() < 0.8) pool = nightPool;
  const b = pool[Math.floor(Math.random() * pool.length)];
  const sc = Math.pow(1.32, curStageIdx) * df.hpM * (0.75 + curWave * 0.14) * (period === 'night' ? 1.12 : 1.0);
  const asc = Math.pow(1.25, curStageIdx) * df.atkM * (period === 'night' ? 1.1 : 1.0);
  const side = Math.random(); let sx = 572, sy = 42 + Math.random() * 276;
  if (side < 0.2) { sx = 260 + Math.random() * 300; sy = 36; } else if (side < 0.4) { sx = 260 + Math.random() * 300; sy = 328; }
  enemies.push(makeEnemy(b, sx, sy, sc, asc, false));
}
function nearestEnemy() { let b = null, m = 9999; enemies.forEach(e => { const d = Math.hypot(e.x - player.x, e.y - player.y); if (d < m) { m = d; b = e; } }); return b; }

// ===== 武器オート発動＆ダメージ処理 =====
function startWeaponCast(slotIdx) {
  const eq = getSlotEq(slotIdx); if (!eq) return;
  const w = eq.w; player.lastEq = eq; skillDurs[slotIdx] = w.dur || 1.5; skillTicks[slotIdx] = 0;
  addTxt(player.x, player.y - 34, w.word, w.col, 15);
  if (w.id === 7) {
    playTone(840, .2, 'sine', .09, 260);
    const t = nearestEnemy(), tx = t ? t.x : player.x + 150, ty = t ? t.y : player.y;
    const baseDmg = Math.round((getPS().atk * 0.65 + eq.atk * 0.85) * (player.buffT > 0 ? 1.35 : 1) * (feverT > 0 ? 1.3 : 1));
    zones.push({ x:tx, y:ty, r:70, dmg:Math.round(baseDmg * 0.55), tick:0, life:w.dur, col:w.col });
  } else if (w.id === 11) { playTone(280, .18, 'triangle', .09, 440); player.guardT = Math.max(player.guardT, w.dur); player.guardCut = 0.25; effects.push({ type:'box', x:player.x, y:player.y, r:46, life:.4, maxL:.4, col:w.col }); }
  else if (w.id === 12) { playTone(620, .16, 'square', .09, 300); player.guardT = Math.max(player.guardT, w.dur); player.guardCut = 0.3; player.reflectT = Math.max(player.reflectT, w.dur); effects.push({ type:'kanpe', x:player.x + 20, y:player.y, r:68, life:.38, maxL:.38, col:w.col }); }
  else if (w.id === 13) { playTone(360, .2, 'sine', .09, 600); player.invT = Math.max(player.invT, w.dur); effects.push({ type:'ring', x:player.x, y:player.y, r:90, life:.4, maxL:.4, col:w.col }); enemies.forEach(e => { if (Math.hypot(e.x - player.x, e.y - player.y) < 120) e.slowT = 4.0; }); }
  else if (w.id === 14) { playTone(240, .22, 'triangle', .09, 360); player.guardT = Math.max(player.guardT, w.dur); player.guardCut = 0.18; effects.push({ type:'box', x:player.x, y:player.y, r:56, life:.45, maxL:.45, col:w.col }); }
  else if (w.id === 15) { playTone(300, .22, 'sawtooth', .09, 620); player.guardT = Math.max(player.guardT, w.dur); player.guardCut = 0.22; player.buffT = Math.max(player.buffT, w.dur + 1); }
  else if (w.id === 16) { healPlayer(Math.round(player.maxHp * 0.35), w.col); }
  else if (w.id === 17) { playTone(540, .18, 'sine', .09, 780); player.guardT = Math.max(player.guardT, w.dur); player.guardCut = 0.5; }
  else if (w.id === 18) { healPlayer(Math.round(player.maxHp * 0.3), w.col); player.buffT = Math.max(player.buffT, w.dur + 1); }
  else if (w.id === 19) { const lux = Math.random() < 0.35; healPlayer(lux ? player.maxHp : Math.round(player.maxHp * 0.55), w.col, lux ? '✨特上全快！' : null); }
  else if (w.id === 20) { healPlayer(Math.round(player.maxHp * 0.55), w.col); player.buffT = Math.max(player.buffT, w.dur + 1); }
}
function pulseWeaponCast(slotIdx) {
  const eq = getSlotEq(slotIdx); if (!eq) return;
  const ps = getPS(), w = eq.w, baseDmg = Math.round((ps.atk * 0.65 + eq.atk * 0.85) * (player.buffT > 0 ? 1.35 : 1) * (feverT > 0 ? 1.3 : 1));
  const t = nearestEnemy(), ang = t ? Math.atan2(t.y - player.y, t.x - player.x) : 0; player.swingT = 0.18;
  if (w.id === 1) { playTone(540, .09, 'sawtooth', .06, 200); effects.push({ type:'slash', x:player.x + 16, y:player.y, r:72, life:.22, maxL:.22, col:w.col }); hitArea(player.x + 16, player.y, 76, baseDmg * 0.85, w.pierce, 160, false); return 0.55; }
  if (w.id === 2) { playTone(220, .14, 'square', .07, 90); effects.push({ type:'tarai', x:player.x, y:player.y, r:80, life:.28, maxL:.28, col:w.col }); hitArea(player.x, player.y, 82, baseDmg * 0.9, w.pierce, 150, true); return 0.7; }
  if (w.id === 3) { player.buffT = Math.max(player.buffT, 1.5); playTone(720, .06, 'triangle', .06); effects.push({ type:'ring', x:player.x + 18, y:player.y, r:60, life:.16, maxL:.16, col:w.col }); hitArea(player.x + 18, player.y, 66, baseDmg * 0.52, w.pierce, 90, false); return 0.32; }
  if (w.id === 4) { playTone(460, .12, 'sawtooth', .07, 150); effects.push({ type:'slash', x:player.x + 24, y:player.y, r:94, life:.26, maxL:.26, col:w.col }); hitArea(player.x + 24, player.y, 94, baseDmg * 1.15, w.pierce, 220, false); return 0.65; }
  if (w.id === 5) { player.buffT = Math.max(player.buffT, 2.0); playTone(620, .14, 'sawtooth', .07, 260); effects.push({ type:'cross', x:player.x, y:player.y, r:102, life:.3, maxL:.3, col:w.col }); hitArea(player.x, player.y, 102, baseDmg * 1.25, w.pierce, 240, true); return 0.72; }
  if (w.id === 6) { playTone(720, .1, 'sine', .06, 380); pBullets.push({ x:player.x, y:player.y, vx:Math.cos(ang) * 300, vy:Math.sin(ang) * 300, r:16, dmg:Math.round(baseDmg * 0.75), col:w.col, wallPierce:false, life:1.4, hitIds:new Set() }); return 0.55; }
  if (w.id === 8) {
    playTone(920, .12, 'sawtooth', .06, 440);
    const ex = player.x + Math.cos(ang) * 340, ey = player.y + Math.sin(ang) * 340;
    effects.push({ type:'beam', x:player.x, y:player.y, ex, ey, r:12, life:.24, maxL:.24, col:w.col });
    enemies.forEach(e => { if (pointSegDist(e.x, e.y, player.x, player.y, ex, ey) < 24 + e.rad) { const bl = isBlocked(player.x, player.y, e.x, e.y); dmgEnemy(e, Math.round(baseDmg * 0.9 * (bl ? 0.6 : 1)), bl); } });
    return 0.65;
  }
  if (w.id === 9) {
    playTone(980, .12, 'triangle', .06, 360);
    [...enemies].sort(() => Math.random() - 0.5).slice(0, 2).forEach(e => { if (!isBlocked(player.x, player.y, e.x, e.y)) { effects.push({ type:'icicle', x:e.x, y:e.y, r:40, life:.32, maxL:.32, col:w.col }); dmgEnemy(e, Math.round(baseDmg * 0.95), false); e.slowT = 3.5; } });
    return 0.75;
  }
  if (w.id === 10) { playTone(760, .16, 'square', .06, 1050); effects.push({ type:'sonic', x:player.x, y:player.y, r:175, life:.36, maxL:.36, col:w.col }); hitArea(player.x, player.y, 175, baseDmg * 0.85, true, 140, true); return 0.85; }
  if (w.id === 12) { hitArea(player.x + 18, player.y, 70, baseDmg * 0.55, true, 220, false); return 0.9; }
  if (w.id === 15) { effects.push({ type:'sonic', x:player.x, y:player.y, r:105, life:.32, maxL:.32, col:w.col }); hitArea(player.x, player.y, 105, baseDmg * 0.55, false, 240, true); return 1.1; }
  if (w.id === 17) { const h = Math.round(player.maxHp * 0.08); player.hp = Math.min(player.maxHp, player.hp + h); addTxt(player.x, player.y - 30, `+${h}`, '#34d399', 13); return 1.0; }
  if (w.id === 20) { effects.push({ type:'sonic', x:player.x, y:player.y, r:115, life:.35, maxL:.35, col:w.col }); hitArea(player.x, player.y, 115, baseDmg * 0.65, false, 200, true); return 1.2; }
  return 99;
}
function healPlayer(amt, col, customTxt = null) {
  playTone(523, .16, 'sine', .1, 880); player.hp = Math.min(player.maxHp, player.hp + amt);
  effects.push({ type:'ring', x:player.x, y:player.y, r:52, life:.4, maxL:.4, col }); spawnP(player.x, player.y, col, 16, 130, 4);
  addTxt(player.x, player.y - 46, customTxt || `+${amt}`, '#4ade80', 17);
}
function hitArea(cx, cy, rad, dmg, pierce, kb, defDeb) {
  enemies.forEach(e => {
    if (Math.hypot(e.x - cx, e.y - cy) < rad + e.rad * 0.5) {
      const bl = isBlocked(player.x, player.y, e.x, e.y);
      if (bl && !pierce) { addTxt(e.x, e.y - 22, '🧱BLOCK!', '#94a3b8', 13); return; }
      dmgEnemy(e, Math.round(dmg * (bl ? 0.6 : 1) * (e.defDeb > 0 ? 1.3 : 1)), bl);
      const a = Math.atan2(e.y - cy, e.x - cx); e.vx = Math.cos(a) * kb * e.arc.kbM; e.vy = Math.sin(a) * kb * e.arc.kbM;
      if (defDeb) e.defDeb = 5;
    }
  });
}
function dmgEnemy(e, dmg, pierced = false) {
  const act = e.bData.id === 86 ? Math.min(2, dmg) : dmg; e.hp -= act; e.flash = 0.12; addFever(2.2);
  spawnP(e.x, e.y, pierced ? '#7dd3fc' : '#fef08a', 5, 110, 3);
  addTxt(e.x + (Math.random() * 16 - 8), e.y - 20, (pierced ? '貫通-' : '-') + act, pierced ? '#7dd3fc' : '#fef08a', 15);
  if (danmakuCd <= 0 && act >= getPS().atk * 1.25) { danmakuCd = 2.5; pushDanmaku('big', 1); }
}
function dmgPlayer(raw) {
  if (player.invT > 0) { addTxt(player.x, player.y - 30, '✨無敵!', '#818cf8', 14); return; }
  let dmg = Math.max(1, raw - Math.floor(getPS().def * 0.6));
  if (player.guardT > 0) dmg = Math.max(1, Math.round(dmg * player.guardCut));
  player.hp -= dmg; player.flash = 0.15; shake(4, .12); addTxt(player.x, player.y - 26, `-${dmg}`, '#f87171', 16);
  if (danmakuCd <= 0 && Math.random() < 0.35) { danmakuCd = 2.8; pushDanmaku('hurt', 1); }
  if (player.hp <= 0) {
    player.hp = 0; battleActive = false; paused = false; feverT = 0; renderAllUI(); playTone(180, .4, 'sawtooth', .1, 70);
    const ov = document.getElementById('battleOverlay');
    ov.innerHTML = `<div>💀 スベって力尽きた…</div><div class="clear-actions"><button class="act-btn" onclick="startQuest(${curStageIdx},${curDiffIdx})">🔄 もう一回</button><button class="act-btn next" onclick="enterBase()">🏠 拠点へ戻る</button><button class="act-btn pot" onclick="goTab('pot')">🍲 ボケ鍋</button><button class="act-btn bag" onclick="goTab('bag')">⚔️ 装備</button></div>`;
    ov.classList.remove('hidden');
  }
}

// ===== 敵固有技＆全10体ボスユニーク必殺技 =====
function triggerEnemySkill(e, ang, dist) {
  const b = e.bData, st = b.skillType;
  playTone(b.sfxFreq, 0.13, b.sfxWave, 0.055, b.sfxFreq * 0.58); addTxt(e.x, e.y - e.rad - 14, b.skillName + '!', b.c1, 12);
  if (st === 0) bullets.push({ x:e.x, y:e.y, vx:Math.cos(ang) * 215, vy:Math.sin(ang) * 215, dmg:e.atk, col:b.c1, shape:b.atkShape, sz:6, parabola:false, life:2.6 });
  else if (st === 1) [-0.3, 0, 0.3].forEach(da => bullets.push({ x:e.x, y:e.y, vx:Math.cos(ang + da) * 165, vy:Math.sin(ang + da) * 165, dmg:Math.round(e.atk * 0.85), col:b.c1, shape:b.atkShape, sz:5, parabola:false, life:2.6 }));
  else if (st === 2) bullets.push({ x:e.x, y:e.y, vx:Math.cos(ang) * 150, vy:Math.sin(ang) * 150, dmg:Math.round(e.atk * 1.1), col:b.c1, shape:b.atkShape, sz:8, parabola:true, life:2.8 });
  else if (st === 3) eLasers.push({ x:e.x, y:e.y, ex:e.x + Math.cos(ang) * 320, ey:e.y + Math.sin(ang) * 320, t:0.75, maxT:0.75, dmg:Math.round(e.atk * 1.35), col:b.c1 });
  else if (st === 4) { e.dashT = 0.45; e.dashAng = ang; effects.push({ type:'ring', x:e.x, y:e.y, r:28, life:0.25, maxL:0.25, col:b.c1 }); }
  else if (st === 5) { const rad = e.isBoss ? 86 : 64; effects.push({ type:'sonic', x:e.x, y:e.y, r:rad, life:0.38, maxL:0.38, col:b.c1 }); if (dist < rad + 16 && (b.passWall || !isBlocked(e.x, e.y, player.x, player.y))) dmgPlayer(Math.round(e.atk * 1.15)); }
  else if (st === 6) eTraps.push({ x:e.x, y:e.y, r:16, dmg:e.atk, col:b.c1, life:7.5 });
  else if (st === 7) for (let k = 0; k < 6; k++) { const a = ang + k * (Math.PI / 3); bullets.push({ x:e.x, y:e.y, vx:Math.cos(a) * 145, vy:Math.sin(a) * 145, dmg:Math.round(e.atk * 0.8), col:b.c1, shape:b.atkShape, sz:5, parabola:false, life:2.2 }); }
}
function triggerBossSpecial(e, ang) {
  const id = e.bData.id, mode = id === 100 ? [20, 70, 50, 40, 60][e.bossStep++ % 5] : id;
  if (mode === 10) {
    addTxt(e.x, e.y - 40, '❄️ 極寒メガスプラッシュ！', '#38bdf8', 16);
    aoes.push({ x:player.x, y:player.y, r:72, t:1.15, maxT:1.15, dmg:Math.round(e.atk * 1.7), boss:e, zoneType:'ice' });
    eZones.push({ x:e.x, y:e.y, r:65, dmg:Math.round(e.atk * 0.45), tick:0, life:5.5, col:'#38bdf8', type:'ice' }); playTone(420, .25, 'sine', .1, 180);
  } else if (mode === 20) {
    addTxt(e.x, e.y - 40, '⚔️ 大根ソード波動！', '#4ade80', 16);
    [-0.28, 0, 0.28].forEach((da, idx) => setTimeout(() => { if (!battleActive || paused) return; playTone(580, .14, 'sawtooth', .09, 220); bullets.push({ x:e.x, y:e.y, vx:Math.cos(ang + da) * 235, vy:Math.sin(ang + da) * 235, dmg:Math.round(e.atk * 1.35), col:'#4ade80', shape:'sword', sz:14, parabola:true, life:2.4 }); }, idx * 140));
  } else if (mode === 30) {
    addTxt(e.x, e.y - 40, '🥶 絶対零度ブレス！', '#7dd3fc', 16);
    [-0.18, 0.18].forEach(da => eLasers.push({ x:e.x, y:e.y, ex:e.x + Math.cos(ang + da) * 440, ey:e.y + Math.sin(ang + da) * 440, t:0.9, maxT:0.9, dmg:Math.round(e.atk * 1.65), col:'#38bdf8', width:24 })); playTone(320, .3, 'sawtooth', .09, 140);
  } else if (mode === 40) {
    addTxt(e.x, e.y - 40, '🎵 長話・催眠音符！', '#fde047', 16); playTone(523, .14, 'triangle', .1, 659);
    for (let k = -2; k <= 2; k++) { const a = ang + k * 0.24; bullets.push({ x:e.x, y:e.y, vx:Math.cos(a) * 140, vy:Math.sin(a) * 140, baseAng:a, waveAmp:95, wavePhase:k, dmg:Math.round(e.atk * 1.05), col:'#fde047', shape:'note', sz:9, slow:true, parabola:true, life:3.4 }); }
  } else if (mode === 50) {
    addTxt(e.x, e.y - 40, '💥 ピラミッド大爆発！', '#facc15', 16); playTone(180, .25, 'square', .1, 90);
    for (let k = 0; k < 3; k++) { const ox = (k === 0 ? 0 : (Math.random() - 0.5) * 170), oy = (k === 0 ? 0 : (Math.random() - 0.5) * 130); aoes.push({ x:Math.max(45, Math.min(555, player.x + ox)), y:Math.max(45, Math.min(315, player.y + oy)), r:64, t:1.1 + k * 0.35, maxT:1.1 + k * 0.35, dmg:Math.round(e.atk * 1.85), boss:e }); }
  } else if (mode === 60) {
    addTxt(e.x, e.y - 40, '👊 どデカパンチ！！', '#f43f5e', 17); playTone(160, .22, 'sawtooth', .11, 70);
    bullets.push({ x:e.x, y:e.y, vx:Math.cos(ang) * 280, vy:Math.sin(ang) * 280, dmg:Math.round(e.atk * 1.75), col:'#f43f5e', shape:'fist', sz:22, parabola:true, explode:58, life:2.0 });
  } else if (mode === 70) {
    addTxt(e.x, e.y - 40, '🚀 炎上追尾ミサイル！', '#f97316', 16); playTone(440, .2, 'sawtooth', .09, 880);
    [-0.65, 0, 0.65].forEach(da => { const a = ang + da; bullets.push({ x:e.x, y:e.y, vx:Math.cos(a) * 135, vy:Math.sin(a) * 135, dmg:Math.round(e.atk * 1.25), col:'#f97316', shape:'missile', sz:10, homing:true, spd:155, explode:46, parabola:true, life:3.6 }); });
  } else if (mode === 80) {
    addTxt(e.x, e.y - 40, '🔥 キレ丸インフェルノ！', '#ef4444', 16); playTone(220, .3, 'sawtooth', .1, 90);
    for (let k = -2; k <= 2; k++) { const a = ang + k * 0.2; bullets.push({ x:e.x, y:e.y, vx:Math.cos(a) * 190, vy:Math.sin(a) * 190, dmg:Math.round(e.atk * 1.1), col:'#ef4444', shape:'fire', sz:10, parabola:false, life:1.8 }); }
    for (let k = 0; k < 2; k++) eZones.push({ x:Math.max(50, Math.min(550, player.x + (Math.random() - 0.5) * 110)), y:Math.max(50, Math.min(310, player.y + (Math.random() - 0.5) * 90)), r:52, dmg:Math.round(e.atk * 0.55), tick:0, life:5.5, col:'#ef4444', type:'fire' });
  } else if (mode === 90) {
    addTxt(e.x, e.y - 40, '✨ 大御所・黄金レーザー！', '#facc15', 16); playTone(620, .28, 'square', .1, 980);
    [-0.36, 0, 0.36].forEach(da => eLasers.push({ x:e.x, y:e.y, ex:e.x + Math.cos(ang + da) * 460, ey:e.y + Math.sin(ang + da) * 460, t:1.0, maxT:1.0, dmg:Math.round(e.atk * 1.75), col:'#facc15', width:20 }));
  }
}

// ===== ステージクリア =====
function onStageClear() {
  battleActive = false; paused = false; feverT = 0; flash('#fde047', .2); pushDanmaku('clear', 4);
  spawnP(300, 180, '#facc15', 35, 220, 6); spawnP(300, 180, '#f43f5e', 25, 200, 5);
  playTone(523, .12, 'triangle', .1); setTimeout(() => playTone(659, .12, 'triangle', .1), 110); setTimeout(() => playTone(784, .28, 'triangle', .1), 220);

  const p0 = isDiffCleared(0), p1 = isDiffCleared(1), p2 = isDiffCleared(2);
  const st = STAGES[curStageIdx], df = DIFFS[curDiffIdx];
  const gExp = Math.round((25 + curStageIdx * 12) * df.expM * (isWeekendLive() ? 1.5 : 1.0));
  const gNeta = df.neta + Math.floor(curStageIdx / 2) + 2;
  state.neta += gNeta; state.bathTickets += 1; state.cleared[`${st.id}_${curDiffIdx}`] = true;

  let oshiMsg = '';
  if (partner && state.office[partner.bData.id]) {
    const fAdd = Math.round(1800 * df.expM), broke = addFansToMember(partner.bData.id, fAdd);
    state.office[partner.bData.id].hot = true;
    oshiMsg = `<br><span style="color:#f472b6;font-size:13px;">⭐ ${partner.bData.name} ファン +${fAdd.toLocaleString()}人 ＆ 🔥ノリノリ！${broke ? ' 🃏大ブレイク達成！' : ''}</span>`;
  }
  const gainedLv = gainExp(gExp);
  const lvMsg = gainedLv > 0 ? `<br><span style="color:#fde047;font-size:15px;">🎉 LEVEL UP! Lv.${state.lv}</span>` : '';
  const wkMsg = isWeekendLive() ? `<br><span style="color:#fde047;font-size:13px;">🎤 週末ライブボーナス(EXP1.5x)適用！</span>` : '';
  const waitCnt = getHireCandidates().length;
  const knockHint = waitCnt > 0 ? `<br><span style="color:#fbbf24;font-size:13px;">🚪 事務所に ${waitCnt}体の志願者が来ています！（拠点へ戻ろう）</span>` : '';
  let ulMsg = '', trigStory = null;
  if (!p0 && isDiffCleared(0)) { ulMsg = `<br><span style="color:#e2e8f0;font-size:15px;">🥈 学校全制覇！養成所Lv＆銀鍋解放！</span>`; if (!state.seenStories[1]) trigStory = 1; }
  if (!p1 && isDiffCleared(1)) { ulMsg = `<br><span style="color:#facc15;font-size:15px;">🥇 養成所全制覇！舞台Lv＆金鍋解放！</span>`; if (!state.seenStories[2]) trigStory = 2; }
  if (!p2 && isDiffCleared(2)) { ulMsg = `<br><span style="color:#f472b6;font-size:15px;">👑 舞台全制覇！伝説のゴッド芸人！</span>`; if (!state.seenStories[3]) trigStory = 3; }
  saveState(); renderAllUI();

  const nextBtn = curStageIdx < 9
    ? `<button class="act-btn next" onclick="startQuest(${curStageIdx + 1},${curDiffIdx})">▶ 次のステージ</button>`
    : (curDiffIdx < 2 && isDiffUnlocked(curDiffIdx + 1)) ? `<button class="act-btn next" onclick="startQuest(0,${curDiffIdx + 1})">▶ ${DIFFS[curDiffIdx + 1].name}Lvへ！</button>` : '';
  const showOv = () => {
    const ov = document.getElementById('battleOverlay');
    ov.innerHTML = `<div>🏆 BOSS撃破！ステージクリア！<br><span style="font-size:15px;">EXP +${gExp} ／ ネタ +${gNeta} ／ 🛁バスボム券 +1</span>${wkMsg}${oshiMsg}${lvMsg}${ulMsg}${knockHint}</div>
      <div class="clear-actions">${nextBtn}<button class="act-btn" onclick="startQuest(${curStageIdx},${curDiffIdx})">🔄 もう一回</button><button class="act-btn bag" onclick="enterBase()">🏠 拠点へ戻る</button><button class="act-btn pot" onclick="goTab('pot')">🍲 ボケ鍋</button></div>`;
    ov.classList.remove('hidden');
  };
  if (trigStory !== null) setTimeout(() => playStory(trigStory, showOv), 900); else showOv();
}
window.goTab = t => {
  document.querySelectorAll('.tab-btn,.tab-panel').forEach(e => e.classList.remove('active'));
  document.querySelector(`.tab-btn[data-tab="${t}"]`).classList.add('active');
  document.getElementById('tab-' + t).classList.add('active');
  if (t === 'dex') renderDex();
  if (t === 'office') { renderOffice(); checkOfficeKnock(false); }
};

// ===== メインループ =====
let lastT = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now; animTime += dt;
  update(dt); draw(); updateDexPreview(dt);
  officeTimerTick += dt;
  if (officeTimerTick >= 1.0) {
    officeTimerTick = 0;
    const offTab = document.getElementById('tab-office');
    if (offTab && offTab.classList.contains('active') && getActiveJobCount() > 0) renderOffice();
  }
  requestAnimationFrame(loop);
}

function update(dt) {
  shakeT = Math.max(0, shakeT - dt); flashT = Math.max(0, flashT - dt); danmakuCd = Math.max(0, danmakuCd - dt);
  danmaku.forEach(d => d.x -= d.spd * dt); danmaku = danmaku.filter(d => d.x > -260);
  particles.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; p.life -= dt; }); particles = particles.filter(p => p.life > 0);
  effects.forEach(f => f.life -= dt); effects = effects.filter(f => f.life > 0);
  texts.forEach(t => { t.y -= 30 * dt; t.life -= dt; }); texts = texts.filter(t => t.life > 0);
  if (inBase || !battleActive || storyPlaying || levelUpOpen || paused) return;

  if (feverT > 0) { feverT = Math.max(0, feverT - dt); feverDanmakuT -= dt; if (feverDanmakuT <= 0) { feverDanmakuT = 0.85; pushDanmaku('fever', 2); } }
  ambientDanmakuT -= dt; if (ambientDanmakuT <= 0) { ambientDanmakuT = 6 + Math.random() * 5; pushDanmaku('idle', 1); }

  if (walking) {
    walkTimer -= dt; bgScrollX += 240 * dt; obstacles.forEach(o => o.x -= 240 * dt);
    player.x += (110 - player.x) * 4 * dt; player.y += (180 - player.y) * 4 * dt;
    if (partner) { partner.x += (player.x - 36 - partner.x) * 4 * dt; partner.y += (player.y + 16 - partner.y) * 4 * dt; }
    if (walkTimer <= 0) { walking = false; startWave(curWave + 1); }
    updateHud(); return;
  }

  const ps = getPS(), spdRed = Math.min(0.55, (ps.spd - 10) * 0.008 + (ps.cdPct || 0)), feverCdMult = feverT > 0 ? 0.5 : 1.0;
  player.guardT = Math.max(0, player.guardT - dt); player.invT = Math.max(0, player.invT - dt);
  player.reflectT = Math.max(0, player.reflectT - dt); player.buffT = Math.max(0, player.buffT - dt);
  player.slowT = Math.max(0, player.slowT - dt); player.flash = Math.max(0, player.flash - dt); player.swingT = Math.max(0, player.swingT - dt);

  for (let i = 0; i < 4; i++) {
    if (!isSlotUnlocked(i)) continue;
    const eq = getSlotEq(i); if (!eq) continue;
    if (skillDurs[i] > 0) {
      skillDurs[i] -= dt; skillTicks[i] -= dt;
      if (skillTicks[i] <= 0) skillTicks[i] = pulseWeaponCast(i) * (feverT > 0 ? 0.78 : 1.0);
      if (skillDurs[i] <= 0) { skillDurs[i] = 0; skillCds[i] = (eq.w.cd || 3.5) * (1 - spdRed) * feverCdMult; }
    } else if (skillCds[i] > 0) skillCds[i] = Math.max(0, skillCds[i] - dt * (feverT > 0 ? 1.5 : 1.0));
    else { if (eq.w.cat === 'heal') { if (player.hp < player.maxHp * 0.95) startWeaponCast(i); } else if (enemies.length > 0) startWeaponCast(i); }
  }

  if (partner) {
    partner.x += (player.x - 34 - partner.x) * 4.5 * dt; partner.y += (player.y + 18 - partner.y) * 4.5 * dt; partner.cd -= dt;
    const t = nearestEnemy();
    if (partner.cd <= 0 && t) {
      partner.cd = 4.8;
      const ang = Math.atan2(t.y - partner.y, t.x - partner.x), dmg = Math.max(3, Math.round(ps.atk * 0.22));
      pBullets.push({ x:partner.x, y:partner.y, vx:Math.cos(ang) * 260, vy:Math.sin(ang) * 260, r:10, dmg, col:partner.bData.c1, wallPierce:true, life:1.4, hitIds:new Set() });
      playTone(partner.bData.sfxFreq, .08, 'triangle', .045, partner.bData.sfxFreq * 1.2);
      if (Math.random() < 0.45) addTxt(partner.x, partner.y - 22, ['ナイスツッコミ！','援護します！','ウケてますよ！','もう一押し！'][Math.floor(Math.random() * 4)], '#f472b6', 11);
    }
  }

  if (curWave < 4) {
    waveTimer -= dt; spawnTimer -= dt;
    const maxMobs = curWave === 1 ? 8 : curWave === 2 ? 11 : 14, interval = curWave === 1 ? 2.2 : curWave === 2 ? 1.7 : 1.3;
    if (spawnTimer <= 0 && enemies.length < maxMobs) { spawnTimer = interval; spawnSurvivalMob(); }
    if (waveTimer <= 0) {
      waveTimer = 0; enemies.forEach(e => spawnP(e.x, e.y, e.bData.c1, 10, 160, 4));
      enemies = []; bullets = []; aoes = []; zones = []; eTraps = []; eLasers = []; eZones = [];
      player.hp = Math.min(player.maxHp, player.hp + Math.round(player.maxHp * 0.2));
      addTxt(300, 145, `✨ WAVE ${curWave} 生存成功！次のエリアへ！`, '#4ade80', 19); pushDanmaku('big', 2); playTone(660, .16, 'triangle', .1, 920);
      walking = true; walkTimer = 1.6; updateHud(); return;
    }
  }

  const moveSpd = (128 + ps.spd * 1.6) * (player.buffT > 0 ? 1.25 : 1) * (feverT > 0 ? 1.18 : 1) * (player.slowT > 0 ? 0.55 : 1);
  const mx = (inputDir.right ? 1 : 0) - (inputDir.left ? 1 : 0), my = (inputDir.down ? 1 : 0) - (inputDir.up ? 1 : 0), target = nearestEnemy();
  if (mx || my) { const l = Math.hypot(mx, my); player.x += (mx / l) * moveSpd * dt; player.y += (my / l) * moveSpd * dt; resolveObs(player, 16); }
  else if (state.autoMode !== 'off') {
    const dangerAoe = aoes.find(a => Math.hypot(player.x - a.x, player.y - a.y) < a.r + 28);
    if (dangerAoe) moveWithAvoidance(player, Math.atan2(player.y - dangerAoe.y, player.x - dangerAoe.x), moveSpd, dt);
    else if (target) {
      const dx = target.x - player.x, dy = target.y - player.y, d = Math.hypot(dx, dy), ang = Math.atan2(dy, dx);
      if (state.autoMode === 'aggro') { if (d > 38) moveWithAvoidance(player, ang, moveSpd * 0.9, dt); }
      else if (state.autoMode === 'balance') { if (d < 85) moveWithAvoidance(player, ang + Math.PI, moveSpd * 0.85, dt); else if (d > 145) moveWithAvoidance(player, ang, moveSpd * 0.82, dt); else moveWithAvoidance(player, ang + 1.35, moveSpd * 0.45, dt); }
      else if (state.autoMode === 'kite') { if (d < 175) moveWithAvoidance(player, ang + Math.PI, moveSpd * 0.95, dt); else if (d > 265) moveWithAvoidance(player, ang, moveSpd * 0.72, dt); else moveWithAvoidance(player, ang + 1.5, moveSpd * 0.55, dt); }
    }
  }

  for (let i = pBullets.length - 1; i >= 0; i--) {
    const b = pBullets[i]; b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
    if (b.life <= 0 || b.x < 0 || b.x > 600 || b.y < 0 || b.y > 360 || (!b.wallPierce && isBlocked(b.x - b.vx * dt, b.y - b.vy * dt, b.x, b.y))) { pBullets.splice(i, 1); continue; }
    enemies.forEach(e => { if (!b.hitIds.has(e) && Math.hypot(b.x - e.x, b.y - e.y) < b.r + e.rad) { b.hitIds.add(e); dmgEnemy(e, b.dmg, false); } });
  }
  for (let i = zones.length - 1; i >= 0; i--) {
    const z = zones[i]; z.life -= dt; z.tick -= dt;
    if (z.tick <= 0) { z.tick = 0.6; enemies.forEach(e => { if (Math.hypot(e.x - z.x, e.y - z.y) < z.r + e.rad) { dmgEnemy(e, z.dmg, false); e.slowT = 2.0; } }); }
    if (z.life <= 0) zones.splice(i, 1);
  }
  for (let i = eZones.length - 1; i >= 0; i--) {
    const z = eZones[i]; z.life -= dt; z.tick -= dt;
    if (z.tick <= 0) { z.tick = 0.7; if (Math.hypot(player.x - z.x, player.y - z.y) < z.r + 12) { dmgPlayer(z.dmg); if (z.type === 'ice') player.slowT = Math.max(player.slowT, 1.5); } }
    if (z.life <= 0) eZones.splice(i, 1);
  }
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    if (b.homing) {
      const want = Math.atan2(player.y - b.y, player.x - b.x); let cur = Math.atan2(b.vy, b.vx), diff = want - cur;
      while (diff > Math.PI) diff -= 6.283; while (diff < -Math.PI) diff += 6.283;
      cur += Math.max(-2.6 * dt, Math.min(2.6 * dt, diff)); b.vx = Math.cos(cur) * (b.spd || 150); b.vy = Math.sin(cur) * (b.spd || 150);
    }
    let dx = b.vx * dt, dy = b.vy * dt;
    if (b.waveAmp) { const perp = b.baseAng + Math.PI / 2, w = Math.cos(animTime * 7 + b.wavePhase) * b.waveAmp * dt; dx += Math.cos(perp) * w; dy += Math.sin(perp) * w; }
    b.x += dx; b.y += dy; b.life -= dt;
    const hitP = Math.hypot(b.x - player.x, b.y - player.y) < 14 + b.sz;
    const exp = b.life <= 0 || b.x < -20 || b.x > 620 || b.y < -20 || b.y > 380 || (!b.parabola && isBlocked(b.x - dx, b.y - dy, b.x, b.y));
    if (hitP || exp) {
      if (b.explode) { effects.push({ type:'boom', x:b.x, y:b.y, r:b.explode, life:.32, maxL:.32, col:b.col }); spawnP(b.x, b.y, b.col, 14, 160, 4); shake(6, .18); playTone(140, .18, 'sawtooth', .09, 60); if (Math.hypot(player.x - b.x, player.y - b.y) < b.explode + 12) dmgPlayer(b.dmg); }
      else if (hitP) { dmgPlayer(b.dmg); if (b.slow) player.slowT = Math.max(player.slowT, 2.2); }
      bullets.splice(i, 1);
    }
  }
  for (let i = eTraps.length - 1; i >= 0; i--) {
    const tr = eTraps[i]; tr.life -= dt;
    if (Math.hypot(tr.x - player.x, tr.y - player.y) < tr.r + 14) { dmgPlayer(tr.dmg); player.slowT = 2.0; addTxt(player.x, player.y - 40, '罠! 鈍足', '#fbbf24', 13); eTraps.splice(i, 1); continue; }
    if (tr.life <= 0) eTraps.splice(i, 1);
  }
  for (let i = eLasers.length - 1; i >= 0; i--) {
    const ls = eLasers[i]; ls.t -= dt;
    if (ls.t <= 0) {
      effects.push({ type:'beam', x:ls.x, y:ls.y, ex:ls.ex, ey:ls.ey, r:ls.width || 14, life:0.28, maxL:0.28, col:ls.col }); playTone(680, .16, 'sawtooth', .09, 200);
      if (pointSegDist(player.x, player.y, ls.x, ls.y, ls.ex, ls.ey) < (ls.width || 16) + 8) dmgPlayer(ls.dmg);
      eLasers.splice(i, 1);
    }
  }
  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies[i];
    if (e.hp <= 0) {
      const prevK = state.dex[e.bData.id] || 0; state.dex[e.bData.id] = prevK + 1; state.totalKills = (state.totalKills || 0) + 1; addFever(e.isBoss ? 30 : 7);
      const req = getHireReq(e.bData);
      if (state.figures[e.bData.id] && !state.office[e.bData.id] && prevK < req.kills && state.dex[e.bData.id] >= req.kills) addTxt(player.x, player.y - 54, `🚪 ${e.name} 入所条件達成！`, '#fde047', 16);
      else if (prevK === 0) addTxt(player.x, player.y - 50, `👁 目撃記録: No.${String(e.bData.id).padStart(3,'0')}`, '#94a3b8', 13);
      spawnP(e.x, e.y, e.bData.c1, 14, 160, 4); if (e.isBoss) shake(12, .35);
      const period = getTimePeriod(), timeMult = (period === 'night' ? 1.3 : period === 'evening' ? 1.2 : 1.0) * (isWeekendLive() ? 1.5 : 1.0);
      const mobExp = e.bData.id === 86 ? 80 : Math.max(1, Math.round((1 + curStageIdx * 0.6) * DIFFS[curDiffIdx].expM * timeMult));
      enemies.splice(i, 1); gainExp(mobExp); continue;
    }
    e.slowT = Math.max(0, e.slowT - dt); e.defDeb = Math.max(0, e.defDeb - dt); e.flash = Math.max(0, e.flash - dt); e.skillCd -= dt;
    e.x += e.vx * dt; e.y += e.vy * dt; e.vx *= 0.85; e.vy *= 0.85;
    const dx = player.x - e.x, dy = player.y - e.y, d = Math.hypot(dx, dy), ang = Math.atan2(dy, dx), spd = e.spd * (e.slowT > 0 ? 0.35 : 1);
    if (e.dashT > 0) { e.dashT -= dt; moveWithAvoidance(e, e.dashAng, spd * 3.1, dt); }
    else if (e.bData.isRanged) { if (d < 145) moveWithAvoidance(e, ang + Math.PI, spd * 0.95, dt); else if (d > 245) moveWithAvoidance(e, ang, spd * 0.9, dt); else moveWithAvoidance(e, ang + (e.avoidDir * 1.4), spd * 0.45, dt); }
    else if (d > e.rad + 18) { let mAng = ang, mSpd = spd; if (e.bData.sprite === 'slime') mSpd *= (Math.sin(animTime * 6 + e.phase) > 0.2 ? 1.45 : 0.25); else if (e.bData.sprite === 'bug' || e.bData.sprite === 'rabbit') mAng += Math.sin(animTime * 10 + e.phase) * 0.55; moveWithAvoidance(e, mAng, mSpd, dt); }
    else resolveObs(e, e.rad);

    if (e.skillCd <= 0 && (e.bData.isRanged ? d < 340 : d < 165)) { e.skillCd = e.isBoss ? 2.9 : (3.2 + Math.random() * 1.4); triggerEnemySkill(e, ang, d); }
    if (d <= e.rad + 22) {
      e.atkCd -= dt;
      if (e.atkCd <= 0) {
        e.atkCd = e.slowT > 0 ? 1.7 : 1.1;
        if (player.reflectT > 0) { e.vx = -Math.cos(ang) * 280; e.vy = -Math.sin(ang) * 280; dmgEnemy(e, Math.round(ps.atk * 0.6), false); addTxt(e.x, e.y - 20, '反射!', '#f8fafc', 13); }
        else if (e.bData.passWall || !isBlocked(e.x, e.y, player.x, player.y)) dmgPlayer(e.atk);
      }
    }
    if (e.isBoss) { e.bossSpCd -= dt; if (e.bossSpCd <= 0) { e.bossSpCd = e.bData.id === 100 ? 3.5 : 4.2; triggerBossSpecial(e, ang); } }
  }
  for (let i = aoes.length - 1; i >= 0; i--) {
    const w = aoes[i]; w.t -= dt;
    if (w.t <= 0) {
      effects.push({ type:'boom', x:w.x, y:w.y, r:w.r, life:.38, maxL:.38, col:w.zoneType === 'ice' ? '#38bdf8' : '#ef4444' });
      spawnP(w.x, w.y, w.zoneType === 'ice' ? '#7dd3fc' : '#ef4444', 22, 195, 5); shake(9, .25); playTone(130, .22, 'sawtooth', .11, 55);
      if (w.zoneType === 'ice') eZones.push({ x:w.x, y:w.y, r:w.r * 0.85, dmg:Math.round(w.dmg * 0.25), tick:0, life:4.5, col:'#38bdf8', type:'ice' });
      if (Math.hypot(player.x - w.x, player.y - w.y) < w.r + 14) { if (!w.boss.bData.passWall && isBlocked(w.boss.x, w.boss.y, player.x, player.y)) addTxt(player.x, player.y - 30, '🧱壁でガード!', '#93c5fd', 15); else dmgPlayer(w.dmg); }
      aoes.splice(i, 1);
    }
  }
  if (curWave === 4 && enemies.length === 0) onStageClear();
  updateHud();
}

function draw() {
  if (!ctx) return;
  const period = getTimePeriod();
  if (inBase) {
    ctx.fillStyle = '#2d2436'; ctx.fillRect(0, 0, 600, 360);
    ctx.fillStyle = '#3b2f45'; for (let x = 0; x < 600; x += 60) for (let y = 140; y < 360; y += 44) if ((x / 60 + y / 44) % 2 === 0) ctx.fillRect(x, y, 60, 44);
    ctx.fillStyle = '#1e1928'; ctx.fillRect(0, 0, 600, 140);
    ctx.fillStyle = '#7c2d12'; ctx.fillRect(180, 30, 240, 82); ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3; ctx.strokeRect(180, 30, 240, 82);
    ctx.fillStyle = '#fde047'; ctx.font = 'bold 20px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🎭 爆 笑 楽 屋 🎭', 300, 78);
    const bob = Math.round(Math.sin(animTime * 5) * 3), hF = Math.floor(animTime * 4) % 2 === 0 ? 'hero0' : 'hero1';
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(255, 278, 24, 8, 0, 0, 6.28); ctx.fill();
    drawHero(ctx, hF, 255, 248 + bob, 4, false); drawWeaponHand(ctx, getSlotEq(0), 255, 248 + bob, -0.25);
    const oshi = B_DATA.find(b => b.id === state.oshiId);
    if (oshi) { const ob = Math.round(Math.sin(animTime * 6 + 1) * 3); ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(348, 278, 24, 8, 0, 0, 6.28); ctx.fill(); drawSprite(ctx, oshi.sprite, oshi.c1, oshi.c2, 348, 250 + ob, 4, true, false, false, true); }
    if (period === 'evening') { ctx.fillStyle = 'rgba(251,146,60,0.16)'; ctx.fillRect(0, 0, 600, 360); }
    else if (period === 'night') { ctx.fillStyle = 'rgba(15,23,42,0.35)'; ctx.fillRect(0, 0, 600, 360); }
    return;
  }

  const st = STAGES[curStageIdx]; ctx.save();
  if (shakeT > 0) ctx.translate((Math.random() - 0.5) * shakeP * 2, (Math.random() - 0.5) * shakeP * 2);
  ctx.fillStyle = st.bg; ctx.fillRect(0, 0, 600, 360);
  const offX = -(bgScrollX % 80); ctx.fillStyle = 'rgba(255,255,255,0.06)';
  for (let x = offX - 80; x < 680; x += 40) for (let y = 0; y < 360; y += 40) if ((Math.floor((x - offX) / 40) + y / 40) % 2 === 0) ctx.fillRect(x, y, 40, 40);
  if ((walking && curWave === 3) || curWave === 4) {
    const rx = walking ? Math.max(0, 600 - (1.6 - walkTimer) * 400) : 0;
    ctx.fillStyle = 'rgba(185,28,28,0.45)'; ctx.fillRect(rx, 130, 600 - rx, 100);
    ctx.fillStyle = 'rgba(250,204,21,0.5)'; ctx.fillRect(rx, 130, 600 - rx, 5); ctx.fillRect(rx, 225, 600 - rx, 5);
  }
  obstacles.forEach(o => {
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(o.x + 4, o.y + 6, o.w, o.h);
    ctx.fillStyle = st.oc; ctx.fillRect(o.x, o.y, o.w, o.h); ctx.fillStyle = st.ot; ctx.fillRect(o.x, o.y, o.w, 12);
    ctx.strokeStyle = '#111827'; ctx.lineWidth = 2; ctx.strokeRect(o.x, o.y, o.w, o.h);
  });
  zones.forEach(z => { ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, 6.28); ctx.fillStyle = z.col + '33'; ctx.fill(); ctx.strokeStyle = z.col; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = '#e0f2fe'; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('❄️寒っ…', z.x, z.y + 4); });
  eZones.forEach(z => { ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, 6.28); ctx.fillStyle = z.type === 'fire' ? 'rgba(239,68,68,0.32)' : 'rgba(56,189,248,0.32)'; ctx.fill(); ctx.strokeStyle = z.col; ctx.lineWidth = 2.5; ctx.stroke(); ctx.fillStyle = '#fff'; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(z.type === 'fire' ? '🔥炎上' : '❄️凍結', z.x, z.y + 5); });
  eTraps.forEach(tr => { ctx.beginPath(); ctx.arc(tr.x, tr.y, tr.r, 0, 6.28); ctx.fillStyle = tr.col + '55'; ctx.fill(); ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = '#fff'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('⚠', tr.x, tr.y + 4); });
  eLasers.forEach(ls => { ctx.save(); ctx.strokeStyle = 'rgba(239,68,68,0.8)'; ctx.lineWidth = (ls.width || 12) * 0.25; ctx.setLineDash([8, 6]); ctx.beginPath(); ctx.moveTo(ls.x, ls.y); ctx.lineTo(ls.ex, ls.ey); ctx.stroke(); ctx.restore(); });
  aoes.forEach(w => { const p = 1 - w.t / w.maxT; ctx.beginPath(); ctx.arc(w.x, w.y, w.r, 0, 6.28); ctx.fillStyle = 'rgba(239,68,68,0.24)'; ctx.fill(); ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 3; ctx.stroke(); ctx.beginPath(); ctx.arc(w.x, w.y, w.r * p, 0, 6.28); ctx.fillStyle = 'rgba(239,68,68,0.4)'; ctx.fill(); });
  pBullets.forEach(b => { ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 6.28); ctx.strokeStyle = b.col; ctx.lineWidth = 4; ctx.stroke(); });
  bullets.forEach(b => drawBulletShape(ctx, b));
  effects.forEach(f => {
    const r = f.life / f.maxL; ctx.save(); ctx.globalAlpha = Math.max(0, r);
    if (f.type === 'kanpe') { ctx.fillStyle = '#fff'; ctx.strokeStyle = '#111'; ctx.lineWidth = 4; ctx.fillRect(f.x - 25, f.y - 28, 70, 46); ctx.strokeRect(f.x - 25, f.y - 28, 70, 46); ctx.fillStyle = '#dc2626'; ctx.font = 'bold 17px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('巻いて！', f.x + 10, f.y + 2); }
    else if (f.type === 'beam') { ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.ex, f.ey); ctx.strokeStyle = f.col; ctx.lineWidth = (f.r || 16) * r; ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = (f.r || 16) * 0.35 * r; ctx.stroke(); }
    else if (f.type === 'cross') { ctx.strokeStyle = f.col; ctx.lineWidth = 14 * r; ctx.beginPath(); ctx.moveTo(f.x - f.r, f.y); ctx.lineTo(f.x + f.r, f.y); ctx.moveTo(f.x, f.y - f.r); ctx.lineTo(f.x, f.y + f.r); ctx.stroke(); }
    else if (f.type === 'icicle') { ctx.fillStyle = f.col; ctx.beginPath(); ctx.moveTo(f.x, f.y - 42); ctx.lineTo(f.x - 16, f.y + 12); ctx.lineTo(f.x + 16, f.y + 12); ctx.closePath(); ctx.fill(); }
    else if (f.type === 'tarai') { ctx.fillStyle = f.col; ctx.fillRect(f.x - 28, f.y - 16, 56, 24); ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (1.2 - r * .4), 0, 6.28); ctx.strokeStyle = f.col; ctx.lineWidth = 7 * r; ctx.stroke(); }
    else if (f.type === 'slash') { ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (1.15 - r * .3), -1.4, 1.4); ctx.strokeStyle = f.col; ctx.lineWidth = 14 * r; ctx.stroke(); }
    else if (f.type === 'sonic') { for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (.35 + k * .3) * (1.2 - r * .3), 0, 6.28); ctx.strokeStyle = f.col; ctx.lineWidth = 4 * r; ctx.stroke(); } }
    else if (f.type === 'box') { ctx.strokeStyle = f.col; ctx.lineWidth = 6; ctx.strokeRect(f.x - 30, f.y - 30, 60, 60); }
    else { ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (1.2 - r * .4), 0, 6.28); ctx.fillStyle = f.col + '44'; ctx.fill(); ctx.strokeStyle = f.col; ctx.lineWidth = 4 * r; ctx.stroke(); }
    ctx.restore();
  });

  if (partner) {
    const pb = Math.round(Math.sin(animTime * 9 + 1) * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(partner.x, partner.y + 13, 12, 4, 0, 0, 6.28); ctx.fill();
    drawSprite(ctx, partner.bData.sprite, partner.bData.c1, partner.bData.c2, partner.x, partner.y + pb, 2, false, false, false, true);
    ctx.fillStyle = '#f472b6'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('⭐推し', partner.x, partner.y - 16);
  }
  const walkSpd = walking ? 14 : 9, bob = Math.round(Math.sin(animTime * walkSpd) * 2), hF = Math.floor(animTime * (walking ? 10 : 5)) % 2 === 0 ? 'hero0' : 'hero1';
  if (player) {
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(player.x, player.y + 21, 16, 6, 0, 0, 6.28); ctx.fill();
    if (feverT > 0) { ctx.beginPath(); ctx.arc(player.x, player.y, 26 + Math.sin(animTime * 16) * 4, 0, 6.28); ctx.strokeStyle = '#fde047'; ctx.lineWidth = 4; ctx.stroke(); }
    drawHero(ctx, hF, player.x, player.y + bob, 3, player.flash > 0);
    drawWeaponHand(ctx, player.lastEq || getSlotEq(0), player.x, player.y + bob, player.swingT > 0 ? Math.sin(player.swingT * 24) * 1.2 : -0.25);
    if (player.guardT > 0 || player.invT > 0) { ctx.beginPath(); ctx.arc(player.x, player.y, 30, 0, 6.28); ctx.strokeStyle = player.invT > 0 ? '#c084fc' : '#60a5fa'; ctx.lineWidth = 4; ctx.stroke(); }
    drawHp(player.x, player.y - 30, 44, player.hp / player.maxHp, '#4ade80');
  }
  enemies.forEach((e, i) => {
    const eb = Math.round(Math.sin(animTime * 7 + i) * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(e.x, e.y + e.rad + 2, e.rad, 5, 0, 0, 6.28); ctx.fill();
    drawSprite(ctx, e.bData.sprite, e.bData.c1, e.bData.c2, e.x, e.y + eb, e.px, true, e.flash > 0, false, true);
    if (e.slowT > 0) { ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3; ctx.strokeRect(e.x - e.rad, e.y - e.rad, e.rad * 2, e.rad * 2); }
    drawHp(e.x, e.y - e.rad - 10, e.rad * 2 + 8, e.hp / e.maxHp, '#f87171');
    ctx.fillStyle = '#fff'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(e.name + (e.bData.passWall ? '👻' : ''), e.x, e.y + e.rad + 14);
  });
  particles.forEach(p => { ctx.fillStyle = p.col; ctx.fillRect(p.x - p.sz / 2, p.y - p.sz / 2, p.sz, p.sz); });
  texts.forEach(t => { ctx.font = `bold ${t.sz}px sans-serif`; ctx.textAlign = 'center'; ctx.fillStyle = '#000'; ctx.fillText(t.text, t.x + 1.5, t.y + 1.5); ctx.fillStyle = t.col; ctx.fillText(t.text, t.x, t.y); });

  if (period === 'evening') { ctx.fillStyle = 'rgba(251,146,60,0.18)'; ctx.fillRect(0, 0, 600, 360); }
  else if (period === 'night') { ctx.fillStyle = 'rgba(15,23,42,0.42)'; ctx.fillRect(0, 0, 600, 360); }
  if (feverT > 0) { ctx.strokeStyle = `hsl(${(animTime * 220) % 360}, 95%, 60%)`; ctx.lineWidth = 8; ctx.strokeRect(4, 4, 592, 352); }

  ctx.save(); ctx.globalAlpha = 0.88; ctx.textAlign = 'left';
  danmaku.forEach(d => { ctx.font = `bold ${d.sz}px sans-serif`; ctx.strokeStyle = 'rgba(0,0,0,0.85)'; ctx.lineWidth = 3; ctx.strokeText(d.text, d.x, d.y); ctx.fillStyle = d.col; ctx.fillText(d.text, d.x, d.y); });
  ctx.restore();
  if (flashT > 0) { ctx.fillStyle = flashCol; ctx.globalAlpha = flashT * 1.8; ctx.fillRect(0, 0, 600, 360); }
  ctx.restore();
}
function drawHp(cx, y, w, r, col) { ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.fillRect(cx - w / 2, y, w, 6); ctx.fillStyle = col; ctx.fillRect(cx - w / 2, y, w * Math.max(0, r), 6); }

// ===== ボケ鍋＆爆笑の湯（フィギュアガチャ）＆VER別フリマ交換 =====
function rollR(tbl) { let r = Math.random() * 100, a = 0; for (const [i, p] of tbl) { a += p; if (r <= a) return i; } return tbl[tbl.length - 1][0]; }
function cookPot(pt) {
  if (pt === 'silver' && !isDiffCleared(0)) return alert(`銀鍋は学校Lv全10ステージクリアで解放！（現在 ${getClearedCnt(0)}/10）`);
  if (pt === 'gold' && !isDiffCleared(1)) return alert(`金鍋は養成所Lv全10ステージクリアで解放！（現在 ${getClearedCnt(1)}/10）`);
  let cN = 0, cT = 0, cnt = 1, tbl = [];
  if (pt === 'bronze') { cN = 3; tbl = [[0,65],[1,28],[2,7]]; }
  if (pt === 'silver') { cN = 5; tbl = [[1,45],[2,40],[3,13],[4,2]]; }
  if (pt === 'gold')   { cN = 10; tbl = [[2,50],[3,39.5],[4,10],[5,0.5]]; }
  if (pt === 'rainbow1')  { cT = 1000; tbl = [[4,99.25],[5,0.75]]; }
  if (pt === 'rainbow10') { cT = 10000; cnt = 10; tbl = [[4,99],[5,1]]; }
  if (state.neta < cN) return alert(`ボケネタが足りません（必要：${cN}個）`);
  if (state.tickets < cT) return alert(`演芸チケットが足りません（必要：${cT}枚）`);
  state.neta -= cN; state.tickets -= cT;
  const res = []; let maxR = 0;
  for (let i = 0; i < cnt; i++) {
    const rIdx = rollR(tbl), w = WEAPONS[Math.floor(Math.random() * WEAPONS.length)]; maxR = Math.max(maxR, rIdx);
    const ex = state.bag.some(b => b.wid === w.id && b.rIdx === rIdx); let conv = 0;
    if (ex) { conv = RARITIES[rIdx].ticket; state.tickets += conv; } else state.bag.push({ wid:w.id, rIdx });
    res.push({ w, r:RARITIES[rIdx], rIdx, conv });
  }
  saveState(); renderAllUI(); playPotGacha(res, maxR);
}
function playPotGacha(res, maxR) {
  const m = document.getElementById('gachaModal'), st = document.getElementById('gachaStage'), sm = document.getElementById('gachaSteam'), po = document.getElementById('gachaPotEmoji'), ci = document.getElementById('gachaCutin'), re = document.getElementById('gachaResult'), bc = document.getElementById('btnCloseGacha');
  m.classList.remove('hidden'); st.className = 'gacha-stage'; ci.classList.add('hidden'); re.classList.add('hidden'); bc.classList.add('hidden');
  po.textContent = '🍲'; po.className = 'gacha-pot shake-light';
  const up = maxR >= 4 && Math.random() < 0.35, sms = ['💨','🟢💨','🔵✨','🟣⚡','🌟🔥','🌈👑'];
  sm.textContent = up ? '💨' : sms[maxR]; playTone(220, .25, 'triangle', .08, 330);
  setTimeout(() => { if (maxR >= 3) po.className = 'gacha-pot shake-heavy'; if (maxR === 5 || up) { ci.textContent = maxR === 5 ? 'なんでやねん！！！' : 'ちょっと待ったぁ！！'; ci.classList.remove('hidden'); playTone(180, .12, 'sawtooth', .14, 880); } }, 650);
  setTimeout(() => {
    ci.classList.add('hidden'); po.className = 'gacha-pot'; po.textContent = maxR === 5 ? '👑' : (maxR >= 4 ? '✨' : '🎁');
    sm.textContent = sms[maxR]; st.classList.add('fx-' + RARITIES[maxR].id);
    if (maxR >= 4) { playTone(523, .12, 'square', .1); setTimeout(() => playTone(659, .12, 'square', .1), 100); setTimeout(() => playTone(784, .12, 'square', .1), 200); setTimeout(() => playTone(1046, .35, 'square', .12), 300); }
    else playTone(440 + maxR * 110, .2, 'triangle', .1);
    re.innerHTML = `<div style="margin-bottom:8px;font-weight:bold;font-size:17px;" class="${RARITIES[maxR].cls}">「${RARITIES[maxR].msg}」</div>` +
      res.map(i => `<div class="res-card">${getCatBadge(i.w.cat)}<b class="${i.r.cls}">[${i.r.name}] ${i.w.name}</b><div style="font-size:13px;color:#cbd5e1;">攻撃+${Math.round(i.w.baseAtk * i.r.mult)} ／ 発動:${i.w.dur}s CT:${i.w.cd}s</div>${i.conv ? `<div style="font-size:13px;color:#fbbf24;">被り変換 → 🎫+${i.conv}枚</div>` : `<div style="font-size:13px;color:#4ade80;">✨ NEW! 装備袋に追加</div>`}</div>`).join('');
    re.classList.remove('hidden'); bc.classList.remove('hidden');
  }, maxR === 5 || up ? 1450 : 900);
}

function isBathVerUnlocked(verObj) { return verObj.stages.every(sId => isStageClearedAny(sId)); }
window.rollBathBomb = function(verNum) {
  const vObj = BATH_VERS.find(v => v.ver === verNum);
  if (!vObj || !isBathVerUnlocked(vObj)) return alert(`ステージ${vObj.stages.join('・')}をクリアすると解放されます！`);
  if (state.bathTickets < 5) return alert('バスボムチケットが足りません（必要：5枚）');
  state.bathTickets -= 5;
  const pool = B_DATA.filter(b => b.ver === verNum), bosses = pool.filter(b => b.isBoss), normals = pool.filter(b => !b.isBoss);
  const roll = Math.random() * 100;
  let hit = roll < 1.0 ? bosses[0] : roll < 2.0 ? (bosses[1] || bosses[0]) : normals[Math.floor(Math.random() * normals.length)];
  const isDup = !!state.figures[hit.id]; let dupFanMsg = '';
  if (isDup) {
    state.fleaTickets[verNum] = (state.fleaTickets[verNum] || 0) + 1;
    if (state.office[hit.id] && !state.cards[hit.id]) { const broke = addFansToMember(hit.id, 3000); dupFanMsg = ` ＋ ファン+3,000人${broke ? '（🃏大ブレイク！）' : ''}`; }
  } else state.figures[hit.id] = true;
  saveState(); renderAllUI();

  const m = document.getElementById('gachaModal'), st = document.getElementById('gachaStage'), sm = document.getElementById('gachaSteam'), po = document.getElementById('gachaPotEmoji'), ci = document.getElementById('gachaCutin'), re = document.getElementById('gachaResult'), bc = document.getElementById('btnCloseGacha');
  m.classList.remove('hidden'); st.className = 'gacha-stage'; ci.classList.add('hidden'); re.classList.add('hidden'); bc.classList.add('hidden');
  po.textContent = '🛁'; po.className = 'gacha-pot shake-light'; sm.textContent = hit.isBoss ? '🌈🫧🐥🐥🐥🫧🌈' : '🫧🫧♨️🫧🫧';
  playTone(300, .25, 'sine', .09, 520);
  setTimeout(() => { if (hit.isBoss) { po.className = 'gacha-pot shake-heavy'; ci.textContent = '🌈 アヒル大量発生！！超激レア！！ 🐥'; ci.classList.remove('hidden'); playTone(523, .14, 'square', .12, 1046); } }, 600);
  setTimeout(() => {
    ci.classList.add('hidden'); po.className = 'gacha-pot'; po.textContent = hit.isBoss ? '🐥👑🐥' : '✨🛁✨';
    st.classList.add(hit.isBoss ? 'fx-bath-boss' : 'fx-bath-normal'); playTone(hit.isBoss ? 880 : 587, .28, 'triangle', .11);
    const req = getHireReq(hit), curK = state.dex[hit.id] || 0;
    const hireGuide = state.office[hit.id] ? '🏢 事務所所属済' : curK >= req.kills ? '🚪 事務所入所OK！（閉じると面接開始）' : `あと ${req.kills - curK}体倒すと事務所に志願！`;
    re.innerHTML = `<div style="font-size:16px;font-weight:bold;color:${hit.isBoss ? '#facc15' : '#7dd3fc'};margin-bottom:6px;">${hit.isBoss ? '👑 超激レア（1%）フィギュア降臨！' : '♨️ シュワッとフィギュア出現！'}</div>
      <div class="res-card"><canvas id="gachaFigC" width="76" height="76" class="pixel-canvas" style="margin:2px auto;display:block;"></canvas><div><b style="font-size:17px;">No.${String(hit.id).padStart(3,'0')} ${hit.name}</b></div><div style="font-size:12px;color:#cbd5e1;margin-top:3px;">${hit.desc}</div><div style="font-size:12px;color:#7dd3fc;margin-top:4px;">${hireGuide}</div>${isDup ? `<div style="font-size:13px;color:#fbbf24;margin-top:4px;">被り変換 → 🏷 フリマチケットVER.${verNum} +1枚${dupFanMsg}</div>` : `<div style="font-size:13px;color:#4ade80;margin-top:4px;">✨ NEW! フィギュア図鑑に登録！</div>`}</div>`;
    re.classList.remove('hidden'); bc.classList.remove('hidden');
    const fc = document.getElementById('gachaFigC');
    if (fc) {
      const fctx = fc.getContext('2d');
      drawFigureSpotlight(fctx, 76, 76, hit.isBoss, true);
      drawFigureStand(fctx, 38, 63, 26, 7, hit.isBoss);
      drawSprite(fctx, hit.sprite, hit.c1, hit.c2, 38, 35, 4, false, false, false, true);
    }
  }, hit.isBoss ? 1400 : 850);
};

// ===== 🏷 フリマ交換所（同じVER専用） =====
let curFleaVer = 1;
window.openFleaModal = function(verNum) {
  const vObj = BATH_VERS.find(v => v.ver === verNum);
  if (!vObj || !isBathVerUnlocked(vObj)) return alert(`ステージ${vObj.stages.join('・')}をクリアすると解放されます！`);
  curFleaVer = verNum;
  renderFleaModal();
  document.getElementById('fleaModal').classList.remove('hidden');
};
function renderFleaModal() {
  const cnt = state.fleaTickets[curFleaVer] || 0;
  document.getElementById('fleaTitle').textContent = `🏷 フリマ交換所 VER.${curFleaVer}`;
  document.getElementById('fleaInfo').textContent = `所持フリマチケット VER.${curFleaVer}：${cnt}枚（一般：${DEMO_CFG.fleaNormalCost}枚 ／ ボス：${DEMO_CFG.fleaBossCost}枚）`;
  const pool = B_DATA.filter(b => b.ver === curFleaVer);
  document.getElementById('fleaList').innerHTML = pool.map(b => {
    const owned = !!state.figures[b.id];
    const cost = b.isBoss ? DEMO_CFG.fleaBossCost : DEMO_CFG.fleaNormalCost;
    const canBuy = !owned && cnt >= cost;
    return `<div class="flea-item ${b.isBoss ? 'boss' : ''} ${owned ? 'owned' : ''}">
      <canvas id="fleaC_${b.id}" width="44" height="44" class="pixel-canvas" style="flex-shrink:0;"></canvas>
      <div class="flea-item-info">
        <div class="flea-item-name">No.${String(b.id).padStart(3,'0')} ${b.name}${b.isBoss ? ' 👑BOSS' : ''}</div>
        <div class="flea-item-sub">${owned ? '✅ フィギュア所持済' : `未解放 ／ 必要：フリマ券VER.${curFleaVer} ${cost}枚`}</div>
      </div>
      <button class="flea-buy-btn" ${canBuy ? '' : 'disabled'} onclick="buyFleaFigure(${b.id})">${owned ? '所持済' : `🏷 ${cost}枚交換`}</button>
    </div>`;
  }).join('');
  pool.forEach(b => {
    const cv = document.getElementById(`fleaC_${b.id}`);
    if (cv) {
      const fctx = cv.getContext('2d');
      drawFigureSpotlight(fctx, 44, 44, b.isBoss, true);
      drawFigureStand(fctx, 22, 37, 15, 4, b.isBoss);
      drawSprite(fctx, b.sprite, b.c1, b.c2, 22, 20, 3, false, false, false, true);
    }
  });
}
window.buyFleaFigure = function(monId) {
  const b = B_DATA.find(x => x.id === monId);
  if (!b || b.ver !== curFleaVer || state.figures[b.id]) return;
  const cost = b.isBoss ? DEMO_CFG.fleaBossCost : DEMO_CFG.fleaNormalCost;
  const cnt = state.fleaTickets[curFleaVer] || 0;
  if (cnt < cost) return alert(`フリマチケット VER.${curFleaVer} が足りません（必要：${cost}枚）`);
  if (!confirm(`フリマチケット VER.${curFleaVer} を ${cost}枚 使って\n「No.${String(b.id).padStart(3,'0')} ${b.name}」のフィギュアを解放しますか？`)) return;
  state.fleaTickets[curFleaVer] -= cost;
  state.figures[b.id] = true;
  playTone(587, .12, 'triangle', .1); setTimeout(() => playTone(880, .2, 'triangle', .1), 100);
  saveState(); renderAllUI(); renderFleaModal();
  const req = getHireReq(b), curK = state.dex[b.id] || 0;
  const msg = curK >= req.kills ? '討伐条件も達成済のため、フリマ画面を閉じると事務所へ志願にやってきます！' : `バトルであと ${req.kills - curK}体 倒すと事務所へ志願にやってきます！`;
  alert(`🎉「${b.name}」のフィギュアを手に入れました！\n${msg}`);
};

// ===== 🔓 図鑑全解放（デモボタン） =====
function demoUnlockAllDex() {
  if (!confirm('【デモ機能】全100種のボケモンを「フィギュア・討伐条件・事務所所属・美麗トレカ」まですべて解放しますか？')) return;
  B_DATA.forEach(b => {
    const req = getHireReq(b);
    state.figures[b.id] = true;
    state.dex[b.id] = Math.max(state.dex[b.id] || 0, req.kills);
    const prev = state.office[b.id];
    state.office[b.id] = { fans: DEMO_CFG.breakFans, hot: prev ? !!prev.hot : false, job: prev ? prev.job : null };
    state.cards[b.id] = true;
    state.richDex[b.id] = true;
  });
  if (!state.oshiId) state.oshiId = 1;
  playTone(523, .1, 'square', .1); setTimeout(() => playTone(659, .1, 'square', .1), 90);
  setTimeout(() => playTone(784, .1, 'square', .1), 180); setTimeout(() => playTone(1046, .28, 'square', .11), 270);
  saveState(); renderAllUI();
  alert('🔓 デモ解放完了！全100種のフィギュア・事務所メンバー・🃏美麗トレカを確認できます！');
}

// ===== フィギュア＆トレカ図鑑 =====
let dexCurMon = null, dexPrevBullets = [], dexPrevFx = [], dexPrevDash = 0;
function renderDex() {
  const fl = document.getElementById('dexFilter').value;
  const figCnt = Object.keys(state.figures).length, cardCnt = Object.keys(state.cards).length;
  document.getElementById('dexCount').textContent = figCnt;
  document.getElementById('dexProgress').textContent = `${figCnt}/100`;
  document.getElementById('dexRichProgress').textContent = `${cardCnt}/100`;
  const list = fl === 'all' ? B_DATA : B_DATA.filter(b => b.stageId === +fl);
  document.getElementById('dexGrid').innerHTML = list.map(b => {
    const hasFig = !!state.figures[b.id], inOff = !!state.office[b.id], hasCard = !!state.cards[b.id], isOshi = state.oshiId === b.id, kills = state.dex[b.id] || 0;
    return `<div class="dex-card ${b.isBoss ? 'boss' : ''} ${hasFig ? '' : 'locked'}" onclick="openDex(${b.id})">
      ${isOshi ? '<span class="dex-rich-badge" style="left:6px;right:auto;" title="推し">⭐</span>' : ''}
      ${hasCard ? '<span class="dex-rich-badge" title="トレカ化済">🃏</span>' : inOff ? '<span class="dex-rich-badge" title="事務所所属">🏢</span>' : ''}
      <div class="dex-no">No.${String(b.id).padStart(3, '0')}${b.isBoss ? ' 👑' : ''}</div>
      <canvas id="dexC_${b.id}" width="52" height="52" class="pixel-canvas"></canvas>
      <div class="dex-name">${hasFig ? b.name : (kills > 0 ? `？？？(討伐${kills})` : '？？？')}</div>
    </div>`;
  }).join('');
  list.forEach(b => {
    const c = document.getElementById(`dexC_${b.id}`); if (!c) return;
    const dctx = c.getContext('2d'), hasFig = !!state.figures[b.id];
    drawFigureSpotlight(dctx, 52, 52, b.isBoss, hasFig);
    if (hasFig) drawFigureStand(dctx, 26, 43, 18, 5, b.isBoss);
    drawSprite(dctx, b.sprite, b.c1, b.c2, 26, 24, 3, false, false, !hasFig, true);
  });
}
window.openDex = id => {
  const b = B_DATA.find(x => x.id === id); if (!b) return;
  dexCurMon = b; dexPrevBullets = []; dexPrevFx = []; dexPrevDash = 0;
  const k = state.dex[b.id] || 0, hasFig = !!state.figures[b.id], mem = state.office[b.id], hasCard = !!state.cards[b.id];
  const req = getHireReq(b), st = STAGES.find(s => s.id === b.stageId), wLabel = b.waveGroup === 4 ? 'BOSS WAVE' : `WAVE ${b.waveGroup}`;
  document.getElementById('dexDetNo').textContent = `No.${String(b.id).padStart(3, '0')}${b.isBoss ? ' 【BOSS】' : ''}`;
  document.getElementById('dexDetName').textContent = hasFig ? b.name : '？？？';
  document.getElementById('dexDetStage').textContent = `出現：ステージ${st.id} ${st.name}（${wLabel}）／ 爆笑の湯 VER.${b.ver}`;
  document.getElementById('dexDetDesc').textContent = hasFig ? b.desc : '未入手のフィギュア。「🛁 爆笑の湯」やフリマ交換で手に入れると正体と技が解放される！';
  document.getElementById('dexDetTip').textContent = hasFig ? `💡 対策メモ：${b.tip}` : '💡 フィギュアを手に入れると対策メモと技プレビューが解放されます。';
  let stTxt = `討伐:${k}回 ／ `;
  if (hasCard) stTxt += '🃏 大ブレイク（トレカ解放済）';
  else if (mem) stTxt += `🏢 事務所所属（ファン ${mem.fans.toLocaleString()} / ${DEMO_CFG.breakFans.toLocaleString()}人）`;
  else if (hasFig) stTxt += `🛁 フィギュア所持（入所まで討伐 ${k}/${req.kills}体）`;
  else stTxt += '👁 目撃のみ（爆笑の湯・フリマで獲得）';
  document.getElementById('dexDetKills').textContent = stTxt;
  document.getElementById('dexDetSpecs').innerHTML = hasFig
    ? `<span class="spec-tag">技：${b.skillName}</span><span class="spec-tag">${b.isRanged ? '遠距離（引き撃ち）' : '近接・中距離'}</span>${b.passWall ? '<span class="spec-tag warn">👻 壁すり抜け</span>' : ''}${ENEMY_SKILLS[b.skillType].pierce ? '<span class="spec-tag warn">⚡ 障害物貫通</span>' : ''}`
    : `<span class="spec-tag">未解析</span>`;
  document.getElementById('btnPlayDexSkill').disabled = !hasFig;
  const btnOshi = document.getElementById('btnSetOshi');
  if (btnOshi) { btnOshi.disabled = !mem; btnOshi.textContent = !mem ? '🔒 事務所入所で推し可' : state.oshiId === b.id ? '⭐ 推し設定中' : '⭐ 推しに設定'; }
  setDexMode(hasCard ? 'rich' : 'dot');
  document.getElementById('dexModal').classList.remove('hidden');
};
function setDexMode(mode) {
  const b = dexCurMon; if (!b) return;
  const hasFig = !!state.figures[b.id], mem = state.office[b.id], hasCard = !!state.cards[b.id], req = getHireReq(b);
  document.getElementById('btnDexDot').classList.toggle('active', mode === 'dot');
  document.getElementById('btnDexRich').classList.toggle('active', mode === 'rich');
  document.getElementById('dexDotView').classList.toggle('hidden', mode !== 'dot');
  document.getElementById('dexRichView').classList.toggle('hidden', mode !== 'rich');
  if (mode === 'rich') {
    const frame = document.getElementById('dexCardFrame'), img = document.getElementById('dexDetImg'), fb = document.getElementById('tcgArtFallback'), ph = document.getElementById('dexRichPlaceholder');
    if (!hasCard) {
      frame.classList.add('hidden'); ph.classList.remove('hidden');
      if (!hasFig) ph.innerHTML = `🔒 未解放<br><br>①「🛁 爆笑の湯 VER.${b.ver}」でフィギュア獲得<br>② 討伐して事務所へ入所<br>③ ファン10万人で🃏トレカ化！`;
      else if (!mem) ph.innerHTML = `🛁 フィギュア獲得済！<br><br>バトルで討伐（${state.dex[b.id] || 0}/${req.kills}体）すると<br>事務所へ志願にやってきます！`;
      else ph.innerHTML = `🏢 事務所で売り出し中！<br><br>ファン数：<b>${mem.fans.toLocaleString()} / ${DEMO_CFG.breakFans.toLocaleString()}人</b><br>10万人突破で🃏美麗トレカ解放！`;
    } else {
      ph.classList.add('hidden'); frame.classList.remove('hidden'); frame.classList.toggle('boss-tcg', b.isBoss);
      document.getElementById('tcgNo').textContent = `No.${String(b.id).padStart(3,'0')}`;
      document.getElementById('tcgRarity').textContent = b.isBoss ? '👑 LEGEND STAR' : '✨ BREAK STAR';
      document.getElementById('tcgName').textContent = b.name;
      document.getElementById('tcgFans').textContent = `ファン ${DEMO_CFG.breakFans.toLocaleString()}人`;
      if (!b.hasRichArt) { img.classList.add('hidden'); fb.classList.remove('hidden'); fb.innerHTML = `🃏 トレカ解放済！<br>images/dex_${String(b.id).padStart(3,'0')}.jpg を<br>配置すると美麗イラストが表示されます`; }
      else { fb.classList.add('hidden'); img.onload = () => { img.classList.remove('hidden'); fb.classList.add('hidden'); }; img.onerror = () => { img.classList.add('hidden'); fb.classList.remove('hidden'); fb.innerHTML = `🃏 トレカ解放済！<br>images/dex_${String(b.id).padStart(3,'0')}.jpg を<br>フォルダに配置すると表示されます。`; }; img.src = b.richImg; }
    }
  }
}
function playDexSkillPreview() {
  const b = dexCurMon; if (!b || !state.figures[b.id]) return;
  playTone(b.sfxFreq, 0.14, b.sfxWave, 0.08, b.sfxFreq * 0.58);
  const st = b.skillType, ox = 72, oy = 68;
  if (st === 0) dexPrevBullets.push({ x:ox + 18, y:oy, vx:190, vy:0, col:b.c1, shape:b.atkShape, sz:6, life:1.1 });
  else if (st === 1) [-0.28, 0, 0.28].forEach(da => dexPrevBullets.push({ x:ox + 18, y:oy, vx:Math.cos(da) * 165, vy:Math.sin(da) * 165, col:b.c1, shape:b.atkShape, sz:5, life:1.1 }));
  else if (st === 2) dexPrevBullets.push({ x:ox + 18, y:oy, vx:140, vy:-55, g:120, col:b.c1, shape:b.atkShape, sz:8, life:1.2 });
  else if (st === 3) dexPrevFx.push({ type:'beam', x:ox + 18, y:oy, ex:245, ey:oy, col:b.c1, life:0.45, maxL:0.45 });
  else if (st === 4) { dexPrevDash = 0.4; dexPrevFx.push({ type:'ring', x:ox, y:oy, r:28, col:b.c1, life:0.35, maxL:0.35 }); }
  else if (st === 5) dexPrevFx.push({ type:'sonic', x:ox, y:oy, r:58, col:b.c1, life:0.45, maxL:0.45 });
  else if (st === 6) dexPrevFx.push({ type:'trap', x:ox + 75, y:oy, r:16, col:b.c1, life:1.4, maxL:1.4 });
  else if (st === 7) for (let k = 0; k < 6; k++) { const a = k * 1.047; dexPrevBullets.push({ x:ox, y:oy, vx:Math.cos(a) * 120, vy:Math.sin(a) * 120, col:b.c1, shape:b.atkShape, sz:5, life:1.0 }); }
}
function updateDexPreview(dt) {
  if (!dexCurMon || document.getElementById('dexModal').classList.contains('hidden')) return;
  const c = document.getElementById('dexPreviewCanvas'); if (!c) return;
  const pctx = c.getContext('2d'), b = dexCurMon, unlocked = !!state.figures[b.id];
  dexPrevDash = Math.max(0, dexPrevDash - dt);
  dexPrevBullets.forEach(bl => { bl.x += bl.vx * dt; bl.y += bl.vy * dt; if (bl.g) bl.vy += bl.g * dt; bl.life -= dt; }); dexPrevBullets = dexPrevBullets.filter(bl => bl.life > 0);
  dexPrevFx.forEach(f => f.life -= dt); dexPrevFx = dexPrevFx.filter(f => f.life > 0);

  // 明るいスタジオ背景＋キャラ背面のスポットライト（黒・白どちらの色も鮮明に見える）
  const bg = pctx.createLinearGradient(0, 0, 0, 140);
  bg.addColorStop(0, '#334155');
  bg.addColorStop(1, '#1e293b');
  pctx.fillStyle = bg; pctx.fillRect(0, 0, 260, 140);
  pctx.fillStyle = 'rgba(255,255,255,0.06)';
  for (let x = 0; x < 260; x += 26) for (let y = 0; y < 140; y += 26) if ((x / 26 + y / 26) % 2 === 0) pctx.fillRect(x, y, 26, 26);

  const ox = Math.round(72 + (dexPrevDash > 0 ? Math.sin(dexPrevDash * 7.8) * 90 : 0));
  const oy = Math.round(66 + Math.sin(animTime * 7) * 3);
  if (unlocked) {
    const sp = pctx.createRadialGradient(ox, 68, 6, ox, 72, 62);
    sp.addColorStop(0, b.isBoss ? 'rgba(250,204,21,0.42)' : 'rgba(226,232,240,0.34)');
    sp.addColorStop(1, 'rgba(30,41,59,0)');
    pctx.fillStyle = sp; pctx.fillRect(0, 0, 260, 140);
  }
  pctx.strokeStyle = 'rgba(248,113,113,0.65)'; pctx.lineWidth = 2; pctx.beginPath(); pctx.arc(215, 72, 14, 0, 6.28); pctx.stroke();

  if (unlocked) drawFigureStand(pctx, ox, 106, 30, 8, b.isBoss);
  drawSprite(pctx, b.sprite, b.c1, b.c2, ox, oy, b.isBoss ? 6 : 5, false, false, !unlocked, true);
  dexPrevBullets.forEach(bl => drawBulletShape(pctx, bl));
  dexPrevFx.forEach(f => {
    const r = f.life / f.maxL; pctx.save(); pctx.globalAlpha = Math.max(0, r);
    if (f.type === 'beam') { pctx.beginPath(); pctx.moveTo(f.x, f.y); pctx.lineTo(f.ex, f.ey); pctx.strokeStyle = f.col; pctx.lineWidth = 14 * r; pctx.stroke(); }
    else if (f.type === 'trap') { pctx.beginPath(); pctx.arc(f.x, f.y, f.r, 0, 6.28); pctx.fillStyle = f.col + '55'; pctx.fill(); pctx.strokeStyle = '#fde047'; pctx.lineWidth = 2; pctx.stroke(); }
    else { pctx.beginPath(); pctx.arc(f.x, f.y, f.r * (1.2 - r * 0.3), 0, 6.28); pctx.strokeStyle = f.col; pctx.lineWidth = 4 * r; pctx.stroke(); }
    pctx.restore();
  });
}

// ===== プロフィール＆武器一括変換 =====
function getPlayerTitle() {
  if (isDiffCleared(2)) return '👑 伝説のゴッド芸人';
  if (isDiffCleared(1)) return '🎤 大舞台のスター';
  if (isDiffCleared(0)) return '🎓 養成所エリート';
  if ((state.totalKills || 0) >= 300) return '🔥 バズりツッコミ師';
  if ((state.totalKills || 0) >= 80) return '⭐ 期待の若手芸人';
  return '🌱 新人芸人';
}
function openProfileModal() {
  document.getElementById('profTitleTag').textContent = getPlayerTitle();
  document.getElementById('profName').textContent = state.playerName || '新人芸人';
  document.getElementById('profLv').textContent = state.lv;
  document.getElementById('profKills').textContent = `${state.totalKills || 0}体`;
  document.getElementById('profCleared').textContent = `${Object.keys(state.cleared).length}/30`;
  document.getElementById('profDot').textContent = `${Object.keys(state.figures).length}/100`;
  document.getElementById('profRich').textContent = `${Object.keys(state.cards).length}/100`;
  document.getElementById('profDays').textContent = `${state.loginDays || 1}日`;
  document.getElementById('profWeapons').textContent = `${state.bag.length}種`;
  const img = document.getElementById('profOshiImg'), cv = document.getElementById('profOshiCanvas');
  img.classList.add('hidden'); cv.classList.add('hidden');
  const oshi = B_DATA.find(b => b.id === state.oshiId);
  if (!oshi) {
    document.getElementById('profOshiName').textContent = '未設定';
    document.getElementById('profOshiDesc').textContent = '事務所に入所したメンバーから「⭐ 推し」を設定できます！';
  } else {
    document.getElementById('profOshiName').textContent = `No.${String(oshi.id).padStart(3,'0')} ${oshi.name}`;
    document.getElementById('profOshiDesc').textContent = oshi.desc;
    const drawDot = () => {
      img.classList.add('hidden'); cv.classList.remove('hidden');
      const pctx = cv.getContext('2d');
      drawFigureSpotlight(pctx, 84, 84, oshi.isBoss, true);
      drawFigureStand(pctx, 42, 70, 26, 7, oshi.isBoss);
      drawSprite(pctx, oshi.sprite, oshi.c1, oshi.c2, 42, 38, 5, false, false, false, true);
    };
    if (state.cards[oshi.id] && oshi.hasRichArt) { img.onload = () => { img.classList.remove('hidden'); cv.classList.add('hidden'); }; img.onerror = drawDot; img.src = oshi.richImg; }
    else drawDot();
  }
  document.getElementById('profileModal').classList.remove('hidden');
}
function bulkConvertWeapons() {
  const equippedSet = new Set(state.slots.filter((s, idx) => isSlotUnlocked(idx) && s));
  const targets = state.bag.filter(it => it.rIdx <= 1 && !equippedSet.has(`${it.wid}_${it.rIdx}`));
  if (targets.length === 0) return alert('変換できる未装備のコモン・アンコモン武器がありません。');
  const gain = targets.reduce((sum, it) => sum + RARITIES[it.rIdx].ticket, 0);
  if (!confirm(`未装備のコモン・アンコモン武器 ${targets.length}個 を\n演芸チケット ${gain}枚 にまとめて変換しますか？`)) return;
  const targetKeys = new Set(targets.map(it => `${it.wid}_${it.rIdx}`));
  state.bag = state.bag.filter(it => !targetKeys.has(`${it.wid}_${it.rIdx}`)); state.tickets += gain;
  playTone(660, .14, 'triangle', .1, 990); saveState(); renderAllUI();
  alert(`🎫 ${targets.length}個の武器を演芸チケット +${gain}枚 に変換しました！`);
}

// ===== HUD・全UI更新 =====
function updateHud() {
  const ps = getPS();
  document.getElementById('stLv').textContent = state.lv;
  document.getElementById('stExp').textContent = state.exp;
  document.getElementById('stExpMax').textContent = getExpNeed(state.lv);
  document.getElementById('stHp').textContent = Math.max(0, Math.round(player ? player.hp : ps.maxHp));
  document.getElementById('stMaxHp').textContent = ps.maxHp;
  document.getElementById('stAtk').textContent = ps.atk;
  document.getElementById('stDef').textContent = ps.def;
  document.getElementById('stSpd').textContent = ps.spd;
  document.getElementById('stNeta').textContent = state.neta;
  document.getElementById('stTicket').textContent = state.tickets;
  document.getElementById('stBathTicket').textContent = state.bathTickets;

  const wb = document.getElementById('waveBanner');
  if (inBase) { wb.textContent = '🏠 拠点待機中'; wb.classList.remove('boss-wave'); }
  else if (walking) { wb.textContent = '🚶 次のエリアへ移動中…'; wb.classList.remove('boss-wave'); }
  else if (curWave < 4) { wb.textContent = `WAVE ${curWave}/3 ⏱ ${Math.ceil(waveTimer)}s`; wb.classList.remove('boss-wave'); }
  else { wb.textContent = '🔥 BOSS決戦！(撃破)'; wb.classList.add('boss-wave'); }

  for (let i = 0; i < 4; i++) {
    const btn = document.getElementById(`sk${i}`), m = document.getElementById(`cd${i}`);
    if (!isSlotUnlocked(i)) { btn.className = 'skill-btn locked'; document.getElementById(`skName${i}`).textContent = `🔒 枠${i + 1}`; document.getElementById(`skSub${i}`).textContent = `Lv.${SLOT_UNLOCK_LVS[i]}解放`; m.className = 'cd-mask'; continue; }
    const eq = getSlotEq(i);
    if (!eq) { btn.className = 'skill-btn'; document.getElementById(`skName${i}`).textContent = `枠${i + 1}(空)`; document.getElementById(`skSub${i}`).textContent = '装備タブで選択'; m.className = 'cd-mask'; continue; }
    const casting = !inBase && skillDurs[i] > 0, cm = CAT_META[eq.w.cat] || CAT_META.melee;
    btn.className = `skill-btn cat-${eq.w.cat}${casting ? ' active-cast' : ''}`;
    document.getElementById(`skName${i}`).textContent = eq.w.skName;
    document.getElementById(`skSub${i}`).textContent = `${cm.icon}${cm.label} ${eq.w.dur}s/${eq.w.cd}s`;
    if (casting) { m.className = 'cd-mask casting'; m.textContent = `⚡${skillDurs[i].toFixed(1)}s`; }
    else if (!inBase && skillCds[i] > 0) { m.className = 'cd-mask active'; m.textContent = `CT ${skillCds[i].toFixed(1)}`; }
    else m.className = 'cd-mask';
  }

  const fb = document.getElementById('btnFever'), fm = document.getElementById('cdFever');
  if (fb) {
    const fName = document.getElementById('feverName'), fSub = document.getElementById('feverSub');
    if (inBase) { fb.className = 'skill-btn fever-btn locked'; fName.textContent = '🔥 爆笑フィーバー'; fSub.textContent = '戦闘中に溜まる'; fm.className = 'cd-mask'; }
    else if (feverT > 0) { fb.className = 'skill-btn fever-btn active-fever'; fName.textContent = '🔥 フィーバー中!'; fSub.textContent = `残り ${feverT.toFixed(1)}s`; fm.className = 'cd-mask casting'; fm.textContent = `🔥${feverT.toFixed(1)}s`; }
    else if (feverGauge >= 100) { fb.className = 'skill-btn fever-btn ready'; fName.textContent = '🔥 爆笑フィーバー!'; fSub.textContent = 'タップで発動!!'; fm.className = 'cd-mask'; }
    else { fb.className = 'skill-btn fever-btn'; fName.textContent = '🔥 爆笑フィーバー'; fSub.textContent = `ゲージ ${Math.floor(feverGauge)}%`; fm.className = 'cd-mask active'; fm.textContent = `${Math.floor(feverGauge)}%`; }
  }
  const btnRet = document.getElementById('btnRetire'); if (btnRet) btnRet.disabled = !battleActive;
  const btnP = document.getElementById('btnPause'); if (btnP) { btnP.disabled = !battleActive; btnP.textContent = paused ? '▶ 再開' : '⏸ 停止'; }
  const tb = document.getElementById('timeBadge');
  if (tb) {
    const p = getTimePeriod(), labelMap = { day:'☀️ 朝・昼', evening:'🌆 夕方(EXP1.2x)', night:'🌙 夜(EXP1.3x)' };
    tb.textContent = labelMap[p] + (timeModeOverride === 'auto' ? '' : '[固定]') + (isWeekendLive() ? ' 🎤週末1.5x' : '');
    tb.className = `time-badge ${p}`;
  }
}

function renderAllUI() {
  if (!isSlotUnlocked(activeSlotIdx)) activeSlotIdx = 0;
  if (!isDiffUnlocked(viewDiffIdx)) viewDiffIdx = 0;

  const diffLabels = ['🏫 学校Lv', '🎓 養成所Lv', '🎤 舞台Lv'];
  document.querySelectorAll('.diff-btn').forEach(b => {
    const d = +b.dataset.diff, unl = isDiffUnlocked(d);
    b.classList.toggle('active', d === viewDiffIdx);
    b.classList.toggle('locked', !unl);
    b.textContent = unl ? diffLabels[d] : `🔒 ${DIFFS[d].name}Lv`;
  });

  document.getElementById('questList').innerHTML = STAGES.map((st, idx) => {
    const cl = !!state.cleared[`${st.id}_${viewDiffIdx}`], unl = isStageUnlocked(idx, viewDiffIdx);
    const df = DIFFS[viewDiffIdx], bo = B_DATA.find(b => b.stageId === st.id && b.isBoss);
    return `<div class="quest-item ${cl ? 'cleared' : ''} ${unl ? '' : 'locked'}">
      <div><div><b>${unl ? '' : '🔒 '}${st.id}. ${st.name}</b> ${cl ? '✅' : ''}</div>
      <div class="quest-meta">${unl ? `BOSS:${bo.name} ／ 60秒×3＋BOSS ／ ネタ:${df.neta + Math.floor(idx / 2) + 2} ＋ 🛁券1` : `解放条件：ステージ${st.id - 1}をクリア`}</div></div>
      <button class="quest-go" ${unl ? '' : 'disabled'} onclick="startQuest(${idx},${viewDiffIdx})">${unl ? '出撃' : '🔒 未解放'}</button>
    </div>`;
  }).join('');

  document.getElementById('potNeta').textContent = state.neta;
  document.getElementById('potTicket').textContent = state.tickets;
  const sc = getClearedCnt(0), tc = getClearedCnt(1);
  document.getElementById('cardSilverPot').classList.toggle('pot-locked', sc < 10);
  const bS = document.getElementById('btnSilverPot'); bS.disabled = sc < 10; bS.textContent = sc >= 10 ? '煮込む！' : `🔒 学校 ${sc}/10`;
  document.getElementById('cardGoldPot').classList.toggle('pot-locked', tc < 10);
  const bG = document.getElementById('btnGoldPot'); bG.disabled = tc < 10; bG.textContent = tc >= 10 ? '煮込む！' : `🔒 養成所 ${tc}/10`;
  const bR1 = document.getElementById('btnRainbow1'); bR1.disabled = state.tickets < 1000; bR1.textContent = state.tickets >= 1000 ? '単発(1000🎫)' : '🔒 単発(1000🎫)';
  const bR10 = document.getElementById('btnRainbow10'); bR10.disabled = state.tickets < 10000; bR10.textContent = state.tickets >= 10000 ? '10連(10000🎫)' : '🔒 10連(10000🎫)';

  document.getElementById('bathTicketCount').textContent = state.bathTickets;
  document.getElementById('bathList').innerHTML = BATH_VERS.map(v => {
    const unlocked = isBathVerUnlocked(v), owned = B_DATA.filter(b => b.ver === v.ver && state.figures[b.id]).length;
    const fleaCnt = state.fleaTickets[v.ver] || 0;
    return `<div class="bath-card ${unlocked ? '' : 'locked'}" style="border-color:${unlocked ? v.color : '#475569'}">
      <div class="bath-main-row">
        <div><div class="bath-title">${v.name} <span style="font-size:12px;color:#4ade80;">(${owned}/20)</span></div><div class="bath-meta">${v.desc}</div></div>
        <button class="bath-go" ${unlocked && state.bathTickets >= 5 ? '' : 'disabled'} onclick="rollBathBomb(${v.ver})">${unlocked ? '🛁 投入(5枚)' : `🔒 ステージ${v.stages.join('・')}`}</button>
      </div>
      <div class="bath-flea-row">
        <span class="flea-ticket-text">🏷 フリマチケット VER.${v.ver}：${fleaCnt}枚</span>
        <button class="flea-go" ${unlocked ? '' : 'disabled'} onclick="openFleaModal(${v.ver})">🛒 フリマ交換</button>
      </div>
    </div>`;
  }).join('');

  document.getElementById('slotBar').innerHTML = [0,1,2,3].map(i => {
    if (!isSlotUnlocked(i)) return `<div class="slot-card locked" onclick="selectSlot(${i})"><div class="slot-num">🔒 枠${i + 1}</div><div class="slot-wname" style="color:#94a3b8;">Lv.${SLOT_UNLOCK_LVS[i]}解放</div></div>`;
    const eq = getSlotEq(i), cm = eq ? (CAT_META[eq.w.cat] || CAT_META.melee) : null;
    return `<div class="slot-card ${activeSlotIdx === i ? 'active-slot' : ''}" onclick="selectSlot(${i})"><div class="slot-num">枠${i + 1}${cm ? ` ${cm.icon}${cm.label}` : ''}</div><div class="slot-wname ${eq ? eq.r.cls : ''}">${eq ? eq.w.name : '未装備'}</div></div>`;
  }).join('');

  const cbBar = document.getElementById('comboBar');
  if (cbBar) {
    const activeCombos = getActiveCombos(); cbBar.classList.toggle('has-combo', activeCombos.length > 0);
    cbBar.innerHTML = activeCombos.length > 0
      ? `<div style="font-weight:bold;color:#fde047;margin-bottom:3px;">✨ 発動中の漫才コンボ</div>` + activeCombos.map(c => `<span class="combo-pill">${c.name}（${c.desc}）</span>`).join('')
      : `<span style="color:#9ca3af;">🤝 漫才コンボ：同じマークの相方武器を2つ装備するとボーナス発動！（「コンボ優先」で自動編成もOK）</span>`;
  }

  document.getElementById('bagCount').textContent = state.bag.length;
  const fVal = document.getElementById('bagFilter')?.value || 'all', sVal = document.getElementById('bagSort')?.value || 'combo';
  const eqWids = getEquippedWidSet(), catOrder = { melee:0, range:1, guard:2, heal:3 };
  let items = state.bag.map((it, acqIdx) => {
    const w = WEAPONS.find(x => x.id === it.wid), r = RARITIES[it.rIdx], combos = getCombosForWeapon(it.wid);
    const partnerEquipped = combos.some(c => c.wids.some(id => id !== it.wid && eqWids.has(id)));
    return { ...it, acqIdx, w, r, atk: Math.round(w.baseAtk * r.mult), combos, partnerEquipped, comboScore: partnerEquipped ? 2 : combos.length > 0 ? 1 : 0 };
  });
  if (fVal === 'combo') items = items.filter(x => x.combos.length > 0); else if (fVal !== 'all') items = items.filter(x => x.w.cat === fVal);
  if (sVal === 'combo') items.sort((a, b) => (b.comboScore - a.comboScore) || (b.rIdx - a.rIdx) || (b.atk - a.atk));
  else if (sVal === 'rarity') items.sort((a, b) => (b.rIdx - a.rIdx) || (b.atk - a.atk));
  else if (sVal === 'atk') items.sort((a, b) => (b.atk - a.atk) || (b.rIdx - a.rIdx));
  else if (sVal === 'acquired') items.sort((a, b) => b.acqIdx - a.acqIdx);
  else if (sVal === 'cat') items.sort((a, b) => (catOrder[a.w.cat] - catOrder[b.w.cat]) || (b.rIdx - a.rIdx));

  document.getElementById('bagList').innerHTML = items.length === 0
    ? `<div style="text-align:center;color:#9ca3af;font-size:13px;padding:18px;">該当する武器がありません</div>`
    : items.map(it => {
      const k = `${it.wid}_${it.rIdx}`, eqSlotIdx = state.slots.findIndex((s, idx) => isSlotUnlocked(idx) && s === k);
      const dupOtherIdx = state.slots.findIndex((s, idx) => isSlotUnlocked(idx) && idx !== activeSlotIdx && s && Number(s.split('_')[0]) === it.wid);
      const label = eqSlotIdx >= 0 ? `枠${eqSlotIdx + 1}装備中` : battleActive ? '🔒 戦闘中' : dupOtherIdx >= 0 ? `枠${dupOtherIdx + 1}と同種不可` : `枠${activeSlotIdx + 1}へ`;
      let comboTagHtml = '';
      if (it.combos.length > 0) {
        const c = it.combos[0], partnerId = c.wids.find(id => id !== it.wid), partnerName = WEAPONS.find(x => x.id === partnerId)?.name || '';
        const isActive = eqWids.has(it.wid) && eqWids.has(partnerId);
        comboTagHtml = `<div class="combo-hint-tag ${(isActive || it.partnerEquipped) ? 'match' : ''}">${isActive ? `✨ ${c.name} 発動中!` : it.partnerEquipped ? `👉 装備で【${c.name}】発動!` : `🤝 相方:${partnerName}（${c.desc}）`}</div>`;
      }
      return `<div class="bag-item ${eqSlotIdx >= 0 ? 'equipped' : ''} ${(dupOtherIdx >= 0 || (battleActive && eqSlotIdx < 0)) ? 'dup-blocked' : ''}" onclick="equipToSlot('${k}')">
        <div>${getCatBadge(it.w.cat)}<b class="${it.r.cls}">[${it.r.name}] ${it.w.name}</b>${it.w.pierce ? '<span class="pierce-tag">壁貫通</span>' : ''}<div class="bag-eff">攻+${it.atk} ／ 発動:${it.w.dur}s CT:${it.w.cd}s ／ ${it.w.desc}</div>${comboTagHtml}</div>
        <span style="font-size:12px;color:${eqSlotIdx >= 0 ? '#fbbf24' : '#9ca3af'};white-space:nowrap;">${label}</span>
      </div>`;
    }).join('');

  renderOffice(); renderDex();
  const curAuto = AUTO_MODES.find(m => m.id === state.autoMode) || AUTO_MODES[0];
  const bA = document.getElementById('btnAuto'); bA.textContent = curAuto.label; bA.classList.toggle('on', state.autoMode !== 'off');
  document.getElementById('btnMute').textContent = state.muted ? '🔇' : '🔊';
  updateHud();
}

window.selectSlot = i => { if (!isSlotUnlocked(i)) return alert(`枠${i + 1}は Lv.${SLOT_UNLOCK_LVS[i]} に到達すると解放されます！（現在 Lv.${state.lv}）`); activeSlotIdx = i; renderAllUI(); };
window.equipToSlot = k => {
  if (battleActive) return alert('戦闘中は武器を変更できません！（拠点・クリア後・リタイア後に変更できます）');
  if (!isSlotUnlocked(activeSlotIdx)) return;
  const wid = Number(k.split('_')[0]);
  const dupIdx = state.slots.findIndex((s, idx) => isSlotUnlocked(idx) && idx !== activeSlotIdx && s && Number(s.split('_')[0]) === wid);
  if (dupIdx >= 0) return alert(`同じ武器は複数スロットに装備できません！（すでに枠${dupIdx + 1}に装備中）`);
  state.slots[activeSlotIdx] = k; saveState(); renderAllUI();
};
function retireBattle() { if (!battleActive || storyPlaying || levelUpOpen) return; if (!confirm('戦闘を中断してリタイアしますか？')) return; saveState(); enterBase(); }
function openSaveModal() { document.getElementById('saveCodeArea').value = ''; document.getElementById('saveModal').classList.remove('hidden'); }
function exportSaveCode() {
  saveState(); const code = btoa(unescape(encodeURIComponent(JSON.stringify(state))));
  const area = document.getElementById('saveCodeArea'); area.value = code; area.select();
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(() => alert('セーブコードをコピーしました！メモ帳などに保存してください。')).catch(() => alert('セーブコードを書き出しました！枠内の文字をコピーしてください。'));
  else alert('セーブコードを書き出しました！枠内の文字をコピーしてください。');
}
function importSaveCode() {
  const code = document.getElementById('saveCodeArea').value.trim(); if (!code) return alert('復元するセーブコードを貼り付けてください。');
  try {
    const parsed = JSON.parse(decodeURIComponent(escape(atob(code))));
    if (typeof parsed.lv !== 'number' || !Array.isArray(parsed.bag)) throw new Error('invalid');
    if (!confirm(`Lv.${parsed.lv} のセーブデータを読み込みますか？（現在のデータは上書きされます）`)) return;
    localStorage.setItem(SAVE_KEY, JSON.stringify({ ...defState(), ...parsed }));
    alert('セーブデータを復元しました！再読み込みします。'); location.reload();
  } catch { alert('セーブコードが正しくありません。文字が途切れていないか確認してください。'); }
}

// ===== 初期化 =====
function initGame() {
  canvas = document.getElementById('gameCanvas'); ctx = canvas.getContext('2d');
  document.querySelectorAll('.dpad-btn').forEach(btn => {
    const dir = btn.dataset.dir;
    const on = e => { e.preventDefault(); inputDir[dir] = true; btn.classList.add('pressed'); };
    const off = e => { e.preventDefault(); inputDir[dir] = false; btn.classList.remove('pressed'); };
    btn.addEventListener('pointerdown', on); btn.addEventListener('pointerup', off); btn.addEventListener('pointerleave', off); btn.addEventListener('pointercancel', off);
  });
  const kMap = { ArrowUp:'up', KeyW:'up', ArrowDown:'down', KeyS:'down', ArrowLeft:'left', KeyA:'left', ArrowRight:'right', KeyD:'right' };
  window.addEventListener('keydown', e => {
    if (document.activeElement && (document.activeElement.tagName === 'TEXTAREA' || document.activeElement.tagName === 'INPUT')) return;
    if (kMap[e.code]) inputDir[kMap[e.code]] = true;
    if (e.code === 'KeyP' || e.code === 'Escape') togglePause();
    if (e.code === 'Space') { e.preventDefault(); activateFever(); }
  });
  window.addEventListener('keyup', e => { if (kMap[e.code]) inputDir[kMap[e.code]] = false; });

  const bind = (id, fn, ev = 'click') => { const el = document.getElementById(id); if (el) el.addEventListener(ev, fn); };
  bind('btnFever', activateFever);
  bind('btnAuto', () => { const idx = AUTO_MODES.findIndex(m => m.id === state.autoMode); state.autoMode = AUTO_MODES[(idx + 1) % AUTO_MODES.length].id; saveState(); renderAllUI(); });
  bind('btnMute', () => { state.muted = !state.muted; saveState(); renderAllUI(); });
  bind('btnCloseGacha', () => { document.getElementById('gachaModal').classList.add('hidden'); checkOfficeKnock(false); });
  bind('btnCloseFlea', () => { document.getElementById('fleaModal').classList.add('hidden'); checkOfficeKnock(false); });
  bind('btnDemoUnlockDex', demoUnlockAllDex);
  bind('btnCloseDex', () => { dexCurMon = null; document.getElementById('dexModal').classList.add('hidden'); });
  bind('btnDexDot', () => setDexMode('dot')); bind('btnDexRich', () => setDexMode('rich'));
  bind('btnPlayDexSkill', playDexSkillPreview);
  bind('btnSetOshi', () => {
    if (!dexCurMon || !state.office[dexCurMon.id]) return;
    state.oshiId = dexCurMon.id; saveState(); renderAllUI();
    document.getElementById('btnSetOshi').textContent = '⭐ 推し設定中';
    alert(`「${dexCurMon.name}」を推しに設定しました！バトル同行＆ファン獲得が有効になります。`);
  });
  bind('btnOpenKnock', () => checkOfficeKnock(true));
  bind('btnHireConfirm', confirmHireMon);
  bind('btnHireLater', () => { if (knockCurMon) dismissedKnockIds.add(knockCurMon.id); knockCurMon = null; document.getElementById('knockModal').classList.add('hidden'); });
  bind('dexFilter', renderDex, 'change'); bind('bagFilter', renderAllUI, 'change'); bind('bagSort', renderAllUI, 'change');
  bind('btnBulkConvert', bulkConvertWeapons);
  bind('btnProfile', openProfileModal); bind('btnCloseProfile', () => document.getElementById('profileModal').classList.add('hidden'));
  bind('btnGoOshiDex', () => { document.getElementById('profileModal').classList.add('hidden'); goTab('office'); });
  bind('btnEditName', () => { const n = prompt('芸人名を入力してください（10文字まで）', state.playerName || '新人芸人'); if (n && n.trim()) { state.playerName = n.trim().slice(0, 10); saveState(); openProfileModal(); } });
  bind('btnCloseLogin', () => document.getElementById('loginModal').classList.add('hidden'));

  document.querySelectorAll('.tab-btn').forEach(b => b.addEventListener('click', () => goTab(b.dataset.tab)));
  document.querySelectorAll('.diff-btn').forEach(b => b.addEventListener('click', () => {
    const d = +b.dataset.diff;
    if (!isDiffUnlocked(d)) return alert(`${DIFFS[d].name}Lvは、${DIFFS[d - 1].name}Lvの全10ステージクリアで解放されます！（現在 ${getClearedCnt(d - 1)}/10）`);
    viewDiffIdx = d; renderAllUI();
  }));
  document.querySelectorAll('.pot-go').forEach(b => b.addEventListener('click', () => cookPot(b.dataset.pot)));
  bind('btnReset', () => { if (confirm('セーブデータを初期化しますか？')) { localStorage.removeItem(SAVE_KEY); location.reload(); } });
  bind('btnDebug', () => {
    state.neta += 30; state.bathTickets += 15;
    for (let v = 1; v <= 5; v++) state.fleaTickets[v] = (state.fleaTickets[v] || 0) + 5;
    saveState(); renderAllUI();
    alert('テスト補充：ボケネタ+30 ／ バスボム券+15 ／ フリマ券VER.1〜5 各+5');
  });
  bind('btnStoryList', openStoryList); bind('btnCloseStoryList', () => document.getElementById('storyListModal').classList.add('hidden'));
  bind('btnPause', togglePause); bind('btnResume', togglePause); bind('btnPauseRetire', retireBattle); bind('btnRetire', retireBattle);
  bind('timeBadge', toggleTimeOverride);
  bind('btnSaveMenu', openSaveModal); bind('btnExportSave', exportSaveCode); bind('btnImportSave', importSaveCode); bind('btnCloseSave', () => document.getElementById('saveModal').classList.add('hidden'));

  const sm = document.getElementById('storyModal'), sb = document.getElementById('btnSkipStory');
  sb.addEventListener('click', e => { e.stopPropagation(); finishStory(); });
  sb.addEventListener('mousedown', e => e.stopPropagation()); sb.addEventListener('touchstart', e => e.stopPropagation());
  sm.addEventListener('mousedown', () => setStoryFast(true)); sm.addEventListener('mouseup', () => setStoryFast(false)); sm.addEventListener('mouseleave', () => setStoryFast(false));
  sm.addEventListener('touchstart', e => { if (e.target !== sb) setStoryFast(true); }, { passive:true });
  sm.addEventListener('touchend', () => setStoryFast(false)); sm.addEventListener('touchcancel', () => setStoryFast(false));

  enterBase();
  requestAnimationFrame(loop);
  if (state.exp >= getExpNeed(state.lv)) gainExp(0);
  else if (state.pendingLvPts > 0) openLevelUpModal();
  if (!state.seenStories[0]) playStory(0, checkDailyLoginBonus);
  else checkDailyLoginBonus();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initGame); else initGame();