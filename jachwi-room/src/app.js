// AI 말만 듣고 자취 시작하기: 화면 코드
// data/app.json(빌드할 때 GenRank API 응답과 가격, 월세를 합친 파일)을 읽어서 시작한다.
const $=i=>document.getElementById(i);
const saved=JSON.parse($('data').textContent); // 자료를 못 불러올 때 쓰는, 페이지에 같이 넣어 둔 자료
(async()=>{
 const slow=setTimeout(()=>{$('net').textContent='이번 주 자료를 불러오는 중이에요. 조금만 기다려 주세요.'},900);
 let data=saved,note='';
 try{
  const res=await fetch('data/app.json',{cache:'no-cache',signal:AbortSignal.timeout(5000)});
  if(!res.ok)throw new Error(res.status);
  const d=await res.json();
  if(!d.ITEMS?.length||!d.week)throw new Error('빈 자료');
  data=d;
 }catch(e){
  const w=saved.week,why=e.name=='TimeoutError'?'인터넷이 느려서':'지금 새 자료를 못 불러와서';
  note=`<p class="net" role="status">${why} 저장해 둔 ${+w.slice(5,7)}월 ${+w.slice(8)}일 주차 자료로 보여 드려요. <button data-act="reload">다시 불러오기</button></p>`;
 }
 clearTimeout(slow);
 run(data,note);
})();

function run(DATA,NOTE){
const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const {week,Q,ITEMS,HOOD,HQ,HT}=DATA;
const G='https://www.genrank.com/ko-kr/',WK=`${+week.slice(5,7)}월 ${+week.slice(8)}일 주차`;
const r1=n=>Math.round(n*10)/10||0;
const won=n=>{const m=n<0?'-':'';n=Math.abs(n);n=n>=100?Math.round(n):r1(n);const e=Math.floor(n/10000),z=n%10000;return m+(e?`${e}억${z?' '+z.toLocaleString('ko-KR')+'만':''} 원`:n.toLocaleString('ko-KR')+'만 원')};
const jong=w=>{const c=w.charCodeAt(w.length-1)-44032;return c<0||c>11171?0:c%28},J=(w,a,b)=>w+(jong(w)?a:b),RO=w=>w+(jong(w)&&jong(w)!=8?'으로':'로');
const link=(u,t)=>`<a href="${G+u}" target="_blank" rel="noopener">${t}</a>`;
const CHECK=['등기부등본에서 집주인 이름과 집에 걸린 빚 확인','에어컨, 냉장고, 세탁기가 방에 있는지 확인','관리비에 수도, 인터넷이 들어 있는지 묻기','밤에 한 번 더 가서 소음과 골목 보기','이사한 날 전입신고하고 확정일자 받기'];
const RATE=.05; // 법정 전월세 전환율 상한: 기준금리 3% + 2%
const STOP=[];for(let n=300;n<3000;n+=100)STOP.push(n);for(let n=3000;n<=10000;n+=500)STOP.push(n);
const start=()=>({v:9,deco:{},step:0,max:0,cash:2000,month:60,when:'',fee:10,move:30,dep:1000,hood:null,my:null,got:{},extra:[],n:0,fix:0,open:0,form:0,all:0,ck:[],last:''});
let S=start(),drawn='';
const find=k=>ITEMS.find(i=>i.k==k),cur=()=>ITEMS[S.n];
const dep=()=>S.hood=='my'?S.my.dep:S.dep;
const rentOf=(base,d)=>Math.max(0,Math.round(base-(d-1000)*RATE/12));
const rent=()=>S.hood=='my'?S.my.rent:S.hood==null?0:rentOf(HOOD[S.hood].p,S.dep);
const fee=()=>S.hood=='my'?S.my.fee:S.fee;
const broker=(d,w)=>{let t=d+w*100;if(t<5000)t=d+w*70;return r1(t<5000?Math.min(20,t*.005):t<10000?Math.min(30,t*.004):t*.003)};
const enter=(d,w)=>d+w+broker(d,w)+S.move;
const price=k=>{const g=S.got[k];return !g||g.no||g.have?0:g.i!=null?find(k).o[g.i].p:g.p};
const goods=()=>r1(ITEMS.reduce((a,i)=>a+price(i.k),0)+S.extra.reduce((a,e)=>a+e.p,0));
const left=()=>r1(S.cash-(S.hood==null?0:enter(dep(),rent()))-goods());
const mon=()=>S.hood==null?0:rent()+fee();
const place=()=>S.hood=='my'?S.my.n:S.hood==null?'':HOOD[S.hood].n;
const label=i=>{const g=S.got[i.k];return !g?'아직 안 정함':g.no?'없이 살기':g.have?'있는 거 쓰기':g.i!=null?i.o[g.i].n:g.n};
// AI 방에 넣을 제품(pick)과 순위(g)는 빌드할 때 GenRank API 응답으로 정한다. 순위에 없으면 null
const RANKED=ITEMS.filter(i=>i.pick!=null),topSum=r1(RANKED.reduce((a,i)=>a+i.o[i.pick].p,0)),TOTAL=RANKED.length+(HT?1:0);
const isSame=i=>{const g=S.got[i.k];return g?.i!=null&&i.same.includes(g.i)};
const same=()=>ITEMS.filter(isSame).length+(S.hood!=null&&S.hood!='my'&&HOOD[S.hood].n==HT?.n?1:0);

/* 방에 서서 본 그림. x 좌우, y 높이, d 뒷벽에서 앞으로 (m) */
const FL=860,D0=4.6,CX=500,HY=245,EY=1.45;
const at=(x,y,d)=>{const k=FL/(D0-d);return[CX+x*k,HY-(y-EY)*k]},A=(x,y,d)=>at(x,y,d).map(v=>v.toFixed(1)).join(' ');
const pg=(a,f,o='')=>`<polygon points="${a.map(p=>A(...p)).join(' ')}" fill="${f}" ${o}/>`,ln=(a,c,w,o='')=>`<polyline points="${a.map(p=>A(...p)).join(' ')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${o}/>`;
const sh=(c,f)=>'#'+[1,3,5].map(k=>Math.max(0,Math.min(255,Math.round(parseInt(c.substr(k,2),16)*f))).toString(16).padStart(2,'0')).join('');
const bx=(x,y,d,w,h,l,c)=>{const sd=x+w<0?x+w:x>0?x:null;return `<g stroke-linejoin="round">${sd!=null?pg([[sd,y,d],[sd,y,d+l],[sd,y+h,d+l],[sd,y+h,d]],sh(c,.86)):''}${y+h<EY?pg([[x,y+h,d],[x+w,y+h,d],[x+w,y+h,d+l],[x,y+h,d+l]],sh(c,1.08)):''}${pg([[x,y,d+l],[x+w,y,d+l],[x+w,y+h,d+l],[x,y+h,d+l]],sh(c,.95))}</g>`};
const sd=(x,X,d,E,o=.35,b='bs')=>pg([[x,0,d],[X,0,d],[X+.04,0,E],[x-.04,0,E]],'#3b2a1e',`opacity="${o}" filter="url(#${b})"`);
const WALL=[['크림','#fbf6ec','#e8dfd0'],['복숭아','#fde8db','#eccdba'],['연두','#e9f0dd','#cddabd'],['하늘','#e3edf2','#c2d2dc']],
QUILT=[['산 그대로',''],['벽돌색','#c9826a'],['초록','#86a58b'],['노랑','#e6bd6c'],['하늘','#9db8c8']],
CURT=[['없음'],['줄무늬','#fbeee2','#efd8c5'],['초록','#b5c8ad','#a3b89b'],['하얀색','#fffaf1','#eee5d6']],RUG=['없음','줄무늬','동그라미','체크'],PET=['없음','고양이','강아지'],
PROP=[['lights','전구 줄'],['frame','액자'],['plant','화분'],['bear','곰 인형']];
$('defs').innerHTML=`<defs><filter id="bx" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter><filter id="bs" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="8"/></filter><filter id="bm" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="22"/></filter>${WALL.map((w,n)=>`<linearGradient id="gw${n}" x1="0" x2="1"><stop stop-color="${w[2]}"/><stop offset=".45" stop-color="${w[1]}"/><stop offset="1" stop-color="${w[2]}"/></linearGradient><linearGradient id="gl${n}" x1="0" x2="1"><stop stop-color="${sh(w[2],.88)}"/><stop offset="1" stop-color="${sh(w[2],.98)}"/></linearGradient><linearGradient id="gr${n}" x1="0" x2="1"><stop stop-color="${sh(w[2],.97)}"/><stop offset="1" stop-color="${sh(w[2],.86)}"/></linearGradient>`).join('')}<linearGradient id="gsky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#cfe6f0"/><stop offset="1" stop-color="#fdf4e0"/></linearGradient><linearGradient id="gpot" x1="0" x2="1"><stop stop-color="#efe5d5"/><stop offset="1" stop-color="#c2b29a"/></linearGradient><radialGradient id="gv" cx=".5" cy=".45" r=".75"><stop offset=".62" stop-color="#3b2a1e" stop-opacity="0"/><stop offset="1" stop-color="#3b2a1e" stop-opacity=".3"/></radialGradient></defs>`;
const BASE=(()=>{let s='';for(let i=0;i<22;i++){const x=-2.2+i*.2;for(let j=0;j<4;j++){const a=Math.max(0,j-(i*.37)%1),b=Math.min(3,j+1-(i*.37)%1);if(b>a)s+=pg([[x,0,a],[x+.2,0,a],[x+.2,0,b],[x,0,b]],sh('#c9a57c',[.94,1.03,.98,1.07,.91][(i*3+j)%5]),'stroke="#a98660" stroke-width=".8"')}}return s})();
let seen={};
function art(o){
 const got=o.got,D=o.deco||{},W=D.wall||0,look=k=>{const g=got[k];return g?.i!=null?find(k).o[g.i].v:null},on=k=>got[k]&&!got[k].no;
 const n=ITEMS.filter(i=>on(i.k)).length,dn=PROP.filter(p=>D[p[0]]).length+['cur','rug','pet','wall','quilt'].filter(k=>D[k]).length,warm=o.warm??Math.min(1,n/7*.62+Math.min(.38,dn*.07));
 let s='',now={},de=.35;
 // 물건 하나를 묶는다: 새로 산 건 떨어지고, 지금 고르는 건 흐리게 보인다
 const put=(k,f)=>{const g=o.cur==k&&!on(k);if(!on(k)&&!g)return;const v=look(k)||(got[k]?{}:null);now[k]=JSON.stringify([got[k]?.i,on(k)]);const nw=!g&&(o.stag||o.live&&seen[k]!=now[k]);s+=`<g class="${g?'ghost':nw?'new':''}"${o.stag?` style="animation-delay:${(de+=.2).toFixed(2)}s"`:''}>${f(v||{})}</g>`};
 s+=pg([[-2.2,0,0],[2.2,0,0],[2.2,2.45,0],[-2.2,2.45,0]],`url(#gw${W})`)+pg([[-2.2,0,0],[-2.2,0,3],[-2.2,2.45,3],[-2.2,2.45,0]],`url(#gl${W})`)+pg([[2.2,0,0],[2.2,0,3],[2.2,2.45,3],[2.2,2.45,0]],`url(#gr${W})`)+pg([[-2.2,2.45,0],[2.2,2.45,0],[2.2,2.45,3],[-2.2,2.45,3]],'#f5efe6')+BASE;
 s+=pg([[-2.2,0,0],[2.2,0,0],[2.2,.08,0],[-2.2,.08,0]],'#fbf8f2')+pg([[-2.2,0,0],[-2.2,0,3],[-2.2,.08,3],[-2.2,.08,0]],'#efe9df')+pg([[2.2,0,0],[2.2,0,3],[2.2,.08,3],[2.2,.08,0]],'#e9e2d6')+sd(-2.2,2.2,0,.3,.2,'bm');
 s+=pg([[-.45,1,0],[1,1,0],[1,2.12,0],[-.45,2.12,0]],'#fffdf8')+pg([[-.38,1.07,0],[.93,1.07,0],[.93,2.05,0],[-.38,2.05,0]],'url(#gsky)')+`<g opacity=".5" filter="url(#bs)">${pg([[-.38,1.07,0],[0,1.07,0],[0,1.4,0],[-.38,1.3,0]],'#a9bf9d')}${pg([[0,1.07,0],[.5,1.07,0],[.5,1.28,0],[.1,1.36,0]],'#bccbab')}${pg([[.5,1.07,0],[.93,1.07,0],[.93,1.5,0],[.68,1.52,0]],'#b9c4c6')}</g>`+ln([[.275,1.04,0],[.275,2.08,0]],'#fffdf8',8)+bx(-.5,.96,0,1.55,.04,.1,'#fbf7ef');
 if(D.cur){const c=CURT[D.cur],f=(a,b)=>{let g='';for(let i=0;i<7;i++){const u=a+(b-a)*i/7,v=a+(b-a)*(i+1)/7;g+=pg([[u,.86,.07],[v,.86,.07],[v,2.25,.05],[u,2.25,.05]],c[1+i%2])}return g};s+=ln([[-.82,2.27,.05],[1.38,2.27,.05]],'#8a6a4c',4.5)+f(-.78,-.4)+f(.96,1.34)}
 if(D.lights){let p=[],g='';for(let i=0;i<=36;i++){const u=i/36,v=(u*3)%1;p.push([-2.18+u*4.36,2.4-.65*v*(1-v),.03])}for(let i=1;i<36;i+=2){const[a,b]=at(...p[i]);g+=`<circle cx="${a}" cy="${b+4}" r="13" fill="#ffd27a" opacity=".55" filter="url(#bs)"/><circle cx="${a}" cy="${b+4}" r="3.500" fill="#fff3c9" stroke="#eab54e"/>`}s+=ln(p,'#8a7a64',1.6)+g}
 if(D.frame){const fr=(x,y,w,h,c)=>pg([[x+.03,y-.05,0],[x+w+.05,y-.05,0],[x+w+.05,y+h-.02,0],[x+.03,y+h-.02,0]],'#3b2a1e','opacity=".22" filter="url(#bx)"')+pg([[x,y,0],[x+w,y,0],[x+w,y+h,0],[x,y+h,0]],'#a67c55')+pg([[x+.025,y+.025,0],[x+w-.025,y+.025,0],[x+w-.025,y+h-.025,0],[x+.025,y+h-.025,0]],c),[a,b]=at(-1.74,1.7,0),[c,e]=at(-1.3,1.71,0);s+=fr(-1.95,1.38,.42,.56,'#f8efe0')+fr(-1.45,1.52,.3,.38,'#dfe6d8')+`<circle cx="${a}" cy="${b}" r="15" fill="#d98b6a"/><path d="M${a-26} ${b+30}q26-22 52 0" stroke="#7d8f72" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M${c} ${e+9}c-20-13-8-24 0-14c8-10 20 1 0 14z" fill="#c9826a"/>`}
 s+=sd(1.45,2.2,0,.75)+bx(1.55,0,0,.62,1.42,.58,'#e8ece9')+ln([[1.56,.92,.585],[2.16,.92,.585]],'#b9c2bd',2)+ln([[1.61,1,.59],[1.61,1.2,.59]],'#fff',4)+ln([[1.61,.6,.59],[1.61,.84,.59]],'#fff',4);
 s+=sd(1.4,2.2,.6,2.6,.3)+bx(1.6,0,.64,.6,.82,1.9,'#f3ece0')+ln([[1.6,.1,1.2],[1.6,.76,1.2]],'#cdbfa9',2)+ln([[1.6,.1,1.8],[1.6,.76,1.8]],'#cdbfa9',2)+bx(1.55,.82,.62,.66,.05,1.95,'#c69a6c');
 if(!n&&!got.x)s+=sd(-.7,.47,.5,1.3,.4)+bx(-.62,0,.55,.62,.42,.5,'#c9965c')+pg([[-.36,.42,.55],[-.26,.42,.55],[-.26,.42,1.05],[-.36,.42,1.05]],'#ead2a6')+pg([[-.36,.3,1.055],[-.26,.3,1.055],[-.26,.42,1.055],[-.36,.42,1.055]],'#ead2a6')+bx(-.52,.42,.62,.42,.3,.36,'#d9a86c')+bx(.08,0,.75,.42,.32,.42,'#d3a067')+pg([[.25,.32,.75],[.33,.32,.75],[.33,.32,1.17],[.25,.32,1.17]],'#ead2a6');
 if(D.rug==1||D.rug==3){const c=D.rug==1?'#f4e6d6':'#e9efe4';s+=sd(-.7,1.1,.95,2.1,.2)+pg([[-.68,.01,.98],[1.08,.01,.98],[1.16,.01,2.05],[-.76,.01,2.05]],c);for(let i=0;i<5;i++)s+=ln([[-.68-i*.016,.015,1.1+i*.2],[1.09+i*.014,.015,1.1+i*.2]],D.rug==1?['#d98b6a','#7d9f86'][i%2]:'#8fae97',D.rug==1?3:9,D.rug==1?'stroke-dasharray="13 9"':'opacity=".45" style="stroke-linecap:butt"');if(D.rug==3)for(let i=0;i<8;i++)s+=ln([[-.57+i*.22,.015,.98],[-.64+i*.24,.015,2.05]],'#8fae97',9,'opacity=".45" style="stroke-linecap:butt"')}
 if(D.rug==2){const[a,b]=at(.2,.01,1.42);s+=`<ellipse cx="${a}" cy="${b+6}" rx="252" ry="60" fill="#3b2a1e" opacity=".2" filter="url(#bs)"/><ellipse cx="${a}" cy="${b}" rx="248" ry="57" fill="#e6bd6c"/><ellipse cx="${a}" cy="${b}" rx="205" ry="46" fill="#fbf1de"/><ellipse cx="${a}" cy="${b}" rx="160" ry="35" fill="none" stroke="#d98b6a" stroke-width="4" stroke-dasharray="14 10"/>`}
 // 매트리스
 const bv=on('bed')?{h:.24,t:.2,c:'#b98a5c',b:.86,...look('bed')}:null,T=bv?(bv.h||.02)+bv.t:.06,Y=y=>T+y,low=y=>Math.max(.05,Y(y));
 put('bed',v=>{v={h:.24,t:.2,c:'#b98a5c',b:.86,...v};const H=v.h,t=(H||.02)+v.t,Z=y=>t+y;let g=sd(-2.2,-1,0,2.3,.4);
  if(H)g+=bx(-2.18,0,0,1.12,v.b,.08,v.c)+bx(-2.16,.05,.08,1.08,H-.02,2.1,v.c);
  if(v.p)for(let y=.6;y<v.b-.08;y+=.17)g+=ln([[-2.14,y,.085],[-1.1,y,.085]],sh(v.c,1.25),2);
  g+=bx(-2.14,H||.02,.09,1.04,v.t,2.04,'#f8f3ea');
  return g+`<path d="M${A(-2.1,Z(0),.16)}Q${A(-2.1,Z(.27),.12)} ${A(-1.88,Z(.25),.14)}T${A(-1.64,Z(.01),.34)}Q${A(-1.88,Z(-.02),.48)} ${A(-2.1,Z(0),.16)}z" fill="#fffdf8" stroke="#d9cdb9"/><path d="M${A(-1.62,Z(0),.16)}Q${A(-1.62,Z(.28),.12)} ${A(-1.38,Z(.25),.14)}T${A(-1.13,Z(.01),.34)}Q${A(-1.38,Z(-.03),.5)} ${A(-1.62,Z(0),.16)}z" fill="#f4e9d8" stroke="#d9cdb9"/>`});
 put('quilt',v=>{const c=QUILT[D.quilt||0][1]||v.c||'#c9826a',k=sh(c,.86);return `<path d="M${A(-2.18,Y(.05),.66)}Q${A(-1.62,Y(.12),.6)} ${A(-1.08,Y(.05),.66)}L${A(-1.04,Y(-.02),1.2)}L${A(-1.02,low(-.34),1.3)}Q${A(-1,low(-.32),1.8)} ${A(-1.02,low(-.36),2.2)}L${A(-2.2,low(-.3),2.24)}z" fill="${c}"/><path d="M${A(-1.08,Y(.05),.66)}L${A(-1.04,Y(-.02),1.2)}L${A(-1.02,low(-.34),1.3)}Q${A(-1,low(-.32),1.8)} ${A(-1.02,low(-.36),2.2)}L${A(-1.07,Y(0),2.15)}Q${A(-1.06,Y(.04),1.4)} ${A(-1.08,Y(.05),.66)}z" fill="${k}" opacity=".75"/><path d="M${A(-2.18,Y(.06),.66)}Q${A(-1.62,Y(.13),.6)} ${A(-1.08,Y(.06),.66)}L${A(-1.07,Y(.05),.86)}Q${A(-1.62,Y(.13),.82)} ${A(-2.18,Y(.06),.88)}z" fill="${sh(c,1.12)}"/><path d="M${A(-1.95,Y(.07),1)}Q${A(-1.8,Y(.09),1.4)} ${A(-1.85,Y(.05),2)}M${A(-1.5,Y(.08),.95)}Q${A(-1.4,Y(.07),1.4)} ${A(-1.45,Y(.05),2)}" stroke="${k}" stroke-width="6" fill="none" opacity=".5" stroke-linecap="round" filter="url(#bx)"/>`});
 if(D.bear){const[a,e]=at(-1.36,Y(.07),.62);s+=`<g transform="translate(${a} ${e}) scale(1.45)" fill="#c08a60"><circle cx="-7" cy="-21" r="4.200"/><circle cx="7" cy="-21" r="4.200"/><ellipse cy="-3" rx="9" ry="8.500"/><circle cy="-14" r="9.500"/><ellipse cy="-11.500" rx="4.500" ry="3.500" fill="#f3d9bd"/><circle cx="-3.600" cy="-16" r="1.200" fill="#3b2a26"/><circle cx="3.600" cy="-16" r="1.200" fill="#3b2a26"/><circle cy="-12.800" r="1.300" fill="#3b2a26"/></g>`}
 put('vac',v=>{if(v.r){const[a,b]=at(-.7,.05,.62);return sd(-.95,-.45,0,.7)+bx(-.92,0,.02,.42,.5,.3,'#30343a')+`<path d="M${a-42} ${b-8}v14a42 13 0 0 0 84 0v-14z" fill="#d6d8d8"/><ellipse cx="${a}" cy="${b-8}" rx="42" ry="13" fill="#fafafa"/><ellipse cx="${a}" cy="${b-12}" rx="12" ry="4" fill="#30343a"/>`}
  const[a,b]=at(-.74,0,.2),c=v.c||'#7d9f86';return `<ellipse cx="${a}" cy="${b}" rx="34" ry="8" fill="#3b2a1e" opacity=".3" filter="url(#bx)"/><path d="M${a} ${b-14}L${a+5} ${b-150}" stroke="#c4c9ce" stroke-width="7" stroke-linecap="round"/><path d="M${a-25} ${b}q0-15 15-16h20q15 1 15 16z" fill="#eef0f0"/><path d="M${a-6} ${b-150}h22v-46q0-8-8-8h-6q-8 0-8 8z" fill="${c}"/><path d="M${a+16} ${b-190}q14 2 12 18l-3 22" stroke="${sh(c,.78)}" stroke-width="7" fill="none" stroke-linecap="round"/>`});
 const dv={w:1.3,c:'#c69a6c',l:'#a67c55',...look('desk')},x0=.4-dv.w/2;
 put('desk',v=>{let g=sd(x0-.04,x0+dv.w+.08,.05,.85);for(const x of[x0+.05,x0+dv.w-.05])g+=ln([[x,0,.08],[x,.7,.08]],sh(dv.l,.84),8);g+=bx(x0,.7,.02,dv.w,.045,.56,dv.c);for(const x of[x0+.04,x0+dv.w-.03])g+=ln([[x,0,.55],[x,.7,.55]],dv.l,10);if(dv.sh)g+=bx(x0+.92,.745,.02,.34,.3,.2,dv.c)+pg([[x0+.95,.775,.225],[x0+1.23,.775,.225],[x0+1.23,1.015,.225],[x0+.95,1.015,.225]],sh(dv.c,.68))+bx(x0+.97,.775,.05,.06,.18,.18,'#c9826a')+bx(x0+1.04,.775,.05,.05,.21,.18,'#7d9f86')+bx(x0+1.1,.775,.05,.07,.16,.18,'#e6bd6c');
  const l=x0+.42;return g+pg([[l,.745,.42],[l+.44,.745,.42],[l+.41,.75,.2],[l+.03,.75,.2]],'#d9dbdd')+pg([[l+.03,.75,.2],[l+.41,.75,.2],[l+.41,1.02,.13],[l+.03,1.02,.13]],'#3f4349')+pg([[l+.045,.77,.2],[l+.395,.77,.2],[l+.395,1.005,.135],[l+.045,1.005,.135]],'url(#gsky)')});
 put('lamp',v=>{const f=on('desk'),[a,b]=at(f?x0+.16:-.1,f?.745:0,f?.24:.4),c=v.c||'#d98b6a',lit=o.cur!='lamp'||on('lamp');return (lit?`<ellipse cx="${a+16}" cy="${b-20}" rx="84" ry="64" fill="#ffd894" opacity=".55" filter="url(#bm)"/>`:'')+`<ellipse cx="${a}" cy="${b}" rx="13" ry="3.600" fill="#5a554e"/>`+(v.w?`<path d="M${a} ${b}V${b-66}" stroke="#d8d3c8" stroke-width="5"/><path d="M${a-32} ${b-72}h92v9h-92z" fill="${c}" stroke="#cfc6b6"/><path d="M${a-28} ${b-61}h84" stroke="#fff0b8" stroke-width="4" stroke-linecap="round"/>`:`<path d="M${a} ${b}V${b-44}L${a+20} ${b-58}" stroke="#5a554e" stroke-width="4" fill="none"/><path d="M${a+12} ${b-66}L${a+36} ${b-54}L${a+28} ${b-36}L${a+4} ${b-50}z" fill="${c}" stroke="${sh(c,.8)}"/><path d="M${a+4} ${b-50}L${a+28} ${b-36}" stroke="#fff0b8" stroke-width="5" stroke-linecap="round"/>`)});
 if(D.plant){const[a,b]=at(1.27,0,.32);s+=`<ellipse cx="${a}" cy="${b}" rx="36" ry="9" fill="#3b2a1e" opacity=".3" filter="url(#bx)"/><path d="M${a-22} ${b-46}L${a-17} ${b}Q${a} ${b+6} ${a+17} ${b}L${a+22} ${b-46}z" fill="url(#gpot)"/><ellipse cx="${a}" cy="${b-46}" rx="22" ry="5.500" fill="#7a5c43"/>`;for(const[g,l,c]of[[-92,128,'#6f8a63'],[-118,108,'#7f9a71'],[-66,112,'#62805a'],[-142,78,'#8aa47c'],[-40,80,'#7f9a71'],[-104,84,'#5c7753']])s+=`<g transform="translate(${a} ${b-45}) rotate(${g})"><path d="M0 0H${l*.45}" stroke="#6b7d58" stroke-width="2.500"/><path d="M${l*.32} 0C${l*.5} ${-l*.24} ${l*.85} ${-l*.2} ${l} 0C${l*.85} ${l*.2} ${l*.5} ${l*.24} ${l*.32} 0z" fill="${c}"/></g>`}
 put('chair',v=>{if(!v.b){let g=sd(.52,1.05,.72,1.35);for(const[x,d]of[[.6,.82],[.98,.82],[.58,1.2],[1,1.2]])g+=ln([[x,0,d],[x+(x<.8?.03:-.03),.44,d]],'#a67c55',6);return g+bx(.57,.43,.8,.45,.06,.44,'#7d9f86')+`<path d="M${A(.6,.5,1.22)}L${A(.58,.8,1.27)}Q${A(.8,.92,1.29)} ${A(1.02,.8,1.27)}L${A(1,.5,1.22)}z" fill="#8fb098" stroke="#a67c55" stroke-width="6" stroke-linejoin="round"/>`}
  const[a,b]=at(.8,0,1.05),c=v.c,k=sh(c,.62),t=.54+v.b,m=(L,R)=>`<path d="M${A(L+.03,.55,1.3)}L${A(L,t-.14,1.34)}Q${A(L+.03,t,1.36)} ${A((L+R)/2,t,1.36)}Q${A(R-.03,t,1.36)} ${A(R,t-.14,1.34)}L${A(R-.03,.55,1.3)}Q${A((L+R)/2,.5,1.3)} ${A(L+.03,.55,1.3)}z" fill="${c}" stroke="${k}" stroke-width="6" stroke-linejoin="round"/>`;let g=sd(.4,1.2,.7,1.5,.4);
  for(const u of[-58,-28,28,58])g+=`<path d="M${a} ${b-22}L${a+u} ${b+(Math.abs(u)>50?2:12)}" stroke="#4a4f55" stroke-width="7" stroke-linecap="round"/><circle cx="${a+u}" cy="${b+(Math.abs(u)>50?6:16)}" r="5.500" fill="#2b2e33"/>`;
  g+=`<path d="M${a} ${b-22}V${b-92}" stroke="#5a5f65" stroke-width="11"/>`+bx(.55,.44,.8,.5,.07,.48,sh(c,.9))+(v.two?m(.54,.79)+m(.81,1.06):m(.53,1.07));
  if(v.mesh)for(let i=0;i<6;i++)g+=ln([[.6,.62+i*.09,1.33],[1,.62+i*.09,1.33]],sh(c,1.35),1.6);
  if(v.arm)g+=ln([[.49,.66,1],[.49,.66,1.28]],k,11)+ln([[1.11,.66,1],[1.11,.66,1.28]],k,11);return g});
 put('fry',v=>{const z=v.s||1,c=v.c||'#454a50',w=.34*z,h=.31*z,l=.34*z,d=.76;return pg([[1.56,.875,.74],[1.62+w,.875,.74],[1.62+w,.875,d+l+.08],[1.55,.875,d+l+.08]],'#3b2a1e','opacity=".35" filter="url(#bx)"')+bx(1.6,.87,d,w,h,l,c)+pg([[1.6+w*.14,.87+h*.16,d+l+.005],[1.6+w*.86,.87+h*.16,d+l+.005],[1.6+w*.86,.87+h*.64,d+l+.005],[1.6+w*.14,.87+h*.64,d+l+.005]],sh(c,c>'#9'?.8:1.4))+ln([[1.6+w*.34,.87+h*.42,d+l+.01],[1.6+w*.66,.87+h*.42,d+l+.01]],c>'#9'?'#5a5f65':'#e9ecec',7)});
 if(D.pet){const[c,e]=at(-.1,.02,1.55);s+=D.pet==1?`<g transform="translate(${c} ${e}) scale(1.8)"><ellipse cx="2" cy="2" rx="22" ry="6" fill="#3b2a1e" opacity=".25"/><path d="M-19 0C-21-15-6-19 5-17C19-15 23-6 19 0C12 5-12 5-19 0z" fill="#fff6e6"/><path d="M3-17C12-17 18-12 20-6C12-4 6-9 3-17z" fill="#e6a160"/><circle cx="-13" cy="-7" r="9" fill="#fff6e6"/><path d="M-20-12L-19-20L-13-15zM-6-12L-6-20L-12-15z" fill="#e6a160"/><path d="M-17-7q2 2 4 0M-12-7q2 2 4 0" stroke="#4a372c" stroke-width="1.300" fill="none" stroke-linecap="round"/><path d="M19-1C28-1 26 7 14 5" stroke="#e6a160" stroke-width="4.500" fill="none" stroke-linecap="round"/></g>`:`<g transform="translate(${c} ${e}) scale(1.8)"><ellipse cx="2" cy="2" rx="21" ry="6" fill="#3b2a1e" opacity=".25"/><path d="M14-14q10-6 9-13" stroke="#d9a066" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M-10 1V-14Q2-24 16-14V1z" fill="#d9a066"/><path d="M-8 1v-8M13 1v-8" stroke="#c98d52" stroke-width="5" stroke-linecap="round"/><circle cx="-10" cy="-22" r="11" fill="#e3ad75"/><path d="M-20-27q-6 3-3 14q6 0 7-11zM0-27q6 3 3 14q-6 0-7-11z" fill="#b97a43"/><ellipse cx="-10" cy="-17.500" rx="6" ry="4.500" fill="#fff3e2"/><circle cx="-14" cy="-23.500" r="1.400" fill="#3b2a26"/><circle cx="-6" cy="-23.500" r="1.400" fill="#3b2a26"/><ellipse cx="-10" cy="-19.500" rx="2" ry="1.400" fill="#3b2a26"/><path d="M-16-11.500q6 3 12 0" stroke="#d96a4a" stroke-width="2.500" fill="none" stroke-linecap="round"/></g>`}
 if(o.live)seen=now;
 return s+`<rect width="1000" height="720" fill="${warm<.5?'#5b7390':'#ffb45e'}" opacity="${(warm<.5?.24*(1-warm*2):.12*(warm*2-1)).toFixed(3)}"/><rect width="1000" height="720" fill="url(#gv)"/>`;
}
function kind(){
 const g=ITEMS.map(i=>S.got[i.k]||{no:1}),own=g.filter(x=>x.have||x.p!=null).length,no=g.filter(x=>x.no).length,t=goods();
 if(no>=4)return['일단 들어가고 보는 자취생',`${no}가지는 없이 시작해요. 살아 보고 필요할 때 사도 돼요.`];
 if(own>=3)return['발품 파는 자취생',`${own}가지를 직접 찾거나 있는 걸 챙겼어요.`];
 const m=ITEMS.map(i=>[i.n,price(i.k)]).sort((a,b)=>b[1]-a[1])[0];
 if(m[1]>=15&&m[1]/t>=.4)return[`${m[0]}에 진심인 자취생`,`물건값의 ${Math.round(m[1]/t*100)}%를 ${m[0]}에 썼어요.`];
 if(t<=60)return['알뜰하게 시작하는 자취생',`물건을 다 합쳐도 ${won(t)}이에요.`];
 return['골고루 챙기는 자취생','한 군데 몰지 않고 나눠서 썼어요.'];
}
function talk(){
 const m=left();
 if(S.step==0)return 'AI가 시키는 대로 다 사면 어떤 방이 될까?';
 if(S.step==1&&S.hood==null)return '어디서 살아 볼까?';
 if(S.step<3&&m<0)return `${won(-m)}이 모자라. 뭘 줄이지?`;
 if(S.step==1)return mon()>S.month?`${J(place(),'은','는')} 매달 ${won(mon()-S.month)}이 넘쳐…`:`${place()}, 매달 ${won(mon())}이면 살 수 있어!`;
 if(S.step==2)return S.last||(S.n==8?(Object.values(S.deco).some(Boolean)?'이제 진짜 내 방 같다!':'조금 허전한데, 꾸며 볼까?'):S.n==7?'빠진 거 없나?':S.got[cur().k]?'이걸로 할까?':cur().no);
 if(S.step==3)return S.open?(topSum>goods()*3?'비싼데 왜 이렇게 휑하지…':'오, AI 방은 이렇구나.'):'내 방은 다 됐어. AI 방은 어떨까?';
 return m<0?`${won(-m)}이 모자라. 뭘 줄이지?`:mon()>S.month?'매달 내는 돈이 정한 것보다 많아.':`남은 돈으로 ${Math.floor(m/mon())}달은 버틸 수 있어.`;
}
function upd(){
 const m=left(),over=S.hood!=null&&mon()>S.month;
 $('stat').className=S.step==0||S.step==3?'off':'';
 $('l1').textContent=S.step==2?'남은 돈':'이사하고 남는 돈';$('left').textContent=won(m);$('left').className='big'+(m<0?' over':'');
 $('l2').textContent=S.step==2?'지금까지 산 물건':'매달 나가는 돈';$('mon').textContent=S.step==2?won(goods()):S.hood==null?'동네를 골라요':won(mon());$('mon').className='big'+(S.step!=2&&over?' over':'');
 $('say').textContent=talk();
 const o={got:S.got,deco:S.deco,cur:S.step==2&&S.n<7?cur().k:null},key=JSON.stringify(o);if(key!=drawn){drawn=key;$('room').innerHTML=art({...o,live:1})}
 if(S.step==1)hoods();
 bar();
}
function bar(){
 let t,off=0,go='next';
 if(S.step==0)t='이 돈으로 동네 찾기';
 if(S.step==1){off=S.hood==null;t=off?'동네를 하나 골라 주세요':S.fix?'비교로 돌아가기':RO(place())+' 정하기'}
 if(S.step==2){off=S.n<7&&!S.got[cur().k];t=off?`${J(cur().n,'을','를')} 골라 주세요`:S.fix?'비교로 돌아가기':S.n<6?`다음: ${ITEMS[S.n+1].n}`:S.n==6?'다음: 더 필요한 것':S.n==7?'내 맘대로 꾸미기':'내 방 완성하기'}
 if(S.step==3)t=S.open?'이사 준비하기':'AI 방 불 켜기';
 if(S.step==4){t='계획 복사하기';go='copy'}
 $('bar').innerHTML=(S.step?`<button class="back" data-act="back" data-f="back">이전</button>`:'')+`<button class="main" id="${go}" data-act="${go}" data-f="next" ${off?'disabled':''}>${esc(t)}</button>`;
}
const row=(on,attr,b,p,l,r,more)=>`<div class="ch${on?' on':''}"><button aria-pressed="${on}" ${attr}><b>${b}</b><span class="p">${p}</span><small>${l}</small><small class="r ${r[1]}">${r[0]}</small></button>${on&&more?`<div class="more">${more}</div>`:''}</div>`;
const why=o=>(o.ai=='제품 설명'?'제품 설명을 보고 저희가 쓴 말이에요.':o.ai?`${J(o.ai,'이','가')} 말한 이유예요.`.replace(/AI이/,'AI가'):'')+(o.c?`<br><b>조심할 점</b> ${o.c}`:'')+(o.old?'<br>이케아 가격은 예전 거라 살 때 다시 확인하세요.':'');
const src=q=>`<p class="src">이유는 AI 6곳의 답변을 저희가 짧게 줄인 거예요. 출처: GenRank.com, ${WK}<br>${q.map(x=>link('q/'+x,`"${Q[x]}"`)).join('<br>')}</p>`;
function hoods(){
 const max=Math.min(S.cash,10000);
 let a=HOOD.map((h,i)=>{const w=rentOf(h.p,S.dep),over=w+S.fee-S.month,short=enter(S.dep,w)-S.cash;return{h,i,w,over,short,ok:over<=0&&short<=0,need:Math.ceil((1000+(h.p+S.fee-S.month)*12/RATE)/100)*100}});
 const n=a.filter(x=>x.ok).length;
 a.sort((x,y)=>y.ok-x.ok||x.w-y.w);
 const show=S.all?a:a.filter((x,k)=>k<6||x.i===S.hood),f=document.activeElement?.dataset?.f;
 $('cnt').innerHTML=n?`내 돈으로 살 수 있는 동네 <span class="ok">${n}곳</span>`:'지금 돈에 맞는 동네가 없어요';
 $('none').hidden=n>0;
 $('list').innerHTML=show.map(x=>{const up=x.over>0&&x.need>S.dep&&enter(x.need,rentOf(x.h.p,x.need))<=max;
  return row(S.hood===x.i,`data-hood="${x.i}" data-f="h${x.i}"`,x.h.w||x.h.n,`월세 ${won(x.w)}`,x.h.w?x.h.n:'AI가 말한 이유는 아직 없어요',x.ok?['살 수 있어요','ok']:[x.over>0?`매달 ${won(x.over)} 초과`:`${won(x.short)} 부족`,'bad'],[why(x.h),up?`보증금을 ${won(x.need)}으로 올리면 매달 낼 돈에 맞아요.`:''].filter(Boolean).join('<br>'))}).join('')+(S.all?'':`<button class="btn" style="width:100%;margin-top:12px" data-act="all" data-f="all">${HOOD.length}곳 모두 보기</button>`);
 if(f)$('list').querySelector(`[data-f="${f}"]`)?.focus({preventScroll:true});
 $('depv').textContent=won(S.dep);
}
const range=(id,arr,v,l,h)=>`<input type="range" id="${id}" min="0" max="${arr.length-1}" value="${v}" aria-label="${l}"><div class="ends"><span>${won(arr[0])}</span><span>${h}</span></div>`;
const CASH=STOP.filter(x=>x>=500),nearC=n=>CASH.reduce((b,x,i)=>Math.abs(x-n)<Math.abs(CASH[b]-n)?i:b,0);
const money=(id,l)=>`<div class="set"><label for="${id}">${l}</label><div class="val s"><input id="${id}" type="number" inputmode="numeric" min="0" value="${S[id]}"><span>만 원</span></div></div>`;
function screen(slide){
 const f=document.activeElement?.dataset?.f;let h='';
 if(S.step==0)h=`${NOTE}<h1>AI 말만 듣고<br>자취 시작하기</h1><p>이사 전에 <b>내 돈으로 내 방</b>을 먼저 채워 봐요. 다 채우면 AI 추천 1위로만 채운 방을 열어서 비교해요.</p>
<div class="set"><label for="cash">모을 수 있는 돈</label><div class="val"><input id="cash" type="number" inputmode="numeric" min="0" max="100000" value="${S.cash}"><span>만 원</span></div>${range('cashR',CASH,nearC(S.cash),'모을 수 있는 돈 조절','1억 원')}</div>
<div class="set"><label for="month">매달 낼 수 있는 돈 (월세와 관리비)</label><div class="val"><input id="month" type="number" inputmode="numeric" min="0" max="1000" value="${S.month}"><span>만 원</span></div><input type="range" id="monthR" min="20" max="150" step="5" value="${S.month}" aria-label="매달 낼 수 있는 돈 조절"><div class="ends"><span>20만 원</span><span>150만 원</span></div></div>
<details><summary>관리비, 이사 비용, 이사할 달 바꾸기</summary><div class="two">${money('fee','관리비, 공과금')}${money('move','이사 비용')}</div><div class="set"><label for="when">이사할 달</label><div class="val"><input id="when" type="month" value="${S.when}"></div></div><p class="dim">관리비 10만 원, 이사 비용 30만 원은 예시예요.</p></details><p class="src">AI 6곳의 답변을 모은 GenRank.com 데이터(${WK})로 만들었어요.</p>`;
 if(S.step==1){const D=STOP.filter(x=>x<=Math.max(500,Math.min(S.cash,10000)));if(S.dep>D[D.length-1])S.dep=D[D.length-1];
  h=`<h2 id="cnt"></h2><p id="none">보증금을 올리거나, 앞에서 매달 낼 돈을 올려 보세요.</p><div class="set"><label for="depR">보증금 <span id="depv"></span></label>${range('depR',D,Math.max(0,D.indexOf(S.dep)),'보증금',won(D[D.length-1]))}<p class="dim">보증금을 올리면 월세가 내려가요.</p></div>
<div><b class="cur">나는 이런 사람이에요</b><div id="list"></div></div>
${S.my&&!S.form?row(S.hood=='my','data-act="my" data-f="my"',esc(S.my.n),`월세 ${won(S.my.rent)}`,'내가 본 방',[`보증금 ${won(S.my.dep)}`,'']):''}
${S.form?`<form data-form="my"><label class="f">방 이름<input name="n" required maxlength="20" placeholder="예: 공릉역 5분 원룸" value="${esc(S.my?.n||'')}"></label><label>보증금 (만 원)<input name="dep" type="number" inputmode="numeric" min="0" required value="${S.my?.dep??''}"></label><label>월세 (만 원)<input name="rent" type="number" inputmode="numeric" min="0" required value="${S.my?.rent??''}"></label><label>관리비 (만 원)<input name="fee" type="number" inputmode="numeric" min="0" required value="${S.my?.fee??S.fee}"></label><button class="btn" style="align-self:end">이 방으로 계산</button></form>`:`<button class="btn" data-act="form" data-f="form">${S.my?'내가 본 방 고치기':'내가 본 방 직접 넣기'}</button>`}
${src(HQ)}<p class="src">월세는 다방 "11월 다방여지도"의 서울 원룸 평균이에요. 보증금에 따른 월세는 연 5%로 계산한 어림값이에요.</p>`}
 if(S.step==2&&S.n<7){
  const c=cur(),g=S.got[c.k],room=r1(left()+price(c.k));
  h=`<div><span class="cur">${S.n<2?'잠자리':S.n<4?'살림':'공부 자리'}, 7개 중 ${S.n+1}번째</span><h2>${c.n}, 나는 이런 사람이에요</h2></div>
<div>${c.o.map((o,n)=>row(g?.i===n,`data-pick="${n}" data-f="p${n}"`,o.w,won(o.p),`${o.n}, ${o.f}`,o.p<=room?[`사면 ${won(r1(room-o.p))} 남아요`,'']:[`${won(r1(o.p-room))} 부족`,'bad'],why(o))).join('')}</div>
<div class="btns"><button class="btn" data-act="have" data-f="have" aria-pressed="${!!g?.have}">이미 있어요</button><button class="btn" data-act="no" data-f="no" aria-pressed="${!!g?.no}">없이 살래요</button></div>
<details ${g?.p!=null?'open':''}><summary>내가 찾은 걸로 넣기</summary><form data-form="own"><label>이름<input name="n" required maxlength="20" placeholder="예: 당근 중고" value="${esc(g?.n||'')}"></label><label>가격 (만 원)<input name="p" type="number" inputmode="decimal" step="0.1" min="0" required value="${g?.p??''}"></label><button class="btn f">이걸로 넣기</button></form></details>${src(c.q)}`}
 if(S.step==2&&S.n==7)h=`<h2>더 필요한 게 있어요?</h2><p>전자레인지, 커튼, 빨래 건조대처럼 빠진 걸 넣어 보세요. 없으면 넘어가도 돼요.</p><form data-form="extra"><label>물건 이름<input name="n" required maxlength="20" placeholder="예: 전자레인지"></label><label>가격 (만 원)<input name="p" type="number" inputmode="decimal" step="0.1" min="0" required></label><button class="btn f">추가하기</button></form>`+(S.extra.length?`<div>${S.extra.map((e,n)=>`<div class="ch"><button data-del="${n}"><b>${esc(e.n)}</b><span class="p">${won(e.p)}</span><small>누르면 빠져요</small></button></div>`).join('')}</div>`:'');
 if(S.step==2&&S.n==8){const d=S.deco,ch=(k,a,c)=>a.map((t,n)=>`<button data-deco="${k}" data-v="${n}" data-f="${k}${n}" aria-pressed="${(d[k]||0)==n}">${c&&c(n)?`<i style="background:${c(n)}"></i>`:''}${t}</button>`).join(''),R=(l,x)=>`<div class="dk"><b>${l}</b><div>${x}</div></div>`;
  h=`<h2>내 맘대로 꾸며요</h2><p class="dim">꾸미기는 돈 계산에 안 들어가요.</p><button class="btn" data-act="rand" data-f="rand">알아서 꾸며 주세요</button><div>${R('소품',PROP.map(p=>`<button data-deco="${p[0]}" data-v="${d[p[0]]?0:1}" data-f="${p[0]}" aria-pressed="${!!d[p[0]]}">${p[1]}</button>`).join(''))}${R('커튼',ch('cur',CURT.map(x=>x[0]),n=>CURT[n][2]))}${R('러그',ch('rug',RUG))}${R('같이 살 친구',ch('pet',PET))}${R('벽지',ch('wall',WALL.map(x=>x[0]),n=>WALL[n][1]))}${S.got.quilt&&!S.got.quilt.no?R('이불 색',ch('quilt',QUILT.map(x=>x[0]),n=>QUILT[n][1])):''}</div>`}
 if(S.step==3){
  const all=Object.fromEntries(RANKED.map(i=>[i.k,{i:i.pick}])),d=dep(),tr=HT?rentOf(HOOD.find(x=>x.n==HT.n).p,d):0,k=same(),miss=ITEMS.filter(i=>i.miss),
   big=RANKED.map(i=>({t:i.n,p:i.o[i.pick].p})).sort((a,b)=>b.p-a.p).slice(0,3),pct=Math.round(big.reduce((a,o)=>a+o.p,0)/topSum*100),df=r1(topSum-goods()),kd=kind();
  h=`<h2>${S.open?`${TOTAL}개 중 <span class="ok">${k}개</span>가 AI 방이랑 같아요`:'내 방 완성! AI라면 어떻게 채웠을까요?'}</h2>
<div class="rm ai${S.open?S.open==1?' lit':'':' dark'}"><svg viewBox="0 0 1000 720" role="img" aria-label="${S.open?'AI 추천 1위로 채운 방':'불 꺼진 AI 방'}">${art(S.open?{got:all,warm:.32,stag:S.open==1}:{got:{x:1},warm:.4})}</svg><p><b>AI 방</b><small>${S.open?(HT?`${HT.n}, 월세 ${won(tr)}`:'동네는 이번 주 순위에 없어요'):'아직 비밀이에요'}</small><span class="big">${S.open?won(topSum):'?'}</span></p></div>
<div class="rm me"><svg viewBox="0 0 1000 720" role="img" aria-label="내가 채운 방">${art({got:S.got,deco:S.deco})}</svg><p><b>내 방</b><small>${esc(place())}, 월세 ${won(rent())}</small><span class="big">${won(goods())}</span></p></div>`;
  if(!S.open)h+=`<p>AI 방은 AI 6곳이 이번 주에 많이 추천한 것 중에서 <b>물건마다 순위가 제일 높은 것</b>으로 채웠어요.</p>`;
  else h+=`<p>AI 방은 물건값만 <b>${won(topSum)}</b>이에요. ${big.map(o=>o.t).join(', ')} 세 개가 그중 <b>${pct}%</b>예요. ${rent()?`내 방 월세로 치면 <b>${Math.floor(topSum/rent())}달 치</b>예요. `:''}${df>0?`내 방은 ${won(df)} 덜 들었어요.`:df<0?`내 방이 ${won(-df)} 더 들었어요.`:''}</p>
<div class="rule"><b>AI 방은 어떻게 채웠나요?</b><br>GenRank.com은 AI 6곳에 같은 질문을 하고, 그 답변을 모아 매주 순위를 내요. 물건마다 거기서 제일 위에 있는 걸 넣었어요. 의자, 에어프라이어, 스탠드는 따로 순위가 없어서 가구, 주방가전, 조명 순위에서 저희가 골랐어요. AI가 많이 말했다는 뜻이고, 품질 순위는 아니에요.${miss.map(i=>`<br>이번 주 ${i.g.cn} 1위는 ${esc(i.miss)}인데 저희 목록에 없어서, 목록 중 제일 높은 걸 넣었어요.`).join('')}</div>
<div><div class="hd"><span>AI 방</span><span>내 방</span></div>
${HT?`<div class="cr"><p>동네 ${link('c/'+HT.g.c,`동네 순위 ${HT.g.r}위`)}</p><div><span>${HT.n}<em>월세 ${won(tr)}</em></span><button data-fixh="1">${place()==HT.n?'<b class="same">똑같아요</b>':esc(place())}<em>월세 ${won(rent())}</em></button></div></div>`:''}
${ITEMS.map((i,n)=>{const o=i.pick!=null&&i.o[i.pick];return `<div class="cr"><p>${i.n} ${o?link('c/'+i.g.c,`${i.g.cn} 순위 ${i.g.r}위`):link('c/'+i.cat,'순위 보기')}</p><div><span>${o?`${o.n}<em>${won(o.p)}</em>`:'이번 주 순위에 저희 목록 제품이 없어요'}</span><button data-fix="${n}">${isSame(i)?'<b class="same">똑같아요</b> ':''}${esc(label(i))}<em>${won(price(i.k))}</em></button></div></div>`}).join('')}</div>
<p class="src">내 방 쪽을 누르면 바꿀 수 있어요. 출처: GenRank.com, ${WK}</p>${NOTE}
<h2>나는 ${kd[0]}</h2><p>${kd[1]}</p><div class="btns"><button class="btn" data-act="image" id="image">비교 그림 저장하기</button><button class="btn" data-act="share" id="share">친구에게 보내기</button></div>`}
 if(S.step==4){
  const m=left(),d=dep(),w=rent(),buy=ITEMS.filter(i=>price(i.k));
  h=`<h2>${S.when?`${+S.when.slice(5)}월, `:''}${esc(place())}에서 시작하는 자취</h2>
<dl><dt>보증금 <span class="dim">나중에 돌려받아요</span></dt><dd>${won(d)}</dd><dt>첫 달 월세</dt><dd>${won(w)}</dd><dt>중개수수료 <span class="dim">최대</span></dt><dd>${won(broker(d,w))}</dd><dt>이사 비용</dt><dd>${won(S.move)}</dd><dt>물건 ${buy.length+S.extra.length}개</dt><dd>${won(goods())}</dd><dt class="sum">이사할 때 필요한 돈</dt><dd class="sum">${won(r1(enter(d,w)+goods()))}</dd></dl>
<p>${m<0?`<b class="bad">${won(-m)}이 모자라요.</b> 보증금을 낮추거나 물건을 줄여 보세요.`:`내 돈 ${won(S.cash)}에서 <b>${won(m)}</b>이 남아요. 월세와 관리비로만 쓰면 ${Math.floor(m/mon())}달 치예요.`}${mon()>S.month?` <b class="bad">매달 ${won(mon()-S.month)}이 넘쳐요.</b>`:''}</p>
${buy.length||S.extra.length?`<h2>살 것</h2><p class="dim">이름을 누르면 지금 가격을 찾아볼 수 있어요.</p><dl>${buy.map(i=>`<dt>${i.n}: ${S.got[i.k].i!=null?`<a target="_blank" rel="noopener" href="https://search.shopping.naver.com/search/all?query=${encodeURIComponent(label(i))}">${label(i)}</a>`:esc(label(i))}</dt><dd>${won(price(i.k))}</dd>`).join('')}${S.extra.map(e=>`<dt>${esc(e.n)}</dt><dd>${won(e.p)}</dd>`).join('')}</dl>`:''}
<h2>계약하기 전에</h2><div>${CHECK.map((t,n)=>`<label class="ck"><input type="checkbox" data-ck="${n}" ${S.ck.includes(n)?'checked':''}><span>${t}</span></label>`).join('')}</div>
<button class="btn" data-act="reset">처음부터 다시</button>
<p class="src">시험판이에요. 물건 가격은 2026년 12월 29일에 찾은 값이라 바뀔 수 있어요. 월세는 다방 "11월 다방여지도"의 평균이에요. 중개수수료는 서울 주택 상한이고 부가세와 오피스텔은 달라요. 계약 전에는 공인중개사에게 꼭 확인하세요. AI 추천 이유와 순위 출처: GenRank.com, ${WK}</p>`}
 $('body').innerHTML=h;document.body.classList.toggle('cmp',S.step==3);
 if(slide){$('body').classList.remove('come');$('body').offsetWidth;$('body').classList.add('come')}
 $('nav').innerHTML=['내 돈','동네','물건','AI 방','준비'].map((t,n)=>`<button data-go="${n}" data-f="n${n}" ${n>S.max?'disabled':''} ${S.step==n?'aria-current="step"':''}>${n+1} ${t}</button>`).join('');
 upd();save();if(S.open==1)S.open=2;
 if(f)document.querySelector(`[data-f="${f}"]`)?.focus({preventScroll:true});
}
const up=()=>scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});
function go(n){S.step=n;S.max=Math.max(S.max,n);S.form=0;S.last='';screen(1);scrollTo(0,0)}
function put(g,t){S.got[cur().k]=g;S.last=t;screen();up()}
async function clip(id,t){let m='복사했어요';try{await navigator.clipboard.writeText(t)}catch{m='복사가 안 돼요'}$(id).textContent=m}
const act={rand(){const p=n=>Math.floor(Math.random()*n);S.deco={lights:1,frame:p(4)?1:0,plant:p(4)?1:0,bear:p(2),cur:1+p(3),rug:1+p(3),pet:1+p(2),wall:p(4),quilt:p(5)};S.last='';screen()},all(){S.all=1;upd()},my(){S.hood='my';screen()},form(){S.form=1;screen()},
 next(){if(S.fix){S.fix=0;return go(3)}if(S.step==2&&S.n<8){S.n++;S.last='';screen(1);return up()}if(S.step==3&&!S.open){S.open=1;screen();return up()}if(S.step==1&&S.max<2)S.n=0;go(S.step+1)},
 back(){if(S.fix){S.fix=0;return go(3)}if(S.step==2&&S.n>0){S.n--;S.last='';return screen(1)}if(S.step==3)S.n=8;go(S.step-1)},
 have(){put({have:1},`${J(cur().n,'은','는')} 있는 거 가져가자.`)},no(){put({no:1},cur().no)},
 reset(){S=start();seen={};screen(1);scrollTo(0,0)},
 async share(){const t=`나는 ${kind()[0]}!\nAI 방이랑 ${TOTAL}개 중 ${same()}개 같아요.\nAI 방 물건값 ${won(topSum)}, 내 방 물건값 ${won(goods())}`,u=document.querySelector('link[rel=canonical]').href;if(navigator.share)try{return await navigator.share({title:document.title,text:t,url:u})}catch(e){if(e.name=='AbortError')return}clip('share',t+`\n${u}\n출처: GenRank.com`)},
 image(){saveImage()},reload(){location.reload()},
 copy(){clip('copy',[`내 자취 계획: ${place()}`,`보증금 ${won(dep())}, 월세 ${won(rent())}, 관리비 ${won(fee())}`,...ITEMS.filter(i=>price(i.k)).map(i=>`${i.n}: ${label(i)} ${won(price(i.k))}`),...S.extra.map(e=>`${e.n} ${won(e.p)}`),`이사할 때 필요한 돈 ${won(r1(enter(dep(),rent())+goods()))}`,'출처: GenRank.com'].join('\n'))}};
document.onclick=e=>{const b=e.target.closest('[data-go],[data-act],[data-hood],[data-pick],[data-del],[data-fix],[data-fixh],[data-deco]');if(!b||b.disabled)return;const d=b.dataset;
 if(d.go){S.fix=0;if(d.go==2&&S.step!=2&&S.max>2)S.n=0;go(+d.go)}else if(d.act)act[d.act]();else if(d.hood){S.hood=+d.hood;upd();save()}
 else if(d.deco){S.deco={...S.deco,[d.deco]:+d.v};screen()}
 else if(d.fix){S.n=+d.fix;S.fix=1;go(2)}else if(d.fixh){S.fix=1;go(1)}
 else if(d.pick){const o=cur().o[d.pick];S.got[cur().k]={i:+d.pick};put({i:+d.pick},`${RO(o.n.split(' ')[0])} 정했다! ${won(Math.max(0,left()))} 남았어.`)}
 else if(d.del){S.extra.splice(+d.del,1);screen()}};
document.oninput=e=>{const t=e.target,v=Math.max(0,+t.value||0);
 if(t.dataset.ck){const n=+t.dataset.ck;S.ck=S.ck.includes(n)?S.ck.filter(x=>x!=n):[...S.ck,n];return save()}
 if(t.id=='cash'){S.cash=v;$('cashR').value=nearC(v)}else if(t.id=='cashR'){S.cash=CASH[v];$('cash').value=S.cash}
 else if(t.id=='month'){S.month=v;$('monthR').value=v}else if(t.id=='monthR'){S.month=v;$('month').value=v}
 else if(t.id=='fee')S.fee=v;else if(t.id=='move')S.move=v;else if(t.id=='when')S.when=t.value;
 else if(t.id=='depR')S.dep=STOP[v];else return;
 upd();save()};
document.onsubmit=e=>{e.preventDefault();const f=e.target,d=Object.fromEntries(new FormData(f)),n=d.n.trim()||'내 물건';
 if(f.dataset.form=='my'){S.my={n,dep:+d.dep,rent:+d.rent,fee:+d.fee};S.hood='my';S.form=0;screen()}
 else if(f.dataset.form=='own')put({n,p:+d.p},`${n}, 잘 찾았다!`);
 else{S.extra.push({n,p:+d.p});S.last=`${n} 추가!`;screen()}};
const KEY='jachwi-plan-9';
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}}
{let d=null;try{d=JSON.parse(localStorage.getItem(KEY))}catch{}
 if(d?.v==9)S={...start(),...d,form:0,fix:0};
 // 물건이나 동네 페이지에서 "내 방에 넣기"로 온 경우
 const q=new URLSearchParams(location.search),it=ITEMS.find(i=>i.k==q.get('item')),n=+q.get('pick'),t=HOOD.findIndex(h=>h.id==q.get('town'));
 if(it?.o[n]&&q.has('pick'))S.got[it.k]={i:n};
 if(t>=0)S.hood=t;
 if(location.search)history.replaceState(null,'',location.pathname);
 screen()}

/* 비교 그림: 방 두 개를 그림 파일 하나로 만든다 */
async function saveImage(){
 const btn=$('image'),W=1080,H=1500,c=document.createElement('canvas'),x=c.getContext('2d');c.width=W;c.height=H;btn.textContent='그림 만드는 중이에요';
 const room=(o,y)=>new Promise((ok,no)=>{const im=new Image();im.onload=()=>{x.save();x.beginPath();x.roundRect(60,y,960,560,28);x.clip();x.drawImage(im,60,y-60,960,691);x.restore();ok()};im.onerror=no;im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 720" width="1000" height="720">${$('defs').innerHTML}${art(o)}</svg>`)});
 const say=(t,X,y,s,a='left',f='"Do Hyeon"')=>{x.font=`${s}px ${f}, sans-serif`;x.textAlign=a;x.fillText(t,X,y)};
 try{
  await document.fonts?.ready;x.fillStyle='#fbf3e6';x.fillRect(0,0,W,H);x.fillStyle='#33291f';say(`나는 ${kind()[0]}`,60,100,60);
  await room({got:Object.fromEntries(RANKED.map(i=>[i.k,{i:i.pick}])),warm:.32},140);await room({got:S.got,deco:S.deco},800);
  x.fillStyle='#33291f';say('AI 추천 1위로 채운 방',60,756,40);say(won(topSum),1020,756,46,'right');say(`내 방 (${place()})`,60,1416,40);say(won(goods()),1020,1416,46,'right');
  x.fillStyle='#6a5b4a';say(`${TOTAL}개 중 ${same()}개가 같아요. 출처: GenRank.com, ${WK}`,60,1466,27,'left','"IBM Plex Sans KR"');
  const b=await new Promise(r=>c.toBlob(r,'image/png')),f=new File([b],'my-room.png',{type:'image/png'});
  if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[f]}))try{await navigator.share({files:[f]});btn.textContent='비교 그림 저장하기';return}catch(e){if(e.name=='AbortError'){btn.textContent='비교 그림 저장하기';return}}
  const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5e3);btn.textContent='저장했어요';
 }catch{btn.textContent='그림을 못 만들었어요. 화면을 캡처해 주세요'}
}
}
