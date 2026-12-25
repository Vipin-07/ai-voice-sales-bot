const $=id=>document.getElementById(id);
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
let micReady=false,demoMode=true,sample=null,active=false,busy=false,speaking=false,rec=null,mr=null,chunks=[],stream=null,msgs=[],t0=0,tick=null,lang="en-IN",langName="English",interimEl=null,an=null,ac=null,sel=null,fS="All",muted=false,held=false,spk=true,stepIdx=0,stepT=[],interest=0,notes=[];
$("support").textContent=SR?"":"Speech recognition is not supported here. Use Chrome or Edge, or type your replies.";
const DEF={name:"PulseCRM",pitch:"a SaaS CRM for small teams. Features: contact and deal pipeline, automatic WhatsApp and email follow-ups, AI call notes, reports",price:"Starter ₹499/user/month, Pro ₹999/user/month, 14-day free trial, free demo available"};
let P={...DEF};try{Object.assign(P,JSON.parse(localStorage.getItem("ariaP")||"{}"))}catch(e){}
const refP=()=>{$("sub").textContent="Selling "+P.name+" · AI Sales Assistant is speaking with the customer"};refP();
["name","pitch","price"].forEach(k=>{const e=$("p_"+k);e.value=P[k];e.oninput=()=>{P[k]=e.value;refP();try{localStorage.setItem("ariaP",JSON.stringify(P))}catch(x){}}});
const STAT=["Converted","Interested","Follow-up Required","Not Interested","Demo Requested","No Response"],STEPS=["Greeting","Discovery","Pitch","Objection","Closing"];
const cls=s=>"s-"+s.split(/[ -]/)[0],pad=n=>String(n).padStart(2,"0"),fmt=s=>pad(Math.floor(s/60))+":"+pad(s%60);
const tx=c=>c.msgs.map(m=>(m.role=="bot"?"Aria: ":"Customer: ")+m.text).join("\n");
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const SYS=()=>`You are Aria, a warm, concise, persuasive AI sales agent on a phone call selling ${P.name}, ${P.pitch}. Pricing and offers: ${P.price}. Speak ONLY in ${langName} (Devanagari script for Hindi). Each spoken turn: 1-2 short sentences, no lists, no emojis. Ask discovery questions, answer honestly, handle objections empathetically, steer toward a free trial, demo or purchase. Never invent features.`;

const open=()=>new Promise((r,j)=>{const q=indexedDB.open("ariaCalls",1);q.onupgradeneeded=()=>q.result.createObjectStore("calls",{keyPath:"id"});q.onsuccess=()=>r(q.result);q.onerror=()=>j(q.error)});
const dbop=(m,fn)=>open().then(d=>new Promise((r,j)=>{const t=d.transaction("calls",m),q=fn(t.objectStore("calls"));t.oncomplete=()=>r(q&&q.result);t.onerror=()=>j(t.error)}));
const all=async()=>{try{return(await dbop("readonly",s=>s.getAll())).sort((a,b)=>b.id-a.id)}catch(e){return[]}};
function save(n,d){const u=URL.createObjectURL(d instanceof Blob?d:new Blob([d]));const a=document.createElement("a");a.href=u;a.download=n;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1500)}

// nav
document.querySelectorAll(".nav").forEach(b=>b.onclick=()=>go(b.dataset.v));
function go(v){document.querySelectorAll(".nav").forEach(b=>b.classList.toggle("on",b.dataset.v==v));["Live","Hist","An","Set"].forEach(x=>$("v"+x).classList.toggle("hide",x!=v));if(v=="Hist")rHist();if(v=="An")rAn()}
$("viewall").onclick=()=>go("Hist");$("q").onchange=()=>{go("Hist")};

// ui helpers
function setS(s,l,c){$("vLive").dataset.s=s;$("pill").textContent=l;$("pill").style.background=c||"#475174"}
function add(who,text,interim){const d=el("div","msg "+(who=="bot"?"bot":"me")+(interim?" int":""));const s=el("small");s.append(el("b","",who=="bot"?"AI · Aria":"Customer"),el("span","",fmt(Math.floor((Date.now()-t0)/1000))));d.append(s,el("span","",text));$("chat").appendChild(d);$("chat").scrollTop=1e9;return d}
function steps(){const b=$("steps");b.innerHTML="";STEPS.forEach((s,i)=>{const d=el("div","st"+(i<stepIdx?" done":i==stepIdx&&active?" now":""));d.append(el("i","",i<stepIdx?"✓":i==stepIdx&&active?"●":""));const t=el("span","",s);if(stepT[i]!=null)t.append(el("small","",fmt(stepT[i])));d.appendChild(t);b.appendChild(d)})}
steps();
function insight(j){
  interest=j.interest;const lv=interest>66?"High":interest>33?"Medium":"Low";
  $("eng").style.setProperty("--v",interest);$("engv").textContent=interest+"%";$("intl").textContent=lv;$("sent").textContent=j.sentiment;$("sentp").textContent=j.sentiment;$("lq").style.width=interest+"%";$("ec").textContent=interest+"%";
  $("sentp").style.background=$("sentp").style.color={Positive:"",Neutral:"",Negative:""}[j.sentiment]||"";
  const i=STEPS.indexOf(j.stage);if(i>stepIdx){stepIdx=i;stepT[i]=Math.floor((Date.now()-t0)/1000)}steps();
  $("nact").textContent={Discovery:"Ask needs",Pitch:"Explain value",Objection:"Handle concern",Closing:"Send offer"}[j.stage]||"Greet";
  if(j.tag){notes.unshift(j.tag);notes=notes.slice(0,6);$("kp").innerHTML="";notes.forEach(n=>$("kp").appendChild(el("li","",n)));$("notes").innerHTML="";notes.slice(0,4).forEach(n=>$("notes").appendChild(el("div","",j.stage+": "+n)))}}
function wave(cv,mode){const g=cv.getContext("2d"),W=cv.width,H=cv.height,N=30,d=new Uint8Array(an?an.frequencyBinCount:0);if(an)an.getByteFrequencyData(d);g.clearRect(0,0,W,H);
  const col=getComputedStyle(document.documentElement).getPropertyValue(mode=="r"?"--ac":"--ac2").trim()||"#0bd";g.fillStyle=col;
  const st=$("vLive").dataset.s;for(let i=0;i<N;i++){let h=3;if(st=="listen"&&an&&!muted)h=3+d[i]/255*H*.9;else if(st=="speak")h=5+Math.abs(Math.sin(Date.now()/150+i*.6))*H*.55*Math.abs(Math.sin(i/4+Date.now()/600));g.fillRect(i*(W/N)+2,(H-h)/2,W/N-5,h)}}
function loop(){wave($("wl"),"l");wave($("wr"),"r");wave($("wrec"),"r");if(active)requestAnimationFrame(loop)}

// speech
function speak(text){return new Promise(res=>{
  if(!window.speechSynthesis||!spk)return setTimeout(res,Math.min(2500,text.length*40));
  window.speechSynthesis?.cancel();const u=new SpeechSynthesisUtterance(text);u.lang=lang;
  const v=speechSynthesis.getVoices().find(v=>v.lang.replace("_","-").startsWith(lang.slice(0,2)));if(v)u.voice=v;
  speaking=true;setS("speak","AI Speaking","#6d4dff");let f=false;const done=()=>{if(f)return;f=true;clearTimeout(g);speaking=false;res()};u.onend=done;u.onerror=done;
  const g=setTimeout(done,Math.max(7000,text.length*140));speechSynthesis.speak(u)})}
async function botTurn(){
  busy=true;setS("think","Thinking","#d97706");
  const tr=tx({msgs})||"(call just connected, greet the customer and ask what they do)";let j;
  try{const r=await sample(SYS()+`\n\nConversation so far:\n${tr}\n\nReply with ONLY JSON, no markdown: {"reply":"Aria's next spoken line in ${langName}","sentiment":"Positive|Neutral|Negative","interest":0-100 (customer buy intent now),"stage":"Discovery|Pitch|Objection|Closing","tag":"short English key point about a customer need, signal or objection, or empty"}`,{cache:false,modelTier:"quick"});
    j=JSON.parse(r.text.match(/\{[\s\S]*\}/)[0]);if(!j.reply)throw 0}
  catch(e){const detail=e instanceof Error?e.message:String(e);add("bot","AI connection failed: "+detail);j={reply:langName=="English"?"Sorry, I had a connection issue. Could you repeat that?":"क्षमा करें, कृपया दोहराएँ।",sentiment:"Neutral",interest:interest,stage:STEPS[stepIdx]=="Greeting"?"Discovery":STEPS[stepIdx],tag:""}}
  j.interest=Math.max(0,Math.min(100,Math.round(+j.interest||0)));if(!STEPS.includes(j.stage))j.stage="Discovery";if(!["Positive","Neutral","Negative"].includes(j.sentiment))j.sentiment="Neutral";
  if(!active){busy=false;return}
  msgs.push({role:"bot",text:j.reply,t:Date.now()-t0,interest:j.interest,sentiment:j.sentiment});add("bot",j.reply);$("bub").textContent=j.reply;insight(j);
  await speak(j.reply);busy=false;listen()}
function listen(){
  if(!active||speaking||busy||!SR||!micReady||muted||held)return;
  rec=new SR();rec.lang=lang;rec.interimResults=true;rec.continuous=false;setS("listen","Listening","#0ea5c6");
  rec.onresult=e=>{let fin="",im="";for(const r of e.results)(r.isFinal?(fin+=r[0].transcript):(im+=r[0].transcript));
    if(im&&!fin){if(!interimEl)interimEl=add("me",im,true);else interimEl.lastChild.textContent=im}
    if(fin){if(interimEl){interimEl.remove();interimEl=null}handleUser(fin.trim())}};
  rec.onerror=e=>{if(e.error=="not-allowed"||e.error=="service-not-allowed")micUI(false,"Speech recognition is blocked. Allow the microphone for this page, or type your replies.");else if(e.error=="audio-capture")micUI(false,"No microphone found for speech recognition.")};rec.onend=()=>{if(interimEl){interimEl.remove();interimEl=null}if(active&&micReady&&!busy&&!speaking)setTimeout(listen,250)};
  try{rec.start()}catch(e){}}
function handleUser(t){if(!t||!active||busy||held)return;try{rec&&rec.abort()}catch(e){}
  if(stepIdx==0){stepIdx=1;stepT[1]=Math.floor((Date.now()-t0)/1000);steps()}
  msgs.push({role:"user",text:t,t:Date.now()-t0});add("me",t);$("bme").textContent=t;$("bme").classList.remove("hide");botTurn()}
$("send").onclick=()=>{const v=$("typed").value.trim();if(v&&active&&!busy&&!held){$("typed").value="";handleUser(v)}};$("typed").onkeydown=e=>{if(e.key=="Enter")$("send").click()};

// controls
$("bMute").onclick=()=>{muted=!muted;$("bMute").classList.toggle("on",muted);stream&&stream.getAudioTracks().forEach(t=>t.enabled=!muted);if(muted){try{rec&&rec.abort()}catch(e){}}else listen()};
$("bSpk").onclick=()=>{spk=!spk;$("bSpk").classList.toggle("on",spk);if(!spk)window.speechSynthesis?.cancel()};
$("bHold").onclick=()=>{if(!active)return;held=!held;$("bHold").classList.toggle("on",held);if(held){try{rec&&rec.abort()}catch(e){}window.speechSynthesis?.pause();setS("idle","On hold","#d97706")}else{window.speechSynthesis?.resume();speaking?setS("speak","AI Speaking","#6d4dff"):listen()}};
$("tTr").onchange=e=>$("chat").classList.toggle("hide",!e.target.checked);$("tSum").onchange=e=>$("sumCard").classList.toggle("hide",!e.target.checked);$("tSug").onchange=e=>$("sugCard").classList.toggle("hide",!e.target.checked);
$("lang").onchange=()=>{const n=$("lang").value.split("|")[1];$("lchip").textContent="Speaking in "+n;$("tl").textContent=n};
$("bGo").onclick=()=>active?endCall():startCall();
$("bStart").onclick=()=>{if(!active)startCall()};$("bEnd").onclick=()=>{if(active)endCall()};const btns=()=>{$("bStart").disabled=active;$("bEnd").disabled=!active};

async function startCall(){
  if(!$("cons").checked){alert("Please confirm consent for this demo conversation before starting.");return}
  sample=sample||(async prompt=>{let r;try{r=await fetch("/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({prompt})})}catch(e){if(e instanceof TypeError)throw new Error("Could not reach /api/chat. For local use, run node server.js from the project folder and open http://localhost:3000, not Live Server. If deployed, check the deployment and network connection.");throw e}const data=await r.json().catch(()=>null);if(!r.ok){const message=data?.error||(r.status===405?"This local host does not run the AI API. Start the app with npm start in its project folder, then open http://localhost:3000. Do not use Live Server.":"AI server returned HTTP "+r.status);throw new Error(message)}if(!data||typeof data.text!=="string")throw new Error("AI server returned an invalid response.");if(data.demo){demoMode=true;$("modeNotice").textContent="Demo mode — scripted replies and sample estimates only."}return data});
  [lang,langName]=$("lang").value.split("|");msgs=[];chunks=[];notes=[];stepIdx=0;stepT=[0];interest=0;muted=held=false;$("chat").innerHTML="";$("result").classList.add("hide");$("recbox").textContent="Recording in progress…";$("bme").classList.add("hide");$("bub").innerHTML="";$("kp").innerHTML="";$("notes").innerHTML="";
  insight({interest:0,sentiment:"Neutral",stage:"",tag:""});stepIdx=0;steps();
  t0=Date.now();try{if(!stream?.active){micUI(false,"Text mode. Enable microphone before starting to use voice.");mr=null;}else{micUI(true,"Microphone is on and listening.");
    if($("tRec").checked){mr=new MediaRecorder(stream);mr.ondataavailable=e=>e.data.size&&chunks.push(e.data);mr.start(1000);$("recp").textContent="● REC";$("recp").style.background="#ff3b5c"}else mr=null}}
  catch(e){mr=null;add("bot",micMsg(e)+" The call continues without recording; you can type replies.");micUI(false,micMsg(e))}
  active=true;btns();t0=Date.now();$("bGo").className="d big";$("bGo").innerHTML="<b>📵</b>End Call";$("typed").disabled=$("send").disabled=false;$("lang").disabled=true;
  tick=setInterval(()=>{const s=Math.floor((Date.now()-t0)/1000);$("timer").textContent=pad(Math.floor(s/3600))+":"+fmt(s%3600)},500);
  loop();botTurn()}

async function endCall(){
  active=false;btns();busy=false;clearInterval(tick);try{rec&&rec.abort()}catch(e){}window.speechSynthesis?.cancel();
  const dur=Math.floor((Date.now()-t0)/1000);setS("think","Summarizing","#d97706");$("bGo").style.pointerEvents="none";
  let blob=null;if(mr&&mr.state!="inactive")blob=await new Promise(r=>{mr.onstop=()=>r(new Blob(chunks,{type:mr.mimeType||"audio/webm"}));mr.stop()});
  stream&&stream.getTracks().forEach(t=>t.stop());ac&&ac.close();an=null;stream=null;micUI(false);$("recp").textContent="Saved";$("recp").style.background="";
  const out=$("tSum").checked?await summarize():{summary:"Summary disabled. Review the transcript manually.",requirements:[],objections:[],next:[],status:msgs.some(m=>m.role==="user")?"Follow-up Required":"No Response",score:0,sentiment:"Neutral"};const call={id:Date.now(),date:new Date().toISOString(),dur,lang:langName,msgs:[...msgs],audio:blob,demo:demoMode,...out};
  try{await dbop("readwrite",s=>s.put(call))}catch(e){}
  show(call,$("result"),false);if(blob){$("recbox").innerHTML="";const a=el("audio");a.controls=true;a.src=URL.createObjectURL(blob);$("recbox").appendChild(a)}else $("recbox").textContent="No recording for this call.";
  setS("idle","Call ended");$("bGo").style.pointerEvents="";$("bGo").className="d big start";$("bGo").innerHTML="<b>📞</b>Start Call";$("typed").disabled=$("send").disabled=true;$("lang").disabled=false;miniH()}

async function summarize(){
  if(!msgs.some(m=>m.role=="user"))return{summary:"The customer did not respond during the call.",requirements:[],objections:[],next:["Retry the call at a different time"],status:"No Response",score:0,sentiment:"Neutral"};
  try{const r=await sample(`Analyze this sales call transcript (product: ${P.name}). Reply with ONLY JSON, no markdown: {"summary":"2-3 sentence summary written in ${langName}","score":0-100 lead score,"sentiment":"Positive | Neutral | Negative","requirements":["..."],"objections":["..."],"next":["..."],"status":"one of ${STAT.join(" | ")}"}. Write summary, requirements, objections and next in ${langName}; keep status and sentiment in English exactly as listed. Converted = clearly agreed to buy or start a plan; Demo Requested = asked for a demo; Interested = positive, no commitment; Follow-up Required = will think or call back; Not Interested = declined; No Response = no meaningful reply.\n\nTranscript:\n${tx({msgs})}`,{cache:false,modelTier:"quick"});
    const j=JSON.parse(r.text.match(/\{[\s\S]*\}/)[0]);if(!STAT.includes(j.status))j.status="Follow-up Required";j.score=Math.max(0,Math.min(100,Math.round(+j.score||0)));if(!["Positive","Neutral","Negative"].includes(j.sentiment))j.sentiment="Neutral";return j}
  catch(e){return{summary:"Automatic summary failed. Please review the transcript.",requirements:[],objections:[],next:["Review the transcript manually"],status:"Follow-up Required",score:50,sentiment:"Neutral"}}}

// render call detail
const li=a=>{const u=el("ul","pl");(a&&a.length?a:["None noted"]).forEach(x=>u.appendChild(el("li","",x)));return u};
function show(c,box,hist){
  box.innerHTML="";box.classList.remove("hide");
  const top=el("div");top.append(el("span","pill "+cls(c.status),c.status),el("span","mut","  "+new Date(c.date).toLocaleString()+" · "+fmt(c.dur)+" · "+c.lang));box.appendChild(top);
  box.appendChild(el("div","mut","Lead score "+c.score+"/100 · Sentiment: "+c.sentiment));box.appendChild(el("p","",c.summary));if(c.demo)box.appendChild(el("p","mut","Simulated demo output — not measured lead performance."));
  [["Customer requirements",c.requirements],["Objections",c.objections],["Next steps",c.next]].forEach(([t,a])=>{box.appendChild(el("b","",t));box.appendChild(li(a))});
  if(hist&&c.audio){const a=el("audio");a.controls=true;a.src=URL.createObjectURL(c.audio);box.appendChild(a)}
  box.appendChild(el("b","","Full conversation, word for word"));const cv=el("div","chat");cv.style.margin="8px 0";
  c.msgs.forEach(m=>{const d=el("div","msg"+(m.role=="bot"?" bot":""));const s=el("small");s.append(el("b","",m.role=="bot"?"AI · Aria":"Customer"),el("span","",fmt(Math.floor((m.t||0)/1000))));d.append(s,el("span","",m.text));cv.appendChild(d)});box.appendChild(cv);
  const r=el("div","row");const mk=(t,fn)=>{const b=el("button","btn g",t);b.onclick=fn;r.appendChild(b)};
  mk("Download transcript",()=>save("call-"+c.id+".txt",tx(c)));if(c.audio)mk("Download recording",()=>save("call-"+c.id+(c.audio.type.includes("mp4")?".mp4":".webm"),c.audio));
  if(hist)mk("Delete",async()=>{if(confirm("Delete this call?")){await dbop("readwrite",s=>s.delete(c.id));sel=null;rHist()}});box.appendChild(r)}
async function miniH(){const m=$("mini");m.innerHTML="";const a=(await all()).slice(0,4);if(!a.length){m.appendChild(el("div","mut","No calls yet."));return}
  a.forEach(c=>{const d=el("div","mini");d.append(el("span","pill "+cls(c.status),c.status),el("span","mut",new Date(c.date).toLocaleString()+" · "+fmt(c.dur)));d.onclick=()=>{sel=c.id;go("Hist")};m.appendChild(d)})}
miniH();
const csvCell=v=>{const s=String(v??"");return '"'+(/^[=+@\-\t\r]/.test(s)?"'"+s:s).replace(/"/g,'""')+'"'};
const csv=a=>"Date,Duration(s),Language,Status,Score,Sentiment,Summary\n"+a.map(c=>[c.date,c.dur,c.lang,c.status,c.score,c.sentiment,c.summary].map(csvCell).join(",")).join("\n");
async function rHist(){
  const h=$("vHist");h.innerHTML="";const a=await all();if(!a.length){h.appendChild(el("div","card mut","No calls yet. Start a call to see it here."));return}
  const g=el("div","hgrid"),L=el("div","card"),R=el("div","card");
  const tb=el("div","row");tb.style.marginTop="0";const f=el("select");["All",...STAT].forEach(s=>f.appendChild(el("option","",s)));f.value=fS;f.onchange=()=>{fS=f.value;rHist()};
  const ex=el("button","btn g","Export CSV");ex.onclick=()=>save("calls.csv",csv(a));tb.append(f,ex);L.appendChild(tb);
  const k=$("q").value.toLowerCase();const vis=a.filter(c=>(fS=="All"||c.status==fS)&&(!k||(c.summary+tx(c)).toLowerCase().includes(k)));
  if(!sel||!vis.find(c=>c.id==sel))sel=vis[0]&&vis[0].id;const list=el("div","list");
  vis.forEach(c=>{const i=el("div","item"+(c.id==sel?" on":""));const t=el("div");t.append(el("span","pill "+cls(c.status),c.status),el("span","mut","  "+new Date(c.date).toLocaleString()+" · score "+c.score));i.append(t,el("p","",c.summary));i.onclick=()=>{sel=c.id;rHist()};list.appendChild(i)});
  L.appendChild(list);const cur=vis.find(c=>c.id==sel);if(cur)show(cur,R,true);else R.textContent="No matching calls.";g.append(L,R);h.appendChild(g)}
async function rAn(){
  const h=$("vAn");h.innerHTML="";const a=await all();if(!a.length){h.appendChild(el("div","card mut","No data yet. Make a call first."));return}
  const conv=a.filter(c=>c.status=="Converted").length,avg=Math.round(a.reduce((x,c)=>x+c.score,0)/a.length),tot=a.reduce((x,c)=>x+c.dur,0);
  const st=el("div","stats");[["Total calls",a.length],["Converted",conv],["Avg lead score",avg],["Talk time",Math.round(tot/60)+" min"]].forEach(([k,v])=>{const d=el("div","card");d.append(el("b","",v),el("span","mut",k));st.appendChild(d)});h.appendChild(st);
  const c=el("div","card");c.appendChild(el("h3","","Pipeline by status"));const bar=el("div","dist");
  STAT.forEach(s=>{const n=a.filter(x=>x.status==s).length;if(n){const i=el("i","pill "+cls(s));i.style.cssText="flex:"+n+";border-radius:0;padding:0";i.title=s+": "+n;bar.appendChild(i)}});c.appendChild(bar);
  const lg=el("div","row");STAT.forEach(s=>lg.appendChild(el("span","pill "+cls(s),s+" "+a.filter(x=>x.status==s).length)));c.appendChild(lg);h.appendChild(c)}
const micMsg=e=>({NotAllowedError:"Microphone access was blocked. Click the lock icon in the address bar, allow the microphone, then press Enable Microphone again. If it still fails, open the page in a full browser tab instead of an embedded preview.",NotFoundError:"No microphone was found on this device.",NotReadableError:"The microphone is being used by another app."}[e&&e.name]||"The microphone could not be started. Check your browser permissions.");
function micUI(on,msg){micReady=on;$("bMic").textContent=on?"🎤 Microphone On":"🎤 Enable Microphone";$("bMic").classList.toggle("g",on);$("micst").textContent=msg||(on?"Microphone is active. Speak to see the level move.":"Microphone is off.");if(!on)$("micl").style.width="0"}
function micLoop(){if(!an)return;const d=new Uint8Array(an.frequencyBinCount);an.getByteFrequencyData(d);let m=0;for(const v of d)m+=v;$("micl").style.width=Math.min(100,m/d.length*1.6)+"%";requestAnimationFrame(micLoop)}
async function getMic(){if(stream&&stream.active&&an)return;stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});ac=new (window.AudioContext||window.webkitAudioContext)();an=ac.createAnalyser();an.fftSize=128;ac.createMediaStreamSource(stream).connect(an);micLoop()}
$("bMic").onclick=async()=>{if(stream&&stream.active&&!active){stream.getTracks().forEach(t=>t.stop());ac&&ac.close();an=null;stream=null;micUI(false);return}try{await getMic();micUI(true)}catch(e){micUI(false,micMsg(e))}};
try{navigator.permissions.query({name:"microphone"}).then(p=>{if(p.state=="granted")$("micst").textContent="Microphone permission already granted. Click Enable Microphone.";else if(p.state=="denied")$("micst").textContent=micMsg({name:"NotAllowedError"})})}catch(e){}
window.speechSynthesis?.getVoices();
fetch("/api/status").then(r=>r.json()).then(d=>{demoMode=d.mode!=="ai";$("modeNotice").textContent=demoMode?"Demo mode — scripted replies and sample estimates only.":"AI mode — conversation text is sent to the configured Groq service.";}).catch(()=>{$("modeNotice").textContent="API unavailable — start the Node server for local use."});
