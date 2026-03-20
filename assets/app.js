/**
 * app.js
 * Raithe Raju – Core application logic
 * Handles: temperature slider, analyse button, ML predictions, result tabs
 */

(function(global) {
  'use strict';

  var RR = global.RR;

  // ── Temperature slider ────────────────────────────────────────────────────
  function tempColor(v) {
    if (v <= 8)  return '#60a5fa';
    if (v <= 18) return '#34d399';
    if (v <= 28) return '#eab308';
    if (v <= 38) return '#f97316';
    return '#dc2626';
  }

  function tempLabel(v) {
    if (v <= 5)  return '❄️ Freezing';
    if (v <= 15) return '🧊 Cold';
    if (v <= 22) return '🌤️ Cool';
    if (v <= 30) return '☀️ Warm';
    if (v <= 38) return '🌡️ Hot';
    return '🔥 Extreme';
  }

  function initSlider() {
    var sldr = document.getElementById('ts');
    if (!sldr) return;
    sldr.addEventListener('input', function() {
      var v = parseInt(sldr.value);
      var disp = document.getElementById('tv');
      var lbl  = document.getElementById('tl');
      if (disp) { disp.textContent = v; disp.style.color = tempColor(v); }
      if (lbl)  lbl.textContent = tempLabel(v);
    });
  }

  // ── Tab switching ─────────────────────────────────────────────────────────
  global.stab = function(id, el) {
    document.querySelectorAll('.rtab').forEach(function(t) { t.classList.remove('active'); });
    document.querySelectorAll('.rpane').forEach(function(p) { p.classList.remove('active'); });
    el.classList.add('active');
    var pane = document.getElementById('p' + id);
    if (pane) pane.classList.add('active');
  };

  // ── Analyse button handler ────────────────────────────────────────────────
  global.analyse = function() {
    var soil = document.getElementById('soil').value;
    var st   = document.getElementById('stsel').value;
    if (!soil || !st) {
      alert('Please select Soil Type and State / UT to continue.');
      return;
    }
    var btn  = document.querySelector('.bta');
    var spin = document.getElementById('spin');
    var btxt = document.getElementById('btxt');
    spin.style.display = 'block';
    btxt.textContent   = '🤖 ML Model Running…';
    btn.disabled       = true;
    setTimeout(function() {
      spin.style.display = 'none';
      btxt.textContent   = '🤖 Run ML Analysis – రైతే రాజు';
      btn.disabled       = false;
      runPrediction();
    }, 1100);
  };

  // ── Main ML prediction ────────────────────────────────────────────────────
  function runPrediction() {
    var M       = global.RR.MODEL;
    var temp    = parseInt(document.getElementById('ts').value);
    var soil    = document.getElementById('soil').value;
    var stName  = document.getElementById('stsel').value;
    var cropInp = document.getElementById('cropInp').value.trim();
    var season  = document.getElementById('season').value;
    var moist   = document.getElementById('moist').value;
    var mktgt   = document.getElementById('mktgt').value;
    var farm    = document.getElementById('farm').value;

    var sd = RR.STATES.find(function(s) { return s.n === stName; });
    var mo = RR.MOISTURE[moist];

    // 1. Crop Recommendation
    var npkph   = RR.SOIL_NPK[soil] || [60, 40, 40, 6.5];
    var N = npkph[0], P = npkph[1], K = npkph[2], pH = npkph[3];
    var hum     = RR.MOIST_HUM[moist] || 62;
    var rain    = sd.ar / 12;
    var cropRes = RR.rfPredict(M.crop, [N, P, K, temp, hum, pH, rain]);
    var top5    = cropRes.sorted.slice(0, 5);

    // 2. Suitability Score
    var ti  = (temp >= sd.mn && temp <= sd.mx) ? 1 : 0;
    var sm2 = sd.soils.some(function(s) {
      return s.toLowerCase().includes(soil) || soil.includes(s.toLowerCase().split(' ')[0]);
    }) ? 1 : 0;
    var ms  = mo.pct / 100;
    var ra  = Math.min(1, sd.ar / 1500);
    var sem = (RR.SOIL_CROPS[soil] && RR.SOIL_CROPS[soil].seasons.indexOf(season) >= 0) ? 1 : 0;
    var ck  = cropInp ? (sd.crops.some(function(c) {
      return c.toLowerCase().includes(cropInp.toLowerCase()) ||
             cropInp.toLowerCase().includes(c.toLowerCase());
    }) ? 1 : 0.5) : 0.7;
    var suitRes = RR.rfPredict(M.suit, [ti, sm2, ms, ra, sem, ck]);

    // 3. Market Trend per top-5 crop
    var rn = Math.min(1, sd.ar / 3000);
    var tn = temp / 50;
    var hn = hum / 100;
    var sc = {kharif: 0, rabi: 1, zaid: 2}[season];
    var mktRows = top5.map(function(pair) {
      var crop = pair[0];
      var idx  = M.crops_list.indexOf(crop);
      var feat = [rn, tn, hn, sc,
        RR.EXPORT_CROPS.has(idx) ? 1 : 0,
        RR.SPICE_CROPS.has(idx)  ? 1 : 0,
        RR.STAPLE_CROPS.has(idx) ? 1 : 0
      ];
      return { crop: crop, tr: RR.rfPredict(M.mkt, feat) };
    });

    // Render results
    renderVerdict(suitRes, stName, sd, ti, sm2, ms, ra, sem, ck, temp, soil, hum, N, P, K, pH, rain, cropInp);
    renderOverview(suitRes, top5, ti, sm2, ms, ra, sem, ck, temp, soil, hum, N, P, K, pH, stName, sd, cropInp, mo);
    renderMarket(mktRows, sd, farm, mktgt);
    renderClimate(sd, mo, stName);
    renderTips(sd, soil, season, stName);

    var card = document.getElementById('rc');
    card.style.display = 'block';
    // Reset to first tab
    document.querySelectorAll('.rtab').forEach(function(t) { t.classList.remove('active'); });
    document.querySelectorAll('.rpane').forEach(function(p) { p.classList.remove('active'); });
    document.querySelector('.rtab').classList.add('active');
    document.getElementById('pov').classList.add('active');
    card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  // ── Verdict header ────────────────────────────────────────────────────────
  function renderVerdict(suitRes) {
    var v   = suitRes.best;
    var cls = v === 'good' ? 'good' : v === 'moderate' ? 'moderate' : 'bad';
    var ico = v === 'good' ? '🌟' : v === 'moderate' ? '⚠️' : '🔴';
    var tit = v === 'good' ? 'Excellent Conditions!'
            : v === 'moderate' ? 'Moderate Conditions'
            : 'Challenging – Needs Attention';
    var tel = v === 'good'     ? 'మంచి పంట – మీరు రైతే రాజు!'
            : v === 'moderate' ? 'జాగ్రత్తగా సాగు చేయండి'
            : 'జాతీయ సలహాదారులను సంప్రదించండి';
    var card = document.getElementById('rc');
    card.className = 'rc ' + cls;
    document.getElementById('vico').textContent = ico;
    document.getElementById('vtit').textContent = tit;
    document.getElementById('vtel').textContent = tel;
  }

  // ── Overview tab ──────────────────────────────────────────────────────────
  function renderOverview(suitRes, top5, ti, sm2, ms, ra, sem, ck,
                          temp, soil, hum, N, P, K, pH, stName, sd, cropInp, mo) {
    var v   = suitRes.best;
    var cc  = v === 'good' ? '#14532d' : v === 'moderate' ? '#78350f' : '#7f1d1d';
    var conf = suitRes.conf;

    var probBars = Object.entries(suitRes.probs).map(function(e) {
      var k = e[0], pv = e[1];
      var col = k === 'good' ? '#22c55e' : k === 'moderate' ? '#f59e0b' : '#ef4444';
      var tcol = k === 'good' ? '#166534' : k === 'moderate' ? '#92400e' : '#991b1b';
      return '<div style="display:flex;align-items:center;gap:7px;margin:4px 0">'
        + '<div style="width:58px;font-size:.76rem;font-weight:600;color:'+tcol+'">'+k+'</div>'
        + '<div style="flex:1;background:rgba(0,0,0,.08);border-radius:4px;height:8px;overflow:hidden">'
        + '<div style="height:100%;width:'+pv+'%;background:'+col+';border-radius:4px"></div></div>'
        + '<div style="width:34px;text-align:right;font-size:.76rem;font-weight:700">'+pv+'%</div>'
        + '</div>';
    }).join('');

    var cropBars = top5.map(function(pair, i) {
      var crop = pair[0], prob = pair[1];
      var isFirst = i === 0;
      return '<div style="display:flex;align-items:center;gap:9px">'
        + '<div style="width:20px;height:20px;border-radius:50%;background:'+(isFirst?'var(--am)':'rgba(30,92,40,.14)')+';color:'+(isFirst?'#3a1a00':'var(--gm)')+';font-size:.7rem;font-weight:700;display:flex;align-items:center;justify-content:center">'+(i+1)+'</div>'
        + '<div style="width:130px;font-weight:'+(isFirst?700:500)+';font-size:'+(isFirst?'1rem':'.87rem')+';color:'+(isFirst?'var(--gd)':'var(--tm)')+'">'+crop+'</div>'
        + '<div style="flex:1;background:rgba(0,0,0,.06);border-radius:6px;height:10px;overflow:hidden">'
        + '<div style="height:100%;width:'+Math.min(100,prob*2)+'%;background:'+(isFirst?'var(--gm)':'var(--gl)')+';border-radius:6px;transition:width .8s .'+(i+1)+'s"></div></div>'
        + '<div style="width:46px;text-align:right;font-size:.8rem;font-weight:600;color:var(--gm)">'+prob+'%</div>'
        + '</div>';
    }).join('');

    var reasoning = ''
      + (ti?'✅':'⚠️') + ' Temp '+temp+'°C is '+(ti?'inside':'outside')+' '+stName+'\'s range ('+sd.tr+')<br>'
      + (sm2?'✅':'⚠️') + ' '+soil+' soil is '+(sm2?'typical for':'less common in')+' '+stName+'<br>'
      + (sem?'✅':'⚠️') + ' Growing season is '+(sem?'ideal':'not optimal')+' for '+soil+' soil<br>'
      + '💧 Moisture: '+mo.label+' ('+mo.pct+'%) — '+mo.note.split('.')[0]+'<br>'
      + '🌧️ Rainfall adequacy for '+stName+': '+(ra*100).toFixed(0)+'%'
      + (cropInp ? '<br>'+(ck>=0.8?'✅':'💡')+' "'+cropInp+'" '+(ck>=0.8?'is commonly grown here':'may need special conditions here') : '');

    document.getElementById('pov').innerHTML =
      '<div class="dg">'
      + '<div class="db"><div class="dlbl">📊 ML Suitability</div>'
      + '<div class="sring"><div class="scirc" style="background:'+cc+'22;color:'+cc+';border:3px solid '+cc+'">'
      + conf.toFixed(0)+'%</div>'
      + '<div style="font-size:.84rem;color:var(--tl)">confidence<br><strong style="color:'+cc+';font-size:.95rem">'+v.toUpperCase()+'</strong></div></div></div>'
      + '<div class="db"><div class="dlbl">🧠 Model Inputs</div>'
      + '<div style="font-size:.8rem;line-height:1.8;color:var(--tm)">🌡️ Temp: '+temp+'°C &nbsp;·&nbsp; 💧 Hum: '+hum+'%<br>'
      + '🪨 N:'+N+' P:'+P+' K:'+K+' pH:'+pH+'<br>🌧️ Rain: ~'+rain.toFixed(0)+'mm/mo</div></div>'
      + '<div class="db"><div class="dlbl">📊 Suitability Breakdown</div>' + probBars + '</div>'
      + '<div class="db w"><div class="dlbl">🌱 ML Top-5 Crop Recommendations</div>'
      + '<div style="display:flex;flex-direction:column;gap:8px;margin-top:6px">' + cropBars + '</div>'
      + '<div style="margin-top:9px;font-size:.73rem;color:var(--tl);font-style:italic">% = share of decision trees that voted for this crop (based on N, P, K, Temp, Humidity, pH, Rainfall)</div></div>'
      + '<div class="db w"><div class="dlbl">💡 Why These Crops — Model Reasoning</div>'
      + '<div style="font-size:.84rem;color:var(--tm);line-height:1.9">' + reasoning + '</div></div>'
      + '</div>';
  }

  // ── Market tab ────────────────────────────────────────────────────────────
  function renderMarket(mktRows, sd, farm, mktgt) {
    var fm  = {small:1, medium:3, large:15, xlarge:60}[farm];
    var tgtL = {local:'Local Mandi', state:'State APMC', national:'e-NAM National', export:'Export Market'}[mktgt];

    function trendCss(t) { return t==='rising'?'pu':t==='falling'?'pd':'pn'; }
    function trendTxt(t) { return t==='rising'?'↑ Rising':t==='falling'?'↓ Falling':'→ Stable'; }

    var rows = mktRows.map(function(row) {
      var crop = row.crop, tr = row.tr, tc = tr.best, conf = tr.conf;
      var sp   = sd.mp.find(function(p) { return p.c.toLowerCase().includes(crop.toLowerCase()); });
      var pq   = sp ? sp.p : null;
      var pkg  = pq ? '₹'+(pq/100).toFixed(2)           : '—';
      var p50  = pq ? '₹'+Math.round(pq/2).toLocaleString('en-IN') : '—';
      var pqt  = pq ? '₹'+pq.toLocaleString('en-IN')     : '—';
      var pt   = pq ? '₹'+(pq*10).toLocaleString('en-IN') : '—';
      var rev  = pq ? '≈ ₹'+(pq*fm*0.4).toLocaleString('en-IN',{maximumFractionDigits:0}) : '—';
      var barCol = tc==='rising'?'#22c55e':tc==='falling'?'#ef4444':'#f59e0b';
      return '<tr>'
        +'<td><strong>'+crop+'</strong></td>'
        +'<td><span class="'+trendCss(tc)+'">'+trendTxt(tc)+'</span></td>'
        +'<td><div style="display:flex;align-items:center;gap:5px">'
        +'<div style="width:'+conf+'%;height:6px;border-radius:3px;background:'+barCol+';max-width:60px"></div>'
        +'<span style="font-size:.72rem;color:var(--tl)">'+conf+'%</span></div></td>'
        +'<td style="font-weight:700;color:#1d4ed8">'+pkg+'</td>'
        +'<td style="font-weight:700;color:#166534">'+p50+'</td>'
        +'<td style="font-weight:700;color:#92400e">'+pqt+'</td>'
        +'<td style="font-weight:700;color:#7c3aed">'+pt+'</td>'
        +'<td style="font-weight:700;color:var(--good)">'+rev+'</td>'
        +'</tr>';
    }).join('');

    document.getElementById('pmk').innerHTML =
      '<div style="margin-bottom:11px;font-size:.84rem;color:var(--tl)">'
      +'🤖 Trend predicted by ML &nbsp;·&nbsp; 🎯 Target: <strong>'+tgtL+'</strong> &nbsp;·&nbsp; 🚜 Farm: <strong>'+farm+'</strong></div>'
      +'<div style="margin-bottom:10px;font-size:.77rem;background:rgba(30,92,40,.07);padding:8px 12px;border-radius:8px;color:var(--tm)">'
      +'📏 <strong>Scale:</strong> 1 Quintal = 100 kg &nbsp;|&nbsp; 1 Bag (standard) = 50 kg &nbsp;|&nbsp; 1 Tonne = 10 Quintals = 1,000 kg</div>'
      +'<table class="mkt-t"><thead><tr>'
      +'<th>ML Crop</th><th>ML Trend</th><th>Confidence</th>'
      +'<th>₹ per kg</th><th>₹ per 50 kg bag</th>'
      +'<th>₹ per Quintal<br><span style="font-weight:400;font-size:.65rem">(100 kg)</span></th>'
      +'<th>₹ per Tonne<br><span style="font-weight:400;font-size:.65rem">(1000 kg)</span></th>'
      +'<th>Est. Revenue</th>'
      +'</tr></thead><tbody>'+rows+'</tbody></table>'
      +'<div class="mnote">⚠️ ML trend is a prediction. Prices are indicative from eNAM/AGMARKNET 2024–25. Always verify at your local APMC before selling.</div>';
  }

  // ── Climate tab ───────────────────────────────────────────────────────────
  function renderClimate(sd, mo, stName) {
    var rm  = sd.rm;
    var mx  = Math.max.apply(null, rm);
    var MO  = RR.MONTHS;
    var rsm = rm.map(function(v,i){return{m:MO[i],v:v};}).filter(function(x){return x.v>50;}).map(function(x){return x.m;});
    var drm = rm.map(function(v,i){return{m:MO[i],v:v};}).filter(function(x){return x.v<15;}).map(function(x){return x.m;});

    var bars = rm.map(function(v, i) {
      var h = Math.max(4, Math.round((v / mx) * 68));
      return '<div class="rbw">'
        +'<div class="rbo"><div class="rbf" style="height:'+h+'px"></div></div>'
        +'<div class="rml">'+MO[i]+'</div>'
        +'<div class="rmm">'+v+'</div>'
        +'</div>';
    }).join('');

    document.getElementById('pcl').innerHTML =
      '<div class="dg">'
      +'<div class="db w"><div class="dlbl">🌧️ Monthly Rainfall (mm) – '+stName+'</div>'
      +'<div class="rmw">'+bars+'</div>'
      +'<div style="margin-top:10px;padding:10px 13px;background:rgba(3,105,161,.08);border-radius:10px;border-left:3px solid #0369a1">'
      +'<div style="font-size:.73rem;font-weight:700;color:#0369a1;margin-bottom:5px;text-transform:uppercase;letter-spacing:.5px">📅 Reading the chart</div>'
      +'<div style="font-size:.79rem;color:var(--tm);line-height:1.7">'
      +'Each bar = one month (Jan → Dec, left to right) · Bar height = rainfall amount · Number below = millimetres (mm) of rain that month<br>'
      +'<span style="color:#0369a1;font-weight:600">🌊 Rainy months</span> (bars &gt;50mm): <strong>'+(rsm.length?rsm.join(', '):'None significant')+'</strong> — best window for Kharif sowing<br>'
      +'<span style="color:#b45309;font-weight:600">🏜️ Dry months</span> (bars &lt;15mm): <strong>'+(drm.length?drm.join(', '):'None')+'</strong> — arrange irrigation in these months'
      +'</div></div></div>'
      +'<div class="db"><div class="dlbl">🌊 Rainy Season</div><div class="dval">'+(rsm.length?rsm.join(', '):'Minimal Monsoon')+'</div>'
      +'<div style="font-size:.79rem;margin-top:4px;color:var(--tl)">Peak: '+MO[rm.indexOf(mx)]+' ('+mx+'mm)</div></div>'
      +'<div class="db"><div class="dlbl">🏜️ Dry Months</div><div class="dval">'+(drm.length?drm.join(', '):'None severe')+'</div>'
      +'<div style="font-size:.79rem;margin-top:4px;color:var(--tl)">Irrigation essential</div></div>'
      +'<div class="db"><div class="dlbl">💦 Avg Humidity</div><div class="dval">'+sd.hm+'%</div>'
      +'<div class="mobg"><div class="mof" style="width:'+sd.hm+'%;background:#0369a1"></div></div></div>'
      +'<div class="db"><div class="dlbl">🌡️ Annual Rainfall</div><div class="dval">'+sd.rf+'</div>'
      +'<div style="font-size:.79rem;margin-top:4px;color:var(--tl)">Avg ~'+sd.ar+'mm/year</div></div>'
      +'<div class="db w"><div class="dlbl">💧 Soil Moisture Analysis</div>'
      +'<div class="mog">'
      +'<div class="moi"><div style="font-size:.7rem;font-weight:600;text-transform:uppercase;letter-spacing:.4px;color:var(--tl)">Your Input Moisture</div>'
      +'<div style="font-size:1.05rem;font-weight:700;color:'+mo.color+'">'+mo.label+'</div>'
      +'<div class="mobg"><div class="mof" style="width:'+mo.pct+'%;background:'+mo.color+'"></div></div>'
      +'<div style="font-size:.79rem;margin-top:3px;color:var(--tl)">'+mo.pct+'% volumetric water content</div></div>'
      +'<div class="moi"><div style="font-size:.7rem;font-weight:600;text-transform:uppercase;letter-spacing:.4px;color:var(--tl)">State Typical Moisture</div>'
      +'<div style="font-size:1.05rem;font-weight:700;color:var(--blue)">'+sd.sm+'</div>'
      +'<div style="font-size:.79rem;margin-top:8px;color:var(--tl)">'+mo.note+'</div></div></div>'
      +'<div style="margin-top:10px;font-size:.84rem;color:var(--tm)">💡 Best crops for <strong>'+mo.label+'</strong> moisture: <span style="color:var(--gm);font-weight:600">'+mo.crops.join(', ')+'</span></div>'
      +'</div></div>';
  }

  // ── Tips tab ──────────────────────────────────────────────────────────────
  function renderTips(sd, soil, season, stName) {
    var MO  = RR.MONTHS;
    var rm  = sd.rm;
    var sow = season==='kharif'?'June–July':season==='rabi'?'October–November':'March–April';
    var pkR = MO[rm.indexOf(Math.max.apply(null, rm))];
    var soilTip = (function() {
      var tips = {
        black:    '• Deep ploughing (30–40cm)<br>• Apply lime if pH &lt; 6.5<br>• Avoid over-irrigation',
        alluvial: '• Minimal tillage recommended<br>• Add organic manure annually<br>• Test pH every season',
        red:      '• Add compost to improve fertility<br>• Mulching reduces moisture loss<br>• Lime to correct acidity',
        laterite: '• Heavy organic matter addition<br>• Drip irrigation is essential<br>• pH correction required',
        arid:     '• Wind-break plantations help<br>• Drip irrigation only<br>• Cover crops prevent erosion',
        sandy:    '• Add organic matter regularly<br>• Frequent light irrigation<br>• Mulching is mandatory'
      };
      return tips[soil] || '• Consult local soil testing lab<br>• Add organic manure<br>• Ensure proper field drainage';
    })();

    document.getElementById('ptp').innerHTML =
      '<div class="dg">'
      +'<div class="db w"><div class="dlbl">🗓️ Sowing Calendar – '+stName+'</div>'
      +'<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:8px">'
      +'<div style="background:rgba(30,92,40,.08);border-radius:10px;padding:10px 12px"><div style="font-weight:700;color:var(--gm)">🌧️ Kharif</div><div style="font-size:.82rem;margin-top:4px">Sow: June–July<br>Harvest: Oct–Nov<br>Crops: Rice, Cotton, Maize, Soybean</div></div>'
      +'<div style="background:rgba(29,78,216,.07);border-radius:10px;padding:10px 12px"><div style="font-weight:700;color:#1d4ed8">❄️ Rabi</div><div style="font-size:.82rem;margin-top:4px">Sow: Oct–Nov<br>Harvest: Mar–Apr<br>Crops: Wheat, Mustard, Gram, Peas</div></div>'
      +'<div style="background:rgba(212,135,10,.08);border-radius:10px;padding:10px 12px"><div style="font-weight:700;color:var(--am)">☀️ Zaid</div><div style="font-size:.82rem;margin-top:4px">Sow: Mar–Apr<br>Harvest: Jun<br>Crops: Cucumber, Watermelon, Muskmelon</div></div>'
      +'</div></div>'
      +'<div class="db"><div class="dlbl">🌱 Your Season</div><div class="dval">Sow in '+sow+'</div><div style="font-size:.8rem;margin-top:4px;color:var(--tl)">Peak rain: '+pkR+'</div></div>'
      +'<div class="db"><div class="dlbl">🌿 Soil Preparation</div><div style="font-size:.82rem;line-height:1.7;margin-top:4px">'+soilTip+'</div></div>'
      +'<div class="db"><div class="dlbl">💊 Govt. Schemes</div><div style="font-size:.81rem;line-height:1.9;margin-top:4px">📌 PM-KISAN (₹6000/year)<br>📌 Pradhan Mantri Fasal Bima<br>📌 Kisan Credit Card (KCC)<br>📌 Soil Health Card Scheme<br>📌 eNAM – Online Market Portal<br>📌 RKVY – Agri Infrastructure</div></div>'
      +'<div class="db w"><div class="dlbl">🏪 Market Access – '+stName+'</div>'
      +'<div style="font-size:.83rem;line-height:1.9;margin-top:6px">'
      +'🔹 Find nearest APMC Mandi → <strong>agmarknet.nic.in</strong><br>'
      +'🔹 Register for national prices → <strong>enam.gov.in</strong><br>'
      +'🔹 Live mandi rates → <strong>Agri Market app</strong><br>'
      +'🔹 Price alerts via <strong>Farmer Connect (WhatsApp)</strong>'
      +'</div></div></div>';
  }

  // ── Init ─────────────────────────────────────────────────────────────────
  document.addEventListener('DOMContentLoaded', initSlider);

})(window);
