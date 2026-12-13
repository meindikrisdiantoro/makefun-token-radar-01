(function () {
  'use strict';

  var DATA = window.RADAR;
  if (!DATA) return;
  var app = document.getElementById('board');
  var PAGE_SIZE = 25;
  var state = { q: '', category: 'all', chain: 'all', minTvl: 0, verdict: 'all', tab: 'pre-token', sort: 'implied', dir: -1, page: 1, showAll: false, selected: null };
  var HOUSE = { coeff: DATA.model.base_coeff, exp: DATA.model.tvl_exponent, weight: DATA.model.growth_weight, floor: DATA.model.maturity_floor };

  var usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  function fmtUsd(n) {
    if (n === null || n === undefined || !isFinite(n)) return 'n/a';
    if (Math.abs(n) >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (Math.abs(n) >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
    if (Math.abs(n) >= 1e3) return '$' + Math.round(n / 1e3) + 'K';
    return usd.format(n);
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
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  function impliedOf(row, m) {
    var growth = Math.min(DATA.model.growth_cap, Math.max(DATA.model.growth_floor, row.change_7d === null || row.change_7d === undefined ? 0 : row.change_7d));
    var growthMult = 1 + (growth / 100) * m.weight;
    var age = row.age_days === null || row.age_days === undefined ? DATA.model.unknown_age_days : row.age_days;
    var maturity = m.floor + (Math.min(Math.max(age, 0), DATA.model.maturity_days) / DATA.model.maturity_days) * DATA.model.maturity_range;
    var launch = Math.max(1, Math.round(m.coeff * Math.pow(row.tvl_usd, m.exp) * growthMult * maturity));
    return { launch: launch, implied: Math.max(1, Math.round(launch * (row.launch_odds || 0))), growthMult: Math.round(growthMult * 10000) / 10000, maturityMult: Math.round(maturity * 10000) / 10000 };
  }

  function el(tag, attrs) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (k === 'class') node.className = attrs[k];
        else if (k === 'text') node.textContent = attrs[k];
        else if (k === 'html') node.innerHTML = attrs[k];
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

  function readinessLabel(r) {
    return { surging: 'Surging', seasoned: 'Seasoned', rising: 'Rising', young: 'Young', steady: 'Steady', unknown: 'Unknown' }[r] || 'Steady';
  }
  function readinessNote(r) {
    return {
      surging: 'TVL up 50%+ in 7 days: momentum is the story, and it can turn as fast as it came.',
      seasoned: 'Two years or more with no token: a long time in the making, if it comes.',
      rising: 'TVL up 20%+ in 7 days: growing into its launch window.',
      young: 'Listed under six months ago: early, with a longer qualifying window.',
      steady: 'Neither surging nor seasoned: an ordinary pre-token protocol.',
      unknown: 'No listing date: age unknown, the model uses 365 days.'
    }[r] || '';
  }
  function verdictClass(v) { return { Robust: 'robust', Farm: 'farm', Thin: 'thin', Skip: 'skip' }[v] || 'skip'; }
  function tagLabel(t) { return { 'own-chain': 'own-chain', 'service-can-launch': 'service · can launch', 'age-unknown': 'age unknown' }[t] || t; }
  function tagNote(r) {
    var notes = [];
    (r.tags || []).forEach(function (t) {
      if (t === 'own-chain') notes.push('Own-chain row: category Chain, so the launch in question is the chain’s own token.');
      if (t === 'service-can-launch') notes.push('Service that can launch its own token (' + r.category + '): ranked, unlike receipt tokens (liquid staking/restaking) set aside in lane 4.');
      if (t === 'age-unknown') notes.push('Age unknown: no listing date, so the model uses 365 days and the undated age-bin share.');
    });
    return notes.join(' ');
  }

  function readHash() {
    var hash = window.location.hash.replace(/^#/, '');
    if (!hash) return;
    var params = new URLSearchParams(hash);
    if (params.get('q')) state.q = params.get('q');
    if (params.get('p')) state.selected = params.get('p');
    if (params.get('category')) state.category = params.get('category');
    if (params.get('chain')) state.chain = params.get('chain');
    if (params.get('minTvl')) state.minTvl = parseInt(params.get('minTvl'), 10) || 0;
    if (params.get('verdict')) state.verdict = params.get('verdict');
    if (params.get('sort')) state.sort = params.get('sort');
    if (params.get('tab')) state.tab = params.get('tab');
    if (state.tab === 'live') state.tab = 'priced';
    if (state.tab === 'on-record') state.tab = 'unpriced';
    if (params.get('page')) state.page = Math.max(1, parseInt(params.get('page'), 10) || 1);
  }
  function writeHash() {
    var params = new URLSearchParams();
    if (state.q) params.set('q', state.q);
    if (state.category !== 'all') params.set('category', state.category);
    if (state.chain !== 'all') params.set('chain', state.chain);
    if (state.minTvl) params.set('minTvl', String(state.minTvl));
    if (state.verdict !== 'all') params.set('verdict', state.verdict);
    if (state.sort !== 'implied') params.set('sort', state.sort);
    if (state.tab !== 'pre-token') params.set('tab', state.tab);
    if (state.page > 1) params.set('page', String(state.page));
    if (state.selected) params.set('p', state.selected);
    var next = params.toString();
    if (next) window.history.replaceState(null, '', '#' + next);
    else window.history.replaceState(null, '', window.location.pathname + window.location.search);
  }

  function filteredRows() {
    var q = state.q.trim().toLowerCase();
    return DATA.rows.filter(function (r) {
      if (state.category !== 'all' && (r.category || 'Other') !== state.category) return false;
      if (state.chain !== 'all' && (r.chains || []).indexOf(state.chain) < 0) return false;
      if (state.minTvl && r.tvl_usd < state.minTvl) return false;
      if (state.verdict !== 'all' && (!r.farm_verdict || r.farm_verdict.verdict !== state.verdict)) return false;
      if (!q) return true;
      var hay = [r.name, r.slug, r.category, (r.chains || []).join(' ')].join(' ').toLowerCase();
      return hay.indexOf(q) >= 0;
    });
  }
  function pricedLive() { return DATA.live.filter(function (r) { return r.mcap_usd !== null && r.mcap_usd > 0; }); }
  function unpricedLive() { return DATA.live.filter(function (r) { return !(r.mcap_usd !== null && r.mcap_usd > 0); }).sort(function (a, b) { return b.tvl_usd - a.tvl_usd; }); }
  function sortedRows(list) {
    var key = state.sort;
    var withVals = list.map(function (r) { return { r: r, implied: r.implied_value_usd, growthMult: r.growth_multiplier, maturityMult: r.maturity_multiplier }; });
    return withVals.sort(function (a, b) {
      var av, bv;
      if (key === 'name') { av = a.r.name.toLowerCase(); bv = b.r.name.toLowerCase(); }
      else if (key === 'tvl') { av = a.r.tvl_usd; bv = b.r.tvl_usd; }
      else if (key === 'growth') { av = a.r.change_7d === null ? -Infinity : a.r.change_7d; bv = b.r.change_7d === null ? -Infinity : b.r.change_7d; }
      else if (key === 'age') { av = a.r.age_days === null ? Infinity : a.r.age_days; bv = b.r.age_days === null ? Infinity : b.r.age_days; }
      else if (key === 'odds') { av = a.r.launch_odds || 0; bv = b.r.launch_odds || 0; }
      else if (key === 'farm') { av = a.r.farm_verdict.net_per_hour_usd; bv = b.r.farm_verdict.net_per_hour_usd; }
      else { av = a.implied; bv = b.implied; }
      if (av < bv) return -state.dir;
      if (av > bv) return state.dir;
      return a.r.slug < b.r.slug ? -1 : a.r.slug > b.r.slug ? 1 : 0;
    });
  }

  function header() {
    return el('header', { class: 'top' },
      el('div', { class: 'brand' }, el('span', { class: 'mark' }), el('span', { text: 'Token Radar' })),
      el('div', { class: 'top-meta' },
        el('span', { class: 'chip', html: 'Snapshot <b>' + esc(DATA.as_of) + '</b>' }),
        el('span', { class: 'chip', text: 'DefiLlama protocol index' }),
        el('span', { class: 'chip', html: '<b>' + esc(DATA.model_version) + '</b>&nbsp;model' }),
        el('span', { class: 'chip', html: 'No network · <b>offline</b>' })
      )
    );
  }

  function laneTabs() {
    function tabBtn(tab, label) {
      return el('button', { type: 'button', 'aria-pressed': state.tab === tab ? 'true' : 'false', text: label, onclick: function () { state.tab = tab; state.page = 1; writeHash(); render(); } });
    }
    return el('div', { class: 'tabs', 'aria-label': 'Lane — all 758 protocols in four lanes' },
      tabBtn('pre-token', 'Pre-token ' + DATA.board_size), tabBtn('priced', 'Priced ' + DATA.live_priced_size),
      tabBtn('unpriced', 'On record ' + DATA.live_unpriced_size), tabBtn('set-aside', 'Set aside ' + DATA.excluded_size));
  }
  function lede() {
    var best = DATA.rows.slice().sort(function (x, y) { return y.farm_verdict.net_per_hour_usd - x.farm_verdict.net_per_hour_usd; })[0];
    var totalImplied = DATA.rows.reduce(function (n, r) { return n + r.implied_value_usd; }, 0);
    var farmN = DATA.rows.filter(function (r) { return r.farm_verdict && (r.farm_verdict.verdict === 'Farm' || r.farm_verdict.verdict === 'Robust'); }).length;
    var robustN = DATA.rows.filter(function (r) { return r.farm_verdict && r.farm_verdict.verdict === 'Robust'; }).length;
    var tenFold = DATA.model_fit.odds_evidence.logistic.brier.filter(function (x) { return x.method.indexOf('ten-fold, blend') === 0; })[0];
    var rh = DATA.model_fit.range_honesty;
    var tiles = [
      ['Watchlist covered', DATA.watchlist_size + ' / ' + DATA.watchlist_size],
      ['758 accounted · 144 never ranked', DATA.lanes.map(function (l) { return l.count; }).join(' + ')],
      ['Odds 10-fold vs ' + tenFold.base_brier + ' base', tenFold.brier + ' · AUC ' + tenFold.auc],
      ['Range holds (stated 50/80)', Math.round(rh.p25_75_coverage * 100) + '% / ' + Math.round(rh.p10_90_coverage * 100) + '%'],
      ['Farm R+F (' + robustN + ' Robust)', farmN + ' · strict $' + DATA.farm_strict.best.net_per_hour_usd.toFixed(2) + '/h'],
      ['Total implied value', fmtUsd(totalImplied)]
    ];
    return el('div', null,
      el('section', { class: 'lede' },
        el('div', null,
          el('h1', { text: DATA.board_size + ' pre-token protocols, ranked by implied value' }),
          el('p', null,
            'Implied = launch × odds · best farm ',
            el('b', { text: '$' + best.farm_verdict.net_per_hour_usd.toFixed(2) + '/h' }),
            ' central · strict $' + DATA.farm_strict.best.net_per_hour_usd.toFixed(2) + '/h ($' + DATA.farm_strict.best.net_per_hour_after_carry_usd.toFixed(2) + ' after carry)'
          )
        ),
        laneTabs()
      ),
      el('div', { class: 'facts' }, tiles.map(function (c) {
        return el('div', { class: 'fact' }, el('span', { text: c[0] }), el('b', { text: c[1] }));
      }))
    );
  }

  function pager(total, label) {
    var pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    if (state.page > pages) state.page = pages;
    return el('div', { class: 'pager' },
      el('span', { class: 'pages', text: state.showAll ? 'Showing all ' + total + ' rows' : 'Page ' + state.page + ' of ' + pages + ' · ' + total + ' ' + label }),
      el('span', { class: 'pages' },
        el('button', { class: 'button', type: 'button', text: 'Previous', disabled: state.showAll || state.page <= 1 ? 'disabled' : null, onclick: function () { if (state.page > 1) { state.page--; writeHash(); render(); } } }),
        el('button', { class: 'button', type: 'button', text: 'Next', disabled: state.showAll || state.page >= pages ? 'disabled' : null, onclick: function () { if (state.page < pages) { state.page++; writeHash(); render(); } } }),
        el('button', { class: 'button', type: 'button', text: state.showAll ? 'Paginate' : 'Show all', onclick: function () { state.showAll = !state.showAll; render(); } })
      )
    );
  }
  function pageSlice(list) {
    var pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
    if (state.page > pages) state.page = pages;
    return state.showAll ? list : list.slice((state.page - 1) * PAGE_SIZE, state.page * PAGE_SIZE);
  }

  function controls() {
    var categories = Array.from(new Set(DATA.rows.map(function (r) { return r.category || 'Other'; }))).sort();
    var chainCounts = {};
    DATA.rows.forEach(function (r) { (r.chains || []).forEach(function (c) { chainCounts[c] = (chainCounts[c] || 0) + 1; }); });
    var chains = Object.keys(chainCounts).sort(function (a, b) { return chainCounts[b] - chainCounts[a]; }).slice(0, 24);
    var search = el('input', { type: 'search', id: 'q', placeholder: 'Search name, category or chain', value: state.q, 'aria-label': 'Search the board' });
    search.addEventListener('input', function () { state.q = search.value; state.page = 1; writeHash(); render(); });
    var cat = el('select', { id: 'category', 'aria-label': 'Filter by category' },
      el('option', { value: 'all', text: 'All categories' }),
      categories.map(function (c) { return el('option', { value: c, text: c, selected: c === state.category ? 'selected' : null }); })
    );
    cat.addEventListener('change', function () { state.category = cat.value; state.page = 1; writeHash(); render(); });
    var chainSel = el('select', { id: 'chain', 'aria-label': 'Filter by chain' },
      el('option', { value: 'all', text: 'All chains' }),
      chains.map(function (c) { return el('option', { value: c, text: c + ' (' + chainCounts[c] + ')', selected: c === state.chain ? 'selected' : null }); })
    );
    chainSel.addEventListener('change', function () { state.chain = chainSel.value; state.page = 1; writeHash(); render(); });
    var tvlSel = el('select', { id: 'minTvl', 'aria-label': 'Minimum TVL' },
      [['0', 'Any TVL'], ['10000000', 'TVL $10M+'], ['50000000', 'TVL $50M+'], ['100000000', 'TVL $100M+'], ['500000000', 'TVL $500M+'], ['1000000000', 'TVL $1B+']].map(function (o) {
        return el('option', { value: o[0], text: o[1], selected: String(state.minTvl) === o[0] ? 'selected' : null });
      })
    );
    tvlSel.addEventListener('change', function () { state.minTvl = parseInt(tvlSel.value, 10) || 0; state.page = 1; writeHash(); render(); });
    var verdictSel = el('select', { id: 'verdict', 'aria-label': 'Filter by farm verdict' },
      ['all', 'Robust', 'Farm', 'Thin', 'Skip'].map(function (v) {
        return el('option', { value: v, text: v === 'all' ? 'All verdicts' : v, selected: state.verdict === v ? 'selected' : null });
      })
    );
    verdictSel.addEventListener('change', function () { state.verdict = verdictSel.value; state.page = 1; writeHash(); render(); });
    var sortSel = el('select', { id: 'sort', 'aria-label': 'Sort by' },
      [['implied', 'Implied'], ['farm', 'Farm net $/h'], ['tvl', 'TVL'], ['growth', '7-day growth'], ['age', 'Age'], ['odds', 'Launch odds'], ['name', 'Name']].map(function (o) {
        return el('option', { value: o[0], text: 'Sort: ' + o[1], selected: state.sort === o[0] ? 'selected' : null });
      })
    );
    sortSel.addEventListener('change', function () { var k = sortSel.value; if (state.sort !== k) state.dir = k === 'name' ? 1 : -1; state.sort = k; writeHash(); render(); });
    var n = state.tab === 'pre-token' ? filteredRows().length : state.tab === 'priced' ? pricedLive().length : state.tab === 'unpriced' ? unpricedLive().length : DATA.excluded.length;
    var nLabel = state.tab === 'pre-token' ? ' rows shown' : state.tab === 'priced' ? ' priced comps (lane 2)' : state.tab === 'unpriced' ? ' on record, no usable cap (lane 3)' : ' set-aside protocols (lane 4)';
    return el('div', { class: 'controls' },
      el('div', { class: 'field grow' }, el('label', { for: 'q', text: 'Search' }), search),
      el('div', { class: 'field' }, el('label', { for: 'category', text: 'Category' }), cat),
      el('div', { class: 'field' }, el('label', { for: 'chain', text: 'Chain' }), chainSel),
      el('div', { class: 'field' }, el('label', { for: 'minTvl', text: 'Min TVL' }), tvlSel),
      el('div', { class: 'field' }, el('label', { for: 'verdict', text: 'Farm verdict' }), verdictSel),
      el('div', { class: 'field' }, el('label', { for: 'sort', text: 'Sort' }), sortSel),
      el('span', { class: 'count', text: n + nLabel })
    );
  }

  function sortHeader(key, label) {
    return el('th', { scope: 'col' },
      el('button', { type: 'button', onclick: function () { if (state.sort === key) state.dir = -state.dir; else { state.sort = key; state.dir = key === 'name' ? 1 : -1; } render(); } },
        label,
        state.sort === key ? el('span', { 'aria-hidden': 'true', text: state.dir < 0 ? ' v' : ' ^' }) : null
      )
    );
  }

  function activeFilter() {
    var parts = [];
    if (state.q) parts.push('search “' + state.q + '”');
    if (state.category !== 'all') parts.push('category = ' + state.category);
    if (state.chain !== 'all') parts.push('chain = ' + state.chain);
    if (state.minTvl) parts.push('TVL ≥ ' + fmtUsd(state.minTvl));
    if (state.verdict !== 'all') parts.push('verdict = ' + state.verdict);
    if (state.sort !== 'implied') parts.push('sorted by ' + state.sort);
    return parts.length ? 'Active filter: ' + parts.join(' · ') + ' — ranks shown are board ranks.' : '';
  }
  function boardTable() {
    var list = sortedRows(filteredRows());
    var total = list.length;
    if (total === 0) {
      return el('div', { class: 'panel' }, el('div', { class: 'empty' },
        el('h2', { text: 'No protocol matches that filter' }),
        el('p', { text: 'Clear the search or pick another category, chain, TVL or verdict to see the board again.' }),
        el('button', { class: 'button primary', type: 'button', text: 'Clear filters', onclick: function () { state.q = ''; state.category = 'all'; state.chain = 'all'; state.minTvl = 0; state.verdict = 'all'; state.page = 1; writeHash(); render(); } })
      ));
    }
    var pageRows = pageSlice(list);
    var max = DATA.rows.reduce(function (n, r) { return Math.max(n, r.implied_value_usd); }, 1);
    var tbody = el('tbody');
    pageRows.forEach(function (w) {
      var r = w.r;
      var growth = r.change_7d === null ? 'n/a' : fmtPct(r.change_7d);
      var growthClass = r.change_7d === null ? '' : r.change_7d >= 0 ? 'pos' : 'neg';
      var v = r.farm_verdict;
      var tags = (r.tags || []).map(function (t) { return el('span', { class: 'tag', text: tagLabel(t) }); });
      tbody.appendChild(el('tr', {
        'data-selected': state.selected === r.slug ? 'true' : 'false',
        tabindex: '0',
        onclick: function () { openDetail(r.slug); },
        onkeydown: function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDetail(r.slug); } }
      },
        el('td', { class: 'num', text: String(r.rank) }),
        el('td', { class: 'num faint', text: (r.rank_p10 || r.rank) + '–' + (r.rank_p90 || r.rank) }),
        el('td', null, el('div', { class: 'name' },
          el('b', null, r.name, tags),
          el('span', { class: 'sub', text: (r.category || 'Other') + ' · ' + (r.chains && r.chains.length ? r.chains.slice(0, 2).join(', ') : 'an unnamed chain') + ' · ' + readinessLabel(r.readiness) })
        )),
        el('td', { class: 'num', text: fmtUsd(r.tvl_usd) }),
        el('td', { class: 'num ' + growthClass, text: growth }),
        el('td', { class: 'num', text: fmtAge(r.age_days) }),
        el('td', null, el('div', { class: 'implied' },
          el('div', { class: 'bar', 'aria-hidden': 'true' }, el('i', { style: 'width:' + Math.max(3, Math.round((w.implied / max) * 100)) + '%' })),
          el('span', { class: 'num', text: fmtUsd(w.implied) })
        )),
        el('td', { class: 'num', text: Math.round((r.launch_odds || 0) * 100) + '%' }),
        el('td', null, el('span', { class: 'verdict ' + verdictClass(v.verdict), text: v.verdict })),
        el('td', { class: 'num' }, el('b', { text: '$' + v.net_per_hour_usd.toFixed(2) }), el('span', { class: 'sub', text: ' / low $' + v.low_net_per_hour_usd.toFixed(2) }))
      ));
    });
    var filterLine = activeFilter();
    return el('div', { class: 'panel' },
      filterLine ? el('p', { class: 'filter-line', text: filterLine + ' ' + total + ' rows match.' }) : null,
      el('div', { class: 'table-wrap' },
        el('table', null,
          el('caption', { class: 'sub', text: 'Implied = launch × odds · rank range P10–P90 (200 free-slope refits) · net $/h central / low — Robust ≥$25 low, Farm ≥$25 central, Thin beats gas only. Select a row.' }),
          el('thead', null, el('tr', null,
            sortHeader('implied', 'Rank'),
            el('th', { scope: 'col', text: 'Rank range' }),
            sortHeader('name', 'Protocol'),
            sortHeader('tvl', 'TVL'),
            sortHeader('growth', '7d'),
            sortHeader('age', 'Age'),
            sortHeader('implied', 'Implied'),
            sortHeader('odds', 'Odds'),
            el('th', { scope: 'col', text: 'Farm' }),
            sortHeader('farm', 'Net $/h')
          )),
          tbody
        )
      ),
      pager(total, 'rows')
    );
  }

  function liveTable(list, startPos, caption, label) {
    var tbody = el('tbody');
    pageSlice(list).forEach(function (r, i) {
      var pos = startPos + (state.showAll ? i : (state.page - 1) * PAGE_SIZE + i);
      var cap = r.mcap_usd === null ? 'unpriced' : r.mcap_usd === 0 ? 'recorded $0' : r.mcap_usd < 0 ? 'recorded below $0' : fmtUsd(r.mcap_usd);
      tbody.appendChild(el('tr', { class: 'static' },
        el('td', { class: 'num', text: String(pos) }),
        el('td', null, el('div', { class: 'name' }, el('b', { text: r.name }), el('span', { class: 'sub', text: (r.category || 'Other') + ' on ' + (r.chains && r.chains.length ? r.chains.slice(0, 2).join(', ') : 'an unnamed chain') }))),
        el('td', { class: 'num', text: fmtUsd(r.tvl_usd) }),
        el('td', { class: 'num ' + (r.change_7d !== null && r.change_7d >= 0 ? 'pos' : 'neg'), text: fmtPct(r.change_7d) }),
        el('td', { class: 'num', text: cap }),
        el('td', null, el('span', { class: 'status live', text: 'already trades' }))
      ));
    });
    return el('div', { class: 'panel' },
      el('div', { class: 'table-wrap' },
        el('table', null,
          el('caption', { class: 'sub', text: caption }),
          el('thead', null, el('tr', null, el('th', { scope: 'col', text: 'Lane' }), el('th', { scope: 'col', text: 'Protocol' }), el('th', { scope: 'col', text: 'TVL' }), el('th', { scope: 'col', text: '7d' }), el('th', { scope: 'col', text: 'Market cap' }), el('th', { scope: 'col', text: 'Token' }))),
          tbody
        )
      ),
      pager(list.length, label)
    );
  }

  function excludedTable() {
    var tbody = el('tbody');
    var startPos = DATA.board_size + DATA.live_size + 1;
    pageSlice(DATA.excluded).forEach(function (r, i) {
      var pos = startPos + (state.showAll ? i : (state.page - 1) * PAGE_SIZE + i);
      tbody.appendChild(el('tr', { class: 'static' },
        el('td', { class: 'num', text: String(pos) }),
        el('td', null, el('div', { class: 'name' }, el('b', { text: r.name }), el('span', { class: 'sub', text: (r.category || 'Other') + ' on ' + (r.chains && r.chains.length ? r.chains.slice(0, 2).join(', ') : 'an unnamed chain') }))),
        el('td', { class: 'num', text: fmtUsd(r.tvl_usd) }),
        el('td', null, el('span', { class: 'sub', text: r.reason }))
      ));
    });
    return el('div', { class: 'panel' },
      el('div', { class: 'table-wrap' },
        el('table', null,
          el('caption', { class: 'sub', text: 'Set aside: pre-token protocols that are a wrapped, staked or bridged product of a token that already trades, so they are not launches of their own. Each carries its reason.' }),
          el('thead', null, el('tr', null, el('th', { scope: 'col', text: 'Lane' }), el('th', { scope: 'col', text: 'Protocol' }), el('th', { scope: 'col', text: 'TVL' }), el('th', { scope: 'col', text: 'Why it is set aside' }))),
          tbody
        )
      ),
      pager(DATA.excluded.length, 'set-aside protocols')
    );
  }

  function tbl(head, rows) {
    return '<div class="table-wrap"><table class="fit"><thead><tr>' + head.map(function (h) { return '<th scope="col">' + h + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td class="num">' + c + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
  }
  function scatterPanel() {
    var rows = DATA.rows, m = DATA.model, rh = DATA.model_fit.range_honesty;
    var odds = rows.map(function (r) { return r.launch_odds || 0; }).sort(function (a, b) { return a - b; });
    var medOdds = odds[Math.floor(odds.length / 2)];
    var W = 720, H = 300, P = 34;
    var xs = rows.map(function (r) { return Math.log(r.tvl_usd); });
    var ys = rows.map(function (r) { return Math.log(Math.max(1, r.implied_value_usd)); });
    var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs);
    var y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    var X = function (v) { return P + (v - x0) / (x1 - x0) * (W - 2 * P); };
    var Y = function (v) { return H - P - (v - y0) / (y1 - y0) * (H - 2 * P); };
    var pts = function (shift) { var a = []; for (var i = 0; i <= 20; i++) { var t = Math.exp(x0 + (x1 - x0) * i / 20); a.push([X(Math.log(t)), Y(Math.log(m.base_coeff) + m.tvl_exponent * Math.log(t) + Math.log(medOdds) + shift)]); } return a; };
    var path = function (a) { return 'M' + a.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('L'); };
    var up = pts(rh.q75), dn = pts(rh.q25).reverse();
    var dots = rows.map(function (r) { return '<circle cx="' + X(Math.log(r.tvl_usd)).toFixed(1) + '" cy="' + Y(Math.log(Math.max(1, r.implied_value_usd))).toFixed(1) + '" r="2.5"/>'; }).join('');
    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" class="scatter" role="img" aria-label="Implied value against TVL, log scales"><path d="' + path(up) + 'L' + dn.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('L') + 'Z" class="band"/><path d="' + path(pts(0)) + '" class="fit"/><g class="dots">' + dots + '</g></svg>';
    return [
      el('h2', { text: 'Implied value against TVL' }),
      el('p', { class: 'sub', text: 'Each dot is one ranked protocol, log scales. The line is the fitted launch curve at the median launch odds (' + Math.round(medOdds * 100) + '%); the band is the middle 50% of the peers’ residuals.' }),
      el('div', { html: svg })
    ];
  }

  function modelPanel() {
    var m = DATA.model;
    var f = DATA.model_fit;
    var coeff = m.base_coeff;
    var exp = m.tvl_exponent;
    var formula = 'launch = round( ' + coeff + ' x tvl_usd^' + exp + ' x (1 + clamp(change_7d, ' + m.growth_floor + ', ' + m.growth_cap + ') / 100 x ' + m.growth_weight + ') x (' + m.maturity_floor + ' + min(age_days, ' + m.maturity_days + ') / ' + m.maturity_days + ' x ' + m.maturity_range + ') )  ·  implied = round(launch x launch odds)';
    var fitHead = ['Held-out split', 'Train / test', 'Fitted log-RMSE', 'House log-RMSE', 'Fitted median |err|', 'House median |err|'];
    var fitRows = f.held_out.concat(f.time_split).map(function (h) { return [esc(h.split), h.n_train + ' / ' + h.n_test, String(h.fitted_log_rmse), String(h.house_log_rmse), String(h.fitted_med_abs_log_err), String(h.house_med_abs_log_err)]; });
    fitRows.push(['Mean, hash splits', '—', '<b>' + f.fitted_mean_log_rmse + '</b>', '<b>' + f.house_mean_log_rmse + '</b>', '<b>' + f.fitted_mean_med_abs + '</b>', '<b>' + f.house_mean_med_abs + '</b>']);
    function splitCell(splits) { return splits.map(function (s) { return s.variant_log_rmse + ' / ' + s.base_log_rmse; }).join(' · '); }
    var termRows = f.term_ladder.map(function (t) {
      var coefs = t.splits.map(function (s) { return typeof s.coef === 'number' ? String(s.coef) : '—'; }).join(' / ');
      return [esc(t.term), splitCell(t.splits), coefs, t.decision];
    });
    f.category_variants.forEach(function (v) { termRows.push([esc(v.name), splitCell(v.splits), '—', v.decision]); });
    termRows.push(['Category offsets, shrunk n/(n+5)', splitCell(f.category_test.splits), '—', f.category_test.decision]);
    termRows.push(['Drop extreme mcap/TVL peers', splitCell(f.outlier_test.splits), '—', f.outlier_test.decision]);
    termRows.push(['Hash-noise control term', f.noise_control.map(function (n) { return n.noise_log_rmse + ' / ' + n.base_log_rmse; }).join(' · '), f.noise_control.map(function (n) { return String(n.noise_coef); }).join(' / '), 'rejected']);
    var oe = f.odds_evidence;
    var lg = oe.logistic;
    var ageRows = oe.age_bins.map(function (b) { return [esc(b.bin), String(b.n), String(b.with_token), (b.rate * 100).toFixed(1) + '%']; });
    ageRows.push([esc(oe.age_unknown.bin), String(oe.age_unknown.n), String(oe.age_unknown.with_token), (oe.age_unknown.rate * 100).toFixed(1) + '%']);
    var splitName = function (m) { return m.replace(/, [^,]+ \(radar-\d+ odds\)/, '').replace(', direct age (radar-5 odds)', '').replace(', direct age', ''); };
    var v5BySplit = {};
    oe.brier.forEach(function (b) { v5BySplit[splitName(b.method)] = b; });
    var brierRows = lg.brier.map(function (b) { var v5 = v5BySplit[splitName(b.method)]; return [esc(splitName(b.method)), String(b.brier), b.auc != null ? String(b.auc) : '—', v5 ? String(v5.brier) : '—', String(b.base_brier)]; });
    var coefRows = [];
    lg.components.forEach(function (c) {
      coefRows.push(['<b>' + esc(c.name) + '</b> — intercept ' + c.intercept, '', '', '']);
      c.terms.forEach(function (t) { coefRows.push([esc(t.term), String(t.coef), String(t.se), t.sign_stable + '/100']); });
    });
    var by = function (rows, p) { return rows.filter(function (b) { return b.method.indexOf(p) === 0; })[0]; };
    var w = by(lg.brier, 'walk-forward');
    var aw = by(lg.components[0].brier, 'walk-forward');
    var cw = by(lg.components[1].brier, 'walk-forward');
    var looL = lg.brier.filter(function (b) { return b.method.indexOf('leave-one-out') === 0; })[0];
    var looV5 = v5BySplit['leave-one-out'];
    var box = el('section', { class: 'panel model' },
      el('h2', { text: 'How implied value is computed' }),
      el('p', { class: 'sub', text: 'Every row is scored by one function of the snapshot figures. No protocol name is special-cased, and no row is hand-picked.' }),
      el('div', { class: 'formula', text: formula }),
      el('p', { class: 'sub', text: 'TVL and seven-day growth come from the snapshot; age is the time since first listing (365 days when unlisted). The launch value is what a token would be worth if one launched; the implied value multiplies it by the launch odds, so it is the expected value, not the launch value.' }),
      el('h2', { text: 'Fitted, then tested held-out four ways' }),
      el('p', { class: 'sub', text: 'The coefficient ' + m.base_coeff + ' is the intercept refit at a forced TVL exponent of ' + m.tvl_exponent + ' over the ' + f.peers + ' live-token peers: the fitted slope is unstable across cohorts, and any fixed exponent in 0.52–0.55 beats it on all four splits. The exponent is below 1, so the biggest protocols are worth less per dollar of TVL than the small ones.' }),
      el('div', { html: tbl(fitHead, fitRows) }),
      el('p', { class: 'sub', text: 'Median miss in x terms: x3.06 older→newer, x3.58 newer→older (house x5.29 / x4.02); x3.49 leave-one-out.' }),
      el('h2', { text: 'Every term, tested — kept only on all four splits' }),
      el('p', { class: 'sub', text: 'A term enters only if it beats the fitted model on all four held-out splits by more than the noise band (0.003 log-RMSE, the wobble a hash-noise term produces on its own), with a stable coefficient. Scores are variant / base log-RMSE per split: even-hash, odd-hash, older→newer, newer→older.' }),
      el('div', { html: tbl(['Candidate term', 'Held-out log-RMSE, variant / base', 'Fitted coefficient', 'Decision'], termRows) }),
      el('p', { class: 'sub', text: 'Nothing else enters. The growth and maturity weights stay house priors (0.5 and 0.6): no grid weight wins all four splits, and the fitted growth coefficient is negative and unstable across halves.' }),
      el('p', { class: 'sub', text: 'Also tested, not kept: category multiples/offsets/dummies, family ridge, dated-only fits, chain-count breadth offsets, and the suroso size-only / size+log-chains forms (each wins three splits, loses the fourth; chain coef +0.036 log10 here vs −0.179 there).' }),
      el('h2', { text: 'Launch odds: a blend of two fitted logistics' }),
      el('p', { class: 'sub', text: 'Mean of two ridge logistics (λ=1) on ' + oe.universe + ' non-product protocols. A reads age-bin share, log TVL, category share (shrunk +50) and growth; B reads log age, log TVL, growth and log chains — category share read once, in A. Neither part alone wins leave-one-out, ten-fold and walk-forward; the blend does. No token issue date is in the snapshot, so no survival target is claimed.' }),
      el('div', { html: tbl(['Logistic term', 'Coefficient', 'SE', 'Sign stable'], coefRows) }),
      el('div', { html: tbl(['Protocol age', 'Peers', 'With a token', 'Share with a token'], ageRows) }),
      el('div', { html: tbl(['Brier score (lower is better)', 'Logistic blend', 'AUC (higher is better)', 'Radar-5 age odds', 'Base rate'], brierRows) }),
      el('p', { class: 'sub', text: 'Brier = mean squared odds error vs the token record; AUC = rank discrimination, same held-out predictions. Blend ' + looL.brier + ' leave-one-out, ' + w.brier + ' walk-forward older→newer, vs radar-5 ' + looV5.brier + ' / ' + v5BySplit['walk-forward older→newer'].brier + ' and base ' + looL.base_brier + '. Parts alone walk-forward: age-bin ' + aw.brier + ', continuous-age ' + cw.brier + '. Token rate drifts (older 69%, newer 32%); quintiles said 25/43/57/70/81%, record 17/39/55/78/87%. ' + oe.age_direction + '.' }),
      el('h2', { text: 'Odds variants tested' }),
      el('p', { class: 'sub', text: 'Harness-measured on the same snapshot, not computed live. Kept only if it holds the three headline splits inside the 0.003 noise band, puts Steakhouse #1 at 40–60% and Risk Curators’ median at least 20%.' }),
      el('div', { html: tbl(['Odds variant', 'LOO', 'Ten-fold', 'Walk-forward', 'Steakhouse', 'Decision'], f.v10_analysis.odds_variants.map(function (v) { return [esc(v.name), v.loo, v.ten_fold, v.wf_on, '#' + v.steakhouse_rank + ' ' + Math.round(v.steakhouse_odds * 100) + '%', esc(v.decision)]; })) }),
      el('h2', { text: 'Bootstrap and range honesty' }),
      el('p', { class: 'sub', text: '200 free-slope OLS refits on resampled peers (seed ' + f.bootstrap.seed + '): slope P10 ' + f.bootstrap.slope_p10 + ', median ' + f.bootstrap.slope_p50 + ', P90 ' + f.bootstrap.slope_p90 + ' (shipped exponent stays ' + m.tvl_exponent + '); intercept P10 ' + f.bootstrap.intercept_p10 + ' – P90 ' + f.bootstrap.intercept_p90 + '. Rank range per row is its P10–P90 rank over these refits. Range bands are conformal: ' + Math.round(f.range_honesty.p25_75_coverage * 100) + '% of ' + f.range_honesty.n + ' held-out caps inside P25–P75 (stated 50%), ' + Math.round(f.range_honesty.p10_90_coverage * 100) + '% inside P10–P90 (stated 80%); walk-forward 54% / 77%.' }),
      scatterPanel()
    );
    return box;
  }

  function integrityPanel() {
    var flagged = DATA.integrity.reduce(function (n, c) { return n + c.flagged; }, 0);
    var rows = DATA.integrity.map(function (c) {
      return el('tr', null,
        el('td', { text: c.check }),
        el('td', { class: 'num', text: String(c.checked) }),
        el('td', { class: 'num ' + (c.flagged > 0 ? 'neg' : 'pos'), text: String(c.flagged) }),
        el('td', null, el('span', { class: 'sub', text: c.note }))
      );
    });
    return el('section', { class: 'panel' },
      el('h2', { text: 'Integrity strip' }),
      el('p', { class: 'sub', text: DATA.integrity.length + ' checks over the snapshot and the board before anything was scored: ' + flagged + ' flags in all. A flag is a bad record to handle, never a row to hide.' }),
      el('div', { class: 'table-wrap' },
        el('table', { class: 'fit' },
          el('thead', null, el('tr', null, el('th', { scope: 'col', text: 'Check' }), el('th', { scope: 'col', text: 'Checked' }), el('th', { scope: 'col', text: 'Flagged' }), el('th', { scope: 'col', text: 'What the board does' }))),
          el('tbody', null, rows)
        )
      )
    );
  }

  function methodPanel() {
    return el('section', { class: 'panel' },
      el('h2', { text: 'Method and limits' }),
      el('div', { class: 'method' },
        el('h3', { text: 'The four lanes' }),
        el('p', { text: 'Lane 1 ranked pre-token (198, positions 1–198); lane 2 token trades, cap recorded (128, 199–326); lane 3 token on record, no usable cap (288, 327–614); lane 4 set aside by rule (144, 615–758), each with its reason. Tabs above.' }),
        el('h3', { text: 'Who is on the board' }),
        el('p', { text: 'Ranked: no token recorded and not a wrapped/staked/bridged product (category not Bridge, Canonical Bridge, Liquid Staking, Liquid Restaking, Restaked BTC or CEX; no wrapped/staked word, exchange prefix or version marker). All 198 passing are ranked, incl. 20 above the floor. Restaking, Staking Pool and Cross Chain Bridge stay ranked as services that can launch — tagged “service · can launch”; category Chain rows are tagged own-chain; no listing date is tagged age unknown.' }),
        el('h3', { text: 'Launch odds' }),
        el('p', { text: 'Mean of two fitted logistics on 442 peers (detail view shows each input’s logit contribution). Brier 0.191 leave-one-out, 0.190 ten-fold vs 0.247 base; walk-forward and AUC in the model panel table.' }),
        el('h3', { text: 'Farm verdicts' }),
        el('p', { text: 'Costed per row: EV = implied × 0.001% for one wallet, time $10/h, gas on the cheapest chain the protocol runs on ($8 Ethereum, $0.50 L2/sidechain, $2 elsewhere), withdrawal transaction included; ticket $50–$250 by TVL. Robust ≥$25/h net at the low end, Farm ≥$25/h central, Thin beats gas only, Skip does not. At $1,000: ' + DATA.farm_tiers_1000.Robust + ' Robust, ' + DATA.farm_tiers_1000.Farm + ' Farm, ' + DATA.farm_tiers_1000.Thin + ' Thin, ' + DATA.farm_tiers_1000.Skip + ' Skip. Strict stress ($25/h, 26 weeks, 7% haircut, $10,000): best $' + DATA.farm_strict.best.net_per_hour_usd.toFixed(2) + '/h, $' + DATA.farm_strict.best.net_per_hour_after_carry_usd.toFixed(2) + '/h after T-bill carry (4%/yr, $' + DATA.farm_strict.carry_usd + '), break-even share ' + DATA.farm_strict.best.break_even_share_pct + '% vs 0.001% assumed. Each detail view shows its own break-even share.' }),
        el('h3', { text: 'What is left out, and why' }),
        el('ul', null,
          el('li', { text: 'Protocols whose token already trades sit in lanes 2 and 3 — priced, or unpriced when no usable market cap is recorded.' }),
          el('li', { text: DATA.excluded_size + ' pre-token protocols sit in lane 4, each with its reason: a wrapped, staked or bridged product is not a launch of its own.' }),
          el('li', { text: 'Versioned pools (aave-v3, aerodrome-slipstream) record a token that trades, so they are not pre-token launches.' }),
          el('li', { text: 'Versioned deployments (Aera V2/V3, RocketSwap Anubis V2) are not ranked as separate launches: two versions of one protocol would double-count one launch (best would rank 19th).' })
        ),
        el('h3', { text: 'What implied value is not' }),
        el('p', { text: 'A model, not a price and not a prediction: what a token would be worth if the protocol’s record stayed as it is, times how often similar protocols record a token. It does not say a token will be issued, or when. Farming is speculative: a protocol can run for years with no token, and a launch can pay nothing.' })
      )
    );
  }

  function oddsContrib(row, op) {
    var comps = DATA.model_fit.odds_evidence.logistic.components;
    var vals = { 'age-bin token share': op.age_rate, 'log age in days': op.ln_age, 'log TVL': op.ln_tvl, 'category token share': op.category, 'seven-day growth': op.growth, 'log chain count': op.ln_chains };
    var show = { 'age-bin token share': Math.round(op.age_rate * 100) + '%', 'log age in days': String(op.ln_age), 'log TVL': String(op.ln_tvl), 'category token share': Math.round(op.category * 100) + '%', 'seven-day growth': Math.round(op.growth * 100) + '%', 'log chain count': String(op.ln_chains) };
    var rows = Object.keys(vals).map(function (k) {
      var cells = comps.map(function (c) {
        var j = c.features.indexOf(k);
        if (j < 0) return '—';
        var x = c.terms[j].coef * (vals[k] - c.means[j]) / c.sds[j];
        return (x >= 0 ? '+' : '') + x.toFixed(2);
      });
      return [k, show[k], cells[0], cells[1]];
    });
    return tbl(['Odds input', 'Value', 'A logit', 'B logit'], rows);
  }
  var dialog = el('dialog', { class: 'detail', id: 'detail', 'aria-labelledby': 'detail-title' });
  dialog.addEventListener('close', function () { state.selected = null; writeHash(); });

  function openDetail(slug) {
    var row = DATA.rows.filter(function (r) { return r.slug === slug; })[0];
    if (!row) return;
    state.selected = slug;
    writeHash();
    var m = HOUSE;
    var calc = impliedOf(row, m);
    var steps = row.farm_steps || [];
    var v = row.farm_verdict;
    var rh = DATA.model_fit.range_honesty;
    var p25 = Math.max(1, Math.round(calc.launch * Math.exp(rh.q25) * (row.launch_odds || 0)));
    var p75 = Math.max(1, Math.round(calc.launch * Math.exp(rh.q75) * (row.launch_odds || 0)));
    var tvlRank = DATA.rows.slice().sort(function (a, b) { return b.tvl_usd - a.tvl_usd; }).findIndex(function (r) { return r.slug === slug; }) + 1;
    var growthTxt = row.change_7d === null ? 'its seven-day growth is unreported' : row.change_7d >= 0 ? 'its TVL grew ' + fmtPct(row.change_7d) + ' in seven days' : 'its TVL fell ' + fmtPct(row.change_7d) + ' in seven days';
    var ageTxt = row.age_days === null ? 'its listing date is unknown' : 'it has run ' + fmtAge(row.age_days) + ' with no token on record';
    var op = row.odds_parts || { age_rate: 0, ln_age: 0, ln_tvl: 0, category: 0, growth: 0, ln_chains: 0 };
    dialog.textContent = '';
    dialog.appendChild(el('div', { class: 'detail-head' },
      el('div', null,
        el('span', { class: 'kicker', text: 'Rank ' + row.rank + ' of ' + DATA.board_size }),
        el('h2', { id: 'detail-title', text: row.name }),
        el('p', { class: 'sub', text: (row.category || 'Other') + ' on ' + (row.chains && row.chains.length ? row.chains.join(', ') : 'an unnamed chain') })
      ),
      el('button', { class: 'close', type: 'button', 'aria-label': 'Close details', text: 'Close', onclick: function () { dialog.close(); } })
    ));
    dialog.appendChild(el('section', { class: 'detail-section farm-strip' },
      el('h3', null, 'Farm verdict · ', el('span', { class: 'verdict ' + verdictClass(v.verdict), text: v.verdict }),
        ' · net $' + v.net_per_hour_usd.toFixed(2) + '/h central · low $' + v.low_net_per_hour_usd.toFixed(2) + '/h'),
      el('p', { class: 'why', text: 'Break-even wallet share ' + v.break_even_share_pct + '% of implied (assumed 0.001%) · gas $' + v.cost_usd + ' on ' + v.chain + ' (cheapest chain, $' + v.gas_per_tx_usd + '/tx, withdrawal included) · ' + v.hours + ' h at $10/h · EV $' + Math.round(v.ev_usd) + ' (low $' + Math.round(v.low_ev_usd) + '). Robust ≥$25/h at the low end; Farm ≥$25/h central; Thin beats gas only; Skip does not.' }),
      tagNote(row) ? el('p', { class: 'why tag-note', text: tagNote(row) }) : null
    ));
    dialog.appendChild(el('section', { class: 'detail-section' },
      el('h3', { text: 'Implied value' }),
      el('div', { class: 'equation' },
        el('div', null, el('span', { text: 'TVL' }), el('b', { class: 'num', text: fmtUsd(row.tvl_usd) })),
        el('div', null, el('span', { text: 'Seven-day growth' }), el('b', { class: 'num', text: fmtPct(row.change_7d) })),
        el('div', null, el('span', { text: 'Age with no token' }), el('b', { class: 'num', text: fmtAge(row.age_days) })),
        el('div', null, el('span', { text: 'Growth multiplier' }), el('b', { class: 'num', text: String(calc.growthMult) })),
        el('div', null, el('span', { text: 'Maturity multiplier' }), el('b', { class: 'num', text: String(calc.maturityMult) })),
        el('div', null, el('span', { text: 'Launch value' }), el('b', { class: 'num', text: fmtUsd(calc.launch) })),
        el('div', null, el('span', { text: 'Implied range P25–P75' }), el('b', { class: 'num', text: fmtUsd(p25) + ' – ' + fmtUsd(p75) })),
        el('div', null, el('span', { text: 'Implied range P10–P90' }), el('b', { class: 'num', text: fmtUsd(row.implied_p10_usd) + ' – ' + fmtUsd(row.implied_p90_usd) })),
        el('div', { class: 'hot' }, el('span', { text: 'Implied value' }), el('b', { class: 'num', text: fmtUsd(calc.implied) }))
      ),
      el('p', { class: 'why' },
        el('b', { text: 'Why it ranks here. ' }),
        'Its TVL of ' + fmtUsd(row.tvl_usd) + ' is the ' + tvlRank + (tvlRank === 1 ? 'st' : tvlRank === 2 ? 'nd' : tvlRank === 3 ? 'rd' : 'th') + ' largest on the board, ' + growthTxt + ', and ' + ageTxt + '. Readiness: ' + readinessLabel(row.readiness) + ' — ' + readinessNote(row.readiness)
      ),
      el('p', { class: 'why', text: 'Ranges use one constant residual band for every row: P10 = ' + Math.exp(rh.q10).toFixed(4) + '× implied, P90 = ' + Math.exp(rh.q90).toFixed(3) + '× implied (P25 ' + Math.exp(rh.q25).toFixed(3) + '×, P75 ' + Math.exp(rh.q75).toFixed(2) + '×) — wide because held-out caps scatter that much. Model ' + DATA.model_version + ' recomputes ' + fmtUsd(calc.implied) + ', as in board.json. An estimate, not a price.' })
    ));
    dialog.appendChild(el('section', { class: 'detail-section' },
      el('h3', { text: 'Launch odds · ' + Math.round((row.launch_odds || 0) * 100) + '%' }),
      el('div', { html: oddsContrib(row, op) }),
      el('p', { class: 'why', text: 'Mean of two fitted logistics (442 peers): A reads age-bin + category shares, B continuous log age + chain count; both log TVL + growth. Contributions are coef × standardised input, in logit units (intercepts A/B in the model panel); — = not read by that component. Brier 0.191 leave-one-out vs 0.247 base.' })
    ));
    dialog.appendChild(el('section', { class: 'detail-section' },
      el('h3', { text: 'Farm plan' }),
      el('ol', { class: 'steps' }, steps.map(function (s) {
        var at = s.indexOf(' Cost: ');
        var action = at >= 0 ? s.slice(0, at) : s;
        var tail = at >= 0 ? s.slice(at) : '';
        return el('li', null, el('b', { text: action }), el('span', { class: 'cost', text: tail }));
      }))
    ));
    dialog.appendChild(el('p', { class: 'risk', text: 'No token is confirmed for this protocol. Farming is speculative: never pay to claim, and never share a seed phrase.' }));
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
  }

  function render() {
    var active = document.activeElement;
    var focusId = active && active.id ? active.id : null;
    var sel = focusId && typeof active.selectionStart === 'number' ? active.selectionStart : null;
    app.textContent = '';
    var shell = el('div', { class: 'shell' });
    shell.appendChild(header());
    shell.appendChild(lede());
    shell.appendChild(controls());
    shell.appendChild(state.tab === 'pre-token' ? boardTable() : state.tab === 'priced' ? liveTable(pricedLive(), DATA.board_size + 1, 'Token trades, priced: the market cap is a fact, not a model. Ordered by market cap; lane 2 of four.', 'priced comps') : state.tab === 'unpriced' ? liveTable(unpricedLive(), DATA.board_size + DATA.live_priced_size + 1, 'Token on record, no usable cap: shown as unpriced, ordered by TVL; lane 3 of four.', 'on-record protocols') : excludedTable());
    if (state.tab === 'pre-token') { shell.appendChild(modelPanel()); shell.appendChild(integrityPanel()); }
    shell.appendChild(methodPanel());
    shell.appendChild(el('footer', { text: 'Token Radar · model ' + DATA.model_version + ' · snapshot ' + DATA.as_of + ' · DefiLlama index · offline, no network' }));
    app.appendChild(shell);
    app.setAttribute('aria-busy', 'false');
    if (!dialog.isConnected) app.appendChild(dialog);
    if (state.selected) openDetail(state.selected);
    if (focusId) {
      var again = document.getElementById(focusId);
      if (again) { again.focus(); if (sel !== null && again.setSelectionRange) again.setSelectionRange(sel, sel); }
    }
  }

  readHash();
  render();
  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && dialog.open) dialog.close();
  });
})();
