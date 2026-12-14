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
let items=[],edit=null,col=null,preOpen=false;
const isPre=e=>String(e.id).startsWith('seed');
const won=n=>Math.round(n).toLocaleString('ko-KR')+'원';
const krw=e=>e.cur==='krw'?e.amt:Math.round(e.amt*RATE/1e6);
const el=(t,c,x)=>{const n=document.createElement(t);if(c)n.className=c;if(x!=null)n.textContent=x;return n};
const line=(l,ls,r,rs)=>{const d=el('div','row'),a=el('div',null,l),b=el('div','r',r);if(ls)a.append(el('small',null,ls));if(rs!=null)b.append(el('small',null,rs));d.append(a,b);return [d,b]};
const num=()=>{const v=$('amt').value;return $('cur').value==='vnd'?Math.round(parseFloat(v.replace(/[,\sk]/gi,''))*1000)||0:Number(v.replace(/[^0-9]/g,''))||0};
const kd=n=>(n/1000).toLocaleString('ko-KR')+'k';
function preview(){const v=$('cur').value,a=num();$('suffix').textContent=v==='vnd'?'k동':'원';
 $('pre').textContent=!a?(v==='vnd'?'150 입력 = 150,000동':''):v==='vnd'?'≈ '+won(a*RATE/1e6)+' ('+a.toLocaleString('ko-KR')+'동)':'≈ '+kd(Math.round(a*1e6/RATE/1000)*1000)+'동 ('+(Math.round(a*1e6/RATE/1000)*1000).toLocaleString('ko-KR')+'동)'}
function commas(){const i=$('amt'),vnd=$('cur').value==='vnd',digits=t=>t.replace(vnd?/[^0-9.]/g:/[^0-9]/g,'');
 const left=digits(i.value.slice(0,i.selectionStart)).length,p=digits(i.value).split('.');
 let out=p[0].replace(/\B(?=(\d{3})+(?!\d))/g,',');if(p.length>1)out+='.'+p.slice(1).join('');
 i.value=out;let pos=0,n=0;while(pos<out.length&&n<left){if(out[pos]!==',')n++;pos++}
 if(document.activeElement===i)i.setSelectionRange(pos,pos);i.inputMode=vnd?'decimal':'numeric'}
$('amt').oninput=$('cur').onchange=()=>{commas();preview()};
function draw(){
 const s=$('sum');s.textContent='';let T=0,B=0;
 for(const [c,b] of CATS){const u=items.filter(e=>e.cat===c).reduce((a,e)=>a+krw(e),0);T+=u;B+=b;
  const [d,r]=line(c,'예산 '+won(b),won(u),'남음 '+won(b-u));if(u>b)r.classList.add('over');s.append(d)}
 const pre=items.filter(isPre).reduce((a,e)=>a+krw(e),0);const [p1]=line('내가 적은 지출',null,won(T-pre)),[p2]=line('미리 넣은 지출 (예약·사전 결제)',null,won(pre));s.prepend(p1,p2);
 const [d]=line('합계','예산 '+won(B)+' · 1인당 '+won(T/2),won(T),'남음 '+won(B-T));d.style.fontWeight=700;s.prepend(d);
 const L=$('list');L.textContent='';
 const one=(e,box)=>{
  const [d,r]=line(e.what,[e.date?e.date.slice(5).replace('-','/'):'사전 예약',e.cat,e.note].filter(Boolean).join(' · '),won(krw(e)),e.cur==='vnd'?kd(e.amt)+'동':'');
  const m=el('button',null,'수정'),x=el('button',null,'삭제');m.type=x.type='button';
  m.onclick=()=>{edit=e.id;$('amt').value=e.cur==='vnd'?e.amt/1000:e.amt;$('cur').value=e.cur;commas();preview();$('cat').value=e.cat;$('date').value=e.date||'';$('what').value=e.what;$('note').value=e.note||'';$('ftitle').textContent='지출 수정';$('cancel').hidden=false;$('f').scrollIntoView()};
  x.onclick=()=>{if(x.dataset.sure){col.doc(e.id).delete().catch(fail)}else{x.dataset.sure=1;x.textContent='한 번 더 누르면 삭제'}};
  r.append(el('br'),m,x);box.append(d)};
 const newest=(a,b)=>(b.date||'').localeCompare(a.date||'')||(b.at||0)-(a.at||0);
 const mine=items.filter(e=>!isPre(e)).sort(newest),old=items.filter(isPre).sort(newest);
 L.append(el('h4',null,'내가 적은 지출 ('+mine.length+'건)'));if(!mine.length)L.append(el('p','memo','아직 없습니다.'));mine.forEach(e=>one(e,L));
 const dt=el('details');dt.open=preOpen;dt.ontoggle=()=>preOpen=dt.open;dt.append(el('summary',null,'미리 넣은 지출 ('+old.length+'건)'));old.forEach(e=>one(e,dt));L.append(dt)
}
function today2(){return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh'}).format(new Date())}
function reset(){edit=null;$('f').reset();$('date').value=today2();$('ftitle').textContent='지출 적기';$('cancel').hidden=true;preview()}
function fail(){const m=$('dbmsg');m.hidden=false;m.textContent='저장하지 못했습니다. 인터넷 연결이나 권한을 확인하고 다시 눌러 주세요.'}
reset();$('cancel').onclick=reset;
$('f').onsubmit=async ev=>{ev.preventDefault();if(!col)return;
 const amt=num();if(!amt){$('amt').focus();return}
 const d={amt,cur:$('cur').value,cat:$('cat').value,date:$('date').value,what:$('what').value.trim(),note:$('note').value.trim(),at:edit?(items.find(e=>e.id===edit)||{}).at||0:Date.now()};
 const id=edit||'e'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);$('save').disabled=true;
 try{await col.doc(id).set(d);reset();$('dbmsg').hidden=true}catch(e){fail()}$('save').disabled=false};
const sorted=()=>[...items].sort((a,b)=>(a.date||'').localeCompare(b.date||'')||(a.at||0)-(b.at||0));
const table=()=>[['날짜','구분','내용','금액(원)','금액(동)','원 환산','결제수단·메모','입력'],...sorted().map(e=>[e.date||'예약',e.cat,e.what,e.cur==='krw'?e.amt:'',e.cur==='vnd'?e.amt:'',krw(e),e.note||'',isPre(e)?'사전':'직접'])];
const safe=v=>{const t=String(v).replace(/[\t\r\n]/g,' ');return /^[=+@-]/.test(t)?"'"+t:t};
$('export').onclick=()=>{const t=table().map(r=>r.map(safe).join('\t')).join('\n');
 const manual=()=>{const a=$('dump');a.hidden=false;a.value=t;a.select();$('export').textContent='아래 글자를 길게 눌러 복사하세요'};
 navigator.clipboard?navigator.clipboard.writeText(t).then(()=>$('export').textContent='복사됨 · 엑셀에 붙여넣기').catch(manual):manual()};
let dl=null;
$('file').onclick=async()=>{const csv='\ufeff'+table().map(r=>r.map(v=>'"'+safe(v).replace(/"/g,'""')+'"').join(',')).join('\r\n');
 try{await dl.save({filename:'vietnam-expenses.csv',data:csv});$('file').textContent='파일 저장 요청됨'}catch(e){$('file').textContent='저장하지 못했습니다. 복사를 이용하세요'}};
const KEY='trip-expenses';let cb=null,mode='';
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
