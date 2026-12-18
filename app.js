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
const isPre=e=>e.pre!=null?e.pre:String(e.id).startsWith('seed');
let kind='trip';
const won=n=>Math.round(n).toLocaleString('ko-KR')+'원';
const kd=n=>(n/1000).toLocaleString('ko-KR')+'k';
const krw=e=>e.cur==='krw'?e.amt:Math.round(e.amt*RATE/1e6);
const sum=a=>a.reduce((s,e)=>s+krw(e),0);
const el=(t,c,x)=>{const n=document.createElement(t);if(c)n.className=c;if(x!=null)n.textContent=x;return n};
const today2=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh'}).format(new Date());

$('p-money').innerHTML=`<h2>경비<span>2인 · 100만동 = 53,000원</span></h2><p id="dbmsg" class="card warn">지출 내역을 불러오는 중입니다.</p>
<form id="f" class="card"><h3 id="ftitle">지출 적기</h3>
<div class="seg" id="kinds"><button type="button" data-k="trip">여행 중 지출</button><button type="button" data-k="pre">예약·사전 결제</button></div>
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
function pick(){press('kinds',kind);press('curs',cur);press('cats',cat);press('pays',pay)}
$('amt').oninput=()=>{commas();preview()};
$('kinds').onclick=e=>{const k=e.target.dataset.k;if(k){kind=k;pick()}};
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
  m.onclick=()=>{edit=e.id;kind=isPre(e)?'pre':'trip';cur=e.cur;cat=e.cat;pay=e.pay||'';$('amt').value=e.cur==='vnd'?e.amt/1000:e.amt;$('date').value=e.date||'';$('what').value=e.what;pick();commas();preview();$('ftitle').textContent='지출 수정';$('cancel').hidden=false;$('f').scrollIntoView()};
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
 {const d=fold('예약·사전 결제 '+old.length+'건 · '+won(sum(old)),preOpen,v=>preOpen=v),ad=el('button','copy inline','+ 사전 결제 추가');ad.type='button';ad.onclick=()=>{reset();kind='pre';pick();$('f').scrollIntoView();$('amt').focus()};d.append(el('p','memo','항목을 누르면 수정·삭제할 수 있습니다.'));old.forEach(e=>d.append(row(e)));d.append(ad);L.append(d)}
 const S=$('sumbox');S.textContent='';S.append(el('h3',null,'전체 예산'));
 const meter=(label,used,bud)=>{const m=el('div','meter'),t=el('div');t.append(el('span',null,label),el('span',bud-used<0?'over':'',bud-used<0?won(used-bud)+' 초과':won(bud-used)+' 남음'));
  const bar=el('div','bar'),f=el('div');f.style.width=Math.min(100,bud?used/bud*100:used?100:0)+'%';if(used>bud)f.className='x';bar.append(f);m.append(t,bar,el('small',null,won(used)+' / '+won(bud)));return m};
 S.append(meter('합계 (예약 포함)',T,B));
 const d=fold('구분별로 보기',budOpen,v=>budOpen=v);for(const [c,b] of CATS){const u=sum(items.filter(e=>e.cat===c));if(u||b)d.append(meter(c,u,b))}S.append(d)}
function reset(){edit=null;kind='trip';$('amt').value='';$('what').value='';try{pay=localStorage.getItem('trip-pay')||'현금'}catch(e){pay='현금'}$('date').value=today2();$('ftitle').textContent='지출 적기';$('cancel').hidden=true;pick();preview()}
function fail(){const m=$('dbmsg');m.hidden=false;m.textContent='저장하지 못했습니다. 인터넷 연결이나 권한을 확인하고 다시 눌러 주세요.'}
reset();$('cancel').onclick=reset;
$('f').onsubmit=async ev=>{ev.preventDefault();if(!col)return;
 const amt=num();if(!amt){$('amt').focus();return}
 const old=edit?items.find(e=>e.id===edit)||{}:{};
 const d={pre:kind==='pre',amt,cur,cat,pay,date:$('date').value,what:$('what').value.trim()||cat,note:old.note||'',at:edit?old.at||0:Date.now()};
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
(()=>{
const RIDE={'20':'픽업','21':'전용차','24':'선착장'};
const flights=(d,w)=>{for(const it of document.querySelectorAll('#p-d'+d+' .it')){const t=it.querySelector('.what');if(t&&t.textContent.includes(w))return [...it.querySelectorAll('[data-v]')]}return []};
const find=(d,w)=>{for(const it of document.querySelectorAll('#p-d'+d+' .it')){const t=it.querySelector('.what'),b=it.querySelector('[data-v]');if(t&&b&&t.textContent.includes(w))return b.dataset.v}return ''};
for(const id of ['sum','stay','move']){const panel=document.getElementById('p-'+id);if(!panel)continue;let sec=id;
 for(const n of panel.children){
  if(n.tagName==='H2'){const t=n.firstChild?n.firstChild.textContent:'';if(id==='sum')sec=t.startsWith('항공')?'flight':t.startsWith('숙소')?'stay':t.startsWith('이동')?'move':'';continue}
  if(n.tagName!=='SECTION')continue;const h=n.querySelector('h3');if(!h)continue;
  const title=h.textContent,m=/12\/(\d\d)/.exec(n.textContent),d=m&&m[1];let key='';
  let fl=[];if(sec==='flight')fl=title.startsWith('가는')?flights(20,'인천 출발'):title.startsWith('오는')?flights(26,'LJ132'):[];
  else if(sec==='stay')key=d?find(d,'체크인'):'';
  else if(sec==='move'){const hm=/12\/(\d\d)/.exec(title),day=hm&&hm[1];if(title.includes('항공'))fl=day==='20'?flights(20,'인천 출발'):flights(26,'LJ132');else key=RIDE[day]?find(day,RIDE[day]):''}
  const bar=document.createElement('div');bar.className='pbar';
  if(sec==='stay'){const c=n.querySelector('button.copy[data-c]'),name=title.replace(/^[①-⑨]\s*/,'').split('|')[0].trim(),a=document.createElement('a');
   a.className='map';a.textContent='구글지도';a.target='_blank';a.rel='noopener';a.href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(name+(c?' '+c.dataset.c:''));
   if(c)c.remove();bar.append(a)}
  for(const f of fl)bar.append(f.cloneNode(true));
  if(key){const b=document.createElement('button');b.type='button';b.className='vbtn has';b.dataset.v=key;b.textContent='바우처 보기';bar.append(b)}
  if(bar.children.length)n.append(bar)}}
if(window.vmark)window.vmark();
})();
(()=>{
const el=(t,c,x)=>{const n=document.createElement(t);if(c)n.className=c;if(x!=null)n.textContent=x;return n};
const DOW=['일','월','화','수','목','금','토'],HOLIDAY=['25'];
document.querySelectorAll('nav a[href^="#d"]').forEach(a=>{const d=a.getAttribute('href').slice(2),w=new Date(Date.UTC(2026,11,+d)).getUTCDay();
 a.textContent='';a.append(el('b',null,(d-19)+'일차'),el('span',null,'12/'+d+'('+DOW[w]+')'));if(w===0||HOLIDAY.includes(d))a.classList.add('red')});
const KEY='trip-plan';
let MENU={};try{MENU=JSON.parse(document.getElementById('menu-data').textContent)}catch(e){}
function menus(root){root.querySelectorAll('.body').forEach(b=>{const w=b.querySelector(':scope>.what');if(!w)return;const k=Object.keys(MENU).find(k=>w.textContent.includes(k));if(!k)return;
 const m=el('div','menu','추천: '+MENU[k]),after=[...b.querySelectorAll(':scope>.addr,:scope>.memo')].pop()||w;after.after(m)})}
const read=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(e){return {}}};
let warn=false;
const write=o=>{try{localStorage.setItem(KEY,JSON.stringify(o))}catch(e){if(!warn){warn=true;alert('이 브라우저에는 저장할 수 없어 닫으면 사라집니다.')}}};
const lines=n=>{const c=n.cloneNode(true);c.querySelectorAll('br').forEach(b=>b.replaceWith('\n'));return c.textContent};
const mins=t=>{const m=/(\d{1,2}):(\d{2})/.exec(t||'');return m?m[1]*60+ +m[2]:null};

const dlg=el('dialog','edit');
dlg.innerHTML='<form method="dialog"><h3 id="pt"></h3><label>시간<input id="pe-t" placeholder="예: 14:30"></label><label>일정<input id="pe-a" required></label><label>주소<input id="pe-s" placeholder="적으면 지도 버튼이 생깁니다"></label><label>지도 링크<input id="pe-l" inputmode="url" placeholder="구글지도 공유 링크 붙여넣기"></label><label>메모<textarea id="pe-m" rows="3"></textarea></label><label class="ck"><input type="checkbox" id="pe-k">놓치면 안 되는 일정 (노란 줄)</label><div class="two"><button type="button" class="copy" id="pe-x">취소</button><button class="main">저장</button></div></form>';
document.body.append(dlg);
const q=id=>dlg.querySelector('#'+id);let done=null;
q('pe-x').onclick=()=>dlg.close();
dlg.querySelector('form').onsubmit=()=>{done&&done()};

document.querySelectorAll('.panel[id^="p-d"]').forEach(panel=>{
 const day=panel.id.slice(2),ol=panel.querySelector(':scope>ol.tl');if(!ol)return;
 const base=[...ol.children].map(li=>{if(li.querySelector('details'))return {raw:li.innerHTML,t:''};
  const g=s=>li.querySelector(':scope>.body>'+s),map=g('a.map'),v=[...li.querySelectorAll(':scope>.body>.vbtn')],memo=g('.memo');
  return {t:li.querySelector('.time').textContent,a:g('.what').textContent,s:[...li.querySelectorAll(':scope>.body>.addr')].map(x=>x.textContent).join('\n'),m:memo?lines(memo):'',k:li.classList.contains('star'),map:map?map.getAttribute('href'):'',v:v.map(n=>n.outerHTML).join('')}});
 let list=read()[day]||base,editing=false;
 // 저장해 둔 수정본도 바우처 버튼과 저녁 후보 목록은 최신 내용을 따른다
 const rawBase=base.find(b=>b.raw);
 // 예전에는 삭제를 누르면 후보 목록 전체가 지워졌으므로 그 경우는 되살린다
 if(rawBase&&!list.some(x=>x.raw)){const at=list.findIndex(y=>mins(y.t)!=null&&mins(y.t)>=19*60);list=[...list];list.splice(at<0?list.length:at,0,rawBase)}
 list=list.map(x=>{if(x.raw)return rawBase?{...rawBase,gone:x.gone,off:x.off}:null;
  if(x.a&&x.a.startsWith('저녁 (아래 후보'))return base.find(b=>b.a&&b.a.includes('Entrecote'))||x;const b=base.find(b=>b.a===x.a);return b?{...x,v:b.v}:x}).filter(Boolean);
 const bar=el('div','pbar'),tg=el('button','copy inline'),add=el('button','copy inline','+ 일정 추가'),rs=el('button','copy inline','원래대로');
 for(const b of [tg,add,rs])b.type='button';bar.append(tg,add,rs);ol.before(bar);
 const save=()=>{const o=read();o[day]=list;write(o);draw()};
 function form(i){const x=i==null?{t:'',a:'',s:'',m:'',k:false,map:'',v:''}:list[i];
  q('pt').textContent=i==null?'일정 추가':'일정 수정';q('pe-t').value=x.t;q('pe-a').value=x.a;q('pe-s').value=x.s;q('pe-m').value=x.m;q('pe-l').value=x.map||'';q('pe-k').checked=x.k;
  done=()=>{const s=q('pe-s').value.trim(),n={...x,t:q('pe-t').value.trim(),a:q('pe-a').value.trim(),s,m:q('pe-m').value.trim(),k:q('pe-k').checked};
   if(!n.a)return;const raw=q('pe-l').value.trim(),link=(raw.match(/https:\/\/\S+/)||[''])[0];
   if(raw&&!link)alert('지도 링크는 https:// 로 시작해야 해서 저장하지 않았습니다.');
   if(raw!==(x.map||''))n.map=link;else if(s!==x.s)n.map=s?'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(s.split('\n')[0]):'';
   list=[...list];if(i!=null&&n.t===x.t)list[i]=n;else{if(i!=null)list.splice(i,1);const t=mins(n.t);let at=t==null?-1:list.findIndex(y=>mins(y.t)!=null&&mins(y.t)>t);list.splice(at<0?list.length:at,0,n)}save()};
  dlg.showModal()}
 function prune(li,x,i){const det=li.querySelector('details');if(!det)return;const gone=x.gone||[];det.open=true;let n=0,total=0;
  det.querySelectorAll('.it').forEach(c=>{const name=c.querySelector('.what').textContent;if(gone.includes(name)){c.remove();return}
   total++;const t=c.querySelector('.time');if(t.textContent.startsWith('후보'))t.textContent='후보 '+(++n);
   if(editing){const acts=el('div','acts'),d=el('button','copy inline','이 후보 삭제');d.type='button';
    d.onclick=()=>{if(d.dataset.sure){list=list.map((y,j)=>j===i?{...y,gone:[...gone,name]}:y);save()}else{d.dataset.sure=1;d.textContent='한 번 더 누르면 삭제'}};
    acts.append(d);c.querySelector('.body').append(acts)}});
  det.querySelector('summary').textContent='저녁 후보 '+total+'곳 보기'}
 function draw(){ol.textContent='';
  list.forEach((x,i)=>{if(x.off)return;const li=el('li','it'+(x.k?' star':''));
   if(x.raw){li.innerHTML=x.raw;prune(li,x,i)}else{const body=el('div','body');body.append(el('div','what',x.a));
    if(x.s)x.s.split('\n').forEach(t=>body.append(el('div','addr',t)));
    if(x.m){const m=el('div','memo',x.m);m.style.whiteSpace='pre-line';body.append(m)}
    if(x.map&&x.map.startsWith('https://')){const a=el('a','map','지도');a.href=x.map;a.target='_blank';a.rel='noopener';body.append(a)}
    if(x.v)body.insertAdjacentHTML('beforeend',x.v);li.append(el('div','time',x.t),body)}
   if(editing){const acts=el('div','acts'),m=el('button','copy inline','수정'),d=el('button','copy inline','삭제');m.type=d.type='button';
    m.onclick=()=>form(i);if(x.raw)d.textContent='후보 목록 전체 삭제';d.onclick=()=>{if(d.dataset.sure){list=x.raw?list.map((y,j)=>j===i?{...y,off:true}:y):list.filter((_,j)=>j!==i);save()}else{d.dataset.sure=1;d.textContent='한 번 더 누르면 삭제'}};
    if(!x.raw)acts.append(m);acts.append(d);(li.querySelector('.body')||li).append(acts)}
   ol.append(li)});
  menus(ol);tg.textContent=editing?'편집 끝내기':'일정 편집';add.hidden=!editing;rs.hidden=!editing||!read()[day];if(window.vmark)window.vmark()}
 tg.onclick=()=>{editing=!editing;draw()};add.onclick=()=>form(null);
 rs.onclick=()=>{if(!rs.dataset.sure){rs.dataset.sure=1;rs.textContent='수정한 내용을 버릴까요? 한 번 더';return}
  delete rs.dataset.sure;rs.textContent='원래대로';const o=read();delete o[day];write(o);list=base;draw()};
 draw()});
})();
(()=>{
const card=document.querySelector('#p-check .card');if(!card)return;
const el=(t,c,x)=>{const n=document.createElement(t);if(c)n.className=c;if(x!=null)n.textContent=x;return n};
const KEY='trip-checklist',STATE='trip-check';
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}};
const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const base=[];for(const n of card.children){
 if(n.tagName==='H3')base.push({g:n.textContent,items:[]});
 else if(n.tagName==='LABEL')base[base.length-1].items.push({x:n.querySelector('span').textContent});
 else if(n.tagName==='P'){const b=n.querySelector('b'),k=b?b.textContent:'';base[base.length-1].items.push({k,x:n.textContent.slice(k.length).trim(),info:true})}}
let list=get(KEY,null)||base,editing=false,done=null;
const dlg=el('dialog','edit');dlg.innerHTML='<form method="dialog"><h3></h3><label>내용<textarea rows="3" required></textarea></label><div class="two"><button type="button" class="copy">취소</button><button class="main">저장</button></div></form>';
document.body.append(dlg);const ta=dlg.querySelector('textarea');
dlg.querySelector('.copy').onclick=()=>dlg.close();dlg.querySelector('form').onsubmit=()=>{done&&done(ta.value.trim())};
const ask=(title,value,fn)=>{dlg.querySelector('h3').textContent=title;ta.value=value;done=fn;dlg.showModal()};
const bar=el('div','pbar'),tg=el('button','copy inline'),rs=el('button','copy inline','원래대로');tg.type=rs.type='button';bar.append(tg,rs);card.before(bar);
const save=()=>{put(KEY,list);draw()};
const small=(t,fn)=>{const b=el('button','copy inline',t);b.type='button';b.onclick=ev=>{ev.preventDefault();fn(b)};return b};
function draw(){card.textContent='';const st=get(STATE,{});
 list.forEach(g=>{card.append(el('h3',null,g.g));
  g.items.forEach((it,i)=>{let row;
   if(it.info){row=el('p');if(it.k)row.append(el('b',null,it.k),' ');row.append(it.x)}
   else{row=el('label');const c=el('input');c.type='checkbox';c.checked=!!st[it.x];c.onchange=()=>{const s=get(STATE,{});s[it.x]=c.checked;put(STATE,s)};row.append(c,el('span',null,it.x))}
   card.append(row);
   if(editing){const a=el('div','acts');a.append(small('수정',()=>ask(it.k?it.k+' 수정':'항목 수정',it.x,v=>{if(!v)return;const s=get(STATE,{});if(s[it.x]){s[v]=true;delete s[it.x];put(STATE,s)}it.x=v;save()})),
     small('삭제',b=>{if(b.dataset.sure){g.items.splice(i,1);save()}else{b.dataset.sure=1;b.textContent='한 번 더 누르면 삭제'}}));card.append(a)}});
  if(editing){const a=el('div','acts');a.append(small('+ 항목 추가',()=>ask(g.g+' 추가','',v=>{if(!v)return;g.items.push(g.items.some(x=>x.info)?{k:'',x:v,info:true}:{x:v});save()})));card.append(a)}});
 tg.textContent=editing?'편집 끝내기':'체크리스트 편집';rs.hidden=!editing||!get(KEY,null)}
tg.onclick=()=>{editing=!editing;draw()};
rs.onclick=()=>{if(!rs.dataset.sure){rs.dataset.sure=1;rs.textContent='수정한 내용을 버릴까요? 한 번 더';return}delete rs.dataset.sure;rs.textContent='원래대로';try{localStorage.removeItem(KEY)}catch(e){}list=JSON.parse(JSON.stringify(base));draw()};
list=JSON.parse(JSON.stringify(list));draw();
})();
(()=>{
const sum=document.getElementById('p-sum');if(!sum)return;
const b=document.createElement('button');b.type='button';b.className='main printbtn';
if(!window.claude){b.textContent='일정 전체 PDF 저장 · 인쇄';
 b.onclick=()=>{document.querySelectorAll('.panel details').forEach(d=>d.open=true);window.print()};sum.prepend(b);return}
const LABEL='일정 전체 PDF 받기';b.textContent=LABEL;
const load=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>{s.remove();no(new Error('load'))};document.head.append(s)});
const SKIP='section:has(#export),form,dialog,.seg,.pbar,.acts,.map,.vbtn,.copy,.main,#dbmsg,textarea,[hidden]';
const W=718,H=1040;
async function make(){
 if(!window.html2canvas)await load('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js');
 if(!window.jspdf)await load('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
 const stage=document.createElement('div');stage.className='pdfstage';document.body.append(stage);
 try{
  const pages=[];let page,chain=[],last=[];
  const fresh=()=>{page=document.createElement('div');page.className='pdfpage';stage.append(page);pages.push(page);chain=[]};
  const put=(node,wraps)=>{let parent=page,i=0;
   while(i<wraps.length&&chain[i]&&chain[i].src===wraps[i]){parent=chain[i].el;i++}
   chain.length=i;
   for(;i<wraps.length;i++){const c=wraps[i].cloneNode(false);c.removeAttribute('id');c.removeAttribute('hidden');if(c.tagName==='DETAILS')c.open=true;parent.append(c);chain.push({src:wraps[i],el:c});parent=c}
   const c=node.cloneNode(true);c.removeAttribute('id');c.querySelectorAll(SKIP).forEach(n=>n.remove());c.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'));c.querySelectorAll('details').forEach(d=>d.open=true);
   parent.append(c);return c};
  const place=(node,wraps)=>{let c=put(node,wraps);
   if(page.scrollHeight>H&&page.textContent!==c.textContent){c.remove();for(let j=chain.length-1;j>=0;j--)if(!chain[j].el.children.length&&!chain[j].el.textContent.trim())chain[j].el.remove();
    const carry=last.length&&/^(H2|H3)$/.test(last[last.length-1].node.tagName)?last.splice(-2).filter(u=>/^(H2|H3)$/.test(u.node.tagName)||u.node.classList.contains('stay')):[];
    carry.forEach(u=>u.el.remove());fresh();carry.forEach(u=>{u.el=put(u.node,u.wraps)});c=put(node,wraps)}
   last.push({node,wraps,el:c});if(last.length>3)last.shift()};
  const walk=(node,wraps)=>{if(node.nodeType!==1||node.matches(SKIP))return;
   const split=node.matches('ol,details,section,.list')||node.id==='list'||node.id==='chart'||(node.matches('.card,div:not(.it):not(.leg):not(.row):not(.tiles):not(.stay):not(.kv),li')&&node.children.length>1&&(node.querySelector('details,ol,label,.row')||node.textContent.length>700));
   if(split&&node.children.length){for(const k of node.children)walk(k,[...wraps,node])}else place(node,wraps)};
  fresh();
  const panels=['sum','d20','d21','d22','d23','d24','d25','d26','stay','move','ferry','entry','money','check'];
  for(const id of panels){const p=document.getElementById('p-'+id);if(!p)continue;
   if((id==='money'||id==='check')&&page.childNodes.length){fresh();last=[]}
   for(const k of p.children)walk(k,[p])}
  const pdf=new window.jspdf.jsPDF({unit:'mm',format:'a4',compress:true});
  const used=pages.filter(p=>p.textContent.trim());
  for(let i=0;i<used.length;i++){b.textContent='PDF 만드는 중 '+(i+1)+' / '+used.length;
   const cv=await window.html2canvas(used[i],{scale:2,backgroundColor:'#ffffff',logging:false,windowWidth:W+40,
    ignoreElements:n=>n.parentNode===document.body&&n!==stage});
   if(i)pdf.addPage();pdf.addImage(cv.toDataURL('image/jpeg',.82),'JPEG',10,10,190,190*cv.height/cv.width)}
  return pdf.output('blob');
 }finally{stage.remove()}
}
let blob=null;
window.claude.use('downloads').then(dl=>{if(!dl)return;sum.prepend(b);
 b.onclick=async()=>{b.disabled=true;
  try{blob=await make();await dl.save({filename:'베트남여행_일정표.pdf',data:blob});b.textContent=LABEL}
  catch(e){const c=e&&e.code;b.textContent=c==='declined'?LABEL:c==='host_unavailable'?'이 앱에서는 저장 불가 · 브라우저로 열어주세요':'PDF를 만들지 못했어요 · 다시 누르기'}
  b.disabled=false}})
})();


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
