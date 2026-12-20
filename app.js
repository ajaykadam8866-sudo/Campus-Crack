// CampusCrack AI website. Talks to Supabase (login, data, files) and the "api" server function (AI, payments, email).
{
const CFG=window.CC_CONFIG||{};
const sb=window.supabase.createClient(CFG.SUPABASE_URL,CFG.SUPABASE_ANON_KEY);
const $=id=>document.getElementById(id),app=$('app');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=t=>t?new Date(t).toLocaleDateString('en-IN',{day:'numeric',month:'short'}):'\u2013';
const longDate=d=>new Date(d||Date.now()).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'});
const money=p=>p?'\u20b9'+p:'Free';
const lines=s=>String(s||'').split('\n').map(x=>x.replace(/^[\s\-\u2022*]+/,'').trim()).filter(Boolean);
function toast(m){let t=$('toast');if(!t){t=document.createElement('div');t.id='toast';t.className='note';t.style.cssText='position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:9;max-width:92vw;box-shadow:0 6px 24px rgba(0,0,0,.2);margin:0';document.body.appendChild(t)}t.textContent=m;t.hidden=false;clearTimeout(t._h);t._h=setTimeout(()=>t.hidden=true,5000)}
function busy(t){app.innerHTML=`<div class="busy"><div class="dot"></div><span>${esc(t)}</span></div>`}
const ls={get(k){try{return JSON.parse(localStorage.getItem('cc:'+k))}catch(e){return null}},set(k,v){try{localStorage.setItem('cc:'+k,JSON.stringify(v))}catch(e){}}};

/* ---------- constants ---------- */
const DIMS=[{k:'know',n:'Role knowledge',c:'var(--blue)'},{k:'proj',n:'Project explanation',c:'var(--red)'},{k:'struct',n:'Answer structure',c:'var(--amber)'},{k:'solve',n:'Problem-solving',c:'var(--green)'},{k:'comm',n:'Communication clarity',c:'var(--k)'}];
const DN=Object.fromEntries(DIMS.map(d=>[d.k,d.n]));
const STAGES=[{k:'basic',n:'Basic interview',d:'Decides your eligibility for the role: fundamentals, role knowledge and the JD must-haves.'},{k:'detail',n:'Detailed interview',d:'Goes deep into the projects, internships and experience on your CV.'},{k:'hr',n:'HR round',d:'Attitude, behaviour, confidence, ethics and cultural fit.'}];
const TRAITS=[['attitude','Attitude'],['behaviour','Behaviour'],['confidence','Confidence'],['ethics','Ethics'],['culture','Cultural fit']];
const SVC={cv:{n:'CV diagnosis & feedback',d:'Recruiter-style CV score, gaps and the questions you will surely face.'},
 fix:{n:'CV rewrite',d:'AI rewrites your CV to fix every gap from your diagnosis. Ready to download.'},
 voice:{n:'AI voice interview',d:'Basic, Detailed and HR rounds. Speak your answers; AI reviews them instantly.'},
 video:{n:'AI video interview',d:'Basic, Detailed and HR rounds. Record each answer on your phone camera; AI reviews answers and body language.'},
 expert:{n:'Expert interview with HR',d:'Live Google Meet interview covering all three rounds, with personal feedback.'}};
const ORDER=['cv','fix','voice','video','expert'];
const ROLES=['Software Engineer / Developer','Data Analyst','HR Executive','QA / Test Engineer','Business Analyst','Sales / Marketing Executive','Finance / Accounts Executive'];

/* ---------- state ---------- */
let U=null,ADMIN=false,P=null,CV=null,SET={prices:{fix:99,voice:299,video:499,expert:999},booking_link:''},BUY=[],IVS=[],XB=[],view='home',arg=null,ADM=null,cvImgFile=null;
async function api(action,body={}){const{data,error}=await sb.functions.invoke('api',{body:{action,...body}});
  if(error){let m='Something went wrong. Please try again.';try{const j=await error.context.json();if(j?.error)m=j.error}catch(e){}throw new Error(m)}
  if(data?.error)throw new Error(data.error);return data}
async function load(){const uid=U.id;
  const[p,c,s,b,i,x]=await Promise.all([sb.from('profiles').select('*').eq('id',uid).maybeSingle(),sb.from('cvs').select('*').eq('user_id',uid).maybeSingle(),sb.from('settings').select('*').eq('id',1).maybeSingle(),
    sb.from('purchases').select('*').order('created_at'),sb.from('interviews').select('*').neq('status','cancelled').order('created_at'),sb.from('expert_bookings').select('*').order('created_at')]);
  P=p.data;CV=c.data;if(s.data)SET=s.data;BUY=b.data||[];IVS=i.data||[];XB=x.data||[]}
const IDKMAX=()=>+(SET.rules?.idkMax??1);
const VRULE=()=>({strict:true,maxAgeMin:15,minSecs:20,maxSecs:180,faceMin:80,oneFace:true,eyeMin:50,maxMB:60,...(SET.rules?.video||{})});
const price=k=>k==='cv'?0:+(SET.prices?.[k]??0);
const credits=k=>BUY.filter(x=>x.service===k&&!x.used_for).length;
const access=k=>price(k)===0||ADMIN||credits(k)>0;
const activeIv=k=>IVS.find(x=>x.kind===k&&x.status==='active');
const first=()=>(P?.name||'').split(' ')[0];
const cvOk=()=>!!(CV&&CV.confirmed&&CV.data);

/* ---------- shell & routing ---------- */
function go(v,a){view=v;arg=a??null;render();window.scrollTo(0,0)}
const back=(v='home',t='Home')=>`<button class="back" data-act="go" data-v="${v}">\u2190 ${t}</button>`;
function render(){if(!U)return loginView();if(!P||!P.name)return register();
  const admV=view.startsWith('a_');
  $('ws').innerHTML=ADMIN?`<a href="#" data-act="go" data-v="home" class="${admV?'':'on'}">Student</a><a href="#" data-act="go" data-v="a_students" class="${admV?'on':''}">Admin</a>`:'';
  $('sub').innerHTML=admV?[['a_students','Students'],['a_expert','Expert interviews'],['a_pay','Payments'],['a_settings','Settings']].map(([k,n])=>`<button data-act="go" data-v="${k}" class="${view===k||(k==='a_expert'&&view==='a_console')?'on':''}">${n}</button>`).join('')
   :[['home','Home'],['results','My results'],['profile','Profile']].map(([k,n])=>`<button data-act="go" data-v="${k}" class="${(k==='results'&&['results','report','expertfb'].includes(view))||k===view?'on':''}">${n}</button>`).join('')+`<button data-act="logout">Log out</button>`;
  const V={home,cvcheck,cv:cvView,fix:fixView,voice:()=>hub('voice'),video:()=>hub('video'),stage:stageView,report:reportView,expert:expertView,expertfb:expertFb,results,profile,
    a_students:aStudents,a_pay:aPay,a_expert:aExpert,a_console:aConsole,a_settings:aSettings};
  (V[view]||home)()}

/* ---------- login & registration ---------- */
function loginView(){$('ws').innerHTML='';$('sub').innerHTML='';
  app.innerHTML=`<section class="landing"><div>
   <span class="eyebrow">For final-year students \u00b7 Campus placements</span>
   <h1>Crack your campus interview <em>in one go</em></h1>
   <p class="lead">Practise with an AI recruiter that reads your CV and the job description, then get honest, specific feedback on every answer.</p>
   <ul class="perks">
    <li><span class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></svg></span><span><b>Free CV check in 2 minutes</b><span>Recruiter-style score, gaps to fix and the questions you will surely face.</span></span></li>
    <li><span class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></span><span><b>Real campus-level AI interviews</b><span>Basic, Detailed and HR rounds, by voice or video, with instant feedback.</span></span></li>
    <li><span class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg></span><span><b>Live mock with an HR expert</b><span>A 1-to-1 Google Meet interview with personal feedback.</span></span></li>
   </ul>
   <div class="steps3"><div><b>3</b><span>interview rounds</span></div><div><b>360\u00b0</b><span>CV, JD, attitude, communication</span></div><div><b>PDF</b><span>report you can keep</span></div></div>
  </div>
  <div class="card authcard"><h2>Log in or sign up</h2><p class="sm mute">Enter your email and we'll send you a secure login link. No password to remember.</p>
   <label for="lEmail">Email</label><input id="lEmail" type="email" autocomplete="email" inputmode="email" placeholder="you@gmail.com">
   <p class="err" id="lErr" hidden></p><div class="btns"><button data-act="login">Send me the login link</button></div><p class="sm" id="lMsg"></p>
   <div class="trust"><span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg> Free CV check</span><span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg> No password</span><span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg> Your data stays private</span></div></div></section>`}
function register(){$('ws').innerHTML='';$('sub').innerHTML=`<button data-act="logout">Log out</button>`;const p=P||{};
  app.innerHTML=`<h1>Register for your free CV check</h1><p class="mute">It takes two minutes. Your CV is read by AI, then you confirm the details so every interview question is accurate.</p>
  <form class="card" id="fReg"><div class="g2">
   <div><label for="rName">Full name</label><input id="rName" value="${esc(p.name)}" autocomplete="name"></div>
   <div><label for="rMob">Mobile number</label><input id="rMob" type="tel" inputmode="numeric" placeholder="10-digit mobile" value="${esc(p.mobile)}"></div>
   <div><label for="rMail">Email</label><input id="rMail" type="email" value="${esc(p.email||U.email)}"></div>
   <div><label for="rLoc">Location</label><input id="rLoc" placeholder="City, State" value="${esc(p.location)}"></div>
   <div><label for="rStream">Stream</label><input id="rStream" placeholder="e.g. B.Tech CSE, MBA HR, B.Com" value="${esc(p.stream)}"></div>
   <div><label for="rRole">Role you are applying for</label><input id="rRole" list="roles" value="${esc(p.role)}" placeholder="Pick or type"><datalist id="roles">${ROLES.map(r=>`<option value="${esc(r)}">`).join('')}</datalist></div>
   <div><label for="rCol">College <small>(optional)</small></label><input id="rCol" value="${esc(p.college)}"></div></div>
   <label for="rJd">Job description of the role <small>(paste it if you have it)</small></label><textarea id="rJd" style="min-height:80px">${esc(p.jd)}</textarea>
   <label for="rFile">Your CV <small>(PDF or a photo)</small></label><input id="rFile" type="file" accept=".pdf,image/*">
   <details><summary class="sm">No file? Paste your CV text instead</summary><textarea id="rCv" placeholder="Paste your CV text"></textarea></details>
   <label class="check"><input type="checkbox" id="rCon"><span class="sm">I agree that CampusCrack uses AI to read my CV and my recorded answers to give feedback. Scores are practice estimates, not a guarantee of selection. My data stays private and I can ask for it to be deleted.</span></label>
   <p class="err" id="rErr" hidden></p><div class="btns"><button>Register & check my CV (free)</button></div></form>`;
  $('fReg').onsubmit=async e=>{e.preventDefault();const er=$('rErr');er.hidden=true;const v=id=>$(id).value.trim(),mob=v('rMob').replace(/\D/g,'').replace(/^(91|0)(?=\d{10}$)/,''),f=$('rFile').files[0],txt=v('rCv');
    const miss=[[!v('rName'),'your name'],[!/^[6-9]\d{9}$/.test(mob),'a valid 10-digit mobile number'],[!/^\S+@\S+\.\S+$/.test(v('rMail')),'a valid email'],[!v('rLoc'),'your location'],[!v('rStream'),'your stream'],[!v('rRole'),'the role'],[!f&&txt.length<80,'your CV'],[!$('rCon').checked,'your consent (tick the box)']].filter(x=>x[0]).map(x=>x[1]);
    if(miss.length){er.textContent='Please add '+miss.join(', ')+'.';er.hidden=false;return}
    if(f&&f.size>10*1048576){er.textContent='Your CV file is over 10 MB. Upload a smaller PDF or photo.';er.hidden=false;return}
    const row={id:U.id,name:v('rName'),mobile:mob,email:v('rMail'),location:v('rLoc'),stream:v('rStream'),role:v('rRole'),college:v('rCol'),jd:v('rJd')};
    busy('Saving your details…');
    try{const{error}=await sb.from('profiles').upsert(row);if(error)throw error;P=row;await readCv(f,txt)}
    catch(x){P={...(P||{}),...row};register();$('rErr').textContent=x.message||'Could not save. Please try again.';$('rErr').hidden=false}}}
async function readCv(file,text){let path=null;
  if(file){const ext=(file.name.split('.').pop()||'pdf').toLowerCase().replace('jpeg','jpg');path=`${U.id}/cv-${Date.now()}.${ext}`;busy('Uploading your CV…');
    const{error}=await sb.storage.from('cvs').upload(path,file,{upsert:true,contentType:file.type||undefined});if(error)throw new Error('CV upload failed: '+error.message)}
  busy('Reading your CV carefully… this takes about 20 seconds.');const r=await api('parseCv',{path,text});CV={...(CV||{}),data:r.data,confirmed:false};go('cvcheck','review')}

/* ---------- CV check (student confirms what AI read) ---------- */
function cvcheck(){const d=CV?.data;if(!d)return go('profile');
  const exp=(e,i)=>`<div class="card cvx"><div class="titlebar"><h3 style="margin:0">Job ${i+1}</h3><button class="lk" data-act="cvDel" data-k="experience" data-v="${i}">Remove</button></div>
   <div class="g2"><div><label>Company</label><input class="x_company" value="${esc(e.company)}"></div><div><label>Job title</label><input class="x_title" value="${esc(e.title)}"></div><div><label>Dates</label><input class="x_dates" placeholder="08/2023 - Present" value="${esc(e.dates)}"></div><div><label>Location</label><input class="x_location" value="${esc(e.location)}"></div></div>
   <label class="check"><input type="checkbox" class="x_current" ${e.current?'checked':''}><span>This is my current job</span></label>
   <label>What you did in THIS job <small>(one per line)</small></label><textarea class="x_points" style="min-height:120px">${esc((e.points||[]).join('\n'))}</textarea></div>`;
  const prj=(p,i)=>`<div class="card cvp"><div class="titlebar"><h3 style="margin:0">Project ${i+1}</h3><button class="lk" data-act="cvDel" data-k="projects" data-v="${i}">Remove</button></div>
   <div class="g2"><div><label>Project name</label><input class="p_title" value="${esc(p.title)}"></div><div><label>Done at <small>(company or college)</small></label><input class="p_where" value="${esc(p.where)}"></div></div>
   <label>Details <small>(one per line)</small></label><textarea class="p_points" style="min-height:80px">${esc((p.points||[]).join('\n'))}</textarea></div>`;
  app.innerHTML=`<h1>Check what we read from your CV</h1><p class="mute">Every interview question is built only from what you confirm here. Fix anything wrong, especially which work belongs to which company.</p>
  ${(d.unsure||[]).length?`<div class="note"><b>We could not place these lines.</b> Copy each one into the right job or project below.<ul>${d.unsure.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`:''}
  <h2 class="sec">Work experience and internships</h2>${(d.experience||[]).map(exp).join('')||'<p class="sm mute">None found. Add internships too.</p>'}<div class="btns" style="margin-top:0"><button class="gh" data-act="cvAdd" data-k="experience">Add a job or internship</button></div>
  <h2 class="sec">Projects</h2>${(d.projects||[]).map(prj).join('')||'<p class="sm mute">None found.</p>'}<div class="btns" style="margin-top:0"><button class="gh" data-act="cvAdd" data-k="projects">Add a project</button></div>
  <div class="card"><h2>Education, skills and achievements</h2>
   <label for="cvEdu">Education <small>(one per line)</small></label><textarea id="cvEdu" style="min-height:80px">${esc((d.education||[]).map(e=>[e.degree,e.institute,e.dates,e.score].filter(Boolean).join(', ')).join('\n'))}</textarea>
   <label for="cvSk">Skills <small>(comma separated)</small></label><textarea id="cvSk" style="min-height:60px">${esc((d.skills||[]).join(', '))}</textarea>
   <label for="cvAch">Achievements and certifications <small>(one per line)</small></label><textarea id="cvAch" style="min-height:80px">${esc((d.achievements||[]).join('\n'))}</textarea></div>
  <p class="err" id="cvErr" hidden></p><div class="btns"><button data-act="cvConfirm">Yes, this is correct</button></div>`}
function cvCollect(){const d=CV.data;
  d.experience=[...document.querySelectorAll('.cvx')].map(c=>({company:c.querySelector('.x_company').value.trim(),title:c.querySelector('.x_title').value.trim(),dates:c.querySelector('.x_dates').value.trim(),location:c.querySelector('.x_location').value.trim(),current:c.querySelector('.x_current').checked,points:lines(c.querySelector('.x_points').value)}));
  d.projects=[...document.querySelectorAll('.cvp')].map(c=>({title:c.querySelector('.p_title').value.trim(),where:c.querySelector('.p_where').value.trim(),points:lines(c.querySelector('.p_points').value)}));
  if($('cvEdu')){d.education=lines($('cvEdu').value).map(l=>({degree:l}));d.skills=$('cvSk').value.split(',').map(x=>x.trim()).filter(Boolean);d.achievements=lines($('cvAch').value)}return d}

/* ---------- home ---------- */
const stat=(l,v)=>`<div class="stat"><span>${l}</span><b>${esc(v)}</b></div>`;
function svcStatus(k){if(k==='cv')return CV?.review?`Done \u00b7 ${CV.review.resume_score}/100`:'';if(k==='fix')return CV?.rewrite?'Rewritten CV ready':'';
  if(k==='voice'||k==='video'){const a=activeIv(k);if(a){const n=STAGES.filter(s=>a.stages?.[s.k]?.done).length;return `In progress \u00b7 stage ${n+1} of 3`}const n=IVS.filter(x=>x.kind===k&&x.status==='done').length;return n?`${n} report${n>1?'s':''} ready`:''}
  const w=XB.filter(x=>x.status!=='done').length,r=XB.filter(x=>x.status==='done').length;return w?'Booked \u00b7 awaiting interview':r?'Feedback ready':''}
function home(){const done=IVS.filter(x=>x.status==='done'),last=done[done.length-1]?.report;const weak=last?DIMS.slice().sort((a,b)=>(last.dimensions?.[a.k]?.score||0)-(last.dimensions?.[b.k]?.score||0))[0]:null;
  const nx=!cvOk()?['cvcheck','Confirm your CV details']:!CV.review?['cv','See your free CV report']:!done.length?['voice','Take your first AI interview']:last.overall<70?['voice',`Practise again to lift ${weak.n.toLowerCase()}`]:['expert','Book a live interview with an HR expert'];
  const ready=XB.filter(x=>x.status==='done');
  app.innerHTML=`<section class="hero"><h1>Hi ${esc(first())}, let's get you placement-ready</h1><p class="mute">Applying for <b>${esc(P.role)}</b> \u00b7 ${esc(P.location)}</p>
  <div class="stats">${stat('CV score',CV?.review?CV.review.resume_score+'/100':'Not checked')}${stat('Last interview',last?last.overall+'/100':'Not taken')}${stat('Work on next',weak?weak.n:'After your first interview')}</div></section>
  ${ready.length?`<div class="note ok"><b>Your expert feedback is ready.</b> <button class="lk" data-act="go" data-v="expertfb" data-a="${ready[ready.length-1].id}">View it</button></div>`:''}
  <div class="next"><div><span class="sm mute">Your next step</span><b>${esc(nx[1])}</b></div><button data-act="go" data-v="${nx[0]}">Start</button></div>
  <h2 class="sec">Choose what you need</h2><div class="svcs">${ORDER.map((k,i)=>{const pr=price(k),st=svcStatus(k),un=pr&&!ADMIN&&credits(k)>0;
   return `<button class="svc" data-act="go" data-v="${k}"><span class="num">${i+1}</span><span><span class="t">${SVC[k].n}</span><span class="d">${SVC[k].d}</span>${st?`<span class="st">${esc(st)}</span>`:''}</span><span class="price ${pr?'':'free'}">${un?'Paid':money(pr)}</span></button>`}).join('')}</div>`}

/* ---------- payments ---------- */
function payGate(k){return `<div class="card pay"><div class="payhead"><div><h2>Unlock ${SVC[k].n}</h2><p class="mute sm">One payment for one ${k==='fix'?'CV rewrite':k==='expert'?'live interview':'full interview (all three rounds)'}. UPI, cards and net banking.</p></div><div class="bigprice">${money(price(k))}</div></div><div class="btns"><button data-act="pay" data-v="${k}">Pay ${money(price(k))} securely</button></div><p class="err" id="payErr" hidden></p></div>`}
async function pay(k){const er=$('payErr');if(er)er.hidden=true;
  try{const o=await api('createOrder',{service:k});
    new Razorpay({key:o.key_id,amount:o.amount,currency:'INR',name:'CampusCrack AI',description:SVC[k].n,order_id:o.order_id,prefill:{name:P.name,email:P.email,contact:P.mobile},theme:{color:'#0a5cff'},
      handler:async r=>{busy('Confirming your payment…');try{await api('verifyPayment',{order_id:r.razorpay_order_id,payment_id:r.razorpay_payment_id,signature:r.razorpay_signature});await load();toast('Payment successful. Unlocked!')}catch(x){toast(x.message)}render()}}).open()}
  catch(x){if(er){er.textContent=x.message;er.hidden=false}else toast(x.message)}}

/* ---------- 1. CV report & 2. rewrite ---------- */
function cvView(){if(!cvOk())return go('cvcheck','review');const r=CV.review;
  if(!r){app.innerHTML=`${back()}<h1>CV diagnosis</h1><div class="card"><p>Your CV details are confirmed. Get your free report now.</p><p class="err" id="cErr" hidden></p><button data-act="review">Check my CV (free)</button></div>`;return}
  app.innerHTML=`${back()}<div class="titlebar"><h1>Your CV report</h1><div class="btns"><button class="gh" data-act="go" data-v="cvcheck">Check CV details</button><button class="gh" data-act="pdfCv">Download PDF</button></div></div>
  <div class="card score"><div class="big">${r.resume_score}<small>/100</small></div><div style="flex:1 1 260px"><span class="chip okc">Free</span> <span class="chip">${esc(P.role)}</span><p>${esc(r.fit_summary)}</p></div></div>
  <div class="card"><h2>Skills this role needs</h2>${(r.role_skills||[]).map(s=>`<div class="skill"><span class="tag ${['strong','partial','missing'].includes(s.status)?s.status:'partial'}">${esc(s.skill)}</span><span class="sm">${esc(s.note)}</span></div>`).join('')}</div>
  <div class="card"><h2>Fix these before your interview</h2><ul>${(r.missing_info||[]).map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>
  <div class="card upsell"><div style="flex:1 1 240px"><h2>Want us to fix your CV for you?</h2><p class="sm">AI rewrites your CV using this report, ready to download.</p></div><button data-act="go" data-v="fix">CV rewrite \u00b7 ${money(price('fix'))}</button></div>
  <div class="card"><h2>Questions a recruiter will surely ask</h2><ul>${(r.likely_questions||[]).map(x=>`<li>${esc(x)}</li>`).join('')}</ul><div class="btns"><button class="gh" data-act="go" data-v="voice">Practise in an AI interview</button></div></div>`}
const hl=s=>esc(s).replace(/\[([^\]]{1,90})\]/g,'<mark>[$1]</mark>');
function fixView(){const f=CV?.rewrite;if(!CV?.review)return go('cv');
  if(f&&arg!=='new'){app.innerHTML=`${back()}<div class="titlebar"><h1>Your rewritten CV</h1><div class="btns"><button data-act="pdfFix">Download PDF</button><button class="gh" data-act="go" data-v="fix" data-a="new">Rewrite for another job</button></div></div>${f.target?`<p class="mute">For <b>${esc(f.target.role)}</b> at <b>${esc(f.target.company)}</b></p>`:''}
   ${(f.todo||[]).length?`<div class="note"><b>Fill these before you send it.</b> They are marked <mark>[like this]</mark>.<ul>${f.todo.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`:''}
   <div class="card"><h2>What we changed</h2><ul class="ticks">${(f.changes||[]).map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>
   <div class="cvdoc"><div class="cvname">${esc(f.name)}</div><div class="sm mute">${esc(f.contact)}</div>${f.headline?`<p><b>${hl(f.headline)}</b></p>`:''}${f.summary?`<h3>Summary</h3><p>${hl(f.summary)}</p>`:''}
   ${(f.experience||[]).length?`<h3>Experience</h3>${f.experience.map(e=>`<p style="margin-bottom:0"><b>${esc(e.title)}</b>, ${esc(e.org)} <span class="mute sm">${esc(e.dates)}</span></p><ul>${(e.bullets||[]).map(x=>`<li>${hl(x)}</li>`).join('')}</ul>`).join('')}`:''}
   ${(f.projects||[]).length?`<h3>Projects</h3>${f.projects.map(e=>`<p style="margin-bottom:0"><b>${esc(e.title)}</b></p><ul>${(e.bullets||[]).map(x=>`<li>${hl(x)}</li>`).join('')}</ul>`).join('')}`:''}
   ${(f.education||[]).length?`<h3>Education</h3>${f.education.map(e=>`<p><b>${esc(e.title)}</b>${e.place?', '+esc(e.place):''} <span class="mute sm">${esc(e.dates)}</span>${e.detail?'<br>'+hl(e.detail):''}</p>`).join('')}`:''}
   ${(f.skills||[]).length?`<h3>Skills</h3><p>${f.skills.map(esc).join(' \u00b7 ')}</p>`:''}${(f.achievements||[]).length?`<h3>Achievements</h3><ul>${f.achievements.map(x=>`<li>${hl(x)}</li>`).join('')}</ul>`:''}</div>`;return}
  app.innerHTML=`${back()}<h1>CV rewrite</h1><p class="mute">${SVC.fix.d}</p><div class="card"><h2>What you get</h2><ul class="ticks"><li>Rewritten for one specific company, role and job description</li><li>Every gap from your CV report fixed</li><li>Strong, ATS-friendly points for the ${esc(P.role)} role</li><li>A list of numbers or details you should add</li><li>Download as PDF</li></ul></div>
  ${access('fix')?fixForm():payGate('fix')}`}
function fixForm(){return `<div class="card"><h2>Which job is this CV for?</h2><p class="sm">Your CV is rewritten for this exact job, using the words from its job description.</p>
  <div class="g2"><div><label for="fCo">Company name</label><input id="fCo" placeholder="e.g. Infosys"></div><div><label for="fRole">Role</label><input id="fRole" value="${esc(P.role)}"></div></div>
  <label for="fJd">Job description <small>(paste the full JD)</small></label><textarea id="fJd" style="min-height:140px">${esc(P.jd)}</textarea>
  <p class="err" id="fErr" hidden></p><div class="btns"><button data-act="doFix">Rewrite my CV for this job</button></div></div>`}

/* ---------- 3 & 4. AI interviews ---------- */
function hub(k){const iv=activeIv(k),last=IVS.filter(x=>x.kind===k&&x.status==='done').slice(-1)[0];
  const how=k==='voice'?['Each question is read out to you. Tap Record and answer out loud.','Tap Stop, listen back if you like, then go to the next question.','Submit the round. AI listens to every answer and gives your result in about a minute.']:['Each question is read out to you. Tap Record with phone camera and answer in one take.','CampusCrack checks your video on the phone: length, face visible, only you in the frame, eye contact, and that it was recorded just now.','Submit the round. AI watches every answer, including body language, and gives your result in a minute or two.'];
  const st=(i)=>{if(!iv)return i===0?'open':'locked';const s=STAGES[i];return iv.stages?.[s.k]?.done?'done':(i===0||iv.stages?.[STAGES[i-1].k]?.done)?'open':'locked'};
  app.innerHTML=`${back()}<h1>${SVC[k].n}</h1><p class="mute">${SVC[k].d}</p>
  <div class="card"><h2>Three rounds, one by one</h2><p class="sm mute">Each round unlocks when you finish the one before. Your full report comes after the HR round.</p>
  ${STAGES.map((s,i)=>{const x=st(i),ev=iv?.stages?.[s.k]?.eval;return `<div class="stg ${x}"><span class="n">${x==='done'?'\u2713':i+1}</span><div><b>${s.n}</b><span class="sm mute">${s.d}</span>${ev?`<span class="sm"><b>${ev.score}/100</b> \u00b7 ${esc(ev.verdict)}</span>`:''}</div>${iv&&x==='open'?`<button data-act="openStage" data-v="${i}" data-k="${k}">${iv.stages?.[s.k]?'Continue':'Start'}</button>`:x==='locked'?'<span class="chip">Locked</span>':''}</div>`}).join('')}</div>
  <div class="card"><h2>How it works</h2><ol class="flow">${how.map(x=>`<li><span>${x}</span></li>`).join('')}</ol><p class="sm mute">${k==='video'?'Use your phone. Find a quiet place with light on your face.':'Use Chrome or Safari and allow the microphone when asked. Find a quiet place.'}</p></div>
  ${iv?`<div class="btns"><button class="lk" data-act="ivCancel" data-v="${iv.id}">Cancel this interview</button></div>`
   :access(k)?(!cvOk()?`<div class="card"><p>First confirm your CV details, so every question is accurate.</p><button data-act="go" data-v="cvcheck">Check my CV details</button></div>`
   :`<div class="card"><h2>Ready to begin?</h2><label for="pJd">Job description <small>(change it if this interview is for another company)</small></label><textarea id="pJd" style="min-height:80px">${esc(P.jd)}</textarea><p class="err" id="pErr" hidden></p><div class="btns"><button data-act="startIv" data-v="${k}">Start round 1: Basic interview</button></div></div>`):payGate(k)}
  ${last?`<div class="card titlebar"><div><b>Your last full report</b><br><span class="sm mute">${last.report?.overall}/100 \u00b7 ${fmt(last.finished_at)}</span></div><button class="gh" data-act="go" data-v="report" data-a="${last.id}">Open report</button></div>`:''}`}
// recordings kept per interview+stage: {qid:path}
const recKey=(iv,si)=>`rec:${iv.id}:${si}`;
const pathOf=v=>typeof v==='string'?v:v?.path;
const IOS=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
// On-phone speech-to-text (Chrome/Android). Not used on iPhone, where it can clash with recording; the server then uses the AI transcript.
function startSTT(){const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR||IOS)return null;const r=new SR();let text='',on=true;r.lang='en-IN';r.continuous=true;r.interimResults=false;
  r.onresult=e=>{for(let i=e.resultIndex;i<e.results.length;i++)if(e.results[i].isFinal)text+=e.results[i][0].transcript+' '};r.onerror=()=>{};r.onend=()=>{if(on)try{r.start()}catch(e){}};
  try{r.start()}catch(e){return null}return{stop:()=>new Promise(res=>{on=false;try{r.stop()}catch(e){}setTimeout(()=>res(text.trim()),700)})}}
// On-device face tracking for eye contact (open-source MediaPipe, runs on the phone; nothing is sent anywhere).
let FL=null;async function faceModel(){if(FL)return FL;const v=await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs');const fs=await v.FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm');
  FL=await v.FaceLandmarker.createFromOptions(fs,{baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task'},runningMode:'VIDEO',numFaces:2});return FL}
function looking(lm){const L=lm[33],R=lm[263],N=lm[1],x0=Math.min(L.x,R.x),x1=Math.max(L.x,R.x),head=(N.x-x0)/((x1-x0)||1);const ir=lm[468],a=lm[33],b=lm[133];const iris=ir&&a&&b?(ir.x-Math.min(a.x,b.x))/((Math.abs(b.x-a.x))||1):.5;return head>.35&&head<.65&&iris>.3&&iris<.7}
// Backup uploads: measure length and eye contact on the phone before uploading.
async function analyseFile(file){const v=document.createElement('video');v.muted=true;v.playsInline=true;v.preload='auto';const url=URL.createObjectURL(file);v.src=url;
  try{await new Promise((ok,no)=>{v.onloadeddata=ok;v.onerror=no;setTimeout(no,15000)});await v.play().catch(()=>{});v.pause();
    const dur=isFinite(v.duration)?v.duration:0,out={secs:Math.round(dur),face:null};let m=null;try{m=await faceModel()}catch(e){}
    if(m&&dur>2){const st={samples:0,face:0,look:0},step=Math.max(.5,dur/240);
      st.multi=0;for(let t=.2;t<dur;t+=step){v.currentTime=t;await new Promise(r=>{v.onseeked=r;setTimeout(r,1500)});let res;try{res=m.detectForVideo(v,performance.now())}catch(e){continue}st.samples++;const fs=res?.faceLandmarks||[];if(fs.length>1)st.multi++;const lm=fs[0];if(!lm)continue;st.face++;if(looking(lm))st.look++}
      if(st.samples>5)out.face={samples:st.samples,facePct:Math.round(st.face/st.samples*100),lookPct:Math.round(st.look/st.samples*100),multiPct:Math.round(st.multi/st.samples*100)}}
    return out}catch(e){return{secs:0,face:null}}finally{URL.revokeObjectURL(url)}}
function videoChecks(file,a,idk){const V={...VRULE()};if(idk)V.minSecs=Math.min(10,V.minSecs);const f=a.face,age=file.lastModified?(Date.now()-file.lastModified)/60000:Infinity;
  return[{ok:file.size<=V.maxMB*1048576,label:`File size under ${V.maxMB} MB`,fix:'Record a shorter answer.'},
   {ok:age<=V.maxAgeMin,label:`Recorded in the last ${V.maxAgeMin} minutes`,fix:'Old or gallery videos are not allowed. Record the answer now.'},
   {ok:a.secs>=V.minSecs&&a.secs<=V.maxSecs,label:`Length ${V.minSecs}\u2013${V.maxSecs} seconds`,fix:a.secs<V.minSecs?'Too short. Give a full answer.':'Too long. Keep it tighter.'},
   {ok:!!f,label:'Video could be checked',fix:'Check your internet connection and try again.'},
   {ok:!!f&&f.facePct>=V.faceMin,label:`Your face is visible at least ${V.faceMin}% of the time`,fix:'Keep your face in the frame, with light on it.'},
   ...(V.oneFace?[{ok:!!f&&f.multiPct<=5,label:'Only you in the frame',fix:'Nobody else should be visible.'}]:[]),
   {ok:!!f&&f.lookPct>=V.eyeMin,label:`Looking at the camera at least ${V.eyeMin}% of the time`,fix:'Look at the camera lens while you answer.'}]}
function startFace(cam){const st={samples:0,face:0,look:0,t:null,stop:false};faceModel().then(m=>{if(st.stop)return;st.t=setInterval(()=>{if(!cam||cam.readyState<2)return;let res;try{res=m.detectForVideo(cam,performance.now())}catch(e){return}st.samples++;const lm=res?.faceLandmarks?.[0];if(!lm)return;st.face++;if(looking(lm))st.look++},400)}).catch(()=>{});
  return{stop:()=>{st.stop=true;clearInterval(st.t);return st.samples>5?{samples:st.samples,facePct:Math.round(st.face/st.samples*100),lookPct:Math.round(st.look/st.samples*100)}:null}}}
let REC=null; // live recorder
function stageView(){const{ivId,si}=arg||{},iv=IVS.find(x=>x.id===ivId),s=STAGES[si];if(!iv||!iv.stages?.[s.k])return go('home');const st=iv.stages[s.k];
  if(st.done)return stageDone(iv,si);
  const saved=ls.get(recKey(iv,si))||{},qi=Math.min(arg.qi??(st.questions.findIndex(q=>!saved[q.id])>=0?st.questions.findIndex(q=>!saved[q.id]):st.questions.length-1),st.questions.length-1),q=st.questions[qi],have=saved[q.id];
  arg.qi=qi;const allDone=st.questions.every(x=>saved[x.id]),video=iv.kind==='video',idkUsed=Object.entries(saved).filter(([k,v])=>v&&v.idk&&k!==q.id).length,idk=arg.idk===q.id;
  app.innerHTML=`${back(iv.kind,'All rounds')}<div class="stagebar">${STAGES.map((x,i)=>`<span class="${i<si?'done':i===si?'on':''}">${i+1}. ${x.n}</span>`).join('')}</div>
  <p class="sm mute" style="margin-top:12px">Question ${qi+1} of ${st.questions.length}</p><div class="pbar"><span style="width:${(Object.keys(saved).length/st.questions.length)*100}%"></span></div>
  <div class="card qcard"><p class="qtext">${esc(q.question)}</p><div class="btns"><button class="gh" data-act="listen">Listen again</button>${!idk&&!(have&&have.idk)&&idkUsed<IDKMAX()?`<button class="lk" data-act="idkOn">I don't know this one</button>`:''}${have&&have.idk?'<span class="chip wait">Didn\u2019t know</span>':''}</div></div>
  ${idk?`<div class="card" style="border-color:var(--amber)"><h2>Not sure of the answer? Handle it like a pro</h2><ol class="sm" style="margin:6px 0 0 18px"><li>Admit it honestly: \u201cI haven't worked on this yet.\u201d</li><li>Share what you do know that is closest to it.</li><li>Say how you would find out or approach it.</li></ol><p class="sm mute">Keep it short (10 seconds or more). This answer is scored on honesty and approach, up to 3/10, and you get the ideal answer in your report. <button class="lk" data-act="idkOff">I'll answer it after all</button></p></div>`:''}
  <div class="card"><h2>Your answer</h2>${video?`<p class="sm">Record this answer now with your <b>phone's camera</b>: one take, face clearly visible, looking at the lens, nobody else in the frame, ${idk?Math.min(10,VRULE().minSecs):VRULE().minSecs}\u2013${VRULE().maxSecs} seconds.</p>
   <div class="rec"><label class="btn recbtn" style="cursor:pointer">${have?'Record again':'Record with phone camera'}<input type="file" id="vidFile" accept="video/*" capture="user" hidden></label></div><div id="vChecks"></div>`
   :`<div class="rec"><button class="recbtn" id="recBtn" data-act="rec">${have?'Record again':'Record answer'}</button><span class="timer" id="timer"></span></div>`}
   <p class="sm" id="recMsg">${have?`<span class="saved">\u2713 Answer saved${have.secs?` (${have.secs}s)`:''}.</span> You can ${video?'watch':'listen'} back or record again.`:'Answer in about 1 to 2 minutes. Recording stops by itself after 3 minutes.'}</p>
   ${have?`<div id="playback"></div>`:''}
   <div class="btns">${qi>0?`<button class="gh" data-act="qGo" data-v="${qi-1}">Previous</button>`:''}${qi<st.questions.length-1&&have?`<button data-act="qGo" data-v="${qi+1}">Next question</button>`:''}</div></div>
  <div class="card"><h2>Submit ${s.n.toLowerCase()}</h2><p class="sm">${Object.keys(saved).length} of ${st.questions.length} answers recorded.${allDone?' All done!':' Answer every question to submit: there is no skipping, just like a real interview.'}</p><p class="err" id="sErr" hidden></p><div class="btns">${allDone?'<button data-act="submitStage">Submit for AI review</button>':''}</div></div>`;
  if(have)sb.storage.from('answers').createSignedUrl(pathOf(have),600).then(({data})=>{const p=$('playback');if(p&&data)p.innerHTML=video?`<video controls playsinline src="${esc(data.signedUrl)}" class="cam"></video>`:`<audio controls src="${esc(data.signedUrl)}"></audio>`});
  const vf=$('vidFile');if(vf)vf.onchange=async()=>{const f=vf.files[0];vf.value='';if(!f)return;const m=$('recMsg'),box=$('vChecks');if(m)m.textContent='Checking your video on this phone… this takes a few seconds.';if(box)box.innerHTML='';
    const a=await analyseFile(f),res=videoChecks(f,a,idk);if(box)box.innerHTML=`<ul class="sm" style="list-style:none;padding:0;margin:8px 0">${res.map(c=>`<li>${c.ok?'<span class="saved">\u2713</span>':'<span class="err">\u2717</span>'} ${esc(c.label)}${c.ok?'':` \u2014 ${esc(c.fix)}`}</li>`).join('')}</ul>`;
    if(VRULE().strict&&res.some(c=>!c.ok)){if(m)m.innerHTML='<span class="err">This video was not accepted.</span> Fix the points above and record the answer again.';return}
    saveAnswer(f,(f.name.split('.').pop()||'mp4').toLowerCase(),{...a,stt:'',source:'upload'})};
  if(!arg.silent)speak(q.question);arg.silent=false}
function speak(t){try{const ss=window.speechSynthesis;if(!ss)return;ss.cancel();const good=v=>/(premium|enhanced|natural|google)/i.test(v.name)?1:0;const v=ss.getVoices().filter(v=>/^en/i.test(v.lang)).sort((a,b)=>good(b)-good(a)||(/IN/.test(b.lang)?1:0)-(/IN/.test(a.lang)?1:0))[0];const u=new SpeechSynthesisUtterance(t);if(v){u.voice=v;u.lang=v.lang}else u.lang='en-IN';u.rate=.97;ss.speak(u)}catch(e){}}
// ---- recorders: WAV for voice (any browser), MediaRecorder for video ----
async function startVoice(){const AC=window.AudioContext||window.webkitAudioContext,ac=new AC();await ac.resume();const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});
  const src=ac.createMediaStreamSource(stream),proc=ac.createScriptProcessor(4096,1,1),chunks=[];proc.onaudioprocess=e=>chunks.push(new Float32Array(e.inputBuffer.getChannelData(0)));src.connect(proc);proc.connect(ac.destination);
  return{stop:async()=>{proc.disconnect();src.disconnect();stream.getTracks().forEach(t=>t.stop());const rate=ac.sampleRate;await ac.close();return{blob:wav(chunks,rate,16000),ext:'wav'}},cancel:()=>{stream.getTracks().forEach(t=>t.stop());ac.close()}}}
function wav(chunks,inRate,outRate){const len=chunks.reduce((a,c)=>a+c.length,0),all=new Float32Array(len);let o=0;for(const c of chunks){all.set(c,o);o+=c.length}
  const ratio=inRate/outRate,n=Math.floor(len/ratio),buf=new ArrayBuffer(44+n*2),v=new DataView(buf),w=(p,s)=>{for(let i=0;i<s.length;i++)v.setUint8(p+i,s.charCodeAt(i))};
  w(0,'RIFF');v.setUint32(4,36+n*2,true);w(8,'WAVE');w(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,outRate,true);v.setUint32(28,outRate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,n*2,true);
  for(let i=0;i<n;i++){const s=Math.max(-1,Math.min(1,all[Math.floor(i*ratio)]||0));v.setInt16(44+i*2,s<0?s*0x8000:s*0x7fff,true)}return new Blob([buf],{type:'audio/wav'})}
async function startVideo(){const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640},height:{ideal:480}},audio:true});const cam=$('cam');if(cam){cam.srcObject=stream;cam.play().catch(()=>{})}
  const type=['video/mp4','video/webm;codecs=vp8,opus','video/webm'].find(t=>window.MediaRecorder&&MediaRecorder.isTypeSupported(t))||'';const mr=new MediaRecorder(stream,type?{mimeType:type,videoBitsPerSecond:800000}:{});const parts=[];mr.ondataavailable=e=>{if(e.data.size)parts.push(e.data)};mr.start(1000);
  return{stop:()=>new Promise(r=>{mr.onstop=()=>{stream.getTracks().forEach(t=>t.stop());if(cam)cam.srcObject=null;const mime=(mr.mimeType||type||'video/webm').split(';')[0];r({blob:new Blob(parts,{type:mime}),ext:mime.includes('mp4')?'mp4':'webm'})};mr.stop()}),cancel:()=>{try{mr.stop()}catch(e){}stream.getTracks().forEach(t=>t.stop())}}}
async function toggleRec(){const{ivId}=arg,iv=IVS.find(x=>x.id===ivId),btn=$('recBtn'),msg=$('recMsg');
  if(REC){const r=REC;REC=null;clearInterval(r.timer);btn.disabled=true;msg.textContent='Saving your answer…';try{const secs=Math.round((Date.now()-r.t0)/1000),face=r.face?r.face.stop():null,stt=r.stt?await r.stt.stop():'';const out=await r.rec.stop();await saveAnswer(out.blob,out.ext,{secs,stt,face})}catch(e){msg.textContent='Could not save. Please record again.';btn.disabled=false}return}
  try{window.speechSynthesis&&speechSynthesis.cancel();const rec=iv.kind==='video'?await startVideo():await startVoice();const t0=Date.now();
    const stt=startSTT(),face=iv.kind==='video'?startFace($('cam')):null;
    REC={rec,t0,stt,face,timer:setInterval(()=>{const s=Math.floor((Date.now()-t0)/1000);const tm=$('timer');if(tm)tm.textContent=`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;if(s>=180&&REC)toggleRec()},500)};
    btn.textContent='Stop';btn.classList.add('on');msg.textContent='Recording… answer now, then tap Stop.'}
  catch(e){msg.innerHTML=`<span class="err">We could not use your ${iv.kind==='video'?'camera or microphone':'microphone'}. Allow access in your browser settings, then try again.</span>`;const ub=$('upBox');if(ub)ub.hidden=false}}
async function saveAnswer(blob,ext,meta={}){const{ivId,si}=arg,iv=IVS.find(x=>x.id===ivId),st=iv.stages[STAGES[si].k],saved=ls.get(recKey(iv,si))||{};
  const qi=arg.qi??Math.max(0,st.questions.findIndex(q=>!saved[q.id])),q=st.questions[qi],msg=$('recMsg');
  if(blob.size<2000){if(msg)msg.textContent='That recording was empty. Please record again.';const b=$('recBtn');if(b){b.disabled=false;b.textContent='Record answer';b.classList.remove('on')}return}
  if(blob.size>48*1048576){if(msg)msg.textContent='That video is too large. Keep each answer under 3 minutes.';return}
  if(msg)msg.textContent='Uploading your answer…';
  const path=`${U.id}/${iv.id}/${si}-${q.id}-${Date.now()}.${ext}`;const{error}=await sb.storage.from('answers').upload(path,blob,{upsert:true,contentType:blob.type||undefined});
  if(error){if(msg)msg.textContent='Upload failed. Check your internet and record again.';const b=$('recBtn');if(b){b.disabled=false;b.textContent='Record answer';b.classList.remove('on')}return}
  saved[q.id]={path,secs:meta.secs||0,stt:meta.stt||'',face:meta.face||null,source:meta.source||'recorded',idk:arg.idk===q.id};ls.set(recKey(iv,si),saved);arg={...arg,qi,silent:true,idk:null};stageView()}
async function submitStage(){const{ivId,si}=arg,iv=IVS.find(x=>x.id===ivId),saved=ls.get(recKey(iv,si))||{};
  const answers=Object.entries(saved).map(([qid,v])=>typeof v==='string'?{qid,path:v}:{qid,...v});if(!answers.length){const e=$('sErr');e.textContent='Record at least one answer first.';e.hidden=false;return}
  busy(si===2?'AI is reviewing your HR round and writing your full report… this can take 1 to 2 minutes. Keep this page open.':`AI is reviewing your ${STAGES[si].n.toLowerCase()}… about a minute. Keep this page open.`);
  try{const r=await api('submitStage',{id:iv.id,stage:si,answers});Object.assign(iv,r.interview);if(iv.status==='done'){go('report',iv.id);toast('Your full report is ready. We also emailed it to you.')}else go('stage',{ivId:iv.id,si})}
  catch(x){go('stage',{ivId:iv.id,si,silent:true});const e=$('sErr');if(e){e.textContent=x.message;e.hidden=false}}}
function stageDone(iv,si){const s=STAGES[si],ev=iv.stages[s.k].eval,nx=STAGES[si+1];
  app.innerHTML=`${back(iv.kind,'All rounds')}<h1>${s.n} complete</h1><div class="card score"><div class="big">${ev.score}<small>/100</small></div><div style="flex:1 1 240px"><span class="chip ${/Not|Needs|Borderline/.test(ev.verdict)?'wait':'okc'}">${esc(ev.verdict)}</span><p>${esc(ev.summary)}</p>${ev.body_language?`<p class="sm"><b>Body language:</b> ${esc(ev.body_language)}</p>`:''}</div></div>${deliveryCard(ev,iv.kind==='video')}
  ${nx?`<div class="card upsell"><div style="flex:1 1 220px"><span class="sm mute">Unlocked</span><h2>Round ${si+2}: ${nx.n}</h2><p class="sm">${nx.d}</p></div><button data-act="openStage" data-v="${si+1}" data-k="${iv.kind}">Start ${nx.n.toLowerCase()}</button></div><p class="sm mute">Your full report, with every answer reviewed and a download, comes after the HR round.</p>`:`<div class="btns"><button data-act="go" data-v="report" data-a="${iv.id}">Open my full report</button></div>`}`}

/* ---------- delivery checks (your own rules) ---------- */
const RULE_K=[['length','Answer length'],['pace','Speaking pace'],['fillers','Filler words'],['keywords','Key points'],['ownership','I vs we'],['numbers','Numbers'],['eye','Eye contact']];
function dMetrics(s,video){s=s||{};return [['Average answer',s.secs!=null?s.secs+'s':'\u2013'],['Speaking pace',s.wpm!=null?s.wpm+'/min':'\u2013'],['Filler words',s.fillers??'\u2013'],['"I" vs "we"',s.iShare!=null?s.iShare+'% I':'\u2013'],['Numbers used',s.numbers??'\u2013'],...(video?[['Eye contact',s.eye!=null?s.eye+'%':'\u2013']]:[])]}
function tipsList(r){const tips=[...new Set((r?.per||[]).flatMap(p=>(p.checks||[]).filter(c=>c.ok===false).map(c=>c.label+': '+c.tip)))].slice(0,5);return tips.length?`<h3>Fix these</h3><ul>${tips.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`:'<p class="sm saved">All delivery checks passed.</p>'}
function deliveryCard(ev,video){if(!ev?.rules)return'';return `<div class="card"><h2>Delivery checks</h2><p class="sm mute">Measured by CampusCrack's own rules. AI review ${ev.ai_score}/100 \u00b7 Delivery ${ev.rules_score}/100.</p><div class="stats">${dMetrics(ev.rules.summary,video).map(([l,v])=>stat(l,v)).join('')}</div>${tipsList(ev.rules)}</div>`}
function checksHtml(st,qid){const p=(st.eval?.rules?.per||[]).find(x=>x.id===qid);if(!p||!p.checks?.length)return'';return `<span class="lbl">Delivery checks \u00b7 ${p.score}/100</span><ul class="sm" style="list-style:none;padding:0">${p.checks.map(c=>`<li>${c.ok?'<span class="saved">\u2713</span>':'<span class="err">\u2717</span>'} ${esc(c.label)}: ${esc(c.value)} <span class="mute">(target ${esc(c.target)})</span>${c.ok?'':` \u2014 ${esc(c.tip)}`}</li>`).join('')}</ul>`}

/* ---------- reports ---------- */
function bars(obj,list){return list.map(([k,n,c])=>{const v=Math.max(0,Math.min(100,Math.round(+obj?.[k]||0)));return `<div class="rb"><b>${n}</b><div class="t"><span style="width:${v}%;background:${c||'var(--blue)'}"></span></div><em>${v}</em></div>`}).join('')}
function stageCards(stages){return stages?`<div class="card"><h2>Round results</h2>${STAGES.map((s,i)=>{const x=stages[s.k];return x?`<div class="stg done"><span class="n">${i+1}</span><div><b>${s.n}</b><span class="sm">${esc(x.summary)}</span></div><span class="chip ${/Not|Needs|Borderline/.test(x.verdict||'')?'wait':'okc'}">${x.score}/100 \u00b7 ${esc(x.verdict)}</span></div>`:''}).join('')}</div>`:''}
function reportView(){const iv=IVS.find(x=>x.id===arg),r=iv?.report;if(!r)return go('results');
  app.innerHTML=`${back('results','My results')}<div class="titlebar"><h1>Your full feedback report</h1><div class="btns"><button data-act="pdfReport" data-v="${iv.id}">Download feedback</button></div></div><p class="mute">${longDate(iv.finished_at)} \u00b7 ${iv.kind==='video'?'Video':'Voice'} interview \u00b7 ${esc(iv.role)}</p>
  <div class="card score"><div class="big">${r.overall}<small>/100</small></div><div style="flex:1 1 260px"><span class="chip">${esc(r.readiness)}</span><p>${esc(r.summary)}</p></div></div>
  ${stageCards(r.stages)}
  ${r.rules_score!=null?`<div class="card"><h2>Delivery checks by round</h2><p class="sm mute">CampusCrack's own rules: answer length, pace, filler words, "I" vs "we", numbers${iv.kind==='video'?', eye contact':''}. AI review ${r.ai_overall}/100 \u00b7 Delivery ${r.rules_score}/100.</p><div class="scroll"><div class="scroll"><table class="wide"><thead><tr><th>Round</th>${dMetrics({},iv.kind==='video').map(([l])=>`<th>${l}</th>`).join('')}<th>Score</th></tr></thead><tbody>${STAGES.map(s=>{const ev=iv.stages[s.k]?.eval;return ev?.rules?`<tr><td>${s.n}</td>${dMetrics(ev.rules.summary,iv.kind==='video').map(([,v])=>`<td class="n">${esc(v)}</td>`).join('')}<td class="n"><b>${ev.rules_score}</b></td></tr>`:''}).join('')}</tbody></table></div></div></div>`:''}
  <div class="card"><h2>Skill scores with evidence</h2>${DIMS.map(d=>{const x=r.dimensions?.[d.k]||{};return bars({v:x.score},[['v',d.n,d.c]])+`<p class="ev">\u201c${esc(x.evidence)}\u201d \u2014 <b>Missing:</b> ${esc(x.missing)}</p>`}).join('')}</div>
  <div class="card"><h2>HR qualities</h2>${bars(r.traits,TRAITS)}</div>
  <div class="g2"><div class="card"><h2>Strengths</h2><ul>${(r.strengths||[]).map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div><div class="card"><h2>Gaps to fix</h2><ul>${(r.gaps||[]).map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div></div>
  <div class="card"><h2>Practice tasks for today</h2><ul class="ticks">${(r.tasks||[]).map(t=>`<li><b>${esc(t.title)}</b> \u2014 ${esc(t.detail)}</li>`).join('')}</ul>${r.retest?`<p class="sm"><b>Retest:</b> ${esc(r.retest.when)} \u2014 ${esc(r.retest.focus)}</p>`:''}<div class="btns"><button data-act="go" data-v="${iv.kind}">Practise again</button><button class="gh" data-act="go" data-v="expert">Book an expert interview</button></div></div>
  <div class="card"><h2>Answer by answer</h2>${STAGES.map(s=>{const st=iv.stages[s.k];if(!st)return'';return `<h3>${s.n}</h3>`+st.questions.map(q=>{const a=(st.eval?.answers||[]).find(x=>x.id===q.id)||{};return `<details><summary>${esc(q.question)} \u00b7 <span style="color:var(--blue)">${a.score??'\u2013'}/10</span>${a.dk?' <span class="chip wait">Didn\u2019t know</span>':''}${a.relevance==='off_topic'?' <span class="chip wait">Off topic</span>':a.relevance==='partly'?' <span class="chip wait">Partly answered</span>':''}</summary>${a.relevance&&a.relevance!=='on_topic'&&a.relevance_note?`<span class="lbl">Did you answer the question?</span><p>${esc(a.relevance_note)}</p>`:''}${(st.answers||[]).find(x=>x.qid===q.id)?.source==='upload'?'':''}<span class="lbl">What you said</span><p>${esc(a.transcript||'(not answered)')}</p><span class="lbl">What was missing</span><p>${esc(a.missing)}</p><span class="lbl">Better structure</span><p>${esc(a.better_structure)}</p><span class="lbl">A stronger answer</span><p>${esc(a.sample_answer)}</p>${checksHtml(st,q.id)}</details>`}).join('')}).join('')}</div>`}
function results(){const done=IVS.filter(x=>x.status==='done').reverse(),xs=XB.filter(x=>x.status==='done').reverse();
  app.innerHTML=`<h1>My results</h1><div class="card"><h2>CV</h2>${CV?.review?`<p>CV score <b>${CV.review.resume_score}/100</b>${CV.rewrite?' \u00b7 rewritten CV ready':''}</p><div class="btns"><button class="gh" data-act="go" data-v="cv">CV report</button>${CV.rewrite?'<button class="gh" data-act="go" data-v="fix">Rewritten CV</button>':''}</div>`:'<button data-act="go" data-v="cv">Get free CV diagnosis</button>'}</div>
  <div class="card"><h2>Interview reports</h2>${done.length?`<table class="stack"><thead><tr><th>Date</th><th>Type</th><th>Score</th><th></th></tr></thead><tbody>${done.map(x=>`<tr><td>${fmt(x.finished_at)}</td><td>${x.kind==='video'?'Video':'Voice'}</td><td class="n"><b>${x.report?.overall}</b>/100</td><td><button class="lk" data-act="go" data-v="report" data-a="${x.id}">Open</button></td></tr>`).join('')}</tbody></table>`:'<p class="sm">No reports yet.</p><button data-act="go" data-v="voice">Take an AI interview</button>'}</div>
  ${xs.length?`<div class="card"><h2>Expert feedback</h2>${xs.map(x=>`<p><b>Live interview, ${fmt(x.reviewed_at)}</b> \u00b7 ${x.review?.overall}/100 <button class="lk" data-act="go" data-v="expertfb" data-a="${x.id}">Open</button></p>`).join('')}</div>`:''}`}

/* ---------- 5. expert ---------- */
function expertView(){
  app.innerHTML=`${back()}<h1>${SVC.expert.n}</h1><p class="mute">${SVC.expert.d}</p>
  <div class="card"><h2>One live session, all three rounds</h2>${STAGES.map((s,i)=>`<div class="stg open"><span class="n">${i+1}</span><div><b>${s.n}</b><span class="sm mute">${s.d}</span></div></div>`).join('')}<ul class="ticks" style="margin-top:12px"><li>About 30 to 40 minutes on Google Meet</li><li>Questions built from your confirmed CV and target role</li><li>Full feedback report in CampusCrack and by email</li></ul></div>
  ${XB.slice().reverse().map(x=>`<div class="card"><div class="titlebar"><h2>${x.slot_at?esc(istText(x.slot_at)):'Interview booked'}</h2><span class="chip ${x.status==='done'?'okc':'wait'}">${x.status==='done'?'Feedback ready':x.slot_at?'Booked':'Pick a time'}</span></div>
    ${x.status==='done'?`<div class="btns"><button data-act="go" data-v="expertfb" data-a="${x.id}">View feedback</button></div>`
     :x.slot_at?`<p class="sm">India time. ${x.meet_link?`Join on Google Meet: <a href="${esc(x.meet_link)}" target="_blank" rel="noopener">${esc(x.meet_link)}</a>`:'Your Google Meet link will be emailed to you before the session.'}</p><div class="btns"><a class="btn gh" href="${esc(gcal(x.slot_at))}" target="_blank" rel="noopener">Add to Google Calendar</a></div>`
     :`<div id="slotBox" data-id="${x.id}"><p class="sm mute">Loading free slots…</p></div>`}</div>`).join('')}
  ${access('expert')?(cvOk()?`<div class="card"><h2>${XB.length?'Book another interview':'Pick your time slot'}</h2><p class="sm">${esc(availText())} Book at least ${esc((SET.schedule||{}).leadDays??7)} days ahead.</p><div id="slotBox"><p class="sm mute">Loading free slots…</p></div></div>`:`<div class="card"><p>First confirm your CV details.</p><button data-act="go" data-v="cvcheck">Check my CV details</button></div>`):payGate('expert')}`;
  const box=$('slotBox');if(box)loadSlots(box)}
function availText(){const S={sat:[1,2,4,5],sun:[1,2,3,4,5],start:'12:00',end:'20:00',...(SET.schedule||{})},o=['1st','2nd','3rd','4th','5th'],d=(n,w)=>!w.length?'':w.length===5?`every ${n}`:w.length===4?`${n}s except the ${o[[1,2,3,4,5].find(x=>!w.includes(x))-1]}`:`${w.map(x=>o[x-1]).join(', ')} ${n}`,h=t=>{const[H,M]=t.split(':').map(Number);return `${H%12||12}${M?':'+String(M).padStart(2,'0'):''} ${H<12?'am':'pm'}`};
  const ds=[d('Saturday',S.sat),d('Sunday',S.sun)].filter(Boolean).join(' and ');return ds?`${ds[0].toUpperCase()+ds.slice(1)}, ${h(S.start)} to ${h(S.end)}, India time.`:''}
const istText=iso=>new Date(iso).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',weekday:'short',day:'numeric',month:'short',hour:'numeric',minute:'2-digit'});
const gcal=iso=>{const f=t=>new Date(t).toISOString().replace(/[-:]/g,'').replace(/\.\d+/,''),t=new Date(iso).getTime();return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent('CampusCrack expert mock interview')}&dates=${f(t)}/${f(t+45*60000)}&details=${encodeURIComponent('Live mock interview on Google Meet. The Meet link is emailed to you before the session.')}`};
let PICK=null;
async function loadSlots(box){let r;try{r=await api('slots')}catch(e){box.innerHTML=`<p class="err">${esc(e.message)}</p>`;return}
  if(!box.isConnected)return;const L=r.slots||[];if(!L.length){box.innerHTML='<p class="sm">All slots in the next few weeks are booked. Please check again in a few days.</p>';return}
  const days={};L.forEach(t=>{const k=new Date(t).toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata',weekday:'short',day:'numeric',month:'short'});(days[k]=days[k]||[]).push(t)});
  const keys=Object.keys(days);PICK=null;
  const draw=d=>{box.innerHTML=`<div class="chips" style="display:flex;flex-wrap:wrap;gap:8px;margin:8px 0">${keys.map(k=>`<button class="${k===d?'':'gh'}" data-act="slotDay" data-v="${esc(k)}">${esc(k)}</button>`).join('')}</div>
   <div style="display:flex;flex-wrap:wrap;gap:8px;margin:8px 0">${days[d].map(t=>`<button class="${PICK===t?'':'gh'}" data-act="slotPick" data-v="${t}">${new Date(t).toLocaleTimeString('en-IN',{timeZone:'Asia/Kolkata',hour:'numeric',minute:'2-digit'})}</button>`).join('')}</div>
   <p class="err" id="xErr" hidden></p><div class="btns"><button data-act="reqExpert" ${PICK?'':'disabled'}>${PICK?'Book '+esc(istText(PICK)):'Pick a time'}</button></div>`;box.dataset.day=d};
  box._draw=draw;draw(box.dataset.day&&days[box.dataset.day]?box.dataset.day:keys[0])}
function expertFb(){const x=XB.find(b=>b.id===arg),r=x?.review;if(!r)return go('results');
  app.innerHTML=`${back('results','My results')}<div class="titlebar"><h1>Expert interview feedback</h1><div class="btns"><button data-act="pdfExpert" data-v="${x.id}">Download feedback</button></div></div><p class="mute">${longDate(r.at)}</p>
  <div class="card score"><div class="big">${r.overall}<small>/100</small></div><p style="flex:1 1 260px">${esc(r.summary)}</p></div>${stageCards(r.stages)}
  <div class="card"><h2>Skill scores</h2>${bars(r.dims,DIMS.map(d=>[d.k,d.n,d.c]))}</div><div class="card"><h2>HR qualities</h2>${bars(r.traits,TRAITS)}</div>
  ${[['What went well',r.good],['What to improve',r.improve],['Body language and confidence',r.body],['Next steps',r.next]].filter(z=>z[1]).map(([h,t])=>`<div class="card"><h2>${h}</h2><p style="white-space:pre-wrap">${esc(t)}</p></div>`).join('')}`}

/* ---------- profile ---------- */
function profile(){const p=P;
  app.innerHTML=`<h1>Profile</h1><div class="card"><div class="g2">${[['name','Full name'],['mobile','Mobile number'],['email','Email'],['location','Location'],['stream','Stream'],['role','Role you are applying for'],['college','College']].map(([k,n])=>`<div><label for="pf_${k}">${n}</label><input id="pf_${k}" value="${esc(p[k])}"></div>`).join('')}</div>
   <label for="pf_jd">Job description</label><textarea id="pf_jd" style="min-height:80px">${esc(p.jd)}</textarea><div class="btns"><button data-act="saveProf">Save</button><span class="sm mute" id="pfOk"></span></div></div>
  <div class="card"><h2>Your CV</h2><p class="sm">Upload a new CV to read it again. You will check the details before they are used.</p><input id="pfFile" type="file" accept=".pdf,image/*"><p class="err" id="pfErr" hidden></p><div class="btns"><button class="gh" data-act="newCv">Upload new CV</button><button class="gh" data-act="go" data-v="cvcheck">Check CV details</button></div></div>`}

/* ---------- admin ---------- */
async function adminLoad(){busy('Loading…');ADM=await api('adminData');}
const pName=uid=>(ADM.profiles||[]).find(p=>p.id===uid)||{};
async function aStudents(){if(!ADM)await adminLoad();const ivBy=uid=>(ADM.interviews||[]).filter(i=>i.user_id===uid&&i.status==='done');
  app.innerHTML=`<h1>Students</h1><div class="stats">${stat('Students',ADM.profiles.length)}${stat('Reports done',ADM.interviews.filter(i=>i.status==='done').length)}${stat('Revenue','\u20b9'+ADM.purchases.reduce((a,p)=>a+(+p.amount||0),0))}</div>
  <div class="card"><table class="stack"><thead><tr><th>Student</th><th>Contact</th><th>Role</th><th>CV</th><th>Last report</th><th>Joined</th></tr></thead><tbody>${ADM.profiles.map(p=>{const l=ivBy(p.id)[0];return `<tr><td><b>${esc(p.name)}</b><br><span class="sm mute">${esc(p.stream)} \u00b7 ${esc(p.location)}</span></td><td class="sm">${esc(p.mobile)}<br>${esc(p.email)}</td><td>${esc(p.role)}</td><td class="n">${ADM.cvs[p.id]?.score??'\u2013'}</td><td class="n">${l?l.overall+'/100':'\u2013'}</td><td>${fmt(p.created_at)}</td></tr>`}).join('')}</tbody></table>
  <div class="btns"><button class="gh" data-act="csv">Copy for Excel</button><button class="gh" data-act="aRefresh">Refresh</button><span class="sm mute" id="csvMsg"></span></div></div>`}
async function aPay(){if(!ADM)await adminLoad();
  app.innerHTML=`<h1>Payments</h1><div class="card"><table class="stack"><thead><tr><th>Date</th><th>Student</th><th>Service</th><th>Amount</th><th>Razorpay ID</th><th>Used</th></tr></thead><tbody>${ADM.purchases.map(p=>`<tr><td>${fmt(p.created_at)}</td><td>${esc(pName(p.user_id).name)}</td><td>${esc(SVC[p.service]?.n)}</td><td class="n">\u20b9${p.amount}</td><td class="sm">${esc(p.razorpay_payment_id)}</td><td>${p.used_for?'Yes':'Not yet'}</td></tr>`).join('')||'<tr><td>No payments yet.</td></tr>'}</tbody></table></div>`}
async function aSettings(){if(!ADM)await adminLoad();const s=ADM.settings;
  app.innerHTML=`<h1>Settings</h1><div class="card"><h2>Prices (\u20b9)</h2><div class="g2">${['fix','voice','video','expert'].map(k=>`<div><label for="pr_${k}">${SVC[k].n}</label><input id="pr_${k}" inputmode="numeric" value="${esc(s.prices?.[k])}"></div>`).join('')}</div>
  <h3>Expert interview availability (India time)</h3>${(()=>{const S={sat:[1,2,4,5],sun:[1,2,3,4,5],start:'12:00',end:'20:00',slots:8,leadDays:7,horizonDays:42,...(s.schedule||{})},wk=(d,n)=>[1,2,3,4,5].map(w=>`<label class="check" style="display:inline-flex;margin-right:10px"><input type="checkbox" id="sc_${d}${w}" ${S[d].includes(w)?'checked':''}><span>${['1st','2nd','3rd','4th','5th'][w-1]}</span></label>`).join('');
   return `<p class="sm"><b>Saturdays:</b></p>${wk('sat')}<p class="sm"><b>Sundays:</b></p>${wk('sun')}<div class="g2"><div><label for="scS">From</label><input id="scS" type="time" value="${esc(S.start)}"></div><div><label for="scE">To</label><input id="scE" type="time" value="${esc(S.end)}"></div><div><label for="scN">Slots per day</label><input id="scN" inputmode="numeric" value="${esc(S.slots)}"></div><div><label for="scL">Book at least (days ahead)</label><input id="scL" inputmode="numeric" value="${esc(S.leadDays)}"></div><div><label for="scH">Show slots up to (days ahead)</label><input id="scH" inputmode="numeric" value="${esc(S.horizonDays)}"></div></div><input type="hidden" id="bookL" value="${esc(s.booking_link||'')}">`})()}
  <div class="btns"><button data-act="saveSettings">Save</button><span class="sm mute" id="setMsg"></span></div></div>
  ${rulesEditor(s.rules)}`}
function rulesEditor(R){if(!R)return'';const num=(id,v)=>`<input id="${id}" inputmode="numeric" value="${esc(v)}" style="min-width:64px">`;
  return `<div class="card"><h2>Evaluation rules</h2><p class="sm">Your own checks for every recorded answer, calculated by CampusCrack itself. They count for the share of each round's score you set here; the rest comes from the AI review.</p>
  <div class="g2"><div><label for="ruW">Share of score from your rules (%)</label>${num('ruW',R.weight)}</div><div><label for="ruF">Filler words to count <small>(comma separated)</small></label><input id="ruF" value="${esc((R.fillers||[]).join(', '))}"></div></div>
  ${STAGES.map(st=>{const c=R[st.k];return `<h3>${st.n}</h3><div class="g2">
   <div><label>Answer length (seconds)</label><div class="row">${num(`r_${st.k}_l0`,c.len[0])}${num(`r_${st.k}_l1`,c.len[1])}</div></div>
   <div><label>Speaking pace (words/min)</label><div class="row">${num(`r_${st.k}_p0`,c.wpm[0])}${num(`r_${st.k}_p1`,c.wpm[1])}</div></div>
   <div><label>Max filler words</label>${num(`r_${st.k}_fm`,c.fillerMax)}</div><div><label>Min numbers mentioned</label>${num(`r_${st.k}_nm`,c.numMin)}</div>
   <div><label>Min "I" share (%) <small>0 = off</small></label>${num(`r_${st.k}_im`,c.iMin)}</div><div><label>Min eye contact (%) <small>video</small></label>${num(`r_${st.k}_em`,c.eyeMin)}</div></div>
   <label>Must-mention words <small>(comma separated, optional)</small></label><input id="r_${st.k}_kw" value="${esc((c.keywords||[]).join(', '))}">
   <label>Weights <small>(points each check is worth; 0 = not used)</small></label><div class="g2" style="grid-template-columns:repeat(auto-fit,minmax(110px,1fr))">${RULE_K.map(([k,n])=>`<div><label class="sm" style="margin:4px 0">${n}</label>${num(`r_${st.k}_w_${k}`,c.w[k])}</div>`).join('')}</div>`}).join('')}
  <h3>Video upload checks</h3><p class="sm mute">Every video answer must pass these before it is accepted.</p>
  <label class="check"><input type="checkbox" id="rvS" ${R.video?.strict!==false?'checked':''}><span>Strict: reject videos that fail any check</span></label>
  <div class="g2"><div><label>Recorded within (minutes)</label>${num('rvA',R.video?.maxAgeMin??15)}</div><div><label>Length (seconds)</label><div class="row">${num('rv0',R.video?.minSecs??20)}${num('rv1',R.video?.maxSecs??180)}</div></div>
   <div><label>Face visible at least (%)</label>${num('rvF',R.video?.faceMin??80)}</div><div><label>Looking at camera at least (%)</label>${num('rvE',R.video?.eyeMin??50)}</div><div><label>Max file size (MB)</label>${num('rvM',R.video?.maxMB??60)}</div></div>
  <label class="check"><input type="checkbox" id="rvO" ${R.video?.oneFace!==false?'checked':''}><span>Only the student may be in the frame</span></label>
  <h3>\u201cI don't know\u201d answers</h3><label>Allowed per round</label>${num('rIdk',R.idkMax??1)}
  <div class="btns"><button data-act="saveSettings">Save rules</button><span class="sm mute" id="ruMsg"></span></div></div>`}
function readRules(){if(!$('ruW'))return null;const n=id=>Math.max(0,Math.round(+$(id).value||0)),list=id=>$(id).value.split(',').map(x=>x.trim().toLowerCase()).filter(Boolean);
  return{weight:Math.min(100,n('ruW')),fillers:list('ruF'),...Object.fromEntries(STAGES.map(st=>[st.k,{len:[n(`r_${st.k}_l0`),n(`r_${st.k}_l1`)],wpm:[n(`r_${st.k}_p0`),n(`r_${st.k}_p1`)],fillerMax:n(`r_${st.k}_fm`),numMin:n(`r_${st.k}_nm`),iMin:Math.min(100,n(`r_${st.k}_im`)),eyeMin:Math.min(100,n(`r_${st.k}_em`)),keywords:list(`r_${st.k}_kw`),w:Object.fromEntries(RULE_K.map(([k])=>[k,n(`r_${st.k}_w_${k}`)]))}])),video:{strict:$('rvS').checked,maxAgeMin:n('rvA'),minSecs:n('rv0'),maxSecs:n('rv1'),faceMin:Math.min(100,n('rvF')),eyeMin:Math.min(100,n('rvE')),maxMB:n('rvM'),oneFace:$('rvO').checked},idkMax:n('rIdk')}}
const gcalAdmin=(b,p)=>{const f=t=>new Date(t).toISOString().replace(/[-:]/g,'').replace(/\.\d+/,''),t=new Date(b.slot_at).getTime();return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent('CampusCrack interview: '+p.name)}&dates=${f(t)}/${f(t+45*60000)}&details=${encodeURIComponent(`${p.name} | ${p.role} | ${p.mobile}`)}`};
async function aExpert(){if(!ADM)await adminLoad();const todo=ADM.bookings.filter(b=>b.status!=='done').sort((a,b)=>String(a.slot_at||'9').localeCompare(String(b.slot_at||'9'))),done=ADM.bookings.filter(b=>b.status==='done');
  const row=b=>{const p=pName(b.user_id);return `<div class="card titlebar"><div><b>${esc(p.name)}</b> <span class="sm mute">\u00b7 ${esc(p.role)} \u00b7 ${esc(p.mobile)}</span><br><span class="sm">${b.slot_at?'<b>'+esc(istText(b.slot_at))+'</b> (India time)':'No time picked yet'}</span>
    ${b.status!=='done'&&b.slot_at?`<div class="row" style="margin-top:8px"><input id="ml_${b.id}" placeholder="https://meet.google.com/..." value="${esc(b.meet_link||'')}" aria-label="Google Meet link"><button class="gh" data-act="setMeet" data-v="${b.id}">${b.meet_link?'Update & resend':'Send Meet link'}</button></div><p class="sm"><a href="${esc(gcalAdmin(b,p))}" target="_blank" rel="noopener">Add to my Google Calendar</a> \u00b7 <span id="mm_${b.id}" class="mute"></span></p>`:''}</div><button class="${b.status==='done'?'gh':''}" data-act="go" data-v="a_console" data-a="${b.id}">${b.status==='done'?'Edit feedback':'Open interview'}</button></div>`};
  app.innerHTML=`<h1>Expert interviews</h1><div class="card"><h2>Your routine</h2><ol class="flow"><li><span>The student pays and picks a free slot. You get an email with an \u201cAdd to my Google Calendar\u201d link: add the event with a Google Meet link, then paste the Meet link here and tap Send.</span></li><li><span>During the Meet call, open their interview here. Questions for all three rounds come from their confirmed CV.</span></li><li><span>Tap a 1\u20135 rating and jot a few words per answer, and rate the HR qualities.</span></li><li><span>Tap <b>Write feedback with AI</b>, check it, tap <b>Send</b>. The student gets it in CampusCrack and by email.</span></li></ol></div>
  <h2 class="sec">Waiting</h2>${todo.map(row).join('')||'<p class="mute">None.</p>'}<h2 class="sec">Feedback sent</h2>${done.map(row).join('')||'<p class="mute">None yet.</p>'}`}
function aConsole(){const b=ADM?.bookings.find(x=>x.id===arg);if(!b)return go('a_expert');const p=pName(b.user_id),N=b.notes||{ratings:{},notes:{},traits:{},overall:''},fb=b.review||b._draft||{},stg=fb.stages||{};b.notes=N;
  const fld=(k,l)=>`<label for="cf_${k}">${l}</label><textarea id="cf_${k}" style="min-height:60px">${esc(fb[k]||'')}</textarea>`;
  app.innerHTML=`<button class="back" data-act="go" data-v="a_expert">\u2190 All interviews</button><h1>${esc(p.name)}</h1><p class="mute">${esc(p.role)} \u00b7 ${esc(p.stream)} \u00b7 ${esc(p.location)} \u00b7 ${esc(p.mobile)} \u00b7 ${esc(p.email)}</p>
  <details class="card"><summary>Confirmed CV and job description</summary><pre class="cv">${esc(ADM.cvs[b.user_id]?.text||'')}</pre>${p.jd?`<pre class="cv">${esc(p.jd)}</pre>`:''}</details>
  <div class="card"><h2>Interview, round by round</h2>${b.questions?STAGES.map(s=>`<h3>${s.n}</h3>${b.questions.map((q,i)=>q.stage===s.k?`<div class="qbox"><b>Q${i+1}. ${esc(q.question)}</b><div class="rate">${[1,2,3,4,5].map(n=>`<button class="${N.ratings[i]===n?'on':''}" data-act="cRate" data-i="${i}" data-v="${n}">${n}</button>`).join('')}</div><input class="cnote" data-i="${i}" placeholder="A few words" value="${esc(N.notes[i]||'')}"></div>`:'').join('')}`).join('')
    +`<h3>HR qualities (1\u20135)</h3>${TRAITS.map(([k,n])=>`<div class="qbox"><b>${n}</b><div class="rate">${[1,2,3,4,5].map(v=>`<button class="${N.traits[k]===v?'on':''}" data-act="cTrait" data-k="${k}" data-v="${v}">${v}</button>`).join('')}</div></div>`).join('')}`
    :`<p class="sm">Prepare questions for all three rounds from this student's CV.</p><button data-act="cqGen">Prepare questions with AI</button>`}
   <label for="cOverall">Overall notes</label><textarea id="cOverall" style="min-height:70px">${esc(N.overall||'')}</textarea><div class="btns"><button data-act="cDraft">Write feedback with AI</button><span class="sm mute" id="cMsg"></span></div></div>
  <div class="card"><h2>Feedback to send</h2>${STAGES.map(s=>{const v=stg[s.k]||{};return `<h3>${s.n}</h3><div class="g2"><div><label for="css_${s.k}">Score</label><input id="css_${s.k}" inputmode="numeric" value="${esc(v.score??'')}"></div><div><label for="csv_${s.k}">Result</label><select id="csv_${s.k}">${(s.k==='basic'?['Eligible','Borderline','Not yet eligible']:['Strong','Good','Needs work']).map(o=>`<option ${v.verdict===o?'selected':''}>${o}</option>`).join('')}</select></div></div><label for="csm_${s.k}">Summary</label><textarea id="csm_${s.k}" style="min-height:56px">${esc(v.summary||'')}</textarea>`}).join('')}
   <h3>Overall and skills</h3><div class="g2">${[['overall','Overall'],...DIMS.map(d=>[d.k,d.n])].map(([k,n])=>`<div><label for="cs_${k}">${n}</label><input id="cs_${k}" inputmode="numeric" value="${esc(k==='overall'?(fb.overall??''):(fb.dims?.[k]??''))}"></div>`).join('')}</div>
   ${fld('summary','Summary')}${fld('good','What went well')}${fld('improve','What to improve')}${fld('body','Body language and confidence')}${fld('next','Next steps')}
   <div class="btns"><button data-act="cSend">${b.status==='done'?'Update and send again':'Send to student'}</button><span class="sm mute" id="cSent"></span></div></div>`;
  document.querySelectorAll('.cnote').forEach(inp=>inp.oninput=()=>{N.notes[inp.dataset.i]=inp.value});$('cOverall').oninput=()=>{N.overall=$('cOverall').value}}
function cRead(b){const n=id=>Math.max(0,Math.min(100,Math.round(+($(id)?.value)||0))),g=k=>($('cf_'+k)?.value||'').trim();
  return{overall:n('cs_overall'),dims:Object.fromEntries(DIMS.map(d=>[d.k,n('cs_'+d.k)])),stages:Object.fromEntries(STAGES.map(s=>[s.k,{score:n('css_'+s.k),verdict:$('csv_'+s.k).value,summary:($('csm_'+s.k).value||'').trim()}])),traits:b._draft?.traits||b.review?.traits||Object.fromEntries(TRAITS.map(([k])=>[k,(b.notes.traits[k]||0)*20])),summary:g('summary'),good:g('good'),improve:g('improve'),body:g('body'),next:g('next')}}

/* ---------- PDF ---------- */
const clean=s=>String(s??'').replace(/[\u201C\u201D]/g,'"').replace(/[\u2018\u2019]/g,"'").replace(/[\u2013\u2014]/g,'-').replace(/\u20b9/g,'Rs ').replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g,'');
function pdf(title,sub,blocks,file){const d=new window.jspdf.jsPDF({unit:'pt',format:'a4'}),PW=d.internal.pageSize.getWidth(),H=d.internal.pageSize.getHeight(),M=48,W=PW-2*M;let y=M;
  const bar=()=>{d.setFillColor(10,92,255);d.rect(0,0,PW,6,'F')};bar();const need=h=>{if(y+h>H-M){d.addPage();bar();y=M}};
  const txt=(s,size,style,col,gap)=>{if(!s&&s!==0)return;d.setFont('helvetica',style);d.setFontSize(size);d.setTextColor(...(col||[17,19,24]));for(const l of d.splitTextToSize(clean(s),W)){need(size*1.4);d.text(l,M,y+size);y+=size*1.4}y+=gap||0};
  txt('CampusCrack AI',10,'bold',[10,92,255],6);txt(title,20,'bold',null,4);txt(sub,10,'normal',[90,96,110],14);
  for(const b of blocks){if(b.h){y+=10;need(40);txt(b.h,13.5,'bold',[10,92,255],5)}else if(b.big)txt(b.big,16,'bold',null,6);else if(b.li)txt('-  '+b.li,10.5,'normal',null,3);else{if(b.lbl)txt(b.lbl,11,'bold',null,2);if(b.p)txt(b.p,10.5,'normal',null,8)}}
  const n=d.getNumberOfPages();for(let i=1;i<=n;i++){d.setPage(i);d.setFont('helvetica','normal');d.setFontSize(8);d.setTextColor(120,120,120);d.text(`CampusCrack AI - practice guidance, not a prediction of selection - page ${i} of ${n}`,M,H-24)}d.save(file)}
const fn=s=>clean(s).replace(/[^A-Za-z0-9]+/g,'-').replace(/^-|-$/g,'')||'CampusCrack';
const stageBlocks=r=>r.stages?[{h:'Round results'},...STAGES.filter(s=>r.stages[s.k]).map(s=>({lbl:`${s.n}: ${r.stages[s.k].score}/100 - ${r.stages[s.k].verdict}`,p:r.stages[s.k].summary}))]:[];

/* ---------- actions ---------- */
const ACT={
 go:b=>go(b.dataset.v,b.dataset.a),
 logout:async()=>{await sb.auth.signOut();location.reload()},
 login:async b=>{if(b.disabled)return;const e=$('lEmail').value.trim(),er=$('lErr');er.hidden=true;if(!/^\S+@\S+\.\S+$/.test(e)){er.textContent='Please enter a valid email.';er.hidden=false;return}
   b.disabled=true;const t=b.textContent;b.textContent='Sending…';
   const{error}=await sb.auth.signInWithOtp({email:e,options:{emailRedirectTo:location.origin+location.pathname}});b.disabled=false;b.textContent=t;
   if(error){er.textContent=/rate|seconds/i.test(error.message)?'Please wait a minute before asking for another link.':/database error/i.test(error.message)?'Your link may already be on its way. Check your email (and Spam) before trying again.':error.message;er.hidden=false;return}$('lMsg').innerHTML='<b>Check your email</b> (and Spam) and tap the login link. You can close this tab.'},
 cvAdd:b=>{cvCollect();const k=b.dataset.k;CV.data[k]=[...(CV.data[k]||[]),k==='experience'?{company:'',title:'',dates:'',location:'',current:false,points:[]}:{title:'',where:'',points:[]}];cvcheck()},
 cvDel:b=>{cvCollect();CV.data[b.dataset.k].splice(+b.dataset.v,1);cvcheck()},
 cvConfirm:async()=>{const d=cvCollect(),er=$('cvErr');er.hidden=true;
   if(d.experience.some(e=>!e.company||!e.title)){er.textContent='Every job needs a company and a job title. Remove empty jobs.';er.hidden=false;return}
   if(d.experience.filter(e=>e.current).length>1){er.textContent='Only one job can be your current job.';er.hidden=false;return}
   d.unsure=[];const{error}=await sb.from('cvs').update({data:d,confirmed:true,review:null,updated_at:new Date().toISOString()}).eq('user_id',U.id);if(error){er.textContent=error.message;er.hidden=false;return}
   CV={...CV,data:d,confirmed:true,review:null};toast('Thank you. Your CV details are confirmed.');if(arg==='review'||!CV.review)ACT.review();else go('cv')},
 review:async()=>{busy('Reviewing your CV like a recruiter…');try{const r=await api('reviewCv');CV.review=r.review;go('cv')}catch(x){go('cv');const e=$('cErr');if(e){e.textContent=x.message;e.hidden=false}}},
 doFix:async()=>{const co=$('fCo').value.trim(),ro=$('fRole').value.trim(),jd=$('fJd').value.trim(),fe=$('fErr');fe.hidden=true;
   if(!co||!ro||jd.length<80){fe.textContent='Add the company name, the role and the full job description.';fe.hidden=false;return}
   busy(`Rewriting your CV for ${ro} at ${co}… about a minute.`);try{const r=await api('rewriteCv',{company:co,role:ro,jd});CV.rewrite=r.rewrite;await load();go('fix')}catch(x){go('fix');const e=$('fErr');if(e){e.textContent=x.message;e.hidden=false}else toast(x.message)}},
 pay:b=>pay(b.dataset.v),
 startIv:async b=>{const k=b.dataset.v,jd=$('pJd').value.trim();busy('Preparing your Basic interview…');try{const r=await api('startInterview',{kind:k,jd});await load();go('stage',{ivId:r.interview.id,si:0})}catch(x){go(k);const e=$('pErr');if(e){e.textContent=x.message;e.hidden=false}}},
 openStage:async b=>{const k=b.dataset.k,si=+b.dataset.v,iv=activeIv(k);if(!iv)return;if(iv.stages?.[STAGES[si].k])return go('stage',{ivId:iv.id,si});busy(`Preparing your ${STAGES[si].n.toLowerCase()}…`);try{const r=await api('openStage',{id:iv.id,stage:si});Object.assign(iv,r.interview);go('stage',{ivId:iv.id,si})}catch(x){go(k);toast(x.message)}},
 ivCancel:async b=>{if(!confirmBox())return;await api('cancelInterview',{id:b.dataset.v});await load();go(view)},
 listen:()=>{const{ivId,si}=arg,iv=IVS.find(x=>x.id===ivId),st=iv.stages[STAGES[si].k],saved=ls.get(recKey(iv,si))||{};const qi=arg.qi??Math.max(0,st.questions.findIndex(q=>!saved[q.id]));speak(st.questions[qi].question)},
 rec:()=>toggleRec(),
 idkOn:()=>{const{ivId,si}=arg,iv=IVS.find(x=>x.id===ivId),st=iv.stages[STAGES[si].k];arg={...arg,idk:st.questions[arg.qi].id,silent:true};stageView()},
 idkOff:()=>{arg={...arg,idk:null,silent:true};stageView()},
 qGo:b=>{if(REC){REC.rec.cancel();REC.stt?.stop();REC.face?.stop();clearInterval(REC.timer);REC=null}arg={...arg,qi:+b.dataset.v,silent:false};stageView();window.scrollTo(0,0)},
 submitStage:()=>submitStage(),
 setMeet:async b=>{const id=b.dataset.v,m=$('mm_'+id);try{const r=await api('setMeet',{id,meet_link:$('ml_'+id).value});m.textContent=r.emailed?'Sent to the student.':'Saved. Email could not be sent; share the link yourself.';ADM=null}catch(x){m.textContent=x.message}},
 slotDay:b=>{const box=$('slotBox');PICK=null;box._draw(b.dataset.v)},
 slotPick:b=>{const box=$('slotBox');PICK=b.dataset.v;box._draw(box.dataset.day)},
 reqExpert:async()=>{if(!PICK)return;const box=$('slotBox'),btn=box.querySelector('[data-act=reqExpert]');btn.disabled=true;btn.textContent='Booking…';
   try{await api('requestExpert',{slot:PICK,id:box.dataset.id||undefined});await load();toast('Booked. Check your email for the confirmation.');go('expert')}catch(x){const e=$('xErr');if(e){e.textContent=x.message;e.hidden=false}btn.disabled=false;loadSlots(box)}},
 saveProf:async()=>{const row={id:U.id};for(const k of['name','mobile','email','location','stream','role','college'])row[k]=$('pf_'+k).value.trim();row.jd=$('pf_jd').value.trim();const{error}=await sb.from('profiles').upsert(row);if(error){toast(error.message);return}P={...P,...row};$('pfOk').textContent='Saved.'},
 newCv:async()=>{const f=$('pfFile').files[0],er=$('pfErr');if(!f){er.textContent='Choose a PDF or photo first.';er.hidden=false;return}try{await readCv(f,'')}catch(x){profile();$('pfErr').textContent=x.message;$('pfErr').hidden=false}},
 pdfCv:()=>{const r=CV.review;pdf('CV diagnosis report',`${P.name} | ${P.role} | ${longDate()}`,[{big:`CV score: ${r.resume_score}/100`},{p:r.fit_summary},{h:'Skills this role needs'},...(r.role_skills||[]).map(s=>({li:`${s.skill} (${s.status}): ${s.note}`})),{h:'Fix these before your interview'},...(r.missing_info||[]).map(x=>({li:x})),{h:'Questions a recruiter will surely ask'},...(r.likely_questions||[]).map(x=>({li:x}))],`CV-Report-${fn(P.name)}.pdf`)},
 pdfFix:()=>{const f=CV.rewrite;pdf(f.name,f.contact,[{p:f.headline},{h:'Summary'},{p:f.summary},{h:'Experience'},...(f.experience||[]).flatMap(e=>[{lbl:`${e.title}, ${e.org}  |  ${e.dates||''}`},...(e.bullets||[]).map(x=>({li:x}))]),...((f.projects||[]).length?[{h:'Projects'},...f.projects.flatMap(e=>[{lbl:e.title},...(e.bullets||[]).map(x=>({li:x}))])]:[]),{h:'Education'},...(f.education||[]).map(e=>({li:[e.title,e.place,e.dates,e.detail].filter(Boolean).join(', ')})),{h:'Skills'},{p:(f.skills||[]).join('  |  ')},...((f.achievements||[]).length?[{h:'Achievements'},...f.achievements.map(x=>({li:x}))]:[])],`CV-${fn(f.name)}.pdf`)},
 pdfReport:b=>{const iv=IVS.find(x=>x.id===b.dataset.v),r=iv.report;pdf('Interview feedback report',`${P.name} | ${iv.role} | ${iv.kind} interview | ${longDate(iv.finished_at)}`,[{big:`Overall: ${r.overall}/100 - ${r.readiness}`},{p:r.summary},...stageBlocks(r),...(r.rules_score!=null?[{h:'Delivery checks (CampusCrack rules)'},{p:`AI review ${r.ai_overall}/100 - Delivery ${r.rules_score}/100`},...STAGES.filter(s=>iv.stages[s.k]?.eval?.rules).map(s=>({li:`${s.n}: `+dMetrics(iv.stages[s.k].eval.rules.summary,iv.kind==='video').map(([l,v])=>`${l} ${v}`).join(', ')}))]:[]),{h:'Skill scores'},...DIMS.map(d=>({lbl:`${d.n}: ${r.dimensions?.[d.k]?.score}/100`,p:'Missing: '+(r.dimensions?.[d.k]?.missing||'-')})),{h:'HR qualities'},...TRAITS.map(([k,n])=>({li:`${n}: ${r.traits?.[k]}/100`})),{h:'Strengths'},...(r.strengths||[]).map(x=>({li:x})),{h:'Gaps to fix'},...(r.gaps||[]).map(x=>({li:x})),{h:'Practice tasks'},...(r.tasks||[]).map(t=>({lbl:t.title,p:t.detail})),{h:'Answer by answer'},...STAGES.flatMap(s=>{const st=iv.stages[s.k];return st?[{lbl:s.n},...st.questions.flatMap(q=>{const a=(st.eval?.answers||[]).find(x=>x.id===q.id)||{};return[{lbl:`${q.question} (${a.score??'-'}/10)`},{p:'What you said: '+(a.transcript||'-')},{p:'Missing: '+(a.missing||'-')},{p:'A stronger answer: '+(a.sample_answer||'-')}]})]:[]})],`Interview-Report-${fn(P.name)}.pdf`)},
 pdfExpert:b=>{const x=XB.find(z=>z.id===b.dataset.v),r=x.review;pdf('Expert interview feedback',`${P.name} | ${P.role} | ${longDate(r.at)}`,[{big:`Overall: ${r.overall}/100`},{p:r.summary},...stageBlocks(r),{h:'Skill scores'},...DIMS.map(d=>({li:`${d.n}: ${r.dims?.[d.k]}/100`})),{h:'HR qualities'},...TRAITS.map(([k,n])=>({li:`${n}: ${r.traits?.[k]}/100`})),...[['What went well',r.good],['What to improve',r.improve],['Body language and confidence',r.body],['Next steps',r.next]].filter(z=>z[1]).flatMap(([h,t])=>[{h},{p:t}])],`Expert-Feedback-${fn(P.name)}.pdf`)},
 aRefresh:async()=>{ADM=null;render()},
 csv:()=>{const t='Name,Mobile,Email,Location,Stream,Role,CV score,Joined\n'+ADM.profiles.map(p=>[p.name,p.mobile,p.email,p.location,p.stream,p.role,ADM.cvs[p.id]?.score??'',(p.created_at||'').slice(0,10)].map(v=>`"${String(v??'').replace(/"/g,'""')}"`).join(',')).join('\n');navigator.clipboard.writeText(t).then(()=>$('csvMsg').textContent='Copied. Paste into Excel.',()=>$('csvMsg').textContent='Copy was blocked.')},
 saveSettings:async()=>{const prices=Object.fromEntries(['fix','voice','video','expert'].map(k=>[k,$('pr_'+k).value]));const bl=$('bookL').value.trim();if(bl&&!bl.startsWith('https://')){$('setMsg').textContent='The link must start with https://';return}const rules=readRules(),schedule={sat:[1,2,3,4,5].filter(w=>$('sc_sat'+w).checked),sun:[1,2,3,4,5].filter(w=>$('sc_sun'+w).checked),start:$('scS').value,end:$('scE').value,slots:+$('scN').value,leadDays:+$('scL').value,horizonDays:+$('scH').value};try{await api('adminSettings',{prices,booking_link:bl,rules,schedule});const rm=$('ruMsg');if(rm)rm.textContent='Saved.';ADM=null;const s=await sb.from('settings').select('*').eq('id',1).single();if(s.data)SET=s.data;$('setMsg').textContent='Saved.'}catch(x){$('setMsg').textContent=x.message}},
 cqGen:async()=>{const b=ADM.bookings.find(x=>x.id===arg);busy('Preparing questions from the CV…');try{const r=await api('expertQuestions',{id:b.id});b.questions=r.questions}catch(x){toast(x.message)}aConsole()},
 cRate:b=>{const bk=ADM.bookings.find(x=>x.id===arg);bk.notes.ratings[b.dataset.i]=+b.dataset.v;b.parentElement.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b))},
 cTrait:b=>{const bk=ADM.bookings.find(x=>x.id===arg);bk.notes.traits[b.dataset.k]=+b.dataset.v;b.parentElement.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b))},
 cDraft:async b=>{const bk=ADM.bookings.find(x=>x.id===arg),m=$('cMsg');const notes={...bk.notes,questions:(bk.questions||[]).map((q,i)=>({stage:q.stage,q:q.question,rating:bk.notes.ratings[i]||null,note:bk.notes.notes[i]||''}))};
   b.disabled=true;m.textContent='Writing feedback…';try{const r=await api('expertDraft',{id:bk.id,notes:bk.notes&&notes});bk._draft=r.review;bk.review=null;aConsole();$('cMsg').textContent='Draft ready. Check it, then send.'}catch(x){m.textContent=x.message;b.disabled=false}},
 cSend:async()=>{const bk=ADM.bookings.find(x=>x.id===arg),review=cRead(bk),m=$('cSent');if(!review.summary&&!review.improve){m.textContent='Add at least a summary or what to improve.';return}
   m.textContent='Sending…';try{const r=await api('expertSend',{id:bk.id,review,notes:bk.notes});bk.review=review;bk.status='done';m.textContent=r.emailed?'Sent and emailed to the student.':'Sent. The student sees it in CampusCrack.'}catch(x){m.textContent=x.message}}};
function confirmBox(){return window.confirm?confirm('Cancel this interview? Your recorded answers for it will not be used.'):true}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b)return;if(b.tagName==='A'&&!b.dataset.v&&b.getAttribute('href')!=='#')return;e.preventDefault();ACT[b.dataset.act]?.(b)});

/* ---------- start ---------- */
async function boot(){if(!CFG.SUPABASE_URL||CFG.SUPABASE_URL.includes('YOUR-')){app.innerHTML='<div class="card"><h2>Almost there</h2><p>Fill in config.js with your Supabase details (see README step 3).</p></div>';return}
  const{data:{session}}=await sb.auth.getSession();U=session?.user||null;
  sb.auth.onAuthStateChange(async(_e,s)=>{const nu=s?.user||null;if(nu?.id===U?.id)return;U=nu;if(U){await start()}else render()});
  if(U)await start();else render()}
async function start(){busy('Loading your account…');try{const[me]=await Promise.all([api('me').catch(()=>({admin:false})),load()]);ADMIN=!!me.admin;render()}catch(e){app.innerHTML=`<div class="card"><p class="err">${esc(e.message)}</p><button onclick="location.reload()">Try again</button></div>`}}
boot();
}

// Mobile tables: label each cell with its column name (used by the .stack layout).
new MutationObserver(()=>{for(const c of document.querySelectorAll('.stack td:not([data-l])')){let i=0,p=c;while(p=p.previousElementSibling)i+=p.colSpan||1;c.dataset.l=c.closest('table')?.rows[0]?.cells[i]?.textContent||''}}).observe(document.body,{childList:true,subtree:true});

// Brand: logo mark + wordmark (works whatever version of index.html is online), and the browser-tab icon.
const LOGO_SVG='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="cc1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3b74ff"/><stop offset=".6" stop-color="#1f4fe0"/><stop offset="1" stop-color="#132a80"/></linearGradient><linearGradient id="cc2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe066"/><stop offset="1" stop-color="#ff9a1f"/></linearGradient><linearGradient id="cc3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".25"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><rect x="2" y="2" width="60" height="60" rx="18" fill="url(#cc1)"/><rect x="2" y="2" width="60" height="60" rx="18" fill="url(#cc3)"/><path d="M45.5 21A16.5 16.5 0 1 0 45.5 43" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="M40 11.5l-9.5 19h7.5l-5 21.5 15-25.5h-8l6-15z" fill="url(#cc2)" stroke="#16307f" stroke-width="2.4" stroke-linejoin="round"/></svg>';
(()=>{const l=document.querySelector('.logo');if(l)l.innerHTML=LOGO_SVG+'<span class="wm">CampusCrack</span><span class="ai">AI</span>';
  try{let f=document.querySelector('link[rel=icon]');if(!f){f=document.createElement('link');f.rel='icon';document.head.appendChild(f)}f.type='image/svg+xml';f.href='data:image/svg+xml,'+encodeURIComponent(LOGO_SVG)}catch(e){}})();
