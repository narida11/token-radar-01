// Token Radar's dashboard (model radar-3). It reads window.RADAR (written beside dashboard/ by
// main.ts) and renders the full ranked board, the already-trading view, filters, sortable columns
// and a per-protocol detail drawer with the model's own arithmetic, its peer range and the
// protocol's farm plan. No network: every byte the page shows is in data.js.
(function () {
  'use strict';

  var DATA = window.RADAR;
  if (!DATA) return;
  var app = document.getElementById('board');
  var C = DATA.counts;
  var state = { q: '', category: 'all', chain: 'all', cls: 'ranked', tab: 'pre', sort: 'implied', dir: -1, selected: null };

  var usd0 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  function fmtUsd(n) {
    if (n === null || n === undefined || !isFinite(n)) return 'n/a';
    if (Math.abs(n) >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (Math.abs(n) >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
    if (Math.abs(n) >= 1e3) return '$' + Math.round(n / 1e3) + 'K';
    return usd0.format(n);
  }
  function fmtPct(n) {
    if (n === null || n === undefined || !isFinite(n)) return 'n/a';
    return (n > 0 ? '+' : '') + n.toFixed(2) + '%';
  }
  function fmtAge(days) {
    if (days === null || days === undefined) return 'unknown';
    if (days >= 365) return (days / 365).toFixed(1) + 'y';
    return Math.max(0, Math.round(days)) + 'd';
  }
  function fmtMult(n) { return 'x' + Number(n).toFixed(3); }

  // The model in one function: the page recomputes every row's implied value from the snapshot
  // figures and the stated constants, and reports below whether it matches board.json exactly,
  // so the page's code and the board's data are the same arithmetic, checked in the open.
  function impliedOf(row) {
    var m = DATA.model;
    var growth = Math.min(m.growth_cap, Math.max(m.growth_floor, row.change_7d === null || row.change_7d === undefined ? 0 : row.change_7d));
    var growthMult = 1 + (growth / 100) * m.growth_weight;
    var age = row.age_days === null || row.age_days === undefined ? m.unknown_age_days : row.age_days;
    var maturity = m.maturity_floor + (Math.min(Math.max(age, 0), m.maturity_days) / m.maturity_days) * m.maturity_range;
    return Math.max(1, Math.round(row.tvl_usd * row.base_multiple * growthMult * maturity));
  }
  var mismatches = 0;
  DATA.rows.concat(DATA.watched).forEach(function (r) { if (impliedOf(r) !== r.implied_value_usd) mismatches++; });

  function el(tag, attrs) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (k === 'class') node.className = attrs[k];
        else if (k === 'text') node.textContent = attrs[k];
        else if (k.slice(0, 2) === 'on') node.addEventListener(k.slice(2), attrs[k]);
        else if (attrs[k] !== null && attrs[k] !== undefined) node.setAttribute(k, attrs[k]);
      });
    }
    for (var i = 2; i < arguments.length; i++) {
      var child = arguments[i];
      if (child === null || child === undefined) continue;
      if (Array.isArray(child)) child.forEach(function (c) { if (c) node.appendChild(c); });
      else if (typeof child === 'string') node.appendChild(document.createTextNode(child));
      else node.appendChild(child);
    }
    return node;
  }

  function categories() {
    var seen = {};
    DATA.rows.concat(DATA.watched).forEach(function (r) { if (r.category) seen[r.category] = true; });
    return Object.keys(seen).sort();
  }
  function chains() {
    var seen = {};
    DATA.rows.concat(DATA.watched).forEach(function (r) { r.chains.forEach(function (c) { seen[c] = true; }); });
    return Object.keys(seen).sort();
  }

  function classVisible(r) {
    if (state.tab === 'watch') return true;
    if (state.cls === 'ranked') return true;
    return r.class === state.cls;
  }

  function visibleRows() {
    var source = state.tab === 'watch' ? DATA.watched : DATA.rows;
    var rows = source.filter(function (r) {
      if (!classVisible(r)) return false;
      if (state.category !== 'all' && r.category !== state.category) return false;
      if (state.chain !== 'all' && r.chains.indexOf(state.chain) < 0) return false;
      if (state.q) {
        var q = state.q.toLowerCase();
        if (r.name.toLowerCase().indexOf(q) < 0 && r.slug.indexOf(q) < 0) return false;
      }
      return true;
    });
    var key = state.sort, dir = state.dir;
    rows.sort(function (a, b) {
      var va, vb;
      if (key === 'name') { va = a.name.toLowerCase(); vb = b.name.toLowerCase(); return va < vb ? -dir : va > vb ? dir : 0; }
      if (key === 'tvl') { va = a.tvl_usd; vb = b.tvl_usd; }
      else if (key === 'change') { va = a.change_7d === null ? -Infinity : a.change_7d; vb = b.change_7d === null ? -Infinity : b.change_7d; }
      else if (key === 'age') { va = a.age_days === null ? -1 : a.age_days; vb = b.age_days === null ? -1 : b.age_days; }
      else if (key === 'rank') { va = a.rank; vb = b.rank; return (va - vb) * (dir === -1 ? 1 : -1); }
      else { va = a.implied_value_usd; vb = b.implied_value_usd; }
      return (vb - va) * (dir === -1 ? 1 : -1);
    });
    return rows;
  }

  function headerCell(label, key, cls) {
    var sorted = state.sort === key;
    return el('th', {
      class: (cls || '') + (sorted ? ' sorted' : ''), scope: 'col',
      onclick: function () {
        if (state.sort === key) state.dir = state.dir === -1 ? 1 : -1;
        else { state.sort = key; state.dir = key === 'name' ? 1 : -1; }
        render();
      }
    }, label + (sorted ? (state.dir === -1 ? ' v' : ' ^') : ''));
  }

  var CLASS_TAG = { watchlist: ['wl', 'WATCHLIST'], early: ['early', 'EARLY'], watch: ['watch', 'WATCH'] };

  function boardTable(rows) {
    var head = el('tr', null,
      headerCell('#', 'rank'), headerCell('Protocol', 'name'),
      el('th', { scope: 'col' }, 'Category'), el('th', { class: 'chains', scope: 'col' }, 'Chains'),
      headerCell('TVL', 'tvl', 'n'), headerCell('7d', 'change', 'n'),
      headerCell('Age', 'age', 'n age'), el('th', { class: 'n', scope: 'col' }, 'Multiple'),
      headerCell('Implied value', 'implied', 'n'));
    var body = el('tbody');
    rows.forEach(function (r) {
      var tag = CLASS_TAG[r.class] || CLASS_TAG.early;
      body.appendChild(el('tr', { class: r.class === 'watch' ? 'watched' : '', onclick: function () { state.selected = r.slug; render(); } },
        el('td', { class: 'rank', text: String(r.rank) }),
        el('td', { class: 'name' }, el('span', { class: 'nm', text: r.name }), el('span', { class: 'tag ' + tag[0], text: tag[1] }), el('div', { class: 'sl', text: r.slug })),
        el('td', { class: 'mut', text: r.category || 'uncategorised' }),
        el('td', { class: 'chains mut', text: r.chains.length ? r.chains[0] + (r.chains.length > 1 ? ' +' + (r.chains.length - 1) : '') : 'n/a' }),
        el('td', { class: 'n', text: fmtUsd(r.tvl_usd) }),
        el('td', { class: 'n ' + (r.change_7d === null ? '' : r.change_7d >= 0 ? 'pos' : 'neg'), text: fmtPct(r.change_7d) }),
        el('td', { class: 'n age', text: fmtAge(r.age_days) }),
        el('td', { class: 'n mut' }, fmtMult(r.base_multiple), el('span', { class: 'conf', text: r.confidence + ' conf.' })),
        el('td', { class: 'n val', text: fmtUsd(r.implied_value_usd) })));
    });
    return el('table', { class: 'board' }, el('thead', null, head), body);
  }

  function liveTable() {
    var head = el('tr', null,
      el('th', { scope: 'col' }, 'Protocol'), el('th', { scope: 'col' }, 'Category'),
      el('th', { class: 'n', scope: 'col' }, 'Market cap'), el('th', { class: 'n', scope: 'col' }, 'TVL'),
      el('th', { class: 'n', scope: 'col' }, 'Mcap / TVL'), el('th', { class: 'n', scope: 'col' }, '7d'));
    var body = el('tbody');
    DATA.live.forEach(function (r) {
      body.appendChild(el('tr', null,
        el('td', { class: 'name' }, el('span', { class: 'nm', text: r.name }), el('div', { class: 'sl', text: r.slug })),
        el('td', { class: 'mut', text: r.category || 'uncategorised' }),
        el('td', { class: 'n', text: fmtUsd(r.mcap_usd) }),
        el('td', { class: 'n', text: fmtUsd(r.tvl_usd) }),
        el('td', { class: 'n mut', text: r.ratio === null ? 'n/a' : r.ratio.toFixed(2) + (r.ratio >= DATA.model.ratio_cap ? ' (capped)' : '') }),
        el('td', { class: 'n ' + (r.change_7d === null ? '' : r.change_7d >= 0 ? 'pos' : 'neg'), text: fmtPct(r.change_7d) })));
    });
    return el('table', { class: 'board' }, el('thead', null, head), body);
  }

  function drawer(row) {
    var m = DATA.model;
    var growth = Math.min(m.growth_cap, Math.max(m.growth_floor, row.change_7d === null ? 0 : row.change_7d));
    var peerNote = row.category_peers > 0
      ? row.category + ' multiple from ' + row.category_peers + ' launched peer' + (row.category_peers === 1 ? '' : 's')
      : 'no launched peers in its category: the global median multiple applies';
    var arith = 'TVL ' + fmtUsd(row.tvl_usd) +
      ' x ' + fmtMult(row.base_multiple) + ' (' + peerNote + ')' +
      ' x ' + row.growth_multiplier.toFixed(3) + ' (7d ' + fmtPct(growth) + ')' +
      ' x ' + row.maturity_multiplier.toFixed(3) + ' (age ' + fmtAge(row.age_days) + ')' +
      ' = ' + fmtUsd(row.implied_value_usd) + ' implied';
    var range = row.category_peers > 0
      ? 'Peer range: at the same growth and maturity, the category\u2019s peer multiples (first to third quartile, the multiple used always inside the range) span ' + fmtUsd(row.range_low_usd) + ' to ' + fmtUsd(row.range_high_usd) + '. Confidence: ' + row.confidence + '.'
      : 'No peer range: its category has no launched peers in the snapshot, so the global median multiple of ' + DATA.global_multiple.toFixed(3) + ' carries the whole estimate. Confidence: ' + row.confidence + '.';
    var cells = [
      ['Implied value', fmtUsd(row.implied_value_usd)], [row.class === 'watch' ? 'Watch list' : 'Board rank', '#' + row.rank + ' of ' + (row.class === 'watch' ? C.watch : C.board)],
      ['TVL', fmtUsd(row.tvl_usd)], ['7d change', fmtPct(row.change_7d)],
      ['Age untokenised', fmtAge(row.age_days)], ['Class', row.class === 'watchlist' ? 'Watchlist' : row.class === 'early' ? 'Early find' : 'Watch'],
      ['Chains', row.chains.join(', ') || 'n/a'], ['First tracked', row.listed_at || 'unknown']
    ];
    var kids = [
      el('button', { class: 'close', onclick: function () { state.selected = null; render(); } }, 'Close'),
      el('h3', { text: row.name }),
      el('p', { class: 'sub', text: (row.category || 'Uncategorised') + ' · ' + row.slug + ' · records no token in the snapshot of ' + DATA.as_of })
    ];
    if (row.class === 'watch' && row.screen_reason) {
      kids.push(el('p', { class: 'reason', text: 'Watched, not ranked as a launch: ' + row.screen_reason + '. Its plan below is written for a tool and a sub-product, not for a launch.' }));
    }
    kids.push(el('div', { class: 'grid' }, cells.map(function (c) {
      return el('div', { class: 'cell' }, el('div', { class: 'v', text: c[1] }), el('div', { class: 'k', text: c[0] }));
    })));
    kids.push(el('div', { class: 'arith' }, document.createTextNode(arith), el('div', { class: 'range', text: range })));
    kids.push(el('h4', { text: row.class === 'watch' ? 'How to use it' : 'How to farm it' }));
    kids.push(el('ol', { class: 'plan' }, row.farm_steps.map(function (s) { return el('li', { text: s }); })));
    return el('section', { class: 'drawer' }, kids);
  }

  function modelSection() {
    var top = DATA.categories.slice(0, 8);
    var rest = DATA.categories.slice(8);
    function catTable(list) {
      var body = el('tbody');
      list.forEach(function (c) {
        body.appendChild(el('tr', null,
          el('td', { text: c.category }), el('td', { class: 'n', text: String(c.peers) }),
          el('td', { class: 'n', text: c.median_ratio.toFixed(3) }),
          el('td', { class: 'n', text: c.q1_ratio.toFixed(3) }), el('td', { class: 'n', text: c.q3_ratio.toFixed(3) }),
          el('td', { class: 'n', text: c.multiple.toFixed(3) })));
      });
      return el('table', { class: 'cats' },
        el('thead', null, el('tr', null,
          el('th', { text: 'Category' }), el('th', { class: 'n', text: 'Peers' }),
          el('th', { class: 'n', text: 'Median mcap/TVL' }), el('th', { class: 'n', text: 'Q1' }),
          el('th', { class: 'n', text: 'Q3' }), el('th', { class: 'n', text: 'Multiple used' }))), body);
    }
    var kids = [
      el('h2', { text: 'The model, ' + DATA.model_version }),
      el('p', null, 'Every implied value is one formula over the snapshot\u2019s own figures. The base multiple is ',
        el('strong', { text: 'calibrated per category from the snapshot itself' }),
        document.createTextNode(': the program reads every protocol whose token already trades, takes its market-cap/TVL ratio (read at most at ' + DATA.model.ratio_cap + 'x), and summarises each category by its peers\u2019 median, shrunk toward the global median of ' + DATA.global_multiple.toFixed(3) + ' by peer count. No multiple is hand-set, and no protocol name is special-cased anywhere in the value arithmetic. Each row also carries the range its category\u2019s first-to-third-quartile peer multiples support, and a confidence grade from the peer count.')),
      el('div', { class: 'formula', text: 'implied = TVL x category multiple x (1 + clamp(7d change, -60%, +120%) x 0.5) x maturity, where maturity runs 0.60 at birth to 1.00 at 3 years untokenised' }),
      catTable(top)
    ];
    if (rest.length) {
      kids.push(el('details', { class: 'more' },
        el('summary', { text: 'All ' + DATA.categories.length + ' calibrated categories' }), catTable(rest)));
    }
    kids.push(el('p', null, el('strong', { text: 'Three classes, nothing hidden. ' }),
      document.createTextNode('The snapshot records ' + C.pre_token + ' pre-token protocols. The board ranks the ' + C.board + ' of them that are launch candidates: ' + C.watchlist + ' house watchlist protocols and ' + C.early + ' early finds that pass the screens. The other ' + C.watch + ' sit in the watch class (the third tab above): the screens set them aside as wrapped, staked or bridged products, versioned releases, exchange house brands or sub-products of a token that already trades. They are valued by the same formula, each prints its reason, and each carries a plan for using the product rather than farming a launch \u2014 a board that ranked an exchange first would be ranking venues, not launches, and a radar that hid those records would be hiding its own field of view. The watchlist is the floor of this board, never its ceiling.')));
    kids.push(el('p', null, 'Pre-token means the snapshot records no token; the record is not proof, and a row is a claim to investigate, not a promise of an airdrop.'));
    return el('section', { class: 'model' }, kids);
  }

  function controls() {
    function tabBtn(id, label) {
      return el('button', { 'aria-pressed': state.tab === id ? 'true' : 'false', onclick: function () { state.tab = id; render(); } }, label);
    }
    var catSel = el('select', { onchange: function (e) { state.category = e.target.value; render(); } },
      [el('option', { value: 'all' }, 'All categories')].concat(categories().map(function (c) {
        var o = el('option', { value: c }, c); if (state.category === c) o.setAttribute('selected', ''); return o;
      })));
    var chainSel = el('select', { onchange: function (e) { state.chain = e.target.value; render(); } },
      [el('option', { value: 'all' }, 'All chains')].concat(chains().map(function (c) {
        var o = el('option', { value: c }, c); if (state.chain === c) o.setAttribute('selected', ''); return o;
      })));
    var clsSel = el('select', { onchange: function (e) { state.cls = e.target.value; render(); } },
      [['ranked', 'Whole launch board'], ['watchlist', 'Watchlist only'], ['early', 'Early finds only']].map(function (pair) {
        var o = el('option', { value: pair[0] }, pair[1]); if (state.cls === pair[0]) o.setAttribute('selected', ''); return o;
      }));
    var onBoard = state.tab === 'pre' || state.tab === 'watch';
    return el('div', { class: 'controls' },
      el('div', { class: 'tabs' }, tabBtn('pre', 'Launch board'), tabBtn('watch', 'Watch class'), tabBtn('live', 'Already trading')),
      onBoard ? el('input', { type: 'search', placeholder: 'Search name or slug', value: state.q, oninput: function (e) { state.q = e.target.value; renderTableOnly(); } }) : null,
      onBoard ? catSel : null,
      onBoard ? chainSel : null,
      state.tab === 'pre' ? clsSel : null,
      el('span', { class: 'count', id: 'rowcount' }));
  }

  var tableHost = null;
  function renderTableOnly() {
    if (!tableHost) { render(); return; }
    var rows = visibleRows();
    var fresh = state.tab === 'live' ? liveTable() : boardTable(rows);
    tableHost.replaceChildren(fresh);
    var rc = document.getElementById('rowcount');
    if (rc) rc.textContent = state.tab === 'live' ? C.live + ' live-token protocols'
      : state.tab === 'watch' ? rows.length + ' of ' + C.watch + ' watched protocols'
      : rows.length + ' of ' + C.board + ' launch candidates';
    var sel = state.selected ? DATA.rows.concat(DATA.watched).filter(function (r) { return r.slug === state.selected; })[0] : null;
    var host = document.getElementById('drawerhost');
    if (host) host.replaceChildren(sel && state.tab !== 'live' ? drawer(sel) : el('span'));
  }

  function render() {
    var stats = [
      [String(C.board), 'launch candidates ranked', true],
      [String(C.pre_token), 'pre-token records valued', false],
      [String(C.watchlist), 'watchlist covered', false],
      [String(C.watch), 'watched, reasons shown', false],
      [DATA.global_multiple.toFixed(3), 'global median mcap/TVL', false]
    ];
    var wrap = el('div', { class: 'wrap' },
      el('header', { class: 'masthead' },
        el('div', { class: 'eyebrow', text: 'Token launch radar · ' + DATA.model_version }),
        el('h1', { text: 'What is the next launch worth?' }),
        el('p', { class: 'lede' }, 'Every protocol in the DefiLlama snapshot of ',
          el('strong', { text: DATA.as_of }),
          document.createTextNode(' whose record shows no token is valued here. The ' + C.board + ' that are launch candidates are ranked by what their token would be worth if it launched on these figures, with the steps to farm each one before it does; the ' + C.watch + ' the screens set aside stand in the watch class with their reasons. Source: ' + DATA.source + '.'))),
      el('div', { class: 'stats' }, stats.map(function (s) {
        return el('div', { class: 'stat' }, el('div', { class: 'v' + (s[2] ? ' green' : ''), text: s[0] }), el('div', { class: 'k', text: s[1] }));
      })),
      modelSection(),
      controls(),
      el('div', { id: 'drawerhost' }),
      el('div', { id: 'tablehost' }),
      el('footer', null,
        el('p', { text: 'Implied values are this entry\u2019s own model claims, computed from the sealed snapshot alone; they are not prices, predictions or advice. A protocol listed here records no token in the snapshot \u2014 that is a statement about the record, not about the world.' }),
        el('p', { text: 'Board arithmetic: ' + (mismatches === 0 ? 'this page recomputed all ' + C.pre_token + ' implied values from the snapshot figures and matched the program\u2019s output exactly.' : mismatches + ' rows differ between the page\u2019s arithmetic and the program\u2019s output.') })));
    app.replaceChildren(wrap);
    tableHost = document.getElementById('tablehost');
    renderTableOnly();
    app.setAttribute('aria-busy', 'false');
  }

  render();
})();
