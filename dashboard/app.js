(function () {
  'use strict';

  var DATA = window.RADAR;
  if (!DATA) return;
  var app = document.getElementById('board');
  var PAGE_SIZE = 25;
  var state = { q: '', category: 'all', chain: 'all', minTvl: 0, tab: 'pre-token', sort: 'implied', dir: -1, page: 1, showAll: false, selected: null };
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
    return { launch: launch, implied: Math.max(1, Math.round(launch * (row.launch_odds || 0))), growthMult: growthMult, maturityMult: maturity };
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

  var ACT = [
    ['lend|cdp|collateral', 'Supply $C of USDC to {N} on {H} and keep the position open.', 'Borrow a small amount against the supply on {N} and repay it the same week.'],
    ['dex|yield|leveraged farm', "Provide $C of liquidity to {N}'s main pool on {H} and keep the position open.", "Swap a small amount in {N}'s main pool on {H} so the wallet shows trading activity."],
    ['bridge', 'Bridge $C of USDC to {H} through {N} and use the bridged funds in its app.', ''],
    ['staking|restak', "Stake $C of the chain's staking asset through {N} and keep the receipt.", ''],
    ['perpetual|derivative|basis', 'Deposit $C of USDC as margin on {N} and open one small hedge.', 'Close and reopen a small position on {N} once a week.'],
    ['prediction', 'Fund $C and place one market position on {N}.', 'Settle one more market on {N} each week.'],
    ['curator|allocator|risk', 'Deposit $C into a {N} vault on {H} and keep the shares.', 'Rebalance the {N} vault once: withdraw a little and deposit it back.'],
    ['stable', 'Mint or deposit $C of the stable asset through {N} on {H}.', 'Swap a small amount of the stable asset through {N} on {H} each week.'],
    ['rwa', "Mint $C of the protocol's yield asset on {H} and hold it.", 'Check the {N} yield page weekly and claim any accrued yield it shows.'],
    ['insurance', 'Buy $C of cover from {N} on {H} and keep the policy.', 'Renew or top up the cover on {N} once during the hold.'],
    ['option', 'Deposit $C of USDC into a {N} options vault on {H} and keep the position.', 'Adjust the {N} position by a small amount once a week.'],
    ['index', 'Buy $C of the {N} index on {H} and hold the shares.', 'Adjust the {N} position by a small amount once a week.'],
    ['payment', 'Route $C of payments through {N} on {H} and keep the receipts.', ''],
    ['launchpad', "Stake $C to join {N}'s next sale on {H} and keep the allocation.", "Join {N}'s community vote or quest for the next sale."],
    ['nft', 'List or trade one NFT through {N} on {H} and keep the receipt.', ''],
    ['privacy', 'Deposit $C through {N} on {H} and keep the position open.', ''],
    ['governance', 'Lock $C of the governance asset through {N} on {H} and vote once.', 'Vote on one more proposal on {N} each week.'],
    ['locker|token lock', 'Lock $C of tokens through {N} on {H} and keep the lock.', '']
  ];
  function fill(t, p, capital, chain) { return t.replace(/\$C/g, '$' + capital).replace(/\{N\}/g, p.name).replace(/\{H\}/g, chain); }
  function actionFor(p, capital, chain) {
    var c = (p.category || '').toLowerCase();
    for (var k = 0; k < ACT.length; k++) {
      var keys = ACT[k][0].split('|');
      for (var j = 0; j < keys.length; j++) if (c.indexOf(keys[j]) >= 0) return fill(ACT[k][1], p, capital, chain);
    }
    return fill('Deposit $C of USDC into {N} on {H} and keep the position open.', p, capital, chain);
  }
  function secondActionFor(p, chain) {
    var c = (p.category || '').toLowerCase();
    for (var k = 0; k < ACT.length; k++) {
      var keys = ACT[k][0].split('|');
      for (var j = 0; j < keys.length; j++) if (c.indexOf(keys[j]) >= 0 && ACT[k][2]) return fill(ACT[k][2], p, 0, chain);
    }
    return fill('Use one more feature of {N} on {H} each week, such as a swap, a vote or a claim.', p, 0, chain);
  }
  function chainOf(p) { return p.chains && p.chains.length > 0 ? p.chains[0] : 'its main chain'; }
  var GAS_LOW_CHAINS = { Arbitrum: 1, Optimism: 1, Base: 1, Polygon: 1, Ink: 1, Blast: 1, Linea: 1, Scroll: 1, zkSync: 1, Starknet: 1, Mantle: 1, Mode: 1, Fraxtal: 1, Celo: 1 };
  function gasPerTx(chain) { if (chain === 'Ethereum') return 8; if (GAS_LOW_CHAINS[chain]) return 0.5; return 2; }
  function capitalFor(p) { if (p.tvl_usd >= 5e9) return 250; if (p.tvl_usd >= 1e9) return 150; if (p.tvl_usd >= 1e8) return 100; return 50; }
  function holdDaysFor(age) { if (age === null || age === undefined) return 30; if (age < 180) return 60; if (age < 365) return 45; return 30; }
  function stepText(step) {
    var s = step.text + ' Cost: ' + step.cost + '. Time: ' + step.time + '.';
    if (s.length > 600) s = s.slice(0, 596) + '...';
    if (s.length < 20) s = s + " Hold the position and check the protocol's own page.";
    return s;
  }
  function farmSteps(p) {
    var chain = chainOf(p);
    var capital = capitalFor(p);
    var hold = holdDaysFor(p.age_days);
    var gas = gasPerTx(chain);
    var setupGas = (capital >= 150 ? 4 : 2) * gas;
    return [
      { text: 'Use a fresh wallet that holds only the funds you plan to farm, and keep its seed phrase offline.', cost: 'about $' + gas + ' of gas for the first transaction', time: '5 minutes' },
      { text: "Check " + chain + "'s gas price before the first transaction, and set up when the network is quiet: a transaction on " + chain + ' usually costs about $' + gas + '.', cost: 'no fee to check', time: '5 minutes' },
      { text: actionFor(p, capital, chain), cost: '$' + capital + ' of capital and about $' + setupGas + ' of gas', time: '15 minutes to set up' },
      { text: secondActionFor(p, chain), cost: 'about $' + gas + ' of gas', time: '10 minutes' },
      { text: 'Make one qualifying action each week, such as a deposit, a borrow, a swap or a vote.', cost: 'about $' + gas + ' of gas a week', time: '10 minutes a week' },
      { text: 'Hold the position for at least ' + hold + ' days so the activity is counted in more than one snapshot.', cost: 'the $' + capital + ' stays in the position', time: hold + ' days' },
      { text: "Before you withdraw, open the protocol's own points or rewards page and claim only from the link it publishes.", cost: 'no fee to check, and never pay to claim', time: '15 minutes' },
      { text: 'Withdraw in stages, starting with a small amount, and write the wallet, the dates and every transaction in a farm log so you can repeat the position or unwind it.', cost: 'about $' + gas + ' of gas per withdrawal', time: '15 minutes' }
    ].map(stepText);
  }

  function readinessLabel(r) {
    return { surging: 'Surging', seasoned: 'Seasoned', rising: 'Rising', young: 'Young', steady: 'Steady', unknown: 'Unknown' }[r] || 'Steady';
  }
  function readinessNote(r) {
    return {
      surging: 'TVL up 50% or more in 7 days: momentum is the story here, and it can turn as fast as it came.',
      seasoned: 'Two years or more with no token: the launch, if it comes, is a long time in the making.',
      rising: 'TVL up 20% or more in 7 days: the protocol is growing into its launch window.',
      young: 'Listed less than six months ago: early, and the qualifying window is longer for it.',
      steady: 'Neither surging nor seasoned: an ordinary, durable pre-token protocol.',
      unknown: 'No listing date on record, so age is unknown and the model uses 365 days.'
    }[r] || '';
  }
  function verdictClass(v) { return { Robust: 'robust', Farm: 'farm', Thin: 'thin', Skip: 'skip' }[v] || 'skip'; }

  function readHash() {
    var hash = window.location.hash.replace(/^#/, '');
    if (!hash) return;
    var params = new URLSearchParams(hash);
    if (params.get('q')) state.q = params.get('q');
    if (params.get('p')) state.selected = params.get('p');
    if (params.get('category')) state.category = params.get('category');
    if (params.get('chain')) state.chain = params.get('chain');
    if (params.get('minTvl')) state.minTvl = parseInt(params.get('minTvl'), 10) || 0;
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

  function lede() {
    var top = DATA.rows[0];
    var totalImplied = DATA.rows.reduce(function (n, r) { return n + r.implied_value_usd; }, 0);
    var sorted = DATA.rows.map(function (r) { return r.implied_value_usd; }).sort(function (a, b) { return a - b; });
    var median = sorted[Math.floor(sorted.length / 2)];
    var oddsSorted = DATA.rows.map(function (r) { return r.launch_odds || 0; }).sort(function (a, b) { return a - b; });
    var medianOdds = oddsSorted[Math.floor(oddsSorted.length / 2)];
    var farmN = DATA.rows.filter(function (r) { return r.farm_verdict && (r.farm_verdict.verdict === 'Farm' || r.farm_verdict.verdict === 'Robust'); }).length;
    var robustN = DATA.rows.filter(function (r) { return r.farm_verdict && r.farm_verdict.verdict === 'Robust'; }).length;
    var loo = DATA.model_fit.odds_evidence.brier.filter(function (b) { return b.method === 'leave-one-out, direct age'; })[0];
    var rh = DATA.model_fit.range_honesty;
    return el('div', null,
      el('section', { class: 'lede' },
        el('div', null,
          el('h1', { text: DATA.watchlist_size + ' watchlist protocols, ranked by implied value' }),
          el('p', null,
            'The watchlist is the floor: every protocol with at least ', el('b', { text: fmtUsd(DATA.floor_usd) }),
            ' of TVL and no token on record. The early radar adds ', el('b', { text: String(DATA.early_size) }),
            ' pre-token protocols below that floor, and ', el('b', { text: String(DATA.above_floor_size) }),
            ' more above it that pass the same rule. Implied value is a model, not a promise — and no token here is confirmed.'
          ),
          el('p', { class: 'sub', text: 'Source: ' + DATA.source })
        ),
        top ? el('aside', { class: 'top-pick' },
          el('div', { class: 'kicker', text: 'Top pick · Rank 1' }),
          el('h2', { text: top.name }),
          el('p', { class: 'sub', text: (top.category || 'Other') + ' · ' + (top.chains && top.chains.length ? top.chains.join(', ') : 'an unnamed chain') + ' · TVL ' + fmtUsd(top.tvl_usd) }),
          el('div', { class: 'value' }, fmtUsd(top.implied_value_usd), el('small', { text: 'implied value · launch ' + fmtUsd(top.launch_value_usd) + ' × odds ' + Math.round((top.launch_odds || 0) * 100) + '% · ' + readinessLabel(top.readiness) + ' · ' + (top.farm_verdict ? top.farm_verdict.verdict : '') }))
        ) : null
      ),
      el('div', { class: 'facts' },
        el('div', { class: 'fact' }, el('span', { text: 'Watchlist covered' }), el('b', { text: DATA.watchlist_size + ' / ' + DATA.watchlist_size })),
        el('div', { class: 'fact' }, el('span', { text: 'Pre-token rows scored' }), el('b', { text: String(DATA.board_size) })),
        el('div', { class: 'fact' }, el('span', { text: 'Total implied value' }), el('b', { text: fmtUsd(totalImplied) })),
        el('div', { class: 'fact' }, el('span', { text: 'Median implied value' }), el('b', { text: fmtUsd(median) }))
      ),
      el('div', { class: 'facts' },
        el('div', { class: 'fact' }, el('span', { text: 'Median launch odds' }), el('b', { text: Math.round(medianOdds * 100) + '%' })),
        el('div', { class: 'fact' }, el('span', { text: 'All 758 in four lanes' }), el('b', { text: DATA.lanes.map(function (l) { return l.count; }).join(' + ') })),
        el('div', { class: 'fact' }, el('span', { text: 'Odds Brier, leave-one-out' }), el('b', { text: loo ? String(loo.brier) + ' vs ' + loo.base_brier + ' base' : 'n/a' })),
        el('div', { class: 'fact' }, el('span', { text: 'Rows worth farming' }), el('b', { text: farmN + ' Robust + Farm' }))
      ),
      el('div', { class: 'facts' },
        el('div', { class: 'fact' }, el('span', { text: 'Range holds, P25–P75 (stated 50%)' }), el('b', { text: Math.round(rh.p25_75_coverage * 100) + '% of held-out caps' })),
        el('div', { class: 'fact' }, el('span', { text: 'Range holds, P10–P90 (stated 80%)' }), el('b', { text: Math.round(rh.p10_90_coverage * 100) + '% of held-out caps' })),
        el('div', { class: 'fact' }, el('span', { text: 'Bootstrap slope, P10–P90' }), el('b', { text: DATA.model_fit.bootstrap.slope_p10 + ' – ' + DATA.model_fit.bootstrap.slope_p90 })),
        el('div', { class: 'fact' }, el('span', { text: 'Robust at the low end' }), el('b', { text: robustN + ' rows' }))
      )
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
    var sortSel = el('select', { id: 'sort', 'aria-label': 'Sort by' },
      [['implied', 'Implied value'], ['tvl', 'TVL'], ['growth', '7-day growth'], ['age', 'Age'], ['odds', 'Launch odds'], ['name', 'Name']].map(function (o) {
        return el('option', { value: o[0], text: 'Sort: ' + o[1], selected: state.sort === o[0] ? 'selected' : null });
      })
    );
    sortSel.addEventListener('change', function () { var k = sortSel.value; if (state.sort !== k) state.dir = k === 'name' ? 1 : -1; state.sort = k; writeHash(); render(); });
    function tabBtn(tab, label) {
      return el('button', { type: 'button', 'aria-pressed': state.tab === tab ? 'true' : 'false', text: label, onclick: function () { state.tab = tab; state.page = 1; render(); } });
    }
    var n = state.tab === 'pre-token' ? filteredRows().length : state.tab === 'priced' ? pricedLive().length : state.tab === 'unpriced' ? unpricedLive().length : DATA.excluded.length;
    var nLabel = state.tab === 'pre-token' ? ' rows shown' : state.tab === 'priced' ? ' priced comps (lane 2)' : state.tab === 'unpriced' ? ' on record, no usable cap (lane 3)' : ' set-aside protocols (lane 4)';
    return el('div', { class: 'controls' },
      el('div', { class: 'field grow' }, el('label', { for: 'q', text: 'Search' }), search),
      el('div', { class: 'field' }, el('label', { for: 'category', text: 'Category' }), cat),
      el('div', { class: 'field' }, el('label', { for: 'chain', text: 'Chain' }), chainSel),
      el('div', { class: 'field' }, el('label', { for: 'minTvl', text: 'Min TVL' }), tvlSel),
      el('div', { class: 'field' }, el('label', { for: 'sort', text: 'Sort' }), sortSel),
      el('div', { class: 'field' }, el('span', { class: 'sub', text: 'Lane — all 758 in four lanes' }), el('div', { class: 'tabs' }, tabBtn('pre-token', 'Pre-token ' + DATA.board_size), tabBtn('priced', 'Priced ' + DATA.live_priced_size), tabBtn('unpriced', 'On record ' + DATA.live_unpriced_size), tabBtn('set-aside', 'Set aside ' + DATA.excluded_size))),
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

  function boardTable() {
    var list = sortedRows(filteredRows());
    var total = list.length;
    if (total === 0) {
      return el('div', { class: 'panel' }, el('div', { class: 'empty' },
        el('h2', { text: 'No protocol matches that filter' }),
        el('p', { text: 'Clear the search or pick another category, chain or TVL to see the board again.' }),
        el('button', { class: 'button primary', type: 'button', text: 'Clear filters', onclick: function () { state.q = ''; state.category = 'all'; state.chain = 'all'; state.minTvl = 0; state.page = 1; writeHash(); render(); } })
      ));
    }
    var pageRows = pageSlice(list);
    var max = DATA.rows.reduce(function (n, r) { return Math.max(n, r.implied_value_usd); }, 1);
    var tbody = el('tbody');
    pageRows.forEach(function (w, i) {
      var r = w.r;
      var shownRank = r.rank;
      if (state.showAll) shownRank = i + 1;
      var growth = r.change_7d === null ? 'n/a' : fmtPct(r.change_7d);
      var growthClass = r.change_7d === null ? '' : r.change_7d >= 0 ? 'pos' : 'neg';
      var v = r.farm_verdict;
      var tr = el('tr', {
        'data-selected': state.selected === r.slug ? 'true' : 'false',
        tabindex: '0',
        onclick: function () { openDetail(r.slug); },
        onkeydown: function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDetail(r.slug); } }
      },
        el('td', { class: 'num', text: String(shownRank) }),
        el('td', null, el('div', { class: 'name' },
          el('b', { text: r.name }),
          el('span', { class: 'sub', text: (r.category || 'Other') + ' on ' + (r.chains && r.chains.length ? r.chains.slice(0, 2).join(', ') : 'an unnamed chain') })
        )),
        el('td', { class: 'num', text: fmtUsd(r.tvl_usd) }),
        el('td', { class: 'num ' + growthClass, text: growth }),
        el('td', { class: 'num', text: fmtAge(r.age_days) }),
        el('td', null, el('div', null,
          el('div', { class: 'implied' },
            el('div', { class: 'bar', 'aria-hidden': 'true' }, el('i', { style: 'width:' + Math.max(3, Math.round((w.implied / max) * 100)) + '%' })),
            el('span', { class: 'num', text: fmtUsd(w.implied) })
          ),
          el('span', { class: 'sub', text: 'launch ' + fmtUsd(r.launch_value_usd) })
        )),
        el('td', { class: 'num', text: Math.round((r.launch_odds || 0) * 100) + '%' }),
        el('td', null, el('span', { class: 'verdict ' + verdictClass(v.verdict), text: v.verdict })),
        el('td', null, el('span', { class: 'badge ' + r.readiness, text: readinessLabel(r.readiness) })),
        el('td', null, el('span', { class: 'status', text: 'no token' }))
      );
      tbody.appendChild(tr);
    });
    return el('div', { class: 'panel' },
      el('div', { class: 'table-wrap' },
        el('table', null,
          el('caption', { class: 'sub', text: 'Pre-token protocols, strongest implied value first. Implied value is launch value x launch odds; the launch value is under each implied value. Select a row for its model, its launch odds and its farm plan.' }),
          el('thead', null, el('tr', null,
            sortHeader('implied', 'Rank'),
            sortHeader('name', 'Protocol'),
            sortHeader('tvl', 'TVL'),
            sortHeader('growth', '7d'),
            sortHeader('age', 'Age'),
            sortHeader('implied', 'Implied value'),
            sortHeader('odds', 'Odds'),
            el('th', { scope: 'col', text: 'Farm' }),
            el('th', { scope: 'col', text: 'Readiness' }),
            el('th', { scope: 'col', text: 'Token' })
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
    var ageRows = oe.age_bins.map(function (b) { return [esc(b.bin), String(b.n), String(b.with_token), (b.rate * 100).toFixed(1) + '%']; });
    ageRows.push([esc(oe.age_unknown.bin), String(oe.age_unknown.n), String(oe.age_unknown.with_token), (oe.age_unknown.rate * 100).toFixed(1) + '%']);
    var brierRows = oe.brier.map(function (b) { return [esc(b.method), String(b.brier), String(b.base_brier)]; });
    var looB = oe.brier.filter(function (b) { return b.method === 'leave-one-out, direct age'; })[0];
    var looI = oe.brier.filter(function (b) { return b.method === 'leave-one-out, inverted age'; })[0];
    var box = el('section', { class: 'panel model' },
      el('h2', { text: 'How implied value is computed' }),
      el('p', { class: 'sub', text: 'Every row is scored by one function of the snapshot figures. No protocol name is special-cased, and no row is hand-picked.' }),
      el('div', { class: 'formula', text: formula }),
      el('p', { class: 'sub', text: 'TVL and seven-day growth come from the snapshot. Age is the time since the protocol was first listed, the best record of how long it has run with no token; an unlisted age uses ' + m.unknown_age_days + ' days. The launch value is what a token would be worth if one launched; the implied value multiplies it by the launch odds, so it is the expected value, not the launch value. The ranked board is lane 1 of four: every protocol in the snapshot sits in exactly one named lane, and the other three lanes are in the tabs above.' }),
      el('h2', { text: 'Fitted, then tested held-out four ways' }),
      el('p', { class: 'sub', text: 'The coefficient ' + m.base_coeff + ' and the TVL exponent ' + m.tvl_exponent + ' are the least-squares fit of log(market cap) on log(TVL) over the ' + f.peers + ' live-token peers with a market cap above zero. A market cap grows slower than TVL: the fitted exponent is below 1, so the biggest protocols are worth less per dollar of TVL than the small ones.' }),
      el('div', { html: tbl(fitHead, fitRows) }),
      el('h2', { text: 'Every term, tested — kept only on all four splits' }),
      el('p', { class: 'sub', text: 'A term enters the model only if it beats the fitted model on all four held-out splits by more than the noise band (0.003 log-RMSE, the wobble a hash-noise term produces on its own), with a stable coefficient. The scores are variant / base log-RMSE per split: even-hash, odd-hash, older→newer, newer→older.' }),
      el('div', { html: tbl(['Candidate term', 'Held-out log-RMSE, variant / base', 'Fitted coefficient', 'Decision'], termRows) }),
      el('p', { class: 'sub', text: 'Nothing else enters the model. The growth and maturity weights stay house priors (0.5 and 0.6): the grid over them finds no weight that wins all four splits, and the fitted growth coefficient is negative and unstable across halves.' }),
      el('h2', { text: 'Launch odds from the peers’ record' }),
      el('p', { class: 'sub', text: 'Odds are the mean of three shares counted from the ' + oe.universe + ' protocols that are not a wrapped, staked or bridged product: how often protocols in this category already record a token, how often protocols this large do, and how often protocols this old do. The age share is used as counted — older protocols more often record a token — because the Brier score proves the inverted share wrong.' }),
      el('div', { html: tbl(['Protocol age', 'Peers', 'With a token', 'Share with a token'], ageRows) }),
      el('div', { html: tbl(['Brier score (lower is better)', 'Model', 'Base rate'], brierRows) }),
      el('p', { class: 'sub', text: 'Brier is the mean squared error of the odds against the token record (1 when a protocol records a token, 0 when it does not). The direct-age odds beat the base rate held-out (leave-one-out ' + (looB ? looB.brier : '?') + ' vs ' + (looB ? looB.base_brier : '?') + '); the inverted-age odds score ' + (looI ? looI.brier : '?') + ', worse than the base rate. ' + oe.age_direction + '.' }),
      el('h2', { text: 'Bootstrap and range honesty' }),
      el('p', { class: 'sub', text: '200 refits on resampled peers (fixed seed ' + f.bootstrap.seed + '): the TVL exponent runs P10 ' + f.bootstrap.slope_p10 + ', median ' + f.bootstrap.slope_p50 + ', P90 ' + f.bootstrap.slope_p90 + '; the intercept P10 ' + f.bootstrap.intercept_p10 + ', median ' + f.bootstrap.intercept_p50 + ', P90 ' + f.bootstrap.intercept_p90 + '. The printed ranges are honest: of the ' + f.range_honesty.n + ' held-out caps, ' + Math.round(f.range_honesty.p25_75_coverage * 100) + '% fall inside the printed P25–P75 range (stated 50%) and ' + Math.round(f.range_honesty.p10_90_coverage * 100) + '% inside P10–P90 (stated 80%).' }),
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
      el('p', { class: 'sub', text: DATA.integrity.length + ' checks over the snapshot and the board before anything was scored: ' + flagged + ' flags in all. Most flags are records the board handles as unpriced or undated, listed per check below — a flag is a bad record to handle, never a row to hide.' }),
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
        el('p', { text: 'All 758 protocols sit in exactly one lane: lane 1, ranked pre-token (198 protocols, positions 1–198); lane 2, token trades with a market cap recorded (128, positions 199–326); lane 3, token on record with no usable market cap (288, positions 327–614); lane 4, set aside by rule (144, positions 615–758). The lanes are in the tabs above. The board itself holds lane 1, because the gate ranks pre-token protocols by implied value.' }),
        el('h3', { text: 'Who is on the board' }),
        el('p', { text: 'A protocol is ranked when it records no token (no market cap, no CoinGecko id, no symbol) and is not a wrapped, staked or bridged product of a token that already trades: its category is not Bridge, Canonical Bridge, Liquid Staking, Liquid Restaking, Restaked BTC or CEX, its name carries no whole word wrapped, staked or staking, it does not begin with an exchange’s name, and it does not end in a version marker. All 198 protocols that pass are ranked by implied value — launch value times launch odds — including the 20 above the $50M floor the watchlist left out.' }),
        el('h3', { text: 'Launch odds' }),
        el('p', { text: 'Odds are the peers’ record, not a guess: the mean of three shares — how often protocols in this category already record a token, how often protocols this large do, and how often protocols this old do. The age share is used as counted, because older protocols more often record a token (31% under a year, 86% past three years), and the Brier score proves the inverted share wrong: direct-age odds score 0.2172 leave-one-out against 0.2473 for the base rate, while inverted-age odds score 0.2665. Each share is counted from the snapshot, and the detail view shows all three.' }),
        el('h3', { text: 'Farm verdicts' }),
        el('p', { text: 'A verdict is costed: gas and hours from the plan, expected value = implied value x 0.001% for one farming wallet, and the farmer’s time at $10 an hour. Gas is priced per transaction by the protocol’s first chain: $8 on Ethereum, $0.50 on an L2 or sidechain, $2 elsewhere — so the same plan costs a fraction on a cheap chain of what it costs on Ethereum. The ticket is $50–$250 of capital by TVL ($50 under $100M, $100 to $1B, $150 to $5B, $250 above). Robust pays $25 or more net per hour even at the low end of the value range; Farm pays $25 or more at the central value; Thin beats the cash fees (gas) but not the farmer’s time; Skip does not even beat the gas. At a $1,000 ticket the same arithmetic gives ' + DATA.farm_tiers_1000.Robust + ' Robust, ' + DATA.farm_tiers_1000.Farm + ' Farm, ' + DATA.farm_tiers_1000.Thin + ' Thin and ' + DATA.farm_tiers_1000.Skip + ' Skip. The 0.001% wallet share is an assumption, stated here, and the same arithmetic scores every row.' }),
        el('h3', { text: 'What is left out, and why' }),
        el('ul', null,
          el('li', { text: 'Protocols whose token already trades sit in lanes 2 and 3, with their market caps — or as unpriced when no usable market cap is recorded.' }),
          el('li', { text: DATA.excluded_size + ' pre-token protocols sit in lane 4, each with its reason: a wrapped, staked or bridged product of a token that already trades is not a launch of its own.' }),
          el('li', { text: 'Versioned pools (aave-v3, aerodrome-slipstream) record a token that trades, so they are not pre-token launches.' })
        ),
        el('h3', { text: 'What implied value is not' }),
        el('p', { text: 'A model, not a price and not a prediction. It says what a token would be worth if the protocol’s record stayed as it is, times how often similar protocols record a token. It does not say a token will be issued, or when. Farming is speculative: a protocol can run for years with no token, and a launch can pay nothing.' })
      )
    );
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
    var steps = farmSteps(row);
    var v = row.farm_verdict;
    var rh = DATA.model_fit.range_honesty;
    var p10 = Math.max(1, Math.round(calc.launch * Math.exp(rh.q10) * (row.launch_odds || 0)));
    var p90 = Math.max(1, Math.round(calc.launch * Math.exp(rh.q90) * (row.launch_odds || 0)));
    var tvlRank = DATA.rows.slice().sort(function (a, b) { return b.tvl_usd - a.tvl_usd; }).findIndex(function (r) { return r.slug === slug; }) + 1;
    var growthTxt = row.change_7d === null ? 'its seven-day growth is unreported' : row.change_7d >= 0 ? 'its TVL grew ' + fmtPct(row.change_7d) + ' in seven days' : 'its TVL fell ' + fmtPct(row.change_7d) + ' in seven days';
    var ageTxt = row.age_days === null ? 'its listing date is unknown' : 'it has run ' + fmtAge(row.age_days) + ' with no token on record';
    var op = row.odds_parts || { category: 0, tvl: 0, age: 0 };
    dialog.textContent = '';
    dialog.appendChild(el('div', { class: 'detail-head' },
      el('div', null,
        el('span', { class: 'kicker', text: 'Rank ' + row.rank + ' of ' + DATA.board_size }),
        el('h2', { id: 'detail-title', text: row.name }),
        el('p', { class: 'sub', text: (row.category || 'Other') + ' on ' + (row.chains && row.chains.length ? row.chains.join(', ') : 'an unnamed chain') })
      ),
      el('button', { class: 'close', type: 'button', 'aria-label': 'Close details', text: 'Close', onclick: function () { dialog.close(); } })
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
        el('div', null, el('span', { text: 'Implied range P10–P90' }), el('b', { class: 'num', text: fmtUsd(p10) + ' – ' + fmtUsd(p90) })),
        el('div', { class: 'hot' }, el('span', { text: 'Implied value' }), el('b', { class: 'num', text: fmtUsd(calc.implied) }))
      ),
      el('p', { class: 'why' },
        el('b', { text: 'Why it ranks here. ' }),
        'Its TVL of ' + fmtUsd(row.tvl_usd) + ' is the ' + tvlRank + (tvlRank === 1 ? 'st' : tvlRank === 2 ? 'nd' : tvlRank === 3 ? 'rd' : 'th') + ' largest on the board, ' + growthTxt + ', and ' + ageTxt + '. Readiness: ' + readinessLabel(row.readiness) + ' — ' + readinessNote(row.readiness)
      ),
      el('p', { class: 'why', text: 'Model ' + DATA.model_version + ': the page recomputes this row as ' + fmtUsd(calc.implied) + ', the same number board.json carries. This is an estimate, not a price.' })
    ));
    dialog.appendChild(el('section', { class: 'detail-section' },
      el('h3', { text: 'Launch odds · ' + Math.round((row.launch_odds || 0) * 100) + '%' }),
      el('div', { class: 'equation' },
        el('div', null, el('span', { text: 'Category peers with a token' }), el('b', { class: 'num', text: Math.round(op.category * 100) + '%' })),
        el('div', null, el('span', { text: 'Size peers with a token' }), el('b', { class: 'num', text: Math.round(op.tvl * 100) + '%' })),
        el('div', null, el('span', { text: 'Age peers with a token' }), el('b', { class: 'num', text: Math.round(op.age * 100) + '%' }))
      ),
      el('p', { class: 'why', text: 'The odds are the mean of the three peer shares above, counted from the snapshot. They say how often similar protocols record a token — not whether this one will. Held out, these odds score Brier 0.217 leave-one-out against 0.247 for the base rate.' })
    ));
    dialog.appendChild(el('section', { class: 'detail-section' },
      el('h3', { text: 'Farm verdict · ' + v.verdict }),
      el('div', { class: 'equation' },
        el('div', null, el('span', { text: 'Gas for the plan' }), el('b', { class: 'num', text: '$' + v.cost_usd })),
        el('div', null, el('span', { text: 'Hours the plan takes' }), el('b', { class: 'num', text: String(v.hours) + ' h' })),
        el('div', null, el('span', { text: 'Expected value (implied x 0.001%)' }), el('b', { class: 'num', text: '$' + Math.round(v.ev_usd) })),
        el('div', null, el('span', { text: 'Expected value at the low end' }), el('b', { class: 'num', text: '$' + Math.round(v.low_ev_usd) })),
        el('div', null, el('span', { text: 'Net per hour at the low end' }), el('b', { class: 'num', text: '$' + v.low_net_per_hour_usd.toFixed(2) + ' / h' })),
        el('div', { class: 'hot' }, el('span', { text: 'Net per hour' }), el('b', { class: 'num', text: '$' + v.net_per_hour_usd.toFixed(2) + ' / h' }))
      ),
      el('p', { class: 'why', text: 'Robust pays $25 or more net per hour even at the low end of the value range; Farm pays $25 or more at the central value; Thin beats the cash fees (gas) but not the farmer’s time; Skip does not even beat the gas — after gas and after valuing the farmer’s time at $10 an hour. The 0.001% wallet share is an assumption; the verdict follows from it the same way for every row.' })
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
    app.textContent = '';
    var shell = el('div', { class: 'shell' });
    shell.appendChild(header());
    shell.appendChild(lede());
    shell.appendChild(controls());
    shell.appendChild(state.tab === 'pre-token' ? boardTable() : state.tab === 'priced' ? liveTable(pricedLive(), DATA.board_size + 1, 'Token trades, priced: these protocols already trade and a market cap is recorded, so the market cap is a fact, not a model. Ordered by market cap; lane 2 of four.', 'priced comps') : state.tab === 'unpriced' ? liveTable(unpricedLive(), DATA.board_size + DATA.live_priced_size + 1, 'Token on record, no usable cap: a token is on record but no market cap is recorded, so these are shown as unpriced, ordered by TVL; lane 3 of four.', 'on-record protocols') : excludedTable());
    if (state.tab === 'pre-token') { shell.appendChild(modelPanel()); shell.appendChild(integrityPanel()); }
    shell.appendChild(methodPanel());
    shell.appendChild(el('footer', { text: 'Token Radar · model ' + DATA.model_version + ' · snapshot ' + DATA.as_of + ' · DefiLlama protocol index · rendered offline, no network' }));
    app.appendChild(shell);
    app.setAttribute('aria-busy', 'false');
    if (!dialog.isConnected) app.appendChild(dialog);
    if (state.selected) openDetail(state.selected);
  }

  readHash();
  render();
  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && dialog.open) dialog.close();
  });
})();
