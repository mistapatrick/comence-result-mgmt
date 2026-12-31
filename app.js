(function(){if(!window.fetch)return;const f=window.fetch.bind(window);let n=0;window.fetch=function(){n++;document.body.classList.add('busy');return f.apply(null,arguments).finally(()=>{if(--n<=0){n=0;document.body.classList.remove('busy')}})}})();
const C=window.APP_CONFIG;C.POWERED_BY=C.POWERED_BY||'Business Labs Software and Technology';C.TECH_SUPPORT=C.TECH_SUPPORT||'09053903530';(function(){try{const p=JSON.parse(atob(String(C.SUPABASE_ANON_KEY).split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));
 if(p&&p.role==='service_role'){document.body.innerHTML='<div style="font:16px system-ui;padding:24px;max-width:640px;margin:40px auto;border:3px solid #b3261e;border-radius:12px"><h2 style="color:#b3261e">Security problem: stop</h2><p>config.js contains the secret <b>service_role</b> key, which gives complete access to every record. Remove it from config.js and from GitHub now, put the public <b>anon</b> key there instead, and replace (rotate) the service_role key in Supabase.</p></div>';throw new Error('service_role key in config.js')}}catch(e){if(/service_role/.test(e.message))throw e}})();
// The login lives only as long as the browser tab/window: closing the browser ends it (set KEEP_LOGIN: true in config.js to keep the old behaviour).
try{if(!C.KEEP_LOGIN)Object.keys(localStorage).filter(k=>/^sb-.+-auth-token/.test(k)).forEach(k=>localStorage.removeItem(k))}catch(e){}   // wipe any login left in permanent storage by earlier versions
const sb=supabase.createClient(C.SUPABASE_URL,C.SUPABASE_ANON_KEY,{auth:{storage:C.KEEP_LOGIN?window.localStorage:window.sessionStorage}});
try{const l=document.createElement('link');l.rel='preconnect';l.href=C.SUPABASE_URL;document.head.appendChild(l)}catch(e){}
const $=s=>document.querySelector(s),app=$('#app');
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LEVELS=['Playgroup','Playgroup II','Pre-Nursery','Pre-Nursery II','Nursery 1','Nursery 2','Primary 1','Primary 2','Primary 3','Primary 4','Primary 5','Primary 6'];
const sectionOf=l=>String(l).startsWith('Primary')?'Primary':'Nursery';
const GR=[[90,'A'],[70,'B+'],[60,'B'],[50,'C'],[40,'D'],[0,'E']],grade=t=>GR.find(g=>t>=g[0])[1];
const BEH=['Neatness','Punctuality','Attentiveness','Politeness'],RATE=['','Excellent','Good','Fair','Poor'];
const ord=n=>{const v=n%100,s=['th','st','nd','rd'];return n+(s[(v-20)%10]||s[v]||'th')};
const fdate=d=>d?new Date(d+'T00:00').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'}):'';
const naira=n=>'₦'+Number(n||0).toLocaleString('en-NG');
const f3=n=>n==null||n===''?'–':Number(n).toFixed(3);
const safeImg=u=>/^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(u||'')?u:'';
const okMail=e=>/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e||'')&&!/[?&,;<>"'%]/.test(e);
const fx=n=>n==null||n===''?'–':String(+Number(n).toFixed(3)),num=n=>+Number(n).toFixed(3);
const clab=c=>c.level+(!c.arm?'':c.arm.length===1?c.arm:' '+c.arm);
const pd=s=>{s=(s||'').trim();const m=s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/),iso=m?`${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`:(/^\d{4}-\d{2}-\d{2}$/.test(s)?s:null);if(!iso)return null;const d=new Date(iso);return(!isNaN(d)&&d.toISOString().slice(0,10)===iso&&d<=new Date()&&d.getFullYear()>=2005)?iso:null};
/* British English helper: free, runs in the browser, nothing is sent anywhere */
const US={color:'colour',colors:'colours',colored:'coloured',colorful:'colourful',favorite:'favourite',favorites:'favourites',behavior:'behaviour',behaviors:'behaviours',neighbor:'neighbour',honor:'honour',humor:'humour',labor:'labour',flavor:'flavour',center:'centre',centers:'centres',theater:'theatre',meter:'metre',defense:'defence',gray:'grey',math:'maths',mom:'mum',moms:'mums',catalog:'catalogue',dialog:'dialogue',cozy:'cosy',jewelry:'jewellery',fulfill:'fulfil',enroll:'enrol',skillful:'skilful',traveling:'travelling',traveled:'travelled',modeling:'modelling',canceled:'cancelled',labeled:'labelled',counselor:'counsellor',plow:'plough',skeptical:'sceptical',aluminum:'aluminium',pajamas:'pyjamas',recess:'break time',vacation:'holiday',soccer:'football',sidewalk:'pavement',candy:'sweets',diaper:'nappy',trash:'rubbish',garbage:'rubbish',cookie:'biscuit'};
const TYPO={recieve:'receive',recieved:'received',seperate:'separate',definately:'definitely',occured:'occurred',begining:'beginning',untill:'until',wich:'which',thier:'their',freind:'friend',beleive:'believe',wierd:'weird',writting:'writing',handwritting:'handwriting',improvment:'improvement',excellant:'excellent',intelligant:'intelligent',neccessary:'necessary',tomorow:'tomorrow',diffrent:'different',attendence:'attendance',responsable:'responsible',carefull:'careful',progess:'progress',acheive:'achieve',acheived:'achieved',concetrate:'concentrate',consentrate:'concentrate',dont:"don't",doesnt:"doesn't",cant:"can't",wont:"won't",isnt:"isn't",didnt:"didn't",hasnt:"hasn't",alot:'a lot',eachother:'each other'};
const NOIZ=['capsize','resize','resized','downsize','downsized','oversize','oversized','maize','seized'];
const capIf=(s,w)=>/^[A-Z]/.test(w)?s[0].toUpperCase()+s.slice(1):s;
function ukWord(w){const k=w.toLowerCase().replace(/’/g,"'");let s=US[k]||TYPO[k];if(!s){const z=k.match(/^(\w{3,}?)iz(e|es|ed|ing|ation|ations)$/);if(z&&!NOIZ.includes(k))s=z[1]+'is'+z[2]}return s?capIf(s,w):null}
function chk(t){const o=[];if(!t.trim())return o;
 for(const m of t.matchAll(/[A-Za-z’']+/g)){const s=ukWord(m[0]);if(s)o.push(`“${m[0]}” should be “${s}”`)}
 if(/(^|[.!?]\s+)[a-z]/.test(t))o.push('Start each sentence with a capital letter.');
 if(/(^|[^A-Za-z’'])i(?![A-Za-z’'.])/.test(t))o.push('Write “I” as a capital letter.');
 if(/ {2,}/.test(t))o.push('Remove double spaces.');
 if(/\b(\w+)\s+\1\b/i.test(t))o.push('A word is repeated.');
 if(!/[.!?]["”’']?\s*$/.test(t.trim()))o.push('End with a full stop.');
 for(const m of t.matchAll(/\ba\s+([aeiou]\w*)/gi))if(!/^(uni|use|usu|uti|eu|one|once)/i.test(m[1]))o.push(`Use “an” before “${m[1]}”.`);
 for(const m of t.matchAll(/\ban\s+([b-df-hj-np-tv-z]\w*)/gi))if(!/^(hour|honest|honour|heir)/i.test(m[1]))o.push(`Use “a” before “${m[1]}”.`);
 if(/\b(he|she|it)\s+(have|are|were|do|dont|don't)\b/i.test(t))o.push('Check the verb after he, she or it (has, is, was, does).');
 if(/\b(they|we|you)\s+(has|is|was|does|doesn't)\b/i.test(t)||/\bi\s+(is|has|are|does)\b/i.test(t))o.push('Check that the verb agrees with the subject.');
 return[...new Set(o)]}
function autoFix(t){let s=t.replace(/[A-Za-z’']+/g,w=>ukWord(w)||w);s=s.replace(/(^|[^A-Za-z’'])i(?![A-Za-z’'.])/g,'$1I').replace(/ {2,}/g,' ').trim();s=s.replace(/(^|[.!?]\s+)([a-z])/g,(m,a,b)=>a+b.toUpperCase());if(s&&!/[.!?]["”’']?$/.test(s))s+='.';return s}
function showChk(t){const b=t.nextElementSibling;if(!b||!b.classList.contains('chk'))return;const o=chk(t.value);
 b.innerHTML=!t.value.trim()?'':o.length?`<div class="no">British English check:</div><ul>${o.slice(0,6).map(x=>'<li>'+esc(x)+'</li>').join('')}</ul><button data-act="fixtext">Fix spelling and basics</button>`:'<span class="ok">British English check: looks fine ✓</span>'}
const opts=(arr,sel)=>arr.map(x=>`<option value="${esc(x.v)}" ${x.v===sel?'selected':''}>${esc(x.t)}</option>`).join('');
let ME=null,S={view:'login',tab:'',msg:'',bad:false},D={},T={};
// pupils who have receipts or old debts: their fee records must be kept for the school's accounts, so they cannot be deleted
async function feeKept(ids){const k=new Set();for(let i=0;i<ids.length;i+=150){const part=ids.slice(i,i+150);
 for(const t of['payments','fin_old_debts']){const r=await sb.from(t).select('pupil_id').in('pupil_id',part);if(!r.error)(r.data||[]).forEach(x=>k.add(x.pupil_id))}}return k}
const keptMsg=n=>n+' cannot be deleted because the pupil has fee receipts or old debts on record, and the school must keep those (even cancelled receipts). To take the pupil off this term’s class list, press Remove on the class list. If the pupil has left the school, record it at promotion time as Left. Nothing was deleted.';
async function q(p){const r=await p;if(r.error){S.msg=r.error.message;S.bad=true;render();throw r.error}return r.data}
async function fetchAll(mk){let all=[],from=0;for(;;){const r=await mk().range(from,from+999);if(r.error){flash(r.error.message,true);throw r.error}all=all.concat(r.data);if(r.data.length<1000)break;from+=1000}return all}
const chron=()=>D.sessions.slice().sort((a,b)=>(a.year+a.term).localeCompare(b.year+b.term));
const slab=s=>s.term.replace(' Term','')+' '+s.year;
const flash=(m,bad)=>{S.msg=m;S.bad=!!bad;render();window.scrollTo(0,0)};

/* ---------- loading ---------- */
async function loadClass(cid,sid,level){
 const nur=sectionOf(level)==='Nursery',one=async p=>(await p).data;
 const [rr,subjects,sub,sig]=await Promise.all([q(sb.from('roster').select('status,source,pupils(*)').eq('class_id',cid).eq('session_id',sid)),q(sb.from('subjects').select('*').eq('section',sectionOf(level)).eq('active',true).order('sort')),one(sb.from('submissions').select('*').eq('class_id',cid).eq('session_id',sid).maybeSingle()),one(sb.from('teacher_signatures').select('*').eq('class_id',cid).eq('session_id',sid).maybeSingle())]);
 const byName=(a,b)=>a.full_name.localeCompare(b.full_name),pick=st=>rr.filter(x=>x.status===st&&x.pupils).map(x=>({...x.pupils,_src:x.source})).sort(byName);
 const pupils=pick('admitted'),pending=pick('pending'),removed=pick('removed');
 const ids=pupils.map(p=>p.id);let en=[],sc=[],rm=[],pr=[];
 if(ids.length)[en,sc,rm,pr]=await Promise.all([q(sb.from('pupil_subjects').select('*').eq('session_id',sid).in('pupil_id',ids)),nur?[]:q(sb.from('scores').select('*').eq('session_id',sid).in('pupil_id',ids)),q(sb.from('remarks').select('*').eq('session_id',sid).in('pupil_id',ids)),nur?q(sb.from('progress_remarks').select('*').eq('session_id',sid).in('pupil_id',ids)):[]]);
 const E={},Sc={},R={},PR={};en.forEach(x=>E[x.pupil_id+'|'+x.subject_id]=1);sc.forEach(x=>Sc[x.pupil_id+'|'+x.subject_id]={ca:x.ca,exam:x.exam});rm.forEach(x=>R[x.pupil_id]=x);pr.forEach(x=>PR[x.pupil_id+'|'+x.subject_id]=x.remark);
 return{pupils,pending,removed,subjects,E,Sc,R,PR,sub,sig,level};
}
function pstat(d,p,ctx){
 const nur=sectionOf(d.level)==='Nursery',subs=d.subjects.filter(s=>d.E[p.id+'|'+s.id]),r=d.R[p.id]||{},m=[];
 const done=subs.filter(s=>nur?(d.PR[p.id+'|'+s.id]||'').trim():(v=>v&&v.ca!=null&&v.exam!=null)(d.Sc[p.id+'|'+s.id])).length;
 if(!p.dob)m.push('date of birth');
 if(!subs.length)m.push('no subjects selected');else if(done<subs.length)m.push((nur?'subject remarks':'scores')+' incomplete ('+done+'/'+subs.length+')');
 if(!r.teacher_remark)m.push(nur?'general remarks':'class teacher’s remark');if(!r.head_remark)m.push('proprietress’s remark');
 if(r.fees_outstanding==null&&!(ctx.billed&&ctx.billed.has(p.id)))m.push('fees outstanding');if(!ctx.resume)m.push('resumption date');
 if(!ctx.tsig)m.push('class teacher’s signature');if(!ctx.psig)m.push('proprietress’s signature');
 return{subs:subs.length,done,miss:m};
}
const hasSig=s=>!!(s&&(s.image||s.typed_name));
const ctxFor=(d,ses)=>({resume:ses&&ses.resume_date,tsig:hasSig(d.sig),psig:!!D.psig,billed:D.billed});
function avgOf(d,p){const t=d.subjects.filter(s=>d.E[p.id+'|'+s.id]).map(s=>d.Sc[p.id+'|'+s.id]).filter(v=>v&&v.ca!=null&&v.exam!=null).map(v=>v.ca+v.exam);return t.length?t.reduce((a,b)=>a+b,0)/t.length:null}
/* ---------- ready-made remarks: put in the pupil's name and the right he/she ---------- */
// Works for both the class teacher's and the proprietress's remark bank, with no AI and no network.
//  * {name}, {he}, {his}, {him}, {himself} (and {He}, {His} …) in a bank remark become the pupil's first name and pronouns;
//  * "he/she", "his or her", "(s)he" and the like become the right word, or the first name when no gender is recorded;
//  * a he/she word that does not match the recorded gender is corrected;
//  * a remark that starts with a verb ("Is making steady progress…") gets the first name in front: "Aisha is making…".
const PRO={Male:{he:'he',his:'his',him:'him',himself:'himself',hers:'his'},Female:{he:'she',his:'her',him:'her',himself:'herself',hers:'hers'}};
const FRAG=/^(Is|Has|Was|Can|Could|Should|Must|Will|Would|Does|Did|Needs|Shows|Showed|Enjoys|Works|Worked|Keeps|Makes|Made|Tries|Takes|Loves|Likes|Participates|Reads|Writes|Speaks|Plays|Displays|Demonstrates|Gets|Seems|Appears|Remains|Continues|Learns|Follows|Listens|Responds|Relates|Interacts|Communicates|Expresses|Understands|Knows|Uses|Pays|Requires|Settles|Settled|Behaves|Performs|Achieved|Copes|Mixes|Shares|Recognises|Recognizes|Identifies|Counts|Draws|Sings|Attempts|Struggles|Finds)\b/;
const NOUNLESS=/^(to|and|or|but|with|in|on|at|for|from|about|as|so|if|when|because|more|again|very|well|too|up|out|back|a|an|the|this|that|today|now|always|often|to|by|into|over|through|during|until|than|also)$/i;
function personalise(text,pupil){let t=String(text||'');if(!pupil)return t;
 const first=(String(pupil.full_name||'').trim().split(/\s+/)[0])||'',g=PRO[pupil.gender]||null,poss=first+'’s';
 const cap=(w,like)=>like&&like[0]===like[0].toUpperCase()?w.charAt(0).toUpperCase()+w.slice(1):w;
 // 1. placeholders
 t=t.replace(/\{(name|he|his|him|himself|hers)\}/gi,(m,k)=>{const lk=k.toLowerCase();const w=lk==='name'?first:g?g[lk]:(lk==='his'||lk==='hers'?poss:lk==='himself'?first:first);return lk==='name'?w:cap(w,k)});
 // 2. "he/she", "his or her", "(s)he" …
 const pairs=[[/\b(he\s*\/\s*she|she\s*\/\s*he|he or she|she or he|\(s\)he|s\/he)\b/gi,'he',first],[/\b(his\s*\/\s*her|her\s*\/\s*his|his or her|her or his)\b/gi,'his',poss],[/\b(him\s*\/\s*her|her\s*\/\s*him|him or her|her or him)\b/gi,'him',first],[/\b(himself\s*\/\s*herself|herself\s*\/\s*himself|himself or herself)\b/gi,'himself',first]];
 for(const [re,k,none] of pairs)t=t.replace(re,m=>cap(g?g[k]:none,m));
 // 3. a pronoun that does not match the recorded gender
 if(g&&pupil.gender==='Male')t=t.replace(/\b(she|herself|hers)\b/gi,m=>cap({she:'he',herself:'himself',hers:'his'}[m.toLowerCase()],m)).replace(/\bher\b(\s+)?([\w’']+)?/gi,(m,sp,nx)=>{const w=nx&&!NOUNLESS.test(nx)?'his':'him';return cap(w,m)+(sp||'')+(nx||'')});
 if(g&&pupil.gender==='Female')t=t.replace(/\b(he|his|him|himself)\b/gi,m=>cap({he:'she',his:'her',him:'her',himself:'herself'}[m.toLowerCase()],m));
 // 4. sentences that start with a verb: the first gets the name, later ones he/she (or the name again)
 let named=new RegExp('(^|[^\\p{L}])'+first.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?![\\p{L}])','u').test(t);
 t=t.replace(/(^|[.!?]\s+)([A-Z][a-z]+)/g,(m,lead,w)=>{if(!FRAG.test(w)||!first)return m;const sub=!named?first:g?cap(g.he,'X'):first;named=true;return lead+sub+' '+w.charAt(0).toLowerCase()+w.slice(1)});
 return t}
const pupilById=id=>((T.d&&T.d.pupils)||[]).concat((D.a&&D.a.pupils)||[]).find(x=>x.id===id);
function bankOpts(kind,avg,nur){const all=(D.bank||[]).filter(b=>b.kind===kind&&b.active).sort((a,b)=>a.sort-b.sort),o=b=>`<option value="${esc(b.text)}">${esc(b.text)}</option>`;
 if(nur){const l=all.filter(b=>!b.band);return`<option value="">Choose a ready-made remark…</option>${l.map(o).join('')}`}
 if(avg==null)return'<option value="">Enter the scores first: remarks depend on the grade</option>';
 const g=grade(num(avg)),l=all.filter(b=>b.band===g);
 return l.length?`<option value="">Remarks for grade ${g} (average ${fx(num(avg))})</option>${l.map(o).join('')}`:`<option value="">No ready-made remark for grade ${g} yet (add some in Remark bank)</option>`}
function fileToSig(f){return new Promise((res,rej)=>{if(!f||!/^image\/(png|jpeg)$/.test(f.type))return rej(new Error('Choose a PNG or JPG image.'));if(f.size>3e6)return rej(new Error('Image is too large (maximum 3 MB).'));
 const im=new Image(),u=URL.createObjectURL(f);im.onload=()=>{const k=Math.min(1,600/im.width,200/im.height),c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.width*k));c.height=Math.max(1,Math.round(im.height*k));const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);res(c.toDataURL('image/jpeg',0.85))};im.onerror=()=>rej(new Error('Could not read that image.'));im.src=u})}
async function tInit(){
 const [sess,cl,bank,free]=await Promise.all([q(sb.from('sessions').select('*').order('year',{ascending:false}).order('term')),q(sb.from('classes').select('*').eq('teacher_id',ME.id)),q(sb.from('remark_bank').select('*').order('sort')),q(sb.from('classes').select('*').is('teacher_id',null))]);
 D.sessions=sess;D.my=cl[0]||null;D.bank=bank;D.free=free.sort((a,b)=>LEVELS.indexOf(a.level)-LEVELS.indexOf(b.level)||a.arm.localeCompare(b.arm));
 T.sid=(D.sessions.find(x=>x.id===localStorage.getItem('sid'))||D.sessions[0]||{}).id;
 if(D.my&&T.sid)T.d=await loadClass(D.my.id,T.sid,D.my.level);
 T.pool=[];if(D.my&&T.sid){const r=await sb.rpc('my_pool',{p_session:T.sid});if(!r.error)T.pool=r.data||[]}
}
async function aInit(){
 const one=async p=>(await p).data;
 const [sess,cls,prof,allsub,bank,ps]=await Promise.all([q(sb.from('sessions').select('*').order('year',{ascending:false}).order('term')),q(sb.from('classes').select('*')),q(sb.from('profiles').select('*').order('full_name')),q(sb.from('subjects').select('*').order('sort')),q(sb.from('remark_bank').select('*').order('sort')),one(sb.from('settings').select('value').eq('key','proprietress_signature').maybeSingle())]);
 D.sessions=sess;D.classes=cls.sort((a,b)=>LEVELS.indexOf(a.level)-LEVELS.indexOf(b.level)||a.arm.localeCompare(b.arm));D.profiles=prof;D.allsub=allsub;D.bank=bank;D.psig=(ps||{}).value||'';
 S.asid=S.asid||(chron().pop()||{}).id;await aOver();
 S.acls=S.acls||(D.classes.find(c=>D.subs.some(s=>s.class_id===c.id&&s.status!=='draft'))||D.classes.find(c=>D.cnt[c.id])||D.classes[0]||{}).id;await aLoad(true);
 S.an=S.an||{cls:((D.classes.find(c=>sectionOf(c.level)==='Primary'&&D.cnt[c.id])||D.classes.find(c=>sectionOf(c.level)==='Primary')||D.classes[0])||{}).id,sid:(chron().pop()||{}).id,cmp:'',mode:'class',pid:''};
}
async function aOver(){const [subs,rs]=await Promise.all([q(sb.from('submissions').select('*').eq('session_id',S.asid)),fetchAll(()=>sb.from('roster').select('pupil_id,class_id,status').eq('session_id',S.asid).order('pupil_id'))]);D.subs=subs;D.cnt={};D.pend={};rs.forEach(r=>{if(r.status==='admitted')D.cnt[r.class_id]=(D.cnt[r.class_id]||0)+1;else if(r.status==='pending')D.pend[r.class_id]=(D.pend[r.class_id]||0)+1})}
async function aLoad(skipOver){const c=D.classes.find(x=>x.id===S.acls);const [,a]=await Promise.all([skipOver?null:aOver(),(c&&S.asid)?loadClass(c.id,S.asid,c.level):null]);D.a=a;
 if(S.asid){try{const r=await sb.from('bills').select('pupil_id').eq('session_id',S.asid);D.billed=new Set((r.data||[]).map(x=>x.pupil_id))}catch(e){D.billed=null}}}
const IDLE_MS=(Number(C.IDLE_MINUTES)||30)*60000,WARN_MS=IDLE_MS-2*60000;
let lastAct=Date.now(),lastW=0;
function touch(){const n=Date.now();lastAct=n;if(n-lastW>10000){lastW=n;try{localStorage.setItem('cnp_last',String(n))}catch(e){}}const w=document.getElementById('idlewarn');if(w&&w.style.display==='block')w.style.display='none'}
['click','keydown','input','touchstart','scroll','mousemove'].forEach(ev=>window.addEventListener(ev,touch,{passive:true,capture:true}));
const lastSeen=()=>{let v=lastAct;try{v=Math.max(v,Number(localStorage.getItem('cnp_last'))||0)}catch(e){}return v};
async function idleCheck(){const idle=Date.now()-lastSeen(),w=document.getElementById('idlewarn');
 if(ME&&idle>=IDLE_MS){await ACT.logout('idle');S.msg='You were logged out after '+(IDLE_MS/60000)+' minutes of inactivity. Please log in again.';S.bad=false;render();if(w)w.style.display='none';return}
 if(!ME&&S.view==='report'&&S.from==='parent'&&idle>=IDLE_MS){leaveParent('The report was closed after '+(IDLE_MS/60000)+' minutes of inactivity.',false);return}
 if(ME&&idle>=WARN_MS&&w){w.textContent='You will be logged out in about 2 minutes because there has been no activity. Click or press any key to stay logged in.';w.style.display='block'}}
setInterval(idleCheck,15000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)idleCheck()});
async function boot(){
 let {data:{session}}=await sb.auth.getSession();
 const stamp=Number(localStorage.getItem('cnp_last'))||0;if(session&&!stamp)touch();
 if(session&&stamp&&Date.now()-stamp>=IDLE_MS){await sb.auth.signOut();session=null;S.msg='You were logged out after '+(IDLE_MS/60000)+' minutes of inactivity. Please log in again.'}
 if(!session){S.view='login';return render()}
 const p=await q(sb.from('profiles').select('*').eq('id',session.user.id).single());
 if(p.active===false){await sb.auth.signOut();S.view='login';S.msg='Your account has not been approved yet. Please contact the school admin.';return render()}
 ME=p;
 if(p.role==='admin'){S.view='home';S.tab='reports';await aInit()}else if(p.role==='bursar'){S.view='fin';S.ft=S.ft||'fdash';await finLoad()}else{S.view='teacher';S.tab='setup';await tInit()}
 render();
}

/* ---------- report card (used by admin, print-all and parent) ---------- */
const headBlock=(r,title)=>`<div class="hd"><img src="logo.png" alt=""><div><h1>${esc(C.SCHOOL)}</h1><div class="ad">${esc(C.ADDRESS)}<br>Call/WhatsApp ${esc(C.PHONE)} · ${esc(C.EMAIL)}</div></div></div><div class="sub">${title} · ${esc(r.term)}, ${esc(r.session)}</div>`;
function sigBlock(r){
 const safe=u=>/^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(u||'')?u:'',ts=r.teacher_sig||{},tI=safe(ts.image),pI=safe(r.proprietress_signature),
  tS=tI?`<img src="${tI}" alt="">`:(ts.typed?`<span class="cur">${esc(ts.typed)}</span>`:''),pS=pI?`<img src="${pI}" alt="">`:'';
 return`<div class="sig"><div><div class="box">${tS}</div><div class="l">Class teacher’s signature</div></div><div><div class="box">${pS}</div><div class="l">Proprietress’s signature</div></div></div>`}
function terminalHTML(r){
 const b=r.behaviour||{},hasB=BEH.some(k=>b[k]);
 return`<div class="rc">${headBlock(r,'TERMINAL REPORT CARD')}
 <div class="meta"><div><b>Name:</b> ${esc(r.name)}${r.gender?` <span class="gd"><b>Gender:</b> ${esc(r.gender)}</span>`:''}</div><div><b>Admission No:</b> ${esc(r.admission_no)}</div><div><b>Class:</b> ${esc(r.class)}</div>
 <div><b>Position:</b> <span class="pos">${r.position?ord(r.position)+' of '+r.class_size:'–'}</span></div><div><b>Age:</b> ${esc(r.age)}</div><div><b>Average age of class:</b> ${esc(r.class_avg_age)}</div></div>
 <table class="subj"><colgroup><col style="width:38%"><col style="width:11%"><col style="width:12%"><col style="width:14%"><col style="width:15%"><col style="width:10%"></colgroup>
 <tr><th>Subject</th><th class="n">CA (40)</th><th class="n">Exam (60)</th><th class="n">Total (100)</th><th class="n">Class avg</th><th>Grade</th></tr>
 ${r.rows.map(x=>`<tr><td class="sn">${esc(x.subject)}</td><td class="n" data-l="CA">${f3(x.ca)}</td><td class="n" data-l="Exam">${f3(x.exam)}</td><td class="n" data-l="Total">${f3(x.total)}</td><td class="n" data-l="Class avg">${f3(x.class_avg)}</td><td data-l="Grade">${esc(x.grade)}</td></tr>`).join('')}
 <tr class="gt"><th colspan="3">Grand total (out of ${r.rows.length*100})</th><th class="n">${f3(r.grand_total)}</th><th></th><th>${esc(r.average_grade)}</th></tr></table>
 <p>Pupil’s average: <b>${f3(r.average)}</b> · Class average: <b>${f3(r.class_average)}</b></p>
 <p class="keyline">Key: A 90–100, B+ 70–89, B 60–69, C 50–59, D 40–49, E 0–39</p>
 ${r.days_open?`<p>Attendance: <b>${esc(r.days_present||0)}</b> of <b>${esc(r.days_open)}</b> days</p>`:''}
 ${hasB?`<p>${BEH.filter(k=>b[k]).map(k=>k+': <b>'+esc(b[k])+'</b>').join(' · ')}</p>`:''}
 <p><b>Class teacher’s remark:</b> ${esc(r.teacher_remark)}</p><p><b>Proprietress’s remark:</b> ${esc(r.head_remark)}</p>
 <p>${feeLine(r)} · <b>Next term begins:</b> ${fdate(r.resume_date)}</p>${sigBlock(r)}</div>`;
}
function progressHTML(r){
 return`<div class="rc prog">${headBlock(r,'PROGRESS REPORT')}
 <div class="meta"><div><b>Name:</b> ${esc(r.name)}${r.gender?` <span class="gd"><b>Gender:</b> ${esc(r.gender)}</span>`:''}</div><div><b>Age:</b> ${esc(r.age)}</div><div><b>Class:</b> ${esc(r.class)}</div><div><b>Average age of class:</b> ${esc(r.class_avg_age)}</div>
 <div><b>Weight:</b> ${esc(r.weight||'')}</div><div><b>Height:</b> ${esc(r.height||'')}</div><div><b>Report for term ending:</b> ${fdate(r.term_end_date)}</div><div><b>Next term begins:</b> ${fdate(r.resume_date)}</div></div>
 <table class="subj"><colgroup><col style="width:30%"><col></colgroup><tr><th>Subjects</th><th>Remarks</th></tr>${r.progress.map(x=>`<tr><td class="sn">${esc(x.subject)}</td><td>${esc(x.remark)}</td></tr>`).join('')}</table>
 ${r.days_open?`<p><b>Attendance:</b> ${esc(r.days_present||0)} of ${esc(r.days_open)} days</p>`:''}
 <p><b>Appearance:</b> ${esc(r.appearance||'')}</p><p><b>General remarks:</b> ${esc(r.teacher_remark)}</p><p><b>Proprietress’s remark:</b> ${esc(r.head_remark)}</p>
 <p>${feeLine(r)}</p>${sigBlock(r)}</div>`;
}
const reportHTML=r=>`<div class="pw"><div class="paper">${r.section==='Nursery'?progressHTML(r):terminalHTML(r)}</div></div>`;

/* ---------- views ---------- */
const tabs=(list)=>`<nav class="tabs noprint">${list.map(([k,t])=>`<button class="${S.tab===k?'on':''}" data-act="tab" data-t="${k}">${t}</button>`).join('')}</nav>`;
const parentPanel=()=>`<section class="panel par"><div class="ph">👪 Parents</div><div class="pb"><p>Open your child’s report with the admission number and PIN given by the school.</p>
<label for="pa">Admission number</label><input id="pa" placeholder="e.g. CNP/26/0001" autocapitalize="characters"><label for="pp">PIN</label><input id="pp" autocapitalize="characters" autocomplete="off">
<p><button class="p g" data-act="parentgo">View report</button></p><p class="mu">Need help? Call/WhatsApp ${esc(C.PHONE)} or email ${esc(C.EMAIL)}<br>${esc(C.ADDRESS)}</p></div></section>`;
const hero=()=>`<div class="hero"><img src="logo.png" alt="Comence logo"><h1>${esc(C.SCHOOL)}</h1><p>Results Portal</p></div>`;
function vLogin(){return hero()+`<p style="text-align:center;font-weight:600;margin:0 0 12px">Please use the section that applies to you</p><div class="auth"><section class="panel stf"><div class="ph">🔐 Staff and Admin login</div><div class="pb"><p>For class teachers and the school admin only.</p>
<label for="e">Email</label><input id="e" type="email" autocomplete="username"><label for="pw">Password</label><input id="pw" type="password" autocomplete="current-password">
<p><button class="p" data-act="login">Log in</button></p><p class="mu">Forgot your password? Contact admin to reset it.</p></div></section><div class="or"><span>or</span></div>${parentPanel()}</div>`}
function vReport(){const par=S.from==='parent';return`<div class="noprint">${par?`<div class="card pnav"><p><b>Finished with this report?</b></p><p><button class="p g" data-act="pnext">← Check another child</button> <button data-act="pexit">Exit</button> <button class="p" data-act="print">Print or save as PDF</button></p><p class="mu">“Check another child” takes you back to enter another admission number and PIN. “Exit” closes the report. Either way the report is cleared from this screen.</p></div>`:`<p><button data-act="back">Back</button> <button class="p" data-act="print">Print or save as PDF</button></p>`}${narrow()?`<div class="bar-btns view" role="group" aria-label="How to show the report"><span class="mu">Show as:</span> <button class="chip ${S.paper?'':'on'}" data-act="rview" data-v="phone" aria-pressed="${!S.paper}">Phone view</button><button class="chip ${S.paper?'on':''}" data-act="rview" data-v="paper" aria-pressed="${!!S.paper}">Printed page</button></div>`:''}<p class="mu">To print: choose paper size A4, margins Default, and turn off “Headers and footers”. Each report fits on one page${narrow()?', whichever view you are using':''}.</p>${S.exp?`<p class="mu">Please download or print this report before ${new Date(S.exp).toLocaleDateString('en-GB')}. After that it can no longer be opened.</p>`:''}</div><div class="reps ${narrow()&&!S.paper?'phone':''}">${S.reps.map(reportHTML).join('')}</div>`}

/* teacher */
function locked(){return T.d&&T.d.sub&&T.d.sub.status!=='draft'}
function vTeacher(){
 const nur=D.my&&sectionOf(D.my.level)==='Nursery';
 const t=[['setup','1 Class & term'],['pupils','2 Pupils'],['subjects','3 Subjects taken'],nur?['prog','4 Subject remarks']:['scores','4 Scores'],['remarks','5 '+(nur?'General remarks':'Remarks')],['submit','6 Check & submit']];
 return tabs(t)+({setup:tSetup,pupils:tPupils,subjects:tSubjects,scores:tScores,prog:tProg,remarks:tRemarks,submit:tSubmit}[S.tab]||tSetup)();
}
function needSetup(){return !D.my||!T.d?'<div class="card">Please complete step 1 first.</div>':''}
function tSetup(){
 const ses=D.sessions.find(x=>x.id===T.sid)||{};
 return`<div class="card"><h2>Your class</h2>${D.my?`<p><b>${esc(clab(D.my))}</b> (${sectionOf(D.my.level)} section${sectionOf(D.my.level)==='Nursery'?' · progress reports, no scores':''})</p><p class="mu">To change your class, ask the admin.</p>`
 :`<p><b>You have not been given a class yet.</b></p><p class="mu">Only the super admin assigns class teachers. Ask the super admin to assign you to your class, then reload this page.</p>`}</div>
 <div class="card"><h2>Session and term</h2><div class="row"><div><label for="ts">Term to work on</label><select id="ts">${opts(D.sessions.map(s=>({v:s.id,t:s.term+' '+s.year})),T.sid)}</select></div>
 <div><button class="p" data-act="setterm">Use this term</button></div></div><p class="mu">Working on: <b>${esc(ses.term||'')} ${esc(ses.year||'')}</b>${locked()?' · <span class="no">submitted, locked</span>':''}. Terms are set up by the admin.</p></div>`;
}
function tPupils(){if(needSetup())return needSetup();const d=T.d,L=locked(),se=D.sessions.find(x=>x.id===T.sid)||{},open=!!se.roster_open,can=open&&!L,fix=!L;
 const nameCell=p=>T.rn&&T.rn.id===p.id?`<input id="rnv" data-in="rnv" maxlength="120" autocomplete="off" value="${esc(T.rn.v)}" aria-label="Corrected name for ${esc(p.full_name)}"> <button class="p sm" data-act="rnsave">Save</button> <button class="sm" data-act="rncancel">Cancel</button>`:`${esc(p.full_name)}${fix?` <button class="sm" data-act="rnstart" data-id="${p.id}" aria-label="Correct the name of ${esc(p.full_name)}">Correct name</button>`:''}`;
 const why={promoted:'promoted from the class below',repeated:'repeating this class',admin:'added by the admin',carried:'carried over',teacher:'added by a teacher'};
 const lock=open?'':`<div class="card"><h3>The school roster is locked for ${esc(se.term||'')} ${esc(se.year||'')}</h3><p class="mu">The admin unlocks it when pupils may be added and admitted. Until then you can view your class list and update dates of birth.</p></div>`;
 const pend=d.pending&&d.pending.length?`<div class="card"><h2>Waiting to join ${esc(clab(D.my))} (${d.pending.length})</h2><p class="mu">These pupils were promoted, are repeating, or were added by the admin for your class. Admit the ones who are present.</p>${can?'<p><button class="p" data-act="admitall">Admit all</button></p>':''}
 <div class="scroll"><table>${d.pending.map(p=>`<tr><td>${nameCell(p)}</td><td class="mu">${esc(p.admission_no)}</td><td class="mu">${esc(why[p._src]||'')}</td><td>${can?`<button data-act="admit" data-id="${p.id}">Admit</button>`:''}</td></tr>`).join('')}</table></div></div>`:'';
 const add=can?`<div class="card"><h3>Add new pupils</h3><label for="nm">One per line: name, date of birth, then gender (M or F), for example <b>Aisha Bello, 14/03/2019, F</b></label><textarea id="nm" rows="4" placeholder="Aisha Bello, 14/03/2019, F&#10;Musa Danjuma, 02/11/2018, M"></textarea>
 <p><button class="p" data-act="addpupils">Add pupils</button> <span class="mu">An admission number is created automatically (CNP/${esc(String(se.year||'').slice(2,4))}/…).</span></p></div>`:'';
 const ng=d.pupils.filter(p=>!p.gender).length,gnote=ng?`<div class="card"><p><b>${ng} pupil${ng>1?'s have':' has'} no gender recorded yet.</b> Choose Male or Female in the Gender column below${L?' (the admin can do this now that the class is submitted)':''}. It shows on the report and helps the AI editor write he or she.</p></div>`:'';
 const pool=(T.pool||[]).length?`<div class="card pool"><h2>Promoted or repeating into ${esc(D.my.level)} (${T.pool.length})</h2><p class="mu">Pupils the super admin has promoted into ${esc(D.my.level)}, or who are repeating it, from every arm. Admit the ones who are in your class. A pupil already admitted by another ${esc(D.my.level)} class is greyed out.</p>
 <div class="scroll"><table><tr><th>Pupil</th><th>Admission no.</th><th>Date of birth</th><th>Class just completed</th><th></th><th></th></tr>${T.pool.map(x=>`<tr class="${x.taken_label&&!x.mine?'taken':''}"><td>${esc(x.full_name)}</td><td class="mu">${esc(x.admission_no)}</td><td>${x.dob?fmtDate(x.dob):'–'}</td><td>${esc(x.from_label||'')}</td><td class="mu">${x.decision==='repeat'?'repeating':'promoted'}</td>
 <td>${x.mine?(x.taken_status==='admitted'?'<span class="ok">In your class</span>':`<button data-act="admit" data-id="${x.pupil_id}">Admit</button>`):x.taken_label?'Admitted to '+esc(x.taken_label):can?`<button data-act="pooladmit" data-id="${x.pupil_id}">Admit to my class</button>`:''}</td></tr>`).join('')}</table></div></div>`:'';
 return gnote+lock+pool+pend+add+`<div class="card"><h2>Pupils in ${esc(clab(D.my))} (${d.pupils.length})</h2><div class="scroll"><table><tr><th>#</th><th>Name</th><th>Gender</th><th>Admission no.</th><th>Date of birth</th><th></th></tr>${d.pupils.map((p,i)=>`<tr><td>${i+1}</td><td>${nameCell(p)}</td><td>${genSel(p,L)}</td><td class="mu">${esc(p.admission_no)}</td><td><input type="date" data-ch="dob" data-id="${p.id}" value="${esc(p.dob)}" aria-label="Date of birth of ${esc(p.full_name)}"></td><td><button data-act="rmpupil" data-id="${p.id}" ${can?'':'disabled'}>Remove</button></td></tr>`).join('')}</table></div>
 <p class="mu">Date of birth is needed for each pupil’s age on the report. “Remove” takes a pupil out of this term’s class list only.</p>
 <p class="mu">Use <b>Correct name</b> only to fix a spelling mistake. The admission number, scores and the parent’s PIN stay the same, and the corrected name shows on all of this pupil’s reports, including earlier terms. If this is a different child, use Remove and add the right pupil.</p></div>`}
function tSubjects(){if(needSetup())return needSetup();const d=T.d,L=locked();
 if(narrow())return tSubjectsPhone();
 return`<div class="card"><h2>Subjects each pupil took</h2><p class="mu">Tick the subjects every pupil offered this term. Scores can only be entered for ticked subjects.</p>
 <div class="scroll"><table class="grid"><tr><th>Pupil</th>${d.subjects.map(s=>`<th style="min-width:90px;font-size:13px">${esc(s.name)}<br><button data-act="allsub" data-s="${s.id}" ${L?'disabled':''} style="min-height:30px;font-size:12px">All</button></th>`).join('')}</tr>
 ${d.pupils.map(p=>`<tr><td>${esc(p.full_name)}</td>${d.subjects.map(s=>`<td><input type="checkbox" data-ch="enrol" data-p="${p.id}" data-s="${s.id}" ${d.E[p.id+'|'+s.id]?'checked':''} ${L?'disabled':''} aria-label="${esc(p.full_name)} ${esc(s.name)}"></td>`).join('')}</tr>`).join('')}</table></div></div>`}
// phones: one subject at a time, pupils in a single column; the whole row is the tick box
function tSubjectsPhone(){const d=T.d,L=locked();if(!d.subjects.length)return'<div class="card"><p class="mu">No subjects have been set up for this section yet. Ask the admin.</p></div>';
 if(!d.subjects.some(x=>x.id===T.subj))T.subj=d.subjects[0].id;const sj=d.subjects.find(x=>x.id===T.subj),n=p=>d.E[p.id+'|'+T.subj];
 const cnt=x=>d.pupils.filter(p=>d.E[p.id+'|'+x.id]).length,tot=d.pupils.length,missing=d.subjects.reduce((a,x)=>a+tot-cnt(x),0);
 return`<div class="card"><h2>Subjects each pupil took</h2><p class="mu">Choose a subject, then tick the pupils who took it. Scores and remarks can only be entered for ticked subjects.</p>
 <label for="sjp">Subject</label><select id="sjp" data-ch="subj">${opts(d.subjects.map(x=>({v:x.id,t:x.name+' ('+cnt(x)+' of '+tot+')'})),T.subj)}</select>
 <div class="chips" role="list" aria-label="Subjects ticked so far">${d.subjects.map(x=>`<button class="chip ${x.id===T.subj?'on':''} ${cnt(x)===tot&&tot?'full':''}" data-act="pickSubj" data-s="${x.id}" role="listitem">${esc(x.name)} <b>${cnt(x)}/${tot}</b></button>`).join('')}</div>
 <div class="bar-btns"><button data-act="allsub" data-s="${T.subj}" ${L||cnt(sj)===tot?'disabled':''}>Tick all pupils for ${esc(sj.name)}</button>${missing?`<button class="p" data-act="allsubs" ${L?'disabled':''}>Tick every subject for every pupil</button>`:''}</div>
 ${d.pupils.length?`<ul class="ticks">${d.pupils.map(p=>`<li><label><input type="checkbox" data-ch="enrol" data-p="${p.id}" data-s="${T.subj}" ${n(p)?'checked':''} ${L?'disabled':''}><span>${esc(p.full_name)}</span></label></li>`).join('')}</ul>`:'<p class="mu">No pupils in this class yet (step 2).</p>'}
 ${L?'<p class="no">Locked: results submitted.</p>':''}</div>`}
// phones: one tap to switch subject, with how far each subject has got (e.g. "Literacy 5/12")
function subjChips(done,of,word){const d=T.d;return`<div class="chips" role="list" aria-label="Subjects (${word})">${d.subjects.map(x=>{const a=done(x),b=of(x);return`<button class="chip ${x.id===T.subj?'on':''} ${b&&a===b?'full':''}" data-act="pickSubj" data-s="${x.id}" role="listitem" aria-label="${esc(x.name)}: ${a} of ${b} ${word}">${esc(x.name)} <b>${a}/${b}</b></button>`}).join('')}</div>`}
function tScores(){if(needSetup())return needSetup();const d=T.d,L=locked();T.subj=T.subj||(d.subjects[0]||{}).id;
 const ps=d.pupils.filter(p=>d.E[p.id+'|'+T.subj]);
 return`<div class="card"><h2>Score entry</h2><div class="row hdrow"><div><label for="sj">Subject</label><select id="sj" data-ch="subj">${opts(d.subjects.map(s=>({v:s.id,t:s.name})),T.subj)}</select></div>
 <div><p class="mu">CA 0–40 · Exam 0–60 · up to 3 decimal places<span class="lgtxt"> · saves as you type</span> <b id="st"></b>${L?'<br><span class="no">Locked: results submitted.</span>':''}</p></div></div>
 ${narrow()?subjChips(x=>d.pupils.filter(p=>{const v=d.Sc[p.id+'|'+x.id];return d.E[p.id+'|'+x.id]&&v&&v.ca!=null&&v.exam!=null}).length,x=>d.pupils.filter(p=>d.E[p.id+'|'+x.id]).length,'complete'):''}
 ${ps.length?`<div class="scroll"><table class="grid sct"><tr><th>Pupil</th><th>CA /40</th><th>Exam /60</th><th>Total</th><th><span class="lg">Grade</span><span class="sh" aria-hidden="true">Gr.</span></th></tr>${ps.map(p=>{const v=d.Sc[p.id+'|'+T.subj]||{},ok=v.ca!=null&&v.exam!=null;
 return`<tr><td>${esc(p.full_name)}</td><td><input class="sc" type="number" inputmode="decimal" enterkeyhint="next" step="0.001" min="0" max="40" data-in="score" data-p="${p.id}" data-f="ca" value="${v.ca==null?'':v.ca}" ${L?'disabled':''} aria-label="CA ${esc(p.full_name)}"></td>
 <td><input class="sc" type="number" inputmode="decimal" enterkeyhint="next" step="0.001" min="0" max="60" data-in="score" data-p="${p.id}" data-f="exam" value="${v.exam==null?'':v.exam}" ${L?'disabled':''} aria-label="Exam ${esc(p.full_name)}"></td><td class="tot">${ok?fx(num(v.ca+v.exam)):'–'}</td><td class="gr">${ok?grade(num(v.ca+v.exam)):'–'}</td></tr>`}).join('')}</table></div>`:'<p class="mu">No pupil has this subject ticked yet (step 3).</p>'}</div>`}
/* ---------- phones: one pupil at a time (Subject remarks, General remarks) ---------- */
// T.one: true = one pupil at a time (default on phones), false = the full list. T.cur: the pupil on screen.
// after moving to another pupil, bring the pupil's box into view (under the sticky steps)
function oneTop(){const el=document.querySelector('.onenav.top');if(el)window.scrollTo(0,Math.max(0,el.getBoundingClientRect().top+window.scrollY-70))}
const oneMode=()=>narrow()&&T.one!==false;
function onePick(list,done){if(!list.length)return null;if(!list.some(p=>p.id===T.cur)){const f=list.find(p=>!done(p))||list[0];T.cur=f.id}return list.find(p=>p.id===T.cur)}
function viewSwitch(){return narrow()?`<div class="bar-btns view" role="group" aria-label="How to show the pupils"><span class="mu">Show:</span> <button class="chip ${oneMode()?'on':''}" data-act="oneview" data-v="1" aria-pressed="${oneMode()}">One pupil at a time</button><button class="chip ${oneMode()?'':'on'}" data-act="oneview" data-v="0" aria-pressed="${!oneMode()}">Whole list</button></div>`:''}
// the pupil picker with Previous / Next, and how far the class has got
function oneNav(list,done,word,where){const i=list.findIndex(p=>p.id===T.cur),n=list.filter(done).length,nextGap=list.slice(i+1).concat(list.slice(0,i)).find(p=>!done(p));
 return`<div class="onenav ${where}">${where==='top'?`<p class="mu onecount"><b>Pupil ${i+1} of ${list.length}</b> · ${n} of ${list.length} ${word}</p>`:''}
 <div class="onebtns"><button data-act="onemove" data-d="-1" ${i<=0?'disabled':''} aria-label="Previous pupil">‹ Previous</button>
 ${where==='top'?`<select data-ch="onejump" aria-label="Choose a pupil">${list.map((p,k)=>`<option value="${p.id}" ${p.id===T.cur?'selected':''}>${done(p)?'✓':'○'} ${k+1}. ${esc(p.full_name)}</option>`).join('')}</select>`:(nextGap?`<button data-act="onejumpto" data-p="${nextGap.id}" title="Go to ${esc(nextGap.full_name)}">Next not done</button>`:'<span class="ok">All done ✓</span>')}
 <button class="p" data-act="onemove" data-d="1" ${i>=list.length-1?'disabled':''} aria-label="Next pupil">Next ›</button></div></div>`}
// on phones the whole-class AI box folds away
const aiFold=(html,f)=>narrow()&&html?`<details class="wc" ${T.aib&&T.aib.f===f&&(T.aib.running||T.aib.msg)?'open':''}><summary>✨ Whole class with AI</summary>${html}</details>`:html;
function tProg(){if(needSetup())return needSetup();const d=T.d,L=locked();T.subj=T.subj||(d.subjects[0]||{}).id;
 const ps=d.pupils.filter(p=>d.E[p.id+'|'+T.subj]);
 return`<div class="card"><h2>Subject remarks (progress report)</h2><div class="row hdrow"><div><label for="sj">Subject</label><select id="sj" data-ch="subj">${opts(d.subjects.map(s=>({v:s.id,t:s.name})),T.subj)}</select></div>
 <div><p class="mu"><span class="lgtxt">Type your own observation for each pupil. The British English check under each box helps with spelling and grammar. </span><b id="st"></b>${L?'<br><span class="no">Locked: results submitted.</span>':''}</p></div></div>
 ${narrow()?subjChips(x=>d.pupils.filter(p=>d.E[p.id+'|'+x.id]&&(d.PR[p.id+'|'+x.id]||'').trim()).length,x=>d.pupils.filter(p=>d.E[p.id+'|'+x.id]).length,'written'):''}${sectionOf(d.level)==='Nursery'&&ps.length?aiFold(aiBatchBar('subject'),'subject'):''}${ps.length?viewSwitch():''}${narrow()&&ps.length&&sectionOf(d.level)==='Nursery'?'<p class="mu aitop">The AI only tidies your words; you decide what is used. No phone numbers or other people’s names.</p>':''}
 ${!ps.length?'<p class="mu">No pupil has this subject ticked yet (step 3).</p>':(()=>{const done=p=>!!(d.PR[p.id+'|'+T.subj]||'').trim(),box=(p,rows)=>`<div class="pup"><b>${esc(p.full_name)}</b><textarea rows="${rows}" data-in="prog" data-chk spellcheck="true" lang="en-GB" data-p="${p.id}" ${L?'disabled':''} aria-label="Remark for ${esc(p.full_name)}">${esc(d.PR[p.id+'|'+T.subj]||'')}</textarea><div class="chk"></div>${aiBlock(p.id,'subject',T.subj)}</div>`;
  if(!oneMode())return ps.map(p=>box(p,2)).join('');const p=onePick(ps,done);return oneNav(ps,done,'written','top')+`<div class="one">${box(p,5)}</div>`+oneNav(ps,done,'written','bottom')})()}</div>`}
function tRemarks(){if(needSetup())return needSetup();const d=T.d,L=locked(),nur=sectionOf(d.level)==='Nursery';
 const att=(r)=>`<div class="row"><div><label>Days present (optional)</label><input type="number" min="0" data-in="rem" data-p="${r.p}" data-f="days_present" value="${r.v.days_present==null?'':r.v.days_present}" ${L?'disabled':''}></div>
 <div><label>Days school opened (optional)</label><input type="number" min="0" data-in="rem" data-p="${r.p}" data-f="days_open" value="${r.v.days_open==null?'':r.v.days_open}" ${L?'disabled':''}></div></div>`;
 return`<div class="card"><h2>${nur?'General remarks':'Class teacher’s remarks'}</h2><p class="mu">${nur?'General remarks are compulsory. Appearance, weight, height and attendance are optional.':'Remarks are compulsory. Attendance and behaviour are optional.'} The proprietress’s remark, fees and signature are added by the admin.</p>
 ${aiFold(aiBatchBar('general'),'general')}${nur?'':'<p class="mu">Write your own remark for each pupil; the AI editor can then polish or rewrite it for you to accept, edit or reject.</p>'}
 ${d.pupils.length?viewSwitch():''}${narrow()&&d.pupils.length?'<p class="mu aitop">The AI only tidies your words; you decide what is used. No phone numbers or other people’s names.</p>':''}
 ${(()=>{const done=p=>!!((d.R[p.id]||{}).teacher_remark||'').trim(),list=oneMode()?[onePick(d.pupils,done)].filter(Boolean):d.pupils;return(oneMode()&&list.length?oneNav(d.pupils,done,'with a remark','top'):'')+(oneMode()?'<div class="one">':'')})()}${(oneMode()?[onePick(d.pupils,p=>!!((d.R[p.id]||{}).teacher_remark||'').trim())].filter(Boolean):d.pupils).map(p=>{const r=d.R[p.id]||{},b=r.behaviour||{};return`<div class="pup"><b>${esc(p.full_name)}</b>
 <label>${nur?'General remarks':'Class teacher’s remark'}</label><textarea rows="${oneMode()?5:2}" data-in="rem" data-chk spellcheck="true" lang="en-GB" data-p="${p.id}" data-f="teacher_remark" ${L?'disabled':''} style="margin-top:6px">${esc(r.teacher_remark)}</textarea><div class="chk"></div>${aiBlock(p.id,'general','')}
 ${nur?`<div class="row"><div><label>Appearance (optional)</label><input data-in="rem" data-p="${p.id}" data-f="appearance" value="${esc(r.appearance)}" ${L?'disabled':''}></div><div><label>Weight, e.g. 15 kg (optional)</label><input data-in="rem" data-p="${p.id}" data-f="weight" value="${esc(r.weight)}" ${L?'disabled':''}></div><div><label>Height, e.g. 98 cm (optional)</label><input data-in="rem" data-p="${p.id}" data-f="height" value="${esc(r.height)}" ${L?'disabled':''}></div></div>`:''}
 ${att({p:p.id,v:r})}
 ${nur?'':`<div class="row">${BEH.map(k=>`<div><label>${k} (optional)</label><select data-ch="beh" data-p="${p.id}" data-k="${k}" ${L?'disabled':''}>${opts(RATE.map(x=>({v:x,t:x||'–'})),b[k]||'')}</select></div>`).join('')}</div>`}</div>`}).join('')}${oneMode()&&d.pupils.length?'</div>'+oneNav(d.pupils,p=>!!((d.R[p.id]||{}).teacher_remark||'').trim(),'with a remark','bottom'):''}</div>`}
function summaryHTML(d){
 const nur=sectionOf(d.level)==='Nursery',sj=d.subjects;if(!d.pupils.length)return'<p class="mu">No pupils added yet.</p>';
 const avgs={};d.pupils.forEach(p=>avgs[p.id]=avgOf(d,p));const vals=Object.values(avgs).filter(v=>v!=null);
 const dob=p=>p.dob?fdate(p.dob):'<span class="no">missing</span>',miss='<span class="no">missing</span>',rem=p=>(d.R[p.id]||{}).teacher_remark?'<span class="ok">✓</span>':miss;
 if(nur)return`<div class="scroll"><table><tr><th>#</th><th>Pupil</th><th>Date of birth</th>${sj.map(s=>`<th style="font-size:12px">${esc(s.name)}</th>`).join('')}<th>General remarks</th></tr>
 ${d.pupils.map((p,i)=>`<tr><td>${i+1}</td><td>${esc(p.full_name)}</td><td>${dob(p)}</td>${sj.map(s=>`<td>${!d.E[p.id+'|'+s.id]?'<span class="mu">–</span>':(d.PR[p.id+'|'+s.id]||'').trim()?'<span class="ok">✓</span>':miss}</td>`).join('')}<td>${rem(p)}</td></tr>`).join('')}</table></div>
 ${d.pupils.map(p=>`<details class="pup"><summary><b>${esc(p.full_name)}</b>: read the remarks</summary><ul>${sj.filter(s=>d.E[p.id+'|'+s.id]).map(s=>`<li><b>${esc(s.name)}:</b> ${esc(d.PR[p.id+'|'+s.id]||'')||miss}</li>`).join('')}</ul><p><b>General remarks:</b> ${esc((d.R[p.id]||{}).teacher_remark)||miss}</p></details>`).join('')}`;
 const cav=sj.map(s=>{const t=d.pupils.map(p=>d.Sc[p.id+'|'+s.id]).filter(v=>v&&v.ca!=null&&v.exam!=null).map(v=>v.ca+v.exam);return t.length?num(t.reduce((a,b)=>a+b,0)/t.length):null});
 return`<div class="scroll"><table><tr><th>#</th><th>Pupil</th><th>Date of birth</th>${sj.map(s=>`<th style="font-size:12px">${esc(s.name)}</th>`).join('')}<th>Average</th><th>Grade</th><th>Position</th><th>Remark</th></tr>
 ${d.pupils.map((p,i)=>{const a=avgs[p.id];return`<tr><td>${i+1}</td><td>${esc(p.full_name)}</td><td>${dob(p)}</td>${sj.map(s=>{const v=d.Sc[p.id+'|'+s.id];return`<td>${!d.E[p.id+'|'+s.id]?'<span class="mu">–</span>':v&&v.ca!=null&&v.exam!=null?`<b>${fx(num(v.ca+v.exam))}</b><br><span class="mu" style="font-size:12px">${fx(v.ca)} + ${fx(v.exam)}</span>`:miss}</td>`}).join('')}
 <td><b>${a==null?'–':fx(num(a))}</b></td><td>${a==null?'–':grade(num(a))}</td><td>${a==null?'–':ord(1+vals.filter(v=>num(v)>num(a)).length)}</td><td>${rem(p)}</td></tr>`}).join('')}
 <tr><th colspan="3">Class average</th>${cav.map(v=>`<th>${fx(v)}</th>`).join('')}<th>${vals.length?fx(num(vals.reduce((a,b)=>a+b,0)/vals.length)):'–'}</th><th colspan="3"></th></tr></table></div>
 <p class="mu">Each score cell shows the total, with CA + Exam underneath. Check any “missing” cell and any total that looks wrong.</p>`}
function tSubmit(){if(needSetup())return needSetup();const d=T.d,L=locked(),sg=d.sig||{};
 const rows=d.pupils.map(p=>({p,s:pstat(d,p,{resume:1,tsig:1,psig:1})})),bad=rows.filter(x=>x.s.miss.some(m=>!/proprietress|fees/.test(m)));
 return`<div class="card"><h2>Check what you entered</h2><p class="mu">Read through this summary, then fix anything wrong in steps 2 to 5 before you submit.</p>${summaryHTML(d)}</div>
 <div class="card"><h2>Your signature</h2>${sg.image?'<p class="ok">The admin has added your signed image.</p>':sg.typed_name?`<p>Your signature: <span class="cur" style="color:var(--tx)">${esc(sg.typed_name)}</span></p>`:'<p class="mu">Not signed yet.</p>'}
 ${sg.image?'':`<div class="row"><div><label for="sgn">Name to sign with</label><input id="sgn" value="${esc(sg.typed_name||ME.full_name)}"></div><div><button class="p" data-act="sign">${sg.typed_name?'Sign again':'Sign'}</button></div></div><p class="mu">This puts your name in cursive writing on every report card. If you prefer to sign on paper, give it to the admin to add.</p>`}</div>
 <div class="card"><h2>Submit results to admin</h2>${L?`<p class="ok"><b>Submitted.</b> Only the admin can unlock it for corrections.</p>`:
 `${bad.length?`<p class="no">Not ready yet:</p><ul>${bad.map(x=>`<li>${esc(x.p.full_name)}: ${esc(x.s.miss.filter(m=>!/proprietress|fees/.test(m)).join(', '))}</li>`).join('')}</ul>`:'<p class="ok">All pupils are complete.</p>'}
 <p><button class="p" data-act="submit" ${bad.length||!d.pupils.length?'disabled':''}>Submit class results</button></p><p class="mu">After submitting you cannot edit unless the admin unlocks.</p>`}</div>`}
/* admin */
function vAdmin(){
 const t=[['reports','Reports & PINs'],['roster','School roster'],['analytics','Analytics'],['testi','Testimonials'],['activity','Activity log'],['data','Excel data'],['bank','Remark bank'],['sig','Signatures'],['subjects','Subjects'],['teachers','Accounts & classes'],['terms','Terms']];
 return navBar()+tabs(t)+({reports:aReports,roster:aRoster,analytics:aAnalytics,testi:aTesti,activity:aActivity,data:aData,bank:aBank,sig:aSig,subjects:aSubjects,teachers:aTeachers,terms:aTerms}[S.tab]||aReports)();
}
const tname=id=>((D.profiles||[]).find(p=>p.id===id)||{}).full_name||'';
const cstat=c=>{const s=(D.subs||[]).find(x=>x.class_id===c.id);return s&&s.status!=='draft'?'submitted':((D.cnt||{})[c.id]?'progress':'')};
const clabS=c=>clab(c)+(c.teacher_id?' · '+tname(c.teacher_id):' (no teacher)')+(cstat(c)==='submitted'?' ✓ submitted':cstat(c)?' · in progress':'');
function overviewHTML(){const rows=D.classes.filter(c=>c.teacher_id||(D.cnt||{})[c.id]||(D.pend||{})[c.id]),se=D.sessions.find(x=>x.id===S.asid)||{};
 return`<div class="card"><h2>Class submissions</h2><p class="mu">${esc(se.term||'')} ${esc(se.year||'')}</p>${rows.length?`<div class="scroll"><table><tr><th>Class</th><th>Teacher</th><th>Pupils</th><th>Status</th><th></th></tr>${rows.map(c=>`<tr><td>${esc(clab(c))}</td><td>${esc(tname(c.teacher_id))||'<span class="mu">–</span>'}</td><td>${(D.cnt||{})[c.id]||0}${(D.pend||{})[c.id]?` <span class="mu">(+${D.pend[c.id]} waiting)</span>`:''}</td><td>${cstat(c)==='submitted'?'<b class="ok">Submitted</b>':cstat(c)?'In progress':'<span class="mu">Not started</span>'}</td><td><button data-act="openclass" data-id="${c.id}" ${c.id===S.acls?'disabled':''}>${c.id===S.acls?'Showing below':'Open'}</button></td></tr>`).join('')}</table></div>`:'<p class="mu">No teacher has been assigned and no pupils have been added yet.</p>'}<p><button data-act="refresh">Refresh data</button> <span class="mu">Press this to see what teachers have entered or submitted since you logged in.</span></p></div>`}
function aReports(){const d=D.a,ses=D.sessions.find(x=>x.id===S.asid)||{},nurA=!!(d&&d.level&&sectionOf(d.level)==='Nursery'),aiA=!!(d&&d.level);
 const head=overviewHTML()+`<div class="card"><h2>Reports</h2><div class="row"><div><label for="as">Session and term</label><select id="as" data-ch="asid">${opts(D.sessions.map(x=>({v:x.id,t:x.term+' '+x.year})),S.asid)}</select></div>
 <div><label for="ac">Class</label><select id="ac" data-ch="acls">${opts(D.classes.map(x=>({v:x.id,t:clabS(x)})),S.acls)}</select></div></div></div>`;
 if(!d)return head;
 const rows=d.pupils.map(p=>({p,s:pstat(d,p,ctxFor(d,ses))})),ready=rows.filter(x=>!x.s.miss.length);
 return head+`<div class="card"><h3>${d.sub&&d.sub.status!=='draft'?'<span class="ok">Teacher has submitted</span> <button data-act="unlock">Unlock for corrections</button>':'<span class="mu">Teacher has not submitted yet</span>'}</h3>
 <p class="mu">Next term begins: ${ses.resume_date?fdate(ses.resume_date):'<span class="no">not set (Terms tab)</span>'} · ${ready.length} of ${rows.length} pupils ready</p>
 <p>Class teacher’s signature: ${hasSig(d.sig)?(d.sig.image?'<b class="ok">signed image added</b>':'<b class="ok">typed by the teacher ('+esc(d.sig.typed_name)+')</b>'):'<span class="no">not added yet</span>'}${D.psig?'':' · <span class="no">proprietress’s signature not uploaded (Signatures tab)</span>'}</p>
 <div class="row"><div><label>Add the teacher’s signed image (photo or scan of the paper signature)</label><input type="file" accept="image/png,image/jpeg" data-ch="upsig" data-who="teacher"></div><div>${d.sig&&d.sig.image?'<button data-act="rmsig">Remove image</button>':''}</div></div>
 <p><button data-act="delclass" class="no">Delete all pupils in this class…</button> <span class="mu">Permanent. Export to Excel first.</span></p>
 <p>${nurA?'<button data-act="suggest" data-kind="proprietress">Suggest proprietress’s remarks for pupils without one</button> ':''}<button data-act="printall" ${ready.length?'':'disabled'}>Print all ready reports (${ready.length})</button></p>
 </div><div class="card"><h3>Class results sheet</h3><p class="mu">Everything the teacher has entered for this class and term.</p>${summaryHTML(d)}</div><div class="card"><h3>Pupils: remarks, fees, reports and PINs</h3>${aiA?aiBatchBar('head'):''}
 ${rows.map(({p,s})=>{const r=d.R[p.id]||{};return`<div class="pup"><b>${esc(p.full_name)}</b> <span class="mu">${esc(p.admission_no)} · class teacher’s remark: ${r.teacher_remark?'✓':'–'} · scores ${s.done}/${s.subs}</span>
 <div class="row"><div><label>Proprietress’s remark</label>${nurA?`<select data-ch="pick" data-kind="proprietress">${bankOpts('proprietress',avgOf(d,p),true)}</select>`:''}<textarea rows="2" data-in="arem" data-ch="arc" data-chk spellcheck="true" lang="en-GB" data-p="${p.id}" data-f="head_remark" style="margin-top:6px">${esc(r.head_remark)}</textarea><div class="chk"></div></div>
 <div><label>Fees outstanding (₦, 0 if none; used only if the pupil has no bill in Financial)</label><input type="number" min="0" data-in="arem" data-ch="arc" data-p="${p.id}" data-f="fees_outstanding" value="${r.fees_outstanding==null?'':r.fees_outstanding}"></div>
 <div><label>Gender</label>${genSel(p,false)}</div><div><label>Date admitted</label><input type="date" data-ch="admdate" data-id="${p.id}" value="${esc(p.admitted_on||'')}" max="${new Date().toISOString().slice(0,10)}"></div><div><label>Parent email (optional)</label><input type="email" data-in="pmail" data-p="${p.id}" value="${esc(p.parent_email)}"></div></div>${aiA?aiBlock(p.id,'head',''):''}
 ${s.miss.length?`<p class="mu">Still needed: ${esc(s.miss.join(', '))}.</p>`:'<p class="ok">Ready to issue.</p>'}
 <div class="row"><div><button data-act="viewrep" data-id="${p.id}" ${s.miss.length?'disabled':''}>View / print report</button></div>
 <div><label>PIN valid for</label><select id="d${p.id}"><option value="7">7 days</option><option value="14">14 days</option><option value="30">30 days</option><option value="45" selected>45 days</option></select></div>
 <div><button class="p" data-act="pin" data-id="${p.id}" ${s.miss.length?'disabled':''}>Generate PIN</button></div><div><button data-act="delpupil" data-id="${p.id}" class="no">Delete pupil permanently</button></div></div>
 ${S.pin&&S.pin.id===p.id?`<p>PIN for ${esc(p.full_name)}: <span class="pin">${esc(S.pin.pin)}</span><br><span class="mu">Shown once. Admission number ${esc(p.admission_no)}. Valid until ${new Date(S.pin.exp).toLocaleDateString('en-GB')}.</span><br>
 ${okMail(p.parent_email)?`<a href="${esc(mailto(p))}">Email this to the parent</a>`:'<span class="mu">Add a parent email above to send by email, or give it to the parent on paper/WhatsApp.</span>'}</p>`:''}</div>`}).join('')}</div>`}
function mailto(p){const body=`Dear Parent,\n\n${p.full_name}'s ${(D.sessions.find(x=>x.id===S.asid)||{}).term||''} report is ready.\n\nOpen ${location.origin} and use the Parents section\nAdmission number: ${p.admission_no}\nPIN: ${S.pin.pin}\n\nPlease download it before ${new Date(S.pin.exp).toLocaleDateString('en-GB')}.\n\n${C.SCHOOL}\nCall/WhatsApp ${C.PHONE}`;
 return`mailto:${p.parent_email}?subject=${encodeURIComponent(p.full_name+' - Terminal Report')}&body=${encodeURIComponent(body)}`}
function aSubjects(){return['Nursery','Primary'].map(sec=>`<div class="card"><h2>${sec} subjects</h2><div class="scroll"><table>${D.allsub.filter(s=>s.section===sec).map(s=>`<tr><td><input data-ch="subname" data-id="${s.id}" value="${esc(s.name)}"></td>
 <td><label style="display:flex;gap:8px;align-items:center;margin:0"><input type="checkbox" data-ch="subact" data-id="${s.id}" ${s.active?'checked':''}> In use</label></td></tr>`).join('')}</table></div>
 <div class="row"><div><label>Add a ${sec.toLowerCase()} subject</label><input id="ns${sec}"></div><div><button class="p" data-act="addsub" data-sec="${sec}">Add subject</button></div></div>
 <p class="mu">Subjects are switched off, not deleted, so old results stay safe.</p></div>`).join('')}
function aTeachers(){const tch=D.profiles.filter(p=>p.role==='teacher'),sup=!!ME.is_super;
 const canDel=p=>!p.is_super&&p.id!==ME.id&&(p.role!=='admin'||sup),canReset=p=>p.id!==ME.id&&!p.is_super&&(p.role!=='admin'||sup);
 const kind=p=>p.is_super?'Super admin':p.role==='admin'?'Admin':p.role==='bursar'?'Bursar':'Teacher';
 return`<div class="card"><h2>Create an account</h2><div class="row"><div><label for="tn">Full name</label><input id="tn"></div><div><label for="te">Email</label><input id="te" type="email"></div>
 <div><label for="tp">Starting password (10+ characters)</label><input id="tp" type="text" autocomplete="off"></div>
 <div><label for="tr">Account type</label><select id="tr"><option value="teacher">Teacher</option><option value="bursar">Bursar (fees and store only)</option>${sup?'<option value="admin">Admin (full admin access)</option>':''}</select></div><div><button class="p" data-act="mkaccount">Create account</button></div></div>
 <p class="mu">${sup?'You are the super admin: you can create and delete Teacher, Bursar and Admin accounts.':'You can create and delete Teacher and Bursar accounts. Only the super admin manages Admin accounts.'} Give the person the email and password; they can change the password after logging in.</p></div>
 <div class="card"><h2>Accounts</h2><div class="scroll"><table><tr><th>Name</th><th>Email</th><th>Type</th><th>Last active</th><th></th></tr>${D.profiles.map(p=>`<tr><td>${esc(p.full_name)}</td><td class="mu">${esc(p.email)}</td><td>${kind(p)}</td><td class="mu">${(D.seen||{})[p.id]?esc(alWhen(D.seen[p.id])):'–'}</td><td>${canReset(p)?`<button data-act="resetpw" data-id="${p.id}">Reset password</button> `:''}${canDel(p)?`<button data-act="delaccount" data-id="${p.id}" class="no">Delete</button>`:p.id===ME.id?'<span class="mu">this is you</span>':'<span class="mu">protected</span>'}</td></tr>`).join('')}</table></div>
 <p class="mu">Deleting a teacher unassigns their class. The pupils, scores and remarks they entered are kept.</p></div>
 <div class="card"><h2>Class teachers</h2>${sup?'':'<p class="mu">Only the super admin assigns class teachers.</p>'}<div class="scroll"><table><tr><th>Class</th><th>Teacher</th></tr>${D.classes.map(c=>`<tr><td>${esc(clab(c))}</td><td>${sup?`<select data-ch="assign" data-id="${c.id}"><option value="">– none –</option>${opts(tch.map(p=>({v:p.id,t:p.full_name})),c.teacher_id||'')}</select>`:esc(c.teacher_id?tname(c.teacher_id):'– none –')}</td></tr>`).join('')}</table></div></div>`}
function aTerms(){return`<div class="card"><h2>Terms</h2><div class="scroll"><table><tr><th>Term</th><th>Term ends</th><th>Next term begins</th><th>Roster open to teachers</th></tr>${D.sessions.map(s=>`<tr><td>${esc(s.term)} ${esc(s.year)}</td><td><input type="date" data-ch="endd" data-id="${s.id}" value="${esc(s.end_date)}"></td><td><input type="date" data-ch="resume" data-id="${s.id}" value="${esc(s.resume_date)}"></td><td><input type="checkbox" data-ch="rostopen" data-id="${s.id}" ${s.roster_open?'checked':''} aria-label="Roster open for ${esc(s.term)} ${esc(s.year)}"></td></tr>`).join('')}</table></div>
 <div class="row"><div><label>New session</label><input id="ny" placeholder="2027/2028"></div><div><label>Term</label><select id="nt"><option>1st Term</option><option>2nd Term</option><option>3rd Term</option></select></div><div><button class="p" data-act="addterm">Add term</button></div></div>
 <p class="mu">“Next term begins” is compulsory on every report. “Term ends” appears on the Nursery progress report. When “Roster open” is ticked, class teachers can add and admit pupils for that term (use the School roster tab to prepare promotions first).</p></div>`}
async function anLoad(){const c=D.classes.find(x=>x.id===S.an.cls);if(!c)return;const nur=sectionOf(c.level)==='Nursery';
 const rr=await q(sb.from('roster').select('status,pupils(*)').eq('class_id',c.id).eq('session_id',S.an.sid).eq('status','admitted'));const pupils=rr.map(x=>x.pupils).filter(Boolean).sort((a,b)=>a.full_name.localeCompare(b.full_name));
 const subjects=await q(sb.from('subjects').select('*').eq('section',sectionOf(c.level)).order('sort'));
 const ids=pupils.map(p=>p.id);
 const sc=nur||!ids.length?[]:await fetchAll(()=>sb.from('scores').select('pupil_id,subject_id,session_id,ca,exam,total').in('pupil_id',ids).order('pupil_id').order('subject_id').order('session_id'));
 D.an={cls:c,nur,pupils,subjects,sc,sid:S.an.sid};if(!S.an.pid||!pupils.some(p=>p.id===S.an.pid))S.an.pid=(pupils[0]||{}).id||'';
 if(!nur){await anHistLoad(c);if(S.an.mode==='pupil'&&S.an.pid)await anPupLoad(S.an.pid)}
}
/* ---------- analytics over whole sessions, across sessions and over a pupil's time in the school ---------- */
// stats for one term from score rows of the pupils who were in the class that term
function tStats(rows,subjects){const per={};rows.forEach(x=>{if(x.total==null)return;const o=per[x.pupil_id]=per[x.pupil_id]||{sum:0,n:0,sub:{}};o.sum+=+x.total;o.n++;o.sub[x.subject_id]=+x.total});
 const avg={};Object.keys(per).forEach(k=>avg[k]=per[k].sum/per[k].n);const vals=Object.values(avg),m=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null,subAvg={};
 subjects.forEach(u=>{subAvg[u.id]=m(Object.values(per).map(o=>o.sub[u.id]).filter(v=>v!=null))});
 return{per,avg,vals,cavg:m(vals),subAvg,n:vals.length,pass:vals.filter(v=>v>=40).length,rank:pid=>avg[pid]==null?null:1+vals.filter(v=>num(v)>num(avg[pid])).length}}
const mean=a=>{a=a.filter(v=>v!=null);return a.length?a.reduce((x,y)=>x+y,0)/a.length:null};
const yearsOf=ch=>[...new Set(ch.map(x=>x.year))];
// one session (school year): each pupil's session average is the mean of his or her term averages that year
function sessStats(year,ST,subjects){const terms=chron().filter(x=>x.year===year&&ST[x.id]&&ST[x.id].n);if(!terms.length)return null;
 const ids=new Set();terms.forEach(t=>Object.keys(ST[t.id].avg).forEach(k=>ids.add(k)));
 const avg={},sub={};ids.forEach(k=>{avg[k]=mean(terms.map(t=>ST[t.id].avg[k]));sub[k]={};subjects.forEach(u=>{sub[k][u.id]=mean(terms.map(t=>(ST[t.id].per[k]||{sub:{}}).sub[u.id]))})});
 const vals=Object.values(avg).filter(v=>v!=null),subAvg={};subjects.forEach(u=>subAvg[u.id]=mean(terms.map(t=>ST[t.id].subAvg[u.id])));
 return{terms,avg,sub,vals,cavg:mean(vals),subAvg,n:vals.length,pass:vals.filter(v=>v>=40).length,rank:pid=>avg[pid]==null?null:1+vals.filter(v=>num(v)>num(avg[pid])).length}}
// everyone who has been in this class (this level and arm) in any term, with their scores for that term
async function anHistLoad(c){const ro=await fetchAll(()=>sb.from('roster').select('pupil_id,session_id,pupils(id,full_name,admission_no,gender)').eq('class_id',c.id).eq('status','admitted').order('pupil_id').order('session_id'));
 const mem={},names={};ro.forEach(r=>{(mem[r.session_id]=mem[r.session_id]||new Set()).add(r.pupil_id);if(r.pupils)names[r.pupil_id]=r.pupils.full_name});
 const ids=[...new Set(ro.map(r=>r.pupil_id))];let sc=[];
 for(let i=0;i<ids.length;i+=100){const part=ids.slice(i,i+100);sc=sc.concat(await fetchAll(()=>sb.from('scores').select('pupil_id,subject_id,session_id,total').in('pupil_id',part).order('pupil_id').order('subject_id').order('session_id')))}
 const ST={};Object.keys(mem).forEach(sid=>{ST[sid]=tStats(sc.filter(x=>x.session_id===sid&&mem[sid].has(x.pupil_id)),D.an.subjects)});
 D.anH={cid:c.id,ST,names}}
// a pupil's whole time in the school: every term, the class he or she was in, and how that class did
async function anPupLoad(pid){const rows=(await q(sb.from('roster').select('session_id,class_id').eq('pupil_id',pid).eq('status','admitted'))).filter(r=>D.sessions.some(x=>x.id===r.session_id));
 const order=chron().map(x=>x.id);rows.sort((a,b)=>order.indexOf(a.session_id)-order.indexOf(b.session_id));
 const subs=await q(sb.from('subjects').select('*').eq('section','Primary').order('sort'));
 const out=await Promise.all(rows.map(async r=>{const c=D.classes.find(x=>x.id===r.class_id);if(!c||sectionOf(c.level)!=='Primary')return{r,c,nur:true};
  const mates=(await q(sb.from('roster').select('pupil_id').eq('class_id',r.class_id).eq('session_id',r.session_id).eq('status','admitted'))).map(x=>x.pupil_id);
  let sc=[];for(let i=0;i<mates.length;i+=100)sc=sc.concat(await q(sb.from('scores').select('pupil_id,subject_id,total').eq('session_id',r.session_id).in('pupil_id',mates.slice(i,i+100))));
  return{r,c,st:tStats(sc,subs)}}));
 const p=(D.an.pupils||[]).find(x=>x.id===pid)||{};D.anP={pid,name:p.full_name||'',adm:p.admission_no||'',terms:out,subs}}
function anStats(sid){const an=D.an,per={};
 an.sc.forEach(x=>{if(x.session_id!==sid||x.total==null)return;const o=per[x.pupil_id]=per[x.pupil_id]||{sum:0,n:0,sub:{}};o.sum+=+x.total;o.n++;o.sub[x.subject_id]=+x.total});
 const avg={};Object.keys(per).forEach(k=>avg[k]=per[k].sum/per[k].n);const vals=Object.values(avg),m=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null,subAvg={};
 an.subjects.forEach(u=>{subAvg[u.id]=m(Object.values(per).map(o=>o.sub[u.id]).filter(v=>v!=null))});
 return{per,avg,vals,cavg:m(vals),subAvg,n:vals.length,rank:pid=>avg[pid]==null?null:1+vals.filter(v=>num(v)>num(avg[pid])).length}}
const dlt=(a,b)=>{if(a==null||b==null)return'–';const d=num(a-b);return`<span class="${d>0?'ok':d<0?'no':'mu'}">${d>0?'▲ +':d<0?'▼ ':'• '}${fx(d)}</span>`};
function lineSvg(labels,series){const W=620,H=230,L=36,R=14,T=16,B=34,n=labels.length,x=i=>n<2?(L+W-R)/2:L+i*(W-L-R)/(n-1),y=v=>T+(H-T-B)*(1-v/100),g=[0,25,50,75,100];
 let s=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Trend chart" style="width:100%;height:auto"><g style="stroke:var(--bd)">${g.map(v=>`<line x1="${L}" x2="${W-R}" y1="${y(v)}" y2="${y(v)}"/>`).join('')}</g>`;
 s+=g.map(v=>`<text x="${L-6}" y="${y(v)+4}" text-anchor="end" font-size="11" style="fill:var(--mu)">${v}</text>`).join('');
 s+=labels.map((l,i)=>`<text x="${x(i)}" y="${H-12}" text-anchor="middle" font-size="11" style="fill:var(--mu)">${esc(l)}</text>`).join('');
 series.forEach(se=>{const seg=se.vals.map((v,i)=>v==null?null:[x(i),y(v),v]).filter(Boolean);
  s+=`<polyline fill="none" stroke-width="2.5" style="stroke:${se.color}" points="${seg.map(p=>p[0]+','+p[1]).join(' ')}"/>`+seg.map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="4" style="fill:${se.color}"><title>${esc(se.name)}: ${fx(num(p[2]))}</title></circle><text x="${p[0]}" y="${p[1]-8}" text-anchor="middle" font-size="11" style="fill:var(--tx)">${p[2].toFixed(1)}</text>`).join('')});
 return s+'</svg><p class="mu">'+series.map(se=>`<span style="display:inline-block;width:12px;height:12px;border-radius:3px;background:${se.color};vertical-align:-1px"></span> ${esc(se.name)}`).join(' &nbsp; ')+'</p>'}
const barsHTML=rows=>rows.map(r=>`<div class="bar"><span>${esc(r.l)}</span><div class="tr"><i style="width:${Math.max(0,Math.min(100,r.a||0))}%"></i>${r.b!=null?`<i class="b" style="width:${Math.max(0,Math.min(100,r.b))}%"></i>`:''}</div><b>${fx(r.a)}${r.b!=null?' / '+fx(r.b):''}</b></div>`).join('');
const tw=h=>`<div class="scroll">${h}</div>`,pct=(a,b)=>b?Math.round(100*a/b)+'%':'–';
const tlab=t=>t.term.replace(' Term','');
// class: one whole session, term by term
function anSessHTML(year){const H=D.anH,an=D.an;if(!H)return'';const ss=sessStats(year,H.ST,an.subjects);if(!ss)return`<p class="mu">No scores for ${esc(an.cls?clab(an.cls):'')} in ${esc(year)}.</p>`;
 const T=ss.terms,ids=Object.keys(ss.avg).filter(k=>ss.avg[k]!=null).sort((a,b)=>ss.avg[b]-ss.avg[a]),nm=k=>H.names[k]||'';
 return`<h3>Whole session ${esc(year)}</h3><div class="stats">${[['Pupils scored',ss.n],['Session class average',fx(num(ss.cavg))],['Pass rate (session average 40+)',pct(ss.pass,ss.n)],['Terms with scores',T.length+' of 3']].map(x=>`<div class="tile"><div class="mu">${x[0]}</div><div class="big">${x[1]}</div></div>`).join('')}</div>
 <h4>Class average and pass rate by term</h4>${tw(`<table class="dtab"><tr><th>Term</th><th class="n">Pupils</th><th class="n">Class average</th><th class="n">Pass rate</th></tr>${T.map(t=>{const x=H.ST[t.id];return`<tr><td>${esc(tlab(t))}</td><td class="n">${x.n}</td><td class="n">${fx(num(x.cavg))}</td><td class="n">${pct(x.pass,x.n)}</td></tr>`}).join('')}<tr class="sub"><td><b>Session</b></td><td class="n"><b>${ss.n}</b></td><td class="n"><b>${fx(num(ss.cavg))}</b></td><td class="n"><b>${pct(ss.pass,ss.n)}</b></td></tr></table>`)}
 <h4>Subject averages by term</h4>${tw(`<table class="dtab"><tr><th>Subject</th>${T.map(t=>`<th class="n">${esc(tlab(t))}</th>`).join('')}<th class="n">Session</th></tr>${an.subjects.filter(u=>ss.subAvg[u.id]!=null).map(u=>`<tr><td>${esc(u.name)}</td>${T.map(t=>`<td class="n">${fx(H.ST[t.id].subAvg[u.id]==null?null:num(H.ST[t.id].subAvg[u.id]))}</td>`).join('')}<td class="n"><b>${fx(num(ss.subAvg[u.id]))}</b></td></tr>`).join('')}</table>`)}
 <h4>Pupils ranked on the session average</h4>${tw(`<table class="dtab"><tr><th>Pos.</th><th>Pupil</th>${T.map(t=>`<th class="n">${esc(tlab(t))}</th>`).join('')}<th class="n">Session average</th><th>Grade</th></tr>${ids.map(k=>`<tr><td>${ord(ss.rank(k))}</td><td>${esc(nm(k))}</td>${T.map(t=>`<td class="n">${H.ST[t.id].avg[k]==null?'–':fx(num(H.ST[t.id].avg[k]))}</td>`).join('')}<td class="n"><b>${fx(num(ss.avg[k]))}</b></td><td>${grade(ss.avg[k])}</td></tr>`).join('')}</table>`)}
 <p class="mu">A pupil’s session average is the mean of his or her term averages that session. Each term counts the pupils who were in this class that term.</p>`}
// class: every session side by side
function anAcrossHTML(){const H=D.anH,an=D.an;if(!H)return'';const ys=yearsOf(chron()).map(y=>[y,sessStats(y,H.ST,an.subjects)]).filter(x=>x[1]);
 if(!ys.length)return'';const terms=chron().filter(t=>H.ST[t.id]&&H.ST[t.id].n);
 return`<h3>Across sessions</h3>${terms.length>1?`<div class="chartbox">${lineSvg(terms.map(slab),[{name:'Class average',color:'var(--g1)',vals:terms.map(t=>H.ST[t.id].cavg)}])}</div>`:''}
 ${tw(`<table class="dtab"><tr><th>Session</th><th class="n">Pupils</th><th class="n">1st term</th><th class="n">2nd term</th><th class="n">3rd term</th><th class="n">Session average</th><th class="n">Pass rate</th><th>Change</th></tr>${ys.map(([y,x],i)=>{const tv=n=>{const t=x.terms.find(z=>z.term.startsWith(n));return t?fx(num(H.ST[t.id].cavg)):'–'};return`<tr><td>${esc(y)}</td><td class="n">${x.n}</td><td class="n">${tv('1st')}</td><td class="n">${tv('2nd')}</td><td class="n">${tv('3rd')}</td><td class="n"><b>${fx(num(x.cavg))}</b></td><td class="n">${pct(x.pass,x.n)}</td><td>${i?dlt(x.cavg,ys[i-1][1].cavg):'–'}</td></tr>`}).join('')}</table>`)}
 <h4>Subject averages by session</h4>${tw(`<table class="dtab"><tr><th>Subject</th>${ys.map(([y])=>`<th class="n">${esc(y)}</th>`).join('')}</tr>${an.subjects.filter(u=>ys.some(([,x])=>x.subAvg[u.id]!=null)).map(u=>`<tr><td>${esc(u.name)}</td>${ys.map(([,x])=>`<td class="n">${fx(x.subAvg[u.id]==null?null:num(x.subAvg[u.id]))}</td>`).join('')}</tr>`).join('')}</table>`)}
 <p class="mu">Each session counts the pupils who were in ${esc(clab(an.cls))} that session, so this compares one year’s class with another’s.</p>`}
// pupil: whole time in the school
function anLifeHTML(){const P=D.anP;if(!P||P.pid!==S.an.pid)return'<p class="mu">Loading…</p>';
 const sc=P.terms.filter(t=>t.st&&t.st.avg[P.pid]!=null),nur=P.terms.filter(t=>t.nur);
 if(!sc.length)return`<p class="mu">No scores yet for ${esc(P.name)}.${nur.length?` Nursery terms (${nur.length}) use progress reports without scores.`:''}</p>`;
 const sesT=t=>D.sessions.find(x=>x.id===t.r.session_id),pa=t=>t.st.avg[P.pid];
 const life=mean(sc.map(pa)),ys=yearsOf(sc.map(sesT)),subs=P.subs.filter(u=>sc.some(t=>(t.st.per[P.pid]||{sub:{}}).sub[u.id]!=null));
 const best=sc.reduce((a,t)=>pa(t)>pa(a)?t:a),first=sesT(P.terms[0]);
 return`<h3>Time in the school</h3><div class="stats">${[['On the portal since',first?esc(first.term+' '+first.year):'–'],['Terms with scores',sc.length+(nur.length?` (+${nur.length} Nursery)`:'')],['Lifetime average',fx(num(life)),'Grade '+grade(life)],['Best term',fx(num(pa(best))),esc(slab(sesT(best)))]].map(x=>`<div class="tile"><div class="mu">${x[0]}</div><div class="big">${x[1]}</div><div class="mu">${x[2]||''}</div></div>`).join('')}</div>
 ${sc.length>1?`<div class="chartbox">${lineSvg(sc.map(t=>slab(sesT(t))),[{name:P.name,color:'var(--g1)',vals:sc.map(pa)},{name:'Class average',color:'var(--gold)',vals:sc.map(t=>t.st.cavg)}])}</div>`:''}
 <h4>Term by term</h4>${tw(`<table class="dtab"><tr><th>Term</th><th>Class</th><th class="n">Average</th><th>Grade</th><th>Position</th><th class="n">Class average</th><th>vs class</th></tr>${P.terms.map(t=>{const se=sesT(t);if(t.nur)return`<tr><td>${esc(slab(se))}</td><td>${esc(t.c?clab(t.c):'')}</td><td colspan="5" class="mu">Nursery progress report (no scores)</td></tr>`;const v=pa(t);return v==null?`<tr><td>${esc(slab(se))}</td><td>${esc(clab(t.c))}</td><td colspan="5" class="mu">No scores</td></tr>`:`<tr><td>${esc(slab(se))}</td><td>${esc(clab(t.c))}</td><td class="n"><b>${fx(num(v))}</b></td><td>${grade(v)}</td><td>${ord(t.st.rank(P.pid))} of ${t.st.n}</td><td class="n">${fx(num(t.st.cavg))}</td><td>${dlt(v,t.st.cavg)}</td></tr>`}).join('')}</table>`)}
 <h4>Session averages</h4>${tw(`<table class="dtab"><tr><th>Session</th><th>Class</th><th class="n">Session average</th><th>Grade</th><th class="n">Class average</th></tr>${ys.map(y=>{const ts=sc.filter(t=>sesT(t).year===y),v=mean(ts.map(pa));return`<tr><td>${esc(y)}</td><td>${esc([...new Set(ts.map(t=>clab(t.c)))].join(', '))}</td><td class="n"><b>${fx(num(v))}</b></td><td>${grade(v)}</td><td class="n">${fx(num(mean(ts.map(t=>t.st.cavg))))}</td></tr>`}).join('')}</table>`)}
 <h4>Subjects over time</h4>${tw(`<table class="dtab"><tr><th>Subject</th>${ys.map(y=>`<th class="n">${esc(y)}</th>`).join('')}<th class="n">Lifetime</th></tr>${subs.map(u=>{const v=t=>(t.st.per[P.pid]||{sub:{}}).sub[u.id];return`<tr><td>${esc(u.name)}</td>${ys.map(y=>`<td class="n">${fx(num0(mean(sc.filter(t=>sesT(t).year===y).map(v))))}</td>`).join('')}<td class="n"><b>${fx(num0(mean(sc.map(v))))}</b></td></tr>`}).join('')}</table>`)}
 <p class="mu">Session and subject figures are means of the term scores. Position is within the class the pupil was in that term.</p>`}
const num0=v=>v==null?null:num(v);
function anPrintHTML(w){const an=D.an,A=S.an;if(!an||an.nur)return'';const se=D.sessions.find(x=>x.id===A.sid)||{},cl=clab(an.cls);
 const pg=(t,sub,b)=>`<div class="dpage">${letterhead(t,sub)}${b}</div>`;
 if(w==='term'){const box=document.querySelector('.antermprint');return pg('Class performance',cl+' · '+(se.term||'')+' '+(se.year||''),box?box.innerHTML:'')}
 if(w==='session')return pg('Class performance: whole session',cl+' · '+se.year,anSessHTML(se.year));
 if(w==='across')return pg('Class performance across sessions',cl,anAcrossHTML());
 if(w==='life'){const P=D.anP;return pg('Pupil performance over time',(P?P.name+' · '+P.adm:''),anLifeHTML())}
 if(w==='pupilterm'){const box=document.querySelector('.antermprint');return pg('Pupil performance',((D.anP||{}).name||'')+' · '+cl+' · '+(se.term||'')+' '+(se.year||''),box?box.innerHTML:'')}
 return''}
/* ---------- Primary 6 testimonials (admin and proprietress) ---------- */
const NG_STATES=['Abia','Adamawa','Akwa Ibom','Anambra','Bauchi','Bayelsa','Benue','Borno','Cross River','Delta','Ebonyi','Edo','Ekiti','Enugu','Gombe','Imo','Jigawa','Kaduna','Kano','Katsina','Kebbi','Kogi','Kwara','Lagos','Nasarawa','Niger','Ogun','Ondo','Osun','Oyo','Plateau','Rivers','Sokoto','Taraba','Yobe','Zamfara','FCT Abuja'];
const EXAMS=['NCEE','State Common Entrance','First School Leaving Certificate'],EXAM_LONG={'NCEE':'National Common Entrance Examination (NCEE)','State Common Entrance':'State Common Entrance Examination','First School Leaving Certificate':'First School Leaving Certificate Examination'};
const thirdTerms=()=>chron().filter(x=>x.term==='3rd Term');
async function tsLoad(){S.ts=S.ts||{};const tt=thirdTerms();if(!tt.length){D.ts={none:true};return}
 if(!S.ts.sid||!tt.some(x=>x.id===S.ts.sid))S.ts.sid=tt[tt.length-1].id;
 const p6=D.classes.filter(c=>c.level==='Primary 6').map(c=>c.id);
 const ro=p6.length?await q(sb.from('roster').select('pupil_id,class_id,pupils(*)').eq('session_id',S.ts.sid).eq('status','admitted').in('class_id',p6)):[];
 const pupils=ro.filter(r=>r.pupils).map(r=>Object.assign({},r.pupils,{cls:D.classes.find(c=>c.id===r.class_id)})).sort((a,b)=>a.full_name.localeCompare(b.full_name));
 const ids=pupils.map(p=>p.id),tm=ids.length?await q(sb.from('testimonials').select('*').in('pupil_id',ids)):[];
 // first and last term on the portal, for the dates of attendance
 const order=chron().map(x=>x.id),first={};
 for(let i=0;i<ids.length;i+=150)(await q(sb.from('roster').select('pupil_id,session_id').in('pupil_id',ids.slice(i,i+150)).neq('status','removed'))).forEach(x=>{const f=first[x.pupil_id];if(order.indexOf(x.session_id)>=0&&(!f||order.indexOf(x.session_id)<order.indexOf(f)))first[x.pupil_id]=x.session_id});
 D.ts={sid:S.ts.sid,pupils,tm:Object.fromEntries(tm.map(t=>[t.pupil_id,t])),first};if(S.ts.pid&&!ids.includes(S.ts.pid))S.ts.pid=''}
function aTesti(){const T=D.ts;if(!T)return'<div class="card mu">Loading…</div>';
 if(T.none)return'<div class="card"><h2>Testimonials</h2><p>Testimonials are issued to Primary 6 pupils in the 3rd Term. There is no 3rd Term on the portal yet; add it on the Terms tab.</p></div>';
 const se=D.sessions.find(x=>x.id===T.sid)||{},issued=T.pupils.filter(p=>(T.tm[p.id]||{}).ref);
 const head=`<div class="card"><h2>Primary 6 testimonials</h2><p class="mu">Only pupils admitted in Primary 6 in a 3rd Term can be given a testimonial. Fill in each pupil’s details, then issue it: the reference number (CNP/TST/year/number) is given once and never reused. Printing uses the proprietress’s signature from the Signatures tab and the school’s digital stamp.</p>
 <div class="row"><div><label for="tssid">Graduation term</label><select id="tssid" data-ch="tssid">${opts(thirdTerms().map(x=>({v:x.id,t:x.term+' '+x.year})),T.sid)}</select></div>
 <div><button data-act="tsprintall" ${issued.length?'':'disabled'}>Print all issued (${issued.length})</button></div></div>${D.psig?'':'<p class="no">The proprietress’s signature has not been uploaded yet (Signatures tab). Testimonials will print with a blank signature line.</p>'}</div>`;
 if(!T.pupils.length)return head+`<div class="card mu">No pupils are admitted in Primary 6 in ${esc(se.term+' '+se.year)}.</div>`;
 const list=`<div class="card"><h3>Pupils (${T.pupils.length})</h3><div class="scroll"><table><tr><th>Pupil</th><th>Admission no.</th><th>Class</th><th>Details</th><th>Reference</th><th></th></tr>${T.pupils.map(p=>{const t=T.tm[p.id]||{},ok=t.state_origin&&t.lga&&t.conduct;
  return`<tr><td>${esc(p.full_name)}</td><td>${esc(p.admission_no)}</td><td>${esc(clab(p.cls))}</td><td>${ok?'<span class="ok">Filled in</span>':t.pupil_id?'<span class="mu">Started</span>':'<span class="mu">Not started</span>'}</td><td>${t.ref?`<b>${esc(t.ref)}</b>`:'<span class="mu">Not issued</span>'}</td><td><button class="${S.ts.pid===p.id?'p':''}" data-act="tsopen" data-id="${p.id}">${S.ts.pid===p.id?'Open below':'Open'}</button></td></tr>`}).join('')}</table></div></div>`;
 const p=T.pupils.find(x=>x.id===S.ts.pid);if(!p)return head+list;
 const t=T.tm[p.id]||{},ex=t.exams||[],today=new Date().toISOString().slice(0,10);
 const form=`<div class="card" id="tsform"><h3>${esc(p.full_name)} <span class="mu">${esc(p.admission_no)} · ${esc(clab(p.cls))}</span></h3>
 <div class="row"><div><label for="tsst">State of origin</label><select id="tsst"><option value="">Choose…</option>${NG_STATES.map(x=>`<option ${t.state_origin===x?'selected':''}>${esc(x)}</option>`).join('')}</select></div>
 <div><label for="tslga">Local government area</label><input id="tslga" maxlength="80" value="${esc(t.lga||'')}" placeholder="e.g. Chikun"></div></div>
 <label for="tsoff">Offices held <span class="mu">(e.g. Class prefect 2026/2027; President, Press Club). Leave blank if none.</span></label><input id="tsoff" maxlength="400" value="${esc(t.offices||'')}">
 <label for="tscon">Character and conduct <span class="mu">(a brief note, about 2–3 sentences)</span></label><textarea id="tscon" maxlength="900" rows="3">${esc(t.conduct||'')}</textarea>
 <label>Examinations taken</label><div class="tsex">${EXAMS.map((x,i)=>`<label class="tsx"><input type="checkbox" id="tsex${i}" ${ex.includes(x)?'checked':''}><span>${esc(EXAM_LONG[x])}</span></label>`).join('')}</div>
 <label for="tsexo">Other examinations <span class="mu">(optional)</span></label><input id="tsexo" maxlength="200" value="${esc(t.exams_other||'')}">
 <div class="row"><div><label for="tsdate">Date of issue</label><input type="date" id="tsdate" value="${esc(t.issued_on||today)}" max="${today}" ${t.ref?'disabled':''}></div>
 <div><label>Reference</label><div style="padding:8px 0"><b>${t.ref?esc(t.ref):'Given when you issue it'}</b></div></div></div>
 <p><button data-act="tssave" data-id="${p.id}">Save details</button> <button class="p" data-act="tsissue" data-id="${p.id}">${t.ref?'Print testimonial':'Issue and print'}</button></p>
 <p class="mu">Dates of attendance: from ${esc(p.admitted_on?fmtDate(p.admitted_on):(T.first[p.id]?termLab(T.first[p.id]):'–'))} to ${esc(se.term+' '+se.year)}${p.admitted_on?'':' (enter a “Date admitted” on the pupil’s card in Reports & PINs to show the exact date)'}.</p></div>`;
 return head+list+form}
function tsForm(){const st=val('tsst'),lga=(val('tslga')||'').trim(),off=(val('tsoff')||'').trim(),con=(val('tscon')||'').trim(),exo=(val('tsexo')||'').trim();
 return{state_origin:st||null,lga:lga||null,offices:off||null,conduct:con||null,exams:EXAMS.filter((x,i)=>{const e=document.getElementById('tsex'+i);return e&&e.checked}),exams_other:exo||null}}
async function tsSave(pid){const f=tsForm();const r=await sb.from('testimonials').upsert(Object.assign({pupil_id:pid},f),{onConflict:'pupil_id'}).select().single();
 if(r.error){flash(/testimonials/.test(r.error.message)&&/exist|schema/.test(r.error.message)?'Testimonials need database update 15. Run it in Supabase, then try again.':r.error.message,true);return null}
 const row=r.data||Object.assign({pupil_id:pid},D.ts.tm[pid]||{},f);D.ts.tm[pid]=row;return row}
// the school's round stamp, drawn in stamp-pad blue
function stampSVG(dateText){const ink='#1d3f9e',top=C.SCHOOL.toUpperCase(),id='st'+Math.random().toString(36).slice(2,8);
 return`<svg class="stamp" viewBox="0 0 220 220" aria-label="School stamp"><defs><path id="${id}t" d="M44.5,155.9 A80,80 0 1,1 175.5,155.9"/><path id="${id}b" d="M37.9,160.5 A88,88 0 0,0 182.1,160.5"/>
 <filter id="${id}f"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.1 1.3"/><feComposite in="SourceGraphic" operator="in"/></filter></defs>
 <g filter="url(#${id}f)" fill="none" stroke="${ink}" transform="rotate(-8 110 110)"><circle cx="110" cy="110" r="104" stroke-width="5"/><circle cx="110" cy="110" r="97" stroke-width="1.6"/><circle cx="110" cy="110" r="62" stroke-width="1.6"/>
 <g fill="${ink}" stroke="none" font-family="Arial,Helvetica,sans-serif" font-weight="700"><text font-size="${top.length>34?11:top.length>28?12.5:14}" letter-spacing="1"><textPath href="#${id}t" startOffset="50%" text-anchor="middle">${esc(top)}</textPath></text>
 <text font-size="14" letter-spacing="3"><textPath href="#${id}b" startOffset="50%" text-anchor="middle">★ KADUNA ★</textPath></text>
 <text x="110" y="100" font-size="19" text-anchor="middle" letter-spacing="2">OFFICIAL</text><line x1="62" x2="158" y1="108" y2="108" stroke="${ink}" stroke-width="1.2"/>
 <text x="110" y="128" font-size="14" text-anchor="middle">${esc(dateText)}</text></g></g></svg>`}
function testiHTML(p,t,T){const se=D.sessions.find(x=>x.id===T.sid)||{},he=p.gender==='Female'?'she':p.gender==='Male'?'he':'the pupil';
 const iss=t.issued_on||new Date().toISOString().slice(0,10),dt=new Date(iss+'T00:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'}),dShort=new Date(iss+'T00:00:00').toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'}).toUpperCase();
 const from=p.admitted_on?fmtDate(p.admitted_on):(T.first[p.id]?termLab(T.first[p.id]):''),exams=(t.exams||[]).map(x=>EXAM_LONG[x]||x).concat(t.exams_other?[t.exams_other]:[]);
 const safe=u=>/^data:image\/(jpeg|png);base64,[A-Za-z0-9+\/=]+$/.test(u||'')?u:'',sig=safe(D.psig);
 const row=(l,v)=>`<tr><th>${l}</th><td>${v||'<span class="blank"></span>'}</td></tr>`;
 return`<div class="dpage testi"><img class="wm" src="logo.png" alt="">
 <div class="lh"><img src="logo.png" alt=""><div><h1>${esc(C.SCHOOL)}</h1><div class="ad">${esc(C.ADDRESS)} · ${esc(C.PHONE)} · ${esc(C.EMAIL)}</div></div></div>
 <div class="tref"><span>Ref: <b>${esc(t.ref||'')}</b></span><span>Date of issue: <b>${esc(dt)}</b></span></div>
 <h2 class="ttitle">Testimonial</h2>
 <p>This is to certify that <b>${esc(p.full_name)}</b> was a pupil of ${esc(C.SCHOOL)} and completed ${esc(he==='the pupil'?'the':his(p))} primary education in this school.</p>
 <h4>Pupil details</h4><table class="ttab">${row('Full name',esc(p.full_name))}${row('Admission number',esc(p.admission_no))}${row('State of origin',esc(t.state_origin||''))}${row('Local government area',esc(t.lga||''))}</table>
 <h4>Academic record</h4><table class="ttab">${row('Dates of attendance',from?`${esc(from)} to ${esc(se.term+' '+se.year)}`:esc(se.term+' '+se.year))}${row('Class completed',esc(clab(p.cls)))}${row('Examinations taken',exams.length?esc(exams.join('; ')):'')}</table>
 <h4>Involvement and conduct</h4><table class="ttab">${row('Offices held',esc(t.offices||'None'))}${row('Character and conduct',esc(t.conduct||''))}</table>
 <p class="tclose">We wish ${esc(he==='the pupil'?'the pupil':him(p))} every success in ${esc(he==='the pupil'?'the':his(p))} future studies.</p>
 <div class="tsign"><div class="sigc">${sig?`<img src="${sig}" alt="Signature">`:'<div class="sigsp"></div>'}<div class="sigl">Proprietress</div><div class="mu">${esc(C.SCHOOL)}</div></div><div class="stampc">${stampSVG(dShort)}</div></div>
 <p class="tfoot">This testimonial is valid only with the school’s stamp and the proprietress’s signature. Reference ${esc(t.ref||'')}.</p></div>`}
const his=p=>p.gender==='Female'?'her':'his',him=p=>p.gender==='Female'?'her':'him';
function aAnalytics(){const A=S.an,an=D.an,ch=chron(),ST={},st=id=>ST[id]=ST[id]||anStats(id);
 const head=`<div class="card"><h2>Analytics</h2><div class="row"><div><label for="anc">Class</label><select id="anc" data-ch="an" data-k="cls">${opts(D.classes.map(x=>({v:x.id,t:clab(x)})),A.cls)}</select></div>
 <div><label for="ans">Term to analyse</label><select id="ans" data-ch="an" data-k="sid">${opts(ch.map(s=>({v:s.id,t:s.term+' '+s.year})),A.sid)}</select></div>
 <div><label for="anp">Compare with</label><select id="anp" data-ch="an" data-k="cmp">${opts([{v:'',t:'Previous term (automatic)'}].concat(ch.filter(s=>s.id!==A.sid).map(s=>({v:s.id,t:s.term+' '+s.year}))),A.cmp)}</select></div></div>
 <p><button class="${A.mode==='class'?'p':''}" data-act="anmode" data-m="class">Class performance</button> <button class="${A.mode==='pupil'?'p':''}" data-act="anmode" data-m="pupil">Individual pupil</button></p></div>`;
 if(!an||an.cls.id!==A.cls)return head+'<div class="card mu">Loading…</div>';
 if(an.nur)return head+'<div class="card">Analytics uses scores, so it covers the Primary classes. Nursery classes use progress reports without scores.</div>';
 const cur=st(A.sid);if(!cur.n)return head+'<div class="card mu">No scores have been entered for this class in the selected term.</div>'+(A.mode==='class'&&D.anH?`<div class="card">${anAcrossHTML()}</div>`:'');
 let pid=A.cmp;if(!pid){const i=ch.findIndex(s=>s.id===A.sid);for(let k=i-1;k>=0;k--)if(st(ch[k].id).n){pid=ch[k].id;break}}
 const prev=pid?st(pid):null,ps=pid&&D.sessions.find(s=>s.id===pid),pl=ps?ps.term+' '+ps.year:'previous term',terms=ch.filter(s=>st(s.id).n),name=id=>(an.pupils.find(p=>p.id===id)||{}).full_name||'';
 const tile=(l,v,sub)=>`<div class="tile"><div class="mu">${l}</div><div class="big">${v}</div><div class="mu">${sub||''}</div></div>`;
 const note='<p class="mu">Past terms use the pupils who are in this class now. If pupils were moved between classes, earlier figures reflect today’s class list.</p>';
 if(A.mode==='class'){
  const ids=Object.keys(cur.avg).sort((a,b)=>cur.avg[b]-cur.avg[a]),hi=ids[0],lo=ids[ids.length-1],pass=cur.vals.filter(v=>v>=40).length,dist={};ids.forEach(k=>{const g=grade(cur.avg[k]);dist[g]=(dist[g]||0)+1});
  const se=D.sessions.find(x=>x.id===A.sid)||{};
  const pb=`<div class="card noprint"><b>Print or save as PDF:</b> <button data-act="anprint" data-w="term">This term</button> <button data-act="anprint" data-w="session">Whole session ${esc(se.year||'')}</button> <button data-act="anprint" data-w="across">All sessions</button></div>`;
  return head+pb+`<div class="antermprint"><div class="stats">${tile('Pupils scored',cur.n)}${tile('Class average',fx(num(cur.cavg)),prev?dlt(cur.cavg,prev.cavg)+' vs '+esc(pl):'')}${tile('Highest average',fx(num(cur.avg[hi])),esc(name(hi)))}${tile('Lowest average',fx(num(cur.avg[lo])),esc(name(lo)))}${tile('Pass rate (average 40+)',Math.round(100*pass/cur.n)+'%',pass+' of '+cur.n+' pupils')}</div>
  <div class="card"><h3>Class average over time</h3>${lineSvg(terms.map(slab),[{name:'Class average',color:'var(--g1)',vals:terms.map(s=>st(s.id).cavg)}])}</div>
  <div class="card"><h3>Subjects: ${esc(pl)} and now</h3><div class="scroll"><table><tr><th>Subject</th><th>${esc(pl)}</th><th>Now</th><th>Change</th></tr>${an.subjects.filter(u=>cur.subAvg[u.id]!=null).map(u=>`<tr><td>${esc(u.name)}</td><td>${prev?fx(prev.subAvg[u.id]==null?null:num(prev.subAvg[u.id])):'–'}</td><td><b>${fx(num(cur.subAvg[u.id]))}</b></td><td>${prev?dlt(cur.subAvg[u.id],prev.subAvg[u.id]):'–'}</td></tr>`).join('')}</table></div></div>
  <div class="card"><h3>Pupils ranked</h3><div class="scroll"><table><tr><th>Pos.</th><th>Pupil</th><th>Average</th><th>Grade</th><th>${esc(pl)}</th><th>Change</th><th>vs class</th></tr>${ids.map(k=>`<tr><td>${ord(cur.rank(k))}</td><td>${esc(name(k))}</td><td><b>${fx(num(cur.avg[k]))}</b></td><td>${grade(cur.avg[k])}</td><td>${prev&&prev.avg[k]!=null?fx(num(prev.avg[k])):'–'}</td><td>${prev?dlt(cur.avg[k],prev.avg[k]):'–'}</td><td>${dlt(cur.avg[k],cur.cavg)}</td></tr>`).join('')}</table></div></div>
  <div class="card"><h3>Grade spread</h3><p>${['A','B+','B','C','D','E'].map(g=>`<span class="chip">${g}: <b>${dist[g]||0}</b></span>`).join(' ')}</p>${note}</div></div>
  <div class="card">${anSessHTML(se.year)}</div><div class="card">${anAcrossHTML()}</div>`}
 const p=cur.per[A.pid],pav=cur.avg[A.pid];
 const sel=`<div class="card"><label for="anpu">Pupil</label><select id="anpu" data-ch="an" data-k="pid">${opts(an.pupils.map(x=>({v:x.id,t:x.full_name})),A.pid)}</select></div>`;
 if(!p)return head+sel+'<div class="card mu">This pupil has no scores in the selected term.</div>'+`<div class="card">${anLifeHTML()}</div>`;
 const subs=an.subjects.filter(u=>p.sub[u.id]!=null),best=subs.slice().sort((a,b)=>p.sub[b.id]-p.sub[a.id]),pp=prev&&prev.per[A.pid];
 const pbp=`<div class="card noprint"><b>Print or save as PDF:</b> <button data-act="anprint" data-w="pupilterm">This term</button> <button data-act="anprint" data-w="life">Whole time in the school</button></div>`;
 return head+sel+pbp+`<div class="antermprint"><div class="stats">${tile('Pupil average',fx(num(pav)),'Grade '+grade(pav))}${tile('Class average',fx(num(cur.cavg)),dlt(pav,cur.cavg)+' pupil vs class')}${tile('Position',ord(cur.rank(A.pid))+' of '+cur.n)}${tile('Change vs '+esc(pl),prev&&prev.avg[A.pid]!=null?dlt(pav,prev.avg[A.pid]):'–',prev&&prev.avg[A.pid]!=null?'was '+fx(num(prev.avg[A.pid])):'no earlier scores')}</div>
 <div class="card"><h3>Pupil and class average over time</h3>${lineSvg(terms.map(slab),[{name:name(A.pid),color:'var(--g1)',vals:terms.map(s=>st(s.id).avg[A.pid]==null?null:st(s.id).avg[A.pid])},{name:'Class average',color:'var(--gold)',vals:terms.map(s=>st(s.id).cavg)}])}</div>
 <div class="card"><h3>Subjects: ${esc(pl)}, now and against the class</h3><div class="scroll"><table><tr><th>Subject</th><th>${esc(pl)}</th><th>Now</th><th>Change</th><th>Class average</th><th>vs class</th></tr>${subs.map(u=>`<tr><td>${esc(u.name)}</td><td>${pp&&pp.sub[u.id]!=null?fx(num(pp.sub[u.id])):'–'}</td><td><b>${fx(num(p.sub[u.id]))}</b></td><td>${pp?dlt(p.sub[u.id],pp.sub[u.id]):'–'}</td><td>${fx(num(cur.subAvg[u.id]))}</td><td>${dlt(p.sub[u.id],cur.subAvg[u.id])}</td></tr>`).join('')}</table></div>
 <h3 style="margin-top:14px">Pupil against class, this term</h3><p class="mu"><span class="key a"></span> pupil &nbsp; <span class="key b"></span> class average</p><div class="bars">${barsHTML(subs.map(u=>({l:u.name,a:p.sub[u.id],b:cur.subAvg[u.id]})))}</div>
 <p>${best.length?`Strongest subject: <b>${esc(best[0].name)}</b> (${fx(num(p.sub[best[0].id]))}). Needs most attention: <b>${esc(best[best.length-1].name)}</b> (${fx(num(p.sub[best[best.length-1].id]))}).`:''}</p>${note}</div></div><div class="card">${anLifeHTML()}</div>`;
}

const XLSX_MAIN='https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js',XLSX_FALLBACK='https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js',XLSX_FALLBACK_SRI='sha384-vtjasyidUo0kW94K5MXDXntzOJpQgBKXmE7e2Ga4LG0skTTLeBi97eFAXsqewJjw';
const xlsxSafe=()=>{const v=String(window.XLSX&&XLSX.version||'').split('.').map(Number);return v[0]>0||v[1]>20||(v[1]===20&&v[2]>=2)};
function loadScript(src,sri){return new Promise((res,rej)=>{const s=document.createElement('script');s.src=src;if(sri){s.integrity=sri;s.crossOrigin='anonymous'}s.onload=res;s.onerror=()=>rej(new Error('load failed'));document.head.appendChild(s)})}
async function loadXLSX(){if(window.XLSX)return;try{await loadScript(XLSX_MAIN)}catch(e){try{await loadScript(XLSX_FALLBACK,XLSX_FALLBACK_SRI)}catch(e2){throw new Error('Could not load the Excel library. Check your internet connection and try again.')}}}
const S_=v=>String(v==null?'':v).trim(),N_=v=>S_(v)===''?null:Number(S_(v)),TERMS=['1st Term','2nd Term','3rd Term'];
const xdate=v=>{if(v===''||v==null)return null;if(typeof v==='number')return new Date(Math.round((v-25569)*864e5)).toISOString().slice(0,10);return pd(S_(v))};
const dd=(rows,k)=>[...new Map(rows.map(r=>[k(r),r])).values()];
async function exportAll(){await loadXLSX();flash('Preparing the Excel file…');
 const [classes,profiles,subjects,sessions,pupils,en,rm,pr,bank,ro]=await Promise.all([q(sb.from('classes').select('*')),q(sb.from('profiles').select('id,full_name')),q(sb.from('subjects').select('*').order('sort')),q(sb.from('sessions').select('*')),fetchAll(()=>sb.from('pupils').select('*').order('admission_no')),fetchAll(()=>sb.from('pupil_subjects').select('*').order('pupil_id').order('subject_id').order('session_id')),fetchAll(()=>sb.from('remarks').select('*').order('pupil_id').order('session_id')),fetchAll(()=>sb.from('progress_remarks').select('*').order('pupil_id').order('subject_id').order('session_id')),q(sb.from('remark_bank').select('*').order('sort')),fetchAll(()=>sb.from('roster').select('*').order('pupil_id').order('session_id'))]);
 const sc=await fetchAll(()=>sb.from('scores').select('*').order('pupil_id').order('subject_id').order('session_id'));
 const by=a=>Object.fromEntries(a.map(x=>[x.id,x])),C=by(classes),P=by(pupils),U=by(subjects),Se=by(sessions),T_=by(profiles);
 const RC={};ro.forEach(r=>RC[r.pupil_id+'|'+r.session_id]=C[r.class_id]);
 const wb=XLSX.utils.book_new(),add=(n,rows,hdr)=>XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(rows,{header:hdr}),n);
 add('ReadMe',[{Note:'Comence Results Portal export. Do not rename the sheets or the column headings if you plan to import this file again.'},{Note:'Import adds or updates the rows in the file. Nothing is deleted. Signatures, PINs and passwords are never exported.'},{Note:'Dates use yyyy-mm-dd. Scores allow up to 3 decimal places. The Total and Grade columns are for reading only and are ignored on import.'},{Note:'Exported on '+new Date().toLocaleString('en-GB')}]);
 add('Pupils',pupils.map(p=>({AdmissionNo:p.admission_no,FullName:p.full_name,Gender:p.gender||'',DateOfBirth:p.dob||'',ParentEmail:p.parent_email||'',InUse:p.active?'Yes':'No'})),['AdmissionNo','FullName','Gender','DateOfBirth','ParentEmail','InUse']);
 add('Roster',ro.map(r=>({AdmissionNo:P[r.pupil_id].admission_no,Name:P[r.pupil_id].full_name,Year:Se[r.session_id].year,Term:Se[r.session_id].term,Level:C[r.class_id].level,Arm:C[r.class_id].arm,Status:r.status,Source:r.source})),['AdmissionNo','Name','Year','Term','Level','Arm','Status','Source']);
 add('Scores',sc.map(x=>({AdmissionNo:P[x.pupil_id].admission_no,Name:P[x.pupil_id].full_name,Class:RC[x.pupil_id+'|'+x.session_id]?clab(RC[x.pupil_id+'|'+x.session_id]):'',Year:Se[x.session_id].year,Term:Se[x.session_id].term,Subject:U[x.subject_id].name,CA:x.ca,Exam:x.exam,Total:x.total,Grade:x.total==null?'':grade(x.total)})),['AdmissionNo','Name','Class','Year','Term','Subject','CA','Exam','Total','Grade']);
 add('Enrolment',en.map(x=>({AdmissionNo:P[x.pupil_id].admission_no,Year:Se[x.session_id].year,Term:Se[x.session_id].term,Subject:U[x.subject_id].name})),['AdmissionNo','Year','Term','Subject']);
 add('ProgressRemarks',pr.map(x=>({AdmissionNo:P[x.pupil_id].admission_no,Name:P[x.pupil_id].full_name,Year:Se[x.session_id].year,Term:Se[x.session_id].term,Subject:U[x.subject_id].name,Remark:x.remark})),['AdmissionNo','Name','Year','Term','Subject','Remark']);
 add('Remarks',rm.map(x=>{const b=x.behaviour||{};return{AdmissionNo:P[x.pupil_id].admission_no,Name:P[x.pupil_id].full_name,Year:Se[x.session_id].year,Term:Se[x.session_id].term,ClassTeacherRemark:x.teacher_remark||'',ProprietressRemark:x.head_remark||'',FeesOutstanding:x.fees_outstanding==null?'':x.fees_outstanding,DaysPresent:x.days_present==null?'':x.days_present,DaysOpen:x.days_open==null?'':x.days_open,Weight:x.weight||'',Height:x.height||'',Appearance:x.appearance||'',Neatness:b.Neatness||'',Punctuality:b.Punctuality||'',Attentiveness:b.Attentiveness||'',Politeness:b.Politeness||''}}),['AdmissionNo','Name','Year','Term','ClassTeacherRemark','ProprietressRemark','FeesOutstanding','DaysPresent','DaysOpen','Weight','Height','Appearance','Neatness','Punctuality','Attentiveness','Politeness']);
 add('Subjects',subjects.map(u=>({Section:u.section,Subject:u.name,Order:u.sort,InUse:u.active?'Yes':'No'})),['Section','Subject','Order','InUse']);
 add('Sessions',sessions.map(s=>({Year:s.year,Term:s.term,TermEnds:s.end_date||'',NextTermBegins:s.resume_date||''})),['Year','Term','TermEnds','NextTermBegins']);
 add('RemarkBank',bank.map(b=>({Kind:b.kind,GradeBand:b.band||'',Text:b.text,Order:b.sort,InUse:b.active?'Yes':'No'})),['Kind','GradeBand','Text','Order','InUse']);
 add('Classes',classes.map(c=>({Level:c.level,Arm:c.arm,ClassTeacher:c.teacher_id&&T_[c.teacher_id]?T_[c.teacher_id].full_name:''})),['Level','Arm','ClassTeacher']);
 XLSX.writeFile(wb,'Comence_Data_'+new Date().toISOString().slice(0,10)+'.xlsx');logEvent('EXCEL_EXPORT',{count:pupils.length});flash('Excel file downloaded: '+pupils.length+' pupils, '+sc.length+' scores.');
}
async function makeTemplate(){await loadXLSX();const wb=XLSX.utils.book_new(),add=(n,h,r)=>XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([h,r]),n);
 add('Pupils',['AdmissionNo','FullName','Gender','DateOfBirth','ParentEmail','InUse'],['CNP/25/0001','Aisha Bello','Female','2018-03-14','parent@example.com','Yes']);
 add('Roster',['AdmissionNo','Year','Term','Level','Arm','Status'],['CNP/25/0001','2025/2026','3rd Term','Primary 3','Orange','admitted']);
 add('Scores',['AdmissionNo','Year','Term','Subject','CA','Exam'],['CNP/25/0001','2025/2026','3rd Term','Mathematics',35.125,52.5]);
 add('Enrolment',['AdmissionNo','Year','Term','Subject'],['CNP/25/0001','2025/2026','3rd Term','Mathematics']);
 add('ProgressRemarks',['AdmissionNo','Year','Term','Subject','Remark'],['CNP/25/0002','2025/2026','3rd Term','Number Work','Counts to twenty with confidence.']);
 add('Remarks',['AdmissionNo','Year','Term','ClassTeacherRemark','ProprietressRemark','FeesOutstanding','DaysPresent','DaysOpen','Weight','Height','Appearance','Neatness','Punctuality','Attentiveness','Politeness'],['CNP/25/0001','2025/2026','3rd Term','A good result.','Well done.',0,60,62,'','','','Good','Good','Excellent','Good']);
 add('Sessions',['Year','Term','TermEnds','NextTermBegins'],['2025/2026','3rd Term','2026-07-24','2026-09-14']);
 XLSX.writeFile(wb,'Comence_Import_Template.xlsx')}
async function parseImport(file){if(!/\.xlsx$/i.test(file.name||'')||file.size>10e6)throw new Error('Choose an Excel (.xlsx) file smaller than 10 MB.');await loadXLSX();
 if(!xlsxSafe())throw new Error('Import is switched off because the up-to-date spreadsheet reader could not be loaded (the older copy has known weaknesses with untrusted files). Check your internet connection and reload the page. Export still works.');
 const wb=XLSX.read(await file.arrayBuffer(),{type:'array'}),sh=n=>{const r=wb.Sheets[n]?XLSX.utils.sheet_to_json(wb.Sheets[n],{defval:''}):[];if(r.length>50000)throw new Error('The sheet '+n+' has more than 50,000 rows. Split the file and import it in parts.');return r};
 const [cls,pups,subs,ros,ses]=await Promise.all([q(sb.from('classes').select('*')),fetchAll(()=>sb.from('pupils').select('*').order('admission_no')),q(sb.from('subjects').select('*')),fetchAll(()=>sb.from('roster').select('pupil_id,session_id,class_id').order('pupil_id').order('session_id')),q(sb.from('sessions').select('*'))]);
 const cMap={},cById={};cls.forEach(c=>{cMap[clab(c).toLowerCase()]=c;cById[c.id]=c});
 const P={},adm={},seK={},RC={};pups.forEach(p=>{P[p.admission_no]={};adm[p.id]=p.admission_no});ses.forEach(s=>seK[s.id]=s.year+'|'+s.term);ros.forEach(r=>{if(adm[r.pupil_id]&&seK[r.session_id])RC[adm[r.pupil_id]+'|'+seK[r.session_id]]=cById[r.class_id]});
 const SU={};subs.forEach(u=>SU[u.section+'|'+u.name.toLowerCase()]=1);
 const E=[],keys={},o={sessions:[],subjects:[],pupils:[],roster:[],enrol:[],scores:[],prog:[],remarks:[],bank:[],gen:{}},err=(s,i,m)=>{E.push(s+', row '+(i+2)+': '+m);return null};
 const sKey=(s,r,i)=>{const y=S_(r.Year),t=S_(r.Term);if(!/^\d{4}\/\d{4}$/.test(y))return err(s,i,'Year must look like 2026/2027');if(!TERMS.includes(t))return err(s,i,'Term must be 1st Term, 2nd Term or 3rd Term');keys[y+'|'+t]={year:y,term:t};return y+'|'+t};
 sh('Subjects').forEach((r,i)=>{const sec=S_(r.Section),nm=S_(r.Subject);if(!['Nursery','Primary'].includes(sec)||!nm)return err('Subjects',i,'needs Section (Nursery or Primary) and Subject');o.subjects.push({section:sec,name:nm,sort:N_(r.Order)||0,active:S_(r.InUse).toLowerCase()!=='no'});SU[sec+'|'+nm.toLowerCase()]=1});
 sh('Sessions').forEach((r,i)=>{const k=sKey('Sessions',r,i);if(k)o.sessions.push({year:S_(r.Year),term:S_(r.Term),end_date:xdate(r.TermEnds),resume_date:xdate(r.NextTermBegins)})});
 sh('Pupils').forEach((r,i)=>{const a=S_(r.AdmissionNo),nm=S_(r.FullName);if(!a||!nm)return err('Pupils',i,'needs AdmissionNo and FullName');
  const dob=xdate(r.DateOfBirth);if(S_(r.DateOfBirth)!==''&&!dob)return err('Pupils',i,'date of birth not understood (use yyyy-mm-dd)');
  const gw=S_(r.Gender).toLowerCase(),g=GEN[gw];if(gw&&!g)return err('Pupils',i,'Gender must be Male or Female (or M / F)');if(g)(o.gen[g]=o.gen[g]||[]).push(a);
  o.pupils.push({admission_no:a,full_name:nm,dob,parent_email:S_(r.ParentEmail)||null,active:S_(r.InUse).toLowerCase()!=='no'});P[a]=P[a]||{}});
 sh('Roster').forEach((r,i)=>{const a=S_(r.AdmissionNo),c=cMap[clab({level:S_(r.Level),arm:S_(r.Arm)}).toLowerCase()],k=sKey('Roster',r,i),st=S_(r.Status).toLowerCase()||'admitted';
  if(!P[a])return err('Roster',i,'pupil '+a+' not found (add it on the Pupils sheet first)');if(!c)return err('Roster',i,'class not found: '+S_(r.Level)+' '+S_(r.Arm));if(!k)return;
  if(!['admitted','pending','removed'].includes(st))return err('Roster',i,'Status must be admitted, pending or removed');
  o.roster.push({a,k,class_id:c.id,status:st});RC[a+'|'+k]=c});
 const ref=(s,r,i,sub)=>{const a=S_(r.AdmissionNo);if(!P[a])return err(s,i,'pupil '+a+' not found (add it on the Pupils sheet first)');const k=sKey(s,r,i);if(!k)return null;const nm=S_(r.Subject);let sec;
  if(RC[a+'|'+k])sec=sectionOf(RC[a+'|'+k].level);
  else if(sub){const m=['Nursery','Primary'].filter(x=>SU[x+'|'+nm.toLowerCase()]);if(m.length!==1)return err(s,i,'cannot tell the class for '+a+' in '+k.replace('|',' ')+' (add a Roster row)');sec=m[0]}
  if(sub&&!SU[sec+'|'+nm.toLowerCase()])return err(s,i,'subject not found for '+sec+': '+nm);return{a,k,sec,nm}};
 const okv=(v,max)=>v===null||(Number.isFinite(v)&&v>=0&&v<=max&&Math.abs(v*1000-Math.round(v*1000))<1e-6);
 sh('Enrolment').forEach((r,i)=>{const x=ref('Enrolment',r,i,true);if(x)o.enrol.push(x)});
 sh('Scores').forEach((r,i)=>{const x=ref('Scores',r,i,true);if(!x)return;const ca=N_(r.CA),ex=N_(r.Exam);if(!okv(ca,40)||!okv(ex,60))return err('Scores',i,'CA must be 0 to 40 and Exam 0 to 60, up to 3 decimal places');o.scores.push({...x,ca,exam:ex})});
 sh('ProgressRemarks').forEach((r,i)=>{const x=ref('ProgressRemarks',r,i,true);if(x)o.prog.push({...x,remark:S_(r.Remark)})});
 sh('Remarks').forEach((r,i)=>{const x=ref('Remarks',r,i,false);if(!x)return;const f=N_(r.FeesOutstanding),dp=N_(r.DaysPresent),dopen=N_(r.DaysOpen);
  if((f!==null&&!(f>=0))||(dp!==null&&!(dp>=0))||(dopen!==null&&!(dopen>=0)))return err('Remarks',i,'fees and days must be numbers 0 or more');
  const b={};BEH.forEach(k=>{if(S_(r[k]))b[k]=S_(r[k])});
  o.remarks.push({...x,teacher_remark:S_(r.ClassTeacherRemark)||null,head_remark:S_(r.ProprietressRemark)||null,fees_outstanding:f,days_present:dp,days_open:dopen,weight:S_(r.Weight)||null,height:S_(r.Height)||null,appearance:S_(r.Appearance)||null,behaviour:Object.keys(b).length?b:null})});
 sh('RemarkBank').forEach((r,i)=>{const k=S_(r.Kind),t=S_(r.Text),b=S_(r.GradeBand);if(!['teacher','proprietress'].includes(k)||!t||(b&&!['A','B+','B','C','D','E'].includes(b)))return err('RemarkBank',i,'needs Kind (teacher or proprietress), Text and a valid GradeBand (or blank)');o.bank.push({kind:k,band:b||null,text:t,sort:N_(r.Order)||0,active:S_(r.InUse).toLowerCase()!=='no'})});
 return{out:o,keys,errors:E,sheets:wb.SheetNames};
}
async function runImport(){const o=S.im.out;S.im=null;flash('Importing… please keep this page open.');
 const up=async(t,rows,opt)=>{for(let i=0;i<rows.length;i+=400)await q(sb.from(t).upsert(rows.slice(i,i+400),opt))};
 const sm={};Object.values(S.imKeys).forEach(k=>sm[k.year+'|'+k.term]={year:k.year,term:k.term});o.sessions.forEach(s=>sm[s.year+'|'+s.term]=s);
 const withDates=Object.values(sm).filter(s=>'end_date' in s),plain=Object.values(sm).filter(s=>!('end_date' in s));
 if(plain.length)await q(sb.from('sessions').upsert(plain,{onConflict:'year,term',ignoreDuplicates:true}));
 if(withDates.length)await q(sb.from('sessions').upsert(withDates,{onConflict:'year,term'}));
 if(o.subjects.length)await up('subjects',dd(o.subjects,r=>r.section+'|'+r.name),{onConflict:'section,name'});
 if(o.pupils.length)await up('pupils',dd(o.pupils,r=>r.admission_no),{onConflict:'admission_no'});
 for(const [g,list] of Object.entries(o.gen||{}))for(let i=0;i<list.length;i+=100)await q(sb.from('pupils').update({gender:g}).in('admission_no',list.slice(i,i+100)));   // blank Gender cells leave the recorded gender alone
 const [sess,subj,pup]=await Promise.all([q(sb.from('sessions').select('*')),q(sb.from('subjects').select('*')),fetchAll(()=>sb.from('pupils').select('id,admission_no').order('admission_no'))]);
 const SE={},SJ={},PU={};sess.forEach(s=>SE[s.year+'|'+s.term]=s.id);subj.forEach(u=>SJ[u.section+'|'+u.name.toLowerCase()]=u.id);pup.forEach(p=>PU[p.admission_no]=p.id);
 const R=x=>({pupil_id:PU[x.a],session_id:SE[x.k]}),RS=x=>({...R(x),subject_id:SJ[x.sec+'|'+x.nm.toLowerCase()]});
 const kk=r=>r.pupil_id+'|'+r.session_id+'|'+(r.subject_id||'');
 const en=dd(o.enrol.map(RS),kk),scs=dd(o.scores.map(x=>({...RS(x),ca:x.ca,exam:x.exam,updated_by:ME.id})),kk),prs=dd(o.prog.map(x=>({...RS(x),remark:x.remark,updated_by:ME.id})),kk);
 const rms=dd(o.remarks.map(x=>({...R(x),teacher_remark:x.teacher_remark,head_remark:x.head_remark,fees_outstanding:x.fees_outstanding,days_present:x.days_present,days_open:x.days_open,weight:x.weight,height:x.height,appearance:x.appearance,behaviour:x.behaviour})),kk);
 const ros=dd(o.roster.map(x=>({pupil_id:PU[x.a],session_id:SE[x.k],class_id:x.class_id,status:x.status,source:'import'})),r=>r.pupil_id+'|'+r.session_id);
 if(ros.length)await up('roster',ros,{onConflict:'pupil_id,session_id'});
 if(en.length)await up('pupil_subjects',en,{onConflict:'pupil_id,subject_id,session_id',ignoreDuplicates:true});
 if(scs.length)await up('scores',scs,{onConflict:'pupil_id,subject_id,session_id'});
 if(prs.length)await up('progress_remarks',prs,{onConflict:'pupil_id,subject_id,session_id'});
 if(rms.length)await up('remarks',rms,{onConflict:'pupil_id,session_id'});
 let nb=0;if(o.bank.length){const ex=await q(sb.from('remark_bank').select('kind,text')),have=new Set(ex.map(b=>b.kind+'|'+b.text.toLowerCase())),add=o.bank.filter(b=>!have.has(b.kind+'|'+b.text.toLowerCase()));if(add.length)await q(sb.from('remark_bank').insert(add));nb=add.length}
 await aInit();D.an=null;S.imKeys=null;
 logEvent('EXCEL_IMPORT',{count:o.pupils.length});flash(`Import finished: ${o.pupils.length} pupils, ${ros.length} roster places, ${scs.length} scores, ${en.length} subject ticks, ${prs.length} progress remarks, ${rms.length} report remarks, ${nb} new preset remarks.`);
}
function aData(){const im=S.im;
 return`<div class="card"><h2>Export to Excel</h2><p>Downloads one Excel file with pupils (including date of birth), classes, subjects, terms, scores, subject ticks, Nursery progress remarks, report remarks and the preset remarks. Signatures, PINs and passwords are never included. Do this at the end of every term as a backup.</p>
 <p><button class="p" data-act="export">Export all data to Excel</button> <button data-act="template">Download a blank import template</button></p></div>
 <div class="card"><h2>Import from Excel</h2><p>Use a file exported from this portal (or the blank template) to bring back or add earlier data, for example last year’s scores. Rows in the file are added or updated; <b>nothing is deleted</b>. Sheets you do not need can be left out. Each pupil must be on the Pupils sheet or already in the portal. Classes must already exist. Missing terms are created automatically.</p>
 <label for="xl">Choose an Excel file (.xlsx)</label><input id="xl" type="file" accept=".xlsx,.xls" data-ch="xlfile">
 ${im?`<h3 style="margin-top:14px">Check before importing</h3><p>Sheets found: ${im.sheets.map(esc).join(', ')}</p><table><tr><th>Rows ready to import</th><th></th></tr>${[['Pupils',im.out.pupils.length],['Roster places',im.out.roster.length],['Scores',im.out.scores.length],['Subject ticks',im.out.enrol.length],['Progress remarks',im.out.prog.length],['Report remarks',im.out.remarks.length],['Subjects',im.out.subjects.length],['Terms',im.out.sessions.length],['Preset remarks',im.out.bank.length]].map(x=>`<tr><td>${x[0]}</td><td>${x[1]}</td></tr>`).join('')}</table>
 ${im.errors.length?`<p class="no">${im.errors.length} row(s) have problems and will be skipped:</p><ul>${im.errors.slice(0,25).map(e=>'<li>'+esc(e)+'</li>').join('')}</ul>${im.errors.length>25?'<p class="mu">…and more. Fix the file and choose it again if you want them included.</p>':''}`:'<p class="ok">No problems found.</p>'}
 <p><button class="p" data-act="runimport">Import these rows</button> <span class="mu">Tip: export first, so you have a backup.</span></p>`:''}</div>`}

const nextLevel=l=>LEVELS[LEVELS.indexOf(l)+1];
function rsMode(){const R=S.rs||{},a=D.sessions.find(x=>x.id===R.from),b=D.sessions.find(x=>x.id===R.to);if(!a||!b)return'';return a.year!==b.year&&b.term==='1st Term'?'promote':'carry'}
async function carryForward(fromSid,toSid){const [f,t]=await Promise.all([fetchAll(()=>sb.from('roster').select('pupil_id,class_id,status').eq('session_id',fromSid).order('pupil_id')),fetchAll(()=>sb.from('roster').select('pupil_id').eq('session_id',toSid).order('pupil_id'))]);
 const have=new Set(t.map(x=>x.pupil_id)),rows=f.filter(x=>x.status==='admitted'&&!have.has(x.pupil_id)).map(x=>({pupil_id:x.pupil_id,session_id:toSid,class_id:x.class_id,status:'admitted',source:'carried',created_by:ME.id}));
 for(let i=0;i<rows.length;i+=400)await q(sb.from('roster').upsert(rows.slice(i,i+400),{onConflict:'pupil_id,session_id'}));return rows.length}
function moveOpts(c){const o=[{v:'',t:'– not decided –'}],nx=nextLevel(c.level);if(nx)o.push({v:'promote',t:'Promote to '+nx});o.push({v:'repeat',t:'Repeat '+c.level});if(c.level==='Primary 6')o.push({v:'graduate',t:'Graduate'});o.push({v:'left',t:'Left the school'});return o}
const decLevel=(c,d)=>d==='promote'?nextLevel(c.level):d==='repeat'?c.level:null;
async function rsInit(){const ch=chron();S.rs=S.rs||{};const R=S.rs;R.to=R.to||(ch[ch.length-1]||{}).id;if(R.from===undefined||R.from===R.to){const i=ch.findIndex(s=>s.id===R.to);R.from=i>0?ch[i-1].id:''}await rsLoad()}
async function rsPerf(){const R=S.rs,src=D.sessions.find(x=>x.id===R.from);D.rs.perf={};D.rs.notes={};if(!src)return;
 const yr=D.sessions.filter(s=>s.year===src.year).map(s=>s.id),ids=new Set(D.rs.from.filter(x=>x.status==='admitted').map(x=>x.pupil_id));if(!ids.size)return;
 const [sc,rm]=await Promise.all([fetchAll(()=>sb.from('scores').select('pupil_id,session_id,total').in('session_id',yr).order('pupil_id').order('subject_id').order('session_id')),fetchAll(()=>sb.from('remarks').select('pupil_id,head_remark').eq('session_id',R.from).order('pupil_id'))]);
 const acc={};sc.forEach(x=>{if(x.total==null||!ids.has(x.pupil_id))return;const k=x.pupil_id+'|'+x.session_id,o=acc[k]=acc[k]||{s:0,n:0};o.s+=+x.total;o.n++});
 ids.forEach(pid=>{const t=yr.map(sid=>acc[pid+'|'+sid]).filter(Boolean).map(o=>o.s/o.n),last=acc[pid+'|'+R.from];D.rs.perf[pid]={sess:t.length?t.reduce((a,b)=>a+b,0)/t.length:null,last:last?last.s/last.n:null}});
 rm.forEach(x=>{if(ids.has(x.pupil_id)&&x.head_remark)D.rs.notes[x.pupil_id]=x.head_remark})}
async function rsLoad(){const R=S.rs,get=sid=>sid?fetchAll(()=>sb.from('roster').select('pupil_id,session_id,class_id,status,source,pupils(id,admission_no,full_name,dob)').eq('session_id',sid).order('pupil_id')):Promise.resolve([]);
 const [f,t]=await Promise.all([get(R.from),get(R.to)]);D.rs={from:f.filter(x=>x.pupils),to:t.filter(x=>x.pupils),perf:{},notes:{}};R.mv={};
 R.pl={};if(rsMode()==='promote'){D.rs.prom=R.to?await q(sb.from('promotions').select('*').eq('to_session',R.to)):[];const pm=new Map(D.rs.prom.map(x=>[x.pupil_id,x]));
 D.rs.from.filter(x=>x.status==='admitted').forEach(x=>{const c=D.classes.find(k=>k.id===x.class_id);if(!c)return;const e=pm.get(x.pupil_id);R.mv[x.pupil_id]=e?e.decision:''});await rsPerf()}}
/* ---------- printable documents (roster, analytics, testimonials) ----------
   S.doc = { title, html, back } : shown on its own screen with Back and Print / Save as PDF. Printing uses A4. */
function vDoc(){const D0=S.doc||{};if(D0.kind&&typeof docBar==='function')return docBar(D0);return`<div class="noprint docbar"><button data-act="docback">← Back</button> <button class="p" data-act="print">Print or save as PDF</button><p class="mu">To save a PDF: choose “Save as PDF” as the printer. Paper A4, margins Default, “Headers and footers” off.</p></div><div class="docs">${D0.html||''}</div>`}
function openDoc(title,html,opt){S.doc=Object.assign({title,html,back:{view:S.view,tab:S.tab}},opt||{});S.view='doc';render();window.scrollTo(0,0)}
const letterhead=(title,sub)=>`<div class="lh"><img src="logo.png" alt=""><div><h1>${esc(C.SCHOOL)}</h1><div class="ad">${esc(C.ADDRESS)} · ${esc(C.PHONE)} · ${esc(C.EMAIL)}</div></div></div><div class="lhsub"><span><b>${esc(title)}</b>${sub?` · ${esc(sub)}`:''}</span><span class="lhdate">Printed ${new Date().toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'})}</span></div>`;
function ageText(dob,at){if(!dob)return'–';const b=new Date(dob+'T00:00:00'),a=at?new Date(at):new Date();if(isNaN(b))return'–';let m=(a.getFullYear()-b.getFullYear())*12+(a.getMonth()-b.getMonth());if(a.getDate()<b.getDate())m--;if(m<0)return'–';const y=Math.floor(m/12),mm=m%12;return y+' yr'+(y===1?'':'s')+(mm?' '+mm+' mth'+(mm===1?'':'s'):'')}
const termLab=id=>{const x=D.sessions.find(y=>y.id===id);return x?x.term+' '+x.year:''};
const fmtDate=d=>d?new Date(d+(String(d).length===10?'T00:00:00':'')).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):'';
const lvlIdx=l=>{const i=LEVELS.indexOf(l);return i<0?99:i};
const byClass=(a,b)=>lvlIdx(a.level)-lvlIdx(b.level)||String(a.arm).localeCompare(String(b.arm));

// the pupils' roster for a term, grouped by class, with a summary by gender and by arm
async function rosterDoc(sid,scope){const term=D.sessions.find(x=>x.id===sid);if(!term)return flash('Choose a term.',true);
 let rows=await fetchAll(()=>sb.from('roster').select('pupil_id,class_id,status,pupils(*)').eq('session_id',sid).eq('status','admitted').order('pupil_id'));
 const cls=Object.fromEntries(D.classes.map(c=>[c.id,c]));
 rows=rows.filter(r=>r.pupils&&cls[r.class_id]&&(!scope||scope==='all'||(scope.startsWith('L:')?cls[r.class_id].level===scope.slice(2):r.class_id===scope)));
 if(!rows.length)return flash('No admitted pupils for that choice and term.',true);
 // first term on the roster, for pupils without an admission date
 const ids=[...new Set(rows.map(r=>r.pupil_id))],first={},order=chron().map(x=>x.id);
 for(let i=0;i<ids.length;i+=150){const all=await q(sb.from('roster').select('pupil_id,session_id').in('pupil_id',ids.slice(i,i+150)));all.forEach(x=>{const f=first[x.pupil_id];if(!f||order.indexOf(x.session_id)<order.indexOf(f))first[x.pupil_id]=x.session_id})}
 const groups={};rows.forEach(r=>{(groups[r.class_id]=groups[r.class_id]||[]).push(r)});
 const cids=Object.keys(groups).sort((a,b)=>byClass(cls[a],cls[b]));
 let n=0;const body=cids.map(cid=>{const c=cls[cid],list=groups[cid].sort((a,b)=>a.pupils.full_name.localeCompare(b.pupils.full_name));
  return`<h3 class="dgh">${esc(clab(c))} <span class="mu">(${list.length})</span></h3><table class="dtab"><tr><th>#</th><th>Name</th><th>Admission no.</th><th>Gender</th><th>Class</th><th>Age</th><th>Date admitted</th></tr>${list.map(r=>{const p=r.pupils;return`<tr><td>${++n}</td><td>${esc(p.full_name)}</td><td>${esc(p.admission_no)}</td><td>${esc(p.gender||'–')}</td><td>${esc(clab(c))}</td><td>${ageText(p.dob)}</td><td>${p.admitted_on?esc(fmtDate(p.admitted_on)):(first[p.id]?esc(termLab(first[p.id])):'–')}</td></tr>`}).join('')}</table>`}).join('');
 // summary
 const all=rows.map(r=>r.pupils),m=all.filter(p=>p.gender==='Male').length,f=all.filter(p=>p.gender==='Female').length,u=all.length-m-f;
 const lv={};cids.forEach(cid=>{const c=cls[cid];(lv[c.level]=lv[c.level]||[]).push({c,n:groups[cid].length,m:groups[cid].filter(r=>r.pupils.gender==='Male').length,f:groups[cid].filter(r=>r.pupils.gender==='Female').length})});
 const sum=`<div class="dsum"><h3>Summary</h3><table class="dtab"><tr><th>Total pupils</th><th>Male</th><th>Female</th>${u?'<th>Gender not recorded</th>':''}</tr><tr><td><b>${all.length}</b></td><td>${m}</td><td>${f}</td>${u?`<td>${u}</td>`:''}</tr></table>
 <table class="dtab"><tr><th>Class (level)</th><th>Arm</th><th>Pupils</th><th>Male</th><th>Female</th></tr>${Object.keys(lv).sort((a,b)=>lvlIdx(a)-lvlIdx(b)).map(l=>{const a=lv[l].sort((x,y)=>String(x.c.arm).localeCompare(String(y.c.arm))),t=a.reduce((s,x)=>s+x.n,0);
  return a.map((x,i)=>`<tr><td>${i?'':esc(l)}</td><td>${esc(x.c.arm||'–')}</td><td>${x.n}</td><td>${x.m}</td><td>${x.f}</td></tr>`).join('')+(a.length>1?`<tr class="sub"><td></td><td><b>All ${esc(l)}</b></td><td><b>${t}</b></td><td><b>${a.reduce((s,x)=>s+x.m,0)}</b></td><td><b>${a.reduce((s,x)=>s+x.f,0)}</b></td></tr>`:'')}).join('')}</table></div>`;
 const scopeLab=!scope||scope==='all'?'Whole school':scope.startsWith('L:')?scope.slice(2):clab(cls[scope]);
 openDoc('Pupils’ roster',`<div class="dpage">${letterhead('Pupils’ roster',scopeLab+' · '+term.term+' '+term.year)}${body}${sum}<p class="mu dnote">Age is worked out on the day of printing. Where no admission date has been entered, the first term the pupil was on the portal is shown.</p></div>`)}

function aRoster(){const R=S.rs||{},ch=chron(),to=D.sessions.find(x=>x.id===R.to)||{},fr=D.sessions.find(x=>x.id===R.from)||{};if(!D.rs)return'<div class="card mu">Loading…</div>';
 const open=!!to.roster_open,mode=rsMode(),nm=(a,b)=>a.pupils.full_name.localeCompare(b.pupils.full_name),lab=s=>(s.term||'')+' '+(s.year||'');
 const toBy={},frBy={};D.rs.to.forEach(x=>(toBy[x.class_id]=toBy[x.class_id]||[]).push(x));D.rs.from.filter(x=>x.status==='admitted').forEach(x=>(frBy[x.class_id]=frBy[x.class_id]||[]).push(x));
 const exLabel=x=>{const c=D.classes.find(k=>k.id===x.class_id);return(c?clab(c):'a class')+' ('+x.status+')'};
 const head=`<div class="card"><h2>School roster</h2><p class="mu">Pupils stay in their class for all three terms of a session. <b>Within a session</b> (1st to 2nd to 3rd Term) just carry the class lists forward. <b>Promotion and repetition are decided once a year</b>, when you prepare the 1st Term of the next session. Then unlock the roster so class teachers can admit their pupils. At launch you can simply unlock the roster and let teachers add their pupils.</p>
 <div class="row"><div><label for="rto">Term to prepare</label><select id="rto" data-ch="rsel" data-k="to">${opts(ch.map(s=>({v:s.id,t:lab(s)})),R.to)}</select></div>
 <div><label for="rfr">Take pupils from</label><select id="rfr" data-ch="rsel" data-k="from">${opts([{v:'',t:'– nobody (first term) –'}].concat(ch.filter(s=>s.id!==R.to).map(s=>({v:s.id,t:lab(s)}))),R.from||'')}</select></div></div>
 <p>Roster for teachers in ${esc(lab(to))}: <b class="${open?'ok':'no'}">${open?'UNLOCKED':'LOCKED'}</b> <button data-act="rsToggle">${open?'Lock the roster':'Unlock the roster for teachers'}</button></p></div>`;
 let prep='';
 if(mode==='carry'){const have=new Set(D.rs.to.map(x=>x.pupil_id)),todo=D.rs.from.filter(x=>x.status==='admitted'&&!have.has(x.pupil_id)),by={};todo.forEach(x=>by[x.class_id]=(by[x.class_id]||0)+1);
  prep=`<div class="card"><h3>Carry the class lists forward</h3><p class="mu">Everyone stays in the same class${fr.year&&to.year&&fr.year!==to.year?' (the terms chosen are in different sessions, but promotion is only done into a 1st Term)':' for the whole session'}.</p>
  <p>${todo.length} pupil(s) from ${esc(lab(fr))} are not yet on the ${esc(lab(to))} roster${todo.length?': '+D.classes.filter(c=>by[c.id]).map(c=>esc(clab(c))+' ('+by[c.id]+')').join(', '):''}.</p>
  <p><button class="p" data-act="rsCarry" ${todo.length?'':'disabled'}>Carry ${todo.length} pupil(s) forward into the same classes</button></p></div>`}
 else if(mode==='promote'){
  const sup=!!ME.is_super,pm=new Map((D.rs.prom||[]).map(x=>[x.pupil_id,x])),decLab={promote:'Promote',repeat:'Repeat',graduate:'Graduate',left:'Left'};
  const flag=fr.term&&fr.term!=='3rd Term'?`<p class="no">Promotion is normally decided at the end of the session, from the 3rd Term. You are taking pupils from ${esc(lab(fr))}.</p>`:'';
  const nd=Object.values(R.mv).filter(v=>v).length,saved=(D.rs.prom||[]).length;
  prep=`<div class="card"><h3>Promotion into ${esc(lab(to))}</h3>${flag}<p class="mu">${sup?'For each pupil choose <b>Promote</b>, <b>Repeat</b>, <b>Graduate</b> (Primary 6) or <b>Left</b>, using the session results and the proprietress’s recommendation (shown under each name). Promoted and repeating pupils then wait for the class teachers of their new class: any teacher of that class level (for example Primary 4 Niger or Primary 4 Limpopo) can admit them, and once one class admits a pupil the other classes see the pupil greyed out. To put a pupil straight into a class yourself, choose the class under “Place in”.':'Only the super admin decides promotion. You can see the decisions here.'}</p>
  <p>${saved} decision(s) saved for ${esc(lab(to))}.${sup?' Unlock the roster for '+esc(lab(to))+' (above) so teachers can admit their pupils.':''}</p>
  ${D.classes.filter(c=>frBy[c.id]).map(c=>{const ps=frBy[c.id].slice().sort(nm),o=moveOpts(c);return`<div class="pup"><b>${esc(clab(c))}</b> (${ps.length})
  ${sup?`<div class="row"><div><label>Whole class</label><select data-ch="rsbatch" data-cid="${c.id}">${opts([{v:'',t:'Choose to apply to everyone…'}].concat(o.slice(1)),'')}</select></div></div>`:''}
  <div class="scroll"><table><tr><th>Pupil</th><th>Admission no.</th><th>Date of birth</th><th>Class completed</th><th>Next session</th><th>Place in</th><th>Now</th></tr>
  ${ps.map(x=>{const ex=D.rs.to.find(y=>y.pupil_id===x.pupil_id),pf=D.rs.perf[x.pupil_id]||{},note=D.rs.notes[x.pupil_id],low=pf.sess!=null&&pf.sess<40,dv=R.mv[x.pupil_id]||'',lv=decLevel(c,dv),e=pm.get(x.pupil_id);
   const info=(pf.sess!=null?`Session average ${fx(num(pf.sess))} (grade ${grade(num(pf.sess))})${pf.last!=null?' · '+esc(fr.term)+' '+fx(num(pf.last)):''}`:'No scores')+(low?' <span class="no">below 40</span>':'')+(note?' · Proprietress: “'+esc(note.length>90?note.slice(0,90)+'…':note)+'”':'');
   const placed=ex&&ex.status!=='removed',arms=lv?D.classes.filter(k=>k.level===lv):[];
   return`<tr><td>${esc(x.pupils.full_name)}<br><span class="mu">${info}</span></td><td>${esc(x.pupils.admission_no)}</td><td>${x.pupils.dob?fmtDate(x.pupils.dob):'–'}</td><td>${esc(clab(c))}</td>
   <td>${sup&&!placed?`<select data-ch="rsmv" data-id="${x.pupil_id}" aria-label="Next session for ${esc(x.pupils.full_name)}">${opts(o,dv)}</select>`:esc(e?decLab[e.decision]+(e.to_level?' ('+e.to_level+')':''):'–')}${e&&dv!==e.decision?' <span class="mu">(not saved)</span>':''}</td>
   <td>${sup&&!placed&&arms.length?`<select data-ch="rspl" data-id="${x.pupil_id}"><option value="">Teachers of ${esc(lv)} choose</option>${arms.map(k=>`<option value="${k.id}" ${R.pl[x.pupil_id]===k.id?'selected':''}>${esc(clab(k))}</option>`).join('')}</select>`:''}</td>
   <td>${placed?`<span class="ok">In ${esc(exLabel(ex))}</span>`:e&&['promote','repeat'].includes(e.decision)?'<span class="mu">waiting for a teacher</span>':e?'<span class="mu">'+esc(decLab[e.decision])+'</span>':''}</td></tr>`}).join('')}</table></div></div>`}).join('')||'<p class="mu">No admitted pupils in that term.</p>'}
  ${sup?`<p><button class="p" data-act="rsApply" ${nd?'':'disabled'}>Save the decisions (${nd})</button></p>`:''}</div>`}
 const add=`<div class="card"><h3>Add new pupils (admin-confirmed admissions)</h3><p class="mu">For pupils whose obligations to join the school have been confirmed. They wait in the chosen class for the class teacher to admit them. Admission numbers follow the year of the term (CNP/${esc(String(to.year||'').slice(2,4))}/…).</p>
 <div class="row"><div><label for="rac">Class</label><select id="rac">${opts(D.classes.map(c=>({v:c.id,t:clab(c)})),'')}</select></div></div>
 <label for="rnm">One per line: name, date of birth (optional), then gender (M or F, required), for example <b>Aisha Bello, 14/03/2019, F</b></label><textarea id="rnm" rows="4" placeholder="Aisha Bello, 14/03/2019, F&#10;Musa Danjuma, M"></textarea><p><button class="p" data-act="rsadd">Add to the roster</button></p></div>`;
 const cls=D.classes.filter(c=>toBy[c.id]);
 const over=`<div class="card"><h3>Roster for ${esc(lab(to))}</h3>${cls.length?`<div class="scroll"><table><tr><th>Class</th><th>Admitted</th><th>Waiting for teacher</th><th>Removed</th><th></th></tr>${cls.map(c=>{const a=toBy[c.id],n=s=>a.filter(x=>x.status===s).length;return`<tr><td>${esc(clab(c))}</td><td>${n('admitted')}</td><td>${n('pending')}</td><td>${n('removed')}</td><td>${n('pending')?`<button data-act="rsadmitc" data-id="${c.id}">Admit all waiting</button>`:''}</td></tr>`}).join('')}</table></div>`:'<p class="mu">Nobody is on the roster for this term yet.</p>'}</div>`;
 const RA=R.ra||{},ses=x=>{const z=D.sessions.find(y=>y.id===x);return z?z.term+' '+z.year:''},cl=x=>{const c=D.classes.find(y=>y.id===x);return c?clab(c):''};
 const readmit=`<div class="card"><h3>Re-admit by admission number</h3><p class="mu">For a pupil who left and has come back, or who was removed from a class list by mistake. The pupil keeps the <b>same admission number</b> and record, with all earlier reports. They are placed in the class you choose for ${esc(lab(to))}.</p>
 <label for="radm">Admission numbers, one per line (or separated by commas)</label><textarea id="radm" rows="3" placeholder="CNP/24/0012&#10;CNP/25/0107">${esc(RA.text||'')}</textarea>
 <p><button data-act="ralook">Look up</button></p>
 ${RA.rows?`<div class="scroll"><table><tr><th>Admission no.</th><th>Name</th><th>Gender</th><th>Last on the roster</th><th>${esc(lab(to))}</th></tr>${RA.rows.map(x=>`<tr><td>${esc(x.adm)}</td>${x.p?`<td>${esc(x.p.full_name)}${x.p.active?'':' <span class="mu">(marked as left)</span>'}</td><td>${esc(x.p.gender||'–')}</td><td class="mu">${x.last?esc(ses(x.last.session_id)+', '+cl(x.last.class_id)+(x.last.status==='removed'?' (removed)':'')):(x.now?'–':'never placed')}</td><td>${x.now&&x.now.status!=='removed'?`<span class="no">already in ${esc(cl(x.now.class_id))} (${x.now.status==='pending'?'waiting':'admitted'})</span>`:'<span class="ok">can be re-admitted</span>'}</td>`:'<td colspan="4" class="no">No pupil has this admission number.</td>'}</tr>`).join('')}</table></div>
 <div class="row"><div><label for="rrc">Re-admit into class</label><select id="rrc">${opts([{v:'',t:'Choose a class…'}].concat(D.classes.map(c=>({v:c.id,t:clab(c)}))),RA.cls||'')}</select></div>
 <div><label><input type="checkbox" id="radmit" ${RA.admit?'checked':''}> Admit straight away</label><p class="mu" style="margin:2px 0 0">Leave unticked to let the class teacher admit them.</p></div>
 <div><button class="p" data-act="readmit" ${RA.rows.some(x=>x.p&&!(x.now&&x.now.status!=='removed'))?'':'disabled'}>Re-admit</button></div></div>`:''}</div>`;
 const lvls=[...new Set(D.classes.map(c=>c.level))].sort((a,b)=>lvlIdx(a)-lvlIdx(b));
 const printc=`<div class="card"><h3>Print the pupils’ roster</h3><p class="mu">Name, admission number, gender, class, age and date admitted for ${esc(lab(to))}, grouped by class, with a summary of boys, girls and pupils in each arm. Print it or save it as a PDF.</p>
 <div class="row"><div><label for="rpsc">Which pupils</label><select id="rpsc"><option value="all">Whole school</option>${lvls.map(l=>`<option value="L:${esc(l)}">All of ${esc(l)}</option>`).join('')}${D.classes.slice().sort(byClass).map(c=>`<option value="${c.id}">${esc(clab(c))} only</option>`).join('')}</select></div>
 <div><button class="p" data-act="rosterprint">Print roster</button></div></div></div>`;
 return head+printc+prep+add+readmit+over}
function aSig(){return`<div class="card"><h2>Proprietress’s signature</h2><p class="mu">Upload a clear photo or scan of the signature on plain white paper (PNG or JPG). It appears on every report card.</p>
 ${D.psig?`<p><img src="${esc(safeImg(D.psig))}" alt="Signature" style="max-height:80px;background:#fff;border:1px solid var(--bd);padding:4px"></p>`:'<p class="no">No signature uploaded yet.</p>'}
 <label for="ps">Choose image</label><input id="ps" type="file" accept="image/png,image/jpeg" data-ch="upsig" data-who="prop">${D.psig?'<p><button data-act="rmpsig">Remove signature</button></p>':''}</div>
 <div class="card"><h3>Class teachers’ signatures</h3><p class="mu">Teachers sign themselves (cursive) from their own screen. To add a teacher’s paper signature instead, open <b>Reports &amp; PINs</b>, choose the class and use “Add the teacher’s signed image”.</p></div>`}
function aBank(){const bands=['','A','B+','B','C','D','E'].map(x=>({v:x,t:x||'Any grade'}));
 return `<div class="card"><h2>AI remark editor</h2><p class="mu">Helps teachers correct spelling, grammar and tenses in their remarks (Nursery subject and general remarks; Primary class teacher’s remarks), and writes the proprietress’s remark for every class. Teachers always review the suggestion before it is used. It is switched on in Vercel (AI_EDITOR_ENABLED=1) with the Google key and model name.</p><p><button data-act="aitest">Test the AI connection</button></p><div id="aitestout" class="mu" role="status"></div></div>`+['teacher','proprietress'].map(k=>`<div class="card"><h2>${k==='teacher'?'Class teacher’s':'Proprietress’s'} ready-made remarks</h2><div class="scroll"><table><tr><th>Remark</th><th>Best for</th><th>In use</th></tr>
 ${D.bank.filter(b=>b.kind===k).sort((a,b)=>a.sort-b.sort).map(b=>`<tr><td style="min-width:260px"><input data-ch="bktext" data-id="${b.id}" value="${esc(b.text)}"></td><td><select data-ch="bkband" data-id="${b.id}">${opts(bands,b.band||'')}</select></td><td><input type="checkbox" data-ch="bkact" data-id="${b.id}" ${b.active?'checked':''}></td></tr>`).join('')}</table></div>
 <div class="row"><div><label>Add a remark</label><input id="nb${k}"></div><div><label>Best for</label><select id="nbb${k}">${opts(bands,'')}</select></div><div><button class="p" data-act="addbank" data-k="${k}">Add remark</button></div></div></div>`).join('')+'<p class="mu">For Primary classes, teachers and the proprietress are offered only the remarks that match the pupil’s <b>Grand total grade</b> (the grade in the last row of the report card’s Grade column). <b>The bank is now used only in the Nursery section</b>; Primary teachers and the proprietress write Primary remarks with the AI editor instead. Remarks marked “Any grade” are offered for Nursery progress reports. <b>Names and he/she are filled in automatically</b> when a remark is chosen for a pupil: write <b>{name}</b>, <b>{he}</b>, <b>{his}</b>, <b>{him}</b> or <b>{himself}</b> (capitalised at the start of a sentence: {He}, {His}), or simply “he/she” or “his/her”; a remark that starts with a verb, such as “Is making steady progress”, becomes “Aisha is making steady progress”. Pupils without a recorded gender get their first name instead of he or she. Make sure each grade has a few remarks. Edits save when you leave the box. Remarks are switched off, not deleted, so old reports are never changed. Pupils’ saved remarks stay as they were written.</p>'}
function fitReports(){const PH=(297-36)*96/25.4*0.985;
 document.querySelectorAll('.pw').forEach(pw=>{const paper=pw.firstElementChild,rc=paper.querySelector('.rc');if(!rc)return;
  if(pw.closest('.phone')){paper.style.transform='';pw.style.width='';pw.style.height='';rc.style.setProperty('--fit','1');return}   // phone view: the report flows to fit the screen
  paper.style.transform='none';rc.style.setProperty('--fit','1');const hh=rc.offsetHeight||1;rc.style.setProperty('--fit',String(Math.min(1,PH/hh)));
  const par=pw.parentElement,cs=getComputedStyle(par),avail=(par.clientWidth-parseFloat(cs.paddingLeft||0)-parseFloat(cs.paddingRight||0))||paper.offsetWidth;
  const sc=Math.min(1,avail/paper.offsetWidth);
  paper.style.transform='scale('+sc+')';pw.style.width=paper.offsetWidth*sc+'px';pw.style.height=paper.offsetHeight*sc+'px'})}
window.addEventListener('resize',fitReports);
function render(){
 $('#who').innerHTML=ME?`<span class="wn">${esc(ME.full_name)} (${ME.is_super?'super admin':ME.role})</span> <span class="wb"><button data-act="pw">Change password</button> <button data-act="logout">Log out</button></span><button class="menub" data-act="menu" aria-label="Menu" aria-expanded="false">☰</button>`:'';
 $('header.top').classList.remove('open');
 const staff=['login','teacher','admin','home','fin'].includes(S.view)||(S.view==='report'&&S.from==='admin');
 $('#foot').innerHTML=staff?`This portal is powered by ${esc(C.POWERED_BY)}. For technical problems, contact ${esc(C.TECH_SUPPORT)} (staff only).`:`Powered by ${esc(C.POWERED_BY)}`;
 const v={login:vLogin,report:vReport,teacher:vTeacher,admin:vAdmin,doc:vDoc,home:vHome,fin:vFin}[S.view];
 app.innerHTML=(S.msg?`<div class="msg noprint ${S.bad?'bad':''}" role="status">${esc(S.msg)}</div>`:'')+v();
 document.querySelectorAll('[data-chk]').forEach(showChk);fitReports();labelTables();centreTab();stripArrows();
}
/* ---------- phones ---------- */
// Below 720px wide, ordinary tables show one card per row; each cell is labelled with its column heading (CSS shows it).
// Tables marked "grid" (score entry, subject ticks) keep their columns.
function labelTables(root){(root||app).querySelectorAll('table:not(.grid)').forEach(t=>{if(t.closest('.rc')||t.closest('.docs'))return;t.classList.add('stk');
 let hs=null;[...t.rows].forEach(r=>{if(r.querySelector('th')&&!r.querySelector('td')){hs=[...r.cells].map(c=>c.textContent.trim());r.classList.add('hd');return}
  if(hs)[...r.cells].forEach((c,i)=>{if(hs[i]&&!c.dataset.l)c.dataset.l=hs[i]})})})}
// keep the current step/tab visible in the swipeable strip
function centreTab(){document.querySelectorAll('nav.tabs,.chips').forEach(nv=>{const on=nv.querySelector('.on');if(on&&nv.scrollWidth>nv.clientWidth)nv.scrollLeft=on.offsetLeft-nv.offsetLeft-(nv.clientWidth-on.offsetWidth)/2})}
// Swipeable rows (steps, admin tabs, subject chips): a ‹ or › button shows on any side that has more to see.
// Tapping it moves the row along; the first time on this device the steps row also nudges once to show it moves.
function stripArrows(){document.querySelectorAll('nav.tabs,.chips').forEach(el=>{
 let w=el.parentElement;if(!w.classList.contains('stripw')){w=document.createElement('div');w.className='stripw'+(el.matches('nav.tabs')?' navw noprint':'');el.parentNode.insertBefore(w,el);w.appendChild(el);
  for(const [c,d,t] of [['l',-1,'‹'],['r',1,'›']]){const b=document.createElement('button');b.type='button';b.className='sa '+c;b.textContent=t;b.setAttribute('aria-label',d<0?'Show earlier':'Show more');b.tabIndex=-1;
   b.addEventListener('click',()=>el.scrollBy({left:d*Math.max(120,el.clientWidth*.7),behavior:'smooth'}));w.appendChild(b)}
  el.addEventListener('scroll',()=>upd(w,el),{passive:true})}
 upd(w,el)});
 const nv=document.querySelector('nav.tabs');let seen=false;try{seen=localStorage.getItem('stripHint')==='1'}catch(e){}
 if(nv&&!seen&&nv.scrollWidth>nv.clientWidth+8){try{localStorage.setItem('stripHint','1')}catch(e){}const x=nv.scrollLeft;setTimeout(()=>{nv.scrollBy({left:70,behavior:'smooth'});setTimeout(()=>nv.scrollTo({left:x,behavior:'smooth'}),650)},500)}
 function upd(w,el){const more=el.scrollWidth>el.clientWidth+4;w.classList.toggle('can-l',more&&el.scrollLeft>4);w.classList.toggle('can-r',more&&el.scrollLeft+el.clientWidth<el.scrollWidth-4)}}
const PHONE=window.matchMedia?window.matchMedia('(max-width:720px)'):{matches:false};
const narrow=()=>!!PHONE.matches;
// turning the phone (or resizing) re-draws only the screens that have a separate phone layout
try{PHONE.addEventListener('change',()=>{if((S.view==='teacher'&&['subjects','scores','prog','remarks'].includes(S.tab))||S.view==='report')render()})}catch(e){}

/* ---------- actions ---------- */
const val=id=>$('#'+id).value.trim();
async function reload(){if(S.view==='fin'||ME.role==='bursar')await finLoad();else if(ME.role==='admin')await aLoad();else await tInit()}
function askPassword(msg){return new Promise(res=>{const d=document.createElement('dialog');if(!d.showModal){res(prompt(msg));return}
 d.innerHTML=`<form method="dialog"><p>${esc(msg)}</p><input type="password" autocomplete="new-password" minlength="10" aria-label="Password"><p class="mu">At least 10 characters.</p><div class="row"><button value="cancel">Cancel</button><button class="p" value="ok">OK</button></div></form>`;
 document.body.appendChild(d);const i=d.querySelector('input');d.addEventListener('close',()=>{const v=d.returnValue==='ok'?i.value:null;d.remove();res(v)});d.showModal();i.focus()})}
/* ---------- AI remark editor (Nursery section only). Server does the AI work; the teacher decides. ---------- */
const AI={st:undefined};
const aiKey=(p,f,s)=>p+'|'+f+'|'+(s||'');
// 'head' = the proprietress's remark, written by the AI for the admin accounts (Reports tab). It is not tied to the teacher's lock.
const aiLocked=f=>f==='head'?false:locked(),aiSid=f=>f==='head'?S.asid:T.sid;
async function aiCall(body){const {data:{session}}=await sb.auth.getSession(),ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),60000);
 try{const r=await fetch('/api/remark-ai',{method:'POST',signal:ctl.signal,headers:{'Content-Type':'application/json',Authorization:'Bearer '+(session&&session.access_token)},body:JSON.stringify(body)});
  const j=await r.json().catch(()=>null);return j||{ok:false,error:'The AI editor did not answer properly. Please continue writing manually.'}}finally{clearTimeout(tm)}}
async function aiStatus(){if(AI.st!==undefined)return;AI.st=null;try{const r=await aiCall({action:'status'});AI.st=r&&r.ok?r:false;if(!AI.st)AI.why=(r&&r.error)||'the server did not answer'}catch(e){AI.st=false;AI.why='the server could not be reached'}document.querySelectorAll('.ai').forEach(aiPaint);aiBatchPaint()}
function aiField(p,f){return[...document.querySelectorAll('textarea')].find(t=>t.dataset.p===p&&(f==='subject'?t.dataset.in==='prog':t.dataset.f===(f==='head'?'head_remark':'teacher_remark')))}
function aiInner(p,f,s){
 if(AI.st===undefined){aiStatus();return''}
 if(AI.st===null)return'';
 // say why the buttons are missing instead of showing nothing, so a teacher can report it
 if(!AI.st)return`<p class="mu">The AI editor is unavailable right now (${esc(AI.why||'unknown reason')}). Please write your remark as usual.</p>`;
 if(!AI.st.enabled)return'';
 if(!AI.st.configured)return'<p class="mu">AI editing is not set up yet. You can keep writing your remarks as usual.</p>';
 const key=aiKey(p,f,s),st=T.ai&&T.ai[key],busy=st&&st.status==='loading',dis=(aiLocked(f)||busy)?'disabled':'',at=`data-p="${esc(p)}" data-f="${esc(f)}" data-s="${esc(s||'')}"`;
 const btns=`<div class="bar-btns"><button data-act="aigo" data-m="polish" ${at} ${dis}>Polish remark</button><button data-act="aigo" data-m="rewrite" ${at} ${dis}>Rewrite remark</button></div><p class="mu aihint">The AI only tidies what you wrote. You decide what is used. Do not type phone numbers or other people’s names.</p>`;
 if(f==='head')return aiHeadInner(st,btns0(at,dis),at);
 if(!st)return btns;
 if(st.status==='loading')return btns+'<p class="mu" role="status">Working on it… this can take up to 20 seconds. Your own text is unchanged.</p>';
 if(st.status==='error')return btns+`<p class="no" role="alert">${esc(st.msg)}</p>`;
 if(st.status==='done')return btns+`<p class="ok" role="status">${esc(st.msg)}</p>`;
 const mode=st.mode==='rewrite'?'Rewritten':'Polished';
 return btns+`<div class="cols"><div><h4>Your original</h4><div class="box">${esc(st.orig)}</div></div>
 <div><h4>${mode} by the AI${st.editing?' (you are editing it)':''}</h4>${st.editing?`<textarea rows="4" data-in="aiedit" data-chk spellcheck="true" lang="en-GB" ${at} aria-label="Edit the suggestion">${esc(st.edit)}</textarea><div class="chk"></div>`:`<div class="box sug">${esc(st.sug)}</div>`}</div></div>
 ${st.notes?`<p class="note">${esc(st.notes)}</p>`:''}
 <div class="bar-btns">${st.editing?`<button class="p" data-act="aiuse" ${at}>Use this version</button><button data-act="aicancel" ${at}>Cancel editing</button>`:`<button class="p" data-act="aiaccept" ${at}>Accept</button><button data-act="aiedit" ${at}>Continue editing</button><button data-act="aigo" data-m="${st.mode==='rewrite'?'rewrite':'polish'}" ${at}>${st.mode==='rewrite'?'Rewrite again':'Polish again'}</button><button data-act="aireject" ${at}>Reject</button>`}</div>`}
const headSrc=()=>D.a&&D.a.level&&sectionOf(D.a.level)==='Primary'?'The AI reads this pupil’s scores, grades, class averages, position in class and the class teacher’s remark, and drafts the proprietress’s remark.':'The AI reads this pupil’s subject remarks and general remark from the class teacher, and drafts the proprietress’s remark.';
const btns0=(at,dis)=>`<div class="bar-btns"><button class="p" data-act="aigo" data-m="generate" ${at} ${dis}>✨ Write with AI</button></div><p class="mu">${headSrc()} Nothing changes until you accept it.</p>`;
function aiHeadInner(st,btns,at){
 if(!st)return btns;
 if(st.status==='loading')return btns+'<p class="mu" role="status">Reading the teacher’s remarks and writing… this can take up to 20 seconds.</p>';
 if(st.status==='error')return btns+`<p class="no" role="alert">${esc(st.msg)}</p>`;
 if(st.status==='done')return btns+`<p class="ok" role="status">${esc(st.msg)}</p>`;
 return`<div class="cols"><div><h4>Current remark</h4><div class="box">${st.orig.trim()?esc(st.orig):'<span class="mu">(empty)</span>'}</div></div>
 <div><h4>Written by the AI${st.editing?' (you are editing it)':''}</h4>${st.editing?`<textarea rows="4" data-in="aiedit" data-chk spellcheck="true" lang="en-GB" ${at} aria-label="Edit the AI remark">${esc(st.edit)}</textarea><div class="chk"></div>`:`<div class="box sug">${esc(st.sug)}</div>`}</div></div>
 ${st.notes?`<p class="note">${esc(st.notes)}</p>`:''}
 <div class="bar-btns">${st.editing?`<button class="p" data-act="aiuse" ${at}>Use this version</button><button data-act="aicancel" ${at}>Cancel editing</button>`:`<button class="p" data-act="aiaccept" ${at}>Accept</button><button data-act="aiedit" ${at}>Edit</button><button data-act="aigo" data-m="generate" ${at}>Write again</button><button data-act="aireject" ${at}>Reject</button>`}</div>`}
const aiBlock=(p,f,s)=>`<div class="ai" data-p="${esc(p)}" data-f="${esc(f)}" data-s="${esc(s||'')}">${aiInner(p,f,s)}</div>`;
function aiPaint(el){el.innerHTML=aiInner(el.dataset.p,el.dataset.f,el.dataset.s);el.querySelectorAll('[data-chk]').forEach(showChk)}
function aiPaintKey(key){document.querySelectorAll('.ai').forEach(el=>{if(aiKey(el.dataset.p,el.dataset.f,el.dataset.s)===key)aiPaint(el)})}
function aiDecide(key,status,text){const st=T.ai[key];if(!st||!st.id)return;const upd=status==='rejected'?{status}:{status,final_text:text};
 Promise.resolve(sb.from('remark_suggestions').update(upd).eq('id',st.id)).catch(()=>{})}
function aiApply(b,useEdit){const {p,f,s}=b.dataset;aiApplyKey(aiKey(p,f,s),p,f,useEdit,true)}
// Put the AI version into the remark box. ask=false is used by "Accept all": a remark changed since the request is then skipped.
function aiApplyKey(key,p,f,useEdit,ask){const st=T.ai&&T.ai[key],ta=aiField(p,f);if(!st||st.status!=='ready'||!ta||aiLocked(f))return false;
 const text=(useEdit?st.edit:st.sug).trim();if(!text)return false;
 if(ta.value.trim()!==(st.orig||'').trim()){if(!ask||!confirm(f==='head'?'The proprietress’s remark was changed after the AI wrote this. Replace what is there now with this version?':'You changed the remark after asking for the suggestion. Replace what you have now with this version?'))return false}
 ta.value=text;ta.dispatchEvent(new Event('input',{bubbles:true}));   // the normal save path stores it
 aiDecide(key,text===st.sug?'accepted':'edited',text);
 T.ai[key]={status:'done',msg:'Done. The remark has been updated. The AI version and your original are kept in the history.'};aiPaintKey(key);return true}
// Ask the AI for one remark. Returns the server's answer (with its code when it failed).
async function aiRun(p,f,s,m){const key=aiKey(p,f,s);T.ai=T.ai||{};const ta=aiField(p,f);if(!ta)return{ok:false,code:'GONE'};const text=ta.value.trim();
 if(f!=='head'&&text.length<3){T.ai[key]={status:'error',msg:'Type your observation first (at least a few words), then use the AI editor.'};aiPaintKey(key);return{ok:false,code:'TOO_SHORT'}}
 T.ai[key]={status:'loading',mode:m,orig:ta.value};aiPaintKey(key);let r;
 try{r=await aiCall(f==='head'?{action:'suggest',pupil_id:p,session_id:S.asid,field:'head',mode:'generate'}:{action:'suggest',pupil_id:p,session_id:T.sid,field:f,subject_id:f==='subject'?s:undefined,mode:m,text:ta.value});
  T.ai[key]=r.ok?{status:'ready',mode:m,orig:ta.value,sug:r.edited_remark,edit:r.edited_remark,id:r.id,notes:r.notes||'',editing:false}:{status:'error',msg:r.error||'The AI editor could not help this time. Please continue writing manually.'}}
 catch(e){r={ok:false,code:'UNREACHABLE'};T.ai[key]={status:'error',msg:'The AI editor could not be reached. Please continue writing manually.'}}
 aiPaintKey(key);return r}
/* ---------- whole class: polish every remark on this page, then review and accept ---------- */
// The remark boxes on the page the teacher is looking at (subject remarks for the chosen subject, or the general remarks).
function aiBoxes(f){return[...document.querySelectorAll(f==='subject'?'textarea[data-in="prog"]':f==='head'?'textarea[data-f="head_remark"]':'textarea[data-f="teacher_remark"]')]}
// An empty holder is always placed; it fills in once the page knows the AI editor is switched on.
function aiBatchBar(f){return`<div data-aib="${f}">${aiBatchInner(f,T.aib&&T.aib.f===f?T.aib:null)}</div>`}
function aiBatchInner(f,B){if(!AI.st||!AI.st.enabled||!AI.st.configured||aiLocked(f))return'';return'<div class="card ai-batch">'+aiBatchBody(f,B)+'</div>'}
function aiBatchBody(f,B){const s=f==='subject'?T.subj:'',ready=Object.entries(T.ai||{}).filter(([k,v])=>v.status==='ready'&&k.endsWith('|'+f+'|'+(s||''))).length;
 if(f==='head'){const empty=aiBoxes('head').filter(t=>!t.value.trim()).length;
  if(B&&B.running)return`<p role="status"><b>AI is writing proprietress’s remarks: ${B.done} of ${B.total}</b> (${B.ok} ready${B.failed?', '+B.failed+' could not be done':''}). You can read and accept them below while it works.</p><p class="mu">Keep this page open. ${esc(B.note||'')}</p><div class="bar-btns"><button data-act="aistop">Stop</button></div>`;
  return`<p><b>Proprietress’s remarks with AI.</b> ${headSrc()} Check each draft, then accept it, edit it, write it again or reject it.</p>
 ${B&&B.msg?`<p class="${B.bad?'no':'ok'}" role="status">${esc(B.msg)}</p>`:''}
 <div class="bar-btns"><button data-act="aibatch" data-f="head" data-m="generate" ${empty?'':'disabled'}>Write for ${empty} pupil${empty===1?'':'s'} without a remark</button>${ready?`<button class="p" data-act="aiacceptall" data-f="head">Accept all ${ready} draft${ready>1?'s':''}</button>`:''}</div>
 <p class="mu">Pupils who already have a proprietress’s remark are skipped. To replace one, use “Write with AI” under that pupil.</p>`}
 if(B&&B.running)return`<p role="status"><b>AI is polishing remarks: ${B.done} of ${B.total}</b> (${B.ok} ready${B.failed?', '+B.failed+' could not be done':''}). You can read and accept suggestions below while it works.</p><p class="mu">Keep this page open. ${esc(B.note||'')}</p><div class="bar-btns"><button data-act="aistop">Stop</button></div>`;
 return`<p><b>Whole class.</b> Let the AI polish every remark on this page, one after another, then check each suggestion and accept it, or accept them all at once.</p>
 ${B&&B.msg?`<p class="${B.bad?'no':'ok'}" role="status">${esc(B.msg)}</p>`:''}
 <div class="bar-btns"><button data-act="aibatch" data-f="${f}" data-m="polish">Polish all remarks</button><button data-act="aibatch" data-f="${f}" data-m="rewrite">Rewrite all remarks</button>${ready?`<button class="p" data-act="aiacceptall" data-f="${f}">Accept all ${ready} suggestion${ready>1?'s':''}</button>`:''}</div>
 <p class="mu">Remarks with a suggestion waiting, or already accepted, are skipped. Nothing changes in a remark until you accept.</p>`}
function aiBatchPaint(){document.querySelectorAll('[data-aib]').forEach(el=>{const f=el.dataset.aib;el.innerHTML=aiBatchInner(f,T.aib&&T.aib.f===f?T.aib:null)})}
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function aiBatch(f,m){if(T.aib&&T.aib.running)return;const s=f==='subject'?T.subj:'',sid=aiSid(f),cls=S.acls;
 const todo=aiBoxes(f).filter(t=>f==='head'?!t.value.trim():t.value.trim().length>=3).map(t=>t.dataset.p).filter(p=>{const st=(T.ai||{})[aiKey(p,f,s)];return!st||!['ready','loading','done'].includes(st.status)});
 if(!todo.length){T.aib={f,msg:f==='head'?'Every pupil on this page already has a proprietress’s remark, or a draft waiting.':'There is nothing to polish: every remark on this page is empty, has a suggestion waiting, or was already accepted.'};return aiBatchPaint()}
 const B=T.aib={f,running:true,total:todo.length,done:0,ok:0,failed:0,stop:false,note:''};aiBatchPaint();
 const STOP={LIMIT_USER:1,LIMIT_DAY:1,DISABLED:1,NOT_CONFIGURED:1,UNAUTHORISED:1,LOCKED:1};let why='';
 for(const p of todo){if(B.stop){why='Stopped.';break}
  if(aiSid(f)!==sid||(f==='subject'&&T.subj!==s)||(f==='head'&&S.acls!==cls)||!aiField(p,f)){why='Stopped because you moved to another page.';break}
  touch();let r,tries=0;
  while(true){r=await aiRun(p,f,s,m);
   if(r.ok||!['QUOTA','TOO_FAST'].includes(r.code)||tries>=3||B.stop)break;
   tries++;B.note='The AI service asked us to slow down. Waiting '+(20*tries)+' seconds, then carrying on…';aiBatchPaint();await pause(20000*tries);B.note=''}
  B.done++;if(r.ok)B.ok++;else B.failed++;aiBatchPaint();
  if(!r.ok&&STOP[r.code]){why=r.error||'The AI editor stopped.';break}
  await pause(1200)}
 B.running=false;B.bad=!!why&&why!=='Stopped.';
 B.msg=(why?why+' ':'')+B.ok+' suggestion'+(B.ok===1?' is':'s are')+' ready to check'+(B.failed?'; '+B.failed+' remark'+(B.failed===1?'':'s')+' could not be done (the reason is under each one)':'')+'.';aiBatchPaint()}
function aiAcceptAll(f){const s=f==='subject'?T.subj:'',keys=Object.keys(T.ai||{}).filter(k=>T.ai[k].status==='ready'&&k.endsWith('|'+f+'|'+(s||'')));
 if(!keys.length||aiLocked(f))return;
 if(!confirm('Use the AI version for '+keys.length+' remark'+(keys.length>1?'s':'')+'? Please make sure you have read them. You can still change any remark afterwards.'))return;
 let n=0,skip=0;for(const k of keys){const p=k.split('|')[0];if(aiApplyKey(k,p,f,!!T.ai[k].editing,false))n++;else skip++}
 T.aib={f,msg:n+' remark'+(n===1?'':'s')+' updated.'+(skip?' '+skip+' skipped because the remark was changed after the AI read it: accept those one by one.':''),bad:false};aiBatchPaint()}
function logEvent(action,detail){try{Promise.resolve(sb.rpc('log_client_event',{p_action:action,p_detail:detail||null})).catch(()=>{})}catch(e){}}
async function logEventWait(action,detail){try{await Promise.race([Promise.resolve(sb.rpc('log_client_event',{p_action:action,p_detail:detail||null})),new Promise(r=>setTimeout(r,1500))])}catch(e){}}
const ALOG_LABEL={FEE_SET:'Set a fee',FEE_REMOVED:'Removed a fee from a term',FEES_COPIED:'Copied fees to another term',OLD_DEBT_ADDED:'Entered an old debt',OLD_DEBT_CANCELLED:'Cancelled an old debt',SIBLING_LINKED:'Linked brother or sister',SIBLING_UNLINKED:'Unlinked brother or sister',LEVY_PAID_SET:'Family levy paid before the portal',PROMOTION_DECIDED:'Decided promotion',BILLS_CREATED:'Created bills',BILL_CHANGED:'Changed a bill',DISCOUNT_SET:'Gave a discount',BILL_DELETED:'Deleted a bill',PAYMENT_RECEIVED:'Received a payment',RECEIPT_VOIDED:'Cancelled a receipt',FEES_MOVED:'Moved imported fees to another pupil',PURCHASE_RECORDED:'Received stock',SALE_RECORDED:'Sold from the store',ISSUE_RECORDED:'Issued from the store',ADJUST_RECORDED:'Corrected a stock count',STOCK_ENTRY_VOIDED:'Cancelled a stock entry',LOGIN:'Logged in',LOGOUT:'Logged out',IDLE_LOGOUT:'Logged out automatically (inactive)',ACCOUNT_CREATED:'Created an account',ACCOUNT_PASSWORD_RESET:'Reset a password',ACCOUNT_DELETED:'Deleted an account',ACCOUNT_RIGHTS_CHANGED:'Account rights changed',SCORES_ENTERED:'Entered or changed scores',SUBJECTS_CHANGED:'Changed subjects taken',PROGRESS_REMARKS_EDITED:'Edited Nursery subject remarks',REMARKS_EDITED:'Edited remarks or attendance',ADMIN_REMARK_OR_FEES_EDITED:'Edited proprietress’s remark or fees',CLASS_SUBMITTED:'Submitted the class results',CLASS_UNLOCKED:'Unlocked a class for corrections',PUPIL_ADDED:'Added pupils',PUPIL_DELETED:'Deleted a pupil permanently',PUPIL_DETAILS_EDITED:'Edited pupil details',PUPIL_NAME_CORRECTED:'Corrected a pupil’s name',PUPIL_PLACED_WAITING:'Placed pupils to wait for their teacher',PUPIL_ADMITTED:'Admitted pupils',PUPIL_REMOVED:'Removed pupils from a class',PIN_ISSUED:'Issued a parent PIN',PARENT_REPORT_OPENED:'A parent opened a report',PARENT_REPORT_VIEWED:'A parent opened a report with a PIN',PARENT_PIN_FAILED:'Failed parent PIN attempt',PUPIL_GENDER_SET:'Set a pupil’s gender',PUPIL_READMITTED:'Re-admitted a pupil by admission number',PUPIL_REACTIVATED:'Marked a pupil as attending again',PUPIL_DEACTIVATED:'Marked a pupil as no longer attending',AI_HEAD_REMARK_ACCEPTED:'Accepted an AI proprietress’s remark',AI_HEAD_REMARK_EDITED:'Edited, then used, an AI proprietress’s remark',AI_HEAD_REMARK_REJECTED:'Rejected an AI proprietress’s remark',REPORT_VIEWED:'Viewed a report card',REPORTS_PRINTED:'Printed class reports',CLASS_TEACHER_CHANGED:'Changed a class teacher',TERM_CREATED:'Created a term',ROSTER_LOCK_CHANGED:'Locked or unlocked the roster',TERM_DATES_CHANGED:'Changed term dates',SUBJECTS_EDITED:'Edited the subject list',REMARK_BANK_EDITED:'Edited the remark bank',SIGNATURE_CHANGED:'Changed the proprietress’s signature',TEACHER_SIGNATURE_UPDATED:'Teacher signature added or changed',AI_REQUEST:'Used the AI editor',AI_REQUEST_FAILED:'AI editor request failed',AI_SUGGESTION_ACCEPTED:'Accepted an AI suggestion',AI_SUGGESTION_EDITED:'Edited, then used, an AI suggestion',AI_SUGGESTION_REJECTED:'Rejected an AI suggestion',EXCEL_EXPORT:'Exported data to Excel',EXCEL_IMPORT:'Imported data from Excel',ACTIVITY_LOG_EXPORTED:'Exported the activity log',ACTIVITY_LOG_PURGED:'Cleared old activity log lines'};
const ALOG_CATS=[['session','Sign-ins'],['account','Accounts'],['results','Scores and results'],['remarks','Remarks'],['pupils','Pupils'],['roster','Roster'],['reports','Reports and PINs'],['settings','Settings'],['ai','AI editor'],['data','Excel'],['finance','Fees and receipts'],['store','Store']];
const alWhen=s=>s?new Date(s).toLocaleString('en-GB',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit'}):'';
const alTime=s=>s?new Date(s).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}):'';
const uaShort=u=>{if(!u)return'';const b=/SamsungBrowser\//.test(u)?'Samsung Internet':/OPR\/|Opera/.test(u)?'Opera':/Edg\//.test(u)?'Edge':/Firefox\/|FxiOS/.test(u)?'Firefox':/CriOS\//.test(u)?'Chrome':/Chrome\//.test(u)?'Chrome':/Safari\//.test(u)?'Safari':'Browser';
 const a=u.match(/Android ([\d.]+)(?:; ([^;)]+))?/),o=a?'Android '+a[1].split('.')[0]+(a[2]&&!/^(K|wv|Linux|U)$/.test(a[2].trim())?' ('+a[2].trim().replace(/ Build\/.*$/,'')+')':''):/iPhone/.test(u)?'iPhone':/iPad/.test(u)?'iPad':/Windows/.test(u)?'Windows':/Mac OS/.test(u)?'Mac':/CrOS/.test(u)?'Chromebook':/Linux/.test(u)?'Linux':'';
 return b+(o?' on '+o:'')+(/Mobile/.test(u)&&!/iPad|iPhone/.test(u)?' · phone':'')}
const PIN_WHY={wrong_pin:'wrong PIN',admission_number_not_found:'admission number not found',no_pin_issued:'no PIN issued for this pupil',pin_expired:'PIN expired',paused_after_5_wrong_pins:'paused after 5 wrong PINs',too_many_tries_from_device:'too many tries from this device',pin_or_number_badly_typed:'PIN or number badly typed'};
function alWhat(r){const d=r.detail||{},p=[],cls=r.class_id&&(D.classes||[]).find(c=>c.id===r.class_id),ses=r.session_id&&(D.sessions||[]).find(s=>s.id===r.session_id),nm=id=>id?((D.profiles||[]).find(x=>x.id===id)||{}).full_name||'a teacher':'nobody';
 if(r.entity==='pupil'&&r.entity_id&&(D.alNames||{})[r.entity_id])p.push(D.alNames[r.entity_id]);
 if(d.admission_no&&!p.some(x=>x.includes(d.admission_no)))p.push(d.admission_no);if(cls)p.push(clab(cls));if(ses)p.push(ses.term+' '+ses.year);
 if(d.email)p.push(d.email+(d.role?' ('+d.role+')':''));
 if(r.action==='CLASS_TEACHER_CHANGED')p.push(nm(d.from)+' → '+nm(d.to));if(r.action==='PUPIL_NAME_CORRECTED')p.push((d.from||'')+' → '+(d.to||''));
 if(d.reason)p.push(PIN_WHY[d.reason]||d.reason);if(d.wrong_in_a_row)p.push(d.wrong_in_a_row+' wrong in a row');if(r.action==='PUPIL_GENDER_SET')p.push((d.from||'blank')+' → '+(d.to||''));if(r.action==='PUPIL_READMITTED')p.push(d.status==='admitted'?'admitted straight away':'waiting for the class teacher');
 if(d.code)p.push('reason: '+d.code);if(d.model)p.push(d.model);if(d.fields)p.push('fields: '+d.fields.join(', '));
 if(d.count!=null)p.push(d.count+' item(s)');if(d.changes>1)p.push(d.changes+' changes'+(d.last_at?' until '+alTime(d.last_at):''));
 if(d.open!=null)p.push(d.open?'now unlocked':'now locked');if(d.older_than_days)p.push('older than '+d.older_than_days+' days: '+d.lines_removed+' lines');
 return p.join(' · ')}
function alQuery(){const A=S.al,day=(s,end)=>s?new Date(s+(end?'T23:59:59.999':'T00:00:00')).toISOString():null;let q2=sb.from('activity_log').select('*').order('at',{ascending:false}).order('id',{ascending:false});
 const f=day(A.from,false),t=day(A.to,true);if(f)q2=q2.gte('at',f);if(t)q2=q2.lte('at',t);if(A.user==='parents')q2=q2.is('user_id',null);else if(A.user)q2=q2.eq('user_id',A.user);if(A.cat)q2=q2.eq('category',A.cat);return q2}
async function alNames(rows){D.alNames=D.alNames||{};const ids=[...new Set(rows.filter(x=>x.entity==='pupil'&&x.entity_id).map(x=>x.entity_id))].filter(id=>!D.alNames[id]);
 for(let i=0;i<ids.length;i+=100){const p=await sb.from('pupils').select('id,full_name,admission_no').in('id',ids.slice(i,i+100));(p.data||[]).forEach(x=>{D.alNames[x.id]=x.full_name+' ('+x.admission_no+')'})}}
async function alLoad(more){const A=S.al=S.al||{from:'',to:'',user:'',cat:'',q:'',n:50,rows:null,more:false,err:'',sum:null};A.err='';
 try{const start=more&&A.rows?A.rows.length:0,r=await alQuery().range(start,start+A.n);if(r.error)throw r.error;
  const rows=r.data||[];A.more=rows.length>A.n;const page=rows.slice(0,A.n);A.rows=more&&A.rows?A.rows.concat(page):page;await alNames(A.rows);
  if(!more){const s=await sb.from('activity_log').select('action,user_id,category').gte('at',new Date(Date.now()-864e5).toISOString()).limit(1000);A.sum=s.data||[]}}
 catch(e){A.err=/does not exist|schema cache|activity_log/i.test(e.message||'')?'The activity log needs database updates 9 and 12. Run supabase/update-9-activity-log.sql, then update-12, once in Supabase, then reload this page.':(e.message||'The activity log could not be loaded.');A.rows=A.rows||[];A.sum=A.sum||[]}}
function alRows(){const A=S.al,q2=(A.q||'').toLowerCase();
 const rows=(A.rows||[]).filter(r=>!q2||((ALOG_LABEL[r.action]||r.action)+' '+(r.user_name||'')+' '+alWhat(r)).toLowerCase().includes(q2));
 return rows.length?rows.map(r=>`<tr><td style="white-space:nowrap">${esc(alWhen(r.at))}</td><td>${esc(r.user_name||'')}${r.user_role?` <span class="mu">(${esc(r.user_role)})</span>`:''}</td><td><b>${esc(ALOG_LABEL[r.action]||r.action)}</b></td><td class="mu">${esc(alWhat(r))}</td><td class="mu">${esc(r.ip||'')}${r.user_agent?'<br>'+esc(uaShort(r.user_agent)):''}</td></tr>`).join(''):'<tr><td colspan="5" class="mu">Nothing matches these filters.</td></tr>'}
function aActivity(){const A=S.al;if(!A||A.rows===null)return'<div class="card mu">Loading…</div>';
 const s=A.sum||[],tile=(l,v,sub)=>`<div class="tile"><div class="mu">${l}</div><div class="big">${v}</div><div class="mu">${sub||''}</div></div>`,users=new Set(s.filter(x=>x.user_id).map(x=>x.user_id)).size,cnt=a=>s.filter(x=>x.action===a).length;
 const who=[{v:'',t:'Everyone'},...(D.profiles||[]).map(p=>({v:p.id,t:p.full_name+' ('+(p.is_super?'super admin':p.role)+')'})),{v:'parents',t:'Parents (PIN)'}];
 return`<div class="card"><h2>Activity log</h2><p class="mu">Who did what, and when. Only the super admin and admin accounts can see this. It records actions, never the text of remarks or the scores themselves, and nobody can edit or delete lines. Closing the browser does not create a “logged out” line; the next login does. Parents appear as “Parent (PIN)”, with the device they used; failed PIN attempts show the admission number typed and why it failed (the PIN itself is never recorded).</p>${A.err?`<p class="no" role="alert">${esc(A.err)}</p>`:''}</div>
 ${A.err&&!(A.rows||[]).length?'':`<div class="stats">${tile('Actions, last 24 hours',s.length)}${tile('People active',users)}${tile('Logins',cnt('LOGIN'))}${tile('Classes submitted',cnt('CLASS_SUBMITTED'))}${tile('PINs issued',cnt('PIN_ISSUED'))}${tile('Parent report views',cnt('PARENT_REPORT_VIEWED'))}${tile('Failed parent PINs',cnt('PARENT_PIN_FAILED'),cnt('PARENT_PIN_FAILED')?'Type: Reports and PINs':'')}${tile('AI requests failed',cnt('AI_REQUEST_FAILED'),cnt('AI_REQUEST_FAILED')?'see the Details column':'')}</div>
 <div class="card"><div class="row"><div><label for="alf1">From</label><input id="alf1" type="date" data-ch="alf" data-k="from" value="${esc(A.from)}"></div><div><label for="alf2">To</label><input id="alf2" type="date" data-ch="alf" data-k="to" value="${esc(A.to)}"></div>
 <div><label for="alf3">Who</label><select id="alf3" data-ch="alf" data-k="user">${opts(who,A.user)}</select></div><div><label for="alf4">Type</label><select id="alf4" data-ch="alf" data-k="cat">${opts([{v:'',t:'Everything'}].concat(ALOG_CATS.map(c=>({v:c[0],t:c[1]}))),A.cat)}</select></div>
 <div><label for="alq">Search these results</label><input id="alq" data-in="alq" value="${esc(A.q)}" placeholder="name, class, action…"></div></div>
 <p><button data-act="alrefresh">Refresh</button> <button data-act="alexport">Export to Excel</button> ${ME.is_super?'<button data-act="alpurge">Clear lines older than 1 year…</button>':''}</p>
 <div class="scroll"><table><tr><th>When</th><th>Who</th><th>What</th><th>Details</th><th>Device</th></tr><tbody id="altbody">${alRows()}</tbody></table></div>${A.more?'<p><button data-act="almore">Load more</button></p>':''}</div>`}`}
const genSel=(p,dis)=>`<select data-ch="gender" data-id="${p.id}" ${dis?'disabled':''} aria-label="Gender of ${esc(p.full_name)}" class="${p.gender?'':'bad'}"><option value="" ${p.gender?'disabled':''}>Choose…</option><option ${p.gender==='Male'?'selected':''}>Male</option><option ${p.gender==='Female'?'selected':''}>Female</option></select>`;
const GEN={m:'Male',male:'Male',boy:'Male',f:'Female',female:'Female',girl:'Female'};
function parsePupilLines(text){const names=[],dobs=[],genders=[];for(const ln of text.split('\n').map(x=>x.trim()).filter(Boolean)){
 const parts=ln.split(',').map(x=>x.trim());let g='',dob='';
 if(parts.length>1&&GEN[parts[parts.length-1].toLowerCase()])g=GEN[parts.pop().toLowerCase()];
 if(parts.length>1){const d=pd(parts[parts.length-1]);if(d){dob=d;parts.pop()}else if(/\d/.test(parts[parts.length-1]))throw new Error('Check the date of birth on this line: '+ln+' (use dd/mm/yyyy)')}
 const name=parts.join(', ').trim();if(!name)throw new Error('A name is missing on this line: '+ln);
 if(!g)throw new Error('Add the gender (M or F) at the end of this line: '+ln);
 names.push(name);dobs.push(dob);genders.push(g)}return{names,dobs,genders}}
// parents: leave the report (clears it from the screen); the phone's back button does the same
function leaveParent(msg,again){S.reps=[];S.exp=null;S.view='login';S.msg=msg;S.bad=false;const h=S.hist;S.hist=false;render();window.scrollTo(0,0);
 if(again){const a=document.getElementById('pa');if(a)a.focus()}if(h){S.skipPop=true;try{history.back()}catch(e){S.skipPop=false}}}
window.addEventListener('popstate',()=>{if(S.skipPop){S.skipPop=false;return}if(S.view==='report'&&S.from==='parent'){S.hist=false;leaveParent('Enter the next child’s admission number and PIN.',true)}});
/* ---------- repeat-safe actions ----------
   A one-time number goes with each "add pupils" request. The same number is reused while the same list is being
   retried, so a double tap or a retry after a lost reply adds the pupils only once (database update 13). */
const newId=()=>{try{if(crypto.randomUUID)return crypto.randomUUID()}catch(e){}const b=new Uint8Array(16);crypto.getRandomValues(b);b[6]=b[6]&15|64;b[8]=b[8]&63|128;const h=[...b].map(x=>x.toString(16).padStart(2,'0')).join('');return h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20)};
const REQ={};function reqFor(slot,content){if(!REQ[slot]||REQ[slot].k!==content)REQ[slot]={k:content,id:newId()};return REQ[slot].id}
async function addPupilsOnce(slot,args){const content=JSON.stringify(args),id=reqFor(slot,content);
 let r=await sb.rpc('add_pupils',{...args,p_req:id});
 if(r.error&&/p_req|function public\.add_pupils|could not find the function/i.test(r.error.message||'')){r=await sb.rpc('add_pupils',args)}   // database update 13 not run yet
 if(r.error){S.msg=r.error.message;S.bad=true;render();throw r.error}
 delete REQ[slot];return r.data}
const sameText=(a,b)=>String(a||'').trim().toLowerCase()===String(b||'').trim().toLowerCase();
const isDup=e=>/duplicate key|unique|23505/i.test((e&&(e.message||e.code))||'');
const ACT={
 oneview(b){T.one=b.dataset.v==='1';render()},
 onemove(b){const list=S.tab==='prog'?T.d.pupils.filter(p=>T.d.E[p.id+'|'+T.subj]):T.d.pupils,i=list.findIndex(p=>p.id===T.cur),nx=list[i+Number(b.dataset.d)];if(nx){T.cur=nx.id;render();oneTop()}},
 onejumpto(b){T.cur=b.dataset.p;render();oneTop()},
 rview(b){S.paper=b.dataset.v==='paper';render();window.scrollTo(0,0)},
 docback(){const b=(S.doc&&S.doc.back)||{view:'admin'};S.view=b.view;if(b.tab)S.tab=b.tab;render();window.scrollTo(0,0)},
 async rosterprint(){await rosterDoc(S.rs.to,val('rpsc')||'all')},
 menu(b){const h=$('header.top'),o=h.classList.toggle('open');b.setAttribute('aria-expanded',o?'true':'false')},
 async login(){const {error}=await sb.auth.signInWithPassword({email:val('e'),password:$('#pw').value});if(error)return flash('Login failed: '+error.message,true);S.msg='';logEvent('LOGIN');await boot()},
 async logout(why){if(Object.keys(PEND).length&&!(await flushSaves(4000))&&why!=='idle'&&!confirm('Some typing has not been saved yet (no internet?). Log out anyway and lose it?'))return;if(ME)await logEventWait(why==='idle'?'IDLE_LOGOUT':'LOGOUT');await sb.auth.signOut();ME=null;D={};T={};S={view:'login',msg:''};render()},
 toparent(){S.view='parent';S.msg='';render()},
 async tab(b){S.tab=b.dataset.t;S.msg='';T.rn=null;if(S.tab==='activity'&&ME.role==='admin'){if(!S.al||S.al.rows===null)render();await alLoad(false)}if(S.tab==='teachers'&&ME.role==='admin'){try{const r=await sb.rpc('activity_last_seen');D.seen=Object.fromEntries((r.data||[]).map(x=>[x.user_id,x.last_at]))}catch(e){}}if(S.tab==='roster'&&ME.role==='admin')await rsInit();if(S.tab==='testi'&&ME.role==='admin')await tsLoad();if(S.tab==='analytics'&&ME.role==='admin'&&(!D.an||D.an.cls.id!==S.an.cls||D.an.sid!==S.an.sid))await anLoad();render()},
 async pw(){const p=await askPassword('Type your new password.');if(!p)return;if(p.length<10)return flash('Password must be at least 10 characters.',true);const {error}=await sb.auth.updateUser({password:p});flash(error?error.message:'Password changed.',!!error)},
 async claim(){flash('Only the super admin assigns class teachers. Ask the super admin.',true)},
 async setterm(){localStorage.setItem('sid',val('ts'));await tInit();flash('Term set.')},
 async addpupils(){let r;try{r=parsePupilLines($('#nm').value)}catch(e){return flash(e.message,true)}if(!r.names.length)return;
  const n=await addPupilsOnce('t|'+D.my.id+'|'+T.sid,{c:D.my.id,s:T.sid,names:r.names,dobs:r.dobs,genders:r.genders});await tInit();flash((n==null?r.names.length:n)+' pupil(s) added.')},
 rnstart(b){const p=[...T.d.pupils,...(T.d.pending||[])].find(x=>x.id===b.dataset.id);if(!p||locked())return;T.rn={id:p.id,v:p.full_name};render();const el=document.getElementById('rnv');if(el){el.focus();el.select()}},
 rncancel(){T.rn=null;render()},
 async rnsave(){const r=T.rn;if(!r||locked())return;const v=String(r.v||'').replace(/\s+/g,' ').trim(),p=[...T.d.pupils,...(T.d.pending||[])].find(x=>x.id===r.id);if(!p)return;
  if(v===p.full_name){T.rn=null;return render()}
  if(v.length<2||v.length>120||!/^\p{L}[\p{L} .'’-]*$/u.test(v)||!/\p{L}\p{L}/u.test(v))return flash('A name may contain only letters, spaces, hyphens, apostrophes and full stops (2 to 120 characters).',true);
  if(T.d.pupils.some(x=>x.id!==p.id&&x.full_name.toLowerCase()===v.toLowerCase())&&!confirm('Another pupil in this class already has the name “'+v+'”. Save anyway?'))return;
  const name=await q(sb.rpc('rename_pupil',{p_pupil:p.id,p_session:T.sid,p_name:v}));p.full_name=name;T.rn=null;S.msg='Name corrected: '+name;S.bad=false;render()},
 async rmpupil(b){if(!confirm('Remove this pupil from this term’s class list?'))return;await q(sb.from('roster').update({status:'removed'}).eq('pupil_id',b.dataset.id).eq('session_id',T.sid).eq('class_id',D.my.id));await tInit();render()},
 async admit(b){await q(sb.from('roster').update({status:'admitted'}).eq('pupil_id',b.dataset.id).eq('session_id',T.sid).eq('class_id',D.my.id));await tInit();flash('Pupil admitted to your class.')},
 async pooladmit(b){const r=await sb.rpc('admit_from_pool',{p_pupil:b.dataset.id,p_session:T.sid});if(r.error){await tInit();return flash(r.error.message,true)}await tInit();flash('Admitted to your class.')},
 async admitall(){await q(sb.from('roster').update({status:'admitted'}).eq('session_id',T.sid).eq('class_id',D.my.id).eq('status','pending'));await tInit();flash('All waiting pupils admitted.')},
 pickSubj(b){T.subj=b.dataset.s;render()},
 async allsubs(){if(T.busyAll)return;const d=T.d,rows=[];d.subjects.forEach(x=>d.pupils.forEach(p=>{if(!d.E[p.id+'|'+x.id])rows.push({pupil_id:p.id,subject_id:x.id,session_id:T.sid})}));if(!rows.length)return;
  if(!confirm('Tick all '+d.subjects.length+' subjects for all '+d.pupils.length+' pupils? You can untick any pupil afterwards.'))return;
  T.busyAll=1;document.querySelectorAll('[data-act="allsub"],[data-act="allsubs"]').forEach(x=>x.disabled=true);
  try{for(let i=0;i<rows.length;i+=500)await q(sb.from('pupil_subjects').upsert(rows.slice(i,i+500),{onConflict:'pupil_id,subject_id,session_id',ignoreDuplicates:true}));await tInit();flash('Every subject is now ticked for every pupil.')}
  catch(e){try{await tInit();render()}catch(e2){}}
  finally{T.busyAll=0}},
 async allsub(b){if(T.busyAll)return;T.busyAll=1;document.querySelectorAll('[data-act="allsub"]').forEach(x=>x.disabled=true);
  try{const s=b.dataset.s,rows=T.d.pupils.filter(p=>!T.d.E[p.id+'|'+s]).map(p=>({pupil_id:p.id,subject_id:s,session_id:T.sid}));
   if(rows.length)await q(sb.from('pupil_subjects').upsert(rows,{onConflict:'pupil_id,subject_id,session_id',ignoreDuplicates:true}));await tInit();render()}
  catch(e){try{await tInit();render()}catch(e2){}}
  finally{T.busyAll=0}},
 async submit(){if(!confirm('Submit results to the admin? You will not be able to edit afterwards.'))return;await q(sb.rpc('submit_class',{c:D.my.id,s:T.sid}));await tInit();flash('Results submitted to admin.')},
 async unlock(){await q(sb.from('submissions').update({status:'draft'}).eq('class_id',S.acls).eq('session_id',S.asid));await aLoad();flash('Unlocked. The teacher can edit again.')},
 async viewrep(b){const r=await q(sb.rpc('admin_report',{p:b.dataset.id,s:S.asid}));logEvent('REPORT_VIEWED',{pupil_id:b.dataset.id,session_id:S.asid,class_id:S.acls});S.reps=[r];S.exp=null;S.from='admin';S.view='report';render()},
 async printall(){const d=D.a,ses=D.sessions.find(x=>x.id===S.asid);const ids=d.pupils.filter(p=>!pstat(d,p,ctxFor(d,ses)).miss.length).map(p=>p.id);
  S.reps=await Promise.all(ids.map(id=>q(sb.rpc('admin_report',{p:id,s:S.asid}))));logEvent('REPORTS_PRINTED',{count:ids.length,session_id:S.asid,class_id:S.acls});S.exp=null;S.from='admin';S.view='report';render()},
 async pin(b){const id=b.dataset.id,days=Number($('#d'+id).value),pin=await q(sb.rpc('issue_pin',{p:id,s:S.asid,days}));S.pin={id,pin,exp:Date.now()+days*864e5};render()},
 async parentgo(){const r=await q(sb.rpc('parent_report',{adm:val('pa'),pin:val('pp')}));if(!r.ok)return flash(r.error,true);S.reps=[r.report];S.exp=r.expires_at;S.from='parent';S.pv=S.view;S.view='report';S.msg='';try{history.pushState({rep:1},'');S.hist=true}catch(e){}render();window.scrollTo(0,0)},
 back(){if(S.from==='parent')return ACT.pnext();S.view='admin';render()},
 pnext(){leaveParent('Enter the next child’s admission number and PIN.',true)},
 pexit(){leaveParent('You have left the report. Thank you.',false)},
 print(){window.print()},
 async addsub(b){const sec=b.dataset.sec,n=val('ns'+sec);if(!n)return;const mx=Math.max(0,...D.allsub.filter(s=>s.section===sec).map(s=>s.sort));
  if(D.allsub.some(s=>s.section===sec&&sameText(s.name,n)))return flash('“'+n+'” is already a '+sec+' subject. Switch it on in the list if it is off.',true);
  const r=await sb.from('subjects').insert({section:sec,name:n,sort:mx+1});if(r.error&&!isDup(r.error))return q(Promise.resolve(r));await aInit();flash(r.error?'“'+n+'” was already added.':'Subject added.')},
 async mkaccount(){try{await api({action:'create',full_name:val('tn'),email:val('te'),password:val('tp'),role:val('tr')});D.profiles=await q(sb.from('profiles').select('*').order('full_name'));flash('Account created.')}catch(e){flash(e.message,true)}},
 async resetpw(b){const p=D.profiles.find(x=>x.id===b.dataset.id),pw=await askPassword('New password for '+(p?p.full_name:'this account')+'.');if(!pw)return;
  try{await api({action:'reset',user_id:b.dataset.id,password:pw});flash('Password reset. Give the person the new password.')}catch(e){flash(e.message,true)}},
 async delaccount(b){const p=D.profiles.find(x=>x.id===b.dataset.id);if(!p||!confirm('Permanently delete the account of '+p.full_name+' ('+p.email+')? They will no longer be able to log in. This cannot be undone.'))return;
  try{await api({action:'delete',user_id:p.id});D.profiles=D.profiles.filter(x=>x.id!==p.id);D.classes.forEach(c=>{if(c.teacher_id===p.id)c.teacher_id=null});flash('Account deleted.')}catch(e){flash(e.message,true)}},
 async addterm(){const y=val('ny');if(!y)return;const id=await q(sb.rpc('ensure_session',{y,t:val('nt')}));await aInit();
  const me=D.sessions.find(s=>s.id===id),prev=me&&chron().filter(s=>s.year===me.year&&s.term<me.term&&s.id!==id).pop();
  if(prev&&confirm('Carry all pupils from '+prev.term+' '+prev.year+' into '+me.term+' '+me.year+' now? They stay in the same classes for the whole session.')){const n=await carryForward(prev.id,id);return flash('Term added. '+n+' pupils carried forward into the same classes.')}
  flash('Term added.'+(me&&me.term==='1st Term'?' Open the School roster tab to promote or repeat pupils into it.':''))},
 async rsCarry(){const n=await carryForward(S.rs.from,S.rs.to);await aOver();await rsLoad();flash(n+' pupil(s) carried forward into the same classes.')},
 async fixtext(b){const f=b.closest('.chk').previousElementSibling;f.value=autoFix(f.value);f.dispatchEvent(new Event('input',{bubbles:true}))},
 async export(){try{await exportAll()}catch(e){flash(e.message,true)}},
 async template(){try{await makeTemplate()}catch(e){flash(e.message,true)}},
 async runimport(){try{await runImport()}catch(e){flash(e.message,true)}},
 async anmode(b){S.an.mode=b.dataset.m;if(S.an.mode==='pupil'&&D.an&&!D.an.nur&&S.an.pid&&(!D.anP||D.anP.pid!==S.an.pid))await anPupLoad(S.an.pid);render()},
 async tsopen(b){S.ts.pid=b.dataset.id;render();const f=document.getElementById('tsform');if(f&&f.scrollIntoView)f.scrollIntoView({behavior:'smooth',block:'start'})},
 async tssave(b){if(await tsSave(b.dataset.id)){flash('Details saved.')}},
 async tsissue(b){const pid=b.dataset.id,T=D.ts,p=T.pupils.find(x=>x.id===pid);const t0=await tsSave(pid);if(!t0)return;
  if(!t0.state_origin||!t0.lga||!t0.conduct)return flash('Please fill in the state of origin, local government area and the conduct note first.',true);
  if(!t0.ref){const d=val('tsdate')||new Date().toISOString().slice(0,10);const r=await sb.rpc('issue_testimonial',{p_pupil:pid,p_session:T.sid,p_date:d});if(r.error)return flash(r.error.message,true);
   T.tm[pid]=Object.assign({},t0,{ref:r.data.ref,issued_on:r.data.issued_on})}
  openDoc('Testimonial',testiHTML(p,T.tm[pid],T))},
 async tsprintall(){const T=D.ts,ps=T.pupils.filter(p=>(T.tm[p.id]||{}).ref);if(!ps.length)return;openDoc('Testimonials',ps.map(p=>testiHTML(p,T.tm[p.id],T)).join(''))},
 async anprint(b){const h=anPrintHTML(b.dataset.w);if(h)openDoc('Analytics',h)},
 async delpupil(b){const p=D.a.pupils.find(x=>x.id===b.dataset.id);if(!p)return;
  if((await feeKept([p.id])).size)return flash(keptMsg(p.full_name),true);
  if(!confirm('Permanently delete '+p.full_name+' with all scores, remarks and PINs in every term? This cannot be undone. Export to Excel first if you may need the data.'))return;
  const r=await sb.from('pupils').delete().eq('id',p.id);if(r.error)return flash(/foreign key|violates/i.test(r.error.message)?keptMsg(p.full_name):r.error.message,true);
  D.an=null;await aLoad();flash(p.full_name+' deleted.')},
 async delclass(){const c=D.classes.find(x=>x.id===S.acls),n=D.a.pupils.length;
  if((prompt('This permanently deletes all '+n+' pupils in '+clab(c)+' (for this term) with their scores, remarks, PINs, submission status and signature, and wipes those pupils from every other term too. Export to Excel first.\n\nType DELETE to confirm:')||'').trim()!=='DELETE')return flash('Nothing was deleted.');
  await q(sb.from('submissions').delete().eq('class_id',c.id).eq('session_id',S.asid));await q(sb.from('teacher_signatures').delete().eq('class_id',c.id).eq('session_id',S.asid));
  const all=(await q(sb.from('roster').select('pupil_id').eq('class_id',c.id).eq('session_id',S.asid))).map(x=>x.pupil_id),kept=await feeKept(all),del=all.filter(id=>!kept.has(id));
  for(let i=0;i<del.length;i+=100)await q(sb.from('pupils').delete().in('id',del.slice(i,i+100)));D.an=null;await aLoad();
  flash(clab(c)+' cleared for this term: '+del.length+' pupils deleted.'+(kept.size?' '+kept.size+' pupil'+(kept.size>1?'s were':' was')+' kept because they have fee receipts or old debts on record; remove them from the class list instead.':''),!!kept.size)},
 async openclass(b){S.acls=b.dataset.id;await aLoad();render();window.scrollTo(0,document.body.scrollHeight>0?400:0)},
 async refresh(){await aInit();flash('Refreshed.')},
 async alrefresh(){S.al.rows=null;render();await alLoad(false);render()},
 async almore(){await alLoad(true);render()},
 async alexport(){try{await loadXLSX();const A=S.al;flash('Preparing the Excel file…');const rows=await fetchAll(()=>alQuery());await alNames(rows);
   const data=rows.map(r=>({When:alWhen(r.at),Who:r.user_name||'',Role:r.user_role||'',What:ALOG_LABEL[r.action]||r.action,Code:r.action,Type:r.category,Details:alWhat(r),'Device address':r.ip||'',Browser:uaShort(r.user_agent)}));
   const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(data),'Activity');XLSX.writeFile(wb,'Comence_Activity_Log_'+new Date().toISOString().slice(0,10)+'.xlsx');logEvent('ACTIVITY_LOG_EXPORTED',{count:data.length});flash('Activity log downloaded: '+data.length+' lines.')}catch(e){flash(e.message,true)}},
 async alpurge(){if(!ME.is_super)return;if(!confirm('Permanently clear activity log lines older than 1 year? The clearing itself is recorded.'))return;const n=await q(sb.rpc('purge_activity_log',{days:365}));await alLoad(false);flash(n+' old lines cleared.')},
 async rsToggle(){const s=D.sessions.find(x=>x.id===S.rs.to),was=!!s.roster_open;await q(sb.from('sessions').update({roster_open:!was}).eq('id',s.id));await aInit();await rsLoad();flash(was?'Roster locked.':'Roster unlocked: class teachers can now add and admit pupils.')},
 async rsApply(){const R=S.rs;if(rsMode()!=='promote')return flash('Promotion is done into the 1st Term of a new session. Choose that term and the last term of the previous session.',true);
  if(!ME.is_super)return flash('Only the super admin can promote pupils.',true);
  const placed=new Set(D.rs.to.filter(x=>x.status!=='removed').map(x=>x.pupil_id)),ids=Object.keys(R.mv).filter(k=>R.mv[k]&&!placed.has(k));
  const pm=new Map((D.rs.prom||[]).map(x=>[x.pupil_id,x])),todo=ids.filter(k=>!pm.has(k)||pm.get(k).decision!==R.mv[k]||R.pl[k]);
  if(!todo.length)return flash('Nothing new to save.',true);
  if(!confirm('Save '+todo.length+' decision(s) for '+termLab(R.to)+'?'))return;
  let n=0;for(let i=0;i<todo.length;i+=200){const part=todo.slice(i,i+200);n+=await q(sb.rpc('set_promotions',{p_from:R.from,p_to:R.to,p_pupils:part,p_decisions:part.map(k=>R.mv[k]),p_classes:part.map(k=>R.pl[k]||null)}))}
  await aOver();await rsLoad();flash(n+' decision(s) saved. Promoted and repeating pupils now wait for a class teacher of their new class to admit them (unlock the roster so teachers can).')},
 async ralook(){const R=S.rs,text=$('#radm').value,list=[...new Set(text.split(/[\n,;]+/).map(x=>x.replace(/\s+/g,'').toUpperCase()).filter(Boolean))].slice(0,100);
  R.ra={text,cls:(R.ra||{}).cls||'',admit:!!(R.ra||{}).admit};if(!list.length)return flash('Type at least one admission number.',true);
  const ps=await q(sb.from('pupils').select('id,admission_no,full_name,gender,active').in('admission_no',list)),ids=ps.map(x=>x.id);
  const ro=ids.length?await q(sb.from('roster').select('pupil_id,session_id,class_id,status').in('pupil_id',ids)):[],order=chron().map(x=>x.id);
  R.ra.rows=list.map(adm=>{const p=ps.find(x=>x.admission_no===adm),mine=p?ro.filter(x=>x.pupil_id===p.id):[];
   const last=mine.filter(x=>x.session_id!==R.to).sort((a,b)=>order.indexOf(b.session_id)-order.indexOf(a.session_id))[0];
   return{adm,p,last,now:mine.find(x=>x.session_id===R.to)}});
  if(!R.ra.cls){const f=R.ra.rows.find(x=>x.last);if(f)R.ra.cls=f.last.class_id}
  S.msg='';render()},
 async readmit(){const R=S.rs,RA=R.ra;if(!RA||!RA.rows)return;const c=val('rrc'),admit=$('#radmit').checked;RA.cls=c;RA.admit=admit;
  if(!c)return flash('Choose the class to re-admit into.',true);
  const adms=RA.rows.filter(x=>x.p&&!(x.now&&x.now.status!=='removed')).map(x=>x.adm);if(!adms.length)return;
  const cname=clab(D.classes.find(x=>x.id===c));
  if(!confirm('Re-admit '+adms.length+' pupil'+(adms.length>1?'s':'')+' into '+cname+' for '+(x=>x?x.term+' '+x.year:'this term')(D.sessions.find(x=>x.id===R.to))+(admit?', admitted straight away':', waiting for the class teacher to admit them')+'?'))return;
  const r=await q(sb.rpc('readmit_pupils',{p_adm:adms,p_class:c,p_session:R.to,p_admit:admit}));
  const sk=(r.skipped||[]).map(x=>x.admission_no+': '+x.reason).join(' ');R.ra=null;await aOver();await rsLoad();
  flash((r.placed||[]).length+' pupil'+((r.placed||[]).length===1?'':'s')+' re-admitted into '+cname+(admit?'.':', waiting for the class teacher to admit them (unlock the roster so the teacher can).')+(sk?' Not re-admitted: '+sk:''),!!sk&&!(r.placed||[]).length)},
 async rsadd(){let r;try{r=parsePupilLines($('#rnm').value)}catch(e){return flash(e.message,true)}if(!r.names.length)return;
  const c=val('rac'),n=await addPupilsOnce('a|'+c+'|'+S.rs.to,{c,s:S.rs.to,names:r.names,dobs:r.dobs,genders:r.genders});await aOver();await rsLoad();flash((n==null?r.names.length:n)+' pupil(s) added and waiting for the class teacher to admit them.')},
 async rsadmitc(b){await q(sb.from('roster').update({status:'admitted'}).eq('session_id',S.rs.to).eq('class_id',b.dataset.id).eq('status','pending'));await aOver();await rsLoad();flash('Waiting pupils admitted.')},
 async aigo(b){const {p,f,s,m}=b.dataset,key=aiKey(p,f,s);T.ai=T.ai||{};if(aiLocked(f))return;const cur=T.ai[key];if(cur&&cur.status==='loading')return;if(cur&&cur.status==='ready')aiDecide(key,'rejected');   // "Polish again": the earlier suggestion is recorded as not used
  await aiRun(p,f,s,m)},
 async aibatch(b){if(aiLocked(b.dataset.f))return;if(oneMode()){T.one=false;render();flash('Showing the whole list so the AI can work through every pupil.')}await aiBatch(b.dataset.f,b.dataset.m)},
 aistop(){if(T.aib)T.aib.stop=true},
 aiacceptall(b){aiAcceptAll(b.dataset.f)},
 aiaccept(b){aiApply(b,false)},
 aiuse(b){aiApply(b,true)},
 aiedit(b){const key=aiKey(b.dataset.p,b.dataset.f,b.dataset.s),st=T.ai[key];if(st&&st.status==='ready'){st.editing=true;aiPaintKey(key)}},
 aicancel(b){const key=aiKey(b.dataset.p,b.dataset.f,b.dataset.s),st=T.ai[key];if(st&&st.status==='ready'){st.editing=false;st.edit=st.sug;aiPaintKey(key)}},
 aireject(b){const key=aiKey(b.dataset.p,b.dataset.f,b.dataset.s);aiDecide(key,'rejected');delete T.ai[key];aiPaintKey(key)},
 async aitest(){const out=document.getElementById('aitestout');if(out)out.textContent='Testing…';
  try{const s=await aiCall({action:'status'}),r=await aiCall({action:'selftest'});
   const lines=['Switched on (AI_EDITOR_ENABLED): '+(s&&s.enabled?'yes':'NO'),'Key and model set up: '+(s&&s.configured?'yes':'NO'),r.ok?('Test edit worked with model '+r.model+' in '+r.ms+' ms. Sample in: “'+r.sample_in+'” Sample out: “'+r.sample_out+'”'):('Test failed ('+(r.code||'error')+'): '+(r.hint||r.error||'no detail'))];
   if(out)out.innerHTML=lines.map(x=>'<p>'+esc(x)+'</p>').join('')}catch(e){if(out)out.textContent='The test could not run: '+e.message}},
 async sign(){const n=val('sgn');if(!n)return flash('Type the name to sign with.',true);await q(sb.from('teacher_signatures').upsert({class_id:D.my.id,session_id:T.sid,typed_name:n},{onConflict:'class_id,session_id'}));await tInit();flash('Signed.')},
 async rmsig(){await q(sb.from('teacher_signatures').update({image:null}).eq('class_id',S.acls).eq('session_id',S.asid));await aLoad();flash('Signature image removed.')},
 async rmpsig(){await q(sb.from('settings').delete().eq('key','proprietress_signature'));D.psig='';flash('Signature removed.')},
 async addbank(b){const k=b.dataset.k,t=val('nb'+k);if(!t)return;const mx=Math.max(0,...D.bank.filter(x=>x.kind===k).map(x=>x.sort));
  if(D.bank.some(x=>x.kind===k&&sameText(x.text,t)))return flash('That remark is already in the bank.',true);
  const r=await sb.from('remark_bank').insert({kind:k,text:t,band:val('nbb'+k)||null,sort:mx+1});if(r.error&&!isDup(r.error))return q(Promise.resolve(r));D.bank=await q(sb.from('remark_bank').select('*').order('sort'));flash(r.error?'That remark was already added.':'Remark added.')},
 async suggest(b){const kind=b.dataset.kind,te=kind==='teacher',d=te?T.d:D.a,sid=te?T.sid:S.asid,f=te?'teacher_remark':'head_remark',rows=[],used={};
  d.pupils.forEach(p=>{const r=d.R[p.id]||{};if(r[f])return;const a=avgOf(d,p);if(a==null)return;const g=grade(num(a)),list=(D.bank||[]).filter(x=>x.kind===kind&&x.active&&x.band===g).sort((x,y)=>x.sort-y.sort);
   if(!list.length)return;used[g]=(used[g]||0)+1;const opt=list[(used[g]-1)%list.length],txt=personalise(opt.text,p);rows.push({pupil_id:p.id,session_id:sid,[f]:txt});(d.R[p.id]=d.R[p.id]||{pupil_id:p.id})[f]=txt});
  if(!rows.length)return flash('Nothing to suggest: pupils need scores first, or already have remarks.',true);
  await q(sb.from('remarks').upsert(rows,{onConflict:'pupil_id,session_id'}));flash(rows.length+' remark(s) filled in. You can edit any of them.')}
};
const CH={
 async enrol(t){const k=t.dataset.p+'|'+t.dataset.s;T.busy=T.busy||{};if(T.busy[k]){t.checked=!t.checked;return}T.busy[k]=1;t.disabled=true;
  try{if(t.checked){await q(sb.from('pupil_subjects').upsert({pupil_id:t.dataset.p,subject_id:t.dataset.s,session_id:T.sid},{onConflict:'pupil_id,subject_id,session_id',ignoreDuplicates:true}));T.d.E[k]=1}
   else{await q(sb.from('scores').delete().eq('pupil_id',t.dataset.p).eq('subject_id',t.dataset.s).eq('session_id',T.sid));await q(sb.from('progress_remarks').delete().eq('pupil_id',t.dataset.p).eq('subject_id',t.dataset.s).eq('session_id',T.sid));await q(sb.from('pupil_subjects').delete().eq('pupil_id',t.dataset.p).eq('subject_id',t.dataset.s).eq('session_id',T.sid));delete T.d.E[k];delete T.d.Sc[k];delete T.d.PR[k]}}
  catch(e){try{await tInit();render()}catch(e2){}}      // the message is already showing; reload so the ticks show what is really saved
  finally{delete T.busy[k];t.disabled=false}},
 subj(t){T.subj=t.value;render()},
 onejump(t){T.cur=t.value;render();oneTop()},
 async beh(t){const p=t.dataset.p,r=T.d.R[p]=T.d.R[p]||{pupil_id:p},b=r.behaviour=r.behaviour||{};b[t.dataset.k]=t.value;
  await q(sb.from('remarks').upsert({pupil_id:p,session_id:T.sid,behaviour:b},{onConflict:'pupil_id,session_id'}))},
 async asid(t){S.asid=t.value;await aLoad();render()},async acls(t){S.acls=t.value;await aLoad();render()},
 async subname(t){await q(sb.from('subjects').update({name:t.value.trim()}).eq('id',t.dataset.id))},
 async subact(t){await q(sb.from('subjects').update({active:t.checked}).eq('id',t.dataset.id))},
 async assign(t){if(!ME.is_super)return flash('Only the super admin assigns class teachers.',true);await q(sb.from('classes').update({teacher_id:t.value||null}).eq('id',t.dataset.id));const c=D.classes.find(x=>x.id===t.dataset.id);if(c)c.teacher_id=t.value||null;render()},
 async resume(t){await q(sb.from('sessions').update({resume_date:t.value||null}).eq('id',t.dataset.id));const s=D.sessions.find(x=>x.id===t.dataset.id);if(s)s.resume_date=t.value||null;render()},
 async xlfile(t){if(!t.files[0])return;try{const r=await parseImport(t.files[0]);S.im=r;S.imKeys=r.keys;render()}catch(e){flash(e.message,true)}},
 async tssid(t){S.ts.sid=t.value;S.ts.pid='';D.ts=null;render();await tsLoad();render()},
 async an(t){S.an[t.dataset.k]=t.value;if(t.dataset.k==='cls'||t.dataset.k==='sid'){if(t.dataset.k==='cls')S.an.pid='';await anLoad()}else if(t.dataset.k==='pid'&&D.an&&!D.an.nur)await anPupLoad(t.value);render()},
 async alf(t){S.al[t.dataset.k]=t.value;S.al.rows=null;render();await alLoad(false);render()},
 async admdate(t){const p=(D.a.pupils||[]).find(x=>x.id===t.dataset.id),v=t.value||null;const r=await sb.from('pupils').update({admitted_on:v}).eq('id',t.dataset.id);if(r.error)return flash(/admitted_on/.test(r.error.message)?'The admission date needs database update 15. Run it in Supabase, then try again.':r.error.message,true);if(p)p.admitted_on=v;flash('Date admitted saved'+(p?' for '+p.full_name:'')+'.')},
 async gender(t){if(!t.value)return;const sid=S.view==='admin'?S.asid:T.sid,list=S.view==='admin'?D.a.pupils:T.d.pupils,p=list.find(x=>x.id===t.dataset.id);
  const g=await q(sb.rpc('set_pupil_gender',{p_pupil:t.dataset.id,p_session:sid,p_gender:t.value}));if(p)p.gender=g;flash('Gender saved'+(p?' for '+p.full_name:'')+'.');render()},
 async dob(t){await q(sb.from('pupils').update({dob:t.value||null}).eq('id',t.dataset.id));const p=T.d.pupils.find(x=>x.id===t.dataset.id);if(p)p.dob=t.value||null},
 async endd(t){await q(sb.from('sessions').update({end_date:t.value||null}).eq('id',t.dataset.id));const s=D.sessions.find(x=>x.id===t.dataset.id);if(s)s.end_date=t.value||null;render()},
 async rostopen(t){await q(sb.from('sessions').update({roster_open:t.checked}).eq('id',t.dataset.id));const s=D.sessions.find(x=>x.id===t.dataset.id);if(s)s.roster_open=t.checked;render()},
 async rsel(t){S.rs[t.dataset.k]=t.value;if(t.dataset.k==='to'&&S.rs.from===t.value)S.rs.from='';await rsLoad();render()},
 rsbatch(t){if(!t.value)return;const R=S.rs,cid=t.dataset.cid,ex=new Map(D.rs.to.map(x=>[x.pupil_id,x]));D.rs.from.filter(x=>x.status==='admitted'&&x.class_id===cid).forEach(x=>{const e=ex.get(x.pupil_id);if(!e||e.status==='pending')R.mv[x.pupil_id]=t.value});render()},
 rsmv(t){S.rs.mv[t.dataset.id]=t.value;S.rs.pl[t.dataset.id]='';render()},
 rspl(t){S.rs.pl[t.dataset.id]=t.value},
 arc(){setTimeout(()=>{const a=document.activeElement;if(!a||a===document.body||!app.contains(a))render()},250)},
 pick(t){if(!t.value)return;const te=t.dataset.kind==='teacher',inp=t.closest('.pup').querySelector('[data-f='+(te?'teacher_remark':'head_remark')+']');inp.value=personalise(t.value,pupilById(inp.dataset.p));IN[te?'rem':'arem'](inp);t.value='';if(!te)render()},
 async upsig(t){try{const url=await fileToSig(t.files[0]);
  if(t.dataset.who==='prop'){await q(sb.from('settings').upsert({key:'proprietress_signature',value:url}));D.psig=url}
  else{await q(sb.from('teacher_signatures').upsert({class_id:S.acls,session_id:S.asid,image:url},{onConflict:'class_id,session_id'}));await aLoad()}
  flash('Signature saved.')}catch(e){flash(e.message,true)}},
 async bktext(t){await q(sb.from('remark_bank').update({text:t.value.trim()}).eq('id',t.dataset.id));D.bank=await q(sb.from('remark_bank').select('*').order('sort'))},
 async bkband(t){await q(sb.from('remark_bank').update({band:t.value||null}).eq('id',t.dataset.id));D.bank=await q(sb.from('remark_bank').select('*').order('sort'))},
 async bkact(t){await q(sb.from('remark_bank').update({active:t.checked}).eq('id',t.dataset.id));D.bank=await q(sb.from('remark_bank').select('*').order('sort'))}
};
const timers={};
const later=(k,f)=>{clearTimeout(timers[k]);timers[k]=setTimeout(f,600)};
// save status beside the subject picker; on phones it also floats at the bottom of the screen, and "Saved" fades after a moment
/* ---------- saving as you type ----------
   Every box saves itself a moment after the last key press. If the save does not get through (weak or no internet,
   an expired sign-in), the typing stays on screen and the save is tried again automatically, and again when the
   connection returns. Nothing redraws the page or jumps to the top while someone is typing. A save the database
   refuses (for example, the class was submitted meanwhile) is shown in red and not retried. */
const PEND={},RETRY=[2,4,8,15,30,60];let netDown=false;
function saveLater(k,fn){PEND[k]=fn;stSet(netDown?'No internet: will save when the connection returns':'Saving…');clearTimeout(timers[k]);timers[k]=setTimeout(()=>runSave(k,0),600)}
const errMsg=e=>String((e&&(e.message||e.error_description||e.details))||e||'');
const netErr=(e,m)=>/fetch|network|load failed|timed? ?out|abort|offline|internet|connection|ECONN|socket|jwt|token/i.test(m)||(e&&(e.status===0||e.status>=500||e.code==='PGRST301'));
const INFLIGHT={};
async function runSave(k,tries){const fn=PEND[k];if(!fn)return;
 if(INFLIGHT[k]){INFLIGHT[k].again=true;return}              // one save at a time per box: the newest text goes as soon as this one finishes
 INFLIGHT[k]={again:false};let r;
 try{r=await fn()}catch(e){r={error:e}}
 const again=INFLIGHT[k].again;delete INFLIGHT[k];
 if(PEND[k]!==fn){if(again||PEND[k]){clearTimeout(timers[k]);runSave(k,0)}return}   // a newer edit arrived meanwhile: send it now
 const e=r&&r.error;
 if(!e){delete PEND[k];netDown=Object.keys(PEND).length?netDown:false;if(!Object.keys(PEND).length)stSet('Saved ✓');return}
 const m=errMsg(e);
 if(netErr(e,m)||tries<2){                                   // try again: the internet, or a brief hiccup
  if(/jwt|token/i.test(m)){try{await sb.auth.refreshSession()}catch(x){}}
  netDown=netErr(e,m);stSet(netDown?'No internet: not saved yet. Your typing is kept and will be saved when the connection returns.':'Not saved yet, trying again…');
  clearTimeout(timers[k]);timers[k]=setTimeout(()=>runSave(k,tries+1),RETRY[Math.min(tries,RETRY.length-1)]*1000);return}
 delete PEND[k];stSet('Not saved: '+(/row-level security|permission|not allowed/i.test(m)?'this class may have been submitted, or you may have been signed out. Copy your text, refresh the page and try again.':m))}
function retryAll(){Object.keys(PEND).forEach(k=>{clearTimeout(timers[k]);runSave(k,0)})}
window.addEventListener('online',()=>{netDown=false;retryAll()});
window.addEventListener('offline',()=>{netDown=true;if(Object.keys(PEND).length)stSet('No internet: not saved yet. Your typing is kept and will be saved when the connection returns.')});
window.addEventListener('beforeunload',e=>{if(Object.keys(PEND).length){e.preventDefault();e.returnValue='Some typing has not been saved yet.';return e.returnValue}});
// wait (briefly) for anything still saving, e.g. before logging out
async function flushSaves(ms){const end=Date.now()+(ms||4000);retryAll();while(Object.keys(PEND).length&&Date.now()<end)await new Promise(r=>setTimeout(r,250));return!Object.keys(PEND).length}
// the status message: beside the subject picker where there is one (#st), and as a small floating note on phones and on screens without one
let stT=null;function stSet(x){const el=$('#st');if(el){el.textContent=x;el.classList.toggle('err',/^(Not saved|Check|No internet)/.test(x))}
 let pill=document.getElementById('savest');if(!pill){pill=document.createElement('div');pill.id='savest';pill.setAttribute('role','status');pill.setAttribute('aria-live','polite');document.body.appendChild(pill)}
 pill.textContent=x;pill.className='show'+(/^(Not saved|Check)/.test(x)?' err':/^No internet|trying again/.test(x)?' warn':'')+(el&&!narrow()?' inline':'');clearTimeout(stT);
 if(x==='Saved ✓')stT=setTimeout(()=>{const p=document.getElementById('savest');if(p&&p.textContent==='Saved ✓')p.className='';const e2=$('#st');if(e2&&e2.textContent==='Saved ✓')e2.textContent=''},2200)}
const IN={
 score(t){const p=t.dataset.p,f=t.dataset.f,max=f==='ca'?40:60,s=t.value.trim(),v=s===''?null:Number(s),bad=s!==''&&(!/^\d+(\.\d{1,3})?$/.test(s)||v>max);
  t.classList.toggle('bad',bad);if(bad){stSet('Check the score: CA is 0–40, Exam is 0–60, up to 3 decimal places.');return}
  const sj=T.subj,sid=T.sid,k=p+'|'+sj,r=T.d.Sc[k]=T.d.Sc[k]||{ca:null,exam:null};r[f]=v;const tr=t.closest('tr'),ok=r.ca!=null&&r.exam!=null;
  tr.querySelector('.tot').textContent=ok?fx(num(r.ca+r.exam)):'–';tr.querySelector('.gr').textContent=ok?grade(num(r.ca+r.exam)):'–';
  const row={pupil_id:p,subject_id:sj,session_id:sid,ca:r.ca,exam:r.exam,updated_by:ME.id};
  saveLater('sc|'+k+'|'+sid,()=>sb.from('scores').upsert(row,{onConflict:'pupil_id,session_id,subject_id'}))},
 aiedit(t){const st=T.ai&&T.ai[aiKey(t.dataset.p,t.dataset.f,t.dataset.s)];if(st)st.edit=t.value},
 prog(t){const p=t.dataset.p,sj=T.subj,sid=T.sid,k=p+'|'+sj,v=t.value;T.d.PR[k]=v;
  saveLater('pr|'+k+'|'+sid,()=>sb.from('progress_remarks').upsert({pupil_id:p,subject_id:sj,session_id:sid,remark:v,updated_by:ME.id},{onConflict:'pupil_id,subject_id,session_id'}))},
 rem(t){const p=t.dataset.p,f=t.dataset.f,v=t.type==='number'?(t.value===''?null:Number(t.value)):t.value;(T.d.R[p]=T.d.R[p]||{pupil_id:p})[f]=v;
  const sid=T.sid;saveLater('rm|'+p+f+'|'+sid,()=>sb.from('remarks').upsert({pupil_id:p,session_id:sid,[f]:v},{onConflict:'pupil_id,session_id'}))},
 arem(t){const p=t.dataset.p,f=t.dataset.f,v=t.type==='number'?(t.value===''?null:Number(t.value)):t.value;(D.a.R[p]=D.a.R[p]||{pupil_id:p})[f]=v;
  const sid=S.asid;saveLater('ar|'+p+f+'|'+sid,()=>sb.from('remarks').upsert({pupil_id:p,session_id:sid,[f]:v},{onConflict:'pupil_id,session_id'}))},
 alq(t){S.al.q=t.value;const el=document.getElementById('altbody');if(el){el.innerHTML=alRows();labelTables()}},
 rnv(t){if(T.rn)T.rn.v=t.value},
 pmail(t){const v=t.value.trim();if(v&&!okMail(v)){t.classList.add('bad');return}t.classList.remove('bad');const pid=t.dataset.p,em=v||null;saveLater('pm|'+pid,()=>sb.from('pupils').update({parent_email:em}).eq('id',pid))}
};
async function api(body){const {data:{session}}=await sb.auth.getSession();
 const r=await fetch('/api/teachers',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+session.access_token},body:JSON.stringify(body)});
 const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||'Request failed');return j}
// a button cannot start its action again while that action is still running (double taps, impatient taps on a slow connection)
const RUNNING=new Set();
app.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b||b.disabled)return;S.msg=S.msg&&b.dataset.act==='tab'?'':S.msg;
 const key=b.dataset.act+'|'+(b.dataset.id||b.dataset.p||b.dataset.s||b.dataset.k||b.dataset.sec||b.dataset.f||'');
 if(RUNNING.has(key))return;
 const out=ACT[b.dataset.act](b);
 if(out&&typeof out.then==='function'){RUNNING.add(key);b.setAttribute('aria-busy','true');b.classList.add('busy');
  out.catch(()=>{}).finally(()=>{RUNNING.delete(key);if(b.isConnected){b.removeAttribute('aria-busy');b.classList.remove('busy')}})}});
app.addEventListener('change',e=>{const t=e.target,f=t.dataset.ch&&CH[t.dataset.ch];if(f)Promise.resolve(f(t)).catch(()=>{})});
app.addEventListener('input',e=>{const t=e.target,f=t.dataset.in&&IN[t.dataset.in];if(f)f(t);if(t.hasAttribute('data-chk'))showChk(t)});
app.addEventListener('keydown',e=>{const t=e.target;if(t&&t.id==='rnv'){if(e.key==='Enter'){e.preventDefault();Promise.resolve(ACT.rnsave()).catch(()=>{})}else if(e.key==='Escape'){ACT.rncancel()}}});
document.getElementById('who').addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b)Promise.resolve(ACT[b.dataset.act](b)).catch(()=>{})});
document.addEventListener('click',e=>{const h=document.querySelector('header.top');if(h&&h.classList.contains('open')&&!e.target.closest('header.top')){h.classList.remove('open');const m=h.querySelector('.menub');if(m)m.setAttribute('aria-expanded','false')}});
// score boxes: Enter (or "Next" on a phone keypad) moves to the next box: CA, Exam, then the next pupil
app.addEventListener('keydown',e=>{const t=e.target;if(e.key!=='Enter'||!t||!t.classList||!t.classList.contains('sc'))return;e.preventDefault();
 const all=[...app.querySelectorAll('input.sc:not(:disabled)')],nx=all[all.indexOf(t)+1];if(nx){nx.focus();nx.select&&nx.select()}else t.blur()});
if(document.readyState==='complete')boot();else window.addEventListener('load',()=>boot());
