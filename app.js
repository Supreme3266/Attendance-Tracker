window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments)};

const K='attendance_v1',VER='2026-12-23 polish';
// ---- Input safety: everything loaded from storage, GitHub or a pasted backup is checked here first ----
const RID=/^[A-Za-z0-9_-]{1,40}$/,RDT=/^\d{4}-\d{2}-\d{2}$/;
const cs=(v,n)=>typeof v==='string'?v.slice(0,n):'';
const cg=v=>{v=parseInt(v,10);return v>=1&&v<=99?v:75};
const cd=v=>typeof v==='string'&&RDT.test(v)?v:'';
const cn=v=>typeof v==='number'&&isFinite(v)?v:0;
const cSubs=a=>Array.isArray(a)?a.filter(s=>s&&typeof s.id==='string'&&RID.test(s.id)).slice(0,60).map(s=>({id:s.id,name:cs(s.name,40),goal:cg(s.goal)})):[];
const cRec=r=>{
  const o={};
  if(r&&typeof r==='object')for(const id in r){
    if(!RID.test(id))continue;
    const x=r[id],m={};
    if(x&&typeof x==='object')for(const k in x)if(RDT.test(k)&&typeof x[k]==='string'&&x[k].length===1&&'PAHSL'.includes(x[k]))m[k]=x[k];
    o[id]=m;
  }
  return o;
};
const cExams=a=>Array.isArray(a)?a.slice(0,60).map(x=>({name:cs(x&&x.name,40),d:cd(x&&x.d),t:cs(x&&x.t,20),done:!!(x&&x.done)})):[];
function clean(o){
  if(!o||typeof o!=='object'||!Array.isArray(o.subjects))return null;
  const r={subjects:cSubs(o.subjects),rec:cRec(o.rec),ts:cn(o.ts)};
  if(typeof o.sem==='string')r.sem=cs(o.sem,30);
  if(o.defGoal)r.defGoal=cg(o.defGoal);
  r.past=(Array.isArray(o.past)?o.past:[]).slice(0,40).filter(p=>p&&typeof p==='object').map(p=>({name:cs(p.name,30),subjects:cSubs(p.subjects),rec:cRec(p.rec),exams:cExams(p.exams),end:cd(p.end),v:p.v?3:0,ended:cn(p.ended)}));
  const b=o.brk;
  if(b&&typeof b==='object')r.brk={phase:b.phase==='holidays'?'holidays':'exams',prev:cs(b.prev,30),next:cs(b.next,30),end:cd(b.end),exams:cExams(b.exams),hol:(Array.isArray(b.hol)?b.hol:[]).slice(0,20).map(h=>({f:cd(h&&h.f),u:cd(h&&h.u),approx:!(h&&h.approx===false)})),keep:(Array.isArray(b.keep)?b.keep:[]).slice(0,60).map(s=>({name:cs(s&&s.name,40),goal:cg(s&&s.goal)})),arch:!!b.arch};
  return r;
}
let S=null;
try{S=JSON.parse(localStorage.getItem(K))}catch(e){}
S=clean(S)||{subjects:[],rec:{}};
const localSave=()=>{try{localStorage.setItem(K,JSON.stringify(S))}catch(e){}syncSum()};
let gh={},syncMsg='',pt;
try{gh=JSON.parse(localStorage.getItem('att_gh'))||{}}catch(e){}
const save=()=>{S.ts=Date.now();localSave();clearTimeout(pt);if(gh.tok&&gh.gid)pt=setTimeout(push,1500)};
const esc=s=>String(s).replace(/[&<>"'`]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','`':'&#96;'}[c]));
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
let lastDate='',ip=null,allSubj=false,gcur='all',view='home',cur=null,sel=new Set(),ym=new Date();ym.setDate(1);
const app=document.getElementById('app');

function cnt(id){const r=S.rec[id]||{},c={P:0,A:0,H:0,S:0,L:0};for(const k in r)c[r[k]]++;return c}
const den=c=>c.P+c.A;
function stats(id){const c=cnt(id);return{p:c.P,t:den(c)}}
function advice(p,t,g){
  if(!t)return'No classes marked yet';
  if(p*100/t>=g){const b=Math.floor(p*100/g-t+1e-9);return b>0?'You can miss <b>'+b+'</b> more and stay at '+g+'%':'Right on target. Don\u2019t miss the next one.'}
  const n=Math.ceil((g*t-100*p)/(100-g)-1e-9);
  return'Attend <b>'+n+'</b> day'+(n>1?'s':'')+' in a row to reach '+g+'%';
}

function home(){
  if(S.brk)return brk();
  let P=0,T=0;S.subjects.forEach(s=>{const x=stats(s.id);P+=x.p;T+=x.t});
  let h=dl()+'<h1>Attendance</h1><div class="row" style="margin:2px 0 8px"><strong>'+esc(S.sem||'First semester')+'</strong><span><button class="ghost" data-rename>Rename</button> <button class="line" data-endsem>End semester</button></span></div><p class="sub num">'+(T?'Overall '+(P*100/T).toFixed(1)+'% \u00b7 '+P+' of '+T+' classes':'Add your subjects to get started')+'</p>';
  h+=alerts();
  if(!S.subjects.length)h+='<div class="card empty">No subjects yet. Add the first one below.</div>';
  S.subjects.forEach(s=>{
    const {p,t}=stats(s.id),pc=t?p*100/t:0;
    h+='<div class="card"><div class="row"><div><strong>'+esc(s.name)+'</strong><div class="msg num">'+p+' of '+t+' classes \u00b7 target '+s.goal+'%</div></div><div class="pct num">'+(t?Math.round(pc):'\u2013')+(t?'%':'')+'</div></div>'
    +'<div class="bar"><div class="fill'+(t&&pc<s.goal?' low':'')+'" style="width:'+pc+'%"></div><div class="tick" style="left:'+s.goal+'%"></div></div>'
    +'<div class="row"><div class="msg">'+(t&&pc<s.goal?'<b style="color:var(--bad)">Below minimum.</b> ':'')+advice(p,t,s.goal)+'</div><div><button class="ghost" data-edit="'+s.id+'">Edit</button></div></div></div>';
  });
  h+='<button style="width:100%" data-add>Add subject</button>'+(ip?'<button style="width:100%;margin-top:10px" data-inst>Install app</button>':'')+(S.past&&S.past.length?'<button class="line" style="width:100%;margin-top:10px" data-past>Past semesters &amp; calendar ('+S.past.length+')</button>':'')+'<button class="line" style="width:100%;margin-top:10px" data-alerts>Alerts &amp; reminders</button><button class="line" style="width:100%;margin-top:10px" data-data>Backup &amp; sync</button><button class="line" style="width:100%;margin-top:10px" data-fxopen>Theme: '+fxLabel()+'</button><p class="msg" style="text-align:center;margin-top:14px">Version '+VER+'</p><p class="msg" style="text-align:center">'+(gh.gid?'GitHub backup is on':'Tip: connect GitHub so your data is never lost')+'</p>';
  return h;
}

function mark(){
  if(S.brk)return paused();
  if(!S.subjects.length)return'<h1>Mark dates</h1><div class="card empty">Add a subject first, then come back to mark dates.<br><br><button data-go="home">Go to subjects</button></div>';
  if(!S.subjects.find(s=>s.id===cur))cur=S.subjects[0].id;
  const r=S.rec[cur]||{},y=ym.getFullYear(),m=ym.getMonth(),first=new Date(y,m,1).getDay(),dim=new Date(y,m+1,0).getDate(),today=iso(new Date());
  let h='<h1>Mark dates</h1><p class="sub">Tap several dates, then choose Present or Absent.</p><div class="chips">'
  +S.subjects.map(s=>'<button class="chip'+(s.id===cur?' on':'')+'" data-subj="'+s.id+'">'+esc(s.name)+'</button>').join('')+'</div>'
  +'<div class="card"><div class="row" style="margin-bottom:8px"><button class="line" data-mo="-1" aria-label="Previous month">\u2039</button><strong>'+ym.toLocaleString('en',{month:'long',year:'numeric'})+'</strong><button class="line" data-mo="1" aria-label="Next month">\u203a</button></div><div class="cal">'
  +['S','M','T','W','T','F','S'].map(d=>'<div class="dow">'+d+'</div>').join('')+'<div></div>'.repeat(first);
  for(let d=1;d<=dim;d++){
    const k=y+'-'+String(m+1).padStart(2,'0')+'-'+String(d).padStart(2,'0'),st=r[k]||'';
    h+='<button class="d '+st+(sel.has(k)?' sel':'')+(k===today?' today':'')+'" data-date="'+k+'" aria-pressed="'+sel.has(k)+'">'+d+(st?'<i>'+st+'</i>':'')+'</button>';
  }
  h+='</div><div class="legend">P present, A absent, H holiday, S sick leave, L leave. Underline marks today.</div>'
  +'<div class="acts"><button data-set="P"'+(sel.size?'':' disabled style="opacity:.4"')+'>Present</button><button class="bad" data-set="A"'+(sel.size?'':' disabled style="opacity:.4"')+'>Absent</button>'+['H:Holiday','S:Sick leave','L:Leave'].map(x=>'<button class="line" data-set="'+x[0]+'"'+(sel.size?'':' disabled style="opacity:.4"')+'>'+x.slice(2)+'</button>').join('')+'<button class="line" data-set="C"'+(sel.size?'':' disabled style="opacity:.4"')+'>Clear</button></div>'
  +'<label style="display:flex;gap:8px;align-items:center;margin-top:10px;color:var(--tx);font-size:15px"><input type="checkbox" style="width:auto" data-all'+(allSubj?' checked':'')+'> Apply to all subjects</label><div class="row" style="margin-top:8px"><span class="msg num">'+sel.size+' date'+(sel.size===1?'':'s')+' selected</span><button class="ghost" data-desel>Deselect all</button></div></div>';
  return h;
}

function graph(){
  if(S.brk)return paused();
  if(!S.subjects.length)return'<h1>Graph</h1><div class="card empty">Add a subject to see your attendance graph.</div>';
  if(gcur!=='all'&&!S.subjects.find(s=>s.id===gcur))gcur='all';
  const ids=gcur==='all'?S.subjects.map(s=>s.id):[gcur],c={P:0,A:0,H:0,S:0,L:0};
  ids.forEach(i=>{const x=cnt(i);for(const k in c)c[k]+=x[k]});
  const tot=c.P+c.A+c.H+c.S+c.L,d=den(c);
  const seg=[['P','Present','var(--pr)'],['A','Absent','var(--bad)'],['L','Leave','var(--lv)'],['S','Sick leave','var(--sk)'],['H','Holiday','var(--ho)']];
  const arc=(col,l,o)=>'<path d="M20 100A80 80 0 0 1 180 100" pathLength="100" fill="none" stroke="'+col+'" stroke-width="24" stroke-dasharray="'+l+' '+(100-l)+'" stroke-dashoffset="'+(-o)+'"/>';
  let off=0,svg=arc('var(--ac2)',100,0);
  seg.forEach(s=>{const l=tot?c[s[0]]*100/tot:0;if(l>0){svg+=arc(s[2],l,off);off+=l}});
  let h='<h1>Graph</h1><p class="sub">Share of all marked days</p><div class="chips"><button class="chip'+(gcur==='all'?' on':'')+'" data-gs="all">All subjects</button>'
  +S.subjects.map(s=>'<button class="chip'+(gcur===s.id?' on':'')+'" data-gs="'+s.id+'">'+esc(s.name)+'</button>').join('')+'</div>'
  +'<div class="card"><svg viewBox="0 0 200 112" style="width:100%;display:block" role="img" aria-label="Attendance arc">'+svg
  +'<text x="100" y="90" text-anchor="middle" font-size="30" font-weight="700" fill="var(--tx)">'+(d?Math.round(c.P*100/d)+'%':'\u2013')+'</text>'
  +'<text x="100" y="106" text-anchor="middle" font-size="9" fill="var(--mu)">attendance</text></svg>';
  seg.forEach(s=>{h+='<div class="row num" style="padding:6px 0;border-top:1px solid var(--bd)"><span style="display:flex;gap:8px;align-items:center"><i class="dot" style="background:'+s[2]+'"></i>'+s[1]+'</span><span>'+c[s[0]]+' day'+(c[s[0]]===1?'':'s')+' \u00b7 '+(tot?(c[s[0]]*100/tot).toFixed(1):'0.0')+'%</span></div>'});
  h+='<p class="legend">Attendance % = present \u00f7 (present + absent). Holidays, leave and sick leave are not counted.'+'</p></div>'
  +'<div class="card"><strong>To reach your minimum</strong>';
  ids.forEach(i=>{const s=S.subjects.find(x=>x.id===i),x=cnt(i);h+='<div class="msg" style="margin-top:8px">'+(ids.length>1?'<strong style="color:var(--tx)">'+esc(s.name)+'</strong> ('+s.goal+'%): ':'')+advice(x.P,den(x),s.goal)+'</div>'});
  return h+'</div>';
}

const FN='attendance-tracker.json';
const note=m=>{syncMsg=m;const e=document.getElementById('sm');if(e)e.textContent=m};
async function api(path,o){
  const r=await fetch('https://api.github.com'+path,Object.assign({},o,{headers:{Authorization:'Bearer '+gh.tok,Accept:'application/vnd.github+json','Content-Type':'application/json'}}));
  if(!r.ok)throw new Error('HTTP '+r.status);return r.json();
}
let nextPush=0;
async function push(){
  if(Date.now()<nextPush){clearTimeout(pt);pt=setTimeout(push,nextPush-Date.now()+100);return}
  nextPush=Date.now()+4000;
  try{note('Saving to GitHub\u2026');await api('/gists/'+gh.gid,{method:'PATCH',body:JSON.stringify({files:{[FN]:{content:JSON.stringify(S)}}})});note('Saved to GitHub \u2713')}
  catch(e){if(/HTTP (403|429)/.test(e.message))nextPush=Date.now()+5*60*1000;note('GitHub save failed ('+e.message+')')}
}
async function pull(){
  if(!gh.tok||!gh.gid)return;
  try{
    const g=await api('/gists/'+gh.gid),R=clean(JSON.parse(g.files[FN].content));
    if(R&&(R.ts||0)>(S.ts||0)){S=R;localSave();render();note('Loaded latest from GitHub \u2713')}
    else if(!R)note('GitHub data was not valid, so it was ignored');
    else if((R.ts||0)<(S.ts||0))push();
    else note('In sync with GitHub \u2713');
  }catch(e){note('GitHub sync failed ('+e.message+')')}
}
async function connect(tok){
  gh={tok};note('Connecting\u2026');
  try{
    const r0=await fetch('https://api.github.com/gists?per_page=100',{headers:{Authorization:'Bearer '+tok,Accept:'application/vnd.github+json'}});
    if(!r0.ok)throw new Error('HTTP '+r0.status);
    const sc=(r0.headers.get('x-oauth-scopes')||'').split(',').map(x=>x.trim()).filter(Boolean);
    if(sc.some(x=>x!=='gist')&&!confirm('This token can do more than save gists ('+sc.join(', ')+'). For safety, use a token with only the gist permission. Connect anyway?')){gh={};note('Not connected. Create a token with only the gist permission.');return}
    const list=await r0.json(),f=list.find(g=>g.files&&g.files[FN]);
    if(f){
      const g=await api('/gists/'+f.id),R=clean(JSON.parse(g.files[FN].content));gh.gid=f.id;
      if(R&&confirm('Found saved attendance on GitHub. OK = load it onto this device. Cancel = replace it with this device\u2019s data.')){S=R;localSave();note('Loaded from GitHub \u2713')}
      else{S.ts=Date.now();localSave();await push()}
    }else{
      const g=await api('/gists',{method:'POST',body:JSON.stringify({description:'Attendance tracker data',public:false,files:{[FN]:{content:JSON.stringify(S)}}})});
      gh.gid=g.id;note('Connected \u2713 your data is now backed up');
    }
    localStorage.setItem('att_gh',JSON.stringify(gh));render();
  }catch(e){gh={};note('Could not connect ('+e.message+'). Check the token has the gist permission.')}
}
function dataSheet(){
  const el=document.createElement('div');el.className='shade';
  const ta='width:100%;font:13px ui-monospace,Menlo,Consolas,monospace;font-variant-numeric:slashed-zero;padding:8px;border-radius:10px;border:1px solid var(--bd);background:var(--bg);color:var(--tx)';
  el.innerHTML='<div class="sheet" style="max-height:90vh;max-height:90svh;overflow:auto"><strong>Backup &amp; sync</strong>'
  +'<p class="msg" id="sm">'+(gh.gid?(syncMsg||'Connected to GitHub'):'Not connected to GitHub')+'</p>'
  +'<label for="tk">GitHub token (gist permission only)</label><input id="tk" type="password" autocomplete="off" placeholder="ghp_\u2026">'
  +'<div class="row" style="margin-top:8px;gap:8px"><button data-conn style="flex:1">'+(gh.gid?'Reconnect':'Connect GitHub')+'</button>'+(gh.gid?'<button class="line" data-sync>Sync now</button><button class="line" data-disc>Disconnect</button>':'')+'</div>'
  +'<label for="bk">Manual backup</label><textarea id="bk" rows="3" style="'+ta+'" placeholder="Tap Show backup to copy your data. Paste backup text here to restore."></textarea>'
  +'<div class="row" style="margin-top:8px;gap:8px;flex-wrap:wrap;justify-content:flex-start"><button class="line" data-show>Show backup</button><button class="line" data-dl>Download file</button><button class="line" data-rest>Restore</button></div>'
  +'<label for="fl">Restore from a downloaded file</label><input id="fl" type="file" accept=".json,application/json">'
  +'<div class="row" style="margin-top:14px"><button class="line" data-x style="flex:1">Close</button></div></div>';
  document.body.appendChild(el);
  const bk=el.querySelector('#bk');
  el.onchange=e=>{if(e.target.id==='fl'&&e.target.files[0]){const rd=new FileReader();rd.onload=()=>{bk.value=rd.result};rd.readAsText(e.target.files[0])}};
  el.onclick=e=>{
    const t=e.target;
    if(t===el||t.hasAttribute('data-x'))return el.remove();
    if(t.hasAttribute('data-conn')){const v=el.querySelector('#tk').value.trim();if(v)connect(v);else note('Paste your GitHub token first')}
    else if(t.hasAttribute('data-sync'))pull();
    else if(t.hasAttribute('data-disc')){gh={};try{localStorage.removeItem('att_gh')}catch(x){}note('Disconnected');render()}
    else if(t.hasAttribute('data-show')){bk.value=JSON.stringify(S);bk.focus();bk.select()}
    else if(t.hasAttribute('data-dl')){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:'application/json'}));a.download='attendance-backup.json';a.click()}
    else if(t.hasAttribute('data-rest')){
      try{if(bk.value.length>2e6)throw 0;const R=clean(JSON.parse(bk.value));if(!R)throw 0;if(confirm('Replace the data on this device with this backup?')){S=R;save();render();el.remove()}}
      catch(x){note('That backup text is not valid')}
    }
  };
}

const ORD=['First','Second','Third','Fourth','Fifth','Sixth','Seventh','Eighth'].map(x=>x+' semester');
function picker(id,val){
  const c=!ORD.includes(val);
  return '<select id="'+id+'" data-pick>'+ORD.map(o=>'<option'+(o===val?' selected':'')+'>'+o+'</option>').join('')+'<option value="__c"'+(c?' selected':'')+'>Custom name\u2026</option></select><input id="'+id+'c" maxlength="30" placeholder="Semester name" style="margin-top:8px;'+(c?'':'display:none')+'" value="'+(c?esc(val):'')+'">';
}
const pickVal=(el,id)=>{const v=el.querySelector('#'+id).value;return v==='__c'?el.querySelector('#'+id+'c').value.trim():v};
function shade(html){
  const el=document.createElement('div');el.className='shade';
  el.innerHTML='<div class="sheet" style="max-height:90vh;max-height:90svh;overflow:auto">'+html+'</div>';
  document.body.appendChild(el);
  const sh=el.firstChild,prev=document.activeElement;
  if(sh&&sh.setAttribute){sh.setAttribute('role','dialog');sh.setAttribute('aria-modal','true');sh.tabIndex=-1;sh.focus()}
  const rm=el.remove.bind(el);el.remove=()=>{rm();if(prev&&prev.focus&&document.contains(prev))prev.focus()};
  el.addEventListener('change',e=>{if(e.target.hasAttribute('data-pick'))el.querySelector('#'+e.target.id+'c').style.display=e.target.value==='__c'?'':'none'});
  return el;
}
function renameSheet(){
  const el=shade('<strong>Rename semester</strong><label>Semester name</label>'+picker('rn',S.sem||ORD[0])+'<div class="row" style="margin-top:16px;gap:8px"><button class="line" data-x>Cancel</button><button data-ok style="flex:1">Save</button></div>');
  el.onclick=e=>{
    const t=e.target;
    if(t===el||t.hasAttribute('data-x'))return el.remove();
    if(t.hasAttribute('data-ok')){const n=pickVal(el,'rn');if(!n){el.querySelector('#rnc').focus();return}S.sem=n;save();el.remove();render()}
  };
}
function endSheet(){
  const name0=S.sem||ORD[0],i=ORD.indexOf(name0);
  const W={step:1,end:iso(new Date()),ex:{},hol:false,rg:[{f:'',u:''}],ns:i+1<ORD.length?ORD[i+1]:'',keep:true,err:''};
  const el=shade('');
  const head=n=>'<strong>End '+esc(name0)+'</strong><p class="msg">Step '+n+' of 4</p>';
  const btns=(back,lbl)=>'<p class="msg" style="color:var(--bad)">'+esc(W.err)+'</p><div class="row" style="margin-top:8px;gap:8px">'+(back?'<button class="line" data-back>Back</button>':'<button class="line" data-x>Cancel</button>')+'<button data-next style="flex:1">'+lbl+'</button></div>';
  function draw(){
    let h='';
    if(W.step===1){
      h=head(1)+'<label style="margin-top:0">Semester end date</label><p class="msg" style="margin:0 0 8px">On which date does '+esc(name0)+' end?</p><input type="date" data-end value="'+W.end+'" aria-label="Semester end date">'+btns(false,'Next');
    }else if(W.step===2){
      h=head(2)+'<label style="margin-top:0">Date sheet (optional)</label><p class="msg" style="margin:0 0 8px">Add each subject\u2019s exam date. It is saved with this semester.</p>';
      if(!S.subjects.length)h+='<p class="msg">No subjects in this semester.</p>';
      S.subjects.forEach(x=>{const e=W.ex[x.id]||{};h+='<div style="margin-bottom:10px"><strong>'+esc(x.name)+'</strong><div class="row" style="gap:8px;margin-top:4px"><input type="date" data-ed="'+x.id+'" value="'+(e.d||'')+'" aria-label="Exam date for '+esc(x.name)+'"><input data-et="'+x.id+'" maxlength="20" placeholder="Time (optional)" value="'+esc(e.t||'')+'"></div></div>'});
      h+=btns(true,'Next');
    }else if(W.step===3){
      h=head(3)+'<label style="margin-top:0">Are there holidays after this semester?</label><div class="row" style="gap:8px"><button class="chip'+(W.hol?'':' on')+'" data-hol="0" style="flex:1">No</button><button class="chip'+(W.hol?' on':'')+'" data-hol="1" style="flex:1">Yes</button></div>';
      if(W.hol){
        W.rg.forEach((r,n)=>{h+='<div class="row" style="gap:8px;margin-top:8px"><input type="date" data-rf="'+n+'" value="'+r.f+'" aria-label="Holidays from"><input type="date" data-ru="'+n+'" value="'+r.u+'" aria-label="Holidays to"></div><label style="display:flex;gap:8px;align-items:center;margin:4px 0 0;color:var(--tx);font-size:14px"><input type="checkbox" style="width:auto" data-ra="'+n+'"'+(r.a!==false?' checked':'')+'> Approximate (not declared yet)</label>'});
        h+='<button class="ghost" data-more>+ Add another range</button><p class="msg" style="margin:4px 0 0">Not declared yet? Enter approximate dates. You can change them later.</p>';
      }
      h+=btns(true,'Next');
    }else{
      h=head(4)+'<label style="margin-top:0">Next semester (starts after exams and holidays)</label>'+picker('ns',W.ns)+'<label style="display:flex;gap:8px;align-items:center;color:var(--tx);font-size:15px"><input type="checkbox" id="keep" style="width:auto"'+(W.keep?' checked':'')+'> Keep the same subjects (attendance starts at zero)</label>'+btns(true,'End semester');
    }
    el.firstChild.innerHTML=h;
  }
  function finish(){
    W.keep=el.querySelector('#keep').checked;
    const name=pickVal(el,'ns');
    if(!name){W.ns='';W.err='Enter a name for the next semester.';draw();return}
    const exams=S.subjects.map(s=>({name:s.name,d:(W.ex[s.id]||{}).d||'',t:(W.ex[s.id]||{}).t||'',done:false})).filter(x=>x.d||x.t);
    const hol=W.hol?W.rg.filter(r=>r.f&&r.u).map(r=>({f:r.f,u:r.u,approx:r.a!==false})):[];
    const arch=S.subjects.length>0;
    if(arch)(S.past=S.past||[]).unshift({name:name0,subjects:S.subjects,rec:S.rec,exams:exams.map(x=>Object.assign({},x)),end:W.end,v:3,ended:Date.now()});
    S.brk={phase:exams.length?'exams':'holidays',prev:name0,next:name,end:W.end,exams,hol,keep:W.keep?S.subjects.map(s=>({name:s.name,goal:s.goal})):[],arch};
    S.subjects=[];S.rec={};cur=null;sel.clear();gcur='all';save();el.remove();view='home';render();
  }
  
  el.addEventListener('input',e=>{
    const t=e.target,d=t.dataset;
    if(d.ed!==undefined)(W.ex[d.ed]=W.ex[d.ed]||{}).d=t.value;
    else if(d.et!==undefined)(W.ex[d.et]=W.ex[d.et]||{}).t=t.value;
    else if(d.rf!==undefined)W.rg[+d.rf].f=t.value;
    else if(d.ru!==undefined)W.rg[+d.ru].u=t.value;
    else if(d.end!==undefined)W.end=t.value;
    else if(d.ra!==undefined)W.rg[+d.ra].a=t.checked;
  });
  el.onclick=e=>{
    const t=e.target.closest('button');
    if(e.target===el||(t&&t.hasAttribute('data-x')))return el.remove();
    if(!t)return;
    W.err='';
    if(t.hasAttribute('data-hol')){W.hol=t.dataset.hol==='1';draw()}
    else if(t.hasAttribute('data-more')){W.rg.push({f:'',u:''});draw()}
    else if(t.hasAttribute('data-back')){if(W.step===4){W.ns=pickVal(el,'ns');W.keep=el.querySelector('#keep').checked}W.step--;draw()}
    else if(t.hasAttribute('data-next')){
      if(W.step===1){if(!W.end){W.err='Pick the date the semester ends.';draw();return}W.step=2;draw()}
      else if(W.step===2){W.step=3;draw()}
      else if(W.step===3){
        if(W.hol&&W.rg.some(r=>(r.f||r.u)&&(!r.f||!r.u||r.f>r.u))){W.err='Pick a valid from and to date for each range, or leave a range empty.';draw();return}
        W.step=4;draw();
      }else finish();
    }
  };
  draw();
}

function pastSheet(){
  const cr=r=>{const c={P:0,A:0,H:0,S:0,L:0};for(const k in r)c[r[k]]++;return c};
  const exr=p=>p.exams&&p.exams.length?'<div class="msg" style="margin-top:8px"><strong style="color:var(--tx)">Date sheet</strong></div>'+p.exams.slice().sort((a,b)=>(a.d||'~').localeCompare(b.d||'~')).map(x=>'<div class="row num msg" style="padding:3px 0"><span>'+esc(x.name)+'</span><span>'+(x.d?new Date(x.d+'T00:00:00').toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'}):'')+(x.t?' \u00b7 '+esc(x.t):'')+'</span></div>').join(''):'';
  let h='<strong>Past semesters</strong>';
  S.past.forEach((p,n)=>{
    let P=0,T=0,rows='';
    p.subjects.forEach(s=>{const c=cr(p.rec[s.id]||{}),d=den(c);P+=c.P;T+=d;rows+='<div class="row num msg" style="padding:4px 0"><span>'+esc(s.name)+'</span><span>'+c.P+'/'+d+' \u00b7 '+(d?Math.round(c.P*100/d)+'%':'\u2013')+'</span></div>'});
    h+='<div class="card" style="margin-top:12px"><div class="row"><div><strong>'+esc(p.name)+'</strong><div class="msg">Ended '+new Date(p.end?p.end+'T00:00:00':p.ended).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'})+'</div></div><div class="pct num" style="font-size:26px">'+(T?Math.round(P*100/T)+'%':'\u2013')+'</div></div>'+rows+exr(p)+'<div class="row" style="margin-top:8px;flex-wrap:wrap;gap:8px"><button class="line" data-pview="'+n+'">Attendance &amp; calendar</button><button class="ghost" data-pdel="'+n+'">Delete</button></div></div>';
  });
  h+='<div class="row" style="margin-top:12px"><button class="line" data-x style="flex:1">Close</button></div>';
  const el=shade(h);
  el.onclick=e=>{
    const t=e.target;
    if(t===el||t.hasAttribute('data-x'))return el.remove();
    if(t.hasAttribute('data-pview'))return pastView(+t.getAttribute('data-pview'));
    if(t.hasAttribute('data-pdel')&&confirm('Delete this semester and its attendance?')){S.past.splice(+t.getAttribute('data-pdel'),1);save();el.remove();render();if(S.past.length)pastSheet()}
  };
}

const dd=s=>new Date(s+'T00:00:00');
const dfmt=s=>dd(s).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'});
const diff=s=>Math.round((dd(s)-dd(iso(new Date())))/864e5);
function startNext(){
  const b=S.brk;if(!b)return;
  if(b.arch&&S.past&&S.past[0])S.past[0].exams=b.exams;
  S.subjects=b.keep.map((s,n)=>({id:'s'+Date.now()+n,name:s.name,goal:s.goal}));
  S.rec={};S.sem=b.next;S.brk=null;cur=null;sel.clear();gcur='all';view='home';save();
}
function checkBreak(){
  const b=S.brk;if(!b||b.phase!=='holidays')return;
  const ends=b.hol.filter(r=>r.u).map(r=>r.u).sort();
  if(ends.length&&ends[ends.length-1]<iso(new Date()))startNext();
}
function paused(){
  return'<h1>Semester break</h1><div class="card empty">Marking is paused until '+esc(S.brk.next)+' starts.<br><br><button data-go="home">See the break plan</button></div>';
}
function brk(){
  const b=S.brk;
  if(b.phase==='exams'){
    let h=dl()+'<h1>Exams</h1><p class="sub">'+esc(b.prev)+' has ended'+(b.end?' on '+dfmt(b.end):'')+'. Tick each exam when it is done.</p>';
    const ord=b.exams.map((x,i)=>i).sort((a,c)=>(b.exams[a].d||'~').localeCompare(b.exams[c].d||'~'));
    if(!ord.length)h+='<div class="card empty">No exams added.</div>';
    ord.forEach(i=>{
      const x=b.exams[i],n=x.d?diff(x.d):null;
      const when=n===null?'No date set':n>1?'In '+n+' days':n===1?'Tomorrow':n===0?'Today':Math.abs(n)+(n===-1?' day':' days')+' ago';
      h+='<div class="card"'+(x.done?' style="opacity:.6"':'')+'><div class="row"><div><strong'+(x.done?' style="text-decoration:line-through"':'')+'>'+esc(x.name)+'</strong><div class="msg num">'+(x.done?'Done':(n!==null&&n>=0&&n<=1?'<b>'+when+'</b>':when))+(x.t?' \u00b7 '+esc(x.t):'')+'</div></div><div class="pct num" style="font-size:26px">'+(x.done?'\u2713':n!==null&&n>=0?n+'d':'')+'</div></div>'
       +'<div class="row" style="margin-top:10px;gap:8px"><input type="date" data-xd="'+i+'" value="'+(x.d||'')+'" aria-label="Exam date for '+esc(x.name)+'"><label style="display:flex;gap:8px;align-items:center;margin:0;color:var(--tx);font-size:15px;white-space:nowrap"><input type="checkbox" style="width:auto" data-xk="'+i+'"'+(x.done?' checked':'')+'> Done</label></div></div>';
    });
    return h+'<button class="line" style="width:100%" data-skipex>Skip to holidays</button>'+lastBtn()+'<p class="msg" style="text-align:center">'+esc(b.next)+' starts after the holidays.</p>';
  }
  const ends=b.hol.filter(r=>r.u).map(r=>r.u).sort(),last=ends[ends.length-1],n=last?diff(last):null;
  let h=dl()+'<h1>Holidays</h1><p class="sub num">'+(last?(n>=0?'Holidays are going on. '+(n===0?'The last day is today.':n+' day'+(n===1?'':'s')+' left, until '+dfmt(last)+'.'):'Holidays ended on '+dfmt(last)+'.'):'Holidays are going on. No dates set yet.')+'</p>';
  if(b.hol.some(r=>r.approx))h+='<div class="card"><strong>Approximate dates</strong><div class="msg">Update them when your college announces the real holidays.</div></div>';
  b.hol.forEach((r,i)=>{h+='<div class="card"><div class="row" style="gap:8px"><input type="date" data-hf="'+i+'" value="'+r.f+'" aria-label="Holidays from"><input type="date" data-hu="'+i+'" value="'+r.u+'" aria-label="Holidays to"></div><div class="row" style="margin-top:8px"><label style="display:flex;gap:8px;align-items:center;margin:0;color:var(--tx);font-size:15px"><input type="checkbox" style="width:auto" data-ha="'+i+'"'+(r.approx?'':' checked')+'> Confirmed by college</label><button class="ghost" data-hdel="'+i+'">Remove</button></div></div>'});
  h+='<button class="line" style="width:100%;margin-bottom:10px" data-hadd>+ Add holiday range</button><button style="width:100%" data-startnext>Start '+esc(b.next)+' now</button>';
  if(b.exams.length)h+='<button class="ghost" style="width:100%;margin-top:6px" data-backex>Back to exams</button>';
  return h+lastBtn()+'<p class="msg" style="text-align:center">'+esc(b.next)+' starts on its own after the last holiday day.</p>';
}
document.addEventListener('change',e=>{
  const t=e.target,b=S.brk;if(!b||t.closest('.shade'))return;
  const D=t.dataset;
  if(D.xd!==undefined){b.exams[+D.xd].d=t.value;save();render()}
  else if(D.xk!==undefined){b.exams[+D.xk].done=t.checked;if(b.exams.every(x=>x.done))b.phase='holidays';save();render()}
  else if(D.hf!==undefined){b.hol[+D.hf].f=t.value;save();render()}
  else if(D.hu!==undefined){b.hol[+D.hu].u=t.value;save();render()}
  else if(D.ha!==undefined){b.hol[+D.ha].approx=!t.checked;save();render()}
});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){checkBreak();render();applyFx()}});

const FXK='att_fx';
let fxPref='auto';try{fxPref=localStorage.getItem(FXK)||'auto'}catch(e){}
if(fxPref!=='auto'&&fxPref!=='off'&&!/^[sf]:/.test(fxPref))fxPref='auto';
// Hindu / Sikh lunar festival dates, 2026-2030 (a few later ones are estimates; the window absorbs a day or two)
const HD={
  holi:['2026-03-04','2027-03-22','2028-03-11','2029-03-01','2030-03-20'],
  shivratri:['2026-02-15','2027-03-06','2028-02-23','2029-02-11','2030-03-02'],
  rakhi:['2026-08-28','2027-08-17','2028-08-05','2029-08-23','2030-08-13'],
  janmashtami:['2026-09-04','2027-08-25','2028-08-13','2029-08-31','2030-08-21'],
  ganesh:['2026-09-14','2027-09-04','2028-08-23','2029-09-12','2030-09-01'],
  dussehra:['2026-10-20','2027-10-09','2028-09-27','2029-10-17','2030-10-06'],
  diwali:['2026-11-08','2027-10-29','2028-10-17','2029-11-05','2030-10-26'],
  gurpurab:['2026-11-24','2027-11-14','2028-11-02','2029-11-21','2030-11-10']
};
const pad=n=>String(n).padStart(2,'0');
const G=(mo,dy)=>y=>y+'-'+pad(mo)+'-'+pad(dy);
const H=k=>y=>HD[k][y-2026];
function easter(y){const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),mo=Math.floor((h+l-7*m+114)/31),dy=(h+l-7*m+114)%31+1;return y+'-'+pad(mo)+'-'+pad(dy)}
const blackFriday=y=>{const w=new Date(y,10,1).getDay();return y+'-11-'+pad(1+((4-w+7)%7)+22)};
// b = days before, a = days after the main day that the theme shows
const FEST=[
  {k:'newyear',n:'Happy New Year',l:'New Year',b:1,a:1,m:G(1,1),e:['🎆','🎉','✨']},
  {k:'lohri',n:'Happy Lohri & Makar Sankranti',l:'Lohri',b:1,a:1,m:G(1,14),e:['🪁','🔥','✨']},
  {k:'republic',n:'Happy Republic Day',l:'Republic Day',b:2,a:0,m:G(1,26),e:['🇮🇳']},
  {k:'valentine',n:'Happy Valentine\u2019s Day',l:'Valentine\u2019s',b:3,a:0,m:G(2,14),e:['❤️','💖','🌹']},
  {k:'shivratri',n:'Happy Maha Shivratri (Herath)',l:'Shivratri',b:2,a:1,m:H('shivratri'),e:['🔱','🌙','🙏']},
  {k:'holi',n:'Happy Holi',l:'Holi',b:3,a:1,m:H('holi')},
  {k:'easter',n:'Happy Easter',l:'Easter',b:3,a:1,m:easter,e:['🐣','🥚','🌷']},
  {k:'baisakhi',n:'Happy Baisakhi',l:'Baisakhi',b:1,a:1,m:G(4,13),e:['🌾','🥁','✨']},
  {k:'rakhi',n:'Happy Raksha Bandhan',l:'Raksha Bandhan',b:3,a:1,m:H('rakhi'),e:['🌸','🎀','✨']},
  {k:'independence',n:'Happy Independence Day',l:'Independence Day',b:3,a:0,m:G(8,15),e:['🇮🇳']},
  {k:'janmashtami',n:'Happy Janmashtami',l:'Janmashtami',b:2,a:1,m:H('janmashtami'),e:['🦚','🎶','✨']},
  {k:'ganesh',n:'Ganpati Bappa Morya',l:'Ganesh Chaturthi',b:3,a:3,m:H('ganesh'),e:['🌺','🪔','🙏']},
  {k:'dussehra',n:'Happy Dussehra',l:'Dussehra',b:3,a:1,m:H('dussehra'),e:['🏹','🔥','✨']},
  {k:'halloween',n:'Happy Halloween',l:'Halloween',b:3,a:0,m:G(10,31),e:['🎃','👻','🦇']},
  {k:'diwali',n:'Happy Diwali',l:'Diwali',b:2,a:2,m:H('diwali')},
  {k:'gurpurab',n:'Happy Guru Nanak Jayanti',l:'Gurpurab',b:2,a:1,m:H('gurpurab'),e:['🪔','🙏','✨']},
  {k:'blackfriday',n:'Black Friday',l:'Black Friday',b:2,a:3,m:blackFriday,e:['🏷️','💸','🛍️']},
  {k:'christmas',n:'Merry Christmas',l:'Christmas',b:7,a:1,m:G(12,25)}
];
const ISL=[
  {k:'ramadan',n:'Ramadan Mubarak',l:'Ramadan'},
  {k:'eid',n:'Eid Mubarak',l:'Eid al-Fitr'},
  {k:'adha',n:'Eid al-Adha Mubarak',l:'Eid al-Adha'},
  {k:'milad',n:'Eid Milad-un-Nabi',l:'Milad-un-Nabi'}
];
const ALLF=FEST.concat(ISL);
function hij(d){
  try{const p=new Intl.DateTimeFormat('en-u-ca-islamic-umalqura',{day:'numeric',month:'numeric'}).formatToParts(d);
    return{m:+p.find(x=>x.type==='month').value,d:+p.find(x=>x.type==='day').value}}catch(e){return null}
}
const islOf=h=>!h?null:h.m===9&&h.d<=7?ISL[0]:(h.m===9&&h.d>=28)||(h.m===10&&h.d<=3)?ISL[1]:h.m===12&&h.d>=8&&h.d<=13?ISL[2]:h.m===3&&h.d>=10&&h.d<=14?ISL[3]:null;
function festOf(d){
  const t0=new Date(d.getFullYear(),d.getMonth(),d.getDate());
  let best=null,bd=99;
  FEST.forEach(F=>[d.getFullYear(),d.getFullYear()+1].forEach(y=>{
    const m=F.m(y);if(!m)return;
    const dl=Math.round((t0-new Date(m+'T00:00:00'))/864e5);
    if(dl>=-F.b&&dl<=F.a&&Math.abs(dl)<bd){bd=Math.abs(dl);best=F}
  }));
  const I=islOf(hij(d));
  return I&&bd>0?I:best;
}
const seasonOf=d=>{const m=d.getMonth()+1;return m>=11||m<=2?'winter':m<=5?'spring':m<=8?'summer':'autumn'};
function fxNow(){
  const d=new Date();
  if(fxPref==='off')return{};
  const t=fxPref.split(':'),k=t[1];
  if(t[0]==='s')return{s:k};
  if(t[0]==='f')return{s:seasonOf(d),f:ALLF.find(x=>x.k===k)};
  return{s:seasonOf(d),f:festOf(d)};
}
function Q(n){return Math.max(3,Math.round(n*((navigator.hardwareConcurrency||8)<=4?.6:1)))}
const rnd=(a,b)=>a+Math.random()*(b-a);
const pick=a=>a[Math.floor(rnd(0,a.length))];
const fall=(c,n,cols,a,b)=>Array.from({length:Q(n)},()=>{const s=rnd(a,b).toFixed(1);return'<i class="'+c+'" style="left:'+rnd(0,100).toFixed(1)+'%;width:'+s+'px;height:'+s+'px;background:'+pick(cols)+';--dx:'+rnd(-50,50).toFixed(0)+'px;animation-duration:'+rnd(9,20).toFixed(1)+'s;animation-delay:-'+rnd(0,20).toFixed(1)+'s"></i>'}).join('');
const em=(a,n)=>Array.from({length:Q(n)},()=>'<i class="em" style="left:'+rnd(0,100).toFixed(1)+'%;font-size:'+rnd(16,26).toFixed(0)+'px;--dx:'+rnd(-40,40).toFixed(0)+'px;animation-duration:'+rnd(10,18).toFixed(1)+'s;animation-delay:-'+rnd(0,18).toFixed(1)+'s">'+pick(a)+'</i>').join('');
const sparks=n=>Array.from({length:Q(n)},()=>'<i class="sp" style="left:'+rnd(0,100).toFixed(1)+'%;--dx:'+rnd(-30,30).toFixed(0)+'px;animation-duration:'+rnd(6,13).toFixed(1)+'s;animation-delay:-'+rnd(0,13).toFixed(1)+'s"></i>').join('');
const stars=n=>Array.from({length:Q(n)},()=>'<i class="st" style="left:'+rnd(2,98).toFixed(1)+'%;top:'+rnd(4,70).toFixed(1)+'%;animation-delay:-'+rnd(0,3).toFixed(1)+'s"></i>').join('');
const blobs=n=>Array.from({length:Q(n)},()=>'<i class="blob" style="left:'+rnd(0,92).toFixed(0)+'%;background:'+pick(['#ff2d95','#ffd400','#00c2ff','#3ddc84','#ff7a00','#9b5cff'])+';--dx:'+rnd(-30,30).toFixed(0)+'px;animation-duration:'+rnd(7,14).toFixed(1)+'s;animation-delay:-'+rnd(0,14).toFixed(1)+'s"></i>').join('');
const lights=c=>'<div class="lights">'+Array.from({length:14},(_,i)=>'<b style="--c:'+c[i%c.length]+';animation-delay:-'+(i*.35).toFixed(2)+'s"></b>').join('')+'</div>';
const moon='<svg class="moon" width="46" height="46" viewBox="0 0 44 44" aria-hidden="true"><defs><mask id="mm"><rect width="44" height="44" fill="#fff"/><circle cx="29" cy="17" r="14" fill="#000"/></mask></defs><circle cx="22" cy="22" r="16" fill="#e8c35a" mask="url(#mm)"/></svg>';
const tree='<svg class="tree" width="60" height="82" viewBox="0 0 64 84" aria-hidden="true"><polygon points="32,6 52,34 12,34" fill="#2e7d32"/><polygon points="32,20 58,52 6,52" fill="#2e7d32"/><polygon points="32,36 62,72 2,72" fill="#2e7d32"/><rect x="28" y="72" width="8" height="10" fill="#6d4c41"/><polygon points="32,0 34,5 39,5 35,8 37,13 32,10 27,13 29,8 25,5 30,5" fill="#fdd835"/>'+[[26,30,'#e53935'],[38,46,'#fdd835'],[22,52,'#1e88e5'],[44,62,'#e53935'],[30,64,'#fdd835'],[14,68,'#fdd835']].map((o,i)=>'<circle class="tw" cx="'+o[0]+'" cy="'+o[1]+'" r="2.6" fill="'+o[2]+'" style="animation-delay:-'+(i*.4)+'s"/>').join('')+'</svg>';
const diyas='<div class="diyas">'+'<b></b>'.repeat(6)+'</div>';
const SEAS={
  winter:()=>fall('flake',13,['var(--fl)'],10,18)+fall('flake f2',9,['var(--fl)'],10,18),
  spring:()=>fall('pt',16,['#f7b6c8','#fbd3df','#ffffff'],8,13),
  summer:()=>'<div class="sun"></div>'+fall('mt',10,['#fff6c2'],3,5),
  autumn:()=>fall('lf',14,['#d9701f','#c0392b','#e0a526','#8c4a1f'],10,16)
};
// Physics rule: only things that really fall (snow, leaves, petals, confetti) fall.
// Hanging things (lanterns, garlands, flags, bells) hang from the top and sway.
// Standing things (diyas, pumpkins, eggs, tree, fire) sit at the bottom.
// Light things (hearts, ghosts, music, sparks) float up. Kites and bats fly across.
const CONF=['#e53935','#fdd835','#43a047','#1e88e5','#ec407a','#ff9800'];
const PINK=['#f7b6c8','#fbd3df','#ffffff'];
const R=(a,pos,cls)=>'<div class="erow '+pos+(cls?' '+cls:'')+'">'+a.map((x,i)=>'<span style="animation-delay:-'+(i*.5).toFixed(1)+'s">'+x+'</span>').join('')+'</div>';
const up=(a,n)=>Array.from({length:Q(n)},()=>'<i class="em up" style="left:'+rnd(0,100).toFixed(1)+'%;font-size:'+rnd(16,26).toFixed(0)+'px;--dx:'+rnd(-30,30).toFixed(0)+'px;animation-duration:'+rnd(8,15).toFixed(1)+'s;animation-delay:-'+rnd(0,15).toFixed(1)+'s">'+pick(a)+'</i>').join('');
const drift=(a,n)=>Array.from({length:Q(n)},()=>'<i class="dr" style="top:'+rnd(6,38).toFixed(0)+'%;--dy:'+rnd(-40,40).toFixed(0)+'px;font-size:'+rnd(22,32).toFixed(0)+'px;animation-duration:'+rnd(14,26).toFixed(1)+'s;animation-delay:-'+rnd(0,26).toFixed(1)+'s">'+pick(a)+'</i>').join('');
const pop=(a,n)=>Array.from({length:Q(n)},()=>'<i class="pop" style="left:'+rnd(6,90).toFixed(0)+'%;top:'+rnd(6,40).toFixed(0)+'%;font-size:'+rnd(26,40).toFixed(0)+'px;animation-delay:-'+rnd(0,2.6).toFixed(1)+'s">'+pick(a)+'</i>').join('');
const FLAGS=['🇮🇳','🇮🇳','🇮🇳','🇮🇳','🇮🇳','🇮🇳'];
const crescent=()=>moon+stars(14);
const STY={
  newyear:()=>pop(['🎆','🎇','✨'],5)+fall('cf',22,CONF,5,9),
  lohri:()=>drift(['🪁'],4)+R(['🔥','🔥','🔥'],'b','f')+sparks(10),
  republic:()=>'<div class="bar3"></div>'+R(FLAGS,'t','k'),
  independence:()=>'<div class="bar3"></div>'+R(FLAGS,'t','k')+drift(['🪁'],3),
  valentine:()=>up(['❤️','💖','💗'],12),
  shivratri:()=>moon+stars(12)+R(['🔔','🔱','🔔'],'t','w l'),
  holi:()=>'<div class="grp b">'+blobs(10)+'</div>',
  easter:()=>R(['🌷','🥚','🐣','🥚','🌷','🐇'],'b'),
  baisakhi:()=>R(['🌾','🌾','🌾','🌾','🌾','🌾','🌾'],'b'),
  rakhi:()=>R(['🎀','🌸','🎀','🌸','🎀'],'t','w')+fall('pt',9,PINK,8,13),
  janmashtami:()=>R(['🏺'],'t','w')+R(['🦚'],'b')+up(['🎶'],6),
  ganesh:()=>R(['🌼','🌺','🌼','🌺','🌼','🌺','🌼'],'t','w')+diyas,
  dussehra:()=>R(['🌼','🌼','🌼','🌼','🌼','🌼','🌼'],'t','w')+R(['🔥','🔥','🔥'],'b','f')+sparks(16),
  halloween:()=>R(['🕸️'],'t','l')+R(['🎃','🎃','🎃','🎃'],'b')+drift(['🦇'],4)+up(['👻'],3),
  diwali:()=>lights(['#ff9800','#ffc107','#ff5722','#ffeb3b'])+diyas+sparks(16)+pop(['🎆','✨'],3),
  gurpurab:()=>lights(['#ffd54f','#fff3b0','#ffb300'])+diyas+sparks(8),
  blackfriday:()=>R(['🏷️','🏷️','🏷️','🏷️','🏷️'],'t','w')+R(['🛍️','🛍️','🛍️'],'b'),
  christmas:()=>lights(['#e53935','#43a047','#fdd835','#1e88e5'])+tree+R(['🎁','🎁'],'b','r'),
  ramadan:()=>crescent()+R(['🏮','🏮','🏮'],'t','w l'),
  eid:()=>crescent()+R(['🏮','🏮','🏮'],'t','w l'),
  adha:crescent,
  milad:()=>crescent()+lights(['#2e7d32','#66bb6a','#ffffff'])
};
function applyFx(){
  const x=fxNow(),html=(x.s?'<div class="grp s">'+SEAS[x.s]()+'</div>':'')+(x.f?(STY[x.f.k]||(()=>''))():'');
  document.body.dataset.fx=x.f?x.f.k:'';
  document.body.dataset.top=/class="(lights|bar3|erow t)/.test(html)?'1':'';
  document.getElementById('fx').innerHTML=html;
}
const cap=s=>s[0].toUpperCase()+s.slice(1);
const fxLabel=()=>{if(fxPref==='auto')return'Auto';if(fxPref==='off')return'Off';const k=fxPref.slice(2);return fxPref[0]==='s'?cap(k):(ALLF.find(x=>x.k===k)||{l:k}).l};
const dl=()=>{const g=(fxNow().f||{}).n||'';return'<div class="msg num" style="margin-bottom:2px">'+esc(new Date().toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long',year:'numeric'}))+(g?' \u00b7 '+esc(g):'')+'</div>'};
function fxSheet(){
  const chip=(v,t)=>'<button class="chip'+(fxPref===v?' on':'')+'" style="white-space:normal;font-size:15px;padding:10px 8px;line-height:1.2" data-f="'+v+'">'+esc(t)+'</button>';
  const grid=h=>'<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px">'+h+'</div>';
  const el=shade('<strong>Theme</strong><p class="msg">Auto shows the season all month, and adds a festival for about a week around it. Tap any to preview.</p>'
    +grid(chip('auto','Auto (by date)')+chip('off','Off'))
    +'<label>Seasons</label>'+grid(['winter','spring','summer','autumn'].map(s=>chip('s:'+s,cap(s))).join(''))
    +'<label>Festivals</label>'+grid(ALLF.map(f=>chip('f:'+f.k,f.l)).join(''))
    +'<div class="row" style="margin-top:14px"><button class="line" data-x style="flex:1">Close</button></div>');
  el.onclick=e=>{
    const t=e.target.closest('button');
    if(e.target===el||(t&&t.hasAttribute('data-x'))){el.remove();render();return}
    if(t&&t.dataset.f){fxPref=t.dataset.f;try{localStorage.setItem(FXK,fxPref)}catch(x){}applyFx();el.querySelectorAll('[data-f]').forEach(b=>b.classList.toggle('on',b.dataset.f===fxPref))}
  };
}
function applyStatus(st){
  if(!sel.size||!S.subjects.length||S.brk)return;
  const ids=allSubj?S.subjects.map(s=>s.id):[cur];
  ids.forEach(i=>S.rec[i]=S.rec[i]||{});
  ids.forEach(i=>sel.forEach(k=>{st==='C'?delete S.rec[i][k]:S.rec[i][k]=st}));
  sel.clear();save();render();
}
function helpSheet(){
  const rows=[['1  2  3','Subjects, Mark dates, Graph'],['Arrow keys','Move around the calendar'],['Enter / Space','Select or unselect a date'],['Shift + click','Select a range of dates'],['P  A  H  S  L','Mark the selected dates Present, Absent, Holiday, Sick leave, Leave'],['C','Clear the selected dates'],['Page Up / Down','Previous or next month'],['Esc','Close a window, or clear the selection'],['?','Show this list']];
  const el=shade('<strong>Keyboard shortcuts</strong>'+rows.map(r=>'<div class="row" style="padding:7px 0;border-top:1px solid var(--bd);gap:12px;align-items:flex-start"><kbd>'+r[0]+'</kbd><span class="msg" style="text-align:right">'+r[1]+'</span></div>').join('')+'<div class="row" style="margin-top:14px"><button class="line" data-x style="flex:1">Close</button></div>');
  el.onclick=e=>{const t=e.target.closest('button');if(e.target===el||(t&&t.hasAttribute('data-x')))el.remove()};
}
document.addEventListener('keydown',e=>{
  const t=e.target,k=e.key;
  if(k==='Escape'){
    const sh=document.querySelectorAll('.shade');
    if(sh.length){sh[sh.length-1].click();e.preventDefault()}
    else if(sel.size){sel.clear();render()}
    return;
  }
  if(t.matches&&t.matches('.cal button.d')&&{ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7}[k]){
    const c=[...document.querySelectorAll('.cal button.d')],n=c[c.indexOf(t)+{ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7}[k]];
    if(n){n.focus();e.preventDefault()}
    return;
  }
  const typing=/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)||t.isContentEditable;
  if(typing||e.ctrlKey||e.metaKey||e.altKey||document.querySelector('.shade'))return;
  if(k==='1'||k==='2'||k==='3'){view=['home','mark','graph'][+k-1];render();return}
  if(k==='?'){helpSheet();return}
  if(view==='mark'&&!S.brk){
    if(k==='PageUp'||k==='PageDown'){ym.setMonth(ym.getMonth()+(k==='PageUp'?-1:1));render();e.preventDefault();return}
    const m={p:'P',a:'A',h:'H',s:'S',l:'L',c:'C'}[k.toLowerCase()];
    if(m)applyStatus(m);
  }
});
let dayK=iso(new Date());
setInterval(()=>{const k=iso(new Date());if(k!==dayK){dayK=k;applyFx();render()}},60000);

// One-time fix for people who ended a semester before exams/holidays existed:
// move them into the break (exam tracker or holidays) instead of the new semester.
const missingDays=(last,today)=>{if(!last)return 0;const t=new Date(today+'T00:00:00');let n=0;for(let d=new Date(last+'T00:00:00'),i=0;i<400;i++){d.setDate(d.getDate()+1);if(d>=t)break;if(d.getDay()!==0)n++}return n};
function lastMark(){let m='';for(const id in S.rec)for(const k in S.rec[id])if(k>m)m=k;return m}
function alerts(){
  if(S.brk||!S.subjects.length)return'';
  let h='';
  S.subjects.forEach(s=>{
    const x=stats(s.id);if(!x.t)return;
    const pc=x.p*100/x.t;
    if(pc<s.goal)h+='<div class="card" style="border-color:var(--bad)"><strong>'+esc(s.name)+' is below your minimum</strong><div class="msg num">'+pc.toFixed(1)+'% now, '+s.goal+'% needed. '+advice(x.p,x.t,s.goal)+'</div></div>';
    else if(Math.floor(x.p*100/s.goal-x.t+1e-9)<=0)h+='<div class="card"><strong>'+esc(s.name)+' is right at your minimum</strong><div class="msg">Missing the next class would drop it below '+s.goal+'%.</div></div>';
  });
  const miss=missingDays(lastMark(),iso(new Date()));
  if(miss>0)h+='<div class="card"><div class="row"><div><strong>'+miss+' day'+(miss>1?'s':'')+' not marked</strong><div class="msg">Last marked on '+dfmt(lastMark())+'. Holidays count too, so mark them as Holiday.</div></div><button class="line" data-go="mark">Mark now</button></div></div>';
  return h;
}
function syncSum(){
  try{
    const subs=(S.subjects||[]).map(s=>{const x=stats(s.id);return{n:s.name,g:s.goal,p:x.p,t:x.t}});
    const o=indexedDB.open('att',1);
    o.onupgradeneeded=()=>o.result.createObjectStore('kv');
    o.onsuccess=()=>{try{o.result.transaction('kv','readwrite').objectStore('kv').put({subs,last:lastMark(),off:!!S.brk},'sum')}catch(e){}};
  }catch(e){}
}
async function enableNotifs(setMsg){
  try{
    if(!('Notification' in window)||!('serviceWorker' in navigator)||location.protocol!=='https:'){setMsg('This browser or page does not support notifications.');return}
    const p=await Notification.requestPermission();
    if(p!=='granted'){setMsg('Not allowed. You can allow notifications in Chrome\u2019s site settings.');return}
    const reg=await navigator.serviceWorker.ready;
    syncSum();
    let bg=false;
    try{if('periodicSync' in reg){await reg.periodicSync.register('att-check',{minInterval:12*36e5});bg=true}}catch(e){}
    await reg.showNotification('Alerts are on',{body:'You will get a nudge if attendance drops below your minimum or days go unmarked.',icon:'icon-192.png',tag:'att-test'});
    setMsg(bg?'On. Chrome checks in the background now and then, but it decides the timing, so it is not guaranteed daily.':'Allowed, but background checks are not available here. Use the daily calendar reminder below for a reliable nudge.');
  }catch(e){setMsg('Could not turn on notifications ('+(e.message||e)+').')}
}
function dlIcs(hhmm){
  const t=(hhmm||'18:00').split(':').map(Number),n=new Date(),z=x=>String(x).padStart(2,'0');
  const loc=n.getFullYear()+z(n.getMonth()+1)+z(n.getDate())+'T'+z(t[0])+z(t[1])+'00';
  const st=n.getUTCFullYear()+z(n.getUTCMonth()+1)+z(n.getUTCDate())+'T'+z(n.getUTCHours())+z(n.getUTCMinutes())+z(n.getUTCSeconds())+'Z';
  const L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Attendance Tracker//EN','BEGIN:VEVENT','UID:att-daily-'+Date.now()+'@attendance-tracker','DTSTAMP:'+st,'DTSTART:'+loc,'DURATION:PT10M','RRULE:FREQ=DAILY','SUMMARY:Mark today\u2019s attendance','DESCRIPTION:Open the Attendance Tracker and mark today.','BEGIN:VALARM','TRIGGER:PT0M','ACTION:DISPLAY','DESCRIPTION:Mark today\u2019s attendance','END:VALARM','END:VEVENT','END:VCALENDAR'];
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([L.join('\r\n')],{type:'text/calendar'}));a.download='attendance-reminder.ics';a.click();
}
function alertsSheet(){
  const perm='Notification' in window?Notification.permission:'unsupported';
  const el=shade('<strong>Alerts &amp; reminders</strong>'
   +'<label for="dg">Minimum attendance for new subjects (%)</label><div class="row" style="gap:8px"><input id="dg" type="number" inputmode="numeric" min="1" max="99" value="'+(S.defGoal||75)+'"><button class="line" data-dg>Save</button></div><button class="ghost" data-dgall>Apply to all current subjects</button>'
   +'<label>Notifications</label><p class="msg" id="nm">'+(perm==='granted'?'Allowed.':perm==='denied'?'Blocked in Chrome\u2019s site settings.':'Not turned on yet.')+' You get a nudge if a subject drops below its minimum or days go unmarked.</p><button data-notif style="width:100%">Turn on notifications</button>'
   +'<label for="rt">Daily reminder</label><div class="row" style="gap:8px"><input id="rt" type="time" value="18:00"><button class="line" data-ics>Add to calendar</button></div><p class="msg">Adds a repeating \u201cmark today\u2019s attendance\u201d reminder to your calendar. Delete it from the calendar when the semester ends.</p>'
   +'<div class="row" style="margin-top:14px"><button class="line" data-x style="flex:1">Close</button></div>');
  const say=m=>{const n=el.querySelector('#nm');if(n)n.textContent=m};
  const goal=()=>Math.min(99,Math.max(1,parseInt(el.querySelector('#dg').value,10)||75));
  el.onclick=e=>{
    const t=e.target.closest('button');
    if(e.target===el||(t&&t.hasAttribute('data-x')))return el.remove();
    if(!t)return;
    if(t.hasAttribute('data-dg')){S.defGoal=goal();save();say('Saved. New subjects start at '+S.defGoal+'%.')}
    else if(t.hasAttribute('data-dgall')){if(confirm('Set every current subject to '+goal()+'%?')){S.defGoal=goal();S.subjects.forEach(s=>s.goal=S.defGoal);save();render();say('All subjects now need '+S.defGoal+'%.')}}
    else if(t.hasAttribute('data-notif'))enableNotifs(say);
    else if(t.hasAttribute('data-ics'))dlIcs(el.querySelector('#rt').value);
  };
}
const lastBtn=()=>S.past&&S.past[0]&&S.brk&&S.brk.arch?'<button class="line" style="width:100%;margin-top:10px" data-plast>Last semester &amp; calendar</button>':'';
function pastView(n){
  const p=S.past&&S.past[n];
  if(!p||!p.subjects.length)return;
  const V={sid:p.subjects[0].id,ym:null};
  const last=id=>{const k=Object.keys(p.rec[id]||{}).sort().pop(),d=k?new Date(k+'T00:00:00'):new Date();return new Date(d.getFullYear(),d.getMonth(),1)};
  V.ym=last(V.sid);
  const el=shade('');
  function draw(){
    const r=p.rec[V.sid]||{},c={P:0,A:0,H:0,S:0,L:0};
    for(const k in r)c[r[k]]++;
    const d=c.P+c.A,y=V.ym.getFullYear(),m=V.ym.getMonth(),first=V.ym.getDay(),dim=new Date(y,m+1,0).getDate();
    let h='<strong>'+esc(p.name)+'</strong><p class="msg">'+(p.end?'Ended '+dfmt(p.end):'')+'</p><div class="chips">'+p.subjects.map(s=>'<button class="chip'+(s.id===V.sid?' on':'')+'" data-sid="'+s.id+'">'+esc(s.name)+'</button>').join('')+'</div>'
      +'<div class="card"><div class="row"><span class="msg">Attendance</span><span class="pct num" style="font-size:28px">'+(d?Math.round(c.P*100/d)+'%':'\u2013')+'</span></div>';
    [['P','Present','var(--pr)'],['A','Absent','var(--bad)'],['L','Leave','var(--lv)'],['S','Sick leave','var(--sk)'],['H','Holiday','var(--ho)']].forEach(x=>{
      h+='<div class="row num" style="padding:5px 0;border-top:1px solid var(--bd)"><span style="display:flex;gap:8px;align-items:center"><i class="dot" style="background:'+x[2]+'"></i>'+x[1]+'</span><span>'+c[x[0]]+' day'+(c[x[0]]===1?'':'s')+'</span></div>';
    });
    h+='</div><div class="card"><div class="row" style="margin-bottom:8px"><button class="line" data-pm="-1" aria-label="Previous month">\u2039</button><strong>'+V.ym.toLocaleString('en',{month:'long',year:'numeric'})+'</strong><button class="line" data-pm="1" aria-label="Next month">\u203a</button></div><div class="cal">'
      +['S','M','T','W','T','F','S'].map(x=>'<div class="dow">'+x+'</div>').join('')+'<div></div>'.repeat(first);
    for(let i=1;i<=dim;i++){const k=y+'-'+pad(m+1)+'-'+pad(i),st=r[k]||'';h+='<div class="d '+st+'" style="display:flex;align-items:center;justify-content:center">'+i+(st?'<i>'+st+'</i>':'')+'</div>'}
    h+='</div><div class="legend">P present, A absent, H holiday, S sick leave, L leave.</div></div><div class="row" style="margin-top:12px"><button class="line" data-x style="flex:1">Close</button></div>';
    el.firstChild.innerHTML=h;
  }
  el.onclick=e=>{
    const t=e.target.closest('button');
    if(e.target===el||(t&&t.hasAttribute('data-x')))return el.remove();
    if(!t)return;
    if(t.dataset.sid){V.sid=t.dataset.sid;V.ym=last(V.sid);draw()}
    else if(t.dataset.pm){V.ym=new Date(V.ym.getFullYear(),V.ym.getMonth()+(+t.dataset.pm),1);draw()}
  };
  draw();
}
function migrate(){
  const p=S.past&&S.past[0];
  if(S.brk||!p||p.v)return;
  p.v=3;
  const today=iso(new Date());
  const fresh=Object.keys(S.rec||{}).every(k=>!Object.keys(S.rec[k]||{}).length);
  const recent=p.ended&&Date.now()-p.ended<90*864e5;
  if(fresh&&recent){
    const exams=(p.exams||[]).map(x=>({name:x.name,d:x.d||'',t:x.t||'',done:!!x.d&&x.d<today}));
    S.brk={phase:exams.length&&!exams.every(x=>x.done)?'exams':'holidays',prev:p.name,next:S.sem||'Next semester',end:p.end||'',exams,hol:[],keep:(S.subjects||[]).map(s=>({name:s.name,goal:s.goal})),arch:true};
    S.subjects=[];S.rec={};cur=null;sel.clear();gcur='all';
  }
  save();
}
function render(){
  const ae=document.activeElement;let q='';
  if(ae&&ae.attributes&&app.contains(ae)){const a=[...ae.attributes].find(x=>x.name.indexOf('data-')===0);if(a)q='['+a.name+'="'+CSS.escape(a.value)+'"]'}
  app.className='v-'+view;
  render0();
  if(q){const t=app.querySelector(q);if(t&&t.focus)t.focus()}
}
function render0(){
  migrate();
  app.innerHTML=view==='home'?home():view==='mark'?mark():graph();
  document.getElementById('t-graph').className=view==='graph'?'on':'';
  document.getElementById('t-home').className=view==='home'?'on':'';
  document.getElementById('t-mark').className=view==='mark'?'on':'';
}

function sheet(id){
  const s=S.subjects.find(x=>x.id===id)||{name:'',goal:S.defGoal||75};
  const el=document.createElement('div');el.className='shade';
  el.innerHTML='<div class="sheet" role="dialog" aria-label="Subject"><strong>'+(id?'Edit subject':'New subject')+'</strong>'
  +'<label for="sn">Subject name</label><input id="sn" maxlength="40" placeholder="e.g. DBMS" value="'+esc(s.name)+'">'
  +'<label for="sg">Minimum attendance (%)</label><input id="sg" type="number" inputmode="numeric" min="1" max="99" value="'+s.goal+'">'
  +'<div class="row" style="margin-top:16px;gap:8px"><button class="line" data-x>Cancel</button>'+(id?'<button class="bad" data-del>Delete</button>':'')+'<button data-ok style="flex:1">Save subject</button></div></div>';
  document.body.appendChild(el);
  el.querySelector('#sn').focus();
  el.onclick=e=>{
    const t=e.target;
    if(t===el||t.hasAttribute('data-x'))return el.remove();
    if(t.hasAttribute('data-del')){if(confirm('Delete '+s.name+' and all its attendance?')){S.subjects=S.subjects.filter(x=>x.id!==id);delete S.rec[id];save();el.remove();render()}return}
    if(t.hasAttribute('data-ok')){
      const n=el.querySelector('#sn').value.trim();let g=parseInt(el.querySelector('#sg').value,10);
      if(!n){el.querySelector('#sn').focus();return}
      g=Math.min(99,Math.max(1,isNaN(g)?75:g));
      if(id){s.name=n;s.goal=g}else{const ns={id:'s'+Date.now(),name:n,goal:g};S.subjects.push(ns);cur=cur||ns.id}
      save();el.remove();render();
    }
  };
}

document.addEventListener('click',e=>{
  const t=e.target.closest('button');if(!t||t.closest('.shade'))return;
  const D=t.dataset;
  if('go' in D){view=D.go;render()}
  else if('add' in D)sheet(null);
  else if('edit' in D)sheet(D.edit);
  else if('subj' in D){cur=D.subj;sel.clear();render()}
  else if('gs' in D){gcur=D.gs;render()}
  else if('data' in D)dataSheet();
  else if('inst' in D&&ip){ip.prompt();ip=null;render()}
  else if('rename' in D)renameSheet();
  else if('endsem' in D)endSheet();
  else if('past' in D)pastSheet();
  else if('fxopen' in D)fxSheet();
  else if('plast' in D)pastView(0);
  else if('alerts' in D)alertsSheet();
  else if('hadd' in D){S.brk.hol.push({f:'',u:'',approx:true});save();render()}
  else if('hdel' in D){S.brk.hol.splice(+D.hdel,1);save();render()}
  else if('skipex' in D){S.brk.phase='holidays';save();render()}
  else if('backex' in D){S.brk.phase='exams';save();render()}
  else if('startnext' in D){if(confirm('Start '+S.brk.next+' now?')){startNext();render()}}
  else if('mo' in D){ym.setMonth(ym.getMonth()+Number(D.mo));render()}
  else if('date' in D){
    if(e.shiftKey&&lastDate&&lastDate!==D.date){const a=new Date(lastDate+'T00:00:00'),b=new Date(D.date+'T00:00:00'),x=a<b?a:b,y=a<b?b:a;for(let d=new Date(x),i=0;d<=y&&i<400;i++,d.setDate(d.getDate()+1))sel.add(iso(d))}
    else sel.has(D.date)?sel.delete(D.date):sel.add(D.date);
    lastDate=D.date;render();
  }
  else if('desel' in D){sel.clear();render()}
  else if('set' in D&&sel.size){
    const ids=allSubj?S.subjects.map(s=>s.id):[cur];ids.forEach(i=>S.rec[i]=S.rec[i]||{});
    ids.forEach(i=>sel.forEach(k=>{D.set==='C'?delete S.rec[i][k]:S.rec[i][k]=D.set}));
    sel.clear();save();render();
  }
});
document.addEventListener('change',e=>{
  const t=e.target;
  if(t.hasAttribute('data-all'))allSubj=t.checked;
  else if(t.hasAttribute('data-sick')){S.sick=t.checked;save();render()}
});
checkBreak();
render();
syncSum();
applyFx();
pull();
try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist()}catch(e){}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();ip=e;render()});
window.addEventListener('appinstalled',()=>{ip=null;render()});
if('serviceWorker' in navigator&&location.protocol==='https:'){
  const had=!!navigator.serviceWorker.controller;let rl=false;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had&&!rl){rl=true;location.reload()}});
  window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
}
