const LT = window.__LT;
(function(){
"use strict";
const L = LT;
const nf = new Intl.NumberFormat('da-DK');
const d1 = v => v==null ? '–' : v.toLocaleString('da-DK',{minimumFractionDigits:1,maximumFractionDigits:1});
const pc = v => Math.round(v*100)+' %';
const el = (t,c,x) => { const e = document.createElement(t); if(c) e.className=c; if(x!=null) e.textContent=x; return e; };
const PH = ['#0f4a96','#338ced','#9dc8f7'];
const PHN = ['Label i Vejle → første scan i Norge','Bring i Norge → klar/levering','Klar → kunden henter'];
const PHS = ['NTG og transport til Norge','Brings sortering og udkørsel','Kunden henter pakken'];
const LDC = {'Østlandet':'#257de0','Sørlandet':'#f47230','Vestlandet':'#00b894','Trøndelag':'#f2a600','Nord-Norge':'#ee7fac'};
const LD = Object.keys(LDC);
const tip = document.getElementById('tip');
function showTip(e, nodes){ tip.replaceChildren(...nodes); tip.style.display='block'; tip.style.left=Math.min(innerWidth-tip.offsetWidth-12, e.clientX+14)+'px'; tip.style.top=Math.max(8, e.clientY-tip.offsetHeight-12)+'px'; }
function hideTip(){ tip.style.display='none'; }
const tn = (v,l,s) => { const a=[el('b',null,v), el('div',null,l)]; if(s){ const x=el('div',null,s); x.style.color='#b9cbc6'; a.push(x);} return a; };
const A = L.all;
const days = v => d1(v)+' døgn';

// intro
const MON=['januar','februar','marts','april','maj','juni','juli','august','september','oktober','november','december'];
const dfm = iso => { const [y,m,d]=iso.split('-').map(Number); return {d, m:MON[m-1]}; };
const rng = (f,t) => { const a=dfm(f), b=dfm(t); return a.m===b.m ? a.d+'.–'+b.d+'. '+b.m : a.d+'. '+a.m+'–'+b.d+'. '+b.m; };
const ip = document.getElementById('lt-intro');
const cutPrev = (()=>{ const x=new Date(Date.parse(L.cohort.cut+'T12:00:00Z')-86400000); return x.getUTCDate()+'. '+MON[x.getUTCMonth()]; })();
ip.append(document.createTextNode('Analysen bygger på '), el('b',null, nf.format(L.cohort.n)+' kolli med label '+rng(L.cohort.from, L.cohort.to)), document.createTextNode(' ('+pc(A.nd/A.n)+' er hos kunden nu). Kolli sendt efter '+cutPrev+' er holdt ude her, fordi mange af dem ikke er nået frem endnu. De står med i grafen pr. afsendelsesdag nederst. Alle tider er kalenderdøgn inklusive weekend.'));

// KPIs
const K = [
  {lab:'Label → kunden har pakken', v:A.meanTot, foot:'Median '+d1(A.medTot)+' · 9 ud af 10 inden for '+d1(A.p90Tot)+' døgn', c:'#0b7d45'},
  {lab:'Label → klar til afhentning', v:A.meanArr, foot:'Median '+d1(A.medArr)+' døgn', c:'#52b788'},
  {lab:'Label → første scan i Norge', v:A.meanLh, foot:'Median '+d1(A.medLh)+' · samme i hele landet', c:PH[0]},
  {lab:'Hos kunden inden for 7 døgn', pct:A.in7, foot:'Inden for 5 døgn: '+pc(A.in5), c:'#257de0'},
];
const kp = document.getElementById('lt-kpis');
K.forEach(k=>{ const b = el('div','kpi'); b.style.cursor='default'; const l = el('div','lab'); const d = el('span','dot'); d.style.background=k.c; l.append(d, document.createTextNode(k.lab)); const v = el('div','val', k.pct!=null ? pc(k.pct) : d1(k.v)); if (k.pct==null) v.appendChild(el('span','pct','døgn i snit')); b.append(l, v, el('div','foot',k.foot)); kp.appendChild(b); });

// insights
(function(){
  const box = document.getElementById('lt-ins'); box.appendChild(el('h3',null,'Det vigtigste'));
  const ol = el('ol');
  const add = (bold, rest) => { const li = el('li'); li.append(el('b',null,bold), document.createTextNode(' '+rest)); ol.appendChild(li); };
  const lds = LD.map(k=>[k, L.landsdel[k]]).filter(x=>x[1] && x[1].n>=30);
  const lhs = lds.map(x=>x[1].ph[0]);
  const share = A.ph[0]/A.ph.reduce((a,b)=>a+b,0);
  const lo=Math.min(...lhs), hi=Math.max(...lhs);
  add((share>=0.45?'Omkring halvdelen':Math.round(share*100)+' %')+' af tiden går, før Bring har pakken.', 'Fra label i Vejle til første scan i Norge går der i snit '+days(A.ph[0])+'. '+(hi-lo<=0.5?'Det er næsten ens i hele landet ('+d1(lo)+'–'+d1(hi)+' døgn), så den del afhænger ikke af, hvor kunden bor.':'Det svinger fra '+d1(lo)+' til '+d1(hi)+' døgn mellem landsdelene.'));
  const fy = Object.entries(L.fylke).filter(x=>x[1].n>=30).sort((a,b)=>a[1].meanTot-b[1].meanTot);
  const f0 = fy[0], f1 = fy[fy.length-1];
  const dl = lds.slice().sort((a,b)=>a[1].ph[1]-b[1].ph[1]);
  add('Forskellen i Norge opstår hos Bring.', 'Brings egen del tager '+days(dl[0][1].ph[1])+' i '+dl[0][0]+', men '+days(dl[dl.length-1][1].ph[1])+' i '+dl[dl.length-1][0]+'. Hurtigst i alt er '+f0[0]+' med '+days(f0[1].meanTot)+', langsomst er '+f1[0]+' med '+days(f1[1].meanTot)+'. Det er '+d1(f1[1].meanTot-f0[1].meanTot)+' døgn til forskel.');
  const DN=['mandag','tirsdag','onsdag','torsdag','fredag']; const DF={man:'mandagen',tir:'tirsdagen',ons:'onsdagen',tor:'torsdagen',fre:'fredagen','lør':'lørdagen','søn':'søndagen'};
  const wd = L.heat.wd.map((w,i)=>({...w,i})).filter(w=>w.n>=100 && w.meanTot!=null).sort((a,b)=>a.meanTot-b.meanTot);
  if (wd.length>=2){ const w0=wd[0], w1=wd[wd.length-1]; const tf=L.heat.typFirst[w1.i];
    add('Ugedagen betyder noget.', 'Kolli printet om '+DN[w1.i]+'en er i snit '+days(w1.meanTot)+' om at nå kunden, mod '+days(w0.meanTot)+' for '+DN[w0.i]+'ens.'+(tf&&tf[0]?' '+DN[w1.i][0].toUpperCase()+DN[w1.i].slice(1)+'ens kolli bliver typisk først scannet om '+(DF[tf[0][0]]||tf[0][0])+'.':'')); }
  const H = L.heat.v; let worst=null;
  H.forEach((row,di)=>row.forEach((c,bi)=>{ if(c[0]!=null && c[1]>=30 && (!worst || c[0]>worst.v)) worst={v:c[0],di,bi}; }));
  if (worst){ const row=H[worst.di]; let best=null; row.forEach((c,bi)=>{ if(c[0]!=null && c[1]>=30 && (!best || c[0]<best.v)) best={v:c[0],bi}; });
    if (best && worst.v-best.v>=0.8) add('Sene labels misser bilen.', 'Kolli printet om '+DN[worst.di]+'en '+L.heat.blocks[worst.bi]+' venter '+days(worst.v)+' på første scan, mod '+days(best.v)+' for dem printet '+L.heat.blocks[best.bi]+' samme dag.'); }
  const T = Object.entries(L.typ).filter(x=>x[1].n>=50).sort((a,b)=>a[1].meanTot-b[1].meanTot);
  if (T.length>=2) add(T[0][0]+' er hurtigst.', 'Kolli til '+T[0][0].toLowerCase()+' er i snit '+days(T[0][1].meanTot)+' om at nå kunden, mod '+T.slice(1).map(x=>days(x[1].meanTot)+' for '+x[0].toLowerCase()).join(' og ')+'.');
  const nn = L.landsdel['Nord-Norge'];
  add(A.in7>=0.8?'De fleste har pakken inden for en uge.':A.in7>=0.55?pc(A.in7)+' har pakken inden for en uge.':'Kun '+pc(A.in7)+' har pakken inden for en uge.', pc(A.in7)+' har pakken inden for 7 døgn, og '+pc(A.in5)+' inden for 5 døgn.'+(nn&&nn.n>=30?' I Nord-Norge er det '+pc(nn.in7)+' inden for 7 døgn.':''));
  box.appendChild(ol);
})();

// phase bar
(function(){
  const bar = document.getElementById('lt-phbar'); const leg = document.getElementById('lt-phleg');
  const tot = A.ph.reduce((a,b)=>a+b,0);
  A.ph.forEach((v,i)=>{ const d = el('div'); d.style.flex = v+' 1 0'; d.style.background = PH[i]; if(i===2) d.style.color='#0b2a4f'; d.textContent = days(v)+' · '+Math.round(v/tot*100)+' %'; d.addEventListener('pointermove', e=>showTip(e, tn(days(v), PHN[i], PHS[i]))); d.addEventListener('pointerleave', hideTip); bar.appendChild(d);
    const it = el('div','it'); const k = el('div','k'); const s = el('span','dot'); s.style.background = PH[i]; k.append(s, document.createTextNode(PHN[i])); const vv = el('div','v', d1(v)); vv.appendChild(el('small',null,'døgn i snit · median '+d1([A.medLh,A.medDom,A.medPick][i]))); it.append(k, vv, el('div','d', PHS[i])); leg.appendChild(it); });
})();

// phase rows component
function phaseRows(box, rows, maxTot){
  box.replaceChildren();
  const hd = el('div','rg hd'); hd.append(el('div'), el('div')); const st = el('div','st'); ['Gns. i alt','Median','≤ 7 døgn'].forEach(t=>st.appendChild(el('span',null,t))); hd.appendChild(st); box.appendChild(hd);
  rows.forEach(r=>{
    const row = el('div','rg'); const nm = el('div','nm', r.name); nm.appendChild(el('small',null, nf.format(r.b.n)+' kolli'+(r.sub?' · '+r.sub:'')));
    const bars = el('div','bars'); const sum = r.b.ph.reduce((a,b)=>a+b,0);
    r.b.ph.forEach((v,i)=>{ const d = el('div'); d.style.width = (v/maxTot*100)+'%'; d.style.flex='none'; d.style.background = PH[i]; if(i===2) d.style.color='#0b2a4f'; if (v/maxTot > .09) d.textContent = d1(v); d.addEventListener('pointermove', e=>showTip(e, tn(days(v), PHN[i], r.name))); d.addEventListener('pointerleave', hideTip); bars.appendChild(d); });
    const s = el('div','st'); [days(r.b.meanTot), days(r.b.medTot), pc(r.b.in7)].forEach(t=>{ const x = el('div'); x.appendChild(el('b',null,t.replace(' døgn',''))); s.appendChild(x); });
    row.append(nm, bars, s); box.appendChild(row);
  });
}
(function(){
  const lg = document.getElementById('lt-rgleg'); PHN.forEach((n,i)=>{ const s = el('span'); const d = el('span','dot'); d.style.background = PH[i]; s.append(d, document.createTextNode(n)); lg.appendChild(s); });
  const box = document.getElementById('lt-regions'); const sel = document.getElementById('lt-rgsel');
  const all = Object.values(L.fylke).map(b=>b.ph.reduce((a,c)=>a+c,0)); const maxTot = Math.max(...all)*1.02;
  const views = {'Landsdel': ()=>LD.map(k=>({name:k, b:L.landsdel[k]})), 'Fylke': ()=>Object.entries(L.fylke).map(([k,b])=>({name:k, b, sub:b.ld}))};
  const show = k => { sel.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed', b.dataset.k===k)); phaseRows(box, views[k]().sort((a,b)=>a.b.meanTot-b.b.meanTot), maxTot); };
  Object.keys(views).forEach(k=>{ const b = el('button',null,k); b.dataset.k=k; b.addEventListener('click', ()=>show(k)); sel.appendChild(b); });
  show('Fylke');
})();

// KM curves
(function(){
  const box = document.getElementById('lt-km'), sel = document.getElementById('lt-kmsel'), lg = document.getElementById('lt-kmleg');
  LD.forEach(k=>{ const s = el('span'); const d = el('span','dot'); d.style.background = LDC[k]; d.style.height='4px'; d.style.width='16px'; d.style.borderRadius='2px'; s.append(d, document.createTextNode(k)); lg.appendChild(s); });
  const G = L.km.grid; const NS = 'http://www.w3.org/2000/svg';
  function draw(key){
    sel.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed', b.dataset.k===key));
    box.replaceChildren();
    const W = 1200, H = 400, l = 46, r = 14, t = 14, b = 34, pw = W-l-r, ph = H-t-b;
    const svg = document.createElementNS(NS,'svg'); svg.setAttribute('viewBox',`0 0 ${W} ${H}`); svg.style.width='100%'; svg.style.height='auto'; svg.style.display='block';
    const mk = (tag,a,txt)=>{ const e=document.createElementNS(NS,tag); for(const k in a) e.setAttribute(k,a[k]); if(txt!=null) e.textContent=txt; svg.appendChild(e); return e; };
    const xmax = 14; const X = d => l + d/xmax*pw, Y = v => t + ph - v*ph;
    for (let v=0; v<=1.0001; v+=0.25){ mk('line',{x1:l,x2:W-r,y1:Y(v),y2:Y(v),stroke:v===0?'#c9c2b2':'#eeeae0'}); mk('text',{x:l-8,y:Y(v)+4,'text-anchor':'end','font-size':11,fill:'#8a9692'}, Math.round(v*100)+' %'); }
    for (let d=0; d<=xmax; d+=1){ if (d%2===0) mk('text',{x:X(d),y:H-b+18,'text-anchor':'middle','font-size':11,fill:'#5d6b67'}, d); }
    mk('text',{x:W-r,y:H-2,'text-anchor':'end','font-size':11,fill:'#8a9692'},'Døgn efter label');
    [5,7].forEach(d=>{ mk('line',{x1:X(d),x2:X(d),y1:t,y2:t+ph,stroke:'#c9c2b2','stroke-dasharray':'3 3'}); mk('text',{x:X(d)+4,y:t+12,'font-size':11,fill:'#8a9692'}, d+' døgn'); });
    const data = L.km[key];
    LD.forEach(k=>{ const pts = data[k].map((v,i)=>[X(G[i]), Y(v)]); let dd = ''; pts.forEach((p,i)=>{ if(i===0) dd += `M${p[0]},${p[1]}`; else dd += ` H${p[0]} V${p[1]}`; }); mk('path',{d:dd, fill:'none', stroke:LDC[k], 'stroke-width':2.2, 'stroke-linejoin':'round'}); });
    const cross = mk('line',{x1:0,x2:0,y1:t,y2:t+ph,stroke:'#10302b','stroke-width':1,opacity:0});
    const dots = LD.map(k=>mk('circle',{r:4.5,fill:LDC[k],stroke:'#fff','stroke-width':2,opacity:0}));
    const hit = mk('rect',{x:l,y:t,width:pw,height:ph,fill:'transparent'});
    hit.addEventListener('pointermove', e=>{ const rect = svg.getBoundingClientRect(); const sx = (e.clientX-rect.left)/rect.width*W; let d = Math.max(0, Math.min(xmax, (sx-l)/pw*xmax)); const i = Math.round(d/0.25); d = G[i];
      cross.setAttribute('x1',X(d)); cross.setAttribute('x2',X(d)); cross.setAttribute('opacity',.35);
      LD.forEach((k,j)=>{ dots[j].setAttribute('cx',X(d)); dots[j].setAttribute('cy',Y(data[k][i])); dots[j].setAttribute('opacity',1); });
      const nodes = [el('b',null, 'Efter '+d1(d)+' døgn')]; LD.slice().sort((a,b)=>data[b][i]-data[a][i]).forEach(k=>{ const r = el('div'); const s = el('span','k'); s.style.background = LDC[k]; r.append(s, document.createTextNode(k+': '+pc(data[k][i]))); nodes.push(r); });
      showTip(e, nodes); });
    hit.addEventListener('pointerleave', ()=>{ hideTip(); cross.setAttribute('opacity',0); dots.forEach(x=>x.setAttribute('opacity',0)); });
    box.appendChild(svg);
  }
  [['deliv','Kunden har pakken'],['arr','Klar til afhentning']].forEach(([k,lbl])=>{ const b = el('button',null,lbl); b.dataset.k = k; b.addEventListener('click', ()=>draw(k)); sel.appendChild(b); });
  draw('deliv');
})();

// histogram
(function(){
  const box = document.getElementById('lt-hist'); const NS='http://www.w3.org/2000/svg';
  const bins = L.hist.bins; const W = 520, H = 250, l = 40, r = 10, t = 24, b = 32, pw = W-l-r, ph = H-t-b;
  const svg = document.createElementNS(NS,'svg'); svg.setAttribute('viewBox',`0 0 ${W} ${H}`); svg.style.width='100%'; svg.style.height='auto';
  const mk = (tag,a,txt)=>{ const e=document.createElementNS(NS,tag); for(const k in a) e.setAttribute(k,a[k]); if(txt!=null) e.textContent=txt; svg.appendChild(e); return e; };
  const max = Math.ceil(Math.max(...bins)/500)*500; const Y = v => t+ph-v/max*ph; const bw = pw/bins.length;
  for (let v=0; v<=max; v+=500){ mk('line',{x1:l,x2:W-r,y1:Y(v),y2:Y(v),stroke:v===0?'#c9c2b2':'#eeeae0'}); mk('text',{x:l-6,y:Y(v)+4,'text-anchor':'end','font-size':10,fill:'#8a9692'}, nf.format(v)); }
  bins.forEach((v,i)=>{ const x = l+i*bw; const rr = mk('rect',{x:x+1,y:Y(v),width:Math.max(1,bw-2),height:Math.max(0,t+ph-Y(v)),rx:2,fill:'#257de0'}); const lab = i===bins.length-1 ? '14+ døgn' : i+'–'+(i+1)+' døgn';
    const hit = mk('rect',{x:x,y:t,width:bw,height:ph,fill:'transparent'}); hit.addEventListener('pointermove', e=>showTip(e, tn(nf.format(v)+' kolli', lab))); hit.addEventListener('pointerleave', hideTip);
    if (i%2===0) mk('text',{x:x,y:H-b+16,'text-anchor':'middle','font-size':10,fill:'#5d6b67'}, i); });
  const X = d => l + d*bw;
  [['Median',L.hist.median,-1],['Gennemsnit',L.hist.mean,1]].forEach(([n,v,dir])=>{ mk('line',{x1:X(v),x2:X(v),y1:t-6,y2:t+ph,stroke:'#10302b','stroke-width':1.2,'stroke-dasharray':'4 3'}); mk('text',{x:X(v)+dir*4,y:t-10,'text-anchor':dir<0?'end':'start','font-size':10.5,fill:'#10302b','font-weight':600}, n+' '+d1(v)); });
  mk('text',{x:W-r,y:H-2,'text-anchor':'end','font-size':10,fill:'#8a9692'},'Døgn fra label til kunden har pakken');
  box.appendChild(svg);
  if (L.hist.notdeliv){ const p = el('p','hint', nf.format(L.hist.notdeliv)+' kolli fra perioden er endnu ikke hentet eller leveret og indgår ikke i fordelingen.'); p.style.margin='8px 0 0'; box.appendChild(p); }
})();

// delivery type
(function(){
  const box = document.getElementById('lt-typ'); const T = L.typ;
  const rows = Object.entries(T).map(([k,b])=>({name:k, b})).sort((a,b)=>a.b.meanTot-b.b.meanTot);
  const maxTot = Math.max(...rows.map(r=>r.b.ph.reduce((a,c)=>a+c,0)))*1.02;
  phaseRows(box, rows, maxTot);
  box.querySelectorAll('.rg').forEach(r=>{ r.style.gridTemplateColumns='110px 1fr 200px'; });
  const p = el('p','hint','Hjemlevering har næsten ingen afhentningstid, men Brings del tager længere tid.'); p.style.margin='10px 6px 0'; box.appendChild(p);
})();

// heatmap
(function(){
  const box = document.getElementById('lt-heat'); const Hh = L.heat; const vals = Hh.v.flat().filter(x=>x[0]!=null && x[1]>=20).map(x=>x[0]);
  const lo = Math.min(...vals), hi = Math.max(...vals);
  const ramp = ['#cce3fd','#9dc8f7','#6aabf1','#338ced','#2370cd','#1757ac','#0e3d7e'];
  const col = v => ramp[Math.min(ramp.length-1, Math.max(0, Math.round((v-lo)/(hi-lo)*(ramp.length-1))))];
  const tbl = el('table','heat'); const thr = el('tr'); thr.appendChild(el('th','r','Label printet')); Hh.blocks.forEach(b=>thr.appendChild(el('th',null,b))); thr.appendChild(el('th','r','Typisk første scan')); thr.appendChild(el('th','r','Gns. til kunden')); tbl.appendChild(thr);
  const full = ['Mandag','Tirsdag','Onsdag','Torsdag','Fredag'];
  Hh.days.forEach((d,i)=>{ const tr = el('tr'); const th = el('th','r', full[i]); th.style.fontWeight='600'; th.style.color='var(--ink)'; tr.appendChild(th);
    Hh.v[i].forEach((c,j)=>{ const td = el('td'); if (c[0]==null || c[1]<20){ td.textContent='–'; td.style.background='#f5f2ea'; td.style.color='#8a9692'; } else { td.textContent = d1(c[0]); td.style.background = col(c[0]); td.style.color = (c[0]-lo)/(hi-lo) > .45 ? '#fff' : '#0b2a4f'; td.addEventListener('pointermove', e=>showTip(e, tn(d1(c[0])+' døgn (median)', full[i]+' kl. '+Hh.blocks[j], nf.format(c[1])+' kolli'))); td.addEventListener('pointerleave', hideTip); } tr.appendChild(td); });
    const s1 = el('td','side'); s1.append(el('b',null, Hh.typFirst[i][0][0]), document.createTextNode(' ('+Hh.typFirst[i][0][1]+' %)'+(Hh.typFirst[i][1] ? ', '+Hh.typFirst[i][1][0]+' ('+Hh.typFirst[i][1][1]+' %)' : ''))); tr.appendChild(s1);
    const s2 = el('td','side'); s2.appendChild(el('b',null, days(Hh.wd[i].meanTot))); tr.appendChild(s2);
    tbl.appendChild(tr); });
  box.appendChild(tbl);
})();

// cities
(function(){
  const tbl = document.getElementById('lt-cities'); const qi = document.getElementById('lt-cq'); const cnt = document.getElementById('lt-ccount');
  const cols = [['By',0,'s'],['Fylke',1,'s'],['Kolli',2,'n'],['Gns. til kunden',3,'d'],['Median til kunden',4,'d'],['Median til klar',5,'d'],['Bring i Norge (median)',6,'d'],['Kunden henter (median)',7,'d'],['≤ 7 døgn',8,'p']];
  let sort = {i:3, dir:1}; const max = Math.max(...L.cities.map(c=>c[3]||0));
  function render(){
    const q = qi.value.trim().toLowerCase();
    let rows = L.cities.filter(c=>!q || (c[0]+' '+c[1]).toLowerCase().includes(q));
    rows = rows.slice().sort((a,b)=>{ const x=a[sort.i], y=b[sort.i]; return (typeof x==='string' ? x.localeCompare(y,'da') : (x??99)-(y??99))*sort.dir; });
    tbl.replaceChildren(); const tr = el('tr'); cols.forEach(([n,i])=>{ const th = el('th',null, n+(sort.i===i?(sort.dir>0?' ↑':' ↓'):'')); th.addEventListener('click', ()=>{ if(sort.i===i) sort.dir*=-1; else { sort.i=i; sort.dir=1; } render(); }); tr.appendChild(th); }); tbl.appendChild(tr);
    rows.forEach(c=>{ const r = el('tr'); cols.forEach(([n,i,t])=>{ const td = el('td'); const v = c[i]; if (t==='s') td.textContent = v; else if (t==='n') td.textContent = nf.format(v); else if (t==='p') td.textContent = pc(v); else td.textContent = d1(v); if (i===3){ const b = el('span','bar'); b.style.width = (v/max*60)+'px'; td.appendChild(b); } r.appendChild(td); }); tbl.appendChild(r); });
    cnt.textContent = nf.format(rows.length)+' byer';
  }
  qi.addEventListener('input', render); render();
})();

// trend
(function(){
  const box = document.getElementById('lt-trend'); const lg = document.getElementById('lt-trleg'); const NS='http://www.w3.org/2000/svg';
  const SER = [['first','Til første scan',PH[0]],['arr','Til klar til afhentning',PH[1]],['deliv','Til kunden har pakken',PH[2]]];
  SER.forEach(([k,n,c])=>{ const s = el('span'); const d = el('span','dot'); d.style.background = c; s.append(d, document.createTextNode(n)); lg.appendChild(s); });
  const T = L.trend; const W = 1200, H = 330, l = 40, r = 10, t = 20, b = 54, pw = W-l-r, ph = H-t-b;
  const svg = document.createElementNS(NS,'svg'); svg.setAttribute('viewBox',`0 0 ${W} ${H}`); svg.style.width='100%'; svg.style.height='auto';
  const mk = (tag,a,txt)=>{ const e=document.createElementNS(NS,tag); for(const k in a) e.setAttribute(k,a[k]); if(txt!=null) e.textContent=txt; svg.appendChild(e); return e; };
  const max = 9; const Y = v => t+ph-v/max*ph;
  for (let v=0; v<=max; v+=3){ mk('line',{x1:l,x2:W-r,y1:Y(v),y2:Y(v),stroke:v===0?'#c9c2b2':'#eeeae0'}); mk('text',{x:l-6,y:Y(v)+4,'text-anchor':'end','font-size':10,fill:'#8a9692'}, v+' d'); }
  const band = pw/T.length, bw = Math.min(18, band/4);
  const WD = ['søn','man','tir','ons','tor','fre','lør'];
  T.forEach((d,i)=>{ const cx = l+band*i+band/2; const dt = new Date(d.d+'T12:00:00Z');
    if (d.shareArr < 0.9) mk('rect',{x:l+band*i+2,y:t,width:band-4,height:ph,fill:'#dc3c3d','fill-opacity':.05,rx:6});
    SER.forEach(([k,n,c],j)=>{ const v = d[k]; const x = cx+(j-1)*(bw+3)-bw/2; if (v==null){ mk('text',{x:x+bw/2,y:Y(0)-6,'text-anchor':'middle','font-size':9.5,fill:'#b42324','font-weight':600}, '–'); return; } const rr = mk('rect',{x,y:Y(v),width:bw,height:Y(0)-Y(v),rx:3,fill:c}); const hit = mk('rect',{x:x-1,y:t,width:bw+2,height:ph,fill:'transparent'}); hit.addEventListener('pointermove', e=>showTip(e, tn(d1(v)+' døgn (median)', n, WD[dt.getUTCDay()]+' '+dt.getUTCDate()+'/'+(dt.getUTCMonth()+1)+' · '+nf.format(d.n)+' kolli'))); hit.addEventListener('pointerleave', hideTip); });
    mk('text',{x:cx,y:H-b+16,'text-anchor':'middle','font-size':11,fill:'#10302b','font-weight':500}, WD[dt.getUTCDay()]+' '+dt.getUTCDate()+'/'+(dt.getUTCMonth()+1));
    mk('text',{x:cx,y:H-b+31,'text-anchor':'middle','font-size':10,fill: d.shareArr<.9 ? '#b42324' : '#8a9692'}, pc(d.shareArr)+' fremme'); });
  box.appendChild(svg);
  const p = el('p','hint','“–” betyder, at under halvdelen af dagens kolli er nået trinnet endnu, så der findes ingen median. Farvet baggrund markerer dage, hvor under 90 % er nået frem endnu.'); p.style.margin='6px 0 0'; box.appendChild(p);
})();

document.getElementById('lt-method').textContent = 'Metode: Label = når fulfillmentet blev oprettet i Shopify (labelen printes på lageret i Vejle). Første scan = første fysiske hændelse hos Bring. Klar = pakken er fremme på hentested/pakkeboks eller leveret ved døren. Kunden har pakken = Brings hændelse “Pakken er levert”. Region ud fra modtagerens postnummer og Brings postnummerregister (fylker efter 2024-inddelingen). Andele “inden for X døgn” og medianerne pr. afsendelsesdag er beregnet, så kolli der ikke er nået frem endnu tæller korrekt med (Kaplan-Meier). Sporing hentet ' + (()=>{ const d = new Date(Date.parse(L.asof)+3600000); return d.getUTCDate()+'. '+['jan.','feb.','mar.','apr.','maj','jun.','jul.','aug.','sep.','okt.','nov.','dec.'][d.getUTCMonth()]+' kl. '+String(d.getUTCHours()).padStart(2,'0')+'.'+String(d.getUTCMinutes()).padStart(2,'0'); })() + '.';
})();

