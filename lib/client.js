window.__ModuleLoader__.load({
	id: "dsh-taskbearing",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
Object.defineProperty(exports,Symbol.toStringTag,{value:`Module`});var e=Object.create,t=Object.defineProperty,n=Object.getOwnPropertyDescriptor,r=Object.getOwnPropertyNames,i=Object.getPrototypeOf,a=Object.prototype.hasOwnProperty,o=(e,i,o,s)=>{if(i&&typeof i==`object`||typeof i==`function`)for(var c=r(i),l=0,u=c.length,d;l<u;l++)d=c[l],!a.call(e,d)&&d!==o&&t(e,d,{get:(e=>i[e]).bind(null,d),enumerable:!(s=n(i,d))||s.enumerable});return e},s=(n,r,s)=>(s=n==null?{}:e(i(n)),o(r||!n||!n.__esModule||!a.call(n,`default`)?t(s,`default`,{value:n,enumerable:!0}):s,n));let c=require("react");c=s(c,1);let l=require("react-dom");var u=class extends Error{constructor(e,t={}){super(e),this.name=`ApiError`,Object.assign(this,t)}};function d(e,t){let n=e?.code??``;return n===`E_NOT_INITIALIZED`?{code:`E_NOT_INITIALIZED`,message:`任务板未初始化（暂无数据）`,details:e?.details}:n===`E_NOT_FOUND`||t===404&&!n?{code:`E_HOST_OUTDATED`,message:`当前 DSH 是旧版宿主，缺少该接口；重启 DSH 后即可使用。`,details:e?.details}:{code:n||`HTTP_${t}`,message:n?`${n}: ${e?.message??`HTTP ${t}`}`:`HTTP ${t}`,details:e?.details}}async function f(e,t={}){let n=await fetch(e,t),r=await n.json().catch(()=>({}));if(!n.ok){let e=d(r?.error??{},n.status);throw new u(e.message,{code:e.code,details:e.details})}return r}function p(e){let t=new URLSearchParams;for(let[n,r]of Object.entries(e))r!=null&&t.set(n,String(r));let n=t.toString();return n?`?${n}`:``}var m={current:e=>f(`/api/compass/current${p(e??{})}`),baseline:(e,t)=>f(`/api/compass/baseline${p({cwd:e,id:t})}`),status:(e,t)=>f(`/api/compass/status${p({cwd:e,sessionId:t})}`),sessionLinks:(e,t)=>f(`/api/compass/session-links${p({cwd:e,ids:Array.isArray(t)?t.join(`,`):``})}`),sessionTurn:(e,t)=>f(`/api/compass/session-turn${p({cwd:e,session:t?.session,turn:t?.turn,at:t?.at})}`),project:e=>f(`/api/compass/project${p({cwd:e})}`),saveProject:(e,t)=>f(`/api/compass/project`,{method:`POST`,headers:{"content-type":`application/json`},body:JSON.stringify({...t,cwd:e})}),tree:(e,t)=>f(`/api/compass/tree${p({cwd:e,ifmtime:t})}`),historySummary:e=>f(`/api/compass/history-summary${p({cwd:e})}`),detail:(e,t)=>f(`/api/compass/detail${p({cwd:e,id:t})}`),saveNote:(e,t,n,r)=>f(`/api/compass/note`,{method:`POST`,headers:{"content-type":`application/json`},body:JSON.stringify({cwd:e,id:t,content:n,sessionId:r})}),saveComment:(e,t,n,r)=>f(`/api/compass/comment`,{method:`POST`,headers:{"content-type":`application/json`},body:JSON.stringify({cwd:e,id:t,text:n,session:r?.session,reply_to:r?.replyTo})}),fileExists:(e,t)=>f(`/api/compass/file-exists`,{method:`POST`,headers:{"content-type":`application/json`},body:JSON.stringify({cwd:e,paths:t})}),discard:(e,t)=>f(`/api/compass/discard`,{method:`POST`,headers:{"content-type":`application/json`},body:JSON.stringify({cwd:e,ids:t})}),restore:(e,t)=>f(`/api/compass/restore`,{method:`POST`,headers:{"content-type":`application/json`},body:JSON.stringify({cwd:e,ids:t})}),purge:(e,t)=>f(`/api/compass/purge`,{method:`POST`,headers:{"content-type":`application/json`},body:JSON.stringify({cwd:e,id:t,confirm:`DELETE`})}),getUiState:e=>f(`/api/compass/ui-state${p({cwd:e})}`),putUiState:(e,t)=>f(`/api/compass/ui-state`,{method:`PUT`,headers:{"content-type":`application/json`},body:JSON.stringify({cwd:e,...t})}),getPrefs:()=>f(`/api/compass/prefs`),workspaces:e=>f(`/api/compass/workspaces${p({cwd:e})}`),removeWorkspace:e=>f(`/api/compass/workspaces/remove`,{method:`POST`,headers:{"content-type":`application/json`},body:JSON.stringify({workspace_id:e,confirm:`DELETE`})}),removeRules:()=>f(`/api/compass/rules/remove`,{method:`POST`,headers:{"content-type":`application/json`},body:JSON.stringify({})}),uninstall:()=>f(`/api/compass/uninstall`,{method:`POST`,headers:{"content-type":`application/json`},body:JSON.stringify({confirm:`UNINSTALL`})}),putPrefs:e=>f(`/api/compass/prefs`,{method:`PUT`,headers:{"content-type":`application/json`},body:JSON.stringify(e)}),exportBoard:async e=>{let t=await fetch(`/api/compass/export${p({cwd:e})}`);if(!t.ok){let e=(await t.json().catch(()=>({})))?.error??{};throw new u(e.code?`${e.code}: ${e.message??`HTTP ${t.status}`}`:`HTTP ${t.status}`,{code:e.code??`HTTP_${t.status}`,details:e.details})}let n=await t.text(),r=t.headers.get(`content-disposition`)??``,i=/filename\*=UTF-8''([^;]+)/i.exec(r),a=`taskboard.json`;if(i)try{a=decodeURIComponent(i[1])}catch{a=`taskboard.json`}return{json:n,filename:a}},importBoard:(e,t)=>f(`/api/compass/import`,{method:`POST`,headers:{"content-type":`application/json`},body:JSON.stringify({cwd:e,bundle:t,confirm:`IMPORT`})})},h=c.createElement,g={search:[[`circle`,{cx:11,cy:11,r:7}],[`line`,{x1:16.5,y1:16.5,x2:21,y2:21}]],refresh:[[`path`,{d:`M21 12a9 9 0 1 1-2.64-6.36`}],[`polyline`,{points:`21 3 21 9 15 9`}]],settings:[[`line`,{x1:4,y1:21,x2:4,y2:14}],[`line`,{x1:4,y1:10,x2:4,y2:3}],[`line`,{x1:12,y1:21,x2:12,y2:12}],[`line`,{x1:12,y1:8,x2:12,y2:3}],[`line`,{x1:20,y1:21,x2:20,y2:16}],[`line`,{x1:20,y1:12,x2:20,y2:3}],[`line`,{x1:2,y1:14,x2:6,y2:14}],[`line`,{x1:10,y1:8,x2:14,y2:8}],[`line`,{x1:18,y1:16,x2:22,y2:16}]],history:[[`path`,{d:`M3 3v5h5`}],[`path`,{d:`M3.05 13a9 9 0 1 0 .5-5L3 8`}],[`polyline`,{points:`12 7 12 12 15.5 14`}]],close:[[`line`,{x1:6,y1:6,x2:18,y2:18}],[`line`,{x1:18,y1:6,x2:6,y2:18}]],chevron:[[`polyline`,{points:`9 5 16 12 9 19`}]],grid:[[`rect`,{x:3,y:3,width:7,height:7,rx:1.5}],[`rect`,{x:14,y:3,width:7,height:7,rx:1.5}],[`rect`,{x:3,y:14,width:7,height:7,rx:1.5}],[`rect`,{x:14,y:14,width:7,height:7,rx:1.5}]],file:[[`path`,{d:`M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z`}],[`polyline`,{points:`14 2 14 8 20 8`}]],copy:[[`rect`,{x:9,y:9,width:12,height:12,rx:2}],[`path`,{d:`M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1`}]],check:[[`polyline`,{points:`4 12.5 9.5 18 20 6.5`}]],alert:[[`path`,{d:`M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z`}],[`line`,{x1:12,y1:9,x2:12,y2:13}],[`line`,{x1:12,y1:17,x2:12.01,y2:17}]],pin:[[`path`,{d:`M12 17v5`}],[`path`,{d:`M9 3h6l1 7 3 3v1H5v-1l3-3z`}]],folder:[[`path`,{d:`M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z`}]],download:[[`path`,{d:`M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4`}],[`polyline`,{points:`7 10 12 15 17 10`}],[`line`,{x1:12,y1:15,x2:12,y2:3}]],upload:[[`path`,{d:`M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4`}],[`polyline`,{points:`7 8 12 3 17 8`}],[`line`,{x1:12,y1:3,x2:12,y2:15}]],trash:[[`polyline`,{points:`3 6 5 6 21 6`}],[`path`,{d:`M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2`}]],external:[[`path`,{d:`M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6`}],[`polyline`,{points:`15 3 21 3 21 9`}],[`line`,{x1:10,y1:14,x2:21,y2:3}]],inbox:[[`path`,{d:`M22 12h-6l-2 3h-4l-2-3H2`}],[`path`,{d:`M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z`}]]};function _({name:e,size:t=16,className:n=``,title:r}){let i=g[e]??[];return h(`svg`,{className:`icon ${n}`.trim(),width:t,height:t,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,strokeWidth:1.75,strokeLinecap:`round`,strokeLinejoin:`round`,"aria-hidden":!r||void 0,role:r?`img`:void 0,focusable:`false`},r?h(`title`,null,r):null,i.map(([e,t],n)=>h(e,{key:n,...t})))}Object.keys(g);function v(e=document){let t=e?.documentElement;return t&&((t.getAttribute(`data-theme`)||t.getAttribute(`data-color-scheme`)||t.getAttribute(`data-mode`)||``).toLowerCase().includes(`dark`)||(t.className||``).toLowerCase().includes(`dark`))?`dark`:`light`}function y(e,t=document){let n=()=>e(v(t));n();let r=new MutationObserver(e=>{for(let t of e)t.type===`attributes`&&n()});return r.observe(t.documentElement,{attributes:!0,attributeFilter:[`class`,`data-theme`,`data-color-scheme`,`data-mode`]}),()=>r.disconnect()}function b(){let[e,t]=(0,c.useState)(()=>v());return(0,c.useEffect)(()=>y(t),[]),e}function x(e,t,n=320){let r=t-Math.max(0,e);return!Number.isFinite(r)||r<=0?0:Math.max(n,Math.floor(r))}function S(e){(0,c.useLayoutEffect)(()=>{let t=e.current;if(!t)return;let n=()=>{let e=x(t.getBoundingClientRect().top,window.innerHeight);e>0&&(t.style.height=`${e}px`)};n();let r=[50,120,250,500,900,1600,2600].map(e=>window.setTimeout(n,e)),i=()=>n();document.addEventListener(`transitionend`,i,!0),document.addEventListener(`animationend`,i,!0),window.visualViewport?.addEventListener(`resize`,n),window.addEventListener(`resize`,n);let a=new ResizeObserver(n);return a.observe(document.documentElement),t.parentElement&&a.observe(t.parentElement),()=>{for(let e of r)window.clearTimeout(e);document.removeEventListener(`transitionend`,i,!0),document.removeEventListener(`animationend`,i,!0),window.visualViewport?.removeEventListener(`resize`,n),window.removeEventListener(`resize`,n),a.disconnect()}},[e])}var C=c.createElement,{useEffect:w,useMemo:T,useRef:E}=c,D=`a[href], button:not([disabled]), input:not([disabled]):not([type='hidden']), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])`;function ee({variant:e=`center`,onClose:t,label:n,className:r=``,children:i}){let a=b(),o=T(()=>{let e=document.createElement(`div`);return e.className=`dsh-compass-portal`,e},[]),s=E(null),c=E(t);return c.current=t,w(()=>{o.setAttribute(`data-theme`,a)},[o,a]),w(()=>(document.body.appendChild(o),()=>o.remove()),[o]),w(()=>{let e=s.current;if(!e)return;let t=document.activeElement,n=e.querySelector(`[data-autofocus]`)??e.querySelector(D)??e;try{n.focus({preventScroll:!0})}catch{e.focus?.({preventScroll:!0})}return()=>{if(t&&document.contains(t)&&typeof t.focus==`function`)try{t.focus({preventScroll:!0})}catch{}}},[]),(0,l.createPortal)(C(`div`,{className:`modal-overlay ${e===`drawer`?`drawer`:`center`}`,onMouseDown:e=>{e.target===e.currentTarget&&c.current?.()},onKeyDown:e=>{if(e.key===`Escape`){e.stopPropagation(),e.preventDefault(),c.current?.();return}if(e.key!==`Tab`)return;let t=s.current;if(!t)return;let n=[...t.querySelectorAll(D)].filter(e=>e.getClientRects().length>0&&e.getAttribute(`aria-hidden`)!==`true`);if(n.length===0){e.preventDefault(),t.focus({preventScroll:!0});return}let r=n[0],i=n[n.length-1],a=document.activeElement;e.shiftKey&&(a===r||a===t)?(e.preventDefault(),i.focus({preventScroll:!0})):e.shiftKey||a!==i&&a!==t||(e.preventDefault(),r.focus({preventScroll:!0}))}},C(`div`,{className:`modal-card ${e===`drawer`?`drawer-card`:``} ${r}`.trim(),role:`dialog`,"aria-modal":`true`,"aria-label":n,tabIndex:-1,ref:s},i)),o)}function te({title:e,subtitle:t,onClose:n,closeLabel:r=`关闭`,children:i}){return C(`div`,{className:`modal-head`},C(`div`,{className:`modal-head-text`},C(`div`,{className:`modal-title`},e),t?C(`div`,{className:`modal-subtitle`},t):null,i),C(`button`,{type:`button`,className:`icon-btn modal-close`,onClick:n,"aria-label":r,"data-autofocus":!0},C(_,{name:`close`})))}function O(e){return!e.supersededBy&&[`待裁决`,`暂缓`,`要求验证`].includes(e.result)}function k(e){let t=e.goals.at(-1),n=new Map;for(let r of e.reviews)t&&r.version===t.version&&n.set(r.taskId,r);return{goal:t,alerts:[...n.values()].filter(e=>e.status!==`方向正常`),pending:e.decisions.filter(O)}}function A(e,t,n){let r=new Set([t,`项目`]);function i(e){return!e||e.id!==t&&!(e.children??[]).some(i)?!1:(r.add(e.id),!0)}i(n?.root);let a=new Set(e.reviews.filter(e=>e.taskId===t).map(e=>e.decisionId));return e.decisions.filter(e=>e.scope===t||r.has(e.scope)&&!e.supersededBy&&!e.goal||a.has(e.id)||e.refs?.some(e=>e.taskId===t))}function j(e,t){let n=Object.fromEntries([`title`,`criteria`,`constraints`,`reason`].map(e=>[e,t[e].trim()]));return{action:`propose`,revision:e,key:`project-goal`,scope:`项目`,title:n.title,options:[],goal:n}}function M(e,t,{result:n,choice:r,condition:i,note:a}){if(!O(t)||![`已同意`,`附条件同意`,`已拒绝`,`暂缓`,`要求验证`].includes(n))return null;let o={action:`resolve`,revision:e,id:t.id,result:n};if(n===`附条件同意`){if(t.goal||!i?.trim())return null;o.condition=i.trim()}if(t.options.length&&(n===`已同意`||n===`附条件同意`)){if(!t.options.includes(r))return null;o.choice=r}return a?.trim()&&(o.note=a.trim()),o}function ne(e,t,n){let{goal:r}=k(e),i=e.reviews.filter(e=>e.taskId===t&&e.version===r?.version).at(-1),a=[``,`【项目中心】`,r?`目标 v${r.version} · ${r.decisionId} · ${r.title}\n达成标准 ${r.criteria}\n约束 ${r.constraints||`未填写`}`:`尚无已确认目标`,i?[i.status,i.current,i.next,i.chain,i.reason,i.plan,i.decisionId].filter(Boolean).join(` · `):`当前目标下此节点尚无方向审查`];for(let r of A(e,t,n))a.push([r.id,r.title,r.result,r.scope,r.choice,r.condition&&`条件 ${r.condition}`,r.note,r.supersededBy&&`已由 ${r.supersededBy} 替代`].filter(Boolean).join(` · `));return a.join(`
`)}var{createElement:N,useState:P,useRef:F,useEffect:re,useCallback:I}=c,L=e=>e?new Date(e).toLocaleString(`zh-CN`,{hour12:!1}):``,R=(e,t,n={})=>N(`button`,{type:`button`,className:`btn`,onClick:t,...n},e),z=e=>N(`div`,{className:`pc-hint`},e),B=(e,t)=>t?N(`div`,{className:`pc-line`},N(`span`,null,e),N(`div`,null,t)):null,V={title:`目标`,criteria:`达成标准`,constraints:`约束`,reason:`提出原因`},ie=e=>[[`criteria`,`达成标准`],[`constraints`,`约束`],[`reason`,`变更原因`]].map(([t,n])=>N(c.Fragment,{key:t},B(n,e[t]||`未填写`)));function ae(e,t){let[n,r]=P(null),[i,a]=P(null),[o,s]=P(!1),[c,l]=P(``),u=F(0),d=F(!1),f=F(new Map),p=I(async(t,n=!1)=>{if(!e||d.current)return!1;let i=++u.current;d.current=!!t,n||s(!0);try{let n=await(t?m.saveProject(e,t):m.project(e));if(i!==u.current)return!1;if(!Number.isInteger(n.revision)||![n.goals,n.decisions,n.reviews].every(Array.isArray))throw Error(`项目数据格式异常`);return r({cwd:e,data:n}),l(``),!0}catch(e){return i===u.current&&l(e.message||String(e)),!1}finally{i===u.current&&(d.current=!1,s(!1))}},[e]);return re(()=>(a(null),l(``),s(!1),f.current.clear(),()=>{u.current++,d.current=!1}),[e]),re(()=>{if(!e||!t)return;let n=()=>{document.visibilityState===`visible`&&p(null,!0)};n();let r=window.setInterval(n,15e3);return document.addEventListener(`visibilitychange`,n),()=>{window.clearInterval(r),document.removeEventListener(`visibilitychange`,n)}},[p,t,e]),{data:n?.cwd===e?n?.data:null,error:c,busy:o,request:p,target:i,drafts:f,open:(e=`goal`,t=null)=>{a({page:e,id:t}),p()},close:()=>{d.current||a(null)}}}function oe({project:e,active:t=`tasks`}){let n=e.data&&k(e.data),r=(r,i)=>N(`button`,{type:`button`,className:`view-tab ${t===r?`on`:``}`,onClick:()=>r===`tasks`?e.close():e.open(r),"aria-pressed":t===r},i,r===`decision`&&n?.pending.length?N(`span`,{className:`nav-count`},n.pending.length):null);return N(`div`,{className:`view-tabs project-navigation`,role:`group`,"aria-label":`任务板栏目`},r(`tasks`,`任务看板`),r(`goal`,`项目目标`),r(`decision`,`用户裁决`))}function se(e){return e.source?N(`div`,{className:`pc-record`},z([e.result,e.source===`ui`?`用户界面操作`:e.source===`chat`?`会话记录`:null,L(e.at)].filter(Boolean).join(` · `)),B(`选择`,e.choice),B(`条件`,e.condition),B(`备注`,e.note),B(`依据`,e.basis),B(`原话`,e.quote),B(`来源`,e.session&&e.turn?`会话第 ${e.turn} 轮`:e.session?`AI 提案`:null)):null}function ce({project:e,id:t}){if(e.error||!e.data)return R(e.error?`项目引用读取失败 · ${e.error}`:`正在读取项目引用…`,()=>e.open());let n=e.data,r=A(n,t,e.tree),i=n.reviews.filter(e=>e.taskId===t);return!r.length&&!i.length?null:N(`details`,{className:`pc-trace`},N(`summary`,null,`项目追溯 · ${r.map(e=>e.id).join(`、`)} ${i.length} 次审查`),r.map(n=>N(`div`,{key:n.id},R(`${n.id} · ${n.title} · ${n.result}`,()=>e.open(`decision`,n.id),{className:`link-btn`}),n.refs?.filter(e=>e.taskId===t).map((e,t)=>N(`div`,{key:t},`${L(e.at)} · ${e.reason||`引用`}`)),n.history?.map((e,t)=>N(`div`,{key:t},se(e))))),i.slice().reverse().map((e,t)=>N(`div`,{key:t},`v${e.version} · ${e.status} · ${L(e.at)} ${e.decisionId||``}`,B(`原因`,e.reason),B(`计划`,e.plan))))}function H(e,t,n){let[r,i]=P(()=>e.current.get(t)??n);return[r,n=>{e.current.set(t,n),i(n)}]}function le({goal:e,submit:t,revision:n,drafts:r}){let[i,a]=H(r,`editing`,!1),[o,s]=H(r,`fields`,{title:e?.title||``,criteria:e?.criteria||``,constraints:e?.constraints||``,reason:``,base:e?.version??0}),c=o.base!==(e?.version??0);return i?N(`div`,{className:`pc-editor`},Object.entries(V).map(([e,t])=>N(`label`,{key:e},t,N(`textarea`,{rows:e===`title`?1:3,value:o[e],onChange:t=>s({...o,[e]:t.target.value})}))),c&&R(`当前目标已更新，核对草稿后点击此处继续`,()=>s({...o,base:e?.version??0})),z(`提交后进入待确认列表，确认后才生成新版本。`),N(`div`,{className:`pc-actions`},R(`取消`,()=>a(!1)),R(`提交目标提案`,()=>t(j(n,o)),{className:`btn primary`,disabled:c||Object.keys(V).some(e=>!o[e].trim())}))):R(e?`提出目标变更`:`提出目标`,()=>a(!0))}function ue({item:e,revision:t,submit:n}){let r=r=>()=>n({action:`resolve`,revision:t,id:e.id,result:r});return N(`div`,{className:`pc-confirm`},z(`确认后，后续任务链按这个目标审查。`),N(`div`,{className:`pc-actions`},R(`同意并启用`,r(`已同意`),{className:`btn primary`}),R(`拒绝`,r(`已拒绝`)),R(`暂缓`,r(`暂缓`),{className:`link-btn`}),R(`要求验证`,r(`要求验证`),{className:`link-btn`})))}function de(e){return e.supersededBy||e.result===`已拒绝`?{badge:`tone-gray`,dot:`exec-idle`}:e.result===`已同意`?{badge:`tone-green`,dot:`exec-done`}:e.result===`附条件同意`?{badge:`tone-orange`,dot:`exec-doing`}:O(e)?{badge:`tone-orange`,dot:`exec-blocked`}:{badge:`tone-gray`,dot:`exec-idle`}}function fe({item:e,onOpen:t}){let n=de(e);return N(`div`,{className:`tree-row pc-list-row`},N(`span`,{className:`row-dot ${n.dot}`}),N(`div`,{className:`row-main`,title:`${e.id} · ${e.scope}`},N(`span`,{className:`row-text`},e.title)),N(`span`,{className:`badge ${n.badge}`},e.supersededBy?`已替代`:e.result),N(`button`,{type:`button`,className:`row-detail-btn pc-row-detail`,onClick:t,"aria-label":`查看裁决详情：${e.title}`},`详情`))}function pe({goal:e,current:t,onOpen:n}){return N(`div`,{className:`tree-row pc-list-row`},N(`span`,{className:`row-dot ${t?`exec-done`:`exec-idle`}`}),N(`div`,{className:`row-main`,title:e.decisionId},N(`span`,{className:`row-text`},e.title)),N(`span`,{className:`badge ${t?`tone-green`:`tone-gray`}`},t?`v${e.version} 当前`:`v${e.version}`),N(`button`,{type:`button`,className:`row-detail-btn pc-row-detail`,onClick:n,"aria-label":`查看目标详情：${e.title}`},`详情`))}function me({value:e,onChange:t,items:n,label:r}){return N(`div`,{className:`view-tabs pc-section-tabs`,role:`tablist`,"aria-label":r},n.map(n=>N(`button`,{key:n.value,type:`button`,className:`view-tab ${e===n.value?`on`:``}`,onClick:()=>t(n.value),role:`tab`,"aria-selected":e===n.value},n.label)))}function he({item:e,revision:t,submit:n,source:r,drafts:i}){let[a,o]=H(i,e.id,{revision:t,choice:``,condition:``,note:``,result:``}),s=M(t,e,a),l=e=>t=>o({...a,[e]:t.target.value}),u=[`已同意`,`附条件同意`,`已拒绝`,`暂缓`,`要求验证`].filter(t=>!e.goal||t!==`附条件同意`),d=[`已同意`,`附条件同意`].includes(a.result),f=a.revision!==t,p=de(e).badge;return N(`article`,{className:`pc-item pc-detail`},N(`div`,{className:`pc-item-head`},N(`strong`,null,e.title),N(`span`,{className:`badge ${p}`},e.supersededBy?`已替代`:e.result)),z(`${e.id} · ${e.scope} · ${L(e.at)}${e.supersededBy?` · 由 ${e.supersededBy} 替代`:``}`),e.goal&&ie(e.goal),e.options.length>0&&N(`ol`,{className:`pc-options`},e.options.map((e,t)=>N(`li`,{key:t},e))),B(`拟替代`,e.supersedes),se(e.history?.at(-1)??e),e.refs?.map((e,t)=>N(`div`,{key:t},B(`引用 ${e.taskId}`,[L(e.at),e.reason].filter(Boolean).join(` · `)))),e.quote&&e.session&&!!e.turn&&R(`跳到第 ${e.turn} 轮`,()=>r(e.history.at(-1)),{className:`link-btn`}),!!e.history?.length&&N(`details`,null,N(`summary`,null,`查看历史（${e.history.length}）`),e.history.slice().reverse().map((e,t)=>N(`div`,{key:t},se(e)))),!!e.proposalHistory?.length&&N(`details`,null,N(`summary`,null,`提案修订（${e.proposalHistory.length}）`),e.proposalHistory.slice().reverse().map((e,t)=>N(`div`,{key:t},z(L(e.at)),e.goal?N(c.Fragment,null,B(`原目标`,e.goal.title),ie(e.goal)):B(`提案`,e.title)))),O(e)&&N(c.Fragment,null,z(`请在会话中回复 AI：同意、拒绝或需要修改。`),N(`details`,{className:`pc-manual`},N(`summary`,null,`在面板中处理`),e.goal?N(ue,{item:e,revision:t,submit:n}):N(`div`,{className:`pc-editor`},f&&R(`项目已更新，核对后保留本条草稿`,()=>o({...a,revision:t})),N(`label`,null,`裁决结果`,N(`select`,{value:a.result,onChange:l(`result`)},N(`option`,{value:``},`请选择`),u.map(e=>N(`option`,{key:e,value:e},e===`已同意`?`同意`:e===`已拒绝`?`拒绝`:e)))),d&&e.options.length>0&&N(`label`,null,`选择方案`,N(`select`,{value:a.choice,onChange:l(`choice`)},N(`option`,{value:``},`请选择方案`),e.options.map((e,t)=>N(`option`,{key:t,value:e},`${t+1}. ${e}`)))),a.result===`附条件同意`&&N(`label`,null,`生效条件`,N(`textarea`,{value:a.condition,onChange:l(`condition`)})),a.result&&N(`label`,null,`备注（可选）`,N(`textarea`,{value:a.note,rows:2,onChange:l(`note`)})),R(`提交裁决`,()=>n(s),{className:s&&!f?`btn primary`:`btn`,disabled:!s||f})))))}function ge({review:e,jump:t}){return N(`article`,{className:`pc-item`},N(`div`,{className:`pc-item-head`},N(`strong`,{className:e.status===`方向正常`?``:`pc-warning`},e.status),N(`span`,{className:`badge tone-gray`},`目标 v${e.version}`)),z(`${e.taskId} · ${L(e.at)}`),B(`当前任务`,e.current),B(`后续任务`,e.next),B(`整条任务链`,e.chain),B(`判断依据`,e.reason),B(`建议方案`,e.plan),e.decisionId&&R(`查看裁决 ${e.decisionId}`,()=>t(e.decisionId),{className:`link-btn`}))}function _e({project:e,cwd:t,jumpSource:n}){let{data:r,busy:i,error:a,target:o,request:s,drafts:l}=e,[u,d]=P(o.page),[f,p]=P(o.id),[m,h]=P(``),[g,v]=P(``),[y,b]=P(`全部`),[x,S]=P(`goals`),[C,w]=P(`pending`),T=F(null);re(()=>{d(o.page),p(o.id),T.current?.scrollTo(0,0)},[o.page,o.id]);let E=async e=>{try{h(await n(e)||``)}catch(e){h(e.message)}},D=e=>(y===`全部`||(e.supersededBy?`已替代`:e.result)===y)&&JSON.stringify(e).toLowerCase().includes(g.trim().toLowerCase()),A=e=>{v(``),b(`全部`),d(`decision`);let t=r?.decisions.find(t=>t.id===e);t&&w(O(t)?`pending`:`history`),p(e),T.current?.scrollTo(0,0)},j=async e=>{h(``),await s(e)&&(e.id?l.current.delete(e.id):(l.current.delete(`fields`),l.current.delete(`editing`)),h(e.action===`propose`?`已提出目标，等待明确确认。`:`${e.id} · ${e.result}`),u===`decision`?p(null):T.current?.scrollTo(0,0))},{goal:M,pending:ne,alerts:I}=r?k(r):{pending:[],alerts:[]},L=e=>N(fe,{key:e.id,item:e,onOpen:()=>p(e.id)}),R=r?.decisions.find(e=>e.id===f),B=r?.decisions.filter(e=>!O(e)&&D(e)).reverse(),V=ne.filter(e=>e.goal),ie=r?.reviews.slice().reverse(),ae=(e,t)=>N(ge,{key:`${e.at}-${e.taskId}-${t}`,review:e,jump:A});return N(c.Fragment,null,u===`decision`&&N(`div`,{className:`topbar`},N(`div`,{className:`topbar-tools`},N(`div`,{className:`search-box`},N(`span`,{className:`search-icon`},N(_,{name:`search`,size:14})),N(`input`,{type:`search`,className:`search-input`,value:g,placeholder:`搜索裁决、原话或任务…`,"aria-label":`搜索裁决`,onChange:e=>{p(null),v(e.target.value)},onKeyDown:e=>{e.key===`Escape`&&v(``)}})),N(`select`,{className:`decision-filter`,value:y,"aria-label":`按结果筛选`,onChange:e=>{p(null),b(e.target.value)}},[`全部`,`待裁决`,`已同意`,`附条件同意`,`已拒绝`,`暂缓`,`要求验证`,`已替代`].map(e=>N(`option`,{key:e},e))),N(`button`,{type:`button`,className:`icon-btn`,title:`刷新项目中心`,onClick:()=>{h(``),s()},disabled:i,"aria-label":`刷新项目中心`},N(_,{name:`refresh`})))),N(`div`,{className:`tree pc-tree`,ref:T,role:`tabpanel`},a&&N(`div`,{role:`alert`,className:`pc-message pc-warning`},`${a}。请刷新并核对最新状态。`),(i||m)&&N(`div`,{role:`status`,className:`pc-message`},i?`正在同步…`:m),!r&&!a?z(`正在读取项目数据…`):r&&N(`fieldset`,{disabled:i||!!a,className:`pc-content`},u===`goal`?N(`section`,{className:`pc-section`},N(me,{value:x,onChange:S,label:`目标内容`,items:[{value:`goals`,label:`项目目标${r.goals.length?` ${r.goals.length}`:``}`},{value:`pending`,label:`待确认目标${V.length?` ${V.length}`:``}`},{value:`reviews`,label:`方向审查`}]}),x===`goals`&&N(c.Fragment,null,r.goals.length?r.goals.slice().reverse().map(e=>N(pe,{key:e.version,goal:e,current:e.version===M?.version,onOpen:()=>p(e.decisionId)})):z(`尚无已确认目标。`),!V.length&&N(le,{drafts:l,goal:M,revision:r.revision,submit:j})),x===`pending`&&(V.length?V.map(L):z(`暂无待确认目标。`)),x===`reviews`&&N(c.Fragment,null,I.length>0&&N(`div`,{className:`pc-warning`},`当前版本有 ${I.length} 条审查告警`),!ie.some(e=>e.version===M?.version)&&z(`当前版本尚无审查记录。`),I.length?I.map(ae):ie.filter(e=>e.version===M?.version).slice(0,1).map(ae),!!ie.length&&N(`details`,{className:`pc-history`},N(`summary`,null,`全部审查（${ie.length}）`),ie.map(ae)))):N(`section`,{className:`pc-section`},N(me,{value:C,onChange:w,label:`裁决内容`,items:[{value:`pending`,label:`待处理${ne.length?` ${ne.length}`:``}`},{value:`history`,label:`裁决历史${B.length?` ${B.length}`:``}`}]}),C===`pending`&&N(c.Fragment,null,!ne.some(D)&&z(`暂无匹配的待处理裁决。`),ne.filter(D).map(L)),C===`history`&&N(c.Fragment,null,!B.length&&z(`暂无历史裁决。`),B.map(L))))),R&&N(ee,{label:R.goal?`目标详情`:`裁决详情`,className:`project-detail-card`,onClose:()=>p(null)},N(te,{title:R.goal?`目标详情`:`裁决详情`,subtitle:`${R.id} · ${R.scope}`,onClose:()=>p(null)}),N(`div`,{className:`modal-body`},N(he,{key:`${R.id}-${r.revision}`,item:R,revision:r.revision,submit:j,source:E,drafts:l}))))}var ve=`请对本工作区执行历史会话回填（B-29）：
1) 先 compass_status 看板面；未初始化则先 compass_init；
2) 用 compass_import(mode="preview") 读取本工作区全部历史会话用户消息；
3) 按规则用 compass_import(mode="apply") 回填需求/任务：原话只允许用 refs 引用 preview 结果（禁止代写），状态按历史语义落位，挂载与顺序按历史时间；
4) 完成后 compass_status 复核，并告诉我回填了什么、哪些没回填及原因。`,ye=`请调用 compass_init 初始化当前工作区的任务板（空板即可），完成后告诉我初始化结果。`;function be(e){let t=typeof e==`string`?e.trim():``;if(!t)return``;let n=Date.parse(t);if(!Number.isFinite(n))return``;let r=new Date(n),i=e=>String(e).padStart(2,`0`);return`${r.getFullYear()}-${i(r.getMonth()+1)}-${i(r.getDate())} ${i(r.getHours())}:${i(r.getMinutes())}`}function xe(e={}){let t=e.history??null,n=e.dismissed===!0,r=e.backfill??{status:`idle`},i=r.status??`idle`,a=Number.isFinite(t?.sessions)?Math.max(0,Number(t.sessions)):null,o=a!==null&&a>0,s=be(t?.latest_at),c=s?`（最近 ${s}）`:``,l=(e=`回填历史会话`)=>[{id:`backfill`,label:e,primary:!0},{id:`dismiss`,label:`暂不回填`}],u=()=>[{id:`init`,label:`让 AI 初始化任务板`,primary:!0},{id:`copy-init`,label:`复制提示`}];if(i===`sending`)return{title:`任务板暂无数据`,message:`正在把回填指令发进当前会话…`,hint:`发送完成后 AI 会自动开始回填；期间任务板保持暂无数据是正常的。`,actions:[{id:`backfill`,label:`发送中…`,primary:!0,disabled:!0},{id:`dismiss`,label:`暂不回填`,disabled:!0}]};if(i===`sent`)return{title:`任务板暂无数据`,message:`已发送回填指令，AI 处理完成后本面板会自动刷新。`,hint:`回填期间可以继续本会话对话；若长时间没有变化，可点状态条「手动刷新」，或让 AI 重新执行回填。`,actions:[{id:`refresh`,label:`刷新`,primary:!0},{id:`copy`,label:`复制回填指令`}]};if(i===`fallback`){let e=typeof r.reason==`string`&&r.reason.trim()?r.reason.trim():`自动发送不可用`,t=r.copied===!0?`回填指令已复制到剪贴板，请粘贴到输入框发送。`:`自动复制失败，请手动复制回填指令后在输入框发送。`;return{title:`任务板暂无数据`,message:o?`任务板暂无数据。检测到本工作区 ${a} 个历史会话${c}；回填与否由你决定。`:`任务板暂无数据。本工作区还没有可回填的历史会话。`,hint:`${e}：${t}`,actions:[{id:`copy`,label:`复制回填指令`,primary:!0},{id:`dismiss`,label:`暂不回填`}]}}return n?{title:`任务板暂无数据`,message:`已跳过回填。需要时再点「回填历史会话」。`,hint:`任务板仍是空的；AI 在本工作区第一次使用任务板时会自动初始化。`,actions:[{id:`backfill`,label:`回填历史会话`},{id:`refresh`,label:`刷新`}]}:o?{title:`任务板暂无数据`,message:`任务板暂无数据。检测到本工作区 ${a} 个历史会话${c}。可以把历史会话回填成需求/任务；回填与否由你决定。`,hint:t?.truncated===!0?`历史会话数量超过统计上限（2000），这里只反映前 2000 个；回填仍以 AI 实际预览结果为准。`:`回填时 AI 会先初始化任务板，再用 compass_import 读取历史会话；原话由插件逐字取回，AI 不代写。`,actions:l()}:a===0?{title:`任务板尚未初始化`,message:`任务板尚未初始化。本工作区还没有任务板数据，也没有可回填的历史会话。`,hint:`让 AI 初始化任务板后即可开始记录需求与任务。`,actions:u()}:{title:`任务板暂无数据`,message:`任务板暂无数据。`,hint:`无法读取历史会话摘要（宿主可能较旧）。可以直接回填历史会话，或先让 AI 初始化空板。`,actions:[...l(),{id:`init`,label:`让 AI 初始化任务板`}]}}var Se=[`current`,`active`,`all`],Ce=new Set([`待裁决`,`冲突`]);function we(e,t){if(Te(e))return!1;let n=e.verdict_state??null;return t===`all`?!0:t===`current`?n===null||Ce.has(n):(n===null||Ce.has(n))&&e.exec_state!==`已执行`}function Te(e){return typeof e?.trashedAt==`string`&&e.trashedAt.length>0}function Ee(e){let t=e?.pointers;return Array.isArray(t)?t.filter(e=>(e?.kind??`state`)!==`comment`):[]}function De(e){let t=Ee(e);if(t.length===0)return 0;let n=t[t.length-1],r=n?.at?Date.parse(n.at):0;return Number.isFinite(r)?r:0}function Oe(e){let t=[],n=(e,r)=>{Ce.has(e.verdict_state)&&t.push({node:e,path:r});for(let t of e.children??[])n(t,[...r,e.human_line])};for(let t of e?.root?.children??[])n(t,[]);return t.sort((e,t)=>De(t.node)-De(e.node)),t}function ke(e,t,n){let r=[],i=(e,a)=>{if(!we(e,t))return;let o=e.children??[],s=o.filter(e=>we(e,t)),c=n?.[e.id]===!0;if(r.push({node:e,depth:a,hasChildren:o.length>0,expanded:c,kind:e.kind}),c)for(let e of s)i(e,a+1)};for(let t of e?.root?.children??[])i(t,0);return r}function U(e){let t=0,n=0,r=0,i=0,a=0,o=0,s=e=>{t+=1,e.exec_state===`进行中`?n+=1:e.exec_state===`已阻塞`?i+=1:e.exec_state===`已执行`&&(r+=1),e.verdict_state===`待裁决`&&(a+=1),e.verdict_state===`冲突`&&(o+=1);for(let t of e.children??[])s(t)};for(let t of e.children??[])s(t);return{total:t,active:n,blocked:i,done:r,pendingVerdict:a,conflict:o}}function Ae(e){let t=[`${e.total} 条任务`];return e.active>0&&t.push(`进行中 ${e.active}`),e.blocked>0&&t.push(`已阻塞 ${e.blocked}`),e.done>0&&t.push(`已执行 ${e.done}`),e.pendingVerdict>0&&t.push(`待裁决 ${e.pendingVerdict}`),e.conflict>0&&t.push(`冲突 ${e.conflict}`),t.join(` · `)}function je(e){let t={未开始:0,进行中:0,已阻塞:0,已执行:0},n=e=>{for(let r of e.children??[])t[r.exec_state]!==void 0&&(t[r.exec_state]+=1),n(r)};return n(e?.root??{children:[]}),t}function W(e){let t=[],n=e.exec_state;n===`已阻塞`?t.push({label:`已阻塞`,tone:`yellow`}):n===`进行中`?t.push({label:`进行中`,tone:`blue`}):n===`已执行`?t.push({label:`已执行`,tone:`green`}):t.push({label:`未开始`,tone:`gray`});let r=e.verdict_state??null;return r===`待裁决`?t.push({label:`待裁决`,tone:`red`}):r===`冲突`?t.push({label:`冲突`,tone:`orange`}):r===`已废弃`?t.push({label:`已废弃`,tone:`muted`}):r===`已替代`&&t.push({label:`已替代`,tone:`muted`}),e.merged_into&&t.push({label:`已并入 ${e.merged_into}`,tone:`muted`}),t}var Me=18e5,Ne=new Set([`进行中`,`已阻塞`]),Pe=new Set([`已废弃`,`已替代`]);function Fe(e,t,n={}){if(!t||typeof t!=`string`||!Ne.has(e?.exec_state)||Pe.has(e?.verdict_state??null))return null;let r=Ee(e);if(r.length===0)return null;let i=r[r.length-1],a=typeof i?.session==`string`?i.session:``;if(!a||a===t)return null;let o=typeof i?.at==`string`?Date.parse(i.at):NaN;if(!Number.isFinite(o))return null;let s=Number.isFinite(n.now)?n.now:Date.now(),c=Number.isFinite(n.windowMs)?n.windowMs:Me,l=s-o;return l>c||l<-6e4?null:{session:a,at:String(i.at),note:typeof i?.note==`string`?i.note:``,minutesAgo:Math.max(0,Math.floor(Math.max(0,l)/6e4))}}function G(e){if(!e)return``;let t=Number(e.minutesAgo);return Number.isFinite(t)&&t>=1?`⚠️ 另一会话在 ${t} 分钟前正在操作此任务`:`⚠️ 另一会话刚刚正在操作此任务`}function Ie(e,t={}){let n=e?.node??{},r=n.kind===`requirement`?U(n):null,i=Fe(n,t.currentSessionId,{now:t.now});return JSON.stringify([n.id,n.kind,n.human_line,n.exec_state,n.verdict_state??null,n.dead_reason??null,n.merged_into??null,e.depth,e.hasChildren===!0,e.expanded===!0,r,i?`${i.session}@${i.at}@${i.minutesAgo}`:null])}function K(e,t){return e?.signature===t?.signature&&e?.showId===t?.showId&&e?.onToggle===t?.onToggle&&e?.onOpenDetail===t?.onOpenDetail&&e?.onDiscard===t?.onDiscard}function Le(e,t=80){let n=String(e??``);return n.length>t?`${n.slice(0,t-1)}…`:n}function Re(e){return String(e??``).trim().toLowerCase()}function ze(e,t){let n=String(e?.id??``).toLowerCase();return!n||!t?!1:n===t||n.endsWith(`-${t}`)}function Be(e,t){if(t.length===0)return!0;let n=[e.title,e.human_line,e.dead_reason].filter(e=>typeof e==`string`&&e.length>0).join(` `).toLowerCase();return t.every(t=>n.includes(t)||ze(e,t))}function Ve(e,t,n,r){let i=Re(r),a=i?i.split(/\s+/).filter(Boolean):[];if(a.length===0)return{rows:ke(e,t,n),matchCount:0,searching:!1};let o=new Set,s=e=>{if(we(e,t)){Be(e,a)&&o.add(e.id);for(let t of e.children??[])s(t)}};for(let t of e?.root?.children??[])s(t);let c=e=>o.has(e.id)||(e.children??[]).some(c),l=[],u=(e,t)=>{if(!c(e))return;let n=(e.children??[]).filter(c);l.push({node:e,depth:t,hasChildren:n.length>0,expanded:!0,kind:e.kind});for(let e of n)u(e,t+1)};for(let t of e?.root?.children??[])c(t)&&u(t,0);return{rows:l,matchCount:o.size,searching:!0}}Object.freeze({INVALID_ARG:`E_INVALID_ARG`,NOT_INITIALIZED:`E_NOT_INITIALIZED`,WORKSPACE_MISMATCH:`E_WORKSPACE_MISMATCH`,PARENT_REQUIRED:`E_PARENT_REQUIRED`,PARENT_NOT_FOUND:`E_PARENT_NOT_FOUND`,TASK_NOT_FOUND:`E_TASK_NOT_FOUND`,POINTER_NOTE_REQUIRED:`E_POINTER_NOTE_REQUIRED`,INVALID_TRANSITION:`E_INVALID_TRANSITION`,SUBTREE_INCOMPLETE:`E_SUBTREE_INCOMPLETE`,DEAD_REASON_REQUIRED:`E_DEAD_REASON_REQUIRED`,SELF_MERGE:`E_SELF_MERGE`,REQUIREMENT_NOT_FOUND:`E_REQUIREMENT_NOT_FOUND`,PATH_INVALID:`E_PATH_INVALID`,SCHEMA_VERSION:`E_SCHEMA_VERSION`,STORE_CORRUPT:`E_STORE_CORRUPT`,WRITE_FAILED:`E_WRITE_FAILED`,BUSY:`E_BUSY`,ORIGINAL_UNRESOLVED:`E_ORIGINAL_UNRESOLVED`,ORIGINAL_MISMATCH:`E_ORIGINAL_MISMATCH`,DETAIL_PATH_NOT_FOUND:`E_DETAIL_PATH_NOT_FOUND`,DETAIL_REQUIRED:`E_DETAIL_REQUIRED`,BATCH_DETAIL_REQUIRED:`E_BATCH_DETAIL_REQUIRED`,DETAIL_CONTENT_INVALID:`E_DETAIL_CONTENT_INVALID`,REQUIREMENT_DETAIL_REQUIRED:`E_REQUIREMENT_DETAIL_REQUIRED`,ANCESTOR_DETAIL_REQUIRED:`E_ANCESTOR_DETAIL_REQUIRED`,HISTORY_NOT_FOUND:`E_HISTORY_NOT_FOUND`,HISTORY_REF_INVALID:`E_HISTORY_REF_INVALID`,IMPORT_LIMIT:`E_IMPORT_LIMIT`,IMPORT_ITEM_INVALID:`E_IMPORT_ITEM_INVALID`,SIBLING_NOT_FOUND:`E_SIBLING_NOT_FOUND`,POSITION_CONFLICT:`E_POSITION_CONFLICT`,LOCK_BUSY:`E_LOCK_BUSY`,CONFLICT:`E_CONFLICT`,MIGRATE_SOURCE:`E_MIGRATE_SOURCE`,MIGRATE_REF:`E_MIGRATE_REF`,MIGRATE_ITEM_INVALID:`E_MIGRATE_ITEM_INVALID`,MIGRATE_ARCHIVE:`E_MIGRATE_ARCHIVE`,TRASH_NOT_FOUND:`E_TRASH_NOT_FOUND`,PURGE_FORBIDDEN:`E_PURGE_FORBIDDEN`,COMMENT_TEXT_REQUIRED:`E_COMMENT_TEXT_REQUIRED`,COMMENT_TOO_LONG:`E_COMMENT_TOO_LONG`,COMMENT_TARGET_TRASHED:`E_COMMENT_TARGET_TRASHED`}),Object.freeze([`未开始`,`进行中`,`已阻塞`,`已执行`]),Object.freeze([`待裁决`,`冲突`,`已废弃`,`已替代`,`已确认继续`]),Object.freeze([`已废弃`,`已替代`]),Object.freeze([`state`,`comment`]),Object.freeze([`user`,`agent`]);function He(e){return typeof e?.trashedAt==`string`&&e.trashedAt.length>0}function Ue(e){if(!e||!e.root)return e;let t=e=>({...e,children:(e.children??[]).filter(e=>!He(e)).map(t)});return{...e,root:t(e.root)}}function We(e){let t=[],n=(e,r)=>{for(let i of e.children??[])if(He(i)){let n=0;Ge(i,(e,t,r)=>{r>0&&(n+=1)}),t.push({node:i,parent_id:e.id,path:r,descendants:n})}else n(i,e.id===`ROOT`?r:[...r,e.human_line])};return n(e.root,[]),t.sort((e,t)=>String(t.node.trashedAt??``).localeCompare(String(e.node.trashedAt??``))),t}function Ge(e,t,n=null,r=0){t(e,n,r);for(let n of e.children??[])Ge(n,t,e,r+1)}function Ke(e,t,n,r,i,a=[]){let o=t.join(` › `),s=e.verdict_state??`无`,c=(e.pointers??[]).filter(e=>(e?.kind??`state`)!==`comment`).map(e=>`${e.session} · ${e.at}${e.note?` ${e.note}`:``}`).join(`；`),l=n?.id?`- 所属需求：${n.id} 明面——${n.surface??`（无明面）`}`:null,u=[`# 任务交接：${e.id} ${e.title}`,`- 任务路径：${o}`,`- 执行状态：${e.exec_state}`,`- 裁决状态：${s}`,`- 追溯链：${c||`无`}`,l,``,`## 详情（AI 写）`,r?.trim()?r:`（暂无详情）`];i?.trim()&&u.push(``,`## 用户备注`,i);let d=(Array.isArray(a)?a:[]).filter(e=>typeof e?.note==`string`&&e.note.trim());if(d.length>0){u.push(``,`## 未答复问题`);for(let e of d){let t=typeof e.at==`string`&&e.at.length>=16?`${e.at.slice(0,10)} ${e.at.slice(11,16)}`:``;u.push(`- ${t?`[${t}] `:``}${e.note.trim()}（等待回答）`)}}return u.join(`
`)}function qe(e){let t=/^(R-\d{3,4})/.exec(e??``);return t?t[1]:null}function Je(e){let t=e?.workspace??{},n=0,r=0,i=e=>{for(let t of e?.children??[])n+=1,t.kind===`requirement`&&(r+=1),i(t)};return i(e?.tree?.root),{format:typeof e?.format==`string`?e.format:null,schema:Number.isInteger(e?.schema)?e.schema:null,exported_at:typeof e?.exported_at==`string`?e.exported_at:null,plugin_version:typeof e?.plugin_version==`string`?e.plugin_version:null,workspace_name:typeof t.name==`string`?t.name:null,original_path:typeof t.original_path==`string`?t.original_path:null,nodes:n,requirements:r,details:Object.keys(e?.details??{}).length}}function q(e){return[`来源工作区：${e.workspace_name??`(未命名)`}`,`原始路径：${e.original_path??`(未知)`}`,`导出时间：${e.exported_at??`(未知)`}`,`插件版本：${e.plugin_version??`(未知)`}`,`内容：${e.requirements} 需求 · ${e.nodes} 节点 · ${e.details} 个详情/备注`].join(`
`)}var Ye=new Set(`ts.tsx.js.jsx.mjs.cjs.json.md.css.scss.py.java.go.rs.c.h.cpp.hpp.yml.yaml.toml.ini.sh.ps1.html.vue.svelte.sql.txt`.split(`.`)),Xe=200,Ze=20;function Qe(e){let t=String(e??``);return t.startsWith(`/`)||/^[A-Za-z]:[/\\]/.test(t)||t.startsWith(`\\\\`)}function $e(e){return encodeURIComponent(e).replace(/%3A/gi,`:`)}function et(e){return e.split(`/`).map($e).join(`/`)}function tt(e,t){let n=String(t??``).replace(/\\/g,`/`).replace(/^(?:\.\/)+/,``);return`dsh-resource://file/session/${$e(String(e??``))}/${et(n)}`}function nt(e,t,n){let r=String(n??``).replace(/\\/g,`/`);if(!Qe(r))return tt(e,r);let i=t?String(t).replace(/\\/g,`/`).replace(/\/+$/,``):``;return i!==``&&r===i?tt(e,``):i!==``&&r.startsWith(`${i}/`)?tt(e,r.slice(i.length+1)):tt(e,r)}function rt(e){let t=/^(.*?)#L(\d+)$/.exec(e);if(t)return{path:t[1],line:Number(t[2])};let n=/^(.*?):(\d+)(?::\d+)?$/.exec(e);return n&&!/^[A-Za-z]$/.test(n[1])?{path:n[1],line:Number(n[2])}:{path:e,line:null}}function it(e){let t=e.lastIndexOf(`：`);if(t>=0&&t<e.length-1)return e.slice(t+1);let n=/^[^:\\/]{1,20}:([A-Za-z0-9_.$~%+\-][^\s]*)$/.exec(e);return n?n[1]:e}function at(e,t={}){let n=String(e??``).trim();if(!n||(n=n.replace(/^`+|`+$/g,``).replace(/^["'(<[]+|["')>\]]+$/g,``).replace(/[，。；、）】」》]+$/g,``),n=it(n),!n||n.length>Xe)||/:\/\//.test(n)||/^(?:https?|ftp|file):\/\//i.test(n)||(t.allowSpaces?/[\n\r<>|*?"]/.test(n):/[\s<>|*?"]/.test(n)))return null;let{path:r,line:i}=rt(n),a=r.replace(/\\/g,`/`);if(!a)return null;let o=/\.([A-Za-z0-9]{1,10})$/.exec(a),s=o?o[1].toLowerCase():``,c=a.includes(`/`);return!Ye.has(s)||!c&&!/^[\w.-]+\.(?:json|md|txt|toml|ini|ya?ml)$/i.test(a)?null:{path:a,line:Number.isInteger(i)&&i>0?i:null}}var ot=[...Ye].join(`|`),st=RegExp(`(?:[A-Za-z]:[\\\\/]|\\\\\\\\|\\/)[^\\n\\r\`"'<>|*?]*?[\\\\/][^\\n\\r\`"'<>|*?]*?\\.(?:${ot})(?=$|[\\s，。；、）】」》\`])`,`gi`),ct=/(?:[A-Za-z]:[\\/]|\/|\\\\)?[^\s`"'<>|*?]+[\\/][^\s`"'<>|*?]+(?::\d+(?::\d+)?|#L\d+)?/g;function lt(e,t={}){let n=Math.max(1,Math.min(Number.isInteger(t.limit)?t.limit:Ze,50)),r=typeof t.isExisting==`function`?t.isExisting:null,i=String(e??``);if(!i)return[];let a=new Set,o=[],s=[],c=(e,t={})=>{let r=t.allowSpaces?[String(e??``)]:String(e??``).replace(/[、，。；：！？（）【】「」《》]/g,` `).split(/\s+/).filter(Boolean),i=!1;for(let e of r){let r=at(e,{allowSpaces:t.allowSpaces===!0});if(!r||!t.allowSpaces&&s.some(e=>e===r.path||e.endsWith(`/${r.path}`)))continue;let c=`${r.path}#${r.line??``}`;if(!a.has(c)&&(a.add(c),o.push({...r,raw:e.trim()}),t.allowSpaces&&s.push(r.path),i=!0,o.length>=n))return i}return i},l=[],u=/```[\s\S]*?```|`[^`\n]{1,200}`/g,d;for(;(d=u.exec(i))!==null;)l.push(d[0].replace(/```/g,` `));for(let e of l)for(let t of e.split(/\r?\n/)){let e=t.trim();if(e&&!c(e,{allowSpaces:!0}))for(let t of e.split(/\s+/))c(t)}let f=i.replace(u,` `);if(r&&o.length<n)for(st.lastIndex=0;(d=st.exec(f))!==null;){let e=d[0].trim(),t=at(e,{allowSpaces:!0});if(t&&r(t.path)&&(c(e,{allowSpaces:!0}),o.length>=n))break}for(;(d=ct.exec(f))!==null&&(c(d[0]),!(o.length>=n)););return o.slice(0,n)}var J=Object.freeze({AVAILABLE:`available`,UNAVAILABLE:`unavailable`,ARCHIVED:`archived`,LOADING:`loading`,UNSUPPORTED:`unsupported`,FILE:`file`});function ut(e){let t=typeof e==`string`?e.trim():``;return/^(?:session-[A-Za-z0-9._-]+|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/.test(t)}function dt(e,t={}){return typeof e!=`string`||!e.trim()?J.UNAVAILABLE:/^file:/i.test(e.trim())?J.FILE:ut(e)?!t.canOpen||!t.sessions||!t.workspaces?J.UNSUPPORTED:t.workspaces.state===`error`?J.UNAVAILABLE:t.sessions.phase===`pending`||t.workspaces.phase===`pending`?J.LOADING:Array.isArray(t.workspaces.archivedSessionIds)&&t.workspaces.archivedSessionIds.includes(e)?J.ARCHIVED:Array.isArray(t.sessions.ids)&&t.sessions.ids.includes(e)?J.AVAILABLE:J.UNAVAILABLE:J.UNAVAILABLE}function ft(e,t){return e===J.UNAVAILABLE?t===!0?J.AVAILABLE:J.UNAVAILABLE:e??J.UNAVAILABLE}function pt(e){return e?.ok===!0}function mt(e){switch(e){case J.AVAILABLE:return``;case J.ARCHIVED:return`会话已归档`;case J.LOADING:return`会话加载中…`;case J.UNSUPPORTED:return`宿主不支持会话跳转`;case J.FILE:return`文件段（不可跳转）`;default:return`会话不可用`}}function ht(e){let t=String(e??``);return t.length<=20?t:`${t.slice(0,12)}…${t.slice(-4)}`}function gt(e){if(typeof e!=`string`)return``;let t=Date.parse(e);return Number.isFinite(t)?Ct(t):``}var Y=Object.freeze({ALL:`all`,STATE:`state`,COMMENT:`comment`});function _t(e){return e?.kind===`comment`?Y.COMMENT:Y.STATE}function vt(e){return _t(e)===Y.COMMENT}function yt(e,t){let n=Array.isArray(e)?e:[];return t===Y.STATE?n.filter(e=>!vt(e)):t===Y.COMMENT?n.filter(e=>vt(e)):n.slice()}function bt(e){let t=Array.isArray(e?.pointers)?e.pointers:[],n=t[t.length-1];return vt(n)&&n.author===`user`}function xt(e){let t=Array.isArray(e)?e:[];for(let e=t.length-1;e>=0;--e)if(vt(t[e])&&typeof t[e].at==`string`)return t[e].at;return null}function St(e){let t=Array.isArray(e)?e:[],n=[];for(let e=t.length-1;e>=0;--e){let r=t[e];if(vt(r)){if(r.author===`agent`)break;r.author===`user`&&n.push(r)}}return n.reverse()}function Ct(e){let t=new Date(e),n=e=>String(e).padStart(2,`0`);return`${t.getFullYear()}-${n(t.getMonth()+1)}-${n(t.getDate())} ${n(t.getHours())}:${n(t.getMinutes())}:${n(t.getSeconds())}`}function wt(e={}){let t=e.detailMtime,n=typeof t==`number`?t:Date.parse(String(t??``)),r=xt(e.pointers);if(!r||!Number.isFinite(n)||n<=0)return null;let i=Date.parse(r);if(!Number.isFinite(i)||i<=n)return null;let a=yt(e.pointers,Y.COMMENT).length;return`详情写于 ${Ct(n)}，讨论更新到 ${gt(r)}（${a} 条），结论可能已过期`}function Tt(e){if(!e||typeof e!=`object`)return``;let t=typeof e.exec_state==`string`?e.exec_state:``,n=typeof e.verdict_state==`string`?e.verdict_state:``;return t?n?`${t} / ${n}`:t:``}function Et(e){if(!e||vt(e))return``;let t=e.from,n=e.to;if(!n)return`（未记前后态）`;if(t===null)return`创建 · ${Tt(n)}`;if(!t)return`→ ${Tt(n)}`;let r=t.exec_state===n.exec_state,i=(t.verdict_state??null)===(n.verdict_state??null);if(r&&i)return`${Tt(n)}（状态未变）`;let a=[];return r||a.push(`${t.exec_state} → ${n.exec_state}`),i||a.push(`裁决 ${t.verdict_state??`无`} → ${n.verdict_state??`无`}`),a.join(` · `)}function Dt(e){let t=Array.isArray(e)?e:[],n=[];for(let e of t)vt(e)?(n.length===0&&n.push({key:`leading`,state:null,comments:[],pending:!1}),n[n.length-1].comments.push(e)):n.push({key:`state:${e?.at??``}:${n.length}`,state:e,comments:[],pending:!1});for(let e of n)e.pending=St(e.comments).length>0;return n}function Ot(e,t){let n=typeof e?.session==`string`?e.session:``,r=_t(e);return{key:`${n}#${e?.at??``}#${t}`,at:gt(e?.at),turn:Number.isInteger(e?.turn)&&e.turn>=0?e.turn:null,note:typeof e?.note==`string`?e.note:``,session:n,shortSession:ht(n),kind:r,isComment:r===Y.COMMENT,author:r===Y.COMMENT?e?.author??``:``,authorLabel:r===Y.COMMENT?e?.author===`user`?`你`:`AI`:``,replyTo:r===Y.COMMENT&&typeof e?.reply_to==`string`?e.reply_to:``}}var kt=`data-turn-tail`,At=`data-dsh-compass-flash`,jt=`dsh-compass-flash-style`,Mt=`[data-conversation-scroll]`,Nt=[`加载更早`,`Load earlier`,`加载更早的消息`,`Load earlier turns`],Pt=6,Ft=260,It=3,Lt=180,Rt=4,zt=40,Bt=100;function Vt(e){return`[${kt}="${Number(e)}"]`}function Ht(e){let t=String(e??``).trim();return Nt.some(e=>t===e||t.startsWith(e))}function Ut(e){let t=e?.querySelectorAll?.(`button`)??[];for(let e of t)if(Ht(e.textContent))return e;return null}function Wt(e,t){let n=String(e??``).trim();if(!n)return!1;let r=String(Number(t));return n===`跳转到第 ${r} 轮`||n===`加载并跳转到第 ${r} 轮`||RegExp(`^(?:Load and )?jump to turn\\s*${r}$`,`i`).test(n)}function Gt(e,t){let n=e?.querySelectorAll?.(`button`)??[];for(let e of n)if(Wt(e.getAttribute?.(`aria-label`)??``,t))return e;return null}function Kt(e){if(!e)return!1;let t=e.ownerDocument?.defaultView??null,n=typeof t?.getComputedStyle==`function`?t.getComputedStyle(e):null,r=n?String(n.overflowY??``):`auto`;return/(auto|scroll|overlay)/.test(r)&&Number(e.scrollHeight)>Number(e.clientHeight)}function qt(e){let t=e?.querySelector?.(`[data-conversation-scroll]`)??null;if(t&&Kt(t))return t;let n=e?.querySelectorAll?.(`[data-turn-tail]`)??[];if(n.length===0)return null;let r=n[0].parentElement??null;for(;r;){if(Kt(r))return r;r=r.parentElement??null}return null}function Jt(e,t,n=Pt){if(!e||!t)return!1;let r=e.getBoundingClientRect?.(),i=t.getBoundingClientRect?.();return!r||!i?!1:r.bottom>=i.top-n&&r.top<=i.bottom+n}function Yt(e,t,n={}){let r=n.scroller??qt(e),i=Number(r?.scrollTop??0);if(!t||!r)return t?.scrollIntoView?.({block:`center`}),{ok:!1,scroller:r??null,before:i,after:i,target:i};let a=t.getBoundingClientRect?.(),o=r.getBoundingClientRect?.();if(!a||!o)return{ok:!1,scroller:r,before:i,after:i,target:i};let s=a.top-o.top+i,c=Math.max(0,Number(r.scrollHeight)-Number(r.clientHeight)),l=Math.max(0,Math.min(c,s-Math.max(0,(Number(r.clientHeight)-a.height)/2)));try{r.scrollTo?.({top:l,behavior:`instant`})}catch{}if(Math.abs(Number(r.scrollTop)-l)>2)try{r.scrollTop=l}catch{}return{ok:!0,scroller:r,before:i,after:Number(r.scrollTop),target:l}}function Xt(e){if(!e||typeof e.createElement!=`function`||typeof e.getElementById==`function`&&e.getElementById(`dsh-compass-flash-style`))return;let t=e.createElement(`style`);t.id=jt,t.textContent=`@keyframes dsh-compass-flash-pulse{0%,100%{box-shadow:0 0 0 0 rgba(59,130,246,0);background-color:rgba(59,130,246,0)}25%,75%{box-shadow:0 0 0 3px rgba(59,130,246,.85);background-color:rgba(59,130,246,.12)}}[${At}]{animation:dsh-compass-flash-pulse 1s ease-in-out 2;border-radius:8px}`,(e.head??e.documentElement)?.appendChild?.(t)}function Zt(e,t=e?.ownerDocument,n=3e3){if(!e||typeof e.setAttribute!=`function`)return!1;Xt(t),e.setAttribute(At,`1`);let r=t?.defaultView??null,i=(typeof r?.setTimeout==`function`?r.setTimeout:setTimeout)(()=>{e.removeAttribute?.(At)},n);return i&&typeof i.unref==`function`&&i.unref(),!0}function Qt(e,t=e?.ownerDocument){if(!e||typeof e.dispatchEvent!=`function`)return!1;let n=(t?.defaultView??null)?.WheelEvent??(typeof WheelEvent==`function`?WheelEvent:null);try{let t=n?new n({type:`wheel`,deltaY:-1,bubbles:!0,cancelable:!1}):new Event(`wheel`,{bubbles:!0});return e.dispatchEvent(t),!0}catch{return!1}}async function $t(e,t,n,r){let i=!1;for(let a=0;a<It;a+=1){let o=n??qt(e),s=Number(o?.scrollTop??0);a===0&&Qt(o,e),Yt(e,t,{scroller:o}),await r(Ft);let c=n??qt(e);if(Math.abs(Number(c?.scrollTop??0)-s)>=1&&(i=!0),!c||Jt(t,c)){let e=Number(c?.scrollTop??0);await r(Lt);let t=Number(c?.scrollTop??0);if(Math.abs(t-e)<=Rt)return{ok:!0,moved:i}}}return{ok:!1,moved:i}}function en(e,t=e?.ownerDocument){if(!e)return!0;let n=typeof e.className==`string`?e.className:``;if(/(visually[-_]?hidden|sr-only|a11y-hidden)/i.test(n))return!0;let r=t?.defaultView??null,i=typeof r?.getComputedStyle==`function`?r.getComputedStyle(e):null;if(i&&(i.visibility===`hidden`||i.display===`none`||Number(i.opacity)===0||String(i.clipPath??``).includes(`inset(50%)`)))return!0;let a=e.getBoundingClientRect?.();if(a&&(Number(a.width)<=1||Number(a.height)<=1))return!0;let o=e.getClientRects?.();return!!(o&&o.length===0||typeof e.clientHeight==`number`&&e.clientHeight>0&&e.clientHeight<8||typeof e.clientHeight==`number`&&e.clientHeight===0||typeof e.clientWidth==`number`&&e.clientWidth>0&&e.clientWidth<8)}function tn(e,t){if(!e||typeof t!=`string`||!t)return null;let n=t.replace(/["\\]/g,`\\$&`);try{return e.querySelector?.(`[data-conversation-session="${n}"]`)??null}catch{return null}}function nn(e,t=null,n=null,r=!1){let i=n?.querySelector?.(`[data-conversation-scroll]`)??null,a=r?i:e?.querySelector?.(`[data-conversation-scroll]`)??null,o=[i,a],s=t?.parentElement??null;for(;s&&(o.push(s),!(r&&s===n));)s=s.parentElement??null;r||o.push(e?.scrollingElement??e?.documentElement??null);let c=new Set;for(let t of o)if(t&&!c.has(t)&&(c.add(t),!en(t,e)&&!(Number(t.scrollHeight)<=Number(t.clientHeight))&&!(typeof t.clientHeight==`number`&&t.clientHeight<40)&&fn(t)))return t;for(let t of a?.querySelectorAll?.(`*`)??[])if(!(c.has(t)||Number(t.clientHeight)<40||Number(t.scrollHeight)<=Number(t.clientHeight))&&!en(t,e)&&fn(t))return t;return null}function rn(e,t=e?.ownerDocument){if(!e||typeof e.dispatchEvent!=`function`)return!1;let n=(t?.defaultView??null)?.PointerEvent??(typeof PointerEvent==`function`?PointerEvent:null);try{let t=n?new n({type:`pointermove`,bubbles:!0}):new Event(`pointermove`,{bubbles:!0});return e.dispatchEvent(t),!0}catch{return!1}}function an(e,t){let n=`[data-chat-turn="${Number(t)}"]`,r=Array.from(e?.querySelectorAll?.(n)??[]);for(let e of r)if(!en(e)&&dn(e))return e;return null}function on(e,t,n=0){if(!e||!t)return null;let r=0,i=e;for(;i&&i!==t;){let e=String(i.style?.transform??``),t=/translate(?:3d)?\(\s*([^)]+)\)/.exec(e);if(t){let e=t[1].split(`,`).map(e=>Number.parseFloat(e)),n=e.length>=3?e[1]:e[0];Number.isFinite(n)&&(r+=n)}i=i.parentElement??null}if(i===t)return Math.max(0,r-n);let a=e.getBoundingClientRect?.(),o=t.getBoundingClientRect?.();return!a||!o?null:Math.max(0,Number(t.scrollTop??0)+Number(a.top)-Number(o.top)-n)}function sn(e,t=null,n=null){let r=t??e,i=r?.querySelector?.(`[data-conversation-content]`)??e?.querySelector?.(`[data-conversation-content]`)??null,a=t?.getAttribute?.(`data-content-phase`)??i?.getAttribute?.(`data-content-phase`)??`unknown`,o=`none`,s=Array.from(r?.querySelectorAll?.(`button`)??e?.querySelectorAll?.(`button`)??[]);for(let e of s){let t=String(e.textContent??``).trim();t&&(t===`正在加载`||t.startsWith(`正在加载`)||t===`正在处理`||t.startsWith(`正在处理`)?o=`loading`:t===`加载更早`||t.startsWith(`加载更早`)?o=o===`loading`?o:`ready`:t===`重新加载`?o=`error`:(t===`已到会话开头`||t.startsWith(`已到会话开头`))&&(o=o===`loading`?o:`at-start`))}let c=`absent`;if(n!==null)for(let e of s){let t=e.getAttribute?.(`aria-label`)??``;if(t===`跳转到第 ${n} 轮`||t===`Jump to turn ${n}`){c=`has-turn`;break}(t===`加载并跳转到第 ${n} 轮`||t===`Load and jump to turn ${n}`)&&(c=c===`has-turn`?c:`needs-load`)}return{phase:a,older:o,rail:c,loading:a!==`active`&&a!==`unknown`||o===`loading`||c===`needs-load`}}function cn(e){return e?(typeof e.className==`string`?e.className.trim().split(/\s+/)[0]:``)||e.tagName||e.id||`未知`:`无`}function ln(e){return!!e?.querySelector?.(`[data-chat-following-tail]`)}async function un(e,t,n,r,i){let a=null,o=0;for(let s=i;s>=100;s-=100){if(await r(100),!n())return!1;let i=t(),s=dn(e)&&Jt(e,i)?Number(i.scrollTop??0):null;if(o=s!==null&&a!==null&&Math.abs(s-a)<=Rt?o+100:0,o>=Lt)return!0;a=s}return!1}function dn(e){if(!e)return!1;let t=e.getBoundingClientRect?.();if(!t||Number(t.width)===0&&Number(t.height)===0)return!1;let n=e.getClientRects?.();if(n&&n.length===0)return!1;let r=e.ownerDocument?.defaultView??null,i=e;for(;i&&i!==e.ownerDocument?.documentElement;){if(i.hasAttribute?.(`hidden`)===!0||i.getAttribute?.(`aria-hidden`)===`true`)return!1;let e=typeof r?.getComputedStyle==`function`?r.getComputedStyle(i):null;if(e&&(e.visibility===`hidden`||e.display===`none`))return!1;i=i.parentElement??null}return!0}function fn(e){let t=Number(e?.scrollTop??0);try{if(e.scrollTop=t+1,Number(e.scrollTop)!==t)return e.scrollTop=t,!0;e.scrollTop=Math.max(0,t-1);let n=Number(e.scrollTop)!==t;return e.scrollTop=t,n}catch{return!1}}async function pn(e,t={}){let n=t.document??(typeof document>`u`?null:document);if(!n)return{ok:!1,reason:`no-document`,pages:0};let r=tn(n,t.conversationSessionId),i=t.requireSessionScope===!0,a=t.sleep??(e=>new Promise(t=>setTimeout(t,e))),o=t.now??(()=>Date.now()),s=Number.isFinite(t.timeoutMs)?t.timeoutMs:2e4,c=Number.isFinite(t.pageWaitMs)?t.pageWaitMs:700,l=o()+s,u=0,d=!1,f=0,p=0,m=!1,h={following:ln(n),scroller:null,rail:null,rect:null,before:null,after:null,max:null,absY:null,over:null,root:r?`有`:`无`,nodes:null};for(;o()<=l;){if(i&&(r=tn(n,t.conversationSessionId),m=!r||!dn(r),m)){let e=l-o();if(e<=0||p>=Math.ceil(s/Bt))break;p+=1,await a(Math.min(Bt,e));continue}let g=i?r:n,_=e=>nn(n,e,r,i);if(f+=1,f>zt)break;let v=r??n,y=Array.from(v.querySelectorAll?.(Vt(e))??[]);if(y.length===0){let t=v.querySelector?.(Vt(e))??null;t&&(y=[t])}if(y.length===0&&r&&!i){let t=Array.from(n.querySelectorAll?.(Vt(e))??[]).filter(e=>!en(e,n)&&dn(e));t.length>0&&(y=t,h.root=`错`)}h.nodes=String(y.length);let b=null;for(let e of y)if(!en(e,n)&&dn(e)){b=e;break}let x=an(v,e);x&&(b=x);let S=y[0]??null;if(!b&&S){d=!0;let t=Gt(g,e);if(t){t.click(),u+=1,await a(Math.max(c,900));continue}let r=Ut(g);if(r){r.click(),u+=1,await a(c);continue}let i=_(S)??qt(g),o=Number(i?.scrollTop??0);if(i&&!en(i,n))try{i.scrollTop=Math.max(0,o-300)}catch{}u+=1,await a(c);continue}if(b){let o=_(b),s=i?r.querySelector?.(Mt):null,l=o??qt(g)??(dn(s)?s:null);if(i&&!l){await a(Bt);continue}let d=Gt(g,e);!d&&rn(l,n)&&(await a(120),d=Gt(g,e));let f=b.getBoundingClientRect?.();h.scroller=cn(l),h.rail=d?`有`:`无`,h.rect=f?`${Math.round(Number(f.width??0))}x${Math.round(Number(f.height??0))}`:`无`,h.candidates=`${y.length}/${y.filter(e=>!en(e,n)&&dn(e)).length}`,h.following=ln(g),h.before=Number(l?.scrollTop??0);let p=Math.max(0,Number(l?.scrollHeight??0)-Number(l?.clientHeight??0)),m=on(b,l);h.max=Math.round(p),h.absY=m===null?null:Math.round(m),h.over=m===null?null:Math.round(m-p);let v=sn(g,r,e);h.host=`${v.phase}/${v.older}/${v.rail}`;let x=Jt(b,l),S=()=>!i||b.isConnected!==!1&&tn(n,t.conversationSessionId)===r&&dn(r);if(!S())continue;let C=async r=>{r.click(),u+=1;let i=l,o=await un(b,()=>(i&&i.isConnected!==!1||(i=_(b)??qt(g)),i),S,a,Math.max(c,900)+2400);return h.after=Number(i?.scrollTop??0),o?(Zt(b,n,t.highlightMs??3e3),{ok:!0,reason:`located`,pages:u,turn:Number(e),via:`rail`,moved:!0}):null};if(d&&(!x||h.following)){let t=await C(d);if(t)return t;if(!S())continue;if(h.following&&x)return{ok:!1,reason:`turn-blocked`,pages:u,turn:Number(e),diag:h}}if(!S())continue;let w=await $t(n,b,l,a);if(!S())continue;if(Zt(b,n,t.highlightMs??3e3),h.after=Number((_(b)??l)?.scrollTop??0),w.ok)return{ok:!0,reason:`located`,pages:u,turn:Number(e),via:`scroll`,moved:w.moved};let T=h.before===h.after,E=d??Gt(g,e);for(let t=0;t<(T?6:1)&&!E;t+=1){let t=Ut(g);if(!t)break;t.click(),u+=1,await a(Math.max(c,900)),E=Gt(g,e)}if(!S())continue;if(E){let e=await C(E);if(e)return e;if(!S())continue}if(T){let e=Number(h.nudges??0)+1;if(h.nudges=e,e<=8){let e=Ut(g);if(h.over!==null&&h.over>0&&e){e.click(),u+=1,await a(Math.max(c,900));continue}let t=Number(l?.clientHeight??600)||600,n=Math.max(200,t*.8),r=Number(l?.scrollTop??0);try{l.scrollTop=Math.max(0,r-n)}catch{}let i=Ut(g);i&&(i.click(),u+=1),await a(400);continue}}else{let r=await $t(n,b,_(b)??l,a);if(!S())continue;if(Zt(b,n,t.highlightMs??3e3),h.after=Number((_(b)??l)?.scrollTop??0),r.ok)return{ok:!0,reason:`located`,pages:u,turn:Number(e),via:`scroll`,moved:r.moved||w.moved}}return{ok:!1,reason:T?E?`turn-blocked`:`turn-nav-missing`:o===null?`no-scroller`:`scroll-failed`,pages:u,turn:Number(e),moved:w.moved,diag:h}}let C=Gt(g,e);if(C){C.click(),u+=1,await a(Math.max(c,900));continue}let w=Ut(g);w?(w.click(),u+=1,await a(c)):await a(300)}if(m)return{ok:!1,reason:`session-not-ready`,pages:u,turn:Number(e)};let g=sn(n,r,e);return h.host=`${g.phase}/${g.older}/${g.rail}`,{ok:!1,reason:g.loading?`host-loading`:d?`turn-hidden`:u>0?`timeout-after-pages`:`turn-not-rendered`,pages:u,diag:h}}async function mn(e={},t={}){let n=Number(e.turn);if(!Number.isInteger(n)||n<1)return{ok:!1,reason:`no-turn`,pages:0};let r=typeof e.sessionId==`string`?e.sessionId:``,i=typeof e.currentSessionId==`string`?e.currentSessionId:null,a=!!(r&&r!==i);if(a){if(typeof e.openSession!=`function`)return{ok:!1,reason:`unsupported`,pages:0};let t=!0;try{t=e.openSession(r)}catch{t=!1}if(t===!1)return{ok:!1,reason:`open-failed`,pages:0}}return pn(n,{...t,conversationSessionId:r||i,requireSessionScope:a})}async function hn(e){let t=Number.isInteger(e?.turn)&&e.turn>=1?e.turn:null,n=typeof e?.at==`string`&&e.at.trim()?e.at.trim():null;if(typeof e?.request!=`function`)return{targetTurn:t,meta:null,reason:t===null?`no-turn`:null};let r;try{r=await e.request({session:typeof e?.sessionId==`string`?e.sessionId:``,turn:t,at:n})}catch(e){return{targetTurn:t,meta:null,reason:`lookup-failed`,error:e instanceof Error?e.message:String(e)}}if(!r||typeof r!=`object`)return{targetTurn:t,meta:null,reason:`lookup-failed`,error:`宿主返回为空`};if(r.log_available!==!0)return{targetTurn:null,meta:r,reason:t===null?`no-turn`:`log-unavailable`};let i=Number.isInteger(r.turn)&&r.turn>=1?r.turn:null;return i===null?{targetTurn:null,meta:r,reason:t===null?`no-turn`:`turn-missing`}:{targetTurn:i,meta:r,reason:null}}function gn(e,t){let n=t?.meta??null,r=Number.isInteger(t?.targetTurn)?t.targetTurn:null,i=Number.isInteger(n?.requested_turn)?n.requested_turn:null;if(e?.reason===`session-not-ready`)return`目标会话尚未显示，请等会话打开后再试`;if(t?.reason===`lookup-failed`)return e?.ok?`已定位第 ${r??e?.turn??`?`} 轮（宿主未提供轮次核验，高亮约 3 秒）`:`已打开会话，但未能定位第 ${r??i??`?`} 轮`;if(t?.reason===`log-unavailable`)return`该会话没有可读的日志，已打开会话（无法核验轮次）`;if(t?.reason===`turn-missing`)return`该会话日志只有 ${n?.turn_count??0} 轮，戳记第 ${i??`?`} 轮不存在；已打开会话`;if(t?.reason===`no-turn`)return`该记录无轮次信息，仅打开会话`;if(e?.reason===`open-failed`)return`打开会话失败：宿主未提供会话跳转`;let a=n?.origin===`subagent`&&typeof n?.target_session==`string`&&n.target_session;if(e?.ok){let t=n?.source===`by-at`&&i!==null&&i!==r,o=e?.moved===!1?`；该轮已在视野内`:``;return a?t?`子代理会话不可直接打开；已按时间在父会话定位第 ${r} 轮（戳记第 ${i} 轮，高亮约 3 秒${o}）`:`子代理会话不可直接打开；已在父会话定位第 ${r??`?`} 轮（高亮约 3 秒${o}）`:t?`戳记第 ${i} 轮与日志不符，已按时间还原为第 ${r} 轮（高亮约 3 秒${o}）`:`已定位第 ${r??e?.turn??`?`} 轮（高亮约 3 秒${o}）`}if(e?.reason===`host-loading`)return`会话还在加载，加载完再点一次（第 ${r??i??`?`} 轮）`;if(e?.reason===`turn-nav-missing`)return`第 ${r??i??`?`} 轮还在加载（轮次导航未就绪），稍后再点一次`;if(e?.reason===`turn-blocked`)return`第 ${r??i??`?`} 轮还没进视口，稍后再点一次`;if(e?.reason===`no-scroller`)return`没能滚动到第 ${r??i??`?`} 轮，请手动滚动后重试`;if(e?.reason===`scroll-failed`)return`已高亮第 ${r??i??`?`} 轮，但没能滚动过去；再点一次或手动滚动`;if(e?.reason===`turn-hidden`)return`第 ${r??i??`?`} 轮还在渲染，稍后再点一次`;if(e?.reason===`turn-not-rendered`||e?.reason===`timeout-after-pages`){let e=Number.isInteger(n?.turn_count)?`（会话日志共 ${n.turn_count} 轮）`:``;return`会话历史还没加载完，稍后再点一次（第 ${r??i??`?`} 轮）${e}`}return e?.reason===`unsupported`?`宿主不支持会话跳转`:`已打开会话，但未能定位第 ${r??i??`?`} 轮`}Object.freeze({view:`current`,rememberExpand:!1});function _n(e){return{view:[`current`,`active`,`all`].includes(e?.view)?e.view:`current`,rememberExpand:e?.rememberExpand===!0}}function vn(e,t){let n={...e??{}};return n[t]=!n[t],n}var yn=2e3;function bn({tabVisible:e,docVisible:t,editing:n}){return!!(e&&t&&!n)}var X=c.createElement,{useCallback:Z,useEffect:Q,useMemo:xn,useRef:Sn,useState:$}=c,Cn={current:`只看当前`,active:`只看在动`,all:`完整轨迹`},wn={gray:`tone-gray`,blue:`tone-blue`,green:`tone-green`,red:`tone-red`,orange:`tone-orange`,yellow:`tone-yellow`,muted:`tone-muted`};function Tn({label:e,tone:t}){return X(`span`,{className:`badge ${wn[t]??`tone-gray`}`},e)}function En({cwd:e,onImported:t}){let[n,r]=$(null),[i,a]=$(null),[o,s]=$(null),[l,u]=$(null),[d,f]=$(!1),[p,h]=$(null),[g,v]=$(null),[y,b]=$(!1),[x,S]=$(!1),C=Sn(null),w=Z(async()=>{a(null);try{let t=await m.workspaces(e);r(t.workspaces??[])}catch(e){a(e instanceof Error?e.message:String(e)),r([])}},[e]);Q(()=>{w()},[w]);let T=Z(async()=>{if(!e)a(`尚未绑定工作区，无法导出`);else{a(null),s(null),S(!0);try{let{json:t,filename:n}=await m.exportBoard(e),r=null;try{r=Je(JSON.parse(t))}catch{r=null}let i=new Blob([t],{type:`application/json`}),a=URL.createObjectURL(i),o=document.createElement(`a`);o.href=a,o.download=n,document.body.appendChild(o),o.click(),o.remove(),window.setTimeout(()=>URL.revokeObjectURL(a),1e3),s(`已导出 ${n}${r?`（${r.requirements} 需求 · ${r.nodes} 节点 · ${r.details} 详情/备注）`:``}`)}catch(e){a(e instanceof Error?e.message:String(e))}finally{S(!1)}}},[e]),E=Z(async e=>{let t=e?.target?.files?.[0];if(e?.target&&(e.target.value=``),t){a(null),s(null);try{let e=await t.text(),n=JSON.parse(e);v({filename:t.name,bundle:n,summary:Je(n)})}catch(e){v(null),a(`导入文件不是合法 JSON：${e instanceof Error?e.message:String(e)}`)}}},[]),D=Z(async()=>{if(g&&e){b(!0),a(null),s(null);try{let n=(await m.importBoard(e,g.bundle))?.imported??{};s(`已导入：${n.nodes??0} 节点 · ${n.details??0} 详情/备注 · ${n.baseline_requirements??0} 需求基线`),v(null),await w(),t?.()}catch(e){a(e instanceof Error?e.message:String(e))}finally{b(!1)}}},[e,g,w,t]),ee=Z(async e=>{try{await m.removeWorkspace(e),u(null),await w()}catch(e){a(e instanceof Error?e.message:String(e))}},[w]),te=Z(async()=>{try{let e=await m.uninstall();h(`规则区块：${e.rules}；已删除 ${e.workspaces_removed} 份任务板数据`),f(!1),r([])}catch(e){a(e instanceof Error?e.message:String(e))}},[]),O=e=>{let t=[`${e.node_count} 节点`];return Number.isInteger(e.requirement_count)&&t.push(`${e.requirement_count} 需求`),e.exec&&t.push(`进行中 ${e.exec.doing}`),e.verdict&&t.push(`待裁决 ${e.verdict.pending}`),t.join(` · `)};return X(c.Fragment,null,X(`section`,{className:`settings-section`},X(`h3`,{className:`settings-heading`},`迁移与备份`),X(`div`,{className:`ws-tools`},X(`button`,{type:`button`,className:`btn`,onClick:()=>void T(),disabled:x||!e},X(_,{name:`download`,size:14}),x?`导出中…`:`导出任务板`),X(`button`,{type:`button`,className:`btn`,onClick:()=>C.current?.click()},X(_,{name:`upload`,size:14}),`导入任务板`),X(`input`,{type:`file`,accept:`.json,application/json`,ref:C,style:{display:`none`},onChange:e=>void E(e)})),g?X(`div`,{className:`ws-import`},X(`div`,{className:`ws-import-file`},`待导入：${g.filename}`),X(`pre`,{className:`ws-import-summary`},q(g.summary)),X(`div`,{className:`ws-warn`},`导入只允许写入空板；目标板非空会被拒绝。导入会整体写入树/详情/备注/基线。`),X(`div`,{className:`ws-confirm`},X(`button`,{type:`button`,className:`btn danger`,onClick:()=>void D(),disabled:y},y?`导入中…`:`确认导入`),X(`button`,{type:`button`,className:`btn`,onClick:()=>v(null),disabled:y},`取消`))):null),X(`section`,{className:`settings-section`},X(`h3`,{className:`settings-heading`},X(`span`,null,`本机任务板数据（${n?n.length:`…`}）`),X(`button`,{type:`button`,className:`link-btn`,onClick:()=>void w()},`刷新`)),X(`div`,{className:`settings-row hint`},`本机全部任务板数据（磁盘清理用），不是看板切换器；删除只清理数据目录，不动原项目文件。`),o?X(`div`,{className:`settings-row hint`},o):null,i?X(`div`,{className:`settings-row ws-error`},i):null,n?n.length===0?X(`div`,{className:`settings-row hint`},`本机暂无任务板数据`):n.map(e=>X(`div`,{key:e.workspace_id,className:`ws-row ${e.orphan?`orphan`:``}`},X(`div`,{className:`ws-main`},X(`span`,{className:`ws-name`,title:e.name},`${e.current?`● 当前 · `:``}${e.name}`),X(`span`,{className:`ws-meta`},O(e)),e.orphan?X(`span`,{className:`ws-orphan`},`路径已失效 · 可清理`):null),X(`div`,{className:`ws-path`,title:e.original_path??``},e.original_path??`(未知路径)`),l===e.workspace_id?X(`div`,{className:`ws-confirm`},X(`span`,{className:`ws-warn`},e.current?`这是当前会话正在使用的数据，删除后任务板将变为空板。数据目录将永久删除：`:`删除后该数据目录将永久删除（原项目文件不受影响）：`),X(`button`,{type:`button`,className:`btn danger`,onClick:()=>void ee(e.workspace_id)},`确认清理`),X(`button`,{type:`button`,className:`btn`,onClick:()=>u(null)},`取消`)):X(`button`,{type:`button`,className:`link-btn ws-delete`,onClick:()=>u(e.workspace_id)},`清理`))):X(`div`,{className:`settings-row hint`},`加载中…`)),X(`section`,{className:`settings-section danger`},X(`h3`,{className:`settings-heading`},`危险区`),d?X(`div`,{className:`ws-confirm`},X(`span`,{className:`ws-warn`},`将永久清除：AGENTS.md 规则区块 + 全部 ${n?.length??0} 份任务板数据`),X(`button`,{type:`button`,className:`btn danger`,onClick:()=>void te()},`确认卸载`),X(`button`,{type:`button`,className:`btn`,onClick:()=>f(!1)},`取消`)):X(`button`,{type:`button`,className:`btn danger`,onClick:()=>f(!0)},X(_,{name:`trash`,size:14}),`卸载插件（自动清理）`),p?X(`div`,{className:`settings-row hint`},p):null))}function Dn({view:e,onView:t,query:n,onQuery:r,searching:i,matchCount:a,trashCount:o,onOpenTrash:s,onRefresh:c,onOpenSettings:l}){return X(`div`,{className:`topbar`},X(`div`,{className:`view-tabs`,role:`group`,"aria-label":`视图`},Se.map(n=>X(`button`,{key:n,type:`button`,className:`view-tab ${e===n?`on`:``}`,onClick:()=>t(n),"aria-pressed":e===n},Cn[n]))),X(`div`,{className:`topbar-tools`},X(`div`,{className:`search-box`},X(`span`,{className:`search-icon`},X(_,{name:`search`,size:14})),X(`input`,{type:`search`,className:`search-input`,placeholder:`搜索任务…`,value:n,"aria-label":`搜索任务`,onChange:e=>r(e.target.value),onKeyDown:e=>{e.key===`Escape`&&r(``)}}),i?X(`span`,{className:`search-count`},`${a} 项`):null),X(`button`,{type:`button`,className:`icon-btn trash-entry${o>0?` has-items`:``}`,title:o>0?`回收站：${o} 项`:`回收站（空）`,"aria-label":o>0?`回收站，${o} 项`:`回收站`,onClick:s},X(_,{name:`trash`}),o>0?X(`span`,{className:`trash-count`},o>99?`99+`:String(o)):null),X(`button`,{type:`button`,className:`icon-btn`,title:`刷新`,onClick:c,"aria-label":`刷新`},X(_,{name:`refresh`})),X(`button`,{type:`button`,className:`icon-btn`,title:`设置`,onClick:l,"aria-label":`设置`},X(_,{name:`settings`}))))}function On({view:e,rememberExpand:t,onToggleRemember:n,diagnostics:r,cwd:i,onImported:a,onClose:o}){return X(ee,{variant:`center`,onClose:o,label:`设置`,className:`settings-card`},X(te,{title:`设置`,subtitle:`偏好 · 备份 · 工作区管理`,onClose:o}),X(`div`,{className:`modal-body`},X(`section`,{className:`settings-section`},X(`h3`,{className:`settings-heading`},`偏好`),X(`div`,{className:`settings-row`},`视图偏好：全局固定（`,Cn[e],`）`),X(`label`,{className:`settings-row checkbox`},X(`input`,{type:`checkbox`,checked:t,onChange:e=>n(e.target.checked)}),`记住展开路径（按工作区）`)),r?X(`section`,{className:`settings-section`},X(`h3`,{className:`settings-heading`},`诊断`),X(`div`,{className:`settings-row diagnostics`},r)):null,X(En,{cwd:i,onImported:a}),X(`div`,{className:`settings-row hint`},`判断由 AI 完成，插件只展示`)),X(`div`,{className:`modal-foot`},X(`button`,{type:`button`,className:`btn`,onClick:o},`关闭`)))}function kn({items:e,onJump:t}){return e.length===0?null:X(`div`,{className:`pinned`},X(`div`,{className:`pinned-title`},X(_,{name:`pin`,size:12}),`待裁决 ${e.length}`),X(`div`,{className:`pinned-list`},e.map(({node:e,path:n})=>X(`button`,{key:e.id,type:`button`,className:`pinned-row`,onClick:()=>t(e),title:e.human_line},X(`span`,{className:`pinned-path`,title:n.join(` › `)},n.join(` › `)||`—`),X(`span`,{className:`pinned-sep`},`›`),X(`span`,{className:`pinned-text`},e.human_line),X(Tn,{label:`待裁决`,tone:`red`})))))}var An=c.memo(function({row:e,expanded:t,onToggle:n,onOpenDetail:r,onDiscard:i,depth:a,currentSessionId:o,nowMs:s,showId:c}){typeof window<`u`&&window.__DSH_COMPASS_PROFILE__&&(window.__DSH_COMPASS_ROW_RENDERS__=(window.__DSH_COMPASS_ROW_RENDERS__??0)+1);let{node:l,hasChildren:u}=e,d=W(l),f=l.kind===`requirement`?U(l):null,p=l.dead_reason,m=Fe(l,o,{now:s}),h=`tree-row depth-${a} kind-${l.kind}${l.exec_state===`已阻塞`?` exec-blocked`:``}`,g=l.exec_state===`进行中`?`exec-doing`:l.exec_state===`已执行`?`exec-done`:l.exec_state===`已阻塞`?`exec-blocked`:`exec-idle`;return X(`div`,{className:h,style:{paddingLeft:4+a*14}},X(`button`,{type:`button`,className:`row-toggle ${u?e.expanded?`open`:``:`leaf`}`,onClick:()=>u&&n(l.id),"aria-expanded":u?e.expanded:void 0,"aria-label":u?e.expanded?`收起`:`展开`:`详情`,tabIndex:u?0:-1},u?X(_,{name:`chevron`,size:12}):X(`span`,{className:`row-leaf-dot`})),X(`div`,{className:`row-main`,onClick:()=>r(l.id),role:`button`,tabIndex:0,"aria-label":l.human_line},X(`span`,{className:`row-dot ${g}`,title:`执行：${l.exec_state??`未开始`}`}),X(`span`,{className:`row-text ${l.verdict_state===`已废弃`||l.verdict_state===`已替代`?`struck`:``}`,title:`${l.human_line}\n${l.id}`},l.human_line),c?X(`span`,{className:`row-id`,title:l.id},l.id):null,f?X(`span`,{className:`row-counts`},Ae(f)):null,p?X(`span`,{className:`row-dead`,title:p},Le(p,60)):null),X(`div`,{className:`row-badges`},m?X(`span`,{className:`ghost-mark`,title:m.note?`${G(m)}（${m.note}）`:G(m),"aria-label":`近期并发操作`},`👻`):null,d.map(e=>X(Tn,{key:e.label,label:e.label,tone:e.tone})),X(`button`,{type:`button`,className:`row-discard-btn`,title:`丢弃到回收站（可还原）`,"aria-label":`丢弃到回收站：${l.human_line}`,onClick:e=>{e.stopPropagation(),i(l.id)}},X(_,{name:`trash`,size:12})),X(`button`,{type:`button`,className:`row-detail-btn`,title:`详情`,onClick:e=>{e.stopPropagation(),r(l.id)}},`详情`)))},K);function jn({rows:e,expanded:t,onToggle:n,onOpenDetail:r,onDiscard:i,currentSessionId:a,nowMs:o,showId:s}){return e.length===0?null:X(`div`,{className:`tree`},e.map(e=>X(An,{key:e.node.id,row:e,signature:e.signature,expanded:t,showId:s,onToggle:n,onOpenDetail:r,onDiscard:i,depth:e.depth,currentSessionId:a,nowMs:o})))}function Mn({entries:e,busy:t,notice:n,onRestore:r,onPurge:i,onClose:a}){let[o,s]=c.useState(null);Q(()=>{s(null)},[e.length]);let l=e.length;return X(ee,{variant:`drawer`,onClose:a,label:`回收站`,className:`trash-card`},X(`div`,{className:`trash-head`},X(`div`,{className:`trash-head-title`},X(_,{name:`trash`,size:15}),`回收站`,l>0?X(`span`,{className:`trash-chip`},`${l} 项`):null),X(`div`,{className:`trash-sub`},l>0?`丢弃不改状态，随时可还原`:`空 · 任务行右侧的垃圾桶按钮可把一次性任务丢进来`)),X(`div`,{className:`modal-body trash-body`},n?X(`div`,{className:`trash-notice`,role:`status`},n):null,l===0?X(`div`,{className:`trash-empty`},X(_,{name:`inbox`,size:30}),X(`div`,{className:`trash-empty-title`},`回收站是空的`),X(`div`,{className:`hint`},`任务行右侧的垃圾桶按钮：一次点击丢弃，整棵子树一起收起来，随时还原。`)):X(`div`,{className:`trash-list`},e.map(({node:e,path:n,descendants:a})=>{let c=e.kind===`requirement`,l=o===e.id,u=c?`需求`:e.kind===`task`?`任务`:`步骤`,d=c?`grid`:e.kind===`task`?`file`:`check`;return X(`div`,{className:`trash-row${c?` kind-requirement`:``}${l?` confirming`:``}`,key:e.id},X(`div`,{className:`trash-row-icon`},X(_,{name:d,size:14})),X(`div`,{className:`trash-row-main`},X(`div`,{className:`trash-row-title`,title:e.human_line},e.human_line),X(`div`,{className:`trash-row-meta`},u,n.length>0?` · ${n.join(` › `)}`:``,a>0?` · 含 ${a} 个后代`:``,` · 丢弃于 ${Nn(e.trashedAt)}`),X(`div`,{className:`trash-row-actions`},l?[X(`button`,{key:`ok`,type:`button`,className:`btn danger`,disabled:t,onClick:()=>{s(null),i(e.id)}},a>0?`确认删除（含 ${a} 个后代）`:`确认删除`),X(`button`,{key:`cancel`,type:`button`,className:`btn`,disabled:t,onClick:()=>s(null)},`取消`)]:[X(`button`,{key:`restore`,type:`button`,className:`btn`,disabled:t,onClick:()=>r(e.id)},`还原`),X(`button`,{key:`purge`,type:`button`,className:`btn danger${c?` disabled-look`:``}`,disabled:t||c,title:c?`需求带着基线原话与追溯链，只能保留在回收站，不能彻底删除`:`彻底删除（先备份到 data/.trash，保留 30 天）`,onClick:()=>{c||s(e.id)}},c?`不可删除`:`彻底删除`)])))}))),X(`div`,{className:`trash-foot`},X(`span`,{className:`trash-foot-hint`},`Esc 或点击左侧空白也可关闭`),X(`button`,{type:`button`,className:`btn`,onClick:a,"data-autofocus":!0},X(_,{name:`close`,size:13}),`关闭`)))}function Nn(e){let t=typeof e==`string`?Date.parse(e):NaN;if(!Number.isFinite(t))return`未知时间`;let n=new Date(t),r=e=>String(e).padStart(2,`0`);return`${r(n.getMonth()+1)}-${r(n.getDate())} ${r(n.getHours())}:${r(n.getMinutes())}`}function Pn({kind:e,message:t,hint:n,onRetry:r,onCopyHint:i,retryLabel:a=`重试`,actions:o}){return X(`div`,{className:`empty-state`},X(`div`,{className:`empty-icon`},X(_,{name:e===`error`?`alert`:`inbox`,size:36})),X(`div`,{className:`empty-title`},{uninitialized:`任务板暂无数据`,empty:`任务板还是空的`,search:`无匹配`,loading:`加载中`,error:`读取失败`}[e]??`提示`),X(`div`,{className:`empty-message`},t),n?X(`div`,{className:`empty-hint`},n):null,X(`div`,{className:`empty-actions`},...(Array.isArray(o)?o:[]).map((e,t)=>X(`button`,{key:`${e.label}-${t}`,type:`button`,className:`btn${e.primary?` primary`:``}`,disabled:e.disabled===!0,onClick:e.onClick},e.label)),r?X(`button`,{type:`button`,className:`btn`,onClick:r},a):null,i?X(`button`,{type:`button`,className:`btn`,onClick:i},`复制提示`):null))}function Fn({value:e,status:t,onChange:n}){return X(`div`,{className:`note-editor`},X(`textarea`,{className:`note-input`,value:e,placeholder:`写点备注…`,onChange:e=>n(e.target.value)}),X(`div`,{className:`note-status status-${t.state}`},t.state===`saving`?`保存中…`:t.state===`saved`?`已保存 ${t.savedAt}`:t.state===`error`?`保存失败：${t.message}`:t.state===`dirty`?`编辑中…`:`自动保存已开启`))}function In({pointer:e,index:t,getSessionLinkState:n,hostSession:r,openSession:i,jumpToTurn:a,onJumpError:o,onJumped:s,currentSessionId:c,cwd:l,groupToggle:u,groupOpen:d,transition:f,commentBadge:p,commentPending:m}){let h=Ot(e,t),g=ft(typeof n==`function`?n(h.session):J.UNSUPPORTED,r?.exists),_=g!==J.AVAILABLE,v=g===J.AVAILABLE&&r?.targetSession&&r.targetSession!==h.session,y=h.turn===null?`打开原会话`:v?`跳到父会话对应轮次`:`跳到第 ${h.turn} 轮`,[b,x]=$(``),S=async()=>{if(typeof a!=`function`){o?.(`宿主不支持会话跳转`);return}h.turn===null?x(`定位中…`):x(`定位第 ${h.turn} 轮…`);let t=null;try{t=await a({sessionId:h.session,currentSessionId:c,turn:h.turn,at:e?.at??null,cwd:l})}catch(e){x(`跳转失败：${e instanceof Error?e.message:String(e)}`);return}let n=gn(t,t?.plan??null);pt(t)?s?.(n||`已定位并高亮`):(x(n||(t?.ok?`已定位并高亮`:`未能定位该轮次`)),t?.reason===`open-failed`&&o?.(`打开会话失败：宿主未提供会话跳转`))};return X(`div`,{key:h.key,className:`pointer-row ${_?`degraded`:``}${u?` group-head`:``}`},u?X(`button`,{type:`button`,className:`change-toggle${d?` open`:``}`,"aria-expanded":!!d,"aria-label":d?`收起这次变更`:`展开这次变更`,onClick:u},d?`▾`:`▸`):null,X(`span`,{className:`pointer-at`},h.at||`时间未知`),f?X(`span`,{className:`change-transition`},f):null,X(`span`,{className:`pointer-note`,title:h.note},h.note),p?X(`span`,{className:`comment-badge${m?` pending`:``}`},p):null,X(`span`,{className:`pointer-session`,title:h.session},g===J.FILE?h.session.replace(/#.*$/,``):h.shortSession),X(`span`,{className:`pointer-actions`},g===J.AVAILABLE?X(`button`,{type:`button`,className:`link-btn pointer-jump`,onClick:()=>void S()},y):X(`span`,{className:`pointer-degraded`},`${mt(g)}${h.turn===null?``:`（第 ${h.turn} 轮）`}`),_&&g!==J.FILE?X(`button`,{type:`button`,className:`link-btn`,title:`复制会话 id`,onClick:()=>navigator.clipboard?.writeText?.(h.session)},`复制 id`):null),b?X(`span`,{className:`pointer-jump-status`},b):null)}function Ln({project:e,node:t,detail:n,noteState:r,onClose:i,onNoteChange:a,onCopy:o,copied:s,onCopyId:l,idCopied:u,idCopyFailed:d,pathTitles:f,getSessionLinkState:p,openSession:h,jumpToTurn:g,onJumped:v,currentSessionId:y,fileAnchors:b,onOpenFile:x,collision:S,cwd:C,detailMtime:w,onCommented:T}){let E=W(t),[D,te]=$(``),[O,k]=$(``),A=Array.isArray(t.pointers)?t.pointers:[],[j,M]=$(Y.ALL),[ne,N]=$(``),[P,F]=$(!1),[re,I]=$(``),L=yt(A,j),R=bt(t),z=wt({detailMtime:w,pointers:A}),B=Dt(A),[V,ie]=$(null),ae=new Set(B.length?[B[B.length-1].key]:[]),oe=e=>(V??ae).has(e),se=e=>{let t=new Set(V??ae);t.has(e)?t.delete(e):t.add(e),ie(t)},H=(e,t,n)=>{let r=n&&n.session!==e.session,i=X(`div`,{key:`${e?.at??``}#${t}`,className:`pointer-row comment${e?.reply_to?` reply`:``}`},X(`span`,{className:`comment-author`},e?.author===`user`?`你`:`AI`),X(`span`,{className:`pointer-at`},gt(e?.at)),X(`span`,{className:`pointer-note`},e?.note??``));return r?X(c.Fragment,{key:`divider-${e?.at??``}#${t}`},X(`div`,{className:`pointer-session-divider`},`—— 另一会话 · ${ht(e.session)} ——`),i):i},le=(e,t)=>X(In,{key:`${e?.at??``}#${t}`,pointer:e,index:t,getSessionLinkState:p,hostSession:ve[e?.session]??void 0,openSession:h,jumpToTurn:g,cwd:C,currentSessionId:y,onJumpError:te,onJumped:v}),ue=(e,t)=>vt(e)?H(e,t,L[t-1]):le(e,t),de=(e,t)=>{if(!e.state)return X(`div`,{key:e.key,className:`change-group leading`},X(`div`,{className:`change-head`},X(`span`,{className:`change-title`},`（无前置变更的讨论）`)),X(`div`,{className:`change-body`},e.comments.map((t,n)=>H(t,n,e.comments[n-1]))));let n=oe(e.key);return X(`div`,{key:e.key,className:`change-group`},X(In,{key:`group-${e.key}`,pointer:e.state,index:t,getSessionLinkState:p,hostSession:ve[e.state?.session]??void 0,openSession:h,jumpToTurn:g,cwd:C,currentSessionId:y,onJumpError:te,onJumped:v,groupToggle:()=>se(e.key),groupOpen:n,transition:Et(e.state),commentBadge:e.comments.length?`问答 ${e.comments.length}${e.pending?` · 待回复`:``}`:null,commentPending:e.pending}),n&&e.comments.length?X(`div`,{className:`change-body`},e.comments.map((t,n)=>H(t,n,e.comments[n-1]))):null)},fe=Array.isArray(b)?b:[],[pe,me]=$({}),[he,ge]=$(``),_e=fe.map(e=>e.path).join(`
`),[ve,ye]=$({}),be=[...new Set(A.map(e=>typeof e?.session==`string`?e.session:``).filter(e=>e&&ut(e)))].join(`,`);return Q(()=>{if(!C||!be)return;let e=!1;return(async()=>{try{let t=await m.sessionLinks(C,be.split(`,`)),n={};for(let e of t?.sessions??[])n[e.session]={exists:e.exists===!0,origin:e.origin??null,openable:e.openable!==!1,targetSession:e.target_session??null};e||ye(n)}catch{}})(),()=>{e=!0}},[C,be]),Q(()=>{if(!C||!_e)return;let e=!1;return(async()=>{try{let t=await m.fileExists(C,_e.split(`
`)),n={};for(let e of t?.results??[])n[e.path]=e.kind;e||(me(n),ge(``))}catch{e||ge(`无法检测文件是否存在（宿主版本过旧），点击仍会尝试打开`)}})(),()=>{e=!0}},[C,_e]),X(ee,{variant:`center`,onClose:i,label:`详情 ${t.id}`,className:`detail-card`},X(`div`,{className:`modal-head`},X(`div`,{className:`modal-head-text`},X(`div`,{className:`modal-title`},X(`span`,{className:`node-id`},t.id),X(`span`,null,t.title),X(`button`,{type:`button`,className:`link-btn node-id-copy`,title:`复制任务 ID`,"aria-label":`复制任务 ID`,onClick:l},u?`已复制 ✓`:d?`复制失败`:`复制 ID`)),X(`div`,{className:`detail-meta`},X(`span`,{className:`meta-item`},`执行：`,t.exec_state),X(`span`,{className:`meta-item`},`裁决：`,t.verdict_state??`无`),E.filter(e=>e.tone!==`gray`).map(e=>X(Tn,{key:e.label,label:e.label,tone:e.tone})),t.dead_reason?X(`span`,{className:`meta-item dead-reason`},`原因：`,t.dead_reason):null,X(`span`,{className:`meta-item path`,title:f.join(` › `)},`路径：`,f.join(` › `)))),X(`button`,{type:`button`,className:`icon-btn modal-close`,onClick:i,"aria-label":`关闭`,"data-autofocus":!0},X(_,{name:`close`}))),X(`div`,{className:`modal-body`},S?X(`div`,{className:`detail-collision`},X(_,{name:`alert`,size:14}),X(`span`,null,`${G(S)}${S.note?`（${S.note}）`:``}`)):null,X(`section`,{className:`detail-section`},X(`div`,{className:`col-title`},`追溯链（${A.length}）`,X(`div`,{className:`pointer-filter`,role:`group`,"aria-label":`追溯链筛选`},[{key:Y.ALL,label:`全部`,count:A.length},{key:Y.STATE,label:`变更`,count:yt(A,Y.STATE).length},{key:Y.COMMENT,label:`问答`,count:yt(A,Y.COMMENT).length}].map(e=>X(`button`,{key:e.key,type:`button`,className:`pointer-filter-tab${j===e.key?` on`:``}`,"aria-pressed":j===e.key,onClick:()=>M(e.key)},`${e.label} ${e.count}`)))),j===Y.ALL&&X(ce,{project:e,id:t.id}),z?X(`div`,{className:`detail-stale`},z):null,L.length===0?X(`div`,{className:`pointer-empty`},A.length===0?`（暂无追溯记录）`:`（该筛选下没有记录）`):j===Y.ALL?X(`div`,{className:`pointer-list grouped`},B.map(de)):X(`div`,{className:`pointer-list`},L.map(ue)),D?X(`div`,{className:`pointer-error`},D):null,X(`div`,{className:`comment-compose`},X(`textarea`,{className:`comment-input`,rows:2,value:ne,"aria-label":`就这条任务追问`,placeholder:R?`AI 还在等你的回复…（只追加，不改状态）`:`就这条任务追问（只追加，不改状态）`,onChange:e=>N(e.target.value)}),X(`div`,{className:`comment-actions`},re?X(`span`,{className:`comment-error`},re):null,X(`button`,{type:`button`,className:`btn primary`,disabled:P||!ne.trim(),onClick:async()=>{let e=ne.trim();if(e){F(!0),I(``);try{await m.saveComment(C,t.id,e,{session:y}),N(``),T?.()}catch(e){I(e instanceof Error?e.message:String(e))}finally{F(!1)}}}},P?`发送中…`:`追问`)))),fe.length>0?X(`section`,{className:`detail-section`},X(`div`,{className:`col-title`},`文件锚点（${fe.length}）`),X(`div`,{className:`file-chips`},fe.map(e=>{let t=pe[e.path],n=t===`missing`,r=t===`unknown`;return X(`button`,{key:`${e.path}#${e.line??``}`,type:`button`,className:`file-chip ${n?`missing`:``} ${r?`unknown`:``}`.trim(),title:n?`路径不存在：${e.path}（点击复制路径）`:r?`无法检测：${e.path}（点击尝试打开）`:`打开 ${e.path}${e.line?` 第 ${e.line} 行`:``}`,onClick:()=>{n?(navigator.clipboard?.writeText?.(e.path),k(`路径不存在，已复制：${e.path}`)):x?.(e)?k(``):k(`宿主不支持直接打开，已复制路径：${e.path}`)}},X(_,{name:`file`,size:12}),`${e.path}${e.line?`:${e.line}`:``}`)})),O?X(`div`,{className:`file-hint`},O):null,he?X(`div`,{className:`file-hint`},he):null):null,X(`div`,{className:`detail-body`},X(`div`,{className:`detail-col detail-ai`},X(`div`,{className:`col-title`},`详情（AI 写，只读）`),X(`pre`,{className:`detail-text`},n||`（暂无详情）`)),X(`div`,{className:`detail-col detail-note`},X(`div`,{className:`col-title`},`备注（可编辑）`),X(Fn,{value:r.text,status:r.status,onChange:a})))),X(`div`,{className:`modal-foot`},X(`button`,{type:`button`,className:`btn primary`,onClick:o},X(_,{name:s?`check`:`copy`,size:14}),s?`已复制 ✓`:`复制交接内容`),X(`button`,{type:`button`,className:`btn`,onClick:i},`关闭`)))}function Rn({lastUpdated:e,pollingOn:t,dirty:n,onRefresh:r,workspaceLabel:i,boardBehind:a,blocked:o}){return X(`div`,{className:`statusbar`},i?X(`span`,{className:`status-item workspace`,title:i},i):null,X(`span`,{className:`status-item updated`},e?`最后更新 ${e}`:`尚未加载`),X(`span`,{className:`status-item poll`,title:t?`每 ${yn/1e3}s 自动刷新`:`已暂停刷新`},X(`span`,{className:`poll-dot ${t?``:`off`}`}),t?`每 ${yn/1e3}s 自动刷新`:`已暂停刷新`),o>0?X(`span`,{className:`status-item blocked-count`,title:`执行态为「已阻塞」的任务数（等第三方/等确认/被卡住，需要人工介入；仅机械计数）`},`阻塞 ${o}`):null,a>0?X(`span`,{className:`status-item board-behind`,title:`仅统计有工具活动（不含纯读/纯问答）的轮次；仅提示，不阻塞（B-32 / B-64）`},`板面 ${a} 轮未落板`):null,n?X(`button`,{type:`button`,className:`link-btn dirty`,onClick:r},`有更新，点击刷新`):null,X(`button`,{type:`button`,className:`link-btn status-refresh`,onClick:r},`手动刷新`))}function zn(e){let t=b(),n=Sn(null);S(n);let r=(e.useTabInfo?e.useTabInfo():null)?.tab?.visible!==!1,[i,a]=$(null),[o,s]=$(null),[l,d]=$(null),[f,p]=$(!1),[h,g]=$(!1),[_,v]=$(null),[y,x]=$(!1),[C,w]=$({status:`idle`,reason:null,copied:!1}),[T,E]=$(null),[D,ee]=$(`current`),[te,O]=$(!1),[k,A]=$({}),[j,M]=$(null),[N,P]=$(``);Q(()=>{if(!N)return;let e=setTimeout(()=>P(``),5e3);return()=>clearTimeout(e)},[N]);let[F,re]=$(null),[I,L]=$({text:``,status:{state:`idle`}}),[R,z]=$(null),[B,V]=$(!1),[ie,se]=$(!1),[ce,H]=$(!1),[le,ue]=$(`idle`),[de,fe]=$(``),[pe,me]=$(!1),[he,ge]=$(!1),[be,Se]=$(null),[Ce,we]=$(null),[Te,Ee]=$(()=>Date.now()),[De,ke]=$({});Q(()=>{let e=window.setInterval(()=>Ee(Date.now()),6e4);return()=>window.clearInterval(e)},[]),Q(()=>{typeof e.ensureStyles==`function`&&e.ensureStyles()},[e.ensureStyles]);let U=xn(()=>o?Ue(o):null,[o]),Ae=xn(()=>o?We(o):[],[o]),W=xn(()=>j&&U?Bn(U,j):null,[j,U]),Me=xn(()=>W?Fe(W,e.sessionId):null,[W,e.sessionId]),Ne=xn(()=>W?lt(`${F?.detail??``}\n${I.text??``}`):[],[F,W,I.text]),Pe=I.status.state===`saving`||I.status.state===`dirty`,G=i?.cwd,K={...ae(f?G:null,r),tree:o},Le=Z(e=>{let t=e instanceof u||e instanceof Error?e.message:String(e);z({message:t})},[]),Re=Z(()=>{g(!1),p(!0),z(null),x(!1),v(null),E(null),w(e=>e.status===`idle`?e:{status:`idle`,reason:null,copied:!1})},[]),ze=Z(async e=>{if(z(null),p(!1),g(!0),x(!1),E(null),w({status:`idle`,reason:null,copied:!1}),v(null),e)try{let t=await m.historySummary(e);v(t&&typeof t==`object`?t:null)}catch{v(null)}},[]),Be=Z(async(e,t)=>{let n=!1;try{await navigator.clipboard?.writeText?.(e),n=!0}catch{n=!1}return E(n?`${t}已复制到剪贴板`:`复制失败，请手动复制`),window.setTimeout(()=>E(null),2500),n},[]),He=Z(async t=>{w(e=>({...e,status:`sending`,reason:null,copied:!1})),E(null);let n=null;try{n=typeof e.sendPrompt==`function`?await e.sendPrompt(t):null}catch(e){n={ok:!1,reason:e instanceof Error?e.message:String(e)}}if(n?.ok===!0){w({status:`sent`,reason:null,copied:!1});return}let r=typeof n?.reason==`string`&&n.reason.trim()?n.reason.trim():`自动发送不可用`,i=await Be(t,`回填指令`);w({status:`fallback`,reason:r,copied:i})},[Be,e.sendPrompt]),Ge=Z(async()=>{if(G){try{let e=await m.tree(G);if(e&&e.changed!==!1&&e.tree){s(e.tree),d(e.mtimeMs),Re();return}}catch{}try{let e=await m.historySummary(G);v(e&&typeof e==`object`?e:null)}catch{v(null)}}},[G,Re]),Je=Z(e=>{e===`backfill`?He(ve):e===`init`?He(ye):e===`dismiss`?x(!0):e===`refresh`?Ge():e===`copy`?Be(ve,`回填指令`):e===`copy-init`&&Be(ye,`初始化提示`)},[Be,Ge,He]),q=Z(async(e,t={})=>{if(e)try{let n=await m.tree(e,t.ifmtime);if(n.changed===!1)return;s(n.tree),d(n.mtimeMs),Re(),t.keepDirty||V(!1)}catch(t){if(t instanceof u&&t.code===`E_NOT_INITIALIZED`){await ze(e);return}Le(t)}},[Le,Re,ze]);Q(()=>{let t=!1;return(async()=>{try{let n=e.projectRoot,r=e.sessionId,i=n&&/^[A-Za-z]:[\\/]|^\//.test(n)?await m.current({cwd:n}):r?await m.current({sessionId:r}):await m.current();if(t)return;a(i);let[o,s]=await Promise.all([m.getPrefs().catch(()=>null),m.getUiState(i.cwd).catch(()=>null)]);if(t)return;let c=_n(o??{});if(ee(c.view),O(s?.rememberExpand===!0),A(s?.rememberExpand===!0?s?.expanded??{}:{}),i.initialized===!1){await ze(i.cwd);return}await q(i.cwd);let l=await m.status(i.cwd,e.sessionId).catch(()=>null);!t&&l&&we(l)}catch(e){t||Le(e)}})(),()=>{t=!0}},[Le,q,ze]),Q(()=>{if(!G)return;let t=window.setInterval(()=>{bn({tabVisible:r,docVisible:document.visibilityState===`visible`,editing:Pe})&&(typeof e.ensureStyles==`function`&&e.ensureStyles(),m.status(G,e.sessionId).then(e=>we(e)).catch(()=>{}),(async()=>{try{let e=l,t=await m.tree(G,e??void 0);if(t.changed===!1)return;Pe?V(!0):(s(t.tree),d(t.mtimeMs),Re())}catch{}})())},yn);return()=>window.clearInterval(t)},[G,l,Pe,r,e.sessionId,Re,e.ensureStyles]),Q(()=>{let e=()=>{document.visibilityState===`visible`&&G&&q(G,{ifmtime:l??void 0})};return document.addEventListener(`visibilitychange`,e),()=>document.removeEventListener(`visibilitychange`,e)},[G,q,l]);let Ye=Z(e=>{ee(e),m.putPrefs({view:e}).catch(()=>{})},[]),Xe=Z(e=>{A(t=>{let n=vn(t,e);return te&&G&&m.putUiState(G,{expanded:n,rememberExpand:!0}).catch(()=>{}),n})},[G,te]),Ze=Z(e=>{O(e),G&&m.putUiState(G,{expanded:e?k:{},rememberExpand:e}).catch(()=>{})},[G,k]),Qe=Z(async e=>{if(!e||De[e]!==void 0)return De[e];try{let t=(await m.baseline(G,e))?.surface??null;return ke(n=>({...n,[e]:t})),t}catch{return ke(t=>({...t,[e]:null})),null}},[De,G]),$e=Z(async e=>{if(e){try{if(!navigator.clipboard?.writeText)throw Error(`clipboard unavailable`);await navigator.clipboard.writeText(e),ue(`copied`)}catch{ue(`failed`)}window.setTimeout(()=>ue(`idle`),1500)}},[]),et=Z(async e=>{M(e),re(null),H(!1),ue(`idle`);try{let t=await m.detail(G,e);re(t),L({text:t.note??``,status:{state:`idle`}})}catch(e){Le(e),M(null)}},[G,Le]);Q(()=>{if(!j||!G||l==null)return;let e=!1;return(async()=>{try{let t=await m.detail(G,j);if(e)return;re(t),L(e=>e.status.state===`dirty`||e.status.state===`saving`?e:{text:t.note??``,status:{state:`idle`}})}catch{}})(),()=>{e=!0}},[G,j,l]);let tt=Sn(null);Q(()=>{let t=tt.current;tt.current=r,r&&(typeof e.ensureStyles==`function`&&e.ensureStyles(),t===!1&&G&&q(G,{ifmtime:l??void 0}))},[r,G,q,l,e.ensureStyles]);let rt=Sn(0),it=Z(t=>{j&&G&&(L(e=>({text:t,status:{state:`dirty`}})),window.clearTimeout(rt.current),rt.current=window.setTimeout(async()=>{L(e=>({text:e.text,status:{state:`saving`}}));try{await m.saveNote(G,j,t,e.sessionId),L(e=>({text:e.text,status:{state:`saved`,savedAt:new Date().toLocaleTimeString(`zh-CN`,{hour12:!1})}})),q(G,{ifmtime:l??void 0})}catch(e){let t=e instanceof Error?e.message:String(e);L(e=>({text:e.text,status:{state:`error`,message:t}}))}},500))},[G,j,q,l,e.sessionId]),at=Z(t=>{let n=e.sessionId;if(!n||!t?.path)return!1;let r=nt(n,i?.cwd,t.path),a=typeof e.openResource==`function`&&e.openResource(r,t.line?{params:{line:t.line}}:void 0);if(!a)try{navigator.clipboard?.writeText?.(t.path)}catch{}return!!a},[e.openResource,e.sessionId,i]),ot=Z(async()=>{if(!W)return;let e=W,t=qe(e.id),n=null;t&&(n=await Qe(t));let r=Ke(e,[...F?.pathTitles??[e.human_line]],t?{id:t,surface:n}:null,F?.detail??``,I.text,bt(e)?St(e.pointers):[])+(K.data&&!K.error?ne(K.data,e.id,o):`\n【项目中心】引用未载入，交接不完整。${K.error||`请刷新后重试。`}`);try{await navigator.clipboard.writeText(r),H(!0),window.setTimeout(()=>H(!1),1500)}catch{H(!1)}},[F,W,I.text,Qe,K.data,K.error,o]),st=Z(e=>{A(t=>({...t,[e.id]:!0})),et(e.id)},[et]),ct=Z(async(e,t)=>{if(G){ge(!0),Se(null);try{let n=await e();Se(typeof t==`function`?t(n):t),await q(G)}catch(e){let t=e instanceof Error?e.message:String(e);Se(t)}finally{ge(!1)}}},[G,q]),J=Z(e=>{ct(()=>m.discard(G,[e]),`已丢进回收站（可在回收站还原）`)},[G,ct]),ut=Z(e=>{ct(()=>m.restore(G,[e]),`已还原，状态保持丢弃前的样子`)},[G,ct]),dt=Z(e=>{ct(()=>m.purge(G,e),e=>e?.backup?`已彻底删除（备份：${e.backup}，保留 30 天）`:`已彻底删除`)},[G,ct]),ft=xn(()=>U?Ve(U,D,k,de):{rows:[],matchCount:0,searching:!1},[U,D,k,de]),mt=xn(()=>ft.rows.map(t=>({...t,signature:Ie(t,{currentSessionId:e.sessionId})})),[ft.rows,e.sessionId]),ht=xn(()=>U?Oe(U):[],[U]),gt=xn(()=>U?je(U):null,[U]);if(R)return X(`div`,{className:`dsh-compass-root`,"data-theme":t,ref:n},X(Pn,{kind:`error`,message:R.message,onRetry:()=>{z(null),G&&q(G)}}));if(!i)return X(`div`,{className:`dsh-compass-root`,"data-theme":t,ref:n},X(Pn,{kind:`loading`,message:`加载任务板…`}));if(h){let e=xe({history:_,dismissed:y,backfill:C});return X(`div`,{className:`dsh-compass-root`,"data-theme":t,ref:n},X(Pn,{kind:`uninitialized`,message:e.message,hint:T??e.hint,actions:e.actions.map(e=>({label:e.label,primary:e.primary===!0,disabled:e.disabled===!0,onClick:()=>Je(e.id)}))}),X(Rn,{workspaceLabel:i.cwd?i.cwd.split(/[\\/]/).filter(Boolean).pop():null,lastUpdated:null,pollingOn:bn({tabVisible:r,docVisible:document.visibilityState===`visible`,editing:Pe}),dirty:!1,boardBehind:0,blocked:0,onRefresh:()=>void Ge()}))}let Y=W?Vn(U,W.id):[];return X(`div`,{className:`dsh-compass-root`,"data-theme":t,ref:n},X(`div`,{className:`topbar compass-main-tabs`},X(oe,{project:K,active:K.target?.page??`tasks`})),K.target?X(_e,{project:K,cwd:G,jumpSource:async t=>{if(!e.jumpToTurn)return`宿主未提供会话跳转`;let n=await e.jumpToTurn({sessionId:t.session,currentSessionId:e.sessionId,turn:t.turn,at:t.at,cwd:G}),r=gn(n,n?.plan??null);if(!pt(n))return r||`未能定位原对话`;K.close(),M(null),P(r||`已定位并高亮`)}}):X(c.Fragment,null,X(Dn,{view:D,onView:Ye,query:de,onQuery:fe,searching:ft.searching,matchCount:ft.matchCount,trashCount:Ae.length,onOpenTrash:()=>{Se(null),me(!0)},onRefresh:()=>G&&void q(G),onOpenSettings:()=>se(!0)}),X(kn,{items:ht,onJump:st}),N?X(`div`,{className:`jump-notice`,role:`status`},N):null,f&&U&&(U.root?.children?.length??0)===0?X(Pn,{kind:`empty`,message:`任务板还是空的。`,hint:Ae.length>0?`板上没有可见任务，回收站里还有 ${Ae.length} 项（顶栏垃圾桶图标可还原）。`:`让 AI 用 compass_require 建第一条需求，再用 compass_plan 拆任务。`,onCopyHint:()=>navigator.clipboard.writeText(`请用 compass_require 建第一条需求，再用 compass_plan 拆任务。`)}):f&&ft.searching&&mt.length===0?X(Pn,{kind:`search`,message:`当前视图无匹配：${de}`,hint:`可切到「完整轨迹」再搜，或清空搜索。`,onRetry:()=>fe(``),retryLabel:`清空搜索`}):f?X(jn,{rows:mt,expanded:k,showId:ft.searching,onToggle:Xe,onOpenDetail:et,onDiscard:J,currentSessionId:e.sessionId,nowMs:Te}):X(Pn,{kind:`loading`,message:`加载任务板…`})),X(Rn,{workspaceLabel:i?.cwd?i.cwd.split(/[\\/]/).filter(Boolean).pop():null,lastUpdated:l?new Date(l).toLocaleTimeString(`zh-CN`,{hour12:!1}):null,pollingOn:bn({tabVisible:r,docVisible:document.visibilityState===`visible`,editing:Pe}),dirty:B,boardBehind:Ce?.turns_with_activity_since_board_update??Ce?.turns_since_board_update??0,blocked:gt?gt.已阻塞:0,onRefresh:()=>G&&void(K.target?K.request():q(G))}),ie?X(On,{view:D,rememberExpand:te,onToggleRemember:Ze,cwd:G,onImported:()=>{G&&q(G)},diagnostics:i.dataDir?`data: ${i.dataDir}\n多窗口并发保护：已启用（写锁 + 版本校验）`:null,onClose:()=>se(!1)}):null,pe?X(Mn,{entries:Ae,busy:he,notice:be,onRestore:ut,onPurge:dt,onClose:()=>{me(!1),Se(null)}}):null,j&&W?X(Ln,{project:{...K,open:(e,t)=>{M(null),K.open(e,t)}},node:W,detail:F?.detail??``,noteState:I,onClose:()=>M(null),onNoteChange:it,onCopy:ot,copied:ce,onCopyId:()=>$e(W?.id??j),idCopied:le===`copied`,idCopyFailed:le===`failed`,pathTitles:Y,getSessionLinkState:e.getSessionLinkState,openSession:e.openSession,jumpToTurn:e.jumpToTurn,currentSessionId:e.sessionId,onJumped:e=>{M(null),P(e||`已定位并高亮`)},fileAnchors:Ne,onOpenFile:at,collision:Me,cwd:G,detailMtime:F?.detailMtime,onCommented:()=>{G&&q(G),j&&et(j)}}):null)}function Bn(e,t){let n=null,r=e=>{e.id===t&&(n=e);for(let t of e.children??[])r(t)};for(let t of e?.root?.children??[])r(t);return n}function Vn(e,t){let n=[],r=(e,i)=>{if(e.id===t)return n.push(...i,e.human_line),!0;for(let t of e.children??[])if(r(t,[...i,e.human_line]))return!0;return!1};for(let t of e?.root?.children??[])r(t,[]);return n}var Hn=`dsh-taskbearing-css`,Un=`dsh-taskbearing`,Wn=`data-dsh-compass-style`;function Gn(e,t){if(!e||typeof e.createElement!=`function`)return!1;let n=typeof t==`string`?t:``;if(!n)return!1;let r=[];try{let t=typeof e.querySelectorAll==`function`?e.querySelectorAll(`style`):[];for(let e of t){if(!e)continue;let t=typeof e.id==`string`?e.id:``,n=typeof e.getAttribute==`function`?e.getAttribute(Wn):null;(t===`dsh-taskbearing-css`||n===`1`)&&r.push(e)}}catch{}if(r.length===0){let t=e.createElement(`style`);return t.id=Hn,t.setAttribute?.(Wn,`1`),t.setAttribute?.(`data-plugin`,Un),t.setAttribute?.(`data-plugin-css`,Un),t.textContent=n,(e.head??e.documentElement)?.appendChild?.(t),!!(t.isConnected===void 0||t.isConnected||e.head||e.documentElement)}for(let e of r)e.setAttribute?.(Wn,`1`),e.setAttribute?.(`data-plugin`,Un),e.setAttribute?.(`data-plugin-css`,Un),e.textContent!==n&&(e.textContent=n);return!0}function Kn(e,t){return Gn(e,t),()=>{}}var qn=`/* ==========================================================================
   dsh-compass 面板与弹窗样式（契约 v1.23 §8.18/§8.19，B-51/B-52）
   - 作用域：面板 .dsh-compass-root（C-6）；弹窗 .dsh-compass-portal（portal 到 body）
   - 设计令牌集中在两者共用的 :where() 变量块，明暗跟随宿主 data-theme（C-3）
   - 面板根启用 container query，按自身宽度重排；弹窗按视口宽度响应
   ========================================================================== */

/* ---------- 设计令牌 ---------- */
:where(.dsh-compass-root, .dsh-compass-portal) {
  --compass-bg: var(--dsh-bg, #ffffff);
  --compass-card: var(--dsh-bg-elevated, #ffffff);
  --compass-secondary: var(--dsh-bg-secondary, #f4f5f7);
  --compass-fg: var(--dsh-fg, #1f2329);
  --compass-muted: var(--dsh-fg-muted, #8a8f98);
  --compass-border: var(--dsh-border, rgba(0, 0, 0, 0.08));
  --compass-border-strong: rgba(0, 0, 0, 0.14);
  --compass-accent: var(--dsh-accent, #3b82f6);
  --compass-accent-strong: #2563eb;
  --compass-ok: #16a34a;
  --compass-warn: #dc2626;
  --compass-amber: #b45309;
  --compass-orange: #ea580c;
  --compass-hover: rgba(0, 0, 0, 0.045);
  --compass-active: rgba(0, 0, 0, 0.08);
  --compass-shadow-sm: 0 1px 2px rgba(15, 23, 42, 0.06);
  --compass-shadow-lg: 0 24px 64px rgba(15, 23, 42, 0.22), 0 4px 16px rgba(15, 23, 42, 0.08);
  --compass-radius-sm: 6px;
  --compass-radius: 8px;
  --compass-radius-lg: 14px;
  --compass-mono: ui-monospace, SFMono-Regular, Consolas, "Liberation Mono", monospace;
}

:where(.dsh-compass-root, .dsh-compass-portal)[data-theme="dark"] {
  --compass-bg: var(--dsh-bg, #15171c);
  --compass-card: var(--dsh-bg-elevated, #1c1f26);
  --compass-secondary: var(--dsh-bg-secondary, #22262e);
  --compass-fg: var(--dsh-fg, #e6e8ec);
  --compass-muted: var(--dsh-fg-muted, #9aa0aa);
  --compass-border: var(--dsh-border, rgba(255, 255, 255, 0.09));
  --compass-border-strong: rgba(255, 255, 255, 0.16);
  --compass-accent-strong: #60a5fa;
  --compass-ok: #4ade80;
  --compass-warn: #f87171;
  --compass-amber: #fbbf24;
  --compass-orange: #fb923c;
  --compass-hover: rgba(255, 255, 255, 0.06);
  --compass-active: rgba(255, 255, 255, 0.1);
  --compass-shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.4);
  --compass-shadow-lg: 0 24px 64px rgba(0, 0, 0, 0.6), 0 4px 16px rgba(0, 0, 0, 0.4);
}

/* ---------- 面板根 ---------- */
.dsh-compass-root {
  display: flex;
  flex-direction: column;
  height: 100%;
  width: 100%;
  overflow: hidden;
  background: var(--compass-bg);
  color: var(--compass-fg);
  font-size: 13px;
  line-height: 1.45;
  container-type: inline-size;
  container-name: compass;
}

.dsh-compass-portal {
  font-size: 13px;
  line-height: 1.45;
  color: var(--compass-fg);
}

:where(.dsh-compass-root, .dsh-compass-portal) :where(button, input, select, textarea) {
  font: inherit;
}
:where(.dsh-compass-root, .dsh-compass-portal) :where(button, a, input, select, textarea):focus-visible {
  outline: 2px solid var(--compass-accent);
  outline-offset: 1px;
}
:where(.dsh-compass-root, .dsh-compass-portal) .icon {
  display: block;
  flex: none;
}

/* ---------- 通用控件 ---------- */
:where(.dsh-compass-root, .dsh-compass-portal) .btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border: 1px solid var(--compass-border-strong);
  background: var(--compass-card);
  color: var(--compass-fg);
  padding: 5px 14px;
  border-radius: var(--compass-radius);
  cursor: pointer;
  font-size: 12px;
  line-height: 1.4;
  white-space: nowrap;
  transition: background 120ms ease, border-color 120ms ease, color 120ms ease;
}
:where(.dsh-compass-root, .dsh-compass-portal) .btn:hover { background: var(--compass-secondary); }
:where(.dsh-compass-root, .dsh-compass-portal) .btn:disabled { opacity: 0.55; cursor: default; }
:where(.dsh-compass-root, .dsh-compass-portal) .btn.primary {
  background: var(--compass-accent);
  border-color: var(--compass-accent);
  color: #fff;
  box-shadow: var(--compass-shadow-sm);
}
:where(.dsh-compass-root, .dsh-compass-portal) .btn.primary:hover { background: var(--compass-accent-strong); border-color: var(--compass-accent-strong); }
:where(.dsh-compass-root, .dsh-compass-portal) .btn.danger {
  border-color: color-mix(in srgb, var(--compass-warn) 45%, transparent);
  color: var(--compass-warn);
}
:where(.dsh-compass-root, .dsh-compass-portal) .btn.danger:hover {
  background: color-mix(in srgb, var(--compass-warn) 8%, transparent);
}

:where(.dsh-compass-root, .dsh-compass-portal) .icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  flex: none;
  border: none;
  background: transparent;
  color: var(--compass-muted);
  cursor: pointer;
  border-radius: 7px;
  transition: background 120ms ease, color 120ms ease;
}
:where(.dsh-compass-root, .dsh-compass-portal) .icon-btn:hover { background: var(--compass-hover); color: var(--compass-fg); }
:where(.dsh-compass-root, .dsh-compass-portal) .icon-btn.on { background: color-mix(in srgb, var(--compass-accent) 12%, transparent); color: var(--compass-accent); }

:where(.dsh-compass-root, .dsh-compass-portal) .link-btn {
  border: none;
  background: transparent;
  cursor: pointer;
  padding: 0;
  font-size: 11px;
  color: var(--compass-accent);
  text-decoration: none;
  white-space: nowrap;
}
:where(.dsh-compass-root, .dsh-compass-portal) .link-btn:hover { text-decoration: underline; }
:where(.dsh-compass-root, .dsh-compass-portal) .link-btn.dirty { color: var(--compass-warn); }

/* ---------- 顶栏：分段视图 + 工具行 ---------- */
.dsh-compass-root .topbar {
  flex: none;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 8px 10px;
  border-bottom: 1px solid var(--compass-border);
}
.dsh-compass-root .view-tabs {
  display: flex;
  gap: 2px;
  background: var(--compass-secondary);
  border-radius: var(--compass-radius);
  padding: 2px;
}
.dsh-compass-root .view-tab {
  flex: 1 1 0;
  min-width: 0;
  border: none;
  background: transparent;
  color: var(--compass-muted);
  padding: 4px 6px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 12px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: background 120ms ease, color 120ms ease;
}
.dsh-compass-root .view-tab:hover { color: var(--compass-fg); }
.dsh-compass-root .view-tab.on {
  color: var(--compass-fg);
  background: var(--compass-card);
  box-shadow: var(--compass-shadow-sm);
  font-weight: 500;
}
.dsh-compass-root .topbar-tools { display: flex; align-items: center; gap: 4px; }
.dsh-compass-root .search-box {
  position: relative;
  display: flex;
  align-items: center;
  flex: 1 1 auto;
  min-width: 0;
}
.dsh-compass-root .search-icon {
  position: absolute;
  left: 8px;
  color: var(--compass-muted);
  pointer-events: none;
  display: flex;
}
.dsh-compass-root .search-input {
  width: 100%;
  min-width: 0;
  border: 1px solid transparent;
  background: var(--compass-secondary);
  color: var(--compass-fg);
  border-radius: var(--compass-radius);
  padding: 5px 8px 5px 28px;
  font-size: 12px;
  transition: border-color 120ms ease, background 120ms ease;
}
.dsh-compass-root .search-input::placeholder { color: var(--compass-muted); }
.dsh-compass-root .search-input:focus { outline: none; border-color: var(--compass-accent); background: var(--compass-card); }
.dsh-compass-root .search-count {
  position: absolute;
  right: 8px;
  font-size: 11px;
  color: var(--compass-muted);
  background: var(--compass-secondary);
  border-radius: 999px;
  padding: 0 6px;
  pointer-events: none;
}

/* ---------- 钉顶区（待裁决） ---------- */
.dsh-compass-root .pinned {
  flex: none;
  border-bottom: 1px solid var(--compass-border);
  padding: 8px 10px 6px;
  background: color-mix(in srgb, var(--compass-warn) 3%, transparent);
}
.dsh-compass-root .pinned-title {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
  font-weight: 600;
  color: var(--compass-warn);
  margin-bottom: 4px;
}
.dsh-compass-root .pinned-list { max-height: 216px; overflow: auto; scrollbar-width: thin; }
.dsh-compass-root .pinned-row {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  text-align: left;
  border: none;
  background: transparent;
  padding: 5px 6px;
  border-radius: var(--compass-radius-sm);
  cursor: pointer;
  color: var(--compass-fg);
}
.dsh-compass-root .pinned-row:hover { background: color-mix(in srgb, var(--compass-warn) 7%, transparent); }
.dsh-compass-root .pinned-path { color: var(--compass-muted); font-size: 11px; max-width: 40%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: none; }
.dsh-compass-root .pinned-sep { color: var(--compass-muted); flex: none; }
.dsh-compass-root .pinned-text { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

/* ---------- 任务树 ---------- */
.dsh-compass-root .tree {
  flex: 1 1 auto;
  min-height: 0;
  overflow: auto;
  padding: 6px 6px 10px;
  scrollbar-width: thin;
}
.dsh-compass-root .tree-row {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 3px 4px;
  min-height: 30px;
  border-radius: var(--compass-radius-sm);
}
.dsh-compass-root .tree-row:hover { background: var(--compass-hover); }
.dsh-compass-root .row-toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: none;
  background: transparent;
  color: var(--compass-muted);
  width: 18px;
  height: 20px;
  flex: none;
  cursor: pointer;
  padding: 0;
  border-radius: 4px;
}
.dsh-compass-root .row-toggle:hover { color: var(--compass-fg); background: var(--compass-active); }
.dsh-compass-root .row-toggle .icon { transition: transform 140ms ease; }
.dsh-compass-root .row-toggle.open .icon { transform: rotate(90deg); }
.dsh-compass-root .row-toggle.leaf { cursor: default; }
.dsh-compass-root .row-toggle.leaf:hover { background: transparent; }
.dsh-compass-root .row-leaf-dot { width: 4px; height: 4px; border-radius: 50%; background: var(--compass-border-strong); }
.dsh-compass-root .row-main {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 7px;
  cursor: pointer;
  overflow: hidden;
}
.dsh-compass-root .row-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex: none;
  background: var(--compass-muted);
}
.dsh-compass-root .row-dot.exec-doing { background: var(--compass-accent); }
.dsh-compass-root .row-dot.exec-done { background: var(--compass-ok); }
.dsh-compass-root .row-dot.exec-blocked { background: var(--compass-amber); }
.dsh-compass-root .row-dot.exec-idle { background: transparent; border: 1.5px solid var(--compass-border-strong); width: 5px; height: 5px; }
.dsh-compass-root .row-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12.5px;
}
.dsh-compass-root .kind-requirement > .row-main .row-text { font-weight: 600; font-size: 12.5px; }
.dsh-compass-root .row-text.struck { text-decoration: line-through; color: var(--compass-muted); }
.dsh-compass-root .row-counts { color: var(--compass-muted); font-size: 11px; flex: none; }
/* v1.39 / B-65：搜索态行尾显示节点 ID（不挤压非搜索态布局） */
.dsh-compass-root .row-id {
  font-family: var(--compass-mono);
  font-size: 10.5px;
  color: var(--compass-muted);
  flex: none;
  white-space: nowrap;
  opacity: 0.9;
}
.dsh-compass-root .row-dead { color: var(--compass-muted); font-size: 11px; font-style: italic; flex: none; max-width: 40%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dsh-compass-root .row-badges { display: flex; gap: 4px; align-items: center; flex: none; }
.dsh-compass-root .row-detail-btn {
  border: none;
  background: transparent;
  color: var(--compass-muted);
  font-size: 11px;
  cursor: pointer;
  padding: 1px 6px;
  border-radius: 5px;
  opacity: 0;
  transition: opacity 120ms ease;
}
.dsh-compass-root .tree-row:hover .row-detail-btn { opacity: 1; }
.dsh-compass-root .row-detail-btn:hover { background: var(--compass-active); color: var(--compass-fg); }

/* 已阻塞（B-45）：琥珀色左缘 + 文本着色 */
.dsh-compass-root .tree-row.exec-blocked { box-shadow: inset 2px 0 0 var(--compass-amber); }
.dsh-compass-root .tree-row.exec-blocked > .row-main .row-text { color: var(--compass-amber); }

/* 跨会话撞车警示（B-48）：极小幽灵标 */
.dsh-compass-root .ghost-mark { font-size: 11px; line-height: 1; opacity: 0.8; cursor: help; padding: 0 2px; }

/* ---------- 徽标（柔和底色） ---------- */
:where(.dsh-compass-root, .dsh-compass-portal) .badge {
  display: inline-flex;
  align-items: center;
  font-size: 11px;
  padding: 1px 8px;
  border-radius: 999px;
  border: 1px solid transparent;
  line-height: 16px;
  white-space: nowrap;
  flex: none;
}
:where(.dsh-compass-root, .dsh-compass-portal) .badge.tone-gray { color: var(--compass-muted); background: var(--compass-secondary); }
:where(.dsh-compass-root, .dsh-compass-portal) .badge.tone-blue { color: var(--compass-accent); background: color-mix(in srgb, var(--compass-accent) 12%, transparent); }
:where(.dsh-compass-root, .dsh-compass-portal) .badge.tone-green { color: var(--compass-ok); background: color-mix(in srgb, var(--compass-ok) 12%, transparent); }
:where(.dsh-compass-root, .dsh-compass-portal) .badge.tone-red { color: var(--compass-warn); background: color-mix(in srgb, var(--compass-warn) 10%, transparent); }
:where(.dsh-compass-root, .dsh-compass-portal) .badge.tone-orange { color: var(--compass-orange); background: color-mix(in srgb, var(--compass-orange) 12%, transparent); }
:where(.dsh-compass-root, .dsh-compass-portal) .badge.tone-yellow { color: var(--compass-amber); background: color-mix(in srgb, var(--compass-amber) 12%, transparent); }
:where(.dsh-compass-root, .dsh-compass-portal) .badge.tone-muted { color: var(--compass-muted); background: var(--compass-secondary); text-decoration: line-through; }

/* ---------- 空态 / 错误态 ---------- */
.dsh-compass-root .empty-state {
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 32px 20px;
  color: var(--compass-muted);
  text-align: center;
  gap: 4px;
}
.dsh-compass-root .empty-icon { color: var(--compass-border-strong); margin-bottom: 8px; }
.dsh-compass-root .empty-title { font-size: 14px; font-weight: 600; color: var(--compass-fg); margin-bottom: 4px; }
.dsh-compass-root .empty-message { margin-bottom: 4px; overflow-wrap: anywhere; max-width: 100%; }
.dsh-compass-root .empty-hint { font-size: 12px; margin-bottom: 12px; overflow-wrap: anywhere; }
.dsh-compass-root .empty-actions { display: flex; gap: 8px; flex-wrap: wrap; justify-content: center; }

/* ---------- 状态条 ---------- */
.dsh-compass-root .statusbar {
  flex: none;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px 10px;
  padding: 5px 10px;
  border-top: 1px solid var(--compass-border);
  font-size: 11px;
  color: var(--compass-muted);
}
.dsh-compass-root .status-item { display: inline-flex; align-items: center; gap: 4px; white-space: nowrap; }
.dsh-compass-root .status-item.workspace { min-width: 0; max-width: 38%; overflow: hidden; text-overflow: ellipsis; display: inline-block; white-space: nowrap; }
.dsh-compass-root .status-item .poll-dot { width: 5px; height: 5px; border-radius: 50%; background: var(--compass-ok); flex: none; }
.dsh-compass-root .status-item .poll-dot.off { background: var(--compass-border-strong); }
.dsh-compass-root .statusbar .link-btn { color: var(--compass-accent); }
.dsh-compass-root .statusbar .board-behind { color: var(--compass-warn); }
.dsh-compass-root .status-item.blocked-count { color: var(--compass-amber); font-weight: 600; }
.dsh-compass-root .statusbar .status-refresh { margin-left: auto; }

/* ==========================================================================
   弹窗体系（portal → body，B-51）
   ========================================================================== */
.dsh-compass-portal .modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 1000;
  background: rgba(15, 23, 42, 0.45);
  backdrop-filter: blur(3px);
  display: flex;
  padding: 24px;
  animation: compass-fade 150ms ease-out;
}
.dsh-compass-portal .modal-overlay.center { align-items: center; justify-content: center; }
.dsh-compass-portal .modal-overlay.drawer { align-items: stretch; justify-content: flex-end; padding: 0; }

.dsh-compass-portal .modal-card {
  display: flex;
  flex-direction: column;
  width: min(880px, 100%);
  max-width: 100%;
  max-height: min(84vh, 940px);
  min-height: 0;
  background: var(--compass-card);
  color: var(--compass-fg);
  border: 1px solid var(--compass-border);
  border-radius: var(--compass-radius-lg);
  box-shadow: var(--compass-shadow-lg);
  overflow: hidden;
  outline: none;
  animation: compass-pop 180ms ease-out;
}
.dsh-compass-portal .modal-card.settings-card { width: min(680px, 100%); }
.dsh-compass-portal .modal-card.drawer-card {
  width: min(480px, 100vw);
  max-height: none;
  height: 100%;
  border-radius: 0;
  border-top: none;
  border-bottom: none;
  border-right: none;
  animation: compass-slide 200ms ease-out;
}

.dsh-compass-portal .modal-head {
  flex: none;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 16px 20px 12px;
  border-bottom: 1px solid var(--compass-border);
}
.dsh-compass-portal .modal-head-text { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 6px; }
.dsh-compass-portal .modal-title {
  font-size: 15px;
  font-weight: 600;
  line-height: 1.4;
  overflow-wrap: anywhere;
  display: flex;
  align-items: baseline;
  gap: 8px;
  flex-wrap: wrap;
}
.dsh-compass-portal .modal-subtitle { font-size: 12px; color: var(--compass-muted); overflow-wrap: anywhere; }
.dsh-compass-portal .modal-close { margin: -4px -6px 0 0; }
.dsh-compass-portal .modal-body {
  flex: 1 1 auto;
  min-height: 0;
  overflow: auto;
  padding: 14px 20px;
  scrollbar-width: thin;
}
.dsh-compass-portal .modal-foot {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  flex-wrap: wrap;
  padding: 12px 20px;
  border-top: 1px solid var(--compass-border);
}
.dsh-compass-portal .modal-foot .foot-hint { margin-right: auto; font-size: 11px; color: var(--compass-muted); overflow-wrap: anywhere; }

@keyframes compass-fade { from { opacity: 0; } to { opacity: 1; } }
@keyframes compass-pop {
  from { opacity: 0; transform: translateY(10px) scale(0.98); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}
@keyframes compass-slide {
  from { opacity: 0.4; transform: translateX(32px); }
  to { opacity: 1; transform: translateX(0); }
}
@media (prefers-reduced-motion: reduce) {
  .dsh-compass-portal .modal-overlay,
  .dsh-compass-portal .modal-card { animation: none !important; }
  :where(.dsh-compass-root, .dsh-compass-portal) * { transition: none !important; }
}

/* ---------- 详情弹窗 ---------- */
.dsh-compass-portal .node-id {
  font-family: var(--compass-mono);
  font-size: 11px;
  font-weight: 400;
  color: var(--compass-muted);
  background: var(--compass-secondary);
  border-radius: 5px;
  padding: 1px 6px;
  white-space: nowrap;
}
/* v1.39 / B-65：详情头部「复制 ID」按钮（沿用 link-btn 视觉，留一点间距） */
.dsh-compass-portal .node-id-copy { margin-left: 6px; flex: none; font-size: 11px; }
.dsh-compass-portal .detail-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 12px;
  align-items: center;
  font-size: 12px;
  color: var(--compass-muted);
}
.dsh-compass-portal .detail-meta .meta-item { display: inline-flex; align-items: center; gap: 4px; }
.dsh-compass-portal .detail-meta .meta-item.path { overflow-wrap: anywhere; }
.dsh-compass-portal .meta-item.dead-reason { color: var(--compass-warn); }
.dsh-compass-portal .detail-collision {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  font-size: 12px;
  color: var(--compass-amber);
  background: color-mix(in srgb, var(--compass-amber) 9%, transparent);
  border-radius: var(--compass-radius);
  padding: 8px 12px;
  margin-bottom: 12px;
  overflow-wrap: anywhere;
}
.dsh-compass-portal .detail-section { margin-bottom: 16px; }
.dsh-compass-portal .col-title {
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.03em;
  color: var(--compass-muted);
  margin-bottom: 8px;
}

/* 追溯链 */
.dsh-compass-portal .pointer-list { display: flex; flex-direction: column; }
.dsh-compass-portal .pointer-row {
  display: flex;
  gap: 4px 10px;
  align-items: baseline;
  flex-wrap: wrap;
  font-size: 12px;
  padding: 7px 0;
  border-bottom: 1px solid var(--compass-border);
}
.dsh-compass-portal .pointer-row:last-child { border-bottom: none; }
.dsh-compass-portal .pointer-row.degraded { color: var(--compass-muted); }
.dsh-compass-portal .pointer-at { color: var(--compass-muted); font-family: var(--compass-mono); font-size: 11px; flex: none; }
.dsh-compass-portal .pointer-turn { color: var(--compass-muted); font-size: 11px; flex: none; }
.dsh-compass-portal .pointer-note { flex: 1 1 160px; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dsh-compass-portal .pointer-session {
  color: var(--compass-muted);
  font-family: var(--compass-mono);
  font-size: 11px;
  max-width: 32%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex: none;
}
.dsh-compass-portal .pointer-actions { display: inline-flex; gap: 8px; align-items: baseline; flex: none; }
.dsh-compass-portal .pointer-degraded { color: var(--compass-muted); font-size: 11px; }
.dsh-compass-portal .pointer-jump-status { flex: 1 1 100%; font-size: 11px; color: var(--compass-accent); }
.dsh-compass-portal .pointer-empty { font-size: 12px; color: var(--compass-muted); }
.dsh-compass-portal .pointer-error { margin-top: 6px; font-size: 12px; color: var(--compass-warn); overflow-wrap: anywhere; }
/* B-67（v1.40）：跳转成功后弹窗收起，用顶部短提示交代结果 */
.dsh-compass-portal .jump-notice {
  /* B-82：固定浮层，不占文档流——插入提示条时面板列表不位移（真机反馈「点完面板会抖一下」） */
  position: fixed;
  right: 12px;
  bottom: 16px;
  z-index: 60;
  max-width: 360px;
  padding: 6px 10px;
  border-radius: 8px;
  background: var(--compass-accent-soft, rgba(59, 130, 246, 0.12));
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.12);
  font-size: 12px;
  line-height: 1.5;
  pointer-events: none;
  overflow-wrap: anywhere;
}


/* 文件锚点 */
.dsh-compass-portal .file-chips { display: flex; gap: 6px; flex-wrap: wrap; }
.dsh-compass-portal .file-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-family: var(--compass-mono);
  font-size: 11px;
  color: var(--compass-accent);
  background: color-mix(in srgb, var(--compass-accent) 8%, transparent);
  border: 1px solid color-mix(in srgb, var(--compass-accent) 22%, transparent);
  border-radius: 6px;
  padding: 2px 8px;
  cursor: pointer;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  transition: background 120ms ease;
}
.dsh-compass-portal .file-chip:hover { background: color-mix(in srgb, var(--compass-accent) 16%, transparent); }
.dsh-compass-portal .file-chip.missing {
  color: var(--compass-muted);
  background: transparent;
  border-color: var(--compass-border-strong);
  border-style: dashed;
  text-decoration: line-through;
}
.dsh-compass-portal .file-chip.missing:hover { background: var(--compass-hover); color: var(--compass-fg); }
.dsh-compass-portal .file-chip.unknown {
  color: var(--compass-amber);
  background: transparent;
  border-color: color-mix(in srgb, var(--compass-amber) 40%, transparent);
  border-style: dashed;
}
.dsh-compass-portal .file-hint { margin-top: 6px; font-size: 12px; color: var(--compass-muted); overflow-wrap: anywhere; }
.dsh-compass-portal .file-hint.warn { color: var(--compass-warn); }

/* 双栏正文 */
.dsh-compass-portal .detail-body {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 16px;
  min-height: 200px;
}
.dsh-compass-portal .detail-col { min-width: 0; display: flex; flex-direction: column; }
.dsh-compass-portal .detail-text {
  flex: 1 1 auto;
  font-family: var(--compass-mono);
  font-size: 12px;
  line-height: 1.65;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  margin: 0;
  color: var(--compass-fg);
  background: var(--compass-secondary);
  border-radius: var(--compass-radius);
  padding: 12px;
  min-height: 160px;
}
.dsh-compass-portal .note-editor { display: flex; flex-direction: column; gap: 6px; flex: 1 1 auto; min-height: 0; }
.dsh-compass-portal .note-input {
  flex: 1 1 auto;
  min-height: 160px;
  resize: vertical;
  font-size: 12px;
  line-height: 1.6;
  padding: 12px;
  border: 1px solid transparent;
  border-radius: var(--compass-radius);
  background: var(--compass-secondary);
  color: var(--compass-fg);
  transition: border-color 120ms ease, background 120ms ease;
}
.dsh-compass-portal .note-input:focus { outline: none; border-color: var(--compass-accent); background: var(--compass-card); }
.dsh-compass-portal .note-status { font-size: 11px; color: var(--compass-muted); }
.dsh-compass-portal .note-status.status-error { color: var(--compass-warn); }
.dsh-compass-portal .note-status.status-saving { color: var(--compass-accent); }
.dsh-compass-portal .note-status.status-saved { color: var(--compass-ok); }

/* ---------- 设置弹窗 ---------- */
.dsh-compass-portal .settings-section { margin-bottom: 20px; }
.dsh-compass-portal .settings-section:last-child { margin-bottom: 4px; }
.dsh-compass-portal .settings-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 12px;
  font-weight: 600;
  margin: 0 0 8px;
  color: var(--compass-fg);
}
.dsh-compass-portal .settings-row { padding: 3px 0; color: var(--compass-muted); font-size: 12px; overflow-wrap: anywhere; }
.dsh-compass-portal .settings-row.checkbox { display: flex; gap: 8px; align-items: center; color: var(--compass-fg); cursor: pointer; }
.dsh-compass-portal .settings-row.checkbox input { accent-color: var(--compass-accent); width: 14px; height: 14px; margin: 0; }
.dsh-compass-portal .settings-row.diagnostics { font-family: var(--compass-mono); font-size: 11px; white-space: pre-wrap; overflow-wrap: anywhere; background: var(--compass-secondary); border-radius: var(--compass-radius); padding: 10px 12px; }
.dsh-compass-portal .settings-row.hint { color: var(--compass-muted); }
.dsh-compass-portal .ws-error { color: var(--compass-warn); font-size: 12px; }
.dsh-compass-portal .ws-tools { display: flex; gap: 8px; flex-wrap: wrap; }
.dsh-compass-portal .ws-import {
  border: 1px solid var(--compass-border);
  border-radius: var(--compass-radius);
  padding: 10px 12px;
  margin: 10px 0 0;
  background: var(--compass-secondary);
}
.dsh-compass-portal .ws-import-file { font-size: 12px; color: var(--compass-fg); overflow-wrap: anywhere; }
.dsh-compass-portal .ws-import-summary {
  font-family: var(--compass-mono);
  font-size: 11px;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  margin: 6px 0;
  color: var(--compass-muted);
}
.dsh-compass-portal .ws-row { padding: 10px 0; border-bottom: 1px solid var(--compass-border); }
.dsh-compass-portal .ws-row:last-child { border-bottom: none; }
.dsh-compass-portal .ws-row.orphan .ws-name { color: var(--compass-muted); }
.dsh-compass-portal .ws-main { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.dsh-compass-portal .ws-name { font-size: 12px; color: var(--compass-fg); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 46%; }
.dsh-compass-portal .ws-meta { font-size: 11px; color: var(--compass-muted); }
.dsh-compass-portal .ws-orphan {
  font-size: 11px;
  color: var(--compass-amber);
  background: color-mix(in srgb, var(--compass-amber) 10%, transparent);
  border-radius: 999px;
  padding: 0 8px;
  white-space: nowrap;
}
.dsh-compass-portal .ws-path { font-size: 11px; color: var(--compass-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; margin-top: 2px; }
.dsh-compass-portal .ws-confirm { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; margin-top: 8px; }
.dsh-compass-portal .ws-warn { color: var(--compass-warn); font-size: 12px; overflow-wrap: anywhere; }
.dsh-compass-portal .ws-delete { margin-top: 4px; display: inline-block; }
.dsh-compass-portal .settings-section.danger {
  border: 1px solid color-mix(in srgb, var(--compass-warn) 30%, transparent);
  background: color-mix(in srgb, var(--compass-warn) 4%, transparent);
  border-radius: var(--compass-radius);
  padding: 12px;
}
.dsh-compass-portal .settings-section.danger .settings-heading { color: var(--compass-warn); }

/* ==========================================================================
   响应式
   ========================================================================== */

/* 弹窗按视口宽度：窄屏单栏、减小边距 */
@media (max-width: 720px) {
  .dsh-compass-portal .modal-overlay { padding: 12px; }
  .dsh-compass-portal .detail-body { grid-template-columns: minmax(0, 1fr); }
  .dsh-compass-portal .modal-head { padding: 14px 16px 10px; }
  .dsh-compass-portal .modal-body { padding: 12px 16px; }
  .dsh-compass-portal .modal-foot { padding: 10px 16px; }
  .dsh-compass-portal .pointer-session { max-width: 46%; }
}

/* 面板按自身宽度（container query） */
@container compass (max-width: 420px) {
  .dsh-compass-root .status-item.poll { display: none; }
  .dsh-compass-root .row-counts { display: none; }
  .dsh-compass-root .status-item.workspace { max-width: 30%; }
}
@container compass (max-width: 340px) {
  .dsh-compass-root .status-item.updated { display: none; }
  .dsh-compass-root .pinned-path { display: none; }
  .dsh-compass-root .pinned-sep { display: none; }
  .dsh-compass-root .row-dead { display: none; }
}

/* ---------- 回收站（v1.33 / 抽屉改版 2026-11-13） ---------- */
.dsh-compass-root .trash-entry { position: relative; }
.dsh-compass-root .trash-entry.has-items { color: var(--compass-warn); }
.dsh-compass-root .trash-count {
  position: absolute;
  top: -2px;
  right: -2px;
  min-width: 14px;
  height: 14px;
  padding: 0 3px;
  border-radius: 7px;
  background: var(--compass-warn);
  color: #fff;
  font-size: 9px;
  line-height: 14px;
  text-align: center;
  font-weight: 600;
}

.dsh-compass-root .row-discard-btn {
  display: inline-flex;
  align-items: center;
  border: none;
  background: transparent;
  color: var(--compass-muted);
  cursor: pointer;
  padding: 1px 4px;
  border-radius: 5px;
  opacity: 0;
  transition: opacity 120ms ease;
}
.dsh-compass-root .tree-row:hover .row-discard-btn { opacity: 1; }
.dsh-compass-root .row-discard-btn:focus-visible { opacity: 1; outline: 2px solid var(--compass-accent); outline-offset: 1px; }
.dsh-compass-root .row-discard-btn:hover { background: var(--compass-active); color: var(--compass-warn); }

/* 右侧抽屉：整体下移出窗口控制条（右上角最小化/最大化/关闭是 DSH 的，不能和关闭动作混在一起） */
.dsh-compass-portal .modal-overlay.drawer { padding: 40px 0 0 0; }
.dsh-compass-portal .modal-card.drawer-card.trash-card {
  width: min(440px, 100vw);
  height: 100%;
  max-height: none;
  border-radius: var(--compass-radius-lg) 0 0 0;
  border-right: none;
  border-bottom: none;
  animation: compass-slide 200ms ease-out;
}

.dsh-compass-portal .trash-head {
  flex: none;
  padding: 18px 18px 12px;
  border-bottom: 1px solid var(--compass-border);
}
.dsh-compass-portal .trash-head-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 15px;
  font-weight: 600;
  color: var(--compass-fg);
}
.dsh-compass-portal .trash-chip {
  font-size: 11px;
  line-height: 1;
  padding: 3px 7px;
  border-radius: 9px;
  background: var(--compass-secondary);
  color: var(--compass-muted);
  font-weight: 500;
}
.dsh-compass-portal .trash-sub {
  margin-top: 6px;
  font-size: 12px;
  line-height: 1.5;
  color: var(--compass-muted);
}

.dsh-compass-portal .trash-body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 10px;
  min-height: 0;
  overflow: auto;
  padding: 12px 14px;
}
.dsh-compass-portal .trash-notice {
  flex: none;
  font-size: 12px;
  color: var(--compass-fg);
  background: var(--compass-secondary);
  border-radius: var(--compass-radius-sm);
  padding: 7px 10px;
  word-break: break-all;
}
.dsh-compass-portal .trash-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  margin: auto;
  padding: 28px 12px;
  color: var(--compass-muted);
  text-align: center;
}
.dsh-compass-portal .trash-empty-title { font-size: 13px; color: var(--compass-fg); }
.dsh-compass-portal .trash-empty .hint { font-size: 12px; line-height: 1.6; max-width: 280px; }
.dsh-compass-portal .trash-list { display: flex; flex-direction: column; gap: 8px; }

.dsh-compass-portal .trash-row {
  display: flex;
  gap: 10px;
  padding: 10px 12px;
  border: 1px solid var(--compass-border);
  border-radius: 10px;
  background: var(--compass-card);
  transition: border-color 120ms ease, background 120ms ease;
}
.dsh-compass-portal .trash-row:hover { border-color: var(--compass-border-strong); }
.dsh-compass-portal .trash-row.confirming {
  border-color: color-mix(in srgb, var(--compass-warn) 55%, transparent);
  background: color-mix(in srgb, var(--compass-warn) 6%, var(--compass-card));
}
.dsh-compass-portal .trash-row-icon {
  flex: none;
  width: 26px;
  height: 26px;
  margin-top: 1px;
  border-radius: 8px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--compass-secondary);
  color: var(--compass-muted);
}
.dsh-compass-portal .trash-row-main { flex: 1; min-width: 0; }
.dsh-compass-portal .trash-row-title {
  font-size: 13px;
  line-height: 1.45;
  color: var(--compass-fg);
  word-break: break-word;
}
.dsh-compass-portal .trash-row-meta {
  margin-top: 3px;
  font-size: 11px;
  line-height: 1.5;
  color: var(--compass-muted);
  word-break: break-word;
}
.dsh-compass-portal .trash-row-actions {
  display: flex;
  gap: 6px;
  justify-content: flex-end;
  margin-top: 8px;
}
.dsh-compass-portal .trash-row-actions .btn { padding: 3px 10px; font-size: 12px; border-radius: 6px; }

.dsh-compass-portal .trash-foot {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 14px;
  border-top: 1px solid var(--compass-border);
}
.dsh-compass-portal .trash-foot-hint { font-size: 11px; color: var(--compass-muted); }
.dsh-compass-portal .trash-foot .btn { padding: 5px 16px; }

@container compass (max-width: 340px) {
  .dsh-compass-portal .trash-row-actions { flex-wrap: wrap; justify-content: flex-start; }
}

/* v1.58 / B-86f：追溯链事件分型（变更 / 问答）——筛选、问答行、追问输入、详情过时提示 */
.dsh-compass-portal .col-title { display: flex; align-items: center; gap: 8px; }
.dsh-compass-portal .pointer-filter { display: inline-flex; gap: 2px; margin-left: auto; }
.dsh-compass-portal .pointer-filter-tab {
  padding: 1px 8px;
  font-size: 11px;
  line-height: 18px;
  border-radius: 999px;
  border: 1px solid var(--compass-border);
  background: transparent;
  color: var(--compass-muted);
  cursor: pointer;
}
.dsh-compass-portal .pointer-filter-tab:hover { color: var(--compass-fg); background: var(--compass-hover); }
.dsh-compass-portal .pointer-filter-tab.on {
  color: var(--compass-accent);
  border-color: var(--compass-accent);
  background: color-mix(in srgb, var(--compass-accent) 12%, transparent);
}
.dsh-compass-portal .detail-stale {
  margin: 4px 0 8px;
  padding: 4px 8px;
  font-size: 11px;
  color: var(--compass-muted);
  background: var(--compass-secondary);
  border-radius: var(--compass-radius);
  overflow-wrap: anywhere;
}
.dsh-compass-portal .pointer-row.comment { align-items: flex-start; }
.dsh-compass-portal .pointer-row.comment.reply { padding-left: 18px; }
.dsh-compass-portal .comment-author {
  flex: none;
  font-size: 11px;
  padding: 0 6px;
  border-radius: 999px;
  background: var(--compass-secondary);
  color: var(--compass-muted);
}
.dsh-compass-portal .pointer-row.comment .pointer-note { white-space: pre-wrap; }
.dsh-compass-portal .comment-compose { margin-top: 8px; display: flex; flex-direction: column; gap: 6px; }
.dsh-compass-portal .comment-input {
  width: 100%;
  resize: vertical;
  font: inherit;
  font-size: 12px;
  padding: 6px 8px;
  border-radius: var(--compass-radius);
  border: 1px solid var(--compass-border);
  background: var(--compass-card);
  color: var(--compass-fg);
}
.dsh-compass-portal .comment-input:focus { outline: none; border-color: var(--compass-accent); }
.dsh-compass-portal .comment-actions { display: flex; align-items: center; gap: 8px; justify-content: flex-end; }
.dsh-compass-portal .comment-error { margin-right: auto; font-size: 11px; color: var(--compass-warn); overflow-wrap: anywhere; }

.dsh-compass-portal .pointer-session-divider {
  margin: 6px 0 2px;
  font-size: 11px;
  color: var(--compass-muted);
  text-align: center;
}

/* v1.58 / B-86：按「变更」折叠——组头（怎么变的）+ 组内问答 */
.dsh-compass-portal .change-group { border-radius: var(--compass-radius); }
.dsh-compass-portal .change-group + .change-group { margin-top: 2px; }
.dsh-compass-portal .change-head {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 3px 2px;
  font-size: 11px;
  color: var(--compass-muted);
}
.dsh-compass-portal .change-toggle {
  flex: none;
  width: 18px;
  height: 18px;
  line-height: 16px;
  padding: 0;
  border: none;
  border-radius: 4px;
  background: transparent;
  color: var(--compass-muted);
  cursor: pointer;
}
.dsh-compass-portal .change-toggle:hover { background: var(--compass-hover); color: var(--compass-fg); }
.dsh-compass-portal .change-title { color: var(--compass-fg); font-size: 11.5px; }
.dsh-compass-portal .comment-badge {
  flex: none;
  margin-left: auto;
  padding: 0 6px;
  border-radius: 999px;
  background: var(--compass-secondary);
  color: var(--compass-muted);
  font-size: 11px;
}
.dsh-compass-portal .comment-badge.pending {
  color: var(--compass-warn);
  background: color-mix(in srgb, var(--compass-warn) 12%, transparent);
}
.dsh-compass-portal .change-body {
  margin: 2px 0 6px 18px;
  padding-left: 8px;
  border-left: 2px solid var(--compass-border);
}
.dsh-compass-portal .change-group.leading .change-head { color: var(--compass-muted); font-style: italic; }

/* v1.58 / B-86：组头与数据行合并成一行 */
.dsh-compass-portal .pointer-row.group-head { gap: 6px; }
.dsh-compass-portal .pointer-row .change-toggle {
  flex: none;
  width: 16px;
  height: 16px;
  padding: 0;
  line-height: 14px;
  border: none;
  border-radius: 3px;
  background: transparent;
  color: var(--compass-muted);
  cursor: pointer;
  font-size: 10px;
}
.dsh-compass-portal .pointer-row .change-toggle:hover { background: var(--compass-hover); color: var(--compass-fg); }
.dsh-compass-portal .change-transition {
  flex: none;
  padding: 0 6px;
  border-radius: 4px;
  border: 1px solid var(--compass-border);
  color: var(--compass-muted);
  font-size: 11px;
  font-family: var(--compass-mono);
  white-space: nowrap;
}
.dsh-compass-portal .pointer-row .comment-badge { margin-left: 0; flex: none; }

/* ---------- 项目中心：与任务树共用桌面侧栏（v1.66） ---------- */
.dsh-compass-root .compass-main-tabs { padding-bottom: 0; border-bottom: 0; }
.dsh-compass-root .project-navigation .view-tab { display: inline-flex; align-items: center; justify-content: center; gap: 5px; }
.dsh-compass-root .project-navigation .nav-count {
  min-width: 16px; padding: 0 4px; border-radius: 999px; background: var(--compass-secondary);
  color: var(--compass-muted); font-size: 10px; line-height: 16px; font-variant-numeric: tabular-nums;
}
.dsh-compass-root .project-navigation .view-tab.on .nav-count { background: var(--compass-active); color: var(--compass-fg); }
:where(.dsh-compass-root, .dsh-compass-portal) .pc-tree { padding: 12px 14px 20px; overflow-wrap: anywhere; }
:where(.dsh-compass-root, .dsh-compass-portal) .pc-content { min-width: 0; margin: 0; padding: 0; border: 0; line-height: 1.65; }
:where(.dsh-compass-root, .dsh-compass-portal) .pc-section + .pc-section { margin-top: 18px; padding-top: 16px; border-top: 1px solid var(--compass-border); }
:where(.dsh-compass-root, .dsh-compass-portal) .pc-section h3 { margin: 0 0 8px; font-size: 13px; font-weight: 600; }
.dsh-compass-root .pc-section-tabs { margin-bottom: 10px; }
:where(.dsh-compass-root, .dsh-compass-portal) .pc-section .pc-subheading { margin-top: 18px; }
:where(.dsh-compass-root, .dsh-compass-portal) .pc-context { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--compass-muted); font-size: 12px; }
.dsh-compass-root .decision-filter {
  width: 76px; min-width: 0; padding: 4px 3px; border: 1px solid transparent; border-radius: var(--compass-radius-sm);
  color: var(--compass-muted); background: var(--compass-secondary); font-size: 11px;
}
:where(.dsh-compass-root, .dsh-compass-portal) .pc-line { display: grid; grid-template-columns: 64px minmax(0, 1fr); gap: 8px; margin: 7px 0; white-space: pre-wrap; }
:where(.dsh-compass-root, .dsh-compass-portal) .pc-line > span,
:where(.dsh-compass-root, .dsh-compass-portal) .pc-hint { font-size: 12px; color: var(--compass-muted); }
:where(.dsh-compass-root, .dsh-compass-portal) .pc-line > div { min-width: 0; }
:where(.dsh-compass-root, .dsh-compass-portal) .pc-item { padding: 12px 0; border-top: 1px solid var(--compass-border); }
:where(.dsh-compass-root, .dsh-compass-portal) .pc-item.pc-selected { box-shadow: inset 2px 0 0 var(--compass-accent); padding-left: 8px; }
:where(.dsh-compass-root, .dsh-compass-portal) .pc-item-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; margin-bottom: 4px; }
:where(.dsh-compass-root, .dsh-compass-portal) .pc-item-head strong { min-width: 0; font-size: 13px; font-weight: 600; }
:where(.dsh-compass-root, .dsh-compass-portal) .pc-goal-title { margin: 2px 0 10px; font-size: 14px; font-weight: 600; line-height: 1.55; }
:where(.dsh-compass-root, .dsh-compass-portal) .pc-confirm { margin-top: 12px; }
:where(.dsh-compass-root, .dsh-compass-portal) .pc-confirm .pc-actions { align-items: center; gap: 10px; }
:where(.dsh-compass-root, .dsh-compass-portal) .pc-confirm .link-btn { font-size: 12px; }
:where(.dsh-compass-root, .dsh-compass-portal) .pc-options { margin: 8px 0; padding-left: 24px; white-space: pre-wrap; }
:where(.dsh-compass-root, .dsh-compass-portal) .pc-options li { padding: 3px 0; }
:where(.dsh-compass-root, .dsh-compass-portal) .pc-editor { margin-top: 10px; padding: 10px; background: var(--compass-secondary); border-radius: var(--compass-radius); }
:where(.dsh-compass-root, .dsh-compass-portal) .pc-editor > label { display: block; margin-top: 8px; font-size: 12px; color: var(--compass-muted); }
:where(.dsh-compass-root, .dsh-compass-portal) .pc-editor > label:first-child { margin-top: 0; }
:where(.dsh-compass-root, .dsh-compass-portal) .pc-editor :is(input, select, textarea) {
  display: block; box-sizing: border-box; width: 100%; min-width: 0; margin-top: 4px; padding: 6px 8px;
  color: var(--compass-fg); background: var(--compass-card); font: inherit; resize: vertical;
  border: 1px solid var(--compass-border-strong); border-radius: var(--compass-radius-sm);
}
:where(.dsh-compass-root, .dsh-compass-portal) .pc-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
:where(.dsh-compass-root, .dsh-compass-portal) .pc-editor > .btn { margin-top: 10px; }
:where(.dsh-compass-root, .dsh-compass-portal) .pc-history { margin-top: 12px; }
:where(.dsh-compass-root, .dsh-compass-portal) :is(.pc-content, .pc-trace) summary { cursor: pointer; padding: 6px 0; color: var(--compass-accent-strong); }
:where(.dsh-compass-root, .dsh-compass-portal) :is(.pc-content, .pc-trace) .link-btn { text-align: left; white-space: normal; overflow-wrap: anywhere; }
:where(.dsh-compass-root, .dsh-compass-portal) .pc-record { margin: 8px 0; }
:where(.dsh-compass-root, .dsh-compass-portal) .pc-message { margin-bottom: 6px; padding: 7px 9px; overflow-wrap: anywhere; background: var(--compass-secondary); border-radius: var(--compass-radius-sm); }
:where(.dsh-compass-root, .dsh-compass-portal) .pc-warning { color: var(--compass-amber); font-weight: 500; }
:where(.dsh-compass-root, .dsh-compass-portal) .pc-content:disabled { opacity: .75; }
.dsh-compass-portal .pc-trace { overflow-wrap: anywhere; max-height: 35vh; overflow: auto; flex: none; }
.dsh-compass-portal .pc-trace summary { cursor: pointer; padding: 6px 0; color: var(--compass-accent-strong); }
.dsh-compass-portal .pc-trace .link-btn { text-align: left; white-space: normal; overflow-wrap: anywhere; }
.dsh-compass-root .pc-list-row .row-main { cursor: default; }
.dsh-compass-root .pc-list-row .pc-row-detail { opacity: 1; color: var(--compass-accent); flex: none; }
.dsh-compass-portal .pc-detail { padding: 0; border-top: 0; }
.dsh-compass-portal .pc-detail summary { cursor: pointer; padding: 6px 0; color: var(--compass-accent-strong); }
.dsh-compass-portal .pc-detail .link-btn { white-space: normal; overflow-wrap: anywhere; }
@container compass (max-width: 300px) {
  :where(.dsh-compass-root, .dsh-compass-portal) .pc-tree { padding-inline: 9px; }
  :where(.dsh-compass-root, .dsh-compass-portal) .pc-line { grid-template-columns: 56px minmax(0, 1fr); gap: 6px; }
  :where(.dsh-compass-root, .dsh-compass-portal) .pc-item-head { flex-wrap: wrap; }
}
`,Jn=[`slots`,`sidebarRightTabs`,`sessions`,`workspaces`,`uiWorkspace`,`sidebarRight`];function Yn(){return Gn(document,qn)}function Xn(e,t){if(!t)return null;try{let n=e.workspaces?.list?.getSnapshot?.()??e.workspaces?.getSnapshot?.()??null,r=(Array.isArray(n?.items)?n.items:[]).find(e=>Array.isArray(e?.sessionIds)&&e.sessionIds.includes(t));return r?.path||r?.cwd||null}catch{return null}}function Zn(e){try{let t=e.sessions?.list?.getSnapshot?.()??null,n=e.workspaces?.list?.getSnapshot?.()??null,r=t&&Array.isArray(t.ids)?t:null;if(!r){let e=[];for(let t of Array.isArray(n?.items)?n.items:[])for(let n of Array.isArray(t?.sessionIds)?t.sessionIds:[])e.push(n);e.length>0&&(r={ids:e,phase:`ready`})}let i=n??(r?{state:`ready`}:null);return{canOpen:typeof e.uiWorkspace?.openSession==`function`,sessions:r,workspaces:i}}catch{return{canOpen:!1,sessions:null,workspaces:null}}}function Qn(e){e.effect(()=>Kn(document,qn),`dsh-taskbearing: styles`);async function t(t,n){let r=e.sessions,i=``;try{let e=typeof r?.scope==`function`?r.scope(t):void 0;if(e){let t=e.conversation;if(t&&typeof t.send==`function`)return await t.send(String(n)),{ok:!0,channel:`conversation.send`}}}catch(e){i=e instanceof Error?e.message:String(e)}try{let a=typeof e.get==`function`?e.get(`conversation`):void 0,o=(typeof r?.binding==`function`?r.binding(t):void 0)?.session;if(a&&typeof a.sendSession==`function`&&o)return(await a.sendSession(o,String(n),[],`queue`))?.kind===`success`?{ok:!0,channel:`conversation.sendSession`}:{ok:!1,reason:`会话拒绝接收这条消息（宿主返回 error）`};i||=`宿主未提供会话发送服务（缺少 conversation 服务）`}catch(e){i=e instanceof Error?e.message:String(e)}return{ok:!1,reason:i||`自动发送不可用`}}e.effect(()=>e.sidebarRightTabs.register({id:`dsh-taskbearing`,kind:`compass`,title:()=>`任务板`,guide:[{id:`compass-board`,order:10,title:()=>`任务板`,description:()=>`需求与任务进度板`}]}),`dsh-taskbearing: tab type`),e.effect(()=>e.slots.register({name:`sidebar.right.pane.tab`,key:`dsh-taskbearing`},n=>{let r=n?.sessionId??null;return zn({...n,sessionId:r,projectRoot:Xn(e,r),ensureStyles:Yn,sendPrompt:e=>t(r,e),getSessionLinkState:t=>dt(t,Zn(e)),openSession:t=>{try{return typeof e.uiWorkspace?.openSession==`function`&&(e.uiWorkspace.openSession(t),!0)}catch{return!1}},jumpToTurn:async({sessionId:t,turn:n,at:i,cwd:a}={})=>{let o=t=>{try{return typeof e.uiWorkspace?.openSession==`function`&&(e.uiWorkspace.openSession(t),!0)}catch{return!1}},s=await hn({sessionId:t,turn:n,at:i,request:a&&t?e=>m.sessionTurn(a,e):null});if(s.reason===`log-unavailable`||s.reason===`turn-missing`||s.reason===`no-turn`){let e=s.meta?.target_session??t,n=!0;return e!==r&&(n=o(e)!==!1),{ok:!1,reason:s.reason,opened:n,pages:0,plan:s}}return{...await mn({sessionId:s.meta?.target_session??t,turn:s.targetTurn,currentSessionId:r,openSession:o}),plan:s}},checkSessions:async(e,t)=>{if(!e||!Array.isArray(t)||t.length===0)return null;try{let n=await m.sessionLinks(e,t),r={};for(let e of n?.sessions??[])r[e.session]=e.exists===!0;return r}catch{return null}},openResource:(t,n)=>{try{return typeof e.sidebarRight?.openResource==`function`&&(e.sidebarRight.openResource(t,n),!0)}catch{return!1}}})}),`dsh-taskbearing: tab body`)}exports.apply=Qn,exports.inject=Jn;
		return module.exports;
	}
});
