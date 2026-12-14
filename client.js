const COLORS=['#ef5350','#42a5f5','#66bb6a','#ffca28','#ab47bc','#ff7043'],T=16,EM=['❤️','😄','👋','💤'];
const DV=[[0,1],[0,-1],[-1,0],[1,0]],TC=['','#9e9e9e','#43a047','#1e88e5','#8e24aa','#f9a825'],TN=['','흔함','보통','희귀','영웅','전설'];
const HAIR_C=['#5d4037','#3e2723','#6d4c41','#8d6e63','#4e342e','#212121','#5d4037','#ffcc80','#90caf9','#ef9a9a','#795548','#4e342e','#6d4c41','#ec407a','#6d4c41','#212121','#cfd8dc','#8d6e63'];
const OUT_C=[null,'#fff59d','#81d4fa','#a5d6a7','#7e57c2','#ef9a9a','#e3f2fd','#8d6e63','#e53935','#eceff1','#ffcc80','#ffab91','#f8bbd0','#90caf9','#fff59d','#546e7a','#ce93d8','#7e57c2','#fafafa','#a1887f','#43a047','#f48fb1','#26c6da','#1565c0','#90a4ae','#ffe0b2','#ffcc80','#37474f','#7e57c2','#66bb6a','#b3e5fc'];
let ws,me,map,mapId='field',hubMap=1,MAPS=[],pl={},sel=0,mode='lobby',keys={},cam={x:0,y:0},FISH=[],RODS=[],NETS=[],EQ=[],BAITS=[],BUGS=[],CAT_PATTERNS=[],TG=[],LOOK={},items={},st={coins:0,rod:0,net:0,inv:{},dex:{},bugInv:{},bugDex:{},eq:{own:[],on:[null,null,null]},look:{hair:0,outfit:0,hat:0,own:[]},maps:['field'],mission:null,bugMission:null,shop:{pot:[],stall:[],reviews:[],regulars:[],nid:1,baitInv:{},baitId:null}};
const isHub=()=>!!hubMap||mapId==='field';
let panel=0,near=false,nearForestShop=false,nearNpc=false,nearWitch=false,nearMarket=false,nearFire=false,nearAlley=false,nearRoulette=false,fx=null,icons={},sehi={x:18*T,y:14.5*T},witch={x:14.5*T,y:12.5*T},market={x:25.5*T,y:14*T},fire={x:23.5*T,y:16*T},alley={x:7.5*T,y:17.5*T},roulette={x:12.5*T,y:17.5*T},forestShop={x:16.5*T,y:14*T},ALLEY_CAT_LOOK={n:'갱냥',color:'#37474f'},ALLEY_CATS=[{id:0,n:'갱냥',color:'#37474f'},{id:1,n:'갱냥',color:'#37474f'},{id:2,n:'갱냥',color:'#37474f'}],unlocked=['field'],selMap='field',roomName='',roomMax=10,roomOwner='',roomTheme='default',THEMES=[],BAIT_BOX={price:180,n:6},APPRAISE_COST=25;
let alleyOpen=0,alleyPhase='pick',alleyFishId=null,alleyFishN='',alleyOrder=[0,1,2],alleyShuffleTimer=null,alleyResult=null,alleyEater=1,alleyRAF=null,alleyScene=null;
let rouletteOpen=0,roulettePhase='bet',rouletteColor='red',rouletteAmount=100,rouletteMin=10,rouletteMax=50000,rouletteRAF=null,rouletteSpin=null;
let mapNpcs=[],nearMapNpcId=null,mapGameOpen=0,lumiRAF=null,lumiState=null,forgeState=null,rpsState=null,rpsAmount=50,rpsMin=10,rpsMax=5000;
let mini=null,dexOpen=0,dexKind='fish',dexTab='p',bagTab=0,eqSubTab=0,fishTierTab=0,panelScrollKeep={tab:-1,y:0},shopScrollKeep={key:'',y:0},witchOpen=0,witchTab=0,shopMode='witch',lookHover=null,lookThumbs={},chatLog=[],chatHideTimer=null,marketTimer=null,dancing=0,brewPick=[],grillPick=[],fireTimer=null,grillAnimTimer=null,grillTossUntil=0,brewAnimTimer=null,brewTossUntil=0,brewTossId=null,brewStirUntil=0;
let tradeOpen=0,tradeMe=null,tradeYou=null,tradeNick='',tradeOtherId=0,tradeOffer={coins:0,fish:{},bait:{}},profOpen=0,tradeReqFrom=0;
const GRILL_BATCH_MAX=5;
const BREW_MAX=3;
const $=id=>document.getElementById(id),fById=id=>FISH.find(f=>f.id==id);
COLORS.forEach((c,i)=>{const d=document.createElement('div');d.className='sw'+(i?'':' on');d.style.background=c;d.onclick=()=>{sel=i;[...$('sws').children].forEach((e,j)=>e.classList.toggle('on',i==j))};$('sws').append(d)});
$('uid').value=localStorage.uid||'';
function connect(){ws=new WebSocket((location.protocol=='https:'?'wss://':'ws://')+location.host);ws.onopen=()=>{const tok=localStorage.token;if(tok)tx({t:'auth',mode:'session',token:tok});else refresh()};ws.onclose=()=>{$('err').textContent='연결 끊김. 새로고침 해주세요';if(mode=='game')leave(true)};ws.onmessage=e=>on(JSON.parse(e.data))}
const tx=o=>ws.readyState==1&&ws.send(JSON.stringify(o));
function refresh(){tx({t:'list'})}
let myName='';
function auth(mode){localStorage.uid=$('uid').value;tx({t:'auth',mode,name:$('uid').value,password:$('upw').value})}
function showAuth(){myName='';$('auth').style.display='block';$('main').style.display='none';$('lobby').classList.remove('playing');$('upw').value='';$('uid').value=localStorage.uid||'';$('err').textContent=''}
function logout(){tx({t:'logout'});localStorage.removeItem('token');showAuth()}
function who(){$('who').innerHTML=`👋 ${esc(myName)}님 · 🪙 ${coinsOf()} <button onclick="logout()" style="padding:2px 8px;margin-left:8px;background:#ef9a9a">로그아웃</button>`}
function renderMapPick(){const box=$('mapPick');if(!MAPS.length){box.innerHTML='';return}
 box.innerHTML='<b>시작 맵</b><div>'+MAPS.map(m=>{const ok=unlocked.includes(m.id),on=selMap===m.id;
  return `<span class="mapchip ${ok?'':'lock'} ${on?'on':''}" onclick="${ok?`selMap='${m.id}';renderMapPick()`:''}">${m.emoji} ${m.n}${ok?'':' 🔒'}</span>`}).join('')+'</div>'}
function create(){tx({t:'create',name:$('rname').value,password:$('rpw').value,max:$('rmax').value,color:sel,mapId:selMap});$('rpw').value=''}
function joinRoom(id,locked,owner){if(!locked||owner===myName){tx({t:'join',id,password:'',color:sel});return}const row=$('jp-'+id);if(row){row.style.display=row.style.display==='none'?'flex':'none';return}}
function doJoin(id){const inp=$('jw-'+id);tx({t:'join',id,password:inp?inp.value:'',color:sel})}
function leave(q){closeMenu();if(tradeOpen||tradeReqFrom){tx({t:'tradeCancel'});closeTradeUi();hideTradeReq()}if(mapGameOpen)closeMapGameUi(1);closeModals();if(!q)tx({t:'leave'});mode='lobby';panel=0;dexOpen=0;witchOpen=0;stopMini();who();$('game').style.display='none';$('lobby').style.display='flex';$('lobby').classList.add('playing');pl={};chatLog=[];clearTimeout(chatHideTimer);chatHideTimer=null;renderChatLog();$('err').textContent='';refresh()}
function closeMenu(){const m=$('menu');if(m)m.classList.remove('open')}
function togMenu(e){if(e)e.stopPropagation();$('menu').classList.toggle('open')}
function menuGo(act){closeMenu();if(act==='bag')togBag();else if(act==='dex')togDex();else if(act==='maps')togMaps();else if(act==='leave')leave()}
document.addEventListener('pointerdown',e=>{const m=$('menu'),b=$('menuBtn');if(!m||!m.classList.contains('open'))return;if(m.contains(e.target)||(b&&b.contains(e.target)))return;closeMenu()},{passive:true})
let qtyOpen=0,qtyState=null;
function modalOpen(){return !!(panel||dexOpen||witchOpen||tradeOpen||profOpen||alleyOpen||rouletteOpen||mapGameOpen||qtyOpen||($('npcbox')&&$('npcbox').style.display==='block')||($('discover')&&$('discover').style.display==='block')||($('witchbox')&&$('witchbox').style.display==='flex')||($('profbox')&&$('profbox').style.display==='block')||($('tradebox')&&$('tradebox').style.display==='flex'))}
function syncModalShade(){const s=$('modalShade');if(!s)return;s.style.display=modalOpen()?'block':'none';s.style.zIndex=qtyOpen?'110':'35'}
function closeQtyBox(){qtyOpen=0;qtyState=null;const b=$('qtybox');if(b){b.style.display='none';b.innerHTML=''}syncModalShade()}
function openBaitQty(mode,id){
 const b=(BAITS||[]).find(x=>x.id===id);if(!b)return;
 const have=baitInv()[b.id]|0;
 const unitBuy=b.price|0,unitSell=Math.max(1,Math.floor(unitBuy*0.4));
 const max=mode==='buy'?Math.max(1,Math.min(999,unitBuy?Math.floor(coinsOf()/unitBuy):999)):have;
 if(mode==='sell'&&!have){toast('보유한 미끼가 없어요',1);return}
 if(mode==='buy'&&(!near||max<1)){toast(near?'코인이 부족해요':'상점 앞에서 해주세요',1);return}
 qtyState={mode,id:b.id,name:b.n,have,unitBuy,unitSell,max,n:mode==='buy'?Math.min(b.pack||1,max):Math.min(have,Math.max(1,have))};
 qtyOpen=1;renderQtyBox();syncModalShade();
}
function setQtyN(n){
 if(!qtyState)return;
 qtyState.n=Math.max(1,Math.min(qtyState.max|0,Math.floor(Number(n)||1)));
 renderQtyBox();
}
function nudgeQty(d){if(!qtyState)return;setQtyN((qtyState.n|0)+d)}
function confirmQty(){
 if(!qtyState)return;
 const{mode,id,n}=qtyState;
 closeQtyBox();
 if(mode==='buy')tx({t:'buybait',id,n});
 else if(mode==='sell')tx({t:'sell',kind:'bait',id,n});
}
function renderQtyBox(){
 const box=$('qtybox');if(!box||!qtyState)return;
 const{mode,name,have,unitBuy,unitSell,max,n}=qtyState;
 const unit=mode==='buy'?unitBuy:unitSell;
 const total=unit*(n|0);
 const title=mode==='buy'?`구매 · ${name}`:`판매 · ${name}`;
 const tip=mode==='buy'?`보유 ${have} · 개당 ${unitBuy}🪙`:`보유 ${have} · 개당 ${unitSell}🪙`;
 box.style.display='flex';
 box.innerHTML=`<div class="qty-card"><button class="modal-x" onclick="closeQtyBox()" aria-label="닫기">✕</button>
  <h3>${esc(title)}</h3>
  <p class="qty-tip">${esc(tip)}</p>
  <div class="qty-row"><button type="button" onclick="nudgeQty(-1)">−</button>
   <input id="qtyIn" type="number" min="1" max="${max}" value="${n|0}" oninput="setQtyN(this.value)">
   <button type="button" onclick="nudgeQty(1)">+</button></div>
  <div class="qty-quick"><button type="button" onclick="setQtyN(1)">1</button>
   <button type="button" onclick="setQtyN(Math.min(${max},10))">10</button>
   <button type="button" onclick="setQtyN(Math.min(${max},50))">50</button>
   <button type="button" onclick="setQtyN(${max})">${mode==='buy'?'최대':'전부'}</button></div>
  <p class="qty-total">${mode==='buy'?'결제':'회수'} <b>${total.toLocaleString()}🪙</b> · ${n|0}개</p>
  <div class="qty-actions"><button type="button" onclick="closeQtyBox()">취소</button>
   <button type="button" class="${mode==='sell'?'sell-btn':''}" onclick="confirmQty()">${mode==='buy'?'구매':'판매'}</button></div></div>`;
 const inp=$('qtyIn');if(inp)setTimeout(()=>{inp.focus();inp.select()},0);
}
function closeModals(){closeQtyBox();panel=0;dexOpen=0;witchOpen=0;profOpen=0;stopMarketTimer();stopFireTimer();stopGrillAnim();stopBrewAnim();if(alleyOpen)closeAlleyUi(1);if(rouletteOpen)closeRouletteUi(1);if(mapGameOpen)closeMapGameUi(1);if($('discover'))$('discover').style.display='none';if($('npcbox'))$('npcbox').style.display='none';if($('witchbox'))$('witchbox').style.display='none';if($('profbox'))$('profbox').style.display='none';if(!tradeOpen&&$('tradebox'))$('tradebox').style.display='none';renderPanel();renderDex();syncModalShade()}
function showChatLog(){const box=$('chatlog');if(!box||!chatLog.length)return;box.classList.remove('hide');clearTimeout(chatHideTimer);chatHideTimer=setTimeout(()=>{box.classList.add('hide')},6500)}
function pushChat(nick,text,mine){chatLog.push({nick,text,mine:!!mine,t:Date.now()});if(chatLog.length>40)chatLog.shift();renderChatLog();showChatLog()}
function renderChatLog(){const box=$('chatlog');if(!box)return;box.innerHTML=chatLog.map(c=>`<div class="cl${c.mine?' me':''}"><b>${esc(c.nick)}</b>${esc(c.text)}</div>`).join('');box.scrollTop=box.scrollHeight;if(!chatLog.length)box.classList.add('hide')}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const jsStr=s=>String(s).replace(/\\/g,'\\\\').replace(/'/g,"\\'");
function toast(t,bad){const d=document.createElement('div');d.textContent=t;if(bad)d.className='bad';$('toast').append(d);setTimeout(()=>d.remove(),3300)}
function eqTags(){
 const s=new Set(((st.eq&&st.eq.on)||[]).filter(Boolean).map(id=>(EQ.find(e=>e.id==id)||{}).tag));
 const b=baitOf();if(b&&b.tag!=null)s.add(b.tag);return s;
}
function baitInv(){return(st.shop&&st.shop.baitInv)||{}}
function baitOf(){const id=st.shop&&st.shop.baitId;return(BAITS.find(b=>b.id===id)&& (baitInv()[id]|0)>0)?BAITS.find(b=>b.id===id):null}
function baitCount(){return Object.values(baitInv()).reduce((a,n)=>a+(n|0),0)}
function coinsOf(){const n=Number(st.coins);return Number.isFinite(n)?Math.max(0,Math.floor(n)):0}
function syncRn(){const mid=MAPS.find(x=>x.id===mapId)||{};const n=Object.keys(pl).length;const mx=roomMax||'?';$('rn').textContent='🏡 '+roomName+' · '+(mid.emoji||'')+' '+(mid.n||'')+' · 👥 '+n+'/'+mx}
let statOpen=localStorage.statOpen==='1';
function togStat(e){if(e){e.preventDefault();e.stopPropagation()}statOpen=!statOpen;localStorage.statOpen=statOpen?'1':'0';hud()}
function hud(){
 st.coins=coinsOf();
 const m=st.mission,aff=st.catAff|0,lucky=!!(st.catFollow&&aff>=100);
 const tags=[...eqTags()].map(t=>TG[t]?TG[t][1]:'').join('');
 const b=baitOf();
 const pat=catPatternOf(st.catPattern||(st.shop&&st.shop.catPattern));
 const box=$('stat'),main=$('statMain'),extra=$('statExtra'),tog=$('statTog');
 if(!box||!main||!extra||!tog)return;
 box.classList.toggle('open',!!statOpen);
 main.textContent=`🪙 ${st.coins} · 🪱 ${baitCount()}`;
 const bm=st.bugMission;
 const gear=mapId==='forest'
  ?`🦋 ${st.net?`+${st.net} ${esc((NETS[st.net]||{}).n||'잠자리채')}`:'없음'}`
  :`🎣 ${st.rod?`+${st.rod} ${esc(RODS[st.rod].n)}`:'없음'} · 히팅존↑${tags?' '+tags:''}`;
 extra.innerHTML=`${gear}<br>🪱 ${b?esc(b.n)+' ×'+(baitInv()[b.id]|0):'미끼 없음'}<br>🐱 ${aff}/100${st.catFollow?' · 동행':''}${pat?' · '+esc(pat.n):''}${lucky?(pat&&pat.rare?' · ✨대행운':' · 🍀낚시행운'):''}${m?`<br>📜 ${esc(m.n)} ${m.cur}/${m.need}${m.done?' ✅':''}`:''}${bm?`<br>🦋 ${esc(bm.n)} ${bm.cur}/${bm.need}${bm.done?' ✅':''}`:''}`;
 tog.textContent=statOpen?'접기':'더보기';
}
function catPatternOf(id){return(CAT_PATTERNS||[]).find(p=>p.id===id)||null}
function showDiscover(m){
 const box=$('discover');box.style.display='block';
 let img='';
 if(m.kind==='fish'){const f=fById(m.id)||{n:m.name,c:m.c,shape:m.shape,t:m.tier};img=`<img src="${icon(f)}" style="width:120px;height:72px">`}
 else if(m.kind==='bug'){const b=(BUGS||[]).find(x=>x.id===m.id)||{id:m.id,c:m.c||'#9ccc65',shape:m.shape||shapeOfBug({id:m.id})};img=`<img src="${bugIcon(b)}" alt="" style="width:120px;height:72px;image-rendering:pixelated">`}
 const title=m.kind==='fish'?'📖 신규 도감!':m.kind==='bug'?'🐛 새 곤충!':m.kind==='look'?'👗 새 코스튬!':'🎁 새 아이템!';
 box.innerHTML=`<h2>${title}</h2><div class="hero">${img}<div style="font-size:20px;font-weight:800;margin-top:8px">${esc(m.name||'')}</div>${m.tier?`<div style="color:${TC[m.tier]}">${TN[m.tier]}</div>`:''}</div><button style="width:100%" onclick="$('discover').style.display='none';syncModalShade()">확인</button>`;
 syncModalShade();
}
function on(m){
 if(m.t=='rooms'){$('rooms').innerHTML=m.rooms.length?'':'<i>열린 서버가 없어요. 만들어 보세요!</i>';m.rooms.forEach(r=>{const wrap=document.createElement('div');const d=document.createElement('div');d.className='room';
  const mid=MAPS.find(x=>x.id===r.mapId);d.innerHTML=`<span>${r.locked?'🔒':'🌿'} ${esc(r.name)} <small>(${esc(r.owner)}${mid?' · '+mid.emoji:''})</small></span><span>${r.n}/${r.max} </span>`;
  const b=document.createElement('button');b.textContent=r.locked&&r.owner===myName?'재입장':'입장';b.onclick=()=>joinRoom(r.id,r.locked,r.owner);d.lastChild.append(b);wrap.append(d);
  if(r.locked){const jp=document.createElement('div');jp.id='jp-'+r.id;jp.className='row';jp.style.cssText='display:none;margin:0 0 6px';jp.innerHTML=`<input id="jw-${r.id}" type="password" placeholder="서버 비밀번호" style="flex:1"><button style="flex:0">확인</button>`;jp.querySelector('button').onclick=()=>doJoin(r.id);jp.querySelector('input').onkeydown=e=>{if(e.key==='Enter')doJoin(r.id)};wrap.append(jp)}$('rooms').append(wrap)})}
 else if(m.t=='err')$('err').textContent=m.msg;
 else if(m.t=='authfail'){localStorage.removeItem('token');showAuth();$('err').textContent=m.msg||'다시 로그인해 주세요'}
 else if(m.t=='logoutok'){localStorage.removeItem('token');showAuth()}
 else if(m.t=='authok'){if(m.token)localStorage.token=m.token;localStorage.uid=m.name;myName=m.name;st.coins=Number.isFinite(Number(m.coins))?Math.max(0,Math.floor(Number(m.coins))):0;unlocked=m.maps||['field'];selMap=unlocked[0]||'field';$('auth').style.display='none';$('main').style.display='block';$('lobby').classList.add('playing');$('err').textContent='';$('upw').value='';who();renderMapPick();refresh()}
 else if(m.t=='joined'){me=m.id;map=m.map;mapId=m.mapId;hubMap=m.hub!=null?!!m.hub:(mapId==='field');MAPS=m.maps||MAPS;FISH=m.fish;RODS=m.rods;NETS=m.nets||[];EQ=m.equip;BAITS=m.baits||[];BUGS=m.bugs||[];CAT_PATTERNS=m.catPatterns||[];TG=m.tags;LOOK=m.look||LOOK;THEMES=m.themes||[];BAIT_BOX=m.baitBox||BAIT_BOX;APPRAISE_COST=m.appraiseCost||APPRAISE_COST;roomTheme=m.theme||'default';roomOwner=m.owner||'';unlocked=m.unlocked||unlocked;sehi=m.sehi||sehi;witch=m.witch||witch;market=m.market||market;fire=m.fire||fire;alley=m.alley||alley;roulette=m.roulette||roulette;ALLEY_CATS=m.alleyCats||ALLEY_CATS;mapNpcs=m.mapNpcs||[];if(m.forestShop)forestShop=m.forestShop;st=m.me||st;st.shop=st.shop||{pot:[],stall:[],reviews:[],regulars:[],grillBag:[],nid:1,baitInv:{},baitId:null};st.bugInv=st.bugInv||{};st.bugDex=st.bugDex||{};st.net=st.net|0;st.bugMission=st.bugMission||null;st.catAff=st.catAff|0;st.catFollow=!!st.catFollow;st.catPattern=st.catPattern||(st.shop&&st.shop.catPattern)||null;st.coins=Number.isFinite(Number(st.coins))?Math.max(0,Math.floor(Number(st.coins))):0;items={};icons={};lookThumbs={};lookHover=null;m.items.forEach(i=>items[i.id]=i);pl={};m.players.forEach(add);roomName=m.name||'';roomMax=m.max|0||10;tradeOpen=0;profOpen=0;hideTradeReq();closeMapGameUi(0);near=nearNpc=nearWitch=nearMarket=nearFire=nearAlley=nearRoulette=false;nearMapNpcId=null;if($('tradebox'))$('tradebox').style.display='none';if($('profbox'))$('profbox').style.display='none';syncRn();mode='game';$('lobby').style.display='none';$('game').style.display='block';$('err').textContent='';cam.x=pl[me].x;cam.y=pl[me].y;hud();syncFishBtn()}
 else if(m.t=='map'){map=m.map;mapId=m.mapId;hubMap=m.hub!=null?!!m.hub:(mapId==='field');if(m.theme)roomTheme=m.theme;mapNpcs=m.mapNpcs||[];if(m.forestShop)forestShop=m.forestShop;items={};(m.items||[]).forEach(i=>items[i.id]=i);closeMapGameUi(0);near=nearForestShop=nearNpc=nearWitch=nearMarket=nearFire=nearAlley=nearRoulette=false;nearMapNpcId=null;if(mapId!=='forest'&&dexKind==='bug')dexKind='fish';if(panel)renderPanel();if(dexOpen)renderDex();syncRn()}
 else if(m.t=='theme'){roomTheme=m.id||'default';toast('방 테마가 바뀌었어요')}
 else if(m.t=='pj'){add(m);syncRn()}else if(m.t=='pl'){delete pl[m.id];syncRn()}
 else if(m.t=='profile'){showProfile(m)}
 else if(m.t=='kicked'){toast('방장에 의해 강퇴됐어요',1);leave(true)}
 else if(m.t=='tradeReq'){showTradeReq(m)}
 else if(m.t=='tradeReqGone'){hideTradeReq()}
 else if(m.t=='tradeOpen'){hideTradeReq();openTradeUi(m)}
 else if(m.t=='tradeState'){applyTradeState(m)}
 else if(m.t=='tradeCancel'){hideTradeReq();closeTradeUi();toast(m.reason||'교환 취소',1)}
 else if(m.t=='tradeDone'){closeTradeUi();if(panel)renderPanel()}
 else if(m.t=='appraised'){if(st.shop){st.shop.appraised=st.shop.appraised||{};st.shop.appraised[m.id]=1}if(dexOpen)renderDex()}
 else if(m.t=='enhance'){if(m.kind==='net'){if(m.ok)toast(`⚡ 잠자리채 강화 성공! +${m.net|0}`);else toast('💥 강화 실패… 잠자리채가 부서졌어요',1)}else{if(m.ok)toast(`⚡ 강화 성공! +${m.rod|0}`);else toast('💥 강화 실패… 낚시대가 부서졌어요',1)}if(panel)renderPanel()}
 else if(m.t=='look'&&pl[m.id]){pl[m.id].look=m.look;pl[m.id].eq=m.eq}
 else if(m.t=='cat'){if(pl[m.id]){pl[m.id].catFollow=!!m.follow;pl[m.id].catPattern=m.pattern||null}if(m.id===me){st.catFollow=!!m.follow;st.catPattern=m.pattern||null;if(st.shop)st.shop.catPattern=m.pattern||null;hud()}}
 else if(m.t=='s'){m.p.forEach(([id,x,y,d,mv,f])=>{const p=pl[id];if(p){p.tx=x;p.ty=y;p.dir=d;p.mv=mv;p.f=f}});if(m.bugs){m.bugs.forEach(([id,x,y])=>{const it=items[id];if(it){it.x=x;it.y=y}});syncFishBtn()}}
 else if(m.t=='chat'&&pl[m.id]){pl[m.id].say={text:m.text,t:Date.now()};pushChat(pl[m.id].nick||'?',m.text,m.id===me)}
 else if(m.t=='emote'&&pl[m.id])pl[m.id].em={e:EM[m.e]||'❤️',t:Date.now()};
 else if(m.t=='me'){st={...st,...m};st.coins=coinsOf();if(m.shop)st.shop=m.shop;if(m.dancing!=null)dancing=!!m.dancing;if(m.catAff!=null)st.catAff=m.catAff|0;if(m.catFollow!=null){st.catFollow=!!m.catFollow;if(pl[me])pl[me].catFollow=st.catFollow}if(m.catPattern!=null||(m.shop&&m.shop.catPattern!=null)){st.catPattern=m.catPattern||m.shop.catPattern;if(pl[me])pl[me].catPattern=st.catPattern}if(m.maps)unlocked=m.maps;if(pl[me]){if(m.look)pl[me].look=m.look;if(m.eq)pl[me].eq=m.eq}hud();syncFishBtn();renderPanel();renderDex();if(witchOpen){if(shopMode==='market'&&witchTab===0&&$('mktCanvas')){const btn=$('witchbox')&&$('witchbox').querySelector('button.dance-on,button[onclick*=doDance]');if(btn){btn.className=dancing?'dance-on':'';btn.textContent=dancing?'💃 춤 그만':'💃 춤이나 추자'}paintMarketScene();refreshMarketLists(true)}else if(shopMode==='fire'){if(!softRefreshFireUi())renderShopUi()}else renderShopUi()}}
 else if(m.t=='witch'){st.shop=m.shop||st.shop;witchOpen=1;shopMode='witch';witchTab=0;openShopUi()}
 else if(m.t=='market'){st.shop=m.shop||st.shop;witchOpen=1;shopMode='market';witchTab=0;openShopUi()}
 else if(m.t=='fire'){st.shop=m.shop||st.shop;witchOpen=1;shopMode='fire';witchTab=0;openShopUi()}
 else if(m.t=='brewok'){st.shop=st.shop||{pot:[]};brewPick=[];brewTossId=null;brewTossUntil=0;brewStirUntil=0;if(witchOpen)renderShopUi()}
 else if(m.t=='grillStart'){st.shop=st.shop||{};if(m.cooking)st.shop.cooking=m.cooking;grillPick=[];grillTossUntil=performance.now()+900;if(witchOpen&&shopMode==='fire')renderShopUi()}
 else if(m.t=='grillFail'){
  if(st.shop)st.shop.cooking=null;
  const back=Array.isArray(m.fishIds)&&m.fishIds.length?m.fishIds:(m.fishId?[m.fishId]:[]);
  back.forEach(id=>{if(id)st.inv[id]=(st.inv[id]|0)+1});
  if(witchOpen&&shopMode==='fire')renderShopUi();
 }
 else if(m.t=='grillok'){if(st.shop)st.shop.cooking=null;grillPick=[];if(st.shop){st.shop.grillBag=st.shop.grillBag||[];(m.items||(m.item?[m.item]:[])).forEach(it=>{if(it&&!st.shop.grillBag.some(x=>x.id===it.id))st.shop.grillBag.push(it)})}if(witchOpen&&shopMode==='fire')renderShopUi()}
 else if(m.t=='it+')items[m.it.id]=m.it;else if(m.t=='it-')delete items[m.id];
 else if(m.t=='bug'){
  if(m.s=='swing'){startMini({zone:m.zone,speed:m.speed,kind:'bug',id:m.id,name:m.name,tier:m.tier});const t=$('minigame')&&$('minigame').querySelector('b');if(t)t.textContent='채집!'}
  else if(m.s=='miss'){stopMini();toast('도망갔어요',1);syncFishBtn()}
  else if(m.s=='catch'){stopMini();toast(`[${TN[m.tier||1]}] ${m.name||'곤충'} 채집!`);syncFishBtn();if(panel)renderPanel()}
 }
 else if(m.t=='toast')toast(m.text,m.bad);
 else if(m.t=='big')toast(`🎉 ${m.nick}님이 [${TN[m.tier]}] ${m.fish}을(를) 낚았어요!`);
 else if(m.t=='unlock'){unlocked=st.maps||unlocked;toast(m.name?`🗺️ ${m.name} 해금!`:'새 맵 해금!');renderMapPick()}
 else if(m.t=='discover')showDiscover(m);
 else if(m.t=='npc'){const b=$('npcbox');b.style.display='block';b.innerHTML=`<h2>🎀 세히</h2><div class="box">${esc(m.text||'')}</div>${m.mission?`<div class="bar"><i style="width:${(m.mission.cur/m.mission.need)*100}%"></i></div><small>${m.mission.cur}/${m.mission.need}</small>`:''}<div class="row" style="margin-top:8px"><button style="flex:1" onclick="$('npcbox').style.display='none';syncModalShade()">닫기</button>${st.mission&&!st.mission.done?`<button style="flex:1;background:#ef9a9a" onclick="tx({t:'npc',act:'skip'});$('npcbox').style.display='none';syncModalShade()">포기</button>`:''}</div>`;syncModalShade()}
 else if(m.t=='fabre'){
  const b=$('npcbox');b.style.display='block';
  b.innerHTML=`<h2>🧭 파브르</h2><div class="box">${esc(m.text||'')}</div>${m.mission?`<div class="bar"><i style="width:${(m.mission.cur/m.mission.need)*100}%"></i></div><small>${m.mission.cur}/${m.mission.need}</small>`:''}<div class="row" style="margin-top:8px"><button style="flex:1" onclick="$('npcbox').style.display='none';syncModalShade()">닫기</button>${st.bugMission&&!st.bugMission.done?`<button style="flex:1;background:#ef9a9a" onclick="tx({t:'fabre',act:'skip'});$('npcbox').style.display='none';syncModalShade()">포기</button>`:''}</div>`;
  syncModalShade();
 }
 else if(m.t=='alley'){handleAlleyMsg(m)}
 else if(m.t=='roulette'){handleRouletteMsg(m)}
 else if(m.t=='lumi'){handleLumiMsg(m)}
 else if(m.t=='forge'){handleForgeMsg(m)}
 else if(m.t=='rps'){handleRpsMsg(m)}
 else if(m.t=='fish'){const s=m.s;
  if(s=='cast'){stopMini();const t=$('minigame')&&$('minigame').querySelector('b');if(t)t.textContent='입질!'}
  else if(s=='bite'){startMini({...m,kind:'fish'});const t=$('minigame')&&$('minigame').querySelector('b');if(t)t.textContent='입질!'}
  else if(s=='miss'){stopMini();toast('도망갔어요',1)}
  else if(s=='early'){stopMini();toast('너무 일찍!',1)}
  else if(s=='cancel')stopMini();
  else if(s=='catch'){stopMini();const f=fById(m.id);fx={f,t:Date.now()};toast(`[${TN[f.t]}] ${f.n}`)}}
}
function add(p){pl[p.id]={...p,tx:p.x,ty:p.y,dir:0,mv:0,f:0,look:p.look||{hair:0,outfit:0,hat:0},eq:p.eq||{on:[null,null,null]},catFollow:!!p.catFollow,catPattern:p.catPattern||null}}
function icon(f,dk){const k=(f.id||f.n)+':'+(f.shape||'')+(dk?'d':'')+':v3';if(icons[k])return icons[k];const c=document.createElement('canvas');c.width=64;c.height=40;const ctx=c.getContext('2d');ctx.imageSmoothingEnabled=false;fishDraw(ctx,32,20,dk?'#555':(f.c||'#888'),f.shape||'fish',1.8,f.n||'');return icons[k]=c.toDataURL()}
function bugIcon(b,dk){
  const sh=b.shape||shapeOfBug(b);
  const k='bug:'+(b.id||b.n)+':'+sh+(dk?'d':'')+':v2';
  if(icons[k])return icons[k];
  const c=document.createElement('canvas');c.width=64;c.height=40;const ctx=c.getContext('2d');
  ctx.imageSmoothingEnabled=false;
  bugDraw(ctx,32,20,dk?'#666':(b.c||'#9ccc65'),sh,1.85);
  return icons[k]=c.toDataURL();
}
function shapeOfBug(b){
  if(b&&b.shape)return b.shape;
  const id=b&&b.id;
  return({bug0:'ladybug',bug1:'grasshopper',bug2:'butterfly',bug3:'dragonfly',bug4:'beetle',bug5:'stag',bug6:'firefly',bug7:'cricket',bug8:'golden'})[id]||'bug';
}
function bugDraw(c,x,y,col,shape,sc){
 sc=sc||1;
 const r=(xx,yy,w,h,clr)=>{c.fillStyle=clr||col;c.fillRect(Math.round(x+xx*sc),Math.round(y+yy*sc),Math.max(1,Math.ceil(w*sc)),Math.max(1,Math.ceil(h*sc)))};
 const dk=s=>{if(!col||col[0]!=='#')return'#333';const n=parseInt(col.slice(1),16),rr=Math.max(0,(n>>16)-s),gg=Math.max(0,((n>>8)&255)-s),bb=Math.max(0,(n&255)-s);return '#'+((rr<<16)|(gg<<8)|bb).toString(16).padStart(6,'0')};
 const lt=s=>{if(!col||col[0]!=='#')return'#eee';const n=parseInt(col.slice(1),16),rr=Math.min(255,(n>>16)+s),gg=Math.min(255,((n>>8)&255)+s),bb=Math.min(255,(n&255)+s);return '#'+((rr<<16)|(gg<<8)|bb).toString(16).padStart(6,'0')};
 const eye=(ex,ey)=>{r(ex,ey,2,2,'#fff');r(ex+.5,ey+.5,1,1,'#111')};
 if(shape==='ladybug'){
  r(-6,-3,12,8);r(-5,-4,10,2,lt(30));r(-4,-2,3,3,'#111');r(1,-2,3,3,'#111');r(-2,1,3,3,'#111');r(-1,-3,2,7,'#111');
  r(-7,-1,2,3,'#212121');r(6,-1,2,3,'#212121');r(-3,-6,2,3,'#212121');r(1,-6,2,3,'#212121');eye(-3,-4);eye(1,-4);
 }else if(shape==='grasshopper'){
  r(-5,-2,11,4);r(-7,-3,4,4);r(4,-4,5,3);r(-4,-4,3,3);r(0,-4,3,3);r(-3,2,3,5);r(2,2,3,4);r(4,1,7,2);r(9,0,3,2);
  eye(-6,-4);r(-2,0,6,1,dk(40));
 }else if(shape==='butterfly'){
  r(-1,-3,3,7,dk(25));r(-9,-5,8,6);r(2,-5,8,6);r(-8,-3,6,2,'#fff');r(3,-3,6,2,'#fff');
  r(-8,1,6,3,dk(35));r(3,1,6,3,dk(35));r(-7,-1,4,1,lt(50));r(4,-1,4,1,lt(50));eye(-1,-5);
 }else if(shape==='dragonfly'){
  r(-8,-1,14,3);r(-10,-3,4,4);r(5,-3,5,4);r(-5,-5,5,4,lt(55));r(0,-5,5,4,lt(55));r(-5,2,5,4,lt(55));r(0,2,5,4,lt(55));
  eye(-9,-4);r(8,0,4,1,dk(30));
 }else if(shape==='beetle'){
  r(-6,-3,12,8);r(-5,-4,10,2,lt(25));r(-7,-2,2,4);r(6,-2,2,4);r(-3,-6,2,4,'#212121');r(1,-6,2,4,'#212121');
  eye(-3,-2);eye(1,-2);r(-1,1,3,1,lt(40));r(-4,4,3,2);r(1,4,3,2);
 }else if(shape==='stag'){
  r(-5,-2,10,7);r(-4,-3,8,2,lt(25));r(-10,-6,5,3);r(-11,-9,4,4);r(6,-6,5,3);r(8,-9,4,4);
  eye(-2,-1);eye(1,-1);r(-7,-1,3,3);r(5,-1,3,3);r(-3,4,3,2);r(1,4,3,2);
 }else if(shape==='firefly'){
  r(-4,-3,8,6);r(-3,-4,6,2,lt(40));r(-7,-2,3,3,lt(50));r(5,-2,3,3,lt(50));r(-2,-1,4,3,'#fffde7');r(-1,0,2,2,'#fff59d');
  r(-5,3,3,2);r(3,3,3,2);r(-1,-6,2,3,lt(30));eye(-2,-3);
 }else if(shape==='cricket'){
  r(-5,-2,10,5);r(-7,-3,4,4);r(3,-4,5,3);r(-4,-4,3,3);r(0,-4,3,3);r(-6,2,3,5);r(0,2,3,5);r(3,1,7,2);r(8,0,3,2);
  eye(-6,-4);r(-2,0,5,1,dk(40));
 }else if(shape==='golden'){
  r(-6,-3,12,8);r(-5,-4,10,2,lt(50));r(-7,-2,2,4);r(6,-2,2,4);r(-3,-7,2,4,'#ffe082');r(1,-7,2,4,'#ffe082');
  eye(-3,-2);eye(1,-2);r(-1,1,3,1,'#fff9');r(-1,-1,2,1,'#fff');r(0,4,2,2,lt(60));
 }else{
  r(-5,-2,10,6);r(-6,-1,2,3);r(5,-1,2,3);r(-3,-4,3,3);r(1,-4,3,3);r(-3,3,3,2);r(1,3,3,2);eye(-2,-1);eye(1,-1);
 }
}
function fishDraw(c,x,y,col,shape,sc,name){
 sc=sc||1; name=name||'';
 const r=(xx,yy,w,h,clr)=>{c.fillStyle=clr||col;c.fillRect(Math.round(x+xx*sc),Math.round(y+yy*sc),Math.max(1,Math.ceil(w*sc)),Math.max(1,Math.ceil(h*sc)))};
 const dk=s=>{if(col[0]!=='#')return '#333';const n=parseInt(col.slice(1),16),rr=Math.max(0,(n>>16)-s),gg=Math.max(0,((n>>8)&255)-s),bb=Math.max(0,(n&255)-s);return '#'+((rr<<16)|(gg<<8)|bb).toString(16).padStart(6,'0')};
 const lt=s=>{if(col[0]!=='#')return '#eee';const n=parseInt(col.slice(1),16),rr=Math.min(255,(n>>16)+s),gg=Math.min(255,((n>>8)&255)+s),bb=Math.min(255,(n&255)+s);return '#'+((rr<<16)|(gg<<8)|bb).toString(16).padStart(6,'0')};
 const eye=(ex,ey)=>{r(ex,ey,2,2,'#fff');r(ex,ey,1,1,'#111')};
 const fin=(fx,fy,fw,fh)=>{r(fx,fy,fw,fh,lt(30));r(fx,fy+fh-1,fw,1,dk(40))};
 if(shape==='shark'){
  r(-11,-2,15,5); r(-13,-1,3,3); r(-12,0,2,1,'#fff'); r(2,-6,4,4); r(3,-5,2,2,dk(35)); r(5,-4,5,2); r(5,1,5,2); r(8,-2,2,3); eye(-8,-1); r(-9,1,8,1,lt(35));
 }else if(shape==='dragon'){
  r(-12,-1,18,3); r(-10,-4,3,3); r(-5,-3,3,2); r(0,-4,3,3); r(5,-3,3,2); r(7,-3,5,5); r(10,-4,3,2); r(10,2,3,2); eye(-10,-1); r(-8,0,10,1,lt(55)); r(-9,-2,2,1,'#ffeb3b');
 }else if(shape==='jellyfish'){
  r(-5,-6,10,6); r(-4,-7,8,2,lt(45)); r(-6,-4,2,3); r(5,-4,2,3); r(-4,0,1,7,lt(25)); r(-2,0,1,8); r(0,0,1,6,lt(25)); r(2,0,1,8); r(4,0,1,5); r(-2,-4,3,2,'#fff8');
 }else if(shape==='octopus'){
  r(-5,-6,10,8); r(-4,-7,8,2,lt(30)); eye(-2,-4); eye(1,-4); r(-2,-2,4,1,dk(40));
  r(-7,1,3,6); r(-4,2,3,7); r(-1,1,3,6); r(2,2,3,7); r(5,1,3,6); r(-6,6,2,2); r(5,6,2,2);
 }else if(shape==='squid'){
  r(-3,-7,6,9); r(-2,-8,4,2,lt(30)); r(-5,-3,3,4); r(3,-3,3,4); r(-5,2,2,7); r(-2,2,2,8); r(1,2,2,7); r(4,1,2,6); eye(-1,-4); r(-1,-2,2,1,dk(35));
 }else if(shape==='angler'){
  r(-7,-3,13,8); r(-9,-1,3,5); r(5,-5,3,4); r(0,-8,1,5,'#ffeb3b'); r(-1,-9,3,2,'#fff59d'); eye(-3,-1); r(-6,2,9,2,'#111'); r(-5,3,2,1,'#fff'); r(-3,3,2,1,'#fff');
 }else if(shape==='starfish'){
  r(-1,-7,3,6); r(-1,1,3,6); r(-7,-1,6,3); r(2,-1,6,3); r(-4,-4,9,9); r(-2,-2,5,5,lt(40)); r(-1,-1,3,3,dk(20));
 }else if(shape==='crab'){
  r(-6,-1,12,5); r(-8,-4,5,4); r(4,-4,5,4); r(-9,-5,3,2); r(7,-5,3,2); r(-7,3,2,3); r(-3,3,2,3); r(1,3,2,3); r(5,3,2,3);
  r(-3,-4,2,2,'#fff'); r(1,-4,2,2,'#fff'); r(-3,-4,1,1,'#111'); r(1,-4,1,1,'#111'); r(-3,0,6,1,dk(35));
 }else if(shape==='shrimp'){
  r(-1,-2,8,4); r(5,-5,4,4); r(-4,-1,4,3); r(-7,-4,4,1); r(-7,1,4,1); r(1,2,2,3); r(3,3,3,2); r(6,4,2,2); eye(6,-4); r(1,-1,4,1,lt(45));
 }else if(shape==='turtle'){
  r(-6,-2,12,7,dk(25)); r(-5,-3,10,2); r(-5,4,10,2); r(-8,-1,3,4); r(5,-1,5,4); r(7,0,2,1,'#4e342e');
  r(-3,-1,2,2,lt(35)); r(0,-1,2,2,lt(35)); r(-2,1,2,2,lt(20)); r(1,1,2,2,lt(20)); r(-4,0,1,1,dk(40)); r(2,0,1,1,dk(40)); eye(-7,-1);
 }else if(shape==='seahorse'){
  r(0,-8,4,4); r(1,-9,2,2,lt(25)); r(-1,-4,5,8); r(-3,-3,3,3); r(3,3,3,2); r(5,4,3,2); r(4,5,2,2); r(2,6,2,2); eye(1,-7); r(0,-1,3,1,dk(35));
 }else if(shape==='frog'){
  r(-5,-1,10,5); r(-6,-5,4,5); r(2,-5,4,5); r(-5,-4,2,2,'#fff'); r(3,-4,2,2,'#fff'); r(-5,-4,1,1,'#111'); r(3,-4,1,1,'#111');
  r(-4,3,3,2); r(1,3,3,2); r(-2,0,4,1,dk(45)); if(/두꺼비/.test(name)){r(-3,-1,1,1,dk(55));r(2,-1,1,1,dk(55));r(0,1,1,1,dk(55));}
 }else if(shape==='tadpole'){
  r(-5,-4,8,8); r(3,-1,7,2); r(8,-2,3,4,dk(30)); r(9,-1,2,2,lt(20)); eye(-3,-1); r(-2,0,2,1,lt(30));
 }else if(shape==='salamander'){
  r(-9,-1,15,3); r(-7,-4,3,3); r(-1,-4,3,3); r(-7,2,3,3); r(-1,2,3,3); r(5,-2,5,5); eye(-7,-1); r(-5,0,7,1,lt(30)); r(-6,-2,1,1,'#ff8a65');
 }else if(shape==='shell'){
  if(/바지락|조개/.test(name)){r(-6,-2,12,5); r(-5,-3,10,2,lt(30)); r(-4,2,8,2,dk(25)); r(-3,-1,6,2,dk(45)); r(-1,0,2,1,lt(20));}
  else if(/소라/.test(name)){r(-1,-5,7,9); r(0,-6,5,2,lt(25)); r(1,-3,4,3,dk(30)); r(2,-1,3,2,lt(20)); r(3,1,2,2,dk(20)); eye(0,-4);}
  else{r(-2,-5,7,9); r(-1,-6,5,2,lt(25)); r(0,-3,4,4,dk(35)); r(1,-1,3,3,lt(15)); eye(-1,-3);}
 }else if(shape==='bug'){
  r(-5,-2,10,5); r(-6,-1,2,3); r(5,-1,2,3); r(-4,-4,3,3); r(1,-4,3,3); r(-3,3,2,2); r(1,3,2,2); r(-2,0,5,1,lt(40)); eye(-2,-1); eye(1,-1);
 }else if(shape==='puffer'){
  r(-6,-5,12,10); r(-7,-3,2,2); r(5,-3,2,2); r(-7,1,2,2); r(5,1,2,2); r(-3,-6,2,2); r(1,-6,2,2); r(-4,4,2,2); r(2,4,2,2);
  eye(-2,-1); eye(1,-1); r(-1,1,3,1,dk(40)); r(-3,-2,1,1,dk(50)); r(2,-2,1,1,dk(50));
 }else if(shape==='goldfish'){
  r(-6,-2,10,5); fin(-3,-6,6,4); fin(-3,3,6,4); r(4,-5,4,10); r(6,-6,3,3,lt(40)); r(6,3,3,3,lt(40)); eye(-3,-1); r(-2,0,5,1,lt(55)); r(-5,-2,2,1,'#fff6');
 }else if(shape==='catfish'){
  r(-8,-2,14,5); r(-10,-3,4,2); r(-10,1,4,2); r(-12,-5,5,1); r(-12,3,5,1); r(5,-3,4,6,dk(25)); eye(-5,-1); r(-4,1,8,1,lt(25)); r(-7,0,4,1,dk(40));
 }else if(shape==='eel'){
  r(-12,0,20,2); r(-11,-1,5,1); r(-5,-2,5,1); r(1,-1,5,1); r(6,-2,4,4); eye(-10,0); r(-8,1,12,1,lt(30));
  if(/칠성/.test(name)){for(let i=0;i<4;i++)r(-6+i*3,0,1,1,'#fff8');}
 }else if(shape==='cutlass'){
  r(-12,-1,22,2); r(-11,-2,4,1); r(8,-4,3,6); r(9,-2,2,2,lt(40)); eye(-10,-1); r(-7,0,12,1,lt(70));
 }else if(shape==='flatfish'){
  r(-8,-2,15,5); r(-6,-3,11,2,lt(25)); r(6,-3,3,5,dk(25)); eye(-3,-2); eye(1,-2); r(-5,1,10,1,dk(35)); r(-2,0,4,1,lt(20));
 }else if(shape==='mackerel'){
  r(-8,-2,13,4); fin(-2,-5,5,3); fin(-2,2,5,3); r(4,-3,4,6); eye(-5,-1); r(-4,0,7,1,lt(40));
  for(let i=0;i<5;i++) r(-3+i*2,-2,1,4,dk(55));
 }else if(shape==='tuna'){
  r(-9,-3,14,6); fin(-2,-6,6,3); fin(-2,3,6,3); r(4,-5,5,2); r(4,3,5,2); r(7,-3,3,6); eye(-6,-1); r(-4,0,7,1,lt(35)); r(-7,-2,3,1,'#fff5');
 }else if(shape==='salmon'){
  r(-8,-2,13,4); fin(-1,-5,5,3); fin(-1,2,5,3); r(5,-3,4,6); eye(-5,-1); r(-3,0,7,1,lt(40));
  r(-2,-1,1,1,dk(60)); r(1,-1,1,1,dk(60)); r(-1,1,1,1,dk(60)); r(2,0,1,1,dk(60)); r(4,-1,1,1,dk(60));
 }else if(shape==='sturgeon'){
  r(-10,-2,17,4); r(-9,-3,4,1); r(6,-3,4,5); eye(-7,-1); for(let i=0;i<6;i++) r(-6+i*2,-1,1,2,dk(50)); r(-5,1,10,1,lt(20));
 }else if(shape==='carp'){
  if(/블루길/.test(name)){r(-7,-3,12,6); fin(-2,-6,5,3); fin(-2,3,5,3); r(4,-4,4,8); eye(-4,-1); r(2,-2,2,3,'#111'); r(-3,0,5,1,lt(35));}
  else if(/백련|은/.test(name)){r(-7,-3,12,6,'#cfd8dc'); fin(-2,-5,5,2,'#eceff1'); fin(-2,3,5,2,'#eceff1'); r(4,-4,4,8,'#b0bec5'); eye(-4,-1); r(-3,0,5,1,'#fff');}
  else if(/잉어/.test(name)){r(-8,-3,13,7); fin(-2,-6,6,3); fin(-2,3,6,3); r(4,-5,5,9); r(-10,-1,3,1); r(-10,1,3,1); eye(-5,-1); r(-3,-2,2,1,lt(50)); r(0,-2,2,1,lt(50)); r(-2,1,2,1,lt(40));}
  else if(/참붕어|피라미|송사리|버들/.test(name)){r(-5,-2,9,4); fin(-1,-4,3,2); fin(-1,2,3,2); r(3,-3,3,6); eye(-3,-1); r(-2,0,4,1,lt(40));}
  else{r(-7,-3,11,6); fin(-2,-5,5,2); fin(-2,3,5,2); r(3,-4,4,8); r(4,-5,2,2,lt(20)); eye(-4,-1); r(-3,0,5,1,lt(35)); r(-3,-2,2,1,lt(50)); r(0,-2,2,1,lt(50)); r(-2,1,2,1,lt(40));}
 }else if(shape==='snakehead'){
  r(-10,-2,16,5); r(-12,-1,3,3); r(5,-5,4,3); r(5,2,4,3); r(7,-3,4,6); eye(-8,-1); r(-6,0,9,1,lt(30)); r(-9,1,5,1,'#1118'); r(-4,-1,2,1,dk(40));
 }else{
  r(-6,-2,10,4); fin(-2,-4,4,2); fin(-2,2,4,2); r(4,-3,3,6); eye(-3,-1); r(-2,0,5,1,lt(40));
 }
}
const WN={p:'🪷 연못',r:'🏞️ 강',s:'🌊 바다',x:'⭐ 특별'};
const dexList=w=>{const mid=mapId;return FISH.filter(f=>f.map===mid&&(w=='x'?f.sp:f.w==w&&!f.sp))};
function togBag(){panel=!panel;if(panel)dexOpen=0;$('discover').style.display='none';renderPanel();renderDex();syncModalShade()}
function togDex(){dexOpen=!dexOpen;if(dexOpen){panel=0;if(mapId==='forest')dexKind='bug';else if(dexKind==='bug')dexKind='fish'}renderPanel();renderDex();syncModalShade()}
function togMaps(){panel=1;bagTab=3;dexOpen=0;renderPanel();renderDex();syncModalShade()}
function renderDex(){const d=$('dex');if(!dexOpen){d.style.display='none';syncModalShade();return}d.style.display='flex';
 if(mapId!=='forest'&&dexKind==='bug')dexKind='fish';
 const showBugDex=mapId==='forest';
 const bdexAll=st.bugDex||{},bugPool=BUGS||[],bugGot=bugPool.filter(b=>bdexAll[b.id]).length;
 const kindTabs=showBugDex?`<div class="tabs" style="margin:6px 0 0"><button class="${dexKind==='fish'?'on':''}" onclick="dexKind='fish';renderDex()">🐟 물고기</button><button class="${dexKind==='bug'?'on':''}" onclick="dexKind='bug';renderDex()">🐛 곤충 ${bugGot}/${bugPool.length}</button></div>`:'';
 if(showBugDex&&dexKind==='bug'){
  let head=`<div class="modal-head"><button class="modal-x" onclick="togDex()" aria-label="닫기">✕</button><h2>📖 도감 · ${(MAPS.find(x=>x.id===mapId)||{}).n||'숲'} · 곤충</h2><div style="text-align:center;font-size:13px;margin-top:6px">발견 <b>${bugGot}/${bugPool.length}</b></div><div class="bar" style="margin:6px 0"><i style="width:${bugPool.length?bugGot/bugPool.length*100:0}%"></i></div>${kindTabs}</div>`;
  const body='<div class="modal-body"><div class="grid">'+bugPool.map(b=>{const c=bdexAll[b.id];
   if(!c)return`<div class="card no"><img src="${bugIcon(b,1)}" alt=""><br><b>???</b></div>`;
   return`<div class="card" style="border-color:${TC[b.t]}"><img src="${bugIcon(b)}" alt="${esc(b.n)}"><br><b>${esc(b.n)}</b><br><span style="color:${TC[b.t]}">${TN[b.t]}</span> · ${b.pr}🪙<br><small>×${c}</small></div>`;
  }).join('')+'</div></div>';
  d.innerHTML=head+body;syncModalShade();return;
 }
 const dex=st.dex||{},pool=FISH.filter(f=>f.map===mapId),got=pool.filter(f=>dex[f.id]).length;
 let head=`<div class="modal-head"><button class="modal-x" onclick="togDex()" aria-label="닫기">✕</button><h2>📖 도감 · ${(MAPS.find(x=>x.id===mapId)||{}).n||''}</h2><div style="text-align:center;font-size:13px;margin-top:6px">발견 <b>${got}/${pool.length}</b>${showBugDex?` · 곤충 <b>${bugGot}/${bugPool.length}</b>`:''}</div><div class="bar" style="margin:6px 0"><i style="width:${pool.length?got/pool.length*100:0}%"></i></div>${kindTabs}<div class="tabs" style="margin:6px 0 0">`;
 for(const w of ['p','r','s','x']){const l=dexList(w);if(!l.length)continue;const n=l.filter(f=>dex[f.id]).length;head+=`<button class="${w==dexTab?'on':''}" onclick="dexTab='${w}';renderDex()">${WN[w]} ${n}/${l.length}</button>`}
 head+='</div></div>';
 const ap=(st.shop&&st.shop.appraised)||{};
 const body='<div class="modal-body"><div class="grid">'+dexList(dexTab).map(f=>{const c=dex[f.id];
  if(!c)return`<div class="card no"><img src="${icon(f,1)}"><br><b>???</b></div>`;
  const starred=!!ap[f.id];const stars=starred?Math.min(5,Math.max(1,f.t+(f.sp?1:0))):0;
  const appBtn=near&&!starred?`<button style="margin-top:4px;padding:2px 6px;font-size:11px" onclick="event.stopPropagation();tx({t:'appraise',id:'${f.id}'})">감정 ${APPRAISE_COST}🪙</button>`:(starred?`<div style="color:#f9a825;font-size:12px">★${stars}</div>`:'');
  return`<div class="card" style="border-color:${f.sp?'#ffb300':TC[f.t]}"><img src="${icon(f)}"><br><b>${f.n}</b><br><span style="color:${TC[f.t]}">${TN[f.t]}</span> · ${f.pr}🪙${appBtn}</div>`;
 }).join('')+'</div></div>';
 d.innerHTML=head+body;syncModalShade()}
const SLOTN=['🪱 미끼','🎈 찌','🧢 장신구'];
const SLOT_HELP=['미끼: 낚시마다 1개 소모 · 비쌀수록 레어↑ · 속성 부여','찌: 미니게임·확률·판매 보너스 + 특별어 속성','장신구: 레어 확률 UP + 특별어 속성 (특별어는 보통 속성 2개 필요)'];
function eqTip(e){if(!e)return'';const tag=TG[e.tag]?TG[e.tag][0]+' '+TG[e.tag][1]:'';if(e.desc)return e.desc;if(e.slot===1)return'찌 효과 · '+tag+' 속성';return'레어 확률 UP · '+tag+' 속성'}
function baitTip(b){if(!b)return'';const tag=TG[b.tag]?TG[b.tag][0]+' '+TG[b.tag][1]:'';return b.desc||('소모 미끼 · '+tag)}
function panelScrollEl(root){return root&&(root.querySelector('.modal-scroll')||root.querySelector('.modal-body'))}
function restorePanelScroll(p,y){const s=panelScrollEl(p);if(s)s.scrollTop=y|0}
function renderPanel(){const p=$('panel');if(!panel){p.style.display='none';syncModalShade();return}p.style.display='flex';
 const keepY=(panelScrollKeep.tab===bagTab)?(panelScrollEl(p)?panelScrollEl(p).scrollTop:panelScrollKeep.y):0;
 const own=(st.eq&&st.eq.own)||[],on=(st.eq&&st.eq.on)||[],lk=st.look||{hair:0,outfit:0,hat:0,own:[]};
 const bsel=baitOf();
 const atNetShop=!!nearForestShop;
 const canSellBug=near||atNetShop;
 let head=`<div class="modal-head"><button class="modal-x" onclick="panel=0;renderPanel()" aria-label="닫기">✕</button><h2>${atNetShop?'🦋 채집 상점':near?'🏪 픽셀 상점':'🎒 가방'}</h2><div style="text-align:center;margin-top:6px">🪙 <b>${coinsOf()}</b> · ${mapId==='forest'||atNetShop?`🦋 ${st.net?`+${st.net} ${esc((NETS[st.net]||{}).n||'잠자리채')}`:'없음'}`:`🎣 ${st.rod?`+${st.rod} ${esc(RODS[st.rod].n)}`:'없음'}`} · 🪱 ${baitCount()}</div>`;
 head+=`<div class="tabs" style="margin:8px 0 0"><button class="${bagTab==0?'on':''}" onclick="bagTab=0;renderPanel()">🐟 물고기</button><button class="${bagTab==4?'on':''}" onclick="bagTab=4;renderPanel()">🐛 곤충</button><button class="${bagTab==1?'on':''}" onclick="bagTab=1;renderPanel()">🧰 장비</button><button class="${bagTab==2?'on':''}" onclick="bagTab=2;renderPanel()">👗 꾸미기</button><button class="${bagTab==3?'on':''}" onclick="bagTab=3;renderPanel()">🗺️ 맵</button></div></div>`;
 let body='<div class="modal-body">';
 if(bagTab==4){
  const binv=st.bugInv||{},list=(BUGS||[]).filter(b=>(binv[b.id]|0)>0);
  const tot=list.reduce((a,b)=>a+(b.pr|0)*(binv[b.id]|0),0);
  const dexN=Object.keys(st.bugDex||{}).length,dexMax=(BUGS||[]).length;
  const enh=netEnhanceInfo(st.net);
  const cur=st.net?NETS[st.net]:null;
  if(atNetShop){
   if(!st.net){
    const first=NETS[1];
    if(first) body+=`<div class="fr rod-up"><img src="${netIcon(1)}" alt=""><div class="meta"><b>${esc(first.n)}</b><br><small>${first.cost}🪙 · 0 → 1단계 확정 구매</small></div><button onclick="tx({t:'buy',kind:'net'})">구매</button></div>`;
   }else{
    const netSell=netSellValue(st.net);
    const canSell=netSell>0;
    const sellBtn=canSell
      ?`<button class="sell-btn" onclick="if(confirm('+${st.net} 잠자리채를 팔고 +0부터 다시 시작할까요?\\n(+${netSell.toLocaleString()}🪙)'))tx({t:'sell',kind:'net'})">판매</button>`
      :`<button class="sell-btn" disabled title="+2부터 판매">판매 불가</button>`;
    const sellLine=canSell?`판매가 ${netSell.toLocaleString()}🪙`:'판매 불가';
    if(enh) body+=`<div class="fr rod-up"><div class="rod-top"><img src="${netIcon(st.net)}" alt=""><div class="meta"><b>+${st.net} ${esc(cur?cur.n:'잠자리채')}</b><br><small>강화 ${enh.cost.toLocaleString()}🪙 · 성공 ${Math.round(enh.ok*100)}% · ${sellLine}</small></div></div><div class="rod-actions"><button style="background:linear-gradient(#c5e1a5,#7cb342)" onclick="tx({t:'enhance',kind:'net'})">강화</button>${sellBtn}</div></div>`;
    else body+=`<div class="fr rod-up"><div class="rod-top"><img src="${netIcon(st.net)}" alt=""><div class="meta"><b>+${st.net} ${esc(cur.n)}</b><br><small>${sellLine}</small></div></div><div class="rod-actions">${sellBtn}</div></div>`;
   }
  }
  body+=`<p style="text-align:center;font-size:12px;color:#6d4c41;margin:0 0 8px">도감 ${dexN}/${dexMax} · 숲에서 다가가 F/🐛 히팅!</p>`;
  if(!canSellBug&&list.length)body+=`<p style="font-size:12px;color:#6d4c41;text-align:center;margin:0 0 8px">마을 상점 또는 숲 채집 상점 앞에서 판매할 수 있어요</p>`;
  body+=list.length?list.map(b=>`<div class="fr"><img src="${bugIcon(b)}"><span style="color:${TC[b.t]};font-size:12px">${TN[b.t]}</span> ${esc(b.n)} ×${binv[b.id]|0}<small>${b.pr}🪙</small>${canSellBug?`<button onclick="tx({t:'sell',kind:'bug',id:'${b.id}'})">팔기</button>`:''}</div>`).join(''):'<p style="text-align:center"><i>잡은 곤충 없음 · 숲으로 가보세요</i></p>';
  if(canSellBug&&list.length)body+=`<div class="sell-bulk" style="margin-top:10px"><button onclick="tx({t:'sell',kind:'bug',id:'all'})">전부 팔기 (+${tot}🪙)</button></div>`;
 }else if(bagTab==0){
  const nx=RODS[st.rod+1],cur=st.rod?RODS[st.rod]:null;
  const allFish=FISH.filter(f=>(st.inv[f.id]|0)>0);
  const list=fishTierTab?allFish.filter(f=>(f.t|0)===fishTierTab):allFish;
  const tot=list.reduce((a,f)=>a+f.pr*(st.inv[f.id]|0),0);
  const enh=rodEnhanceInfo(st.rod);
  if(near){
   if(!st.rod){
    const first=RODS[1];
    if(first) body+=`<div class="fr rod-up"><img src="${rodIcon(1)}" alt=""><div class="meta"><b>${esc(first.n)}</b><br><small>${first.cost}🪙 · 0 → 1단계 확정 구매</small></div><button onclick="tx({t:'buy'})">구매</button></div>`;
   }else{
    const rodSell=rodSellValue(st.rod);
    const canSell=rodSell>0;
    const sellBtn=canSell
      ?`<button class="sell-btn" onclick="if(confirm('+${st.rod} 낚시대를 팔고 +0부터 다시 시작할까요?\\n(+${rodSell.toLocaleString()}🪙)'))tx({t:'sell',kind:'rod'})">판매</button>`
      :`<button class="sell-btn" disabled title="+2부터 판매">판매 불가</button>`;
    const sellLine=canSell?`판매가 ${rodSell.toLocaleString()}🪙`:'판매 불가';
    if(enh){
     body+=`<div class="fr rod-up"><div class="rod-top"><img src="${rodIcon(st.rod)}" alt=""><div class="meta"><b>+${st.rod} ${esc(cur?cur.n:'낚시대')}</b><br><small>강화 ${enh.cost.toLocaleString()}🪙 · 성공 ${Math.round(enh.ok*100)}% · ${sellLine}</small></div></div><div class="rod-actions"><button style="background:linear-gradient(#ffe082,#f9a825)" onclick="tx({t:'enhance'})">강화</button>${sellBtn}</div></div>`;
    }else{
     body+=`<div class="fr rod-up"><div class="rod-top"><img src="${rodIcon(st.rod)}" alt=""><div class="meta"><b>+${st.rod} ${esc(cur.n)}</b><br><small>${sellLine}</small></div></div><div class="rod-actions">${sellBtn}</div></div>`;
    }
   }
   body+=`<div class="fr"><b>🎁 ${esc(BAIT_BOX.label||'미끼 랜덤 박스')}</b><small>${BAIT_BOX.price}🪙 · ${BAIT_BOX.n||6}개 랜덤</small><button onclick="tx({t:'buybaitbox'})">구매</button></div>`;
  }
  body+=`<div class="eq-subs fish-tiers">`;
  body+=`<button type="button" class="${fishTierTab==0?'on':''}" onclick="fishTierTab=0;renderPanel()">전체</button>`;
  for(let t=1;t<=5;t++)body+=`<button type="button" class="${fishTierTab==t?'on':''}" style="${fishTierTab==t?'':'color:'+TC[t]}" onclick="fishTierTab=${t};renderPanel()">${TN[t]}</button>`;
  body+=`</div>`;
  if(!near&&list.length)body+=`<p style="font-size:12px;color:#6d4c41;text-align:center;margin:0 0 8px">상점 앞에서 판매할 수 있어요</p>`;
  body+=list.length?list.map(f=>`<div class="fr"><img src="${icon(f)}"><span style="color:${TC[f.t]};font-size:12px">${TN[f.t]}</span> ${esc(f.n)} ×${st.inv[f.id]|0}<small>${f.pr}🪙</small>${near?`<button onclick="tx({t:'sell',kind:'fish',id:'${f.id}'})">팔기</button>`:''}</div>`).join(''):`<p style="text-align:center"><i>${fishTierTab?TN[fishTierTab]+' 물고기 없음':'잡은 물고기 없음'}</i></p>`;
  if(near&&list.length){
   const sellId=fishTierTab?`tier:${fishTierTab}`:'all';
   const sellLabel=fishTierTab?`${TN[fishTierTab]} 전부 팔기`:'전부 팔기';
   body+=`<div class="sell-bulk" style="margin-top:10px"><button onclick="tx({t:'sell',kind:'fish',id:'${sellId}'})">${sellLabel} (+${tot}🪙)</button></div>`;
  }
 }else if(bagTab==1){
  if(eqSubTab<0||eqSubTab>2)eqSubTab=0;
  body+=`<div class="eq-subs">`+SLOTN.map((n,i)=>`<button type="button" class="${eqSubTab==i?'on':''}" onclick="eqSubTab=${i};renderPanel()">${n}</button>`).join('')+`</div>`;
  body+=`<div class="eq-help" style="font-size:12px;line-height:1.4;color:#6d4c41;background:#fff8e1;border:2px dashed #e0d2b0;border-radius:10px;padding:8px 10px;margin:0 0 10px">${esc(SLOT_HELP[eqSubTab])}</div>`;
  if(eqSubTab===0){
   body+=bsel
    ?`<div class="eq-now bait-using">장착 중 <b>${esc(bsel.n)}</b> ${TG[bsel.tag]?TG[bsel.tag][1]:''} · 보유 <b>${baitInv()[bsel.id]|0}</b>개<br><small style="font-weight:600;color:#5d4037">${esc(baitTip(bsel))}</small></div>`
    :`<div class="eq-now bait-empty">미끼 미선택 · 전체 보유 ${baitCount()}개<br><small>박스를 눌러 장착하세요 (자동 전환 없음)</small></div>`;
   if(near)body+=`<p style="font-size:12px;color:#6d4c41;margin:0 0 8px;text-align:center">상점 앞 · 구매/판매 시 수량 선택 · 판매가 40%</p>`;
   body+=`<div class="eq-list">`+(BAITS||[]).map(b=>{
    const n=baitInv()[b.id]|0,seld=(st.shop&&st.shop.baitId)===b.id&&n>0,tag=TG[b.tag]?TG[b.tag][1]:'•';
    const buy=near?`<button type="button" onclick="event.stopPropagation();openBaitQty('buy','${b.id}')">구매</button>`:'';
    const sell=near&&n?`<button type="button" class="sell-btn" onclick="event.stopPropagation();openBaitQty('sell','${b.id}')">판매</button>`:'';
    const click=n?`onclick="tx({t:'setbait',id:'${b.id}'})" role="button" tabindex="0"`:'';
    return`<div class="eq-row bait-row${seld?' using':''}${n?' can-pick':''}${n?'':' empty'}" ${click}><div class="eq-ico">${tag}</div><div class="eq-meta"><b>${esc(b.n)}${seld?'<span class="eq-badge use">장착 중</span>':''}</b><span class="eq-desc">${esc(baitTip(b))}</span><span class="bait-have">보유 <b>${n}</b>개 · ${b.price}🪙/개</span></div><div class="eq-side bait-actions">${buy}${sell}</div></div>`;
   }).join('')+`</div>`;
  }else{
   const slotItems=EQ.filter(e=>e.slot==eqSubTab);
   const ownedN=slotItems.filter(e=>own.includes(e.id)).length;
   const cur=on[eqSubTab]?EQ.find(e=>e.id===on[eqSubTab]):null;
   body+=cur?`<div class="eq-now">장착중 <b>${esc(cur.n)}</b> ${TG[cur.tag]?TG[cur.tag][1]:''}<br><small style="font-weight:600;color:#5d4037">${esc(eqTip(cur))}</small></div>`:`<div class="eq-now">장착된 ${SLOTN[eqSubTab]} 없음 · 보유 ${ownedN}/${slotItems.length}</div>`;
   if(near&&ownedN>0)body+=`<p style="font-size:12px;color:#6d4c41;margin:0 0 8px;text-align:center">상점 앞 · 장비 판매가 = 구매가의 45% (드롭템 25🪙)</p>`;
   body+=`<div class="eq-list">`+slotItems.map(e=>{
    const has=own.includes(e.id),eqd=on[eqSubTab]===e.id,tag=TG[e.tag]?TG[e.tag][1]:'•';
    const tip=eqTip(e);
    const sellP=e.price?Math.max(1,Math.floor(e.price*0.45)):25;
    const status=has?(eqd?'장착 중':'보유'):(e.price?`가격 ${e.price}🪙`:'🎣 드롭');
    const canBuy=!has&&near&&e.price;
    const btn=has?`<button type="button" onclick="tx({t:'equip',id:'${e.id}'})">${eqd?'해제':'장착'}</button>`:(canBuy?`<button type="button" onclick="tx({t:'buyeq',id:'${e.id}'})">구매</button>`:`<button type="button" disabled>${e.price?'상점':'드롭'}</button>`);
    const sell=near&&has?`<button type="button" class="sell-btn" onclick="if(confirm('${jsStr(e.n)}을(를) ${sellP}🪙에 팔까요?'))tx({t:'sell',kind:'eq',id:'${e.id}'})">팔기 ${sellP}🪙</button>`:'';
    const rowCls=eqd?' on':(has||canBuy)?'':' locked';
    return`<div class="eq-row${rowCls}"><div class="eq-ico">${tag}</div><div class="eq-meta"><b>${has||canBuy?'':'🔒 '}${esc(e.n)}${eqd?'<span class="eq-badge">장착 중</span>':''}</b><span class="eq-desc">${esc(tip)}</span><span class="bait-have">${status}</span></div><div class="eq-side">${btn}${sell}</div></div>`;
   }).join('')+`</div>`;
  }
 }else if(bagTab==2){
  const prev=previewLook();
  const hn=(LOOK.hair&&LOOK.hair[prev.hair]&&LOOK.hair[prev.hair].n)||'헤어';
  const onm=(LOOK.outfit&&LOOK.outfit[prev.outfit]&&LOOK.outfit[prev.outfit].n)||'옷';
  const htn=(LOOK.hat&&LOOK.hat[prev.hat]&&LOOK.hat[prev.hat].n)||'모자';
  body=`<div class="modal-pin"><div class="look-stage"><canvas id="lookPrev" width="20" height="28"></canvas><div class="meta"><b>미리보기</b><br>${esc(hn)} · ${esc(onm)} · ${esc(htn)}</div></div></div><div class="modal-scroll">`;
  [['hair','헤어',LOOK.hair],['outfit','옷',LOOK.outfit],['hat','모자',LOOK.hat]].forEach(([k,title,list])=>{
   if(!list)return;body+=`<b>${title}</b>`;list.forEach((it,i)=>{const key=k+':'+i,has=i==0||(lk.own||[]).includes(key),eqd=lk[k]==i;
    const thumb=lookThumb(k,i);
    const src=has?'보유':(it.cat?'🐱선물':it.fish?'🎣낚시':it.brew?'🍲항아리':(it.price?it.price+'🪙':''));
    const canBuyLook=!has&&near&&!it.cat&&!it.fish&&!it.brew&&it.price;
    body+=`<div class="fr look-row ${eqd?'on':''}" style="${has||canBuyLook?'':'opacity:.6'}" onmouseenter="lookHover={kind:'${k}',idx:${i}};paintLookPrev()" onmouseleave="lookHover=null;paintLookPrev()" onclick="pickLook('${k}',${i},${has?1:0})"><img class="look-thumb" src="${thumb}"><span>${esc(it.n)}${eqd?' <span style="color:#2e7d32;font-size:12px">착용</span>':''}</span><small>${src}</small>${has?`<button onclick="event.stopPropagation();tx({t:'setlook',kind:'${k}',idx:${i}})">${eqd?'착용중':'착용'}</button>`:(canBuyLook?`<button onclick="event.stopPropagation();tx({t:'buylook',kind:'${k}',idx:${i}})">구매</button>`:'')}</div>`})});
  body+='</div>';
  p.innerHTML=head+body;restorePanelScroll(p,keepY);panelScrollKeep={tab:bagTab,y:keepY};syncModalShade();setTimeout(()=>{paintLookPrev();restorePanelScroll(p,keepY)},0);return;
 }else{
  (MAPS||[]).forEach(m=>{const ok=unlocked.includes(m.id),pool=FISH.filter(f=>f.map==m.id&&!f.sp),got=pool.filter(f=>st.dex[f.id]).length;
   body+=`<div class="fr">${m.emoji} ${m.n}${ok?'':' 🔒'}<small>${got}/${pool.length}</small>${ok?`<button onclick="tx({t:'warp',mapId:'${m.id}'});panel=0;renderPanel()">이동</button>`:''}</div>`});
  body+=`<hr style="border:none;border-top:1px dashed #b7d7c6;margin:12px 0"><b>🎨 방 테마</b><p style="font-size:12px;color:#6d4c41;margin:4px 0 8px">해금은 상점에서 · 적용은 방장만</p>`;
  const owned=(st.shop&&st.shop.themes)||['default'];
  (THEMES||[]).forEach(th=>{
   const has=owned.includes(th.id)||!th.price,on=roomTheme===th.id;
   const btn=has
    ?(roomOwner===myName?`<button onclick="tx({t:'settheme',id:'${th.id}'})">${on?'적용중':'적용'}</button>`:`<small>${on?'사용중':'해금됨'}</small>`)
    :(near?`<button onclick="tx({t:'buytheme',id:'${th.id}'})">${th.price}🪙</button>`:`<button disabled>상점</button>`);
   body+=`<div class="fr">${on?'✅ ':'🎨 '}${esc(th.n)}<small>${th.price?th.price+'🪙':'무료'}</small>${btn}</div>`;
  });
 }
 body+='</div>';p.innerHTML=head+body;restorePanelScroll(p,keepY);panelScrollKeep={tab:bagTab,y:keepY};syncModalShade()}
function doKick(id){if(!confirm('이 플레이어를 강퇴할까요?'))return;tx({t:'kick',id:id|0});profOpen=0;if($('profbox'))$('profbox').style.display='none';syncModalShade()}
function showProfile(m){
 profOpen=1;panel=0;dexOpen=0;
 const box=$('profbox');if(!box)return;
 const mapLine=(m.dex&&m.dex.byMap||[]).map(x=>`${x.emoji||''}${x.got}/${x.total}`).join(' · ');
 box.style.display='block';
 box.innerHTML=`<div class="modal-head"><button class="modal-x" onclick="profOpen=0;$('profbox').style.display='none';syncModalShade()">✕</button><h2>👤 ${esc(m.nick)}</h2></div>
 <div class="modal-body" style="padding:12px">
  <div class="fr"><b>코인</b><small>🪙 ${m.coins|0}</small></div>
  <div class="fr"><b>도감</b><small>${(m.dex&&m.dex.got)|0}/${(m.dex&&m.dex.total)|0}</small></div>
  <div style="font-size:12px;color:#6d4c41;margin:0 0 10px">${esc(mapLine||'')}</div>
  <div class="fr"><b>낚시대</b><small>${m.rod&&RODS[m.rod]?`+${m.rod|0} ${esc(RODS[m.rod].n)}`:'-'}</small></div>
  <div class="row" style="margin-top:10px;gap:8px">
   <button style="flex:1" onclick="tx({t:'tradeAsk',id:${m.id|0}});profOpen=0;$('profbox').style.display='none'">🤝 교환</button>
   ${m.canKick?`<button style="flex:1;background:#ef9a9a" onclick="doKick(${m.id|0})">👢 강퇴</button>`:''}
  </div>
 </div>`;
 syncModalShade();
}
function showTradeReq(m){
 tradeReqFrom=m.id|0;
 const box=$('tradereq');if(!box)return;
 box.style.display='flex';
 box.innerHTML=`<div class="trq-msg">${esc(m.nick||'누군가')}님이 교환신청을 했습니다</div>
  <div class="trq-btns">
   <button class="trq-ok" onclick="respondTradeReq(1)">수락</button>
   <button class="trq-no" onclick="respondTradeReq(0)">거절</button>
  </div>`;
}
function hideTradeReq(){
 tradeReqFrom=0;
 const box=$('tradereq');if(box){box.style.display='none';box.innerHTML=''}
}
function respondTradeReq(ok){
 if(!tradeReqFrom){hideTradeReq();return}
 const id=tradeReqFrom;
 if(ok)tx({t:'tradeAccept',id});
 else{tx({t:'tradeReject',id});hideTradeReq()}
}
function openTradeUi(m){
 tradeOpen=1;tradeNick=m.nick||'';tradeOtherId=m.id|0;tradeOffer={coins:0,fish:{},bait:{}};tradeMe=null;tradeYou=null;
 renderTrade();
}
function closeTradeUi(){tradeOpen=0;tradeMe=null;tradeYou=null;tradeOtherId=0;const b=$('tradebox');if(b)b.style.display='none';syncModalShade()}
function applyTradeState(m){
 tradeMe=m.me;tradeYou=m.you;if(m.otherNick)tradeNick=m.otherNick;
 if(tradeYou&&tradeYou.other)tradeOtherId=tradeYou.other|0;
 if(tradeMe&&tradeMe.offer)tradeOffer={coins:tradeMe.offer.coins|0,fish:{...(tradeMe.offer.fish||{})},bait:{...(tradeMe.offer.bait||{})}};
 if(tradeOpen)renderTrade();
}
function pushTrade(){tx({t:'tradeOffer',offer:tradeOffer})}
function setTradeCoin(v){tradeOffer.coins=Math.max(0,Math.min(coinsOf(),Math.floor(Number(v))||0));pushTrade();renderTrade()}
function bumpTradeFish(id,d){
 const have=st.inv[id]|0,cur=tradeOffer.fish[id]|0;
 if(d>0&&!cur&&tradeSlotCount(tradeOffer)>=3){toast('교환 칸은 3칸까지예요',1);return}
 const n=Math.max(0,Math.min(have,cur+d));
 if(n)tradeOffer.fish[id]=n;else delete tradeOffer.fish[id];
 pushTrade();renderTrade();
}
function bumpTradeBait(id,d){
 const have=baitInv()[id]|0,cur=tradeOffer.bait[id]|0;
 if(d>0&&!cur&&tradeSlotCount(tradeOffer)>=3){toast('교환 칸은 3칸까지예요',1);return}
 const n=Math.max(0,Math.min(have,cur+d));
 if(n)tradeOffer.bait[id]=n;else delete tradeOffer.bait[id];
 pushTrade();renderTrade();
}
function playerPortrait(p){
 if(!p)return buyerAvatar('guest');
 const lk=p.look||{hair:0,outfit:0,hat:0};
 const key='tr:'+p.id+':'+(lk.hair|0)+':'+(lk.outfit|0)+':'+(lk.hat|0)+':'+(p.color|0);
 if(lookThumbs[key])return lookThumbs[key];
 const c=document.createElement('canvas');c.width=56;c.height=64;const ctx=c.getContext('2d');
 ctx.imageSmoothingEnabled=false;
 const g=ctx.createLinearGradient(0,0,0,64);g.addColorStop(0,'#c5d5e8');g.addColorStop(1,'#9eb6d0');
 ctx.fillStyle=g;ctx.fillRect(0,0,56,64);
 drawAvatar(ctx,28,44,{look:lk,color:p.color|0,dir:0,bounce:0,scale:1.55,eq:[],walk:0});
 return lookThumbs[key]=c.toDataURL();
}
function tradeOfferSlots(offer){
 const slots=[];
 Object.entries((offer&&offer.fish)||{}).forEach(([id,n])=>{
  const f=fById(id);if((n|0)>0)slots.push({kind:'fish',id,n:n|0,src:f?icon(f):'',label:f?f.n:id});
 });
 Object.entries((offer&&offer.bait)||{}).forEach(([id,n])=>{
  const b=(BAITS||[]).find(x=>x.id===id);if((n|0)>0)slots.push({kind:'bait',id,n:n|0,src:'',label:b?b.n:id,em:'🪱'});
 });
 while(slots.length<3)slots.push(null);
 return slots.slice(0,3);
}
function tradeSlotCount(offer){
 let n=0;
 Object.values((offer&&offer.fish)||{}).forEach(v=>{if((v|0)>0)n++});
 Object.values((offer&&offer.bait)||{}).forEach(v=>{if((v|0)>0)n++});
 return n;
}
function tradeSlotsHtml(offer,mine){
 return tradeOfferSlots(offer).map(s=>{
  if(!s)return`<div class="tr-slot empty"></div>`;
  const click=mine?` onclick="bumpTrade${s.kind==='fish'?'Fish':'Bait'}('${s.id}',-1)" title="클릭하면 1개 회수"`:'';
  const inner=s.src?`<img src="${s.src}" alt="">`:`<span class="em">${s.em||'📦'}</span>`;
  return`<div class="tr-slot${mine?' mine':''}"${click}>${inner}<span class="qty">${s.n}</span></div>`;
 }).join('');
}
function renderTrade(){
 const box=$('tradebox');if(!box)return;
 const keepY=($('tradeInvScroll')&&$('tradeInvScroll').scrollTop)|0;
 box.style.display='flex';
 const readyMe=!!(tradeMe&&tradeMe.ready),readyYou=!!(tradeYou&&tradeYou.ready);
 const meP=pl[me],youP=pl[tradeOtherId]||Object.values(pl).find(p=>p&&p.nick===tradeNick);
 const myNick=(meP&&meP.nick)||'나';
 const fishList=FISH.filter(f=>(st.inv[f.id]|0)>0).slice(0,48);
 const baitList=(BAITS||[]).filter(b=>(baitInv()[b.id]|0)>0);
 const youOffer=(tradeYou&&tradeYou.offer)||{coins:0,fish:{},bait:{}};
 let body=`<div class="modal-head"><button class="modal-x" onclick="tx({t:'tradeCancel'});closeTradeUi()">✕</button><h2>교환창</h2></div>`;
 body+=`<div class="tr-pin">`;
 body+=`<div class="tr-heroes">`;
 body+=`<div class="tr-hero"><img src="${playerPortrait(meP)}" alt=""><div class="nm">${esc(myNick)}${readyMe?' ✓':''}</div></div>`;
 body+=`<div class="tr-acts">`;
 body+=`<button class="tr-btn-go" onclick="tx({t:'tradeReady',on:true})">교환하기</button>`;
 body+=`<button class="tr-btn-ok${readyMe?' on':''}" onclick="tx({t:'tradeReady',on:${readyMe?'false':'true'}})">${readyMe?'준비 중':'확인'}</button>`;
 body+=`<button class="tr-btn-x" onclick="tx({t:'tradeCancel'});closeTradeUi()">취소</button>`;
 body+=`</div>`;
 body+=`<div class="tr-hero"><img src="${playerPortrait(youP)}" alt=""><div class="nm">${esc(tradeNick||'상대')}${readyYou?' ✓':''}</div></div>`;
 body+=`</div>`;
 body+=`<div class="tr-boards">`;
 body+=`<div class="tr-board"><div class="ttl"><span>내 물품</span><span>${readyMe?'🔒':''}</span></div><div class="tr-grid">${tradeSlotsHtml(tradeOffer,1)}</div>`;
 body+=`<div class="tr-coin"><span>🪙</span><input type="number" min="0" value="${tradeOffer.coins|0}" onchange="setTradeCoin(this.value)"><button onclick="setTradeCoin(0)">0</button></div></div>`;
 body+=`<div class="tr-board"><div class="ttl"><span>상대 물품</span><span>${readyYou?'🔒':''}</span></div><div class="tr-grid">${tradeSlotsHtml(youOffer,0)}</div>`;
 body+=`<div class="tr-coin"><span>🪙</span><div class="val">${youOffer.coins|0}</div></div></div>`;
 body+=`</div></div>`;
 body+=`<div class="tr-scroll" id="tradeInvScroll">`;
 body+=`<div class="tr-inv-h">내 가방 · 탭해서 올리기</div>`;
 if(!fishList.length&&!baitList.length)body+='<p style="text-align:center;color:#78909c;font-size:12px;margin:12px 0"><i>올릴 아이템이 없어요</i></p>';
 else{
  body+=`<div class="tr-inv">`;
  body+=fishList.map(f=>{
   const off=tradeOffer.fish[f.id]|0,have=st.inv[f.id]|0;
   return`<div class="tr-inv-item${off?' on':''}" onclick="bumpTradeFish('${f.id}',1)" title="${esc(f.n)}"><img src="${icon(f)}" alt=""><small>${esc(f.n)}</small><span class="have">보유 ${have}</span>${off?`<span class="off">올림 ${off}</span>`:''}</div>`;
  }).join('');
  body+=baitList.map(b=>{
   const off=tradeOffer.bait[b.id]|0,have=baitInv()[b.id]|0;
   return`<div class="tr-inv-item${off?' on':''}" onclick="bumpTradeBait('${b.id}',1)" title="${esc(b.n)}"><span class="em">🪱</span><small>${esc(b.n)}</small><span class="have">보유 ${have}</span>${off?`<span class="off">올림 ${off}</span>`:''}</div>`;
  }).join('');
  body+=`</div>`;
 }
 body+=`</div>`;
 box.innerHTML=body;
 const sc=$('tradeInvScroll');if(sc)sc.scrollTop=keepY;
 syncModalShade();
}
function startMini(m){mini={zone:m.zone||48,speed:m.speed||0.8,t0:performance.now(),active:1,kind:m.kind||'fish',id:m.id|0};$('minigame').style.display='block';const z=$('mgzone');z.style.width=mini.zone+'%';z.style.left=((100-mini.zone)/2)+'%'}
function stopMini(){mini=null;$('minigame').style.display='none'}
function reelAttempt(){
 if(!mini||!mini.active)return;
 const cur=parseFloat($('mgcursor').style.left)||0;const pad=4;const z0=(100-mini.zone)/2-pad,z1=(100-mini.zone)/2+mini.zone+pad;const hit=cur>=z0&&cur<=z1;
 const kind=mini.kind||'fish',id=mini.id|0;mini.active=0;
 if(kind==='bug')tx({t:'bughit',id,hit:!!hit});else tx({t:'reel',hit:!!hit});
 stopMini();
}
function nearestBug(maxD){
 const m=pl[me];if(!m)return null;let best=null,bd=maxD==null?40:maxD;
 Object.values(items).forEach(it=>{if(it.k!=='bug')return;const d=Math.hypot(it.x-m.x,it.y-m.y);if(d<bd){bd=d;best=it}});
 return best;
}
function doFish(){
 if(mini&&mini.active){reelAttempt();return}
 if(mapId==='forest'){
  const bug=nearestBug(40);
  if(bug){tx({t:'bugcatch',id:bug.id});return}
  if(!st.net)return toast('잠자리채가 없어요! 파브르에게 사세요',1);
  return toast('곤충에게 더 가까이 다가가세요',1);
 }
 tx({t:'cast'});
}
function syncFishBtn(){
 const btn=$('bFish');if(!btn)return;
 if(mapId==='forest'){
  const bug=nearestBug(40);
  btn.textContent=bug?'🐛':'🦋';
  btn.style.background=bug?'linear-gradient(#aed581,#7cb342)':'linear-gradient(#c5e1a5,#81c784)';
 }else{btn.textContent='🎣';btn.style.background=''}
 btn.onclick=doFish;
}
function talkSehi(){tx({t:'npc',act:'talk'})}
function talkWitch(){tx({t:'witch'})}
function talkAlley(){if(rouletteOpen)closeRouletteUi(1);tx({t:'alley',act:'talk'})}
function talkRoulette(){if(alleyOpen)closeAlleyUi(1);tx({t:'roulette',act:'talk'})}
function stopAlleyAnim(){
  if(alleyShuffleTimer){clearTimeout(alleyShuffleTimer);alleyShuffleTimer=null}
  if(alleyRAF){cancelAnimationFrame(alleyRAF);alleyRAF=null}
  alleyScene=null;
}
function closeAlleyUi(cancelServer){
  stopAlleyAnim();
  const was=alleyOpen;alleyOpen=0;alleyPhase='pick';alleyFishId=null;alleyFishN='';alleyResult=null;alleyOrder=[0,1,2];alleyEater=1;
  const b=$('npcbox');if(b&&was)b.style.display='none';
  if(cancelServer&&was)tx({t:'alley',act:'cancel'});
  syncModalShade();
}
function setAlleyStatus(t){const el=$('alleyStatus');if(el)el.textContent=t||'';const box=$('alleyTalk');if(box)box.textContent=t||box.dataset.base||''}
function handleAlleyMsg(m){
  if(m.cats){ALLEY_CATS=m.cats;if(m.cats[0])ALLEY_CAT_LOOK={n:m.cats[0].n||'갱냥',color:m.cats[0].color||'#37474f'}}
  if(m.phase==='close'){closeAlleyUi(0);return}
  alleyOpen=1;alleyPhase=m.phase||'pick';alleyFishId=m.fishId||alleyFishId;alleyFishN=m.fishN||alleyFishN;
  if(m.phase==='result'){
    alleyResult={win:!!m.win,pick:m.pick|0,winner:m.winner|0};
    if(alleyScene&&alleyScene.pos){
      alleyOrder=alleyScene.slots.map((_,i)=>{const p=alleyScene.pos.find(x=>x.slot===i);return p?p.id:alleyOrder[i]});
    }
    stopAlleyAnim();
    alleyPhase='result';
    renderAlleyUi(m.text);
    paintAlleyIdle(1);
    return;
  }
  alleyResult=null;
  if(m.phase==='shuffle'){
    alleyEater=(m.eater!=null?m.eater:1)|0;
    const others=[0,1,2].filter(i=>i!==alleyEater);
    alleyOrder=[others[0],alleyEater,others[1]];
    alleyPhase='eat';
    renderAlleyUi('가운데 고양이가 물고기를 야금…');
    startAlleyCupGame();
    return;
  }
  if(m.phase==='choose'){alleyPhase='choose';renderAlleyUi(m.text);paintAlleyIdle(0);return}
  renderAlleyUi(m.text);
}
function alleyBet(fishId){tx({t:'alleyBet',fishId})}
function alleyPick(i){if(alleyPhase!=='choose')return;tx({t:'alleyPick',i:i|0})}
function alleySlotX(i,W){return Math.round(W*(0.18+i*0.32))}
/** 물고기 티어↑ → 셔플 횟수↑·속도↑·간격↓ (너무 쉽지도/어렵지도 않게) */
function alleyDiffOf(fish){
  const t=Math.max(1,Math.min(5,(fish&&fish.t)|0||1));
  const sp=fish&&fish.sp?1:0;
  const lv=t+sp;
  return{
    tier:t, sp, lv,
    swaps:10+lv*4+(t>=3?2:0)+(t>=4?3:0)+(t>=5?4:0)+(sp?3:0),
    swapDur:Math.max(95,370-lv*34),
    minDur:Math.max(65,150-lv*12),
    accel:9+lv*3,
    gapMin:Math.max(10,50-lv*6),
    gapMax:Math.max(20,80-lv*8),
    longSwap:Math.min(0.5,0.12+lv*0.06),
    hop:Math.max(4,13-lv*1.2),
    burst:lv>=3?0.12+lv*0.04:0.05,
  };
}
function startAlleyCupGame(){
  stopAlleyAnim();
  const c=$('alleyCanvas');if(!c)return;
  const W=c.width,H=c.height;
  const slots=[0,1,2].map(i=>alleySlotX(i,W));
  const fish=fById(alleyFishId);
  const diff=alleyDiffOf(fish);
  const img=new Image();
  if(fish)img.src=icon(fish);
  alleyScene={
    mode:'eat', t0:performance.now(), W, H:H||170, slots, diff,
    pos:alleyOrder.map((id,slot)=>({id,slot,x:slots[slot],hop:0,squish:1,mouth:0})),
    fish:{y:22,alpha:1,scale:1}, fishImg:img,
    swapsLeft:diff.swaps, swapDur:diff.swapDur, minDur:diff.minDur, accel:diff.accel,
    gapMin:diff.gapMin, gapMax:diff.gapMax, longSwap:diff.longSwap, hopAmp:diff.hop,
    swapping:null, swapT0:0, gap:50,
  };
  alleyPhase='eat';
  const hard=diff.lv>=5?' (전설급 갱스터 모드)':diff.lv>=4?' (레어라 꽤 빠르다냥)':diff.lv>=3?' (희귀·빠른 셔플)':' (기본 난이도)';
  setAlleyStatus(`난이도 ${'★'.repeat(diff.tier)}${'☆'.repeat(5-diff.tier)}${hard}`);
  loopAlleyAnim();
}
function easeInOut(u){return u<0.5?2*u*u:1-Math.pow(-2*u+2,2)/2}
function beginAlleySwap(i,j){
  const sc=alleyScene;if(!sc)return;
  const a=sc.pos.find(p=>p.slot===i),b=sc.pos.find(p=>p.slot===j);
  if(!a||!b)return;
  a.fromX=a.x;a.toX=sc.slots[j];
  b.fromX=b.x;b.toX=sc.slots[i];
  const tmp=a.slot;a.slot=b.slot;b.slot=tmp;
  sc.swapping=[a,b];sc.swapT0=performance.now();
  sc.swapDur=Math.max(sc.minDur||90,sc.swapDur-(sc.accel||12));
}
function finishAlleyShuffle(){
  const sc=alleyScene;if(!sc)return;
  sc.mode='idle';
  alleyOrder=sc.slots.map((_,i)=>{const p=sc.pos.find(x=>x.slot===i);return p?p.id:i});
  alleyPhase='choose';
  setAlleyStatus('자! 누가 먹었는지 골라보라냥');
  const talk=$('alleyTalk');if(talk)talk.textContent='자! 누가 먹었는지 골라보라냥';
  bindAlleyCanvasPick();
  paintAlleyFrame(performance.now());
}
function bindAlleyCanvasPick(){
  const c=$('alleyCanvas');if(!c)return;
  c.classList.toggle('pickable',alleyPhase==='choose');
  c.onclick=e=>{
    if(alleyPhase!=='choose'||!alleyScene)return;
    const r=c.getBoundingClientRect();
    const x=(e.clientX-r.left)*(c.width/Math.max(1,r.width));
    let best=-1,bd=1e9;
    alleyScene.pos.forEach(p=>{
      const d=Math.abs(p.x-x);
      if(d<bd&&d<48){bd=d;best=p.id}
    });
    if(best>=0)alleyPick(best);
  };
}
function loopAlleyAnim(now){
  if(!alleyOpen||!alleyScene)return;
  now=now||performance.now();
  updateAlleyScene(now);
  paintAlleyFrame(now);
  if(alleyScene&&alleyScene.mode!=='idle')alleyRAF=requestAnimationFrame(loopAlleyAnim);
  else alleyRAF=null;
}
function updateAlleyScene(now){
  const sc=alleyScene;if(!sc)return;
  const t=now-sc.t0;
  if(sc.mode==='eat'){
    // 0~500 물고기 낙하, 500~1100 야금, 1100~1400 여운 → 셔플
    if(t<500){
      const u=t/500;
      sc.fish.y=22+u*48; sc.fish.alpha=1; sc.fish.scale=1;
      sc.pos.forEach(p=>{p.squish=1;p.mouth=0;p.hop=0});
    }else if(t<1100){
      const u=(t-500)/600;
      sc.fish.y=70; sc.fish.alpha=Math.max(0,1-u*1.4); sc.fish.scale=1-u*0.5;
      const mid=sc.pos.find(p=>p.slot===1);
      sc.pos.forEach(p=>{p.hop=0;p.squish=1;p.mouth=0});
      if(mid){
        mid.mouth=u<0.55?Math.sin(u*Math.PI*4)*0.8:0;
        mid.squish=1+Math.sin(Math.min(1,u*1.2)*Math.PI)*0.18;
        mid.hop=u<0.7?-Math.sin(u*Math.PI)*10:0;
      }
    }else if(t<1400){
      sc.fish.alpha=0;
      sc.pos.forEach(p=>{p.squish=1;p.mouth=0;p.hop=0;p.x=sc.slots[p.slot]});
    }else{
      sc.mode='shuffle'; alleyPhase='shuffle'; sc.t0=now; sc.gap=60; sc.swapping=null;
      setAlleyStatus('냐옹냐옹! 컵처럼 섞는다냥…');
      const talk=$('alleyTalk');if(talk)talk.textContent='냐옹냐옹! 서로 왔다갔다… 눈을 떼지 말라냥!';
    }
    return;
  }
  if(sc.mode==='shuffle'){
    if(sc.swapping){
      const u=Math.min(1,(now-sc.swapT0)/sc.swapDur);
      const e=easeInOut(u);
      const hop=sc.hopAmp||14;
      sc.swapping.forEach(p=>{
        p.x=p.fromX+(p.toX-p.fromX)*e;
        p.hop=-Math.sin(u*Math.PI)*hop;
        p.squish=1+Math.sin(u*Math.PI)*0.08;
      });
      if(u>=1){
        sc.swapping.forEach(p=>{p.x=p.toX;p.hop=0;p.squish=1});
        sc.swapping=null; sc.swapsLeft--;
        // 버스트: 쉬지 않고 바로 다음 스왑 (따라가기 지옥)
        if(sc.swapsLeft>0&&Math.random()<(sc.diff&&sc.diff.burst||0)){
          sc.gap=now;
          if(Math.random()<(sc.longSwap||0))beginAlleySwap(0,2);
          else{const i=Math.random()<0.5?0:1;beginAlleySwap(i,i+1)}
        }else{
          const gmin=sc.gapMin||8,gmax=sc.gapMax||40;
          sc.gap=now+gmin+Math.random()*Math.max(0,gmax-gmin);
        }
        if(sc.swapsLeft<=0)finishAlleyShuffle();
      }
    }else if(now>=(sc.gap||0)&&sc.swapsLeft>0){
      // 양끝 교차 + 인접 스왑 섞기
      if(Math.random()<(sc.longSwap||0))beginAlleySwap(0,2);
      else{const i=Math.random()<0.5?0:1;beginAlleySwap(i,i+1)}
    }
  }
}
function alleyRingStyle(p){
  if(alleyResult){
    if(p.id===(alleyResult.winner|0))return'#66bb6a';
    if(p.id===(alleyResult.pick|0))return'#ef5350';
    return null;
  }
  if(alleyPhase==='choose')return'#ffb300';
  return null;
}
function paintAlleyFrame(now){
  const c=$('alleyCanvas');if(!c)return;
  const ctx=c.getContext('2d'),W=c.width,H=c.height,sc=alleyScene;
  ctx.clearRect(0,0,W,H);
  // floor
  ctx.fillStyle='#00000044';ctx.fillRect(20,H-28,W-40,8);
  // 컵게임: 생김새·이름 전부 동일 → 움직임만으로 추적
  const look=ALLEY_CAT_LOOK||{n:'갱냥',color:'#37474f'};
  const drawOne=p=>{
    const y=H-42+(p.hop||0);
    const scy=p.squish||1;
    const ring=alleyRingStyle(p);
    if(ring){
      const bx=p.x-30, by=y-46, bw=60, bh=58;
      ctx.fillStyle=ring+'22';
      ctx.strokeStyle=ring;ctx.lineWidth=2.5;
      ctx.beginPath();
      if(ctx.roundRect)ctx.roundRect(bx,by,bw,bh,8);else ctx.rect(bx,by,bw,bh);
      ctx.fill();ctx.stroke();
    }
    ctx.save();
    ctx.translate(p.x,y);
    ctx.scale(1.55,1.55*scy);
    if(p.mouth){ctx.translate(0,-p.mouth*2)}
    drawCat(ctx,0,0,{color:look.color,dir:0,walk:0,scale:1});
    ctx.restore();
    ctx.fillStyle='#0008';ctx.fillRect(p.x-26,H-18,52,13);
    ctx.fillStyle='#ffe0b2';ctx.font='bold 11px Pretendard,sans-serif';ctx.textAlign='center';
    const mark=(alleyResult&&(p.id===(alleyResult.winner|0)))?'🐟 ':'';
    // 이름도 동일 — 결과일 때만 승자에 🐟 표시
    ctx.fillText(mark+(look.n||'갱냥'),p.x,H-9);
  };
  if(sc&&sc.pos){
    // draw back-to-front by hop (higher hop first? lower y first)
    [...sc.pos].sort((a,b)=>(a.hop||0)-(b.hop||0)).forEach(drawOne);
    // fish during eat
    if(sc.mode==='eat'&&sc.fish&&sc.fish.alpha>0.02){
      const midX=sc.slots[1], fy=sc.fish.y, a=sc.fish.alpha, s=sc.fish.scale||1;
      ctx.globalAlpha=a;
      if(sc.fishImg&&sc.fishImg.complete){
        const fw=48*s,fh=30*s;
        ctx.drawImage(sc.fishImg,midX-fw/2,fy-fh/2,fw,fh);
      }else{
        ctx.font=`${Math.round(22*s)}px serif`;ctx.textAlign='center';ctx.fillText('🐟',midX,fy+6);
      }
      ctx.globalAlpha=1;
      // chomp crumbs
      if(now-sc.t0>500&&now-sc.t0<1000){
        for(let i=0;i<5;i++){
          const ang=-Math.PI/2+(i-2)*0.35, d=(now-sc.t0-500)/8;
          ctx.fillStyle='#ffcc80';ctx.fillRect(midX+Math.cos(ang)*d-1,80+Math.sin(ang)*d*0.4-1,2,2);
        }
      }
    }
  }else{
    // idle fallback from alleyOrder
    alleyOrder.forEach((id,slot)=>{
      drawOne({id,slot,x:alleySlotX(slot,W),hop:0,squish:1,mouth:0});
    });
  }
}
function paintAlleyIdle(){
  const c=$('alleyCanvas');const W=(c&&c.width)||360,H=(c&&c.height)||170;
  alleyScene={
    mode:'idle', t0:performance.now(), W, H, slots:[0,1,2].map(i=>alleySlotX(i,W)),
    pos:alleyOrder.map((id,slot)=>({id,slot,x:alleySlotX(slot,W),hop:0,squish:1,mouth:0})),
    fish:{alpha:0}, swapsLeft:0, swapping:null,
  };
  paintAlleyFrame(performance.now());
  bindAlleyCanvasPick();
}
function renderAlleyUi(text){
  const b=$('npcbox');if(!b)return;b.style.display='block';alleyOpen=1;
  const msg=text||'갱스터 냥: 물고기 한 마리 걸어봐. 맞추면 3배, 틀리면 뺏긴다냥.';
  let body=`<div class="modal-head" style="position:relative;padding:12px 40px 8px 12px"><button class="modal-x" onclick="closeAlleyUi(1)">✕</button><h2>🐱 갱스터 냥</h2></div><div class="modal-body" style="padding:10px 12px 14px">`;
  body+=`<div class="box" id="alleyTalk" data-base="${esc(msg)}" style="margin-top:0">${esc(msg)}</div>`;
  body+=`<div class="alley-status" id="alleyStatus"></div>`;
  const showStage=alleyPhase!=='pick';
  if(showStage){
    body+=`<div class="alley-stage"><canvas id="alleyCanvas" width="360" height="170"></canvas></div>`;
  }
  if(alleyPhase==='pick'){
    const fishList=FISH.filter(f=>(st.inv[f.id]|0)>0).slice(0,36);
    body+=`<div style="font-size:12px;font-weight:800;margin:4px 0">걸 물고기 선택 (1마리) · 희귀할수록 셔플 난이도↑</div>`;
    if(!fishList.length)body+='<p style="text-align:center;color:#8d6e63"><i>물고기가 없어요</i></p>';
    else{
      body+=`<div class="alley-fish">`;
      body+=fishList.map(f=>{
        const d=alleyDiffOf(f);
        return`<button onclick="alleyBet('${f.id}')"><img src="${icon(f)}" alt=""><b class="q${Math.min(3,f.t|0)}">${esc(f.n)}</b><small>보유 ${st.inv[f.id]|0} · ${'★'.repeat(d.tier)}</small></button>`;
      }).join('');
      body+=`</div>`;
    }
  }else if(alleyPhase==='result'){
    const winMsg=alleyResult&&alleyResult.win?`🎉 맞춤! ${esc(alleyFishN||'물고기')} ×3`:`😿 틀림… ${esc(alleyFishN||'물고기')} 뺏김`;
    body+=`<div class="box" style="text-align:center;font-weight:800">${winMsg}</div>`;
    body+=`<div class="row" style="gap:8px"><button style="flex:1" onclick="closeAlleyUi(0)">닫기</button><button style="flex:1;background:#ffe082" onclick="tx({t:'alley',act:'talk'})">한 판 더</button></div>`;
  }
  body+=`</div>`;
  b.innerHTML=body;syncModalShade();
  if(showStage&&(alleyPhase==='choose'||alleyPhase==='result'))paintAlleyIdle();
}
function stopRouletteAnim(){if(rouletteRAF){cancelAnimationFrame(rouletteRAF);rouletteRAF=null}rouletteSpin=null}
function closeRouletteUi(cancelServer){
  stopRouletteAnim();
  const was=rouletteOpen;rouletteOpen=0;roulettePhase='bet';
  const b=$('npcbox');if(b&&was&&!alleyOpen)b.style.display='none';
  if(cancelServer&&was)tx({t:'roulette',act:'cancel'});
  syncModalShade();
}
function handleRouletteMsg(m){
  if(m.phase==='close'){closeRouletteUi(0);return}
  if(m.min!=null)rouletteMin=m.min|0;if(m.max!=null)rouletteMax=m.max|0;
  if(m.coins!=null)st.coins=m.coins|0;
  rouletteOpen=1;roulettePhase=m.phase||'bet';
  if(m.phase==='bet'){renderRouletteUi('빨강 / 파랑 고르기');return}
  if(m.phase==='spin'){
    renderRouletteUi('…');
    startRouletteSpin(m);
    return;
  }
  if(m.phase==='result'){
    const ang=(rouletteSpin&&rouletteSpin.angle)||0;
    const land=m.land||(rouletteSpin&&rouletteSpin.land);
    roulettePhase='bet';
    renderRouletteUi(m.win?`+${m.payout|0}`:`꽝`,{win:m.win?1:0});
    paintRouletteWheel(ang,land);
  }
}
function setRouletteColor(c){
  if(roulettePhase==='spin')return;
  rouletteColor=c==='blue'?'blue':'red';
  document.querySelectorAll('.rl-colors button').forEach(btn=>{
    btn.classList.toggle('on',btn.getAttribute('data-c')===rouletteColor);
  });
  rouletteBetGo();
}
function setRouletteAmount(v){
  const n=Math.max(rouletteMin,Math.min(rouletteMax,Math.floor(Number(v)||0)));
  rouletteAmount=Math.min(n,coinsOf());
  const inp=$('rlAmount');if(inp)inp.value=rouletteAmount;
}
function rouletteBetGo(){
  if(roulettePhase!=='bet')return;
  const inp=$('rlAmount');
  const amount=Math.floor(Number(inp?inp.value:rouletteAmount)||0);
  if(amount<rouletteMin){toast(`최소 ${rouletteMin}🪙`,1);return}
  if(amount>coinsOf()){toast('코인이 부족해요',1);return}
  rouletteAmount=amount;
  tx({t:'rouletteBet',amount,color:rouletteColor});
}
function paintRouletteWheel(angleDeg,highlight){
  const c=$('rlCanvas');if(!c)return;
  const SZ=48;
  if(!c._buf){c._buf=document.createElement('canvas');c._buf.width=SZ;c._buf.height=SZ}
  const buf=c._buf,bx=buf.getContext('2d');
  const img=bx.createImageData(SZ,SZ),d=img.data;
  const cx=23.5,cy=24.5,r=20,rot=(((angleDeg||0)%360)+360)%360*Math.PI/180;
  const RED=[229,57,53,255],BLU=[30,136,229,255],RIM=[62,39,35,255],GLD=[255,193,7,255],HUB=[255,248,225,255],INK=[78,52,46,255];
  for(let y=0;y<SZ;y++){
    for(let x=0;x<SZ;x++){
      const dx=x+.5-cx,dy=y+.5-cy,dist=Math.hypot(dx,dy);
      if(dist>r+1.6)continue;
      let col;
      if(dist>r)col=RIM;
      else if(dist>r-1.4)col=GLD;
      else if(dist<3.2)col=HUB;
      else if(dist<4.6)col=INK;
      else{
        let a=Math.atan2(dy,dx)+Math.PI/2-rot;
        a=((a%(Math.PI*2))+Math.PI*2)%(Math.PI*2);
        const wedge=Math.floor(a/(Math.PI/4))%8;
        col=wedge%2===0?RED:BLU;
        // 칸 경계 1px 느낌
        const edge=Math.min(a%(Math.PI/4),(Math.PI/4)-(a%(Math.PI/4)));
        if(edge<0.04&&dist>5)col=RIM;
      }
      const i=(y*SZ+x)*4;d[i]=col[0];d[i+1]=col[1];d[i+2]=col[2];d[i+3]=col[3];
    }
  }
  // 픽셀 포인터 (고정)
  const tipX=24,tipY=1;
  const put=(px,py,col)=>{if(px<0||py<0||px>=SZ||py>=SZ)return;const i=(py*SZ+px)*4;d[i]=col[0];d[i+1]=col[1];d[i+2]=col[2];d[i+3]=255};
  for(let row=0;row<6;row++){
    for(let dx=-row;dx<=row;dx++)put(tipX+dx,tipY+row,row===0?RIM:GLD);
  }
  if(highlight==='red'||highlight==='blue'){
    const flash=highlight==='red'?RED:BLU;
    for(let i=0;i<d.length;i+=4){
      if(d[i+3]<200)continue;
      if(d[i]===flash[0]&&d[i+1]===flash[1]&&d[i+2]===flash[2]){
        d[i]=Math.min(255,d[i]+40);d[i+1]=Math.min(255,d[i+1]+40);d[i+2]=Math.min(255,d[i+2]+40);
      }
    }
  }
  bx.putImageData(img,0,0);
  const ctx=c.getContext('2d');
  ctx.imageSmoothingEnabled=false;
  ctx.clearRect(0,0,c.width,c.height);
  ctx.drawImage(buf,0,0,c.width,c.height);
}
function startRouletteSpin(m){
  stopRouletteAnim();
  const wedges=m.wedges||8;
  const wedge=m.wedge|0;
  const step=360/wedges;
  const landCenter=wedge*step+step/2;
  const spins=5+Math.floor(Math.random()*3);
  const target=spins*360+(360-landCenter);
  const dur=2800+Math.random()*700;
  rouletteSpin={t0:performance.now(),dur,from:0,to:target,land:m.land,win:!!m.win,amount:m.amount|0,color:m.color,done:0};
  roulettePhase='spin';
  const tick=now=>{
    if(!rouletteOpen||!rouletteSpin)return;
    const u=Math.min(1,(now-rouletteSpin.t0)/rouletteSpin.dur);
    const e=1-Math.pow(1-u,3);
    const ang=rouletteSpin.from+(rouletteSpin.to-rouletteSpin.from)*e;
    rouletteSpin.angle=ang%360;
    paintRouletteWheel(ang,u>0.9?rouletteSpin.land:null);
    if(u<1){rouletteRAF=requestAnimationFrame(tick);return}
    rouletteRAF=null;rouletteSpin.done=1;
    tx({t:'rouletteDone'});
  };
  paintRouletteWheel(0);
  rouletteRAF=requestAnimationFrame(tick);
}
function renderRouletteUi(text,opt){
  const b=$('npcbox');if(!b)return;b.style.display='block';rouletteOpen=1;alleyOpen=0;
  const spinning=roulettePhase==='spin';
  const res=opt||{};
  const msgCls=res.win===1?' win':(res.win===0?' lose':'');
  const msg=text!=null?text:(spinning?'…':'빨강 / 파랑 고르기');
  const maxBet=Math.min(rouletteMax,coinsOf());
  const amt=Math.min(rouletteAmount,coinsOf());
  b.innerHTML=`<div class="rl-wrap"><button class="modal-x" onclick="closeRouletteUi(1)">✕</button>
    <div class="rl-stage"><canvas id="rlCanvas" width="240" height="240"></canvas></div>
    <div class="rl-msg${msgCls}" id="rlMsg">${esc(msg)}</div>
    <div class="rl-colors">
      <button type="button" class="red${rouletteColor==='red'?' on':''}" data-c="red" onclick="setRouletteColor('red')" ${spinning?'disabled':''}><span class="rl-dot red"></span>빨강</button>
      <button type="button" class="blue${rouletteColor==='blue'?' on':''}" data-c="blue" onclick="setRouletteColor('blue')" ${spinning?'disabled':''}><span class="rl-dot blue"></span>파랑</button>
    </div>
    <div class="rl-bet">
      <span class="rl-coin" aria-hidden="true"></span>
      <input id="rlAmount" type="number" min="${rouletteMin}" max="${maxBet}" value="${amt}" ${spinning?'disabled':''} onchange="setRouletteAmount(this.value)" oninput="rouletteAmount=Math.floor(Number(this.value)||0)">
      <button type="button" class="rl-allin" onclick="setRouletteAmount(coinsOf())" ${spinning?'disabled':''}>올인</button>
    </div>
  </div>`;
  syncModalShade();
  const ang=(rouletteSpin&&rouletteSpin.angle)||0;
  paintRouletteWheel(ang,roulettePhase==='result'||(rouletteSpin&&rouletteSpin.done)?(rouletteSpin&&rouletteSpin.land):null);
}
function stopLumiAnim(){if(lumiRAF){cancelAnimationFrame(lumiRAF);lumiRAF=null}}
function closeMapGameUi(cancelServer){
  const was=mapGameOpen;mapGameOpen=0;stopLumiAnim();lumiState=null;forgeState=null;
  if(cancelServer&&was){
    if(was==='lumi')tx({t:'lumi',act:'cancel'});
    else if(was==='forge')tx({t:'forge',act:'cancel'});
    else if(was==='rps')tx({t:'rps',act:'cancel'});
  }
  rpsState=null;
  const b=$('npcbox');
  if(b&&was&&!alleyOpen&&!rouletteOpen)b.style.display='none';
  syncModalShade();
}
function talkMapNpc(id){
  if(alleyOpen)closeAlleyUi(1);if(rouletteOpen)closeRouletteUi(1);if(mapGameOpen)closeMapGameUi(1);
  if(id==='fabre')tx({t:'fabre',act:'talk'});
  else if(id==='lumi')tx({t:'lumi',act:'talk'});
  else if(id==='bulddong')tx({t:'forge',act:'talk'});
  else if(id==='tongtong')tx({t:'rps',act:'talk'});
}
function handleLumiMsg(m){
  if(m.phase==='close'){closeMapGameUi(0);return}
  if(m.phase==='talk'){renderLumiTalk(m.text);return}
  if(m.phase==='play'){startLumiPlay(m);return}
  if(m.phase==='caught'&&lumiState){
    lumiState.caught=m.caught|0;
    if(lumiState.bugs)lumiState.bugs=lumiState.bugs.filter(b=>b.id!==(m.id|0));
    const stEl=$('mapGameStatus');if(stEl)stEl.textContent=`반딧불 ${lumiState.caught}/${lumiState.need}`;
    return;
  }
  if(m.phase==='result'){
    stopLumiAnim();mapGameOpen='lumi';
    renderMapGameShell('✨ 루미',m.win?`성공! +${m.coins|0}🪙 · 미끼`:`시간 초과… ${m.caught|0}마리`,
      `<button style="width:100%" onclick="tx({t:'lumi',act:'start'})">다시</button><button style="width:100%;margin-top:6px" onclick="closeMapGameUi(0)">닫기</button>`);
  }
}
function renderLumiTalk(text){
  mapGameOpen='lumi';
  renderMapGameShell('✨ 루미',text||'반딧불 3마리를 잡아줘!',
    `<button style="width:100%;background:#ffe082" onclick="tx({t:'lumi',act:'start'})">시작!</button>`);
}
function startLumiPlay(m){
  stopLumiAnim();mapGameOpen='lumi';
  lumiState={need:m.need|3,caught:0,endsAt:performance.now()+(m.ms|12000),bugs:(m.bugs||[]).map(b=>({...b})),t0:performance.now()};
  renderMapGameShell('✨ 루미',`반딧불 0/${lumiState.need}`,
    `<canvas id="lumiCanvas" class="map-game-canvas" width="260" height="160"></canvas><div class="map-game-hint">반딧불을 탭!</div>`);
  const c=$('lumiCanvas');
  if(c)c.onclick=e=>{
    if(!lumiState||mapGameOpen!=='lumi')return;
    const r=c.getBoundingClientRect(),x=(e.clientX-r.left)*(c.width/Math.max(1,r.width)),y=(e.clientY-r.top)*(c.height/Math.max(1,r.height));
    let best=null,bd=22;
    (lumiState.bugs||[]).forEach(b=>{const d=Math.hypot(b.x-x,b.y-y);if(d<bd){bd=d;best=b}});
    if(best)tx({t:'lumi',act:'catch',id:best.id});
  };
  const tick=now=>{
    if(!lumiState||mapGameOpen!=='lumi')return;
    const left=Math.max(0,lumiState.endsAt-now);
    const stEl=$('mapGameStatus');if(stEl)stEl.textContent=`반딧불 ${lumiState.caught}/${lumiState.need} · ${(left/1000).toFixed(1)}s`;
    (lumiState.bugs||[]).forEach(b=>{
      b.x+=b.vx*(16);b.y+=b.vy*(16);
      if(b.x<8||b.x>252)b.vx*=-1;if(b.y<8||b.y>152)b.vy*=-1;
      b.x=Math.max(8,Math.min(252,b.x));b.y=Math.max(8,Math.min(152,b.y));
    });
    paintLumi();
    if(left<=0){lumiRAF=null;return}
    lumiRAF=requestAnimationFrame(tick);
  };
  paintLumi();lumiRAF=requestAnimationFrame(tick);
}
function paintLumi(){
  const c=$('lumiCanvas');if(!c||!lumiState)return;
  const ctx=c.getContext('2d'),W=c.width,H=c.height,t=performance.now();
  ctx.clearRect(0,0,W,H);
  ctx.fillStyle='#0d1f12';ctx.fillRect(0,0,W,H);
  (lumiState.bugs||[]).forEach(b=>{
    const glow=0.55+0.45*Math.sin(t/180+b.id);
    ctx.beginPath();ctx.arc(b.x,b.y,7,0,Math.PI*2);
    ctx.fillStyle=`rgba(180,255,80,${0.15+glow*0.25})`;ctx.fill();
    ctx.beginPath();ctx.arc(b.x,b.y,3,0,Math.PI*2);
    ctx.fillStyle=`rgba(210,255,120,${0.7+glow*0.3})`;ctx.fill();
  });
}
function handleForgeMsg(m){
  if(m.phase==='close'){closeMapGameUi(0);return}
  if(m.phase==='talk'){mapGameOpen='forge';renderMapGameShell('🔨 불똥',m.text||'타이밍에 맞춰 망치!',`<button style="width:100%;background:#ffab91" onclick="tx({t:'forge',act:'start'})">대장간 시작</button>`);return}
  if(m.phase==='play'){startForgePlay(m);return}
  if(m.phase==='hit'&&forgeState){
    forgeState.hits=m.hits|0;forgeState.good=m.good|0;
    const stEl=$('mapGameStatus');if(stEl)stEl.textContent=`성공 ${forgeState.good}/${forgeState.need} · 타격 ${forgeState.hits}/${forgeState.need}`;
    if(m.ok)toast('딱!');else toast('빗나감',1);
    if(forgeState.hits<forgeState.need)queueForgeSwing();
    return;
  }
  if(m.phase==='result'){
    mapGameOpen='forge';forgeState=null;
    renderMapGameShell('🔨 불똥',m.buff?`완벽! +${m.coins|0}🪙 · 히팅존↑`:`결과 ${m.good|0}/3 · +${m.coins|0}🪙`,
      `<button style="width:100%" onclick="tx({t:'forge',act:'start'})">다시</button><button style="width:100%;margin-top:6px" onclick="closeMapGameUi(0)">닫기</button>`);
  }
}
function startForgePlay(m){
  mapGameOpen='forge';
  forgeState={hits:0,need:m.need|3,good:0,cursor:0,dir:1,zone:42,zw:16,swinging:0};
  renderMapGameShell('🔨 불똥',`성공 0/${forgeState.need}`,
    `<div class="forge-bar"><i id="forgeZone"></i><b id="forgeCur"></b></div><button id="forgeHitBtn" style="width:100%;background:#ff8a65;margin-top:10px" onclick="forgeHit()">망치!</button>`);
  syncForgeBar();queueForgeSwing();
}
function queueForgeSwing(){
  if(!forgeState||mapGameOpen!=='forge')return;
  forgeState.zone=28+Math.random()*44|0;
  forgeState.zw=14+Math.random()*6|0;
  forgeState.cursor=Math.random()<0.5?4:96;
  forgeState.dir=forgeState.cursor<50?1:-1;
  forgeState.swinging=1;
  syncForgeBar();
  const step=()=>{
    if(!forgeState||!forgeState.swinging||mapGameOpen!=='forge')return;
    forgeState.cursor+=forgeState.dir*(2.4+forgeState.hits*0.35);
    if(forgeState.cursor>=100){forgeState.cursor=100;forgeState.dir=-1}
    if(forgeState.cursor<=0){forgeState.cursor=0;forgeState.dir=1}
    syncForgeBar();
    forgeState._raf=requestAnimationFrame(step);
  };
  if(forgeState._raf)cancelAnimationFrame(forgeState._raf);
  forgeState._raf=requestAnimationFrame(step);
}
function syncForgeBar(){
  const z=$('forgeZone'),c=$('forgeCur');if(!z||!c||!forgeState)return;
  z.style.left=forgeState.zone+'%';z.style.width=forgeState.zw+'%';
  c.style.left=forgeState.cursor+'%';
}
function forgeHit(){
  if(!forgeState||!forgeState.swinging||mapGameOpen!=='forge')return;
  forgeState.swinging=0;
  if(forgeState._raf){cancelAnimationFrame(forgeState._raf);forgeState._raf=null}
  const mid=forgeState.zone+forgeState.zw/2;
  const ok=Math.abs(forgeState.cursor-mid)<=forgeState.zw/2+2;
  tx({t:'forge',act:'hit',ok:ok?1:0});
}
function handleRpsMsg(m){
  if(m.phase==='close'){closeMapGameUi(0);return}
  if(m.phase==='bet'){
    mapGameOpen='rps';if(m.min!=null)rpsMin=m.min|0;if(m.max!=null)rpsMax=m.max|0;
    if(m.coins!=null)st.coins=m.coins|0;
    rpsAmount=Math.min(Math.max(rpsAmount,rpsMin),Math.min(rpsMax,coinsOf()));
    renderMapGameShell('🐧 통통',m.text||'가위바위보! 3판 2선승',
      `<div class="rl-bet"><span class="rl-coin"></span><input id="rpsAmount" type="number" min="${rpsMin}" max="${Math.min(rpsMax,coinsOf())}" value="${rpsAmount}" onchange="rpsAmount=Math.floor(Number(this.value)||0)"><button class="rl-allin" onclick="rpsAmount=coinsOf();const i=$('rpsAmount');if(i)i.value=rpsAmount">올인</button></div>
       <button style="width:100%;margin-top:8px;background:#90caf9" onclick="rpsBetGo()">걸기</button>`);
    return;
  }
  if(m.phase==='play'||m.phase==='round'){
    mapGameOpen='rps';rpsState={amount:m.amount|0,win:m.win|0,lose:m.lose|0};
    if(m.coins!=null)st.coins=m.coins|0;
    const line=m.phase==='round'?`너 ${rpsIcon(m.pick)} vs ${rpsIcon(m.npc)} 통통 · ${m.round==='win'?'이김':m.round==='lose'?'짐':'비김'}`:`${rpsState.win}승 ${rpsState.lose}패 · ${rpsState.amount}🪙`;
    renderMapGameShell('🐧 통통',`${rpsState.win}승 ${rpsState.lose}패 · ${rpsState.amount}🪙`,
      `<div class="map-game-hint">${esc(line)}</div><div class="rps-row">
        <button onclick="tx({t:'rps',act:'pick',pick:'rock'})">바위</button>
        <button onclick="tx({t:'rps',act:'pick',pick:'scissors'})">가위</button>
        <button onclick="tx({t:'rps',act:'pick',pick:'paper'})">보</button>
      </div>`);
    return;
  }
  if(m.phase==='result'){
    mapGameOpen='rps';rpsState=null;if(m.coins!=null)st.coins=m.coins|0;
    const line=`너 ${rpsIcon(m.pick)} vs ${rpsIcon(m.npc)} · ${m.won?'승리 +'+(m.payout|0)+'🪙':'패배'}`;
    renderMapGameShell('🐧 통통',line,
      `<button style="width:100%" onclick="tx({t:'rps',act:'talk'})">한 판 더</button><button style="width:100%;margin-top:6px" onclick="closeMapGameUi(0)">닫기</button>`);
  }
}
function rpsIcon(p){return p==='rock'?'바위':p==='scissors'?'가위':p==='paper'?'보':'?'}
function rpsBetGo(){
  const inp=$('rpsAmount');
  const amount=Math.floor(Number(inp?inp.value:rpsAmount)||0);
  rpsAmount=amount;
  tx({t:'rps',act:'bet',amount});
}
function renderMapGameShell(title,status,body){
  const b=$('npcbox');if(!b)return;b.style.display='block';alleyOpen=0;rouletteOpen=0;
  b.innerHTML=`<div class="modal-head" style="position:relative;padding:12px 40px 8px 12px"><button class="modal-x" onclick="closeMapGameUi(1)">✕</button><h2>${esc(title)}</h2></div>
    <div class="modal-body" style="padding:10px 12px 14px"><div class="box" id="mapGameStatus" style="margin-top:0;text-align:center;font-weight:800">${esc(status||'')}</div>${body}</div>`;
  syncModalShade();
}
function openMarket(){tx({t:'market'})}
function openFire(){
  if(Math.hypot((pl[me]?pl[me].x:0)-fire.x,(pl[me]?pl[me].y:0)-fire.y)>64){toast('모닥불에 더 가까이 가보세요',1);return}
  witchOpen=1;shopMode='fire';witchTab=0;openShopUi();
  tx({t:'fire'});
}
function stopFireTimer(){if(fireTimer){clearInterval(fireTimer);fireTimer=null}}
function stopGrillAnim(){if(grillAnimTimer){cancelAnimationFrame(grillAnimTimer);grillAnimTimer=null}}
function cookingBatch(c){
  if(!c)return[];
  if(Array.isArray(c.batch)&&c.batch.length)return c.batch;
  if(c.fishId)return[{fishId:c.fishId,fishN:c.fishN,fishT:c.fishT}];
  return[];
}
function cookLabel(c){
  const b=cookingBatch(c);
  if(!b.length)return'생선';
  if(b.length===1)return b[0].fishN||'생선';
  return b.length+'마리 · '+(b[0].fishN||'생선')+(b.length>1?' 외':'');
}
function fireUiSig(){
  const s=st.shop||{},c=s.cooking;
  const cook=c?`${cookingBatch(c).map(x=>x.fishId).join(',')}:${c.readyAt}:${c.notified|0}`:'0';
  const bag=(s.grillBag||[]).map(x=>x.id).join(',');
  const fish=FISH.filter(f=>(st.inv[f.id]|0)>0).map(f=>f.id+':'+(st.inv[f.id]|0)).join(',');
  return cook+'|'+bag+'|'+fish+'|'+grillPick.join(',');
}
let _fireUiSig='';
function syncGrillCookPanel(){
  const cook=st.shop&&st.shop.cooking;
  let box=$('grillCookBox');
  if(!cook){
    if(box)box.remove();
    return;
  }
  const now=Date.now();
  const started=cook.startedAt||((cook.readyAt||now)-10000);
  const dur=Math.max(1,(cook.readyAt||now)-started);
  const pct=Math.min(100,Math.max(0,((now-started)/dur)*100));
  const left=Math.max(0,Math.ceil(((cook.readyAt||0)-now)/1000));
  const ready=left<=0;
  if(!box){
    const stage=$('fireCanvas')&&$('fireCanvas').parentNode;
    if(!stage||!stage.parentNode)return;
    box=document.createElement('div');
    box.className='box grill-cook'+(ready?' ready':'');
    box.id='grillCookBox';
    box.innerHTML=`<div class="ttl" id="grillTtl"></div><div class="fishn">${esc(cookLabel(cook))}</div><div class="grill-bar"><i id="grillBar"></i></div><div class="left" id="grillLeft"></div>`;
    stage.parentNode.insertBefore(box,stage.nextSibling);
  }
  box.classList.toggle('ready',ready);
  const bar=$('grillBar'),lab=$('grillLeft'),ttl=$('grillTtl'),fn=box.querySelector('.fishn');
  if(fn)fn.textContent=cookLabel(cook);
  if(bar)bar.style.width=(ready?100:Number(pct)).toFixed(1)+'%';
  if(lab)lab.textContent=ready?'꺼내주세요':left+'초';
  if(ttl)ttl.textContent=ready?'🔥 다 익었어요!':'🔥 굽는중~';
  let claim=box.querySelector('button[data-grill-claim]');
  if(ready&&!claim){
    claim=document.createElement('button');
    claim.type='button';
    claim.dataset.grillClaim='1';
    claim.style.cssText='width:100%;margin-top:10px';
    claim.textContent='꺼내기';
    claim.onclick=()=>tx({t:'grillClaim'});
    box.appendChild(claim);
  }else if(!ready&&claim)claim.remove();
}
function softRefreshFireUi(){
  if(!(witchOpen&&shopMode==='fire'&&$('fireCanvas')))return false;
  const sig=fireUiSig();
  if(sig===_fireUiSig){syncGrillCookPanel();return true}
  _fireUiSig=sig;
  return false;
}
function grillRoomLeft(){return Math.max(0,12-((st.shop&&st.shop.grillBag||[]).length|0))}
function grillMaxPick(){return Math.min(GRILL_BATCH_MAX,Math.max(1,grillRoomLeft()))}
function grillUsed(id){return grillPick.filter(x=>x===id).length}
function grillCanAdd(id){return!(st.shop&&st.shop.cooking)&&grillPick.length<grillMaxPick()&&(st.inv[id]|0)>grillUsed(id)}
function addGrill(id){if(!grillCanAdd(id))return;grillPick.push(id);if(witchOpen&&shopMode==='fire')renderShopUi()}
function rmGrill(i){grillPick.splice(i,1);if(witchOpen&&shopMode==='fire')renderShopUi()}
function clearGrillPick(){grillPick=[];if(witchOpen&&shopMode==='fire')renderShopUi()}
function startGrillFish(id){if(id)addGrill(id)}
function doGrillBatch(){
  if(st.shop&&st.shop.cooking){toast('이미 굽고 있어요',1);return}
  const used={};grillPick=grillPick.filter(id=>{used[id]=(used[id]|0)+1;return(st.inv[id]|0)>=used[id]});
  if(!grillPick.length){toast('물고기를 넣어주세요',1);return}
  const ids=grillPick.slice(0,grillMaxPick());
  const batch=ids.map(id=>{const f=fById(id);return{fishId:id,fishN:(f&&f.n)||'생선',fishT:(f&&f.t)|0}});
  st.shop=st.shop||{pot:[],stall:[],grillBag:[],nid:1};
  ids.forEach(id=>{st.inv[id]=(st.inv[id]|0)-1;if(st.inv[id]<=0)delete st.inv[id]});
  const now=Date.now();
  st.shop.cooking={batch,fishId:batch[0].fishId,fishN:batch.map(x=>x.fishN).join('+'),fishT:Math.max(...batch.map(x=>x.fishT)),startedAt:now,readyAt:now+10000,notified:0};
  grillPick=[];grillTossUntil=performance.now()+900;
  if(witchOpen&&shopMode==='fire')renderShopUi(); else paintFireScene();
  tx({t:'grillStart',fishIds:ids});
}
function stallRowHtml(it){
  const left=Math.max(0,Math.ceil(((it.expireAt||0)-Date.now())/1000));
  const em=it.kind==='grill'?'🐟':(it.kind==='soup'?'🥣':'🧪');
  return `<div class="fr" data-stall-id="${it.id}" data-expire="${it.expireAt||0}"><span class="q${it.q}">${em}</span> <b class="q${it.q}">${esc(it.n)}</b><small>${it.price}🪙 · <span class="exp">${left}초</span></small><button type="button" style="background:#ef9a9a" data-act="unstall" data-id="${it.id}">회수</button></div>`;
}
function bagRowHtml(){
  const shop=st.shop||{}, pot=shop.pot||[], bag=shop.grillBag||[];
  let h='';
  if(pot.length) h+=pot.map(it=>`<div class="fr" data-bag-id="${it.id}"><span class="q${it.q}">${it.kind==='soup'?'🥣':'🧪'}</span> <b class="q${it.q}">${esc(it.n)}</b><small>${it.price}🪙</small><button type="button" data-act="stall" data-id="${it.id}">내놓기</button></div>`).join('');
  if(bag.length) h+=bag.map(it=>{
    const burnt=it.q===0||it.burnt;
    return`<div class="fr" data-bag-id="${it.id}"><span class="q${it.q}">${burnt?'🖤':'🐟'}</span> <b class="q${it.q}${burnt?' burnt':''}">${esc(it.n)}</b><small>${it.price}🪙 · 고양이</small><button type="button" data-act="stall" data-id="${it.id}" data-where="grill">내놓기</button></div>`;
  }).join('');
  return h;
}
function refreshStallCountdowns(){
  const cd=$('mktCd');if(!cd)return;
  cd.querySelectorAll('[data-expire]').forEach(el=>{
    const left=Math.max(0,Math.ceil(((+el.dataset.expire||0)-Date.now())/1000));
    const lab=el.querySelector('.exp');
    if(lab)lab.textContent=left+'초';
  });
}
function marketListSig(){
  const s=st.shop||{};
  const ids=a=>(a||[]).map(x=>x.id+':'+(x.expireAt||0)).join(',');
  return ids(s.stall)+'|'+ids(s.pot)+'|'+ids(s.grillBag);
}
let _mktListSig='';
function refreshMarketLists(onlyIfChanged){
  const sig=marketListSig();
  if(onlyIfChanged&&sig===_mktListSig&&$('mktCd')&&$('mktBag')){refreshStallCountdowns();return}
  _mktListSig=sig;
  const cd=$('mktCd');if(cd)cd.innerHTML=((st.shop&&st.shop.stall)||[]).map(stallRowHtml).join('');
  const bag=$('mktBag');if(bag)bag.innerHTML=bagRowHtml();
  bindMarketListClicks();
}
function bindMarketListClicks(){
  const box=$('witchbox');if(!box||box._mktClickBound)return;
  box._mktClickBound=1;
  box.addEventListener('click',e=>{
    const btn=e.target&&e.target.closest&&e.target.closest('button[data-act]');
    if(!btn||!box.contains(btn))return;
    e.preventDefault();e.stopPropagation();
    const id=+btn.dataset.id, act=btn.dataset.act;
    if(act==='unstall')tx({t:'unstall',id});
    else if(act==='stall'){
      const msg={t:'stall',id};
      if(btn.dataset.where==='grill')msg.where='grill';
      tx(msg);
    }
  });
}
function paintFireScene(){
  const c=$('fireCanvas');if(!c)return;
  const ctx=c.getContext('2d'),W=c.width,H=c.height,t=performance.now();
  ctx.imageSmoothingEnabled=false;
  ctx.fillStyle='#1b1b1b';ctx.fillRect(0,0,W,H);
  ctx.fillStyle='#3e2723';ctx.fillRect(0,H*0.72,W,H*0.28);
  // logs
  ctx.fillStyle='#5d4037';ctx.fillRect(W/2-28,H*0.68,56,10);ctx.fillRect(W/2-22,H*0.64,18,12);ctx.fillRect(W/2+4,H*0.64,18,12);
  const flick=Math.floor(t/110)%3;
  ctx.fillStyle='#ef6c00';ctx.fillRect(W/2-14,H*0.48-flick,28,28);
  ctx.fillStyle='#ffca28';ctx.fillRect(W/2-8,H*0.40-flick*1.5,16,26);
  ctx.fillStyle='#fff59d';ctx.fillRect(W/2-3,H*0.32-flick*2,6,18);
  if(flick){ctx.fillStyle='#ff7043';ctx.fillRect(W/2-18,H*0.50,6,12);ctx.fillRect(W/2+12,H*0.46,6,14)}
  const cook=st.shop&&st.shop.cooking;
  const batch=cookingBatch(cook);
  const tossing=t<grillTossUntil;
  if(tossing||batch.length){
    if(tossing){
      const last=batch[batch.length-1]||{};
      const f=fById(last.fishId);
      const col=(f&&f.c)||'#90caf9';
      const p=1-Math.max(0,(grillTossUntil-t)/900);
      const fx=W*0.18+p*(W*0.32), fy=H*0.18+Math.sin(p*Math.PI)*(-40)+p*p*(H*0.28);
      ctx.save();ctx.translate(fx,fy);ctx.rotate(p*4);
      fishDraw(ctx,0,0,col,(f&&f.shape)||'fish',1.35,f&&f.n||'');
      ctx.restore();
    }
    const show=tossing?batch.slice(0,-1):batch;
    const started=cook?(cook.startedAt||((cook.readyAt||Date.now())-10000)):Date.now();
    const cookPct=cook?Math.min(1,Math.max(0,(Date.now()-started)/Math.max(1,(cook.readyAt||Date.now())-started))):0;
    const char=cookPct>0.55?Math.min(0.55,(cookPct-0.55)/0.45*0.55):0;
    show.forEach((b,i)=>{
      const f=fById(b.fishId);
      const col=(f&&f.c)||'#90caf9';
      const n=Math.max(1,show.length);
      const fx=W/2+((i-(n-1)/2)*22);
      const bob=Math.sin(t/180+i)*2;
      const fy=H*0.42+bob+4;
      fishDraw(ctx,fx,fy,col,(f&&f.shape)||'fish',n>3?0.95:1.15,f&&f.n||'');
      if(char>0.02){
        ctx.save();ctx.globalAlpha=char;ctx.fillStyle='#3e2723';
        ctx.beginPath();ctx.ellipse(fx,fy,12,7,0,0,Math.PI*2);ctx.fill();
        ctx.restore();
      }
    });
  }
  grillAnimTimer=requestAnimationFrame(paintFireScene);
}
function doDance(){
  if(dancing){tx({t:'dance'});dancing=0;if(witchOpen&&shopMode==='market'&&witchTab===0){const btn=$('witchbox')&&$('witchbox').querySelector('button[onclick*=doDance]');if(btn){btn.className='';btn.textContent='💃 춤이나 추자'}paintMarketScene()}return}
  tx({t:'dance'});if(pl[me])pl[me].em={e:'💃',t:Date.now()};dancing=1;
}
function brewUsed(id){return brewPick.filter(x=>x===id).length}
function brewCanAdd(id){return brewPick.length<BREW_MAX&&(st.inv[id]|0)>brewUsed(id)}
function stopBrewAnim(){if(brewAnimTimer){cancelAnimationFrame(brewAnimTimer);brewAnimTimer=null}}
function addBrew(id){
  if(!brewCanAdd(id)){toast(brewPick.length>=BREW_MAX?'항아리는 3칸까지예요':'더 넣을 마리가 없어요');return}
  brewPick.push(id);
  brewTossId=id;
  brewTossUntil=performance.now()+780;
  if(witchOpen&&shopMode==='witch'&&witchTab===0)renderShopUi();
  else paintBrewScene();
}
function rmBrew(i){if(i<0||i>=brewPick.length)return;brewPick.splice(i,1);if(witchOpen&&shopMode==='witch'&&witchTab===0)renderShopUi()}
function clearBrew(){brewPick=[];brewTossId=null;brewTossUntil=0;if(witchOpen&&shopMode==='witch'&&witchTab===0)renderShopUi()}
function doBrew(){
  if(!brewPick.length){toast('물고기를 넣어주세요');return}
  const ids=brewPick.map(String).filter(Boolean).slice(0,BREW_MAX);
  if(!ids.length){toast('물고기를 넣어주세요');return}
  brewStirUntil=performance.now()+900;
  paintBrewScene();
  tx({t:'brew',fishIds:ids,fishId:ids[0]});
}
function paintBrewScene(){
  const c=$('brewCanvas');if(!c)return;
  const ctx=c.getContext('2d'),W=c.width,H=c.height,t=performance.now();
  ctx.imageSmoothingEnabled=false;
  // 배경
  ctx.fillStyle='#1a1028';ctx.fillRect(0,0,W,H);
  ctx.fillStyle='#2e1a47';ctx.fillRect(0,H*0.52,W,H*0.48);
  // 항아리 몸통 (작은 캔버스에 맞춤)
  const cx=W/2, cy=H*0.58, s=H/110;
  const R=(n)=>Math.round(n*s);
  ctx.fillStyle='#4e342e';ctx.fillRect(cx-R(48),cy-R(6),R(96),R(38));
  ctx.fillStyle='#3e2723';ctx.fillRect(cx-R(42),cy+R(6),R(84),R(30));
  ctx.fillStyle='#5d4037';ctx.fillRect(cx-R(54),cy-R(14),R(108),R(12));
  ctx.fillStyle='#6d4c41';ctx.fillRect(cx-R(46),cy-R(18),R(92),R(7));
  // 액체
  const stir=t<brewStirUntil;
  const wave=Math.sin(t/140)*(stir?3:1.5)*s;
  ctx.fillStyle=stir?'#81c784':'#66bb6a';
  ctx.fillRect(cx-R(38),cy-R(4)+wave,R(76),R(22));
  ctx.fillStyle=stir?'#aed581':'#7cb342';
  ctx.fillRect(cx-R(30),cy+R(2)+wave*0.6,R(60),R(12));
  // 거품
  const bub=Math.floor(t/160)%5;
  ctx.fillStyle='#c8e6c9';
  for(let i=0;i<4;i++){
    const bx=cx-R(22)+i*R(14)+((bub+i)%3)*2, by=cy-R(8)-wave-((bub+i*2)%4)*2;
    ctx.fillRect(bx,by,R(3),R(3));
  }
  if(stir){
    ctx.save();ctx.globalAlpha=0.45;ctx.fillStyle='#fff59d';
    ctx.fillRect(cx-R(7),cy-R(22),R(14),R(8));ctx.fillRect(cx-R(18),cy-R(14),R(7),R(5));ctx.fillRect(cx+R(10),cy-R(16),R(7),R(5));
    ctx.restore();
  }
  const tossing=t<brewTossUntil&&brewTossId;
  // 항아리 안 물고기 (토스 중인 마지막 마리는 제외)
  const inPot=brewPick.filter((id,i)=>!(tossing&&i===brewPick.length-1&&id===brewTossId));
  inPot.forEach((id,i)=>{
    const f=fById(id);if(!f)return;
    const bob=Math.sin(t/160+i*1.3)*2*s;
    const px=cx-R(20)+i*R(20), py=cy+R(1)+bob+(i%2);
    fishDraw(ctx,px,py,f.c||'#90caf9',f.shape||'fish',0.85*s,f.n||'');
  });
  // 넣는 중 포물선
  if(tossing){
    const f=fById(brewTossId);
    const p=1-Math.max(0,(brewTossUntil-t)/780);
    const fx=W*0.12+p*(cx-W*0.12);
    const fy=H*0.1+Math.sin(p*Math.PI)*(-36*s)+p*p*(cy-H*0.1-4);
    ctx.save();ctx.translate(fx,fy);ctx.rotate(p*5.2);
    fishDraw(ctx,0,0,(f&&f.c)||'#90caf9',(f&&f.shape)||'fish',1.15*s,f&&f.n||'');
    ctx.restore();
    // 착수 스플래시
    if(p>0.82){
      ctx.fillStyle='#c8e6c9';
      ctx.fillRect(cx-R(5),cy-R(14),3,3);ctx.fillRect(cx+R(4),cy-R(18),3,3);ctx.fillRect(cx-R(10),cy-R(11),2,2);
    }
  }
  brewAnimTimer=requestAnimationFrame(paintBrewScene);
}
function openShopUi(){
  const b=$('witchbox');b.style.display='flex';
  renderShopUi();syncModalShade();
}
function stopMarketTimer(){if(marketTimer){clearInterval(marketTimer);marketTimer=null}}
function startMarketTimer(){
  stopMarketTimer();
  marketTimer=setInterval(()=>{
    if(!(witchOpen&&shopMode==='market'&&witchTab===0)){stopMarketTimer();return}
    // 목록 DOM은 유지하고 장면·초 표시만 갱신 (버튼 클릭 씹힘 방지)
    paintMarketScene();
    refreshStallCountdowns();
  },120);
}
function closeWitchUi(){witchOpen=0;shopScrollKeep={key:'',y:0};stopMarketTimer();stopFireTimer();stopGrillAnim();stopBrewAnim();const b=$('witchbox');if(b)b.style.display='none';syncModalShade()}
function shopSignName(){const n=(st.shop&&st.shop.name)||'내 가게';return String(n).slice(0,12)}
function renameShop(){
  const cur=shopSignName();
  const n=prompt('가게 이름 (최대 12자)',cur);
  if(n==null)return;
  const name=String(n).trim().slice(0,12);
  if(!name){toast('이름을 입력하세요',1);return}
  tx({t:'shopName',name});
}
function bindMktSign(){
  const c=$('mktCanvas');if(!c||c._signBound)return;
  c._signBound=1;c.style.cursor='default';
  c.addEventListener('click',e=>{
    const r=c.getBoundingClientRect(),sx=c.width/r.width,sy=c.height/r.height;
    const x=(e.clientX-r.left)*sx,y=(e.clientY-r.top)*sy;
    if(y>=12&&y<=42&&x>=18&&x<=c.width-18)renameShop();
  });
  c.addEventListener('mousemove',e=>{
    const r=c.getBoundingClientRect(),sx=c.width/r.width,sy=c.height/r.height;
    const x=(e.clientX-r.left)*sx,y=(e.clientY-r.top)*sy;
    c.style.cursor=(y>=12&&y<=42&&x>=18&&x<=c.width-18)?'pointer':'default';
  });
}
function paintMarketScene(){
  const c=$('mktCanvas');if(!c)return;
  const ctx=c.getContext('2d'),W=c.width,H=c.height,t=performance.now();
  ctx.imageSmoothingEnabled=false;
  // background
  ctx.fillStyle='#87ceeb';ctx.fillRect(0,0,W,H*0.42);
  ctx.fillStyle='#7cb342';ctx.fillRect(0,H*0.42,W,H);
  ctx.fillStyle='#8d6e47';ctx.fillRect(0,H*0.78,W,H*0.22);
  // stall awning + signboard
  ctx.fillStyle='#e53935';ctx.fillRect(18,14,W-36,22);
  ctx.fillStyle='#c62828';ctx.fillRect(18,14,W-36,4);
  ctx.fillStyle='#ffe082';ctx.fillRect(28,18,W-56,14);
  ctx.strokeStyle='#5d4037';ctx.lineWidth=2;ctx.strokeRect(28,18,W-56,14);
  const sn=shopSignName();
  ctx.font='bold 11px Pretendard,Apple SD Gothic Neo,Malgun Gothic,sans-serif';
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillStyle='#5d4037';ctx.fillText(sn,W/2,25);
  ctx.fillStyle='#6d4c41';ctx.fillRect(24,40,W-48,46);
  ctx.fillStyle='#a1887f';ctx.fillRect(24,82,W-48,6);
  ctx.fillStyle='#5d4037';ctx.fillRect(28,44,W-56,4);ctx.fillRect(28,62,W-56,4);
  // items on shelf
  const stall=(st.shop&&st.shop.stall)||[];
  const slots=5;
  for(let i=0;i<slots;i++){
    const sx=40+i*((W-80)/(slots-1)), sy=48;
    ctx.fillStyle='#efebe9';ctx.fillRect(sx-12,sy,24,24);
    ctx.strokeStyle='#5d4037';ctx.lineWidth=2;ctx.strokeRect(sx-12,sy,24,24);
    const it=stall[i];
    if(it){
      ctx.font='14px sans-serif';ctx.textAlign='center';
      ctx.fillText(it.kind==='soup'?'🥣':'🧪',sx,sy+16);
      ctx.font='bold 8px sans-serif';ctx.fillStyle=['#8d6e63','#546e7a','#2e7d32','#c62828'][it.q]||'#333';
      ctx.fillText((it.n||'').slice(0,5),sx,sy+36);
    }else{
      ctx.fillStyle='#0002';ctx.fillRect(sx-8,sy+6,16,10);
    }
  }
  // ambient passers always crossing the storefront
  const crowd=(st.shop&&st.shop.crowd)||[];
  const passerN=stall.length?4:3;
  for(let i=0;i<passerN;i++){
    const cycle=4200+i*700;
    const prog=((t+i*1600)%cycle)/cycle;
    const LTR=i%2===0;
    const x=LTR?-24+prog*(W+48):W+24-prog*(W+48);
    const y=H*0.84+(i%3)*5;
    const walk=Math.floor(t/130+i)%2;
    // don't draw right on top of active crowd near center
    const nearCrowd=crowd.some((c,ci)=>{
      const cx=crowdX(c,ci,W,t);return Math.abs(cx-x)<18&&(c.state==='think'||c.state==='buy');
    });
    if(nearCrowd)continue;
    drawAvatar(ctx,x,y,{look:{hair:(i*2)%6,outfit:(i+1)%5,hat:0},color:(i+2)%6,dir:LTR?3:2,bounce:walk,scale:1.05,eq:[],walk});
  }
  // dancing player in front of shelf
  if(dancing){
    const phase=Math.floor(t/140)%2, bounce=phase?2:-1, dir=phase?3:2;
    const lk=(pl[me]&&pl[me].look)||st.look||{hair:0,outfit:0,hat:0};
    drawAvatar(ctx,W/2,H*0.72+bounce,{look:lk,color:myColor(),dir,bounce:phase,scale:1.35,eq:(st.eq&&st.eq.on)||[],walk:phase});
    ctx.font='12px sans-serif';ctx.textAlign='center';ctx.fillStyle='#fff';ctx.strokeStyle='#000';ctx.lineWidth=3;
    ctx.strokeText('💃',W/2,H*0.72-22);ctx.fillText('💃',W/2,H*0.72-22);
  }
  // ambient cats always stroll past the front
  for(let i=0;i<2;i++){
    const cycle=5200+i*900;
    const prog=((t+i*2400)%cycle)/cycle;
    const LTR=i%2===0;
    const x=LTR?-20+prog*(W+40):W+20-prog*(W+40);
    const y=H*0.92+i*3;
    const walk=Math.floor(t/120+i)%2;
    drawCat(ctx,x,y,{color:['#ffb74d','#efebe9','#8d6e63'][i%3],dir:LTR?3:2,walk,scale:1});
  }
  // interested customers (server crowd): walk in → think → buy/leave
  crowd.forEach((cust,i)=>{
    const stt=cust.state||'look';
    const x=crowdX(cust,i,W,t);
    const y=H*0.88+(stt==='think'?Math.sin(t/170+i)*2.5:0);
    const walk=(stt==='think'||stt==='buy')?0:Math.floor(t/150+i)%2;
    const dir=stt==='leave'?3:stt==='buy'?0:(x<W/2-10?3:2);
    if(cust.cat) drawCat(ctx,x,y,{color:['#ffb74d','#efebe9','#a1887f','#ffcc80'][(cust.id||i)%4],dir,walk,scale:1.15});
    else drawAvatar(ctx,x,y,{look:{hair:(cust.id||i)%6,outfit:((cust.id||i)+2)%5,hat:0},color:(cust.id||i)%6,dir,bounce:walk,scale:1.15,eq:[],walk});
    const say=cust.say||'…';
    ctx.font='bold 10px sans-serif';ctx.textAlign='center';
    const tw=Math.min(90,ctx.measureText(say).width+10);
    const bx=x-tw/2, by=y-34;
    ctx.fillStyle='#fff';ctx.strokeStyle='#5d4037';ctx.lineWidth=2;
    ctx.beginPath();if(ctx.roundRect)ctx.roundRect(bx,by,tw,14,4);else ctx.rect(bx,by,tw,14);ctx.fill();ctx.stroke();
    ctx.fillStyle='#3b2f1e';ctx.fillText(say.slice(0,10),x,by+10);
    ctx.font='9px sans-serif';ctx.fillStyle='#1b1b1b';ctx.fillText((cust.cat?'🐱 ':'')+(cust.who||''),x,y+16);
  });
}
function drawCat(ctx,x,y,opt){
  const o=opt||{},sc=o.scale||1,walk=o.walk|0,dir=o.dir|0;
  const pat=o.pattern?catPatternOf(o.pattern):null;
  const col=o.color||(pat&&pat.color)||'#ffb74d', marks=(pat&&pat.marks)||o.marks||'none';
  const R=(xx,yy,w,h,c)=>{ctx.fillStyle=c||col;ctx.fillRect(Math.round(x+xx*sc),Math.round(y+yy*sc),Math.max(1,Math.ceil(w*sc)),Math.max(1,Math.ceil(h*sc)))};
  R(-5,5,10,3,'#0003');
  R(-4,2+(walk?1:0),3,3,col);R(1,2+(walk?0:1),3,3,col);
  R(-5,-1,10,6,col);
  R(-6,-6,9,6,col);
  R(-7,-9,3,4,col);R(-2,-9,3,4,col);
  R(-6,-8,2,2,'#ef9a9a');R(-1,-8,2,2,'#ef9a9a');
  R(-5,-4,2,2,'#fff');R(-2,-4,2,2,'#fff');
  R(-4,-4,1,2,'#333');R(-1,-4,1,2,'#333');
  R(-3,-1,2,1,'#e91e63');
  if(dir===2) R(-9,0,4,2,col); else R(5,0,4,2,col);
  // 무늬
  if(marks==='stripes'){R(-4,0,2,1,'#5d4037');R(0,1,2,1,'#5d4037');R(-3,-5,2,1,'#5d4037');R(1,-4,1,2,'#5d4037')}
  else if(marks==='spots'){R(-3,1,2,2,'#5d4037');R(1,-1,2,2,'#5d4037');R(-1,-5,2,1,'#5d4037')}
  else if(marks==='calico'){R(-4,0,3,2,'#ef5350');R(1,-2,3,2,'#5d4037');R(-2,-5,2,2,'#fff')}
  else if(marks==='siamese'){R(-7,-9,3,3,'#6d4c41');R(-2,-9,3,3,'#6d4c41');R(-4,2,3,3,'#6d4c41');R(1,2,3,3,'#6d4c41');R(-5,-1,2,2,'#8d6e63')}
  else if(marks==='galaxy'){R(-3,0,2,2,'#7e57c2');R(1,-5,2,1,'#ce93d8');R(-1,-2,1,1,'#fff');R(2,1,1,1,'#fff59d');R(-4,-4,1,1,'#81d4fa')}
  else if(marks==='sparkle'){R(-2,-5,2,2,'#fffde7');R(1,0,2,1,'#fff');R(-4,1,1,1,'#ffecb3');R(2,-3,1,1,'#fff')}
  else if(marks==='rainbow'){R(-4,0,2,1,'#ef5350');R(-2,0,2,1,'#ffb300');R(0,0,2,1,'#66bb6a');R(2,0,2,1,'#42a5f5');R(-1,-5,2,1,'#ab47bc')}
}
function crowdX(cust,i,W,t){
  const stt=cust.state||'look';
  const seed=((cust.id||i)*17)%97;
  if(stt==='leave'){
    const left=((cust.until||0)-Date.now());
    const p=1-Math.max(0,Math.min(1,left/1100));
    return W/2+20+i*12+p*(W/2+40);
  }
  if(stt==='buy') return W/2-30+i*18;
  if(stt==='think') return W/2-40+((seed%5)*16)+Math.sin(t/220+i)*4;
  // look: approach from left/right
  const fromLeft=seed%2===0;
  const left=((cust.until||0)-Date.now());
  const p=1-Math.max(0,Math.min(1,left/1600));
  return fromLeft?-10+p*(W/2-20+i*10):W+10-p*(W/2-20+i*10);
}
function renderShopUi(){
  const b=$('witchbox');if(!witchOpen&&b.style.display!=='flex')return;witchOpen=1;b.style.display='flex';
  const scrollKey=shopMode+':'+witchTab;
  const prevSc=b.querySelector('.modal-scroll')||b.querySelector('.modal-body');
  const keepY=(shopScrollKeep.key===scrollKey&&prevSc)?prevSc.scrollTop:0;
  const keepShopScroll=()=>{
    const s=b.querySelector('.modal-scroll')||b.querySelector('.modal-body');
    if(s)s.scrollTop=keepY;
    shopScrollKeep={key:scrollKey,y:keepY};
    if(keepY)requestAnimationFrame(()=>{const n=b.querySelector('.modal-scroll')||b.querySelector('.modal-body');if(n)n.scrollTop=keepY});
  };
  const shop=st.shop||{pot:[],stall:[],reviews:[],regulars:[],crowd:[],grillBag:[]};
  const fishList=FISH.filter(f=>st.inv[f.id]>0);
  const isMkt=shopMode==='market', isFire=shopMode==='fire';
  stopFireTimer();
  let head=`<div class="modal-head"><button class="modal-x" onclick="closeWitchUi()" aria-label="닫기">✕</button><h2>${isFire?'🔥 모닥불':isMkt?'🏪 시장':'🧙 K-마녀'}</h2>`;
  if(isMkt) head+=`<div class="tabs" style="margin:8px 0 0"><button class="${witchTab==0?'on':''}" onclick="witchTab=0;renderShopUi()">🏪 가게</button><button class="${witchTab==1?'on':''}" onclick="witchTab=1;renderShopUi()">💬 리뷰</button></div></div>`;
  else if(isFire) head+=`</div>`;
  else head+=`<div class="tabs" style="margin:8px 0 0"><button class="${witchTab==0?'on':''}" onclick="witchTab=0;renderShopUi()">🍲 항아리</button><button class="${witchTab==1?'on':''}" onclick="witchTab=1;renderShopUi()">🧺 보관</button></div></div>`;
  let body='<div class="modal-body">';
  if(isFire){
    stopMarketTimer();stopGrillAnim();
    const cook=shop.cooking;
    const now=Date.now();
    const started=cook?(cook.startedAt||((cook.readyAt||now)-10000)):0;
    const dur=cook?Math.max(1,(cook.readyAt||now)-started):10000;
    const pct=cook?Math.min(100,Math.max(0,((now-started)/dur)*100)):0;
    const left=cook?Math.max(0,Math.ceil(((cook.readyAt||0)-now)/1000)):0;
    const ready=cook&&left<=0;
    const maxPick=grillMaxPick();
    const used={};grillPick=grillPick.filter(id=>{used[id]=(used[id]|0)+1;return(st.inv[id]|0)>=used[id]});
    if(grillPick.length>maxPick)grillPick=grillPick.slice(0,maxPick);
    body+=`<div class="fire-stage"><canvas id="fireCanvas" width="360" height="150"></canvas></div>`;
    if(cook){
      body+=`<div class="box grill-cook${ready?' ready':''}" id="grillCookBox"><div class="ttl" id="grillTtl">${ready?'🔥 다 익었어요!':'🔥 굽는중~'}</div><div class="fishn">${esc(cookLabel(cook))}</div><div class="grill-bar"><i id="grillBar" style="width:${ready?100:pct.toFixed(1)}%"></i></div><div class="left" id="grillLeft">${ready?'꺼내주세요':left+'초'}</div>`;
      body+=ready?`<button type="button" data-grill-claim="1" style="width:100%;margin-top:10px" onclick="tx({t:'grillClaim'})">꺼내기</button>`:'';
      body+='</div>';
    }else{
      body+=`<div class="brew-pot" style="margin:8px 0 0">`+Array.from({length:maxPick},(_,i)=>{
        const id=grillPick[i],f=id&&fById(id);
        if(!f)return`<div class="brew-slot"></div>`;
        return`<div class="brew-slot on" onclick="rmGrill(${i})"><img src="${icon(f)}"><small style="color:${TC[f.t]}">${TN[f.t]}</small><small>${esc(f.n)}</small></div>`;
      }).join('')+`</div>`;
      body+=`<div class="row" style="gap:8px;margin:8px 0"><button style="flex:1;background:linear-gradient(#ffb74d,#ef6c00)" onclick="doGrillBatch()" ${grillPick.length?'':'disabled'}>🔥 굽기 (${grillPick.length}/${maxPick})</button><button onclick="clearGrillPick()" ${grillPick.length?'':'disabled'}>비우기</button></div>`;
    }
    body+=fishList.length?fishList.map(f=>{
      const leftN=(st.inv[f.id]|0)-grillUsed(f.id);
      const can=!cook&&grillCanAdd(f.id);
      return`<div class="fr"><img src="${icon(f)}"><span style="color:${TC[f.t]};font-size:12px">${TN[f.t]}</span> ${esc(f.n)} ×${leftN}<button onclick="addGrill('${f.id}')" ${can?'':'disabled'}>+넣기</button></div>`;
    }).join(''):'<p style="text-align:center"><i>물고기 없음</i></p>';
    const bag=shop.grillBag||[];
    if(bag.length) body+=bag.map(it=>{
      const burnt=it.q===0||it.burnt;
      return`<div class="fr"><span class="q${it.q}">${burnt?'🖤':'🐟'}</span> <b class="q${it.q}${burnt?' burnt':''}">${esc(it.n)}</b><small>${it.price}🪙</small><button style="background:#ef9a9a" onclick="tx({t:'discard',id:${it.id},where:'grill'})">폐기</button></div>`;
    }).join('');
  }else if(!isMkt&&witchTab==0){
    stopMarketTimer();stopGrillAnim();stopBrewAnim();
    const used={};brewPick=brewPick.filter(id=>{used[id]=(used[id]|0)+1;return(st.inv[id]|0)>=used[id]});
    let pin=`<div class="modal-pin"><div class="brew-stage"><canvas id="brewCanvas" width="360" height="84"></canvas></div>`;
    pin+=`<div class="brew-pot">`+[0,1,2].map(i=>{
      const id=brewPick[i],f=id&&fById(id);
      if(!f)return`<div class="brew-slot"></div>`;
      return`<div class="brew-slot on" onclick="rmBrew(${i})"><img src="${icon(f)}"><small style="color:${TC[f.t]}">${TN[f.t]}</small><small>${esc(f.n)}</small></div>`;
    }).join('')+`</div>`;
    pin+=`<div class="row" style="gap:8px;margin-top:8px"><button style="flex:1;background:linear-gradient(#a5d6a7,#66bb6a)" onclick="doBrew()" ${brewPick.length?'':'disabled'}>🍲 저어! (${brewPick.length}/3)</button><button onclick="clearBrew()" ${brewPick.length?'':'disabled'}>비우기</button></div></div>`;
    let scroll=`<div class="modal-scroll">`+(fishList.length?fishList.map(f=>{
      const left=(st.inv[f.id]|0)-brewUsed(f.id);
      const can=brewCanAdd(f.id);
      return`<div class="fr"><img src="${icon(f)}"><span style="color:${TC[f.t]};font-size:12px">${TN[f.t]}</span> ${esc(f.n)} ×${left}<small>${f.pr}🪙</small><button onclick="addBrew('${f.id}')" ${can?'':'disabled'}>+넣기</button></div>`;
    }).join(''):'<p style="text-align:center"><i>물고기 없음</i></p>')+`</div>`;
    b.innerHTML=head+pin+scroll;keepShopScroll();syncModalShade();
    requestAnimationFrame(()=>paintBrewScene());
    return;
  }else if(!isMkt){
    stopMarketTimer();
    body+=(shop.pot||[]).length?(shop.pot||[]).map(it=>`<div class="fr"><span class="q${it.q}">${it.kind==='soup'?'🥣':'🧪'}</span> <b class="q${it.q}">${esc(it.n)}</b><small>${it.price}🪙</small><button style="background:#ef9a9a" onclick="tx({t:'discard',id:${it.id},where:'pot'})">폐기</button></div>`).join(''):'<p style="text-align:center"><i>비어 있음</i></p>';
  }else if(witchTab==0){
    const stall=shop.stall||[];
    body+=`<div class="mkt-stage"><canvas id="mktCanvas" width="360" height="210"></canvas></div>`;
    body+=`<div class="row" style="gap:8px;margin-bottom:8px"><button class="${dancing?'dance-on':''}" style="flex:1" onclick="doDance()">💃 ${dancing?'춤 그만':'춤이나 추자'}</button></div>`;
    body+=`<div id="mktCd">${stall.map(stallRowHtml).join('')}</div>`;
    body+=`<div id="mktBag">${bagRowHtml()}</div>`;
  }else{
    stopMarketTimer();
    const revs=(shop.reviews||[]).filter(r=>r&&!r.cat&&!/🐱/.test(String(r.who||''))), regs=shop.regulars||[];
    const aff=st.catAff|0, lucky=!!(st.catFollow&&aff>=100);
    const avg=starAvg(revs);
    const pat=catPatternOf(st.catPattern||shop.catPattern);
    const soldN=shop.soldCount|0, soldC=shop.soldCoins|0;
    if(avg!=null){
      body+=`<div class="box rev-avg"><div style="font-size:12px;margin-bottom:4px">내 별점</div><div class="big">${avg.toFixed(1)}</div><div class="stars" style="font-size:16px">${starBar(avg)}</div><small>리뷰 ${revs.length} · 단골 ${regs.length} · 판매 ${soldN}회(${soldC}🪙)<br>🐱 ${aff}/100${st.catFollow?' · 동행':''}${pat?' · '+esc(pat.n):''}${lucky?(pat&&pat.rare?' · ✨대행운':' · 🍀'):''}</small></div>`;
    }else body+=`<div class="box rev-avg"><small>리뷰 없음 · 판매 ${soldN}회(${soldC}🪙) · 🐱 ${aff}/100${st.catFollow?' · 동행':''}${pat?' · '+esc(pat.n):''}${lucky?' · 🍀':''}</small></div>`;
    body+=revs.map(r=>{
      const isReg=regs.includes(r.who)||regs.includes(String(r.who||'').replace('🐱',''));
      const stars=Math.max(1,Math.min(5,r.stars|0));
      return`<div class="box rev"><img class="rev-pfp" src="${buyerAvatar(r.who)}" alt=""><div class="rev-body"><b>${esc(r.who)}</b>${isReg?'<span class="badge-reg">단골</span>':''} <span class="stars">${'★'.repeat(stars)}${'☆'.repeat(5-stars)}</span><div style="margin:4px 0">${esc(r.text)}</div><small>${esc(r.item||'')}</small> ${r.liked?'<small>❤️</small>':`<button onclick="tx({t:'likeReview',id:${r.id}})">좋아요</button>`}</div></div>`;
    }).join('');
  }
  body+='</div>';b.innerHTML=head+body;keepShopScroll();syncModalShade();
  if(isMkt&&witchTab===0){_mktListSig=marketListSig();startMarketTimer();requestAnimationFrame(()=>{paintMarketScene();bindMktSign();bindMarketListClicks()})}
  if(isFire){
    _fireUiSig=fireUiSig();
    requestAnimationFrame(()=>paintFireScene());
    if(shop.cooking){
      fireTimer=setInterval(()=>{
        if(!(witchOpen&&shopMode==='fire')){stopFireTimer();return}
        const c=(st.shop&&st.shop.cooking);
        if(!c){stopFireTimer();_fireUiSig='';if(!softRefreshFireUi())renderShopUi();return}
        syncGrillCookPanel();
        const left=Math.max(0,Math.ceil(((c.readyAt||0)-Date.now())/1000));
        if(left<=0)stopFireTimer();
      },100);
    }
  }
}
addEventListener('keydown',e=>{if(mode!='game')return;if(e.target==$('ct')){if(e.key=='Enter')sendChat();return}
 const k=e.key.toLowerCase();if(k=='enter'){$('ct').focus();e.preventDefault();return}
 if(k=='f'||k==' '){doFish();e.preventDefault();return}
 if(k=='i'){togBag();return}if(k=='c'){togDex();return}if(k=='m'){togMaps();return}
 if(k=='e'){if(nearForestShop){panel=1;bagTab=4;dexOpen=0;renderPanel();renderDex();syncModalShade()}else if(nearMapNpcId)talkMapNpc(nearMapNpcId);else if(isHub()&&nearFire)openFire();else if(isHub()&&nearWitch)talkWitch();else if(isHub()&&nearMarket)openMarket();else if(isHub()&&nearRoulette)talkRoulette();else if(isHub()&&nearAlley)talkAlley();else if(isHub()&&nearNpc)talkSehi();else if(isHub()&&near){panel=1;dexOpen=0;renderPanel();renderDex();syncModalShade()}return}
 if(k=='escape'){closeMenu();if(qtyOpen){closeQtyBox();return}if(tradeReqFrom){tx({t:'tradeReject',id:tradeReqFrom});hideTradeReq()}if(tradeOpen){tx({t:'tradeCancel'});closeTradeUi()}if(alleyOpen)closeAlleyUi(1);if(rouletteOpen)closeRouletteUi(1);if(mapGameOpen)closeMapGameUi(1);closeModals();return}
 if('1234'.includes(k))tx({t:'emote',e:+k-1});keys[k]=1;sendIn()});
addEventListener('keyup',e=>{delete keys[e.key.toLowerCase()];sendIn()});
$('minigame').addEventListener('pointerdown',e=>{e.preventDefault();reelAttempt()});
let last='';function sendIn(){
  if(modalOpen()){if(last!=='0,0'){last='0,0';tx({t:'in',dx:0,dy:0})}return}
  const k=n=>keys[n]||0,dx=(k('d')||k('arrowright'))-(k('a')||k('arrowleft')),dy=(k('s')||k('arrowdown'))-(k('w')||k('arrowup')),s=dx+','+dy;
  if(s!=last){last=s;tx({t:'in',dx,dy})}
}
if(matchMedia('(pointer:coarse)').matches||'ontouchstart' in window)document.body.classList.add('touch');
let viewLock=null;
function getViewSize(){
  const w=Math.max(1,innerWidth|0),h=Math.max(1,innerHeight|0);
  if(document.body.classList.contains('chatting')){
    const el=$('c');if(!viewLock)viewLock={w:Math.max(w,(el&&el.width)||w),h:Math.max(h,(el&&el.height)||h)};
    return{w:viewLock.w,h:viewLock.h};
  }
  viewLock=null;
  return{w,h};
}
function syncChatKb(){
  const wrap=$('chatwrap');if(!wrap)return;
  if(!(document.body.classList.contains('touch')&&document.body.classList.contains('chatting'))){
    wrap.style.bottom='';
    return;
  }
  const vv=window.visualViewport;
  if(!vv){wrap.style.bottom='';return}
  const gap=Math.max(0,Math.round((innerHeight-(vv.height+vv.offsetTop))));
  wrap.style.bottom=(10+gap)+'px';
  try{window.scrollTo(0,0)}catch(e){}
}
function sendChat(){const v=$('ct').value.trim();if(v)tx({t:'chat',text:v});$('ct').value='';$('ct').blur();document.body.classList.remove('chatting');viewLock=null;syncChatKb()}
function togChat(){const on=document.body.classList.toggle('chatting');if(on){getViewSize();try{$('ct').focus({preventScroll:true})}catch(e){$('ct').focus()}if(chatLog.length)showChatLog();syncChatKb()}else{$('ct').blur();viewLock=null;syncChatKb()}}
$('ct').addEventListener('focus',()=>{if(document.body.classList.contains('touch')){document.body.classList.add('chatting');getViewSize();syncChatKb()}if(chatLog.length)showChatLog();try{window.scrollTo(0,0)}catch(e){}});
$('ct').addEventListener('blur',()=>{setTimeout(()=>{if(document.activeElement===$('ct'))return;if(document.body.classList.contains('touch')){document.body.classList.remove('chatting');viewLock=null;syncChatKb()}},80)});
if(window.visualViewport){visualViewport.addEventListener('resize',syncChatKb);visualViewport.addEventListener('scroll',syncChatKb)}
addEventListener('resize',()=>{if(!document.body.classList.contains('chatting'))viewLock=null;syncChatKb()})
function openShop(){if(near){panel=1;dexOpen=0;renderPanel();renderDex();syncModalShade();return}if(nearForestShop){panel=1;bagTab=4;dexOpen=0;renderPanel();renderDex();syncModalShade()}}
const ROD_STAGE=[
 null,
 {cost:100,sell:0},{cost:150,sell:1120},{cost:225,sell:1800},{cost:338,sell:2570},{cost:506,sell:3475},
 {cost:759,sell:4583},{cost:1139,sell:5994},{cost:1709,sell:7860},{cost:2563,sell:10411},{cost:3844,sell:13987},
 {cost:5767,sell:19100},{cost:8650,sell:26520},{cost:12975,sell:37399},{cost:19462,sell:53469},{cost:29193,sell:77323},
 {cost:43789,sell:112854},{cost:65684,sell:165902},{cost:98526,sell:245222},{cost:147789,sell:363956},{cost:221684,sell:541792}
];
function rodEnhanceInfo(rod){
  const cur=rod|0,nx=RODS[cur+1],st=ROD_STAGE[cur];
  if(!nx||!st||cur>=ROD_STAGE.length-1)return null;
  const fail=Math.min(0.78,0.05+Math.max(0,cur-1)*0.035+(cur>=12?(cur-11)*0.02:0));
  return{cost:st.cost|0,fail,ok:Math.max(0.08,1-fail),next:cur+1,name:nx.n};
}
function rodSellValue(rod){
  const st=ROD_STAGE[rod|0];
  return st&&(st.sell|0)>0?(st.sell|0):0;
}
function netEnhanceInfo(net){
  const cur=net|0,nx=NETS[cur+1],st=ROD_STAGE[cur];
  if(!nx||!st||cur>=ROD_STAGE.length-1)return null;
  const fail=Math.min(0.78,0.05+Math.max(0,cur-1)*0.035+(cur>=12?(cur-11)*0.02:0));
  return{cost:st.cost|0,fail,ok:Math.max(0.08,1-fail),next:cur+1,name:nx.n};
}
function netSellValue(net){
  const st=ROD_STAGE[net|0];
  return st&&(st.sell|0)>0?(st.sell|0):0;
}
function netIcon(idx){
  const i=Math.max(0,idx|0),key='net:'+i+':v1';if(icons[key])return icons[key];
  const c=document.createElement('canvas');c.width=48;c.height=48;const g=c.getContext('2d');g.imageSmoothingEnabled=false;
  const cols=['#9e9e9e','#8d6e47','#a5d66a','#7cb342','#558b2f','#90a4ae','#cfd8dc','#ffd54f','#ffca28','#4fc3f7','#ce93d8','#ff7043','#7e57c2','#26c6da','#ec407a','#ffd600'];
  const shaft=cols[Math.min(i,cols.length-1)];
  g.fillStyle='#0002';g.fillRect(10,38,28,4);
  g.fillStyle=shaft;
  for(let k=0;k<16;k++)g.fillRect(10+k,34-k*1.4,3,3);
  g.strokeStyle='#c5e1a5';g.lineWidth=2;g.beginPath();g.ellipse(34,12,10,7,0.3,0,Math.PI*2);g.stroke();
  g.strokeStyle='#aed581';g.lineWidth=1;
  g.beginPath();g.moveTo(28,10);g.lineTo(40,14);g.moveTo(30,16);g.lineTo(38,8);g.stroke();
  if(i>=5){g.fillStyle='#fff8';g.fillRect(16,24,2,2)}
  if(i>=9){g.fillStyle='#81d4fa';g.fillRect(32,8,2,2)}
  if(i>=12){g.fillStyle='#ff1744';g.fillRect(20,18,2,2)}
  icons[key]=c.toDataURL();return icons[key];
}
function rodIcon(idx){
  const i=Math.max(0,idx|0),key='rod:'+i+':v2';if(icons[key])return icons[key];
  const c=document.createElement('canvas');c.width=48;c.height=48;const g=c.getContext('2d');g.imageSmoothingEnabled=false;
  const cols=['#9e9e9e','#8d6e47','#a5d66a','#7cb342','#6d4c41','#90a4ae','#cfd8dc','#ffd54f','#ffca28','#4fc3f7','#ce93d8','#ff7043','#7e57c2','#26c6da','#ec407a','#ffd600'];
  const tips=['#bdbdbd','#efebe9','#dcedc8','#c5e1a5','#a1887f','#eceff1','#fff','#fff59d','#ffe082','#e1f5fe','#f3e5f5','#ffccbc','#d1c4e9','#b2ebf2','#f8bbd0','#fff59d'];
  const shaft=cols[Math.min(i,cols.length-1)],tip=tips[Math.min(i,tips.length-1)];
  g.fillStyle='#0002';g.fillRect(10,38,28,4);
  g.fillStyle=shaft;
  for(let k=0;k<18;k++)g.fillRect(8+k,36-k*1.5,3,3);
  g.fillStyle=tip;g.fillRect(34,8,6,6);g.fillRect(36,6,4,3);
  if(i>=5){g.fillStyle='#fff8';g.fillRect(16,24,2,2);g.fillRect(24,16,2,2)}
  if(i>=7){g.fillStyle='#fff';g.fillRect(32,10,2,2);g.fillRect(38,12,2,2)}
  if(i>=9){g.fillStyle='#81d4fa';g.fillRect(34,8,2,2);g.fillStyle='#fff';g.fillRect(37,7,2,2)}
  if(i>=10){g.fillStyle='#e040fb';g.fillRect(12,30,3,3);g.fillStyle='#ffd54f';g.fillRect(20,20,3,3)}
  if(i>=12){g.fillStyle='#ff1744';g.fillRect(14,18,2,2);g.fillRect(28,12,2,2)}
  if(i>=14){g.fillStyle='#ffff00';g.fillRect(18,14,3,3);g.fillRect(30,22,2,2)}
  g.strokeStyle='#5d4037';g.lineWidth=1;g.beginPath();g.moveTo(36,11);g.lineTo(42,20);g.stroke();
  g.fillStyle='#ef5350';g.fillRect(41,19,4,4);
  return icons[key]=c.toDataURL();
}
function worldScale(){
  // 소수 배율(1.5)은 모바일에서 픽셀이 깨져 보임 → 정수만
  const v=getViewSize(),m=Math.min(v.w,v.h);
  if(m>=980)return 3;
  return 2;
}
function screenToWorld(clientX,clientY){
  const S=worldScale(),v=getViewSize(),r=cv.getBoundingClientRect(),sx=(clientX-r.left)*(cv.width/r.width),sy=(clientY-r.top)*(cv.height/r.height);
  const ox=Math.round(v.w/2-cam.x*S),oy=Math.round(v.h/2-cam.y*S);
  return{x:(sx-ox)/S,y:(sy-oy)/S};
}
function uiBlocking(){return !!(panel||dexOpen||witchOpen||tradeOpen||profOpen||alleyOpen||rouletteOpen||mapGameOpen||($('npcbox').style.display&&$('npcbox').style.display!=='none')||($('discover').style.display&&$('discover').style.display!=='none')||($('witchbox').style.display==='flex')||($('tradebox')&&$('tradebox').style.display==='flex')||document.body.classList.contains('chatting')||(mini&&mini.active))}
function tryWorldTap(clientX,clientY){
  if(mode!='game'||!pl[me]||uiBlocking())return false;
  const w=screenToWorld(clientX,clientY),m=pl[me];
  let best=null,bd=22;
  Object.values(pl).forEach(p=>{
    if(p.id===me)return;
    const d=Math.hypot(w.x-p.x,w.y-(p.y-6));
    if(d<bd){bd=d;best=p}
  });
  if(best){tx({t:'profile',id:best.id});return true}
  if(mapId==='forest'){
    const fsx=15*T,fsy=11.5*T;
    if(w.x>=fsx-6&&w.x<=fsx+46&&w.y>=fsy-10&&w.y<=fsy+52){
      if(Math.hypot(m.x-forestShop.x,m.y-forestShop.y)<56){openShop();return true}
      toast('채집 상점에 더 가까이 가보세요',1);return true;
    }
  }
  for(const npc of mapNpcs){
    if(Math.hypot(w.x-npc.x,w.y-(npc.y-4))<30){
      if(Math.hypot(m.x-npc.x,m.y-npc.y)<56){talkMapNpc(npc.id);return true}
      toast(npc.n+'에게 더 가까이 가보세요',1);return true;
    }
  }
  if(isHub()){
    if(Math.hypot(w.x-sehi.x,w.y-(sehi.y-4))<26){
      if(Math.hypot(m.x-sehi.x,m.y-sehi.y)<56){talkSehi();return true}
      toast('세히에게 더 가까이 가보세요',1);return true;
    }
    if(Math.hypot(w.x-witch.x,w.y-(witch.y-4))<28){
      if(Math.hypot(m.x-witch.x,m.y-witch.y)<56){talkWitch();return true}
      toast('K-마녀에게 더 가까이 가보세요',1);return true;
    }
    if(Math.hypot(w.x-alley.x,w.y-(alley.y-4))<28){
      if(Math.hypot(m.x-alley.x,m.y-alley.y)<56){talkAlley();return true}
      toast('갱스터 냥에게 더 가까이 가보세요',1);return true;
    }
    if(Math.hypot(w.x-roulette.x,w.y-(roulette.y-4))<30){
      if(Math.hypot(m.x-roulette.x,m.y-roulette.y)<56){talkRoulette();return true}
      toast('돌림판에 더 가까이 가보세요',1);return true;
    }
    if(Math.hypot(w.x-fire.x,w.y-(fire.y-6))<36){
      if(Math.hypot(m.x-fire.x,m.y-fire.y)<64){openFire();return true}
      toast('모닥불에 더 가까이 가보세요',1);return true;
    }
    if(Math.hypot(w.x-market.x,w.y-(market.y-2))<30){
      if(Math.hypot(m.x-market.x,m.y-market.y)<56){openMarket();return true}
      toast('시장에 더 가까이 가보세요',1);return true;
    }
    const sx0=19*T,sy0=10*T;
    if(w.x>=sx0-6&&w.x<=sx0+54&&w.y>=sy0-10&&w.y<=sy0+56){
      if(Math.hypot(m.x-20.5*T,m.y-13*T)<56){openShop();return true}
      toast('상점에 더 가까이 가보세요',1);return true;
    }
  }
  return false;
}
let tapInfo=null;
const pad=$('pad'),AK=['arrowleft','arrowright','arrowup','arrowdown'];
function padDir(e){const r=pad.getBoundingClientRect(),x=(e.clientX-r.left-r.width/2)/(r.width/2),y=(e.clientY-r.top-r.height/2)/(r.height/2),th=.3,set=(k,v)=>{if(v)keys[k]=1;else delete keys[k]};
 set('arrowleft',x<-th);set('arrowright',x>th);set('arrowup',y<-th);set('arrowdown',y>th);sendIn()}
pad.addEventListener('pointerdown',e=>{pad.setPointerCapture(e.pointerId);padDir(e);e.preventDefault()});
pad.addEventListener('pointermove',e=>{if(pad.hasPointerCapture(e.pointerId))padDir(e)});
const padOff=()=>{AK.forEach(k=>delete keys[k]);sendIn()};pad.addEventListener('pointerup',padOff);pad.addEventListener('pointercancel',padOff);
const cv=$('c'),g=cv.getContext('2d',{alpha:false});
if(g){g.imageSmoothingEnabled=false;g.webkitImageSmoothingEnabled=false;g.mozImageSmoothingEnabled=false}
cv.addEventListener('pointerdown',e=>{if(e.target!==cv||e.button>0)return;tapInfo={x:e.clientX,y:e.clientY,t:Date.now(),id:e.pointerId}});
cv.addEventListener('pointerup',e=>{if(!tapInfo||tapInfo.id!==e.pointerId)return;const dx=e.clientX-tapInfo.x,dy=e.clientY-tapInfo.y,dt=Date.now()-tapInfo.t;tapInfo=null;if(dt<450&&dx*dx+dy*dy<420)tryWorldTap(e.clientX,e.clientY)});
cv.addEventListener('pointercancel',()=>{tapInfo=null});
function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h)}
const hs=(x,y)=>((x*73856093)^(y*19349663))>>>0;
function tile(c,x,y,t){const X=x*T,Y=y*T,h=hs(x,y);
 const g1=mapId==='ice'?'#cfe8f5':mapId==='volcano'?'#6d5a4a':mapId==='forest'?'#5d9b4a':'#8fd36a';
 const g2=mapId==='ice'?'#b8d9ea':mapId==='volcano'?'#5a4a3a':mapId==='forest'?'#4e8a3d':'#86cc62';
 rect(X,Y,T,T,(x+y)%2?g1:g2);rect(X,Y+T-2,T,2,'#0001');
 if(c=='~'||c=='h'){rect(X,Y,T,T,c=='h'?'#ff8a65':'#6ec6e8');rect(X+(t/500+h)%9|0,Y+4+h%6,4,1,'#c5efff');rect(X,Y,T,2,'#ffffff33')}
 else if(c=='r'){rect(X,Y,T,T,'#4f9de0');rect(X+h%12,Y+(t/70+h)%13|0,1,3,'#cfe8ff');rect(X,Y,T,2,'#ffffff22')}
 else if(c=='s'){rect(X,Y,T,T,'#2f6fd1');rect(X+(t/90+y*4)%12|0,Y+(y*5+x*3)%12,4,1,'#bfe3ff')}
 else if(c=='S'||c=='R'){rect(X,Y,T,T,c=='R'?'#8d6e63':'#f2dfa5');rect(X,Y+T-2,T,2,'#0002')}
 else if(c=='='){rect(X,Y,T,T,'#b5835a');for(let i=0;i<4;i++)rect(X,Y+i*4,T,1,'#8d6238');rect(X,Y,1,T,'#6d4c2a');rect(X+15,Y,1,T,'#6d4c2a')}
 else if(c=='f'){rect(X+4,Y+5,2,2,'#fff');rect(X+10,Y+10,2,2,'#ff8fb1');rect(X+5,Y+11,1,1,'#ffe066')}
 else if(c=='L'){rect(X+5,Y+6,6,8,'#ff7043');rect(X+7,Y+3,2,4,'#ffca28')}
 else if(c=='T'||c=='I'){rect(X+6,Y+9,4,7,'#7b5230');rect(X+7,Y+10,2,5,'#5d4037');rect(X+1,Y+1,14,10,c=='I'?'#e3f2fd':'#2e8b4a');rect(X+3,Y-1,10,4,c=='I'?'#bbdefb':'#3aa35a');rect(X+4,Y+3,3,2,'#ffffff44')}
}
function shop(){const X=19*T,Y=10*T;rect(X,Y+10,48,38,'#f6e3b4');rect(X,Y+46,48,2,'#d7b97a');rect(X+2,Y+12,44,4,'#fff6');
 for(let i=0;i<6;i++){rect(X+i*8,Y,8,12,i%2?'#ff7a7a':'#fff');rect(X+i*8+1,Y+12,6,2,i%2?'#ff7a7a':'#fff')}
 rect(X-1,Y-2,50,3,'#c94b4b');rect(X+17,Y+27,14,21,'#8d5a2b');rect(X+28,Y+38,2,2,'#ffd54f');
 rect(X+3,Y+22,10,10,'#9fd8ff');rect(X+35,Y+22,10,10,'#9fd8ff');rect(X+13,Y+15,22,9,'#7b5230');rect(X+15,Y+17,18,5,'#6d4c2a')}
function drawForestShop(){
 const X=15*T,Y=11.5*T;
 rect(X,Y+10,40,34,'#d7ecc0');rect(X,Y+42,40,2,'#8fbc6a');rect(X+2,Y+12,36,3,'#fff8');
 for(let i=0;i<5;i++){rect(X+i*8,Y,8,12,i%2?'#7cb342':'#c5e1a5');rect(X+i*8+1,Y+12,6,2,i%2?'#558b2f':'#aed581')}
 rect(X-1,Y-2,42,3,'#558b2f');rect(X+14,Y+24,12,18,'#6d4c41');rect(X+22,Y+34,2,2,'#ffd54f');
 rect(X+3,Y+20,8,8,'#b3e5fc');rect(X+29,Y+20,8,8,'#b3e5fc');
 rect(X+10,Y+14,20,7,'#5d4037');rect(X+12,Y+15,16,4,'#8d6e63');
 g.strokeStyle='#c5e1a5';g.lineWidth=1.5;g.beginPath();g.ellipse(X+34,Y+8,7,5,0.2,0,Math.PI*2);g.stroke();
}
function drawSehi(t){const x=sehi.x,y=sehi.y,b=Math.floor(t/400)%2;
 rect(x-6,y+7,12,3,'#0003');rect(x-4,y+5+b,3,2,'#4e342e');rect(x+1,y+5+b,3,2,'#4e342e');
 rect(x-5,y-2+b,10,8,'#c2185b');rect(x-4,y-1+b,8,6,'#f48fb1');rect(x-3,y+0+b,6,2,'#f8bbd0');
 rect(x-7,y-1+b,2,5,'#ffccb3');rect(x+5,y-1+b,2,5,'#ffccb3');
 rect(x-5,y-11+b,10,9,'#e0a888');rect(x-4,y-10+b,8,7,'#ffccb3');rect(x-3,y-9+b,6,2,'#ffe0cc');
 rect(x-6,y-12+b,12,5,'#ad1457');rect(x-5,y-13+b,10,2,'#c2185b');rect(x-6,y-9+b,2,5,'#ad1457');rect(x+4,y-9+b,2,5,'#ad1457');
 rect(x-3,y-8+b,2,2,'#fff');rect(x+1,y-8+b,2,2,'#fff');rect(x-3,y-8+b,1,2,'#3e2723');rect(x+1,y-8+b,1,2,'#3e2723');
 rect(x-3,y-5+b,2,1,'#ff8a80');rect(x+1,y-5+b,2,1,'#ff8a80');rect(x-1,y-4+b,2,1,'#e91e63');rect(x-2,y-12+b,4,1,'#f8bbd0')}
function drawWitch(t){const x=witch.x,y=witch.y,b=Math.floor(t/350)%2,stir=Math.sin(t/180)*2;
 // cauldron
 rect(x+10,y+2,14,10,'#37474f');rect(x+12,y+4,10,6,'#263238');rect(x+13,y+5+((t/200|0)%2),8,3,'#66bb6a');
 rect(x+16+stir,y-2,2,8,'#8d6e47');rect(x+15+stir,y-4,4,2,'#5d4037');
 // witch body
 rect(x-6,y+7,12,3,'#0003');rect(x-4,y+5+b,3,2,'#212121');rect(x+1,y+5+b,3,2,'#212121');
 rect(x-5,y-2+b,10,8,'#4a148c');rect(x-4,y-1+b,8,6,'#7b1fa2');rect(x-3,y+1+b,6,2,'#ce93d8');
 rect(x-7,y-1+b,2,5,'#ffccb3');rect(x+5,y-1+b,2,5,'#ffccb3');
 rect(x-5,y-11+b,10,9,'#e0a888');rect(x-4,y-10+b,8,7,'#ffccb3');
 rect(x-7,y-14+b,14,5,'#212121');rect(x-3,y-17+b,6,4,'#212121');rect(x-1,y-19+b,2,3,'#7b1fa2');
 rect(x-6,y-9+b,12,3,'#311b92');rect(x-5,y-8+b,10,2,'#4527a0');
 rect(x-3,y-8+b,2,2,'#fff');rect(x+1,y-8+b,2,2,'#fff');rect(x-3,y-8+b,1,2,'#6a1b9a');rect(x+1,y-8+b,1,2,'#6a1b9a');
 rect(x-1,y-4+b,2,1,'#e91e63');rect(x-4,y-6+b,2,1,'#ce93d8');rect(x+2,y-6+b,2,1,'#ce93d8')}
function drawMarket(){const x=market.x-16,y=market.y-6;
 rect(x,y+8,32,14,'#efebe9');rect(x,y+20,32,2,'#a1887f');rect(x-2,y,36,10,'#ef5350');rect(x,y+2,32,6,'#ffe082');
 rect(x+4,y+10,8,6,'#fff3e0');rect(x+14,y+10,8,6,'#e8f5e9');rect(x+24,y+10,6,6,'#e3f2fd');
 rect(x+6,y-2,20,4,'#b71c1c')}
function drawFire(t){
  const x=fire.x,y=fire.y,flick=Math.floor(t/120)%3;
  rect(x-8,y+4,16,4,'#5d4037');rect(x-6,y+2,4,4,'#6d4c41');rect(x+2,y+2,4,4,'#6d4c41');
  rect(x-4,y-2-flick,8,6,'#ef6c00');rect(x-2,y-6-flick,4,6,'#ffca28');rect(x-1,y-9-flick,2,4,'#fff59d');
  if(flick){rect(x-5,y-4,2,3,'#ff7043');rect(x+3,y-5,2,3,'#ff7043')}
}
function drawAlley(t){
  const x=alley.x,y=alley.y,walk=Math.floor(t/280)%2;
  const col=(ALLEY_CAT_LOOK&&ALLEY_CAT_LOOK.color)||'#37474f';
  // 뒷골목 분위기: 울타리 + 똑같은 갱냥 3마리
  rect(x-18,y-2,8,12,'#4e342e');rect(x+10,y-2,8,12,'#4e342e');
  rect(x-16,y-8,6,6,'#3e2723');rect(x+12,y-8,6,6,'#3e2723');
  rect(x-14,y+6,28,3,'#0004');
  drawCat(g,x-10,y,{color:col,dir:3,walk,scale:1});
  drawCat(g,x,y+1,{color:col,dir:0,walk:1-walk,scale:1});
  drawCat(g,x+11,y,{color:col,dir:2,walk,scale:1});
}
function drawMapNpcs(t){
  (mapNpcs||[]).forEach(npc=>{
    const x=Math.round(npc.x),y=Math.round(npc.y);
    if(npc.kind==='fabre'){
      const bob=Math.floor(t/400)%2;
      drawAvatar(g,x,y,{
        look:{hair:3,outfit:19,hat:5},
        color:2,dir:0,bounce:bob,scale:1,eq:[],walk:0
      });
    }else if(npc.kind==='fairy'){
      rect(x-4,y-10,8,10,'#e8f5e9');rect(x-6,y-14,4,4,'#c5e1a5');rect(x+2,y-14,4,4,'#c5e1a5');
      rect(x-2,y-8,2,2,'#33691e');rect(x+1,y-8,2,2,'#33691e');
      const gl=0.5+0.5*Math.sin(t/200);rect(x-1,y-18,2,2,gl>0.5?'#f0fff0':'#aed581');
    }else if(npc.kind==='forge'){
      rect(x-5,y-12,10,12,'#5d4037');rect(x-4,y-10,8,8,'#ef6c00');
      rect(x-2,y-16,3,5,'#b0bec5');rect(x+1,y-14,5,2,'#90a4ae');
      rect(x-1,y-6,2,2,'#3e2723');rect(x+2,y-6,2,2,'#3e2723');
    }else{
      rect(x-5,y-8,10,8,'#eceff1');rect(x-4,y-14,8,8,'#fafafa');
      rect(x-6,y-10,3,5,'#cfd8dc');rect(x+3,y-10,3,5,'#cfd8dc');
      rect(x-2,y-12,2,2,'#212121');rect(x+1,y-12,2,2,'#212121');
      rect(x-1,y-9,3,2,'#ff9800');
    }
    rect(x-6,y+2,12,2,'#0003');
  });
}
function drawRouletteNpc(t){
  const x=Math.round(roulette.x),y=Math.round(roulette.y),rot=(((t/80)|0)%8)*(Math.PI/4);
  rect(x-9,y+3,18,4,'#3e2723');rect(x-7,y+2,14,2,'#5d4037');
  for(let py=-10;py<=10;py++){
    for(let px=-10;px<=10;px++){
      const d=Math.hypot(px+.5,py+.5);
      if(d>10.2)continue;
      let col;
      if(d>9)col='#3e2723';
      else if(d>7.8)col='#ffc107';
      else if(d<2.2)col='#fff8e1';
      else{
        let a=Math.atan2(py+.5,px+.5)+Math.PI/2-rot;
        a=((a%(Math.PI*2))+Math.PI*2)%(Math.PI*2);
        col=((Math.floor(a/(Math.PI/4))%8)%2===0)?'#e53935':'#1e88e5';
      }
      rect(x+px,y-2+py,1,1,col);
    }
  }
  rect(x-1,y-15,2,3,'#ffc107');rect(x-2,y-12,4,2,'#ffc107');
}
function item(it,t){
 const x=it.x,y=it.y;
 if(it.k==='bug'){
  const bob=Math.sin(t/140+it.id)*1.2;
  const nearMe=pl[me]&&Math.hypot(x-pl[me].x,y-pl[me].y)<48;
  // 맵 위 곤충은 전부 비슷한 실루엣
  rect(x-3,y-1+bob,6,4,'#8bc34a');
  rect(x-2,y-2+bob,4,2,'#aed581');
  rect(x-4,y+bob,2,2,'#fff8');rect(x+2,y+bob,2,2,'#fff8');
  rect(x-2,y+3+bob,2,1,'#689f38');rect(x+1,y+3+bob,2,1,'#689f38');
  if(nearMe){g.strokeStyle='#fff';g.beginPath();g.arc(x,y+bob,6+(t/90)%3,0,6.3);g.stroke()}
  return;
 }
 if(it.k=='stick'){rect(x-4,y+2,2,1,'#8d6e47');rect(x-2,y+1,2,1,'#a1805a');rect(x,y,2,1,'#8d6e47')}
 else{rect(x-2,y,4,3,'#c68642');rect(x-2,y-1,4,2,'#6d4c2a')}
 if((t/300+it.id)%4<1){rect(x+3,y-4,1,3,'#fff59d')}
}
function dkOutfit(c){if(!c||c[0]!=='#')return '#333';const n=parseInt(c.slice(1),16),r=Math.max(0,(n>>16)-40),gg=Math.max(0,((n>>8)&255)-40),bb=Math.max(0,(n&255)-40);return '#'+((r<<16)|(gg<<8)|bb).toString(16).padStart(6,'0')}
function hairColor(hi){const it=LOOK.hair&&LOOK.hair[hi];return(it&&it.c)||HAIR_C[hi%HAIR_C.length]||'#5d4037'}
function outfitColor(oi,base){const it=LOOK.outfit&&LOOK.outfit[oi];if(it&&it.c)return it.c;if(OUT_C[oi])return OUT_C[oi];return base}
function hatColor(hti){const it=LOOK.hat&&LOOK.hat[hti];return(it&&it.c)||'#8d6e47'}
function previewLook(){const lk=st.look||{hair:0,outfit:0,hat:0};const o={hair:lk.hair|0,outfit:lk.outfit|0,hat:lk.hat|0};if(lookHover&&lookHover.kind)o[lookHover.kind]=lookHover.idx|0;return o}
function pickLook(kind,idx,has){
 lookHover={kind,idx};paintLookPrev();
 // 클릭은 미리보기(입어보기)만. 미보유 구매는 구매 버튼으로만.
 if(has){tx({t:'setlook',kind,idx});return}
 const it=(LOOK[kind]||[])[idx];
 if(it&&it.cat)return toast('고양이가 주는 아이템이에요',1);
 if(it&&it.fish)return toast('낚시로만 구할 수 있어요',1);
 if(it&&it.brew)return toast('항아리에서만 나와요',1);
 if(near&&it&&it.price)toast('미리보기 중 · 구매 버튼을 눌러 사세요');
 else toast('상점에서 구매할 수 있어요',1);
}
function myColor(){return(pl[me]&&pl[me].color!=null)?pl[me].color:sel}
function ltCol(c,s){if(!c||c[0]!=='#')return'#eee';const n=parseInt(c.slice(1),16),r=Math.min(255,(n>>16)+s),gg=Math.min(255,((n>>8)&255)+s),bb=Math.min(255,(n&255)+s);return'#'+((r<<16)|(gg<<8)|bb).toString(16).padStart(6,'0')}
function paintLookPrev(){const c=$('lookPrev');if(!c)return;const ctx=c.getContext('2d');ctx.clearRect(0,0,c.width,c.height);ctx.imageSmoothingEnabled=false;const S=worldScale();c.style.width=(20*S)+'px';c.style.height=(28*S)+'px';drawAvatar(ctx,10,19,{look:previewLook(),color:myColor(),dir:0,bounce:0,scale:1,eq:(st.eq&&st.eq.on)||[],walk:0})}
function lookThumb(kind,idx){const key=kind+':'+idx+':'+myColor()+':v10';if(lookThumbs[key])return lookThumbs[key];const c=document.createElement('canvas');c.width=40;c.height=48;const ctx=c.getContext('2d');const lk={hair:(st.look&&st.look.hair)|0,outfit:(st.look&&st.look.outfit)|0,hat:(st.look&&st.look.hat)|0};lk[kind]=idx;ctx.imageSmoothingEnabled=false;drawAvatar(ctx,20,32,{look:lk,color:myColor(),dir:0,bounce:0,scale:1.15,eq:[],walk:0});return lookThumbs[key]=c.toDataURL()}
function buyerFace(who){const s=String(who||'손님');let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return{hair:(h>>>0)%6,outfit:(h>>>3)%5,hat:0,color:(h>>>8)%6}}
function buyerAvatar(who){const key='buy:'+who;if(lookThumbs[key])return lookThumbs[key];const f=buyerFace(who),c=document.createElement('canvas');c.width=40;c.height=48;const ctx=c.getContext('2d');ctx.imageSmoothingEnabled=false;drawAvatar(ctx,20,32,{look:{hair:f.hair,outfit:f.outfit,hat:0},color:f.color,dir:0,bounce:0,scale:1.15,eq:[],walk:0});return lookThumbs[key]=c.toDataURL()}
function starAvg(reviews){if(!reviews||!reviews.length)return null;const sum=reviews.reduce((s,r)=>s+(r.stars|0),0);return sum/reviews.length}
function starBar(n){const full=Math.max(0,Math.min(5,Math.round(n)));return'★'.repeat(full)+'☆'.repeat(5-full)}
function drawAvatar(ctx,x,y,opt){
 const o=opt||{},lk=o.look||{hair:0,outfit:0,hat:0},sc=o.scale||1,b=(o.bounce||0)|0,f=o.dir|0,base=COLORS[(o.color|0)%6],walk=o.walk|0;
 const hi=lk.hair|0,oi=lk.outfit|0,hti=lk.hat|0,hair=hairColor(hi),body=outfitColor(oi,base),hc=hatColor(hti);
 const skin='#ffccb3',skinD='#e0a888',skinL='#ffe0cc',shoe='#3e2723',out=dkOutfit(body),hiHair=ltCol(hair,45),shHair=dkOutfit(hair);
 const R=(xx,yy,w,h,clr)=>{ctx.fillStyle=clr||body;ctx.fillRect(Math.round(x+xx*sc),Math.round(y+yy*sc),Math.max(1,Math.ceil(w*sc)),Math.max(1,Math.ceil(h*sc)))};
 const legL=walk?1:0,legR=walk?-1:0;
 // shadow
 R(-5,7,10,3,'#00000033');
 // legs + shoes (슬림)
 R(-3,4+b+legL,2,3,out);R(1,4+b+legR,2,3,out);
 R(-3,6+b+legL,2,2,shoe);R(1,6+b+legR,2,2,shoe);R(-2,7+b+legL,1,1,ltCol(shoe,30));R(2,7+b+legR,1,1,ltCol(shoe,30));
 // torso base (슬림)
 R(-5,-3+b,10,9,out);R(-4,-2+b,8,7,body);R(-3,-1+b,6,2,ltCol(body,35));
 // arms
 R(-6,-1+b,2,5,skin);R(4,-1+b,2,5,skin);R(-6,3+b,2,1,skinD);R(4,3+b,1,1,skinD);
 // outfit — slim silhouettes
 if(oi===1){R(-4,-1+b,8,1,'#fff');R(-4,1+b,8,1,'#fff');R(-4,3+b,8,1,'#fff');R(-4,5+b,8,1,out);}
 else if(oi===2){R(-5,-5+b,10,4,body);R(-6,-6+b,4,4,body);R(2,-6+b,4,4,body);R(-3,-1+b,6,2,'#ffffff66');R(-2,2+b,4,1,out);R(-6,-3+b,2,2,out);R(4,-3+b,2,2,out);}
 else if(oi===3){R(-4,-2+b,2,8,'#5d4037');R(2,-2+b,2,8,'#5d4037');R(-4,1+b,8,2,'#6d4c41');R(-1,1+b,2,2,'#ffd54f');}
 else if(oi===4){R(-5,-3+b,3,5,out);R(2,-3+b,3,5,out);R(-1,-2+b,2,7,'#fafafa');R(-1,-2+b,2,2,'#e53935');R(-4,4+b,8,2,out);}
 else if(oi===5){R(-5,-2+b,3,3,'#ffffff77');R(-1,0+b,3,3,'#ffffff77');R(2,3+b,3,2,'#ffffff77');R(-3,-1+b,6,1,out);R(-5,4+b,10,2,out);}
 else if(oi===6){R(-5,-4+b,10,3,'#1565c0');R(-1,-3+b,2,7,'#1565c0');R(-5,4+b,10,2,'#fff');R(-6,-5+b,3,3,'#1565c0');R(3,-5+b,3,3,'#1565c0');R(-4,0+b,2,1,'#90caf9');R(2,0+b,2,1,'#90caf9');}
 else if(oi===7){R(-6,-2+b,3,6,'#6d4c41');R(3,-2+b,3,6,'#6d4c41');R(-3,2+b,6,2,'#5d4037');R(-1,-1+b,2,2,'#ffcc80');R(-5,5+b,10,1,'#4e342e');}
 else if(oi===8){R(-5,-4+b,10,3,'#ffd54f');R(-1,-3+b,2,6,'#ffd54f');R(-5,3+b,10,3,'#0d47a1');R(-6,-5+b,3,3,'#ffd54f');R(3,-5+b,3,3,'#ffd54f');R(-2,0+b,4,1,'#fff59d');}
 else if(oi===9){R(-5,-4+b,10,9,'#cfd8dc');R(-4,-2+b,8,2,'#4fc3f7');R(-3,2+b,6,2,'#4fc3f7');R(-7,-2+b,2,4,'#90a4ae');R(5,-2+b,2,4,'#90a4ae');R(-2,-3+b,4,1,'#fff');}
 else if(oi===10){ // 냥이후드
  R(-5,-5+b,10,4,body);R(-6,-6+b,3,3,body);R(3,-6+b,3,3,body);R(-6,-7+b,2,2,'#ffab91');R(4,-7+b,2,2,'#ffab91');
  R(-4,-2+b,8,7,body);R(-3,-1+b,6,2,ltCol(body,35));R(-2,1+b,4,3,'#ffab91');R(-1,2+b,1,1,'#fff');R(1,2+b,1,1,'#fff');
  R(-6,-3+b,2,2,out);R(4,-3+b,2,2,out);R(-5,5+b,10,2,out);
 }
 else if(oi===11){ // 고양이망토
  R(-4,-2+b,8,7,body);R(-3,-1+b,6,2,ltCol(body,30));
  R(-7,-3+b,3,9,out);R(4,-3+b,3,9,out);R(-6,5+b,12,2,out);R(-5,-4+b,10,2,body);
  R(-2,-1+b,4,3,'#ffe0b2');R(-1,0+b,1,1,'#5d4037');R(1,0+b,1,1,'#5d4037');R(0,1+b,1,1,'#e91e63');
  R(5,4+b,2,2,body);R(7,5+b,2,3,out);R(8,7+b,2,2,'#ffcc80');
 }
 else if(oi===12){ // 원피스
  R(-5,-3+b,10,4,body);R(-5,0+b,10,5,body);R(-4,-2+b,8,2,ltCol(body,40));R(-2,-1+b,4,1,'#fff8');R(-5,5+b,10,2,out);R(-3,2+b,6,1,out);
 }
 else if(oi===13){ // 패딩
  R(-5,-3+b,10,8,body);R(-4,-2+b,8,1,ltCol(body,40));R(-4,0+b,8,1,out);R(-4,2+b,8,1,ltCol(body,40));R(-4,4+b,8,1,out);R(-1,-2+b,2,6,'#fff');R(-6,-1+b,2,4,body);R(4,-1+b,2,4,body);
 }
 else if(oi===14){ // 유니폼
  R(-5,-3+b,10,7,'#fff');R(-4,-2+b,8,5,body);R(-1,-3+b,2,7,'#e53935');R(-4,4+b,8,2,'#1565c0');R(-3,-1+b,2,2,'#ffd54f');R(1,-1+b,2,2,'#ffd54f');
 }
 else if(oi===15){ // 닌자복
  R(-5,-3+b,10,7,body);R(-4,-2+b,8,5,out);R(-6,-1+b,2,4,body);R(4,-1+b,2,4,body);R(-3,1+b,6,2,'#263238');R(-2,-1+b,4,1,'#eceff1');R(-4,5+b,8,2,out);
 }
 else if(oi===16){ // 잠옷
  R(-5,-3+b,10,7,body);R(-4,-2+b,8,2,ltCol(body,35));R(-3,0+b,3,3,'#fff59d');R(1,2+b,3,2,'#fff59d');R(-6,-1+b,2,4,body);R(4,-1+b,2,4,body);R(-4,5+b,8,2,out);
 }
 else if(oi===17){ // 마법사로브
  R(-5,-4+b,10,9,body);R(-4,-2+b,8,2,ltCol(body,40));R(-1,-3+b,2,7,'#ffd54f');R(-6,-1+b,2,7,out);R(4,-1+b,2,7,out);R(-3,4+b,6,2,'#5e35b1');
 }
 else if(oi===18){ // 요리사복
  R(-5,-3+b,10,7,'#fff');R(-4,-2+b,8,5,body);R(-5,-5+b,10,3,'#fff');R(-4,-7+b,8,3,'#fff');R(-2,-8+b,4,2,'#fff');R(-1,-2+b,2,6,'#ef5350');R(-4,5+b,8,2,out);
 }
 else if(oi===19){ // 탐험가
  R(-5,-3+b,10,7,body);R(-4,-2+b,8,2,ltCol(body,30));R(-6,-1+b,2,4,'#6d4c41');R(4,-1+b,2,4,'#6d4c41');R(-3,1+b,6,2,'#5d4037');R(-2,3+b,2,2,'#ffd54f');R(1,3+b,2,2,'#ffd54f');R(-4,5+b,8,2,out);
 }
 else if(oi===20){ // 낚시조끼
  R(-4,-2+b,8,6,'#795548');R(-5,-3+b,10,3,body);R(-3,-1+b,2,4,body);R(1,-1+b,2,4,body);R(-2,1+b,2,2,'#ffd54f');R(1,2+b,2,2,'#ffd54f');R(-4,5+b,8,2,'#5d4037');
 }
 else if(oi===21){ // 아이돌복
  R(-5,-3+b,10,4,body);R(-5,0+b,10,4,ltCol(body,25));R(-4,-2+b,8,2,'#fff8');R(-2,-1+b,4,2,'#ffd54f');R(-6,-2+b,2,3,body);R(4,-2+b,2,3,body);R(-5,5+b,10,2,out);
 }
 else if(oi===22){ // 해녀복 fish
  R(-5,-3+b,10,4,'#1565c0');R(-4,-2+b,8,6,body);R(-3,0+b,6,2,'#0d47a1');R(-5,4+b,10,2,'#0d47a1');R(-2,-1+b,4,1,'#fff8');
 }
 else if(oi===23){ // 선원복 fish
  R(-5,-3+b,10,7,'#fff');R(-4,-2+b,8,5,'#1565c0');R(-1,-3+b,2,7,'#e53935');R(-4,4+b,8,2,'#0d47a1');R(-3,1+b,2,1,'#ffd54f');
 }
 else if(oi===24){ // 그물망토 fish
  R(-4,-2+b,8,7,body);R(-6,-3+b,2,8,'#90a4ae');R(4,-3+b,2,8,'#90a4ae');R(-5,0+b,1,1,'#eceff1');R(-3,2+b,1,1,'#eceff1');R(2,1+b,1,1,'#eceff1');R(3,3+b,1,1,'#eceff1');R(-5,5+b,10,2,out);
 }
 else if(oi===25){ // 냥이파자마 cat
  R(-5,-3+b,10,7,body);R(-4,-2+b,8,2,ltCol(body,30));R(-3,0+b,2,2,'#fff');R(1,2+b,2,2,'#fff');R(-6,-1+b,2,4,body);R(4,-1+b,2,4,body);R(-2,1+b,4,2,'#ffab91');R(-4,5+b,8,2,out);
 }
 else if(oi===26){ // 발바닥니트 cat
  R(-5,-3+b,10,7,body);R(-4,-1+b,8,2,ltCol(body,25));R(-2,1+b,4,3,'#ffe0b2');R(-1,2+b,1,1,'#fff');R(1,2+b,1,1,'#fff');R(0,3+b,1,1,'#fff');R(-4,5+b,8,2,out);
 }
 else if(oi===27){ // 고양이턱시도 cat
  R(-5,-3+b,10,7,'#212121');R(-4,-2+b,8,5,body);R(-1,-2+b,2,6,'#fff');R(-1,2+b,2,2,'#ffd54f');R(-4,4+b,8,2,'#111');R(-3,-1+b,1,1,'#fff4');
 }
 else if(oi===28){ // 마녀망토 brew
  R(-5,-3+b,10,7,'#4a148c');R(-4,-2+b,8,5,body);R(-6,-4+b,3,9,out);R(3,-4+b,3,9,out);R(-1,-3+b,2,2,'#ffd54f');R(-4,5+b,8,2,'#311b92');
 }
 else if(oi===29){ // 영약로브 brew
  R(-5,-4+b,10,9,body);R(-4,-2+b,8,2,ltCol(body,35));R(-1,-1+b,2,5,'#69f0ae');R(-6,0+b,2,5,out);R(4,0+b,2,5,out);R(-3,4+b,6,2,'#00c853');
 }
 else if(oi===30){ // 거품드레스 brew
  R(-5,-3+b,10,4,body);R(-6,0+b,12,5,ltCol(body,40));R(-4,-2+b,8,2,'#fff8');R(-5,2+b,2,2,'#e1f5fe');R(3,3+b,2,2,'#e1f5fe');R(-2,1+b,4,1,'#fff');R(-5,5+b,10,2,out);
 }
 else{R(-3,0+b,6,1,ltCol(body,50));R(-2,3+b,4,1,out);R(-4,-1+b,1,1,ltCol(body,60));}
 // neck + head (Sehi proportions)
 R(-2,-4+b,4,2,skin);
 R(-5,-11+b,10,9,skinD);R(-4,-10+b,8,7,skin);R(-3,-9+b,6,2,skinL);
 const ey=f===2?-1:f===3?1:0;
 // hair (Sehi-like: soft top + side locks, variants change silhouette)
 if(hi===1){ // 단발
  R(-5,-11+b,10,4,hair);R(-6,-9+b,2,5,hair);R(4,-9+b,2,5,hair);R(-3,-12+b,6,2,hiHair);R(-2,-11+b,4,1,ltCol(hair,25));
 }else if(hi===2){ // 포니테일
  R(-5,-11+b,10,4,hair);R(-3,-12+b,6,2,hiHair);R(4,-8+b,3,2,hair);R(5,-6+b,3,6,hair);R(6,-1+b,2,2,shHair);
 }else if(hi===3){ // 곱슬
  R(-6,-12+b,3,3,hair);R(-2,-13+b,3,3,hair);R(1,-13+b,3,3,hair);R(4,-12+b,3,3,hair);
  R(-5,-11+b,10,4,hair);R(-6,-8+b,2,3,hair);R(4,-8+b,2,3,hair);R(-2,-12+b,4,2,hiHair);
 }else if(hi===4){ // 롱헤어
  R(-5,-11+b,10,4,hair);R(-6,-9+b,2,9,hair);R(4,-9+b,2,9,hair);R(-3,-12+b,6,2,hiHair);R(-6,-1+b,2,2,hair);R(4,-1+b,2,2,hair);
 }else if(hi===5){ // 투블럭
  R(-4,-12+b,8,4,hair);R(-3,-13+b,6,2,hiHair);R(-5,-9+b,2,2,shHair);R(3,-9+b,2,2,shHair);
 }else if(hi===6){ // 땋은머리
  R(-5,-11+b,10,4,hair);R(-3,-12+b,6,2,hiHair);R(4,-7+b,2,5,hair);R(5,-3+b,2,4,hair);R(5,-8+b,1,7,'#fff6');
 }else if(hi===7){ // 히메컷
  R(-5,-11+b,10,3,hair);R(-6,-9+b,2,7,hair);R(4,-9+b,2,7,hair);R(-3,-12+b,6,2,hiHair);R(-3,-10+b,6,2,hair);
 }else if(hi===8){ // 숏컷
  R(-4,-11+b,8,3,hair);R(-5,-10+b,2,2,hair);R(3,-10+b,2,2,hair);R(-2,-11+b,4,1,hiHair);
 }else if(hi===9){ // 양갈래
  R(-5,-11+b,10,3,hair);R(-3,-12+b,6,2,hiHair);R(-8,-11+b,3,3,hair);R(5,-11+b,3,3,hair);R(-9,-8+b,3,4,hair);R(6,-8+b,3,4,hair);
 }else if(hi===10){ // 웨이브
  R(-6,-12+b,3,3,hair);R(-3,-13+b,3,3,hair);R(0,-13+b,3,3,hair);R(3,-12+b,3,3,hair);
  R(-5,-11+b,10,4,hair);R(-6,-8+b,2,6,hair);R(4,-8+b,2,6,hair);R(-2,-12+b,4,2,hiHair);
 }else if(hi===11){ // 번헤어
  R(-4,-11+b,8,3,hair);R(-3,-15+b,6,5,hair);R(-2,-16+b,4,2,hiHair);R(-5,-9+b,2,3,hair);R(3,-9+b,2,3,hair);R(-1,-12+b,2,2,'#fff6');
 }else if(hi===12){ // 사이드테일
  R(-5,-11+b,10,4,hair);R(-3,-12+b,6,2,hiHair);R(-7,-8+b,3,2,hair);R(-8,-6+b,3,7,hair);R(-7,0+b,2,2,shHair);R(4,-9+b,2,4,hair);
 }else if(hi===13){ // 리본머리
  R(-5,-11+b,10,4,hair);R(-3,-12+b,6,2,hiHair);R(-6,-9+b,2,5,hair);R(4,-9+b,2,5,hair);
  R(-2,-14+b,4,3,'#f48fb1');R(-4,-13+b,3,2,'#f48fb1');R(1,-13+b,3,2,'#f48fb1');R(-1,-15+b,2,2,'#fff');
 }else if(hi===14){ // 볼륨단발
  R(-6,-12+b,12,5,hair);R(-3,-13+b,6,2,hiHair);R(-7,-9+b,3,5,hair);R(4,-9+b,3,5,hair);R(-5,-8+b,10,3,hair);R(-2,-11+b,4,1,ltCol(hair,30));
 }else if(hi===15){ // 모히칸
  R(-1,-14+b,2,6,hair);R(-2,-13+b,4,4,hiHair);R(-3,-11+b,6,2,hair);R(-5,-9+b,2,2,shHair);R(3,-9+b,2,2,shHair);
 }else if(hi===16){ // 은발롱
  R(-5,-11+b,10,4,hair);R(-3,-12+b,6,2,hiHair);R(-6,-9+b,2,10,hair);R(4,-9+b,2,10,hair);R(-6,0+b,2,2,ltCol(hair,20));R(4,0+b,2,2,ltCol(hair,20));R(-2,-11+b,4,1,'#fff8');
 }else if(hi===17){ // 히피머리
  R(-7,-12+b,3,4,hair);R(-4,-13+b,3,4,hair);R(-1,-13+b,3,4,hair);R(2,-12+b,3,4,hair);R(5,-11+b,3,3,hair);
  R(-5,-10+b,10,3,hair);R(-6,-8+b,2,7,hair);R(4,-8+b,2,7,hair);R(-2,-12+b,4,2,hiHair);
 }else{ // 기본 = 세히 스타일 (옆머리)
  R(-6,-12+b,12,5,hair);R(-5,-13+b,10,2,hiHair);R(-6,-9+b,2,5,hair);R(4,-9+b,2,5,hair);R(-2,-12+b,4,1,ltCol(hair,30));
 }
 // hats
 if(hti===1){R(-5,-13+b,10,3,'#5d4037');R(-4,-15+b,8,3,hc);R(3,-14+b,3,2,dkOutfit(hc));}
 else if(hti===2){R(-5,-13+b,10,3,hc);R(-4,-15+b,8,3,ltCol(hc,20));R(3,-12+b,5,2,dkOutfit(hc));}
 else if(hti===3){R(-4,-14+b,8,3,hc);R(-4,-16+b,2,2,hc);R(-1,-17+b,2,3,hc);R(2,-16+b,2,2,hc);R(-1,-14+b,2,1,'#ef5350');}
 else if(hti===4){R(-4,-13+b,8,3,hc);R(-1,-17+b,2,4,'#81d4fa');R(-4,-18+b,4,2,hc);R(0,-18+b,4,2,'#fff');}
 else if(hti===5){R(-6,-14+b,12,3,hc);R(-4,-16+b,8,3,hc);R(-2,-17+b,4,2,ltCol(hc,30));}
 else if(hti===6){R(-2,-15+b,4,4,hc);R(-4,-14+b,3,2,hc);R(1,-14+b,3,2,hc);R(-1,-16+b,2,2,'#fff');}
 else if(hti===7){R(-7,-10+b,3,5,hc);R(4,-10+b,3,5,hc);R(-6,-11+b,3,2,'#4fc3f7');R(3,-11+b,3,2,'#4fc3f7');R(-4,-12+b,8,2,hc);}
 else if(hti===9){R(-3,-15+b,3,3,'#ff7043');R(0,-14+b,3,3,'#ffca28');R(1,-15+b,2,2,'#fff');R(-4,-13+b,2,2,'#66bb6a');}
 else if(hti===10){ // 고양이귀
  R(-6,-15+b,4,5,hc);R(2,-15+b,4,5,hc);R(-5,-14+b,2,3,'#f8bbd0');R(3,-14+b,2,3,'#f8bbd0');R(-5,-16+b,2,2,dkOutfit(hc));R(3,-16+b,2,2,dkOutfit(hc));
 }
 else if(hti===11){ // 방울리본
  R(-3,-15+b,6,3,'#f48fb1');R(-5,-14+b,3,3,'#f48fb1');R(2,-14+b,3,3,'#f48fb1');R(-1,-16+b,2,2,'#fff');
  R(-1,-12+b,2,3,'#ffd54f');R(-2,-10+b,4,3,'#ffca28');R(-1,-9+b,2,1,'#fff59d');R(0,-11+b,1,1,'#5d4037');
 }
 else if(hti===12){ // 고양이쥐
  R(4,-12+b,6,4,hc);R(9,-13+b,3,2,hc);R(11,-14+b,2,2,'#efebe9');R(3,-11+b,2,2,'#8d6e63');R(5,-12+b,1,1,'#5d4037');R(7,-12+b,1,1,'#5d4037');R(6,-10+b,3,1,'#ff8a80');R(4,-9+b,4,1,dkOutfit(hc));
 }
 else if(hti===13){ // 비니
  R(-5,-14+b,10,5,hc);R(-4,-15+b,8,2,ltCol(hc,25));R(-3,-12+b,6,1,dkOutfit(hc));R(-1,-16+b,2,2,hc);
 }
 else if(hti===14){ // 토끼귀
  R(-5,-18+b,3,8,hc);R(2,-18+b,3,8,hc);R(-4,-17+b,1,6,'#f8bbd0');R(3,-17+b,1,6,'#f8bbd0');R(-4,-12+b,8,2,hc);
 }
 else if(hti===15){ // 고깔모자
  R(-1,-18+b,2,6,hc);R(-3,-15+b,6,3,hc);R(-5,-13+b,10,2,hc);R(-1,-19+b,2,2,'#ffd54f');R(-2,-14+b,4,1,'#fff59d');
 }
 else if(hti===16){ // 머리띠
  R(-6,-12+b,12,2,hc);R(-5,-13+b,2,2,ltCol(hc,40));R(3,-13+b,2,2,ltCol(hc,40));R(-1,-13+b,2,1,'#fff8');
 }
 else if(hti===17){ // 낚시모자
  R(-6,-14+b,12,3,hc);R(-5,-16+b,10,3,ltCol(hc,20));R(3,-13+b,5,2,dkOutfit(hc));R(-2,-15+b,4,1,'#fff8');R(4,-12+b,2,1,'#ffd54f');
 }
 else if(hti===18){ // 두건
  R(-6,-12+b,12,4,hc);R(-5,-13+b,10,2,ltCol(hc,25));R(4,-10+b,4,2,hc);R(6,-9+b,3,5,hc);R(-2,-11+b,4,1,'#fff6');
 }
 else if(hti===19){ // 천사링
  R(-3,-17+b,6,2,hc);R(-4,-16+b,2,2,hc);R(2,-16+b,2,2,hc);R(-2,-18+b,4,1,ltCol(hc,40));R(-1,-15+b,2,1,'#fffde7');
 }
 else if(hti===20){ // 악마뿔
  R(-6,-15+b,3,5,hc);R(3,-15+b,3,5,hc);R(-5,-16+b,2,2,dkOutfit(hc));R(4,-16+b,2,2,dkOutfit(hc));R(-4,-13+b,2,1,'#ff8a80');R(2,-13+b,2,1,'#ff8a80');
 }
 else if(hti===21){ // 우산모자
  R(-8,-15+b,16,3,hc);R(-6,-17+b,12,3,ltCol(hc,25));R(-1,-14+b,2,3,'#5d4037');R(-4,-16+b,3,1,'#fff8');R(2,-16+b,3,1,'#e3f2fd');
 }
 else if(hti===22){ // 해초왕관 fish
  R(-4,-15+b,2,4,'#2e7d32');R(-1,-16+b,2,5,'#43a047');R(2,-15+b,2,4,'#1b5e20');R(-5,-13+b,10,2,hc);R(-2,-14+b,1,1,'#a5d6a7');
 }
 else if(hti===23){ // 찌핀 fish
  R(2,-14+b,2,5,'#ef5350');R(1,-15+b,4,2,'#fff');R(3,-12+b,1,3,'#ffcdd2');R(-1,-12+b,4,2,hc);
 }
 else if(hti===24){ // 조개핀 fish
  R(-3,-14+b,6,3,hc);R(-2,-15+b,4,2,ltCol(hc,30));R(-1,-13+b,2,1,'#fff8');R(2,-14+b,2,2,'#f8bbd0');
 }
 else if(hti===25){ // 생선뼈핀 cat
  R(-4,-14+b,8,2,'#efebe9');R(-5,-15+b,2,2,'#efebe9');R(3,-15+b,2,2,'#efebe9');R(-1,-13+b,2,1,'#bdbdbd');
 }
 else if(hti===27){ // 연기모자 brew
  R(-5,-14+b,10,4,hc);R(-4,-16+b,8,3,ltCol(hc,20));R(-2,-18+b,2,3,'#b0bec5');R(1,-17+b,2,2,'#cfd8dc');R(-3,-15+b,2,1,'#fff8');
 }
 else if(hti===28){ // 항아리뚜껑 brew
  R(-5,-14+b,10,3,'#5d4037');R(-4,-16+b,8,3,hc);R(-3,-17+b,6,2,ltCol(hc,25));R(-1,-15+b,2,1,'#ffd54f');
 }
 else if(hti===29){ // 별가루핀 brew
  R(-2,-15+b,2,2,'#fff59d');R(-4,-14+b,2,2,'#ffe082');R(1,-14+b,2,2,'#ffecb3');R(3,-13+b,2,2,'#fffde7');R(-1,-12+b,3,2,hc);
 }
 // face = 세히와 같은 그림체
 if(f!==1){
  R(-3+ey,-8+b,2,2,'#fff');R(1+ey,-8+b,2,2,'#fff');
  R(-3+ey,-8+b,1,2,'#3e2723');R(1+ey,-8+b,1,2,'#3e2723');
  R(-3+ey,-5+b,2,1,'#ff8a80');R(1+ey,-5+b,2,1,'#ff8a80');
  R(-1,-4+b,2,1,'#e91e63');
 }else{
  R(-6,-8+b,2,3,skin);R(4,-8+b,2,3,skin);
 }
 if(hti===8){R(-5,-9+b,10,3,hc);R(-4,-8+b,3,2,'#111');R(1,-8+b,3,2,'#111');R(-3,-8+b,1,1,'#4fc3f7');R(2,-8+b,1,1,'#4fc3f7');}
 if(hti===26){R(-5,-9+b,10,3,hc);R(-4,-8+b,3,2,'#fff');R(1,-8+b,3,2,'#fff');R(-3,-8+b,1,1,'#3e2723');R(2,-8+b,1,1,'#3e2723');}
 // gear
 const on=o.eq||[];
 if(on[2]){R(3,-9+b,3,3,'#ffd54f');R(4,-10+b,2,1,'#fff59d');}
 if(on[0]){R(-7,1+b,3,2,'#8d6e47');}
 if(on[1]){R(5,-2+b,2,2,'#ef5350');R(6,-5+b,1,3,'#fff');}
}
function updateFollowCats(){
 Object.values(pl).forEach(p=>{
  const on=!!(p.catFollow||(p.id===me&&st.catFollow));
  if(!on){p.catX=p.catY=null;p.catMoving=0;return}
  const [vx,vy]=DV[p.dir|0];
  // 발뒤꿈치가 아니라 조금 멀리 + 옆으로 비껴서 목표점
  const side=((p.id|0)%2)?1:-1;
  const tx=p.x-vx*28-vy*7*side, ty=p.y-vy*24+vx*7*side+2;
  if(p.catX==null||p.catY==null){p.catX=tx;p.catY=ty;p.catDir=p.dir|0;p.catMoving=0;return}
  const dx=tx-p.catX, dy=ty-p.catY, dist=Math.hypot(dx,dy);
  // 멀면 빠르게, 가까우면 느리게 —  lagged follow
  const spd=dist>40?0.14:dist>18?0.09:0.05;
  const ox=p.catX, oy=p.catY;
  p.catX+=dx*spd; p.catY+=dy*spd;
  const moved=Math.hypot(p.catX-ox,p.catY-oy);
  p.catMoving=moved>0.08||dist>6?1:0;
  if(moved>0.05){
    p.catDir=Math.abs(dx)>Math.abs(dy)?(dx>0?3:2):(dy>0?0:1);
  }
 });
}
function person(p,t){
 const lk=(p.id===me&&st.look)?st.look:(p.look||{hair:0,outfit:0,hat:0});
 const on=(p.id===me?((st.eq&&st.eq.on)||[]):((p.eq&&p.eq.on)||[]));
 const moving=!!p.mv, phase=moving?Math.floor(t/140)%2:0;
 const x=Math.round(p.x),y=Math.round(p.y);
 drawAvatar(g,x,y,{look:lk,color:p.color,dir:p.dir,bounce:moving?phase:0,scale:1,eq:on,walk:moving?phase:0});
 if(p.catFollow||(p.id===me&&st.catFollow)){
   const cx=Math.round(p.catX!=null?p.catX:x), cy=Math.round(p.catY!=null?p.catY:y+12);
   const walk=p.catMoving?Math.floor(t/160)%2:0;
   const pid=p.id===me?(st.catPattern||(st.shop&&st.shop.catPattern)):p.catPattern;
   const pat=catPatternOf(pid);
   drawCat(g,cx,cy,{color:pat?pat.color:'#ffb74d',pattern:pid,dir:p.catDir!=null?p.catDir:p.dir,walk,scale:1});
 }
}
function rod(p,t){
 const x=Math.round(p.x),y=Math.round(p.y);
 const[vx,vy]=DV[p.dir],bx=x+vx*22,by=y+vy*22+2,bite=p.f==2,d=bite?Math.round(Math.abs(Math.sin(t/60))*2):Math.round(Math.sin(t/300));
 const tipx=x+vx*12,tipy=y-9;g.lineWidth=1;g.strokeStyle='#8d5a2b';g.beginPath();g.moveTo(x+vx*3,y);g.lineTo(tipx,tipy);g.stroke();
 g.lineWidth=1;g.strokeStyle='#fffc';g.beginPath();g.moveTo(tipx,tipy);g.lineTo(bx,by+d);g.stroke();
 rect(bx-1,by+d-1,3,3,'#ff5252');if(bite){g.strokeStyle='#fff';g.beginPath();g.arc(bx,by+2,2+(t/80)%4,0,6.3);g.stroke()}
}
const FONT='"Pretendard","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
function label(text,x,y,opt){const o=opt||{};g.font=(o.bold?'bold ':'')+(o.size||14)+'px '+FONT;g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';if(o.stroke!==false){g.strokeStyle=o.sc||'#000';g.lineWidth=o.lw||3;g.strokeText(text,x,y)}g.fillStyle=o.fc||'#fff';g.fillText(text,x,y)}
function frame(t){requestAnimationFrame(frame);if(mode!='game'||!pl[me])return;
 try{
 if(mini&&mini.active){const pct=(Math.sin(t/180*mini.speed)+1)/2*100;const mg=$('mgcursor');if(mg)mg.style.left=pct+'%'}
 const v=getViewSize(),S=worldScale(),W=v.w,H=v.h;
 if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H;g.imageSmoothingEnabled=false}
 if(cv.style.width||cv.style.height){cv.style.width='';cv.style.height=''}
 Object.values(pl).forEach(p=>{p.x+=(p.tx-p.x)*.4;p.y+=(p.ty-p.y)*.4});
 updateFollowCats();
 const m=pl[me];cam.x+=(m.x-cam.x)*.2;cam.y+=(m.y-cam.y)*.2;
 if(isHub()){
  const n=Math.hypot(m.x-20.5*T,m.y-13*T)<48;if(n!=near){near=n;if(panel)renderPanel()}
  const ns=Math.hypot(m.x-sehi.x,m.y-sehi.y)<48;if(ns!=nearNpc)nearNpc=ns;
  const nw=Math.hypot(m.x-witch.x,m.y-witch.y)<48;if(nw!=nearWitch)nearWitch=nw;
  const nm=Math.hypot(m.x-market.x,m.y-market.y)<48;if(nm!=nearMarket)nearMarket=nm;
  const nf=Math.hypot(m.x-fire.x,m.y-fire.y)<56;if(nf!=nearFire)nearFire=nf;
  const na=Math.hypot(m.x-alley.x,m.y-alley.y)<48;if(na!=nearAlley)nearAlley=na;
  const nr=Math.hypot(m.x-roulette.x,m.y-roulette.y)<48;if(nr!=nearRoulette)nearRoulette=nr;
  if(nearForestShop){nearForestShop=false;if(panel)renderPanel()}
 }else if(mapId==='forest'){
  const nfs=Math.hypot(m.x-forestShop.x,m.y-forestShop.y)<48;if(nfs!=nearForestShop){nearForestShop=nfs;if(panel)renderPanel()}
  if(near||nearNpc||nearWitch||nearMarket||nearFire||nearAlley||nearRoulette){
   near=nearNpc=nearWitch=nearMarket=nearFire=nearAlley=nearRoulette=false;if(panel)renderPanel();
  }
 }else if(near||nearForestShop||nearNpc||nearWitch||nearMarket||nearFire||nearAlley||nearRoulette){
  near=nearForestShop=nearNpc=nearWitch=nearMarket=nearFire=nearAlley=nearRoulette=false;if(panel)renderPanel();
 }
 let nearMapObj=null;for(const npc of mapNpcs){if(Math.hypot(m.x-npc.x,m.y-npc.y)<64){nearMapObj=npc;break}}
 const nextMapNpcId=nearMapObj?nearMapObj.id:null;
 if(nextMapNpcId!==nearMapNpcId){nearMapNpcId=nextMapNpcId;if(panel)renderPanel()}
 else nearMapNpcId=nextMapNpcId;
 const nearBugIt=mapId==='forest'?nearestBug(40):null;
 const hintEl=$('hint');if(hintEl)hintEl.textContent=document.body.classList.contains('touch')
  ?((nearNpc||near||nearForestShop||nearWitch||nearMarket||nearFire||nearAlley||nearRoulette||nearMapNpcId||nearBugIt)?'▼ 표시를 탭 · ':'')+(nearBugIt?'🐛 채집 · ':'')+'플레이어 탭 · 낚시/채팅'
  :((nearForestShop?'E 채집 상점 · ':'')+(nearMapNpcId&&!nearForestShop?'E '+(nearMapObj.n)+' · ':'')+(isHub()&&nearFire?'E 모닥불 · ':'')+(isHub()&&nearWitch?'E 마녀 · ':'')+(isHub()&&nearMarket?'E 시장 · ':'')+(isHub()&&nearRoulette?'E 돌림판 · ':'')+(isHub()&&nearAlley?'E 갱스터 냥 · ':'')+(isHub()&&nearNpc?'E 세히 · ':'')+(isHub()&&near?'E 상점 · ':'')+(mapId==='forest'?(nearBugIt?'F 곤충 채집 · ':'F 잠자리채 · '):'클릭 프로필 · F 낚시 · ')+'I 가방 · C 도감 · M 맵');
 const ox=Math.round(W/2-cam.x*S),oy=Math.round(H/2-cam.y*S),gw=W/S,gh=H/S;
 g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,W,H);
 g.imageSmoothingEnabled=false;g.webkitImageSmoothingEnabled=false;g.mozImageSmoothingEnabled=false;
 g.setTransform(S,0,0,S,ox,oy);
 const x0=Math.max(0,(cam.x-gw/2)/T|0),x1=Math.min(map[0].length-1,(cam.x+gw/2)/T+1|0),y0=Math.max(0,(cam.y-gh/2)/T|0),y1=Math.min(map.length-1,(cam.y+gh/2)/T+1|0);
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)tile(map[y][x],x,y,t);
 if(isHub()){shop();drawMarket();drawWitch(t);drawSehi(t);drawFire(t);drawAlley(t);drawRouletteNpc(t)}
 if(mapId==='forest')drawForestShop();
 drawMapNpcs(t);Object.values(items).forEach(i=>item(i,t));
 const sorted=Object.values(pl).sort((a,b)=>a.y-b.y);sorted.forEach(p=>{person(p,t);if(p.f)rod(p,t);if(p.id==me&&fx&&Date.now()-fx.t<2500){const a=Date.now()-fx.t;fishDraw(g,p.x,p.y-24-a/90,fx.f.c,fx.f.shape||'fish',1,fx.f.n)}});
 g.setTransform(1,0,0,1,0,0);
 const th=THEMES.find(x=>x.id===roomTheme);
 if(th&&th.tint){g.fillStyle=th.tint;g.fillRect(0,0,W,H)}
 else{const hr=new Date().getHours();if(hr>=19||hr<5){g.fillStyle='rgba(20,20,80,.35)';g.fillRect(0,0,W,H)}else if(hr>=17){g.fillStyle='rgba(255,140,60,.15)';g.fillRect(0,0,W,H)}}
 g.imageSmoothingEnabled=true;
 if(isHub()){
  label('상점',ox+(19*T+24)*S,oy+(10*T+19)*S,{size:13,bold:1,fc:'#fff8e1'});
  label('세히',ox+sehi.x*S,oy+(sehi.y+16)*S,{size:12,bold:1,fc:'#f8bbd0'});
  label('K-마녀',ox+witch.x*S,oy+(witch.y+18)*S,{size:12,bold:1,fc:'#e1bee7'});
  label('시장',ox+market.x*S,oy+(market.y+18)*S,{size:12,bold:1,fc:'#ffe082'});
  label('모닥불',ox+fire.x*S,oy+(fire.y+16)*S,{size:12,bold:1,fc:'#ffcc80'});
  label('갱스터 냥',ox+alley.x*S,oy+(alley.y+16)*S,{size:12,bold:1,fc:'#ffcc80'});
  label('돌림판',ox+roulette.x*S,oy+(roulette.y+16)*S,{size:12,bold:1,fc:'#90caf9'});
 }
 if(mapId==='forest')label('채집 상점',ox+(15*T+20)*S,oy+(11.5*T+18)*S,{size:13,bold:1,fc:'#e8f5e9'});
 mapNpcs.forEach(npc=>{label(npc.n,ox+npc.x*S,oy+(npc.y+16)*S,{size:12,bold:1,fc:npc.kind==='fabre'?'#aed581':npc.kind==='fairy'?'#c5e1a5':npc.kind==='forge'?'#ffab91':'#90caf9'})});
 const bob=Math.sin(t/180)*3;
 if(nearForestShop)label('▼',ox+(15*T+20)*S,oy+(11.5*T-2)*S+bob,{size:20,bold:1,fc:'#c5e1a5',sc:'#000',lw:4});
 if(isHub()&&near)label('▼',ox+(19*T+24)*S,oy+(10*T-2)*S+bob,{size:20,bold:1,fc:'#ffe082',sc:'#000',lw:4});
 if(isHub()&&nearNpc)label('▼',ox+sehi.x*S,oy+(sehi.y-24)*S+bob,{size:20,bold:1,fc:'#ff80ab',sc:'#000',lw:4});
 if(isHub()&&nearWitch)label('▼',ox+witch.x*S,oy+(witch.y-26)*S+bob,{size:20,bold:1,fc:'#ce93d8',sc:'#000',lw:4});
 if(isHub()&&nearMarket)label('▼',ox+market.x*S,oy+(market.y-18)*S+bob,{size:20,bold:1,fc:'#ffcc80',sc:'#000',lw:4});
 if(isHub()&&nearFire)label('▼',ox+fire.x*S,oy+(fire.y-18)*S+bob,{size:20,bold:1,fc:'#ff9800',sc:'#000',lw:4});
 if(isHub()&&nearAlley)label('▼',ox+alley.x*S,oy+(alley.y-22)*S+bob,{size:20,bold:1,fc:'#ffb74d',sc:'#000',lw:4});
 if(isHub()&&nearRoulette)label('▼',ox+roulette.x*S,oy+(roulette.y-22)*S+bob,{size:20,bold:1,fc:'#42a5f5',sc:'#000',lw:4});
 if(nearMapNpcId){const npc=mapNpcs.find(n=>n.id===nearMapNpcId);if(npc)label('▼',ox+npc.x*S,oy+(npc.y-22)*S+bob,{size:20,bold:1,fc:'#fff59d',sc:'#000',lw:4})}
 if(nearBugIt)label('▼',ox+nearBugIt.x*S,oy+(nearBugIt.y-14)*S+bob,{size:18,bold:1,fc:'#c5e1a5',sc:'#000',lw:4});
 sorted.forEach(p=>{const sx=ox+p.x*S,sy=oy+p.y*S;label(p.nick,sx,sy+18,{size:13,bold:1});
  if(p.say&&Date.now()-p.say.t<5000){const txt=p.say.text.slice(0,20);g.font='13px '+FONT;const tw=Math.min(220,g.measureText(txt).width+16),bx=sx-tw/2,by=sy-42;g.fillStyle='#fff';g.strokeStyle='#8d6e47';g.lineWidth=2;g.beginPath();if(g.roundRect)g.roundRect(bx,by,tw,22,6);else g.rect(bx,by,tw,22);g.fill();g.stroke();label(txt,sx,sy-31,{size:13,fc:'#3b2f1e',stroke:false})}
  if(p.em&&Date.now()-p.em.t<2500)label(p.em.e,sx,sy-20,{size:22,stroke:false});
  if(p.id==me&&fx&&Date.now()-fx.t<2500){const a=Date.now()-fx.t;label(fx.f.n,sx,sy-40-a/30,{size:14,bold:1,fc:TC[fx.f.t]||'#fff'})}});
 if(m.f==2&&!(mini&&mini.active))label('입질!',W/2,36,{size:20,bold:1,fc:'#fff',sc:'#d32f2f',lw:5})
 if(mini&&mini.active&&mini.kind==='bug')label('채집!',W/2,36,{size:20,bold:1,fc:'#fff',sc:'#558b2f',lw:5})
 }catch(err){if(!window.__frameErr){window.__frameErr=String(err&&err.stack||err);console.error('frame',err)}}
}
connect();requestAnimationFrame(frame);setInterval(()=>mode=='lobby'&&ws.readyState==1&&refresh(),3000);
