(function(){
'use strict';
/* EARTHLINE 20261205: protect RUN ANALYSIS hit target from open search suggestions.
   Keep suggestion choices interactive; raise only the existing run button.
   One CSS rule, no hydrology, search routing, logo or Orb change. */
(function protectRunAnalysisHitTarget20261205(){
  if(document.getElementById('earthline-run-hit-target-20261205'))return;
  const style=document.createElement('style');
  style.id='earthline-run-hit-target-20261205';
  style.textContent='#runBtn{position:relative!important;z-index:3001!important;}';
  (document.head||document.documentElement).appendChild(style);
})();

/* EARTHLINE 16913 — NZ real-canvas crosshair release only.
   The authoritative country-center lock is released on actual Mapbox pointer input;
   existing crosshair/Property target owners remain unchanged. */
(function installNzRealCanvasRelease16913(){
  if(window.EARTHLINE_NZ_REAL_CANVAS_RELEASE_16913)return;
  window.EARTHLINE_NZ_REAL_CANVAS_RELEASE_16913=true;
  document.addEventListener('pointerdown',function(ev){
    try{
      const pkg=window.EARTHLINE_ACTIVE_COUNTRY_PACKAGE_16845||null;
      const code=String(pkg?.countryCode||pkg?.location?.countryCode||'').toLowerCase();
      const name=String(pkg?.location?.name||pkg?.name||'').trim().toLowerCase();
      if(!(code==='nz'||code==='nzl'||name==='new zealand'))return;
      const base=document.getElementById('mapboxBase');
      const surface=ev.target&&ev.target.closest?ev.target.closest('.mapboxgl-map,#mapboxBase'):null;
      if(surface||(base&&(ev.target===base||base.contains(ev.target))))window.EARTHLINE_COUNTRY_TARGET_LOCK_16845=false;
    }catch(_){}
  },true);
})();

const BUILD='EARTHLINE 16877';
const CONFIG_URL='earthline-cost-control-16872.json';
const SUPABASE_URL='https://ccucaqwbdsskcwxxbqiz.supabase.co';
const SUPABASE_KEY='sb_publishable_0Tf2XZGP-CwcBDXe8s_xdw_Cknsy1Fm';
const TELEMETRY_URL=SUPABASE_URL+'/functions/v1/earthline-telemetry';
const FALLBACK={enabled:true,paidSearchEnabled:false,guestDaily:0,accountDaily:0,hardDailyPerBrowser:0,perMinute:6,failClosed:true};
let config={...FALLBACK},configReady=false,launchLangOverride='';
const STORE='earthline-launch-16872';
const keys={user:STORE+'-user',usage:STORE+'-usage',session:STORE+'-supabase-session',actor:STORE+'-actor',telemetry:'earthline-telemetry-session-16877'};
const billable=/^https:\/\/api\.mapbox\.com\/(?:geocoding|search)\//i;
const day=()=>new Date().toISOString().slice(0,10);
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(_){return d}};
const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(_){}};
function getSession(){try{return JSON.parse(localStorage.getItem(keys.session)||'null')}catch(_){return null}}
function setSession(s){try{if(s)localStorage.setItem(keys.session,JSON.stringify(s));else localStorage.removeItem(keys.session)}catch(_){}const u=s?.user?.user_metadata?.earthline_username||'';try{if(u)localStorage.setItem(keys.user,u);else localStorage.removeItem(keys.user)}catch(_){}renderAccount()}
const user=()=>{const s=getSession();try{return String(s?.user?.user_metadata?.earthline_username||localStorage.getItem(keys.user)||'')}catch(_){return String(s?.user?.user_metadata?.earthline_username||'')}};
function actorKey(){try{let v=sessionStorage.getItem(keys.actor);if(!v){v='s_'+(crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2));sessionStorage.setItem(keys.actor,v)}return v}catch(_){return 's_'+Date.now().toString(36)+Math.random().toString(36).slice(2)}}
function authHeaders(token){const h={'apikey':SUPABASE_KEY,'Content-Type':'application/json'};if(token)h.Authorization='Bearer '+token;return h}
const rawFetch=window.fetch?window.fetch.bind(window):null;
async function authJson(path,options){const r=await rawFetch(SUPABASE_URL+path,options);let d=null;try{d=await r.json()}catch(_){}if(!r.ok)throw new Error(d?.msg||d?.message||d?.error_description||d?.error||('HTTP '+r.status));return d}
async function refreshSessionIfNeeded(){const s=getSession();if(!s?.refresh_token)return s;const exp=Number(s.expires_at||0)*1000;if(s.access_token&&(!exp||exp-Date.now()>60000))return s;try{const d=await authJson('/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:authHeaders(),body:JSON.stringify({refresh_token:s.refresh_token})});setSession(d);return d}catch(_){setSession(null);return null}}
async function usernameAvailable(username){const r=await rawFetch(SUPABASE_URL+'/rest/v1/rpc/earthline_username_available',{method:'POST',headers:authHeaders(getSession()?.access_token),body:JSON.stringify({p_username:String(username||'').trim()}),cache:'no-store'});if(!r.ok)throw new Error('Username availability check is temporarily unavailable.');return !!(await r.json())}
async function createAccount(username,email,password){username=String(username||'').trim();email=String(email||'').trim().toLowerCase();password=String(password||'');if(!/^[A-Za-z0-9._-]{3,32}$/.test(username))throw new Error('Username must be 3–32 letters, numbers, dots, dashes or underscores.');if(!/^\S+@\S+\.\S+$/.test(email))throw new Error('Enter a valid email address.');if(password.length<8)throw new Error('Password must be at least 8 characters.');if(!await usernameAvailable(username))throw new Error('That username is already taken.');const d=await authJson('/auth/v1/signup',{method:'POST',headers:authHeaders(),body:JSON.stringify({email,password,data:{earthline_username:username}})});if(d.session)setSession(d.session);track('auth_signup');return {username,email,session:!!d.session,user:d.user||null}}
async function signIn(email,password){email=String(email||'').trim().toLowerCase();const d=await authJson('/auth/v1/token?grant_type=password',{method:'POST',headers:authHeaders(),body:JSON.stringify({email,password:String(password||'')})});setSession(d);track('auth_signin');return d}
async function signOut(){const s=getSession();try{if(s?.access_token)await rawFetch(SUPABASE_URL+'/auth/v1/logout',{method:'POST',headers:authHeaders(s.access_token)})}catch(_){}setSession(null);track('auth_signout')}
function usage(){let u=read(keys.usage,{day:day(),count:0,minute:[]});if(u.day!==day())u={day:day(),count:0,minute:[]};u.minute=(u.minute||[]).filter(t=>Date.now()-t<60000);return u}
function quota(){const signed=!!getSession()?.access_token;const daily=Math.min(Number(config.hardDailyPerBrowser??0),signed?Number(config.accountDaily??0):Number(config.guestDaily??0));const u=usage();return {signed,user:user(),daily,used:u.count,remaining:Math.max(0,daily-u.count),perMinute:Number(config.perMinute||6),configReady,enabled:config.enabled!==false&&config.paidSearchEnabled!==false}}
function localPrecheck(){if(!configReady&&config.failClosed!==false)return {ok:false,reason:'cost-control-loading',...quota()};const q=quota();if(!q.enabled)return {ok:false,reason:'cost-breaker',...q};const u=usage();if(u.minute.length>=q.perMinute)return {ok:false,reason:'rate-limit',...q};if(u.count>=q.daily)return {ok:false,reason:'daily-limit',...q};return {ok:true,reason:'local-ok',...q}}
function recordPaidSearch(){const u=usage();u.count++;u.minute.push(Date.now());write(keys.usage,u);updateQuotaText()}
async function centralClaim(){try{const s=getSession();const r=await rawFetch(SUPABASE_URL+'/rest/v1/rpc/earthline_claim_search_public',{method:'POST',headers:authHeaders(s?.access_token),body:JSON.stringify({p_actor_key:actorKey()}),cache:'no-store'});if(!r.ok)return {allowed:false,reason:'quota-error'};const d=await r.json();return d&&typeof d==='object'?d:{allowed:false,reason:'quota-error'}}catch(_){return {allowed:false,reason:'quota-error'}}}
function blockedResponse(g){const reason=g?.reason||'';track('search_blocked',{reason});showToast(reason==='daily-limit'||reason==='actor-daily-cap'?'Daily Earthline search limit reached. Log in for a larger allowance.':reason==='global-daily-cap'?'Earthline has reached today’s protected search limit. Please try again tomorrow.':'Earthline search protection is active.');return new Response(JSON.stringify({message:'Earthline search protection',reason}),{status:429,headers:{'Content-Type':'application/json'}})}
async function allowPaidSearch(){const pre=localPrecheck();if(!pre.ok)return {ok:false,...pre};const gate=await centralClaim();if(!gate?.allowed)return {ok:false,reason:gate?.reason||'quota-error',...gate};recordPaidSearch();return {ok:true,reason:'allowed',...quota(),...gate}}
function consumePaidSearch(url){if(!billable.test(String(url||'')))return {ok:true,reason:'not-billable',...quota()};const pre=localPrecheck();if(!pre.ok)return pre;recordPaidSearch();return {ok:true,reason:'local-fallback',...quota()}}
if(rawFetch){window.fetch=async function(input,init){const url=typeof input==='string'?input:(input&&input.url)||'';if(billable.test(url)){const started=performance.now();track('search_request');const g=await allowPaidSearch();if(!g.ok)return blockedResponse(g);try{const r=await rawFetch(input,init);track(r.ok?'search_success':'search_failure',{success:r.ok,duration_ms:performance.now()-started,status:r.status});return r}catch(e){track('search_failure',{success:false,duration_ms:performance.now()-started,error_class:'network'});throw e}}return rawFetch(input,init)}}
try{const xo=XMLHttpRequest.prototype.open,xs=XMLHttpRequest.prototype.send;XMLHttpRequest.prototype.open=function(m,u){this.__earthlinePaid16872=String(u||'');return xo.apply(this,arguments)};XMLHttpRequest.prototype.send=function(){const url=this.__earthlinePaid16872||'';if(!billable.test(url))return xs.apply(this,arguments);const self=this,args=arguments;const started=performance.now();track('search_request');allowPaidSearch().then(g=>{if(g.ok){self.addEventListener('loadend',()=>track(self.status>=200&&self.status<400?'search_success':'search_failure',{success:self.status>=200&&self.status<400,duration_ms:performance.now()-started,status:self.status}),{once:true});xs.apply(self,args)}else{try{self.abort()}catch(_){};track('search_blocked',{reason:g.reason||'quota'});showToast(g.reason==='global-daily-cap'?'Earthline has reached today’s protected search limit.':'Earthline search protection is active.')}}).catch(()=>{try{self.abort()}catch(_){};track('search_failure',{success:false,error_class:'quota'});showToast('Earthline search protection is active.')});return}}catch(_){}
function detectLang(v){const s=String(v||'').trim().toLowerCase();if(!s)return'';if(/(^|\b)(es|español|espanol|spanish)(\b|$)/.test(s))return'es';if(/(^|\b)(vi|việt|viet|vietnamese)(\b|$)/.test(s))return'vi';if(/(^|\b)(th|ไทย|thai)(\b|$)/.test(s))return'th';if(/(^|\b)(en|english)(\b|$)/.test(s))return'en';return''}
const EARTHLINE_APPROVED_LANGUAGES_M6=new Set(['en','th','vi','lo']);
function approvedLanguageM6(raw){const code=String(raw||'').trim().toLowerCase();return EARTHLINE_APPROVED_LANGUAGES_M6.has(code)?code:''}
function selectedLanguageM6(){return approvedLanguageM6(document.getElementById('earthlineLanguage16488')?.value)||'en'}
function lang(){return approvedLanguageM6(launchLangOverride)||approvedLanguageM6(document.documentElement.lang)||selectedLanguageM6()}
const TXT={en:{login:'LOGIN',donate:'DONATE',merch:'MERCH',title:'Earthline Account',in:'Log In',get:'Get an Account',user:'Username',email:'Email',pass:'Password',logout:'Sign Out',allow:'Search allowance',guest:'Guest access',created:'Account created. Check your email if confirmation is requested.',signed:'Signed in.'},es:{login:'INICIAR SESIÓN',donate:'DONAR',merch:'PRODUCTOS',title:'Cuenta Earthline',in:'Iniciar sesión',get:'Crear una cuenta',user:'Usuario',email:'Correo electrónico',pass:'Contraseña',logout:'Cerrar sesión',allow:'Límite de búsquedas',guest:'Acceso de invitado',created:'Cuenta creada. Revise su correo si se solicita confirmación.',signed:'Sesión iniciada.'},vi:{login:'ĐĂNG NHẬP',donate:'ỦNG HỘ',merch:'SẢN PHẨM',title:'Tài khoản Earthline',in:'Đăng nhập',get:'Tạo tài khoản',user:'Tên người dùng',email:'Email',pass:'Mật khẩu',logout:'Đăng xuất',allow:'Giới hạn tìm kiếm',guest:'Truy cập khách',created:'Đã tạo tài khoản. Kiểm tra email nếu cần xác nhận.',signed:'Đã đăng nhập.'},th:{login:'เข้าสู่ระบบ',donate:'บริจาค',merch:'สินค้า',title:'บัญชี Earthline',in:'เข้าสู่ระบบ',get:'สร้างบัญชี',user:'ชื่อผู้ใช้',email:'อีเมล',pass:'รหัสผ่าน',logout:'ออกจากระบบ',allow:'จำนวนการค้นหา',guest:'ผู้เยี่ยมชม',created:'สร้างบัญชีแล้ว โปรดตรวจสอบอีเมลหากต้องยืนยัน',signed:'เข้าสู่ระบบแล้ว'}};
const UI={en:{'Search':'Search','Property Modelling':'Property Modelling','Bioswale Impact Report':'Bioswale Impact Report','Status':'Status','Results':'Results','Swales Explained':'Swales Explained','The Earthline Process':'The Earthline Process','DATA':'DATA','CONTACT':'CONTACT','LOGIN':'LOGIN','DONATE':'DONATE','MERCHANDISE':'MERCH','RUN ANALYSIS':'RUN ANALYSIS','RUN ANALYSIS FIRST':'RUN ANALYSIS FIRST','Recharge Potential':'Recharge Potential','Average yearly rainfall:':'Average yearly rainfall:','Earthline analyzes slope and water paths to identify optimum aquifer recharge locations — in any location.':'Earthline analyzes slope and water paths to identify optimum aquifer recharge locations — in any location.','All sites need to be verified by a professional landscape expert.':'All sites need to be verified by a professional landscape expert.','Managed groundwater context • regional and well evidence':'Managed groundwater context • regional and well evidence','Search a location':'Search a location'},es:{'Search':'Buscar','Property Modelling':'Modelado de propiedad','Bioswale Impact Report':'Informe de impacto de bioswales','Status':'Estado','Results':'Resultados','Swales Explained':'Bioswales explicados','The Earthline Process':'El proceso Earthline','DATA':'DATOS','CONTACT':'CONTACTO','LOGIN':'INICIAR SESIÓN','DONATE':'DONAR','MERCHANDISE':'PRODUCTOS','RUN ANALYSIS':'EJECUTAR ANÁLISIS','RUN ANALYSIS FIRST':'EJECUTE EL ANÁLISIS PRIMERO','Recharge Potential':'Potencial de recarga','Average yearly rainfall:':'Precipitación media anual:','Earthline analyzes slope and water paths to identify optimum aquifer recharge locations — in any location.':'Earthline analiza la pendiente y las rutas del agua para identificar ubicaciones óptimas de recarga de acuíferos — en cualquier lugar.','All sites need to be verified by a professional landscape expert.':'Todos los sitios deben ser verificados por un profesional del paisaje.','Managed groundwater context • regional and well evidence':'Contexto de aguas subterráneas gestionado • evidencia regional y de pozos','Search a location':'Buscar una ubicación'},vi:{'Search':'Tìm kiếm','Property Modelling':'Mô hình hóa khu đất','Bioswale Impact Report':'Báo cáo tác động rãnh sinh học','Status':'Trạng thái','Results':'Kết quả','Swales Explained':'Giải thích rãnh sinh học','The Earthline Process':'Quy trình Earthline','DATA':'DỮ LIỆU','CONTACT':'LIÊN HỆ','LOGIN':'ĐĂNG NHẬP','DONATE':'ỦNG HỘ','MERCHANDISE':'SẢN PHẨM','RUN ANALYSIS':'CHẠY PHÂN TÍCH','RUN ANALYSIS FIRST':'CHẠY PHÂN TÍCH TRƯỚC','Recharge Potential':'Tiềm năng bổ cập','Average yearly rainfall:':'Lượng mưa trung bình năm:','Earthline analyzes slope and water paths to identify optimum aquifer recharge locations — in any location.':'Earthline phân tích độ dốc và đường đi của nước để xác định vị trí tối ưu cho bổ cập tầng chứa nước — ở bất kỳ nơi nào.','All sites need to be verified by a professional landscape expert.':'Mọi địa điểm cần được chuyên gia cảnh quan xác minh.','Managed groundwater context • regional and well evidence':'Bối cảnh nước ngầm được quản lý • bằng chứng khu vực và giếng','Search a location':'Tìm kiếm địa điểm'},th:{'Search':'ค้นหา','Property Modelling':'การจำลองพื้นที่','Bioswale Impact Report':'รายงานผลกระทบร่องชีวภาพ','Status':'สถานะ','Results':'ผลลัพธ์','Swales Explained':'คำอธิบายร่องชีวภาพ','The Earthline Process':'กระบวนการ Earthline','DATA':'ข้อมูล','CONTACT':'ติดต่อ','LOGIN':'เข้าสู่ระบบ','DONATE':'บริจาค','MERCHANDISE':'สินค้า','RUN ANALYSIS':'เรียกใช้การวิเคราะห์','RUN ANALYSIS FIRST':'เรียกใช้การวิเคราะห์ก่อน','Recharge Potential':'ศักยภาพการเติมน้ำ','Average yearly rainfall:':'ปริมาณฝนเฉลี่ยต่อปี:','Earthline analyzes slope and water paths to identify optimum aquifer recharge locations — in any location.':'Earthline วิเคราะห์ความลาดชันและเส้นทางน้ำเพื่อระบุตำแหน่งที่เหมาะสมที่สุดสำหรับการเติมน้ำลงชั้นหินอุ้มน้ำ — ในทุกพื้นที่','All sites need to be verified by a professional landscape expert.':'ทุกพื้นที่ควรได้รับการตรวจสอบโดยผู้เชี่ยวชาญด้านภูมิทัศน์','Managed groundwater context • regional and well evidence':'บริบทน้ำใต้ดินที่จัดการ • หลักฐานระดับภูมิภาคและบ่อ','Search a location':'ค้นหาสถานที่'}};
const BASE_TEXT=Object.keys(UI.en);const t=()=>TXT[lang()]||TXT.en;
function normalizeText(s){return String(s||'').replace(/\s+/g,' ').trim()}
function reverseText(){const r=new Map();for(const base of BASE_TEXT){r.set(normalizeText(base).toLowerCase(),base);for(const d of Object.values(UI))r.set(normalizeText(d[base]||'').toLowerCase(),base)}return r}
function translateVisibleText(){const dict=UI[lang()]||UI.en,rev=reverseText();try{const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;while((n=walker.nextNode())){const raw=n.nodeValue||'',norm=normalizeText(raw);if(!norm)continue;const base=rev.get(norm.toLowerCase());if(!base||!dict[base]||norm===dict[base])continue;const lead=(raw.match(/^\s*/)||[''])[0],trail=(raw.match(/\s*$/)||[''])[0];n.nodeValue=lead+dict[base]+trail}}catch(_){}for(const el of document.querySelectorAll('input[placeholder],textarea[placeholder]')){const norm=normalizeText(el.getAttribute('placeholder'));const base=rev.get(norm.toLowerCase());if(base&&dict[base])el.setAttribute('placeholder',dict[base])}}
function scheduleTranslation(){for(const ms of [0,80,260,700,1400])setTimeout(translateVisibleText,ms)}
function showToast(msg){let e=document.getElementById('earthlineToast16872');if(!e){e=document.createElement('div');e.id='earthlineToast16872';document.body.appendChild(e)}e.textContent=msg;e.classList.add('show');clearTimeout(e._tm);e._tm=setTimeout(()=>e.classList.remove('show'),3600)}
function modal(){let m=document.getElementById('earthlineAccountModal16872');if(m)return m;m=document.createElement('div');m.id='earthlineAccountModal16872';m.innerHTML='<div class="earthline-launch-card-16872"><button class="earthline-launch-close-16872" aria-label="Close">×</button><h2></h2><div class="earthline-account-state-16872"></div><div class="earthline-account-tabs-16872"><button data-mode="login"></button><button data-mode="create"></button></div><form class="earthline-account-form-16872"><label class="earthline-email-row-16872"><span class="e"></span><input name="email" type="email" autocomplete="email" required></label><label class="earthline-user-row-16872"><span class="u"></span><input name="username" autocomplete="username"></label><label><span class="p"></span><input name="password" type="password" autocomplete="current-password" required></label><button type="submit" class="earthline-account-submit-16872"></button></form><button class="earthline-signout-16872" hidden></button><div class="earthline-quota-16872"></div><div class="earthline-account-message-16872"></div></div>';document.body.appendChild(m);m.querySelector('.earthline-launch-close-16872').onclick=()=>m.classList.remove('open');m.addEventListener('click',e=>{if(e.target===m)m.classList.remove('open')});m.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{m.dataset.mode=b.dataset.mode;renderAccount()});m.querySelector('.earthline-signout-16872').onclick=async()=>{await signOut();showToast(t().logout)};m.querySelector('form').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.currentTarget),mode=m.dataset.mode||'login',msg=m.querySelector('.earthline-account-message-16872'),d=t();try{msg.textContent='';if(mode==='create'){const out=await createAccount(f.get('username'),f.get('email'),f.get('password'));msg.textContent=out.session?d.signed:d.created}else{await signIn(f.get('email'),f.get('password'));msg.textContent=d.signed}}catch(err){msg.textContent=err.message||String(err)}};return m}
function renderAccount(){const m=modal(),d=t(),q=quota(),create=(m.dataset.mode||'login')==='create';m.querySelector('h2').textContent=d.title;m.querySelector('[data-mode="login"]').textContent=d.in;m.querySelector('[data-mode="create"]').textContent=d.get;m.querySelector('.u').textContent=d.user;m.querySelector('.e').textContent=d.email;m.querySelector('.p').textContent=d.pass;m.querySelector('.earthline-user-row-16872').hidden=!create;m.querySelector('[name="username"]').required=create;m.querySelector('.earthline-account-submit-16872').textContent=create?d.get:d.in;m.querySelector('.earthline-signout-16872').textContent=d.logout;m.querySelector('.earthline-signout-16872').hidden=!q.signed;m.querySelector('.earthline-account-state-16872').textContent=q.signed?(d.in+': '+(q.user||d.email)):d.guest;m.querySelector('.earthline-quota-16872').textContent=d.allow+': '+q.remaining+' of '+q.daily+' remaining today';const L=document.getElementById('earthlineLaunchLogin16872'),D=document.getElementById('earthlineLaunchDonate16872'),M=document.getElementById('earthlineLaunchMerch16872');if(L){L.textContent=d.login;L.setAttribute('aria-label',d.login)}if(D){D.textContent=d.donate;D.setAttribute('aria-label',d.donate)}if(M){M.textContent=d.merch;M.setAttribute('aria-label',d.merch)}scheduleTranslation()}
function syncLanguageFromTarget(target){const sel=target?.closest?.('select#earthlineLanguage16488');if(!sel)return;const code=selectedLanguageM6();if(code===launchLangOverride&&document.documentElement.lang===code)return;launchLangOverride=code;if(document.documentElement.lang!==code)document.documentElement.lang=code;track('language_change',{language:code});renderAccount();scheduleTranslation()}
function updateQuotaText(){if(document.getElementById('earthlineAccountModal16872'))renderAccount()}
function openAccount(mode='login'){const m=modal();m.dataset.mode=mode;m.classList.add('open');track(mode==='create'?'account_create_open':'login_open');renderAccount();setTimeout(()=>m.querySelector('input:not([hidden])')?.focus(),40)}
function donateTarget(){try{return String(window.EARTHLINE_DONATE_URL_16872||localStorage.getItem('earthlineDonateUrl16872')||'https://www.zeffy.com/en-US/donation-form/donate-to-change-lives-25645')}catch(_){return String(window.EARTHLINE_DONATE_URL_16872||'https://www.zeffy.com/en-US/donation-form/donate-to-change-lives-25645')}}
function donate(){track('donate_click');const u=donateTarget();if(u){window.open(u,'_blank','noopener');return}window.open('donate.html','_blank','noopener')}
function installRail(){if(document.getElementById('earthlineLaunchLogin16872'))return;const rail=document.getElementById('earthlineRail16188');const contact=document.getElementById('earthlineRailContact16512');const host=rail||contact?.parentElement||document.body;const mk=(id,txt)=>{const b=document.createElement('button');b.id=id;b.type='button';b.className=(rail?'el-rail-control-16188 ':'')+'earthline-launch-rail-btn-16872';b.textContent=txt;b.setAttribute('aria-label',txt);return b};const L=mk('earthlineLaunchLogin16872',t().login),D=mk('earthlineLaunchDonate16872',t().donate),M=mk('earthlineLaunchMerch16872',t().merch);L.onclick=()=>openAccount('login');D.onclick=donate;M.onclick=()=>{track('merch_click');window.open('merchandise.html','_blank','noopener')};if(rail){rail.append(L,D,M)}else if(contact){host.append(L,D,M)}else{const wrap=document.createElement('div');wrap.id='earthlineLaunchFallbackRail16872';wrap.append(L,D,M);document.body.appendChild(wrap)}renderAccount()}
async function loadConfig(){try{const r=await rawFetch(CONFIG_URL+'?v=16877',{cache:'no-store'});if(!r.ok)throw new Error('config');const j=await r.json();config={...FALLBACK,...j,paidSearchEnabled:false,guestDaily:0,accountDaily:0,hardDailyPerBrowser:0,failClosed:true};configReady=true}catch(_){config={...FALLBACK};configReady=true}updateQuotaText()}
const tq=[];let tt=null,tf=false,analysisStarted=0,sessionStarted=performance.now();
function telemetrySession(){try{let v=sessionStorage.getItem(keys.telemetry);if(!v){v='t_'+(crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2));sessionStorage.setItem(keys.telemetry,v)}return v}catch(_){return 't_'+Date.now().toString(36)+Math.random().toString(36).slice(2)}}
const telemetrySessionKey=telemetrySession();
function cleanProps(v){if(!v||typeof v!=='object'||Array.isArray(v))return{};const out={};const blocked=/(address|street|query|search|latitude|longitude|gps|email|phone|credential|password|token|cookie|username|referrer|ip|private|full_text)/i;for(const [k,val] of Object.entries(v)){if(blocked.test(k)||Object.keys(out).length>=20)continue;if(val==null||typeof val==='boolean'||typeof val==='number')out[k]=val;else if(typeof val==='string')out[k]=val.slice(0,120)}return out}
async function flushTelemetry(keepalive=false){if(tf||!tq.length||!rawFetch)return;tf=true;const batch=tq.splice(0,Math.min(30,tq.length));try{const r=await rawFetch(TELEMETRY_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({session_key:telemetrySessionKey,events:batch}),cache:'no-store',credentials:'omit',keepalive:!!keepalive});if(!r.ok&&r.status>=500&&tq.length<60)tq.unshift(...batch)}catch(_){if(tq.length<60)tq.unshift(...batch)}finally{tf=false;if(tq.length&&!tt)tt=setTimeout(()=>{tt=null;flushTelemetry(false)},5000)}}
function track(event_name,properties={}){if(!/^[a-z0-9_]{2,64}$/.test(String(event_name||'')))return;const e={event_name:String(event_name),occurred_at:new Date().toISOString(),session_key:telemetrySessionKey,page_path:location.pathname,build:BUILD,language:lang(),properties:cleanProps(properties)};for(const k of ['mode','success','duration_ms','metric_name','metric_value','error_class','jurisdiction','country_code','state_code'])if(Object.prototype.hasOwnProperty.call(properties,k))e[k]=properties[k];tq.push(e);if(tq.length>=10)flushTelemetry(false);else if(!tt)tt=setTimeout(()=>{tt=null;flushTelemetry(false)},5000)}
function installTelemetry(){track('session_start');track('page_view');document.addEventListener('click',e=>{const el=e.target?.closest?.('a,button,[role="button"]');if(!el)return;const id=String(el.id||'');const label=normalizeText(el.getAttribute?.('aria-label')||el.textContent||'').toLowerCase();if(id==='earthlineRailSearch16188')track('search_panel_click');else if(id==='earthlineRailMenu16188')track('menu_click');else if(id==='earthlineRailContact16512'||/^mailto:/i.test(el.getAttribute?.('href')||''))track('contact_click');else if(id==='earthlineVermontReport16149'||label.includes('bioswale impact report')||label.includes('informe de impacto')||label.includes('báo cáo tác động')||label.includes('รายงานผลกระทบ'))track('report_open');else if(label==='data'||label==='datos'||label==='dữ liệu'||label==='ข้อมูล')track('data_open');else if(label.includes('swales explained')||label.includes('bioswales explicados')||label.includes('rãnh sinh học')||label.includes('ร่องชีวภาพ'))track('swales_explained_open');else if(label.includes('earthline process')||label.includes('proceso earthline')||label.includes('quy trình earthline')||label.includes('กระบวนการ earthline'))track('process_open');if(['runBtn','runBtnSide','earthlineMapRun15970','earthlineMapRun16020','earthlineDeclareProperty16169'].includes(id)){analysisStarted=performance.now();track(id==='earthlineDeclareProperty16169'?'property_analysis_start':'regional_analysis_start',{mode:id==='earthlineDeclareProperty16169'?'property':'regional'})}},{capture:true,passive:true});document.addEventListener('earthline:analysis-complete',e=>{const raw=String(e?.detail?.tier||e?.detail?.mode||'regional').toLowerCase();const mode=raw.includes('property')?'property':'regional';track(mode+'_analysis_success',{mode,success:true,duration_ms:analysisStarted?performance.now()-analysisStarted:null});analysisStarted=0},{passive:true});window.addEventListener('error',e=>track('js_error',{error_class:String(e?.error?.name||'Error').slice(0,80)}));window.addEventListener('unhandledrejection',e=>track('unhandled_rejection',{error_class:String(e?.reason?.name||'PromiseRejection').slice(0,80)}));try{const nav=performance.getEntriesByType('navigation')[0];if(nav){track('web_vital',{metric_name:'TTFB',metric_value:Math.max(0,nav.responseStart-nav.requestStart)});track('navigation_timing',{duration_ms:nav.duration})}}catch(_){}try{new PerformanceObserver(list=>{for(const e of list.getEntries())if(e.name==='first-contentful-paint')track('web_vital',{metric_name:'FCP',metric_value:e.startTime})}).observe({type:'paint',buffered:true})}catch(_){}try{new PerformanceObserver(list=>{const a=list.getEntries(),e=a[a.length-1];if(e)track('web_vital',{metric_name:'LCP',metric_value:e.startTime})}).observe({type:'largest-contentful-paint',buffered:true})}catch(_){}let cls=0;try{new PerformanceObserver(list=>{for(const e of list.getEntries())if(!e.hadRecentInput)cls+=e.value}).observe({type:'layout-shift',buffered:true})}catch(_){}window.addEventListener('pagehide',()=>{track('web_vital',{metric_name:'CLS',metric_value:cls});track('session_end',{duration_ms:performance.now()-sessionStarted});flushTelemetry(true)},{once:true});document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flushTelemetry(true)})}
function earthlineNzOverlayHitPass16914(){
  try{
    const pkg=window.EARTHLINE_ACTIVE_COUNTRY_PACKAGE_16845||null;
    const code=String(pkg?.countryCode||pkg?.location?.countryCode||'').toLowerCase();
    const name=String(pkg?.location?.name||pkg?.name||'').trim().toLowerCase();
    const query=String(window.EARTHLINE_LAST_LIVE_REGIONAL_RUN_15970?.query||'').trim().toLowerCase();
    const nz=(code==='nz'||code==='nzl'||name==='new zealand'||query==='new zealand');
    let style=document.getElementById('earthlineNzOverlayHitPass16914');
    const hits=document.querySelectorAll('#earthlineRegionalVectorOverlay16020 .earthline-swale-hit-16070');
    if(nz){
      if(!style){
        style=document.createElement('style');
        style.id='earthlineNzOverlayHitPass16914';
        style.textContent='#earthlineRegionalVectorOverlay16020{pointer-events:none!important;}';
        (document.head||document.documentElement).appendChild(style);
      }
      hits.forEach(el=>{
        if(!el.dataset.earthlinePrevPointer16914)el.dataset.earthlinePrevPointer16914=el.style.pointerEvents||'__empty__';
        el.style.setProperty('pointer-events','none','important');
      });
      window.EARTHLINE_NZ_OVERLAY_HIT_PASS_16914=true;
    }else{
      if(style)style.remove();
      hits.forEach(el=>{
        const prev=el.dataset.earthlinePrevPointer16914;
        if(prev){
          if(prev==='__empty__')el.style.removeProperty('pointer-events');
          else el.style.pointerEvents=prev;
          delete el.dataset.earthlinePrevPointer16914;
        }
      });
      window.EARTHLINE_NZ_OVERLAY_HIT_PASS_16914=false;
    }
  }catch(_){}
}
function earthlineVancouverVisibleContext16916(){
  try{
    const q=String(window.EARTHLINE_LAST_LIVE_REGIONAL_RUN_15970?.query||'').trim().toLowerCase();
    const active=/vancouver\s+island/.test(q);
    let style=document.getElementById('earthlineVancouverVisibleContext16916');
    if(active){
      if(!style){
        style=document.createElement('style');
        style.id='earthlineVancouverVisibleContext16916';
        style.textContent=`
#earthlineRegionalVectorOverlay16020 [data-layer="directional-water-paths"] > path[stroke^="rgba(0,18,29"]{
  stroke-width:5px!important;opacity:.92!important
}
#earthlineRegionalVectorOverlay16020 [data-layer="directional-water-paths"] > path[stroke^="rgba(37,200,255"]{
  stroke-width:3px!important;opacity:1!important
}
#earthlineRegionalVectorOverlay16020 [data-layer="directional-water-paths"] > g{
  opacity:1!important
}
`;
        (document.head||document.documentElement).appendChild(style);
      }
      const m=(typeof earthlineMap!=='undefined'&&earthlineMap)||null;
      if(m){
        const apply=()=>{
          try{
            if(m.getLayer('el-live-aquifer-fill-15970')){
              m.setLayoutProperty('el-live-aquifer-fill-15970','visibility','visible');
              m.setPaintProperty('el-live-aquifer-fill-15970','fill-color','#ff8c20');
              m.setPaintProperty('el-live-aquifer-fill-15970','fill-opacity',0.42);
              m.moveLayer('el-live-aquifer-fill-15970');
            }
            if(m.getLayer('el-live-aquifer-line-15970')){
              m.setLayoutProperty('el-live-aquifer-line-15970','visibility','visible');
              m.setPaintProperty('el-live-aquifer-line-15970','line-color','#ff9c21');
              m.setPaintProperty('el-live-aquifer-line-15970','line-width',4.2);
              m.setPaintProperty('el-live-aquifer-line-15970','line-opacity',1);
              m.moveLayer('el-live-aquifer-line-15970');
            }
            if(m.getLayer('el-live-flow-casing-15970')){m.setLayoutProperty('el-live-flow-casing-15970','visibility','visible');m.moveLayer('el-live-flow-casing-15970');}
            if(m.getLayer('el-live-flow-line-15970')){
              m.setLayoutProperty('el-live-flow-line-15970','visibility','visible');
              m.setPaintProperty('el-live-flow-line-15970','line-color','#25c8ff');
              m.setPaintProperty('el-live-flow-line-15970','line-width',['interpolate',['linear'],['zoom'],4,4.5,7,6,10,8]);
              m.setPaintProperty('el-live-flow-line-15970','line-opacity',1);
              m.moveLayer('el-live-flow-line-15970');
            }
            if(m.getLayer('el-live-flow-arrow-15970')){m.setLayoutProperty('el-live-flow-arrow-15970','visibility','visible');m.moveLayer('el-live-flow-arrow-15970');}
          }catch(_){}
        };
        apply();setTimeout(apply,300);setTimeout(apply,1200);setTimeout(apply,3000);
      }
      window.EARTHLINE_VANCOUVER_VISIBLE_CONTEXT_16916=true;
    }else{
      if(style)style.remove();
      window.EARTHLINE_VANCOUVER_VISIBLE_CONTEXT_16916=false;
    }
  }catch(_){}
}
function install(){installRail();modal();renderAccount();refreshSessionIfNeeded();earthlineVancouverVisibleContext16916();earthlineNzOverlayHitPass16914();document.addEventListener('change',e=>{syncLanguageFromTarget(e.target);earthlineNzOverlayHitPass16914()},true);document.addEventListener('click',e=>{syncLanguageFromTarget(e.target);earthlineNzOverlayHitPass16914()},true);document.addEventListener('pointerover',e=>{try{if(e.target?.closest?.('#earthlineRegionalVectorOverlay16020'))earthlineNzOverlayHitPass16914()}catch(_){}},true);document.addEventListener('earthline:analysis-complete',()=>{earthlineNzOverlayHitPass16914();setTimeout(earthlineNzOverlayHitPass16914,250)},{passive:true});document.addEventListener('earthline:analysis-complete',()=>{earthlineVancouverVisibleContext16916();setTimeout(earthlineVancouverVisibleContext16916,300);setTimeout(earthlineVancouverVisibleContext16916,1500)},{passive:true});new MutationObserver(()=>{const raw=String(document.documentElement.lang||'').trim().toLowerCase(),current=approvedLanguageM6(raw)||selectedLanguageM6();if(raw!==current)document.documentElement.lang=current;if(current!==launchLangOverride){launchLangOverride=current;renderAccount();scheduleTranslation()}}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});if(!approvedLanguageM6(document.documentElement.lang))document.documentElement.lang=selectedLanguageM6();loadConfig();scheduleTranslation();installTelemetry();document.documentElement.dataset.earthlineLaunch16872='ready'}
window.EARTHLINE_LAUNCH_16872={build:BUILD,quota,consumePaidSearch,createAccount,signIn,signOut,openAccount,donateTarget,limits:()=>({...config}),isConfiguredDonation:()=>!!donateTarget(),translateVisibleText,centralClaim,track,refreshSessionIfNeeded};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();



/* EARTHLINE 16962 — preserve jurisdiction name in Property report identity.
   Presentation identity only; no hydrology, geometry, ranking, exclusions, search or science changes. */
(function installPropertyReportJurisdiction16962(){
  function install(){
    const original=window.earthlinePublishDisplayedRun16151;
    if(typeof original!=='function'||original.__earthline16962)return false;
    const wrapped=function(snapshot){
      let out=snapshot;
      try{
        const tier=String(snapshot?.tier||snapshot?.mode||'').toLowerCase();
        const pkg=window.EARTHLINE_LAST_ATOMIC_STATE_PACKAGE_16556||null;
        const state=String(pkg?.identity?.name||pkg?.location?.name||'').trim();
        if(tier==='property'&&state){
          const c=snapshot?.center||{},lat=Number(c.lat),lng=Number(c.lng);
          const coord=Number.isFinite(lat)&&Number.isFinite(lng)?lat.toFixed(5)+', '+lng.toFixed(5):String(snapshot?.query||'').replace(/^20-acre project area at\s*/i,'');
          const us=String(pkg?.identity?.countryCode||'').toLowerCase()==='us';
          out=Object.assign({},snapshot,{
            jurisdictionName:state,
            query:'20-acre project area · '+state+(us?' · USA':'')+(coord?' · '+coord:'')
          });
        }
      }catch(_){}
      return original.call(this,out);
    };
    wrapped.__earthline16962=true;
    wrapped.__earthline16962Original=original;
    window.earthlinePublishDisplayedRun16151=wrapped;
    window.EARTHLINE_PROPERTY_REPORT_IDENTITY_OWNER_16962='displayed-run-publication';
    return true;
  }
  const boot=()=>{if(install())return;for(const ms of [50,180,500,1200])setTimeout(install,ms)};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

/* EARTHLINE REPORT RENDER OWNER 16960: index.html mapSvg */
window.EARTHLINE_REPORT_RENDER_OWNER_16960='index-mapSvg';

})();
/* EARTHLINE_PROCESS_RAIL_VISIBILITY_16997 — presentation only; no engine ownership. */
(function(){
  if(document.getElementById('earthlineProcessRailHide16997'))return;
  const style=document.createElement('style');
  style.id='earthlineProcessRailHide16997';
  style.textContent=`
body:has(#earthlineProcessPage16265.open) #earthlineLaunchLogin16872,
body:has(#earthlineProcessPage16265.open) #earthlineLaunchDonate16872,
body:has(#earthlineProcessPage16265.open) #earthlineLaunchMerch16872,
body:has(#earthlineSwalesPage16125.open) #earthlineLaunchLogin16872,
body:has(#earthlineSwalesPage16125.open) #earthlineLaunchDonate16872,
body:has(#earthlineSwalesPage16125.open) #earthlineLaunchMerch16872{
  display:none!important;
  visibility:hidden!important;
  pointer-events:none!important;
}`;
  (document.head||document.documentElement).appendChild(style);
})();


/* EARTHLINE_POSTHOG_WEB_ANALYTICS_17002
   Approved production instrumentation only.
   No hydrology, map, report, search, authentication, or presentation ownership. */
(function installEarthlinePostHog17002(){
  if(window.EARTHLINE_POSTHOG_17002)return;
  window.EARTHLINE_POSTHOG_17002={state:'loading',installedAt:new Date().toISOString()};
  try{
    const script=document.createElement('script');
    script.async=true;
    script.src='https://us.i.posthog.com/static/1/array.js';
    script.crossOrigin='anonymous';
    script.onload=function(){
      try{
        if(!window.posthog||typeof window.posthog.init!=='function')throw new Error('PostHog SDK unavailable after load');
        window.posthog.init('phc_ycTX68j6gPMpvd5TPjZrQJnm2fGHwcnaQ3Dvx4Rq66FU',{
          api_host:'https://us.i.posthog.com',
          person_profiles:'identified_only',
          capture_pageview:true,
          capture_pageleave:true,
          autocapture:true,
          disable_session_recording:true
        });
        window.EARTHLINE_POSTHOG_17002.state='ready';
      }catch(err){
        window.EARTHLINE_POSTHOG_17002.state='init-error';
        window.EARTHLINE_POSTHOG_17002.error=String(err&&err.message||err);
      }
    };
    script.onerror=function(){
      window.EARTHLINE_POSTHOG_17002.state='load-error';
    };
    (document.head||document.documentElement).appendChild(script);
  }catch(err){
    window.EARTHLINE_POSTHOG_17002.state='install-error';
    window.EARTHLINE_POSTHOG_17002.error=String(err&&err.message||err);
  }
})();


/* EARTHLINE_CROSSHAIR_MOVE_HINT_17093
   Temporary V1 launch guidance only.
   Shows once per page load after the first Regional publication.
   No map, crosshair, hydrology, Property, or science ownership changes. */
(function installEarthlineCrosshairMoveHint17093(){
  if(window.EARTHLINE_CROSSHAIR_MOVE_HINT_17093)return;
  let shownThisLoad=false;
  function remove(){try{document.getElementById('earthlineCrosshairMoveHint17093')?.remove()}catch(_){}}
  function show(){
    if(shownThisLoad||document.getElementById('earthlineCrosshairMoveHint17093'))return;
    shownThisLoad=true;
    const box=document.createElement('div');
    box.id='earthlineCrosshairMoveHint17093';
    box.setAttribute('role','status');
    box.innerHTML='<span>Place hand cursor over bare land to move map.</span><button type="button" aria-label="Dismiss crosshair movement hint">GOT IT</button>';
    box.querySelector('button')?.addEventListener('click',remove,{once:true});
    document.body.appendChild(box);
  }
  try{
    const style=document.createElement('style');
    style.id='earthlineCrosshairMoveHint17093Style';
    style.textContent=`
#earthlineCrosshairMoveHint17093{
  position:fixed!important;
  left:50%!important;
  top:calc(50% - 54px)!important;
  transform:translateX(-50%)!important;
  z-index:2147482900!important;
  display:flex!important;
  align-items:center!important;
  gap:8px!important;
  max-width:min(350px,calc(100vw - 32px))!important;
  padding:6px 9px 6px 11px!important;
  border:1px solid rgba(78,201,255,.72)!important;
  border-radius:10px!important;
  background:rgba(8,24,34,.96)!important;
  color:#f4fbff!important;
  box-shadow:0 8px 24px rgba(0,0,0,.34)!important;
  font:800 11px/1.15 system-ui,-apple-system,"Segoe UI",sans-serif!important;
  text-align:center!important;
  pointer-events:auto!important;
}
#earthlineCrosshairMoveHint17093 button{
  appearance:none!important;
  border:1px solid rgba(255,255,255,.42)!important;
  border-radius:8px!important;
  background:rgba(255,255,255,.08)!important;
  color:#fff!important;
  padding:5px 7px!important;
  font:900 10px/1 system-ui,-apple-system,"Segoe UI",sans-serif!important;
  cursor:pointer!important;
  white-space:nowrap!important;
}
@media(max-width:760px){
  #earthlineCrosshairMoveHint17093{
    top:calc(50% - 48px)!important;
    max-width:min(310px,calc(100vw - 24px))!important;
    font-size:10.5px!important;
  }
}
`;
    (document.head||document.documentElement).appendChild(style);
  }catch(_){}
  document.addEventListener('earthline:analysis-complete',e=>{
    const raw=String(e?.detail?.tier||e?.detail?.mode||'regional').toLowerCase();
    if(raw.includes('property')){remove();return;}
    show();
  },{passive:true});
  document.addEventListener('click',e=>{
    const target=e.target?.closest?.('[aria-label^="Open details for A"],[aria-label^="Open details for B"],[aria-label^="Open details for C"],.earthline-swale-hit-16070,.earthline-swale-label-16149');
    if(target)remove();
  },true);
  document.addEventListener('earthline:analysis-start',e=>{const t=String(e?.detail?.tier||e?.detail?.mode||'').toLowerCase();if(t.includes('property'))remove()},{passive:true});
  // End onboarding when the user starts moving the map or selects Property.
  document.addEventListener('pointerdown',e=>{
    if(e.target?.closest?.('.mapboxgl-canvas,#earthlineDeclareProperty16169'))remove();
  },{capture:true,passive:true});
  window.EARTHLINE_CROSSHAIR_MOVE_HINT_17093={state:'ready',show,remove,oncePerPageLoad:true,dismissOnCorridorDetail:true};
})();

// Mobile map-first presentation. Replace the existing phone panel guard in place.
(function earthlinePhoneMapVisibility20261128(){
  if(window.EARTHLINE_PHONE_MAP_VISIBILITY_20261128)return;
  const query='(max-width:760px), (max-height:600px) and (pointer:coarse)';
  const mq=window.matchMedia(query);
  const phone=()=>mq.matches;
  const root=document.documentElement, panelClass='earthline-panel-open-16188';
  let manuallyOpened=false;
  const style=document.createElement('style');
  style.id='earthlinePhoneMapVisibilityStyle20261206';
  style.textContent=`
@media ${query}{
  :root{--el-rail-16188:60px;--el-panel-16188:min(330px,calc(100vw - 60px))}
  html.earthline-panel-open-16188 .main{left:var(--el-rail-16188)!important}
  #earthlinePanel16188{width:min(420px,calc(100vw - var(--el-rail-16188)))!important;max-width:calc(100vw - var(--el-rail-16188));box-sizing:border-box}
   /* 2026-12-09: map-first responsive viewport, no old stacked desktop grid. */
   html,body{height:100%!important;overflow:hidden!important}
   .main,html.earthline-panel-open-16188 .main{position:fixed!important;top:0!important;bottom:0!important;left:60px!important;right:0!important;width:calc(100vw - 60px)!important;height:100dvh!important;min-height:0!important;display:block!important;padding:0!important;overflow:hidden!important}
   .main>.center,.main .center{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;min-height:0!important;margin:0!important}
   #mapboxBase,#mapboxBase .mapboxgl-map,#mapboxBase .mapboxgl-canvas-container,#mapboxBase .mapboxgl-canvas{width:100%!important;height:100%!important;max-width:none!important}
   /* 2026-12-10: resolve inline-stylesheet precedence. The live phone panel is a bottom sheet,
     not the old full-height sidebar. Its map stays usable when search is open. */
  #earthlinePanel16188{
    position:fixed!important;top:auto!important;bottom:0!important;left:60px!important;right:0!important;
    width:calc(100vw - 60px)!important;max-width:calc(100vw - 60px)!important;
    height:min(42dvh,420px)!important;max-height:42dvh!important;min-height:0!important;
    display:flex!important;flex-direction:column!important;overflow:hidden!important;
    border-radius:16px 16px 0 0!important;z-index:2300!important;
    transition:transform .2s ease!important;
    box-shadow:0 -8px 30px rgba(0,0,0,.3)!important;
  }
  html.earthline-panel-open-16188 #earthlinePanel16188{
    transform:translateY(0)!important;visibility:visible!important;pointer-events:auto!important;
  }
  html:not(.earthline-panel-open-16188) #earthlinePanel16188{
    transform:translateY(110%)!important;visibility:hidden!important;pointer-events:none!important;
  }
  #earthlinePanelBody16188{flex:1 1 auto!important;min-height:0!important;overflow-y:auto!important}
  #earthlinePanelHeader16188{flex:0 0 auto!important;min-height:48px!important}


  html:not(.earthline-panel-open-16188) #earthlinePanel16188{visibility:hidden!important;pointer-events:none!important}
  #earthlineRail16188{box-sizing:border-box;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;padding-top:max(10px,env(safe-area-inset-top));padding-bottom:max(10px,env(safe-area-inset-bottom));gap:8px}
  #earthlineRail16188 .el-rail-control-16188{flex-shrink:0;width:52px;height:48px;box-sizing:border-box}
  #earthlinePanelBody16188{padding:0 12px max(26px,env(safe-area-inset-bottom));overscroll-behavior:contain}
  #earthlinePanelClose16188{width:44px;height:44px;right:8px;top:max(6px,env(safe-area-inset-top))}
  #earthlinePanelHeader16188{height:max(48px,calc(env(safe-area-inset-top) + 48px));min-height:max(48px,calc(env(safe-area-inset-top) + 48px))}
  #earthlinePanelBrand16201 .mantra-primary{white-space:normal!important;transform:none!important}
  #earthlineSearchSlot16188 #runBtn,#earthlineDeclareProperty16169{height:auto!important;min-height:44px!important;max-height:none!important;padding:6px 8px!important}
  #earthlineSearchSlot16188 input{font-size:16px!important;min-width:0!important}
  html.earthline-panel-open-16188 #earthlineCrosshairMoveHint17093,html.earthline-panel-open-16188 #earthlineCorridorTip16248{visibility:hidden!important;pointer-events:none!important}
}
`;
  /* Responsive map chrome: respect the actual rail/panel boundary without changing map data. */
  style.textContent+=`
html{--el-map-chrome-left:calc(var(--el-rail-16188,62px) + 10px)}
html.earthline-panel-open-16188{--el-map-chrome-left:calc(var(--el-rail-16188,62px) + var(--el-panel-16188,385px) + 10px)}
#earthlineSwaleLegend16050,#earthlineAquiferLegend16070,#earthlineDiagramLegend16080{
  left:var(--el-map-chrome-left)!important;right:auto!important;box-sizing:border-box!important;
  max-width:calc(100% - var(--el-map-chrome-left) - 12px)!important;
}
#earthlineRail16188{box-sizing:border-box}
#earthlineRail16188 #earthlineLaunchLogin16872{margin-top:auto!important}
#earthlineSwaleLegend16050{top:12px!important;min-height:32px;flex-wrap:wrap;gap:5px 8px}
#earthlineAquiferLegend16070{top:52px!important;min-height:28px}
#earthlineDiagramLegend16080{top:88px!important;min-height:30px}
#earthlineAquiferLegend16070 .el-aquifer-shape,#earthlineDiagramLegend16080 .el-diagram-icon,#earthlineSwaleLegend16050 .el-dot{flex-shrink:0}
#earthlineAquiferLegend16070 span:last-child{white-space:normal;overflow-wrap:anywhere;line-height:1.2}
@media ${query}{
  html,html.earthline-panel-open-16188{--el-map-chrome-left:calc(var(--el-rail-16188,60px) + 8px)}
  #earthlineSwaleLegend16050{top:max(8px,env(safe-area-inset-top))!important;max-width:calc(100% - var(--el-map-chrome-left) - 54px)!important;font-size:10px!important;gap:4px 7px;padding:5px 7px;min-height:30px}
  #earthlineSwaleLegend16050 strong{display:none!important}
  #earthlineSwaleLegend16050 .el-grade{gap:4px}
  #earthlineSwaleLegend16050 .el-dot{width:9px;height:9px}
  #earthlineAquiferLegend16070{top:calc(max(8px,env(safe-area-inset-top)) + 48px)!important;font-size:10px!important;padding:5px 7px}
  #earthlineDiagramLegend16080{top:calc(max(8px,env(safe-area-inset-top)) + 88px)!important;font-size:10px!important;padding:5px 7px}
  #earthlineRail16188 .earthline-launch-rail-btn-16872{position:static!important;inset:auto!important;transform:none!important;width:52px!important;min-width:52px!important;max-width:52px!important;height:48px!important;min-height:48px!important;padding:4px 2px!important;font-size:10px!important;letter-spacing:.025em!important}
  #earthlineRail16188 #earthlineLaunchLogin16872{margin-top:auto!important}
  #earthlineRailContact16512{width:52px!important;min-width:52px!important;max-width:52px!important;height:48px!important;min-height:48px!important;max-height:48px!important}
  #earthlineLaunchFallbackRail16872{left:0!important;width:var(--el-rail-16188)!important;max-width:var(--el-rail-16188)!important}
  #earthlineRail16188 #earthlineLaunchDonate16872,#earthlineRail16188 #earthlineLaunchMerch16872{margin:0!important}
}
@media(max-height:600px) and (pointer:coarse) and (min-width:700px){
  #earthlineSwaleLegend16050{max-width:240px!important}
  #earthlineAquiferLegend16070{left:calc(var(--el-map-chrome-left) + 248px)!important;top:8px!important;max-width:calc(100% - var(--el-map-chrome-left) - 310px)!important}
  #earthlineDiagramLegend16080{top:48px!important}
}
`;
  /* Single authoritative mobile viewport and drawer override. Earlier legacy
     inline styles must not be allowed to restore the desktop grid on phones. */
  style.textContent+=`
@media (max-width:760px), (max-height:600px) and (pointer:coarse) {
  html,body { width:100%!important; height:100%!important; min-height:0!important; overflow:hidden!important }
  body .main,html.earthline-panel-open-16188 body .main {
    position:fixed!important; display:block!important; box-sizing:border-box!important;
    left:60px!important;right:0!important;top:0!important;bottom:0!important;
    width:calc(100vw - 60px)!important;height:100dvh!important;min-height:0!important;
    max-width:none!important;margin:0!important;padding:0!important;overflow:hidden!important;
    grid-template-columns:none!important;grid-template-rows:none!important;
  }
  body .main>.center,body .main .center {
    position:absolute!important;inset:0!important;width:100%!important;
    height:100%!important;min-height:0!important;max-height:none!important;margin:0!important;
  }
  body #earthlinePanel16188 {
    position:fixed!important;top:auto!important;bottom:0!important;
    left:60px!important;right:0!important;width:calc(100vw - 60px)!important;
    max-width:calc(100vw - 60px)!important;height:min(44dvh,420px)!important;
    max-height:44dvh!important;min-height:0!important;display:flex!important;
    flex-direction:column!important;overflow:hidden!important;
    border-radius:16px 16px 0 0!important;z-index:2300!important;
  }
  html:not(.earthline-panel-open-16188) body #earthlinePanel16188 {
    transform:translateY(110%)!important;visibility:hidden!important;pointer-events:none!important;
  }
  html.earthline-panel-open-16188 body #earthlinePanel16188 {
    transform:translateY(0)!important;visibility:visible!important;pointer-events:auto!important;
  }
  body #earthlinePanelBody16188 {flex:1 1 auto!important;min-height:0!important;overflow-y:auto!important}
  body #earthlinePanelClose16188 {display:grid!important;visibility:visible!important;pointer-events:auto!important}
}
`;
  (document.head||root).appendChild(style);
  /* CSS layout changes require the Mapbox canvas to be remeasured, including
     rotation and the phone's collapsing address bar. */
  let resizeQueued=false;
  function resizeMap(){
    if(resizeQueued)return;
    resizeQueued=true;
    requestAnimationFrame(()=>{
      resizeQueued=false;
      if(!phone())return;
      try{
        const map=window.earthlineMap||(typeof earthlineMap!=='undefined'?earthlineMap:null);
        map?.resize?.();
      }catch(_){}
    });
  }
  window.addEventListener('resize',resizeMap,{passive:true});
  window.addEventListener('orientationchange',resizeMap,{passive:true});
  window.visualViewport?.addEventListener('resize',resizeMap,{passive:true});
  function collapse(){
    if(!phone()||manuallyOpened)return;
    if(root.classList.contains(panelClass)){
      root.classList.remove(panelClass);
      document.getElementById('earthlineRailSearch16188')?.classList.remove('active');
      setTimeout(()=>{try{(window.earthlineMap||(typeof earthlineMap!=='undefined'?earthlineMap:null))?.resize?.()}catch(_){}},240);
    }
  }
  function manualIntent(e){
    if(!phone())return;
    if(e.type==='keydown'&&e.key!=='Enter'&&e.key!==' ')return;
    if(e.target?.closest?.('#earthlineRailSearch16188'))manuallyOpened=!root.classList.contains(panelClass);
    else if(e.target?.closest?.('#earthlinePanelClose16188'))manuallyOpened=false;
  }
  document.addEventListener('click',manualIntent,true);
  document.addEventListener('keydown',manualIntent,true);
  document.addEventListener('earthline:analysis-complete',e=>{
    const tier=String(e?.detail?.tier||e?.detail?.mode||'').toLowerCase();
    if(phone()&&['property','regional','focus'].includes(tier)){
      manuallyOpened=false;
      const active=document.activeElement;
      if(active?.closest?.('#earthlinePanel16188'))active.blur?.();
      setTimeout(collapse,0);
    }
  },{passive:true});
  const observer=new MutationObserver(()=>{if(phone()&&!manuallyOpened&&root.classList.contains(panelClass))collapse()});
  observer.observe(root,{attributes:true,attributeFilter:['class']});
  function adoptLaunchControls(){
    const rail=document.getElementById('earthlineRail16188');
    if(!rail)return;
    const fallback=document.getElementById('earthlineLaunchFallbackRail16872');
    for(const id of ['earthlineLaunchLogin16872','earthlineLaunchDonate16872','earthlineLaunchMerch16872']){
      const b=document.getElementById(id);
      if(b&&b.parentElement!==rail){b.classList.add('el-rail-control-16188');rail.appendChild(b);}
    }
    if(fallback&&!fallback.children.length)fallback.remove();
  }
  const onReady=()=>{setTimeout(()=>{adoptLaunchControls();collapse()},100);setTimeout(()=>{adoptLaunchControls();collapse()},1200);};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',onReady,{once:true});
  else onReady();
  window.addEventListener('pageshow',()=>setTimeout(collapse,0),{passive:true});
  mq.addEventListener?.('change',()=>{manuallyOpened=false;collapse()});
  window.EARTHLINE_PHONE_MAP_VISIBILITY_20261128={collapse,phone,version:'2026-12-07',observer};
})();
