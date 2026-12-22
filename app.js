const DATA = window.__DATA;
(function(){
"use strict";
const S = DATA.status, R = DATA.reasons, DESC = DATA.desc, CITY = DATA.city, PU = DATA.pu, EV = DATA.ev, DEV = DATA.dev;
const PK = DATA.pk;
const T0 = Date.parse(DATA.t0);
const ASOF = (Date.parse(DATA.asof) - T0) / 60000;
const COL = {leveret:'var(--s-leveret)',klar:'var(--s-klar)',paavej:'var(--s-paavej)',venter:'var(--s-venter)',aldrig:'var(--s-aldrig)',stille:'var(--s-stille)',retur:'var(--s-retur)',uden:'var(--s-uden)'};
const DARKTXT = {venter:1};
const nf = new Intl.NumberFormat('da-DK');
const pf = v => (v*100).toLocaleString('da-DK',{minimumFractionDigits:1,maximumFractionDigits:1}) + ' %';
const df1 = v => v.toLocaleString('da-DK',{minimumFractionDigits:1,maximumFractionDigits:1});
const WD = ['søn','man','tir','ons','tor','fre','lør'];
function dayIdx(m){return Math.floor(m/1440)}
function dateOf(m){return new Date(T0 + m*60000)}
// all data is CET (UTC+1); format with fixed offset to be independent of the viewer's clock
function parts(m){const d=new Date(T0 + m*60000 + 3600000);return {y:d.getUTCFullYear(),mo:d.getUTCMonth()+1,d:d.getUTCDate(),h:d.getUTCHours(),mi:d.getUTCMinutes(),wd:d.getUTCDay()}}
function fDay(di){const p=parts(di*1440);return WD[p.wd]+' '+p.d+'/'+p.mo}
function fDT(m){if(m==null)return '–';const p=parts(m);return WD[p.wd]+' '+p.d+'/'+p.mo+' kl. '+String(p.h).padStart(2,'0')+'.'+String(p.mi).padStart(2,'0')}
function fDTs(m){if(m==null)return '';const p=parts(m);return p.d+'/'+p.mo+' '+String(p.h).padStart(2,'0')+'.'+String(p.mi).padStart(2,'0')}
function ageTxt(mins){const d=mins/1440;if(d<1){return Math.max(1,Math.round(mins/60))+' t'}return df1(d)+' d'}
const sKey = i => S[i][0];
const el = (tag, cls, txt) => {const e=document.createElement(tag); if(cls) e.className=cls; if(txt!=null) e.textContent=txt; return e;};

// ---------- derived
const N = PK.length;
const att = PK.map(r => R[r[5]][3]);
const stCount = {}; S.forEach(s=>stCount[s[0]]=0); PK.forEach(r=>stCount[sKey(r[4])]++);
const days = [...new Set(PK.map(r=>dayIdx(r[3])))].sort((a,b)=>a-b);

// ---------- handled state
let done = {};
try { done = JSON.parse(localStorage.getItem('gk_bring_done')||'{}') || {}; } catch(e) { done = {}; }
function saveDone(){ try{ localStorage.setItem('gk_bring_done', JSON.stringify(done)); }catch(e){} }
const keyOf = r => r[1] || ('GK'+r[0]);

// ---------- tooltip
const tip = document.getElementById('tip');
function showTip(e, html){ tip.replaceChildren(...html); tip.style.display='block'; moveTip(e); }
function moveTip(e){ const x = (e.clientX ?? (e.target.getBoundingClientRect().left+20)), y = (e.clientY ?? e.target.getBoundingClientRect().top); const w = tip.offsetWidth, h = tip.offsetHeight; tip.style.left = Math.min(window.innerWidth - w - 12, x + 14) + 'px'; tip.style.top = Math.max(8, y - h - 12) + 'px'; }
function hideTip(){ tip.style.display='none'; }
function tipNodes(value, label, sub, color){ const out=[]; const b=el('b',null,value); out.push(b); const l=el('div'); if(color){const k=el('span','k'); k.style.background=color; l.appendChild(k);} l.appendChild(document.createTextNode(label)); out.push(l); if(sub){ const s=el('div',null,sub); s.style.color='#b9cbc6'; s.style.marginTop='2px'; out.push(s);} return out; }
function bindTip(node, fn){ node.addEventListener('pointermove', e=>showTip(e, fn())); node.addEventListener('pointerleave', hideTip); node.addEventListener('focus', e=>{showTip({clientX:node.getBoundingClientRect().left+10, clientY:node.getBoundingClientRect().top}, fn())}); node.addEventListener('blur', hideTip); }
const toast = document.getElementById('toast');
function showToast(t){ toast.textContent=t; toast.classList.add('on'); clearTimeout(showToast._t); showToast._t=setTimeout(()=>toast.classList.remove('on'),2200); }

// ---------- header
const orders = new Set(PK.map(r=>r[0])).size;
document.getElementById('sub').textContent = nf.format(N) + ' pakker fra ' + nf.format(orders) + ' ordrer · ' + DATA.fetched;

// ---------- KPIs
const never = stCount.aldrig + stCount.venter;
const other = stCount.stille + stCount.retur + stCount.uden;
const K = [
  {k:'leveret', lab:'Leveret', v:stCount.leveret, foot:'Hentet eller leveret hos kunden', go:{view:'alle', st:['leveret']}},
  {k:'klar', lab:'Klar til afhentning', v:stCount.klar, foot:'Fremme – venter på kunden', go:{view:'alle', st:['klar']}},
  {k:'paavej', lab:'På vej', v:stCount.paavej, foot:'Scannet inden for 48 timer', go:{view:'alle', st:['paavej']}},
  {k:'aldrig', lab:'Aldrig scannet af Bring', v:never, foot: nf.format(stCount.aldrig)+' strandet · '+nf.format(stCount.venter)+' afventer', alert:true, go:{view:'alle', st:['aldrig','venter']}},
  {k:'stille', lab:'Øvrige problemer', v:other, foot: nf.format(stCount.stille)+' står stille · '+nf.format(stCount.retur)+' retur · '+nf.format(stCount.uden)+' uden sporing', go:{view:'alle', st:['stille','retur','uden']}},
];
const kp = document.getElementById('kpis');
K.forEach(k=>{
  const b = el('button','kpi'+(k.alert?' alert':''));
  const lab = el('div','lab'); const d = el('span','dot'); d.style.background = COL[k.k]; lab.append(d, document.createTextNode(k.lab));
  const val = el('div','val', nf.format(k.v)); val.appendChild(el('span','pct', pf(k.v/N)));
  b.append(lab, val, el('div','foot', k.foot));
  b.addEventListener('click', ()=>openList(k.go));
  kp.appendChild(b);
});

// ---------- headline
(function(){
  const h = document.getElementById('headline');
  const ic = el('div','ic','!');
  const p = el('p');
  const L = DATA.loads.filter(l=>l.kind==='laes');
  const lm = L.reduce((a,l)=>a+l.miss,0);
  if ((L.length && lm >= never*0.5) || never/N >= 0.1) {
    const b1 = el('b', null, nf.format(never) + ' pakker (' + pf(never/N) + ') har aldrig fået et første scan hos Bring.');
    p.append(b1, document.createTextNode(' ' + nf.format(stCount.aldrig) + ' af dem er reelt strandet: pakker sendt senere er allerede kommet frem. Det meste ligger i ' + L.length + ' læs (' + nf.format(lm) + ' pakker), som aldrig er registreret på terminalen i Oslo/Moss. De ' + nf.format(stCount.venter) + ' øvrige er sendt så sent, at senere pakker heller ikke er scannet endnu.'));
  } else {
    ic.style.background = 'var(--s-stille)';
    const fp = (m)=>{const q=parts(m); return WD[q.wd]+' '+q.d+'/'+q.mo;};
    const lt = 0;
    const vt = PK.filter(r=>sKey(r[4])==='venter'); let b1, txt = '';
    if (vt.length > stCount.aldrig) {
      const vd = [...new Set(vt.map(r=>dayIdx(r[3])))].sort((a,b)=>a-b);
      b1 = el('b', null, nf.format(stCount.aldrig) + ' pakker (' + pf(stCount.aldrig/N) + ') er strandet uden første scan hos Bring.');
      txt += ' Yderligere ' + nf.format(vt.length) + ' pakker fra ' + (vd.length>1 ? fp(vd[0]*1440)+'–'+fp(vd[vd.length-1]*1440) : fp(vd[0]*1440)) + ' venter bare på næste bil: pakker sendt senere er heller ikke scannet endnu.';
    } else {
      b1 = el('b', null, (never/N < 0.03 ? 'Kun ' : '') + nf.format(never) + ' pakker (' + pf(never/N) + ') mangler første scan' + (L.length ? '' : ', og der mangler ingen hele læs') + '.');
    }
    L.forEach(l=>{ const di = Math.round((Date.parse(l.day+'T00:00:00+01:00') - T0)/86400000);
      txt += ' Ét læs fra ' + fDay(di).toLowerCase() + ' kl. ' + String(l.h1).padStart(2,'0') + '–' + String(l.h2).padStart(2,'0') + ' mangler: ' + nf.format(l.miss) + ' af ' + nf.format(l.n) + ' pakker er ikke scannet, selvom pakker sendt senere samme dag er.'; });
    const sl = PK.filter(r=>sKey(r[4])==='stille');
    if (sl.length) {
      const c = {}; sl.forEach(r=>{const k=CITY[r[12]]+'|'+dayIdx(r[10]); c[k]=(c[k]||0)+1;});
      const top = Object.entries(c).sort((a,b)=>b[1]-a[1])[0]; const [city, di] = top[0].split('|');
      if (top[1] >= Math.max(10, sl.length*0.3)) txt += ' Det, der kræver opmærksomhed, er ' + nf.format(sl.length) + ' pakker, der står stille: ' + nf.format(top[1]) + ' af dem blev sendt videre fra terminalen i ' + city + ' ' + fp(+di*1440) + ' og er ikke scannet siden.';
      else txt += ' ' + nf.format(sl.length) + ' pakker står stille uden ny scanning i 48+ timer.';
    }
    const w = {}; PK.forEach(r=>{ if(r[6]!=null){ const d=dayIdx(r[6]); w[d]=(w[d]||0)+1; }});
    const tot = Object.values(w).reduce((a,b)=>a+b,0);
    const big = Object.entries(w).filter(([d,v])=>v/tot>=0.1).sort((a,b)=>a[0]-b[0]);
    const nDays = new Set(PK.map(r=>dayIdx(r[3]))).size;
    if (big.length && nDays <= 7) txt += ' Bring scannede pakkerne ind i ' + (big.length===1?'én omgang: ':big.length===2?'to omgange: ':big.length+' omgange: ') + big.map(([d,v])=>nf.format(v)+' '+fp(+d*1440)).join(big.length===2?' og ':', ') + '.';
    p.append(b1, document.createTextNode(txt));
  }
  h.append(ic, p);
})();

// ---------- legend
function legendInto(id, keys){ const lg=document.getElementById(id); keys.forEach(k=>{ const s=el('span'); const d=el('span','dot'); d.style.background=COL[k]; s.append(d, document.createTextNode(S.find(x=>x[0]===k)[1])); lg.appendChild(s); }); }
legendInto('legend', S.map(s=>s[0]).filter(k=>stCount[k]>0));

// ---------- progress by day
(function(){
  const box = document.getElementById('progress');
  days.forEach(di=>{
    const rows = PK.filter(r=>dayIdx(r[3])===di);
    const n = rows.length; const c = {}; S.forEach(s=>c[s[0]]=0); rows.forEach(r=>c[sKey(r[4])]++);
    const row = el('div','prow'); row.tabIndex = -1;
    const d = el('div','d', fDay(di)); d.appendChild(el('small', null, nf.format(n) + ' pakker'));
    const bar = el('div','sbar'); bar.setAttribute('role','img');
    bar.setAttribute('aria-label', fDay(di) + ': ' + S.filter(s=>c[s[0]]).map(s=>s[1]+' '+c[s[0]]).join(', '));
    S.forEach(s=>{
      const v = c[s[0]]; if(!v) return;
      const seg = el('div','seg' + (DARKTXT[s[0]]?' dk':'')); seg.style.flex = v + ' 1 0'; seg.style.background = COL[s[0]]; seg.tabIndex = 0;
      const share = v/n; if (share >= 0.07) seg.textContent = Math.round(share*100) + ' %';
      bindTip(seg, ()=>tipNodes(nf.format(v) + ' · ' + pf(share), s[1], fDay(di) + ' · klik for at se pakkerne', COL[s[0]]));
      seg.addEventListener('click', ev=>{ev.stopPropagation(); hideTip(); openList({view:'alle', st:[s[0]], day:di});});
      seg.addEventListener('keydown', ev=>{ if(ev.key==='Enter'){ openList({view:'alle', st:[s[0]], day:di}); }});
      bar.appendChild(seg);
    });
    const r = el('div','r'); const lv = c.leveret + c.klar; r.append(el('b',null, pf(lv/n)), document.createTextNode(' fremme'));
    const nv = c.aldrig + c.venter; if (nv) { r.appendChild(el('br')); const s2 = el('span', null, nf.format(nv) + ' aldrig scannet'); s2.style.color = nv/n > .05 ? '#b42324' : ''; r.appendChild(s2); }
    row.append(d, bar, r);
    row.addEventListener('click', ()=>openList({view:'ikke', day:di}));
    box.appendChild(row);
  });
})();

// ---------- reasons
(function(){
  const box = document.getElementById('reasons');
  const notDel = PK.filter(r=>sKey(r[4])!=='leveret');
  const c = {}; notDel.forEach(r=>c[r[5]]=(c[r[5]]||0)+1);
  const groups = [[2,'Kræver handling','h'],[1,'Hold øje','w'],[0,'Normalt forløb','o']];
  const max = Math.max(...Object.values(c));
  groups.forEach(([lvl, name, cls])=>{
    const items = R.map((x,i)=>[x,i]).filter(([x,i])=>x[3]===lvl && c[i]).sort((a,b)=>c[b[1]]-c[a[1]]);
    if(!items.length) return;
    const tot = items.reduce((a,[x,i])=>a+c[i],0);
    const g = el('div','grp'); g.append(document.createTextNode(name + ' · ' + nf.format(tot)));
    box.appendChild(g);
    items.forEach(([x,i])=>{
      const row = el('div','rrow'); row.tabIndex=0; row.setAttribute('role','button');
      const t = el('div','t'); const d = el('span','dot'); d.style.background = COL[x[2]]; t.append(d, document.createTextNode(x[1]));
      const n = el('div','n', nf.format(c[i]));
      const tr = el('div','track'); const f = el('div','fill'); f.style.width = (c[i]/max*100)+'%'; f.style.background = COL[x[2]]; tr.appendChild(f);
      const s = el('div','s', pf(c[i]/notDel.length));
      row.append(t, n, tr, s);
      const go = ()=>openList({view:'alle', reasons:[i]});
      row.addEventListener('click', go); row.addEventListener('keydown', e=>{if(e.key==='Enter')go();});
      box.appendChild(row);
    });
  });
})();

// ---------- loads
(function(){
  const box = document.getElementById('loads');
  if (!DATA.loads.length) {
    document.getElementById('loadsH').textContent = 'Hvornår kom pakkerne ind hos Bring?';
    document.getElementById('loadsHint').textContent = 'Første scan pr. dag og terminal. Ingen hele læs mangler i perioden.';
    const w = {}; PK.forEach(r=>{ if(r[6]==null) return; const d=dayIdx(r[6]); (w[d] = w[d] || {n:0, city:{}, lab:{}}); w[d].n++; const c=CITY[r[7]]; w[d].city[c]=(w[d].city[c]||0)+1; const ld=dayIdx(r[3]); w[d].lab[ld]=(w[d].lab[ld]||0)+1; });
    Object.keys(w).map(Number).sort((a,b)=>a-b).forEach(d=>{
      const o = w[d]; const row = el('div','load');
      const ic = el('div','ico', String(parts(d*1440).d)); ic.style.background = 'var(--s-paavej)';
      const x = el('div'); const when = el('div','when', fDay(d) + ' · første scan');
      when.appendChild(el('small', null, Object.entries(o.city).sort((a,b)=>b[1]-a[1]).map(([c,v])=>c+' '+nf.format(v)).join(' · ')));
      x.append(when, el('div','msg', Object.keys(o.lab).map(Number).sort((a,b)=>a-b).map(l=>nf.format(o.lab[l])+' sendt '+fDay(l)).join(' · ')));
      const num = el('div','num'); num.append(el('b',null,nf.format(o.n)), el('small',null,'pakker'));
      row.append(ic, x, num); box.appendChild(row);
    });
  }
  DATA.loads.forEach(l=>{
    const di = Math.round((Date.parse(l.day+'T00:00:00+01:00') - T0)/86400000);
    const row = el('div','load'); row.tabIndex=0; row.setAttribute('role','button');
    const ic = el('div','ico', l.kind==='laes' ? '!' : '…'); ic.style.background = l.kind==='laes' ? 'var(--s-aldrig)' : 'var(--s-venter)'; if(l.kind!=='laes') ic.style.color='#0b0b0b';
    const w = el('div');
    const when = el('div','when', fDay(di) + ' · label kl. ' + String(l.h1).padStart(2,'0') + '–' + String(l.h2).padStart(2,'0'));
    const ra = l.restArrived.filter(x=>x[1]>=20).map(x=>{const dd=new Date(x[0]+'T12:00:00Z'); return dd.getUTCDate()+'/'+(dd.getUTCMonth()+1);});
    const msg = l.kind==='laes'
      ? (nf.format(l.miss) + ' af ' + nf.format(l.n) + ' pakker fra dette tidsrum er aldrig scannet. Resten af dagens pakker blev scannet ' + ra.join(' og ') + '.')
      : (nf.format(l.miss) + ' af ' + nf.format(l.n) + ' pakker ikke scannet endnu. Dagens tidligste pakker blev scannet ' + ra.join(' og ') + ' – resten kan være på vej.');
    when.appendChild(el('small', null, l.kind==='laes' ? 'Strandet – senere pakker er fremme' : 'Afventer – hold øje i dag'));
    w.append(when, el('div','msg', msg));
    const num = el('div','num'); num.append(el('b',null,nf.format(l.miss)), el('small',null,'pakker'));
    row.append(ic, w, num);
    const go = ()=>openList({view:'alle', reasons:[R.findIndex(x=>x[0]===l.kind)], day:di, h1:l.h1, h2:l.h2});
    row.addEventListener('click', go); row.addEventListener('keydown', e=>{if(e.key==='Enter')go();});
    box.appendChild(row);
  });
  const cnt = k => PK.filter(r=>R[r[5]][0]===k).length;
  const ex = el('div','extra');
  ex.append(document.createTextNode('Derudover: '));
  const a1 = el('button','linkbtn', nf.format(cnt('enkelt')) + ' enkeltpakker'); a1.addEventListener('click', ()=>openList({view:'alle', reasons:[R.findIndex(x=>x[0]==='enkelt')]}));
  const a2 = el('button','linkbtn', nf.format(cnt('del')) + ' manglende kolli i flerkolli-ordrer'); a2.addEventListener('click', ()=>openList({view:'alle', reasons:[R.findIndex(x=>x[0]==='del')]}));
  ex.append(a1, document.createTextNode((DATA.loads.length ? ' spredt over hele perioden og ' : ' uden første scan, selvom senere pakker er scannet, og ')), a2, document.createTextNode(', hvor en anden kolli i samme ordre er scannet.'));
  box.appendChild(ex);
})();

// ---------- time chart
(function(){
  const box = document.getElementById('timechart');
  const lg = document.getElementById('tlegend');
  const C1 = '#257de0', C2 = '#0b7d45';
  [[C1,'Label → første scan hos Bring'],[C2,'Label → fremme (klar/leveret)']].forEach(([c,t])=>{const s=el('span'); const d=el('span','dot'); d.style.background=c; d.style.height='4px'; d.style.width='14px'; d.style.borderRadius='2px'; s.append(d, document.createTextNode(t)); lg.appendChild(s);});
  const med = a => { if(!a.length) return null; a.sort((x,y)=>x-y); const m=Math.floor(a.length/2); return a.length%2? a[m] : (a[m-1]+a[m])/2; };
  const rows = days.map(di=>{
    const rs = PK.filter(r=>dayIdx(r[3])===di);
    const a = rs.filter(r=>r[6]!=null).map(r=>(r[6]-r[3])/1440);
    const b = rs.filter(r=>r[8]!=null).map(r=>(r[8]-r[3])/1440);
    return {di, a:med(a), b:med(b), na:a.length, nb:b.length, n:rs.length};
  });
  const max = Math.ceil(Math.max(...rows.map(r=>Math.max(r.a||0, r.b||0))) );
  const W = v => (v/max*88) + '%';
  for (let t=0; t<=max; t++){ const g=el('div','gl'); g.style.left = 'calc(116px + (100% - 122px) * ' + (t/max*0.88) + ')'; box.appendChild(g); }
  rows.forEach(r=>{
    const row = el('div','trow'); const d = el('div','d', fDay(r.di)); d.style.fontSize='13px'; d.style.fontWeight='500';
    const bars = el('div','bars');
    [[r.a, C1, r.na, 'Label → første scan'],[r.b, C2, r.nb, 'Label → fremme']].forEach(([v,c,n,lbl])=>{
      const b = el('div','tb'); b.style.background = c; b.style.width = v==null ? '0' : W(v); b.tabIndex=0;
      const s = el('span', null, v==null ? 'endnu ingen' : df1(v) + ' d'); b.appendChild(s);
      bindTip(b, ()=>tipNodes(v==null?'–':df1(v)+' døgn (median)', lbl, fDay(r.di)+' · '+nf.format(n)+' af '+nf.format(r.n)+' pakker har nået trinnet', c));
      bars.appendChild(b);
    });
    row.append(d, bars); box.appendChild(row);
  });
  const ax = el('div','axis'); ax.appendChild(el('div')); const tk = el('div','ticks');
  for (let t=0; t<=max; t++){ const s=el('span',null, t + (t===max?' døgn':'')); s.style.left = (t/max*88)+'%'; tk.appendChild(s); }
  ax.appendChild(tk); box.appendChild(ax);
})();

// ---------- deviations
(function(){
  const box = document.getElementById('devs');
  const c = DEV.map((d,i)=>PK.filter(r=>r[16] & (1<<i)).length);
  const max = Math.max(...c);
  DEV.map((d,i)=>[d,i]).sort((a,b)=>c[b[1]]-c[a[1]]).forEach(([d,i])=>{
    const row = el('div','drow'); row.tabIndex=0; row.setAttribute('role','button');
    const t = el('div', null, d[1]); t.style.fontSize='13px';
    const bw = el('div'); const bar = el('div','bar'); bar.style.width = (c[i]/max*100)+'%'; bw.appendChild(bar);
    const v = el('div','v'); v.append(el('b',null,nf.format(c[i])), document.createTextNode(' · ' + pf(c[i]/N)));
    row.append(t, bw, v);
    const go = ()=>openList({view:'alle', flag:i}); row.addEventListener('click', go); row.addEventListener('keydown', e=>{if(e.key==='Enter')go();});
    box.appendChild(row);
  });
  const m = el('p','hint'); m.style.margin='12px 8px 0'; m.textContent = 'Pakker, der er målt for store til pakkeboksen, ender på et hentested i stedet – værd at holde op mod kassestørrelserne.';
  box.appendChild(m);
})();

document.getElementById('method').textContent =
  'Metode: Alle fulfillments i Gladkokkens Shopify med afsendelsesdato 1.–18. dec. (dansk tid) er hentet med trackingnumre og slået op enkeltvis i Posten/Bring-sporingen. ' +
  '“Aldrig scannet” = pakken er kun elektronisk forhåndsmeldt (EDI) og har ingen fysisk scanning hos Bring. Den regnes som strandet, når pakker med senere label allerede er scannet, eller når der er gået over 6 døgn (i analysen af 15.–28. nov. fik 99 % af de scannede pakker første scan inden for 6,3 døgn). ' +
  '“Står stille” = scannet, men ingen ny hændelse i 48 timer. Fulfillments uden fragtmetode (fx gavekort, ' + (DATA.meta.excluded.no_shipping_no_tracking||0) + ' stk.) og afhentning i Vejle (' + (DATA.meta.excluded.local_pickup||0) + ') er holdt ude. Alle tider er dansk tid.';

// =================== WORKLIST ===================
const VIEWS = [
  ['handling','Kræver handling', r=>att[r]===2],
  ['hold','Hold øje', r=>att[r]===1],
  ['ikke','Alle ikke leverede', r=>sKey(PK[r][4])!=='leveret'],
  ['alle','Alle pakker', r=>true],
];
const st8 = {view:'handling', reasons:new Set(), st:new Set(), day:null, h1:null, h2:null, flag:null, cs:null, q:'', hideDone:false, sort:{k:'label', dir:1}, page:0, open:null};
const PER = 50;
const vbox = document.getElementById('views');
VIEWS.forEach(([k,lbl,fn])=>{
  const b = el('button'); b.dataset.k = k; const n = PK.reduce((a,_,i)=>a+(fn(i)?1:0),0);
  b.append(document.createTextNode(lbl), el('span','c', nf.format(n)));
  b.addEventListener('click', ()=>{ st8.view=k; st8.reasons.clear(); st8.st.clear(); st8.page=0; render(); });
  vbox.appendChild(b);
});
document.getElementById('badge').textContent = nf.format(PK.reduce((a,_,i)=>a+(att[i]===2?1:0),0));
const daySel = document.getElementById('day');
daySel.appendChild(new Option('Alle afsendelsesdage',''));
days.forEach(di=>daySel.appendChild(new Option(fDay(di), String(di))));
daySel.addEventListener('change', ()=>{ st8.day = daySel.value===''?null:+daySel.value; st8.h1=st8.h2=null; st8.page=0; render(); });
const qIn = document.getElementById('q'); let qt;
qIn.addEventListener('input', ()=>{ clearTimeout(qt); qt=setTimeout(()=>{ st8.q = qIn.value.trim().toLowerCase(); st8.page=0; render(); }, 120); });
document.getElementById('hideDone').addEventListener('change', e=>{ st8.hideDone = e.target.checked; st8.page=0; render(); });
document.querySelectorAll('th.sort').forEach(th=>th.addEventListener('click', ()=>{ const k=th.dataset.k; if(st8.sort.k===k) st8.sort.dir*=-1; else {st8.sort.k=k; st8.sort.dir = (k==='age')?-1:1;} render(); }));

const PREV = DATA.prev || null, PS = DATA.ps || null;
const XM = DATA.xm || null, ETA = DATA.eta || null;
function etaDate(i){ const e = ETA && ETA[i]; return e ? e.slice(1) : ''; }
function etaLbl(d){ if (!d) return ''; const x = new Date(d+'T12:00:00Z'); return WD[x.getUTCDay()]+' '+x.getUTCDate()+'/'+(x.getUTCMonth()+1); }
function etaTxt(i){ const e = ETA && ETA[i]; if (!e) return ''; return (e[0]==='b' ? 'Bring: fremme ' : 'Estimat: ca. ') + etaLbl(e.slice(1)); }
const XL = {1:'Fremme eller ventes før 24/12', 2:'Ventes 24/12 formiddag', 3:'Bring siger efter jul', 4:'Ventes efter jul (estimat)', 5:'Risiko for efter jul', 6:'Sidder fast', 7:'Uden Bring-sporing'};
const prevKey = i => (!PS || PS[i]==null) ? null : (PS[i]===-1 ? 'new' : PREV.status[PS[i]][0]);
const changed = i => { const p = prevKey(i); return p!==null && (p==='new' || p!==S[PK[i][4]][0]); };
const SL = k => (S.find(x=>x[0]===k)||[k,k])[1];
const CS = DATA.cs || {};
const csOf = i => CS[i] || CS[String(i)] || null;
const isRs = e => e && e.rs && !/^Kunden/.test(e.rs.k);
const isRo = e => e && e.rs && /^Kunden/.test(e.rs.k);
function csMatch(i, k){ const e = csOf(i); if (k==='rs') return isRs(e); if (k==='w') return !!(e && e.w); if (k==='ro') return isRo(e); if (k==='none') return !isRs(e) && !(e && e.w); return true; }
const CSL = {ro:'Kunden har bestilt igen', rs:'Gensendt', w:'Kundedialog i Wilmo', none:'Hverken gensendt eller kundedialog'};
function baseIdx(){
  const vf = VIEWS.find(v=>v[0]===st8.view)[2];
  const q = st8.q.replace(/^#?gk/,'');
  const out = [];
  for (let i=0;i<N;i++){
    const r = PK[i];
    if (!vf(i)) continue;
    if (st8.day!=null && dayIdx(r[3])!==st8.day) continue;
    if (st8.h1!=null){ const h = Math.floor((r[3]%1440)/60); if (h<st8.h1 || h>=st8.h2) continue; }
    if (st8.flag!=null && !(r[16] & (1<<st8.flag))) continue;
    if (st8.cs && !csMatch(i, st8.cs)) continue;
    if (st8.prev && prevKey(i)!==st8.prev) continue;
    if (st8.chg && !changed(i)) continue;
    if (st8.xm != null && (!XM || XM[i] !== st8.xm)) continue;
    if (st8.eta != null && etaDate(i) !== st8.eta) continue;
    if (st8.st.size && !st8.st.has(sKey(r[4]))) continue;
    if (st8.hideDone && done[keyOf(r)]) continue;
    if (q){ const hay = (r[0]+' '+r[1]+' '+PU[r[13]]+' '+CITY[r[14]]).toLowerCase(); if (!hay.includes(q) && !hay.includes(st8.q)) continue; }
    out.push(i);
  }
  return out;
}
function render(){
  // view buttons
  vbox.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed', b.dataset.k===st8.view));
  daySel.value = st8.day==null ? '' : String(st8.day);
  const base = baseIdx();
  // reason chips (counts within base)
  const rc = {}; base.forEach(i=>{ rc[PK[i][5]] = (rc[PK[i][5]]||0)+1; });
  const chips = document.getElementById('chips'); chips.replaceChildren();
  R.map((x,i)=>[x,i]).filter(([x,i])=>rc[i] || st8.reasons.has(i)).sort((a,b)=>(b[0][3]-a[0][3]) || ((rc[b[1]]||0)-(rc[a[1]]||0))).forEach(([x,i])=>{
    const c = el('button','chip'); c.setAttribute('aria-pressed', st8.reasons.has(i));
    const d = el('span','dot'); d.style.background = COL[x[2]]; c.append(d, document.createTextNode(x[1]), el('span','c', nf.format(rc[i]||0)));
    c.addEventListener('click', ()=>{ st8.reasons.has(i)?st8.reasons.delete(i):st8.reasons.add(i); st8.page=0; render(); });
    chips.appendChild(c);
  });
  const sep = el('span'); sep.style.cssText='width:1px;align-self:stretch;background:var(--line);margin:0 4px'; chips.appendChild(sep);
  ['rs','w','none'].forEach(k=>{ const n = base.filter(i=>csMatch(i,k)).length; if (!n && st8.cs!==k) return; const c = el('button','chip'); c.setAttribute('aria-pressed', st8.cs===k); const d = el('span','dot'); d.style.background = k==='rs'?'#0b7d45':k==='w'?'#1f5fae':'#8a9692'; c.append(d, document.createTextNode(CSL[k]), el('span','c', nf.format(n))); c.addEventListener('click', ()=>{ st8.cs = st8.cs===k?null:k; st8.page=0; render(); }); chips.appendChild(c); });
  if (PS){ const n = base.filter(i=>changed(i)).length; if (n || st8.chg){ const c = el('button','chip'); c.setAttribute('aria-pressed', !!st8.chg); const d = el('span','dot'); d.style.background = '#f2a600'; c.append(d, document.createTextNode('Ændret siden sidst'), el('span','c', nf.format(n))); c.addEventListener('click', ()=>{ st8.chg = !st8.chg; st8.page=0; render(); }); chips.appendChild(c); } }
  let idx = st8.reasons.size ? base.filter(i=>st8.reasons.has(PK[i][5])) : base;
  // active filters
  const act = document.getElementById('active'); act.replaceChildren();
  const af = (txt, clear)=>{ const s = el('span','af', txt); const b = el('button', null, '×'); b.setAttribute('aria-label','Fjern filter'); b.addEventListener('click', ()=>{clear(); st8.page=0; render();}); s.appendChild(b); act.appendChild(s); };
  if (st8.st.size) af('Status: ' + [...st8.st].map(k=>S.find(s=>s[0]===k)[1]).join(', '), ()=>st8.st.clear());
  if (st8.day!=null) af(fDay(st8.day) + (st8.h1!=null ? ' kl. '+String(st8.h1).padStart(2,'0')+'–'+String(st8.h2).padStart(2,'0') : ''), ()=>{st8.day=null; st8.h1=st8.h2=null;});
  if (st8.flag!=null) af('Afvigelse: ' + DEV[st8.flag][1], ()=>st8.flag=null);
  if (st8.cs) af(CSL[st8.cs], ()=>st8.cs=null);
  if (st8.prev) af(st8.prev==='new' ? 'Sendt siden sidst' : 'Før: '+SL(st8.prev), ()=>st8.prev=null);
  if (st8.chg) af('Ændret siden sidst', ()=>st8.chg=false);
  if (st8.xm != null) af('Jul: '+XL[st8.xm], ()=>st8.xm=null);
  if (st8.eta != null) af('Forventet fremme: '+(st8.eta ? etaLbl(st8.eta) : 'ingen dato'), ()=>st8.eta=null);
  if (st8.q) af('Søgning: “' + qIn.value.trim() + '”', ()=>{st8.q=''; qIn.value='';});
  if (act.childNodes.length){ const all = el('button','linkbtn','Nulstil alle'); all.addEventListener('click', ()=>{ st8.st.clear(); st8.reasons.clear(); st8.day=null; st8.h1=st8.h2=null; st8.flag=null; st8.cs=null; st8.xm=null; st8.eta=null; st8.q=''; qIn.value=''; st8.page=0; render(); }); act.appendChild(all); }
  // sort
  const k = st8.sort.k, dir = st8.sort.dir;
  const key = i => { const r = PK[i]; return k==='order'? r[0] : k==='label'? r[3] : k==='last'? (r[10]??-1) : k==='age'? (r[10]!=null ? ASOF - r[10] : -1) : r[3]; };
  idx = idx.slice().sort((a,b)=> (key(a)-key(b))*dir || (PK[a][3]-PK[b][3]));
  window.__cur = idx;
  // count
  const cnt = document.getElementById('count'); cnt.replaceChildren(el('b',null,nf.format(idx.length)), document.createTextNode(' pakker' + (idx.length ? ' · ' + nf.format(new Set(idx.map(i=>PK[i][0])).size) + ' ordrer' : '')));
  document.querySelectorAll('th.sort').forEach(th=>{ th.textContent = th.textContent.replace(/ [↑↓]$/,''); if(th.dataset.k===k) th.textContent += dir>0?' ↑':' ↓'; });
  // rows
  const tb = document.getElementById('tbody'); tb.replaceChildren();
  const pages = Math.max(1, Math.ceil(idx.length/PER)); if (st8.page>=pages) st8.page = pages-1;
  const slice = idx.slice(st8.page*PER, st8.page*PER+PER);
  if (!slice.length){ const tr=el('tr'); const td=el('td','empty','Ingen pakker matcher filtrene.'); td.colSpan=10; tr.appendChild(td); tb.appendChild(tr); }
  slice.forEach(i=>{ tb.appendChild(rowFor(i)); if (st8.open===i) tb.appendChild(detailFor(i)); });
  // pager
  const pg = document.getElementById('pager'); pg.replaceChildren();
  if (pages>1){
    const prev = el('button','btn','← Forrige'); prev.disabled = st8.page===0; prev.addEventListener('click', ()=>{st8.page--; render(); window.scrollTo({top:document.getElementById('tbl').offsetTop-160});});
    const next = el('button','btn','Næste →'); next.disabled = st8.page>=pages-1; next.addEventListener('click', ()=>{st8.page++; render(); window.scrollTo({top:document.getElementById('tbl').offsetTop-160});});
    pg.append(prev, el('span',null,'Side ' + (st8.page+1) + ' af ' + pages), next);
  }
}
function statusPill(r){ const s = el('span','pill'); const d = el('span','dot'); d.style.background = COL[sKey(r[4])]; s.append(d, document.createTextNode(S[r[4]][1])); return s; }
function rowFor(i){
  const r = PK[i]; const tr = el('tr','r' + (done[keyOf(r)]?' done':'') + (st8.open===i?' open':''));
  const c0 = el('td','c-chk'); const cb = el('input','hd'); cb.type='checkbox'; cb.checked = !!done[keyOf(r)]; cb.title='Markér som håndteret';
  cb.addEventListener('click', e=>e.stopPropagation());
  cb.addEventListener('change', ()=>{ if(cb.checked) done[keyOf(r)] = Date.now(); else delete done[keyOf(r)]; saveDone(); tr.classList.toggle('done', cb.checked); if (st8.hideDone) render(); });
  c0.appendChild(cb);
  const c1 = el('td'); c1.append(el('div','o','#GK'+r[0]), el('div','mono', r[1] ? r[1] + ' · kolli ' + r[2] : 'intet trackingnr.'));
  const c2 = el('td'); c2.append(el('div', null, fDay(dayIdx(r[3]))), el('div','mono','kl. ' + fDTs(r[3]).split(' ')[1]));
  const c3 = el('td'); c3.appendChild(statusPill(r));
  { const t = etaTxt(i); if (t){ const sp = el('span','eta'+(etaDate(i)>'2026-12-24'?' late':etaDate(i)==='2026-12-24'?' edge':''), t); c3.appendChild(sp); } }
  { const p = prevKey(i); if (p==='new') c3.appendChild(el('span','was new','Ny siden sidst')); else if (p && p!==S[r[4]][0]) c3.appendChild(el('span','was','før: '+SL(p))); }
  const c4 = el('td','why', R[r[5]][1]);
  { const e = csOf(i); if (e){ const bx = el('div'); if (isRs(e)) bx.appendChild(el('span','bdg rs','↻ Gensendt · GK'+e.rs.o)); if (isRo(e)) bx.appendChild(el('span','bdg ro','Kunden har bestilt igen')); if (e.w) bx.appendChild(el('span','bdg w','✉ Kundedialog')); if (bx.childNodes.length) c4.appendChild(bx); } }
  const c5 = el('td','last');
  const nv = (sKey(r[4])==='aldrig'||sKey(r[4])==='venter');
  if (r[10]!=null){ const b = el('b', null, nv ? 'Kun forhåndsmeldt – aldrig scannet hos Bring' : (DESC[r[11]] || '–')); c5.append(b, el('div','mono', (nv ? 'Label sendt til Bring ' : '') + fDT(r[10]) + (CITY[r[12]] ? ' · ' + CITY[r[12]] : ''))); } else c5.textContent = '–';
  const c6 = el('td'); const ag = r[10]!=null ? ASOF - r[10] : null; const sk = sKey(r[4]);
  if (ag!=null && sk!=='leveret'){ const a = el('span','age' + ((sk==='aldrig'||sk==='stille'||sk==='venter') && ag>2*1440 ? ' hot':''), ageTxt(ag)); c6.appendChild(a); } else c6.textContent = '–';
  const c7 = el('td','c-pu', PU[r[13]] || (r[15] ? 'Hjemlevering' : '–')); c7.style.fontSize='12.5px';
  const c8 = el('td','c-zip mono', CITY[r[14]] || '–');
  const c9 = el('td'); const ex = el('span','ext');
  if (r[1]){ const a = el('a', null, 'B'); a.href = 'https://sporing.posten.no/sporing/' + encodeURIComponent(r[1]); a.target='_blank'; a.rel='noopener'; a.title='Åbn i Posten/Bring-sporing'; a.addEventListener('click', e=>e.stopPropagation()); ex.appendChild(a); }
  const s = el('a', null, 'S'); s.href = 'https://admin.shopify.com/store/gladkokken/orders?query=GK' + r[0]; s.target='_blank'; s.rel='noopener'; s.title='Åbn ordren i Shopify'; s.addEventListener('click', e=>e.stopPropagation()); ex.appendChild(s);
  c9.appendChild(ex);
  tr.append(c0,c1,c2,c3,c4,c5,c6,c7,c8,c9);
  tr.addEventListener('click', ()=>{ st8.open = st8.open===i ? null : i; render(); });
  return tr;
}
function detailFor(i){
  const r = PK[i]; const tr = el('tr','detail'); const td = el('td'); td.colSpan = 10;
  const e = csOf(i);
  if (e){ const box = el('div','csbox');
    const blk = (h, t, full) => { const d = el('div', full?'full':null); d.append(el('h4',null,h), el('p',null,t)); box.appendChild(d); return d; };
    if (e.a) blk('Hvad er der sandsynligvis sket', e.a);
    if (e.b) blk('Næste skridt for kundeservice', e.b);
    if (e.rs) blk(isRs(e)?'Gensendt':'Ny ordre fra kunden', e.rs.k + ': GK' + e.rs.o + ', oprettet ' + e.rs.d + '. Status på den nye pakke: ' + e.rs.st + '.');
    if (e.w){ const d = blk('Kundedialog i Wilmo', e.w.s, true); const p = el('p'); e.w.t.forEach((t,j)=>{ const a = el('a', null, 'Sag #'+t[0]+' ('+(t[2]==='resolved'?'løst':t[2])+', senest '+t[3].slice(8,10).replace(/^0/,'')+'/'+t[3].slice(5,7).replace(/^0/,'')+')'); a.href='https://app.wilmo.ai/inbox?ticket='+t[1]; a.target='_blank'; a.rel='noopener'; a.addEventListener('click', ev=>ev.stopPropagation()); if (j) p.appendChild(document.createTextNode(' · ')); p.appendChild(a); }); d.appendChild(p); }
    td.appendChild(box); }
  const g = el('div','dgrid');
  const left = el('div'); left.appendChild(el('div', null, 'Nøgletal')).style.fontWeight='600';
  const dl = el('dl','facts');
  const add = (k,v)=>{ dl.append(el('dt',null,k), el('dd',null,v)); };
  add('Label oprettet', fDT(r[3]));
  add('Første scan', r[6]!=null ? fDT(r[6]) + (CITY[r[7]]?' · '+CITY[r[7]]:'') : 'Aldrig');
  add('Fremme', r[8]!=null ? fDT(r[8]) : '–');
  add('Leveret', r[9]!=null ? fDT(r[9]) : '–');
  add('Leveringstype', r[15] ? 'Hjemlevering' : 'Hentested / pakkeboks');
  add('Hentested', PU[r[13]] || '–');
  add('Postnr. og by', CITY[r[14]] || '–');
  const fl = DEV.filter((d,j)=>r[16] & (1<<j)).map(d=>d[1]); add('Afvigelser', fl.length ? fl.join(', ') : 'Ingen');
  left.appendChild(dl);
  const right = el('div'); right.appendChild(el('div', null, 'Hændelser hos Bring (nyeste først)')).style.fontWeight='600';
  const ev = EV[i];
  if (ev && ev.length){ const ul = el('ul','tl'); ev.forEach(e=>{ const li = el('li', e[3]?'dev':''); li.append(el('span','tm', fDTs(e[0])), document.createTextNode(DESC[e[1]] + (CITY[e[2]] ? ' · ' + CITY[e[2]] : ''))); ul.appendChild(li); }); right.appendChild(ul); }
  else { const p = el('p','hint', r[1] ? 'Leveret – se hele forløbet i Posten-sporingen.' : 'Ingen sporing på denne fulfillment.'); right.appendChild(p); }
  g.append(left, right); td.appendChild(g); tr.appendChild(td); return tr;
}

// copy / export
function copyText(t, msg){
  const done_ = ()=>showToast(msg);
  if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(done_, ()=>fallback());
  else fallback();
  function fallback(){ const ta = document.createElement('textarea'); ta.value=t; ta.style.position='fixed'; ta.style.opacity='0'; document.body.appendChild(ta); ta.select(); try{document.execCommand('copy'); done_();}catch(e){showToast('Kunne ikke kopiere');} ta.remove(); }
}
document.getElementById('cpTn').addEventListener('click', ()=>{ const t = (window.__cur||[]).map(i=>PK[i][1]).filter(Boolean); copyText(t.join('\n'), nf.format(t.length) + ' trackingnumre kopieret'); });
document.getElementById('cpOr').addEventListener('click', ()=>{ const t = [...new Set((window.__cur||[]).map(i=>'#GK'+PK[i][0]))]; copyText(t.join('\n'), nf.format(t.length) + ' ordrenumre kopieret'); });
document.getElementById('csv').addEventListener('click', ()=>{
  const q = v => { v = v==null ? '' : String(v); return /[";\n]/.test(v) ? '"' + v.replace(/"/g,'""') + '"' : v; };
  const head = ['Ordre','Trackingnummer','Kolli','Sendt','Status','Årsag','Sandsynligt forløb','Næste skridt','Gensendt','Kundedialog i Wilmo','Seneste hændelse','Seneste tidspunkt','Seneste sted','Dage siden seneste hændelse','Første scan','Fremme','Leveret','Hentested','Postnr og by','Afvigelser','Håndteret','Før/efter jul','Forventet fremme','Posten-link'];
  const lines = [head.join(';')];
  (window.__cur||[]).forEach(i=>{ const r = PK[i];
    const e = csOf(i) || {};
    lines.push([ '#GK'+r[0], r[1], r[2], fDTs(r[3]), S[r[4]][1], R[r[5]][1], e.a||'', e.b||'', e.rs ? e.rs.k+' GK'+e.rs.o+' ('+e.rs.d+', '+e.rs.st+')' : '', e.w ? e.w.s : '', ((sKey(r[4])==='aldrig'||sKey(r[4])==='venter') ? 'Kun forhåndsmeldt – aldrig scannet hos Bring' : (DESC[r[11]]||'')), fDTs(r[10]), CITY[r[12]]||'', r[10]!=null ? df1((ASOF-r[10])/1440) : '', fDTs(r[6]), fDTs(r[8]), fDTs(r[9]), PU[r[13]]||'', CITY[r[14]]||'', DEV.filter((d,j)=>r[16]&(1<<j)).map(d=>d[1]).join(', '), done[keyOf(r)]?'Ja':'', (XM && XM[i]) ? XL[XM[i]] : '', etaTxt(i), r[1]?'https://sporing.posten.no/sporing/'+r[1]:'' ].map(q).join(';'));
  });
  const blob = new Blob(['﻿' + lines.join('\r\n')], {type:'text/csv;charset=utf-8'});
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'gladkokken_bring_' + st8.view + '.csv'; document.body.appendChild(a); a.click(); a.remove();
  showToast(nf.format((window.__cur||[]).length) + ' rækker eksporteret');
});

// tabs + navigation
function setTab(t){ ['ov','wl','lt'].forEach(k=>{ document.getElementById('t-'+k).setAttribute('aria-selected', k===t); document.getElementById('p-'+k).classList.toggle('on', k===t); }); }
document.getElementById('t-lt').addEventListener('click', ()=>{ setTab('lt'); scrollTo({top:0}); });
document.getElementById('t-ov').addEventListener('click', ()=>setTab('ov'));
document.getElementById('t-wl').addEventListener('click', ()=>{ setTab('wl'); render(); });
function openList(o){
  st8.view = o.view || 'handling'; st8.reasons = new Set(o.reasons||[]); st8.st = new Set(o.st||[]); st8.day = o.day ?? null; st8.h1 = o.h1 ?? null; st8.h2 = o.h2 ?? null; st8.flag = o.flag ?? null; st8.cs = o.cs ?? null; st8.prev = o.prev ?? null; st8.chg = !!o.chg; st8.xm = o.xm ?? null; st8.eta = o.eta ?? null; st8.page = 0; st8.open = null;
  setTab('wl'); render(); window.scrollTo({top:0, behavior:'smooth'});
}

(function(){
  if (!XM) return;
  const sec = document.getElementById('xmas'); sec.hidden = false;
  const M = DATA.xmMeta || {}; const n = k => (M.n||{})[k] || 0, o = k => (M.orders||{})[k] || 0;
  const sh = el('div','sh'); const h = el('div');
  const later = n(3)+n(4)+n(6);
  h.append(el('h2',null,'Når pakkerne frem før jul?'), el('div','sub', nf.format(later)+' pakker ventes først at komme frem efter jul, og '+nf.format(n(2)+n(5))+' er på kanten. Leverede pakker og returer er ikke med. Klik for at se pakkerne.'));
  sh.appendChild(h); sec.appendChild(sh);
  if (ETA){
    const pv = PK.map((_,i)=>i).filter(i=>S[PK[i][4]][0]==='paavej');
    const by = {}; pv.forEach(i=>{ const d = etaDate(i); (by[d] = by[d] || {n:0, e:0}).n++; if (ETA[i] && ETA[i][0]==='e') by[d].e++; });
    sec.appendChild(el('div','sub','På vej ('+nf.format(pv.length)+' pakker) – forventet fremme ifølge Bring, ellers vores estimat:'));
    const ch = el('div','etachips');
    Object.keys(by).sort((a,b)=> (a||'9') < (b||'9') ? -1 : 1).forEach(d=>{
      const b = el('button', d>'2026-12-24'?'late':d==='2026-12-24'?'edge':'');
      b.append(document.createTextNode(d ? etaLbl(d) : 'Ingen dato'), el('b',null,nf.format(by[d].n)));
      if (by[d].e) b.title = nf.format(by[d].e)+' af dem er vores estimat (Bring har ingen dato)';
      b.addEventListener('click', ()=>openList({view:'alle', st:['paavej'], eta:d})); ch.appendChild(b); });
    sec.appendChild(ch);
  }
  const tiles = el('div','tiles');
  const tile = (k, cls, txt) => { const b = el('button','tile '+(cls||'')); b.append(el('b',null,nf.format(n(k))), el('span',null, txt+' · '+nf.format(o(k))+' ordrer')); b.addEventListener('click', ()=>openList({view:'alle', xm:k})); tiles.appendChild(b); };
  tile(1,'good','Fremme eller ventes før 24/12');
  tile(2,'','Ventes 24/12 formiddag – på kanten');
  tile(5,'','Risiko: ventes før jul, men kan glide');
  tile(4,'bad','Ventes efter jul (vores estimat)');
  tile(3,'bad','Bring siger selv efter jul');
  sec.appendChild(tiles);
  const p = el('div','sub');
  p.textContent = 'Desuden sidder '+nf.format(n(6))+' pakker fast (står stille eller aldrig scannet) og kommer næppe frem før jul uden gensendelse. Estimatet bygger på Brings egen dato, hvor den findes; ellers på den typiske tid fra første scan til fremme for postnummerområdet. Ikke-scannede pakker antages scannet ind hos Bring '+(M.assumeScan ? new Date(M.assumeScan).toLocaleString('da-DK',{weekday:'long', day:'numeric', month:'short', hour:'2-digit', minute:'2-digit'}) : 'næste hverdag')+'. 25.–27. december er der ingen udlevering.';
  sec.appendChild(p);
})();
(function(){
  if (!PREV || !PS) return;
  const sec = document.getElementById('since'); sec.hidden = false;
  const fd = iso => { const d = new Date(iso); const z = new Date(d.getTime() + 3600000); return z.getUTCDate()+'. '+['jan.','feb.','mar.','apr.','maj','jun.','jul.','aug.','sep.','okt.','nov.','dec.'][z.getUTCMonth()]+' kl. '+String(z.getUTCHours()).padStart(2,'0')+'.'+String(z.getUTCMinutes()).padStart(2,'0'); };
  const sh = el('div','sh'); const h = el('div'); h.append(el('h2',null,'Hvad har rykket sig siden sidst?'), el('div','sub', 'Sammenlignet med opdateringen '+fd(PREV.asof)+' → nu ('+fd(DATA.asof)+'). Klik på en bjælke for at se pakkerne.'));
  sh.appendChild(h); sec.appendChild(sh);
  const idx = PK.map((_,i)=>i), cur = i => S[PK[i][4]][0];
  const nDel = idx.filter(i=>cur(i)==='leveret' && prevKey(i)!=='leveret').length;
  const nFirst = idx.filter(i=>['venter','aldrig'].includes(prevKey(i)) && !['venter','aldrig','uden'].includes(cur(i))).length;
  const nUnstuck = idx.filter(i=>['aldrig','stille'].includes(prevKey(i)) && !['aldrig','stille'].includes(cur(i))).length;
  const nNew = idx.filter(i=>prevKey(i)==='new').length;
  const nStuck = idx.filter(i=>['aldrig','stille'].includes(cur(i)) && prevKey(i)!==cur(i) && prevKey(i)!=='new').length;
  const tiles = el('div','tiles');
  const tile = (v, t, cls, go) => { const b = el('button','tile '+(cls||'')); b.append(el('b',null,(v>0&&cls==='good'?'+':'')+nf.format(v)), el('span',null,t)); b.addEventListener('click', go); tiles.appendChild(b); };
  tile(nDel, 'pakker er leveret siden sidst', 'good', ()=>openList({view:'alle', st:['leveret'], chg:true}));
  tile(nFirst, 'har fået første scan hos Bring', 'good', ()=>{ openList({view:'alle', chg:true}); });
  tile(nUnstuck, 'strandede eller stillestående er kommet videre', 'good', ()=>openList({view:'alle', chg:true}));
  tile(nStuck, 'er gået i stå siden sidst (aldrig scannet eller står stille)', nStuck?'bad':'', ()=>openList({view:'alle', st:['aldrig','stille'], chg:true}));
  tile(nNew, 'nye pakker sendt siden sidst', '', ()=>openList({view:'alle', prev:'new'}));
  sec.appendChild(tiles);
  const ORD = ['venter','aldrig','stille','paavej','klar','retur','uden','leveret','new'];
  const flow = el('div','flow');
  flow.append(el('div','hd','Status sidst'), el('div','hd','Status nu'), el('div','hd', ''));
  ORD.forEach(pk => {
    const g = idx.filter(i=>prevKey(i)===pk); if (!g.length) return;
    if (pk==='leveret' && g.every(i=>cur(i)==='leveret')) return;
    const lb = el('div','lb'); const dot = el('span','dot'); dot.style.cssText='width:10px;height:10px;border-radius:3px;flex:none;background:'+(pk==='new'?'#1f5fae':COL[pk]); const t = el('div'); t.append(document.createTextNode(pk==='new'?'Sendt siden sidst':SL(pk)));
    const moved = g.filter(i=>cur(i)!==pk).length; t.appendChild(el('small',null, pk==='new' ? 'nye pakker' : (moved ? nf.format(moved)+' har rykket sig' : 'ingen ændring')));
    lb.append(dot, t);
    const bar = el('div','bar');
    S.map(s=>s[0]).forEach(k => { const n = g.filter(i=>cur(i)===k).length; if (!n) return; const b = el('button'); b.style.flex = n+' 1 0'; b.style.background = COL[k]; if (n/g.length > 0.09) b.textContent = nf.format(n);
      b.addEventListener('mouseenter', e=>showTip(e, [el('b',null,(pk==='new'?'Sendt siden sidst':SL(pk))+' → '+SL(k)), document.createElement('br'), document.createTextNode(nf.format(n)+' pakker ('+pf(n/g.length)+')')]));
      b.addEventListener('mousemove', moveTip); b.addEventListener('mouseleave', hideTip);
      b.addEventListener('click', ()=>openList({view:'alle', st:[k], prev:pk})); bar.appendChild(b); });
    flow.append(lb, bar, el('div','n', nf.format(g.length)));
  });
  sec.appendChild(flow);
  const leg = el('div','flowleg'); S.forEach(s=>{ const sp = el('span'); const ii = el('i'); ii.style.background = COL[s[0]]; sp.append(ii, document.createTextNode(s[1])); leg.appendChild(sp); }); sec.appendChild(leg);
})();
(function(){
  const box = document.getElementById('cscard'); const H = PK.map((_,i)=>i).filter(i=>att[i]===2);
  const n = k => H.filter(i=>csMatch(i,k)).length; const ro = H.filter(i=>isRo(csOf(i))).length;
  const lead = el('div','lead'); lead.append(el('b',null,'Kundeservice'), el('span',null, nf.format(H.length)+' pakker kræver handling. Gensendt og kundedialog er tjekket i Shopify og Wilmo.'));
  box.appendChild(lead);
  const btn = (v, t, f) => { const b = el('button'); b.append(el('b',null,nf.format(v)), el('span',null,t)); b.addEventListener('click', f); box.appendChild(b); };
  btn(n('rs'), 'er allerede gensendt', ()=>openList({view:'handling', cs:'rs'}));
  btn(n('w'), 'har kundedialog i Wilmo', ()=>openList({view:'handling', cs:'w'}));
  btn(ro, 'hvor kunden selv har bestilt igen', ()=>openList({view:'handling', cs:'ro'}));
  btn(n('none'), 'uden gensendelse eller dialog – kontakt kunden proaktivt', ()=>openList({view:'handling', cs:'none'}));
})();
render();
})();
