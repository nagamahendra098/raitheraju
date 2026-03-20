/**
 * cards.js
 * Raithe Raju – State & UT reference card rendering
 * Handles: card generation, search filtering, region filters
 */

(function(global) {
  'use strict';

  var RR  = global.RR;
  var CF  = 'all';

  // ── Build one state card ──────────────────────────────────────────────────
  function buildCard(s) {
    var mx    = Math.max.apply(null, s.rm);
    var miniBars = s.rm.map(function(v) {
      var h = Math.max(2, Math.round((v / mx) * 26));
      return '<div class="mb" style="height:'+h+'px"></div>';
    }).join('');

    var tC = {cold:'cold', cool:'cool', warm:'warm', hot:'hot'}[s.tc] || 'warm';

    var pricePills = s.mp.slice(0, 3).map(function(p) {
      var perKg  = '₹' + (p.p / 100).toFixed(0) + '/kg';
      var perQtl = '₹' + p.p.toLocaleString('en-IN') + '/qtl';
      return '<span class="pp" title="'+p.c+'">'+perKg+' · '+perQtl+' '+p.c.split(' ')[0]+'</span>';
    }).join('');

    var cropTags = s.crops.map(function(c, i) {
      return '<span class="ct'+(i===0?' star':'')+'" style="font-size:.71rem">'+c+'</span>';
    }).join('');

    return '<div class="sc '+ s.t +'">'
      + '<div class="sch">'
      +   '<div class="scem">'+s.e+'</div>'
      +   '<div><div class="scn">'+s.n+'</div>'
      +   '<span class="scb '+s.t+'">'+(s.t==='state'?'State':'Union Territory')+'</span></div>'
      + '</div>'
      + '<div class="scst">'
      +   '<div class="scrow"><span class="scrico">🌡️</span>'
      +   '<div class="scrb"><div class="scrk">Temperature Range</div>'
      +   '<div class="scrv"><span class="tb '+tC+'">'+s.tr+'</span> · '+s.cl+'</div></div></div>'
      +   '<div class="scrow"><span class="scrico">🪨</span>'
      +   '<div class="scrb"><div class="scrk">Soils</div><div class="scrv">'+s.soils.join(' · ')+'</div></div></div>'
      +   '<div class="scrow"><span class="scrico">🌧️</span>'
      +   '<div class="scrb"><div class="scrk">Rainfall · Humidity</div>'
      +   '<div class="scrv">'+s.rf+' · '+s.hm+'% humidity</div>'
      +   '<div class="mrb">'+miniBars+'</div></div></div>'
      +   '<div class="scrow"><span class="scrico">🌱</span>'
      +   '<div class="scrb"><div class="scrk">Key Crops</div>'
      +   '<div class="scrv"><div class="ctags">'+cropTags+'</div></div></div></div>'
      +   '<div class="scrow"><span class="scrico">💹</span>'
      +   '<div class="scrb"><div class="scrk">Market Prices (indicative)</div>'
      +   '<div class="ppills">'+pricePills+'</div></div></div>'
      + '</div>'
      + '</div>';
  }

  // ── Render a list of state objects ────────────────────────────────────────
  function renderCards(data) {
    var grid = document.getElementById('sgrid');
    if (!grid) return;
    if (!data.length) {
      grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:40px;color:rgba(254,249,237,.5)">No states found matching your search.</div>';
      return;
    }
    grid.innerHTML = data.map(buildCard).join('');
  }

  // ── Filter handler ────────────────────────────────────────────────────────
  function filterCards() {
    var q   = (document.getElementById('srch').value || '').toLowerCase();
    var data = RR.STATES.slice();

    if (CF === 'state')    data = data.filter(function(s){ return s.t === 'state'; });
    else if (CF === 'ut')  data = data.filter(function(s){ return s.t === 'ut'; });
    else if (RR.REGIONS[CF]) {
      var list = RR.REGIONS[CF];
      data = data.filter(function(s){ return list.indexOf(s.n) >= 0; });
    }

    if (q) {
      data = data.filter(function(s) {
        return s.n.toLowerCase().includes(q)
          || s.soils.some(function(x){ return x.toLowerCase().includes(q); })
          || s.crops.some(function(x){ return x.toLowerCase().includes(q); })
          || s.cl.toLowerCase().includes(q)
          || s.mp.some(function(p){ return p.c.toLowerCase().includes(q); });
      });
    }
    renderCards(data);
  }

  // ── Filter tab click ──────────────────────────────────────────────────────
  global.setF = function(filter, el) {
    document.querySelectorAll('.ft').forEach(function(t){ t.classList.remove('active'); });
    el.classList.add('active');
    CF = filter;
    filterCards();
  };

  // ── Search input ──────────────────────────────────────────────────────────
  global.filterCards = filterCards;

  // ── Init on DOM ready ─────────────────────────────────────────────────────
  document.addEventListener('DOMContentLoaded', function() {
    renderCards(RR.STATES);
  });

})(window);
