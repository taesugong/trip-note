'use strict';
const idb=()=>new Promise((ok,no)=>{const r=indexedDB.open('trip-notebook',1);r.onupgradeneeded=()=>r.result.createObjectStore('d');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const store=async(mode,fn)=>{const db=await idb();return new Promise((ok,no)=>{const t=db.transaction('d',mode),q=fn(t.objectStore('d'));t.oncomplete=()=>ok(q.result);t.onerror=t.onabort=()=>no(t.error)})};
async function load(ev){const f=ev.target.files[0];if(!f)return;const m=document.getElementById('smsg');
 try{const d=JSON.parse(await f.text());if(d.type!=='trip-notebook'||!d.body)throw 0;
  await store('readwrite',s=>s.put(d,'trip'));if(navigator.storage&&navigator.storage.persist)navigator.storage.persist();location.hash='';location.reload()}
 catch(e){if(m)m.textContent='여행정보 파일이 아니거나 저장하지 못했습니다.';else alert('여행정보 파일이 아니거나 저장하지 못했습니다.')}}
function start(DATA){

const ids=[...document.querySelectorAll('.panel')].map(p=>p.id.slice(2));
function today(){const s=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh'}).format(new Date());const d=s.slice(8);return s.startsWith('2026-12-')&&ids.includes('d'+d)?'d'+d:'sum'}
function show(){let k=location.hash.slice(1);if(!ids.includes(k))k=today();
document.querySelectorAll('.panel').forEach(p=>p.hidden=p.id!=='p-'+k);
document.querySelectorAll('nav a').forEach(a=>a.getAttribute('href')==='#'+k?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));scrollTo(0,0)}
addEventListener('hashchange',show);show();
let saved={};try{saved=JSON.parse(localStorage.getItem('trip-check'))||{}}catch(e){}
document.querySelectorAll('input[data-k]').forEach(c=>{c.checked=!!saved[c.dataset.k];c.onchange=()=>{saved[c.dataset.k]=c.checked;try{localStorage.setItem('trip-check',JSON.stringify(saved))}catch(e){}}});
document.querySelectorAll('.copy').forEach(b=>b.onclick=()=>navigator.clipboard.writeText(b.dataset.c).then(()=>b.textContent='복사됨').catch(()=>b.textContent='길게 눌러 복사하세요'));

const CATS=DATA.cats,RATE=53000,$=id=>document.getElementById(id);
const COLOR={'항공':'#4e79a7','숙박':'#9c6ade','교통':'#f28e2b','식사':'#e15759','스파·관광':'#1fa39a','쇼핑':'#d4a017','보험·통신':'#59a14f','기타':'#8c8c8c'};
let items=[],edit=null,col=null,preOpen=false,budOpen=false,scope=null,opened=null,cur='vnd',cat='식사',pay='현금';
try{pay=localStorage.getItem('trip-pay')||pay}catch(e){}
const isPre=e=>String(e.id).startsWith('seed');
const won=n=>Math.round(n).toLocaleString('ko-KR')+'원';
const kd=n=>(n/1000).toLocaleString('ko-KR')+'k';
const krw=e=>e.cur==='krw'?e.amt:Math.round(e.amt*RATE/1e6);
const sum=a=>a.reduce((s,e)=>s+krw(e),0);
const el=(t,c,x)=>{const n=document.createElement(t);if(c)n.className=c;if(x!=null)n.textContent=x;return n};
const today2=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh'}).format(new Date());

$('p-money').innerHTML=`<h2>경비<span>2인 · 100만동 = 53,000원</span></h2><p id="dbmsg" class="card warn">지출 내역을 불러오는 중입니다.</p>
<form id="f" class="card"><h3 id="ftitle">지출 적기</h3>
<div class="seg" id="curs"><button type="button" data-k="vnd">베트남 동 (k)</button><button type="button" data-k="krw">한국 원</button></div>
<div class="unit"><input id="amt" inputmode="decimal" autocomplete="off" placeholder="금액" aria-label="금액" required><b id="suffix">k동</b></div>
<output id="pre" for="amt"></output>
<div class="chips" id="cats"></div>
<div class="seg" id="pays"><button type="button" data-k="현금">현금</button><button type="button" data-k="카드">카드</button></div>
<div class="two"><input id="what" placeholder="내용 (안 적어도 됨)" aria-label="내용"><input id="date" type="date" aria-label="날짜"></div>
<button class="main" id="save" disabled>저장</button> <button type="button" class="copy inline" id="cancel" hidden>수정 취소</button></form>
<div class="tiles" id="tiles"></div>
<section class="card"><h3>어디에 썼나</h3><div class="seg" id="scopes"><button type="button" data-k="mine">여행 중</button><button type="button" data-k="all">전체</button></div><div id="chart"></div></section>
<section class="card"><h3>지출 내역</h3><div id="list"></div></section>
<section class="card" id="sumbox"></section>
<section class="card"><h3>내보내기</h3><button type="button" class="copy inline" id="export">엑셀에 붙여넣게 복사</button> <button type="button" class="copy inline" id="file" hidden>엑셀용 파일(CSV) 받기</button><textarea id="dump" rows="6" hidden readonly aria-label="복사할 지출 내역"></textarea></section>`;

const press=(box,k)=>$(box).querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===k));
for(const [c] of CATS){const b=el('button',null,c);b.type='button';b.dataset.k=c;$('cats').append(b)}
const num=()=>{const v=$('amt').value;return cur==='vnd'?Math.round(parseFloat(v.split(',').join(''))*1000)||0:Number(v.replace(/[^0-9]/g,''))||0};
function preview(){const a=num();$('suffix').textContent=cur==='vnd'?'k동':'원';const d=Math.round(a*1e6/RATE/1000)*1000;
 $('pre').textContent=!a?(cur==='vnd'?'150 입력 = 150,000동':''):cur==='vnd'?'≈ '+won(a*RATE/1e6)+' ('+a.toLocaleString('ko-KR')+'동)':'≈ '+kd(d)+'동 ('+d.toLocaleString('ko-KR')+'동)'}
function commas(){const i=$('amt'),vnd=cur==='vnd',digits=t=>t.replace(vnd?/[^0-9.]/g:/[^0-9]/g,'');
 const left=digits(i.value.slice(0,i.selectionStart)).length,p=digits(i.value).split('.');
 let out=p[0].replace(/\B(?=(\d{3})+(?!\d))/g,',');if(p.length>1)out+='.'+p.slice(1).join('');
 i.value=out;let pos=0,n=0;while(pos<out.length&&n<left){if(out[pos]!==',')n++;pos++}
 if(document.activeElement===i)i.setSelectionRange(pos,pos);i.inputMode=vnd?'decimal':'numeric'}
function pick(){press('curs',cur);press('cats',cat);press('pays',pay)}
$('amt').oninput=()=>{commas();preview()};
$('curs').onclick=e=>{const k=e.target.dataset.k;if(k){cur=k;pick();commas();preview()}};
$('cats').onclick=e=>{const k=e.target.dataset.k;if(k){cat=k;pick()}};
$('pays').onclick=e=>{const k=e.target.dataset.k;if(k){pay=k;pick();try{localStorage.setItem('trip-pay',k)}catch(x){}}};
$('scopes').onclick=e=>{const k=e.target.dataset.k;if(k){scope=k;draw()}};

function tile(label,value,sub){const d=el('div','tile');d.append(el('small',null,label),el('b',null,value));if(sub)d.append(el('small',null,sub));return d}
function donut(list){const box=$('chart');box.textContent='';const total=sum(list);
 if(!total){box.append(el('p','memo','아직 적은 지출이 없습니다.'));return}
 const by=CATS.map(([c])=>[c,sum(list.filter(e=>e.cat===c))]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]);
 const NS='http://www.w3.org/2000/svg',sv=(t,a)=>{const n=document.createElementNS(NS,t);for(const k in a)n.setAttribute(k,a[k]);return n};
 const s=sv('svg',{viewBox:'0 0 42 42',class:'donut',role:'img','aria-label':'구분별 지출 비율'});let off=25;
 for(const [c,v] of by){const p=v/total*100;s.append(sv('circle',{cx:21,cy:21,r:15.915,fill:'none',stroke:COLOR[c]||'#888','stroke-width':7,'stroke-dasharray':p+' '+(100-p),'stroke-dashoffset':off}));off=(off-p+100)%100}
 const t=sv('text',{x:21,y:22.4,'text-anchor':'middle',class:'dt'});t.textContent=total>=1e4?(total/1e4).toLocaleString('ko-KR',{maximumFractionDigits:1})+'만원':won(total);s.append(t);box.append(s);
 for(const [c,v] of by){const r=el('div','leg'),i=el('i');i.style.background=COLOR[c]||'#888';r.append(i,el('span',null,c),el('span','pc',Math.round(v/total*100)+'%'),el('span','am',won(v)));box.append(r)}}

function row(e){const d=el('div','row'),head=el('button','line');head.type='button';
 const a=el('span'),i=el('i');i.style.background=COLOR[e.cat]||'#888';a.append(i,el('span',null,e.what));
 a.append(el('small',null,[e.cat,e.pay,e.note].filter(Boolean).join(' · ')));
 const b=el('span','r',won(krw(e)));if(e.cur==='vnd')b.append(el('small',null,kd(e.amt)+'동'));head.append(a,b);d.append(head);
 head.onclick=()=>{opened=opened===e.id?null:e.id;draw()};
 if(opened===e.id){const bar=el('div','acts'),m=el('button',null,'수정'),x=el('button',null,'삭제');m.type=x.type='button';
  m.onclick=()=>{edit=e.id;cur=e.cur;cat=e.cat;pay=e.pay||'';$('amt').value=e.cur==='vnd'?e.amt/1000:e.amt;$('date').value=e.date||'';$('what').value=e.what;pick();commas();preview();$('ftitle').textContent='지출 수정';$('cancel').hidden=false;$('f').scrollIntoView()};
  x.onclick=()=>{if(x.dataset.sure){col.doc(e.id).delete().catch(fail)}else{x.dataset.sure=1;x.textContent='한 번 더 누르면 삭제'}};
  bar.append(m,x);d.append(bar)}
 return d}
const newest=(a,b)=>(b.date||'').localeCompare(a.date||'')||(b.at||0)-(a.at||0);
function fold(title,open,on){const d=el('details');d.open=open;d.ontoggle=()=>on(d.open);d.append(el('summary',null,title));return d}
function draw(){
 const mine=items.filter(e=>!isPre(e)).sort(newest),old=items.filter(isPre).sort(newest);
 const T=sum(items),M=sum(mine),B=CATS.reduce((s,c)=>s+c[1],0),now=today2(),td=mine.filter(e=>e.date===now);
 const by=p=>sum(mine.filter(e=>e.pay===p));
 const tl=$('tiles');tl.textContent='';
 tl.append(tile('오늘',won(sum(td)),td.length+'건'),tile('여행 중 합계',won(M),'1인 '+won(M/2)),tile('현금',won(by('현금'))),tile('카드',won(by('카드'))));
 const sc=scope||(mine.length?'mine':'all');press('scopes',sc);donut(sc==='mine'?mine:items);
 const L=$('list');L.textContent='';
 if(!mine.length)L.append(el('p','memo','여행 중 지출을 적으면 날짜별로 모입니다.'));
 for(const day of [...new Set(mine.map(e=>e.date||''))]){const g=mine.filter(e=>(e.date||'')===day),h=el('h4');h.append(el('span',null,day?day.slice(5).replace('-','/'):'날짜 없음'),el('span',null,won(sum(g))));L.append(h);g.forEach(e=>L.append(row(e)))}
 if(old.length){const d=fold('예약·사전 결제 '+old.length+'건 · '+won(sum(old)),preOpen,v=>preOpen=v);old.forEach(e=>d.append(row(e)));L.append(d)}
 const S=$('sumbox');S.textContent='';S.append(el('h3',null,'전체 예산'));
 const meter=(label,used,bud)=>{const m=el('div','meter'),t=el('div');t.append(el('span',null,label),el('span',bud-used<0?'over':'',bud-used<0?won(used-bud)+' 초과':won(bud-used)+' 남음'));
  const bar=el('div','bar'),f=el('div');f.style.width=Math.min(100,bud?used/bud*100:used?100:0)+'%';if(used>bud)f.className='x';bar.append(f);m.append(t,bar,el('small',null,won(used)+' / '+won(bud)));return m};
 S.append(meter('합계 (예약 포함)',T,B));
 const d=fold('구분별로 보기',budOpen,v=>budOpen=v);for(const [c,b] of CATS){const u=sum(items.filter(e=>e.cat===c));if(u||b)d.append(meter(c,u,b))}S.append(d)}
function reset(){edit=null;$('amt').value='';$('what').value='';try{pay=localStorage.getItem('trip-pay')||'현금'}catch(e){pay='현금'}$('date').value=today2();$('ftitle').textContent='지출 적기';$('cancel').hidden=true;pick();preview()}
function fail(){const m=$('dbmsg');m.hidden=false;m.textContent='저장하지 못했습니다. 인터넷 연결이나 권한을 확인하고 다시 눌러 주세요.'}
reset();$('cancel').onclick=reset;
$('f').onsubmit=async ev=>{ev.preventDefault();if(!col)return;
 const amt=num();if(!amt){$('amt').focus();return}
 const old=edit?items.find(e=>e.id===edit)||{}:{};
 const d={amt,cur,cat,pay,date:$('date').value,what:$('what').value.trim()||cat,note:old.note||'',at:edit?old.at||0:Date.now()};
 const id=edit||'e'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);$('save').disabled=true;
 try{await col.doc(id).set(d);reset();$('dbmsg').hidden=true;$('save').textContent='저장됨 ✓';setTimeout(()=>$('save').textContent='저장',1200)}catch(e){fail()}$('save').disabled=false};
const sorted=()=>[...items].sort((a,b)=>(a.date||'').localeCompare(b.date||'')||(a.at||0)-(b.at||0));
const table=()=>[['날짜','구분','내용','금액(원)','금액(동)','원 환산','결제','메모','입력'],...sorted().map(e=>[e.date||'예약',e.cat,e.what,e.cur==='krw'?e.amt:'',e.cur==='vnd'?e.amt:'',krw(e),e.pay||'',e.note||'',isPre(e)?'사전':'직접'])];
const safe=v=>{const t=String(v).replace(/[\t\r\n]/g,' ');return /^[=+@-]/.test(t)?"'"+t:t};
$('export').onclick=()=>{const t=table().map(r=>r.map(safe).join('\t')).join('\n');
 const manual=()=>{const a=$('dump');a.hidden=false;a.value=t;a.select();$('export').textContent='아래 글자를 길게 눌러 복사하세요'};
 navigator.clipboard?navigator.clipboard.writeText(t).then(()=>$('export').textContent='복사됨 · 엑셀에 붙여넣기').catch(manual):manual()};
let dl=null;
$('file').onclick=async()=>{const csv='\ufeff'+table().map(r=>r.map(v=>'"'+safe(v).replace(/"/g,'""')+'"').join(',')).join('\r\n');
 try{await dl.save({filename:'vietnam-expenses.csv',data:csv});$('file').textContent='파일 저장 요청됨'}catch(e){$('file').textContent='저장하지 못했습니다. 복사를 이용하세요'}};
const KEY='trip-expenses';let mode='';
const readL=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(e){return {}}};
const writeL=o=>{localStorage.setItem(KEY,JSON.stringify(o));items=Object.entries(o).map(([id,d])=>({...d,id}));draw()};
const local={doc:id=>({set:async d=>{const o=readL();o[id]=d;writeL(o)},delete:async()=>{const o=readL();delete o[id];writeL(o)}})};
const say=t=>{const m=$('dbmsg');m.hidden=!t;m.textContent=t||''};
function useLocal(){if(mode)return;mode='local';col=local;
 try{localStorage.setItem(KEY+'-test','1');localStorage.removeItem(KEY+'-test')}catch(e){say('이 브라우저에서는 저장할 수 없습니다. 일반 브라우저 창(시크릿 모드 아님)에서 열어 주세요.');return}
 say('이 휴대폰에만 저장합니다. 브라우저 기록을 지우면 사라질 수 있으니 자주 내보내 두세요.');
 $('save').disabled=false;writeL(readL())}
async function useDb(db){mode='db';col=db.collection('expenses');say('지출 내역을 불러오는 중입니다.');
 col.onSnapshot(q=>{items=q.docs.map(d=>({...d.data(),id:d.id}));say('');$('save').disabled=false;draw()},()=>say('지출 내역을 불러오지 못했습니다. 편집 권한이 있는 계정으로 로그인해서 새로고침해 주세요.'));
 const o=readL();for(const [id,d] of Object.entries(o)){try{await col.doc(id).set(d);delete o[id];localStorage.setItem(KEY,JSON.stringify(o))}catch(e){break}}}
try{if(!localStorage.getItem(KEY))localStorage.setItem(KEY,JSON.stringify(DATA.seeds))}catch(e){}
dl={save:async({filename,data})=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'text/csv;charset=utf-8'}));a.download=filename;document.body.append(a);a.click();a.remove()}};$('file').hidden=false;
(async()=>{if(!window.claude){useLocal();return}
 const t=setTimeout(useLocal,5000);
 window.claude.use('downloads').then(d=>{if(d){dl=d;$('file').hidden=false}});
 const db=await window.claude.use('db');clearTimeout(t);if(db)useDb(db);else useLocal()})();


}
function vouchers(DATA){const VD=DATA.vouchers,LK=DATA.link,vw=document.getElementById('vw'),vb=document.getElementById('vb');
 const hide=()=>{vw.hidden=true;vb.textContent='';document.body.style.overflow=''};
 document.addEventListener('click',ev=>{const b=ev.target.closest('[data-v]');if(!b)return;vb.textContent='';
  for(const k of (LK[b.dataset.v]||[b.dataset.v]).filter(k=>VD[k])){const h=document.createElement('h4');h.textContent=VD[k].t;vb.append(h);
   for(const [c,src] of VD[k].i){if(c){const p=document.createElement('p');p.textContent=c;vb.append(p)}const i=document.createElement('img');i.src=src;i.alt=VD[k].t;i.onclick=()=>i.classList.toggle('zoom');vb.append(i)}}
  history.pushState({v:1},'');vw.hidden=false;vw.scrollTop=0;document.body.style.overflow='hidden'});
 document.getElementById('vx').onclick=()=>history.back();addEventListener('popstate',hide)}
(async()=>{if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
 let DATA=null;try{DATA=await store('readonly',s=>s.get('trip'))}catch(e){}
 if(!DATA){document.getElementById('start').hidden=false;document.getElementById('first').onchange=load;return}
 const root=document.getElementById('root');root.innerHTML=DATA.body+'<div id="vw" hidden><div class="top"><h3>바우처</h3><button type="button" id="vx">닫기</button></div><div id="vb"></div></div>';
 const l=document.createElement('label');l.className='reload';l.textContent='새 여행정보 파일 불러오기';const i=document.createElement('input');i.type='file';i.id='again';i.accept='.json,application/json';i.onchange=load;l.append(i);
 document.getElementById('p-sum').append(l);start(DATA);vouchers(DATA)})();
