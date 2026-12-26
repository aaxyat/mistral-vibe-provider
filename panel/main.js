(()=>{var O="openchamber.sdk",R=1;var rt=`
:root {
  /* Quiet at rest like the app's own thumbs; hover gives a clear grab target. */
  --oc-scrollbar-thumb: color-mix(in srgb, var(--oc-muted, currentColor) 18%, transparent);
  --oc-scrollbar-thumb-hover: color-mix(in srgb, var(--oc-muted, currentColor) 36%, transparent);
  scrollbar-gutter: stable;
}
* {
  scrollbar-width: thin;
  scrollbar-color: transparent transparent;
}
:hover, [data-oc-scrolling] {
  scrollbar-color: var(--oc-scrollbar-thumb) transparent;
}
/* Chromium's standard scrollbar properties otherwise override its pseudo-elements. */
@supports selector(::-webkit-scrollbar) {
  *, :hover, [data-oc-scrolling] { scrollbar-width: auto; scrollbar-color: auto; }
  ::-webkit-scrollbar { width: 6px; height: 6px; background: transparent; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb {
    background: transparent;
    border-radius: 999px;
    min-width: 24px;
    min-height: 24px;
  }
  :hover::-webkit-scrollbar-thumb, [data-oc-scrolling]::-webkit-scrollbar-thumb { background: var(--oc-scrollbar-thumb); }
  ::-webkit-scrollbar-thumb:hover { background: var(--oc-scrollbar-thumb-hover); }
  ::-webkit-scrollbar-corner { background: transparent; }
  ::-webkit-scrollbar-button { display: none; width: 0; height: 0; }
}
@media (forced-colors: active) {
  *, :hover, [data-oc-scrolling] { scrollbar-color: auto; }
  ::-webkit-scrollbar-thumb, ::-webkit-scrollbar-thumb:hover { background: CanvasText; }
}
`;function oo(e){let o=e.documentElement;if(o.hasAttribute("data-oc-scrollbar-activity"))return;o.setAttribute("data-oc-scrollbar-activity","");let n=new WeakMap;e.addEventListener("scroll",(i)=>{let a=i.target===e?o:i.target;if(!(a instanceof Element))return;if(!a.hasAttribute("data-oc-scrolling"))a.setAttribute("data-oc-scrolling","");let E=n.get(a);if(E!==void 0)clearTimeout(E);n.set(a,setTimeout(()=>{n.delete(a),a.removeAttribute("data-oc-scrolling")},1000))},{capture:!0,passive:!0})}var tr=`(${oo.toString()})(document);`;var nt=128,st=65536;var Me=128;var ye=65536;var it=8000,at=192000,ct=120000;var ro=(e)=>{let o=[],n=0,i=0;return{push:(a)=>{o.push(a),i+=a.length;while(i-n>e&&o.length>1){let E=o.shift();i-=E?.length??0,n=0}},pull:(a)=>{let E=0;while(E<a.length&&o.length>0){let A=o[0],T=Math.min(a.length-E,A.length-n);if(a.set(A.subarray(n,n+T),E),E+=T,n+=T,n>=A.length)o.shift(),i-=A.length,n=0}a.fill(0,E)},clear:()=>{o.length=0,n=0,i=0},get size(){return i-n}}};var ao=/^[a-z][a-z0-9-]{0,39}$/;var no=(e)=>Object(e)===e&&!Array.isArray(e),dt=(e,o)=>Object.keys(e).every((n)=>o.includes(n)),so=(e)=>String(e)===e&&e.length>=1&&e.length<=60,io=(e)=>String(e)===e&&e.length>=1&&e.length<=80,co=(e)=>{if(!Array.isArray(e)||e.length>4)return!1;let o=new Set;for(let n of e){if(!no(n)||!ao.test(n.id)||!so(n.label))return!1;if(n.disabled!==void 0&&n.disabled!==!0&&n.disabled!==!1)return!1;if(o.has(n.id))return!1;if(o.add(n.id),n.kind==="button"){if(!dt(n,["kind","id","label","disabled"]))return!1;continue}if(n.kind!=="select"||!dt(n,["kind","id","label","value","options","disabled"]))return!1;if(!io(n.value)||!Array.isArray(n.options)||n.options.length<1||n.options.length>16)return!1;let i=new Set;for(let a of n.options){if(!no(a)||!dt(a,["value","label"])||!io(a.value)||!so(a.label)||i.has(a.value))return!1;i.add(a.value)}if(!i.has(n.value))return!1}return!0};var lo=["{id}","{segment}","{segments+}"];var qr=new Set(lo);var po=["turn-finished","turn-failed","permission-asked","question-asked","turn-started","session-created","session-archived","session-deleted"];var nn=new Set(po);var Ne=20000000,ve=256;var lt=(e)=>("bytes"in e)?e.bytes.byteLength:e.content.length,uo=(e,o)=>{if(e.path!==o.path||e.readOnly!==o.readOnly)return!1;if(e.encoding==="text"||o.encoding==="text")return e.encoding==="text"&&o.encoding==="text"&&e.content===o.content;if(e.bytes.byteLength!==o.bytes.byteLength)return!1;for(let n=0;n<e.bytes.byteLength;n+=1)if(e.bytes[n]!==o.bytes[n])return!1;return!0};var _o=/^[A-Za-z0-9_-]{1,80}$/;var Eo=["left","right","top","bottom"];var To=(e,o=0,n={remaining:16000})=>{if(--n.remaining<0||o>=32)return!1;if(e===null)return!0;let i=Array.isArray(e)?e:Object(e)===e?Object.values(e):[];for(let a of i)if(!To(a,o+1,n))return!1;return!0},pt=(e)=>{if(e===null||e===!0||e===!1)return!0;if(Array.isArray(e))return Object.keys(e).every((o)=>/^(0|[1-9]\d*)$/.test(o)&&Number(o)<e.length)&&e.every(pt);if(Object(e)===e){let o=Object.getPrototypeOf(e);return(o===null||o===Object.prototype)&&Object.values(e).every(pt)}return String(e)===e||Number.isFinite(e)},ut=(e)=>{try{if(String(e.id)!==e.id||!_o.test(e.id)||!Number.isFinite(e.anchor.x)||Math.abs(e.anchor.x)>1e5||!Number.isFinite(e.anchor.y)||Math.abs(e.anchor.y)>1e5||!Number.isFinite(e.anchor.width)||!Number.isFinite(e.anchor.height)||e.anchor.width<=0||e.anchor.height<=0||e.anchor.width>1e5||e.anchor.height>1e5||!Number.isInteger(e.width)||e.width<160||e.width>640||!Number.isInteger(e.height)||e.height<48||e.height>480||e.side!==void 0&&!Eo.includes(e.side)||e.focus!==void 0&&e.focus!==!0&&e.focus!==!1||!To(e.data)||!pt(e.data))return!1;return JSON.stringify(e.data).length<=16000}catch{return!1}};var So=/^[0-9a-f]{7,64}$/i,fo=(e)=>So.test(e),_t=255,Ao=(e,o,n)=>({openSurface:(i,a)=>e({channel:O,v:R,type:"open-surface",id:o(),payload:a===void 0?{surfaceId:i}:{surfaceId:i,options:a}}),openCommit:(i)=>fo(i)?e({channel:O,v:R,type:"open-commit",id:o(),payload:{sha:i}}):n("Commit id must be 7 to 64 hex characters."),openWalkthrough:({base:i})=>{let a=i.trim();if(!a||a.length>_t)return n(`Base must contain 1 to ${_t} characters.`);return e({channel:O,v:R,type:"open-walkthrough",id:o(),payload:{base:a}})}});var Tt=2000;var Ro=["file","directory","other","missing"],St=(e)=>Boolean(e&&"sessionId"in e),ft=(e)=>Boolean(e&&"sent"in e&&!("sessionId"in e));var Le=500,Pe=32000,ho=16000,mo=128,Io=200,we=2000,go=16000,xo=80,bo=200,ko=16000;var Co=2000;var At=20000,Ge=1024,De=2000000;var Xe=64000,He=8000,Ot=4000;var Rt=960000;var Uo=999,Mo=1e4,Re=500,yo=["HOST_UNAVAILABLE","HOST_TIMEOUT","HOST_REJECTED","DISCONNECTED","DISABLED","BAD_PATH","NO_INTEGRATION","NO_SERVICE","SERVICE_FAILED","REQUEST_FAILED","RESPONSE_TOO_LARGE","NO_SESSION","SESSION_BUSY","NOT_GRANTED","NO_DIRECTORY","NOT_FOUND","FILE_TOO_LARGE","DENIED","NO_MODEL","MODEL_FAILED","UNSUPPORTED"],No=["stopped","starting","ready","failed"],pr=new Set(yo),vo=(e)=>pr.has(e),Lo=(e)=>e&&vo(e)?e:"HOST_REJECTED",de=(e)=>{if(e===void 0)return!1;if(e===null||e===!0||e===!1)return!0;if(String(e)===e)return!0;if(Number(e)===e)return Number.isFinite(e);if(Array.isArray(e))return e.every(de);if(Object(e)===e)return Object.values(e).every(de);return!1},Po=(e)=>de(e)&&JSON.stringify(e).length<=ko,Oo=(e)=>e?.trim().slice(0,bo)??"",q=(e)=>{let o=e.id.trim().slice(0,mo),n=e.title.trim().slice(0,Io),i=e.url.trim().slice(0,we),a=e.text?.trim().slice(0,go),E=e.author?.trim().slice(0,xo),A=e.kind==="pull"?"pull":"issue",T={providerId:e.providerId.trim(),id:o,title:n||o,url:i,kind:A};if(a)T.text=a;if(E)T.author=E;if(A==="pull"){let h=Oo(e.branches?.head),C=Oo(e.branches?.base);if(h&&C)T.branches={head:h,base:C}}if(Po(e.data))T.data=e.data;return T},ht=(e)=>{let o=q(e);if(e.projectId)o.projectId=e.projectId;if(e.navigation)o.navigation=e.navigation;if(e.worktree)o.worktree=e.worktree;return o},mt=(e)=>{let o={text:e.text.trim().slice(0,ho)};if(e.send)o.send=!0;return o},It=(e)=>{if(e===null||!Number.isFinite(e))return null;return Math.min(Uo,Math.max(0,Math.round(e)))},gt=(e)=>{if(!Number.isFinite(e))return 0;return Math.min(Mo,Math.max(0,Math.ceil(e)))};var le=(e)=>e.length>0&&e.length<=Ge&&!e.includes("\x00")&&!e.includes("\\");var $e=(e)=>{if(!e.startsWith("/")||e.includes("\x00")||e.includes("\\")||e.includes("://"))return!1;if(e.length>Co)return!1;return!e.split("/").some((n)=>n==="."||n==="..")},ur=new Set(No),xt=(e)=>Boolean(e&&"status"in e&&ur.has(String(e.status))&&!("body"in e)),Ve=(e)=>Boolean(e&&"status"in e&&"body"in e&&Number.isInteger(e.status)),bt=(e)=>Boolean(e&&"content"in e&&String(e.content)===e.content),kt=(e)=>Boolean(e&&"written"in e&&e.written===!0),Ct=(e)=>Boolean(e&&"entries"in e&&Array.isArray(e.entries)),_r=new Set(Ro),Ut=(e)=>Boolean(e&&"kind"in e&&"size"in e&&_r.has(String(e.kind))&&Number.isFinite(e.size)),Mt=(e)=>Boolean(e&&"text"in e&&String(e.text)===e.text&&!("status"in e)),Er=new Set(["workspace","shells","ready","directory","session","connection","settings","session-lifecycle","item","resolve","action","service-event","status-control-event","popover-closed","file-open","file-snapshot","file-saved","generate-late","microphone-audio","microphone-ended"]),Tr=(e)=>Object(e)===e?e:null,Et=(e)=>String(e)===e&&e.length>0,Sr=(e)=>{if(!Et(e.id))return null;if(e.ok===!0){let o={channel:O,v:R,type:"result",id:e.id,ok:!0};if(Object(e.payload)===e.payload)o.payload=e.payload;return o}if(e.ok===!1&&Et(e.error))return{channel:O,v:R,type:"result",id:e.id,ok:!1,error:e.error,code:Lo(Et(e.code)?e.code:void 0)};return null},yt=(e)=>{let o=Tr(e);if(!o||o.channel!==O||o.v!==R)return null;if(o.type==="result")return Sr(o);if(!Er.has(String(o.type))||Object(o.payload)!==o.payload)return null;return o};var wo=(e,o,n,i)=>{let a={channel:O,v:R},E=(T)=>T!==void 0&&(!T.trim()||T.length>1024),A=()=>n("UNSUPPORTED","This OpenChamber cannot target a session or remove a link.");return{sessionLink:(T)=>{if(E(T.sessionId))return n("HOST_REJECTED","Identity must contain 1 to 1024 characters.");if(T.sessionId!==void 0&&!i())return A();return e({...a,type:"session-link",id:o(),payload:{...q(T),sessionId:T.sessionId}})},sessionUnlink:({url:T,sessionId:h})=>{if(E(h))return n("HOST_REJECTED","Identity must contain 1 to 1024 characters.");if(!i())return A();let C=T.trim().slice(0,we);if(!C)return n("BAD_PATH","A link URL is required.");return e({...a,type:"session-unlink",id:o(),payload:{url:C,sessionId:h}})}}};var Go=(e)=>{if(!e||Object(e)!==e)return!1;let o=e;if(o.kind==="image"){let n=String(o.mime),i=String(o.dataUrl),a=o.background===null?null:String(o.background);return n===o.mime&&n.length>0&&i===o.dataUrl&&i.startsWith("data:")&&(a===null||a===o.background)}if(o.kind==="symbol"){let n=String(o.symbol),i=o.color===null?null:String(o.color);return n===o.symbol&&n.length>0&&(i===null||i===o.color)}return!1};var Do=(e,o,n,i)=>{let a={channel:O,v:R},E=async(A)=>{if(A.kind!=="projects")n(A.projectId);let T=await e({...a,type:"workspace-read",id:o(),payload:A});if(!T||!("kind"in T)||!("state"in T)||T.kind!==A.kind)return i("Host did not return workspace data.");return T};return{listProjects:async()=>{let A=await E({kind:"projects"});if(A.kind!=="projects")return i("Expected projects.");return A},getProjectIcon:async(A)=>{n(A);let T=await e({...a,type:"project-icon",id:o(),payload:{projectId:A}});if(!Go(T))return i("Host did not return a project icon.");return T},listWorktrees:async(A)=>{let T=await E({kind:"worktrees",projectId:A});if(T.kind!=="worktrees")return i("Expected worktrees.");return T},listSessions:async(A)=>{let T=await E({kind:"sessions",projectId:A});if(T.kind!=="sessions")return i("Expected sessions.");return T}}};var Xo=(e)=>("key"in e)&&("metaKey"in e)&&("ctrlKey"in e),fr=(e)=>(e.metaKey||e.ctrlKey)&&!e.altKey&&!e.shiftKey&&e.key.toLowerCase()==="s";class p extends Error{code;constructor(e,o){super(o);this.name="HostRequestError",this.code=e}}var Ho=()=>Promise.reject(new p("BAD_PATH",'Request path must start with "/" and stay on the declared origin.')),Fe=()=>Promise.reject(new p("BAD_PATH",`File path must be 1 to ${Ge} characters without NUL or backslash.`)),Be=(e)=>{if(e===void 0)return;if(Object(e)!==e||Array.isArray(e)||e.scope!==void 0&&e.scope!=="instance"&&e.scope!=="device")throw new p("HOST_REJECTED",'Storage scope must be "instance" or "device".');return e.scope==="device"?"device":void 0},f=(e)=>(e.value+=1,`oc-${e.value}`),Nt=(e={})=>{let o=e.target??("window"in globalThis?window:null);if(!o)throw new p("HOST_UNAVAILABLE","No window. connectHost runs in a browser frame.");let n=e.acceptSource??((t)=>t===o.parent),i=e.requestTimeoutMs??At,a=new Set,E=new Set,A=new Set,T=new Set,h=new Set,C=new Set,v=new Set,j=new Set,re=new Set,Ie=new Set,ge=new Set,ne=new Set,Ze=[],Ee=null,Te=null,xe=new Set,be=new Set,Se=null,fe=null,qe=!1,se=new Map,ie=new Map,ae=new Map,K=!1,S={value:0},u=null,z=null,Ae=!1,Oe=!1,Bt=null,V=null,Kt=(t)=>{if(!t)return null;return{sessionId:t.id,phase:t.busy?"started":"completed"}},w=(t)=>{o.parent.postMessage(t,"*")},Wt=()=>{if(K||o.parent===o||ne.size===0||u?.features?.lateGenerateResults!==!0)return;w({channel:O,v:R,type:"generate-late-listen"})},x=(t,r)=>{for(let d of t)try{d(r)}catch(c){console.error(c)}},jt=(t)=>{if(!(t instanceof MessageEvent))return;if(!n(t.source))return;let r=yt(t.data);if(!r)return;if(r.type==="workspace"){let c=ie.get(r.payload.subscriptionId);if(c)x([c],r.payload.snapshot);return}if(r.type==="shells"){let c=ae.get(r.payload.subscriptionId);if(c)x([c],r.payload.snapshot);return}if(r.type==="microphone-audio"){V?.queue.push(r.payload.samples);return}if(r.type==="microphone-ended"){let c=V;if(!c)return;V=null,c.release(),x(c.endedListeners,r.payload.reason);return}if(r.type==="ready"){if(u=r.payload,z=Kt(r.payload.session),x(a,r.payload),x(E,r.payload.directory),x(A,r.payload.session),z)x(T,z);if(x(h,r.payload.connection),x(C,r.payload.settings),x(v,r.payload.item),r.payload.block)x(j,r.payload.block);Wt();return}if(r.type==="service-event"){x(re,r.payload);return}if(r.type==="generate-late"){if(ne.size===0)Ze.push(r.payload);else x(ne,r.payload);return}if(r.type==="directory"){if(u)u={...u,directory:r.payload.directory};x(E,r.payload.directory);return}if(r.type==="session"){if(u)u={...u,session:r.payload.session};if(!r.payload.session)z=null;else if(z?.sessionId!==r.payload.session.id)z=Kt(r.payload.session);x(A,r.payload.session);return}if(r.type==="session-lifecycle"){z=r.payload,x(T,r.payload);return}if(r.type==="connection"){if(u)u={...u,connection:r.payload.connection};x(h,r.payload.connection);return}if(r.type==="settings"){if(u)u={...u,settings:r.payload.settings};x(C,r.payload.settings);return}if(r.type==="item"){if(u)u={...u,item:r.payload.item};x(v,r.payload.item);let c=t.ports[0];c?.postMessage(null),c?.close();return}if(r.type==="status-control-event"){x(Ie,r.payload);return}if(r.type==="popover-closed"){x(ge,r.payload);return}if(r.type==="action"){let c=(I)=>{if(!K)w({channel:O,v:R,type:"action-result",id:r.id,payload:I})},m=Te;if(!m){c({ok:!1,error:"This extension does not handle background actions."});return}Promise.resolve().then(()=>m(r.payload)).then(()=>c({ok:!0}),(I)=>{let b=(I instanceof Error?I.message:String(I)).trim();c({ok:!1,error:(b||"Action failed.").slice(0,Re)})});return}if(r.type==="file-open"){let c=r.payload;if(fe&&uo(fe,c))return;fe=c,x(xe,r.payload);return}if(r.type==="file-saved"){x(be,r.payload.version);return}if(r.type==="file-snapshot"){let c=(b)=>{if(!K)w({channel:O,v:R,type:"file-snapshot-result",id:r.id,payload:b})},m=(b)=>c({error:(b.trim()||"Could not read the edited file.").slice(0,Re)}),I=Se;if(!I){m("This extension does not edit files.");return}Promise.resolve().then(()=>I(r.payload.purpose)).then((b)=>{if(lt(b)>Ne){m(`The file is over ${Ne} ${"bytes"in b?"bytes":"characters"}.`);return}if(b.version.length>ve){m(`The snapshot version is over ${ve} characters.`);return}c({snapshot:"bytes"in b?{bytes:b.bytes,version:b.version}:{content:b.content,version:b.version}})},(b)=>m(b instanceof Error?b.message:String(b)));return}if(r.type==="resolve"){let c=(I)=>{w({channel:O,v:R,type:"resolve-result",id:r.id,payload:I})},m=Ee;if(!m){c({error:"This extension does not resolve commands."});return}Promise.resolve().then(()=>m(r.payload)).then((I)=>c({item:I?q(I):null}),(I)=>{let b=(I instanceof Error?I.message:String(I)).trim();c({error:(b||"Command failed.").slice(0,Re)})});return}let d=se.get(r.id);if(!d)return;if(clearTimeout(d.timer),se.delete(r.id),r.ok){d.resolve(r.payload);return}d.reject(new p(r.code,r.error))};o.addEventListener("message",jt),w({channel:O,v:R,type:"hello"});let L=(t,r=i)=>{if(K||o.parent===o)return Promise.reject(new p("HOST_UNAVAILABLE","No host frame. This page is not in an iframe."));return new Promise((d,c)=>{let m=setTimeout(()=>{se.delete(t.id),c(new p("HOST_TIMEOUT","Host did not answer in time."))},r);se.set(t.id,{resolve:d,reject:c,timer:m}),w(t)})},N=(t)=>L(t).then(()=>{return}),y={channel:O,v:R},et=(t)=>{if(!K&&o.parent!==o)w(t)},zt=()=>et({...y,type:"file-save"}),tt=()=>{if(!K&&o.parent!==o)w({...y,type:"microphone-close",id:f(S)})},qo=async()=>{if(V)throw new p("HOST_REJECTED","The microphone is already open in this frame.");if(u?.features?.microphone!==!0)throw new p("UNSUPPORTED","This OpenChamber cannot share the microphone with extensions.");let t=globalThis.AudioContext;if(typeof t!=="function")throw new p("UNSUPPORTED","This frame has no Web Audio.");let r=new t;if(r.sampleRate<it||r.sampleRate>at)throw r.close().catch(()=>{return}),new p("UNSUPPORTED",`Audio at ${r.sampleRate} Hz is not supported.`);let d=r.state==="suspended"?r.resume().catch(()=>{return}):void 0,c=ro(Math.round(r.sampleRate/4)),m=r.createScriptProcessor(1024,1,1);m.onaudioprocess=(B)=>c.pull(B.outputBuffer.getChannelData(0));let I=r.createMediaStreamDestination();m.connect(I);let b=new Set,ce={queue:c,endedListeners:b,release:()=>{m.onaudioprocess=null,m.disconnect(),c.clear();for(let B of I.stream.getTracks())B.stop();r.close().catch(()=>{return})}};V=ce;try{let B=await L({...y,type:"microphone-open",id:f(S),payload:{sampleRate:r.sampleRate}},ct);if(!B||!("opened"in B)||B.opened!==!0)throw new p("HOST_REJECTED","Host did not open the microphone.");if(await d,V!==ce)throw new p("DISCONNECTED","The microphone closed while it was opening.")}catch(B){if(V===ce)V=null;throw ce.release(),tt(),B}return{stream:I.stream,close:()=>{if(V!==ce)return;V=null,ce.release(),tt()},onEnded:(B)=>(b.add(B),()=>{b.delete(B)})}},Jt=(t)=>{if(!Xo(t)||!fr(t))return;t.preventDefault(),zt()},Yt=(t)=>{if(!Xo(t)||t.key!=="Escape"||u?.surface!=="popover"||!u.popover)return;t.preventDefault(),eo(u.popover.id,"escape").catch(()=>{return})},ke=()=>{let t=u?.surface==="popover"?u.popover:void 0;if(!t)return;let r=Ae||Oe;if(Bt===r)return;Bt=r,to(t.id,r).catch(()=>{return})},Ce=()=>{if(u?.surface!=="popover"||Ae)return;Ae=!0,ke()},Qt=(t)=>{if(u?.surface!=="popover"||t.relatedTarget!==null||!Ae)return;Ae=!1,ke()},Zt=()=>{if(u?.surface!=="popover"||Oe)return;Oe=!0,ke()},qt=()=>{if(u?.surface!=="popover"||!Oe)return;Oe=!1,ke()},W=(t,r=1024)=>{if(!t.trim()||t.length>r)throw new p("HOST_REJECTED",`Identity must contain 1 to ${r} characters.`)},ot=async(t,r)=>{if(t.kind!=="projects")W(t.projectId);let d=f(S);ie.set(d,r);try{await N({...y,type:"workspace-subscribe",id:f(S),payload:{subscriptionId:d,query:t}})}catch(c){if(ie.delete(d),!K)w({...y,type:"workspace-unsubscribe",id:f(S),payload:{subscriptionId:d}});throw c}return()=>{if(!ie.delete(d)||K)return;w({...y,type:"workspace-unsubscribe",id:f(S),payload:{subscriptionId:d}})}},er=async(t,r)=>{if(t.kind==="session")W(t.sessionId);if(t.kind==="project")W(t.projectId);let d=f(S);ae.set(d,r);try{await N({...y,type:"shells-subscribe",id:f(S),payload:{subscriptionId:d,scope:t}})}catch(c){if(ae.delete(d),!K)w({...y,type:"shells-unsubscribe",id:f(S),payload:{subscriptionId:d}});throw c}return()=>{if(!ae.delete(d)||K)return;w({...y,type:"shells-unsubscribe",id:f(S),payload:{subscriptionId:d}})}},Ue=async(t)=>{if("key"in t&&(t.key.length===0||t.key.length>nt))throw new p("HOST_REJECTED","Storage key must contain 1 to 128 characters.");if(t.op==="set"&&!de(t.value))throw new p("HOST_REJECTED","Storage values must be JSON.");if(t.op==="set"&&new TextEncoder().encode(JSON.stringify(t.value)).length>st)throw new p("HOST_REJECTED","Storage value exceeds 64 KiB.");if(t.scope==="device"&&u?.features?.deviceStorage!==!0)throw new p("UNSUPPORTED","This host does not support device storage.");let r=await L({...y,type:"storage",id:f(S),payload:t});if(!r||!("storage"in r)||r.op!==t.op)throw new p("HOST_REJECTED","Host did not return storage data.");return r},eo=(t,r)=>u?.features?.popovers!==!0&&!(u?.surface==="popover"&&u.popover?.id===t)?Promise.reject(new p("UNSUPPORTED","This host does not support popovers.")):N({...y,type:"popover-close",id:f(S),payload:r?{id:t,reason:r}:{id:t}}),to=(t,r)=>u?.features?.popovers!==!0&&!(u?.surface==="popover"&&u.popover?.id===t)?Promise.reject(new p("UNSUPPORTED","This host does not support popovers.")):N({...y,type:"popover-anchor",id:f(S),payload:{id:t,active:r}});return o.addEventListener("keydown",Yt,!0),o.addEventListener("pointerover",Ce),o.addEventListener("pointermove",Ce),o.addEventListener("pointerout",Qt),o.addEventListener("focus",Zt),o.addEventListener("blur",qt),{onAction:(t)=>(Te=t,()=>{if(Te===t)Te=null}),...Do(L,()=>f(S),W,(t)=>Promise.reject(new p("HOST_REJECTED",t))),onProjects:(t)=>ot({kind:"projects"},(r)=>{if(r.kind==="projects")t(r)}),onWorktrees:(t,r)=>ot({kind:"worktrees",projectId:t},(d)=>{if(d.kind==="worktrees")r(d)}),onSessions:(t,r)=>ot({kind:"sessions",projectId:t},(d)=>{if(d.kind==="sessions")r(d)}),onRunningShells:(t,r)=>er(t,r),readShellOutput:async(t,r)=>{W(t,Me);let d=r?.cursor;if(d!==void 0&&(!Number.isInteger(d)||d<0))throw new p("HOST_REJECTED","Shell output cursor must be a non-negative integer.");let c=r?.tailBytes;if(c!==void 0&&(!Number.isInteger(c)||c<1||c>ye))throw new p("HOST_REJECTED",`Shell output tailBytes must be an integer between 1 and ${ye}.`);let I=await L({...y,type:"shell-output",id:f(S),payload:{shellId:t,cursor:d,tailBytes:c}});if(!I||typeof I.output!=="string"||!Number.isFinite(I.cursor))throw new p("HOST_REJECTED","Host did not return shell output.");return I},stopShell:async(t)=>{if(W(t,Me),(await L({...y,type:"shell-stop",id:f(S),payload:{shellId:t}}))?.stopped!==!0)throw new p("HOST_REJECTED","Host did not stop the shell.");return{stopped:!0}},openSession:async(t,r)=>{W(t),await N({...y,type:"open-session",id:f(S),payload:{sessionId:t,messageId:r?.messageId}})},storage:{get:async(t,r)=>{let d=Be(r),c={op:"get",key:t};if(d)c.scope=d;let m=await Ue(c);return m.op==="get"&&m.found?m.value:void 0},set:async(t,r,d)=>{let c=Be(d),m={op:"set",key:t,value:r};if(c)m.scope=c;await Ue(m)},delete:async(t,r)=>{let d=Be(r),c={op:"delete",key:t};if(d)c.scope=d;await Ue(c)},keys:async(t)=>{let r=Be(t),d={op:"keys"};if(r)d.scope=r;let c=await Ue(d);if(c.op!=="keys")throw new p("HOST_REJECTED","Expected storage keys.");return c.keys}},onReady:(t)=>{if(a.add(t),u)t(u);return()=>{a.delete(t)}},onDirectory:(t)=>{if(E.add(t),u)t(u.directory);return()=>{E.delete(t)}},onSession:(t)=>{if(A.add(t),u)t(u.session);return()=>{A.delete(t)}},onSessionLifecycle:(t)=>{if(T.add(t),z)t(z);return()=>{T.delete(t)}},onConnection:(t)=>{if(h.add(t),u)t(u.connection);return()=>{h.delete(t)}},onSettings:(t)=>{if(C.add(t),u)t(u.settings);return()=>{C.delete(t)}},onItem:(t)=>{if(v.add(t),u)t(u.item);return()=>{v.delete(t)}},onBlock:(t)=>{if(j.add(t),u?.block)t(u.block);return()=>{j.delete(t)}},onServiceEvent:(t)=>(re.add(t),()=>{re.delete(t)}),onStatusControl:(t)=>(Ie.add(t),()=>{Ie.delete(t)}),onPopoverClosed:(t)=>(ge.add(t),()=>{ge.delete(t)}),setStatusControls:(t)=>{if(u?.features?.statusControls!==!0)return Promise.reject(new p("UNSUPPORTED","This host does not support status controls."));if(!co(t))return Promise.reject(new p("HOST_REJECTED","Status controls must have unique bounded ids and valid selected options."));return N({...y,type:"status-controls",id:f(S),payload:{controls:t}})},openPopover:(t)=>{if(u?.features?.popovers!==!0)return Promise.reject(new p("UNSUPPORTED","This host does not support popovers."));if(!ut(t))return Promise.reject(new p("HOST_REJECTED","Popover requests need bounded geometry and JSON data."));return N({...y,type:"popover-open",id:f(S),payload:t})},closePopover:eo,setPopoverAnchorActive:to,onResolve:(t)=>(Ee=t,()=>{if(Ee===t)Ee=null}),toast:(t)=>{let r=t.message.trim();if(!r||r.length>Le)return Promise.reject(new p("HOST_REJECTED",`Toast message must contain 1 to ${Le} characters.`));if(t.copy&&t.copy!==!0&&(!t.copy.text.length||t.copy.text.length>Pe))return Promise.reject(new p("HOST_REJECTED",`Toast copy text must contain 1 to ${Pe} characters.`));return N({channel:O,v:R,type:"toast",id:f(S),payload:{...t,message:r}})},openUrl:(t)=>N({channel:O,v:R,type:"open-url",id:f(S),payload:{url:t}}),...Ao(N,()=>f(S),(t)=>Promise.reject(new p("HOST_REJECTED",t))),answerBlock:(t)=>N({channel:O,v:R,type:"block-answer",id:f(S),payload:{text:t.trim().slice(0,Tt)}}),writeClipboard:(t)=>N({channel:O,v:R,type:"clipboard-write",id:f(S),payload:{text:t}}),compose:(t)=>N({channel:O,v:R,type:"compose",id:f(S),payload:t}),attach:(t)=>N({channel:O,v:R,type:"attach",id:f(S),payload:q(t)}),startSession:async(t)=>{if(t.projectId!==void 0)W(t.projectId);let r=t.worktree;if(r&&r!==!0)if(r.kind==="existing")W(r.directory);else{if(r.name!==void 0)W(r.name,200);if(r.baseBranch!==void 0)W(r.baseBranch,200)}let d=await L({channel:O,v:R,type:"start-session",id:f(S),payload:ht(t)},e.requestTimeoutMs??180000);if(!St(d))throw new p("HOST_REJECTED","Host did not return a session.");return d},prompt:(t)=>L({channel:O,v:R,type:"prompt",id:f(S),payload:mt(t)}).then((r)=>{if(!ft(r))throw new p("HOST_REJECTED","Host did not return a prompt result.");return r}),...wo(N,()=>f(S),(t,r)=>Promise.reject(new p(t,r)),()=>u?.features?.sessionLinks===!0),close:()=>N({channel:O,v:R,type:"close",id:f(S)}),oauthStart:()=>N({channel:O,v:R,type:"oauth-start",id:f(S)}),oauthDisconnect:()=>N({channel:O,v:R,type:"oauth-disconnect",id:f(S)}),request:(t)=>($e(t.path)?L({channel:O,v:R,type:"request",id:f(S),payload:t}):Ho()).then((r)=>{if(!Ve(r))throw new p("HOST_REJECTED","Host request result was empty.");return r}),serviceRequest:(t)=>($e(t.path)?L({channel:O,v:R,type:"service-request",id:f(S),payload:t}):Ho()).then((r)=>{if(!Ve(r))throw new p("HOST_REJECTED","Host service request result was empty.");return r}),serviceStatus:()=>L({channel:O,v:R,type:"service-status",id:f(S)}).then((t)=>{if(!xt(t))throw new p("HOST_REJECTED","Host did not return service status.");return t}),readFile:(t)=>(le(t)?L({channel:O,v:R,type:"file-read",id:f(S),payload:{path:t}}):Fe()).then((r)=>{if(!bt(r))throw new p("HOST_REJECTED","Host did not return file content.");return r}),writeFile:(t,r)=>{if(!le(t))return Fe();if(r.length>De)return Promise.reject(new p("FILE_TOO_LARGE",`Content is over ${De} characters.`));return L({channel:O,v:R,type:"file-write",id:f(S),payload:{path:t,content:r}}).then((d)=>{if(!kt(d))throw new p("HOST_REJECTED","Host did not confirm the write.");return d})},listDir:(t)=>(le(t)?L({channel:O,v:R,type:"file-list",id:f(S),payload:{path:t}}):Fe()).then((r)=>{if(!Ct(r))throw new p("HOST_REJECTED","Host did not return directory entries.");return r}),stat:(t)=>(le(t)?L({channel:O,v:R,type:"file-stat",id:f(S),payload:{path:t}}):Fe()).then((r)=>{if(!Ut(r))throw new p("HOST_REJECTED","Host did not return file status.");return r}),generate:(t)=>{let r=t.prompt.trim(),d=t.system?.trim();if(r.length===0||r.length>Xe)return Promise.reject(new p("HOST_REJECTED",`Prompt must be 1 to ${Xe} characters.`));if(d!==void 0&&(d.length===0||d.length>He))return Promise.reject(new p("HOST_REJECTED",`System prompt must be 1 to ${He} characters.`));let c=t.maxOutputTokens===void 0?void 0:Math.min(Ot,Math.max(1,Math.floor(t.maxOutputTokens)));if(c!==void 0&&!Number.isFinite(c))return Promise.reject(new p("HOST_REJECTED","maxOutputTokens must be a number."));let m={prompt:r};if(d!==void 0)m.system=d;if(c!==void 0)m.maxOutputTokens=c;return L({channel:O,v:R,type:"generate",id:f(S),payload:m},e.requestTimeoutMs??Rt).then((I)=>{if(!Mt(I))throw new p("HOST_REJECTED","Host did not return generated text.");return I})},onLateGenerateResult:(t)=>{ne.add(t);for(let r of Ze.splice(0))x([t],r);return Wt(),()=>{ne.delete(t)}},openMicrophone:qo,setBadge:(t)=>N({channel:O,v:R,type:"badge",id:f(S),payload:{count:It(t)}}),setHeight:(t)=>N({channel:O,v:R,type:"resize",id:f(S),payload:{height:gt(t)}}),onFileOpen:(t)=>{if(xe.add(t),!qe)qe=!0,o.addEventListener("keydown",Jt,!0);if(fe)t(fe);return()=>{xe.delete(t)}},onFileSnapshot:(t)=>(Se=t,()=>{if(Se===t)Se=null}),onFileSaved:(t)=>(be.add(t),()=>{be.delete(t)}),reportFileChange:(t)=>et({...y,type:"file-change",payload:{dirty:t.dirty,edited:t.edited}}),requestFileSave:zt,reportFileUnsupported:()=>et({...y,type:"file-unsupported"}),dispose:()=>{for(let t of ie.keys())w({...y,type:"workspace-unsubscribe",id:f(S),payload:{subscriptionId:t}});ie.clear();for(let t of ae.keys())w({...y,type:"shells-unsubscribe",id:f(S),payload:{subscriptionId:t}});if(ae.clear(),V)tt(),V.release(),V=null;if(K=!0,Ee=null,Te=null,Se=null,xe.clear(),be.clear(),qe)o.removeEventListener("keydown",Jt,!0);o.removeEventListener("message",jt),o.removeEventListener("keydown",Yt,!0),o.removeEventListener("pointerover",Ce),o.removeEventListener("pointermove",Ce),o.removeEventListener("pointerout",Qt),o.removeEventListener("focus",Zt),o.removeEventListener("blur",qt);for(let t of se.values())clearTimeout(t.timer),t.reject(new p("HOST_UNAVAILABLE","Host client was disposed."));se.clear(),a.clear(),E.clear(),A.clear(),T.clear(),h.clear(),C.clear(),v.clear(),j.clear(),re.clear(),Ie.clear(),ge.clear(),ne.clear(),Ze.length=0}}};var $o=["browser.open","browser.snapshot","browser.click","browser.type","browser.select","browser.scroll","browser.back","browser.forward","browser.inspect","browser.capture","browser.resize","browser.close"];var Ln=new Set($o);var Vo=["none","agent","user"];var wn=new Set(Vo);var Ar=[["--oc-bg","background"],["--oc-elevated","elevated"],["--oc-fg","foreground"],["--oc-muted","muted"],["--oc-subtle","subtle"],["--oc-border","border"],["--oc-hover","hover"],["--oc-selection","selection"],["--oc-focus","focus"],["--oc-primary","primary"],["--oc-muted-surface","mutedSurface"],["--oc-elevated-fg","elevatedForeground"],["--oc-active","active"],["--oc-selection-fg","selectionForeground"],["--oc-primary-fg","primaryForeground"],["--oc-primary-text","primaryText"],["--oc-success-text","successText"],["--oc-warning-text","warningText"],["--oc-error-text","errorText"],["--oc-info-text","infoText"],["--oc-success","success"],["--oc-warning","warning"],["--oc-error","error"],["--oc-info","info"],["--oc-font","font"],["--oc-mono","mono"],["--oc-radius","radius"],["--surface-background","background"],["--surface-elevated","elevated"],["--surface-foreground","foreground"],["--surface-muted-foreground","muted"],["--surface-subtle","subtle"],["--interactive-border","border"],["--interactive-hover","hover"],["--interactive-selection","selection"],["--interactive-focus-ring","focus"],["--primary","primary"],["--surface-muted","mutedSurface"],["--surface-elevated-foreground","elevatedForeground"],["--interactive-active","active"],["--interactive-selection-foreground","selectionForeground"],["--primary-foreground","primaryForeground"],["--primary-text","primaryText"],["--success-text","successText"],["--warning-text","warningText"],["--error-text","errorText"],["--info-text","infoText"],["--status-success","success"],["--status-warning","warning"],["--status-error","error"],["--status-info","info"],["--font-sans","font"],["--font-mono","mono"],["--radius","radius"]],Or=[["--oc-syntax-keyword","--syntax-keyword","syntaxKeyword"],["--oc-syntax-string","--syntax-string","syntaxString"],["--oc-syntax-number","--syntax-number","syntaxNumber"],["--oc-syntax-function","--syntax-function","syntaxFunction"],["--oc-syntax-type","--syntax-type","syntaxType"],["--oc-syntax-comment","--syntax-comment","syntaxComment"],["--oc-syntax-variable","--syntax-variable","syntaxVariable"],["--oc-syntax-operator","--syntax-operator","syntaxOperator"]],Fo=(e,o)=>{o.style.colorScheme=e.mode;for(let[n,i]of Ar)o.style.setProperty(n,e.tokens[i]);for(let[n,i,a]of Or){let E=e.tokens[a]??"";o.style.setProperty(n,E),o.style.setProperty(i,E)}o.style.setProperty("font-family",e.tokens.font),o.style.setProperty("font-size",e.tokens.fontSize??"0.875rem"),o.style.setProperty("line-height","1.45"),o.style.setProperty("color",e.tokens.foreground)},vt=(e,o)=>{if(Fo(e.theme,o),o.dataset)o.dataset.ocSurface=e.surface,o.dataset.ocTheme=e.theme.mode};var Rr={"surface-background":"bg","surface-elevated":"elevated","surface-elevated-foreground":"elevated-fg","surface-foreground":"fg","surface-muted-foreground":"muted","surface-muted":"muted-surface","surface-subtle":"subtle","interactive-border":"border","interactive-hover":"hover","interactive-active":"active","interactive-selection":"selection","interactive-selection-foreground":"selection-fg","interactive-focus-ring":"focus",primary:"primary","primary-foreground":"primary-fg","primary-text":"primary-text","success-text":"success-text","warning-text":"warning-text","error-text":"error-text","info-text":"info-text","status-success":"success","status-warning":"warning","status-error":"error","status-info":"info","font-sans":"font","font-mono":"mono",radius:"radius"},k=(e,o)=>`var(--${e}, var(--oc-${Rr[e]}, ${o}))`,Y=k("surface-background","transparent"),We=k("surface-elevated","transparent"),pe=k("surface-elevated-foreground","inherit"),F=k("surface-foreground","inherit"),U=k("surface-muted-foreground","gray"),hr=k("surface-muted","transparent"),ee=k("interactive-border","currentColor"),G=k("interactive-hover","transparent"),te=k("interactive-active","transparent"),Lt=k("interactive-selection","transparent"),Pt=k("interactive-selection-foreground","inherit"),J=k("primary","currentColor"),wt=k("primary-text","inherit"),Gt=k("error-text","inherit"),mr=k("font-sans","inherit"),Dt=k("font-mono","monospace"),jo=k("radius","9px"),Xt=`calc(${jo} - 2px)`,Bo=`calc(${jo} - 4px)`,M=(e,o,n="transparent")=>`color-mix(in srgb, ${e} ${o}%, ${n})`,Ko=`background-image: linear-gradient(${G}, ${G});`,Ht=(e,o="0.5px")=>`box-shadow: inset 0 0 0 ${o} ${e}, var(--oc-sdk-field-lift);`,$t="border-color: var(--oc-sdk-edge); box-shadow: var(--oc-sdk-raised-lift);",Wo="box-shadow: var(--oc-sdk-lit);",Vt=`inset 0 0.5px 0 0 ${M(F,8)}, 0 1px 2px 0 rgb(0 0 0 / 0.4)`,Ir=`
:root {
  --oc-sdk-edge: ${M(F,16)};
  --oc-sdk-field-bg: ${We};
  --oc-sdk-raised-bg: ${Y};
  --oc-sdk-field-lift: inset 0 1px 2px 0 rgb(0 0 0 / 0.04);
  --oc-sdk-raised-lift: 0 1px 1.5px 0 rgb(0 0 0 / 0.08);
  --oc-sdk-lit: inset 0 1px 0 0 rgb(255 255 255 / 0.2), 0 1px 1.5px 0 rgb(0 0 0 / 0.1);
  --oc-sdk-float-edge: rgb(0 0 0 / 0.14);
  --oc-sdk-float: inset 0 1px 0 0 rgb(255 255 255 / 0.7), 0 1px 2px -0.5px rgb(0 0 0 / 0.06), 0 4px 8px -2px rgb(0 0 0 / 0.08), 0 12px 20px -4px rgb(0 0 0 / 0.06);
}
:root[data-oc-theme="dark"] {
  --oc-sdk-edge: ${M(F,14)};
  --oc-sdk-field-bg: ${M(Y,50,We)};
  --oc-sdk-raised-bg: ${We};
  --oc-sdk-field-lift: ${Vt};
  --oc-sdk-raised-lift: ${Vt};
  --oc-sdk-lit: ${Vt};
  --oc-sdk-float-edge: rgb(0 0 0 / 0.55);
  --oc-sdk-float: inset 0 1px 0 0 rgb(255 255 255 / 0.04), inset 0 0 0 0.5px rgb(255 255 255 / 0.08), 0 8px 16px 0 rgb(0 0 0 / 0.25), 0 4px 8px 0 rgb(0 0 0 / 0.25);
}`,Ke=(e)=>{let o=k(`status-${e}`,"currentColor");return`
.oc-sdk[data-tone="${e}"], .oc-sdk [data-tone="${e}"] { --oc-sdk-tone: ${o}; --oc-sdk-tone-text: ${k(`${e}-text`,"inherit")}; }`},s=(e)=>`calc(${e}rem / 14)`,gr=`
.oc-sdk { box-sizing: border-box; font-size: 0.875rem; line-height: 1.45; }
.oc-sdk *, .oc-sdk *::before, .oc-sdk *::after { box-sizing: border-box; }
/* :where() keeps the reset at zero specificity so every primitive class below overrides it. */
:where(.oc-sdk) :where(button, input, textarea), :where(button.oc-sdk, input.oc-sdk, textarea.oc-sdk) { font: inherit; color: inherit; margin: 0; }
:where(.oc-sdk) :where(button), :where(button.oc-sdk) { cursor: pointer; background: none; border: 0; padding: 0; }
.oc-sdk button:disabled, button.oc-sdk:disabled, .oc-sdk[aria-disabled="true"], .oc-sdk [aria-disabled="true"] { opacity: .5; pointer-events: none; }

.oc-sdk-btn { display: inline-flex; align-items: center; justify-content: center; gap: ${s(8)}; height: ${s(32)}; padding: 0 ${s(12)}; border: 1px solid transparent; font-size: 0.875rem; font-weight: 500; line-height: 1; white-space: nowrap; }
.oc-sdk-btn[data-size="sm"] { gap: ${s(6)}; height: ${s(28)}; padding: 0 ${s(10)}; font-size: 0.8125rem; }
.oc-sdk-btn[data-size="xs"] { gap: ${s(4)}; height: ${s(24)}; padding: 0 ${s(8)}; font-size: 0.75rem; }
.oc-sdk-btn[data-loading="true"] { opacity: .5; pointer-events: none; }
.oc-sdk-btn > .oc-sdk-spinner-ring { width: ${s(14)}; height: ${s(14)}; }

.oc-sdk-field { display: flex; flex-direction: column; gap: ${s(4)}; min-width: 0; }
.oc-sdk-field-label { font-size: 0.8125rem; font-weight: 500; }
.oc-sdk-field-note { font-size: 0.75rem; }
.oc-sdk-input { display: block; width: 100%; min-width: 0; height: ${s(32)}; padding: 0 ${s(10)}; border: 0; font-size: 0.875rem; line-height: 1.45; appearance: none; }
textarea.oc-sdk-input { height: auto; padding: ${s(8)} ${s(10)}; resize: vertical; }

.oc-sdk-search { position: relative; min-width: 0; }
.oc-sdk-search .oc-sdk-input { padding-left: ${s(34)}; padding-right: ${s(34)}; }
.oc-sdk-search-icon { position: absolute; left: ${s(11)}; top: 50%; transform: translateY(-50%); pointer-events: none; }
.oc-sdk-search-clear { position: absolute; right: ${s(6)}; top: 50%; transform: translateY(-50%); display: none; align-items: center; justify-content: center; width: ${s(24)}; height: ${s(24)}; }
.oc-sdk-search[data-active="true"] .oc-sdk-search-clear { display: inline-flex; }

.oc-sdk-select { position: relative; display: flex; flex-direction: column; gap: ${s(4)}; min-width: 0; }
.oc-sdk-trigger { display: inline-flex; align-items: center; gap: ${s(6)}; align-self: flex-start; width: auto; max-width: 100%; min-width: 0; height: ${s(28)}; padding: 0 ${s(10)}; border: 1px solid transparent; font-size: 0.8125rem; text-align: left; }
.oc-sdk-trigger-value { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-trigger-chevron { flex: 0 0 auto; }
.oc-sdk-popup { position: fixed; z-index: 50; display: flex; flex-direction: column; gap: ${s(2)}; min-width: ${s(160)}; max-width: calc(100vw - ${s(16)}); max-height: min(${s(320)}, calc(100vh - ${s(16)})); overflow: auto; padding: ${s(4)}; border: 1px solid transparent; }
.oc-sdk-popup-search { flex: 0 0 auto; padding: ${s(2)} ${s(2)} ${s(4)}; }
.oc-sdk-popup-search .oc-sdk-input { height: ${s(28)}; font-size: 0.8125rem; }
.oc-sdk-option { display: flex; align-items: center; gap: ${s(8)}; width: 100%; padding: ${s(6)} ${s(8)}; font-size: 0.8125rem; text-align: left; }
.oc-sdk-option-label { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-option-hint { flex: 0 0 auto; font-size: 0.75rem; }
.oc-sdk-option-check { flex: 0 0 auto; display: inline-flex; width: ${s(14)}; visibility: hidden; }
.oc-sdk-option[aria-selected="true"] > .oc-sdk-option-check { visibility: visible; }
.oc-sdk-popup-empty { padding: ${s(8)}; font-size: 0.8125rem; }

.oc-sdk-check { display: inline-flex; align-items: flex-start; gap: ${s(8)}; width: 100%; text-align: left; }
.oc-sdk-check-box { flex: 0 0 auto; display: inline-flex; align-items: center; justify-content: center; width: ${s(14)}; height: ${s(14)}; margin-top: ${s(3)}; border: 1px solid transparent; }
.oc-sdk-check-box > svg { display: none; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-box > svg { display: block; }
.oc-sdk-check-thumb { flex: 0 0 auto; position: relative; width: ${s(36)}; height: ${s(20)}; --oc-sdk-thumb-travel: ${s(16)}; }
.oc-sdk-check-thumb::after { content: ""; position: absolute; top: ${s(2)}; left: ${s(2)}; width: ${s(16)}; height: ${s(16)}; }
.oc-sdk-check-text { display: flex; flex-direction: column; min-width: 0; }
.oc-sdk-check-label { font-size: 0.875rem; }
.oc-sdk-check-desc { font-size: 0.75rem; }

.oc-sdk-tabs { display: inline-flex; gap: ${s(2)}; padding: ${s(2)}; max-width: 100%; overflow: auto; }
.oc-sdk-tab { display: inline-flex; align-items: center; gap: ${s(6)}; height: ${s(28)}; padding: 0 ${s(10)}; border: 1px solid transparent; font-size: 0.8125rem; font-weight: 500; white-space: nowrap; }
.oc-sdk-tab-count { font-size: 0.75rem; font-variant-numeric: tabular-nums; }

.oc-sdk-badge { display: inline-flex; align-items: center; padding: ${s(1)} ${s(6)}; font-size: ${s(11)}; font-weight: 500; line-height: ${s(16)}; white-space: nowrap; }

.oc-sdk-list { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.oc-sdk-row { display: flex; align-items: center; gap: ${s(8)}; width: 100%; padding: ${s(6)} ${s(8)}; text-align: left; }
.oc-sdk-row-lead { flex: 0 0 auto; width: ${s(64)}; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.75rem; }
.oc-sdk-row-main { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; }
.oc-sdk-row-title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-row-sub { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.75rem; }
.oc-sdk-row-meta { flex: 0 0 auto; font-size: 0.75rem; font-variant-numeric: tabular-nums; }
.oc-sdk-list-empty { padding: ${s(16)} ${s(8)}; text-align: center; font-size: 0.8125rem; }

.oc-sdk-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: ${s(4)}; padding: ${s(40)} ${s(16)}; text-align: center; }
.oc-sdk-empty-title { margin: 0; font-size: 0.8125rem; font-weight: 600; }
.oc-sdk-empty-body { margin: 0; max-width: 32rem; font-size: 0.8125rem; }
.oc-sdk-empty-action { margin-top: ${s(12)}; }

@keyframes oc-sdk-spin { to { transform: rotate(360deg); } }
.oc-sdk-spinner { display: inline-flex; align-items: center; gap: ${s(8)}; font-size: 0.8125rem; }
.oc-sdk-spinner-ring { width: ${s(16)}; height: ${s(16)}; border: 2px solid transparent; animation: oc-sdk-spin .8s linear infinite; }
.oc-sdk-spinner[data-size="sm"] .oc-sdk-spinner-ring { width: ${s(12)}; height: ${s(12)}; }

.oc-sdk-banner { display: flex; align-items: flex-start; gap: ${s(12)}; padding: ${s(8)} ${s(12)}; border: 1px solid transparent; }
.oc-sdk-banner-text { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: ${s(2)}; }
.oc-sdk-banner-title { font-size: 0.8125rem; font-weight: 500; }
.oc-sdk-banner-body { font-size: 0.8125rem; }
.oc-sdk-banner-action { flex: 0 0 auto; }

.oc-sdk-separator { display: flex; align-items: center; gap: ${s(8)}; width: 100%; margin: ${s(8)} 0; font-size: 0.75rem; }
.oc-sdk-separator::before, .oc-sdk-separator::after { content: ""; flex: 1 1 auto; height: 1px; }
.oc-sdk-separator[data-labeled="false"]::after { display: none; }
.oc-sdk-popup > .oc-sdk-separator { margin: ${s(4)} 0; }

.oc-sdk-progress { display: flex; flex-direction: column; gap: ${s(4)}; min-width: 0; }
.oc-sdk-progress-label { display: flex; justify-content: space-between; font-size: 0.75rem; font-variant-numeric: tabular-nums; }
.oc-sdk-progress-track { height: ${s(6)}; overflow: hidden; }
.oc-sdk-progress-fill { height: 100%; transform-origin: left; transition: transform 200ms ease-out; }
.oc-sdk-progress-value { display: inline-flex; align-items: center; gap: ${s(2)}; }
.oc-sdk-progress[data-done="true"] .oc-sdk-progress-value { font-weight: 600; }

.oc-sdk-menu { position: relative; display: inline-flex; }

.oc-sdk-text { white-space: pre-wrap; overflow-wrap: anywhere; }
.oc-sdk-text img { display: block; max-width: 100%; margin: ${s(8)} 0; }

/* Under a finger the controls reach the app's touch sizes: rows and options 44px like its sheets, every other
   control at least 36px. Inputs keep 16px text, below which iOS zooms the page on focus. */
@media (pointer: coarse) {
  .oc-sdk-btn, .oc-sdk-input { height: ${s(40)}; }
  .oc-sdk-btn[data-size="sm"], .oc-sdk-btn[data-size="xs"], .oc-sdk-trigger, .oc-sdk-tab, .oc-sdk-popup-search .oc-sdk-input { height: ${s(36)}; }
  .oc-sdk-input, .oc-sdk-popup-search .oc-sdk-input { font-size: max(16px, 0.875rem); }
  .oc-sdk-search-clear { width: ${s(36)}; height: ${s(36)}; right: 0; }
  .oc-sdk-row, .oc-sdk-option { min-height: ${s(44)}; }
  .oc-sdk-check { min-height: ${s(36)}; padding: ${s(8)} 0; }
}
`,zo=`${Ir}
.oc-sdk { color: ${F}; font-family: ${mr}; }
.oc-sdk :focus-visible, .oc-sdk:focus-visible { outline: none; }
.oc-sdk :where(button, a[href], [role="button"], [role="tab"], [role="option"]):focus-visible, button.oc-sdk:focus-visible { ${Ko} }
.oc-sdk-mono { font-family: ${Dt}; }
.oc-sdk-muted { color: ${U}; }
${Ke("success")}${Ke("warning")}${Ke("error")}${Ke("info")}
.oc-sdk[data-tone="primary"], .oc-sdk [data-tone="primary"] { --oc-sdk-tone: ${J}; --oc-sdk-tone-text: ${wt}; }

.oc-sdk-btn { border-radius: ${Xt}; transition: background 150ms ease-out, color 150ms ease-out; }
.oc-sdk-btn[data-size="xs"] { border-radius: ${Bo}; }
.oc-sdk-btn[data-variant="default"] { color: ${wt}; background: ${M(J,10,Y)}; border-color: ${M(J,12)}; ${Wo} }
.oc-sdk-btn[data-variant="default"]:hover { background: ${M(J,16,Y)}; }
.oc-sdk-btn[data-variant="default"]:active { background: ${M(J,22,Y)}; box-shadow: none; }
.oc-sdk-btn[data-variant="secondary"] { background: ${hr}; color: var(--oc-fg); }
.oc-sdk-btn[data-variant="secondary"]:hover { background-image: linear-gradient(${G}, ${G}); }
.oc-sdk-btn[data-variant="secondary"]:active { background-image: linear-gradient(${te}, ${te}); }
.oc-sdk-btn[data-variant="outline"] { background: var(--oc-sdk-raised-bg); color: ${pe}; ${$t} }
.oc-sdk-btn[data-variant="outline"]:hover { background-image: linear-gradient(${G}, ${G}); }
.oc-sdk-btn[data-variant="outline"]:active { background-image: linear-gradient(${te}, ${te}); box-shadow: none; }
.oc-sdk-btn[data-variant="ghost"] { background: transparent; }
.oc-sdk-btn[data-variant="ghost"]:hover { background: ${G}; }
.oc-sdk-btn[data-variant="ghost"]:active { background: ${te}; }
.oc-sdk-btn[data-variant="destructive"] { --oc-sdk-tone: ${k("status-error","red")}; color: ${Gt}; background: ${M("var(--oc-sdk-tone)",7,Y)}; border-color: ${M("var(--oc-sdk-tone)",12)}; ${Wo} }
.oc-sdk-btn[data-variant="destructive"]:hover { background: ${M("var(--oc-sdk-tone)",9,Y)}; }
.oc-sdk-btn[data-variant="destructive"]:active { background: ${M("var(--oc-sdk-tone)",11,Y)}; box-shadow: none; }

.oc-sdk-field-note { color: ${U}; }
.oc-sdk-field[data-invalid="true"] .oc-sdk-field-note { color: ${Gt}; }
.oc-sdk-input { border-radius: ${Xt}; background: var(--oc-sdk-field-bg); color: ${pe}; ${Ht("var(--oc-sdk-edge)")} transition: background 150ms ease-out; }
.oc-sdk-input::placeholder { color: ${U}; }
.oc-sdk-input:hover:not(:focus) { background-image: linear-gradient(${G}, ${G}); }
.oc-sdk-input:focus, .oc-sdk-input:focus-visible { ${Ht(M(F,26),"1px")} }
.oc-sdk-field[data-invalid="true"] .oc-sdk-input, .oc-sdk-field[data-invalid="true"] .oc-sdk-input:focus { ${Ht(k("status-error","red"),"1px")} }
.oc-sdk-input[data-mono="true"] { font-family: ${Dt}; }

.oc-sdk-search-icon { color: ${U}; }
.oc-sdk-search[data-active="true"] .oc-sdk-search-icon { color: ${J}; }
.oc-sdk-search-clear { border-radius: ${Bo}; color: ${U}; }
.oc-sdk-search-clear:hover { background: ${G}; color: ${F}; }

.oc-sdk-trigger { border-radius: ${Xt}; background: var(--oc-sdk-raised-bg); color: ${pe}; ${$t} transition: background 150ms ease-out; }
.oc-sdk-trigger:hover { background-image: linear-gradient(${G}, ${G}); }
.oc-sdk-trigger[aria-expanded="true"] { background-image: linear-gradient(${te}, ${te}); }
.oc-sdk-trigger-value[data-empty="true"] { color: ${U}; }
.oc-sdk-trigger-chevron { color: ${U}; }
/* The app's floating level: the glass edge (a hairline ring and a lit top line, dark outside and light inside in dark themes) over soft shadows. The outer ring is the border, over the page like the app's. */
.oc-sdk-popup { --surface-foreground: ${pe}; border-color: var(--oc-sdk-float-edge); border-radius: 12px; background: ${We}; background-clip: padding-box; color: ${pe}; box-shadow: var(--oc-sdk-float); }
.oc-sdk-option { border-radius: 8px; }
.oc-sdk-option[data-active="true"] { background: ${G}; }
/* A selected option shows a check mark in the text colour, like the app's own pickers. Options without the mark come
   from bundles built before it existed and keep the selection fill as their only sign of the choice. */
.oc-sdk-option[aria-selected="true"]:not([data-mark]) { background: ${Lt}; color: ${Pt}; }
.oc-sdk-option-check { color: ${F}; }
.oc-sdk-option[data-destructive="true"] { color: ${Gt}; }
.oc-sdk-option[data-destructive="true"][data-active="true"] { background: ${M(k("status-error","red"),10)}; }
.oc-sdk-option-hint { color: ${U}; }
.oc-sdk-popup-empty { color: ${U}; }

/* Checked stays neutral: the mark carries the state, and the primary colour stays with primary actions. */
.oc-sdk-check-box { border-color: ${ee}; border-radius: 4px; color: ${F}; transition: border-color 150ms ease-out; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-box { border-color: ${M(F,60,ee)}; }
.oc-sdk-check-thumb { border-radius: 9999px; background: ${ee}; transition: background 150ms ease-out; }
.oc-sdk-check-thumb::after { border-radius: 9999px; background: ${Y}; transition: transform 150ms ease-out; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb { background: ${J}; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb::after { transform: translateX(var(--oc-sdk-thumb-travel, 16px)); }
.oc-sdk-check:focus-visible { box-shadow: none; }
.oc-sdk-check:focus-visible .oc-sdk-check-box, .oc-sdk-check:focus-visible .oc-sdk-check-thumb { ${Ko} }
.oc-sdk-check-desc { color: ${U}; }

.oc-sdk-tabs { border-radius: 10px; }
.oc-sdk-tabs[data-track="true"] { background: ${M(F,4)}; box-shadow: inset 0 1px 2px 0 rgb(0 0 0 / 0.16); }
.oc-sdk-tab { border-radius: 8px; color: ${U}; transition: color 150ms ease-out, background 150ms ease-out; }
.oc-sdk-tab:hover { color: ${F}; }
.oc-sdk-tab[aria-selected="true"] { color: ${Pt}; background: ${Lt}; border-color: ${ee}; }
.oc-sdk-tabs[data-track="true"] .oc-sdk-tab[aria-selected="true"] { color: ${pe}; background: var(--oc-sdk-raised-bg); ${$t} }
.oc-sdk-tab-count { color: ${U}; }

/* The app's neutral badge: a step of the text colour, the same in every theme. */
.oc-sdk-badge { border-radius: 9999px; background: ${M(F,6)}; color: ${U}; }
.oc-sdk-badge[data-tone] { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); background: ${M("var(--oc-sdk-tone)",15)}; }

.oc-sdk-row { border-radius: 6px; transition: background 120ms ease-out; }
.oc-sdk-row:hover, .oc-sdk-row[data-active="true"] { background: ${G}; }
.oc-sdk-row[aria-selected="true"] { background: ${Lt}; color: ${Pt}; }
.oc-sdk-row-lead { font-family: ${Dt}; color: ${U}; }
.oc-sdk-row-sub { color: ${U}; }
.oc-sdk-row-meta { color: ${U}; }
.oc-sdk-row[aria-selected="true"] .oc-sdk-row-lead, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-sub, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-meta { color: inherit; opacity: .75; }
.oc-sdk-list-empty { color: ${U}; }

.oc-sdk-empty-body { color: ${U}; }

.oc-sdk-spinner { color: ${U}; }
.oc-sdk-spinner-ring { border-color: ${ee}; border-top-color: ${J}; border-radius: 9999px; }

/* Set apart by its tint alone, like the app's banners. */
.oc-sdk-banner { border-color: transparent; border-radius: 8px; background: ${M("var(--oc-sdk-tone)",10)}; }
.oc-sdk-banner-title { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); }
.oc-sdk-banner-body { color: ${U}; }

.oc-sdk-separator { color: ${U}; }
.oc-sdk-separator::before, .oc-sdk-separator::after { background: ${M(ee,40)}; }

.oc-sdk-progress-label { color: ${U}; }
/* The app's progress: a groove a step of the text colour, green once done. Older bundles mark done only through aria-valuenow. */
.oc-sdk-progress-track { border-radius: 9999px; background: ${M(F,6)}; }
.oc-sdk-progress-fill { border-radius: 9999px; background: var(--oc-sdk-tone, ${J}); }
.oc-sdk-progress-track[aria-valuenow="100"] > .oc-sdk-progress-fill:not([data-tone]) { background: ${k("status-success","currentColor")}; }
.oc-sdk-progress[data-done="true"] .oc-sdk-progress-value { color: ${k("success-text","inherit")}; }

.oc-sdk-text a { color: ${wt}; text-decoration: underline; text-underline-offset: 2px; }
.oc-sdk-text img { border-radius: 8px; border: 1px solid ${M(ee,60)}; }
`,P=`
${rt}
${gr}
${zo}`;var me=Nt(),Yo=document.querySelector("#root");if(!Yo)throw Error("missing #root");var _=(e,o,n)=>{let i=document.createElement(e);if(o)i.className=o;if(n!==void 0)i.textContent=n;return i},Qo=document.createElement("style");Qo.textContent=`
  :root { color-scheme: light dark; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 16px 18px 22px;
    background: var(--oc-bg, #fff);
    color: var(--oc-fg, #111);
    font: 13px/1.5 var(--oc-font, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif);
  }
  h1 { margin: 0 0 2px; font-size: 15px; font-weight: 600; letter-spacing: -0.01em; }
  .lede { margin: 0 0 18px; color: var(--oc-muted, #666); max-width: 46ch; }
  section { border-top: 1px solid var(--oc-border, #e6e6e6); padding-top: 14px; margin-top: 14px; }
  section:first-of-type { border-top: 0; padding-top: 0; margin-top: 0; }
  h2 {
    margin: 0 0 10px; font-size: 11px; font-weight: 600; text-transform: uppercase;
    letter-spacing: 0.07em; color: var(--oc-muted, #666);
  }
  .row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .btn {
    appearance: none; border: 1px solid var(--oc-border, #d8d8d8); background: var(--oc-elevated, #fafafa);
    color: inherit; font: inherit; font-weight: 500; padding: 6px 12px; border-radius: var(--oc-radius, 7px);
    cursor: pointer;
  }
  .btn:hover:not(:disabled) { background: var(--oc-hover, #f0f0f0); }
  .btn:disabled { opacity: 0.55; cursor: default; }
  .btn.primary { background: var(--oc-primary, #2563eb); border-color: transparent; color: var(--oc-primary-fg, #fff); }
  .btn.primary:hover:not(:disabled) { filter: brightness(1.06); background: var(--oc-primary, #2563eb); }
  .btn.danger { color: var(--oc-error-text, #b42318); }
  input[type="password"], input[type="text"] {
    flex: 1 1 220px; min-width: 0; font: inherit; padding: 6px 9px; border-radius: var(--oc-radius, 7px);
    border: 1px solid var(--oc-border, #d8d8d8); background: var(--oc-elevated, #fff); color: inherit;
  }
  input:focus-visible, .btn:focus-visible { outline: 2px solid var(--oc-focus, #2563eb); outline-offset: 1px; }
  dl { display: grid; grid-template-columns: max-content 1fr; gap: 6px 14px; margin: 0; }
  dt { color: var(--oc-muted, #666); }
  dd { margin: 0; overflow-wrap: anywhere; }
  code {
    background: var(--oc-elevated, #f4f4f4); border-radius: 4px; padding: 1px 5px;
    font: 11.5px/1.4 var(--oc-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
  }
  .meter { margin: 0 0 10px; }
  .meter-head { display: flex; justify-content: space-between; gap: 10px; margin-bottom: 4px; }
  .meter-head b { font-weight: 600; }
  .meter-head span { color: var(--oc-muted, #666); font-variant-numeric: tabular-nums; }
  .bar { height: 6px; border-radius: 3px; background: var(--oc-border, #e6e6e6); overflow: hidden; }
  .bar > i { display: block; height: 100%; border-radius: 3px; background: var(--oc-primary, #2563eb); }
  .bar.muted > i { background: var(--oc-muted, #999); }
  .verdict { margin-top: 10px; padding: 9px 11px; border-radius: var(--oc-radius, 7px); border: 1px solid; }
  .verdict.good { border-color: var(--oc-success, #157f3d); color: var(--oc-success-text, #157f3d); }
  .verdict.bad { border-color: var(--oc-error, #b42318); color: var(--oc-error-text, #b42318); }
  .verdict.warn { border-color: var(--oc-warning, #b54708); color: var(--oc-warning-text, #b54708); }
  .verdict p { margin: 4px 0 0; }
  .note { margin: 10px 0 0; color: var(--oc-muted, #666); }
  .hidden { display: none !important; }
`;document.head.append(Qo);var l={status:null,busy:!1,error:null,signIn:null,pollTimer:null,verdict:null,verifyElapsedMs:null},g={title:_("h1",null,"Mistral Vibe"),lede:_("p","lede","Point OpenCode at your Mistral plan. Requests carry the Vibe code marker, so they bill the Vibe allowance and not the API credits."),auth:_("section"),usage:_("section"),verify:_("section"),error:_("div","verdict bad hidden")};Yo.append(g.title,g.lede,g.auth,g.usage,g.verify,g.error);function Ur(e){g.error.textContent=e??"",g.error.classList.toggle("hidden",!e)}async function Z(e,o={}){let n=await me.serviceRequest({method:o.method??"GET",path:e,body:o.body}),i=null;try{i=n.body?JSON.parse(n.body):null}catch{}if(n.status>=400){let a=i?.error??`request failed: HTTP ${n.status}`;throw new p("HOST_REJECTED",a)}return i}function Jo(e,o){let n=_("div","meter");n.setAttribute("role","group");let i=_("div","meter-head"),a=o&&Number.isFinite(o.used)&&Number.isFinite(o.limit)?`${_e(o.used/100*o.limit)} of ${_e(o.limit)}`:o&&Number.isFinite(o.used)?`${o.used.toFixed(2)}%`:"unavailable";i.append(_("b",null,e),_("span",null,a)),n.setAttribute("aria-label",`${e}: ${a}`);let E=_("div","bar");if(E.setAttribute("role","progressbar"),E.setAttribute("aria-valuemin","0"),E.setAttribute("aria-valuemax","100"),o&&Number.isFinite(o.used))E.setAttribute("aria-valuenow",String(Math.round(o.used))),E.setAttribute("aria-valuetext",a);let A=_("i");if(o&&Number.isFinite(o.used))A.style.width=`${Math.min(100,Math.max(0,o.used))}%`;if(o&&Number.isFinite(o.limit)&&o.limit<=15)E.classList.add("muted");return E.append(A),n.append(i,E),n}function Mr(){let e=l.status;if(g.auth.replaceChildren(_("h2",null,"Account")),l.signIn){let h=_("div","row");h.append(_("p","note","Approve the sign-in in your browser, then come back. This panel checks every two seconds.")),g.auth.append(h);let C=_("div","row"),v=_("button","btn","Open the browser again");v.addEventListener("click",()=>{if(l.signIn?.signInUrl)me.openUrl(l.signIn.signInUrl)});let j=_("button","btn","Cancel");j.addEventListener("click",()=>{oe(),l.signIn=null,H()}),C.append(v,j),g.auth.append(C);return}if(e?.hasKey){let h=_("dl");h.append(_("dt",null,"Key"),_("dd",null,e.keyMask??"stored")),h.append(_("dt",null,"Plan"),_("dd",null,e.usage?.plan??"—")),h.append(_("dt",null,"File"),_("dd",null,e.keyPath??"")),g.auth.append(h);let C=_("div","row");C.style.marginTop="12px";let v=_("button","btn danger","Sign out");v.addEventListener("click",()=>void Xr()),C.append(v),g.auth.append(C);return}let o=_("dl");o.append(_("dt",null,"Key"),_("dd",null,"Not signed in")),g.auth.append(o);let n=_("div","row");n.style.marginTop="12px";let i=_("button","btn primary","Sign in with Mistral");i.disabled=l.busy,i.addEventListener("click",()=>void Lr()),n.append(i),g.auth.append(n);let a=_("div","row");a.style.marginTop="10px";let E=document.createElement("input");E.type="password",E.placeholder="or paste an API key (mstrl_…)",E.autocomplete="off",E.spellcheck=!1,E.setAttribute("aria-label","Mistral API key");let A=_("button","btn","Save key");A.disabled=l.busy;let T=()=>{let h=E.value.trim();if(h)Dr(h)};A.addEventListener("click",T),E.addEventListener("keydown",(h)=>{if(h.key==="Enter")T()}),a.append(E,A),g.auth.append(a),g.auth.append(_("p","note","The key is stored at mode 600 in your own config directory. It is readable by any process running as you — file permissions stop other users, not an agent with your shell."))}function yr(){let e=l.status?.usage;if(g.usage.replaceChildren(_("h2",null,"Allowance this month")),!e){g.usage.append(_("p","note","Sign in to read the plan's usage."));return}if(g.usage.append(Jo("Vibe allowance",e.vibe)),g.usage.append(Jo("API credits",e.api)),e.error)g.usage.append(_("p","note",e.error));let o=Zo(e.vibe?.resetAt);if(o!==null)g.usage.append(_("p","note",`Resets ${new Date(o).toISOString().slice(0,10)}.`))}function Nr(){g.verify.replaceChildren(_("h2",null,"Billing check")),g.verify.append(_("p","lede","Sends one small completion, then reads both allowances before and after. Whichever moved is the pool this provider bills.")),g.verify.append(_("p","note","The check proves Mistral routes requests carrying this marker to the Vibe allowance. It does not verify that this provider attaches the marker; that part is the provider registration, visible in the model picker as vibe/*."));let e=_("div","row"),o=_("button","btn",l.busy&&l.verifyElapsedMs!==null?`Checking… ${(l.verifyElapsedMs/1000).toFixed(0)}s`:l.verdict&&l.verdict.status!=="vibe"?"Run it again":"Verify billing");o.disabled=l.busy||!l.status?.hasKey,o.addEventListener("click",()=>void Hr()),e.append(o),g.verify.append(e);let n=l.verdict;if(!n)return;let i=n.status==="api"||n.status==="both"||n.status==="error",a=n.status==="vibe"?"good":i?"bad":"warn",E=n.status==="vibe"?"Billed to the Vibe allowance":n.status==="api"?"Billed to the API credits":n.status==="both"?"Both allowances moved":n.status==="error"?"Check failed":"Inconclusive",A=_("div",`verdict ${a}`);if(A.append(_("b",null,E)),A.append(_("p",null,n.message??"")),n.pools){let T=_("dl");T.style.marginTop="10px";let h=(j,re)=>T.append(_("dt",null,j),_("dd",null,re)),C=n.pools.vibe,v=n.pools.api;if(C)h("Vibe used",`${_e(C.used)} of ${_e(C.limit)}`);if(h("Vibe this call",C?.delta>0?"moved":"unchanged"),h("API this call",v?.delta>0?"moved":"unchanged"),v)h("API used",`${_e(v.used)} of ${_e(v.limit)}`);if(n.tokens?.total!=null)h("This call",`${vr(n.tokens.total)} · ${n.model??"probe"}`);if(Number.isFinite(n.latencyMs))h("Latency",`${n.latencyMs} ms`);A.append(T)}g.verify.append(A)}function _e(e){if(!Number.isFinite(e))return"—";if(e===0)return"$0.00";return Math.abs(e)<0.01?`$${e.toFixed(4)}`:`$${e.toFixed(2)}`}function vr(e){if(!Number.isFinite(e))return"—";return`${e} token${e===1?"":"s"}`}function H(){Ur(l.error),Mr(),yr(),Nr();let e=l.status?.usage?.vibe;if(e)me.setBadge(Math.round(e.used))}async function Qe(){try{l.status=await Z("/status"),l.error=null}catch(e){l.error=e instanceof Error?e.message:String(e)}H()}async function Lr(){l.busy=!0,l.error=null,H();try{let e=await Z("/login/start",{method:"POST"});if(l.signIn=e,e.signInUrl)await me.openUrl(e.signInUrl);Pr()}catch(e){l.error=e instanceof Error?e.message:String(e)}finally{l.busy=!1,H()}}function oe(){if(l.pollTimer)clearInterval(l.pollTimer),l.pollTimer=null}function Pr(){oe(),l.pollTimer=setInterval(()=>void Gr(),2000)}function Zo(e){if(e===null||e===void 0)return null;if(typeof e==="number"&&Number.isFinite(e))return e<1000000000000?e*1000:e;let o=Date.parse(e);return Number.isFinite(o)?o:null}function wr(){let e=Zo(l.signIn?.expiresAt);return e!==null&&Date.now()>e}async function Gr(){if(!l.signIn){oe();return}if(wr()){oe(),l.signIn=null,l.error="The sign-in expired before it was approved. Start again.",H();return}try{let e=await Z("/login/poll");if(e.status==="completed"){oe(),await Z("/login/exchange",{method:"POST"}),l.signIn=null,await Qe();return}if(e.status==="expired"||e.status==="denied"||e.status==="error")oe(),l.signIn=null,l.error=e.status==="denied"?"The sign-in was denied in the browser.":e.status==="expired"?"The sign-in expired. Start again.":`Sign-in failed: ${e.message??"unknown error"}`,H()}catch(e){oe(),l.signIn=null,l.error=e instanceof Error?e.message:String(e),H()}}async function Dr(e){l.busy=!0,l.error=null,H();try{await Z("/key",{method:"POST",body:JSON.stringify({key:e})}),await Qe()}catch(o){l.error=o instanceof Error?o.message:String(o)}finally{l.busy=!1,H()}}async function Xr(){l.busy=!0,H();try{await Z("/key",{method:"DELETE"}),l.verdict=null,await Qe()}catch(e){l.error=e instanceof Error?e.message:String(e)}finally{l.busy=!1,H()}}async function Hr(){l.busy=!0,l.verdict=null,l.error=null,H();try{let o=(await Z("/verify",{method:"POST"}))?.jobId;if(!o)throw Error("the service did not start a check");let n=Date.now()+120000;for(;;){if(Date.now()>n)throw Error("the check did not finish in two minutes");await new Promise((a)=>setTimeout(a,1500));let i=await Z(`/verify/result?jobId=${encodeURIComponent(o)}`);if(i.state==="done"){l.verdict=i.result;break}l.verifyElapsedMs=i.elapsedMs??null,H()}}catch(e){l.verdict={status:"error",message:e instanceof Error?e.message:String(e)}}finally{l.busy=!1,l.verifyElapsedMs=null,H()}}var $r=(e)=>{vt(e,document.documentElement)};me.onReady($r);Qe();})();
