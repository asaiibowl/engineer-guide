/* EP 進行管理チェックリスト (依存なし / ES2020) */
(function () {
  'use strict';

  var SCRIPT_SRC = (document.currentScript && document.currentScript.src) || '';
  var STORAGE_KEY = 'engineer-guide-tracker-v1';

  var stepsPromise = null;
  var pageCache = new Map();

  // ---------- 小さなユーティリティ ----------
  function h(tag, props) {
    var el = document.createElement(tag);
    if (props) {
      Object.keys(props).forEach(function (k) {
        var v = props[k];
        if (v === undefined || v === null || v === false) return;
        if (k === 'class') el.className = v;
        else if (k === 'text') el.textContent = v;
        else if (k.slice(0, 2) === 'on' && typeof v === 'function') el.addEventListener(k.slice(2), v);
        else if (k === 'value') el.value = v;
        else if (k === 'checked') el.checked = !!v;
        else el.setAttribute(k, v === true ? '' : String(v));
      });
    }
    for (var i = 2; i < arguments.length; i++) {
      var c = arguments[i];
      if (c === null || c === undefined || c === false) continue;
      el.append(c.nodeType ? c : document.createTextNode(String(c)));
    }
    return el;
  }

  function genId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function isObj(v) {
    return v !== null && typeof v === 'object' && !Array.isArray(v);
  }

  function pct(done, total) {
    return total === 0 ? 0 : Math.round((done / total) * 100);
  }

  // ---------- URL ----------
  function siteRoot() {
    return new URL('../../', SCRIPT_SRC).href;
  }

  function refToUrl(ref) {
    var parts = ref.split('#');
    var page = parts[0];
    var anchor = parts[1] || '';
    var root = siteRoot();
    var path;
    if (page === 'README.md' || page === 'index.md') path = '';
    else if (/(^|\/)(README|index)\.md$/.test(page)) path = page.replace(/(README|index)\.md$/, '');
    else path = page.replace(/\.md$/, '/');
    return { page: root + path, anchor: anchor };
  }

  // ---------- steps.json ----------
  function loadSteps() {
    if (!stepsPromise) {
      stepsPromise = fetch(new URL('steps.json', SCRIPT_SRC).href)
        .then(function (r) {
          if (!r.ok) throw new Error('HTTP ' + r.status);
          return r.json();
        });
    }
    return stepsPromise;
  }

  // ---------- 保存 ----------
  var storageOk = true;

  var MAX_FILE_BYTES = 1024 * 1024;
  var MAX_TITLE = 100;
  var MAX_NOTES = 5000;
  var MAX_ALBUMS = 50;
  var MAX_SONGS = 100;
  var FORBIDDEN_KEYS = ['__proto__', 'constructor', 'prototype'];

  function emptyState() {
    return { version: 1, albums: [], activeAlbumId: null };
  }

  // 完了マップ: プロトタイプなし・own key かつ値が true のものだけ
  function newMap() {
    return Object.create(null);
  }

  function sanitizeChecks(src) {
    var out = newMap();
    if (!isObj(src)) return out;
    Object.keys(src).forEach(function (k) {
      if (FORBIDDEN_KEYS.indexOf(k) !== -1) return;
      if (src[k] === true) out[k] = true;
    });
    return out;
  }

  function uniqueId(used) {
    var id = genId();
    while (used.has(id)) id = genId();
    return id;
  }

  function normalizeState(raw) {
    // 形を検証し正規化。不正なら null。
    if (!isObj(raw) || raw.version !== 1 || !Array.isArray(raw.albums)) return null;
    if (raw.albums.length > MAX_ALBUMS) return null;
    var albums = [];
    var albumIds = new Set();
    var activeNewId = null;
    for (var i = 0; i < raw.albums.length; i++) {
      var a = raw.albums[i];
      if (!isObj(a) || typeof a.title !== 'string' || !Array.isArray(a.songs)) return null;
      if (a.songs.length > MAX_SONGS) return null;
      var songs = [];
      var songIds = new Set();
      for (var j = 0; j < a.songs.length; j++) {
        var s = a.songs[j];
        if (!isObj(s) || typeof s.title !== 'string') return null;
        if (s.checks !== undefined && !isObj(s.checks)) return null;
        var sid = (typeof s.id === 'string' && s.id !== '' && !songIds.has(s.id)) ? s.id : uniqueId(songIds);
        songIds.add(sid);
        songs.push({
          id: sid, title: s.title.slice(0, MAX_TITLE),
          notes: typeof s.notes === 'string' ? s.notes.slice(0, MAX_NOTES) : '',
          checks: sanitizeChecks(s.checks)
        });
      }
      if (a.albumChecks !== undefined && !isObj(a.albumChecks)) return null;
      var aid = (typeof a.id === 'string' && a.id !== '' && !albumIds.has(a.id)) ? a.id : uniqueId(albumIds);
      albumIds.add(aid);
      if (activeNewId === null && typeof raw.activeAlbumId === 'string' && a.id === raw.activeAlbumId && aid === a.id) activeNewId = aid;
      albums.push({
        id: aid, title: a.title.slice(0, MAX_TITLE),
        createdAt: typeof a.createdAt === 'string' ? a.createdAt.slice(0, 40) : new Date().toISOString(),
        songs: songs,
        albumChecks: sanitizeChecks(a.albumChecks),
        albumNotes: typeof a.albumNotes === 'string' ? a.albumNotes.slice(0, MAX_NOTES) : ''
      });
    }
    var active = activeNewId !== null ? activeNewId : (albums[0] ? albums[0].id : null);
    return { version: 1, albums: albums, activeAlbumId: active };
  }

  // 戻り値: { state, warning }。壊れたデータは上書きせず退避する。
  function loadState() {
    var txt = null;
    try {
      txt = window.localStorage.getItem(STORAGE_KEY);
    } catch (e) {
      storageOk = false;
      return { state: emptyState(), warning: '' };
    }
    if (!txt) return { state: emptyState(), warning: '' };
    var parsed = null;
    try { parsed = normalizeState(JSON.parse(txt)); } catch (e) { parsed = null; }
    if (parsed) return { state: parsed, warning: '' };
    try {
      window.localStorage.setItem(STORAGE_KEY + '-backup-' + Date.now(), txt);
    } catch (e) { /* 退避に失敗しても起動は続ける */ }
    return {
      state: emptyState(),
      warning: '保存データを読み込めなかったため、バックアップを退避して新しく始めました'
    };
  }

  function saveState(state) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      storageOk = true;
      return true;
    } catch (e) {
      storageOk = false;
      var w = document.querySelector('.tracker-storage-warning');
      if (w) w.hidden = false;
      return false;
    }
  }

  // ---------- 集計 ----------
  function phaseItems(phase) {
    var out = [];
    phase.stages.forEach(function (st) { st.items.forEach(function (it) { out.push(it); }); });
    return out;
  }

  // steps.json に存在しない itemId は数えない（データは消さない）
  function countChecks(phase, checks) {
    var items = phaseItems(phase);
    var done = 0;
    items.forEach(function (it) { if (checks[it.id]) done++; });
    return { done: done, total: items.length };
  }

  // ---------- アプリ本体 ----------
  function start(root, steps) {
    var loaded = loadState();
    var state = loaded.state;
    var loadWarning = loaded.warning;
    var ui = { phaseId: steps.phases[0].id, songId: null };
    var stageOpen = new Map();
    var pendingFlush = null;
    var dialogCtx = null;

    var phaseById = {};
    steps.phases.forEach(function (p) { phaseById[p.id] = p; });
    var mixPhase = phaseById['mix'] || steps.phases[0];
    var masterPhase = phaseById['master'] || steps.phases[steps.phases.length - 1];

    function save() { return saveState(state); }

    function activeAlbum() {
      return state.albums.find(function (a) { return a.id === state.activeAlbumId; }) || null;
    }

    function flush() {
      if (pendingFlush) { var f = pendingFlush; pendingFlush = null; f(); }
    }

    function songProgress(song, phase) { return countChecks(phase, song.checks); }
    function albumPhaseProgress(album, phase) { return countChecks(phase, album.albumChecks); }
    function phaseProgress(album, phase) {
      if (phase.scope === 'album') return albumPhaseProgress(album, phase);
      var d = 0, t = 0;
      album.songs.forEach(function (s) { var c = songProgress(s, phase); d += c.done; t += c.total; });
      return { done: d, total: t };
    }
    function phaseComplete(album, phase) {
      var p = phaseProgress(album, phase);
      return p.total > 0 && p.done === p.total;
    }

    function isChecked(album, phase, song, itemId) {
      return phase.scope === 'album' ? !!album.albumChecks[itemId] : !!(song && song.checks[itemId]);
    }

    function setChecked(album, phase, song, itemId, val) {
      var map = phase.scope === 'album' ? album.albumChecks : (song && song.checks);
      if (!map) return;
      if (val) map[itemId] = true; else delete map[itemId];
      save();
    }

    function currentSong(album) {
      var s = album.songs.find(function (x) { return x.id === ui.songId; });
      if (!s) { s = album.songs[0] || null; ui.songId = s ? s.id : null; }
      return s;
    }

    // ---------- 描画 ----------
    function render() {
      flush();
      var y = window.scrollY;
      root.textContent = '';
      // append(null) は "null" という文字を挿入してしまうので除外する
      root.append.apply(root, [renderStorageWarning(), renderLoadWarning(), renderAlbumBar()].filter(Boolean));
      var album = activeAlbum();
      if (album) {
        root.append(renderSongs(album), renderOverview(album), renderChecklist(album));
      }
      root.append(renderDataTools());
      window.scrollTo(0, y);
    }

    function renderStorageWarning() {
      return h('p', {
        class: 'tracker-storage-warning',
        role: 'status',
        hidden: storageOk ? true : null,
        text: 'このブラウザでは保存できません。ページを閉じるとデータが消えます。JSON で書き出してください。'
      });
    }

    function renderLoadWarning() {
      return loadWarning ? h('p', { class: 'tracker-warn', role: 'status', text: loadWarning }) : null;
    }

    function showNotice(text) {
      var el = h('p', { class: 'tracker-notice', role: 'status', text: text });
      root.prepend(el);
      setTimeout(function () { el.remove(); }, 6000);
    }

    // 1. アルバム選択バー
    function renderAlbumBar() {
      var bar = h('section', { class: 'tracker-section tracker-albumbar', 'aria-label': 'アルバム' });
      var nameInput = h('input', {
        type: 'text', id: 'tracker-new-album', placeholder: 'アルバム名（例: 1st EP）', maxlength: 100, autocomplete: 'off'
      });
      function create() {
        var name = nameInput.value.trim();
        if (!name) { nameInput.focus(); return; }
        var a = { id: genId(), title: name, createdAt: new Date().toISOString(), songs: [], albumChecks: newMap(), albumNotes: '' };
        state.albums.push(a);
        state.activeAlbumId = a.id;
        ui.songId = null;
        save();
        render();
      }
      var form = h('form', { class: 'tracker-row', onsubmit: function (e) { e.preventDefault(); create(); } },
        h('label', { for: 'tracker-new-album', class: 'tracker-label', text: state.albums.length ? '新しいアルバム' : 'アルバムを作成' }),
        nameInput,
        h('button', { type: 'submit', class: 'tracker-btn tracker-btn-primary', text: '作成' }));

      if (!state.albums.length) {
        bar.append(h('p', { text: 'まだアルバムがありません。名前を付けて作成してください。' }), form);
        return bar;
      }

      var sel = h('select', {
        id: 'tracker-album-select',
        onchange: function () { state.activeAlbumId = sel.value; ui.songId = null; save(); render(); }
      });
      state.albums.forEach(function (a) {
        var o = h('option', { value: a.id, text: a.title });
        if (a.id === state.activeAlbumId) o.selected = true;
        sel.append(o);
      });
      var album = activeAlbum();
      bar.append(
        h('div', { class: 'tracker-row' },
          h('label', { for: 'tracker-album-select', class: 'tracker-label', text: 'アルバム' }),
          sel,
          h('button', { type: 'button', class: 'tracker-btn', text: '名前変更', onclick: function () {
            var n = window.prompt('新しいアルバム名', album.title);
            if (n && n.trim()) { album.title = n.trim(); save(); render(); }
          } }),
          h('button', { type: 'button', class: 'tracker-btn tracker-btn-danger', text: '削除', onclick: function () {
            if (!window.confirm('アルバム「' + album.title + '」を削除します。元に戻せません。よろしいですか？')) return;
            state.albums = state.albums.filter(function (a) { return a.id !== album.id; });
            state.activeAlbumId = state.albums[0] ? state.albums[0].id : null;
            ui.songId = null;
            save(); render();
          } })),
        form);
      return bar;
    }

    // 2. 曲の管理
    function renderSongs(album) {
      var sec = h('section', { class: 'tracker-section', 'aria-labelledby': 'tracker-h-songs' },
        h('h2', { id: 'tracker-h-songs', text: '曲の管理' }));
      var input = h('input', { type: 'text', id: 'tracker-new-song', placeholder: '曲名', maxlength: 100, autocomplete: 'off' });
      sec.append(h('form', { class: 'tracker-row', onsubmit: function (e) {
        e.preventDefault();
        var name = input.value.trim();
        if (!name) { input.focus(); return; }
        var s = { id: genId(), title: name, notes: '', checks: newMap() };
        album.songs.push(s);
        if (!ui.songId) ui.songId = s.id;
        save(); render();
        var again = document.getElementById('tracker-new-song');
        if (again) again.focus();
      } },
        h('label', { for: 'tracker-new-song', class: 'tracker-label', text: '曲を追加' }),
        input,
        h('button', { type: 'submit', class: 'tracker-btn tracker-btn-primary', text: '追加' })));

      if (!album.songs.length) {
        sec.append(h('p', { class: 'tracker-muted', text: '曲がまだありません。' }));
        return sec;
      }
      var list = h('ul', { class: 'tracker-songlist' });
      album.songs.forEach(function (song, idx) {
        function move(d) {
          var j = idx + d;
          if (j < 0 || j >= album.songs.length) return;
          var t = album.songs[idx]; album.songs[idx] = album.songs[j]; album.songs[j] = t;
          save(); render();
        }
        list.append(h('li', { class: 'tracker-songitem' },
          h('span', { class: 'tracker-songname', text: (idx + 1) + '. ' + song.title }),
          h('span', { class: 'tracker-btns' },
            h('button', { type: 'button', class: 'tracker-btn', text: '↑', 'aria-label': song.title + ' を上へ', disabled: idx === 0 ? true : null, onclick: function () { move(-1); } }),
            h('button', { type: 'button', class: 'tracker-btn', text: '↓', 'aria-label': song.title + ' を下へ', disabled: idx === album.songs.length - 1 ? true : null, onclick: function () { move(1); } }),
            h('button', { type: 'button', class: 'tracker-btn', text: '名前変更', 'aria-label': song.title + ' の名前変更', onclick: function () {
              var n = window.prompt('新しい曲名', song.title);
              if (n && n.trim()) { song.title = n.trim(); save(); render(); }
            } }),
            h('button', { type: 'button', class: 'tracker-btn tracker-btn-danger', text: '削除', 'aria-label': song.title + ' を削除', onclick: function () {
              if (!window.confirm('曲「' + song.title + '」を削除します。チェック状況も失われます。よろしいですか？')) return;
              album.songs.splice(idx, 1);
              if (ui.songId === song.id) ui.songId = null;
              save(); render();
            } }))));
      });
      sec.append(list);
      return sec;
    }

    function progressBar(done, total, label) {
      var p = pct(done, total);
      return h('span', { class: 'tracker-progress' },
        h('span', { class: 'tracker-bar', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': p, 'aria-label': label || '進捗' },
          h('span', { class: 'tracker-bar-fill', style: 'width:' + p + '%' })),
        h('span', { class: 'tracker-pct', text: p + '%' }));
    }

    function openChecklist(phaseId, songId) {
      ui.phaseId = phaseId;
      if (songId) ui.songId = songId;
      render();
      var el = document.getElementById('tracker-checklist');
      if (el) el.scrollIntoView({ block: 'start' });
    }

    // 3. アルバム概要
    function renderOverview(album) {
      var sec = h('section', { class: 'tracker-section', 'aria-labelledby': 'tracker-h-overview' },
        h('h2', { id: 'tracker-h-overview', text: '進捗の概要' }));

      var od = 0, ot = 0;
      steps.phases.forEach(function (p) {
        var c = phaseProgress(album, p); od += c.done; ot += c.total;
      });
      sec.append(h('div', { class: 'tracker-overall' }, h('strong', { text: '全体の進捗' }), progressBar(od, ot, '全体の進捗')));

      if (album.songs.length) {
        var tbody = h('tbody');
        album.songs.forEach(function (s) {
          var tr = h('tr', null, h('th', { scope: 'row' },
            h('button', { type: 'button', class: 'tracker-link', text: s.title, onclick: function () { openChecklist(mixPhase.id, s.id); } })));
          [mixPhase, masterPhase].forEach(function (p) {
            var c = songProgress(s, p);
            tr.append(h('td', null, h('button', {
              type: 'button', class: 'tracker-cell', 'aria-label': s.title + ' の' + p.title + ' ' + pct(c.done, c.total) + '%（開く）',
              onclick: function () { openChecklist(p.id, s.id); }
            }, progressBar(c.done, c.total, s.title + ' ' + p.title))));
          });
          tbody.append(tr);
        });
        var head = h('tr', null, h('th', { scope: 'col', text: '曲' }),
          h('th', { scope: 'col' }, h('button', { type: 'button', class: 'tracker-link', text: 'ミックス', onclick: function () { openChecklist(mixPhase.id, ui.songId); } })),
          h('th', { scope: 'col' }, h('button', { type: 'button', class: 'tracker-link', text: 'マスタリング', onclick: function () { openChecklist(masterPhase.id, ui.songId); } })));
        sec.append(h('table', { class: 'tracker-table' }, h('thead', null, head), tbody));
      }

      var ul = h('ul', { class: 'tracker-albumphases' });
      steps.phases.filter(function (p) { return p.scope === 'album'; }).forEach(function (p) {
        var c = albumPhaseProgress(album, p);
        ul.append(h('li', null,
          h('button', { type: 'button', class: 'tracker-link', text: p.title, onclick: function () { openChecklist(p.id); } }),
          progressBar(c.done, c.total, p.title)));
      });
      sec.append(h('h3', { text: 'アルバム単位の工程' }), ul);
      return sec;
    }

    // 4. チェックリスト
    function renderChecklist(album) {
      var sec = h('section', { class: 'tracker-section', id: 'tracker-checklist', 'aria-labelledby': 'tracker-h-check' },
        h('h2', { id: 'tracker-h-check', text: 'チェックリスト' }));
      var phase = phaseById[ui.phaseId] || steps.phases[0];

      var tabs = h('div', { class: 'tracker-tabs', role: 'group', 'aria-label': 'フェーズ' });
      steps.phases.forEach(function (p) {
        tabs.append(h('button', {
          type: 'button', class: 'tracker-tab', text: p.title,
          'aria-pressed': p.id === phase.id ? 'true' : 'false',
          onclick: function () { ui.phaseId = p.id; render(); }
        }));
      });
      sec.append(tabs);
      if (phase.description) sec.append(h('p', { class: 'tracker-muted', text: phase.description }));

      var song = null;
      if (phase.scope === 'song') {
        if (!album.songs.length) {
          sec.append(h('p', { class: 'tracker-warn', text: '先に曲を登録してください。' }));
          return sec;
        }
        song = currentSong(album);
        var sel = h('select', { id: 'tracker-song-select', onchange: function () { ui.songId = sel.value; render(); } });
        album.songs.forEach(function (s) {
          var o = h('option', { value: s.id, text: s.title });
          if (s.id === song.id) o.selected = true;
          sel.append(o);
        });
        sec.append(h('div', { class: 'tracker-row' }, h('label', { for: 'tracker-song-select', class: 'tracker-label', text: '曲' }), sel));
      }

      // 前フェーズ未完了の注意（ブロックはしない）
      var idx = steps.phases.indexOf(phase);
      var warns = [];
      for (var i = 0; i < idx; i++) {
        var prev = steps.phases[i];
        if (prev.scope === 'song' && !album.songs.length) continue;
        if (!phaseComplete(album, prev)) {
          warns.push(prev.scope === 'song'
            ? '全曲の「' + prev.title + '」がまだ完了していません'
            : '「' + prev.title + '」がまだ完了していません');
        }
      }
      if (warns.length) {
        var w = h('div', { class: 'tracker-warn', role: 'note' }, h('strong', { text: '注意' }));
        warns.forEach(function (t) { w.append(h('div', { text: t })); });
        w.append(h('div', { class: 'tracker-muted', text: '先に進めても構いませんが、順番どおりの方が手戻りが減ります。' }));
        sec.append(w);
      }

      var pp = phase.scope === 'song' ? songProgress(song, phase) : albumPhaseProgress(album, phase);
      sec.append(h('div', { class: 'tracker-overall' }, h('strong', { text: 'このフェーズの進捗 ' + pp.done + '/' + pp.total }), progressBar(pp.done, pp.total, phase.title)));

      phase.stages.forEach(function (stage) {
        var done = 0;
        stage.items.forEach(function (it) { if (isChecked(album, phase, song, it.id)) done++; });
        var key = phase.id + '/' + stage.id + '/' + (song ? song.id : '');
        if (!stageOpen.has(key)) stageOpen.set(key, done !== stage.items.length);
        var det = h('details', { class: 'tracker-stage' });
        det.open = stageOpen.get(key);
        det.addEventListener('toggle', function () { stageOpen.set(key, det.open); });
        det.append(h('summary', null,
          h('span', { class: 'tracker-stage-title', text: stage.title }),
          h('span', { class: 'tracker-stage-count', text: done + '/' + stage.items.length })));
        var ul = h('ul', { class: 'tracker-items' });
        stage.items.forEach(function (it) {
          var cbId = 'tracker-cb-' + it.id;
          var cb = h('input', { type: 'checkbox', id: cbId, checked: isChecked(album, phase, song, it.id), onchange: function () {
            setChecked(album, phase, song, it.id, cb.checked); render();
          } });
          ul.append(h('li', { class: 'tracker-item' },
            h('div', { class: 'tracker-item-main' },
              cb,
              h('div', { class: 'tracker-item-text' },
                h('label', { for: cbId, class: 'tracker-item-title', text: it.title }),
                it.summary ? h('div', { class: 'tracker-item-summary', text: it.summary }) : null)),
            h('button', { type: 'button', class: 'tracker-btn', text: '詳細', 'aria-label': it.title + ' の詳細', onclick: function () {
              openDialog(phase, song ? song.id : null, it);
            } })));
        });
        det.append(ul);
        sec.append(det);
      });

      // メモ（入力のたびにデバウンス保存）
      var isSong = phase.scope === 'song';
      var ta = h('textarea', { id: 'tracker-notes', rows: 4, maxlength: 5000, placeholder: isSong ? 'この曲のメモ' : 'アルバムのメモ' });
      ta.value = isSong ? song.notes : album.albumNotes;
      var timer = null;
      function commit() {
        if (isSong) song.notes = ta.value; else album.albumNotes = ta.value;
        save();
      }
      ta.addEventListener('blur', flush);
      ta.addEventListener('input', function () {
        clearTimeout(timer);
        pendingFlush = function () { clearTimeout(timer); commit(); };
        timer = setTimeout(function () { pendingFlush = null; commit(); }, 500);
      });
      sec.append(h('div', { class: 'tracker-notes' },
        h('label', { for: 'tracker-notes', class: 'tracker-label', text: isSong ? '曲メモ（' + song.title + '）' : 'アルバムメモ' }), ta));
      return sec;
    }

    // 書き出し・読み込み・リセット
    function renderDataTools() {
      var fileInput = h('input', { type: 'file', accept: 'application/json,.json', hidden: true, id: 'tracker-import-file', 'aria-label': 'JSON ファイルを選択' });
      fileInput.addEventListener('change', function () {
        var f = fileInput.files && fileInput.files[0];
        if (!f) return;
        if (f.size > MAX_FILE_BYTES) {
          window.alert('ファイルが大きすぎます（1MB まで）。このツールで書き出した JSON ファイルを選んでください。');
          fileInput.value = '';
          return;
        }
        var reader = new FileReader();
        reader.onload = function () {
          var next = null;
          try { next = normalizeState(JSON.parse(String(reader.result))); } catch (e) { next = null; }
          if (!next) { window.alert('読み込めませんでした。このツールで書き出した JSON ファイルを選んでください。'); fileInput.value = ''; return; }
          if (window.confirm('現在のデータをすべて置き換えて、ファイルの内容（アルバム ' + next.albums.length + ' 件）を読み込みます。よろしいですか？')) {
            var prev = state;
            state = next; ui.songId = null;
            if (!save()) {
              state = prev;
              window.alert('保存できなかったため、読み込みを取り消しました（現在のデータはそのままです）。');
              fileInput.value = '';
              return;
            }
            render();
          } else fileInput.value = '';
        };
        reader.onerror = function () { window.alert('ファイルを読み込めませんでした。'); };
        reader.readAsText(f);
      });
      return h('section', { class: 'tracker-section', 'aria-labelledby': 'tracker-h-data' },
        h('h2', { id: 'tracker-h-data', text: 'データ' }),
        h('p', { class: 'tracker-muted', text: 'データはこのブラウザに自動保存されます。バックアップや別端末への移行には JSON を使います。' }),
        h('div', { class: 'tracker-btns' },
          h('button', { type: 'button', class: 'tracker-btn', text: 'JSON で書き出し', onclick: exportJson }),
          h('button', { type: 'button', class: 'tracker-btn', text: 'JSON を読み込み', onclick: function () { fileInput.click(); } }),
          h('button', { type: 'button', class: 'tracker-btn tracker-btn-danger', text: '全データをリセット', onclick: resetAll }),
          fileInput));
    }

    function exportJson() {
      flush();
      var d = new Date();
      var ymd = '' + d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
      var blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var link = h('a', { href: url, download: 'engineer-guide-all-' + ymd + '.json' });
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    }

    function resetAll() {
      if (!window.confirm('すべてのアルバム・曲・チェック・メモを削除します。よろしいですか？')) return;
      if (!window.confirm('本当に削除しますか？ 先に JSON で書き出しておくと復元できます。')) return;
      state = emptyState(); ui.songId = null; save(); render();
    }

    // ---------- 5. 詳細ダイアログ ----------
    var dialog = h('dialog', { class: 'tracker-dialog', 'aria-labelledby': 'tracker-dialog-title' });
    dialog.addEventListener('click', function (e) { if (e.target === dialog) dialog.close(); });
    dialog.addEventListener('close', function () { dialogCtx = null; });
    document.body.append(dialog);

    function fetchSection(ref) {
      var u = refToUrl(ref);
      var p = pageCache.get(u.page);
      if (!p) {
        p = fetch(u.page).then(function (r) {
          if (!r.ok) throw new Error('HTTP ' + r.status);
          return r.text();
        }).then(function (t) { return new DOMParser().parseFromString(t, 'text/html'); });
        p.catch(function () { pageCache.delete(u.page); });
        pageCache.set(u.page, p);
      }
      return p.then(function (doc) {
        var head = doc.getElementById(u.anchor);
        if (!head || !/^H[1-6]$/.test(head.tagName)) return null;
        var level = Number(head.tagName.charAt(1));
        var box = h('div');
        var n = head.nextElementSibling;
        while (n) {
          if (/^H[1-6]$/.test(n.tagName) && Number(n.tagName.charAt(1)) <= level) break;
          box.append(n.cloneNode(true));
          n = n.nextElementSibling;
        }
        box.querySelectorAll('a.headerlink, script').forEach(function (e) { e.remove(); });
        box.querySelectorAll('[id]').forEach(function (e) { e.removeAttribute('id'); });
        box.querySelectorAll('[href],[src]').forEach(function (e) {
          ['href', 'src'].forEach(function (attr) {
            var v = e.getAttribute(attr);
            if (v === null) return;
            try { e.setAttribute(attr, v.charAt(0) === '#' ? u.page + v : new URL(v, u.page).href); } catch (err) { /* 無視 */ }
          });
        });
        return box.childNodes.length ? box : null;
      });
    }

    function openDialog(phase, songId, item) {
      dialogCtx = { phase: phase, songId: songId, item: item };
      var album = activeAlbum();
      var song = songId ? album.songs.find(function (s) { return s.id === songId; }) : null;
      var u = refToUrl(item.ref);
      var body = h('div', { class: 'tracker-dialog-body' }, h('p', { class: 'tracker-muted', text: '読み込み中…' }));

      var cb = h('input', { type: 'checkbox', id: 'tracker-dialog-cb', checked: isChecked(album, phase, song, item.id), onchange: function () {
        setChecked(album, phase, song, item.id, cb.checked);
        render();
      } });
      dialog.textContent = '';
      dialog.append(h('div', { class: 'tracker-dialog-inner' },
        h('div', { class: 'tracker-dialog-head' },
          h('h2', { id: 'tracker-dialog-title', text: item.title }),
          h('button', { type: 'button', class: 'tracker-btn', text: '閉じる', onclick: function () { dialog.close(); } })),
        h('div', { class: 'tracker-item-main' }, cb, h('label', { for: 'tracker-dialog-cb', text: '完了にする' + (song ? '（' + song.title + '）' : '') })),
        body,
        h('div', { class: 'tracker-dialog-foot' },
          h('a', { class: 'tracker-btn tracker-btn-primary', href: u.page + (u.anchor ? '#' + u.anchor : ''), text: '記事を開く' }),
          h('button', { type: 'button', class: 'tracker-btn', text: '閉じる', onclick: function () { dialog.close(); } }))));
      if (!dialog.open) dialog.showModal();

      function fallback() {
        body.textContent = '';
        body.append(h('p', { text: item.summary || '' }));
      }
      fetchSection(item.ref).then(function (box) {
        if (!dialogCtx || dialogCtx.item !== item) return;
        if (!box) return fallback();
        body.textContent = '';
        var art = h('div', { class: 'tracker-article md-typeset' });
        art.append.apply(art, Array.from(box.childNodes));
        body.append(art);
      }).catch(function () {
        if (dialogCtx && dialogCtx.item === item) fallback();
      });
    }

    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden' && root.isConnected) flush();
    });
    window.addEventListener('storage', function (e) {
      if (e.key !== STORAGE_KEY || !root.isConnected) return;
      var next = emptyState();
      if (e.newValue) {
        try { next = normalizeState(JSON.parse(e.newValue)); } catch (err) { next = null; }
        if (!next) return;
      }
      pendingFlush = null;
      state = next;
      if (dialog.open) dialog.close();
      render();
      showNotice('別のタブで更新されたため再読み込みしました');
    });
    root.dataset.trackerReady = '1';
    render();
  }

  // ---------- 初期化 ----------
  function init() {
    var root = document.getElementById('tracker-app');
    if (!root || root.dataset.trackerReady) return;
    root.textContent = '読み込み中…';
    loadSteps().then(function (steps) {
      if (!steps || !Array.isArray(steps.phases) || !steps.phases.length) throw new Error('invalid steps');
      document.querySelectorAll('dialog.tracker-dialog').forEach(function (d) { d.remove(); });
      start(root, steps);
    }).catch(function () {
      root.textContent = '工程データ(steps.json)を読み込めませんでした。ページを再読み込みしてください。';
    });
  }

  if (window.document$ && typeof window.document$.subscribe === 'function') {
    window.document$.subscribe(init);
  } else if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
