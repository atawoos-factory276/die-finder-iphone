// iPhone & Web PWA version — identical One UI 9 experience connected to the shared Turso Cloud DB!
var app = document.getElementById('app');
var stack = [], cur = null, navDir = 'fwd';

var CFG_KEY = 'dief_cfg_v1';
var DIES_KEY = 'dief_dies_v1';

function readLS(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
function writeLS(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }

var savedCfg = readLS(CFG_KEY);
var cfg = Object.assign({}, window.APP_CONFIG || {}, savedCfg ? JSON.parse(savedCfg) : {});
if (!cfg.TURSO_URL && window.APP_CONFIG && window.APP_CONFIG.TURSO_URL) cfg.TURSO_URL = window.APP_CONFIG.TURSO_URL;

var savedDies = readLS(DIES_KEY);
var dies = savedDies ? JSON.parse(savedDies) : [];

var q = { l: '', w: '', h: '', t: '2', tw: '2', th: '2', split: false, rotate: true, name: '' };
var allQuery = '';
var sortBy = 'closest', catFilter = 'الكل', shelfFilter = 'all', exactOnly = false;
var pickedShelf = 2, draft = null, syncStatus = '';
var pendingDeepDieId = null;

function extractDieId(raw) {
  var s = String(raw || '').trim();
  if (!s) return null;
  var m = s.match(/[?&]die=(\d+)/i) || s.match(/DIE[:\-\s]*(\d+)/i) || s.match(/^(\d+)$/);
  return m ? Number(m[1]) : null;
}

function tryOpenDeepLink(raw) {
  var id = extractDieId(raw);
  if (id == null) return false;
  var d = findDie(id);
  if (!d) {
    for (var i = 0; i < dies.length; i++) {
      if (String(dies[i].s) === String(id)) { d = dies[i]; break; }
    }
  }
  if (d) {
    pendingDeepDieId = null;
    stack = [[home, null]];
    cur = [detail, d.id];
    show();
    return true;
  }
  pendingDeepDieId = id;
  return false;
}

function $(i) { return document.getElementById(i); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
function lat(s) { return String(s == null ? '' : s).replace(/[٠-٩]/g, function (c) { return c.charCodeAt(0) - 1632; }).replace(/[٫,]/g, '.').trim(); }
function sanitizeDec(raw) {
  var s = lat(raw).replace(/[^\d.]/g, '');
  var d = s.indexOf('.');
  if (d >= 0) s = s.slice(0, d + 1) + s.slice(d + 1).replace(/\./g, '');
  return s;
}
function num(s) { s = lat(s); return s === '' || isNaN(s) ? null : +s; }
function norm(s) { return lat(s).replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[\u064B-\u0652ـ]/g, '').toLowerCase(); }

function go(f, a) {
  navDir = 'fwd';
  if (cur) {
    stack.push(cur);
    try { history.pushState({ depth: stack.length }, ''); } catch (e) {}
  }
  cur = [f, a];
  show();
}
function back(fromPop) {
  if (cur && cur[0] === edit) draft = null;
  if (!stack.length) {
    if (!fromPop) { cur = [home, null]; show(); }
    return false;
  }
  navDir = 'back';
  cur = stack.pop();
  show();
  if (!fromPop) {
    try { history.replaceState({ depth: stack.length }, ''); } catch (e) {}
  }
  return true;
}
window.addEventListener('popstate', function () {
  back(true);
});
function show() {
  cur[0](cur[1]);
  app.classList.remove('page-enter-fwd', 'page-enter-back');
  void app.offsetWidth;
  app.classList.add(navDir === 'back' ? 'page-enter-back' : 'page-enter-fwd');
  scrollTo(0, 0);
}
var SETTINGS_SYNC_ICON = '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
  '<path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>' +
  '<path d="M15 11.2a3.2 3.2 0 0 0-5.4-1.4" stroke="#2563EB" stroke-width="2"/>' +
  '<polyline points="9.2 8.2 9.4 10.1 11.2 9.9" stroke="#2563EB" stroke-width="2"/>' +
  '<path d="M9 12.8a3.2 3.2 0 0 0 5.4 1.4" stroke="#059669" stroke-width="2"/>' +
  '<polyline points="14.8 15.8 14.6 13.9 12.8 14.1" stroke="#059669" stroke-width="2"/>' +
  '</svg>';
function head(t) {
  return '<div class="page-head"><h2>' + t + '</h2></div>';
}
function findDie(id) { for (var i = 0; i < dies.length; i++) if (dies[i].id === id) return dies[i]; return null; }
function persist() { writeLS(DIES_KEY, JSON.stringify(dies)); }

// ============ TURSO CLOUD SYNC ============
function tursoHttpUrl() {
  var u = String(cfg.TURSO_URL || '').trim();
  if (!u) return '';
  return u.replace(/^libsql:\/\//i, 'https://').replace(/\/+$/, '') + '/v2/pipeline';
}
function tursoExec(sql, args) {
  var url = tursoHttpUrl();
  if (!url || !cfg.TURSO_TOKEN) return Promise.resolve(null);
  var formatted = (args || []).map(function (v) {
    if (v === null || v === undefined) return { type: 'null' };
    if (typeof v === 'number') return Number.isInteger(v) ? { type: 'integer', value: String(v) } : { type: 'float', value: v };
    return { type: 'text', value: String(v) };
  });
  return fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + cfg.TURSO_TOKEN },
    body: JSON.stringify({ requests: [{ type: 'execute', stmt: { sql: sql, args: formatted } }, { type: 'close' }] })
  }).then(function (r) {
    if (r.status === 401 || r.status === 403) {
      cfg.TURSO_TOKEN = '';
      writeLS(CFG_KEY, JSON.stringify(cfg));
      syncStatus = 'مفتاح الوصول غير صحيح — أعد إدخاله في الإعدادات';
      if (cur && cur[0] === home) home();
      throw new Error('HTTP ' + r.status);
    }
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  });
}

function pullFromCloud(silent) {
  if (!tursoHttpUrl() || !cfg.TURSO_TOKEN) return;
  if (!silent) { syncStatus = 'جاري المزامنة...'; if (cur && cur[0] === home) home(); }
  tursoExec('SELECT id, serial_no, shelf, box, length, width, height, category, name, notes, photo_data FROM dies ORDER BY id ASC')
    .then(function (data) {
      if (!data || !data.results || !data.results[0] || data.results[0].type !== 'ok') return;
      var res = data.results[0].response.result;
      var cols = res.cols.map(function (c) { return c.name; });
      var rows = res.rows.map(function (r) {
        var o = {};
        cols.forEach(function (c, i) {
          var cell = r[i];
          o[c] = (!cell || cell.type === 'null') ? null : (cell.type === 'integer' || cell.type === 'float' ? Number(cell.value) : cell.value);
        });
        return {
          id: o.id, s: o.serial_no || '', r: o.shelf, b: o.box,
          l: o.length, w: o.width, h: o.height,
          d: o.category || '', n: o.name || '', notes: o.notes || '', photo_data: o.photo_data || ''
        };
      });
      if (rows.length > 0) {
        var changed = JSON.stringify(rows) !== JSON.stringify(dies);
        dies = rows;
        persist();
        syncStatus = '✓ متصل بالسحابة (' + dies.length + ')';
        if (pendingDeepDieId != null) {
          tryOpenDeepLink(pendingDeepDieId);
        } else if (changed && cur && cur[0] !== edit && cur[0] !== size && cur[0] !== byName) {
          show();
        } else if (cur && cur[0] === home) {
          var sb = document.querySelector('.sync-bar');
          if (sb) sb.textContent = syncStatus;
        }
      }
    })
    .catch(function () { syncStatus = 'وضع بدون إنترنت (بيانات محلية)'; });
}

function pushSaveToCloud(d, isNew) {
  if (!tursoHttpUrl() || !cfg.TURSO_TOKEN) return;
  if (isNew) {
    tursoExec(
      'INSERT INTO dies (id, serial_no, shelf, box, length, width, height, category, name, notes, photo_data) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
      [d.id, d.s, d.r, d.b, d.l, d.w, d.h, d.d, d.n, d.notes || '', d.photo_data || '']
    ).catch(function () {});
  } else {
    tursoExec(
      'UPDATE dies SET serial_no=?, shelf=?, box=?, length=?, width=?, height=?, category=?, name=?, notes=?, photo_data=? WHERE id=?',
      [d.s, d.r, d.b, d.l, d.w, d.h, d.d, d.n, d.notes || '', d.photo_data || '', d.id]
    ).catch(function () {});
  }
}

function pushDeleteToCloud(id) {
  if (!tursoHttpUrl() || !cfg.TURSO_TOKEN) return;
  tursoExec('DELETE FROM dies WHERE id=?', [id]).catch(function () {});
}

// ============ HELPERS ============
function getShelves() {
  var m = {}; dies.forEach(function (d) { if (d.r != null && d.r !== '') m[d.r] = 1; });
  return Object.keys(m).map(Number).sort(function (a, b) { return a - b; });
}
function getCategories() {
  var c = {};
  dies.forEach(function (d) { var k = String(d.d || '').trim(); if (k) c[k] = (c[k] || 0) + 1; });
  return ['الكل'].concat(Object.keys(c).sort(function (a, b) { return c[b] - c[a]; }));
}
function dimHtml(d) {
  return '<span class="dim"><span>' + (d.l == null ? '؟' : d.l) + '</span><span>×</span><span>' + (d.w == null ? '؟' : d.w) + '</span><span>×</span><span>' + (d.h == null ? '؟' : d.h) + '</span></span>';
}
function locText(d) { return 'رف ' + esc(d.r == null ? '؟' : d.r) + '، مربع ' + esc(d.b == null ? '؟' : d.b); }
function matchesQuery(d, s) {
  if (!s) return true;
  var cleanNum = s.replace(/^#+/, '').trim();
  var ser = norm(d.s != null && d.s !== '' ? d.s : d.id);
  var idStr = norm(d.id);
  return norm(d.n).indexOf(s) >= 0 ||
    (cleanNum && ser.indexOf(cleanNum) >= 0) ||
    (cleanNum && idStr === cleanNum) ||
    norm(d.d).indexOf(s) >= 0 ||
    norm(d.notes).indexOf(s) >= 0 ||
    norm('رف ' + (d.r == null ? '' : d.r) + ' مربع ' + (d.b == null ? '' : d.b)).indexOf(s) >= 0;
}
function boostExactSerial(arr, s) {
  var cleanNum = s.replace(/^#+/, '').trim();
  if (!cleanNum) return arr;
  return arr.slice().sort(function (a, b) {
    var ae = norm(a.s != null && a.s !== '' ? a.s : a.id) === cleanNum ? 0 : 1;
    var be = norm(b.s != null && b.s !== '' ? b.s : b.id) === cleanNum ? 0 : 1;
    return ae - be;
  });
}
function card(d, extra, exact, rotated) {
  var dieNo = (d.s != null && d.s !== '') ? d.s : d.id;
  var badges = (exact ? '<span class="tag">✓ مطابق</span>' : '') + (rotated ? '<span class="tag-blue">طول/عرض مبدل</span>' : '');
  return '<button class="card' + (exact ? ' exact' : '') + '" onclick="go(detail,' + d.id + ')">' +
    (badges ? '<div style="margin-bottom:4px">' + badges + '</div>' : '') +
    '<div class="card-head">' +
      '<div class="card-title">' + esc(d.n || 'بدون اسم') + '</div>' +
      '<span class="die-num">رقم ' + esc(dieNo) + '</span>' +
    '</div>' +
    dimHtml(d) +
    (extra ? '<div style="font-size:17px">' + extra + '</div>' : '') +
    '<div>' + locText(d) + '</div></button>';
}
function shareText(txt) {
  if (navigator.share) { navigator.share({ text: txt }).catch(function () {}); }
  else { window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank'); }
}

// ============ SCREENS ============
function home() {
  var setupBanner = (!cfg.TURSO_TOKEN) ? '<button class="banner" style="font-size:18px" onclick="go(settings)">⚠ أدخل مفتاح المزامنة (مرة واحدة فقط)</button>' : '';
  app.innerHTML =
    '<div class="thumb-zone">' +
    '<div class="home-top">' +
      '<h1>الاسطمبات</h1>' +
    '</div>' +
    setupBanner +
    '<button class="blue big" onclick="go(size)">بحث بالمقاس</button>' +
    '<button class="dark big" onclick="go(byName)">بحث بالاسم أو الرقم</button>' +
    '<button onclick="go(allDies)">كل الاسطمبات (' + dies.length + ')</button>' +
    '<button onclick="go(shelves)">الأرفف والمربعات</button>' +
    '<button onclick="go(edit)">+ اسطمبة جديدة</button>' +
    '<div class="home-footer">' +
      '<button type="button" class="gear-btn" aria-label="الإعدادات والمزامنة" onclick="go(settings)">' + SETTINGS_SYNC_ICON + '</button>' +
      '<div class="sync-bar">' + esc(syncStatus || 'نسخة iPhone PWA') + '</div>' +
    '</div>' +
    '</div>';
}

function size() {
  function f(k, label) {
    return '<div class="dim-row"><span class="dim-lbl">' + label + '</span>' +
      '<input type="text" inputmode="decimal" maxlength="6" value="' + esc(q[k]) + '" oninput="this.value=sanitizeDec(this.value);q.' + k + '=this.value"></div>';
  }
  app.innerHTML = '<div class="thumb-zone">' + head('المقاس بالسنتي') +
    '<form onsubmit="event.preventDefault();search()">' +
    f('l', 'الطول') + f('w', 'العرض') + f('h', 'الارتفاع') +
    f('t', q.split ? 'سماح الطول' : 'السماح ±') +
    (q.split ? f('tw', 'سماح العرض') + f('th', 'سماح الارتفاع') : '') +
    '<div class="row">' +
      '<button type="button" style="min-height:46px;font-size:17px" onclick="q.split=!q.split;size()">' + (q.split ? 'سماح واحد' : 'سماح لكل مقاس') + '</button>' +
      '<button type="button" class="' + (q.rotate ? 'green' : '') + '" style="min-height:46px;font-size:17px" onclick="q.rotate=!q.rotate;size()">' + (q.rotate ? '✓ تبديل ط/ع' : 'بدون تبديل') + '</button>' +
    '</div>' +
    '<div id="e" class="err"></div>' +
    '<button type="submit" class="blue">ابحث</button></form></div>';
}

function search() {
  var v = [num(q.l), num(q.w), num(q.h)];
  if (v.indexOf(null) >= 0) { $('e').textContent = 'اكتب الطول والعرض والارتفاع'; return; }
  sortBy = 'closest'; exactOnly = false;
  go(results);
}

function filterSortBar(isSize, cbName) {
  var shs = getShelves(), cats = getCategories();
  var sorts = (isSize ? [['closest', 'الأقرب']] : []).concat([['loc', 'رف/مربع'], ['serial', 'الرقم'], ['name', 'الاسم'], ['smallest', 'الأصغر'], ['largest', 'الأكبر']]);
  return '<div class="fbox">' +
    '<div class="chips"><span>ترتيب:</span>' + sorts.map(function (x) { return '<button class="chip' + (sortBy === x[0] ? ' on' : '') + '" onclick="sortBy=\'' + x[0] + '\';' + cbName + '()">' + x[1] + '</button>'; }).join('') + '</div>' +
    '<div class="chips"><span>تصفية:</span>' +
      (isSize ? '<button class="chip' + (exactOnly ? ' ok' : '') + '" onclick="exactOnly=!exactOnly;' + cbName + '()">مطابق فقط</button>' : '') +
      '<button class="chip' + (shelfFilter === 'all' ? ' on' : '') + '" onclick="shelfFilter=\'all\';' + cbName + '()">كل الأرفف</button>' +
      shs.map(function (s) { return '<button class="chip' + (shelfFilter === String(s) ? ' on' : '') + '" onclick="shelfFilter=\'' + s + '\';' + cbName + '()">رف ' + s + '</button>'; }).join('') +
    '</div>' +
    '<div style="display:flex;align-items:center;gap:10px;margin-top:8px"><span style="flex:0 0 54px;font-size:16px">النوع:</span>' +
      '<select onchange="catFilter=this.value;' + cbName + '()">' +
        cats.map(function (c) { return '<option value="' + esc(c) + '"' + (catFilter === c ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') +
      '</select></div></div>';
}

function sortList(arr, isSize) {
  return arr.slice().sort(function (A, B) {
    var a = isSize ? A[1] : A, b = isSize ? B[1] : B;
    if (sortBy === 'closest' && isSize) return A[0] - B[0];
    if (sortBy === 'serial') return (+a.s || 999999) - (+b.s || 999999);
    if (sortBy === 'name') return String(a.n || 'ي').localeCompare(String(b.n || 'ي'), 'ar');
    if (sortBy === 'loc') return (+a.r || 999) - (+b.r || 999) || (+a.b || 999) - (+b.b || 999);
    if (sortBy === 'largest') return (+b.l || 0) - (+a.l || 0);
    if (sortBy === 'smallest') return (+a.l || 999) - (+b.l || 999);
    return 0;
  });
}

function results() {
  var v = [num(q.l), num(q.w), num(q.h)], t = num(q.t) || 0;
  var T = q.split ? [t, num(q.tw) || 0, num(q.th) || 0] : [t, t, t];
  var out = [];
  dies.forEach(function (d) {
    if (d.l == null || d.w == null || d.h == null) return;
    var dH = Math.round((d.h - v[2]) * 100) / 100;
    if (Math.abs(dH) > T[2] + 1e-9) return;
    function chk(L, W) {
      var dL = Math.round((L - v[0]) * 100) / 100, dW = Math.round((W - v[1]) * 100) / 100;
      if (Math.abs(dL) > T[0] + 1e-9 || Math.abs(dW) > T[1] + 1e-9) return null;
      return [Math.round((Math.abs(dL) + Math.abs(dW) + Math.abs(dH)) * 100) / 100, dL, dW];
    }
    var best = chk(d.l, d.w), rot = false;
    if (q.rotate) { var sw = chk(d.w, d.l); if (sw && (!best || sw[0] < best[0])) { best = sw; rot = true; } }
    if (!best) return;
    var words = [];
    if (best[1]) words.push((best[1] > 0 ? 'أطول ' : 'أقصر ') + Math.abs(best[1]));
    if (best[2]) words.push((best[2] > 0 ? 'أعرض ' : 'أضيق ') + Math.abs(best[2]));
    if (dH) words.push((dH > 0 ? 'أعلى ' : 'أوطى ') + Math.abs(dH));
    out.push([best[0], d, words.join('، '), rot]);
  });
  var filtered = sortList(out.filter(function (o) {
    if (exactOnly && o[0] !== 0) return false;
    if (catFilter !== 'الكل' && o[1].d !== catFilter) return false;
    if (shelfFilter !== 'all' && String(o[1].r) !== shelfFilter) return false;
    return true;
  }), true);
  var tolTxt = q.split ? ('ط±' + t + ' ع±' + (num(q.tw) || 0) + ' إ±' + (num(q.th) || 0)) : ('±' + t + ' سم');
  var critBar = '<div class="banner" style="padding:10px 14px;background:linear-gradient(135deg,#E0ECFF,#EEF4FF);color:#0F172A;box-shadow:0 3px 10px rgba(37,99,235,0.12)"><div style="font-size:15px;color:#475569">تبحث عن:</div><div style="font-size:22px;font-weight:900;direction:rtl">' + v[0] + ' × ' + v[1] + ' × ' + v[2] + ' سم <span class="tag-blue">' + tolTxt + '</span></div></div>';
  app.innerHTML = head('النتائج: ' + filtered.length) + critBar + (out.length ? filterSortBar(true, 'results') : '') +
    (filtered.length ? filtered.slice(0, 50).map(function (o) { return card(o[1], o[2], o[0] === 0, o[3]); }).join('') : '<p style="text-align:center">مفيش اسطمبة مطابقة.</p>');
}

function byName() {
  app.innerHTML = head('بحث بالاسم أو الرقم') + '<input placeholder="اكتب اسم الاسطمبة أو رقمها" value="' + esc(q.name) + '" oninput="q.name=this.value;showList()"><div id="list"></div>';
  showList();
}
function showList() {
  var s = norm(q.name); if (!s) { $('list').innerHTML = ''; return; }
  var raw = dies.filter(function (d) { return matchesQuery(d, s); });
  var r = raw.filter(function (d) {
    if (catFilter !== 'الكل' && d.d !== catFilter) return false;
    if (shelfFilter !== 'all' && String(d.r) !== shelfFilter) return false;
    return true;
  });
  r = sortBy === 'closest' ? boostExactSerial(r, s) : sortList(r, false);
  $('list').innerHTML = '<div style="background:#E0ECFF;border-radius:14px;padding:8px 12px;margin:8px 0;font-size:17px">تبحث عن: <b>"' + esc(q.name) + '"</b> — ' + r.length + ' اسطمبة</div>' +
    (raw.length ? filterSortBar(false, 'showList') : '') + r.slice(0, 60).map(function (d) { return card(d); }).join('');
}

function allDies() {
  app.innerHTML = head('كل الاسطمبات (' + dies.length + ')') + '<input placeholder="ابحث بالاسم أو الرقم أو النوع" value="' + esc(allQuery) + '" oninput="allQuery=this.value;renderAllList()"><div id="allList"></div>';
  renderAllList();
}
function renderAllList() {
  var s = norm(allQuery);
  var raw = dies.filter(function (d) { return matchesQuery(d, s); });
  var r = raw.filter(function (d) {
    if (catFilter !== 'الكل' && d.d !== catFilter) return false;
    if (shelfFilter !== 'all' && String(d.r) !== shelfFilter) return false;
    return true;
  });
  r = (sortBy === 'closest' && s) ? boostExactSerial(r, s) : sortList(r, false);
  $('allList').innerHTML = '<p style="margin:8px 4px">عرض ' + Math.min(r.length, 100) + ' من ' + r.length + ' اسطمبة</p>' + filterSortBar(false, 'renderAllList') + r.slice(0, 100).map(function (d) { return card(d); }).join('');
}

function shelves() {
  var shs = getShelves();
  if (shs.indexOf(pickedShelf) < 0 && shs.length) pickedShelf = shs[0];
  var boxes = {}; dies.forEach(function (d) { if (+d.r === +pickedShelf && d.b != null) boxes[d.b] = (boxes[d.b] || 0) + 1; });
  var bKeys = Object.keys(boxes).map(Number).sort(function (a, b) { return a - b; });
  app.innerHTML = head('الأرفف والمربعات') +
    '<div class="shelf-panel">' +
      '<div class="section-lbl">الأرفف</div>' +
      '<div class="shelf-tabs">' + shs.map(function (s) { return '<button type="button" class="shelf-tab' + (s === pickedShelf ? ' blue' : '') + '" onclick="pickedShelf=' + s + ';shelves()">رف ' + s + '</button>'; }).join('') + '</div>' +
    '</div>' +
    '<div class="shelf-divider"></div>' +
    '<div class="section-lbl">المربعات في رف ' + pickedShelf + '</div>' +
    '<div class="grid">' + bKeys.map(function (b) { return '<button class="boxb" onclick="go(boxList,' + b + ')">مربع ' + b + '<small>' + boxes[b] + ' اسطمبة</small></button>'; }).join('') + '</div>';
}
function boxList(b) {
  app.innerHTML = head('رف ' + pickedShelf + ' • مربع ' + b) + dies.filter(function (d) { return +d.r === +pickedShelf && +d.b === +b; }).map(function (d) { return card(d); }).join('');
}

function detail(id) {
  var d = findDie(id); if (!d) { back(); return; }
  window._lastShare = 'الاسطمبة: ' + (d.n || 'بدون اسم') + '\nرقم: ' + (d.s || d.id) + '\nرف ' + (d.r || '؟') + '، مربع ' + (d.b || '؟') + '\nالمقاس: ' + (d.l || '؟') + ' × ' + (d.w || '؟') + ' × ' + (d.h || '؟');
  app.innerHTML = head(esc(d.n || 'بدون اسم')) +
    (d.photo_data ? '<img src="' + d.photo_data + '">' : '') +
    '<div class="row"><div class="sign">رف<b>' + esc(d.r == null ? '؟' : d.r) + '</b></div><div class="sign">مربع<b>' + esc(d.b == null ? '؟' : d.b) + '</b></div></div>' +
    dimHtml(d) + '<div class="die-meta"><span class="die-num">رقم ' + esc((d.s != null && d.s !== '') ? d.s : d.id) + '</span>' + (d.d ? '<span>• ' + esc(d.d) + '</span>' : '') + '</div>' +
    '<button class="green" onclick="shareText(window._lastShare)">مشاركة</button>' +
    '<button class="dark" onclick="go(edit,' + id + ')">تعديل</button>';
}

function handleIosPhoto(input) {
  var file = input.files && input.files[0]; if (!file || !draft) return;
  var reader = new FileReader();
  reader.onload = function () {
    var img = new Image();
    img.onload = function () {
      var maxW = 800, scale = img.width > maxW ? maxW / img.width : 1;
      var canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale); canvas.height = Math.round(img.height * scale);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      draft.photo_data = canvas.toDataURL('image/jpeg', 0.72);
      show();
    };
    img.src = String(reader.result || '');
  };
  reader.readAsDataURL(file);
}

function onDraftCatSelect(val, id) {
  if (!draft) return;
  if (val === '__NEW__') { draft._addingCat = true; draft.d = ''; }
  else { draft._addingCat = false; draft.d = val; }
  edit(id || 0);
}
function pickDraftCat(c) { if (!draft) return; draft.d = c; draft._addingCat = false; edit(draft.key || 0); }

function edit(id) {
  if (!draft || draft.key !== (id || 0)) {
    var d = id ? findDie(id) : { s: dies.reduce(function (m, x) { return Math.max(m, +x.s || 0); }, 0) + 1, r: '', b: '', n: '', d: '', l: '', w: '', h: '', photo_data: '' };
    draft = JSON.parse(JSON.stringify(d)); draft.key = id || 0; draft.old = id ? d.s : null;
  }
  function f(k, l, dec) {
    return '<div>' + l + '<input id="f_' + k + '" value="' + esc(draft[k] == null ? '' : draft[k]) + '" ' +
      (dec ? 'type="text" inputmode="decimal" oninput="this.value=sanitizeDec(this.value);draft.' + k + '=this.value;check()"' : 'oninput="draft.' + k + '=this.value;check()"') + '></div>';
  }
  var cats = getCategories().filter(function (c) { return c !== 'الكل'; });
  if (draft.d && cats.indexOf(draft.d) < 0) cats.unshift(draft.d);
  app.innerHTML = head(id ? 'تعديل' : 'اسطمبة جديدة') +
    '<div class="row">' + f('s', 'الرقم المسلسل', true) + '</div><div id="e" class="err"></div>' +
    '<div class="row">' + f('l', 'الطول', true) + f('w', 'العرض', true) + f('h', 'الارتفاع', true) + '</div>' +
    '<div class="row">' + f('r', 'رف', true) + f('b', 'مربع', true) + '</div>' +
    '<div class="row">' + f('n', 'الاسم', false) + '</div>' +
    '<div class="fbox"><div style="margin-bottom:6px">الوصف / النوع</div>' +
    '<select onchange="onDraftCatSelect(this.value,' + (id || 0) + ')">' +
      '<option value=""' + (!draft.d && !draft._addingCat ? ' selected' : '') + '>— اختر النوع —</option>' +
      cats.map(function (c) { return '<option value="' + esc(c) + '"' + (draft.d === c && !draft._addingCat ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') +
      '<option value="__NEW__"' + (draft._addingCat ? ' selected' : '') + '>+ نوع جديد...</option>' +
    '</select>' +
    (draft._addingCat ? '<input style="margin-top:8px" placeholder="اكتب النوع الجديد..." value="' + esc(draft.d || '') + '" oninput="draft.d=this.value">' : '') + '</div>' +
    (draft.photo_data ? '<img src="' + draft.photo_data + '">' : '') +
    '<input id="ios_file" type="file" accept="image/*" style="display:none" onchange="handleIosPhoto(this)">' +
    '<button type="button" onclick="$(\'ios_file\').click()">📷 تصوير أو اختيار صورة</button>' +
    '<button id="save" class="blue" onclick="save()">حفظ</button>' +
    (id ? '<button style="color:#A11D1D" onclick="del(this,' + id + ')">مسح الاسطمبة</button>' : '');
  check();
}

function check() {
  var s = num(draft.s), m = '';
  if (s === null) m = 'اكتب الرقم المسلسل';
  else if (!draft.key || s !== +draft.old) {
    var o = dies.filter(function (d) { return d.id !== draft.key && +d.s === s; })[0];
    if (o) m = 'الرقم ' + s + ' مستعمل في: ' + (o.n || 'بدون اسم');
  }
  $('e').textContent = m; $('save').disabled = !!m; $('save').style.opacity = m ? 0.4 : 1;
}
function save() {
  var isNew = !draft.key;
  var d = { id: draft.key || dies.reduce(function (m, x) { return Math.max(m, x.id); }, 0) + 1, s: String(num(draft.s)), photo_data: draft.photo_data || '', r: num(draft.r), b: num(draft.b), l: num(draft.l), w: num(draft.w), h: num(draft.h), n: String(draft.n || '').trim(), d: String(draft.d || '').trim() };
  if (d.l === null || d.w === null || d.h === null) { $('e').textContent = 'اكتب الطول والعرض والارتفاع'; scrollTo(0, 0); return; }
  var idx = dies.map(function (x) { return x.id; }).indexOf(d.id);
  if (idx < 0) dies.push(d); else dies[idx] = d;
  persist(); pushSaveToCloud(d, isNew); draft = null; cur = stack.pop();
  if (!isNew && cur) show(); else go(detail, d.id);
}
function del(b, id) {
  if (!b.ok) { b.ok = 1; b.textContent = 'دوس تاني للتأكيد'; return; }
  dies = dies.filter(function (d) { return d.id !== id; });
  persist(); pushDeleteToCloud(id); draft = null; stack = []; cur = null; go(home);
}
function settings() {
  app.innerHTML = head('الإعدادات والمزامنة') +
    '<div style="margin:8px 0">رابط قاعدة البيانات (Turso)<input style="font-size:15px;direction:ltr" id="c_url" value="' + esc(cfg.TURSO_URL || '') + '"></div>' +
    (!cfg.TURSO_TOKEN ? '<div style="margin:8px 0">مفتاح الوصول (Token)<input type="password" style="font-size:15px;direction:ltr" id="c_tok" value=""></div>' : '') +
    '<button class="blue" onclick="saveCfg()">حفظ ومزامنة الآن</button>';
}
function saveCfg() {
  cfg.TURSO_URL = $('c_url').value.trim();
  var tokEl = $('c_tok');
  if (tokEl) {
    var tv = tokEl.value.trim();
    if (tv) cfg.TURSO_TOKEN = tv;
  }
  writeLS(CFG_KEY, JSON.stringify(cfg)); pullFromCloud(false); back();
}

// Instant ripple + press feedback
(function () {
  function getBtn(t) { while (t && t !== document) { if (t.tagName === 'BUTTON') return t; t = t.parentNode; } return null; }
  function press(btn, x, y) {
    btn.classList.add('is-pressed');
    var rect = btn.getBoundingClientRect(), r = document.createElement('span');
    r.className = 'ripple'; r.style.left = (x ? x - rect.left : rect.width / 2) + 'px'; r.style.top = (y ? y - rect.top : rect.height / 2) + 'px';
    btn.appendChild(r); setTimeout(function () { btn.classList.remove('is-pressed'); }, 170); setTimeout(function () { if (r.parentNode) r.parentNode.removeChild(r); }, 520);
  }
  document.addEventListener('touchstart', function (e) { var b = getBtn(e.target); if (b) press(b, e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
  document.addEventListener('mousedown', function (e) { var b = getBtn(e.target); if (b) press(b, e.clientX, e.clientY); }, true);
})();

go(home);
tryOpenDeepLink(location.search);
pullFromCloud(true);
setInterval(function () { if (document.visibilityState === 'visible') pullFromCloud(true); }, 8000);
document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') pullFromCloud(true); });
