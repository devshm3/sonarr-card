function e(e,t,i,s){var r,o=arguments.length,n=o<3?t:null===s?s=Object.getOwnPropertyDescriptor(t,i):s;if("object"==typeof Reflect&&"function"==typeof Reflect.decorate)n=Reflect.decorate(e,t,i,s);else for(var a=e.length-1;a>=0;a--)(r=e[a])&&(n=(o<3?r(n):o>3?r(t,i,n):r(t,i))||n);return o>3&&n&&Object.defineProperty(t,i,n),n}"function"==typeof SuppressedError&&SuppressedError;
/**
 * @license
 * Copyright 2019 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const t=globalThis,i=t.ShadowRoot&&(void 0===t.ShadyCSS||t.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,s=Symbol(),r=new WeakMap;let o=class{constructor(e,t,i){if(this._$cssResult$=!0,i!==s)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=e,this.t=t}get styleSheet(){let e=this.o;const t=this.t;if(i&&void 0===e){const i=void 0!==t&&1===t.length;i&&(e=r.get(t)),void 0===e&&((this.o=e=new CSSStyleSheet).replaceSync(this.cssText),i&&r.set(t,e))}return e}toString(){return this.cssText}};const n=(e,...t)=>{const i=1===e.length?e[0]:t.reduce((t,i,s)=>t+(e=>{if(!0===e._$cssResult$)return e.cssText;if("number"==typeof e)return e;throw Error("Value passed to 'css' function must be a 'css' function result: "+e+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(i)+e[s+1],e[0]);return new o(i,e,s)},a=i?e=>e:e=>e instanceof CSSStyleSheet?(e=>{let t="";for(const i of e.cssRules)t+=i.cssText;return(e=>new o("string"==typeof e?e:e+"",void 0,s))(t)})(e):e,{is:l,defineProperty:d,getOwnPropertyDescriptor:c,getOwnPropertyNames:h,getOwnPropertySymbols:p,getPrototypeOf:u}=Object,_=globalThis,g=_.trustedTypes,v=g?g.emptyScript:"",f=_.reactiveElementPolyfillSupport,b=(e,t)=>e,m={toAttribute(e,t){switch(t){case Boolean:e=e?v:null;break;case Object:case Array:e=null==e?e:JSON.stringify(e)}return e},fromAttribute(e,t){let i=e;switch(t){case Boolean:i=null!==e;break;case Number:i=null===e?null:Number(e);break;case Object:case Array:try{i=JSON.parse(e)}catch(e){i=null}}return i}},y=(e,t)=>!l(e,t),$={attribute:!0,type:String,converter:m,reflect:!1,useDefault:!1,hasChanged:y};
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */Symbol.metadata??=Symbol("metadata"),_.litPropertyMetadata??=new WeakMap;let S=class extends HTMLElement{static addInitializer(e){this._$Ei(),(this.l??=[]).push(e)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(e,t=$){if(t.state&&(t.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(e)&&((t=Object.create(t)).wrapped=!0),this.elementProperties.set(e,t),!t.noAccessor){const i=Symbol(),s=this.getPropertyDescriptor(e,i,t);void 0!==s&&d(this.prototype,e,s)}}static getPropertyDescriptor(e,t,i){const{get:s,set:r}=c(this.prototype,e)??{get(){return this[t]},set(e){this[t]=e}};return{get:s,set(t){const o=s?.call(this);r?.call(this,t),this.requestUpdate(e,o,i)},configurable:!0,enumerable:!0}}static getPropertyOptions(e){return this.elementProperties.get(e)??$}static _$Ei(){if(this.hasOwnProperty(b("elementProperties")))return;const e=u(this);e.finalize(),void 0!==e.l&&(this.l=[...e.l]),this.elementProperties=new Map(e.elementProperties)}static finalize(){if(this.hasOwnProperty(b("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(b("properties"))){const e=this.properties,t=[...h(e),...p(e)];for(const i of t)this.createProperty(i,e[i])}const e=this[Symbol.metadata];if(null!==e){const t=litPropertyMetadata.get(e);if(void 0!==t)for(const[e,i]of t)this.elementProperties.set(e,i)}this._$Eh=new Map;for(const[e,t]of this.elementProperties){const i=this._$Eu(e,t);void 0!==i&&this._$Eh.set(i,e)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(e){const t=[];if(Array.isArray(e)){const i=new Set(e.flat(1/0).reverse());for(const e of i)t.unshift(a(e))}else void 0!==e&&t.push(a(e));return t}static _$Eu(e,t){const i=t.attribute;return!1===i?void 0:"string"==typeof i?i:"string"==typeof e?e.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(e=>this.enableUpdating=e),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(e=>e(this))}addController(e){(this._$EO??=new Set).add(e),void 0!==this.renderRoot&&this.isConnected&&e.hostConnected?.()}removeController(e){this._$EO?.delete(e)}_$E_(){const e=new Map,t=this.constructor.elementProperties;for(const i of t.keys())this.hasOwnProperty(i)&&(e.set(i,this[i]),delete this[i]);e.size>0&&(this._$Ep=e)}createRenderRoot(){const e=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return((e,s)=>{if(i)e.adoptedStyleSheets=s.map(e=>e instanceof CSSStyleSheet?e:e.styleSheet);else for(const i of s){const s=document.createElement("style"),r=t.litNonce;void 0!==r&&s.setAttribute("nonce",r),s.textContent=i.cssText,e.appendChild(s)}})(e,this.constructor.elementStyles),e}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(e=>e.hostConnected?.())}enableUpdating(e){}disconnectedCallback(){this._$EO?.forEach(e=>e.hostDisconnected?.())}attributeChangedCallback(e,t,i){this._$AK(e,i)}_$ET(e,t){const i=this.constructor.elementProperties.get(e),s=this.constructor._$Eu(e,i);if(void 0!==s&&!0===i.reflect){const r=(void 0!==i.converter?.toAttribute?i.converter:m).toAttribute(t,i.type);this._$Em=e,null==r?this.removeAttribute(s):this.setAttribute(s,r),this._$Em=null}}_$AK(e,t){const i=this.constructor,s=i._$Eh.get(e);if(void 0!==s&&this._$Em!==s){const e=i.getPropertyOptions(s),r="function"==typeof e.converter?{fromAttribute:e.converter}:void 0!==e.converter?.fromAttribute?e.converter:m;this._$Em=s;const o=r.fromAttribute(t,e.type);this[s]=o??this._$Ej?.get(s)??o,this._$Em=null}}requestUpdate(e,t,i,s=!1,r){if(void 0!==e){const o=this.constructor;if(!1===s&&(r=this[e]),i??=o.getPropertyOptions(e),!((i.hasChanged??y)(r,t)||i.useDefault&&i.reflect&&r===this._$Ej?.get(e)&&!this.hasAttribute(o._$Eu(e,i))))return;this.C(e,t,i)}!1===this.isUpdatePending&&(this._$ES=this._$EP())}C(e,t,{useDefault:i,reflect:s,wrapped:r},o){i&&!(this._$Ej??=new Map).has(e)&&(this._$Ej.set(e,o??t??this[e]),!0!==r||void 0!==o)||(this._$AL.has(e)||(this.hasUpdated||i||(t=void 0),this._$AL.set(e,t)),!0===s&&this._$Em!==e&&(this._$Eq??=new Set).add(e))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(e){Promise.reject(e)}const e=this.scheduleUpdate();return null!=e&&await e,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(const[e,t]of this._$Ep)this[e]=t;this._$Ep=void 0}const e=this.constructor.elementProperties;if(e.size>0)for(const[t,i]of e){const{wrapped:e}=i,s=this[t];!0!==e||this._$AL.has(t)||void 0===s||this.C(t,void 0,i,s)}}let e=!1;const t=this._$AL;try{e=this.shouldUpdate(t),e?(this.willUpdate(t),this._$EO?.forEach(e=>e.hostUpdate?.()),this.update(t)):this._$EM()}catch(t){throw e=!1,this._$EM(),t}e&&this._$AE(t)}willUpdate(e){}_$AE(e){this._$EO?.forEach(e=>e.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(e)),this.updated(e)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(e){return!0}update(e){this._$Eq&&=this._$Eq.forEach(e=>this._$ET(e,this[e])),this._$EM()}updated(e){}firstUpdated(e){}};S.elementStyles=[],S.shadowRootOptions={mode:"open"},S[b("elementProperties")]=new Map,S[b("finalized")]=new Map,f?.({ReactiveElement:S}),(_.reactiveElementVersions??=[]).push("2.1.2");
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const x=globalThis,w=e=>e,A=x.trustedTypes,E=A?A.createPolicy("lit-html",{createHTML:e=>e}):void 0,k="$lit$",C=`lit$${Math.random().toFixed(9).slice(2)}$`,P="?"+C,M=`<${P}>`,T=document,D=()=>T.createComment(""),U=e=>null===e||"object"!=typeof e&&"function"!=typeof e,O=Array.isArray,z="[ \t\n\f\r]",N=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,F=/-->/g,R=/>/g,I=RegExp(`>|${z}(?:([^\\s"'>=/]+)(${z}*=${z}*(?:[^ \t\n\f\r"'\`<>=]|("|')|))|$)`,"g"),q=/'/g,H=/"/g,B=/^(?:script|style|textarea|title)$/i,L=(e=>(t,...i)=>({_$litType$:e,strings:t,values:i}))(1),j=Symbol.for("lit-noChange"),V=Symbol.for("lit-nothing"),G=new WeakMap,Q=T.createTreeWalker(T,129);function W(e,t){if(!O(e)||!e.hasOwnProperty("raw"))throw Error("invalid template strings array");return void 0!==E?E.createHTML(t):t}const Y=(e,t)=>{const i=e.length-1,s=[];let r,o=2===t?"<svg>":3===t?"<math>":"",n=N;for(let t=0;t<i;t++){const i=e[t];let a,l,d=-1,c=0;for(;c<i.length&&(n.lastIndex=c,l=n.exec(i),null!==l);)c=n.lastIndex,n===N?"!--"===l[1]?n=F:void 0!==l[1]?n=R:void 0!==l[2]?(B.test(l[2])&&(r=RegExp("</"+l[2],"g")),n=I):void 0!==l[3]&&(n=I):n===I?">"===l[0]?(n=r??N,d=-1):void 0===l[1]?d=-2:(d=n.lastIndex-l[2].length,a=l[1],n=void 0===l[3]?I:'"'===l[3]?H:q):n===H||n===q?n=I:n===F||n===R?n=N:(n=I,r=void 0);const h=n===I&&e[t+1].startsWith("/>")?" ":"";o+=n===N?i+M:d>=0?(s.push(a),i.slice(0,d)+k+i.slice(d)+C+h):i+C+(-2===d?t:h)}return[W(e,o+(e[i]||"<?>")+(2===t?"</svg>":3===t?"</math>":"")),s]};class J{constructor({strings:e,_$litType$:t},i){let s;this.parts=[];let r=0,o=0;const n=e.length-1,a=this.parts,[l,d]=Y(e,t);if(this.el=J.createElement(l,i),Q.currentNode=this.el.content,2===t||3===t){const e=this.el.content.firstChild;e.replaceWith(...e.childNodes)}for(;null!==(s=Q.nextNode())&&a.length<n;){if(1===s.nodeType){if(s.hasAttributes())for(const e of s.getAttributeNames())if(e.endsWith(k)){const t=d[o++],i=s.getAttribute(e).split(C),n=/([.?@])?(.*)/.exec(t);a.push({type:1,index:r,name:n[2],strings:i,ctor:"."===n[1]?te:"?"===n[1]?ie:"@"===n[1]?se:ee}),s.removeAttribute(e)}else e.startsWith(C)&&(a.push({type:6,index:r}),s.removeAttribute(e));if(B.test(s.tagName)){const e=s.textContent.split(C),t=e.length-1;if(t>0){s.textContent=A?A.emptyScript:"";for(let i=0;i<t;i++)s.append(e[i],D()),Q.nextNode(),a.push({type:2,index:++r});s.append(e[t],D())}}}else if(8===s.nodeType)if(s.data===P)a.push({type:2,index:r});else{let e=-1;for(;-1!==(e=s.data.indexOf(C,e+1));)a.push({type:7,index:r}),e+=C.length-1}r++}}static createElement(e,t){const i=T.createElement("template");return i.innerHTML=e,i}}function K(e,t,i=e,s){if(t===j)return t;let r=void 0!==s?i._$Co?.[s]:i._$Cl;const o=U(t)?void 0:t._$litDirective$;return r?.constructor!==o&&(r?._$AO?.(!1),void 0===o?r=void 0:(r=new o(e),r._$AT(e,i,s)),void 0!==s?(i._$Co??=[])[s]=r:i._$Cl=r),void 0!==r&&(t=K(e,r._$AS(e,t.values),r,s)),t}class Z{constructor(e,t){this._$AV=[],this._$AN=void 0,this._$AD=e,this._$AM=t}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(e){const{el:{content:t},parts:i}=this._$AD,s=(e?.creationScope??T).importNode(t,!0);Q.currentNode=s;let r=Q.nextNode(),o=0,n=0,a=i[0];for(;void 0!==a;){if(o===a.index){let t;2===a.type?t=new X(r,r.nextSibling,this,e):1===a.type?t=new a.ctor(r,a.name,a.strings,this,e):6===a.type&&(t=new re(r,this,e)),this._$AV.push(t),a=i[++n]}o!==a?.index&&(r=Q.nextNode(),o++)}return Q.currentNode=T,s}p(e){let t=0;for(const i of this._$AV)void 0!==i&&(void 0!==i.strings?(i._$AI(e,i,t),t+=i.strings.length-2):i._$AI(e[t])),t++}}class X{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(e,t,i,s){this.type=2,this._$AH=V,this._$AN=void 0,this._$AA=e,this._$AB=t,this._$AM=i,this.options=s,this._$Cv=s?.isConnected??!0}get parentNode(){let e=this._$AA.parentNode;const t=this._$AM;return void 0!==t&&11===e?.nodeType&&(e=t.parentNode),e}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(e,t=this){e=K(this,e,t),U(e)?e===V||null==e||""===e?(this._$AH!==V&&this._$AR(),this._$AH=V):e!==this._$AH&&e!==j&&this._(e):void 0!==e._$litType$?this.$(e):void 0!==e.nodeType?this.T(e):(e=>O(e)||"function"==typeof e?.[Symbol.iterator])(e)?this.k(e):this._(e)}O(e){return this._$AA.parentNode.insertBefore(e,this._$AB)}T(e){this._$AH!==e&&(this._$AR(),this._$AH=this.O(e))}_(e){this._$AH!==V&&U(this._$AH)?this._$AA.nextSibling.data=e:this.T(T.createTextNode(e)),this._$AH=e}$(e){const{values:t,_$litType$:i}=e,s="number"==typeof i?this._$AC(e):(void 0===i.el&&(i.el=J.createElement(W(i.h,i.h[0]),this.options)),i);if(this._$AH?._$AD===s)this._$AH.p(t);else{const e=new Z(s,this),i=e.u(this.options);e.p(t),this.T(i),this._$AH=e}}_$AC(e){let t=G.get(e.strings);return void 0===t&&G.set(e.strings,t=new J(e)),t}k(e){O(this._$AH)||(this._$AH=[],this._$AR());const t=this._$AH;let i,s=0;for(const r of e)s===t.length?t.push(i=new X(this.O(D()),this.O(D()),this,this.options)):i=t[s],i._$AI(r),s++;s<t.length&&(this._$AR(i&&i._$AB.nextSibling,s),t.length=s)}_$AR(e=this._$AA.nextSibling,t){for(this._$AP?.(!1,!0,t);e!==this._$AB;){const t=w(e).nextSibling;w(e).remove(),e=t}}setConnected(e){void 0===this._$AM&&(this._$Cv=e,this._$AP?.(e))}}class ee{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(e,t,i,s,r){this.type=1,this._$AH=V,this._$AN=void 0,this.element=e,this.name=t,this._$AM=s,this.options=r,i.length>2||""!==i[0]||""!==i[1]?(this._$AH=Array(i.length-1).fill(new String),this.strings=i):this._$AH=V}_$AI(e,t=this,i,s){const r=this.strings;let o=!1;if(void 0===r)e=K(this,e,t,0),o=!U(e)||e!==this._$AH&&e!==j,o&&(this._$AH=e);else{const s=e;let n,a;for(e=r[0],n=0;n<r.length-1;n++)a=K(this,s[i+n],t,n),a===j&&(a=this._$AH[n]),o||=!U(a)||a!==this._$AH[n],a===V?e=V:e!==V&&(e+=(a??"")+r[n+1]),this._$AH[n]=a}o&&!s&&this.j(e)}j(e){e===V?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,e??"")}}class te extends ee{constructor(){super(...arguments),this.type=3}j(e){this.element[this.name]=e===V?void 0:e}}class ie extends ee{constructor(){super(...arguments),this.type=4}j(e){this.element.toggleAttribute(this.name,!!e&&e!==V)}}class se extends ee{constructor(e,t,i,s,r){super(e,t,i,s,r),this.type=5}_$AI(e,t=this){if((e=K(this,e,t,0)??V)===j)return;const i=this._$AH,s=e===V&&i!==V||e.capture!==i.capture||e.once!==i.once||e.passive!==i.passive,r=e!==V&&(i===V||s);s&&this.element.removeEventListener(this.name,this,i),r&&this.element.addEventListener(this.name,this,e),this._$AH=e}handleEvent(e){"function"==typeof this._$AH?this._$AH.call(this.options?.host??this.element,e):this._$AH.handleEvent(e)}}class re{constructor(e,t,i){this.element=e,this.type=6,this._$AN=void 0,this._$AM=t,this.options=i}get _$AU(){return this._$AM._$AU}_$AI(e){K(this,e)}}const oe=x.litHtmlPolyfillSupport;oe?.(J,X),(x.litHtmlVersions??=[]).push("3.3.3");const ne=globalThis;
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */class ae extends S{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){const e=super.createRenderRoot();return this.renderOptions.renderBefore??=e.firstChild,e}update(e){const t=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(e),this._$Do=((e,t,i)=>{const s=i?.renderBefore??t;let r=s._$litPart$;if(void 0===r){const e=i?.renderBefore??null;s._$litPart$=r=new X(t.insertBefore(D(),e),e,void 0,i??{})}return r._$AI(e),r})(t,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return j}}ae._$litElement$=!0,ae.finalized=!0,ne.litElementHydrateSupport?.({LitElement:ae});const le=ne.litElementPolyfillSupport;le?.({LitElement:ae}),(ne.litElementVersions??=[]).push("4.2.2");
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const de=e=>(t,i)=>{void 0!==i?i.addInitializer(()=>{customElements.define(e,t)}):customElements.define(e,t)},ce={attribute:!0,type:String,converter:m,reflect:!1,hasChanged:y},he=(e=ce,t,i)=>{const{kind:s,metadata:r}=i;let o=globalThis.litPropertyMetadata.get(r);if(void 0===o&&globalThis.litPropertyMetadata.set(r,o=new Map),"setter"===s&&((e=Object.create(e)).wrapped=!0),o.set(i.name,e),"accessor"===s){const{name:s}=i;return{set(i){const r=t.get.call(this);t.set.call(this,i),this.requestUpdate(s,r,e,!0,i)},init(t){return void 0!==t&&this.C(s,void 0,e,t),t}}}if("setter"===s){const{name:s}=i;return function(i){const r=this[s];t.call(this,i),this.requestUpdate(s,r,e,!0,i)}}throw Error("Unsupported decorator location: "+s)};
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */function pe(e){return(t,i)=>"object"==typeof i?he(e,t,i):((e,t,i)=>{const s=t.hasOwnProperty(i);return t.constructor.createProperty(i,e),s?Object.getOwnPropertyDescriptor(t,i):void 0})(e,t,i)}
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */function ue(e){return pe({...e,state:!0,attribute:!1})}
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */async function _e(e,t,i={}){const s={type:"sonarr_hacs/get_series",entry_id:t};i.filter&&"all"!==i.filter&&(s.filter=i.filter),i.sort&&(s.sort=i.sort),i.search&&(s.search=i.search);return(await e.connection.sendMessagePromise(s)).series}async function ge(e,t){return e.connection.sendMessagePromise({type:"sonarr_hacs/get_config",entry_id:t})}let ve=class extends ae{setConfig(e){this._config={...e},this.requestUpdate()}render(){var e,t,i,s,r;if(!this._config)return L``;const o=this._config;return L`
      <div class="form">
        <div class="field">
          <label>Entry ID (auto-filled; Settings → Devices & Services → Sonarr Card → ⋮ → Integration ID)</label>
          <input .value=${null!==(e=o.entry_id)&&void 0!==e?e:""} @change=${this._str("entry_id")} />
        </div>
        <div class="field">
          <label>Card Title (default: "Sonarr")</label>
          <input .value=${null!==(t=o.card_title)&&void 0!==t?t:""} @change=${this._str("card_title")} />
        </div>
        <div class="field">
          <label>Columns (2–8, default: 4)</label>
          <input type="number" min="2" max="8" .value=${String(null!==(i=o.columns)&&void 0!==i?i:4)}
            @change=${e=>this._fire({columns:Number(e.target.value)})} />
        </div>
        <div class="field">
          <label>Page Size (default: 25)</label>
          <input type="number" min="10" max="200" .value=${String(null!==(s=o.page_size)&&void 0!==s?s:25)}
            @change=${e=>this._fire({page_size:Number(e.target.value)})} />
        </div>
        <div class="field">
          <label>Default Sort</label>
          <select @change=${this._str("default_sort")}>
            ${["added","title","year","status"].map(e=>{var t;return L`
              <option value=${e} ?selected=${(null!==(t=o.default_sort)&&void 0!==t?t:"added")===e}>${e}</option>`})}
          </select>
        </div>
        <div class="field">
          <label>Default Filter</label>
          <select @change=${this._str("default_filter")}>
            ${["all","available","missing","downloading","unmonitored"].map(e=>{var t;return L`
              <option value=${e} ?selected=${(null!==(t=o.default_filter)&&void 0!==t?t:"all")===e}>${e}</option>`})}
          </select>
        </div>
        <div class="field">
          <label>Poster Border Radius px (default: 8)</label>
          <input type="number" min="0" max="24" .value=${String(null!==(r=o.poster_radius)&&void 0!==r?r:8)}
            @change=${e=>this._fire({poster_radius:Number(e.target.value)})} />
        </div>
        ${this._checkbox("Show Status Badges","show_status_badges")}
        ${this._checkbox("Show Filter Counts","show_filter_counts")}
        ${this._checkbox("Show Quality Profile","show_quality")}
        ${this._checkbox("Show Size & Episode Counts","show_file_info")}
        ${this._checkbox("Show Refresh Button","show_refresh_button")}
      </div>
    `}_checkbox(e,t){return L`
      <div class="field-row">
        <input type="checkbox" ?checked=${!1!==this._config[t]}
          @change=${e=>this._fire({[t]:e.target.checked})} />
        <label>${e}</label>
      </div>
    `}_str(e){return t=>this._fire({[e]:t.target.value})}_fire(e){this._config={...this._config,...e},this.dispatchEvent(new CustomEvent("config-changed",{detail:{config:this._config},bubbles:!0,composed:!0})),this.requestUpdate()}};ve.styles=n`
    .form { display: flex; flex-direction: column; gap: 12px; padding: 16px; }
    .field { display: flex; flex-direction: column; gap: 4px; }
    .field-row { display: flex; align-items: center; gap: 8px; }
    label { color: var(--secondary-text-color); font-size: 0.85rem; }
    input:not([type=checkbox]), select {
      background: var(--card-background-color, #1c1c1e);
      border: 1px solid var(--divider-color, rgba(255,255,255,0.12));
      border-radius: 6px; color: var(--primary-text-color);
      padding: 6px 10px; width: 100%; box-sizing: border-box;
    }
  `,e([pe({attribute:!1})],ve.prototype,"hass",void 0),ve=e([de("sonarr-hacs-card-editor")],ve);const fe=[{key:"all",label:"All"},{key:"available",label:"Available"},{key:"missing",label:"Missing"},{key:"downloading",label:"Downloading"},{key:"unmonitored",label:"Unmonitored"}];let be=class extends ae{constructor(){super(...arguments),this.activeFilter="all"}render(){return L`${fe.map(e=>{var t;return L`
      <button
        class=${e.key===this.activeFilter?"active":""}
        @click=${()=>this._select(e.key)}
      >${e.label}${this.counts?L`<span class="count">${null!==(t=this.counts[e.key])&&void 0!==t?t:0}</span>`:""}</button>
    `})}`}_select(e){this.dispatchEvent(new CustomEvent("filter-change",{detail:e,bubbles:!0,composed:!0}))}};be.styles=n`
    :host { display: flex; flex-wrap: wrap; gap: 6px; padding: 10px 16px; }
    button {
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.09);
      border-radius: 20px;
      color: var(--secondary-text-color);
      cursor: pointer;
      font-size: 0.82rem;
      letter-spacing: 0.02em;
      padding: 4px 14px;
      transition: background 0.15s, color 0.15s, border-color 0.15s;
    }
    button:hover { background: rgba(255, 255, 255, 0.1); color: var(--primary-text-color); }
    button.active {
      background: var(--primary-color);
      border-color: var(--primary-color);
      color: var(--text-primary-color, #fff);
      font-weight: 600;
    }
    .count { opacity: 0.7; margin-left: 5px; font-size: 0.78rem; }
  `,e([pe()],be.prototype,"activeFilter",void 0),e([pe({attribute:!1})],be.prototype,"counts",void 0),be=e([de("sonarr-filter-chips")],be);let me=class extends ae{constructor(){super(...arguments),this.selected=!1,this.showBadge=!0,this.radius=8}get _poster(){var e,t,i,s;return null!==(s=null===(i=null===(t=null===(e=this.series)||void 0===e?void 0:e.images)||void 0===t?void 0:t.find(e=>"poster"===e.coverType))||void 0===i?void 0:i.remoteUrl)&&void 0!==s?s:""}render(){const e=function(e){var t;return e.inQueue?"downloading":e.monitored?0===(null!==(t=e.missingCount)&&void 0!==t?t:0)?"available":"missing":"unmonitored"}(this.series);return L`
      <div
        class="wrap ${this.selected?"selected":""}"
        style="--r:${this.radius}px"
        @click=${()=>this.dispatchEvent(new CustomEvent("poster-click",{detail:this.series,bubbles:!0,composed:!0}))}
      >
        <img
          src=${this._poster}
          alt=${this.series.title}
          loading="lazy"
          @error=${e=>e.target.style.visibility="hidden"}
        />
        ${this.showBadge&&!1!==this.series.inLibrary?L`
          <span class="badge ${e}">${e}</span>
        `:""}
      </div>
    `}};me.styles=n`
    :host { display: block; cursor: pointer; }
    .wrap {
      aspect-ratio: 2 / 3;
      border: 2px solid transparent;
      border-radius: var(--r, 8px);
      box-shadow: 0 2px 12px rgba(0, 0, 0, 0.25);
      overflow: hidden;
      position: relative;
      transition: border-color 0.15s, transform 0.15s, box-shadow 0.15s;
    }
    .wrap:hover { box-shadow: 0 6px 20px rgba(0, 0, 0, 0.35); transform: scale(1.025); }
    .wrap.selected {
      border-color: var(--primary-color);
      box-shadow: 0 0 0 2px var(--primary-color), 0 6px 20px rgba(0, 0, 0, 0.35);
    }
    img {
      background: rgba(255, 255, 255, 0.04);
      display: block; height: 100%; object-fit: cover; width: 100%;
    }
    .badge {
      border-radius: 10px;
      bottom: 6px;
      box-shadow: 0 1px 4px rgba(0,0,0,0.4);
      font-size: 0.62rem;
      font-weight: 700;
      left: 6px;
      letter-spacing: 0.05em;
      padding: 2px 7px;
      position: absolute;
      text-transform: uppercase;
    }
    .badge.available   { background: #43a047; color: #fff; }
    .badge.missing     { background: #757575; color: #fff; }
    .badge.downloading { background: #f57c00; color: #fff; }
    .badge.unmonitored { background: #555; color: #cfcfcf; }
  `,e([pe({attribute:!1})],me.prototype,"series",void 0),e([pe({type:Boolean})],me.prototype,"selected",void 0),e([pe({type:Boolean})],me.prototype,"showBadge",void 0),e([pe({type:Number})],me.prototype,"radius",void 0),me=e([de("sonarr-series-poster")],me);const ye=[{value:"all",label:"All Episodes"},{value:"future",label:"Future Episodes"},{value:"missing",label:"Missing Episodes"},{value:"existing",label:"Existing Episodes"},{value:"firstSeason",label:"First Season"},{value:"latestSeason",label:"Latest Season"},{value:"none",label:"None"}];let $e=class extends ae{constructor(){super(...arguments),this.open=!1,this.qualityProfiles=[],this.rootFolders=[],this.showQuality=!0,this.showFileInfo=!0,this._monitor="all",this._monitored=!0,this._adding=!1,this._confirmDelete=!1}get _poster(){var e,t,i,s;return null!==(s=null===(i=null===(t=null===(e=this.series)||void 0===e?void 0:e.images)||void 0===t?void 0:t.find(e=>"poster"===e.coverType))||void 0===i?void 0:i.remoteUrl)&&void 0!==s?s:""}get _rating(){var e;const t=null===(e=this.series)||void 0===e?void 0:e.ratings;return t&&t.value?`★ ${t.value.toFixed(1)}`:""}get _showAddForm(){var e;return!1===(null===(e=this.series)||void 0===e?void 0:e.inLibrary)}_seasonCounts(e){const t=e.statistics;return t?`${t.episodeFileCount}/${t.episodeCount}`:""}_sizeLabel(){var e;const t=null===(e=this.series)||void 0===e?void 0:e.statistics;if(!t)return"";const i=t.sizeOnDisk/1e9;return`${t.episodeFileCount}/${t.episodeCount} eps · ${i.toFixed(1)} GB`}willUpdate(e){e.has("series")&&(this._confirmDelete=!1,this._addError=void 0,this._adding=!1,this._profileId=void 0,this._folder=void 0,this._monitor="all",this._monitored=!0)}render(){var e,t,i,s;if(!this.series)return L``;const r=this.series;return L`
      <div class="panel">
        <div class="poster"><img src=${this._poster} alt=${r.title} /></div>
        <div>
          <h2>${r.title}${r.year?L` <span style="font-weight:400;opacity:.7">(${r.year})</span>`:""}</h2>
          <div class="meta">
            ${[null!==(e=r.network)&&void 0!==e?e:"",null!==(t=r.status)&&void 0!==t?t:"",this.showQuality&&null!==(s=null===(i=this.qualityProfiles.find(e=>e.id===r.qualityProfileId))||void 0===i?void 0:i.name)&&void 0!==s?s:"",this.showFileInfo?this._sizeLabel():"",this._rating].filter(Boolean).join(" · ")}
          </div>
          ${r.overview?L`<div class="overview">${r.overview}</div>`:""}
        </div>

        ${this._showAddForm?this._renderAddForm(r):this._renderManage(r)}
      </div>
    `}_renderManage(e){var t;return L`
      <div class="seasons">
        ${(null!==(t=e.seasons)&&void 0!==t?t:[]).map(e=>L`
          <div class="season-row">
            <button
              class="toggle ${e.monitored?"on":""}"
              title="Toggle monitored"
              @click=${()=>this._toggleSeason(e)}
            ></button>
            <span class="name">${0===e.seasonNumber?"Specials":`Season ${e.seasonNumber}`}</span>
            <span class="count">${this._seasonCounts(e)}</span>
            <button class="icon-btn" title="Search season" @click=${()=>this._searchSeason(e)}>⌕</button>
          </div>
        `)}
        <div class="actions">
          <button class="action" @click=${this._toggleSeries}>
            ${e.monitored?"◉ Monitored":"◯ Unmonitored"}
          </button>
          <button class="action" @click=${this._searchSeries}>⌕ Search all</button>
          ${this._confirmDelete?L`
            <button class="action danger" @click=${this._deleteSeries}>Confirm delete</button>
            <button class="action" @click=${()=>this._confirmDelete=!1}>Cancel</button>
          `:L`
            <button class="action danger" @click=${()=>this._confirmDelete=!0}>🗑 Delete</button>
          `}
        </div>
      </div>
    `}_renderAddForm(e){return L`
      <div class="add-form">
        <div class="form-row">
          <label>Quality Profile</label>
          <select @change=${e=>this._profileId=Number(e.target.value)}>
            <option value="">Select…</option>
            ${this.qualityProfiles.map(e=>L`<option value=${e.id}>${e.name}</option>`)}
          </select>
        </div>
        <div class="form-row">
          <label>Root Folder</label>
          <select @change=${e=>this._folder=e.target.value}>
            <option value="">Select…</option>
            ${this.rootFolders.map(e=>L`<option value=${e.path}>${e.path}</option>`)}
          </select>
        </div>
        <div class="form-row">
          <label>Monitor</label>
          <select @change=${e=>this._monitor=e.target.value}>
            ${ye.map(e=>L`<option value=${e.value} ?selected=${e.value===this._monitor}>${e.label}</option>`)}
          </select>
        </div>
        <div class="form-row">
          <label>Monitored</label>
          <input type="checkbox" ?checked=${this._monitored}
            @change=${e=>this._monitored=e.target.checked} />
        </div>
        ${this._addError?L`<div class="add-error">${this._addError}</div>`:""}
        <button
          class="action primary"
          ?disabled=${this._adding||!this._profileId||!this._folder}
          @click=${()=>this._addSeries(e)}
        >${this._adding?"Adding…":"+ Add to Sonarr"}</button>
      </div>
    `}_toggleSeason(e){this.dispatchEvent(new CustomEvent("toggle-monitored",{detail:{series:this.series,monitored:!e.monitored,seasonNumber:e.seasonNumber},bubbles:!0,composed:!0}))}_toggleSeries(){this.dispatchEvent(new CustomEvent("toggle-monitored",{detail:{series:this.series,monitored:!this.series.monitored},bubbles:!0,composed:!0}))}_searchSeason(e){this.dispatchEvent(new CustomEvent("search-now",{detail:{series:this.series,seasonNumber:e.seasonNumber},bubbles:!0,composed:!0}))}_searchSeries(){this.dispatchEvent(new CustomEvent("search-now",{detail:{series:this.series},bubbles:!0,composed:!0}))}_deleteSeries(){this._confirmDelete=!1,this.dispatchEvent(new CustomEvent("delete-series",{detail:this.series,bubbles:!0,composed:!0}))}_searchAgain(){this.dispatchEvent(new CustomEvent("search-again",{detail:this.series,bubbles:!0,composed:!0}))}_addSeries(e){this._profileId&&this._folder&&(this._adding=!0,this._addError=void 0,this.dispatchEvent(new CustomEvent("add-series",{detail:{series:e,qualityProfileId:this._profileId,rootFolder:this._folder,monitor:this._monitor,monitored:this._monitored},bubbles:!0,composed:!0})))}addComplete(e){this._adding=!1,e&&(this._addError=e)}};$e.styles=n`
    :host { display: block; }
    .panel {
      backdrop-filter: blur(8px);
      background: rgba(255, 255, 255, 0.04);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 12px;
      display: grid;
      gap: 16px;
      grid-template-columns: auto 1fr;
      padding: 16px;
    }
    .poster img { border-radius: 8px; display: block; width: 120px; }
    h2 { font-size: 1.15rem; margin: 0 0 4px; color: var(--primary-text-color); }
    .meta { color: var(--secondary-text-color); font-size: 0.82rem; line-height: 1.6; }
    .overview { font-size: 0.88rem; line-height: 1.55; margin-top: 8px; color: var(--primary-text-color); }

    .seasons { grid-column: 1 / -1; margin-top: 4px; }
    .season-row {
      align-items: center;
      border-bottom: 1px solid rgba(255, 255, 255, 0.06);
      display: flex;
      gap: 10px;
      padding: 8px 2px;
    }
    .season-row .name { flex: 1; font-size: 0.88rem; }
    .season-row .count { color: var(--secondary-text-color); font-size: 0.8rem; }
    .toggle {
      background: rgba(255, 255, 255, 0.18);
      border: none; border-radius: 11px;
      cursor: pointer; flex-shrink: 0;
      height: 18px; position: relative; width: 32px;
      transition: background 0.15s;
    }
    .toggle.on { background: var(--primary-color); }
    .toggle::after {
      background: #fff; border-radius: 50%; content: '';
      height: 14px; width: 14px; position: absolute; top: 2px; left: 2px;
      transition: left 0.15s;
    }
    .toggle.on::after { left: 16px; }
    .icon-btn {
      background: rgba(255, 255, 255, 0.07);
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 6px; color: var(--primary-text-color);
      cursor: pointer; flex-shrink: 0; font-size: 0.8rem; padding: 4px 8px;
    }
    .icon-btn:hover { background: rgba(255, 255, 255, 0.13); }

    .actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
    button.action {
      background: rgba(255, 255, 255, 0.07);
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 8px; color: var(--primary-text-color);
      cursor: pointer; font-size: 0.84rem; padding: 6px 14px;
      transition: background 0.15s;
    }
    button.action:hover { background: rgba(255, 255, 255, 0.12); }
    button.primary {
      background: var(--primary-color); border-color: var(--primary-color);
      color: var(--text-primary-color, #fff);
    }
    button.primary:disabled { opacity: 0.5; cursor: default; }
    button.danger { border-color: #f44336; color: #f44336; }

    .add-form { grid-column: 1 / -1; }
    .form-row { align-items: center; display: flex; gap: 10px; margin-bottom: 10px; }
    .form-row label { font-size: 0.84rem; min-width: 120px; color: var(--secondary-text-color); }
    select {
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 6px; color: var(--primary-text-color);
      flex: 1; padding: 6px 10px;
    }
    .add-error { color: var(--error-color, #f44336); font-size: 0.8rem; margin-bottom: 8px; }
  `,e([pe({type:Boolean,reflect:!0})],$e.prototype,"open",void 0),e([pe({attribute:!1})],$e.prototype,"series",void 0),e([pe({attribute:!1})],$e.prototype,"qualityProfiles",void 0),e([pe({attribute:!1})],$e.prototype,"rootFolders",void 0),e([pe({type:Boolean})],$e.prototype,"showQuality",void 0),e([pe({type:Boolean})],$e.prototype,"showFileInfo",void 0),e([ue()],$e.prototype,"_profileId",void 0),e([ue()],$e.prototype,"_folder",void 0),e([ue()],$e.prototype,"_monitor",void 0),e([ue()],$e.prototype,"_monitored",void 0),e([ue()],$e.prototype,"_adding",void 0),e([ue()],$e.prototype,"_addError",void 0),e([ue()],$e.prototype,"_confirmDelete",void 0),$e=e([de("sonarr-series-detail")],$e);const Se="sonarr_hacs";let xe=class extends ae{constructor(){super(...arguments),this._series=[],this._filteredSeries=[],this._qualityProfiles=[],this._rootFolders=[],this._dialogOpen=!1,this._addMode=!1,this._activeFilter="all",this._searchTerm="",this._sonarrForced=!1,this._isSonarrView=!1,this._loading=!1,this._initialised=!1,this._searchGen=0}static getConfigElement(){return document.createElement("sonarr-hacs-card-editor")}static async getStubConfig(e){var t;try{const i=(await e.connection.sendMessagePromise({type:"config_entries/get",domain:Se})).find(e=>e.domain===Se);return{entry_id:null!==(t=null==i?void 0:i.entry_id)&&void 0!==t?t:""}}catch{return{entry_id:""}}}setConfig(e){var t;if(!e.entry_id)throw new Error("entry_id is required");this._config={columns:4,default_sort:"added",default_filter:"all",show_status_badges:!0,poster_radius:8,page_size:25,show_quality:!0,show_file_info:!0,show_filter_counts:!0,show_refresh_button:!0,...e},this._activeFilter=null!==(t=this._config.default_filter)&&void 0!==t?t:"all"}updated(e){var t;e.has("hass")&&this.hass&&this._config&&!this._initialised&&(this._initialised=!0,this._loadData()),e.has("_dialogOpen")&&this._dialogOpen&&(null===(t=this._dialog)||void 0===t||t.showModal())}get _pageSize(){var e,t;return null!==(t=null===(e=this._config)||void 0===e?void 0:e.page_size)&&void 0!==t?t:25}get _displaySeries(){return this._pageSize>0?this._filteredSeries.slice(0,this._pageSize):this._filteredSeries}get _hasMore(){return this._pageSize>0&&this._filteredSeries.length>this._pageSize}get _filterCounts(){const e=this._series;return{all:e.length,available:e.filter(e=>{var t;return e.monitored&&0===(null!==(t=e.missingCount)&&void 0!==t?t:0)}).length,missing:e.filter(e=>{var t;return e.monitored&&(null!==(t=e.missingCount)&&void 0!==t?t:0)>0}).length,unmonitored:e.filter(e=>!e.monitored).length,downloading:e.filter(e=>e.inQueue).length}}disconnectedCallback(){super.disconnectedCallback(),this._queueTimer&&(clearInterval(this._queueTimer),this._queueTimer=void 0)}async _loadData(e=!1){var t,i,s,r;const o=e?null===(t=this._selectedSeries)||void 0===t?void 0:t.id:void 0,n=e?null===(i=this._dialogSelectedSeries)||void 0===i?void 0:i.id:void 0;this._loading=!e,this._error=void 0;try{const[e,t]=await Promise.all([_e(this.hass,this._config.entry_id,{filter:"all"!==this._activeFilter?this._activeFilter:void 0,sort:this._config.default_sort}),ge(this.hass,this._config.entry_id)]);this._series=e,this._qualityProfiles=t.quality_profiles,this._rootFolders=t.root_folders,this._addMode||this._isSonarrView||(this._filteredSeries=e,null!=o&&(this._selectedSeries=null!==(s=e.find(e=>e.id===o))&&void 0!==s?s:this._selectedSeries),null!=n&&(this._dialogSelectedSeries=null!==(r=e.find(e=>e.id===n))&&void 0!==r?r:this._dialogSelectedSeries));const i=e.some(e=>e.inQueue);i&&!this._queueTimer?this._queueTimer=setInterval(()=>this._loadData(!0),15e3):!i&&this._queueTimer&&(clearInterval(this._queueTimer),this._queueTimer=void 0)}catch(e){this._error=`Could not connect to Sonarr: ${e}`}finally{this._loading=!1}}_onSearchInput(e){if(this._searchTerm=e.target.value,this._searchGen++,clearTimeout(this._debounceTimer),this._addMode)return void(this._searchTerm?this._debounceTimer=setTimeout(()=>this._sonarrSearch(),300):this._filteredSeries=[]);this._sonarrForced=!1,this._isSonarrView=!1;const t=this._searchTerm.toLowerCase();t?(this._filteredSeries=this._series.filter(e=>e.title.toLowerCase().includes(t)||String(e.year).includes(t)),0===this._filteredSeries.length&&(this._debounceTimer=setTimeout(()=>this._sonarrSearch(),400))):this._filteredSeries=this._series}_forceSearchSonarr(){this._sonarrForced=!0,this._searchGen++,clearTimeout(this._debounceTimer),this._sonarrSearch()}async _sonarrSearch(){if(!this._searchTerm)return;const e=this._searchGen;try{const t=await async function(e,t,i){return(await e.connection.sendMessagePromise({type:"sonarr_hacs/search_series",entry_id:t,term:i})).results.map(e=>{var t,i;const s=(null!==(t=e.id)&&void 0!==t?t:0)>0;return{...e,inLibrary:s,id:s?e.id:-(null!==(i=e.tvdbId)&&void 0!==i?i:0)}})}(this.hass,this._config.entry_id,this._searchTerm);this._searchGen===e&&(this._filteredSeries=t,this._isSonarrView=!0)}catch(e){}}_enterAddMode(){this._addMode=!0,this._searchTerm="",this._filteredSeries=[],this._selectedSeries=void 0,this.updateComplete.then(()=>{var e,t;null===(t=null===(e=this.shadowRoot)||void 0===e?void 0:e.querySelector(".search"))||void 0===t||t.focus()})}_exitAddMode(){this._addMode=!1,this._isSonarrView=!1,this._searchTerm="",this._selectedSeries=void 0,this._filteredSeries=this._series}async _onFilterChange(e){this._activeFilter=e,this._selectedSeries=void 0,this._dialogSelectedSeries=void 0,this._isSonarrView=!1,this._addMode&&this._exitAddMode();try{this._series=await _e(this.hass,this._config.entry_id,{filter:"all"!==e?e:void 0,sort:this._config.default_sort}),this._filteredSeries=this._series}catch(e){this._error=String(e)}}_onPosterClick(e){var t;this._selectedSeries=(null===(t=this._selectedSeries)||void 0===t?void 0:t.id)===e.id?void 0:e}_onDialogPosterClick(e){var t;this._dialogSelectedSeries=(null===(t=this._dialogSelectedSeries)||void 0===t?void 0:t.id)===e.id?void 0:e}async _onAddSeries(e,t,i,s,r){try{return await async function(e,t,i,s,r,o,n=!0){await e.callService("sonarr_hacs","add_series",{entry_id:t,tvdb_id:i.tvdbId,title:i.title,quality_profile_id:s,root_folder:r,monitor:o,monitored:n})}(this.hass,this._config.entry_id,e,t,i,s,r),this._selectedSeries=void 0,this._dialogSelectedSeries=void 0,this._addMode&&this._exitAddMode(),void await this._loadData()}catch(e){return String(e)}}async _onDeleteSeries(e){try{await async function(e,t,i,s=!1){await e.callService("sonarr_hacs","delete_series",{entry_id:t,series_id:i,delete_files:s})}(this.hass,this._config.entry_id,e.id),this._selectedSeries=void 0,this._dialogSelectedSeries=void 0}catch(e){this._error=`Delete failed: ${e}`}finally{await this._loadData()}}async _onToggleMonitored(e){var t,i,s,r;const{series:o,monitored:n,seasonNumber:a}=e.detail;try{await async function(e,t,i,s,r){const o={entry_id:t,series_id:i,monitored:s};void 0!==r&&(o.season_number=r),await e.callService("sonarr_hacs","toggle_monitored",o)}(this.hass,this._config.entry_id,o.id,n,a),await this._loadData(!0),(null===(t=this._selectedSeries)||void 0===t?void 0:t.id)===o.id&&(this._selectedSeries=null!==(i=this._filteredSeries.find(e=>e.id===o.id))&&void 0!==i?i:this._selectedSeries),(null===(s=this._dialogSelectedSeries)||void 0===s?void 0:s.id)===o.id&&(this._dialogSelectedSeries=null!==(r=this._filteredSeries.find(e=>e.id===o.id))&&void 0!==r?r:this._dialogSelectedSeries)}catch(e){this._error=`Could not update monitored: ${e}`}}async _onSearchNow(e){const{series:t,seasonNumber:i}=e.detail;try{await async function(e,t,i,s){const r={entry_id:t,series_id:i};void 0!==s&&(r.season_number=s),await e.callService("sonarr_hacs","trigger_search",r)}(this.hass,this._config.entry_id,t.id,i)}catch(e){this._error=`Search failed: ${e}`}}async _onAddSeriesEvent(e){const{series:t,qualityProfileId:i,rootFolder:s,monitor:r,monitored:o}=e.detail,n=e.target,a=await this._onAddSeries(t,i,s,r,o);n.addComplete(a)}async _onDeleteSeriesEvent(e){await this._onDeleteSeries(e.detail)}_onDialogSearchAgain(e){this._dialogSelectedSeries=void 0,this._sonarrForced=!1;const t=e.detail;this._searchTerm=t.title;const i=t.title.toLowerCase();this._filteredSeries=this._series.filter(e=>e.title.toLowerCase().includes(i)),0===this._filteredSeries.length&&setTimeout(()=>this._sonarrSearch(),400)}_openDialog(){this._dialogOpen=!0}_onDialogClose(){this._dialogOpen=!1,this._dialogSelectedSeries=void 0}_renderGrid(e,t,i,s,r,o,n,a){var l,d;if(!e.length)return L`<div class="empty">${this._addMode&&this._searchTerm?"No results on Sonarr":"No series found"}</div>`;const c=null!==(d=null===(l=this._config)||void 0===l?void 0:l.columns)&&void 0!==d?d:4,h=null!=t?e.findIndex(e=>e.id===t.id):-1,p=h>=0?Math.min(Math.floor(h/c)*c+c-1,e.length-1):-1;return L`
      <div class="grid" style="grid-template-columns:repeat(${c},1fr)">
        ${e.map((e,l)=>{var d,c,h,u,_;return L`
          <sonarr-series-poster
            .series=${e}
            ?selected=${e.id===(null==t?void 0:t.id)}
            .showBadge=${!1!==(null===(d=this._config)||void 0===d?void 0:d.show_status_badges)}
            .radius=${null!==(h=null===(c=this._config)||void 0===c?void 0:c.poster_radius)&&void 0!==h?h:8}
            @poster-click=${()=>i(e)}
          ></sonarr-series-poster>
          ${l===p?L`
            <div class="inline-detail">
              <sonarr-series-detail
                open
                .series=${t}
                .qualityProfiles=${this._qualityProfiles}
                .rootFolders=${this._rootFolders}
                .showQuality=${!1!==(null===(u=this._config)||void 0===u?void 0:u.show_quality)}
                .showFileInfo=${!1!==(null===(_=this._config)||void 0===_?void 0:_.show_file_info)}
                @add-series=${s}
                @delete-series=${r}
                @toggle-monitored=${o}
                @search-now=${n}
                @search-again=${null!=a?a:()=>{}}
              ></sonarr-series-detail>
            </div>
          `:V}
        `})}
      </div>
    `}render(){var e;if(!this._config)return L``;const t=null!==(e=this._config.card_title)&&void 0!==e?e:"Sonarr",i=!1!==this._config.show_filter_counts;return L`
      <div class="header">
        ${this._addMode?L`
          <button class="icon-btn" @click=${this._exitAddMode}>← Back</button>
          <input class="search" type="search" placeholder="Search Sonarr to add a series…"
            .value=${this._searchTerm} @input=${this._onSearchInput} />
        `:L`
          <span class="title">${t}</span>
          <input class="search" type="search" placeholder="Search library…"
            .value=${this._searchTerm} @input=${this._onSearchInput} />
          <button class="icon-btn add-btn" @click=${this._enterAddMode}>+ Add</button>
          ${!1!==this._config.show_refresh_button?L`
            <button class="icon-btn" @click=${()=>this._loadData()} title="Refresh">↻</button>
          `:V}
        `}
      </div>

      ${this._addMode?V:L`
        <sonarr-filter-chips
          .activeFilter=${this._activeFilter}
          .counts=${i?this._filterCounts:void 0}
          @filter-change=${e=>this._onFilterChange(e.detail)}
        ></sonarr-filter-chips>
      `}

      ${this._loading?L`<div class="state-msg">Loading…</div>`:""}

      ${this._error?L`
        <div class="state-msg error-msg">
          ${this._error}<br/>
          <button class="retry" @click=${()=>{this._error=void 0,this._loadData()}}>Retry</button>
        </div>
      `:""}

      ${this._loading||this._error?"":L`
        ${this._addMode&&!this._searchTerm?L`
          <div class="state-msg">Type a series name to search Sonarr</div>
        `:this._renderGrid(this._addMode?this._filteredSeries:this._displaySeries,this._selectedSeries,e=>this._onPosterClick(e),this._onAddSeriesEvent,this._onDeleteSeriesEvent,this._onToggleMonitored,this._onSearchNow)}
        ${!this._addMode&&this._hasMore?L`
          <button class="view-all" @click=${this._openDialog}>
            View all ${this._filteredSeries.length} series →
          </button>
        `:""}
        ${!this._addMode&&this._searchTerm&&this._filteredSeries.length>0&&!this._sonarrForced?L`
          <div style="padding:4px 16px 8px;text-align:right">
            <a style="color:var(--primary-color);font-size:.82rem;opacity:.85;text-decoration:none"
              href="#" @click=${e=>{e.preventDefault(),this._forceSearchSonarr()}}
            >Search Sonarr →</a>
          </div>
        `:""}
      `}

      <dialog @close=${this._onDialogClose}>
        ${this._dialogOpen?L`
          <div class="dialog-header">
            <span class="title">${t}</span>
            <input class="search" type="search" placeholder="Search library…"
              .value=${this._searchTerm} @input=${this._onSearchInput} />
            <button class="icon-btn" @click=${()=>{var e;return null===(e=this._dialog)||void 0===e?void 0:e.close()}}>✕</button>
          </div>
          <sonarr-filter-chips
            .activeFilter=${this._activeFilter}
            .counts=${i?this._filterCounts:void 0}
            @filter-change=${e=>this._onFilterChange(e.detail)}
          ></sonarr-filter-chips>
          ${this._renderGrid(this._filteredSeries,this._dialogSelectedSeries,e=>this._onDialogPosterClick(e),this._onAddSeriesEvent,this._onDeleteSeriesEvent,this._onToggleMonitored,this._onSearchNow,this._onDialogSearchAgain)}
          ${this._searchTerm&&this._filteredSeries.length>0&&!this._sonarrForced?L`
            <div style="padding:4px 16px 8px;text-align:right">
              <a style="color:var(--primary-color);font-size:.82rem;opacity:.85;text-decoration:none"
                href="#" @click=${e=>{e.preventDefault(),this._forceSearchSonarr()}}
              >Search Sonarr →</a>
            </div>
          `:""}
        `:""}
      </dialog>
    `}};xe.styles=n`
    :host {
      display: block;
      background: var(--card-background-color);
      border-radius: 12px;
      font-family: var(--paper-font-body1_-_font-family, sans-serif);
      overflow: hidden;
    }
    .header {
      align-items: center;
      background: rgba(255, 255, 255, 0.03);
      backdrop-filter: blur(20px);
      -webkit-backdrop-filter: blur(20px);
      border-bottom: 1px solid rgba(255, 255, 255, 0.07);
      display: flex;
      gap: 8px;
      padding: 12px 16px;
    }
    .title {
      color: var(--primary-text-color);
      font-size: 1.05rem;
      font-weight: 600;
      letter-spacing: 0.01em;
      white-space: nowrap;
    }
    .search {
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 8px;
      color: var(--primary-text-color);
      flex: 1;
      font-size: 0.88rem;
      outline: none;
      padding: 7px 13px;
      transition: border-color 0.15s;
    }
    .search::placeholder { color: var(--secondary-text-color); opacity: 0.7; }
    .search:focus { border-color: var(--primary-color); }
    .icon-btn {
      background: rgba(255, 255, 255, 0.07);
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 8px;
      color: var(--primary-text-color);
      cursor: pointer;
      flex-shrink: 0;
      font-size: 1rem;
      line-height: 1;
      padding: 6px 10px;
      transition: background 0.15s;
      white-space: nowrap;
    }
    .icon-btn:hover { background: rgba(255, 255, 255, 0.14); }
    .icon-btn.add-btn {
      background: var(--primary-color);
      border-color: var(--primary-color);
      color: var(--text-primary-color, #fff);
    }
    .icon-btn.add-btn:hover { filter: brightness(1.1); }
    .state-msg { color: var(--secondary-text-color); padding: 40px 24px; text-align: center; }
    .error-msg { color: var(--error-color, #f44336); }
    .retry {
      background: rgba(255,255,255,0.07);
      border: 1px solid rgba(255,255,255,0.12);
      border-radius: 8px;
      color: var(--primary-text-color);
      cursor: pointer;
      display: inline-block;
      margin-top: 10px;
      padding: 6px 16px;
      transition: background 0.15s;
    }
    .retry:hover { background: rgba(255,255,255,0.12); }
    .grid { display: grid; gap: 8px; padding: 8px; }
    .empty { color: var(--secondary-text-color); padding: 32px; text-align: center; }
    .inline-detail { animation: slideDown 0.2s ease-out; grid-column: 1 / -1; }
    @keyframes slideDown {
      from { opacity: 0; transform: translateY(-6px); }
      to   { opacity: 1; transform: translateY(0); }
    }
    .view-all {
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 10px;
      box-sizing: border-box;
      color: var(--primary-color);
      cursor: pointer;
      display: block;
      font-size: 0.88rem;
      margin: 0 8px 12px;
      padding: 10px;
      text-align: center;
      transition: background 0.15s;
      width: calc(100% - 16px);
    }
    .view-all:hover { background: rgba(255, 255, 255, 0.09); }
    dialog {
      background: var(--card-background-color, #1c1c1e);
      border: none;
      box-sizing: border-box;
      height: 100dvh;
      inset: 0;
      margin: 0;
      max-height: 100%;
      max-width: 100%;
      overflow-y: auto;
      padding: 0;
      position: fixed;
      width: 100%;
    }
    dialog::backdrop { background: rgba(0, 0, 0, 0.6); }
    .dialog-header {
      align-items: center;
      backdrop-filter: blur(20px);
      -webkit-backdrop-filter: blur(20px);
      background: rgba(255, 255, 255, 0.03);
      border-bottom: 1px solid rgba(255, 255, 255, 0.07);
      display: flex;
      gap: 8px;
      padding: 12px 16px;
      position: sticky;
      top: 0;
      z-index: 1;
    }
  `,e([pe({attribute:!1})],xe.prototype,"hass",void 0),e([ue()],xe.prototype,"_config",void 0),e([ue()],xe.prototype,"_series",void 0),e([ue()],xe.prototype,"_filteredSeries",void 0),e([ue()],xe.prototype,"_qualityProfiles",void 0),e([ue()],xe.prototype,"_rootFolders",void 0),e([ue()],xe.prototype,"_selectedSeries",void 0),e([ue()],xe.prototype,"_dialogSelectedSeries",void 0),e([ue()],xe.prototype,"_dialogOpen",void 0),e([ue()],xe.prototype,"_addMode",void 0),e([ue()],xe.prototype,"_activeFilter",void 0),e([ue()],xe.prototype,"_searchTerm",void 0),e([ue()],xe.prototype,"_sonarrForced",void 0),e([ue()],xe.prototype,"_isSonarrView",void 0),e([ue()],xe.prototype,"_loading",void 0),e([ue()],xe.prototype,"_error",void 0),e([
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
function(e){return(t,i,s)=>((e,t,i)=>(i.configurable=!0,i.enumerable=!0,Reflect.decorate&&"object"!=typeof t&&Object.defineProperty(e,t,i),i))(t,i,{get(){return(t=>t.renderRoot?.querySelector(e)??null)(this)}})}("dialog")],xe.prototype,"_dialog",void 0),xe=e([de("sonarr-hacs-card")],xe),window.customCards=window.customCards||[],window.customCards.push({type:"sonarr-hacs-card",name:"Sonarr Card",description:"Browse and manage your Sonarr series library",preview:!1,documentationURL:"https://github.com/YOUR_USERNAME/sonarr-card"});export{xe as SonarrHacsCard};
