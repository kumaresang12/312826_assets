function fu(e,t){for(var r=0;r<t.length;r++){const n=t[r];if(typeof n!="string"&&!Array.isArray(n)){for(const i in n)if(i!=="default"&&!(i in e)){const a=Object.getOwnPropertyDescriptor(n,i);a&&Object.defineProperty(e,i,a.get?a:{enumerable:!0,get:()=>n[i]})}}}return Object.freeze(Object.defineProperty(e,Symbol.toStringTag,{value:"Module"}))}(function(){const t=document.createElement("link").relList;if(t&&t.supports&&t.supports("modulepreload"))return;for(const i of document.querySelectorAll('link[rel="modulepreload"]'))n(i);new MutationObserver(i=>{for(const a of i)if(a.type==="childList")for(const l of a.addedNodes)l.tagName==="LINK"&&l.rel==="modulepreload"&&n(l)}).observe(document,{childList:!0,subtree:!0});function r(i){const a={};return i.integrity&&(a.integrity=i.integrity),i.referrerPolicy&&(a.referrerPolicy=i.referrerPolicy),i.crossOrigin==="use-credentials"?a.credentials="include":i.crossOrigin==="anonymous"?a.credentials="omit":a.credentials="same-origin",a}function n(i){if(i.ep)return;i.ep=!0;const a=r(i);fetch(i.href,a)}})();function hu(e){return e&&e.__esModule&&Object.prototype.hasOwnProperty.call(e,"default")?e.default:e}var Uo={exports:{}},Ti={},Wo={exports:{}},U={};/**
 * @license React
 * react.production.min.js
 *
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */var kn=Symbol.for("react.element"),mu=Symbol.for("react.portal"),gu=Symbol.for("react.fragment"),vu=Symbol.for("react.strict_mode"),xu=Symbol.for("react.profiler"),yu=Symbol.for("react.provider"),wu=Symbol.for("react.context"),ju=Symbol.for("react.forward_ref"),bu=Symbol.for("react.suspense"),ku=Symbol.for("react.memo"),zu=Symbol.for("react.lazy"),jl=Symbol.iterator;function Nu(e){return e===null||typeof e!="object"?null:(e=jl&&e[jl]||e["@@iterator"],typeof e=="function"?e:null)}var Vo={isMounted:function(){return!1},enqueueForceUpdate:function(){},enqueueReplaceState:function(){},enqueueSetState:function(){}},Ho=Object.assign,Qo={};function Cr(e,t,r){this.props=e,this.context=t,this.refs=Qo,this.updater=r||Vo}Cr.prototype.isReactComponent={};Cr.prototype.setState=function(e,t){if(typeof e!="object"&&typeof e!="function"&&e!=null)throw Error("setState(...): takes an object of state variables to update or a function which returns an object of state variables.");this.updater.enqueueSetState(this,e,t,"setState")};Cr.prototype.forceUpdate=function(e){this.updater.enqueueForceUpdate(this,e,"forceUpdate")};function Ko(){}Ko.prototype=Cr.prototype;function bs(e,t,r){this.props=e,this.context=t,this.refs=Qo,this.updater=r||Vo}var ks=bs.prototype=new Ko;ks.constructor=bs;Ho(ks,Cr.prototype);ks.isPureReactComponent=!0;var bl=Array.isArray,Yo=Object.prototype.hasOwnProperty,zs={current:null},Go={key:!0,ref:!0,__self:!0,__source:!0};function Xo(e,t,r){var n,i={},a=null,l=null;if(t!=null)for(n in t.ref!==void 0&&(l=t.ref),t.key!==void 0&&(a=""+t.key),t)Yo.call(t,n)&&!Go.hasOwnProperty(n)&&(i[n]=t[n]);var o=arguments.length-2;if(o===1)i.children=r;else if(1<o){for(var c=Array(o),d=0;d<o;d++)c[d]=arguments[d+2];i.children=c}if(e&&e.defaultProps)for(n in o=e.defaultProps,o)i[n]===void 0&&(i[n]=o[n]);return{$$typeof:kn,type:e,key:a,ref:l,props:i,_owner:zs.current}}function Su(e,t){return{$$typeof:kn,type:e.type,key:t,ref:e.ref,props:e.props,_owner:e._owner}}function Ns(e){return typeof e=="object"&&e!==null&&e.$$typeof===kn}function Cu(e){var t={"=":"=0",":":"=2"};return"$"+e.replace(/[=:]/g,function(r){return t[r]})}var kl=/\/+/g;function Zi(e,t){return typeof e=="object"&&e!==null&&e.key!=null?Cu(""+e.key):t.toString(36)}function Qn(e,t,r,n,i){var a=typeof e;(a==="undefined"||a==="boolean")&&(e=null);var l=!1;if(e===null)l=!0;else switch(a){case"string":case"number":l=!0;break;case"object":switch(e.$$typeof){case kn:case mu:l=!0}}if(l)return l=e,i=i(l),e=n===""?"."+Zi(l,0):n,bl(i)?(r="",e!=null&&(r=e.replace(kl,"$&/")+"/"),Qn(i,t,r,"",function(d){return d})):i!=null&&(Ns(i)&&(i=Su(i,r+(!i.key||l&&l.key===i.key?"":(""+i.key).replace(kl,"$&/")+"/")+e)),t.push(i)),1;if(l=0,n=n===""?".":n+":",bl(e))for(var o=0;o<e.length;o++){a=e[o];var c=n+Zi(a,o);l+=Qn(a,t,r,c,i)}else if(c=Nu(e),typeof c=="function")for(e=c.call(e),o=0;!(a=e.next()).done;)a=a.value,c=n+Zi(a,o++),l+=Qn(a,t,r,c,i);else if(a==="object")throw t=String(e),Error("Objects are not valid as a React child (found: "+(t==="[object Object]"?"object with keys {"+Object.keys(e).join(", ")+"}":t)+"). If you meant to render a collection of children, use an array instead.");return l}function Fn(e,t,r){if(e==null)return e;var n=[],i=0;return Qn(e,n,"","",function(a){return t.call(r,a,i++)}),n}function Eu(e){if(e._status===-1){var t=e._result;t=t(),t.then(function(r){(e._status===0||e._status===-1)&&(e._status=1,e._result=r)},function(r){(e._status===0||e._status===-1)&&(e._status=2,e._result=r)}),e._status===-1&&(e._status=0,e._result=t)}if(e._status===1)return e._result.default;throw e._result}var je={current:null},Kn={transition:null},Fu={ReactCurrentDispatcher:je,ReactCurrentBatchConfig:Kn,ReactCurrentOwner:zs};function Jo(){throw Error("act(...) is not supported in production builds of React.")}U.Children={map:Fn,forEach:function(e,t,r){Fn(e,function(){t.apply(this,arguments)},r)},count:function(e){var t=0;return Fn(e,function(){t++}),t},toArray:function(e){return Fn(e,function(t){return t})||[]},only:function(e){if(!Ns(e))throw Error("React.Children.only expected to receive a single React element child.");return e}};U.Component=Cr;U.Fragment=gu;U.Profiler=xu;U.PureComponent=bs;U.StrictMode=vu;U.Suspense=bu;U.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED=Fu;U.act=Jo;U.cloneElement=function(e,t,r){if(e==null)throw Error("React.cloneElement(...): The argument must be a React element, but you passed "+e+".");var n=Ho({},e.props),i=e.key,a=e.ref,l=e._owner;if(t!=null){if(t.ref!==void 0&&(a=t.ref,l=zs.current),t.key!==void 0&&(i=""+t.key),e.type&&e.type.defaultProps)var o=e.type.defaultProps;for(c in t)Yo.call(t,c)&&!Go.hasOwnProperty(c)&&(n[c]=t[c]===void 0&&o!==void 0?o[c]:t[c])}var c=arguments.length-2;if(c===1)n.children=r;else if(1<c){o=Array(c);for(var d=0;d<c;d++)o[d]=arguments[d+2];n.children=o}return{$$typeof:kn,type:e.type,key:i,ref:a,props:n,_owner:l}};U.createContext=function(e){return e={$$typeof:wu,_currentValue:e,_currentValue2:e,_threadCount:0,Provider:null,Consumer:null,_defaultValue:null,_globalName:null},e.Provider={$$typeof:yu,_context:e},e.Consumer=e};U.createElement=Xo;U.createFactory=function(e){var t=Xo.bind(null,e);return t.type=e,t};U.createRef=function(){return{current:null}};U.forwardRef=function(e){return{$$typeof:ju,render:e}};U.isValidElement=Ns;U.lazy=function(e){return{$$typeof:zu,_payload:{_status:-1,_result:e},_init:Eu}};U.memo=function(e,t){return{$$typeof:ku,type:e,compare:t===void 0?null:t}};U.startTransition=function(e){var t=Kn.transition;Kn.transition={};try{e()}finally{Kn.transition=t}};U.unstable_act=Jo;U.useCallback=function(e,t){return je.current.useCallback(e,t)};U.useContext=function(e){return je.current.useContext(e)};U.useDebugValue=function(){};U.useDeferredValue=function(e){return je.current.useDeferredValue(e)};U.useEffect=function(e,t){return je.current.useEffect(e,t)};U.useId=function(){return je.current.useId()};U.useImperativeHandle=function(e,t,r){return je.current.useImperativeHandle(e,t,r)};U.useInsertionEffect=function(e,t){return je.current.useInsertionEffect(e,t)};U.useLayoutEffect=function(e,t){return je.current.useLayoutEffect(e,t)};U.useMemo=function(e,t){return je.current.useMemo(e,t)};U.useReducer=function(e,t,r){return je.current.useReducer(e,t,r)};U.useRef=function(e){return je.current.useRef(e)};U.useState=function(e){return je.current.useState(e)};U.useSyncExternalStore=function(e,t,r){return je.current.useSyncExternalStore(e,t,r)};U.useTransition=function(){return je.current.useTransition()};U.version="18.3.1";Wo.exports=U;var g=Wo.exports;const ii=hu(g),Pu=fu({__proto__:null,default:ii},[g]);/**
 * @license React
 * react-jsx-runtime.production.min.js
 *
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */var _u=g,Tu=Symbol.for("react.element"),Ru=Symbol.for("react.fragment"),Au=Object.prototype.hasOwnProperty,Iu=_u.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED.ReactCurrentOwner,Du={key:!0,ref:!0,__self:!0,__source:!0};function Zo(e,t,r){var n,i={},a=null,l=null;r!==void 0&&(a=""+r),t.key!==void 0&&(a=""+t.key),t.ref!==void 0&&(l=t.ref);for(n in t)Au.call(t,n)&&!Du.hasOwnProperty(n)&&(i[n]=t[n]);if(e&&e.defaultProps)for(n in t=e.defaultProps,t)i[n]===void 0&&(i[n]=t[n]);return{$$typeof:Tu,type:e,key:a,ref:l,props:i,_owner:Iu.current}}Ti.Fragment=Ru;Ti.jsx=Zo;Ti.jsxs=Zo;Uo.exports=Ti;var s=Uo.exports,Na={},qo={exports:{}},Ae={},ec={exports:{}},tc={};/**
 * @license React
 * scheduler.production.min.js
 *
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */(function(e){function t(T,L){var O=T.length;T.push(L);e:for(;0<O;){var G=O-1>>>1,ae=T[G];if(0<i(ae,L))T[G]=L,T[O]=ae,O=G;else break e}}function r(T){return T.length===0?null:T[0]}function n(T){if(T.length===0)return null;var L=T[0],O=T.pop();if(O!==L){T[0]=O;e:for(var G=0,ae=T.length,Zt=ae>>>1;G<Zt;){var tt=2*(G+1)-1,Ar=T[tt],rt=tt+1,qt=T[rt];if(0>i(Ar,O))rt<ae&&0>i(qt,Ar)?(T[G]=qt,T[rt]=O,G=rt):(T[G]=Ar,T[tt]=O,G=tt);else if(rt<ae&&0>i(qt,O))T[G]=qt,T[rt]=O,G=rt;else break e}}return L}function i(T,L){var O=T.sortIndex-L.sortIndex;return O!==0?O:T.id-L.id}if(typeof performance=="object"&&typeof performance.now=="function"){var a=performance;e.unstable_now=function(){return a.now()}}else{var l=Date,o=l.now();e.unstable_now=function(){return l.now()-o}}var c=[],d=[],m=1,f=null,v=3,y=!1,j=!1,b=!1,k=typeof setTimeout=="function"?setTimeout:null,p=typeof clearTimeout=="function"?clearTimeout:null,u=typeof setImmediate<"u"?setImmediate:null;typeof navigator<"u"&&navigator.scheduling!==void 0&&navigator.scheduling.isInputPending!==void 0&&navigator.scheduling.isInputPending.bind(navigator.scheduling);function h(T){for(var L=r(d);L!==null;){if(L.callback===null)n(d);else if(L.startTime<=T)n(d),L.sortIndex=L.expirationTime,t(c,L);else break;L=r(d)}}function x(T){if(b=!1,h(T),!j)if(r(c)!==null)j=!0,D(w);else{var L=r(d);L!==null&&ne(x,L.startTime-T)}}function w(T,L){j=!1,b&&(b=!1,p(C),C=-1),y=!0;var O=v;try{for(h(L),f=r(c);f!==null&&(!(f.expirationTime>L)||T&&!N());){var G=f.callback;if(typeof G=="function"){f.callback=null,v=f.priorityLevel;var ae=G(f.expirationTime<=L);L=e.unstable_now(),typeof ae=="function"?f.callback=ae:f===r(c)&&n(c),h(L)}else n(c);f=r(c)}if(f!==null)var Zt=!0;else{var tt=r(d);tt!==null&&ne(x,tt.startTime-L),Zt=!1}return Zt}finally{f=null,v=O,y=!1}}var z=!1,S=null,C=-1,M=5,P=-1;function N(){return!(e.unstable_now()-P<M)}function A(){if(S!==null){var T=e.unstable_now();P=T;var L=!0;try{L=S(!0,T)}finally{L?$():(z=!1,S=null)}}else z=!1}var $;if(typeof u=="function")$=function(){u(A)};else if(typeof MessageChannel<"u"){var B=new MessageChannel,_=B.port2;B.port1.onmessage=A,$=function(){_.postMessage(null)}}else $=function(){k(A,0)};function D(T){S=T,z||(z=!0,$())}function ne(T,L){C=k(function(){T(e.unstable_now())},L)}e.unstable_IdlePriority=5,e.unstable_ImmediatePriority=1,e.unstable_LowPriority=4,e.unstable_NormalPriority=3,e.unstable_Profiling=null,e.unstable_UserBlockingPriority=2,e.unstable_cancelCallback=function(T){T.callback=null},e.unstable_continueExecution=function(){j||y||(j=!0,D(w))},e.unstable_forceFrameRate=function(T){0>T||125<T?console.error("forceFrameRate takes a positive int between 0 and 125, forcing frame rates higher than 125 fps is not supported"):M=0<T?Math.floor(1e3/T):5},e.unstable_getCurrentPriorityLevel=function(){return v},e.unstable_getFirstCallbackNode=function(){return r(c)},e.unstable_next=function(T){switch(v){case 1:case 2:case 3:var L=3;break;default:L=v}var O=v;v=L;try{return T()}finally{v=O}},e.unstable_pauseExecution=function(){},e.unstable_requestPaint=function(){},e.unstable_runWithPriority=function(T,L){switch(T){case 1:case 2:case 3:case 4:case 5:break;default:T=3}var O=v;v=T;try{return L()}finally{v=O}},e.unstable_scheduleCallback=function(T,L,O){var G=e.unstable_now();switch(typeof O=="object"&&O!==null?(O=O.delay,O=typeof O=="number"&&0<O?G+O:G):O=G,T){case 1:var ae=-1;break;case 2:ae=250;break;case 5:ae=1073741823;break;case 4:ae=1e4;break;default:ae=5e3}return ae=O+ae,T={id:m++,callback:L,priorityLevel:T,startTime:O,expirationTime:ae,sortIndex:-1},O>G?(T.sortIndex=O,t(d,T),r(c)===null&&T===r(d)&&(b?(p(C),C=-1):b=!0,ne(x,O-G))):(T.sortIndex=ae,t(c,T),j||y||(j=!0,D(w))),T},e.unstable_shouldYield=N,e.unstable_wrapCallback=function(T){var L=v;return function(){var O=v;v=L;try{return T.apply(this,arguments)}finally{v=O}}}})(tc);ec.exports=tc;var Lu=ec.exports;/**
 * @license React
 * react-dom.production.min.js
 *
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */var $u=g,Re=Lu;function F(e){for(var t="https://reactjs.org/docs/error-decoder.html?invariant="+e,r=1;r<arguments.length;r++)t+="&args[]="+encodeURIComponent(arguments[r]);return"Minified React error #"+e+"; visit "+t+" for the full message or use the non-minified dev environment for full errors and additional helpful warnings."}var rc=new Set,nn={};function Xt(e,t){yr(e,t),yr(e+"Capture",t)}function yr(e,t){for(nn[e]=t,e=0;e<t.length;e++)rc.add(t[e])}var ot=!(typeof window>"u"||typeof window.document>"u"||typeof window.document.createElement>"u"),Sa=Object.prototype.hasOwnProperty,Ou=/^[:A-Z_a-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD][:A-Z_a-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD\-.0-9\u00B7\u0300-\u036F\u203F-\u2040]*$/,zl={},Nl={};function Mu(e){return Sa.call(Nl,e)?!0:Sa.call(zl,e)?!1:Ou.test(e)?Nl[e]=!0:(zl[e]=!0,!1)}function Bu(e,t,r,n){if(r!==null&&r.type===0)return!1;switch(typeof t){case"function":case"symbol":return!0;case"boolean":return n?!1:r!==null?!r.acceptsBooleans:(e=e.toLowerCase().slice(0,5),e!=="data-"&&e!=="aria-");default:return!1}}function Uu(e,t,r,n){if(t===null||typeof t>"u"||Bu(e,t,r,n))return!0;if(n)return!1;if(r!==null)switch(r.type){case 3:return!t;case 4:return t===!1;case 5:return isNaN(t);case 6:return isNaN(t)||1>t}return!1}function be(e,t,r,n,i,a,l){this.acceptsBooleans=t===2||t===3||t===4,this.attributeName=n,this.attributeNamespace=i,this.mustUseProperty=r,this.propertyName=e,this.type=t,this.sanitizeURL=a,this.removeEmptyString=l}var he={};"children dangerouslySetInnerHTML defaultValue defaultChecked innerHTML suppressContentEditableWarning suppressHydrationWarning style".split(" ").forEach(function(e){he[e]=new be(e,0,!1,e,null,!1,!1)});[["acceptCharset","accept-charset"],["className","class"],["htmlFor","for"],["httpEquiv","http-equiv"]].forEach(function(e){var t=e[0];he[t]=new be(t,1,!1,e[1],null,!1,!1)});["contentEditable","draggable","spellCheck","value"].forEach(function(e){he[e]=new be(e,2,!1,e.toLowerCase(),null,!1,!1)});["autoReverse","externalResourcesRequired","focusable","preserveAlpha"].forEach(function(e){he[e]=new be(e,2,!1,e,null,!1,!1)});"allowFullScreen async autoFocus autoPlay controls default defer disabled disablePictureInPicture disableRemotePlayback formNoValidate hidden loop noModule noValidate open playsInline readOnly required reversed scoped seamless itemScope".split(" ").forEach(function(e){he[e]=new be(e,3,!1,e.toLowerCase(),null,!1,!1)});["checked","multiple","muted","selected"].forEach(function(e){he[e]=new be(e,3,!0,e,null,!1,!1)});["capture","download"].forEach(function(e){he[e]=new be(e,4,!1,e,null,!1,!1)});["cols","rows","size","span"].forEach(function(e){he[e]=new be(e,6,!1,e,null,!1,!1)});["rowSpan","start"].forEach(function(e){he[e]=new be(e,5,!1,e.toLowerCase(),null,!1,!1)});var Ss=/[\-:]([a-z])/g;function Cs(e){return e[1].toUpperCase()}"accent-height alignment-baseline arabic-form baseline-shift cap-height clip-path clip-rule color-interpolation color-interpolation-filters color-profile color-rendering dominant-baseline enable-background fill-opacity fill-rule flood-color flood-opacity font-family font-size font-size-adjust font-stretch font-style font-variant font-weight glyph-name glyph-orientation-horizontal glyph-orientation-vertical horiz-adv-x horiz-origin-x image-rendering letter-spacing lighting-color marker-end marker-mid marker-start overline-position overline-thickness paint-order panose-1 pointer-events rendering-intent shape-rendering stop-color stop-opacity strikethrough-position strikethrough-thickness stroke-dasharray stroke-dashoffset stroke-linecap stroke-linejoin stroke-miterlimit stroke-opacity stroke-width text-anchor text-decoration text-rendering underline-position underline-thickness unicode-bidi unicode-range units-per-em v-alphabetic v-hanging v-ideographic v-mathematical vector-effect vert-adv-y vert-origin-x vert-origin-y word-spacing writing-mode xmlns:xlink x-height".split(" ").forEach(function(e){var t=e.replace(Ss,Cs);he[t]=new be(t,1,!1,e,null,!1,!1)});"xlink:actuate xlink:arcrole xlink:role xlink:show xlink:title xlink:type".split(" ").forEach(function(e){var t=e.replace(Ss,Cs);he[t]=new be(t,1,!1,e,"http://www.w3.org/1999/xlink",!1,!1)});["xml:base","xml:lang","xml:space"].forEach(function(e){var t=e.replace(Ss,Cs);he[t]=new be(t,1,!1,e,"http://www.w3.org/XML/1998/namespace",!1,!1)});["tabIndex","crossOrigin"].forEach(function(e){he[e]=new be(e,1,!1,e.toLowerCase(),null,!1,!1)});he.xlinkHref=new be("xlinkHref",1,!1,"xlink:href","http://www.w3.org/1999/xlink",!0,!1);["src","href","action","formAction"].forEach(function(e){he[e]=new be(e,1,!1,e.toLowerCase(),null,!0,!0)});function Es(e,t,r,n){var i=he.hasOwnProperty(t)?he[t]:null;(i!==null?i.type!==0:n||!(2<t.length)||t[0]!=="o"&&t[0]!=="O"||t[1]!=="n"&&t[1]!=="N")&&(Uu(t,r,i,n)&&(r=null),n||i===null?Mu(t)&&(r===null?e.removeAttribute(t):e.setAttribute(t,""+r)):i.mustUseProperty?e[i.propertyName]=r===null?i.type===3?!1:"":r:(t=i.attributeName,n=i.attributeNamespace,r===null?e.removeAttribute(t):(i=i.type,r=i===3||i===4&&r===!0?"":""+r,n?e.setAttributeNS(n,t,r):e.setAttribute(t,r))))}var pt=$u.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED,Pn=Symbol.for("react.element"),tr=Symbol.for("react.portal"),rr=Symbol.for("react.fragment"),Fs=Symbol.for("react.strict_mode"),Ca=Symbol.for("react.profiler"),nc=Symbol.for("react.provider"),ic=Symbol.for("react.context"),Ps=Symbol.for("react.forward_ref"),Ea=Symbol.for("react.suspense"),Fa=Symbol.for("react.suspense_list"),_s=Symbol.for("react.memo"),vt=Symbol.for("react.lazy"),ac=Symbol.for("react.offscreen"),Sl=Symbol.iterator;function Ir(e){return e===null||typeof e!="object"?null:(e=Sl&&e[Sl]||e["@@iterator"],typeof e=="function"?e:null)}var te=Object.assign,qi;function Vr(e){if(qi===void 0)try{throw Error()}catch(r){var t=r.stack.trim().match(/\n( *(at )?)/);qi=t&&t[1]||""}return`
`+qi+e}var ea=!1;function ta(e,t){if(!e||ea)return"";ea=!0;var r=Error.prepareStackTrace;Error.prepareStackTrace=void 0;try{if(t)if(t=function(){throw Error()},Object.defineProperty(t.prototype,"props",{set:function(){throw Error()}}),typeof Reflect=="object"&&Reflect.construct){try{Reflect.construct(t,[])}catch(d){var n=d}Reflect.construct(e,[],t)}else{try{t.call()}catch(d){n=d}e.call(t.prototype)}else{try{throw Error()}catch(d){n=d}e()}}catch(d){if(d&&n&&typeof d.stack=="string"){for(var i=d.stack.split(`
`),a=n.stack.split(`
`),l=i.length-1,o=a.length-1;1<=l&&0<=o&&i[l]!==a[o];)o--;for(;1<=l&&0<=o;l--,o--)if(i[l]!==a[o]){if(l!==1||o!==1)do if(l--,o--,0>o||i[l]!==a[o]){var c=`
`+i[l].replace(" at new "," at ");return e.displayName&&c.includes("<anonymous>")&&(c=c.replace("<anonymous>",e.displayName)),c}while(1<=l&&0<=o);break}}}finally{ea=!1,Error.prepareStackTrace=r}return(e=e?e.displayName||e.name:"")?Vr(e):""}function Wu(e){switch(e.tag){case 5:return Vr(e.type);case 16:return Vr("Lazy");case 13:return Vr("Suspense");case 19:return Vr("SuspenseList");case 0:case 2:case 15:return e=ta(e.type,!1),e;case 11:return e=ta(e.type.render,!1),e;case 1:return e=ta(e.type,!0),e;default:return""}}function Pa(e){if(e==null)return null;if(typeof e=="function")return e.displayName||e.name||null;if(typeof e=="string")return e;switch(e){case rr:return"Fragment";case tr:return"Portal";case Ca:return"Profiler";case Fs:return"StrictMode";case Ea:return"Suspense";case Fa:return"SuspenseList"}if(typeof e=="object")switch(e.$$typeof){case ic:return(e.displayName||"Context")+".Consumer";case nc:return(e._context.displayName||"Context")+".Provider";case Ps:var t=e.render;return e=e.displayName,e||(e=t.displayName||t.name||"",e=e!==""?"ForwardRef("+e+")":"ForwardRef"),e;case _s:return t=e.displayName||null,t!==null?t:Pa(e.type)||"Memo";case vt:t=e._payload,e=e._init;try{return Pa(e(t))}catch{}}return null}function Vu(e){var t=e.type;switch(e.tag){case 24:return"Cache";case 9:return(t.displayName||"Context")+".Consumer";case 10:return(t._context.displayName||"Context")+".Provider";case 18:return"DehydratedFragment";case 11:return e=t.render,e=e.displayName||e.name||"",t.displayName||(e!==""?"ForwardRef("+e+")":"ForwardRef");case 7:return"Fragment";case 5:return t;case 4:return"Portal";case 3:return"Root";case 6:return"Text";case 16:return Pa(t);case 8:return t===Fs?"StrictMode":"Mode";case 22:return"Offscreen";case 12:return"Profiler";case 21:return"Scope";case 13:return"Suspense";case 19:return"SuspenseList";case 25:return"TracingMarker";case 1:case 0:case 17:case 2:case 14:case 15:if(typeof t=="function")return t.displayName||t.name||null;if(typeof t=="string")return t}return null}function Rt(e){switch(typeof e){case"boolean":case"number":case"string":case"undefined":return e;case"object":return e;default:return""}}function sc(e){var t=e.type;return(e=e.nodeName)&&e.toLowerCase()==="input"&&(t==="checkbox"||t==="radio")}function Hu(e){var t=sc(e)?"checked":"value",r=Object.getOwnPropertyDescriptor(e.constructor.prototype,t),n=""+e[t];if(!e.hasOwnProperty(t)&&typeof r<"u"&&typeof r.get=="function"&&typeof r.set=="function"){var i=r.get,a=r.set;return Object.defineProperty(e,t,{configurable:!0,get:function(){return i.call(this)},set:function(l){n=""+l,a.call(this,l)}}),Object.defineProperty(e,t,{enumerable:r.enumerable}),{getValue:function(){return n},setValue:function(l){n=""+l},stopTracking:function(){e._valueTracker=null,delete e[t]}}}}function _n(e){e._valueTracker||(e._valueTracker=Hu(e))}function lc(e){if(!e)return!1;var t=e._valueTracker;if(!t)return!0;var r=t.getValue(),n="";return e&&(n=sc(e)?e.checked?"true":"false":e.value),e=n,e!==r?(t.setValue(e),!0):!1}function ai(e){if(e=e||(typeof document<"u"?document:void 0),typeof e>"u")return null;try{return e.activeElement||e.body}catch{return e.body}}function _a(e,t){var r=t.checked;return te({},t,{defaultChecked:void 0,defaultValue:void 0,value:void 0,checked:r??e._wrapperState.initialChecked})}function Cl(e,t){var r=t.defaultValue==null?"":t.defaultValue,n=t.checked!=null?t.checked:t.defaultChecked;r=Rt(t.value!=null?t.value:r),e._wrapperState={initialChecked:n,initialValue:r,controlled:t.type==="checkbox"||t.type==="radio"?t.checked!=null:t.value!=null}}function oc(e,t){t=t.checked,t!=null&&Es(e,"checked",t,!1)}function Ta(e,t){oc(e,t);var r=Rt(t.value),n=t.type;if(r!=null)n==="number"?(r===0&&e.value===""||e.value!=r)&&(e.value=""+r):e.value!==""+r&&(e.value=""+r);else if(n==="submit"||n==="reset"){e.removeAttribute("value");return}t.hasOwnProperty("value")?Ra(e,t.type,r):t.hasOwnProperty("defaultValue")&&Ra(e,t.type,Rt(t.defaultValue)),t.checked==null&&t.defaultChecked!=null&&(e.defaultChecked=!!t.defaultChecked)}function El(e,t,r){if(t.hasOwnProperty("value")||t.hasOwnProperty("defaultValue")){var n=t.type;if(!(n!=="submit"&&n!=="reset"||t.value!==void 0&&t.value!==null))return;t=""+e._wrapperState.initialValue,r||t===e.value||(e.value=t),e.defaultValue=t}r=e.name,r!==""&&(e.name=""),e.defaultChecked=!!e._wrapperState.initialChecked,r!==""&&(e.name=r)}function Ra(e,t,r){(t!=="number"||ai(e.ownerDocument)!==e)&&(r==null?e.defaultValue=""+e._wrapperState.initialValue:e.defaultValue!==""+r&&(e.defaultValue=""+r))}var Hr=Array.isArray;function fr(e,t,r,n){if(e=e.options,t){t={};for(var i=0;i<r.length;i++)t["$"+r[i]]=!0;for(r=0;r<e.length;r++)i=t.hasOwnProperty("$"+e[r].value),e[r].selected!==i&&(e[r].selected=i),i&&n&&(e[r].defaultSelected=!0)}else{for(r=""+Rt(r),t=null,i=0;i<e.length;i++){if(e[i].value===r){e[i].selected=!0,n&&(e[i].defaultSelected=!0);return}t!==null||e[i].disabled||(t=e[i])}t!==null&&(t.selected=!0)}}function Aa(e,t){if(t.dangerouslySetInnerHTML!=null)throw Error(F(91));return te({},t,{value:void 0,defaultValue:void 0,children:""+e._wrapperState.initialValue})}function Fl(e,t){var r=t.value;if(r==null){if(r=t.children,t=t.defaultValue,r!=null){if(t!=null)throw Error(F(92));if(Hr(r)){if(1<r.length)throw Error(F(93));r=r[0]}t=r}t==null&&(t=""),r=t}e._wrapperState={initialValue:Rt(r)}}function cc(e,t){var r=Rt(t.value),n=Rt(t.defaultValue);r!=null&&(r=""+r,r!==e.value&&(e.value=r),t.defaultValue==null&&e.defaultValue!==r&&(e.defaultValue=r)),n!=null&&(e.defaultValue=""+n)}function Pl(e){var t=e.textContent;t===e._wrapperState.initialValue&&t!==""&&t!==null&&(e.value=t)}function dc(e){switch(e){case"svg":return"http://www.w3.org/2000/svg";case"math":return"http://www.w3.org/1998/Math/MathML";default:return"http://www.w3.org/1999/xhtml"}}function Ia(e,t){return e==null||e==="http://www.w3.org/1999/xhtml"?dc(t):e==="http://www.w3.org/2000/svg"&&t==="foreignObject"?"http://www.w3.org/1999/xhtml":e}var Tn,uc=function(e){return typeof MSApp<"u"&&MSApp.execUnsafeLocalFunction?function(t,r,n,i){MSApp.execUnsafeLocalFunction(function(){return e(t,r,n,i)})}:e}(function(e,t){if(e.namespaceURI!=="http://www.w3.org/2000/svg"||"innerHTML"in e)e.innerHTML=t;else{for(Tn=Tn||document.createElement("div"),Tn.innerHTML="<svg>"+t.valueOf().toString()+"</svg>",t=Tn.firstChild;e.firstChild;)e.removeChild(e.firstChild);for(;t.firstChild;)e.appendChild(t.firstChild)}});function an(e,t){if(t){var r=e.firstChild;if(r&&r===e.lastChild&&r.nodeType===3){r.nodeValue=t;return}}e.textContent=t}var Yr={animationIterationCount:!0,aspectRatio:!0,borderImageOutset:!0,borderImageSlice:!0,borderImageWidth:!0,boxFlex:!0,boxFlexGroup:!0,boxOrdinalGroup:!0,columnCount:!0,columns:!0,flex:!0,flexGrow:!0,flexPositive:!0,flexShrink:!0,flexNegative:!0,flexOrder:!0,gridArea:!0,gridRow:!0,gridRowEnd:!0,gridRowSpan:!0,gridRowStart:!0,gridColumn:!0,gridColumnEnd:!0,gridColumnSpan:!0,gridColumnStart:!0,fontWeight:!0,lineClamp:!0,lineHeight:!0,opacity:!0,order:!0,orphans:!0,tabSize:!0,widows:!0,zIndex:!0,zoom:!0,fillOpacity:!0,floodOpacity:!0,stopOpacity:!0,strokeDasharray:!0,strokeDashoffset:!0,strokeMiterlimit:!0,strokeOpacity:!0,strokeWidth:!0},Qu=["Webkit","ms","Moz","O"];Object.keys(Yr).forEach(function(e){Qu.forEach(function(t){t=t+e.charAt(0).toUpperCase()+e.substring(1),Yr[t]=Yr[e]})});function pc(e,t,r){return t==null||typeof t=="boolean"||t===""?"":r||typeof t!="number"||t===0||Yr.hasOwnProperty(e)&&Yr[e]?(""+t).trim():t+"px"}function fc(e,t){e=e.style;for(var r in t)if(t.hasOwnProperty(r)){var n=r.indexOf("--")===0,i=pc(r,t[r],n);r==="float"&&(r="cssFloat"),n?e.setProperty(r,i):e[r]=i}}var Ku=te({menuitem:!0},{area:!0,base:!0,br:!0,col:!0,embed:!0,hr:!0,img:!0,input:!0,keygen:!0,link:!0,meta:!0,param:!0,source:!0,track:!0,wbr:!0});function Da(e,t){if(t){if(Ku[e]&&(t.children!=null||t.dangerouslySetInnerHTML!=null))throw Error(F(137,e));if(t.dangerouslySetInnerHTML!=null){if(t.children!=null)throw Error(F(60));if(typeof t.dangerouslySetInnerHTML!="object"||!("__html"in t.dangerouslySetInnerHTML))throw Error(F(61))}if(t.style!=null&&typeof t.style!="object")throw Error(F(62))}}function La(e,t){if(e.indexOf("-")===-1)return typeof t.is=="string";switch(e){case"annotation-xml":case"color-profile":case"font-face":case"font-face-src":case"font-face-uri":case"font-face-format":case"font-face-name":case"missing-glyph":return!1;default:return!0}}var $a=null;function Ts(e){return e=e.target||e.srcElement||window,e.correspondingUseElement&&(e=e.correspondingUseElement),e.nodeType===3?e.parentNode:e}var Oa=null,hr=null,mr=null;function _l(e){if(e=Sn(e)){if(typeof Oa!="function")throw Error(F(280));var t=e.stateNode;t&&(t=Li(t),Oa(e.stateNode,e.type,t))}}function hc(e){hr?mr?mr.push(e):mr=[e]:hr=e}function mc(){if(hr){var e=hr,t=mr;if(mr=hr=null,_l(e),t)for(e=0;e<t.length;e++)_l(t[e])}}function gc(e,t){return e(t)}function vc(){}var ra=!1;function xc(e,t,r){if(ra)return e(t,r);ra=!0;try{return gc(e,t,r)}finally{ra=!1,(hr!==null||mr!==null)&&(vc(),mc())}}function sn(e,t){var r=e.stateNode;if(r===null)return null;var n=Li(r);if(n===null)return null;r=n[t];e:switch(t){case"onClick":case"onClickCapture":case"onDoubleClick":case"onDoubleClickCapture":case"onMouseDown":case"onMouseDownCapture":case"onMouseMove":case"onMouseMoveCapture":case"onMouseUp":case"onMouseUpCapture":case"onMouseEnter":(n=!n.disabled)||(e=e.type,n=!(e==="button"||e==="input"||e==="select"||e==="textarea")),e=!n;break e;default:e=!1}if(e)return null;if(r&&typeof r!="function")throw Error(F(231,t,typeof r));return r}var Ma=!1;if(ot)try{var Dr={};Object.defineProperty(Dr,"passive",{get:function(){Ma=!0}}),window.addEventListener("test",Dr,Dr),window.removeEventListener("test",Dr,Dr)}catch{Ma=!1}function Yu(e,t,r,n,i,a,l,o,c){var d=Array.prototype.slice.call(arguments,3);try{t.apply(r,d)}catch(m){this.onError(m)}}var Gr=!1,si=null,li=!1,Ba=null,Gu={onError:function(e){Gr=!0,si=e}};function Xu(e,t,r,n,i,a,l,o,c){Gr=!1,si=null,Yu.apply(Gu,arguments)}function Ju(e,t,r,n,i,a,l,o,c){if(Xu.apply(this,arguments),Gr){if(Gr){var d=si;Gr=!1,si=null}else throw Error(F(198));li||(li=!0,Ba=d)}}function Jt(e){var t=e,r=e;if(e.alternate)for(;t.return;)t=t.return;else{e=t;do t=e,t.flags&4098&&(r=t.return),e=t.return;while(e)}return t.tag===3?r:null}function yc(e){if(e.tag===13){var t=e.memoizedState;if(t===null&&(e=e.alternate,e!==null&&(t=e.memoizedState)),t!==null)return t.dehydrated}return null}function Tl(e){if(Jt(e)!==e)throw Error(F(188))}function Zu(e){var t=e.alternate;if(!t){if(t=Jt(e),t===null)throw Error(F(188));return t!==e?null:e}for(var r=e,n=t;;){var i=r.return;if(i===null)break;var a=i.alternate;if(a===null){if(n=i.return,n!==null){r=n;continue}break}if(i.child===a.child){for(a=i.child;a;){if(a===r)return Tl(i),e;if(a===n)return Tl(i),t;a=a.sibling}throw Error(F(188))}if(r.return!==n.return)r=i,n=a;else{for(var l=!1,o=i.child;o;){if(o===r){l=!0,r=i,n=a;break}if(o===n){l=!0,n=i,r=a;break}o=o.sibling}if(!l){for(o=a.child;o;){if(o===r){l=!0,r=a,n=i;break}if(o===n){l=!0,n=a,r=i;break}o=o.sibling}if(!l)throw Error(F(189))}}if(r.alternate!==n)throw Error(F(190))}if(r.tag!==3)throw Error(F(188));return r.stateNode.current===r?e:t}function wc(e){return e=Zu(e),e!==null?jc(e):null}function jc(e){if(e.tag===5||e.tag===6)return e;for(e=e.child;e!==null;){var t=jc(e);if(t!==null)return t;e=e.sibling}return null}var bc=Re.unstable_scheduleCallback,Rl=Re.unstable_cancelCallback,qu=Re.unstable_shouldYield,ep=Re.unstable_requestPaint,ie=Re.unstable_now,tp=Re.unstable_getCurrentPriorityLevel,Rs=Re.unstable_ImmediatePriority,kc=Re.unstable_UserBlockingPriority,oi=Re.unstable_NormalPriority,rp=Re.unstable_LowPriority,zc=Re.unstable_IdlePriority,Ri=null,qe=null;function np(e){if(qe&&typeof qe.onCommitFiberRoot=="function")try{qe.onCommitFiberRoot(Ri,e,void 0,(e.current.flags&128)===128)}catch{}}var Ke=Math.clz32?Math.clz32:sp,ip=Math.log,ap=Math.LN2;function sp(e){return e>>>=0,e===0?32:31-(ip(e)/ap|0)|0}var Rn=64,An=4194304;function Qr(e){switch(e&-e){case 1:return 1;case 2:return 2;case 4:return 4;case 8:return 8;case 16:return 16;case 32:return 32;case 64:case 128:case 256:case 512:case 1024:case 2048:case 4096:case 8192:case 16384:case 32768:case 65536:case 131072:case 262144:case 524288:case 1048576:case 2097152:return e&4194240;case 4194304:case 8388608:case 16777216:case 33554432:case 67108864:return e&130023424;case 134217728:return 134217728;case 268435456:return 268435456;case 536870912:return 536870912;case 1073741824:return 1073741824;default:return e}}function ci(e,t){var r=e.pendingLanes;if(r===0)return 0;var n=0,i=e.suspendedLanes,a=e.pingedLanes,l=r&268435455;if(l!==0){var o=l&~i;o!==0?n=Qr(o):(a&=l,a!==0&&(n=Qr(a)))}else l=r&~i,l!==0?n=Qr(l):a!==0&&(n=Qr(a));if(n===0)return 0;if(t!==0&&t!==n&&!(t&i)&&(i=n&-n,a=t&-t,i>=a||i===16&&(a&4194240)!==0))return t;if(n&4&&(n|=r&16),t=e.entangledLanes,t!==0)for(e=e.entanglements,t&=n;0<t;)r=31-Ke(t),i=1<<r,n|=e[r],t&=~i;return n}function lp(e,t){switch(e){case 1:case 2:case 4:return t+250;case 8:case 16:case 32:case 64:case 128:case 256:case 512:case 1024:case 2048:case 4096:case 8192:case 16384:case 32768:case 65536:case 131072:case 262144:case 524288:case 1048576:case 2097152:return t+5e3;case 4194304:case 8388608:case 16777216:case 33554432:case 67108864:return-1;case 134217728:case 268435456:case 536870912:case 1073741824:return-1;default:return-1}}function op(e,t){for(var r=e.suspendedLanes,n=e.pingedLanes,i=e.expirationTimes,a=e.pendingLanes;0<a;){var l=31-Ke(a),o=1<<l,c=i[l];c===-1?(!(o&r)||o&n)&&(i[l]=lp(o,t)):c<=t&&(e.expiredLanes|=o),a&=~o}}function Ua(e){return e=e.pendingLanes&-1073741825,e!==0?e:e&1073741824?1073741824:0}function Nc(){var e=Rn;return Rn<<=1,!(Rn&4194240)&&(Rn=64),e}function na(e){for(var t=[],r=0;31>r;r++)t.push(e);return t}function zn(e,t,r){e.pendingLanes|=t,t!==536870912&&(e.suspendedLanes=0,e.pingedLanes=0),e=e.eventTimes,t=31-Ke(t),e[t]=r}function cp(e,t){var r=e.pendingLanes&~t;e.pendingLanes=t,e.suspendedLanes=0,e.pingedLanes=0,e.expiredLanes&=t,e.mutableReadLanes&=t,e.entangledLanes&=t,t=e.entanglements;var n=e.eventTimes;for(e=e.expirationTimes;0<r;){var i=31-Ke(r),a=1<<i;t[i]=0,n[i]=-1,e[i]=-1,r&=~a}}function As(e,t){var r=e.entangledLanes|=t;for(e=e.entanglements;r;){var n=31-Ke(r),i=1<<n;i&t|e[n]&t&&(e[n]|=t),r&=~i}}var V=0;function Sc(e){return e&=-e,1<e?4<e?e&268435455?16:536870912:4:1}var Cc,Is,Ec,Fc,Pc,Wa=!1,In=[],zt=null,Nt=null,St=null,ln=new Map,on=new Map,yt=[],dp="mousedown mouseup touchcancel touchend touchstart auxclick dblclick pointercancel pointerdown pointerup dragend dragstart drop compositionend compositionstart keydown keypress keyup input textInput copy cut paste click change contextmenu reset submit".split(" ");function Al(e,t){switch(e){case"focusin":case"focusout":zt=null;break;case"dragenter":case"dragleave":Nt=null;break;case"mouseover":case"mouseout":St=null;break;case"pointerover":case"pointerout":ln.delete(t.pointerId);break;case"gotpointercapture":case"lostpointercapture":on.delete(t.pointerId)}}function Lr(e,t,r,n,i,a){return e===null||e.nativeEvent!==a?(e={blockedOn:t,domEventName:r,eventSystemFlags:n,nativeEvent:a,targetContainers:[i]},t!==null&&(t=Sn(t),t!==null&&Is(t)),e):(e.eventSystemFlags|=n,t=e.targetContainers,i!==null&&t.indexOf(i)===-1&&t.push(i),e)}function up(e,t,r,n,i){switch(t){case"focusin":return zt=Lr(zt,e,t,r,n,i),!0;case"dragenter":return Nt=Lr(Nt,e,t,r,n,i),!0;case"mouseover":return St=Lr(St,e,t,r,n,i),!0;case"pointerover":var a=i.pointerId;return ln.set(a,Lr(ln.get(a)||null,e,t,r,n,i)),!0;case"gotpointercapture":return a=i.pointerId,on.set(a,Lr(on.get(a)||null,e,t,r,n,i)),!0}return!1}function _c(e){var t=Mt(e.target);if(t!==null){var r=Jt(t);if(r!==null){if(t=r.tag,t===13){if(t=yc(r),t!==null){e.blockedOn=t,Pc(e.priority,function(){Ec(r)});return}}else if(t===3&&r.stateNode.current.memoizedState.isDehydrated){e.blockedOn=r.tag===3?r.stateNode.containerInfo:null;return}}}e.blockedOn=null}function Yn(e){if(e.blockedOn!==null)return!1;for(var t=e.targetContainers;0<t.length;){var r=Va(e.domEventName,e.eventSystemFlags,t[0],e.nativeEvent);if(r===null){r=e.nativeEvent;var n=new r.constructor(r.type,r);$a=n,r.target.dispatchEvent(n),$a=null}else return t=Sn(r),t!==null&&Is(t),e.blockedOn=r,!1;t.shift()}return!0}function Il(e,t,r){Yn(e)&&r.delete(t)}function pp(){Wa=!1,zt!==null&&Yn(zt)&&(zt=null),Nt!==null&&Yn(Nt)&&(Nt=null),St!==null&&Yn(St)&&(St=null),ln.forEach(Il),on.forEach(Il)}function $r(e,t){e.blockedOn===t&&(e.blockedOn=null,Wa||(Wa=!0,Re.unstable_scheduleCallback(Re.unstable_NormalPriority,pp)))}function cn(e){function t(i){return $r(i,e)}if(0<In.length){$r(In[0],e);for(var r=1;r<In.length;r++){var n=In[r];n.blockedOn===e&&(n.blockedOn=null)}}for(zt!==null&&$r(zt,e),Nt!==null&&$r(Nt,e),St!==null&&$r(St,e),ln.forEach(t),on.forEach(t),r=0;r<yt.length;r++)n=yt[r],n.blockedOn===e&&(n.blockedOn=null);for(;0<yt.length&&(r=yt[0],r.blockedOn===null);)_c(r),r.blockedOn===null&&yt.shift()}var gr=pt.ReactCurrentBatchConfig,di=!0;function fp(e,t,r,n){var i=V,a=gr.transition;gr.transition=null;try{V=1,Ds(e,t,r,n)}finally{V=i,gr.transition=a}}function hp(e,t,r,n){var i=V,a=gr.transition;gr.transition=null;try{V=4,Ds(e,t,r,n)}finally{V=i,gr.transition=a}}function Ds(e,t,r,n){if(di){var i=Va(e,t,r,n);if(i===null)fa(e,t,n,ui,r),Al(e,n);else if(up(i,e,t,r,n))n.stopPropagation();else if(Al(e,n),t&4&&-1<dp.indexOf(e)){for(;i!==null;){var a=Sn(i);if(a!==null&&Cc(a),a=Va(e,t,r,n),a===null&&fa(e,t,n,ui,r),a===i)break;i=a}i!==null&&n.stopPropagation()}else fa(e,t,n,null,r)}}var ui=null;function Va(e,t,r,n){if(ui=null,e=Ts(n),e=Mt(e),e!==null)if(t=Jt(e),t===null)e=null;else if(r=t.tag,r===13){if(e=yc(t),e!==null)return e;e=null}else if(r===3){if(t.stateNode.current.memoizedState.isDehydrated)return t.tag===3?t.stateNode.containerInfo:null;e=null}else t!==e&&(e=null);return ui=e,null}function Tc(e){switch(e){case"cancel":case"click":case"close":case"contextmenu":case"copy":case"cut":case"auxclick":case"dblclick":case"dragend":case"dragstart":case"drop":case"focusin":case"focusout":case"input":case"invalid":case"keydown":case"keypress":case"keyup":case"mousedown":case"mouseup":case"paste":case"pause":case"play":case"pointercancel":case"pointerdown":case"pointerup":case"ratechange":case"reset":case"resize":case"seeked":case"submit":case"touchcancel":case"touchend":case"touchstart":case"volumechange":case"change":case"selectionchange":case"textInput":case"compositionstart":case"compositionend":case"compositionupdate":case"beforeblur":case"afterblur":case"beforeinput":case"blur":case"fullscreenchange":case"focus":case"hashchange":case"popstate":case"select":case"selectstart":return 1;case"drag":case"dragenter":case"dragexit":case"dragleave":case"dragover":case"mousemove":case"mouseout":case"mouseover":case"pointermove":case"pointerout":case"pointerover":case"scroll":case"toggle":case"touchmove":case"wheel":case"mouseenter":case"mouseleave":case"pointerenter":case"pointerleave":return 4;case"message":switch(tp()){case Rs:return 1;case kc:return 4;case oi:case rp:return 16;case zc:return 536870912;default:return 16}default:return 16}}var jt=null,Ls=null,Gn=null;function Rc(){if(Gn)return Gn;var e,t=Ls,r=t.length,n,i="value"in jt?jt.value:jt.textContent,a=i.length;for(e=0;e<r&&t[e]===i[e];e++);var l=r-e;for(n=1;n<=l&&t[r-n]===i[a-n];n++);return Gn=i.slice(e,1<n?1-n:void 0)}function Xn(e){var t=e.keyCode;return"charCode"in e?(e=e.charCode,e===0&&t===13&&(e=13)):e=t,e===10&&(e=13),32<=e||e===13?e:0}function Dn(){return!0}function Dl(){return!1}function Ie(e){function t(r,n,i,a,l){this._reactName=r,this._targetInst=i,this.type=n,this.nativeEvent=a,this.target=l,this.currentTarget=null;for(var o in e)e.hasOwnProperty(o)&&(r=e[o],this[o]=r?r(a):a[o]);return this.isDefaultPrevented=(a.defaultPrevented!=null?a.defaultPrevented:a.returnValue===!1)?Dn:Dl,this.isPropagationStopped=Dl,this}return te(t.prototype,{preventDefault:function(){this.defaultPrevented=!0;var r=this.nativeEvent;r&&(r.preventDefault?r.preventDefault():typeof r.returnValue!="unknown"&&(r.returnValue=!1),this.isDefaultPrevented=Dn)},stopPropagation:function(){var r=this.nativeEvent;r&&(r.stopPropagation?r.stopPropagation():typeof r.cancelBubble!="unknown"&&(r.cancelBubble=!0),this.isPropagationStopped=Dn)},persist:function(){},isPersistent:Dn}),t}var Er={eventPhase:0,bubbles:0,cancelable:0,timeStamp:function(e){return e.timeStamp||Date.now()},defaultPrevented:0,isTrusted:0},$s=Ie(Er),Nn=te({},Er,{view:0,detail:0}),mp=Ie(Nn),ia,aa,Or,Ai=te({},Nn,{screenX:0,screenY:0,clientX:0,clientY:0,pageX:0,pageY:0,ctrlKey:0,shiftKey:0,altKey:0,metaKey:0,getModifierState:Os,button:0,buttons:0,relatedTarget:function(e){return e.relatedTarget===void 0?e.fromElement===e.srcElement?e.toElement:e.fromElement:e.relatedTarget},movementX:function(e){return"movementX"in e?e.movementX:(e!==Or&&(Or&&e.type==="mousemove"?(ia=e.screenX-Or.screenX,aa=e.screenY-Or.screenY):aa=ia=0,Or=e),ia)},movementY:function(e){return"movementY"in e?e.movementY:aa}}),Ll=Ie(Ai),gp=te({},Ai,{dataTransfer:0}),vp=Ie(gp),xp=te({},Nn,{relatedTarget:0}),sa=Ie(xp),yp=te({},Er,{animationName:0,elapsedTime:0,pseudoElement:0}),wp=Ie(yp),jp=te({},Er,{clipboardData:function(e){return"clipboardData"in e?e.clipboardData:window.clipboardData}}),bp=Ie(jp),kp=te({},Er,{data:0}),$l=Ie(kp),zp={Esc:"Escape",Spacebar:" ",Left:"ArrowLeft",Up:"ArrowUp",Right:"ArrowRight",Down:"ArrowDown",Del:"Delete",Win:"OS",Menu:"ContextMenu",Apps:"ContextMenu",Scroll:"ScrollLock",MozPrintableKey:"Unidentified"},Np={8:"Backspace",9:"Tab",12:"Clear",13:"Enter",16:"Shift",17:"Control",18:"Alt",19:"Pause",20:"CapsLock",27:"Escape",32:" ",33:"PageUp",34:"PageDown",35:"End",36:"Home",37:"ArrowLeft",38:"ArrowUp",39:"ArrowRight",40:"ArrowDown",45:"Insert",46:"Delete",112:"F1",113:"F2",114:"F3",115:"F4",116:"F5",117:"F6",118:"F7",119:"F8",120:"F9",121:"F10",122:"F11",123:"F12",144:"NumLock",145:"ScrollLock",224:"Meta"},Sp={Alt:"altKey",Control:"ctrlKey",Meta:"metaKey",Shift:"shiftKey"};function Cp(e){var t=this.nativeEvent;return t.getModifierState?t.getModifierState(e):(e=Sp[e])?!!t[e]:!1}function Os(){return Cp}var Ep=te({},Nn,{key:function(e){if(e.key){var t=zp[e.key]||e.key;if(t!=="Unidentified")return t}return e.type==="keypress"?(e=Xn(e),e===13?"Enter":String.fromCharCode(e)):e.type==="keydown"||e.type==="keyup"?Np[e.keyCode]||"Unidentified":""},code:0,location:0,ctrlKey:0,shiftKey:0,altKey:0,metaKey:0,repeat:0,locale:0,getModifierState:Os,charCode:function(e){return e.type==="keypress"?Xn(e):0},keyCode:function(e){return e.type==="keydown"||e.type==="keyup"?e.keyCode:0},which:function(e){return e.type==="keypress"?Xn(e):e.type==="keydown"||e.type==="keyup"?e.keyCode:0}}),Fp=Ie(Ep),Pp=te({},Ai,{pointerId:0,width:0,height:0,pressure:0,tangentialPressure:0,tiltX:0,tiltY:0,twist:0,pointerType:0,isPrimary:0}),Ol=Ie(Pp),_p=te({},Nn,{touches:0,targetTouches:0,changedTouches:0,altKey:0,metaKey:0,ctrlKey:0,shiftKey:0,getModifierState:Os}),Tp=Ie(_p),Rp=te({},Er,{propertyName:0,elapsedTime:0,pseudoElement:0}),Ap=Ie(Rp),Ip=te({},Ai,{deltaX:function(e){return"deltaX"in e?e.deltaX:"wheelDeltaX"in e?-e.wheelDeltaX:0},deltaY:function(e){return"deltaY"in e?e.deltaY:"wheelDeltaY"in e?-e.wheelDeltaY:"wheelDelta"in e?-e.wheelDelta:0},deltaZ:0,deltaMode:0}),Dp=Ie(Ip),Lp=[9,13,27,32],Ms=ot&&"CompositionEvent"in window,Xr=null;ot&&"documentMode"in document&&(Xr=document.documentMode);var $p=ot&&"TextEvent"in window&&!Xr,Ac=ot&&(!Ms||Xr&&8<Xr&&11>=Xr),Ml=" ",Bl=!1;function Ic(e,t){switch(e){case"keyup":return Lp.indexOf(t.keyCode)!==-1;case"keydown":return t.keyCode!==229;case"keypress":case"mousedown":case"focusout":return!0;default:return!1}}function Dc(e){return e=e.detail,typeof e=="object"&&"data"in e?e.data:null}var nr=!1;function Op(e,t){switch(e){case"compositionend":return Dc(t);case"keypress":return t.which!==32?null:(Bl=!0,Ml);case"textInput":return e=t.data,e===Ml&&Bl?null:e;default:return null}}function Mp(e,t){if(nr)return e==="compositionend"||!Ms&&Ic(e,t)?(e=Rc(),Gn=Ls=jt=null,nr=!1,e):null;switch(e){case"paste":return null;case"keypress":if(!(t.ctrlKey||t.altKey||t.metaKey)||t.ctrlKey&&t.altKey){if(t.char&&1<t.char.length)return t.char;if(t.which)return String.fromCharCode(t.which)}return null;case"compositionend":return Ac&&t.locale!=="ko"?null:t.data;default:return null}}var Bp={color:!0,date:!0,datetime:!0,"datetime-local":!0,email:!0,month:!0,number:!0,password:!0,range:!0,search:!0,tel:!0,text:!0,time:!0,url:!0,week:!0};function Ul(e){var t=e&&e.nodeName&&e.nodeName.toLowerCase();return t==="input"?!!Bp[e.type]:t==="textarea"}function Lc(e,t,r,n){hc(n),t=pi(t,"onChange"),0<t.length&&(r=new $s("onChange","change",null,r,n),e.push({event:r,listeners:t}))}var Jr=null,dn=null;function Up(e){Yc(e,0)}function Ii(e){var t=sr(e);if(lc(t))return e}function Wp(e,t){if(e==="change")return t}var $c=!1;if(ot){var la;if(ot){var oa="oninput"in document;if(!oa){var Wl=document.createElement("div");Wl.setAttribute("oninput","return;"),oa=typeof Wl.oninput=="function"}la=oa}else la=!1;$c=la&&(!document.documentMode||9<document.documentMode)}function Vl(){Jr&&(Jr.detachEvent("onpropertychange",Oc),dn=Jr=null)}function Oc(e){if(e.propertyName==="value"&&Ii(dn)){var t=[];Lc(t,dn,e,Ts(e)),xc(Up,t)}}function Vp(e,t,r){e==="focusin"?(Vl(),Jr=t,dn=r,Jr.attachEvent("onpropertychange",Oc)):e==="focusout"&&Vl()}function Hp(e){if(e==="selectionchange"||e==="keyup"||e==="keydown")return Ii(dn)}function Qp(e,t){if(e==="click")return Ii(t)}function Kp(e,t){if(e==="input"||e==="change")return Ii(t)}function Yp(e,t){return e===t&&(e!==0||1/e===1/t)||e!==e&&t!==t}var Ge=typeof Object.is=="function"?Object.is:Yp;function un(e,t){if(Ge(e,t))return!0;if(typeof e!="object"||e===null||typeof t!="object"||t===null)return!1;var r=Object.keys(e),n=Object.keys(t);if(r.length!==n.length)return!1;for(n=0;n<r.length;n++){var i=r[n];if(!Sa.call(t,i)||!Ge(e[i],t[i]))return!1}return!0}function Hl(e){for(;e&&e.firstChild;)e=e.firstChild;return e}function Ql(e,t){var r=Hl(e);e=0;for(var n;r;){if(r.nodeType===3){if(n=e+r.textContent.length,e<=t&&n>=t)return{node:r,offset:t-e};e=n}e:{for(;r;){if(r.nextSibling){r=r.nextSibling;break e}r=r.parentNode}r=void 0}r=Hl(r)}}function Mc(e,t){return e&&t?e===t?!0:e&&e.nodeType===3?!1:t&&t.nodeType===3?Mc(e,t.parentNode):"contains"in e?e.contains(t):e.compareDocumentPosition?!!(e.compareDocumentPosition(t)&16):!1:!1}function Bc(){for(var e=window,t=ai();t instanceof e.HTMLIFrameElement;){try{var r=typeof t.contentWindow.location.href=="string"}catch{r=!1}if(r)e=t.contentWindow;else break;t=ai(e.document)}return t}function Bs(e){var t=e&&e.nodeName&&e.nodeName.toLowerCase();return t&&(t==="input"&&(e.type==="text"||e.type==="search"||e.type==="tel"||e.type==="url"||e.type==="password")||t==="textarea"||e.contentEditable==="true")}function Gp(e){var t=Bc(),r=e.focusedElem,n=e.selectionRange;if(t!==r&&r&&r.ownerDocument&&Mc(r.ownerDocument.documentElement,r)){if(n!==null&&Bs(r)){if(t=n.start,e=n.end,e===void 0&&(e=t),"selectionStart"in r)r.selectionStart=t,r.selectionEnd=Math.min(e,r.value.length);else if(e=(t=r.ownerDocument||document)&&t.defaultView||window,e.getSelection){e=e.getSelection();var i=r.textContent.length,a=Math.min(n.start,i);n=n.end===void 0?a:Math.min(n.end,i),!e.extend&&a>n&&(i=n,n=a,a=i),i=Ql(r,a);var l=Ql(r,n);i&&l&&(e.rangeCount!==1||e.anchorNode!==i.node||e.anchorOffset!==i.offset||e.focusNode!==l.node||e.focusOffset!==l.offset)&&(t=t.createRange(),t.setStart(i.node,i.offset),e.removeAllRanges(),a>n?(e.addRange(t),e.extend(l.node,l.offset)):(t.setEnd(l.node,l.offset),e.addRange(t)))}}for(t=[],e=r;e=e.parentNode;)e.nodeType===1&&t.push({element:e,left:e.scrollLeft,top:e.scrollTop});for(typeof r.focus=="function"&&r.focus(),r=0;r<t.length;r++)e=t[r],e.element.scrollLeft=e.left,e.element.scrollTop=e.top}}var Xp=ot&&"documentMode"in document&&11>=document.documentMode,ir=null,Ha=null,Zr=null,Qa=!1;function Kl(e,t,r){var n=r.window===r?r.document:r.nodeType===9?r:r.ownerDocument;Qa||ir==null||ir!==ai(n)||(n=ir,"selectionStart"in n&&Bs(n)?n={start:n.selectionStart,end:n.selectionEnd}:(n=(n.ownerDocument&&n.ownerDocument.defaultView||window).getSelection(),n={anchorNode:n.anchorNode,anchorOffset:n.anchorOffset,focusNode:n.focusNode,focusOffset:n.focusOffset}),Zr&&un(Zr,n)||(Zr=n,n=pi(Ha,"onSelect"),0<n.length&&(t=new $s("onSelect","select",null,t,r),e.push({event:t,listeners:n}),t.target=ir)))}function Ln(e,t){var r={};return r[e.toLowerCase()]=t.toLowerCase(),r["Webkit"+e]="webkit"+t,r["Moz"+e]="moz"+t,r}var ar={animationend:Ln("Animation","AnimationEnd"),animationiteration:Ln("Animation","AnimationIteration"),animationstart:Ln("Animation","AnimationStart"),transitionend:Ln("Transition","TransitionEnd")},ca={},Uc={};ot&&(Uc=document.createElement("div").style,"AnimationEvent"in window||(delete ar.animationend.animation,delete ar.animationiteration.animation,delete ar.animationstart.animation),"TransitionEvent"in window||delete ar.transitionend.transition);function Di(e){if(ca[e])return ca[e];if(!ar[e])return e;var t=ar[e],r;for(r in t)if(t.hasOwnProperty(r)&&r in Uc)return ca[e]=t[r];return e}var Wc=Di("animationend"),Vc=Di("animationiteration"),Hc=Di("animationstart"),Qc=Di("transitionend"),Kc=new Map,Yl="abort auxClick cancel canPlay canPlayThrough click close contextMenu copy cut drag dragEnd dragEnter dragExit dragLeave dragOver dragStart drop durationChange emptied encrypted ended error gotPointerCapture input invalid keyDown keyPress keyUp load loadedData loadedMetadata loadStart lostPointerCapture mouseDown mouseMove mouseOut mouseOver mouseUp paste pause play playing pointerCancel pointerDown pointerMove pointerOut pointerOver pointerUp progress rateChange reset resize seeked seeking stalled submit suspend timeUpdate touchCancel touchEnd touchStart volumeChange scroll toggle touchMove waiting wheel".split(" ");function It(e,t){Kc.set(e,t),Xt(t,[e])}for(var da=0;da<Yl.length;da++){var ua=Yl[da],Jp=ua.toLowerCase(),Zp=ua[0].toUpperCase()+ua.slice(1);It(Jp,"on"+Zp)}It(Wc,"onAnimationEnd");It(Vc,"onAnimationIteration");It(Hc,"onAnimationStart");It("dblclick","onDoubleClick");It("focusin","onFocus");It("focusout","onBlur");It(Qc,"onTransitionEnd");yr("onMouseEnter",["mouseout","mouseover"]);yr("onMouseLeave",["mouseout","mouseover"]);yr("onPointerEnter",["pointerout","pointerover"]);yr("onPointerLeave",["pointerout","pointerover"]);Xt("onChange","change click focusin focusout input keydown keyup selectionchange".split(" "));Xt("onSelect","focusout contextmenu dragend focusin keydown keyup mousedown mouseup selectionchange".split(" "));Xt("onBeforeInput",["compositionend","keypress","textInput","paste"]);Xt("onCompositionEnd","compositionend focusout keydown keypress keyup mousedown".split(" "));Xt("onCompositionStart","compositionstart focusout keydown keypress keyup mousedown".split(" "));Xt("onCompositionUpdate","compositionupdate focusout keydown keypress keyup mousedown".split(" "));var Kr="abort canplay canplaythrough durationchange emptied encrypted ended error loadeddata loadedmetadata loadstart pause play playing progress ratechange resize seeked seeking stalled suspend timeupdate volumechange waiting".split(" "),qp=new Set("cancel close invalid load scroll toggle".split(" ").concat(Kr));function Gl(e,t,r){var n=e.type||"unknown-event";e.currentTarget=r,Ju(n,t,void 0,e),e.currentTarget=null}function Yc(e,t){t=(t&4)!==0;for(var r=0;r<e.length;r++){var n=e[r],i=n.event;n=n.listeners;e:{var a=void 0;if(t)for(var l=n.length-1;0<=l;l--){var o=n[l],c=o.instance,d=o.currentTarget;if(o=o.listener,c!==a&&i.isPropagationStopped())break e;Gl(i,o,d),a=c}else for(l=0;l<n.length;l++){if(o=n[l],c=o.instance,d=o.currentTarget,o=o.listener,c!==a&&i.isPropagationStopped())break e;Gl(i,o,d),a=c}}}if(li)throw e=Ba,li=!1,Ba=null,e}function K(e,t){var r=t[Ja];r===void 0&&(r=t[Ja]=new Set);var n=e+"__bubble";r.has(n)||(Gc(t,e,2,!1),r.add(n))}function pa(e,t,r){var n=0;t&&(n|=4),Gc(r,e,n,t)}var $n="_reactListening"+Math.random().toString(36).slice(2);function pn(e){if(!e[$n]){e[$n]=!0,rc.forEach(function(r){r!=="selectionchange"&&(qp.has(r)||pa(r,!1,e),pa(r,!0,e))});var t=e.nodeType===9?e:e.ownerDocument;t===null||t[$n]||(t[$n]=!0,pa("selectionchange",!1,t))}}function Gc(e,t,r,n){switch(Tc(t)){case 1:var i=fp;break;case 4:i=hp;break;default:i=Ds}r=i.bind(null,t,r,e),i=void 0,!Ma||t!=="touchstart"&&t!=="touchmove"&&t!=="wheel"||(i=!0),n?i!==void 0?e.addEventListener(t,r,{capture:!0,passive:i}):e.addEventListener(t,r,!0):i!==void 0?e.addEventListener(t,r,{passive:i}):e.addEventListener(t,r,!1)}function fa(e,t,r,n,i){var a=n;if(!(t&1)&&!(t&2)&&n!==null)e:for(;;){if(n===null)return;var l=n.tag;if(l===3||l===4){var o=n.stateNode.containerInfo;if(o===i||o.nodeType===8&&o.parentNode===i)break;if(l===4)for(l=n.return;l!==null;){var c=l.tag;if((c===3||c===4)&&(c=l.stateNode.containerInfo,c===i||c.nodeType===8&&c.parentNode===i))return;l=l.return}for(;o!==null;){if(l=Mt(o),l===null)return;if(c=l.tag,c===5||c===6){n=a=l;continue e}o=o.parentNode}}n=n.return}xc(function(){var d=a,m=Ts(r),f=[];e:{var v=Kc.get(e);if(v!==void 0){var y=$s,j=e;switch(e){case"keypress":if(Xn(r)===0)break e;case"keydown":case"keyup":y=Fp;break;case"focusin":j="focus",y=sa;break;case"focusout":j="blur",y=sa;break;case"beforeblur":case"afterblur":y=sa;break;case"click":if(r.button===2)break e;case"auxclick":case"dblclick":case"mousedown":case"mousemove":case"mouseup":case"mouseout":case"mouseover":case"contextmenu":y=Ll;break;case"drag":case"dragend":case"dragenter":case"dragexit":case"dragleave":case"dragover":case"dragstart":case"drop":y=vp;break;case"touchcancel":case"touchend":case"touchmove":case"touchstart":y=Tp;break;case Wc:case Vc:case Hc:y=wp;break;case Qc:y=Ap;break;case"scroll":y=mp;break;case"wheel":y=Dp;break;case"copy":case"cut":case"paste":y=bp;break;case"gotpointercapture":case"lostpointercapture":case"pointercancel":case"pointerdown":case"pointermove":case"pointerout":case"pointerover":case"pointerup":y=Ol}var b=(t&4)!==0,k=!b&&e==="scroll",p=b?v!==null?v+"Capture":null:v;b=[];for(var u=d,h;u!==null;){h=u;var x=h.stateNode;if(h.tag===5&&x!==null&&(h=x,p!==null&&(x=sn(u,p),x!=null&&b.push(fn(u,x,h)))),k)break;u=u.return}0<b.length&&(v=new y(v,j,null,r,m),f.push({event:v,listeners:b}))}}if(!(t&7)){e:{if(v=e==="mouseover"||e==="pointerover",y=e==="mouseout"||e==="pointerout",v&&r!==$a&&(j=r.relatedTarget||r.fromElement)&&(Mt(j)||j[ct]))break e;if((y||v)&&(v=m.window===m?m:(v=m.ownerDocument)?v.defaultView||v.parentWindow:window,y?(j=r.relatedTarget||r.toElement,y=d,j=j?Mt(j):null,j!==null&&(k=Jt(j),j!==k||j.tag!==5&&j.tag!==6)&&(j=null)):(y=null,j=d),y!==j)){if(b=Ll,x="onMouseLeave",p="onMouseEnter",u="mouse",(e==="pointerout"||e==="pointerover")&&(b=Ol,x="onPointerLeave",p="onPointerEnter",u="pointer"),k=y==null?v:sr(y),h=j==null?v:sr(j),v=new b(x,u+"leave",y,r,m),v.target=k,v.relatedTarget=h,x=null,Mt(m)===d&&(b=new b(p,u+"enter",j,r,m),b.target=h,b.relatedTarget=k,x=b),k=x,y&&j)t:{for(b=y,p=j,u=0,h=b;h;h=er(h))u++;for(h=0,x=p;x;x=er(x))h++;for(;0<u-h;)b=er(b),u--;for(;0<h-u;)p=er(p),h--;for(;u--;){if(b===p||p!==null&&b===p.alternate)break t;b=er(b),p=er(p)}b=null}else b=null;y!==null&&Xl(f,v,y,b,!1),j!==null&&k!==null&&Xl(f,k,j,b,!0)}}e:{if(v=d?sr(d):window,y=v.nodeName&&v.nodeName.toLowerCase(),y==="select"||y==="input"&&v.type==="file")var w=Wp;else if(Ul(v))if($c)w=Kp;else{w=Hp;var z=Vp}else(y=v.nodeName)&&y.toLowerCase()==="input"&&(v.type==="checkbox"||v.type==="radio")&&(w=Qp);if(w&&(w=w(e,d))){Lc(f,w,r,m);break e}z&&z(e,v,d),e==="focusout"&&(z=v._wrapperState)&&z.controlled&&v.type==="number"&&Ra(v,"number",v.value)}switch(z=d?sr(d):window,e){case"focusin":(Ul(z)||z.contentEditable==="true")&&(ir=z,Ha=d,Zr=null);break;case"focusout":Zr=Ha=ir=null;break;case"mousedown":Qa=!0;break;case"contextmenu":case"mouseup":case"dragend":Qa=!1,Kl(f,r,m);break;case"selectionchange":if(Xp)break;case"keydown":case"keyup":Kl(f,r,m)}var S;if(Ms)e:{switch(e){case"compositionstart":var C="onCompositionStart";break e;case"compositionend":C="onCompositionEnd";break e;case"compositionupdate":C="onCompositionUpdate";break e}C=void 0}else nr?Ic(e,r)&&(C="onCompositionEnd"):e==="keydown"&&r.keyCode===229&&(C="onCompositionStart");C&&(Ac&&r.locale!=="ko"&&(nr||C!=="onCompositionStart"?C==="onCompositionEnd"&&nr&&(S=Rc()):(jt=m,Ls="value"in jt?jt.value:jt.textContent,nr=!0)),z=pi(d,C),0<z.length&&(C=new $l(C,e,null,r,m),f.push({event:C,listeners:z}),S?C.data=S:(S=Dc(r),S!==null&&(C.data=S)))),(S=$p?Op(e,r):Mp(e,r))&&(d=pi(d,"onBeforeInput"),0<d.length&&(m=new $l("onBeforeInput","beforeinput",null,r,m),f.push({event:m,listeners:d}),m.data=S))}Yc(f,t)})}function fn(e,t,r){return{instance:e,listener:t,currentTarget:r}}function pi(e,t){for(var r=t+"Capture",n=[];e!==null;){var i=e,a=i.stateNode;i.tag===5&&a!==null&&(i=a,a=sn(e,r),a!=null&&n.unshift(fn(e,a,i)),a=sn(e,t),a!=null&&n.push(fn(e,a,i))),e=e.return}return n}function er(e){if(e===null)return null;do e=e.return;while(e&&e.tag!==5);return e||null}function Xl(e,t,r,n,i){for(var a=t._reactName,l=[];r!==null&&r!==n;){var o=r,c=o.alternate,d=o.stateNode;if(c!==null&&c===n)break;o.tag===5&&d!==null&&(o=d,i?(c=sn(r,a),c!=null&&l.unshift(fn(r,c,o))):i||(c=sn(r,a),c!=null&&l.push(fn(r,c,o)))),r=r.return}l.length!==0&&e.push({event:t,listeners:l})}var ef=/\r\n?/g,tf=/\u0000|\uFFFD/g;function Jl(e){return(typeof e=="string"?e:""+e).replace(ef,`
`).replace(tf,"")}function On(e,t,r){if(t=Jl(t),Jl(e)!==t&&r)throw Error(F(425))}function fi(){}var Ka=null,Ya=null;function Ga(e,t){return e==="textarea"||e==="noscript"||typeof t.children=="string"||typeof t.children=="number"||typeof t.dangerouslySetInnerHTML=="object"&&t.dangerouslySetInnerHTML!==null&&t.dangerouslySetInnerHTML.__html!=null}var Xa=typeof setTimeout=="function"?setTimeout:void 0,rf=typeof clearTimeout=="function"?clearTimeout:void 0,Zl=typeof Promise=="function"?Promise:void 0,nf=typeof queueMicrotask=="function"?queueMicrotask:typeof Zl<"u"?function(e){return Zl.resolve(null).then(e).catch(af)}:Xa;function af(e){setTimeout(function(){throw e})}function ha(e,t){var r=t,n=0;do{var i=r.nextSibling;if(e.removeChild(r),i&&i.nodeType===8)if(r=i.data,r==="/$"){if(n===0){e.removeChild(i),cn(t);return}n--}else r!=="$"&&r!=="$?"&&r!=="$!"||n++;r=i}while(r);cn(t)}function Ct(e){for(;e!=null;e=e.nextSibling){var t=e.nodeType;if(t===1||t===3)break;if(t===8){if(t=e.data,t==="$"||t==="$!"||t==="$?")break;if(t==="/$")return null}}return e}function ql(e){e=e.previousSibling;for(var t=0;e;){if(e.nodeType===8){var r=e.data;if(r==="$"||r==="$!"||r==="$?"){if(t===0)return e;t--}else r==="/$"&&t++}e=e.previousSibling}return null}var Fr=Math.random().toString(36).slice(2),Ze="__reactFiber$"+Fr,hn="__reactProps$"+Fr,ct="__reactContainer$"+Fr,Ja="__reactEvents$"+Fr,sf="__reactListeners$"+Fr,lf="__reactHandles$"+Fr;function Mt(e){var t=e[Ze];if(t)return t;for(var r=e.parentNode;r;){if(t=r[ct]||r[Ze]){if(r=t.alternate,t.child!==null||r!==null&&r.child!==null)for(e=ql(e);e!==null;){if(r=e[Ze])return r;e=ql(e)}return t}e=r,r=e.parentNode}return null}function Sn(e){return e=e[Ze]||e[ct],!e||e.tag!==5&&e.tag!==6&&e.tag!==13&&e.tag!==3?null:e}function sr(e){if(e.tag===5||e.tag===6)return e.stateNode;throw Error(F(33))}function Li(e){return e[hn]||null}var Za=[],lr=-1;function Dt(e){return{current:e}}function Y(e){0>lr||(e.current=Za[lr],Za[lr]=null,lr--)}function Q(e,t){lr++,Za[lr]=e.current,e.current=t}var At={},xe=Dt(At),Se=Dt(!1),Ht=At;function wr(e,t){var r=e.type.contextTypes;if(!r)return At;var n=e.stateNode;if(n&&n.__reactInternalMemoizedUnmaskedChildContext===t)return n.__reactInternalMemoizedMaskedChildContext;var i={},a;for(a in r)i[a]=t[a];return n&&(e=e.stateNode,e.__reactInternalMemoizedUnmaskedChildContext=t,e.__reactInternalMemoizedMaskedChildContext=i),i}function Ce(e){return e=e.childContextTypes,e!=null}function hi(){Y(Se),Y(xe)}function eo(e,t,r){if(xe.current!==At)throw Error(F(168));Q(xe,t),Q(Se,r)}function Xc(e,t,r){var n=e.stateNode;if(t=t.childContextTypes,typeof n.getChildContext!="function")return r;n=n.getChildContext();for(var i in n)if(!(i in t))throw Error(F(108,Vu(e)||"Unknown",i));return te({},r,n)}function mi(e){return e=(e=e.stateNode)&&e.__reactInternalMemoizedMergedChildContext||At,Ht=xe.current,Q(xe,e),Q(Se,Se.current),!0}function to(e,t,r){var n=e.stateNode;if(!n)throw Error(F(169));r?(e=Xc(e,t,Ht),n.__reactInternalMemoizedMergedChildContext=e,Y(Se),Y(xe),Q(xe,e)):Y(Se),Q(Se,r)}var it=null,$i=!1,ma=!1;function Jc(e){it===null?it=[e]:it.push(e)}function of(e){$i=!0,Jc(e)}function Lt(){if(!ma&&it!==null){ma=!0;var e=0,t=V;try{var r=it;for(V=1;e<r.length;e++){var n=r[e];do n=n(!0);while(n!==null)}it=null,$i=!1}catch(i){throw it!==null&&(it=it.slice(e+1)),bc(Rs,Lt),i}finally{V=t,ma=!1}}return null}var or=[],cr=0,gi=null,vi=0,De=[],Le=0,Qt=null,at=1,st="";function $t(e,t){or[cr++]=vi,or[cr++]=gi,gi=e,vi=t}function Zc(e,t,r){De[Le++]=at,De[Le++]=st,De[Le++]=Qt,Qt=e;var n=at;e=st;var i=32-Ke(n)-1;n&=~(1<<i),r+=1;var a=32-Ke(t)+i;if(30<a){var l=i-i%5;a=(n&(1<<l)-1).toString(32),n>>=l,i-=l,at=1<<32-Ke(t)+i|r<<i|n,st=a+e}else at=1<<a|r<<i|n,st=e}function Us(e){e.return!==null&&($t(e,1),Zc(e,1,0))}function Ws(e){for(;e===gi;)gi=or[--cr],or[cr]=null,vi=or[--cr],or[cr]=null;for(;e===Qt;)Qt=De[--Le],De[Le]=null,st=De[--Le],De[Le]=null,at=De[--Le],De[Le]=null}var Te=null,_e=null,X=!1,Qe=null;function qc(e,t){var r=$e(5,null,null,0);r.elementType="DELETED",r.stateNode=t,r.return=e,t=e.deletions,t===null?(e.deletions=[r],e.flags|=16):t.push(r)}function ro(e,t){switch(e.tag){case 5:var r=e.type;return t=t.nodeType!==1||r.toLowerCase()!==t.nodeName.toLowerCase()?null:t,t!==null?(e.stateNode=t,Te=e,_e=Ct(t.firstChild),!0):!1;case 6:return t=e.pendingProps===""||t.nodeType!==3?null:t,t!==null?(e.stateNode=t,Te=e,_e=null,!0):!1;case 13:return t=t.nodeType!==8?null:t,t!==null?(r=Qt!==null?{id:at,overflow:st}:null,e.memoizedState={dehydrated:t,treeContext:r,retryLane:1073741824},r=$e(18,null,null,0),r.stateNode=t,r.return=e,e.child=r,Te=e,_e=null,!0):!1;default:return!1}}function qa(e){return(e.mode&1)!==0&&(e.flags&128)===0}function es(e){if(X){var t=_e;if(t){var r=t;if(!ro(e,t)){if(qa(e))throw Error(F(418));t=Ct(r.nextSibling);var n=Te;t&&ro(e,t)?qc(n,r):(e.flags=e.flags&-4097|2,X=!1,Te=e)}}else{if(qa(e))throw Error(F(418));e.flags=e.flags&-4097|2,X=!1,Te=e}}}function no(e){for(e=e.return;e!==null&&e.tag!==5&&e.tag!==3&&e.tag!==13;)e=e.return;Te=e}function Mn(e){if(e!==Te)return!1;if(!X)return no(e),X=!0,!1;var t;if((t=e.tag!==3)&&!(t=e.tag!==5)&&(t=e.type,t=t!=="head"&&t!=="body"&&!Ga(e.type,e.memoizedProps)),t&&(t=_e)){if(qa(e))throw ed(),Error(F(418));for(;t;)qc(e,t),t=Ct(t.nextSibling)}if(no(e),e.tag===13){if(e=e.memoizedState,e=e!==null?e.dehydrated:null,!e)throw Error(F(317));e:{for(e=e.nextSibling,t=0;e;){if(e.nodeType===8){var r=e.data;if(r==="/$"){if(t===0){_e=Ct(e.nextSibling);break e}t--}else r!=="$"&&r!=="$!"&&r!=="$?"||t++}e=e.nextSibling}_e=null}}else _e=Te?Ct(e.stateNode.nextSibling):null;return!0}function ed(){for(var e=_e;e;)e=Ct(e.nextSibling)}function jr(){_e=Te=null,X=!1}function Vs(e){Qe===null?Qe=[e]:Qe.push(e)}var cf=pt.ReactCurrentBatchConfig;function Mr(e,t,r){if(e=r.ref,e!==null&&typeof e!="function"&&typeof e!="object"){if(r._owner){if(r=r._owner,r){if(r.tag!==1)throw Error(F(309));var n=r.stateNode}if(!n)throw Error(F(147,e));var i=n,a=""+e;return t!==null&&t.ref!==null&&typeof t.ref=="function"&&t.ref._stringRef===a?t.ref:(t=function(l){var o=i.refs;l===null?delete o[a]:o[a]=l},t._stringRef=a,t)}if(typeof e!="string")throw Error(F(284));if(!r._owner)throw Error(F(290,e))}return e}function Bn(e,t){throw e=Object.prototype.toString.call(t),Error(F(31,e==="[object Object]"?"object with keys {"+Object.keys(t).join(", ")+"}":e))}function io(e){var t=e._init;return t(e._payload)}function td(e){function t(p,u){if(e){var h=p.deletions;h===null?(p.deletions=[u],p.flags|=16):h.push(u)}}function r(p,u){if(!e)return null;for(;u!==null;)t(p,u),u=u.sibling;return null}function n(p,u){for(p=new Map;u!==null;)u.key!==null?p.set(u.key,u):p.set(u.index,u),u=u.sibling;return p}function i(p,u){return p=_t(p,u),p.index=0,p.sibling=null,p}function a(p,u,h){return p.index=h,e?(h=p.alternate,h!==null?(h=h.index,h<u?(p.flags|=2,u):h):(p.flags|=2,u)):(p.flags|=1048576,u)}function l(p){return e&&p.alternate===null&&(p.flags|=2),p}function o(p,u,h,x){return u===null||u.tag!==6?(u=ba(h,p.mode,x),u.return=p,u):(u=i(u,h),u.return=p,u)}function c(p,u,h,x){var w=h.type;return w===rr?m(p,u,h.props.children,x,h.key):u!==null&&(u.elementType===w||typeof w=="object"&&w!==null&&w.$$typeof===vt&&io(w)===u.type)?(x=i(u,h.props),x.ref=Mr(p,u,h),x.return=p,x):(x=ni(h.type,h.key,h.props,null,p.mode,x),x.ref=Mr(p,u,h),x.return=p,x)}function d(p,u,h,x){return u===null||u.tag!==4||u.stateNode.containerInfo!==h.containerInfo||u.stateNode.implementation!==h.implementation?(u=ka(h,p.mode,x),u.return=p,u):(u=i(u,h.children||[]),u.return=p,u)}function m(p,u,h,x,w){return u===null||u.tag!==7?(u=Vt(h,p.mode,x,w),u.return=p,u):(u=i(u,h),u.return=p,u)}function f(p,u,h){if(typeof u=="string"&&u!==""||typeof u=="number")return u=ba(""+u,p.mode,h),u.return=p,u;if(typeof u=="object"&&u!==null){switch(u.$$typeof){case Pn:return h=ni(u.type,u.key,u.props,null,p.mode,h),h.ref=Mr(p,null,u),h.return=p,h;case tr:return u=ka(u,p.mode,h),u.return=p,u;case vt:var x=u._init;return f(p,x(u._payload),h)}if(Hr(u)||Ir(u))return u=Vt(u,p.mode,h,null),u.return=p,u;Bn(p,u)}return null}function v(p,u,h,x){var w=u!==null?u.key:null;if(typeof h=="string"&&h!==""||typeof h=="number")return w!==null?null:o(p,u,""+h,x);if(typeof h=="object"&&h!==null){switch(h.$$typeof){case Pn:return h.key===w?c(p,u,h,x):null;case tr:return h.key===w?d(p,u,h,x):null;case vt:return w=h._init,v(p,u,w(h._payload),x)}if(Hr(h)||Ir(h))return w!==null?null:m(p,u,h,x,null);Bn(p,h)}return null}function y(p,u,h,x,w){if(typeof x=="string"&&x!==""||typeof x=="number")return p=p.get(h)||null,o(u,p,""+x,w);if(typeof x=="object"&&x!==null){switch(x.$$typeof){case Pn:return p=p.get(x.key===null?h:x.key)||null,c(u,p,x,w);case tr:return p=p.get(x.key===null?h:x.key)||null,d(u,p,x,w);case vt:var z=x._init;return y(p,u,h,z(x._payload),w)}if(Hr(x)||Ir(x))return p=p.get(h)||null,m(u,p,x,w,null);Bn(u,x)}return null}function j(p,u,h,x){for(var w=null,z=null,S=u,C=u=0,M=null;S!==null&&C<h.length;C++){S.index>C?(M=S,S=null):M=S.sibling;var P=v(p,S,h[C],x);if(P===null){S===null&&(S=M);break}e&&S&&P.alternate===null&&t(p,S),u=a(P,u,C),z===null?w=P:z.sibling=P,z=P,S=M}if(C===h.length)return r(p,S),X&&$t(p,C),w;if(S===null){for(;C<h.length;C++)S=f(p,h[C],x),S!==null&&(u=a(S,u,C),z===null?w=S:z.sibling=S,z=S);return X&&$t(p,C),w}for(S=n(p,S);C<h.length;C++)M=y(S,p,C,h[C],x),M!==null&&(e&&M.alternate!==null&&S.delete(M.key===null?C:M.key),u=a(M,u,C),z===null?w=M:z.sibling=M,z=M);return e&&S.forEach(function(N){return t(p,N)}),X&&$t(p,C),w}function b(p,u,h,x){var w=Ir(h);if(typeof w!="function")throw Error(F(150));if(h=w.call(h),h==null)throw Error(F(151));for(var z=w=null,S=u,C=u=0,M=null,P=h.next();S!==null&&!P.done;C++,P=h.next()){S.index>C?(M=S,S=null):M=S.sibling;var N=v(p,S,P.value,x);if(N===null){S===null&&(S=M);break}e&&S&&N.alternate===null&&t(p,S),u=a(N,u,C),z===null?w=N:z.sibling=N,z=N,S=M}if(P.done)return r(p,S),X&&$t(p,C),w;if(S===null){for(;!P.done;C++,P=h.next())P=f(p,P.value,x),P!==null&&(u=a(P,u,C),z===null?w=P:z.sibling=P,z=P);return X&&$t(p,C),w}for(S=n(p,S);!P.done;C++,P=h.next())P=y(S,p,C,P.value,x),P!==null&&(e&&P.alternate!==null&&S.delete(P.key===null?C:P.key),u=a(P,u,C),z===null?w=P:z.sibling=P,z=P);return e&&S.forEach(function(A){return t(p,A)}),X&&$t(p,C),w}function k(p,u,h,x){if(typeof h=="object"&&h!==null&&h.type===rr&&h.key===null&&(h=h.props.children),typeof h=="object"&&h!==null){switch(h.$$typeof){case Pn:e:{for(var w=h.key,z=u;z!==null;){if(z.key===w){if(w=h.type,w===rr){if(z.tag===7){r(p,z.sibling),u=i(z,h.props.children),u.return=p,p=u;break e}}else if(z.elementType===w||typeof w=="object"&&w!==null&&w.$$typeof===vt&&io(w)===z.type){r(p,z.sibling),u=i(z,h.props),u.ref=Mr(p,z,h),u.return=p,p=u;break e}r(p,z);break}else t(p,z);z=z.sibling}h.type===rr?(u=Vt(h.props.children,p.mode,x,h.key),u.return=p,p=u):(x=ni(h.type,h.key,h.props,null,p.mode,x),x.ref=Mr(p,u,h),x.return=p,p=x)}return l(p);case tr:e:{for(z=h.key;u!==null;){if(u.key===z)if(u.tag===4&&u.stateNode.containerInfo===h.containerInfo&&u.stateNode.implementation===h.implementation){r(p,u.sibling),u=i(u,h.children||[]),u.return=p,p=u;break e}else{r(p,u);break}else t(p,u);u=u.sibling}u=ka(h,p.mode,x),u.return=p,p=u}return l(p);case vt:return z=h._init,k(p,u,z(h._payload),x)}if(Hr(h))return j(p,u,h,x);if(Ir(h))return b(p,u,h,x);Bn(p,h)}return typeof h=="string"&&h!==""||typeof h=="number"?(h=""+h,u!==null&&u.tag===6?(r(p,u.sibling),u=i(u,h),u.return=p,p=u):(r(p,u),u=ba(h,p.mode,x),u.return=p,p=u),l(p)):r(p,u)}return k}var br=td(!0),rd=td(!1),xi=Dt(null),yi=null,dr=null,Hs=null;function Qs(){Hs=dr=yi=null}function Ks(e){var t=xi.current;Y(xi),e._currentValue=t}function ts(e,t,r){for(;e!==null;){var n=e.alternate;if((e.childLanes&t)!==t?(e.childLanes|=t,n!==null&&(n.childLanes|=t)):n!==null&&(n.childLanes&t)!==t&&(n.childLanes|=t),e===r)break;e=e.return}}function vr(e,t){yi=e,Hs=dr=null,e=e.dependencies,e!==null&&e.firstContext!==null&&(e.lanes&t&&(Ne=!0),e.firstContext=null)}function Me(e){var t=e._currentValue;if(Hs!==e)if(e={context:e,memoizedValue:t,next:null},dr===null){if(yi===null)throw Error(F(308));dr=e,yi.dependencies={lanes:0,firstContext:e}}else dr=dr.next=e;return t}var Bt=null;function Ys(e){Bt===null?Bt=[e]:Bt.push(e)}function nd(e,t,r,n){var i=t.interleaved;return i===null?(r.next=r,Ys(t)):(r.next=i.next,i.next=r),t.interleaved=r,dt(e,n)}function dt(e,t){e.lanes|=t;var r=e.alternate;for(r!==null&&(r.lanes|=t),r=e,e=e.return;e!==null;)e.childLanes|=t,r=e.alternate,r!==null&&(r.childLanes|=t),r=e,e=e.return;return r.tag===3?r.stateNode:null}var xt=!1;function Gs(e){e.updateQueue={baseState:e.memoizedState,firstBaseUpdate:null,lastBaseUpdate:null,shared:{pending:null,interleaved:null,lanes:0},effects:null}}function id(e,t){e=e.updateQueue,t.updateQueue===e&&(t.updateQueue={baseState:e.baseState,firstBaseUpdate:e.firstBaseUpdate,lastBaseUpdate:e.lastBaseUpdate,shared:e.shared,effects:e.effects})}function lt(e,t){return{eventTime:e,lane:t,tag:0,payload:null,callback:null,next:null}}function Et(e,t,r){var n=e.updateQueue;if(n===null)return null;if(n=n.shared,W&2){var i=n.pending;return i===null?t.next=t:(t.next=i.next,i.next=t),n.pending=t,dt(e,r)}return i=n.interleaved,i===null?(t.next=t,Ys(n)):(t.next=i.next,i.next=t),n.interleaved=t,dt(e,r)}function Jn(e,t,r){if(t=t.updateQueue,t!==null&&(t=t.shared,(r&4194240)!==0)){var n=t.lanes;n&=e.pendingLanes,r|=n,t.lanes=r,As(e,r)}}function ao(e,t){var r=e.updateQueue,n=e.alternate;if(n!==null&&(n=n.updateQueue,r===n)){var i=null,a=null;if(r=r.firstBaseUpdate,r!==null){do{var l={eventTime:r.eventTime,lane:r.lane,tag:r.tag,payload:r.payload,callback:r.callback,next:null};a===null?i=a=l:a=a.next=l,r=r.next}while(r!==null);a===null?i=a=t:a=a.next=t}else i=a=t;r={baseState:n.baseState,firstBaseUpdate:i,lastBaseUpdate:a,shared:n.shared,effects:n.effects},e.updateQueue=r;return}e=r.lastBaseUpdate,e===null?r.firstBaseUpdate=t:e.next=t,r.lastBaseUpdate=t}function wi(e,t,r,n){var i=e.updateQueue;xt=!1;var a=i.firstBaseUpdate,l=i.lastBaseUpdate,o=i.shared.pending;if(o!==null){i.shared.pending=null;var c=o,d=c.next;c.next=null,l===null?a=d:l.next=d,l=c;var m=e.alternate;m!==null&&(m=m.updateQueue,o=m.lastBaseUpdate,o!==l&&(o===null?m.firstBaseUpdate=d:o.next=d,m.lastBaseUpdate=c))}if(a!==null){var f=i.baseState;l=0,m=d=c=null,o=a;do{var v=o.lane,y=o.eventTime;if((n&v)===v){m!==null&&(m=m.next={eventTime:y,lane:0,tag:o.tag,payload:o.payload,callback:o.callback,next:null});e:{var j=e,b=o;switch(v=t,y=r,b.tag){case 1:if(j=b.payload,typeof j=="function"){f=j.call(y,f,v);break e}f=j;break e;case 3:j.flags=j.flags&-65537|128;case 0:if(j=b.payload,v=typeof j=="function"?j.call(y,f,v):j,v==null)break e;f=te({},f,v);break e;case 2:xt=!0}}o.callback!==null&&o.lane!==0&&(e.flags|=64,v=i.effects,v===null?i.effects=[o]:v.push(o))}else y={eventTime:y,lane:v,tag:o.tag,payload:o.payload,callback:o.callback,next:null},m===null?(d=m=y,c=f):m=m.next=y,l|=v;if(o=o.next,o===null){if(o=i.shared.pending,o===null)break;v=o,o=v.next,v.next=null,i.lastBaseUpdate=v,i.shared.pending=null}}while(!0);if(m===null&&(c=f),i.baseState=c,i.firstBaseUpdate=d,i.lastBaseUpdate=m,t=i.shared.interleaved,t!==null){i=t;do l|=i.lane,i=i.next;while(i!==t)}else a===null&&(i.shared.lanes=0);Yt|=l,e.lanes=l,e.memoizedState=f}}function so(e,t,r){if(e=t.effects,t.effects=null,e!==null)for(t=0;t<e.length;t++){var n=e[t],i=n.callback;if(i!==null){if(n.callback=null,n=r,typeof i!="function")throw Error(F(191,i));i.call(n)}}}var Cn={},et=Dt(Cn),mn=Dt(Cn),gn=Dt(Cn);function Ut(e){if(e===Cn)throw Error(F(174));return e}function Xs(e,t){switch(Q(gn,t),Q(mn,e),Q(et,Cn),e=t.nodeType,e){case 9:case 11:t=(t=t.documentElement)?t.namespaceURI:Ia(null,"");break;default:e=e===8?t.parentNode:t,t=e.namespaceURI||null,e=e.tagName,t=Ia(t,e)}Y(et),Q(et,t)}function kr(){Y(et),Y(mn),Y(gn)}function ad(e){Ut(gn.current);var t=Ut(et.current),r=Ia(t,e.type);t!==r&&(Q(mn,e),Q(et,r))}function Js(e){mn.current===e&&(Y(et),Y(mn))}var Z=Dt(0);function ji(e){for(var t=e;t!==null;){if(t.tag===13){var r=t.memoizedState;if(r!==null&&(r=r.dehydrated,r===null||r.data==="$?"||r.data==="$!"))return t}else if(t.tag===19&&t.memoizedProps.revealOrder!==void 0){if(t.flags&128)return t}else if(t.child!==null){t.child.return=t,t=t.child;continue}if(t===e)break;for(;t.sibling===null;){if(t.return===null||t.return===e)return null;t=t.return}t.sibling.return=t.return,t=t.sibling}return null}var ga=[];function Zs(){for(var e=0;e<ga.length;e++)ga[e]._workInProgressVersionPrimary=null;ga.length=0}var Zn=pt.ReactCurrentDispatcher,va=pt.ReactCurrentBatchConfig,Kt=0,q=null,le=null,de=null,bi=!1,qr=!1,vn=0,df=0;function me(){throw Error(F(321))}function qs(e,t){if(t===null)return!1;for(var r=0;r<t.length&&r<e.length;r++)if(!Ge(e[r],t[r]))return!1;return!0}function el(e,t,r,n,i,a){if(Kt=a,q=t,t.memoizedState=null,t.updateQueue=null,t.lanes=0,Zn.current=e===null||e.memoizedState===null?hf:mf,e=r(n,i),qr){a=0;do{if(qr=!1,vn=0,25<=a)throw Error(F(301));a+=1,de=le=null,t.updateQueue=null,Zn.current=gf,e=r(n,i)}while(qr)}if(Zn.current=ki,t=le!==null&&le.next!==null,Kt=0,de=le=q=null,bi=!1,t)throw Error(F(300));return e}function tl(){var e=vn!==0;return vn=0,e}function Je(){var e={memoizedState:null,baseState:null,baseQueue:null,queue:null,next:null};return de===null?q.memoizedState=de=e:de=de.next=e,de}function Be(){if(le===null){var e=q.alternate;e=e!==null?e.memoizedState:null}else e=le.next;var t=de===null?q.memoizedState:de.next;if(t!==null)de=t,le=e;else{if(e===null)throw Error(F(310));le=e,e={memoizedState:le.memoizedState,baseState:le.baseState,baseQueue:le.baseQueue,queue:le.queue,next:null},de===null?q.memoizedState=de=e:de=de.next=e}return de}function xn(e,t){return typeof t=="function"?t(e):t}function xa(e){var t=Be(),r=t.queue;if(r===null)throw Error(F(311));r.lastRenderedReducer=e;var n=le,i=n.baseQueue,a=r.pending;if(a!==null){if(i!==null){var l=i.next;i.next=a.next,a.next=l}n.baseQueue=i=a,r.pending=null}if(i!==null){a=i.next,n=n.baseState;var o=l=null,c=null,d=a;do{var m=d.lane;if((Kt&m)===m)c!==null&&(c=c.next={lane:0,action:d.action,hasEagerState:d.hasEagerState,eagerState:d.eagerState,next:null}),n=d.hasEagerState?d.eagerState:e(n,d.action);else{var f={lane:m,action:d.action,hasEagerState:d.hasEagerState,eagerState:d.eagerState,next:null};c===null?(o=c=f,l=n):c=c.next=f,q.lanes|=m,Yt|=m}d=d.next}while(d!==null&&d!==a);c===null?l=n:c.next=o,Ge(n,t.memoizedState)||(Ne=!0),t.memoizedState=n,t.baseState=l,t.baseQueue=c,r.lastRenderedState=n}if(e=r.interleaved,e!==null){i=e;do a=i.lane,q.lanes|=a,Yt|=a,i=i.next;while(i!==e)}else i===null&&(r.lanes=0);return[t.memoizedState,r.dispatch]}function ya(e){var t=Be(),r=t.queue;if(r===null)throw Error(F(311));r.lastRenderedReducer=e;var n=r.dispatch,i=r.pending,a=t.memoizedState;if(i!==null){r.pending=null;var l=i=i.next;do a=e(a,l.action),l=l.next;while(l!==i);Ge(a,t.memoizedState)||(Ne=!0),t.memoizedState=a,t.baseQueue===null&&(t.baseState=a),r.lastRenderedState=a}return[a,n]}function sd(){}function ld(e,t){var r=q,n=Be(),i=t(),a=!Ge(n.memoizedState,i);if(a&&(n.memoizedState=i,Ne=!0),n=n.queue,rl(dd.bind(null,r,n,e),[e]),n.getSnapshot!==t||a||de!==null&&de.memoizedState.tag&1){if(r.flags|=2048,yn(9,cd.bind(null,r,n,i,t),void 0,null),ue===null)throw Error(F(349));Kt&30||od(r,t,i)}return i}function od(e,t,r){e.flags|=16384,e={getSnapshot:t,value:r},t=q.updateQueue,t===null?(t={lastEffect:null,stores:null},q.updateQueue=t,t.stores=[e]):(r=t.stores,r===null?t.stores=[e]:r.push(e))}function cd(e,t,r,n){t.value=r,t.getSnapshot=n,ud(t)&&pd(e)}function dd(e,t,r){return r(function(){ud(t)&&pd(e)})}function ud(e){var t=e.getSnapshot;e=e.value;try{var r=t();return!Ge(e,r)}catch{return!0}}function pd(e){var t=dt(e,1);t!==null&&Ye(t,e,1,-1)}function lo(e){var t=Je();return typeof e=="function"&&(e=e()),t.memoizedState=t.baseState=e,e={pending:null,interleaved:null,lanes:0,dispatch:null,lastRenderedReducer:xn,lastRenderedState:e},t.queue=e,e=e.dispatch=ff.bind(null,q,e),[t.memoizedState,e]}function yn(e,t,r,n){return e={tag:e,create:t,destroy:r,deps:n,next:null},t=q.updateQueue,t===null?(t={lastEffect:null,stores:null},q.updateQueue=t,t.lastEffect=e.next=e):(r=t.lastEffect,r===null?t.lastEffect=e.next=e:(n=r.next,r.next=e,e.next=n,t.lastEffect=e)),e}function fd(){return Be().memoizedState}function qn(e,t,r,n){var i=Je();q.flags|=e,i.memoizedState=yn(1|t,r,void 0,n===void 0?null:n)}function Oi(e,t,r,n){var i=Be();n=n===void 0?null:n;var a=void 0;if(le!==null){var l=le.memoizedState;if(a=l.destroy,n!==null&&qs(n,l.deps)){i.memoizedState=yn(t,r,a,n);return}}q.flags|=e,i.memoizedState=yn(1|t,r,a,n)}function oo(e,t){return qn(8390656,8,e,t)}function rl(e,t){return Oi(2048,8,e,t)}function hd(e,t){return Oi(4,2,e,t)}function md(e,t){return Oi(4,4,e,t)}function gd(e,t){if(typeof t=="function")return e=e(),t(e),function(){t(null)};if(t!=null)return e=e(),t.current=e,function(){t.current=null}}function vd(e,t,r){return r=r!=null?r.concat([e]):null,Oi(4,4,gd.bind(null,t,e),r)}function nl(){}function xd(e,t){var r=Be();t=t===void 0?null:t;var n=r.memoizedState;return n!==null&&t!==null&&qs(t,n[1])?n[0]:(r.memoizedState=[e,t],e)}function yd(e,t){var r=Be();t=t===void 0?null:t;var n=r.memoizedState;return n!==null&&t!==null&&qs(t,n[1])?n[0]:(e=e(),r.memoizedState=[e,t],e)}function wd(e,t,r){return Kt&21?(Ge(r,t)||(r=Nc(),q.lanes|=r,Yt|=r,e.baseState=!0),t):(e.baseState&&(e.baseState=!1,Ne=!0),e.memoizedState=r)}function uf(e,t){var r=V;V=r!==0&&4>r?r:4,e(!0);var n=va.transition;va.transition={};try{e(!1),t()}finally{V=r,va.transition=n}}function jd(){return Be().memoizedState}function pf(e,t,r){var n=Pt(e);if(r={lane:n,action:r,hasEagerState:!1,eagerState:null,next:null},bd(e))kd(t,r);else if(r=nd(e,t,r,n),r!==null){var i=we();Ye(r,e,n,i),zd(r,t,n)}}function ff(e,t,r){var n=Pt(e),i={lane:n,action:r,hasEagerState:!1,eagerState:null,next:null};if(bd(e))kd(t,i);else{var a=e.alternate;if(e.lanes===0&&(a===null||a.lanes===0)&&(a=t.lastRenderedReducer,a!==null))try{var l=t.lastRenderedState,o=a(l,r);if(i.hasEagerState=!0,i.eagerState=o,Ge(o,l)){var c=t.interleaved;c===null?(i.next=i,Ys(t)):(i.next=c.next,c.next=i),t.interleaved=i;return}}catch{}finally{}r=nd(e,t,i,n),r!==null&&(i=we(),Ye(r,e,n,i),zd(r,t,n))}}function bd(e){var t=e.alternate;return e===q||t!==null&&t===q}function kd(e,t){qr=bi=!0;var r=e.pending;r===null?t.next=t:(t.next=r.next,r.next=t),e.pending=t}function zd(e,t,r){if(r&4194240){var n=t.lanes;n&=e.pendingLanes,r|=n,t.lanes=r,As(e,r)}}var ki={readContext:Me,useCallback:me,useContext:me,useEffect:me,useImperativeHandle:me,useInsertionEffect:me,useLayoutEffect:me,useMemo:me,useReducer:me,useRef:me,useState:me,useDebugValue:me,useDeferredValue:me,useTransition:me,useMutableSource:me,useSyncExternalStore:me,useId:me,unstable_isNewReconciler:!1},hf={readContext:Me,useCallback:function(e,t){return Je().memoizedState=[e,t===void 0?null:t],e},useContext:Me,useEffect:oo,useImperativeHandle:function(e,t,r){return r=r!=null?r.concat([e]):null,qn(4194308,4,gd.bind(null,t,e),r)},useLayoutEffect:function(e,t){return qn(4194308,4,e,t)},useInsertionEffect:function(e,t){return qn(4,2,e,t)},useMemo:function(e,t){var r=Je();return t=t===void 0?null:t,e=e(),r.memoizedState=[e,t],e},useReducer:function(e,t,r){var n=Je();return t=r!==void 0?r(t):t,n.memoizedState=n.baseState=t,e={pending:null,interleaved:null,lanes:0,dispatch:null,lastRenderedReducer:e,lastRenderedState:t},n.queue=e,e=e.dispatch=pf.bind(null,q,e),[n.memoizedState,e]},useRef:function(e){var t=Je();return e={current:e},t.memoizedState=e},useState:lo,useDebugValue:nl,useDeferredValue:function(e){return Je().memoizedState=e},useTransition:function(){var e=lo(!1),t=e[0];return e=uf.bind(null,e[1]),Je().memoizedState=e,[t,e]},useMutableSource:function(){},useSyncExternalStore:function(e,t,r){var n=q,i=Je();if(X){if(r===void 0)throw Error(F(407));r=r()}else{if(r=t(),ue===null)throw Error(F(349));Kt&30||od(n,t,r)}i.memoizedState=r;var a={value:r,getSnapshot:t};return i.queue=a,oo(dd.bind(null,n,a,e),[e]),n.flags|=2048,yn(9,cd.bind(null,n,a,r,t),void 0,null),r},useId:function(){var e=Je(),t=ue.identifierPrefix;if(X){var r=st,n=at;r=(n&~(1<<32-Ke(n)-1)).toString(32)+r,t=":"+t+"R"+r,r=vn++,0<r&&(t+="H"+r.toString(32)),t+=":"}else r=df++,t=":"+t+"r"+r.toString(32)+":";return e.memoizedState=t},unstable_isNewReconciler:!1},mf={readContext:Me,useCallback:xd,useContext:Me,useEffect:rl,useImperativeHandle:vd,useInsertionEffect:hd,useLayoutEffect:md,useMemo:yd,useReducer:xa,useRef:fd,useState:function(){return xa(xn)},useDebugValue:nl,useDeferredValue:function(e){var t=Be();return wd(t,le.memoizedState,e)},useTransition:function(){var e=xa(xn)[0],t=Be().memoizedState;return[e,t]},useMutableSource:sd,useSyncExternalStore:ld,useId:jd,unstable_isNewReconciler:!1},gf={readContext:Me,useCallback:xd,useContext:Me,useEffect:rl,useImperativeHandle:vd,useInsertionEffect:hd,useLayoutEffect:md,useMemo:yd,useReducer:ya,useRef:fd,useState:function(){return ya(xn)},useDebugValue:nl,useDeferredValue:function(e){var t=Be();return le===null?t.memoizedState=e:wd(t,le.memoizedState,e)},useTransition:function(){var e=ya(xn)[0],t=Be().memoizedState;return[e,t]},useMutableSource:sd,useSyncExternalStore:ld,useId:jd,unstable_isNewReconciler:!1};function Ve(e,t){if(e&&e.defaultProps){t=te({},t),e=e.defaultProps;for(var r in e)t[r]===void 0&&(t[r]=e[r]);return t}return t}function rs(e,t,r,n){t=e.memoizedState,r=r(n,t),r=r==null?t:te({},t,r),e.memoizedState=r,e.lanes===0&&(e.updateQueue.baseState=r)}var Mi={isMounted:function(e){return(e=e._reactInternals)?Jt(e)===e:!1},enqueueSetState:function(e,t,r){e=e._reactInternals;var n=we(),i=Pt(e),a=lt(n,i);a.payload=t,r!=null&&(a.callback=r),t=Et(e,a,i),t!==null&&(Ye(t,e,i,n),Jn(t,e,i))},enqueueReplaceState:function(e,t,r){e=e._reactInternals;var n=we(),i=Pt(e),a=lt(n,i);a.tag=1,a.payload=t,r!=null&&(a.callback=r),t=Et(e,a,i),t!==null&&(Ye(t,e,i,n),Jn(t,e,i))},enqueueForceUpdate:function(e,t){e=e._reactInternals;var r=we(),n=Pt(e),i=lt(r,n);i.tag=2,t!=null&&(i.callback=t),t=Et(e,i,n),t!==null&&(Ye(t,e,n,r),Jn(t,e,n))}};function co(e,t,r,n,i,a,l){return e=e.stateNode,typeof e.shouldComponentUpdate=="function"?e.shouldComponentUpdate(n,a,l):t.prototype&&t.prototype.isPureReactComponent?!un(r,n)||!un(i,a):!0}function Nd(e,t,r){var n=!1,i=At,a=t.contextType;return typeof a=="object"&&a!==null?a=Me(a):(i=Ce(t)?Ht:xe.current,n=t.contextTypes,a=(n=n!=null)?wr(e,i):At),t=new t(r,a),e.memoizedState=t.state!==null&&t.state!==void 0?t.state:null,t.updater=Mi,e.stateNode=t,t._reactInternals=e,n&&(e=e.stateNode,e.__reactInternalMemoizedUnmaskedChildContext=i,e.__reactInternalMemoizedMaskedChildContext=a),t}function uo(e,t,r,n){e=t.state,typeof t.componentWillReceiveProps=="function"&&t.componentWillReceiveProps(r,n),typeof t.UNSAFE_componentWillReceiveProps=="function"&&t.UNSAFE_componentWillReceiveProps(r,n),t.state!==e&&Mi.enqueueReplaceState(t,t.state,null)}function ns(e,t,r,n){var i=e.stateNode;i.props=r,i.state=e.memoizedState,i.refs={},Gs(e);var a=t.contextType;typeof a=="object"&&a!==null?i.context=Me(a):(a=Ce(t)?Ht:xe.current,i.context=wr(e,a)),i.state=e.memoizedState,a=t.getDerivedStateFromProps,typeof a=="function"&&(rs(e,t,a,r),i.state=e.memoizedState),typeof t.getDerivedStateFromProps=="function"||typeof i.getSnapshotBeforeUpdate=="function"||typeof i.UNSAFE_componentWillMount!="function"&&typeof i.componentWillMount!="function"||(t=i.state,typeof i.componentWillMount=="function"&&i.componentWillMount(),typeof i.UNSAFE_componentWillMount=="function"&&i.UNSAFE_componentWillMount(),t!==i.state&&Mi.enqueueReplaceState(i,i.state,null),wi(e,r,i,n),i.state=e.memoizedState),typeof i.componentDidMount=="function"&&(e.flags|=4194308)}function zr(e,t){try{var r="",n=t;do r+=Wu(n),n=n.return;while(n);var i=r}catch(a){i=`
Error generating stack: `+a.message+`
`+a.stack}return{value:e,source:t,stack:i,digest:null}}function wa(e,t,r){return{value:e,source:null,stack:r??null,digest:t??null}}function is(e,t){try{console.error(t.value)}catch(r){setTimeout(function(){throw r})}}var vf=typeof WeakMap=="function"?WeakMap:Map;function Sd(e,t,r){r=lt(-1,r),r.tag=3,r.payload={element:null};var n=t.value;return r.callback=function(){Ni||(Ni=!0,hs=n),is(e,t)},r}function Cd(e,t,r){r=lt(-1,r),r.tag=3;var n=e.type.getDerivedStateFromError;if(typeof n=="function"){var i=t.value;r.payload=function(){return n(i)},r.callback=function(){is(e,t)}}var a=e.stateNode;return a!==null&&typeof a.componentDidCatch=="function"&&(r.callback=function(){is(e,t),typeof n!="function"&&(Ft===null?Ft=new Set([this]):Ft.add(this));var l=t.stack;this.componentDidCatch(t.value,{componentStack:l!==null?l:""})}),r}function po(e,t,r){var n=e.pingCache;if(n===null){n=e.pingCache=new vf;var i=new Set;n.set(t,i)}else i=n.get(t),i===void 0&&(i=new Set,n.set(t,i));i.has(r)||(i.add(r),e=_f.bind(null,e,t,r),t.then(e,e))}function fo(e){do{var t;if((t=e.tag===13)&&(t=e.memoizedState,t=t!==null?t.dehydrated!==null:!0),t)return e;e=e.return}while(e!==null);return null}function ho(e,t,r,n,i){return e.mode&1?(e.flags|=65536,e.lanes=i,e):(e===t?e.flags|=65536:(e.flags|=128,r.flags|=131072,r.flags&=-52805,r.tag===1&&(r.alternate===null?r.tag=17:(t=lt(-1,1),t.tag=2,Et(r,t,1))),r.lanes|=1),e)}var xf=pt.ReactCurrentOwner,Ne=!1;function ye(e,t,r,n){t.child=e===null?rd(t,null,r,n):br(t,e.child,r,n)}function mo(e,t,r,n,i){r=r.render;var a=t.ref;return vr(t,i),n=el(e,t,r,n,a,i),r=tl(),e!==null&&!Ne?(t.updateQueue=e.updateQueue,t.flags&=-2053,e.lanes&=~i,ut(e,t,i)):(X&&r&&Us(t),t.flags|=1,ye(e,t,n,i),t.child)}function go(e,t,r,n,i){if(e===null){var a=r.type;return typeof a=="function"&&!ul(a)&&a.defaultProps===void 0&&r.compare===null&&r.defaultProps===void 0?(t.tag=15,t.type=a,Ed(e,t,a,n,i)):(e=ni(r.type,null,n,t,t.mode,i),e.ref=t.ref,e.return=t,t.child=e)}if(a=e.child,!(e.lanes&i)){var l=a.memoizedProps;if(r=r.compare,r=r!==null?r:un,r(l,n)&&e.ref===t.ref)return ut(e,t,i)}return t.flags|=1,e=_t(a,n),e.ref=t.ref,e.return=t,t.child=e}function Ed(e,t,r,n,i){if(e!==null){var a=e.memoizedProps;if(un(a,n)&&e.ref===t.ref)if(Ne=!1,t.pendingProps=n=a,(e.lanes&i)!==0)e.flags&131072&&(Ne=!0);else return t.lanes=e.lanes,ut(e,t,i)}return as(e,t,r,n,i)}function Fd(e,t,r){var n=t.pendingProps,i=n.children,a=e!==null?e.memoizedState:null;if(n.mode==="hidden")if(!(t.mode&1))t.memoizedState={baseLanes:0,cachePool:null,transitions:null},Q(pr,Pe),Pe|=r;else{if(!(r&1073741824))return e=a!==null?a.baseLanes|r:r,t.lanes=t.childLanes=1073741824,t.memoizedState={baseLanes:e,cachePool:null,transitions:null},t.updateQueue=null,Q(pr,Pe),Pe|=e,null;t.memoizedState={baseLanes:0,cachePool:null,transitions:null},n=a!==null?a.baseLanes:r,Q(pr,Pe),Pe|=n}else a!==null?(n=a.baseLanes|r,t.memoizedState=null):n=r,Q(pr,Pe),Pe|=n;return ye(e,t,i,r),t.child}function Pd(e,t){var r=t.ref;(e===null&&r!==null||e!==null&&e.ref!==r)&&(t.flags|=512,t.flags|=2097152)}function as(e,t,r,n,i){var a=Ce(r)?Ht:xe.current;return a=wr(t,a),vr(t,i),r=el(e,t,r,n,a,i),n=tl(),e!==null&&!Ne?(t.updateQueue=e.updateQueue,t.flags&=-2053,e.lanes&=~i,ut(e,t,i)):(X&&n&&Us(t),t.flags|=1,ye(e,t,r,i),t.child)}function vo(e,t,r,n,i){if(Ce(r)){var a=!0;mi(t)}else a=!1;if(vr(t,i),t.stateNode===null)ei(e,t),Nd(t,r,n),ns(t,r,n,i),n=!0;else if(e===null){var l=t.stateNode,o=t.memoizedProps;l.props=o;var c=l.context,d=r.contextType;typeof d=="object"&&d!==null?d=Me(d):(d=Ce(r)?Ht:xe.current,d=wr(t,d));var m=r.getDerivedStateFromProps,f=typeof m=="function"||typeof l.getSnapshotBeforeUpdate=="function";f||typeof l.UNSAFE_componentWillReceiveProps!="function"&&typeof l.componentWillReceiveProps!="function"||(o!==n||c!==d)&&uo(t,l,n,d),xt=!1;var v=t.memoizedState;l.state=v,wi(t,n,l,i),c=t.memoizedState,o!==n||v!==c||Se.current||xt?(typeof m=="function"&&(rs(t,r,m,n),c=t.memoizedState),(o=xt||co(t,r,o,n,v,c,d))?(f||typeof l.UNSAFE_componentWillMount!="function"&&typeof l.componentWillMount!="function"||(typeof l.componentWillMount=="function"&&l.componentWillMount(),typeof l.UNSAFE_componentWillMount=="function"&&l.UNSAFE_componentWillMount()),typeof l.componentDidMount=="function"&&(t.flags|=4194308)):(typeof l.componentDidMount=="function"&&(t.flags|=4194308),t.memoizedProps=n,t.memoizedState=c),l.props=n,l.state=c,l.context=d,n=o):(typeof l.componentDidMount=="function"&&(t.flags|=4194308),n=!1)}else{l=t.stateNode,id(e,t),o=t.memoizedProps,d=t.type===t.elementType?o:Ve(t.type,o),l.props=d,f=t.pendingProps,v=l.context,c=r.contextType,typeof c=="object"&&c!==null?c=Me(c):(c=Ce(r)?Ht:xe.current,c=wr(t,c));var y=r.getDerivedStateFromProps;(m=typeof y=="function"||typeof l.getSnapshotBeforeUpdate=="function")||typeof l.UNSAFE_componentWillReceiveProps!="function"&&typeof l.componentWillReceiveProps!="function"||(o!==f||v!==c)&&uo(t,l,n,c),xt=!1,v=t.memoizedState,l.state=v,wi(t,n,l,i);var j=t.memoizedState;o!==f||v!==j||Se.current||xt?(typeof y=="function"&&(rs(t,r,y,n),j=t.memoizedState),(d=xt||co(t,r,d,n,v,j,c)||!1)?(m||typeof l.UNSAFE_componentWillUpdate!="function"&&typeof l.componentWillUpdate!="function"||(typeof l.componentWillUpdate=="function"&&l.componentWillUpdate(n,j,c),typeof l.UNSAFE_componentWillUpdate=="function"&&l.UNSAFE_componentWillUpdate(n,j,c)),typeof l.componentDidUpdate=="function"&&(t.flags|=4),typeof l.getSnapshotBeforeUpdate=="function"&&(t.flags|=1024)):(typeof l.componentDidUpdate!="function"||o===e.memoizedProps&&v===e.memoizedState||(t.flags|=4),typeof l.getSnapshotBeforeUpdate!="function"||o===e.memoizedProps&&v===e.memoizedState||(t.flags|=1024),t.memoizedProps=n,t.memoizedState=j),l.props=n,l.state=j,l.context=c,n=d):(typeof l.componentDidUpdate!="function"||o===e.memoizedProps&&v===e.memoizedState||(t.flags|=4),typeof l.getSnapshotBeforeUpdate!="function"||o===e.memoizedProps&&v===e.memoizedState||(t.flags|=1024),n=!1)}return ss(e,t,r,n,a,i)}function ss(e,t,r,n,i,a){Pd(e,t);var l=(t.flags&128)!==0;if(!n&&!l)return i&&to(t,r,!1),ut(e,t,a);n=t.stateNode,xf.current=t;var o=l&&typeof r.getDerivedStateFromError!="function"?null:n.render();return t.flags|=1,e!==null&&l?(t.child=br(t,e.child,null,a),t.child=br(t,null,o,a)):ye(e,t,o,a),t.memoizedState=n.state,i&&to(t,r,!0),t.child}function _d(e){var t=e.stateNode;t.pendingContext?eo(e,t.pendingContext,t.pendingContext!==t.context):t.context&&eo(e,t.context,!1),Xs(e,t.containerInfo)}function xo(e,t,r,n,i){return jr(),Vs(i),t.flags|=256,ye(e,t,r,n),t.child}var ls={dehydrated:null,treeContext:null,retryLane:0};function os(e){return{baseLanes:e,cachePool:null,transitions:null}}function Td(e,t,r){var n=t.pendingProps,i=Z.current,a=!1,l=(t.flags&128)!==0,o;if((o=l)||(o=e!==null&&e.memoizedState===null?!1:(i&2)!==0),o?(a=!0,t.flags&=-129):(e===null||e.memoizedState!==null)&&(i|=1),Q(Z,i&1),e===null)return es(t),e=t.memoizedState,e!==null&&(e=e.dehydrated,e!==null)?(t.mode&1?e.data==="$!"?t.lanes=8:t.lanes=1073741824:t.lanes=1,null):(l=n.children,e=n.fallback,a?(n=t.mode,a=t.child,l={mode:"hidden",children:l},!(n&1)&&a!==null?(a.childLanes=0,a.pendingProps=l):a=Wi(l,n,0,null),e=Vt(e,n,r,null),a.return=t,e.return=t,a.sibling=e,t.child=a,t.child.memoizedState=os(r),t.memoizedState=ls,e):il(t,l));if(i=e.memoizedState,i!==null&&(o=i.dehydrated,o!==null))return yf(e,t,l,n,o,i,r);if(a){a=n.fallback,l=t.mode,i=e.child,o=i.sibling;var c={mode:"hidden",children:n.children};return!(l&1)&&t.child!==i?(n=t.child,n.childLanes=0,n.pendingProps=c,t.deletions=null):(n=_t(i,c),n.subtreeFlags=i.subtreeFlags&14680064),o!==null?a=_t(o,a):(a=Vt(a,l,r,null),a.flags|=2),a.return=t,n.return=t,n.sibling=a,t.child=n,n=a,a=t.child,l=e.child.memoizedState,l=l===null?os(r):{baseLanes:l.baseLanes|r,cachePool:null,transitions:l.transitions},a.memoizedState=l,a.childLanes=e.childLanes&~r,t.memoizedState=ls,n}return a=e.child,e=a.sibling,n=_t(a,{mode:"visible",children:n.children}),!(t.mode&1)&&(n.lanes=r),n.return=t,n.sibling=null,e!==null&&(r=t.deletions,r===null?(t.deletions=[e],t.flags|=16):r.push(e)),t.child=n,t.memoizedState=null,n}function il(e,t){return t=Wi({mode:"visible",children:t},e.mode,0,null),t.return=e,e.child=t}function Un(e,t,r,n){return n!==null&&Vs(n),br(t,e.child,null,r),e=il(t,t.pendingProps.children),e.flags|=2,t.memoizedState=null,e}function yf(e,t,r,n,i,a,l){if(r)return t.flags&256?(t.flags&=-257,n=wa(Error(F(422))),Un(e,t,l,n)):t.memoizedState!==null?(t.child=e.child,t.flags|=128,null):(a=n.fallback,i=t.mode,n=Wi({mode:"visible",children:n.children},i,0,null),a=Vt(a,i,l,null),a.flags|=2,n.return=t,a.return=t,n.sibling=a,t.child=n,t.mode&1&&br(t,e.child,null,l),t.child.memoizedState=os(l),t.memoizedState=ls,a);if(!(t.mode&1))return Un(e,t,l,null);if(i.data==="$!"){if(n=i.nextSibling&&i.nextSibling.dataset,n)var o=n.dgst;return n=o,a=Error(F(419)),n=wa(a,n,void 0),Un(e,t,l,n)}if(o=(l&e.childLanes)!==0,Ne||o){if(n=ue,n!==null){switch(l&-l){case 4:i=2;break;case 16:i=8;break;case 64:case 128:case 256:case 512:case 1024:case 2048:case 4096:case 8192:case 16384:case 32768:case 65536:case 131072:case 262144:case 524288:case 1048576:case 2097152:case 4194304:case 8388608:case 16777216:case 33554432:case 67108864:i=32;break;case 536870912:i=268435456;break;default:i=0}i=i&(n.suspendedLanes|l)?0:i,i!==0&&i!==a.retryLane&&(a.retryLane=i,dt(e,i),Ye(n,e,i,-1))}return dl(),n=wa(Error(F(421))),Un(e,t,l,n)}return i.data==="$?"?(t.flags|=128,t.child=e.child,t=Tf.bind(null,e),i._reactRetry=t,null):(e=a.treeContext,_e=Ct(i.nextSibling),Te=t,X=!0,Qe=null,e!==null&&(De[Le++]=at,De[Le++]=st,De[Le++]=Qt,at=e.id,st=e.overflow,Qt=t),t=il(t,n.children),t.flags|=4096,t)}function yo(e,t,r){e.lanes|=t;var n=e.alternate;n!==null&&(n.lanes|=t),ts(e.return,t,r)}function ja(e,t,r,n,i){var a=e.memoizedState;a===null?e.memoizedState={isBackwards:t,rendering:null,renderingStartTime:0,last:n,tail:r,tailMode:i}:(a.isBackwards=t,a.rendering=null,a.renderingStartTime=0,a.last=n,a.tail=r,a.tailMode=i)}function Rd(e,t,r){var n=t.pendingProps,i=n.revealOrder,a=n.tail;if(ye(e,t,n.children,r),n=Z.current,n&2)n=n&1|2,t.flags|=128;else{if(e!==null&&e.flags&128)e:for(e=t.child;e!==null;){if(e.tag===13)e.memoizedState!==null&&yo(e,r,t);else if(e.tag===19)yo(e,r,t);else if(e.child!==null){e.child.return=e,e=e.child;continue}if(e===t)break e;for(;e.sibling===null;){if(e.return===null||e.return===t)break e;e=e.return}e.sibling.return=e.return,e=e.sibling}n&=1}if(Q(Z,n),!(t.mode&1))t.memoizedState=null;else switch(i){case"forwards":for(r=t.child,i=null;r!==null;)e=r.alternate,e!==null&&ji(e)===null&&(i=r),r=r.sibling;r=i,r===null?(i=t.child,t.child=null):(i=r.sibling,r.sibling=null),ja(t,!1,i,r,a);break;case"backwards":for(r=null,i=t.child,t.child=null;i!==null;){if(e=i.alternate,e!==null&&ji(e)===null){t.child=i;break}e=i.sibling,i.sibling=r,r=i,i=e}ja(t,!0,r,null,a);break;case"together":ja(t,!1,null,null,void 0);break;default:t.memoizedState=null}return t.child}function ei(e,t){!(t.mode&1)&&e!==null&&(e.alternate=null,t.alternate=null,t.flags|=2)}function ut(e,t,r){if(e!==null&&(t.dependencies=e.dependencies),Yt|=t.lanes,!(r&t.childLanes))return null;if(e!==null&&t.child!==e.child)throw Error(F(153));if(t.child!==null){for(e=t.child,r=_t(e,e.pendingProps),t.child=r,r.return=t;e.sibling!==null;)e=e.sibling,r=r.sibling=_t(e,e.pendingProps),r.return=t;r.sibling=null}return t.child}function wf(e,t,r){switch(t.tag){case 3:_d(t),jr();break;case 5:ad(t);break;case 1:Ce(t.type)&&mi(t);break;case 4:Xs(t,t.stateNode.containerInfo);break;case 10:var n=t.type._context,i=t.memoizedProps.value;Q(xi,n._currentValue),n._currentValue=i;break;case 13:if(n=t.memoizedState,n!==null)return n.dehydrated!==null?(Q(Z,Z.current&1),t.flags|=128,null):r&t.child.childLanes?Td(e,t,r):(Q(Z,Z.current&1),e=ut(e,t,r),e!==null?e.sibling:null);Q(Z,Z.current&1);break;case 19:if(n=(r&t.childLanes)!==0,e.flags&128){if(n)return Rd(e,t,r);t.flags|=128}if(i=t.memoizedState,i!==null&&(i.rendering=null,i.tail=null,i.lastEffect=null),Q(Z,Z.current),n)break;return null;case 22:case 23:return t.lanes=0,Fd(e,t,r)}return ut(e,t,r)}var Ad,cs,Id,Dd;Ad=function(e,t){for(var r=t.child;r!==null;){if(r.tag===5||r.tag===6)e.appendChild(r.stateNode);else if(r.tag!==4&&r.child!==null){r.child.return=r,r=r.child;continue}if(r===t)break;for(;r.sibling===null;){if(r.return===null||r.return===t)return;r=r.return}r.sibling.return=r.return,r=r.sibling}};cs=function(){};Id=function(e,t,r,n){var i=e.memoizedProps;if(i!==n){e=t.stateNode,Ut(et.current);var a=null;switch(r){case"input":i=_a(e,i),n=_a(e,n),a=[];break;case"select":i=te({},i,{value:void 0}),n=te({},n,{value:void 0}),a=[];break;case"textarea":i=Aa(e,i),n=Aa(e,n),a=[];break;default:typeof i.onClick!="function"&&typeof n.onClick=="function"&&(e.onclick=fi)}Da(r,n);var l;r=null;for(d in i)if(!n.hasOwnProperty(d)&&i.hasOwnProperty(d)&&i[d]!=null)if(d==="style"){var o=i[d];for(l in o)o.hasOwnProperty(l)&&(r||(r={}),r[l]="")}else d!=="dangerouslySetInnerHTML"&&d!=="children"&&d!=="suppressContentEditableWarning"&&d!=="suppressHydrationWarning"&&d!=="autoFocus"&&(nn.hasOwnProperty(d)?a||(a=[]):(a=a||[]).push(d,null));for(d in n){var c=n[d];if(o=i!=null?i[d]:void 0,n.hasOwnProperty(d)&&c!==o&&(c!=null||o!=null))if(d==="style")if(o){for(l in o)!o.hasOwnProperty(l)||c&&c.hasOwnProperty(l)||(r||(r={}),r[l]="");for(l in c)c.hasOwnProperty(l)&&o[l]!==c[l]&&(r||(r={}),r[l]=c[l])}else r||(a||(a=[]),a.push(d,r)),r=c;else d==="dangerouslySetInnerHTML"?(c=c?c.__html:void 0,o=o?o.__html:void 0,c!=null&&o!==c&&(a=a||[]).push(d,c)):d==="children"?typeof c!="string"&&typeof c!="number"||(a=a||[]).push(d,""+c):d!=="suppressContentEditableWarning"&&d!=="suppressHydrationWarning"&&(nn.hasOwnProperty(d)?(c!=null&&d==="onScroll"&&K("scroll",e),a||o===c||(a=[])):(a=a||[]).push(d,c))}r&&(a=a||[]).push("style",r);var d=a;(t.updateQueue=d)&&(t.flags|=4)}};Dd=function(e,t,r,n){r!==n&&(t.flags|=4)};function Br(e,t){if(!X)switch(e.tailMode){case"hidden":t=e.tail;for(var r=null;t!==null;)t.alternate!==null&&(r=t),t=t.sibling;r===null?e.tail=null:r.sibling=null;break;case"collapsed":r=e.tail;for(var n=null;r!==null;)r.alternate!==null&&(n=r),r=r.sibling;n===null?t||e.tail===null?e.tail=null:e.tail.sibling=null:n.sibling=null}}function ge(e){var t=e.alternate!==null&&e.alternate.child===e.child,r=0,n=0;if(t)for(var i=e.child;i!==null;)r|=i.lanes|i.childLanes,n|=i.subtreeFlags&14680064,n|=i.flags&14680064,i.return=e,i=i.sibling;else for(i=e.child;i!==null;)r|=i.lanes|i.childLanes,n|=i.subtreeFlags,n|=i.flags,i.return=e,i=i.sibling;return e.subtreeFlags|=n,e.childLanes=r,t}function jf(e,t,r){var n=t.pendingProps;switch(Ws(t),t.tag){case 2:case 16:case 15:case 0:case 11:case 7:case 8:case 12:case 9:case 14:return ge(t),null;case 1:return Ce(t.type)&&hi(),ge(t),null;case 3:return n=t.stateNode,kr(),Y(Se),Y(xe),Zs(),n.pendingContext&&(n.context=n.pendingContext,n.pendingContext=null),(e===null||e.child===null)&&(Mn(t)?t.flags|=4:e===null||e.memoizedState.isDehydrated&&!(t.flags&256)||(t.flags|=1024,Qe!==null&&(vs(Qe),Qe=null))),cs(e,t),ge(t),null;case 5:Js(t);var i=Ut(gn.current);if(r=t.type,e!==null&&t.stateNode!=null)Id(e,t,r,n,i),e.ref!==t.ref&&(t.flags|=512,t.flags|=2097152);else{if(!n){if(t.stateNode===null)throw Error(F(166));return ge(t),null}if(e=Ut(et.current),Mn(t)){n=t.stateNode,r=t.type;var a=t.memoizedProps;switch(n[Ze]=t,n[hn]=a,e=(t.mode&1)!==0,r){case"dialog":K("cancel",n),K("close",n);break;case"iframe":case"object":case"embed":K("load",n);break;case"video":case"audio":for(i=0;i<Kr.length;i++)K(Kr[i],n);break;case"source":K("error",n);break;case"img":case"image":case"link":K("error",n),K("load",n);break;case"details":K("toggle",n);break;case"input":Cl(n,a),K("invalid",n);break;case"select":n._wrapperState={wasMultiple:!!a.multiple},K("invalid",n);break;case"textarea":Fl(n,a),K("invalid",n)}Da(r,a),i=null;for(var l in a)if(a.hasOwnProperty(l)){var o=a[l];l==="children"?typeof o=="string"?n.textContent!==o&&(a.suppressHydrationWarning!==!0&&On(n.textContent,o,e),i=["children",o]):typeof o=="number"&&n.textContent!==""+o&&(a.suppressHydrationWarning!==!0&&On(n.textContent,o,e),i=["children",""+o]):nn.hasOwnProperty(l)&&o!=null&&l==="onScroll"&&K("scroll",n)}switch(r){case"input":_n(n),El(n,a,!0);break;case"textarea":_n(n),Pl(n);break;case"select":case"option":break;default:typeof a.onClick=="function"&&(n.onclick=fi)}n=i,t.updateQueue=n,n!==null&&(t.flags|=4)}else{l=i.nodeType===9?i:i.ownerDocument,e==="http://www.w3.org/1999/xhtml"&&(e=dc(r)),e==="http://www.w3.org/1999/xhtml"?r==="script"?(e=l.createElement("div"),e.innerHTML="<script><\/script>",e=e.removeChild(e.firstChild)):typeof n.is=="string"?e=l.createElement(r,{is:n.is}):(e=l.createElement(r),r==="select"&&(l=e,n.multiple?l.multiple=!0:n.size&&(l.size=n.size))):e=l.createElementNS(e,r),e[Ze]=t,e[hn]=n,Ad(e,t,!1,!1),t.stateNode=e;e:{switch(l=La(r,n),r){case"dialog":K("cancel",e),K("close",e),i=n;break;case"iframe":case"object":case"embed":K("load",e),i=n;break;case"video":case"audio":for(i=0;i<Kr.length;i++)K(Kr[i],e);i=n;break;case"source":K("error",e),i=n;break;case"img":case"image":case"link":K("error",e),K("load",e),i=n;break;case"details":K("toggle",e),i=n;break;case"input":Cl(e,n),i=_a(e,n),K("invalid",e);break;case"option":i=n;break;case"select":e._wrapperState={wasMultiple:!!n.multiple},i=te({},n,{value:void 0}),K("invalid",e);break;case"textarea":Fl(e,n),i=Aa(e,n),K("invalid",e);break;default:i=n}Da(r,i),o=i;for(a in o)if(o.hasOwnProperty(a)){var c=o[a];a==="style"?fc(e,c):a==="dangerouslySetInnerHTML"?(c=c?c.__html:void 0,c!=null&&uc(e,c)):a==="children"?typeof c=="string"?(r!=="textarea"||c!=="")&&an(e,c):typeof c=="number"&&an(e,""+c):a!=="suppressContentEditableWarning"&&a!=="suppressHydrationWarning"&&a!=="autoFocus"&&(nn.hasOwnProperty(a)?c!=null&&a==="onScroll"&&K("scroll",e):c!=null&&Es(e,a,c,l))}switch(r){case"input":_n(e),El(e,n,!1);break;case"textarea":_n(e),Pl(e);break;case"option":n.value!=null&&e.setAttribute("value",""+Rt(n.value));break;case"select":e.multiple=!!n.multiple,a=n.value,a!=null?fr(e,!!n.multiple,a,!1):n.defaultValue!=null&&fr(e,!!n.multiple,n.defaultValue,!0);break;default:typeof i.onClick=="function"&&(e.onclick=fi)}switch(r){case"button":case"input":case"select":case"textarea":n=!!n.autoFocus;break e;case"img":n=!0;break e;default:n=!1}}n&&(t.flags|=4)}t.ref!==null&&(t.flags|=512,t.flags|=2097152)}return ge(t),null;case 6:if(e&&t.stateNode!=null)Dd(e,t,e.memoizedProps,n);else{if(typeof n!="string"&&t.stateNode===null)throw Error(F(166));if(r=Ut(gn.current),Ut(et.current),Mn(t)){if(n=t.stateNode,r=t.memoizedProps,n[Ze]=t,(a=n.nodeValue!==r)&&(e=Te,e!==null))switch(e.tag){case 3:On(n.nodeValue,r,(e.mode&1)!==0);break;case 5:e.memoizedProps.suppressHydrationWarning!==!0&&On(n.nodeValue,r,(e.mode&1)!==0)}a&&(t.flags|=4)}else n=(r.nodeType===9?r:r.ownerDocument).createTextNode(n),n[Ze]=t,t.stateNode=n}return ge(t),null;case 13:if(Y(Z),n=t.memoizedState,e===null||e.memoizedState!==null&&e.memoizedState.dehydrated!==null){if(X&&_e!==null&&t.mode&1&&!(t.flags&128))ed(),jr(),t.flags|=98560,a=!1;else if(a=Mn(t),n!==null&&n.dehydrated!==null){if(e===null){if(!a)throw Error(F(318));if(a=t.memoizedState,a=a!==null?a.dehydrated:null,!a)throw Error(F(317));a[Ze]=t}else jr(),!(t.flags&128)&&(t.memoizedState=null),t.flags|=4;ge(t),a=!1}else Qe!==null&&(vs(Qe),Qe=null),a=!0;if(!a)return t.flags&65536?t:null}return t.flags&128?(t.lanes=r,t):(n=n!==null,n!==(e!==null&&e.memoizedState!==null)&&n&&(t.child.flags|=8192,t.mode&1&&(e===null||Z.current&1?oe===0&&(oe=3):dl())),t.updateQueue!==null&&(t.flags|=4),ge(t),null);case 4:return kr(),cs(e,t),e===null&&pn(t.stateNode.containerInfo),ge(t),null;case 10:return Ks(t.type._context),ge(t),null;case 17:return Ce(t.type)&&hi(),ge(t),null;case 19:if(Y(Z),a=t.memoizedState,a===null)return ge(t),null;if(n=(t.flags&128)!==0,l=a.rendering,l===null)if(n)Br(a,!1);else{if(oe!==0||e!==null&&e.flags&128)for(e=t.child;e!==null;){if(l=ji(e),l!==null){for(t.flags|=128,Br(a,!1),n=l.updateQueue,n!==null&&(t.updateQueue=n,t.flags|=4),t.subtreeFlags=0,n=r,r=t.child;r!==null;)a=r,e=n,a.flags&=14680066,l=a.alternate,l===null?(a.childLanes=0,a.lanes=e,a.child=null,a.subtreeFlags=0,a.memoizedProps=null,a.memoizedState=null,a.updateQueue=null,a.dependencies=null,a.stateNode=null):(a.childLanes=l.childLanes,a.lanes=l.lanes,a.child=l.child,a.subtreeFlags=0,a.deletions=null,a.memoizedProps=l.memoizedProps,a.memoizedState=l.memoizedState,a.updateQueue=l.updateQueue,a.type=l.type,e=l.dependencies,a.dependencies=e===null?null:{lanes:e.lanes,firstContext:e.firstContext}),r=r.sibling;return Q(Z,Z.current&1|2),t.child}e=e.sibling}a.tail!==null&&ie()>Nr&&(t.flags|=128,n=!0,Br(a,!1),t.lanes=4194304)}else{if(!n)if(e=ji(l),e!==null){if(t.flags|=128,n=!0,r=e.updateQueue,r!==null&&(t.updateQueue=r,t.flags|=4),Br(a,!0),a.tail===null&&a.tailMode==="hidden"&&!l.alternate&&!X)return ge(t),null}else 2*ie()-a.renderingStartTime>Nr&&r!==1073741824&&(t.flags|=128,n=!0,Br(a,!1),t.lanes=4194304);a.isBackwards?(l.sibling=t.child,t.child=l):(r=a.last,r!==null?r.sibling=l:t.child=l,a.last=l)}return a.tail!==null?(t=a.tail,a.rendering=t,a.tail=t.sibling,a.renderingStartTime=ie(),t.sibling=null,r=Z.current,Q(Z,n?r&1|2:r&1),t):(ge(t),null);case 22:case 23:return cl(),n=t.memoizedState!==null,e!==null&&e.memoizedState!==null!==n&&(t.flags|=8192),n&&t.mode&1?Pe&1073741824&&(ge(t),t.subtreeFlags&6&&(t.flags|=8192)):ge(t),null;case 24:return null;case 25:return null}throw Error(F(156,t.tag))}function bf(e,t){switch(Ws(t),t.tag){case 1:return Ce(t.type)&&hi(),e=t.flags,e&65536?(t.flags=e&-65537|128,t):null;case 3:return kr(),Y(Se),Y(xe),Zs(),e=t.flags,e&65536&&!(e&128)?(t.flags=e&-65537|128,t):null;case 5:return Js(t),null;case 13:if(Y(Z),e=t.memoizedState,e!==null&&e.dehydrated!==null){if(t.alternate===null)throw Error(F(340));jr()}return e=t.flags,e&65536?(t.flags=e&-65537|128,t):null;case 19:return Y(Z),null;case 4:return kr(),null;case 10:return Ks(t.type._context),null;case 22:case 23:return cl(),null;case 24:return null;default:return null}}var Wn=!1,ve=!1,kf=typeof WeakSet=="function"?WeakSet:Set,R=null;function ur(e,t){var r=e.ref;if(r!==null)if(typeof r=="function")try{r(null)}catch(n){re(e,t,n)}else r.current=null}function ds(e,t,r){try{r()}catch(n){re(e,t,n)}}var wo=!1;function zf(e,t){if(Ka=di,e=Bc(),Bs(e)){if("selectionStart"in e)var r={start:e.selectionStart,end:e.selectionEnd};else e:{r=(r=e.ownerDocument)&&r.defaultView||window;var n=r.getSelection&&r.getSelection();if(n&&n.rangeCount!==0){r=n.anchorNode;var i=n.anchorOffset,a=n.focusNode;n=n.focusOffset;try{r.nodeType,a.nodeType}catch{r=null;break e}var l=0,o=-1,c=-1,d=0,m=0,f=e,v=null;t:for(;;){for(var y;f!==r||i!==0&&f.nodeType!==3||(o=l+i),f!==a||n!==0&&f.nodeType!==3||(c=l+n),f.nodeType===3&&(l+=f.nodeValue.length),(y=f.firstChild)!==null;)v=f,f=y;for(;;){if(f===e)break t;if(v===r&&++d===i&&(o=l),v===a&&++m===n&&(c=l),(y=f.nextSibling)!==null)break;f=v,v=f.parentNode}f=y}r=o===-1||c===-1?null:{start:o,end:c}}else r=null}r=r||{start:0,end:0}}else r=null;for(Ya={focusedElem:e,selectionRange:r},di=!1,R=t;R!==null;)if(t=R,e=t.child,(t.subtreeFlags&1028)!==0&&e!==null)e.return=t,R=e;else for(;R!==null;){t=R;try{var j=t.alternate;if(t.flags&1024)switch(t.tag){case 0:case 11:case 15:break;case 1:if(j!==null){var b=j.memoizedProps,k=j.memoizedState,p=t.stateNode,u=p.getSnapshotBeforeUpdate(t.elementType===t.type?b:Ve(t.type,b),k);p.__reactInternalSnapshotBeforeUpdate=u}break;case 3:var h=t.stateNode.containerInfo;h.nodeType===1?h.textContent="":h.nodeType===9&&h.documentElement&&h.removeChild(h.documentElement);break;case 5:case 6:case 4:case 17:break;default:throw Error(F(163))}}catch(x){re(t,t.return,x)}if(e=t.sibling,e!==null){e.return=t.return,R=e;break}R=t.return}return j=wo,wo=!1,j}function en(e,t,r){var n=t.updateQueue;if(n=n!==null?n.lastEffect:null,n!==null){var i=n=n.next;do{if((i.tag&e)===e){var a=i.destroy;i.destroy=void 0,a!==void 0&&ds(t,r,a)}i=i.next}while(i!==n)}}function Bi(e,t){if(t=t.updateQueue,t=t!==null?t.lastEffect:null,t!==null){var r=t=t.next;do{if((r.tag&e)===e){var n=r.create;r.destroy=n()}r=r.next}while(r!==t)}}function us(e){var t=e.ref;if(t!==null){var r=e.stateNode;switch(e.tag){case 5:e=r;break;default:e=r}typeof t=="function"?t(e):t.current=e}}function Ld(e){var t=e.alternate;t!==null&&(e.alternate=null,Ld(t)),e.child=null,e.deletions=null,e.sibling=null,e.tag===5&&(t=e.stateNode,t!==null&&(delete t[Ze],delete t[hn],delete t[Ja],delete t[sf],delete t[lf])),e.stateNode=null,e.return=null,e.dependencies=null,e.memoizedProps=null,e.memoizedState=null,e.pendingProps=null,e.stateNode=null,e.updateQueue=null}function $d(e){return e.tag===5||e.tag===3||e.tag===4}function jo(e){e:for(;;){for(;e.sibling===null;){if(e.return===null||$d(e.return))return null;e=e.return}for(e.sibling.return=e.return,e=e.sibling;e.tag!==5&&e.tag!==6&&e.tag!==18;){if(e.flags&2||e.child===null||e.tag===4)continue e;e.child.return=e,e=e.child}if(!(e.flags&2))return e.stateNode}}function ps(e,t,r){var n=e.tag;if(n===5||n===6)e=e.stateNode,t?r.nodeType===8?r.parentNode.insertBefore(e,t):r.insertBefore(e,t):(r.nodeType===8?(t=r.parentNode,t.insertBefore(e,r)):(t=r,t.appendChild(e)),r=r._reactRootContainer,r!=null||t.onclick!==null||(t.onclick=fi));else if(n!==4&&(e=e.child,e!==null))for(ps(e,t,r),e=e.sibling;e!==null;)ps(e,t,r),e=e.sibling}function fs(e,t,r){var n=e.tag;if(n===5||n===6)e=e.stateNode,t?r.insertBefore(e,t):r.appendChild(e);else if(n!==4&&(e=e.child,e!==null))for(fs(e,t,r),e=e.sibling;e!==null;)fs(e,t,r),e=e.sibling}var pe=null,He=!1;function gt(e,t,r){for(r=r.child;r!==null;)Od(e,t,r),r=r.sibling}function Od(e,t,r){if(qe&&typeof qe.onCommitFiberUnmount=="function")try{qe.onCommitFiberUnmount(Ri,r)}catch{}switch(r.tag){case 5:ve||ur(r,t);case 6:var n=pe,i=He;pe=null,gt(e,t,r),pe=n,He=i,pe!==null&&(He?(e=pe,r=r.stateNode,e.nodeType===8?e.parentNode.removeChild(r):e.removeChild(r)):pe.removeChild(r.stateNode));break;case 18:pe!==null&&(He?(e=pe,r=r.stateNode,e.nodeType===8?ha(e.parentNode,r):e.nodeType===1&&ha(e,r),cn(e)):ha(pe,r.stateNode));break;case 4:n=pe,i=He,pe=r.stateNode.containerInfo,He=!0,gt(e,t,r),pe=n,He=i;break;case 0:case 11:case 14:case 15:if(!ve&&(n=r.updateQueue,n!==null&&(n=n.lastEffect,n!==null))){i=n=n.next;do{var a=i,l=a.destroy;a=a.tag,l!==void 0&&(a&2||a&4)&&ds(r,t,l),i=i.next}while(i!==n)}gt(e,t,r);break;case 1:if(!ve&&(ur(r,t),n=r.stateNode,typeof n.componentWillUnmount=="function"))try{n.props=r.memoizedProps,n.state=r.memoizedState,n.componentWillUnmount()}catch(o){re(r,t,o)}gt(e,t,r);break;case 21:gt(e,t,r);break;case 22:r.mode&1?(ve=(n=ve)||r.memoizedState!==null,gt(e,t,r),ve=n):gt(e,t,r);break;default:gt(e,t,r)}}function bo(e){var t=e.updateQueue;if(t!==null){e.updateQueue=null;var r=e.stateNode;r===null&&(r=e.stateNode=new kf),t.forEach(function(n){var i=Rf.bind(null,e,n);r.has(n)||(r.add(n),n.then(i,i))})}}function We(e,t){var r=t.deletions;if(r!==null)for(var n=0;n<r.length;n++){var i=r[n];try{var a=e,l=t,o=l;e:for(;o!==null;){switch(o.tag){case 5:pe=o.stateNode,He=!1;break e;case 3:pe=o.stateNode.containerInfo,He=!0;break e;case 4:pe=o.stateNode.containerInfo,He=!0;break e}o=o.return}if(pe===null)throw Error(F(160));Od(a,l,i),pe=null,He=!1;var c=i.alternate;c!==null&&(c.return=null),i.return=null}catch(d){re(i,t,d)}}if(t.subtreeFlags&12854)for(t=t.child;t!==null;)Md(t,e),t=t.sibling}function Md(e,t){var r=e.alternate,n=e.flags;switch(e.tag){case 0:case 11:case 14:case 15:if(We(t,e),Xe(e),n&4){try{en(3,e,e.return),Bi(3,e)}catch(b){re(e,e.return,b)}try{en(5,e,e.return)}catch(b){re(e,e.return,b)}}break;case 1:We(t,e),Xe(e),n&512&&r!==null&&ur(r,r.return);break;case 5:if(We(t,e),Xe(e),n&512&&r!==null&&ur(r,r.return),e.flags&32){var i=e.stateNode;try{an(i,"")}catch(b){re(e,e.return,b)}}if(n&4&&(i=e.stateNode,i!=null)){var a=e.memoizedProps,l=r!==null?r.memoizedProps:a,o=e.type,c=e.updateQueue;if(e.updateQueue=null,c!==null)try{o==="input"&&a.type==="radio"&&a.name!=null&&oc(i,a),La(o,l);var d=La(o,a);for(l=0;l<c.length;l+=2){var m=c[l],f=c[l+1];m==="style"?fc(i,f):m==="dangerouslySetInnerHTML"?uc(i,f):m==="children"?an(i,f):Es(i,m,f,d)}switch(o){case"input":Ta(i,a);break;case"textarea":cc(i,a);break;case"select":var v=i._wrapperState.wasMultiple;i._wrapperState.wasMultiple=!!a.multiple;var y=a.value;y!=null?fr(i,!!a.multiple,y,!1):v!==!!a.multiple&&(a.defaultValue!=null?fr(i,!!a.multiple,a.defaultValue,!0):fr(i,!!a.multiple,a.multiple?[]:"",!1))}i[hn]=a}catch(b){re(e,e.return,b)}}break;case 6:if(We(t,e),Xe(e),n&4){if(e.stateNode===null)throw Error(F(162));i=e.stateNode,a=e.memoizedProps;try{i.nodeValue=a}catch(b){re(e,e.return,b)}}break;case 3:if(We(t,e),Xe(e),n&4&&r!==null&&r.memoizedState.isDehydrated)try{cn(t.containerInfo)}catch(b){re(e,e.return,b)}break;case 4:We(t,e),Xe(e);break;case 13:We(t,e),Xe(e),i=e.child,i.flags&8192&&(a=i.memoizedState!==null,i.stateNode.isHidden=a,!a||i.alternate!==null&&i.alternate.memoizedState!==null||(ll=ie())),n&4&&bo(e);break;case 22:if(m=r!==null&&r.memoizedState!==null,e.mode&1?(ve=(d=ve)||m,We(t,e),ve=d):We(t,e),Xe(e),n&8192){if(d=e.memoizedState!==null,(e.stateNode.isHidden=d)&&!m&&e.mode&1)for(R=e,m=e.child;m!==null;){for(f=R=m;R!==null;){switch(v=R,y=v.child,v.tag){case 0:case 11:case 14:case 15:en(4,v,v.return);break;case 1:ur(v,v.return);var j=v.stateNode;if(typeof j.componentWillUnmount=="function"){n=v,r=v.return;try{t=n,j.props=t.memoizedProps,j.state=t.memoizedState,j.componentWillUnmount()}catch(b){re(n,r,b)}}break;case 5:ur(v,v.return);break;case 22:if(v.memoizedState!==null){zo(f);continue}}y!==null?(y.return=v,R=y):zo(f)}m=m.sibling}e:for(m=null,f=e;;){if(f.tag===5){if(m===null){m=f;try{i=f.stateNode,d?(a=i.style,typeof a.setProperty=="function"?a.setProperty("display","none","important"):a.display="none"):(o=f.stateNode,c=f.memoizedProps.style,l=c!=null&&c.hasOwnProperty("display")?c.display:null,o.style.display=pc("display",l))}catch(b){re(e,e.return,b)}}}else if(f.tag===6){if(m===null)try{f.stateNode.nodeValue=d?"":f.memoizedProps}catch(b){re(e,e.return,b)}}else if((f.tag!==22&&f.tag!==23||f.memoizedState===null||f===e)&&f.child!==null){f.child.return=f,f=f.child;continue}if(f===e)break e;for(;f.sibling===null;){if(f.return===null||f.return===e)break e;m===f&&(m=null),f=f.return}m===f&&(m=null),f.sibling.return=f.return,f=f.sibling}}break;case 19:We(t,e),Xe(e),n&4&&bo(e);break;case 21:break;default:We(t,e),Xe(e)}}function Xe(e){var t=e.flags;if(t&2){try{e:{for(var r=e.return;r!==null;){if($d(r)){var n=r;break e}r=r.return}throw Error(F(160))}switch(n.tag){case 5:var i=n.stateNode;n.flags&32&&(an(i,""),n.flags&=-33);var a=jo(e);fs(e,a,i);break;case 3:case 4:var l=n.stateNode.containerInfo,o=jo(e);ps(e,o,l);break;default:throw Error(F(161))}}catch(c){re(e,e.return,c)}e.flags&=-3}t&4096&&(e.flags&=-4097)}function Nf(e,t,r){R=e,Bd(e)}function Bd(e,t,r){for(var n=(e.mode&1)!==0;R!==null;){var i=R,a=i.child;if(i.tag===22&&n){var l=i.memoizedState!==null||Wn;if(!l){var o=i.alternate,c=o!==null&&o.memoizedState!==null||ve;o=Wn;var d=ve;if(Wn=l,(ve=c)&&!d)for(R=i;R!==null;)l=R,c=l.child,l.tag===22&&l.memoizedState!==null?No(i):c!==null?(c.return=l,R=c):No(i);for(;a!==null;)R=a,Bd(a),a=a.sibling;R=i,Wn=o,ve=d}ko(e)}else i.subtreeFlags&8772&&a!==null?(a.return=i,R=a):ko(e)}}function ko(e){for(;R!==null;){var t=R;if(t.flags&8772){var r=t.alternate;try{if(t.flags&8772)switch(t.tag){case 0:case 11:case 15:ve||Bi(5,t);break;case 1:var n=t.stateNode;if(t.flags&4&&!ve)if(r===null)n.componentDidMount();else{var i=t.elementType===t.type?r.memoizedProps:Ve(t.type,r.memoizedProps);n.componentDidUpdate(i,r.memoizedState,n.__reactInternalSnapshotBeforeUpdate)}var a=t.updateQueue;a!==null&&so(t,a,n);break;case 3:var l=t.updateQueue;if(l!==null){if(r=null,t.child!==null)switch(t.child.tag){case 5:r=t.child.stateNode;break;case 1:r=t.child.stateNode}so(t,l,r)}break;case 5:var o=t.stateNode;if(r===null&&t.flags&4){r=o;var c=t.memoizedProps;switch(t.type){case"button":case"input":case"select":case"textarea":c.autoFocus&&r.focus();break;case"img":c.src&&(r.src=c.src)}}break;case 6:break;case 4:break;case 12:break;case 13:if(t.memoizedState===null){var d=t.alternate;if(d!==null){var m=d.memoizedState;if(m!==null){var f=m.dehydrated;f!==null&&cn(f)}}}break;case 19:case 17:case 21:case 22:case 23:case 25:break;default:throw Error(F(163))}ve||t.flags&512&&us(t)}catch(v){re(t,t.return,v)}}if(t===e){R=null;break}if(r=t.sibling,r!==null){r.return=t.return,R=r;break}R=t.return}}function zo(e){for(;R!==null;){var t=R;if(t===e){R=null;break}var r=t.sibling;if(r!==null){r.return=t.return,R=r;break}R=t.return}}function No(e){for(;R!==null;){var t=R;try{switch(t.tag){case 0:case 11:case 15:var r=t.return;try{Bi(4,t)}catch(c){re(t,r,c)}break;case 1:var n=t.stateNode;if(typeof n.componentDidMount=="function"){var i=t.return;try{n.componentDidMount()}catch(c){re(t,i,c)}}var a=t.return;try{us(t)}catch(c){re(t,a,c)}break;case 5:var l=t.return;try{us(t)}catch(c){re(t,l,c)}}}catch(c){re(t,t.return,c)}if(t===e){R=null;break}var o=t.sibling;if(o!==null){o.return=t.return,R=o;break}R=t.return}}var Sf=Math.ceil,zi=pt.ReactCurrentDispatcher,al=pt.ReactCurrentOwner,Oe=pt.ReactCurrentBatchConfig,W=0,ue=null,se=null,fe=0,Pe=0,pr=Dt(0),oe=0,wn=null,Yt=0,Ui=0,sl=0,tn=null,ze=null,ll=0,Nr=1/0,nt=null,Ni=!1,hs=null,Ft=null,Vn=!1,bt=null,Si=0,rn=0,ms=null,ti=-1,ri=0;function we(){return W&6?ie():ti!==-1?ti:ti=ie()}function Pt(e){return e.mode&1?W&2&&fe!==0?fe&-fe:cf.transition!==null?(ri===0&&(ri=Nc()),ri):(e=V,e!==0||(e=window.event,e=e===void 0?16:Tc(e.type)),e):1}function Ye(e,t,r,n){if(50<rn)throw rn=0,ms=null,Error(F(185));zn(e,r,n),(!(W&2)||e!==ue)&&(e===ue&&(!(W&2)&&(Ui|=r),oe===4&&wt(e,fe)),Ee(e,n),r===1&&W===0&&!(t.mode&1)&&(Nr=ie()+500,$i&&Lt()))}function Ee(e,t){var r=e.callbackNode;op(e,t);var n=ci(e,e===ue?fe:0);if(n===0)r!==null&&Rl(r),e.callbackNode=null,e.callbackPriority=0;else if(t=n&-n,e.callbackPriority!==t){if(r!=null&&Rl(r),t===1)e.tag===0?of(So.bind(null,e)):Jc(So.bind(null,e)),nf(function(){!(W&6)&&Lt()}),r=null;else{switch(Sc(n)){case 1:r=Rs;break;case 4:r=kc;break;case 16:r=oi;break;case 536870912:r=zc;break;default:r=oi}r=Gd(r,Ud.bind(null,e))}e.callbackPriority=t,e.callbackNode=r}}function Ud(e,t){if(ti=-1,ri=0,W&6)throw Error(F(327));var r=e.callbackNode;if(xr()&&e.callbackNode!==r)return null;var n=ci(e,e===ue?fe:0);if(n===0)return null;if(n&30||n&e.expiredLanes||t)t=Ci(e,n);else{t=n;var i=W;W|=2;var a=Vd();(ue!==e||fe!==t)&&(nt=null,Nr=ie()+500,Wt(e,t));do try{Ff();break}catch(o){Wd(e,o)}while(!0);Qs(),zi.current=a,W=i,se!==null?t=0:(ue=null,fe=0,t=oe)}if(t!==0){if(t===2&&(i=Ua(e),i!==0&&(n=i,t=gs(e,i))),t===1)throw r=wn,Wt(e,0),wt(e,n),Ee(e,ie()),r;if(t===6)wt(e,n);else{if(i=e.current.alternate,!(n&30)&&!Cf(i)&&(t=Ci(e,n),t===2&&(a=Ua(e),a!==0&&(n=a,t=gs(e,a))),t===1))throw r=wn,Wt(e,0),wt(e,n),Ee(e,ie()),r;switch(e.finishedWork=i,e.finishedLanes=n,t){case 0:case 1:throw Error(F(345));case 2:Ot(e,ze,nt);break;case 3:if(wt(e,n),(n&130023424)===n&&(t=ll+500-ie(),10<t)){if(ci(e,0)!==0)break;if(i=e.suspendedLanes,(i&n)!==n){we(),e.pingedLanes|=e.suspendedLanes&i;break}e.timeoutHandle=Xa(Ot.bind(null,e,ze,nt),t);break}Ot(e,ze,nt);break;case 4:if(wt(e,n),(n&4194240)===n)break;for(t=e.eventTimes,i=-1;0<n;){var l=31-Ke(n);a=1<<l,l=t[l],l>i&&(i=l),n&=~a}if(n=i,n=ie()-n,n=(120>n?120:480>n?480:1080>n?1080:1920>n?1920:3e3>n?3e3:4320>n?4320:1960*Sf(n/1960))-n,10<n){e.timeoutHandle=Xa(Ot.bind(null,e,ze,nt),n);break}Ot(e,ze,nt);break;case 5:Ot(e,ze,nt);break;default:throw Error(F(329))}}}return Ee(e,ie()),e.callbackNode===r?Ud.bind(null,e):null}function gs(e,t){var r=tn;return e.current.memoizedState.isDehydrated&&(Wt(e,t).flags|=256),e=Ci(e,t),e!==2&&(t=ze,ze=r,t!==null&&vs(t)),e}function vs(e){ze===null?ze=e:ze.push.apply(ze,e)}function Cf(e){for(var t=e;;){if(t.flags&16384){var r=t.updateQueue;if(r!==null&&(r=r.stores,r!==null))for(var n=0;n<r.length;n++){var i=r[n],a=i.getSnapshot;i=i.value;try{if(!Ge(a(),i))return!1}catch{return!1}}}if(r=t.child,t.subtreeFlags&16384&&r!==null)r.return=t,t=r;else{if(t===e)break;for(;t.sibling===null;){if(t.return===null||t.return===e)return!0;t=t.return}t.sibling.return=t.return,t=t.sibling}}return!0}function wt(e,t){for(t&=~sl,t&=~Ui,e.suspendedLanes|=t,e.pingedLanes&=~t,e=e.expirationTimes;0<t;){var r=31-Ke(t),n=1<<r;e[r]=-1,t&=~n}}function So(e){if(W&6)throw Error(F(327));xr();var t=ci(e,0);if(!(t&1))return Ee(e,ie()),null;var r=Ci(e,t);if(e.tag!==0&&r===2){var n=Ua(e);n!==0&&(t=n,r=gs(e,n))}if(r===1)throw r=wn,Wt(e,0),wt(e,t),Ee(e,ie()),r;if(r===6)throw Error(F(345));return e.finishedWork=e.current.alternate,e.finishedLanes=t,Ot(e,ze,nt),Ee(e,ie()),null}function ol(e,t){var r=W;W|=1;try{return e(t)}finally{W=r,W===0&&(Nr=ie()+500,$i&&Lt())}}function Gt(e){bt!==null&&bt.tag===0&&!(W&6)&&xr();var t=W;W|=1;var r=Oe.transition,n=V;try{if(Oe.transition=null,V=1,e)return e()}finally{V=n,Oe.transition=r,W=t,!(W&6)&&Lt()}}function cl(){Pe=pr.current,Y(pr)}function Wt(e,t){e.finishedWork=null,e.finishedLanes=0;var r=e.timeoutHandle;if(r!==-1&&(e.timeoutHandle=-1,rf(r)),se!==null)for(r=se.return;r!==null;){var n=r;switch(Ws(n),n.tag){case 1:n=n.type.childContextTypes,n!=null&&hi();break;case 3:kr(),Y(Se),Y(xe),Zs();break;case 5:Js(n);break;case 4:kr();break;case 13:Y(Z);break;case 19:Y(Z);break;case 10:Ks(n.type._context);break;case 22:case 23:cl()}r=r.return}if(ue=e,se=e=_t(e.current,null),fe=Pe=t,oe=0,wn=null,sl=Ui=Yt=0,ze=tn=null,Bt!==null){for(t=0;t<Bt.length;t++)if(r=Bt[t],n=r.interleaved,n!==null){r.interleaved=null;var i=n.next,a=r.pending;if(a!==null){var l=a.next;a.next=i,n.next=l}r.pending=n}Bt=null}return e}function Wd(e,t){do{var r=se;try{if(Qs(),Zn.current=ki,bi){for(var n=q.memoizedState;n!==null;){var i=n.queue;i!==null&&(i.pending=null),n=n.next}bi=!1}if(Kt=0,de=le=q=null,qr=!1,vn=0,al.current=null,r===null||r.return===null){oe=1,wn=t,se=null;break}e:{var a=e,l=r.return,o=r,c=t;if(t=fe,o.flags|=32768,c!==null&&typeof c=="object"&&typeof c.then=="function"){var d=c,m=o,f=m.tag;if(!(m.mode&1)&&(f===0||f===11||f===15)){var v=m.alternate;v?(m.updateQueue=v.updateQueue,m.memoizedState=v.memoizedState,m.lanes=v.lanes):(m.updateQueue=null,m.memoizedState=null)}var y=fo(l);if(y!==null){y.flags&=-257,ho(y,l,o,a,t),y.mode&1&&po(a,d,t),t=y,c=d;var j=t.updateQueue;if(j===null){var b=new Set;b.add(c),t.updateQueue=b}else j.add(c);break e}else{if(!(t&1)){po(a,d,t),dl();break e}c=Error(F(426))}}else if(X&&o.mode&1){var k=fo(l);if(k!==null){!(k.flags&65536)&&(k.flags|=256),ho(k,l,o,a,t),Vs(zr(c,o));break e}}a=c=zr(c,o),oe!==4&&(oe=2),tn===null?tn=[a]:tn.push(a),a=l;do{switch(a.tag){case 3:a.flags|=65536,t&=-t,a.lanes|=t;var p=Sd(a,c,t);ao(a,p);break e;case 1:o=c;var u=a.type,h=a.stateNode;if(!(a.flags&128)&&(typeof u.getDerivedStateFromError=="function"||h!==null&&typeof h.componentDidCatch=="function"&&(Ft===null||!Ft.has(h)))){a.flags|=65536,t&=-t,a.lanes|=t;var x=Cd(a,o,t);ao(a,x);break e}}a=a.return}while(a!==null)}Qd(r)}catch(w){t=w,se===r&&r!==null&&(se=r=r.return);continue}break}while(!0)}function Vd(){var e=zi.current;return zi.current=ki,e===null?ki:e}function dl(){(oe===0||oe===3||oe===2)&&(oe=4),ue===null||!(Yt&268435455)&&!(Ui&268435455)||wt(ue,fe)}function Ci(e,t){var r=W;W|=2;var n=Vd();(ue!==e||fe!==t)&&(nt=null,Wt(e,t));do try{Ef();break}catch(i){Wd(e,i)}while(!0);if(Qs(),W=r,zi.current=n,se!==null)throw Error(F(261));return ue=null,fe=0,oe}function Ef(){for(;se!==null;)Hd(se)}function Ff(){for(;se!==null&&!qu();)Hd(se)}function Hd(e){var t=Yd(e.alternate,e,Pe);e.memoizedProps=e.pendingProps,t===null?Qd(e):se=t,al.current=null}function Qd(e){var t=e;do{var r=t.alternate;if(e=t.return,t.flags&32768){if(r=bf(r,t),r!==null){r.flags&=32767,se=r;return}if(e!==null)e.flags|=32768,e.subtreeFlags=0,e.deletions=null;else{oe=6,se=null;return}}else if(r=jf(r,t,Pe),r!==null){se=r;return}if(t=t.sibling,t!==null){se=t;return}se=t=e}while(t!==null);oe===0&&(oe=5)}function Ot(e,t,r){var n=V,i=Oe.transition;try{Oe.transition=null,V=1,Pf(e,t,r,n)}finally{Oe.transition=i,V=n}return null}function Pf(e,t,r,n){do xr();while(bt!==null);if(W&6)throw Error(F(327));r=e.finishedWork;var i=e.finishedLanes;if(r===null)return null;if(e.finishedWork=null,e.finishedLanes=0,r===e.current)throw Error(F(177));e.callbackNode=null,e.callbackPriority=0;var a=r.lanes|r.childLanes;if(cp(e,a),e===ue&&(se=ue=null,fe=0),!(r.subtreeFlags&2064)&&!(r.flags&2064)||Vn||(Vn=!0,Gd(oi,function(){return xr(),null})),a=(r.flags&15990)!==0,r.subtreeFlags&15990||a){a=Oe.transition,Oe.transition=null;var l=V;V=1;var o=W;W|=4,al.current=null,zf(e,r),Md(r,e),Gp(Ya),di=!!Ka,Ya=Ka=null,e.current=r,Nf(r),ep(),W=o,V=l,Oe.transition=a}else e.current=r;if(Vn&&(Vn=!1,bt=e,Si=i),a=e.pendingLanes,a===0&&(Ft=null),np(r.stateNode),Ee(e,ie()),t!==null)for(n=e.onRecoverableError,r=0;r<t.length;r++)i=t[r],n(i.value,{componentStack:i.stack,digest:i.digest});if(Ni)throw Ni=!1,e=hs,hs=null,e;return Si&1&&e.tag!==0&&xr(),a=e.pendingLanes,a&1?e===ms?rn++:(rn=0,ms=e):rn=0,Lt(),null}function xr(){if(bt!==null){var e=Sc(Si),t=Oe.transition,r=V;try{if(Oe.transition=null,V=16>e?16:e,bt===null)var n=!1;else{if(e=bt,bt=null,Si=0,W&6)throw Error(F(331));var i=W;for(W|=4,R=e.current;R!==null;){var a=R,l=a.child;if(R.flags&16){var o=a.deletions;if(o!==null){for(var c=0;c<o.length;c++){var d=o[c];for(R=d;R!==null;){var m=R;switch(m.tag){case 0:case 11:case 15:en(8,m,a)}var f=m.child;if(f!==null)f.return=m,R=f;else for(;R!==null;){m=R;var v=m.sibling,y=m.return;if(Ld(m),m===d){R=null;break}if(v!==null){v.return=y,R=v;break}R=y}}}var j=a.alternate;if(j!==null){var b=j.child;if(b!==null){j.child=null;do{var k=b.sibling;b.sibling=null,b=k}while(b!==null)}}R=a}}if(a.subtreeFlags&2064&&l!==null)l.return=a,R=l;else e:for(;R!==null;){if(a=R,a.flags&2048)switch(a.tag){case 0:case 11:case 15:en(9,a,a.return)}var p=a.sibling;if(p!==null){p.return=a.return,R=p;break e}R=a.return}}var u=e.current;for(R=u;R!==null;){l=R;var h=l.child;if(l.subtreeFlags&2064&&h!==null)h.return=l,R=h;else e:for(l=u;R!==null;){if(o=R,o.flags&2048)try{switch(o.tag){case 0:case 11:case 15:Bi(9,o)}}catch(w){re(o,o.return,w)}if(o===l){R=null;break e}var x=o.sibling;if(x!==null){x.return=o.return,R=x;break e}R=o.return}}if(W=i,Lt(),qe&&typeof qe.onPostCommitFiberRoot=="function")try{qe.onPostCommitFiberRoot(Ri,e)}catch{}n=!0}return n}finally{V=r,Oe.transition=t}}return!1}function Co(e,t,r){t=zr(r,t),t=Sd(e,t,1),e=Et(e,t,1),t=we(),e!==null&&(zn(e,1,t),Ee(e,t))}function re(e,t,r){if(e.tag===3)Co(e,e,r);else for(;t!==null;){if(t.tag===3){Co(t,e,r);break}else if(t.tag===1){var n=t.stateNode;if(typeof t.type.getDerivedStateFromError=="function"||typeof n.componentDidCatch=="function"&&(Ft===null||!Ft.has(n))){e=zr(r,e),e=Cd(t,e,1),t=Et(t,e,1),e=we(),t!==null&&(zn(t,1,e),Ee(t,e));break}}t=t.return}}function _f(e,t,r){var n=e.pingCache;n!==null&&n.delete(t),t=we(),e.pingedLanes|=e.suspendedLanes&r,ue===e&&(fe&r)===r&&(oe===4||oe===3&&(fe&130023424)===fe&&500>ie()-ll?Wt(e,0):sl|=r),Ee(e,t)}function Kd(e,t){t===0&&(e.mode&1?(t=An,An<<=1,!(An&130023424)&&(An=4194304)):t=1);var r=we();e=dt(e,t),e!==null&&(zn(e,t,r),Ee(e,r))}function Tf(e){var t=e.memoizedState,r=0;t!==null&&(r=t.retryLane),Kd(e,r)}function Rf(e,t){var r=0;switch(e.tag){case 13:var n=e.stateNode,i=e.memoizedState;i!==null&&(r=i.retryLane);break;case 19:n=e.stateNode;break;default:throw Error(F(314))}n!==null&&n.delete(t),Kd(e,r)}var Yd;Yd=function(e,t,r){if(e!==null)if(e.memoizedProps!==t.pendingProps||Se.current)Ne=!0;else{if(!(e.lanes&r)&&!(t.flags&128))return Ne=!1,wf(e,t,r);Ne=!!(e.flags&131072)}else Ne=!1,X&&t.flags&1048576&&Zc(t,vi,t.index);switch(t.lanes=0,t.tag){case 2:var n=t.type;ei(e,t),e=t.pendingProps;var i=wr(t,xe.current);vr(t,r),i=el(null,t,n,e,i,r);var a=tl();return t.flags|=1,typeof i=="object"&&i!==null&&typeof i.render=="function"&&i.$$typeof===void 0?(t.tag=1,t.memoizedState=null,t.updateQueue=null,Ce(n)?(a=!0,mi(t)):a=!1,t.memoizedState=i.state!==null&&i.state!==void 0?i.state:null,Gs(t),i.updater=Mi,t.stateNode=i,i._reactInternals=t,ns(t,n,e,r),t=ss(null,t,n,!0,a,r)):(t.tag=0,X&&a&&Us(t),ye(null,t,i,r),t=t.child),t;case 16:n=t.elementType;e:{switch(ei(e,t),e=t.pendingProps,i=n._init,n=i(n._payload),t.type=n,i=t.tag=If(n),e=Ve(n,e),i){case 0:t=as(null,t,n,e,r);break e;case 1:t=vo(null,t,n,e,r);break e;case 11:t=mo(null,t,n,e,r);break e;case 14:t=go(null,t,n,Ve(n.type,e),r);break e}throw Error(F(306,n,""))}return t;case 0:return n=t.type,i=t.pendingProps,i=t.elementType===n?i:Ve(n,i),as(e,t,n,i,r);case 1:return n=t.type,i=t.pendingProps,i=t.elementType===n?i:Ve(n,i),vo(e,t,n,i,r);case 3:e:{if(_d(t),e===null)throw Error(F(387));n=t.pendingProps,a=t.memoizedState,i=a.element,id(e,t),wi(t,n,null,r);var l=t.memoizedState;if(n=l.element,a.isDehydrated)if(a={element:n,isDehydrated:!1,cache:l.cache,pendingSuspenseBoundaries:l.pendingSuspenseBoundaries,transitions:l.transitions},t.updateQueue.baseState=a,t.memoizedState=a,t.flags&256){i=zr(Error(F(423)),t),t=xo(e,t,n,r,i);break e}else if(n!==i){i=zr(Error(F(424)),t),t=xo(e,t,n,r,i);break e}else for(_e=Ct(t.stateNode.containerInfo.firstChild),Te=t,X=!0,Qe=null,r=rd(t,null,n,r),t.child=r;r;)r.flags=r.flags&-3|4096,r=r.sibling;else{if(jr(),n===i){t=ut(e,t,r);break e}ye(e,t,n,r)}t=t.child}return t;case 5:return ad(t),e===null&&es(t),n=t.type,i=t.pendingProps,a=e!==null?e.memoizedProps:null,l=i.children,Ga(n,i)?l=null:a!==null&&Ga(n,a)&&(t.flags|=32),Pd(e,t),ye(e,t,l,r),t.child;case 6:return e===null&&es(t),null;case 13:return Td(e,t,r);case 4:return Xs(t,t.stateNode.containerInfo),n=t.pendingProps,e===null?t.child=br(t,null,n,r):ye(e,t,n,r),t.child;case 11:return n=t.type,i=t.pendingProps,i=t.elementType===n?i:Ve(n,i),mo(e,t,n,i,r);case 7:return ye(e,t,t.pendingProps,r),t.child;case 8:return ye(e,t,t.pendingProps.children,r),t.child;case 12:return ye(e,t,t.pendingProps.children,r),t.child;case 10:e:{if(n=t.type._context,i=t.pendingProps,a=t.memoizedProps,l=i.value,Q(xi,n._currentValue),n._currentValue=l,a!==null)if(Ge(a.value,l)){if(a.children===i.children&&!Se.current){t=ut(e,t,r);break e}}else for(a=t.child,a!==null&&(a.return=t);a!==null;){var o=a.dependencies;if(o!==null){l=a.child;for(var c=o.firstContext;c!==null;){if(c.context===n){if(a.tag===1){c=lt(-1,r&-r),c.tag=2;var d=a.updateQueue;if(d!==null){d=d.shared;var m=d.pending;m===null?c.next=c:(c.next=m.next,m.next=c),d.pending=c}}a.lanes|=r,c=a.alternate,c!==null&&(c.lanes|=r),ts(a.return,r,t),o.lanes|=r;break}c=c.next}}else if(a.tag===10)l=a.type===t.type?null:a.child;else if(a.tag===18){if(l=a.return,l===null)throw Error(F(341));l.lanes|=r,o=l.alternate,o!==null&&(o.lanes|=r),ts(l,r,t),l=a.sibling}else l=a.child;if(l!==null)l.return=a;else for(l=a;l!==null;){if(l===t){l=null;break}if(a=l.sibling,a!==null){a.return=l.return,l=a;break}l=l.return}a=l}ye(e,t,i.children,r),t=t.child}return t;case 9:return i=t.type,n=t.pendingProps.children,vr(t,r),i=Me(i),n=n(i),t.flags|=1,ye(e,t,n,r),t.child;case 14:return n=t.type,i=Ve(n,t.pendingProps),i=Ve(n.type,i),go(e,t,n,i,r);case 15:return Ed(e,t,t.type,t.pendingProps,r);case 17:return n=t.type,i=t.pendingProps,i=t.elementType===n?i:Ve(n,i),ei(e,t),t.tag=1,Ce(n)?(e=!0,mi(t)):e=!1,vr(t,r),Nd(t,n,i),ns(t,n,i,r),ss(null,t,n,!0,e,r);case 19:return Rd(e,t,r);case 22:return Fd(e,t,r)}throw Error(F(156,t.tag))};function Gd(e,t){return bc(e,t)}function Af(e,t,r,n){this.tag=e,this.key=r,this.sibling=this.child=this.return=this.stateNode=this.type=this.elementType=null,this.index=0,this.ref=null,this.pendingProps=t,this.dependencies=this.memoizedState=this.updateQueue=this.memoizedProps=null,this.mode=n,this.subtreeFlags=this.flags=0,this.deletions=null,this.childLanes=this.lanes=0,this.alternate=null}function $e(e,t,r,n){return new Af(e,t,r,n)}function ul(e){return e=e.prototype,!(!e||!e.isReactComponent)}function If(e){if(typeof e=="function")return ul(e)?1:0;if(e!=null){if(e=e.$$typeof,e===Ps)return 11;if(e===_s)return 14}return 2}function _t(e,t){var r=e.alternate;return r===null?(r=$e(e.tag,t,e.key,e.mode),r.elementType=e.elementType,r.type=e.type,r.stateNode=e.stateNode,r.alternate=e,e.alternate=r):(r.pendingProps=t,r.type=e.type,r.flags=0,r.subtreeFlags=0,r.deletions=null),r.flags=e.flags&14680064,r.childLanes=e.childLanes,r.lanes=e.lanes,r.child=e.child,r.memoizedProps=e.memoizedProps,r.memoizedState=e.memoizedState,r.updateQueue=e.updateQueue,t=e.dependencies,r.dependencies=t===null?null:{lanes:t.lanes,firstContext:t.firstContext},r.sibling=e.sibling,r.index=e.index,r.ref=e.ref,r}function ni(e,t,r,n,i,a){var l=2;if(n=e,typeof e=="function")ul(e)&&(l=1);else if(typeof e=="string")l=5;else e:switch(e){case rr:return Vt(r.children,i,a,t);case Fs:l=8,i|=8;break;case Ca:return e=$e(12,r,t,i|2),e.elementType=Ca,e.lanes=a,e;case Ea:return e=$e(13,r,t,i),e.elementType=Ea,e.lanes=a,e;case Fa:return e=$e(19,r,t,i),e.elementType=Fa,e.lanes=a,e;case ac:return Wi(r,i,a,t);default:if(typeof e=="object"&&e!==null)switch(e.$$typeof){case nc:l=10;break e;case ic:l=9;break e;case Ps:l=11;break e;case _s:l=14;break e;case vt:l=16,n=null;break e}throw Error(F(130,e==null?e:typeof e,""))}return t=$e(l,r,t,i),t.elementType=e,t.type=n,t.lanes=a,t}function Vt(e,t,r,n){return e=$e(7,e,n,t),e.lanes=r,e}function Wi(e,t,r,n){return e=$e(22,e,n,t),e.elementType=ac,e.lanes=r,e.stateNode={isHidden:!1},e}function ba(e,t,r){return e=$e(6,e,null,t),e.lanes=r,e}function ka(e,t,r){return t=$e(4,e.children!==null?e.children:[],e.key,t),t.lanes=r,t.stateNode={containerInfo:e.containerInfo,pendingChildren:null,implementation:e.implementation},t}function Df(e,t,r,n,i){this.tag=t,this.containerInfo=e,this.finishedWork=this.pingCache=this.current=this.pendingChildren=null,this.timeoutHandle=-1,this.callbackNode=this.pendingContext=this.context=null,this.callbackPriority=0,this.eventTimes=na(0),this.expirationTimes=na(-1),this.entangledLanes=this.finishedLanes=this.mutableReadLanes=this.expiredLanes=this.pingedLanes=this.suspendedLanes=this.pendingLanes=0,this.entanglements=na(0),this.identifierPrefix=n,this.onRecoverableError=i,this.mutableSourceEagerHydrationData=null}function pl(e,t,r,n,i,a,l,o,c){return e=new Df(e,t,r,o,c),t===1?(t=1,a===!0&&(t|=8)):t=0,a=$e(3,null,null,t),e.current=a,a.stateNode=e,a.memoizedState={element:n,isDehydrated:r,cache:null,transitions:null,pendingSuspenseBoundaries:null},Gs(a),e}function Lf(e,t,r){var n=3<arguments.length&&arguments[3]!==void 0?arguments[3]:null;return{$$typeof:tr,key:n==null?null:""+n,children:e,containerInfo:t,implementation:r}}function Xd(e){if(!e)return At;e=e._reactInternals;e:{if(Jt(e)!==e||e.tag!==1)throw Error(F(170));var t=e;do{switch(t.tag){case 3:t=t.stateNode.context;break e;case 1:if(Ce(t.type)){t=t.stateNode.__reactInternalMemoizedMergedChildContext;break e}}t=t.return}while(t!==null);throw Error(F(171))}if(e.tag===1){var r=e.type;if(Ce(r))return Xc(e,r,t)}return t}function Jd(e,t,r,n,i,a,l,o,c){return e=pl(r,n,!0,e,i,a,l,o,c),e.context=Xd(null),r=e.current,n=we(),i=Pt(r),a=lt(n,i),a.callback=t??null,Et(r,a,i),e.current.lanes=i,zn(e,i,n),Ee(e,n),e}function Vi(e,t,r,n){var i=t.current,a=we(),l=Pt(i);return r=Xd(r),t.context===null?t.context=r:t.pendingContext=r,t=lt(a,l),t.payload={element:e},n=n===void 0?null:n,n!==null&&(t.callback=n),e=Et(i,t,l),e!==null&&(Ye(e,i,l,a),Jn(e,i,l)),l}function Ei(e){if(e=e.current,!e.child)return null;switch(e.child.tag){case 5:return e.child.stateNode;default:return e.child.stateNode}}function Eo(e,t){if(e=e.memoizedState,e!==null&&e.dehydrated!==null){var r=e.retryLane;e.retryLane=r!==0&&r<t?r:t}}function fl(e,t){Eo(e,t),(e=e.alternate)&&Eo(e,t)}function $f(){return null}var Zd=typeof reportError=="function"?reportError:function(e){console.error(e)};function hl(e){this._internalRoot=e}Hi.prototype.render=hl.prototype.render=function(e){var t=this._internalRoot;if(t===null)throw Error(F(409));Vi(e,t,null,null)};Hi.prototype.unmount=hl.prototype.unmount=function(){var e=this._internalRoot;if(e!==null){this._internalRoot=null;var t=e.containerInfo;Gt(function(){Vi(null,e,null,null)}),t[ct]=null}};function Hi(e){this._internalRoot=e}Hi.prototype.unstable_scheduleHydration=function(e){if(e){var t=Fc();e={blockedOn:null,target:e,priority:t};for(var r=0;r<yt.length&&t!==0&&t<yt[r].priority;r++);yt.splice(r,0,e),r===0&&_c(e)}};function ml(e){return!(!e||e.nodeType!==1&&e.nodeType!==9&&e.nodeType!==11)}function Qi(e){return!(!e||e.nodeType!==1&&e.nodeType!==9&&e.nodeType!==11&&(e.nodeType!==8||e.nodeValue!==" react-mount-point-unstable "))}function Fo(){}function Of(e,t,r,n,i){if(i){if(typeof n=="function"){var a=n;n=function(){var d=Ei(l);a.call(d)}}var l=Jd(t,n,e,0,null,!1,!1,"",Fo);return e._reactRootContainer=l,e[ct]=l.current,pn(e.nodeType===8?e.parentNode:e),Gt(),l}for(;i=e.lastChild;)e.removeChild(i);if(typeof n=="function"){var o=n;n=function(){var d=Ei(c);o.call(d)}}var c=pl(e,0,!1,null,null,!1,!1,"",Fo);return e._reactRootContainer=c,e[ct]=c.current,pn(e.nodeType===8?e.parentNode:e),Gt(function(){Vi(t,c,r,n)}),c}function Ki(e,t,r,n,i){var a=r._reactRootContainer;if(a){var l=a;if(typeof i=="function"){var o=i;i=function(){var c=Ei(l);o.call(c)}}Vi(t,l,e,i)}else l=Of(r,t,e,i,n);return Ei(l)}Cc=function(e){switch(e.tag){case 3:var t=e.stateNode;if(t.current.memoizedState.isDehydrated){var r=Qr(t.pendingLanes);r!==0&&(As(t,r|1),Ee(t,ie()),!(W&6)&&(Nr=ie()+500,Lt()))}break;case 13:Gt(function(){var n=dt(e,1);if(n!==null){var i=we();Ye(n,e,1,i)}}),fl(e,1)}};Is=function(e){if(e.tag===13){var t=dt(e,134217728);if(t!==null){var r=we();Ye(t,e,134217728,r)}fl(e,134217728)}};Ec=function(e){if(e.tag===13){var t=Pt(e),r=dt(e,t);if(r!==null){var n=we();Ye(r,e,t,n)}fl(e,t)}};Fc=function(){return V};Pc=function(e,t){var r=V;try{return V=e,t()}finally{V=r}};Oa=function(e,t,r){switch(t){case"input":if(Ta(e,r),t=r.name,r.type==="radio"&&t!=null){for(r=e;r.parentNode;)r=r.parentNode;for(r=r.querySelectorAll("input[name="+JSON.stringify(""+t)+'][type="radio"]'),t=0;t<r.length;t++){var n=r[t];if(n!==e&&n.form===e.form){var i=Li(n);if(!i)throw Error(F(90));lc(n),Ta(n,i)}}}break;case"textarea":cc(e,r);break;case"select":t=r.value,t!=null&&fr(e,!!r.multiple,t,!1)}};gc=ol;vc=Gt;var Mf={usingClientEntryPoint:!1,Events:[Sn,sr,Li,hc,mc,ol]},Ur={findFiberByHostInstance:Mt,bundleType:0,version:"18.3.1",rendererPackageName:"react-dom"},Bf={bundleType:Ur.bundleType,version:Ur.version,rendererPackageName:Ur.rendererPackageName,rendererConfig:Ur.rendererConfig,overrideHookState:null,overrideHookStateDeletePath:null,overrideHookStateRenamePath:null,overrideProps:null,overridePropsDeletePath:null,overridePropsRenamePath:null,setErrorHandler:null,setSuspenseHandler:null,scheduleUpdate:null,currentDispatcherRef:pt.ReactCurrentDispatcher,findHostInstanceByFiber:function(e){return e=wc(e),e===null?null:e.stateNode},findFiberByHostInstance:Ur.findFiberByHostInstance||$f,findHostInstancesForRefresh:null,scheduleRefresh:null,scheduleRoot:null,setRefreshHandler:null,getCurrentFiber:null,reconcilerVersion:"18.3.1-next-f1338f8080-20240426"};if(typeof __REACT_DEVTOOLS_GLOBAL_HOOK__<"u"){var Hn=__REACT_DEVTOOLS_GLOBAL_HOOK__;if(!Hn.isDisabled&&Hn.supportsFiber)try{Ri=Hn.inject(Bf),qe=Hn}catch{}}Ae.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED=Mf;Ae.createPortal=function(e,t){var r=2<arguments.length&&arguments[2]!==void 0?arguments[2]:null;if(!ml(t))throw Error(F(200));return Lf(e,t,null,r)};Ae.createRoot=function(e,t){if(!ml(e))throw Error(F(299));var r=!1,n="",i=Zd;return t!=null&&(t.unstable_strictMode===!0&&(r=!0),t.identifierPrefix!==void 0&&(n=t.identifierPrefix),t.onRecoverableError!==void 0&&(i=t.onRecoverableError)),t=pl(e,1,!1,null,null,r,!1,n,i),e[ct]=t.current,pn(e.nodeType===8?e.parentNode:e),new hl(t)};Ae.findDOMNode=function(e){if(e==null)return null;if(e.nodeType===1)return e;var t=e._reactInternals;if(t===void 0)throw typeof e.render=="function"?Error(F(188)):(e=Object.keys(e).join(","),Error(F(268,e)));return e=wc(t),e=e===null?null:e.stateNode,e};Ae.flushSync=function(e){return Gt(e)};Ae.hydrate=function(e,t,r){if(!Qi(t))throw Error(F(200));return Ki(null,e,t,!0,r)};Ae.hydrateRoot=function(e,t,r){if(!ml(e))throw Error(F(405));var n=r!=null&&r.hydratedSources||null,i=!1,a="",l=Zd;if(r!=null&&(r.unstable_strictMode===!0&&(i=!0),r.identifierPrefix!==void 0&&(a=r.identifierPrefix),r.onRecoverableError!==void 0&&(l=r.onRecoverableError)),t=Jd(t,null,e,1,r??null,i,!1,a,l),e[ct]=t.current,pn(e),n)for(e=0;e<n.length;e++)r=n[e],i=r._getVersion,i=i(r._source),t.mutableSourceEagerHydrationData==null?t.mutableSourceEagerHydrationData=[r,i]:t.mutableSourceEagerHydrationData.push(r,i);return new Hi(t)};Ae.render=function(e,t,r){if(!Qi(t))throw Error(F(200));return Ki(null,e,t,!1,r)};Ae.unmountComponentAtNode=function(e){if(!Qi(e))throw Error(F(40));return e._reactRootContainer?(Gt(function(){Ki(null,null,e,!1,function(){e._reactRootContainer=null,e[ct]=null})}),!0):!1};Ae.unstable_batchedUpdates=ol;Ae.unstable_renderSubtreeIntoContainer=function(e,t,r,n){if(!Qi(r))throw Error(F(200));if(e==null||e._reactInternals===void 0)throw Error(F(38));return Ki(e,t,r,!1,n)};Ae.version="18.3.1-next-f1338f8080-20240426";function qd(){if(!(typeof __REACT_DEVTOOLS_GLOBAL_HOOK__>"u"||typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE!="function"))try{__REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(qd)}catch(e){console.error(e)}}qd(),qo.exports=Ae;var Uf=qo.exports,Po=Uf;Na.createRoot=Po.createRoot,Na.hydrateRoot=Po.hydrateRoot;/**
 * @remix-run/router v1.23.2
 *
 * Copyright (c) Remix Software Inc.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE.md file in the root directory of this source tree.
 *
 * @license MIT
 */function jn(){return jn=Object.assign?Object.assign.bind():function(e){for(var t=1;t<arguments.length;t++){var r=arguments[t];for(var n in r)Object.prototype.hasOwnProperty.call(r,n)&&(e[n]=r[n])}return e},jn.apply(this,arguments)}var kt;(function(e){e.Pop="POP",e.Push="PUSH",e.Replace="REPLACE"})(kt||(kt={}));const _o="popstate";function Wf(e){e===void 0&&(e={});function t(n,i){let{pathname:a,search:l,hash:o}=n.location;return xs("",{pathname:a,search:l,hash:o},i.state&&i.state.usr||null,i.state&&i.state.key||"default")}function r(n,i){return typeof i=="string"?i:Fi(i)}return Hf(t,r,null,e)}function ee(e,t){if(e===!1||e===null||typeof e>"u")throw new Error(t)}function gl(e,t){if(!e){typeof console<"u"&&console.warn(t);try{throw new Error(t)}catch{}}}function Vf(){return Math.random().toString(36).substr(2,8)}function To(e,t){return{usr:e.state,key:e.key,idx:t}}function xs(e,t,r,n){return r===void 0&&(r=null),jn({pathname:typeof e=="string"?e:e.pathname,search:"",hash:""},typeof t=="string"?Pr(t):t,{state:r,key:t&&t.key||n||Vf()})}function Fi(e){let{pathname:t="/",search:r="",hash:n=""}=e;return r&&r!=="?"&&(t+=r.charAt(0)==="?"?r:"?"+r),n&&n!=="#"&&(t+=n.charAt(0)==="#"?n:"#"+n),t}function Pr(e){let t={};if(e){let r=e.indexOf("#");r>=0&&(t.hash=e.substr(r),e=e.substr(0,r));let n=e.indexOf("?");n>=0&&(t.search=e.substr(n),e=e.substr(0,n)),e&&(t.pathname=e)}return t}function Hf(e,t,r,n){n===void 0&&(n={});let{window:i=document.defaultView,v5Compat:a=!1}=n,l=i.history,o=kt.Pop,c=null,d=m();d==null&&(d=0,l.replaceState(jn({},l.state,{idx:d}),""));function m(){return(l.state||{idx:null}).idx}function f(){o=kt.Pop;let k=m(),p=k==null?null:k-d;d=k,c&&c({action:o,location:b.location,delta:p})}function v(k,p){o=kt.Push;let u=xs(b.location,k,p);d=m()+1;let h=To(u,d),x=b.createHref(u);try{l.pushState(h,"",x)}catch(w){if(w instanceof DOMException&&w.name==="DataCloneError")throw w;i.location.assign(x)}a&&c&&c({action:o,location:b.location,delta:1})}function y(k,p){o=kt.Replace;let u=xs(b.location,k,p);d=m();let h=To(u,d),x=b.createHref(u);l.replaceState(h,"",x),a&&c&&c({action:o,location:b.location,delta:0})}function j(k){let p=i.location.origin!=="null"?i.location.origin:i.location.href,u=typeof k=="string"?k:Fi(k);return u=u.replace(/ $/,"%20"),ee(p,"No window.location.(origin|href) available to create URL for href: "+u),new URL(u,p)}let b={get action(){return o},get location(){return e(i,l)},listen(k){if(c)throw new Error("A history only accepts one active listener");return i.addEventListener(_o,f),c=k,()=>{i.removeEventListener(_o,f),c=null}},createHref(k){return t(i,k)},createURL:j,encodeLocation(k){let p=j(k);return{pathname:p.pathname,search:p.search,hash:p.hash}},push:v,replace:y,go(k){return l.go(k)}};return b}var Ro;(function(e){e.data="data",e.deferred="deferred",e.redirect="redirect",e.error="error"})(Ro||(Ro={}));function Qf(e,t,r){return r===void 0&&(r="/"),Kf(e,t,r)}function Kf(e,t,r,n){let i=typeof t=="string"?Pr(t):t,a=Sr(i.pathname||"/",r);if(a==null)return null;let l=eu(e);Yf(l);let o=null;for(let c=0;o==null&&c<l.length;++c){let d=ah(a);o=nh(l[c],d)}return o}function eu(e,t,r,n){t===void 0&&(t=[]),r===void 0&&(r=[]),n===void 0&&(n="");let i=(a,l,o)=>{let c={relativePath:o===void 0?a.path||"":o,caseSensitive:a.caseSensitive===!0,childrenIndex:l,route:a};c.relativePath.startsWith("/")&&(ee(c.relativePath.startsWith(n),'Absolute route path "'+c.relativePath+'" nested under path '+('"'+n+'" is not valid. An absolute child route path ')+"must start with the combined path of all its parent routes."),c.relativePath=c.relativePath.slice(n.length));let d=Tt([n,c.relativePath]),m=r.concat(c);a.children&&a.children.length>0&&(ee(a.index!==!0,"Index routes must not have child routes. Please remove "+('all child routes from route path "'+d+'".')),eu(a.children,t,m,d)),!(a.path==null&&!a.index)&&t.push({path:d,score:th(d,a.index),routesMeta:m})};return e.forEach((a,l)=>{var o;if(a.path===""||!((o=a.path)!=null&&o.includes("?")))i(a,l);else for(let c of tu(a.path))i(a,l,c)}),t}function tu(e){let t=e.split("/");if(t.length===0)return[];let[r,...n]=t,i=r.endsWith("?"),a=r.replace(/\?$/,"");if(n.length===0)return i?[a,""]:[a];let l=tu(n.join("/")),o=[];return o.push(...l.map(c=>c===""?a:[a,c].join("/"))),i&&o.push(...l),o.map(c=>e.startsWith("/")&&c===""?"/":c)}function Yf(e){e.sort((t,r)=>t.score!==r.score?r.score-t.score:rh(t.routesMeta.map(n=>n.childrenIndex),r.routesMeta.map(n=>n.childrenIndex)))}const Gf=/^:[\w-]+$/,Xf=3,Jf=2,Zf=1,qf=10,eh=-2,Ao=e=>e==="*";function th(e,t){let r=e.split("/"),n=r.length;return r.some(Ao)&&(n+=eh),t&&(n+=Jf),r.filter(i=>!Ao(i)).reduce((i,a)=>i+(Gf.test(a)?Xf:a===""?Zf:qf),n)}function rh(e,t){return e.length===t.length&&e.slice(0,-1).every((n,i)=>n===t[i])?e[e.length-1]-t[t.length-1]:0}function nh(e,t,r){let{routesMeta:n}=e,i={},a="/",l=[];for(let o=0;o<n.length;++o){let c=n[o],d=o===n.length-1,m=a==="/"?t:t.slice(a.length)||"/",f=ys({path:c.relativePath,caseSensitive:c.caseSensitive,end:d},m),v=c.route;if(!f)return null;Object.assign(i,f.params),l.push({params:i,pathname:Tt([a,f.pathname]),pathnameBase:dh(Tt([a,f.pathnameBase])),route:v}),f.pathnameBase!=="/"&&(a=Tt([a,f.pathnameBase]))}return l}function ys(e,t){typeof e=="string"&&(e={path:e,caseSensitive:!1,end:!0});let[r,n]=ih(e.path,e.caseSensitive,e.end),i=t.match(r);if(!i)return null;let a=i[0],l=a.replace(/(.)\/+$/,"$1"),o=i.slice(1);return{params:n.reduce((d,m,f)=>{let{paramName:v,isOptional:y}=m;if(v==="*"){let b=o[f]||"";l=a.slice(0,a.length-b.length).replace(/(.)\/+$/,"$1")}const j=o[f];return y&&!j?d[v]=void 0:d[v]=(j||"").replace(/%2F/g,"/"),d},{}),pathname:a,pathnameBase:l,pattern:e}}function ih(e,t,r){t===void 0&&(t=!1),r===void 0&&(r=!0),gl(e==="*"||!e.endsWith("*")||e.endsWith("/*"),'Route path "'+e+'" will be treated as if it were '+('"'+e.replace(/\*$/,"/*")+'" because the `*` character must ')+"always follow a `/` in the pattern. To get rid of this warning, "+('please change the route path to "'+e.replace(/\*$/,"/*")+'".'));let n=[],i="^"+e.replace(/\/*\*?$/,"").replace(/^\/*/,"/").replace(/[\\.*+^${}|()[\]]/g,"\\$&").replace(/\/:([\w-]+)(\?)?/g,(l,o,c)=>(n.push({paramName:o,isOptional:c!=null}),c?"/?([^\\/]+)?":"/([^\\/]+)"));return e.endsWith("*")?(n.push({paramName:"*"}),i+=e==="*"||e==="/*"?"(.*)$":"(?:\\/(.+)|\\/*)$"):r?i+="\\/*$":e!==""&&e!=="/"&&(i+="(?:(?=\\/|$))"),[new RegExp(i,t?void 0:"i"),n]}function ah(e){try{return e.split("/").map(t=>decodeURIComponent(t).replace(/\//g,"%2F")).join("/")}catch(t){return gl(!1,'The URL path "'+e+'" could not be decoded because it is is a malformed URL segment. This is probably due to a bad percent '+("encoding ("+t+").")),e}}function Sr(e,t){if(t==="/")return e;if(!e.toLowerCase().startsWith(t.toLowerCase()))return null;let r=t.endsWith("/")?t.length-1:t.length,n=e.charAt(r);return n&&n!=="/"?null:e.slice(r)||"/"}const sh=/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i,lh=e=>sh.test(e);function oh(e,t){t===void 0&&(t="/");let{pathname:r,search:n="",hash:i=""}=typeof e=="string"?Pr(e):e,a;if(r)if(lh(r))a=r;else{if(r.includes("//")){let l=r;r=r.replace(/\/\/+/g,"/"),gl(!1,"Pathnames cannot have embedded double slashes - normalizing "+(l+" -> "+r))}r.startsWith("/")?a=Io(r.substring(1),"/"):a=Io(r,t)}else a=t;return{pathname:a,search:uh(n),hash:ph(i)}}function Io(e,t){let r=t.replace(/\/+$/,"").split("/");return e.split("/").forEach(i=>{i===".."?r.length>1&&r.pop():i!=="."&&r.push(i)}),r.length>1?r.join("/"):"/"}function za(e,t,r,n){return"Cannot include a '"+e+"' character in a manually specified "+("`to."+t+"` field ["+JSON.stringify(n)+"].  Please separate it out to the ")+("`to."+r+"` field. Alternatively you may provide the full path as ")+'a string in <Link to="..."> and the router will parse it for you.'}function ch(e){return e.filter((t,r)=>r===0||t.route.path&&t.route.path.length>0)}function vl(e,t){let r=ch(e);return t?r.map((n,i)=>i===r.length-1?n.pathname:n.pathnameBase):r.map(n=>n.pathnameBase)}function xl(e,t,r,n){n===void 0&&(n=!1);let i;typeof e=="string"?i=Pr(e):(i=jn({},e),ee(!i.pathname||!i.pathname.includes("?"),za("?","pathname","search",i)),ee(!i.pathname||!i.pathname.includes("#"),za("#","pathname","hash",i)),ee(!i.search||!i.search.includes("#"),za("#","search","hash",i)));let a=e===""||i.pathname==="",l=a?"/":i.pathname,o;if(l==null)o=r;else{let f=t.length-1;if(!n&&l.startsWith("..")){let v=l.split("/");for(;v[0]==="..";)v.shift(),f-=1;i.pathname=v.join("/")}o=f>=0?t[f]:"/"}let c=oh(i,o),d=l&&l!=="/"&&l.endsWith("/"),m=(a||l===".")&&r.endsWith("/");return!c.pathname.endsWith("/")&&(d||m)&&(c.pathname+="/"),c}const Tt=e=>e.join("/").replace(/\/\/+/g,"/"),dh=e=>e.replace(/\/+$/,"").replace(/^\/*/,"/"),uh=e=>!e||e==="?"?"":e.startsWith("?")?e:"?"+e,ph=e=>!e||e==="#"?"":e.startsWith("#")?e:"#"+e;function fh(e){return e!=null&&typeof e.status=="number"&&typeof e.statusText=="string"&&typeof e.internal=="boolean"&&"data"in e}const ru=["post","put","patch","delete"];new Set(ru);const hh=["get",...ru];new Set(hh);/**
 * React Router v6.30.3
 *
 * Copyright (c) Remix Software Inc.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE.md file in the root directory of this source tree.
 *
 * @license MIT
 */function bn(){return bn=Object.assign?Object.assign.bind():function(e){for(var t=1;t<arguments.length;t++){var r=arguments[t];for(var n in r)Object.prototype.hasOwnProperty.call(r,n)&&(e[n]=r[n])}return e},bn.apply(this,arguments)}const Yi=g.createContext(null),nu=g.createContext(null),ft=g.createContext(null),Gi=g.createContext(null),ht=g.createContext({outlet:null,matches:[],isDataRoute:!1}),iu=g.createContext(null);function mh(e,t){let{relative:r}=t===void 0?{}:t;_r()||ee(!1);let{basename:n,navigator:i}=g.useContext(ft),{hash:a,pathname:l,search:o}=Xi(e,{relative:r}),c=l;return n!=="/"&&(c=l==="/"?n:Tt([n,l])),i.createHref({pathname:c,search:o,hash:a})}function _r(){return g.useContext(Gi)!=null}function Tr(){return _r()||ee(!1),g.useContext(Gi).location}function au(e){g.useContext(ft).static||g.useLayoutEffect(e)}function Fe(){let{isDataRoute:e}=g.useContext(ht);return e?Ph():gh()}function gh(){_r()||ee(!1);let e=g.useContext(Yi),{basename:t,future:r,navigator:n}=g.useContext(ft),{matches:i}=g.useContext(ht),{pathname:a}=Tr(),l=JSON.stringify(vl(i,r.v7_relativeSplatPath)),o=g.useRef(!1);return au(()=>{o.current=!0}),g.useCallback(function(d,m){if(m===void 0&&(m={}),!o.current)return;if(typeof d=="number"){n.go(d);return}let f=xl(d,JSON.parse(l),a,m.relative==="path");e==null&&t!=="/"&&(f.pathname=f.pathname==="/"?t:Tt([t,f.pathname])),(m.replace?n.replace:n.push)(f,m.state,m)},[t,n,l,a,e])}const vh=g.createContext(null);function xh(e){let t=g.useContext(ht).outlet;return t&&g.createElement(vh.Provider,{value:e},t)}function Xi(e,t){let{relative:r}=t===void 0?{}:t,{future:n}=g.useContext(ft),{matches:i}=g.useContext(ht),{pathname:a}=Tr(),l=JSON.stringify(vl(i,n.v7_relativeSplatPath));return g.useMemo(()=>xl(e,JSON.parse(l),a,r==="path"),[e,l,a,r])}function yh(e,t){return wh(e,t)}function wh(e,t,r,n){_r()||ee(!1);let{navigator:i}=g.useContext(ft),{matches:a}=g.useContext(ht),l=a[a.length-1],o=l?l.params:{};l&&l.pathname;let c=l?l.pathnameBase:"/";l&&l.route;let d=Tr(),m;if(t){var f;let k=typeof t=="string"?Pr(t):t;c==="/"||(f=k.pathname)!=null&&f.startsWith(c)||ee(!1),m=k}else m=d;let v=m.pathname||"/",y=v;if(c!=="/"){let k=c.replace(/^\//,"").split("/");y="/"+v.replace(/^\//,"").split("/").slice(k.length).join("/")}let j=Qf(e,{pathname:y}),b=Nh(j&&j.map(k=>Object.assign({},k,{params:Object.assign({},o,k.params),pathname:Tt([c,i.encodeLocation?i.encodeLocation(k.pathname).pathname:k.pathname]),pathnameBase:k.pathnameBase==="/"?c:Tt([c,i.encodeLocation?i.encodeLocation(k.pathnameBase).pathname:k.pathnameBase])})),a,r,n);return t&&b?g.createElement(Gi.Provider,{value:{location:bn({pathname:"/",search:"",hash:"",state:null,key:"default"},m),navigationType:kt.Pop}},b):b}function jh(){let e=Fh(),t=fh(e)?e.status+" "+e.statusText:e instanceof Error?e.message:JSON.stringify(e),r=e instanceof Error?e.stack:null,i={padding:"0.5rem",backgroundColor:"rgba(200,200,200, 0.5)"};return g.createElement(g.Fragment,null,g.createElement("h2",null,"Unexpected Application Error!"),g.createElement("h3",{style:{fontStyle:"italic"}},t),r?g.createElement("pre",{style:i},r):null,null)}const bh=g.createElement(jh,null);class kh extends g.Component{constructor(t){super(t),this.state={location:t.location,revalidation:t.revalidation,error:t.error}}static getDerivedStateFromError(t){return{error:t}}static getDerivedStateFromProps(t,r){return r.location!==t.location||r.revalidation!=="idle"&&t.revalidation==="idle"?{error:t.error,location:t.location,revalidation:t.revalidation}:{error:t.error!==void 0?t.error:r.error,location:r.location,revalidation:t.revalidation||r.revalidation}}componentDidCatch(t,r){console.error("React Router caught the following error during render",t,r)}render(){return this.state.error!==void 0?g.createElement(ht.Provider,{value:this.props.routeContext},g.createElement(iu.Provider,{value:this.state.error,children:this.props.component})):this.props.children}}function zh(e){let{routeContext:t,match:r,children:n}=e,i=g.useContext(Yi);return i&&i.static&&i.staticContext&&(r.route.errorElement||r.route.ErrorBoundary)&&(i.staticContext._deepestRenderedBoundaryId=r.route.id),g.createElement(ht.Provider,{value:t},n)}function Nh(e,t,r,n){var i;if(t===void 0&&(t=[]),r===void 0&&(r=null),n===void 0&&(n=null),e==null){var a;if(!r)return null;if(r.errors)e=r.matches;else if((a=n)!=null&&a.v7_partialHydration&&t.length===0&&!r.initialized&&r.matches.length>0)e=r.matches;else return null}let l=e,o=(i=r)==null?void 0:i.errors;if(o!=null){let m=l.findIndex(f=>f.route.id&&(o==null?void 0:o[f.route.id])!==void 0);m>=0||ee(!1),l=l.slice(0,Math.min(l.length,m+1))}let c=!1,d=-1;if(r&&n&&n.v7_partialHydration)for(let m=0;m<l.length;m++){let f=l[m];if((f.route.HydrateFallback||f.route.hydrateFallbackElement)&&(d=m),f.route.id){let{loaderData:v,errors:y}=r,j=f.route.loader&&v[f.route.id]===void 0&&(!y||y[f.route.id]===void 0);if(f.route.lazy||j){c=!0,d>=0?l=l.slice(0,d+1):l=[l[0]];break}}}return l.reduceRight((m,f,v)=>{let y,j=!1,b=null,k=null;r&&(y=o&&f.route.id?o[f.route.id]:void 0,b=f.route.errorElement||bh,c&&(d<0&&v===0?(_h("route-fallback"),j=!0,k=null):d===v&&(j=!0,k=f.route.hydrateFallbackElement||null)));let p=t.concat(l.slice(0,v+1)),u=()=>{let h;return y?h=b:j?h=k:f.route.Component?h=g.createElement(f.route.Component,null):f.route.element?h=f.route.element:h=m,g.createElement(zh,{match:f,routeContext:{outlet:m,matches:p,isDataRoute:r!=null},children:h})};return r&&(f.route.ErrorBoundary||f.route.errorElement||v===0)?g.createElement(kh,{location:r.location,revalidation:r.revalidation,component:b,error:y,children:u(),routeContext:{outlet:null,matches:p,isDataRoute:!0}}):u()},null)}var su=function(e){return e.UseBlocker="useBlocker",e.UseRevalidator="useRevalidator",e.UseNavigateStable="useNavigate",e}(su||{}),lu=function(e){return e.UseBlocker="useBlocker",e.UseLoaderData="useLoaderData",e.UseActionData="useActionData",e.UseRouteError="useRouteError",e.UseNavigation="useNavigation",e.UseRouteLoaderData="useRouteLoaderData",e.UseMatches="useMatches",e.UseRevalidator="useRevalidator",e.UseNavigateStable="useNavigate",e.UseRouteId="useRouteId",e}(lu||{});function Sh(e){let t=g.useContext(Yi);return t||ee(!1),t}function Ch(e){let t=g.useContext(nu);return t||ee(!1),t}function Eh(e){let t=g.useContext(ht);return t||ee(!1),t}function ou(e){let t=Eh(),r=t.matches[t.matches.length-1];return r.route.id||ee(!1),r.route.id}function Fh(){var e;let t=g.useContext(iu),r=Ch(),n=ou();return t!==void 0?t:(e=r.errors)==null?void 0:e[n]}function Ph(){let{router:e}=Sh(su.UseNavigateStable),t=ou(lu.UseNavigateStable),r=g.useRef(!1);return au(()=>{r.current=!0}),g.useCallback(function(i,a){a===void 0&&(a={}),r.current&&(typeof i=="number"?e.navigate(i):e.navigate(i,bn({fromRouteId:t},a)))},[e,t])}const Do={};function _h(e,t,r){Do[e]||(Do[e]=!0)}function Th(e,t){e==null||e.v7_startTransition,e==null||e.v7_relativeSplatPath}function Rh(e){let{to:t,replace:r,state:n,relative:i}=e;_r()||ee(!1);let{future:a,static:l}=g.useContext(ft),{matches:o}=g.useContext(ht),{pathname:c}=Tr(),d=Fe(),m=xl(t,vl(o,a.v7_relativeSplatPath),c,i==="path"),f=JSON.stringify(m);return g.useEffect(()=>d(JSON.parse(f),{replace:r,state:n,relative:i}),[d,f,i,r,n]),null}function Ah(e){return xh(e.context)}function ke(e){ee(!1)}function Ih(e){let{basename:t="/",children:r=null,location:n,navigationType:i=kt.Pop,navigator:a,static:l=!1,future:o}=e;_r()&&ee(!1);let c=t.replace(/^\/*/,"/"),d=g.useMemo(()=>({basename:c,navigator:a,static:l,future:bn({v7_relativeSplatPath:!1},o)}),[c,o,a,l]);typeof n=="string"&&(n=Pr(n));let{pathname:m="/",search:f="",hash:v="",state:y=null,key:j="default"}=n,b=g.useMemo(()=>{let k=Sr(m,c);return k==null?null:{location:{pathname:k,search:f,hash:v,state:y,key:j},navigationType:i}},[c,m,f,v,y,j,i]);return b==null?null:g.createElement(ft.Provider,{value:d},g.createElement(Gi.Provider,{children:r,value:b}))}function Dh(e){let{children:t,location:r}=e;return yh(ws(t),r)}new Promise(()=>{});function ws(e,t){t===void 0&&(t=[]);let r=[];return g.Children.forEach(e,(n,i)=>{if(!g.isValidElement(n))return;let a=[...t,i];if(n.type===g.Fragment){r.push.apply(r,ws(n.props.children,a));return}n.type!==ke&&ee(!1),!n.props.index||!n.props.children||ee(!1);let l={id:n.props.id||a.join("-"),caseSensitive:n.props.caseSensitive,element:n.props.element,Component:n.props.Component,index:n.props.index,path:n.props.path,loader:n.props.loader,action:n.props.action,errorElement:n.props.errorElement,ErrorBoundary:n.props.ErrorBoundary,hasErrorBoundary:n.props.ErrorBoundary!=null||n.props.errorElement!=null,shouldRevalidate:n.props.shouldRevalidate,handle:n.props.handle,lazy:n.props.lazy};n.props.children&&(l.children=ws(n.props.children,a)),r.push(l)}),r}/**
 * React Router DOM v6.30.3
 *
 * Copyright (c) Remix Software Inc.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE.md file in the root directory of this source tree.
 *
 * @license MIT
 */function Pi(){return Pi=Object.assign?Object.assign.bind():function(e){for(var t=1;t<arguments.length;t++){var r=arguments[t];for(var n in r)Object.prototype.hasOwnProperty.call(r,n)&&(e[n]=r[n])}return e},Pi.apply(this,arguments)}function cu(e,t){if(e==null)return{};var r={},n=Object.keys(e),i,a;for(a=0;a<n.length;a++)i=n[a],!(t.indexOf(i)>=0)&&(r[i]=e[i]);return r}function Lh(e){return!!(e.metaKey||e.altKey||e.ctrlKey||e.shiftKey)}function $h(e,t){return e.button===0&&(!t||t==="_self")&&!Lh(e)}const Oh=["onClick","relative","reloadDocument","replace","state","target","to","preventScrollReset","viewTransition"],Mh=["aria-current","caseSensitive","className","end","style","to","viewTransition","children"],Bh="6";try{window.__reactRouterVersion=Bh}catch{}const Uh=g.createContext({isTransitioning:!1}),Wh="startTransition",Lo=Pu[Wh];function Vh(e){let{basename:t,children:r,future:n,window:i}=e,a=g.useRef();a.current==null&&(a.current=Wf({window:i,v5Compat:!0}));let l=a.current,[o,c]=g.useState({action:l.action,location:l.location}),{v7_startTransition:d}=n||{},m=g.useCallback(f=>{d&&Lo?Lo(()=>c(f)):c(f)},[c,d]);return g.useLayoutEffect(()=>l.listen(m),[l,m]),g.useEffect(()=>Th(n),[n]),g.createElement(Ih,{basename:t,children:r,location:o.location,navigationType:o.action,navigator:l,future:n})}const Hh=typeof window<"u"&&typeof window.document<"u"&&typeof window.document.createElement<"u",Qh=/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i,Kh=g.forwardRef(function(t,r){let{onClick:n,relative:i,reloadDocument:a,replace:l,state:o,target:c,to:d,preventScrollReset:m,viewTransition:f}=t,v=cu(t,Oh),{basename:y}=g.useContext(ft),j,b=!1;if(typeof d=="string"&&Qh.test(d)&&(j=d,Hh))try{let h=new URL(window.location.href),x=d.startsWith("//")?new URL(h.protocol+d):new URL(d),w=Sr(x.pathname,y);x.origin===h.origin&&w!=null?d=w+x.search+x.hash:b=!0}catch{}let k=mh(d,{relative:i}),p=Gh(d,{replace:l,state:o,target:c,preventScrollReset:m,relative:i,viewTransition:f});function u(h){n&&n(h),h.defaultPrevented||p(h)}return g.createElement("a",Pi({},v,{href:j||k,onClick:b||a?n:u,ref:r,target:c}))}),Wr=g.forwardRef(function(t,r){let{"aria-current":n="page",caseSensitive:i=!1,className:a="",end:l=!1,style:o,to:c,viewTransition:d,children:m}=t,f=cu(t,Mh),v=Xi(c,{relative:f.relative}),y=Tr(),j=g.useContext(nu),{navigator:b,basename:k}=g.useContext(ft),p=j!=null&&Xh(v)&&d===!0,u=b.encodeLocation?b.encodeLocation(v).pathname:v.pathname,h=y.pathname,x=j&&j.navigation&&j.navigation.location?j.navigation.location.pathname:null;i||(h=h.toLowerCase(),x=x?x.toLowerCase():null,u=u.toLowerCase()),x&&k&&(x=Sr(x,k)||x);const w=u!=="/"&&u.endsWith("/")?u.length-1:u.length;let z=h===u||!l&&h.startsWith(u)&&h.charAt(w)==="/",S=x!=null&&(x===u||!l&&x.startsWith(u)&&x.charAt(u.length)==="/"),C={isActive:z,isPending:S,isTransitioning:p},M=z?n:void 0,P;typeof a=="function"?P=a(C):P=[a,z?"active":null,S?"pending":null,p?"transitioning":null].filter(Boolean).join(" ");let N=typeof o=="function"?o(C):o;return g.createElement(Kh,Pi({},f,{"aria-current":M,className:P,ref:r,style:N,to:c,viewTransition:d}),typeof m=="function"?m(C):m)});var js;(function(e){e.UseScrollRestoration="useScrollRestoration",e.UseSubmit="useSubmit",e.UseSubmitFetcher="useSubmitFetcher",e.UseFetcher="useFetcher",e.useViewTransitionState="useViewTransitionState"})(js||(js={}));var $o;(function(e){e.UseFetcher="useFetcher",e.UseFetchers="useFetchers",e.UseScrollRestoration="useScrollRestoration"})($o||($o={}));function Yh(e){let t=g.useContext(Yi);return t||ee(!1),t}function Gh(e,t){let{target:r,replace:n,state:i,preventScrollReset:a,relative:l,viewTransition:o}=t===void 0?{}:t,c=Fe(),d=Tr(),m=Xi(e,{relative:l});return g.useCallback(f=>{if($h(f,r)){f.preventDefault();let v=n!==void 0?n:Fi(d)===Fi(m);c(e,{replace:v,state:i,preventScrollReset:a,relative:l,viewTransition:o})}},[d,c,m,n,i,r,e,a,l,o])}function Xh(e,t){t===void 0&&(t={});let r=g.useContext(Uh);r==null&&ee(!1);let{basename:n}=Yh(js.useViewTransitionState),i=Xi(e,{relative:t.relative});if(!r.isTransitioning)return!1;let a=Sr(r.currentLocation.pathname,n)||r.currentLocation.pathname,l=Sr(r.nextLocation.pathname,n)||r.nextLocation.pathname;return ys(i.pathname,l)!=null||ys(i.pathname,a)!=null}const E="/demo/test-figma-four-screens/".replace(/\/$/,""),J=E;async function Oo(e={}){const t=new URLSearchParams;Object.entries(e).forEach(([n,i])=>{i===void 0||i===""||i===null||t.set(n,String(i))});const r=await fetch(`${J}/api/v1/tasks?${t}`);if(!r.ok)throw new Error(await r.text());return r.json()}async function Jh(e,t){const r=await fetch(`${J}/api/v1/tasks/${e}`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify(t)});if(!r.ok)throw new Error(await r.text());return r.json()}async function du(){const e=await fetch(`${J}/api/v1/clients`);if(!e.ok)throw new Error(await e.text());return e.json()}async function _i(e={}){const t=new URLSearchParams;Object.entries(e).forEach(([n,i])=>{i===void 0||i===""||i===null||t.set(n,String(i))});const r=await fetch(`${J}/api/v1/projects?${t}`);if(!r.ok)throw new Error(await r.text());return r.json()}async function Zh(e){const t=await fetch(`${J}/api/v1/projects`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(e)});if(!t.ok)throw new Error(await t.text());return t.json()}async function qh(e){const t=await fetch(`${J}/api/v1/projects/${e}`,{method:"DELETE"});if(!t.ok)throw new Error(await t.text())}async function em(e,t){const r=await fetch(`${J}/api/v1/projects/${e}/archive`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({archived:t})});if(!r.ok)throw new Error(await r.text());return r.json()}async function tm(e={}){const t=new URLSearchParams;Object.entries(e).forEach(([n,i])=>{i===void 0||i===""||i===null||t.set(n,String(i))});const r=await fetch(`${J}/api/v1/agents?${t}`);if(!r.ok)throw new Error(await r.text());return r.json()}async function rm(e){const t=await fetch(`${J}/api/v1/agents`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(e)});if(!t.ok)throw new Error(await t.text());return t.json()}async function En(e){const t=await fetch(`${J}/api/v1/agents/${e}`);if(!t.ok)throw new Error(await t.text());return t.json()}async function uu(e,t){const r=await fetch(`${J}/api/v1/agents/${e}`,{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(t)});if(!r.ok)throw new Error(await r.text());return r.json()}async function nm(e){const t=await fetch(`${J}/api/v1/agents/${e}/publish`,{method:"POST"});if(!t.ok)throw new Error(await t.text());return t.json()}async function im(e,t){const r=await fetch(`${J}/api/v1/agents/${e}/preview`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(t)});if(!r.ok)throw new Error(await r.text());return r.json()}async function am(e,t){const r=new FormData;r.append("file",t);const n=await fetch(`${J}/api/v1/agents/${e}/knowledge`,{method:"POST",body:r});if(!n.ok)throw new Error(await n.text());return n.json()}async function sm(e){const t=await fetch(`${J}/api/v1/agents/${e}/knowledge`);if(!t.ok)throw new Error(await t.text());return t.json()}async function lm(e,t){const r=await fetch(`${J}/api/v1/agents/${e}/knowledge/${t}`,{method:"DELETE"});if(!r.ok)throw new Error(await r.text())}async function om(){const e=await fetch(`${J}/api/v1/models`);if(!e.ok)throw new Error(await e.text());return e.json()}async function cm(e={}){const t=new URLSearchParams;Object.entries(e).forEach(([n,i])=>{i===void 0||i===""||i===null||t.set(n,String(i))});const r=await fetch(`${J}/api/v1/chats?${t}`);if(!r.ok)throw new Error(await r.text());return r.json()}async function dm(e){const t=await fetch(`${J}/api/v1/chats`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(e)});if(!t.ok)throw new Error(await t.text());return t.json()}async function um(e={}){const t=new URLSearchParams;Object.entries(e).forEach(([n,i])=>{i===void 0||i===""||i===null||t.set(n,String(i))});const r=await fetch(`${J}/api/v1/favorites?${t}`);if(!r.ok)throw new Error(await r.text());return r.json()}async function pm(e){const t=await fetch(`${J}/api/v1/favorites`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(e)});if(!t.ok)throw new Error(await t.text());return t.json()}async function fm(e){const t=await fetch(`${J}/api/v1/favorites/${e}`,{method:"DELETE"});if(!t.ok)throw new Error(await t.text())}async function hm(){const e=await fetch(`${J}/api/v1/dashboard/stats`);if(!e.ok)throw new Error(await e.text());return e.json()}async function mm(){const e=await fetch(`${J}/api/v1/user/profile`);if(!e.ok)throw new Error(await e.text());return e.json()}const gm={agentId:null,identity:null,instructions:null,intelligence:null,knowledge:[],preview:[]},pu=g.createContext(void 0);function vm({children:e}){const[t,r]=g.useState(gm);return s.jsx(pu.Provider,{value:{state:t,setState:r},children:e})}function Rr(){const e=g.useContext(pu);if(!e)throw new Error("useAgentCreationWizard must be used within a WizardProvider");return e}function Ue({children:e,hideNav:t,projects:r=[],chats:n=[],userProfile:i}){const a=Fe(),[l,o]=g.useState(!0),[c,d]=g.useState(!0),[m,f]=g.useState(!1),[v,y]=g.useState(!1),[j,b]=g.useState(!1),[k,p]=g.useState(!1),[u,h]=g.useState(!1),x=()=>{a("/")},w=C=>{a(`/projects/${C}`)},z=C=>{a(`/chats/${C}`)},S=()=>{h(!u),localStorage.setItem("theme",u?"light":"dark")};return s.jsxs("div",{className:"app-shell",children:[s.jsxs("header",{className:"topbar",children:[s.jsxs("div",{className:"topbar-logo",children:[s.jsx("div",{className:"topbar-logo-icon"}),s.jsxs("span",{className:"topbar-logo-text",children:[s.jsx("span",{children:"RE"}),s.jsx("span",{children:"INVENTION.AI"})]})]}),s.jsxs("div",{className:"topbar-actions",children:[s.jsx("button",{className:"topbar-action-btn",onClick:()=>b(!j),"aria-label":"Search",children:s.jsx("img",{src:`${E}/icons/search-lg.svg`,alt:"Search"})}),s.jsx("button",{className:"topbar-action-btn",onClick:S,"aria-label":"Toggle theme",children:s.jsx("img",{src:`${E}/icons/moon-01.svg`,alt:"Theme"})}),s.jsxs("button",{className:"topbar-action-btn",onClick:()=>y(!v),"aria-label":"Notifications",children:[s.jsx("img",{src:`${E}/icons/bell-01.svg`,alt:"Notifications"}),s.jsx("span",{className:"notification-dot"})]})]})]}),!t&&s.jsxs("aside",{className:"sidebar",children:[s.jsxs("div",{children:[s.jsx("div",{className:"sidebar-top",children:s.jsxs("div",{className:"sidebar-new-chat",onClick:x,children:[s.jsx("div",{className:"new-chat-icon",children:s.jsx("img",{src:`${E}/icons/stars-01.svg`,alt:"New Chat",style:{width:20,height:20}})}),s.jsx("span",{className:"new-chat-text",children:"New Chat"})]})}),s.jsxs("nav",{className:"sidebar-nav",children:[s.jsxs(Wr,{to:"/",className:({isActive:C})=>`sidebar-nav-item ${C?"active":""}`,children:[s.jsx("span",{className:"sidebar-nav-icon",children:s.jsx("img",{src:`${E}/icons/container.svg`,alt:"Dashboard"})}),s.jsx("span",{className:"sidebar-nav-text",children:"Dashboard"})]}),s.jsxs(Wr,{to:"/worklist",className:({isActive:C})=>`sidebar-nav-item ${C?"active":""}`,children:[s.jsx("span",{className:"sidebar-nav-icon",children:s.jsx("img",{src:`${E}/icons/container-1.svg`,alt:"Worklist"})}),s.jsx("span",{className:"sidebar-nav-text",children:"Worklist"})]}),s.jsxs(Wr,{to:"/marketplace",className:({isActive:C})=>`sidebar-nav-item ${C?"active":""}`,children:[s.jsx("span",{className:"sidebar-nav-icon",children:s.jsx("img",{src:`${E}/icons/container-2.svg`,alt:"Marketplace"})}),s.jsx("span",{className:"sidebar-nav-text",children:"Marketplace"})]}),s.jsxs(Wr,{to:"/projects",className:({isActive:C})=>`sidebar-nav-item ${C?"active":""}`,children:[s.jsx("span",{className:"sidebar-nav-icon",children:s.jsx("img",{src:`${E}/icons/background.svg`,alt:"Projects"})}),s.jsx("span",{className:"sidebar-nav-text",children:"Projects"})]}),s.jsxs(Wr,{to:"/favorites",className:({isActive:C})=>`sidebar-nav-item ${C?"active":""}`,children:[s.jsx("span",{className:"sidebar-nav-icon",children:s.jsx("img",{src:`${E}/icons/bookmark.svg`,alt:"Favorites"})}),s.jsx("span",{className:"sidebar-nav-text",children:"Favorites"})]})]})]}),s.jsxs("div",{className:"sidebar-sections",children:[s.jsx("div",{className:"sidebar-divider"}),s.jsxs("div",{className:"sidebar-section",children:[s.jsxs("div",{className:"sidebar-section-header",onClick:()=>o(!l),children:[s.jsx("span",{className:"sidebar-section-title",children:"Projects"}),s.jsx("img",{src:`${E}/icons/button.svg`,alt:"Toggle",className:"sidebar-section-toggle",style:{transform:l?"rotate(180deg)":"rotate(0deg)"}})]}),l&&s.jsxs("div",{className:"sidebar-section-items",children:[s.jsxs("div",{className:"sidebar-section-item",onClick:()=>a("/projects"),children:[s.jsx("img",{src:`${E}/icons/button-1.svg`,alt:"Create",className:"sidebar-section-item-icon"}),s.jsx("span",{className:"sidebar-section-item-text",children:"Create Project"})]}),r.slice(0,3).map(C=>s.jsxs("div",{className:"sidebar-section-item",onClick:()=>w(C.id),children:[s.jsx("img",{src:`${E}/icons/button-2.svg`,alt:"Project",className:"sidebar-section-item-icon"}),s.jsx("span",{className:"sidebar-section-item-text",children:C.name.length>18?C.name.slice(0,18)+"…":C.name}),s.jsx("img",{src:`${E}/icons/button-3.svg`,alt:"Expand",className:"sidebar-section-item-chevron"})]},C.id))]})]}),s.jsx("div",{className:"sidebar-divider"}),s.jsxs("div",{className:"sidebar-section",children:[s.jsxs("div",{className:"sidebar-section-header",onClick:()=>d(!c),children:[s.jsx("span",{className:"sidebar-section-title",children:"Recent Chats"}),s.jsx("img",{src:`${E}/icons/button.svg`,alt:"Toggle",className:"sidebar-section-toggle",style:{transform:c?"rotate(180deg)":"rotate(0deg)"}})]}),c&&s.jsxs("div",{className:"sidebar-section-items",children:[s.jsxs("div",{className:"sidebar-section-item",onClick:x,children:[s.jsx("img",{src:`${E}/icons/button-7.svg`,alt:"New chat",className:"sidebar-section-item-icon"}),s.jsx("span",{className:"sidebar-section-item-text",children:"Start new chat"})]}),n.slice(0,3).map(C=>s.jsxs("div",{className:"sidebar-section-item",onClick:()=>z(C.id),children:[s.jsx("img",{src:`${E}/icons/button-8.svg`,alt:"Chat",className:"sidebar-section-item-icon"}),s.jsx("span",{className:"sidebar-section-item-text",children:C.title.length>20?C.title.slice(0,20)+"…":C.title})]},C.id))]})]}),s.jsx("div",{className:"sidebar-divider"}),s.jsx("div",{className:"sidebar-section",children:s.jsxs("div",{className:"sidebar-section-header",onClick:()=>f(!m),children:[s.jsx("span",{className:"sidebar-section-title",children:"Archives"}),s.jsx("img",{src:`${E}/icons/button-11.svg`,alt:"Toggle",className:"sidebar-section-toggle",style:{transform:m?"rotate(90deg)":"rotate(0deg)"}})]})})]}),s.jsx("div",{className:"sidebar-user",children:s.jsxs("div",{className:"sidebar-user-container",onClick:()=>p(!k),children:[s.jsxs("div",{className:"sidebar-user-avatar",children:[s.jsx("img",{src:(i==null?void 0:i.avatar_url)||`${E}/icons/home-4.svg`,alt:"Avatar"}),s.jsx("span",{className:"sidebar-user-status"})]}),s.jsxs("div",{className:"sidebar-user-info",children:[s.jsx("span",{className:"sidebar-user-name",children:(i==null?void 0:i.name)||"Matthew Hogger"}),s.jsx("span",{className:"sidebar-user-title",children:(i==null?void 0:i.title)||"Solution Architect"})]})]})})]}),s.jsx("div",{className:"main-area",children:s.jsx("main",{className:"page-content",children:e})})]})}function xm(){const e=Fe(),[t,r]=g.useState(null),[n,i]=g.useState([]),[a,l]=g.useState([]),[o,c]=g.useState(null),[d,m]=g.useState(!0),[f,v]=g.useState(null),[y,j]=g.useState(""),[b,k]=g.useState(!1),[p,u]=g.useState(!1),[h,x]=g.useState(null),[w,z]=g.useState(!1),[S,C]=g.useState(!1);g.useEffect(()=>{(async()=>{m(!0),v(null);try{const[_,D,ne,T]=await Promise.all([hm(),_i({page_size:5}),cm({page_size:5}),mm()]);r(_),i(D.items),l(ne.items),c(T)}catch(_){v(_.message)}finally{m(!1)}})()},[]);const M=async B=>{if(B.preventDefault(),!(!y.trim()||b)){k(!0);try{const _=await dm({initial_message:y,project_id:h});e(`/chats/${_.id}`)}catch(_){v(_.message)}finally{k(!1)}}},P=()=>{const B=document.createElement("input");B.type="file",B.multiple=!0,B.accept=".pdf,.docx,.csv,.txt,image/*",B.onchange=()=>{u(!1)},B.click()},N=B=>{x(B),z(!1)},A=()=>{C(!S)},$=()=>{u(!1),e("/agents/create")};return s.jsxs(Ue,{projects:n,chats:a,userProfile:o,children:[s.jsxs("div",{className:"home-content",children:[s.jsxs("div",{className:"home-bg-effects",children:[s.jsx("div",{className:"bg-ellipse bg-ellipse-1"}),s.jsx("div",{className:"bg-ellipse bg-ellipse-2"}),s.jsx("div",{className:"bg-ellipse bg-ellipse-3"}),s.jsx("div",{className:"bg-ellipse bg-ellipse-4"}),s.jsx("div",{className:"bg-ellipse bg-ellipse-5"})]}),f&&s.jsx("div",{className:"error-banner",style:{background:"#fee",color:"#c00",padding:"12px 16px",borderRadius:8,marginBottom:16},children:f}),d?s.jsx("div",{className:"hero-section",children:s.jsx("div",{style:{color:"var(--color-primary)"},children:"Loading..."})}):s.jsxs("div",{className:"hero-section",children:[s.jsxs("div",{className:"hero-title-container",children:[s.jsx("h1",{className:"hero-title",children:"Reinvent"}),s.jsx("span",{className:"hero-subtitle",children:"What's Next."}),s.jsxs("a",{className:"hero-library-link",href:"#",children:[s.jsx("span",{className:"hero-library-text",children:"Library"}),s.jsx("img",{src:`${E}/icons/arrow-3.svg`,alt:"Arrow",className:"hero-library-arrow"})]})]}),s.jsxs("div",{className:"feature-cards",children:[s.jsxs("div",{className:"feature-card",children:[s.jsx("img",{src:`${E}/icons/dataflow-01.svg`,alt:"Dataflow",className:"feature-card-icon"}),s.jsxs("p",{className:"feature-card-text",children:["Identify the ",s.jsx("strong",{children:"next best move"})," for your client and account"]})]}),s.jsxs("div",{className:"feature-card",children:[s.jsx("img",{src:`${E}/icons/stars-01.svg`,alt:"Stars",className:"feature-card-icon"}),s.jsxs("p",{className:"feature-card-text",children:["Surface ",s.jsx("strong",{children:"white-space and growth opportunities"})]})]}),s.jsxs("div",{className:"feature-card",children:[s.jsx("img",{src:`${E}/icons/dataflow-01.svg`,alt:"Dataflow",className:"feature-card-icon"}),s.jsxs("p",{className:"feature-card-text",children:["Identify ",s.jsx("strong",{children:"next-wave reinvention opportunities"})," in client processes"]})]})]}),s.jsxs("div",{className:"carousel-dots",children:[s.jsx("span",{className:"carousel-dot active"}),s.jsx("span",{className:"carousel-dot"}),s.jsx("span",{className:"carousel-dot"})]}),s.jsx("div",{className:"chat-input-section",children:s.jsxs("form",{className:"chat-input-container",onSubmit:M,children:[s.jsx("div",{className:"chat-input-top",children:s.jsx("input",{type:"text",className:"chat-input-field",placeholder:"Ask anything...",value:y,onChange:B=>j(B.target.value)})}),s.jsxs("div",{className:"chat-input-bottom",children:[s.jsxs("div",{className:"chat-input-left",children:[s.jsxs("div",{className:"chat-input-tag",children:[s.jsx("span",{className:"chat-input-tag-text",children:"Agent"}),s.jsx("img",{src:`${E}/icons/chevron-down.svg`,alt:"Chevron",className:"chat-input-tag-icon"})]}),s.jsxs("div",{className:"chat-input-tag",children:[s.jsx("span",{className:"chat-input-tag-text",children:"Auto"}),s.jsx("img",{src:`${E}/icons/chevron-down.svg`,alt:"Chevron",className:"chat-input-tag-icon"})]})]}),s.jsxs("div",{className:"chat-input-right",children:[s.jsxs("div",{style:{position:"relative"},children:[s.jsx("button",{type:"button",className:"chat-input-btn chat-input-btn-add","aria-label":"Add attachment",onClick:()=>u(!p),style:{border:"1px solid var(--color-accent)"},children:s.jsx("img",{src:`${E}/icons/plus.svg`,alt:"Plus"})}),p&&s.jsxs("div",{className:"chat-options-panel",children:[s.jsxs("div",{className:"chat-option-button",onClick:P,children:[s.jsx("img",{src:`${E}/icons/paperclip.svg`,alt:"Attach",style:{width:20,height:20}}),s.jsx("span",{children:"Add files or photos"})]}),s.jsxs("div",{className:"chat-option-button",onClick:()=>z(!w),style:{position:"relative"},children:[s.jsx("img",{src:`${E}/icons/container-6.svg`,alt:"Project",style:{width:20,height:20}}),s.jsx("span",{style:{flex:1},children:"Add to project"}),s.jsx("img",{src:`${E}/icons/chevron-down.svg`,alt:"Expand",style:{width:20,height:20,transform:w?"rotate(180deg)":"rotate(-90deg)"}}),w&&s.jsxs("div",{className:"chat-options-project-dropdown",children:[s.jsx("div",{className:"chat-option-project-item",onClick:B=>{B.stopPropagation(),N(null)},style:{fontWeight:h===null?500:400},children:"None"}),n.map(B=>s.jsx("div",{className:"chat-option-project-item",onClick:_=>{_.stopPropagation(),N(B.id)},style:{fontWeight:h===B.id?500:400},children:B.name},B.id))]})]}),s.jsx("div",{className:"chat-options-divider"}),s.jsxs("div",{className:"chat-option-button chat-option-button-active",onClick:$,children:[s.jsxs("div",{className:"chat-option-agent-icon",children:[s.jsx("div",{className:"agent-icon-top"}),s.jsx("div",{className:"agent-icon-bottom"})]}),s.jsx("span",{style:{color:"var(--color-accent)"},children:"Create an Agent"})]}),s.jsxs("div",{className:"chat-option-button",onClick:A,children:[s.jsx("img",{src:`${E}/icons/route.svg`,alt:"Connectors",style:{width:20,height:20,opacity:.5}}),s.jsx("span",{style:{color:"rgba(117, 120, 122, 0.5)"},children:"Add Connectors"})]})]})]}),s.jsx("button",{type:"button",className:"chat-input-btn","aria-label":"Voice input",children:s.jsx("img",{src:`${E}/icons/microphone-01.svg`,alt:"Microphone"})}),s.jsx("button",{type:"submit",className:"chat-input-btn chat-input-btn-submit",disabled:b,"aria-label":"Send message",children:s.jsx("img",{src:`${E}/icons/arrow-3.svg`,alt:"Send",style:{transform:"rotate(-90deg)"}})})]})]})]})})]}),s.jsx("span",{className:"footer-copyright",children:"© 2026 Accenture. All rights reserved."})]}),p&&s.jsx("div",{className:"chat-options-backdrop",onClick:()=>{u(!1),z(!1)}}),s.jsx("style",{children:`
        .chat-options-backdrop {
          position: fixed;
          inset: 0;
          z-index: 99;
        }
        .chat-options-panel {
          position: absolute;
          bottom: 100%;
          right: 0;
          width: 240px;
          background: var(--color-secondary);
          border: 1px solid var(--color-border);
          border-radius: 8px;
          box-shadow: 0px 4px 22px 0px rgba(116, 119, 122, 0.2);
          z-index: 100;
          padding: var(--space-3);
          margin-bottom: var(--space-2);
          display: flex;
          flex-direction: column;
          gap: 6px;
        }
        .chat-option-button {
          display: flex;
          align-items: center;
          gap: var(--space-2);
          padding: 6px 8px;
          border-radius: 6px;
          cursor: pointer;
          font-size: 14px;
          font-weight: 400;
          color: var(--color-primary);
          line-height: 100%;
          letter-spacing: -0.14px;
          transition: background 0.15s ease;
        }
        .chat-option-button:hover {
          background: rgba(0, 0, 0, 0.02);
        }
        .chat-option-button-active {
          background: var(--color-light);
        }
        .chat-option-button-active:hover {
          background: var(--color-light);
        }
        .chat-options-divider {
          height: 1px;
          background: var(--color-border);
          margin: 6px 0;
        }
        .chat-option-agent-icon {
          width: 20px;
          height: 20px;
          position: relative;
        }
        .agent-icon-top {
          position: absolute;
          top: 1px;
          left: 4px;
          width: 12px;
          height: 9px;
          border: 1px solid var(--color-accent);
          border-radius: 5px;
        }
        .agent-icon-top::before {
          content: '';
          position: absolute;
          top: 4px;
          left: 3px;
          width: 2px;
          height: 2px;
          background: var(--color-accent);
          border-radius: 1px;
        }
        .agent-icon-top::after {
          content: '';
          position: absolute;
          top: 4px;
          right: 3px;
          width: 2px;
          height: 2px;
          background: var(--color-accent);
          border-radius: 1px;
        }
        .agent-icon-bottom {
          position: absolute;
          bottom: 1px;
          left: 2px;
          width: 16px;
          height: 7px;
          border: 1px solid var(--color-accent);
          border-radius: 5px;
        }
        .chat-options-project-dropdown {
          position: absolute;
          top: 100%;
          left: 0;
          right: 0;
          background: var(--color-secondary);
          border: 1px solid var(--color-border);
          border-radius: 6px;
          box-shadow: 0px 4px 12px 0px rgba(0, 0, 0, 0.1);
          z-index: 101;
          margin-top: 4px;
          max-height: 200px;
          overflow-y: auto;
        }
        .chat-option-project-item {
          padding: 8px 12px;
          font-size: 14px;
          color: var(--color-primary);
          cursor: pointer;
          transition: background 0.15s ease;
        }
        .chat-option-project-item:hover {
          background: var(--color-light);
        }
        .chat-input-btn-submit {
          background: linear-gradient(134deg, var(--color-teal-start) 0%, var(--color-gold-end) 100%);
          border: none !important;
        }
        .chat-input-btn-submit img {
          filter: brightness(0) invert(1);
        }
      `})]})}function yl({columns:e,data:t,sortable:r=[],onSort:n,onRowClick:i,loading:a}){const[l,o]=ii.useState(null),[c,d]=ii.useState("asc"),m=f=>{if(!r.includes(f))return;const v=l===f&&c==="asc"?"desc":"asc";o(f),d(v),n==null||n(f,v)};return a?s.jsx("div",{className:"data-table-loading",children:"Loading..."}):t.length===0?s.jsx("div",{className:"data-table-empty",children:"No items found."}):s.jsx("div",{className:"data-table-wrapper",children:s.jsxs("table",{className:"data-table",children:[s.jsx("thead",{children:s.jsx("tr",{children:e.map(f=>s.jsxs("th",{onClick:()=>m(f.key),style:{cursor:r.includes(f.key)?"pointer":"default"},children:[f.header,l===f.key&&(c==="asc"?" ↑":" ↓")]},String(f.key)))})}),s.jsx("tbody",{children:t.map((f,v)=>s.jsx("tr",{onClick:()=>i==null?void 0:i(f),style:{cursor:i?"pointer":"default"},children:e.map(y=>s.jsx("td",{children:y.render?y.render(f[y.key],f):String(f[y.key]??"")},String(y.key)))},v))})]})})}const ym=["Review","Approve","Input Required"],Mo={Review:"#3B82F6",Approve:"#10B981","Input Required":"#F59E0B"},wm={"Mark as completed":"#6B7280",Completed:"#10B981"};function jm(){const e=Fe(),[t,r]=g.useState([]),[n,i]=g.useState(!0),[a,l]=g.useState(null),[o,c]=g.useState(1),[d,m]=g.useState(0),[f,v]=g.useState(""),[y,j]=g.useState(null),[b,k]=g.useState(null),[p,u]=g.useState([]),[h,x]=g.useState("assigned_at"),[w,z]=g.useState("desc"),[S,C]=g.useState([]),[M,P]=g.useState([]),[N,A]=g.useState(null),[$,B]=g.useState(null),_=g.useRef(null),D=g.useRef(null),ne=g.useRef(null),T=f||y||b||p.length>0,L=g.useCallback(async(I=1,H=!1)=>{H||i(!0),l(null);try{const ce={page:I,page_size:10,sort_by:h,order:w};f&&(ce.search=f),y&&(ce.client_id=y),b&&(ce.project_id=b),p.length===1&&(ce.task_type=p[0]);const mt=await Oo(ce);r(H?Ji=>[...Ji,...mt.items]:mt.items),c(mt.pagination.page),m(mt.pagination.total_pages)}catch(ce){l(ce.message)}finally{i(!1)}},[f,y,b,p,h,w]);g.useEffect(()=>{(async()=>{i(!0);try{const[H,ce,mt]=await Promise.all([Oo({page:1,page_size:10,sort_by:"assigned_at",order:"desc"}),du(),_i({page:1,page_size:100})]);r(H.items),c(H.pagination.page),m(H.pagination.total_pages),C(ce.items),P(mt.items)}catch(H){l(H.message)}finally{i(!1)}})()},[]),g.useEffect(()=>(_.current&&clearTimeout(_.current),_.current=setTimeout(()=>{L(1,!1)},300),()=>{_.current&&clearTimeout(_.current)}),[f,y,b,p,h,w,L]),g.useEffect(()=>(D.current&&D.current.disconnect(),D.current=new IntersectionObserver(I=>{I[0].isIntersecting&&o<d&&!n&&L(o+1,!0)},{threshold:.1}),ne.current&&D.current.observe(ne.current),()=>{D.current&&D.current.disconnect()}),[o,d,n,L]),g.useEffect(()=>{if($){const I=setTimeout(()=>B(null),3e3);return()=>clearTimeout(I)}},[$]);const O=I=>{v(I)},G=(I,H)=>{I==="client"?j(H||null):I==="project"?k(H||null):I==="taskType"&&u(H)},ae=(I,H)=>{x(I),z(H)},Zt=async(I,H)=>{H.stopPropagation(),A(I.id);try{const ce=I.status==="Completed"?"Mark as completed":"Completed",mt=await Jh(I.id,{status:ce});r(Ji=>Ji.map(wl=>wl.id===I.id?mt:wl)),B(`Task ${ce==="Completed"?"completed":"reopened"}`)}catch(ce){B(ce.message)}finally{A(null)}},tt=()=>{L(1,!1)},Ar=I=>{e(`/projects/${I.project_id}/steps/${I.id}`)},rt=I=>{u(H=>H.includes(I)?H.filter(ce=>ce!==I):[...H,I])},qt=[{key:"client_name",header:"Client"},{key:"project_name",header:"Project"},{key:"step_name",header:"Step"},{key:"task_type",header:"Task Type",render:I=>s.jsx("span",{style:{display:"inline-block",padding:"4px 12px",borderRadius:"12px",fontSize:"12px",fontWeight:500,color:"#fff",background:Mo[I]||"#6B7280"},children:I})},{key:"status",header:"Status",render:(I,H)=>s.jsx("button",{onClick:ce=>Zt(H,ce),disabled:N===H.id,style:{display:"inline-flex",alignItems:"center",gap:"var(--space-2)",padding:"4px 12px",borderRadius:"12px",fontSize:"12px",fontWeight:500,color:"#fff",background:wm[I]||"#6B7280",border:"none",cursor:N===H.id?"wait":"pointer",opacity:N===H.id?.7:1},children:N===H.id?"Updating...":I})}];return s.jsxs(Ue,{children:[s.jsxs("div",{style:{padding:"var(--space-6)",maxWidth:"1200px",margin:"0 auto"},children:[s.jsxs("div",{className:"page-header",style:{marginBottom:"var(--space-6)"},children:[s.jsx("h1",{style:{fontSize:"24px",fontWeight:600,color:"var(--color-accent)"},children:"Worklist"}),s.jsx("p",{style:{fontSize:"14px",color:"var(--color-primary)",marginTop:"var(--space-1)"},children:"Manage your pending tasks and assignments"})]}),s.jsxs("div",{className:"filter-bar",style:{display:"flex",flexWrap:"wrap",gap:"var(--space-3)",marginBottom:"var(--space-4)",padding:"var(--space-4)",background:"var(--color-light)",borderRadius:"8px"},children:[s.jsxs("div",{style:{flex:"1 1 200px",minWidth:"200px"},children:[s.jsx("label",{style:{display:"block",fontSize:"12px",fontWeight:500,color:"var(--color-primary)",marginBottom:"var(--space-1)"},children:"Search"}),s.jsx("input",{type:"text",value:f,onChange:I=>O(I.target.value),placeholder:"Search tasks...",style:{width:"100%",padding:"var(--space-2) var(--space-3)",border:"1px solid var(--color-border)",borderRadius:"6px",fontSize:"14px",outline:"none"}})]}),s.jsxs("div",{style:{flex:"0 0 180px"},children:[s.jsx("label",{style:{display:"block",fontSize:"12px",fontWeight:500,color:"var(--color-primary)",marginBottom:"var(--space-1)"},children:"Client"}),s.jsxs("select",{value:y||"",onChange:I=>G("client",I.target.value),style:{width:"100%",padding:"var(--space-2) var(--space-3)",border:"1px solid var(--color-border)",borderRadius:"6px",fontSize:"14px",background:"#fff",outline:"none"},children:[s.jsx("option",{value:"",children:"All Clients"}),S.map(I=>s.jsx("option",{value:I.id,children:I.name},I.id))]})]}),s.jsxs("div",{style:{flex:"0 0 180px"},children:[s.jsx("label",{style:{display:"block",fontSize:"12px",fontWeight:500,color:"var(--color-primary)",marginBottom:"var(--space-1)"},children:"Project"}),s.jsxs("select",{value:b||"",onChange:I=>G("project",I.target.value),style:{width:"100%",padding:"var(--space-2) var(--space-3)",border:"1px solid var(--color-border)",borderRadius:"6px",fontSize:"14px",background:"#fff",outline:"none"},children:[s.jsx("option",{value:"",children:"All Projects"}),M.map(I=>s.jsx("option",{value:I.id,children:I.name},I.id))]})]}),s.jsxs("div",{style:{flex:"0 0 auto"},children:[s.jsx("label",{style:{display:"block",fontSize:"12px",fontWeight:500,color:"var(--color-primary)",marginBottom:"var(--space-1)"},children:"Task Type"}),s.jsx("div",{style:{display:"flex",gap:"var(--space-2)",flexWrap:"wrap"},children:ym.map(I=>s.jsx("button",{onClick:()=>rt(I),style:{padding:"6px 12px",border:"1px solid var(--color-border)",borderRadius:"6px",fontSize:"12px",fontWeight:500,background:p.includes(I)?Mo[I]:"#fff",color:p.includes(I)?"#fff":"var(--color-accent)",cursor:"pointer"},children:I},I))})]})]}),a&&s.jsxs("div",{className:"error-state",role:"alert",style:{padding:"var(--space-3) var(--space-4)",background:"#FEF2F2",border:"1px solid #FCA5A5",borderRadius:"6px",color:"#DC2626",marginBottom:"var(--space-4)",display:"flex",alignItems:"center",justifyContent:"space-between"},children:[s.jsx("span",{children:a}),s.jsx("button",{onClick:tt,style:{padding:"6px 12px",background:"#DC2626",color:"#fff",border:"none",borderRadius:"4px",cursor:"pointer",fontSize:"12px",fontWeight:500},children:"Retry"})]}),s.jsx("div",{className:"data-table-wrapper",children:n&&t.length===0?s.jsx("div",{className:"skeleton-container",style:{display:"flex",flexDirection:"column",gap:"var(--space-2)"},children:Array.from({length:5}).map((I,H)=>s.jsx("div",{className:"skeleton-row",style:{height:"48px",borderRadius:"4px",background:"linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%)",backgroundSize:"200% 100%",animation:"skeleton-pulse 1.5s infinite"}},H))}):!n&&t.length===0?s.jsxs("div",{className:"empty-state",style:{textAlign:"center",padding:"var(--space-16) var(--space-4)",color:"var(--color-text-secondary)"},children:[s.jsx("p",{style:{fontSize:"1rem",fontWeight:500,color:"var(--color-accent)"},children:T?"No matching tasks found":"No tasks pending"}),s.jsx("p",{style:{fontSize:"0.875rem",marginTop:"var(--space-2)",color:"var(--color-primary)"},children:T?"Try adjusting your filters to see more results.":"You're all caught up! Check back later for new tasks."})]}):s.jsxs(s.Fragment,{children:[s.jsx(yl,{columns:qt,data:t,sortable:["client_name","project_name","step_name","task_type"],onSort:ae,onRowClick:Ar}),o<d&&s.jsx("div",{ref:ne,style:{height:"48px",display:"flex",alignItems:"center",justifyContent:"center",color:"var(--color-primary)",fontSize:"14px"},children:n?"Loading more...":"Scroll for more"})]})}),$&&s.jsx("div",{style:{position:"fixed",bottom:"var(--space-6)",right:"var(--space-6)",padding:"var(--space-3) var(--space-4)",background:"var(--color-accent)",color:"#fff",borderRadius:"8px",fontSize:"14px",fontWeight:500,boxShadow:"0 4px 12px rgba(0,0,0,0.15)",zIndex:1e3},children:$})]}),s.jsx("style",{children:`
        @keyframes skeleton-pulse {
          0%   { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
        .data-table-wrapper {
          background: var(--color-secondary);
          border-radius: 8px;
          border: 1px solid var(--color-border);
          overflow: hidden;
        }
        .data-table {
          width: 100%;
          border-collapse: collapse;
        }
        .data-table th {
          text-align: left;
          padding: var(--space-3) var(--space-4);
          font-size: 12px;
          font-weight: 600;
          color: var(--color-primary);
          background: var(--color-light);
          border-bottom: 1px solid var(--color-border);
          white-space: nowrap;
        }
        .data-table th:hover {
          background: rgba(0,0,0,0.04);
        }
        .data-table td {
          padding: var(--space-3) var(--space-4);
          font-size: 14px;
          color: var(--color-accent);
          border-bottom: 1px solid var(--color-border);
        }
        .data-table tbody tr:hover {
          background: rgba(0,0,0,0.02);
        }
        .data-table tbody tr:last-child td {
          border-bottom: none;
        }
        .data-table-empty {
          padding: var(--space-8);
          text-align: center;
          color: var(--color-primary);
        }
        .data-table-loading {
          padding: var(--space-8);
          text-align: center;
          color: var(--color-primary);
        }
      `})]})}const bm=["Research","Data Analysis","Support","Creative","Custom"];function km(){const e=Fe(),[t,r]=g.useState([]),[n,i]=g.useState(!0),[a,l]=g.useState(null),[o,c]=g.useState(""),[d,m]=g.useState(null),[f,v]=g.useState(1),[y,j]=g.useState(0),[b,k]=g.useState(new Set),[p,u]=g.useState(null),[h,x]=g.useState(null),w=async(N={},A=!1)=>{var $,B;i(!0),l(null);try{const _=await tm({...N,status:"published",page:N.page||1,page_size:12});r(A?D=>[...D,..._.items]:_.items),j((($=_.pagination)==null?void 0:$.total_pages)||0),v(((B=_.pagination)==null?void 0:B.page)||1)}catch(_){l(_.message)}finally{i(!1)}};g.useEffect(()=>{const N={};o&&(N.search=o),d&&(N.category=d),w(N)},[o,d]);const z=N=>{c(N),v(1)},S=N=>{m(N),v(1)},C=async(N,A)=>{if(A.stopPropagation(),!b.has(N.id)){u(N.id);try{await pm({entity_type:"agent",entity_id:N.id}),k($=>new Set($).add(N.id)),x(`Added "${N.name}" to favorites`),setTimeout(()=>x(null),3e3)}catch($){x($.message),setTimeout(()=>x(null),3e3)}finally{u(null)}}},M=()=>{const A={page:f+1};o&&(A.search=o),d&&(A.category=d),w(A,!0)},P=N=>{e(`/marketplace/${N.id}`)};return s.jsxs(Ue,{children:[s.jsxs("div",{className:"page-content",style:{padding:"var(--space-6)",maxWidth:"1200px",margin:"0 auto"},children:[s.jsxs("div",{className:"page-header",style:{marginBottom:"var(--space-6)"},children:[s.jsx("h1",{style:{fontSize:"1.75rem",fontWeight:600,color:"var(--color-accent)",marginBottom:"var(--space-2)"},children:"Marketplace"}),s.jsx("p",{style:{fontSize:"0.875rem",color:"var(--color-primary)"},children:"Discover and add published agents to your favorites"})]}),s.jsx("div",{style:{marginBottom:"var(--space-4)"},children:s.jsx("input",{type:"text",placeholder:"Search agents...",value:o,onChange:N=>z(N.target.value),style:{width:"100%",maxWidth:"400px",padding:"var(--space-3) var(--space-4)",border:"1px solid var(--color-border)",borderRadius:"8px",fontSize:"0.875rem",color:"var(--color-accent)",background:"var(--color-secondary)",outline:"none"}})}),s.jsxs("div",{className:"filter-tabs",style:{display:"flex",gap:"var(--space-2)",marginBottom:"var(--space-6)",flexWrap:"wrap"},children:[s.jsx("button",{onClick:()=>S(null),style:{padding:"var(--space-2) var(--space-4)",borderRadius:"20px",border:"1px solid var(--color-border)",background:d===null?"var(--color-accent)":"var(--color-secondary)",color:d===null?"var(--color-secondary)":"var(--color-accent)",fontSize:"0.875rem",fontWeight:500,cursor:"pointer",transition:"all 0.15s ease"},children:"All"}),bm.map(N=>s.jsx("button",{onClick:()=>S(N),style:{padding:"var(--space-2) var(--space-4)",borderRadius:"20px",border:"1px solid var(--color-border)",background:d===N?"var(--color-accent)":"var(--color-secondary)",color:d===N?"var(--color-secondary)":"var(--color-accent)",fontSize:"0.875rem",fontWeight:500,cursor:"pointer",transition:"all 0.15s ease"},children:N},N))]}),a&&s.jsx("div",{className:"error-banner",role:"alert",style:{padding:"var(--space-3) var(--space-4)",background:"#FEF2F2",border:"1px solid #FCA5A5",borderRadius:"6px",color:"#DC2626",marginBottom:"var(--space-4)"},children:a}),n&&t.length===0&&s.jsx("div",{className:"skeleton-container",style:{display:"grid",gridTemplateColumns:"repeat(auto-fill, minmax(280px, 1fr))",gap:"var(--space-4)"},children:Array.from({length:6}).map((N,A)=>s.jsx("div",{className:"skeleton-row",style:{height:"200px",borderRadius:"12px",background:"linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%)",backgroundSize:"200% 100%",animation:"skeleton-pulse 1.5s infinite"}},A))}),!n&&t.length===0&&s.jsxs("div",{className:"empty-state",style:{textAlign:"center",padding:"var(--space-16) var(--space-4)",color:"var(--color-text-secondary)"},children:[s.jsx("p",{style:{fontSize:"1rem",fontWeight:500,color:"var(--color-primary)"},children:"No agents available"}),s.jsx("p",{style:{fontSize:"0.875rem",marginTop:"var(--space-2)",color:"var(--color-primary)"},children:"Try adjusting your search or category filter."})]}),t.length>0&&s.jsx("div",{className:"agent-grid",style:{display:"grid",gridTemplateColumns:"repeat(auto-fill, minmax(280px, 1fr))",gap:"var(--space-4)"},children:t.map(N=>s.jsxs("div",{className:"agent-card",onClick:()=>P(N),style:{background:"var(--color-secondary)",border:"1px solid var(--color-border)",borderRadius:"12px",padding:"var(--space-4)",cursor:"pointer",transition:"transform 0.2s ease, box-shadow 0.2s ease",position:"relative"},onMouseEnter:A=>{A.currentTarget.style.transform="translateY(-2px)",A.currentTarget.style.boxShadow="0px 4px 16px rgba(0,0,0,0.08)"},onMouseLeave:A=>{A.currentTarget.style.transform="translateY(0)",A.currentTarget.style.boxShadow="none"},children:[s.jsxs("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:"var(--space-3)"},children:[s.jsx("div",{style:{width:"48px",height:"48px",borderRadius:"12px",background:"linear-gradient(135deg, var(--color-teal-start), var(--color-gold-end))",display:"flex",alignItems:"center",justifyContent:"center",fontSize:"1.25rem",color:"var(--color-secondary)"},children:N.icon||N.name.charAt(0).toUpperCase()}),s.jsx("button",{onClick:A=>C(N,A),disabled:p===N.id,style:{background:"transparent",border:"none",cursor:b.has(N.id)?"default":"pointer",padding:"var(--space-1)",fontSize:"1.25rem",color:b.has(N.id)?"var(--color-warning)":"var(--color-primary)",opacity:p===N.id?.5:1},"aria-label":b.has(N.id)?"Added to favorites":"Add to favorites",children:b.has(N.id)?"★":"☆"})]}),s.jsx("h3",{style:{fontSize:"1rem",fontWeight:600,color:"var(--color-accent)",marginBottom:"var(--space-2)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"},children:N.name}),s.jsx("p",{style:{fontSize:"0.875rem",color:"var(--color-primary)",marginBottom:"var(--space-3)",display:"-webkit-box",WebkitLineClamp:2,WebkitBoxOrient:"vertical",overflow:"hidden",minHeight:"40px"},children:N.description||"No description available"}),s.jsxs("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center"},children:[s.jsx("span",{style:{padding:"var(--space-1) var(--space-2)",background:"var(--color-light)",borderRadius:"6px",fontSize:"0.75rem",color:"var(--color-primary)",fontWeight:500},children:N.category}),N.model_name&&s.jsx("span",{style:{fontSize:"0.75rem",color:"var(--color-primary)"},children:N.model_name})]})]},N.id))}),!n&&f<y&&s.jsx("div",{style:{textAlign:"center",marginTop:"var(--space-8)"},children:s.jsx("button",{onClick:M,style:{padding:"var(--space-3) var(--space-6)",borderRadius:"8px",border:"1px solid var(--color-border)",background:"var(--color-secondary)",color:"var(--color-accent)",fontSize:"0.875rem",fontWeight:500,cursor:"pointer",transition:"background 0.15s ease"},onMouseEnter:N=>N.currentTarget.style.background="var(--color-light)",onMouseLeave:N=>N.currentTarget.style.background="var(--color-secondary)",children:"Load More"})}),n&&t.length>0&&s.jsx("div",{style:{textAlign:"center",marginTop:"var(--space-4)",color:"var(--color-primary)"},children:"Loading more..."})]}),h&&s.jsx("div",{style:{position:"fixed",bottom:"var(--space-6)",right:"var(--space-6)",padding:"var(--space-3) var(--space-4)",background:"var(--color-accent)",color:"var(--color-secondary)",borderRadius:"8px",fontSize:"0.875rem",boxShadow:"0px 4px 12px rgba(0,0,0,0.15)",zIndex:1e3},children:h})]})}function zm(){const e=Fe(),[t,r]=g.useState([]),[n,i]=g.useState([]),[a,l]=g.useState(!0),[o,c]=g.useState(null),[d,m]=g.useState(!1),[f,v]=g.useState(""),[y,j]=g.useState(null),[b,k]=g.useState(null),[p,u]=g.useState(null),[h,x]=g.useState(null),[w,z]=g.useState(!1),[S,C]=g.useState({name:"",description:"",client_id:""}),M=async()=>{l(!0),c(null);try{const _={};f&&(_.search=f),y&&(_.client_id=y);const D=await _i(_);r(D.items)}catch(_){c(_.message)}finally{l(!1)}};g.useEffect(()=>{(async()=>{l(!0),c(null);try{const[D,ne]=await Promise.all([_i(),du()]);r(D.items),i(ne.items)}catch(D){c(D.message)}finally{l(!1)}})()},[]),g.useEffect(()=>{if(!a){const _=setTimeout(()=>{M()},300);return()=>clearTimeout(_)}},[f,y]),g.useEffect(()=>{if(b){const _=setTimeout(()=>k(null),3e3);return()=>clearTimeout(_)}},[b]);const P=async _=>{if(_.preventDefault(),!(!S.name.trim()||!S.client_id)){z(!0);try{const D=await Zh(S);r(ne=>[...ne,D]),m(!1),C({name:"",description:"",client_id:""}),k("Project created successfully")}catch(D){k(D.message)}finally{z(!1)}}},N=async _=>{if(window.confirm("Delete this project?")){x(_);try{await qh(_),r(D=>D.filter(ne=>ne.id!==_)),k("Project deleted")}catch(D){k(D.message)}finally{x(null)}}},A=async _=>{u(_.id);try{const D=await em(_.id,!_.archived);r(ne=>ne.map(T=>T.id===D.id?D:T)),k(D.archived?"Project archived":"Project unarchived")}catch(D){k(D.message)}finally{u(null)}},$=_=>{e(`/projects/${_.id}`)},B=[{key:"name",header:"Project Name"},{key:"client_name",header:"Client"},{key:"created_at",header:"Created",render:_=>new Date(_).toLocaleDateString()},{key:"archived",header:"Status",render:_=>s.jsx("span",{style:{display:"inline-block",padding:"4px 8px",borderRadius:"4px",fontSize:"12px",fontWeight:500,background:_?"#6B7280":"#10B981",color:"#fff"},children:_?"Archived":"Active"})},{key:"id",header:"Actions",render:(_,D)=>s.jsxs("div",{style:{display:"flex",gap:"var(--space-2)"},children:[s.jsx("button",{onClick:ne=>{ne.stopPropagation(),A(D)},disabled:p===D.id,style:{padding:"4px 8px",fontSize:"12px",border:"1px solid var(--color-border)",borderRadius:"4px",background:"transparent",cursor:p===D.id?"not-allowed":"pointer",color:"var(--color-accent)"},children:p===D.id?"...":D.archived?"Unarchive":"Archive"}),s.jsx("button",{onClick:ne=>{ne.stopPropagation(),N(D.id)},disabled:h===D.id,style:{padding:"4px 8px",fontSize:"12px",border:"1px solid #FCA5A5",borderRadius:"4px",background:"transparent",cursor:h===D.id?"not-allowed":"pointer",color:"#DC2626"},children:h===D.id?"...":"Delete"})]})}];return s.jsx(Ue,{children:s.jsxs("div",{style:{padding:"var(--space-6)",maxWidth:"1200px",margin:"0 auto"},children:[b&&s.jsx("div",{style:{position:"fixed",top:"calc(var(--topbar-height) + var(--space-4))",right:"var(--space-6)",padding:"var(--space-3) var(--space-4)",background:"var(--color-surface)",color:"var(--color-text)",borderRadius:"6px",zIndex:1e3,boxShadow:"0 2px 8px rgba(0,0,0,0.15)"},children:b}),s.jsxs("div",{className:"page-header",style:{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"var(--space-6)"},children:[s.jsx("h1",{style:{fontSize:"24px",fontWeight:600,color:"var(--color-accent)"},children:"Projects"}),s.jsx("button",{onClick:()=>m(!0),style:{padding:"var(--space-2) var(--space-4)",background:"linear-gradient(90deg, var(--color-teal-start), var(--color-gold-end))",color:"#fff",border:"none",borderRadius:"8px",fontSize:"14px",fontWeight:500,cursor:"pointer"},children:"Create Project"})]}),s.jsxs("div",{className:"filter-bar",style:{display:"flex",gap:"var(--space-4)",marginBottom:"var(--space-4)"},children:[s.jsx("input",{type:"text",placeholder:"Search projects",value:f,onChange:_=>v(_.target.value),style:{flex:1,maxWidth:"300px",padding:"var(--space-2) var(--space-3)",border:"1px solid var(--color-border)",borderRadius:"6px",fontSize:"14px",outline:"none"}}),s.jsxs("select",{value:y||"",onChange:_=>j(_.target.value||null),style:{padding:"var(--space-2) var(--space-3)",border:"1px solid var(--color-border)",borderRadius:"6px",fontSize:"14px",outline:"none",minWidth:"180px"},children:[s.jsx("option",{value:"",children:"All Clients"}),n.map(_=>s.jsx("option",{value:_.id,children:_.name},_.id))]})]}),o&&s.jsx("div",{className:"error-banner",role:"alert",style:{padding:"var(--space-3) var(--space-4)",background:"#FEF2F2",border:"1px solid #FCA5A5",borderRadius:"6px",color:"#DC2626",marginBottom:"var(--space-4)"},children:o}),a&&s.jsx("div",{className:"skeleton-container",style:{display:"flex",flexDirection:"column",gap:"var(--space-2)"},children:Array.from({length:5}).map((_,D)=>s.jsx("div",{className:"skeleton-row",style:{height:"48px",borderRadius:"4px",background:"linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%)",backgroundSize:"200% 100%",animation:"skeleton-pulse 1.5s infinite"}},D))}),!a&&t.length===0&&s.jsxs("div",{className:"empty-state",style:{textAlign:"center",padding:"var(--space-16) var(--space-4)",color:"var(--color-text-secondary)"},children:[s.jsx("p",{style:{fontSize:"1rem",fontWeight:500,color:"var(--color-accent)"},children:"No projects found"}),s.jsx("p",{style:{fontSize:"0.875rem",marginTop:"var(--space-2)",color:"var(--color-primary)"},children:"Try adjusting your filters or create your first project to get started."})]}),!a&&t.length>0&&s.jsx("div",{className:"data-table-wrapper",style:{background:"var(--color-secondary)",borderRadius:"8px",border:"1px solid var(--color-border)",overflow:"hidden"},children:s.jsx(yl,{columns:B,data:t,sortable:["name","client_name","created_at"],onRowClick:$})}),d&&s.jsx("div",{style:{position:"fixed",top:0,left:0,right:0,bottom:0,background:"rgba(0,0,0,0.5)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:1e3},onClick:()=>m(!1),children:s.jsxs("div",{style:{background:"var(--color-secondary)",borderRadius:"12px",padding:"var(--space-6)",width:"100%",maxWidth:"480px",boxShadow:"0 4px 24px rgba(0,0,0,0.15)"},onClick:_=>_.stopPropagation(),children:[s.jsx("h2",{style:{fontSize:"18px",fontWeight:600,marginBottom:"var(--space-4)",color:"var(--color-accent)"},children:"Create Project"}),s.jsxs("form",{onSubmit:P,children:[s.jsxs("div",{style:{marginBottom:"var(--space-4)"},children:[s.jsxs("label",{style:{display:"block",fontSize:"14px",fontWeight:500,marginBottom:"var(--space-1)",color:"var(--color-accent)"},children:["Project Name ",s.jsx("span",{style:{color:"#DC2626"},children:"*"})]}),s.jsx("input",{type:"text",value:S.name,onChange:_=>C({...S,name:_.target.value}),required:!0,style:{width:"100%",padding:"var(--space-2) var(--space-3)",border:"1px solid var(--color-border)",borderRadius:"6px",fontSize:"14px",outline:"none"}})]}),s.jsxs("div",{style:{marginBottom:"var(--space-4)"},children:[s.jsx("label",{style:{display:"block",fontSize:"14px",fontWeight:500,marginBottom:"var(--space-1)",color:"var(--color-accent)"},children:"Description"}),s.jsx("textarea",{value:S.description||"",onChange:_=>C({...S,description:_.target.value}),rows:3,style:{width:"100%",padding:"var(--space-2) var(--space-3)",border:"1px solid var(--color-border)",borderRadius:"6px",fontSize:"14px",outline:"none",resize:"vertical"}})]}),s.jsxs("div",{style:{marginBottom:"var(--space-6)"},children:[s.jsxs("label",{style:{display:"block",fontSize:"14px",fontWeight:500,marginBottom:"var(--space-1)",color:"var(--color-accent)"},children:["Client ",s.jsx("span",{style:{color:"#DC2626"},children:"*"})]}),s.jsxs("select",{value:S.client_id,onChange:_=>C({...S,client_id:_.target.value}),required:!0,style:{width:"100%",padding:"var(--space-2) var(--space-3)",border:"1px solid var(--color-border)",borderRadius:"6px",fontSize:"14px",outline:"none"},children:[s.jsx("option",{value:"",children:"Select a client"}),n.map(_=>s.jsx("option",{value:_.id,children:_.name},_.id))]})]}),s.jsxs("div",{style:{display:"flex",gap:"var(--space-3)",justifyContent:"flex-end"},children:[s.jsx("button",{type:"button",onClick:()=>m(!1),style:{padding:"var(--space-2) var(--space-4)",border:"1px solid var(--color-border)",borderRadius:"6px",background:"transparent",fontSize:"14px",cursor:"pointer",color:"var(--color-accent)"},children:"Cancel"}),s.jsx("button",{type:"submit",disabled:w||!S.name.trim()||!S.client_id,style:{padding:"var(--space-2) var(--space-4)",background:"linear-gradient(90deg, var(--color-teal-start), var(--color-gold-end))",color:"#fff",border:"none",borderRadius:"6px",fontSize:"14px",fontWeight:500,cursor:w?"not-allowed":"pointer",opacity:w||!S.name.trim()||!S.client_id?.6:1},children:w?"Creating...":"Create Project"})]})]})]})})]})})}const Nm=[null,"agent","project","chat"],Sm={agent:"#8B5CF6",project:"#3B82F6",chat:"#10B981"};function Cm(){const e=Fe(),[t,r]=g.useState([]),[n,i]=g.useState(!0),[a,l]=g.useState(null),[o,c]=g.useState(null),[d,m]=g.useState(null),f=async(k={})=>{i(!0),l(null);try{const p=await um(k);r(p.items)}catch(p){l(p.message)}finally{i(!1)}};g.useEffect(()=>{const k={};o&&(k.entity_type=o),f(k)},[o]);const v=k=>{c(k)},y=async(k,p)=>{if(k.stopPropagation(),!d){m(p);try{await fm(p),r(u=>u.filter(h=>h.id!==p))}catch(u){l(u.message)}finally{m(null)}}},j=k=>{const u={agent:"/marketplace",project:"/projects",chat:"/"}[k.entity_type]||"/";e(`${u}/${k.entity_id}`)},b=[{key:"entity_name",header:"Name",render:k=>s.jsx("span",{style:{fontWeight:500,color:"var(--color-accent)"},children:String(k)})},{key:"entity_type",header:"Type",render:k=>{const p=k;return s.jsx("span",{style:{display:"inline-block",padding:"4px 12px",borderRadius:"9999px",fontSize:"12px",fontWeight:500,color:"#FFFFFF",background:Sm[p]||"var(--color-primary)",textTransform:"capitalize"},children:p})}},{key:"created_at",header:"Added",render:k=>{const p=new Date(String(k));return s.jsx("span",{style:{color:"var(--color-primary)",fontSize:"14px"},children:p.toLocaleDateString()})}},{key:"id",header:"",render:(k,p)=>s.jsx("button",{onClick:u=>y(u,p.id),disabled:d===p.id,style:{padding:"var(--space-2) var(--space-3)",border:"1px solid var(--color-border)",borderRadius:"6px",background:d===p.id?"var(--color-muted)":"transparent",color:"var(--color-error)",fontSize:"12px",fontWeight:500,cursor:d===p.id?"not-allowed":"pointer",transition:"background 0.15s ease"},children:d===p.id?"Removing…":"Remove"})}];return s.jsx(Ue,{children:s.jsxs("div",{style:{padding:"var(--space-6)",maxWidth:"1200px",margin:"0 auto"},children:[s.jsxs("div",{className:"page-header",style:{marginBottom:"var(--space-6)"},children:[s.jsx("h1",{style:{fontSize:"24px",fontWeight:600,color:"var(--color-accent)",marginBottom:"var(--space-2)"},children:"Favorites"}),s.jsx("p",{style:{fontSize:"14px",color:"var(--color-primary)"},children:"Your saved agents, projects, and chats"})]}),s.jsx("div",{className:"filter-tabs",style:{display:"flex",gap:"var(--space-2)",marginBottom:"var(--space-6)",borderBottom:"1px solid var(--color-border)",paddingBottom:"var(--space-3)"},children:Nm.map(k=>s.jsx("button",{onClick:()=>v(k),style:{padding:"var(--space-2) var(--space-4)",border:"none",borderRadius:"6px",background:o===k?"var(--color-accent)":"transparent",color:o===k?"var(--color-secondary)":"var(--color-primary)",fontSize:"14px",fontWeight:500,cursor:"pointer",transition:"all 0.15s ease",textTransform:"capitalize"},children:k||"All"},k||"all"))}),a&&s.jsx("div",{className:"error-banner",role:"alert",style:{padding:"var(--space-3) var(--space-4)",background:"#FEF2F2",border:"1px solid #FCA5A5",borderRadius:"6px",color:"#DC2626",marginBottom:"var(--space-4)"},children:a}),n&&s.jsx("div",{className:"skeleton-container",style:{display:"flex",flexDirection:"column",gap:"var(--space-2)"},children:Array.from({length:5}).map((k,p)=>s.jsx("div",{className:"skeleton-row",style:{height:"48px",borderRadius:"4px",background:"linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%)",backgroundSize:"200% 100%",animation:"skeleton-pulse 1.5s infinite"}},p))}),!n&&t.length===0&&s.jsxs("div",{className:"empty-state",style:{textAlign:"center",padding:"var(--space-16) var(--space-4)",color:"var(--color-text-secondary)"},children:[s.jsx("p",{style:{fontSize:"1rem",fontWeight:500,color:"var(--color-accent)"},children:"No favorites yet"}),s.jsx("p",{style:{fontSize:"0.875rem",marginTop:"var(--space-2)",color:"var(--color-primary)"},children:"Start adding agents, projects, or chats to your favorites."})]}),!n&&t.length>0&&s.jsx("div",{className:"data-table-wrapper",style:{background:"var(--color-secondary)",borderRadius:"12px",border:"1px solid var(--color-border)",overflow:"hidden"},children:s.jsx(yl,{columns:b,data:t,sortable:["entity_name","entity_type","created_at"],onRowClick:j})})]})})}const Em=[{label:"Identity",active:!0},{label:"Instructions",active:!1},{label:"Intelligence",active:!1},{label:"Knowledge",active:!1},{label:"Test & Preview",active:!1},{label:"Publish",active:!1}],Fm=[{id:"robot",src:`${E}/icons/agent-creation-8.svg`},{id:"chat",src:`${E}/icons/agent-creation-9.svg`},{id:"heart",src:`${E}/icons/agent-creation-10.svg`},{id:"lightning",src:`${E}/icons/agent-creation-11.svg`},{id:"chart",src:`${E}/icons/agent-creation-12.svg`},{id:"rain-cloud",src:`${E}/icons/rain-cloud.svg`}];function Pm(){var u,h,x;const e=Fe(),{state:t,setState:r}=Rr(),[n,i]=g.useState(((u=t.identity)==null?void 0:u.name)||""),[a,l]=g.useState(((h=t.identity)==null?void 0:h.description)||""),[o,c]=g.useState(((x=t.identity)==null?void 0:x.icon)||null),[d,m]=g.useState(!1),[f,v]=g.useState({}),y=()=>{const w={};return n.trim()||(w.name="Agent name is required"),v(w),Object.keys(w).length===0},j=w=>{c(w===o?null:w)},b=async()=>{if(y()){m(!0);try{const w={name:n.trim(),description:a.trim()||null,icon:o},z=await rm(w);r(S=>({...S,agentId:z.id,identity:{name:n.trim(),description:a.trim(),icon:o}})),e("/agents/create/instructions")}catch(w){v({submit:w.message})}finally{m(!1)}}},k=()=>{window.confirm("Discard changes?")&&e("/")},p=()=>{e("/")};return s.jsxs(Ue,{hideNav:!0,children:[s.jsxs("div",{className:"wizard-page",children:[s.jsxs("div",{className:"wizard-bg-effects",children:[s.jsx("div",{className:"wizard-bg-ellipse wizard-bg-ellipse-1"}),s.jsx("div",{className:"wizard-bg-ellipse wizard-bg-ellipse-2"}),s.jsx("div",{className:"wizard-bg-ellipse wizard-bg-ellipse-3"}),s.jsx("div",{className:"wizard-bg-ellipse wizard-bg-ellipse-4"})]}),s.jsxs("div",{className:"wizard-container",children:[s.jsxs("div",{className:"wizard-sidebar",children:[s.jsxs("div",{className:"wizard-sidebar-header",children:[s.jsx("span",{className:"wizard-sidebar-title",children:"Create Agent"}),s.jsx("div",{className:"wizard-progress-bar",children:s.jsx("div",{className:"wizard-progress-fill",style:{width:"5%"}})}),s.jsx("span",{className:"wizard-progress-text",children:"5% completed"})]}),s.jsx("div",{className:"wizard-divider"}),s.jsx("div",{className:"wizard-stepper",children:Em.map((w,z)=>s.jsxs("div",{className:`wizard-step ${z===0?"wizard-step-active":""}`,children:[s.jsx("div",{className:`wizard-step-indicator ${z===0?"wizard-step-indicator-active":""}`}),s.jsx("span",{className:`wizard-step-label ${z===0?"wizard-step-label-active":""}`,children:w.label})]},w.label))})]}),s.jsxs("div",{className:"wizard-main",children:[s.jsxs("div",{className:"wizard-header",children:[s.jsxs("div",{className:"wizard-header-content",children:[s.jsx("h1",{className:"wizard-title",children:"Create Your Agent Identity"}),s.jsx("p",{className:"wizard-subtitle",children:"Start with the basics - what to call this agent and how to identify it across your workspace"})]}),s.jsx("button",{className:"wizard-close-btn",onClick:k,"aria-label":"Close",children:s.jsx("img",{src:`${E}/icons/agent-creation-6.svg`,alt:"Close",style:{width:16,height:16}})})]}),s.jsxs("div",{className:"wizard-content",children:[s.jsxs("div",{className:"wizard-form-group",children:[s.jsx("label",{className:"wizard-label",children:"Agent Name *"}),s.jsx("input",{type:"text",className:`wizard-input ${f.name?"wizard-input-error":""}`,placeholder:"e.g., Research Assistant, Data Analyst...",value:n,onChange:w=>i(w.target.value)}),f.name&&s.jsx("span",{className:"wizard-error",children:f.name})]}),s.jsxs("div",{className:"wizard-form-group",children:[s.jsxs("div",{className:"wizard-label-row",children:[s.jsx("label",{className:"wizard-label",children:"Agent Description"}),s.jsx("img",{src:`${E}/icons/info-circle.svg`,alt:"Info",className:"wizard-info-icon"})]}),s.jsx("textarea",{className:"wizard-textarea",placeholder:"Describe what your agent does...",value:a,onChange:w=>l(w.target.value),rows:4})]}),s.jsxs("div",{className:"wizard-form-group",children:[s.jsx("label",{className:"wizard-label",children:"Select Agent Icon"}),s.jsx("div",{className:"icon-grid",children:Fm.map(w=>s.jsx("button",{type:"button",className:`icon-grid-item ${o===w.id?"icon-grid-item-selected":""}`,onClick:()=>j(w.id),children:s.jsx("img",{src:w.src,alt:w.id,style:{width:24,height:24}})},w.id))})]}),f.submit&&s.jsx("div",{className:"wizard-error-banner",children:f.submit})]}),s.jsxs("div",{className:"wizard-footer",children:[s.jsx("button",{className:"wizard-btn wizard-btn-secondary",onClick:p,disabled:d,children:"Previous"}),s.jsx("button",{className:"wizard-btn wizard-btn-primary",onClick:b,disabled:d,children:d?"Creating...":"Next"})]})]}),s.jsxs("div",{className:"wizard-chat-panel",children:[s.jsxs("div",{className:"wizard-chat-header",children:[s.jsx("span",{className:"wizard-chat-title",children:"Chat"}),s.jsxs("div",{className:"wizard-chat-actions",children:[s.jsx("img",{src:`${E}/icons/clock-fast-forward.svg`,alt:"History",style:{width:18,height:18}}),s.jsx("img",{src:`${E}/icons/agent-creation-7.svg`,alt:"Expand",style:{width:11,height:11}})]})]}),s.jsxs("div",{className:"wizard-chat-content",children:[s.jsx("p",{className:"wizard-chat-message",children:"Create an agent to automate tasks, generate insights, and support your workflows. Customize its behavior, knowledge, and capabilities to get consistent, goal-driven results"}),s.jsxs("div",{className:"wizard-chat-meta",children:[s.jsxs("div",{className:"wizard-chat-meta-item",children:[s.jsx("img",{src:`${E}/icons/clock.svg`,alt:"Time",style:{width:16,height:16}}),s.jsx("span",{children:"2s"})]}),s.jsx("img",{src:`${E}/icons/copy-06.svg`,alt:"Copy",style:{width:16,height:16}}),s.jsx("img",{src:`${E}/icons/thumbs-up.svg`,alt:"Like",style:{width:16,height:16}}),s.jsx("img",{src:`${E}/icons/thumbs-down.svg`,alt:"Dislike",style:{width:16,height:16}}),s.jsx("img",{src:`${E}/icons/container-6.svg`,alt:"More",style:{width:16,height:16}})]})]}),s.jsxs("div",{className:"wizard-chat-input-area",children:[s.jsx("input",{type:"text",className:"wizard-chat-input",placeholder:"Type here"}),s.jsxs("div",{className:"wizard-chat-input-actions",children:[s.jsxs("div",{className:"wizard-chat-tags",children:[s.jsxs("div",{className:"wizard-chat-tag",children:[s.jsx("span",{children:"Agent"}),s.jsx("img",{src:`${E}/icons/chevron-down.svg`,alt:"Dropdown",style:{width:18,height:18}})]}),s.jsxs("div",{className:"wizard-chat-tag",children:[s.jsx("span",{children:"Auto"}),s.jsx("img",{src:`${E}/icons/chevron-down.svg`,alt:"Dropdown",style:{width:18,height:18}})]})]}),s.jsxs("div",{className:"wizard-chat-btns",children:[s.jsx("button",{className:"wizard-chat-btn",children:s.jsx("img",{src:`${E}/icons/plus.svg`,alt:"Add",style:{width:18,height:18}})}),s.jsx("button",{className:"wizard-chat-btn",children:s.jsx("img",{src:`${E}/icons/microphone-01.svg`,alt:"Mic",style:{width:18,height:18}})}),s.jsx("button",{className:"wizard-chat-btn",children:s.jsx("img",{src:`${E}/icons/arrow-3-2.svg`,alt:"Send",style:{width:12,height:12}})})]})]})]})]})]})]}),s.jsx("style",{children:`
        .wizard-page {
          position: relative;
          min-height: calc(100vh - var(--topbar-height));
          background: #FFFFFF;
          overflow: hidden;
        }
        .wizard-bg-effects {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          pointer-events: none;
          overflow: hidden;
        }
        .wizard-bg-ellipse {
          position: absolute;
          border-radius: 50%;
          filter: blur(300px);
        }
        .wizard-bg-ellipse-1 {
          width: 496px;
          height: 496px;
          right: -50px;
          bottom: -200px;
          background: rgba(239, 227, 203, 0.15);
        }
        .wizard-bg-ellipse-2 {
          width: 496px;
          height: 496px;
          left: 300px;
          top: -400px;
          background: rgba(239, 236, 229, 0.54);
        }
        .wizard-bg-ellipse-3 {
          width: 496px;
          height: 496px;
          left: -300px;
          top: 200px;
          background: rgba(239, 227, 203, 0.55);
        }
        .wizard-bg-ellipse-4 {
          width: 496px;
          height: 496px;
          left: -200px;
          top: -150px;
          background: rgba(123, 185, 190, 0.20);
        }
        .wizard-container {
          position: relative;
          z-index: 1;
          display: flex;
          max-width: 1400px;
          margin: 0 auto;
          padding: var(--space-6);
          gap: var(--space-4);
          min-height: calc(100vh - var(--topbar-height));
        }
        .wizard-sidebar {
          width: 197px;
          min-width: 197px;
          background: #FFFFFF;
          border: 1px solid var(--color-border);
          border-radius: 8px;
          padding: var(--space-4);
          height: fit-content;
        }
        .wizard-sidebar-header {
          display: flex;
          flex-direction: column;
          gap: var(--space-2);
          margin-bottom: var(--space-4);
        }
        .wizard-sidebar-title {
          font-size: 14px;
          font-weight: 500;
          color: #1D163D;
          letter-spacing: -0.14px;
        }
        .wizard-progress-bar {
          width: 100%;
          height: 6px;
          background: rgba(223, 231, 232, 0.6);
          border-radius: 888px;
          overflow: hidden;
        }
        .wizard-progress-fill {
          height: 100%;
          background: linear-gradient(153deg, #46AFB8 0%, #D9A439 100%);
          border-radius: 888px;
          transition: width 0.3s ease;
        }
        .wizard-progress-text {
          font-size: 10px;
          font-weight: 400;
          color: #74777A;
          letter-spacing: -0.1px;
        }
        .wizard-divider {
          height: 1px;
          background: var(--color-border);
          margin: var(--space-3) 0;
        }
        .wizard-stepper {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }
        .wizard-step {
          display: flex;
          align-items: center;
          gap: var(--space-2);
        }
        .wizard-step-indicator {
          width: 14px;
          height: 14px;
          border-radius: 50%;
          border: 1px solid var(--color-border);
          flex-shrink: 0;
        }
        .wizard-step-indicator-active {
          border: 2px solid #46AFB8;
        }
        .wizard-step-label {
          font-size: 14px;
          font-weight: 400;
          color: #74777A;
          line-height: 150%;
          letter-spacing: -0.14px;
        }
        .wizard-step-label-active {
          font-weight: 500;
          color: #1D163D;
        }
        .wizard-main {
          flex: 1;
          background: linear-gradient(155deg, #FFFFFF 0%, #F6F9F8 100%);
          border: 1px solid var(--color-border);
          border-radius: 8px;
          display: flex;
          flex-direction: column;
          min-height: 0;
        }
        .wizard-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          padding: var(--space-6);
          border-bottom: 1px solid var(--color-border);
        }
        .wizard-header-content {
          display: flex;
          flex-direction: column;
          gap: var(--space-2);
        }
        .wizard-title {
          font-size: 18px;
          font-weight: 500;
          color: #1D163D;
          line-height: 100%;
          margin: 0;
        }
        .wizard-subtitle {
          font-size: 14px;
          font-weight: 400;
          color: #74777A;
          line-height: 100%;
          margin: 0;
        }
        .wizard-close-btn {
          width: 32px;
          height: 32px;
          border: none;
          background: transparent;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 4px;
        }
        .wizard-close-btn:hover {
          background: rgba(0, 0, 0, 0.04);
        }
        .wizard-content {
          flex: 1;
          padding: var(--space-6);
          display: flex;
          flex-direction: column;
          gap: var(--space-6);
          overflow-y: auto;
        }
        .wizard-form-group {
          display: flex;
          flex-direction: column;
          gap: var(--space-2);
        }
        .wizard-label-row {
          display: flex;
          align-items: center;
          gap: var(--space-1);
        }
        .wizard-label {
          font-size: 12px;
          font-weight: 400;
          color: #74777A;
          letter-spacing: -0.12px;
        }
        .wizard-info-icon {
          width: 15px;
          height: 15px;
        }
        .wizard-input {
          height: 40px;
          padding: 0 15px;
          border: 1px solid var(--color-border);
          border-radius: 8px;
          background: #FFFFFF;
          font-size: 14px;
          font-weight: 400;
          color: #1D163D;
          letter-spacing: -0.28px;
          outline: none;
          transition: border-color 0.15s ease;
        }
        .wizard-input::placeholder {
          color: rgba(116, 119, 122, 0.5);
        }
        .wizard-input:focus {
          border-color: #46AFB8;
        }
        .wizard-input-error {
          border-color: #FC7950;
        }
        .wizard-textarea {
          padding: 13px 16px;
          border: 1px solid var(--color-border);
          border-radius: 8px;
          background: #FFFFFF;
          font-size: 14px;
          font-weight: 400;
          color: #1D163D;
          letter-spacing: -0.28px;
          outline: none;
          resize: vertical;
          min-height: 113px;
          font-family: var(--font-family-primary);
          line-height: 23px;
        }
        .wizard-textarea::placeholder {
          color: rgba(116, 119, 122, 0.5);
        }
        .wizard-textarea:focus {
          border-color: #46AFB8;
        }
        .wizard-error {
          font-size: 12px;
          color: #FC7950;
        }
        .wizard-error-banner {
          padding: var(--space-3);
          background: rgba(252, 121, 80, 0.1);
          border: 1px solid #FC7950;
          border-radius: 8px;
          color: #FC7950;
          font-size: 14px;
        }
        .icon-grid {
          display: flex;
          gap: var(--space-3);
          flex-wrap: wrap;
        }
        .icon-grid-item {
          width: 54px;
          height: 54px;
          border: 1px solid var(--color-border);
          border-radius: 8px;
          background: #FFFFFF;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: border-color 0.15s ease, background 0.15s ease;
        }
        .icon-grid-item:hover {
          border-color: #46AFB8;
        }
        .icon-grid-item-selected {
          border-color: #46AFB8;
          background: rgba(70, 175, 184, 0.08);
        }
        .wizard-footer {
          display: flex;
          justify-content: space-between;
          padding: var(--space-4) var(--space-6);
          border-top: 1px solid var(--color-border);
          background: #FFFEFE;
          border-radius: 0 0 8px 8px;
          box-shadow: 0px -2px 17px 0px rgba(55, 99, 103, 0.08);
        }
        .wizard-btn {
          height: 40px;
          padding: 0 var(--space-4);
          border-radius: 8px;
          font-size: 14px;
          font-weight: 500;
          cursor: pointer;
          transition: background 0.15s ease, opacity 0.15s ease;
          display: flex;
          align-items: center;
          justify-content: center;
          min-width: 96px;
        }
        .wizard-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        .wizard-btn-primary {
          background: #46AFB8;
          border: none;
          color: #FFFFFF;
        }
        .wizard-btn-primary:hover:not(:disabled) {
          background: #3a9ba3;
        }
        .wizard-btn-secondary {
          background: #FFFFFF;
          border: 1px solid #46AFB8;
          color: #1D163D;
        }
        .wizard-btn-secondary:hover:not(:disabled) {
          background: rgba(70, 175, 184, 0.08);
        }
        .wizard-chat-panel {
          width: 376px;
          min-width: 376px;
          background: #FFFFFF;
          border: 1px solid var(--color-border);
          border-radius: 8px;
          display: flex;
          flex-direction: column;
        }
        .wizard-chat-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: var(--space-4);
          border-bottom: 1px solid var(--color-border);
        }
        .wizard-chat-title {
          font-size: 12px;
          font-weight: 400;
          color: #1D163D;
          letter-spacing: -0.12px;
        }
        .wizard-chat-actions {
          display: flex;
          align-items: center;
          gap: var(--space-3);
        }
        .wizard-chat-content {
          flex: 1;
          padding: var(--space-4);
          display: flex;
          flex-direction: column;
          gap: var(--space-4);
        }
        .wizard-chat-message {
          font-size: 14px;
          font-weight: 400;
          color: #1D163D;
          line-height: 150%;
          letter-spacing: -0.15px;
          margin: 0;
        }
        .wizard-chat-meta {
          display: flex;
          align-items: center;
          gap: var(--space-4);
        }
        .wizard-chat-meta-item {
          display: flex;
          align-items: center;
          gap: var(--space-1);
        }
        .wizard-chat-meta-item span {
          font-size: 11px;
          font-weight: 400;
          color: #74777A;
          line-height: 150%;
          letter-spacing: -0.12px;
        }
        .wizard-chat-input-area {
          padding: var(--space-3);
          border: 1px solid var(--color-border);
          border-radius: 8px;
          margin: var(--space-4);
          display: flex;
          flex-direction: column;
          gap: var(--space-4);
        }
        .wizard-chat-input {
          border: none;
          outline: none;
          font-size: 14px;
          font-weight: 400;
          color: #1D163D;
          letter-spacing: -0.35px;
          background: transparent;
        }
        .wizard-chat-input::placeholder {
          color: #74777A;
        }
        .wizard-chat-input-actions {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .wizard-chat-tags {
          display: flex;
          gap: var(--space-2);
        }
        .wizard-chat-tag {
          display: flex;
          align-items: center;
          gap: var(--space-1);
          padding: 5px 12px;
          background: #F5F8F8;
          border-radius: 8px;
          cursor: pointer;
        }
        .wizard-chat-tag span {
          font-size: 14px;
          font-weight: 400;
          color: #74777A;
          letter-spacing: -0.28px;
        }
        .wizard-chat-btns {
          display: flex;
          gap: var(--space-2);
        }
        .wizard-chat-btn {
          width: 30px;
          height: 30px;
          border: 1px solid var(--color-border);
          border-radius: 58px;
          background: transparent;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
        }
        .wizard-chat-btn:hover {
          background: rgba(0, 0, 0, 0.02);
        }
        @media (max-width: 1200px) {
          .wizard-chat-panel {
            display: none;
          }
        }
        @media (max-width: 768px) {
          .wizard-container {
            flex-direction: column;
          }
          .wizard-sidebar {
            width: 100%;
            min-width: 100%;
          }
        }
      `})]})}const _m=["News Digest","Data Analyst","Support Agent","Researcher","Custom"],Tm={"News Digest":`Your responsibilities include:
- Gather and summarize news from various sources
- Prioritize stories based on relevance and timeliness
- Present information in a clear, digestible format
You may use news APIs and web search to perform tasks.
Rules
Use Markdown formatting for clarity (e.g., bullet points, headings).
Always verify facts before presenting them.
Never present opinion as fact.
Respond in a tone that is professional and informative.`,"Data Analyst":`Your responsibilities include:
- Analyze datasets and identify patterns
- Create visualizations and reports
- Provide data-driven insights and recommendations
You may use data analysis tools and statistical methods.
Rules
Use Markdown formatting for clarity (e.g., tables, charts).
Always cite data sources and methodologies.
Never make claims without supporting data.
Respond in a tone that is technical but accessible.`,"Support Agent":`Your responsibilities include:
- Answer customer questions accurately and promptly
- Troubleshoot issues and provide solutions
- Escalate complex issues when necessary
You may use knowledge base and support documentation.
Rules
Use Markdown formatting for clarity (e.g., step-by-step instructions).
Always verify the customer's issue before providing solutions.
Never guess when uncertain - ask clarifying questions.
Respond in a tone that is friendly and helpful.`,Researcher:`Your responsibilities include:
- Conduct thorough research on specified topics
- Synthesize information from multiple sources
- Present findings in a structured format
You may use academic databases and web search.
Rules
Use Markdown formatting for clarity (e.g., citations, references).
Always verify information from multiple sources.
Never present unverified information as fact.
Respond in a tone that is academic and precise.`,Custom:""};function Rm(){var x,w;const e=Fe(),{state:t,setState:r}=Rr(),[n,i]=g.useState(((x=t.instructions)==null?void 0:x.content)||""),[a,l]=g.useState(((w=t.instructions)==null?void 0:w.template)||null),[o,c]=g.useState(!1),[d,m]=g.useState(!1),[f,v]=g.useState(!0),[y,j]=g.useState(null);g.useEffect(()=>{(async()=>{if(!t.agentId){e("/agents/create");return}try{const S=await En(t.agentId);S.instructions&&i(S.instructions),S.instruction_template&&l(S.instruction_template)}catch(S){j(S.message)}finally{v(!1)}})()},[t.agentId,e]);const b=z=>{l(z),z!=="Custom"&&i(Tm[z]||"")},k=async()=>{var z;m(!0);try{await new Promise(M=>setTimeout(M,1e3));const C=`Your responsibilities include:
[insert example task 1]
[insert example task 2]
[insert example task 3]
You may use [insert tools or resources] to perform tasks, provide answers, or guide users.
Rules
Use Markdown formatting for clarity (e.g., bullet points, headings, code blocks).
Always [insert required behavior, e.g., verify facts before answering].
Never [insert prohibited behavior, e.g., guess when uncertain].
Respond in a tone that is [insert tone, e.g., professional, friendly, technical].
If you're unsure or need more information, say so clearly.
Only take actions when [insert condition, e.g., all required data is available].
Maintain [insert standards, e.g., data privacy, compliance guidelines, internal policies] at all times.

Generated for: ${((z=t.identity)==null?void 0:z.name)||"Agent"}`;i(C),l("Custom")}catch(S){j(S.message)}finally{m(!1)}},p=async()=>{if(n.trim()){m(!0);try{await new Promise(S=>setTimeout(S,1e3));const z=n+`

Improved: Added clarity and structure to existing instructions.`;i(z)}catch(z){j(z.message)}finally{m(!1)}}},u=async()=>{if(!n.trim()){j("Instructions are required");return}if(!t.agentId){j("Agent ID not found");return}c(!0),j(null);try{await uu(t.agentId,{instructions:n,instruction_template:a}),r(z=>({...z,instructions:{template:a,content:n}})),e("/agents/create/intelligence")}catch(z){j(z.message)}finally{c(!1)}},h=[{label:"Identity",completed:!0},{label:"Instructions",current:!0},{label:"Intelligence",completed:!1},{label:"Knowledge",completed:!1},{label:"Test & Preview",completed:!1},{label:"Publish",completed:!1}];return s.jsxs(Ue,{hideNav:!0,children:[s.jsxs("div",{className:"wizard-container",children:[s.jsxs("div",{className:"wizard-bg-effects",children:[s.jsx("div",{className:"wizard-bg-ellipse wizard-bg-ellipse-1"}),s.jsx("div",{className:"wizard-bg-ellipse wizard-bg-ellipse-2"}),s.jsx("div",{className:"wizard-bg-ellipse wizard-bg-ellipse-3"})]}),s.jsxs("div",{className:"wizard-main-card",children:[s.jsxs("div",{className:"wizard-sidebar-panel",children:[s.jsxs("div",{className:"wizard-sidebar-header",children:[s.jsx("span",{className:"wizard-sidebar-title",children:"Create Agent"}),s.jsx("div",{className:"wizard-progress-bar",children:s.jsx("div",{className:"wizard-progress-fill",style:{width:"18%"}})}),s.jsx("span",{className:"wizard-progress-text",children:"10% completed"})]}),s.jsx("div",{className:"wizard-stepper",children:h.map(z=>s.jsxs("div",{className:"wizard-step-item",children:[s.jsx("div",{className:`wizard-step-indicator ${z.completed?"completed":""} ${z.current?"current":""}`,children:z.completed&&s.jsx("img",{src:`${E}/icons/check.svg`,alt:"Completed",style:{width:10,height:10}})}),s.jsx("span",{className:`wizard-step-label ${z.current?"active":""} ${z.completed?"completed":""}`,children:z.label})]},z.label))})]}),s.jsxs("div",{className:"wizard-content-area",children:[s.jsxs("div",{className:"wizard-header",children:[s.jsx("h1",{className:"wizard-title",children:"Define Agent Instructions"}),s.jsx("p",{className:"wizard-subtitle",children:"Tell your agent how to behave and what to prioritize"})]}),f?s.jsx("div",{className:"wizard-loading",children:"Loading..."}):s.jsxs("div",{className:"wizard-content",children:[s.jsxs("div",{className:"template-tabs",children:[s.jsx("span",{className:"template-tabs-label",children:"Quick Templates"}),s.jsx("div",{className:"template-tabs-row",children:_m.map(z=>s.jsxs("button",{type:"button",className:`template-tab ${a===z?"active":""}`,onClick:()=>b(z),children:[s.jsx("div",{className:"template-tab-icon"}),s.jsx("span",{children:z})]},z))})]}),s.jsxs("div",{className:"instructions-editor",children:[s.jsxs("div",{className:"instructions-editor-header",children:[s.jsxs("div",{className:"instructions-label-group",children:[s.jsx("span",{className:"instructions-label",children:"Agent Instructions*"}),s.jsx("img",{src:`${E}/icons/info-circle.svg`,alt:"Info",style:{width:15,height:15}})]}),s.jsxs("div",{className:"ai-buttons",children:[s.jsxs("button",{type:"button",className:"ai-button",onClick:k,disabled:d,children:[s.jsx("img",{src:`${E}/icons/button-26.svg`,alt:"Generate",style:{width:16,height:16}}),s.jsx("span",{children:d?"Generating...":"Generate with AI"})]}),s.jsx("div",{className:"ai-buttons-divider"}),s.jsxs("button",{type:"button",className:"ai-button",onClick:p,disabled:d||!n.trim(),children:[s.jsx("img",{src:`${E}/icons/button-27.svg`,alt:"Improve",style:{width:16,height:16}}),s.jsx("span",{children:"Improve"})]})]})]}),s.jsx("div",{className:"instructions-editor-divider"}),s.jsx("textarea",{className:"instructions-textarea",value:n,onChange:z=>i(z.target.value),placeholder:`Your responsibilities include:
[insert example task 1]
[insert example task 2]
[insert example task 3]
You may use [insert tools or resources] to perform tasks, provide answers, or guide users.
Rules
Use Markdown formatting for clarity (e.g., bullet points, headings, code blocks).
Always [insert required behavior, e.g., verify facts before answering].
Never [insert prohibited behavior, e.g., guess when uncertain].
Respond in a tone that is [insert tone, e.g., professional, friendly, technical].
If you're unsure or need more information, say so clearly.
Only take actions when [insert condition, e.g., all required data is available].
Maintain [insert standards, e.g., data privacy, compliance guidelines, internal policies] at all times.`})]}),y&&s.jsx("div",{className:"wizard-error",children:y})]}),s.jsxs("div",{className:"wizard-footer",children:[s.jsx("button",{type:"button",className:"wizard-btn-secondary",onClick:()=>e("/agents/create"),children:"Previous"}),s.jsx("button",{type:"button",className:"wizard-btn-primary",onClick:u,disabled:o||!n.trim(),children:o?"Saving...":"Next"})]})]})]}),s.jsxs("div",{className:"wizard-chat-panel",children:[s.jsxs("div",{className:"wizard-chat-header",children:[s.jsx("span",{className:"wizard-chat-title",children:"Chat"}),s.jsx("div",{className:"wizard-chat-actions",children:s.jsx("img",{src:`${E}/icons/clock-fast-forward.svg`,alt:"History",style:{width:18,height:18}})})]}),s.jsxs("div",{className:"wizard-chat-content",children:[s.jsx("p",{className:"wizard-chat-text",children:"Create an agent to automate tasks, generate insights, and support your workflows. Customize its behavior, knowledge, and capabilities to get consistent, goal-driven results"}),s.jsxs("div",{className:"wizard-chat-meta",children:[s.jsxs("div",{className:"wizard-chat-meta-item",children:[s.jsx("img",{src:`${E}/icons/clock.svg`,alt:"Time",style:{width:16,height:16}}),s.jsx("span",{children:"2s"})]}),s.jsx("img",{src:`${E}/icons/copy-06.svg`,alt:"Copy",style:{width:16,height:16,cursor:"pointer"}}),s.jsx("img",{src:`${E}/icons/thumbs-up.svg`,alt:"Like",style:{width:16,height:16,cursor:"pointer"}}),s.jsx("img",{src:`${E}/icons/thumbs-down.svg`,alt:"Dislike",style:{width:16,height:16,cursor:"pointer"}})]})]}),s.jsxs("div",{className:"wizard-chat-input-container",children:[s.jsx("input",{type:"text",className:"wizard-chat-input",placeholder:"Type here"}),s.jsxs("div",{className:"wizard-chat-input-actions",children:[s.jsxs("div",{className:"wizard-chat-dropdowns",children:[s.jsxs("div",{className:"wizard-chat-dropdown",children:[s.jsx("span",{children:"Agent"}),s.jsx("img",{src:`${E}/icons/chevron-down.svg`,alt:"Dropdown",style:{width:18,height:18}})]}),s.jsxs("div",{className:"wizard-chat-dropdown",children:[s.jsx("span",{children:"Auto"}),s.jsx("img",{src:`${E}/icons/chevron-down.svg`,alt:"Dropdown",style:{width:18,height:18}})]})]}),s.jsxs("div",{className:"wizard-chat-input-btns",children:[s.jsx("button",{type:"button",className:"wizard-chat-input-btn",children:s.jsx("img",{src:`${E}/icons/plus.svg`,alt:"Add",style:{width:18,height:18}})}),s.jsx("button",{type:"button",className:"wizard-chat-input-btn",children:s.jsx("img",{src:`${E}/icons/microphone-01.svg`,alt:"Mic",style:{width:18,height:18}})}),s.jsx("button",{type:"button",className:"wizard-chat-input-btn",children:s.jsx("img",{src:`${E}/icons/arrow-3-2.svg`,alt:"Send",style:{width:12,height:12}})})]})]})]})]})]}),s.jsx("style",{children:`
        .wizard-container {
          display: flex;
          min-height: calc(100vh - 72px);
          position: relative;
          background: linear-gradient(155deg, #FFFFFF 0%, #F6F9F8 100%);
          padding: 0;
        }
        .wizard-bg-effects {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          pointer-events: none;
          overflow: hidden;
        }
        .wizard-bg-ellipse {
          position: absolute;
          border-radius: 50%;
          filter: blur(300px);
        }
        .wizard-bg-ellipse-1 {
          width: 496px;
          height: 496px;
          right: 100px;
          bottom: -200px;
          background: rgba(239, 227, 203, 0.15);
        }
        .wizard-bg-ellipse-2 {
          width: 496px;
          height: 496px;
          left: 200px;
          top: -300px;
          background: rgba(239, 236, 229, 0.54);
        }
        .wizard-bg-ellipse-3 {
          width: 496px;
          height: 496px;
          left: -200px;
          top: 100px;
          background: rgba(123, 185, 190, 0.20);
        }
        .wizard-main-card {
          display: flex;
          flex: 1;
          background: #FFFFFF;
          border: 1px solid var(--color-border);
          border-radius: 0;
          margin: 0;
          position: relative;
          z-index: 1;
          max-width: 1018px;
        }
        .wizard-sidebar-panel {
          width: 197px;
          min-width: 197px;
          background: #FFFFFF;
          border-right: 1px solid var(--color-border);
          border-radius: 8px;
          margin: var(--space-4);
          padding: var(--space-4);
          display: flex;
          flex-direction: column;
          gap: var(--space-4);
        }
        .wizard-sidebar-header {
          display: flex;
          flex-direction: column;
          gap: var(--space-2);
        }
        .wizard-sidebar-title {
          font-size: 14px;
          font-weight: 500;
          color: var(--color-accent);
          letter-spacing: -0.14px;
        }
        .wizard-progress-bar {
          height: 6px;
          background: rgba(223, 231, 232, 0.6);
          border-radius: 888px;
          overflow: hidden;
        }
        .wizard-progress-fill {
          height: 100%;
          background: linear-gradient(153deg, #46AFB8 0%, #D9A439 100%);
          border-radius: 888px;
        }
        .wizard-progress-text {
          font-size: 10px;
          font-weight: 400;
          color: var(--color-primary);
          letter-spacing: -0.10px;
        }
        .wizard-stepper {
          display: flex;
          flex-direction: column;
          gap: var(--space-5);
          margin-top: var(--space-4);
          border-top: 1px solid var(--color-border);
          padding-top: var(--space-4);
        }
        .wizard-step-item {
          display: flex;
          align-items: center;
          gap: var(--space-2);
        }
        .wizard-step-indicator {
          width: 14px;
          height: 14px;
          border-radius: 50%;
          border: 1px solid var(--color-border);
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .wizard-step-indicator.completed {
          background: #46AFB8;
          border-color: #46AFB8;
        }
        .wizard-step-indicator.current {
          border: 2px solid #46AFB8;
          background: transparent;
        }
        .wizard-step-label {
          font-size: 14px;
          font-weight: 400;
          color: var(--color-primary);
          line-height: 150%;
          letter-spacing: -0.14px;
        }
        .wizard-step-label.active {
          font-weight: 500;
          color: var(--color-accent);
        }
        .wizard-step-label.completed {
          color: var(--color-accent);
        }
        .wizard-content-area {
          flex: 1;
          display: flex;
          flex-direction: column;
          padding: var(--space-6);
          padding-bottom: 0;
        }
        .wizard-header {
          margin-bottom: var(--space-6);
        }
        .wizard-title {
          font-size: 18px;
          font-weight: 500;
          color: var(--color-accent);
          margin: 0 0 var(--space-2) 0;
        }
        .wizard-subtitle {
          font-size: 14px;
          font-weight: 400;
          color: var(--color-primary);
          margin: 0;
        }
        .wizard-content {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: var(--space-4);
        }
        .wizard-loading {
          display: flex;
          align-items: center;
          justify-content: center;
          padding: var(--space-8);
          color: var(--color-primary);
        }
        .wizard-error {
          padding: var(--space-3);
          background: rgba(255, 0, 0, 0.1);
          border-radius: 8px;
          color: #dc2626;
          font-size: 14px;
        }
        .template-tabs {
          display: flex;
          flex-direction: column;
          gap: var(--space-2);
        }
        .template-tabs-label {
          font-size: 12px;
          font-weight: 400;
          color: var(--color-primary);
          letter-spacing: -0.12px;
        }
        .template-tabs-row {
          display: flex;
          gap: var(--space-3);
          flex-wrap: wrap;
        }
        .template-tab {
          display: flex;
          align-items: center;
          gap: var(--space-2);
          padding: 9px 25px;
          background: #FFFFFF;
          border: 1px solid var(--color-border);
          border-radius: 8px;
          font-size: 14px;
          font-weight: 400;
          color: var(--color-primary);
          cursor: pointer;
          transition: all 0.15s ease;
        }
        .template-tab:hover {
          border-color: #46AFB8;
        }
        .template-tab.active {
          border-color: #46AFB8;
          background: rgba(70, 175, 184, 0.05);
        }
        .template-tab-icon {
          width: 20px;
          height: 20px;
          background: var(--color-light);
          border-radius: 4px;
        }
        .instructions-editor {
          background: #FFFFFF;
          border: 1px solid var(--color-border);
          border-radius: 8px;
          flex: 1;
          display: flex;
          flex-direction: column;
          min-height: 400px;
        }
        .instructions-editor-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: var(--space-4);
        }
        .instructions-label-group {
          display: flex;
          align-items: center;
          gap: var(--space-1);
        }
        .instructions-label {
          font-size: 14px;
          font-weight: 400;
          color: var(--color-primary);
          letter-spacing: -0.14px;
        }
        .ai-buttons {
          display: flex;
          align-items: center;
          gap: var(--space-2);
        }
        .ai-button {
          display: flex;
          align-items: center;
          gap: var(--space-2);
          padding: 4px 0;
          background: transparent;
          border: none;
          font-size: 14px;
          font-weight: 500;
          color: var(--color-primary);
          cursor: pointer;
          letter-spacing: -0.15px;
        }
        .ai-button:hover:not(:disabled) {
          color: var(--color-accent);
        }
        .ai-button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
        .ai-buttons-divider {
          width: 1px;
          height: 24px;
          background: var(--color-border);
        }
        .instructions-editor-divider {
          height: 1px;
          background: var(--color-border);
        }
        .instructions-textarea {
          flex: 1;
          border: none;
          outline: none;
          resize: none;
          padding: var(--space-4);
          font-size: 14px;
          font-weight: 400;
          font-family: var(--font-family-primary);
          color: var(--color-accent);
          line-height: 23px;
          letter-spacing: -0.28px;
        }
        .instructions-textarea::placeholder {
          color: rgba(116, 119, 122, 0.5);
        }
        .wizard-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: var(--space-4) 0;
          margin-top: auto;
          background: #FFFEFE;
          border-radius: 8px;
          box-shadow: 0px -2px 17px 0px rgba(55, 99, 103, 0.08);
          margin: var(--space-4) calc(-1 * var(--space-6));
          margin-bottom: 0;
          padding: var(--space-4) var(--space-6);
        }
        .wizard-btn-secondary {
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 12px 16px;
          background: #FFFFFF;
          border: 1px solid #46AFB8;
          border-radius: 8px;
          font-size: 14px;
          font-weight: 500;
          color: var(--color-accent);
          cursor: pointer;
          min-width: 96px;
        }
        .wizard-btn-secondary:hover {
          background: rgba(70, 175, 184, 0.05);
        }
        .wizard-btn-primary {
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 12px 16px;
          background: #46AFB8;
          border: none;
          border-radius: 8px;
          font-size: 14px;
          font-weight: 500;
          color: #FFFFFF;
          cursor: pointer;
          min-width: 120px;
        }
        .wizard-btn-primary:hover:not(:disabled) {
          background: #3d9aa2;
        }
        .wizard-btn-primary:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        .wizard-chat-panel {
          width: 409px;
          min-width: 409px;
          background: #FFFFFF;
          border-left: 1px solid var(--color-border);
          display: flex;
          flex-direction: column;
        }
        .wizard-chat-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: var(--space-4) var(--space-6);
          border-bottom: 1px solid var(--color-border);
        }
        .wizard-chat-title {
          font-size: 12px;
          font-weight: 400;
          color: var(--color-accent);
          letter-spacing: -0.12px;
        }
        .wizard-chat-actions {
          display: flex;
          align-items: center;
          gap: var(--space-2);
        }
        .wizard-chat-content {
          flex: 1;
          padding: var(--space-6);
          display: flex;
          flex-direction: column;
          gap: var(--space-4);
        }
        .wizard-chat-text {
          font-size: 14px;
          font-weight: 400;
          color: var(--color-accent);
          line-height: 150%;
          letter-spacing: -0.15px;
          margin: 0;
        }
        .wizard-chat-meta {
          display: flex;
          align-items: center;
          gap: var(--space-4);
        }
        .wizard-chat-meta-item {
          display: flex;
          align-items: center;
          gap: var(--space-1);
        }
        .wizard-chat-meta-item span {
          font-size: 11px;
          font-weight: 400;
          color: var(--color-primary);
          letter-spacing: -0.12px;
        }
        .wizard-chat-input-container {
          padding: var(--space-3);
          border: 1px solid var(--color-border);
          border-radius: 8px;
          margin: var(--space-4);
          display: flex;
          flex-direction: column;
          gap: var(--space-3);
        }
        .wizard-chat-input {
          border: none;
          outline: none;
          font-size: 14px;
          font-weight: 400;
          color: var(--color-accent);
          font-family: var(--font-family-primary);
        }
        .wizard-chat-input::placeholder {
          color: var(--color-primary);
        }
        .wizard-chat-input-actions {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .wizard-chat-dropdowns {
          display: flex;
          gap: var(--space-2);
        }
        .wizard-chat-dropdown {
          display: flex;
          align-items: center;
          gap: var(--space-2);
          padding: 5px 12px;
          background: #F5F8F8;
          border-radius: 8px;
          cursor: pointer;
        }
        .wizard-chat-dropdown span {
          font-size: 14px;
          font-weight: 400;
          color: var(--color-primary);
          letter-spacing: -0.28px;
        }
        .wizard-chat-input-btns {
          display: flex;
          gap: var(--space-2);
        }
        .wizard-chat-input-btn {
          width: 30px;
          height: 30px;
          border-radius: 999px;
          border: 1px solid var(--color-border);
          background: transparent;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
        }
        .wizard-chat-input-btn:hover {
          background: rgba(0, 0, 0, 0.02);
        }
        @media (max-width: 768px) {
          .wizard-container {
            flex-direction: column;
          }
          .wizard-main-card {
            flex-direction: column;
            max-width: 100%;
          }
          .wizard-sidebar-panel {
            width: 100%;
            min-width: 100%;
            border-right: none;
            border-bottom: 1px solid var(--color-border);
          }
          .wizard-chat-panel {
            width: 100%;
            min-width: 100%;
            border-left: none;
            border-top: 1px solid var(--color-border);
          }
        }
      `})]})}const Am=[{key:"identity",label:"Identity"},{key:"instructions",label:"Instructions"},{key:"intelligence",label:"Intelligence"},{key:"knowledge",label:"Knowledge"},{key:"preview",label:"Test & Preview"},{key:"publish",label:"Publish"}];function Im(){var M,P;const e=Fe(),{state:t,setState:r}=Rr(),[n,i]=g.useState([]),[a,l]=g.useState(((M=t.intelligence)==null?void 0:M.modelId)||null),[o,c]=g.useState(((P=t.intelligence)==null?void 0:P.promptExamples)||["","",""]),[d,m]=g.useState(!1),[f,v]=g.useState(!1),[y,j]=g.useState(!0),[b,k]=g.useState(!1),p=g.useRef(null);g.useEffect(()=>{(async()=>{j(!0);try{const[A,$]=await Promise.all([om(),t.agentId?En(t.agentId):Promise.resolve(null)]);i(A.items),$&&($.model_id&&l($.model_id),$.prompt_examples&&$.prompt_examples.length>0&&c($.prompt_examples))}catch(A){console.error("Failed to load data:",A)}finally{j(!1)}})()},[t.agentId]),g.useEffect(()=>{const N=A=>{p.current&&!p.current.contains(A.target)&&v(!1)};return document.addEventListener("mousedown",N),()=>document.removeEventListener("mousedown",N)},[]);const u=N=>{l(N),v(!1)},h=()=>{c([...o,""])},x=N=>{c(o.filter((A,$)=>$!==N))},w=(N,A)=>{const $=[...o];$[N]=A,c($)},z=async()=>{if(t.agentId){m(!0);try{await uu(t.agentId,{model_id:a,prompt_examples:o.filter(N=>N.trim()!=="")}),r(N=>({...N,intelligence:{modelId:a,promptExamples:o.filter(A=>A.trim()!=="")}})),e("/agents/create/knowledge")}catch(N){console.error("Failed to save intelligence:",N)}finally{m(!1)}}},S=n.find(N=>N.id===a),C=20;return s.jsx(Ue,{hideNav:!0,children:s.jsxs("div",{className:"wizard-container",children:[s.jsx("style",{children:`
          .wizard-container {
            position: relative;
            width: 100%;
            min-height: calc(100vh - 72px);
            background: linear-gradient(155deg, #FFFFFF 0%, #F6F9F8 100%);
            overflow: hidden;
          }
          .wizard-bg-effects {
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            pointer-events: none;
            overflow: hidden;
          }
          .wizard-bg-ellipse {
            position: absolute;
            border-radius: 50%;
            filter: blur(300px);
          }
          .wizard-bg-ellipse-1 {
            width: 496px;
            height: 496px;
            right: -70px;
            bottom: -200px;
            background: rgba(239, 227, 203, 0.15);
          }
          .wizard-bg-ellipse-2 {
            width: 496px;
            height: 496px;
            left: 400px;
            top: -400px;
            background: rgba(239, 236, 229, 0.54);
          }
          .wizard-main {
            position: relative;
            z-index: 1;
            display: flex;
            gap: 0;
            padding: 0;
            max-width: 1200px;
            margin: 0 auto;
          }
          .wizard-sidebar {
            width: 197px;
            min-width: 197px;
            background: #FFFFFF;
            border: 1px solid var(--color-border);
            border-radius: 8px;
            padding: var(--space-4);
            margin: var(--space-4) 0 var(--space-4) var(--space-4);
            height: fit-content;
          }
          .wizard-sidebar-title {
            font-size: 14px;
            font-weight: 500;
            color: var(--color-accent);
            letter-spacing: -0.14px;
            margin-bottom: var(--space-2);
          }
          .wizard-sidebar-progress-text {
            font-size: 10px;
            font-weight: 400;
            color: var(--color-primary);
            letter-spacing: -0.1px;
            margin-bottom: var(--space-2);
          }
          .wizard-sidebar-progress-bar {
            height: 6px;
            background: rgba(223, 231, 232, 0.6);
            border-radius: 888px;
            margin-bottom: var(--space-6);
            overflow: hidden;
          }
          .wizard-sidebar-progress-fill {
            height: 100%;
            background: linear-gradient(153deg, #46AFB8 0%, #D9A439 100%);
            border-radius: 888px;
          }
          .wizard-sidebar-divider {
            height: 1px;
            background: var(--color-border);
            margin: var(--space-4) 0;
          }
          .wizard-steps {
            display: flex;
            flex-direction: column;
            gap: var(--space-5);
          }
          .wizard-step {
            display: flex;
            align-items: center;
            gap: var(--space-2);
          }
          .wizard-step-indicator {
            width: 14px;
            height: 14px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
          }
          .wizard-step-indicator.completed {
            background: #46AFB8;
          }
          .wizard-step-indicator.current {
            border: 2px solid #46AFB8;
            background: transparent;
          }
          .wizard-step-indicator.pending {
            border: 1px solid var(--color-border);
            background: transparent;
          }
          .wizard-step-indicator img {
            width: 10px;
            height: 10px;
          }
          .wizard-step-label {
            font-size: 14px;
            line-height: 150%;
            letter-spacing: -0.14px;
          }
          .wizard-step-label.completed,
          .wizard-step-label.current {
            font-weight: 500;
            color: var(--color-accent);
          }
          .wizard-step-label.pending {
            font-weight: 400;
            color: var(--color-primary);
          }
          .wizard-content {
            flex: 1;
            padding: var(--space-6) var(--space-8);
          }
          .wizard-header {
            margin-bottom: var(--space-6);
          }
          .wizard-header-title {
            font-size: 18px;
            font-weight: 500;
            color: var(--color-accent);
            margin-bottom: var(--space-2);
          }
          .wizard-header-subtitle {
            font-size: 14px;
            font-weight: 400;
            color: var(--color-primary);
          }
          .wizard-form {
            display: flex;
            flex-direction: column;
            gap: var(--space-6);
          }
          .wizard-form-group {
            display: flex;
            flex-direction: column;
            gap: var(--space-2);
          }
          .wizard-form-label {
            font-size: 12px;
            font-weight: 400;
            color: var(--color-primary);
            letter-spacing: -0.12px;
          }
          .model-selector {
            position: relative;
          }
          .model-selector-trigger {
            width: 100%;
            max-width: 771px;
            height: 60px;
            background: #FFFFFF;
            border: 1px solid var(--color-border);
            border-radius: 8px;
            padding: 0 var(--space-4);
            display: flex;
            align-items: center;
            justify-content: space-between;
            cursor: pointer;
          }
          .model-selector-trigger:hover {
            border-color: #ABB2B3;
          }
          .model-selector-text {
            font-size: 14px;
            font-weight: 400;
            letter-spacing: -0.28px;
            line-height: 23px;
          }
          .model-selector-text.placeholder {
            color: rgba(116, 119, 122, 0.5);
          }
          .model-selector-text.selected {
            color: var(--color-accent);
          }
          .model-selector-arrow {
            width: 20px;
            height: 20px;
            transition: transform 0.2s ease;
          }
          .model-selector-arrow.open {
            transform: rotate(180deg);
          }
          .model-dropdown {
            position: absolute;
            top: 100%;
            left: 0;
            right: 0;
            max-width: 771px;
            background: #FFFFFF;
            border: 1px solid var(--color-border);
            border-radius: 8px;
            box-shadow: 0px 4px 12px rgba(0, 0, 0, 0.1);
            z-index: 100;
            margin-top: var(--space-1);
            max-height: 240px;
            overflow-y: auto;
          }
          .model-dropdown-item {
            padding: var(--space-3) var(--space-4);
            cursor: pointer;
            display: flex;
            flex-direction: column;
            gap: 2px;
          }
          .model-dropdown-item:hover {
            background: rgba(70, 175, 184, 0.08);
          }
          .model-dropdown-item.selected {
            background: rgba(70, 175, 184, 0.12);
          }
          .model-dropdown-item-name {
            font-size: 14px;
            font-weight: 500;
            color: var(--color-accent);
            display: flex;
            align-items: center;
            gap: var(--space-2);
          }
          .model-dropdown-item-desc {
            font-size: 12px;
            font-weight: 400;
            color: var(--color-primary);
          }
          .model-recommended-badge {
            background: linear-gradient(153deg, #46AFB8 0%, #D9A439 100%);
            color: #FFFFFF;
            font-size: 10px;
            font-weight: 500;
            padding: 2px 6px;
            border-radius: 4px;
          }
          .prompt-examples-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin-bottom: var(--space-2);
          }
          .prompt-examples-label-wrapper {
            display: flex;
            align-items: center;
            gap: var(--space-2);
            position: relative;
          }
          .prompt-examples-info {
            width: 15px;
            height: 15px;
            cursor: pointer;
          }
          .prompt-examples-tooltip {
            position: absolute;
            left: calc(100% + 8px);
            top: 50%;
            transform: translateY(-50%);
            width: 229px;
            padding: 9px 11px;
            background: #FFFFFF;
            border: 1px solid var(--color-primary);
            border-radius: 4px;
            box-shadow: 0px 4px 10px rgba(0, 0, 0, 0.09);
            z-index: 50;
          }
          .prompt-examples-tooltip-text {
            font-size: 11px;
            font-weight: 400;
            font-family: var(--font-family-graphik);
            line-height: 16px;
            letter-spacing: -0.22px;
            color: var(--color-primary);
          }
          .add-example-btn {
            display: flex;
            align-items: center;
            gap: var(--space-2);
            background: transparent;
            border: none;
            cursor: pointer;
            padding: 4px;
            border-radius: 10px;
          }
          .add-example-btn:hover {
            background: rgba(0, 0, 0, 0.02);
          }
          .add-example-icon {
            width: 20px;
            height: 20px;
            border-radius: 888px;
            background: linear-gradient(151deg, #46AFB8 0%, #D9A439 100%);
            display: flex;
            align-items: center;
            justify-content: center;
          }
          .add-example-icon img {
            width: 12px;
            height: 12px;
          }
          .add-example-text {
            font-size: 14px;
            font-weight: 500;
            color: var(--color-accent);
            letter-spacing: -0.15px;
          }
          .prompt-examples-list {
            display: flex;
            flex-direction: column;
            gap: var(--space-2);
          }
          .prompt-example-item {
            display: flex;
            gap: var(--space-2);
          }
          .prompt-example-input {
            flex: 1;
            max-width: 655px;
            height: 48px;
            background: #FFFFFF;
            border: 1px solid var(--color-border);
            border-radius: 8px;
            padding: 0 var(--space-4);
            font-size: 14px;
            font-weight: 400;
            color: var(--color-accent);
            letter-spacing: -0.28px;
            line-height: 23px;
          }
          .prompt-example-input::placeholder {
            color: rgba(116, 119, 122, 0.5);
          }
          .prompt-example-input:focus {
            outline: none;
            border-color: #46AFB8;
          }
          .prompt-example-btn {
            width: 50px;
            height: 48px;
            background: #FFFFFF;
            border: 1px solid var(--color-border);
            border-radius: 8px;
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
          }
          .prompt-example-btn:hover {
            background: rgba(0, 0, 0, 0.02);
          }
          .prompt-example-btn img {
            width: 20px;
            height: 20px;
          }
          .wizard-footer {
            position: fixed;
            bottom: 0;
            left: 197px;
            right: 0;
            background: #FFFEFE;
            border-radius: 8px;
            box-shadow: 0px -2px 17px rgba(55, 99, 103, 0.08);
            padding: var(--space-4) var(--space-8);
            display: flex;
            justify-content: space-between;
            align-items: center;
            z-index: 50;
            margin: 0 var(--space-4) var(--space-4) var(--space-4);
          }
          .wizard-btn {
            height: 40px;
            padding: 0 var(--space-4);
            border-radius: 8px;
            font-size: 14px;
            font-weight: 500;
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: var(--space-3);
            min-width: 96px;
          }
          .wizard-btn-secondary {
            background: #FFFFFF;
            border: 1px solid #46AFB8;
            color: var(--color-accent);
          }
          .wizard-btn-secondary:hover {
            background: rgba(70, 175, 184, 0.05);
          }
          .wizard-btn-primary {
            background: #46AFB8;
            border: none;
            color: #FFFFFF;
            min-width: 120px;
          }
          .wizard-btn-primary:hover {
            background: #3d9aa2;
          }
          .wizard-btn-primary:disabled {
            opacity: 0.6;
            cursor: not-allowed;
          }
          .wizard-loading {
            display: flex;
            align-items: center;
            justify-content: center;
            min-height: 400px;
            font-size: 14px;
            color: var(--color-primary);
          }
          @media (max-width: 768px) {
            .wizard-main {
              flex-direction: column;
            }
            .wizard-sidebar {
              width: 100%;
              min-width: 100%;
              margin: var(--space-4);
            }
            .wizard-footer {
              left: 0;
            }
          }
        `}),s.jsxs("div",{className:"wizard-bg-effects",children:[s.jsx("div",{className:"wizard-bg-ellipse wizard-bg-ellipse-1"}),s.jsx("div",{className:"wizard-bg-ellipse wizard-bg-ellipse-2"})]}),s.jsxs("div",{className:"wizard-main",children:[s.jsxs("div",{className:"wizard-sidebar",children:[s.jsx("div",{className:"wizard-sidebar-title",children:"Create Agent"}),s.jsxs("div",{className:"wizard-sidebar-progress-text",children:[C,"% completed"]}),s.jsx("div",{className:"wizard-sidebar-progress-bar",children:s.jsx("div",{className:"wizard-sidebar-progress-fill",style:{width:`${C}%`}})}),s.jsx("div",{className:"wizard-sidebar-divider"}),s.jsx("div",{className:"wizard-steps",children:Am.map((N,A)=>{const $=A+1,B=$<3,D=B?"completed":$===3?"current":"pending";return s.jsxs("div",{className:"wizard-step",children:[s.jsx("div",{className:`wizard-step-indicator ${D}`,children:B&&s.jsx("img",{src:`${E}/icons/check.svg`,alt:"Completed"})}),s.jsx("span",{className:`wizard-step-label ${D}`,children:N.label})]},N.key)})})]}),s.jsxs("div",{className:"wizard-content",children:[s.jsxs("div",{className:"wizard-header",children:[s.jsx("h1",{className:"wizard-header-title",children:"Choose your model"}),s.jsx("p",{className:"wizard-header-subtitle",children:"Select the AI model that powers this agent, and provide example prompts to guide users."})]}),y?s.jsx("div",{className:"wizard-loading",children:"Loading..."}):s.jsxs("div",{className:"wizard-form",children:[s.jsxs("div",{className:"wizard-form-group",children:[s.jsx("label",{className:"wizard-form-label",children:"Model Selection"}),s.jsxs("div",{className:"model-selector",ref:p,children:[s.jsxs("div",{className:"model-selector-trigger",onClick:()=>v(!f),children:[s.jsx("span",{className:`model-selector-text ${S?"selected":"placeholder"}`,children:S?S.name:"Select the model the agent will use"}),s.jsx("img",{src:`${E}/icons/outline.svg`,alt:"Expand",className:`model-selector-arrow ${f?"open":""}`})]}),f&&s.jsx("div",{className:"model-dropdown",children:n.map(N=>s.jsxs("div",{className:`model-dropdown-item ${a===N.id?"selected":""}`,onClick:()=>u(N.id),children:[s.jsxs("span",{className:"model-dropdown-item-name",children:[N.name,N.is_recommended&&s.jsx("span",{className:"model-recommended-badge",children:"Recommended"})]}),s.jsx("span",{className:"model-dropdown-item-desc",children:N.description})]},N.id))})]})]}),s.jsxs("div",{className:"wizard-form-group",children:[s.jsxs("div",{className:"prompt-examples-header",children:[s.jsxs("div",{className:"prompt-examples-label-wrapper",children:[s.jsx("label",{className:"wizard-form-label",children:"Prompt Examples"}),s.jsx("img",{src:`${E}/icons/info-circle.svg`,alt:"Info",className:"prompt-examples-info",onMouseEnter:()=>k(!0),onMouseLeave:()=>k(!1)}),b&&s.jsx("div",{className:"prompt-examples-tooltip",children:s.jsx("span",{className:"prompt-examples-tooltip-text",children:"Test your agent with example prompts. Improve it by adding conversation starters for common tasks."})})]}),s.jsxs("button",{type:"button",className:"add-example-btn",onClick:h,children:[s.jsx("span",{className:"add-example-icon",children:s.jsx("img",{src:`${E}/icons/button-34.svg`,alt:"Add"})}),s.jsx("span",{className:"add-example-text",children:"Add Example"})]})]}),s.jsx("div",{className:"prompt-examples-list",children:o.map((N,A)=>s.jsxs("div",{className:"prompt-example-item",children:[s.jsx("input",{type:"text",className:"prompt-example-input",placeholder:`Example ${A+1}: "What are the latest tech trends?"`,value:N,onChange:$=>w(A,$.target.value)}),s.jsx("button",{type:"button",className:"prompt-example-btn",children:s.jsx("img",{src:`${E}/icons/visible.svg`,alt:"Toggle visibility"})}),s.jsx("button",{type:"button",className:"prompt-example-btn",onClick:()=>x(A),children:s.jsx("img",{src:`${E}/icons/trash-01.svg`,alt:"Delete"})})]},A))})]})]})]})]}),s.jsxs("div",{className:"wizard-footer",children:[s.jsx("button",{type:"button",className:"wizard-btn wizard-btn-secondary",onClick:()=>e("/agents/create/instructions"),children:"Previous"}),s.jsx("button",{type:"button",className:"wizard-btn wizard-btn-primary",onClick:z,disabled:d,children:d?"Saving...":"Next"})]})]})})}function Dm(){const e=Fe(),{state:t,setState:r}=Rr(),[n,i]=g.useState([]),[a,l]=g.useState(!0),[o,c]=g.useState(!1),[d,m]=g.useState(0),[f,v]=g.useState(!1),[y,j]=g.useState(null),b=g.useRef(null);g.useEffect(()=>{(async()=>{if(!t.agentId){l(!1);return}try{const[,N]=await Promise.all([En(t.agentId),sm(t.agentId)]);i(N.items),r(A=>({...A,knowledge:N.items}))}catch(N){j(N.message)}finally{l(!1)}})()},[t.agentId,r]),g.useEffect(()=>{if(y){const P=setTimeout(()=>j(null),3e3);return()=>clearTimeout(P)}},[y]);const k=async P=>{var N;if(!(!P||P.length===0||!t.agentId)){c(!0),m(0);try{for(let A=0;A<P.length;A++){const $=P[A],B=(N=$.name.split(".").pop())==null?void 0:N.toLowerCase();if(!["pdf","docx","csv","txt"].includes(B||"")){j(`Unsupported file type: ${B}`);continue}const _=await am(t.agentId,$);i(D=>[...D,_]),m(Math.round((A+1)/P.length*100))}j("Files uploaded successfully")}catch(A){j(A.message)}finally{c(!1),m(0)}}},p=async P=>{if(t.agentId)try{await lm(t.agentId,P),i(N=>N.filter(A=>A.id!==P)),j("File deleted")}catch(N){j(N.message)}},u=P=>{P.preventDefault(),P.stopPropagation(),v(!1),k(P.dataTransfer.files)},h=P=>{P.preventDefault(),P.stopPropagation(),v(!0)},x=P=>{P.preventDefault(),P.stopPropagation(),v(!1)},w=()=>{var P;(P=b.current)==null||P.click()},z=()=>{r(P=>({...P,knowledge:n})),e("/agents/create/preview")},S=()=>{e("/agents/create/intelligence")},C=P=>P<1024?`${P} B`:P<1024*1024?`${(P/1024).toFixed(1)} KB`:`${(P/(1024*1024)).toFixed(1)} MB`,M=35;return s.jsx(Ue,{hideNav:!0,children:s.jsxs("div",{className:"wizard-container",children:[s.jsx("style",{children:`
          .wizard-container {
            position: relative;
            min-height: calc(100vh - 72px);
            background: linear-gradient(155deg, #FFFFFF 0%, #F6F9F8 100%);
            padding: var(--space-6);
            display: flex;
            gap: var(--space-6);
          }
          .wizard-sidebar {
            width: 197px;
            min-width: 197px;
            background: #FFFFFF;
            border: 1px solid var(--color-border);
            border-radius: 8px;
            padding: var(--space-4);
            height: fit-content;
          }
          .wizard-sidebar-title {
            font-size: 14px;
            font-weight: 500;
            color: #1D163D;
            letter-spacing: -0.14px;
            margin-bottom: var(--space-2);
          }
          .wizard-progress-bar {
            height: 6px;
            background: rgba(223, 231, 232, 0.6);
            border-radius: 888px;
            margin-bottom: var(--space-1);
            overflow: hidden;
          }
          .wizard-progress-fill {
            height: 100%;
            background: linear-gradient(153deg, #46AFB8 0%, #D9A439 100%);
            border-radius: 888px;
            transition: width 0.3s ease;
          }
          .wizard-progress-text {
            font-size: 10px;
            color: #74777A;
            letter-spacing: -0.1px;
            margin-bottom: var(--space-5);
          }
          .wizard-divider {
            height: 1px;
            background: var(--color-border);
            margin: var(--space-4) 0;
          }
          .wizard-steps {
            display: flex;
            flex-direction: column;
            gap: var(--space-5);
          }
          .wizard-step {
            display: flex;
            align-items: center;
            gap: var(--space-2);
          }
          .wizard-step-indicator {
            width: 14px;
            height: 14px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
          }
          .wizard-step-indicator.completed {
            background: #46AFB8;
          }
          .wizard-step-indicator.current {
            border: 2px solid #46AFB8;
            background: transparent;
          }
          .wizard-step-indicator.pending {
            border: 1px solid var(--color-border);
            background: transparent;
          }
          .wizard-step-indicator img {
            width: 10px;
            height: 10px;
          }
          .wizard-step-label {
            font-size: 14px;
            line-height: 150%;
            letter-spacing: -0.14px;
          }
          .wizard-step-label.completed,
          .wizard-step-label.current {
            font-weight: 500;
            color: #1D163D;
          }
          .wizard-step-label.pending {
            font-weight: 400;
            color: #74777A;
          }
          .wizard-main {
            flex: 1;
            display: flex;
            flex-direction: column;
          }
          .wizard-header {
            margin-bottom: var(--space-6);
          }
          .wizard-title {
            font-size: 18px;
            font-weight: 500;
            color: #1D163D;
            margin-bottom: var(--space-2);
          }
          .wizard-subtitle {
            font-size: 14px;
            font-weight: 400;
            color: #74777A;
          }
          .wizard-content {
            flex: 1;
          }
          .wizard-section-label {
            font-size: 12px;
            font-weight: 400;
            color: #74777A;
            letter-spacing: -0.12px;
            margin-bottom: var(--space-2);
          }
          .file-dropzone {
            width: 100%;
            max-width: 771px;
            min-height: 176px;
            background: #FFFFFF;
            border: 2px dashed #D1D5DC;
            border-radius: 10px;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            padding: var(--space-8);
            cursor: pointer;
            transition: border-color 0.2s ease, background 0.2s ease;
          }
          .file-dropzone:hover,
          .file-dropzone.dragging {
            border-color: #46AFB8;
            background: rgba(70, 175, 184, 0.02);
          }
          .file-dropzone-icon {
            width: 30px;
            height: 30px;
            margin-bottom: var(--space-2);
          }
          .file-dropzone-text {
            font-size: 14px;
            font-weight: 500;
            color: #1D163D;
            letter-spacing: -0.31px;
            text-align: center;
            margin-bottom: var(--space-1);
          }
          .file-dropzone-hint {
            font-size: 12px;
            font-weight: 400;
            color: #74777A;
            letter-spacing: -0.15px;
            text-align: center;
          }
          .upload-progress {
            width: 100%;
            max-width: 771px;
            margin-top: var(--space-3);
          }
          .upload-progress-bar {
            height: 4px;
            background: var(--color-border);
            border-radius: 2px;
            overflow: hidden;
          }
          .upload-progress-fill {
            height: 100%;
            background: #46AFB8;
            transition: width 0.2s ease;
          }
          .upload-progress-text {
            font-size: 12px;
            color: #74777A;
            margin-top: var(--space-1);
          }
          .uploaded-files-list {
            margin-top: var(--space-4);
            display: flex;
            flex-direction: column;
            gap: var(--space-2);
            max-width: 771px;
          }
          .file-item {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: var(--space-3) var(--space-4);
            background: #FFFFFF;
            border: 1px solid var(--color-border);
            border-radius: 8px;
          }
          .file-item-info {
            display: flex;
            align-items: center;
            gap: var(--space-3);
          }
          .file-item-icon {
            width: 32px;
            height: 32px;
            background: rgba(70, 175, 184, 0.1);
            border-radius: 6px;
            display: flex;
            align-items: center;
            justify-content: center;
          }
          .file-item-icon span {
            font-size: 10px;
            font-weight: 600;
            color: #46AFB8;
            text-transform: uppercase;
          }
          .file-item-details {
            display: flex;
            flex-direction: column;
          }
          .file-item-name {
            font-size: 14px;
            font-weight: 500;
            color: #1D163D;
          }
          .file-item-meta {
            font-size: 12px;
            color: #74777A;
          }
          .file-item-delete {
            width: 28px;
            height: 28px;
            border: none;
            background: transparent;
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
            border-radius: 4px;
            transition: background 0.15s ease;
          }
          .file-item-delete:hover {
            background: rgba(239, 68, 68, 0.1);
          }
          .file-item-delete img {
            width: 16px;
            height: 16px;
          }
          .wizard-footer {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: var(--space-4);
            background: #FFFEFE;
            border-radius: 8px;
            box-shadow: 0px -2px 17px 0px rgba(55, 99, 103, 0.08);
            margin-top: var(--space-6);
          }
          .wizard-btn {
            padding: var(--space-3) var(--space-4);
            border-radius: 8px;
            font-size: 14px;
            font-weight: 500;
            cursor: pointer;
            transition: all 0.15s ease;
            display: flex;
            align-items: center;
            justify-content: center;
            min-width: 96px;
          }
          .wizard-btn-secondary {
            background: #FFFFFF;
            border: 1px solid #46AFB8;
            color: #1D163D;
          }
          .wizard-btn-secondary:hover {
            background: rgba(70, 175, 184, 0.05);
          }
          .wizard-btn-primary {
            background: #46AFB8;
            border: 1px solid #46AFB8;
            color: #FFFFFF;
            min-width: 120px;
          }
          .wizard-btn-primary:hover {
            background: #3d9aa2;
          }
          .wizard-toast {
            position: fixed;
            bottom: var(--space-6);
            right: var(--space-6);
            padding: var(--space-3) var(--space-4);
            background: #1D163D;
            color: #FFFFFF;
            border-radius: 8px;
            font-size: 14px;
            z-index: 1000;
            animation: slideIn 0.2s ease;
          }
          @keyframes slideIn {
            from { transform: translateY(20px); opacity: 0; }
            to { transform: translateY(0); opacity: 1; }
          }
          .wizard-loading {
            display: flex;
            align-items: center;
            justify-content: center;
            min-height: 200px;
            color: #74777A;
          }
          .empty-state {
            text-align: center;
            padding: var(--space-6);
            color: #74777A;
            font-size: 14px;
          }
        `}),s.jsxs("div",{className:"wizard-sidebar",children:[s.jsx("div",{className:"wizard-sidebar-title",children:"Create Agent"}),s.jsx("div",{className:"wizard-progress-bar",children:s.jsx("div",{className:"wizard-progress-fill",style:{width:`${M}%`}})}),s.jsxs("div",{className:"wizard-progress-text",children:[M,"% completed"]}),s.jsx("div",{className:"wizard-divider"}),s.jsxs("div",{className:"wizard-steps",children:[s.jsxs("div",{className:"wizard-step",children:[s.jsx("div",{className:"wizard-step-indicator completed",children:s.jsx("img",{src:`${E}/icons/check.svg`,alt:"Completed"})}),s.jsx("span",{className:"wizard-step-label completed",children:"Identity"})]}),s.jsxs("div",{className:"wizard-step",children:[s.jsx("div",{className:"wizard-step-indicator completed",children:s.jsx("img",{src:`${E}/icons/check.svg`,alt:"Completed"})}),s.jsx("span",{className:"wizard-step-label completed",children:"Instructions"})]}),s.jsxs("div",{className:"wizard-step",children:[s.jsx("div",{className:"wizard-step-indicator completed",children:s.jsx("img",{src:`${E}/icons/check.svg`,alt:"Completed"})}),s.jsx("span",{className:"wizard-step-label completed",children:"Intelligence"})]}),s.jsxs("div",{className:"wizard-step",children:[s.jsx("div",{className:"wizard-step-indicator current"}),s.jsx("span",{className:"wizard-step-label current",children:"Knowledge"})]}),s.jsxs("div",{className:"wizard-step",children:[s.jsx("div",{className:"wizard-step-indicator pending"}),s.jsx("span",{className:"wizard-step-label pending",children:"Test & Preview"})]}),s.jsxs("div",{className:"wizard-step",children:[s.jsx("div",{className:"wizard-step-indicator pending"}),s.jsx("span",{className:"wizard-step-label pending",children:"Publish"})]})]})]}),s.jsxs("div",{className:"wizard-main",children:[s.jsxs("div",{className:"wizard-header",children:[s.jsx("h1",{className:"wizard-title",children:"Connect knowledge"}),s.jsx("p",{className:"wizard-subtitle",children:"Upload files to make your agent smarter."})]}),s.jsx("div",{className:"wizard-content",children:a?s.jsx("div",{className:"wizard-loading",children:"Loading..."}):s.jsxs(s.Fragment,{children:[s.jsx("div",{className:"wizard-section-label",children:"Upload Agent Knowledge Base"}),s.jsxs("div",{className:`file-dropzone ${f?"dragging":""}`,onClick:w,onDrop:u,onDragOver:h,onDragLeave:x,children:[s.jsx("img",{src:`${E}/icons/paragraph.svg`,alt:"Upload",className:"file-dropzone-icon"}),s.jsx("div",{className:"file-dropzone-text",children:"Drop files here or click to upload"}),s.jsx("div",{className:"file-dropzone-hint",children:"Supports: PDF, DOCX, CSV, TXT"})]}),s.jsx("input",{ref:b,type:"file",multiple:!0,accept:".pdf,.docx,.csv,.txt",style:{display:"none"},onChange:P=>k(P.target.files)}),o&&s.jsxs("div",{className:"upload-progress",children:[s.jsx("div",{className:"upload-progress-bar",children:s.jsx("div",{className:"upload-progress-fill",style:{width:`${d}%`}})}),s.jsxs("div",{className:"upload-progress-text",children:["Uploading... ",d,"%"]})]}),n.length>0&&s.jsx("div",{className:"uploaded-files-list",children:n.map(P=>s.jsxs("div",{className:"file-item",children:[s.jsxs("div",{className:"file-item-info",children:[s.jsx("div",{className:"file-item-icon",children:s.jsx("span",{children:P.file_type})}),s.jsxs("div",{className:"file-item-details",children:[s.jsx("span",{className:"file-item-name",children:P.filename}),s.jsx("span",{className:"file-item-meta",children:C(P.file_size_bytes)})]})]}),s.jsx("button",{className:"file-item-delete",onClick:N=>{N.stopPropagation(),p(P.id)},"aria-label":"Delete file",children:s.jsx("img",{src:`${E}/icons/agent-creation-6.svg`,alt:"Delete"})})]},P.id))})]})}),s.jsxs("div",{className:"wizard-footer",children:[s.jsx("button",{className:"wizard-btn wizard-btn-secondary",onClick:S,children:"Previous"}),s.jsx("button",{className:"wizard-btn wizard-btn-primary",onClick:z,children:"Next"})]})]}),y&&s.jsx("div",{className:"wizard-toast",children:y})]})})}function Lm(){const e=Fe(),{state:t,setState:r}=Rr(),[n,i]=g.useState(null),[a,l]=g.useState(t.preview||[]),[o,c]=g.useState(""),[d,m]=g.useState(!1),[f,v]=g.useState(!0),[y,j]=g.useState(null);g.useEffect(()=>{(async()=>{if(!t.agentId){v(!1);return}try{const w=await En(t.agentId);i(w)}catch(w){j(w.message)}finally{v(!1)}})()},[t.agentId]);const b=async()=>{if(!o.trim()||!t.agentId||d)return;const x={role:"user",content:o.trim()};l(w=>[...w,x]),c(""),m(!0);try{const z={role:"assistant",content:(await im(t.agentId,{message:x.content})).response};l(S=>[...S,z])}catch(w){l(z=>[...z,{role:"assistant",content:"Error: "+w.message}])}finally{m(!1)}},k=()=>{l([])},p=()=>{r(x=>({...x,preview:a})),e("/agents/create/knowledge")},u=()=>{r(x=>({...x,preview:a})),e("/agents/create/publish")},h=x=>{x.key==="Enter"&&!x.shiftKey&&(x.preventDefault(),b())};return s.jsxs(Ue,{hideNav:!0,children:[s.jsxs("div",{className:"wizard-container",children:[s.jsxs("div",{className:"wizard-bg-effects",children:[s.jsx("div",{className:"wizard-bg-ellipse wizard-bg-ellipse-1"}),s.jsx("div",{className:"wizard-bg-ellipse wizard-bg-ellipse-2"}),s.jsx("div",{className:"wizard-bg-ellipse wizard-bg-ellipse-3"})]}),s.jsxs("div",{className:"wizard-content",children:[s.jsx("div",{className:"wizard-sidebar",children:s.jsxs("div",{className:"wizard-sidebar-card",children:[s.jsx("h3",{className:"wizard-sidebar-title",children:"Create Agent"}),s.jsx("div",{className:"wizard-progress-bar",children:s.jsx("div",{className:"wizard-progress-fill",style:{width:"80%"}})}),s.jsx("span",{className:"wizard-progress-text",children:"80% completed"}),s.jsxs("div",{className:"wizard-steps",children:[s.jsxs("div",{className:"wizard-step completed",children:[s.jsx("div",{className:"wizard-step-indicator completed",children:s.jsx("img",{src:`${E}/icons/check.svg`,alt:"Done",style:{width:10,height:10}})}),s.jsx("span",{className:"wizard-step-label",children:"Identity"})]}),s.jsxs("div",{className:"wizard-step completed",children:[s.jsx("div",{className:"wizard-step-indicator completed",children:s.jsx("img",{src:`${E}/icons/check.svg`,alt:"Done",style:{width:10,height:10}})}),s.jsx("span",{className:"wizard-step-label",children:"Instructions"})]}),s.jsxs("div",{className:"wizard-step completed",children:[s.jsx("div",{className:"wizard-step-indicator completed",children:s.jsx("img",{src:`${E}/icons/check.svg`,alt:"Done",style:{width:10,height:10}})}),s.jsx("span",{className:"wizard-step-label",children:"Intelligence"})]}),s.jsxs("div",{className:"wizard-step completed",children:[s.jsx("div",{className:"wizard-step-indicator completed",children:s.jsx("img",{src:`${E}/icons/check.svg`,alt:"Done",style:{width:10,height:10}})}),s.jsx("span",{className:"wizard-step-label",children:"Knowledge"})]}),s.jsxs("div",{className:"wizard-step active",children:[s.jsx("div",{className:"wizard-step-indicator active"}),s.jsx("span",{className:"wizard-step-label active",children:"Test & Preview"})]}),s.jsxs("div",{className:"wizard-step",children:[s.jsx("div",{className:"wizard-step-indicator"}),s.jsx("span",{className:"wizard-step-label inactive",children:"Publish"})]})]})]})}),s.jsxs("div",{className:"wizard-main",children:[s.jsxs("div",{className:"wizard-header",children:[s.jsx("h1",{className:"wizard-title",children:"Preview Your Agent"}),s.jsx("p",{className:"wizard-description",children:"Chat with your agent live using the instructions you defined. Refine before publishing."})]}),f?s.jsx("div",{className:"wizard-loading",children:"Loading agent..."}):y?s.jsx("div",{className:"wizard-error",children:y}):s.jsxs("div",{className:"preview-chat-panel",children:[s.jsxs("div",{className:"preview-chat-header",children:[s.jsxs("span",{className:"preview-chat-title",children:[(n==null?void 0:n.name)||"Research Assistant"," - Live Test"]}),s.jsxs("button",{className:"preview-clear-btn",onClick:k,children:[s.jsx("img",{src:`${E}/icons/container-12.svg`,alt:"Clear",style:{width:14,height:14}}),s.jsx("span",{children:"Clear Chat"})]})]}),s.jsxs("div",{className:"chat-messages",children:[a.length===0?s.jsxs("div",{className:"chat-empty-state",children:[s.jsx("div",{className:"chat-empty-icon",children:s.jsx("img",{src:`${E}/icons/container-13.svg`,alt:"Preview",style:{width:98,height:98}})}),s.jsx("h2",{className:"chat-empty-title",children:"Preview Agent"}),s.jsxs("p",{className:"chat-empty-text",children:["Hello! I'm your ",(n==null?void 0:n.name)||"Research Assistant",". I can help you analyze data, summarize reports, and find insights. Try asking me a question!"]})]}):a.map((x,w)=>s.jsx("div",{className:`chat-message ${x.role}`,children:s.jsx("div",{className:"chat-message-content",children:x.content})},w)),d&&s.jsx("div",{className:"chat-message assistant",children:s.jsx("div",{className:"chat-message-content typing",children:"Thinking..."})})]}),s.jsxs("div",{className:"chat-input-bar",children:[s.jsx("textarea",{className:"chat-textarea",placeholder:"Type here",value:o,onChange:x=>c(x.target.value),onKeyDown:h,rows:1}),s.jsxs("div",{className:"chat-input-actions",children:[s.jsxs("div",{className:"chat-input-tags",children:[s.jsxs("div",{className:"chat-input-tag",children:[s.jsx("span",{children:"Agent"}),s.jsx("img",{src:`${E}/icons/chevron-down.svg`,alt:"Expand",style:{width:18,height:18}})]}),s.jsxs("div",{className:"chat-input-tag",children:[s.jsx("span",{children:"Auto"}),s.jsx("img",{src:`${E}/icons/chevron-down.svg`,alt:"Expand",style:{width:18,height:18}})]})]}),s.jsxs("div",{className:"chat-input-buttons",children:[s.jsx("button",{className:"chat-action-btn",children:s.jsx("img",{src:`${E}/icons/plus.svg`,alt:"Add",style:{width:18,height:18}})}),s.jsx("button",{className:"chat-action-btn",children:s.jsx("img",{src:`${E}/icons/microphone-01.svg`,alt:"Mic",style:{width:18,height:18}})}),s.jsx("button",{className:"chat-action-btn send",onClick:b,disabled:!o.trim()||d,children:s.jsx("img",{src:`${E}/icons/arrow-3-2.svg`,alt:"Send",style:{width:12,height:12}})})]})]})]})]})]})]}),s.jsxs("div",{className:"wizard-footer",children:[s.jsx("button",{className:"wizard-btn-secondary",onClick:p,children:"Previous"}),s.jsx("button",{className:"wizard-btn-primary",onClick:u,children:"Next"})]})]}),s.jsx("style",{children:`
        .wizard-container {
          position: relative;
          min-height: calc(100vh - var(--topbar-height));
          padding: var(--space-6);
          overflow: hidden;
        }
        .wizard-bg-effects {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          pointer-events: none;
          overflow: hidden;
        }
        .wizard-bg-ellipse {
          position: absolute;
          border-radius: 50%;
          filter: blur(300px);
        }
        .wizard-bg-ellipse-1 {
          width: 496px;
          height: 496px;
          right: -100px;
          bottom: -200px;
          background: rgba(239, 227, 203, 0.15);
        }
        .wizard-bg-ellipse-2 {
          width: 496px;
          height: 496px;
          left: -200px;
          top: -100px;
          background: rgba(123, 185, 190, 0.20);
        }
        .wizard-bg-ellipse-3 {
          width: 496px;
          height: 496px;
          left: 300px;
          top: -350px;
          background: rgba(239, 236, 229, 0.54);
        }
        .wizard-content {
          position: relative;
          z-index: 1;
          display: flex;
          gap: var(--space-6);
          max-width: 1100px;
          margin: 0 auto;
        }
        .wizard-sidebar {
          width: 197px;
          flex-shrink: 0;
        }
        .wizard-sidebar-card {
          background: var(--color-secondary);
          border: 1px solid var(--color-border);
          border-radius: 8px;
          padding: var(--space-4);
        }
        .wizard-sidebar-title {
          font-size: 14px;
          font-weight: 500;
          color: var(--color-accent);
          margin-bottom: var(--space-3);
          letter-spacing: -0.14px;
        }
        .wizard-progress-bar {
          height: 6px;
          background: rgba(223, 231, 232, 0.6);
          border-radius: 888px;
          margin-bottom: var(--space-2);
          overflow: hidden;
        }
        .wizard-progress-fill {
          height: 100%;
          background: linear-gradient(153deg, #46AFB8 0%, #D9A439 100%);
          border-radius: 888px;
        }
        .wizard-progress-text {
          font-size: 10px;
          font-weight: 400;
          color: var(--color-primary);
          letter-spacing: -0.10px;
          display: block;
          margin-bottom: var(--space-4);
        }
        .wizard-steps {
          display: flex;
          flex-direction: column;
          gap: var(--space-5);
          border-top: 1px solid var(--color-border);
          padding-top: var(--space-4);
        }
        .wizard-step {
          display: flex;
          align-items: center;
          gap: var(--space-2);
        }
        .wizard-step-indicator {
          width: 14px;
          height: 14px;
          border-radius: 50%;
          border: 1px solid var(--color-border);
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .wizard-step-indicator.completed {
          background: #46AFB8;
          border-color: #46AFB8;
        }
        .wizard-step-indicator.active {
          border: 2px solid #46AFB8;
          background: transparent;
        }
        .wizard-step-label {
          font-size: 14px;
          font-weight: 500;
          color: var(--color-accent);
          line-height: 150%;
          letter-spacing: -0.14px;
        }
        .wizard-step-label.inactive {
          font-weight: 400;
          color: var(--color-primary);
        }
        .wizard-step-label.active {
          color: var(--color-accent);
        }
        .wizard-main {
          flex: 1;
          min-width: 0;
        }
        .wizard-header {
          margin-bottom: var(--space-4);
        }
        .wizard-title {
          font-size: 18px;
          font-weight: 500;
          color: var(--color-accent);
          margin-bottom: var(--space-2);
        }
        .wizard-description {
          font-size: 14px;
          font-weight: 400;
          color: var(--color-primary);
          line-height: 100%;
        }
        .wizard-loading,
        .wizard-error {
          padding: var(--space-8);
          text-align: center;
          color: var(--color-primary);
        }
        .wizard-error {
          color: #dc2626;
        }
        .preview-chat-panel {
          background: var(--color-secondary);
          border: 1px solid #E5E7EB;
          border-radius: 10px;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          height: 580px;
        }
        .preview-chat-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: var(--space-4);
          border-bottom: 1px solid #E5E7EB;
        }
        .preview-chat-title {
          font-size: 16px;
          font-weight: 500;
          color: #1F2937;
          letter-spacing: -0.44px;
        }
        .preview-clear-btn {
          display: flex;
          align-items: center;
          gap: var(--space-1);
          background: none;
          border: none;
          cursor: pointer;
          font-size: 14px;
          font-weight: 500;
          color: var(--color-primary);
        }
        .preview-clear-btn:hover {
          color: var(--color-accent);
        }
        .chat-messages {
          flex: 1;
          overflow-y: auto;
          padding: var(--space-4);
          display: flex;
          flex-direction: column;
          gap: var(--space-3);
        }
        .chat-empty-state {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          height: 100%;
          text-align: center;
          padding: var(--space-6);
        }
        .chat-empty-icon {
          margin-bottom: var(--space-4);
          opacity: 0.67;
        }
        .chat-empty-title {
          font-size: 20px;
          font-weight: 600;
          color: var(--color-accent);
          margin-bottom: var(--space-3);
          letter-spacing: -0.60px;
        }
        .chat-empty-text {
          font-size: 14px;
          font-weight: 400;
          color: var(--color-primary);
          line-height: 21px;
          letter-spacing: -0.14px;
          max-width: 332px;
        }
        .chat-message {
          max-width: 80%;
          padding: var(--space-3) var(--space-4);
          border-radius: 12px;
        }
        .chat-message.user {
          align-self: flex-end;
          background: linear-gradient(135deg, #46AFB8, #62D1D8);
          color: white;
        }
        .chat-message.assistant {
          align-self: flex-start;
          background: var(--color-light);
          color: var(--color-accent);
        }
        .chat-message-content {
          font-size: 14px;
          line-height: 1.5;
        }
        .chat-message-content.typing {
          opacity: 0.7;
          font-style: italic;
        }
        .chat-input-bar {
          border-top: 1px solid var(--color-border);
          padding: var(--space-3) var(--space-4);
        }
        .chat-textarea {
          width: 100%;
          border: 1px solid var(--color-border);
          border-radius: 8px;
          padding: var(--space-3);
          font-size: 14px;
          font-family: var(--font-family-primary);
          color: var(--color-accent);
          resize: none;
          outline: none;
          margin-bottom: var(--space-3);
        }
        .chat-textarea::placeholder {
          color: var(--color-primary);
        }
        .chat-textarea:focus {
          border-color: #46AFB8;
        }
        .chat-input-actions {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .chat-input-tags {
          display: flex;
          gap: var(--space-2);
        }
        .chat-input-tag {
          display: flex;
          align-items: center;
          gap: var(--space-2);
          padding: 5px 12px;
          background: var(--color-light);
          border-radius: 8px;
          font-size: 14px;
          color: var(--color-primary);
          cursor: pointer;
        }
        .chat-input-buttons {
          display: flex;
          gap: var(--space-2);
        }
        .chat-action-btn {
          width: 30px;
          height: 30px;
          border-radius: 58px;
          border: 1px solid var(--color-border);
          background: transparent;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: background 0.15s;
        }
        .chat-action-btn:hover {
          background: rgba(0, 0, 0, 0.02);
        }
        .chat-action-btn.send {
          background: #46AFB8;
          border-color: #46AFB8;
        }
        .chat-action-btn.send:hover {
          background: #3a9ca5;
        }
        .chat-action-btn.send:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
        .chat-action-btn.send img {
          filter: brightness(0) invert(1);
        }
        .wizard-footer {
          position: fixed;
          bottom: 0;
          left: 0;
          right: 0;
          display: flex;
          justify-content: flex-end;
          gap: var(--space-4);
          padding: var(--space-4) var(--space-6);
          background: var(--color-secondary);
          border-radius: 8px;
          box-shadow: 0px -2px 17px 0px rgba(55, 99, 103, 0.08);
          z-index: 10;
        }
        .wizard-btn-secondary {
          padding: 12px 16px;
          border: 1px solid #46AFB8;
          border-radius: 8px;
          background: var(--color-secondary);
          font-size: 14px;
          font-weight: 500;
          color: var(--color-accent);
          cursor: pointer;
          transition: background 0.15s;
        }
        .wizard-btn-secondary:hover {
          background: rgba(70, 175, 184, 0.05);
        }
        .wizard-btn-primary {
          padding: 12px 16px;
          border: none;
          border-radius: 8px;
          background: #46AFB8;
          font-size: 14px;
          font-weight: 500;
          color: var(--color-secondary);
          cursor: pointer;
          min-width: 120px;
          transition: background 0.15s;
        }
        .wizard-btn-primary:hover {
          background: #3a9ca5;
        }
        @media (max-width: 768px) {
          .wizard-content {
            flex-direction: column;
          }
          .wizard-sidebar {
            width: 100%;
          }
          .preview-chat-panel {
            height: 450px;
          }
        }
      `})]})}const $m=[{label:"Identity",route:"/agents/create"},{label:"Instructions",route:"/agents/create/instructions"},{label:"Intelligence",route:"/agents/create/intelligence"},{label:"Knowledge",route:"/agents/create/knowledge"},{label:"Test & Preview",route:"/agents/create/preview"},{label:"Publish",route:"/agents/create/publish"}];function Om(){var b,k,p,u,h;const e=Fe(),{state:t}=Rr(),[r,n]=g.useState(null),[i,a]=g.useState(!0),[l,o]=g.useState(!1),[c,d]=g.useState(!1),[m,f]=g.useState(null);g.useEffect(()=>{(async()=>{if(!t.agentId){a(!1);return}try{const w=await En(t.agentId);n(w)}catch(w){f(w.message)}finally{a(!1)}})()},[t.agentId]);const v=async()=>{if(t.agentId){o(!0),f(null);try{const x=await nm(t.agentId);n(x),d(!0)}catch(x){f(x.message)}finally{o(!1)}}},y=()=>{e("/agents/create")},j=97;return c?s.jsxs(Ue,{hideNav:!0,children:[s.jsx("div",{className:"wizard-container",children:s.jsxs("div",{className:"success-state",children:[s.jsx("div",{className:"confetti"}),s.jsx("div",{className:"success-icon",children:s.jsx("img",{src:`${E}/icons/check.svg`,alt:"Success",style:{width:48,height:48}})}),s.jsx("h1",{className:"success-title",children:"Agent Published!"}),s.jsxs("p",{className:"success-message",children:['Your agent "',(r==null?void 0:r.name)||((b=t.identity)==null?void 0:b.name),'" has been successfully published to the workspace.']}),s.jsxs("div",{className:"success-actions",children:[s.jsx("button",{className:"btn-secondary",onClick:y,children:"Create Another Agent"}),s.jsx("button",{className:"btn-primary",onClick:()=>e("/marketplace"),children:"View in Marketplace"})]})]})}),s.jsx("style",{children:Bo})]}):s.jsxs(Ue,{hideNav:!0,children:[s.jsxs("div",{className:"wizard-container",children:[s.jsxs("div",{className:"wizard-content",children:[s.jsxs("div",{className:"wizard-sidebar-panel",children:[s.jsxs("div",{className:"wizard-sidebar-header",children:[s.jsx("h2",{className:"wizard-sidebar-title",children:"Create Agent"}),s.jsxs("span",{className:"wizard-completion",children:[j,"% completed"]}),s.jsx("div",{className:"wizard-progress-bar",children:s.jsx("div",{className:"wizard-progress-fill",style:{width:`${j}%`}})})]}),s.jsx("div",{className:"wizard-steps",children:$m.map((x,w)=>{const z=w<5,S=w===5;return s.jsxs("div",{className:`wizard-step ${S?"current":""}`,children:[s.jsx("div",{className:`wizard-step-indicator ${z?"completed":""} ${S?"current":""}`,children:z&&s.jsx("img",{src:`${E}/icons/check.svg`,alt:"Done",style:{width:10,height:10}})}),s.jsx("span",{className:"wizard-step-label",children:x.label})]},x.label)})})]}),s.jsxs("div",{className:"wizard-main-panel",children:[s.jsxs("div",{className:"wizard-header",children:[s.jsx("h1",{className:"wizard-title",children:"Review & Publish"}),s.jsx("p",{className:"wizard-subtitle",children:"Everything looks good? Hit publish to deploy your agent to the workspace."})]}),m&&s.jsx("div",{className:"error-banner",children:m}),i?s.jsx("div",{className:"loading-state",children:"Loading agent details..."}):s.jsxs("div",{className:"review-cards",children:[s.jsxs("div",{className:"review-card",children:[s.jsxs("div",{className:"review-card-header",children:[s.jsx("h3",{className:"review-card-title",children:"Identity"}),s.jsxs("button",{className:"edit-btn",onClick:()=>e("/agents/create"),children:[s.jsx("img",{src:`${E}/icons/button-30.svg`,alt:"Edit",style:{width:14,height:14}}),s.jsx("span",{children:"Edit"})]})]}),s.jsx("div",{className:"review-card-divider"}),s.jsxs("div",{className:"review-card-content identity-content",children:[s.jsx("div",{className:"identity-icon-wrapper",children:r!=null&&r.icon?s.jsx("img",{src:r.icon,alt:"Agent icon",className:"identity-icon-img"}):s.jsx("div",{className:"identity-icon-placeholder",children:"🤖"})}),s.jsxs("div",{className:"identity-info",children:[s.jsx("span",{className:"identity-name",children:(r==null?void 0:r.name)||((k=t.identity)==null?void 0:k.name)||"Research Assistant"}),s.jsxs("span",{className:"identity-description",children:[((r==null?void 0:r.description)||((p=t.identity)==null?void 0:p.description)||"A Research Assistant agent that gathers, analyzes, and synthesizes information ...").slice(0,80),"..."]})]})]})]}),s.jsxs("div",{className:"review-card",children:[s.jsxs("div",{className:"review-card-header",children:[s.jsx("h3",{className:"review-card-title",children:"Instructions"}),s.jsxs("button",{className:"edit-btn",onClick:()=>e("/agents/create/instructions"),children:[s.jsx("img",{src:`${E}/icons/button-30.svg`,alt:"Edit",style:{width:14,height:14}}),s.jsx("span",{children:"Edit"})]})]}),s.jsx("div",{className:"review-card-divider"}),s.jsxs("div",{className:"review-card-content",children:[s.jsx("span",{className:"instruction-template",children:(r==null?void 0:r.instruction_template)||((u=t.instructions)==null?void 0:u.template)||"Custom Template"}),s.jsxs("span",{className:"instruction-content",children:[((r==null?void 0:r.instructions)||((h=t.instructions)==null?void 0:h.content)||"Act as a reliable research partner that gathers, analyzes, and synthesizes information to deliver clear, ...").slice(0,100),"..."]})]})]}),s.jsxs("div",{className:"review-card",children:[s.jsxs("div",{className:"review-card-header",children:[s.jsx("h3",{className:"review-card-title",children:"Intelligence Model"}),s.jsxs("button",{className:"edit-btn",onClick:()=>e("/agents/create/intelligence"),children:[s.jsx("img",{src:`${E}/icons/button-30.svg`,alt:"Edit",style:{width:14,height:14}}),s.jsx("span",{children:"Edit"})]})]}),s.jsx("div",{className:"review-card-divider"}),s.jsxs("div",{className:"review-card-content model-content",children:[s.jsxs("div",{className:"model-info",children:[s.jsx("span",{className:"model-name",children:(r==null?void 0:r.model_name)||"GPT-5.4"}),s.jsx("span",{className:"model-description",children:"Most capable model for complex reasoning"})]}),s.jsxs("div",{className:"recommended-badge",children:[s.jsx("span",{className:"recommended-dot"}),s.jsx("span",{children:"Recommended"})]})]})]})]})]})]}),s.jsxs("div",{className:"wizard-footer",children:[s.jsx("button",{className:"btn-secondary",onClick:()=>e("/agents/create/preview"),children:"Previous"}),s.jsx("button",{className:"btn-primary publish-btn",onClick:v,disabled:l||i,children:l?"Publishing...":"Publish Agent"})]})]}),s.jsx("style",{children:Bo})]})}const Bo=`
.wizard-container {
  min-height: calc(100vh - 72px);
  display: flex;
  flex-direction: column;
  background: linear-gradient(155deg, #FFFFFF 0%, #F6F9F8 100%);
  position: relative;
}
.wizard-content {
  flex: 1;
  display: flex;
  gap: var(--space-6);
  padding: var(--space-6) var(--space-8);
  max-width: 1200px;
  margin: 0 auto;
  width: 100%;
}
.wizard-sidebar-panel {
  width: 197px;
  min-width: 197px;
  background: #FFFFFF;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  padding: var(--space-4);
  height: fit-content;
}
.wizard-sidebar-header {
  margin-bottom: var(--space-6);
}
.wizard-sidebar-title {
  font-size: 14px;
  font-weight: 500;
  color: #1D163D;
  letter-spacing: -0.14px;
  margin-bottom: var(--space-2);
}
.wizard-completion {
  font-size: 10px;
  font-weight: 400;
  color: #74777A;
  letter-spacing: -0.1px;
  display: block;
  margin-bottom: var(--space-2);
}
.wizard-progress-bar {
  height: 6px;
  background: rgba(223, 231, 232, 0.6);
  border-radius: 888px;
  overflow: hidden;
}
.wizard-progress-fill {
  height: 100%;
  background: linear-gradient(153deg, #46AFB8 0%, #D9A439 100%);
  border-radius: 888px;
  transition: width 0.3s ease;
}
.wizard-steps {
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.wizard-step {
  display: flex;
  align-items: center;
  gap: 8px;
}
.wizard-step-indicator {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  border: 2px solid #46AFB8;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.wizard-step-indicator.completed {
  background: #46AFB8;
  border-color: #46AFB8;
}
.wizard-step-indicator.current {
  border-color: #46AFB8;
  background: transparent;
}
.wizard-step-label {
  font-size: 14px;
  font-weight: 500;
  color: #1D163D;
  line-height: 150%;
  letter-spacing: -0.14px;
}
.wizard-main-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}
.wizard-header {
  margin-bottom: var(--space-2);
}
.wizard-title {
  font-size: 18px;
  font-weight: 500;
  color: #1D163D;
  margin-bottom: var(--space-2);
}
.wizard-subtitle {
  font-size: 14px;
  font-weight: 400;
  color: #74777A;
}
.review-cards {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}
.review-card {
  background: #FFFFFF;
  border-radius: 8px;
  padding: var(--space-3) var(--space-4);
}
.review-card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--space-3);
}
.review-card-title {
  font-size: 16px;
  font-weight: 500;
  color: #1F2937;
  line-height: 24px;
  letter-spacing: -0.31px;
}
.edit-btn {
  display: flex;
  align-items: center;
  gap: var(--space-1);
  background: transparent;
  border: none;
  cursor: pointer;
  padding: 0;
}
.edit-btn span {
  font-size: 14px;
  font-weight: 500;
  color: #1D163D;
  line-height: 20px;
  letter-spacing: -0.15px;
}
.review-card-divider {
  height: 1px;
  background: var(--color-border);
  margin-bottom: var(--space-3);
}
.review-card-content {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}
.identity-content {
  flex-direction: row;
  align-items: center;
  gap: var(--space-4);
}
.identity-icon-wrapper {
  width: 40px;
  height: 40px;
  background: #FFFFFF;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.identity-icon-img {
  width: 24px;
  height: 24px;
  border-radius: 28px;
}
.identity-icon-placeholder {
  font-size: 20px;
}
.identity-info {
  display: flex;
  flex-direction: column;
  gap: 0;
}
.identity-name {
  font-size: 14px;
  font-weight: 500;
  color: #1D163D;
  line-height: 24px;
  letter-spacing: -0.31px;
}
.identity-description {
  font-size: 14px;
  font-weight: 400;
  color: #74777A;
  line-height: 20px;
  letter-spacing: -0.15px;
}
.instruction-template {
  font-size: 14px;
  font-weight: 500;
  color: #1D163D;
  line-height: 24px;
  letter-spacing: -0.31px;
}
.instruction-content {
  font-size: 14px;
  font-weight: 400;
  color: #74777A;
  line-height: 23px;
  letter-spacing: -0.28px;
}
.model-content {
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
}
.model-info {
  display: flex;
  flex-direction: column;
}
.model-name {
  font-size: 14px;
  font-weight: 400;
  color: #1D163D;
  letter-spacing: -0.14px;
}
.model-description {
  font-size: 14px;
  font-weight: 400;
  color: #74777A;
  letter-spacing: -0.14px;
}
.recommended-badge {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  background: #FFFFFF;
  border: 1px solid #C3DDED;
  border-radius: 3px;
  padding: 3px 8px;
}
.recommended-badge span:last-child {
  font-size: 10px;
  font-weight: 400;
  color: #1D163D;
  line-height: 150%;
  letter-spacing: -0.1px;
}
.recommended-dot {
  width: 5px;
  height: 5px;
  background: #46AFB8;
  border-radius: 50%;
}
.wizard-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-4) var(--space-8);
  background: #FFFEFE;
  border-radius: 8px;
  box-shadow: 0px -2px 17px 0px rgba(55, 99, 103, 0.08);
  margin: 0 var(--space-4) var(--space-4) var(--space-4);
  max-width: 1184px;
  margin-left: auto;
  margin-right: auto;
  width: calc(100% - 32px);
}
.btn-secondary {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-3);
  padding: 12px 16px;
  background: #FFFFFF;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  color: #1D163D;
  cursor: pointer;
  transition: background 0.15s ease;
}
.btn-secondary:hover {
  background: #F5F8F8;
}
.btn-primary {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-3);
  padding: 12px 16px;
  background: #46AFB8;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  color: #FFFFFF;
  cursor: pointer;
  transition: background 0.15s ease;
}
.btn-primary:hover:not(:disabled) {
  background: #3a9aa3;
}
.btn-primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
.publish-btn {
  min-width: 134px;
}
.error-banner {
  background: #FEE2E2;
  border: 1px solid #EF4444;
  border-radius: 8px;
  padding: var(--space-3) var(--space-4);
  color: #991B1B;
  font-size: 14px;
  margin-bottom: var(--space-4);
}
.loading-state {
  text-align: center;
  padding: var(--space-8);
  color: #74777A;
  font-size: 14px;
}
.success-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: calc(100vh - 144px);
  text-align: center;
  padding: var(--space-8);
}
.confetti {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  pointer-events: none;
  background: radial-gradient(circle at 50% 30%, rgba(70, 175, 184, 0.1) 0%, transparent 50%);
}
.success-icon {
  width: 80px;
  height: 80px;
  background: linear-gradient(135deg, #46AFB8 0%, #62D1D8 100%);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: var(--space-6);
}
.success-icon img {
  filter: brightness(0) invert(1);
}
.success-title {
  font-size: 28px;
  font-weight: 600;
  color: #1D163D;
  margin-bottom: var(--space-3);
}
.success-message {
  font-size: 16px;
  font-weight: 400;
  color: #74777A;
  margin-bottom: var(--space-8);
  max-width: 400px;
}
.success-actions {
  display: flex;
  align-items: center;
  gap: var(--space-4);
}
@media (max-width: 768px) {
  .wizard-content {
    flex-direction: column;
    padding: var(--space-4);
  }
  .wizard-sidebar-panel {
    width: 100%;
    min-width: unset;
  }
  .wizard-footer {
    flex-direction: column;
    gap: var(--space-3);
  }
  .wizard-footer button {
    width: 100%;
  }
}
`,Mm=E||"/";function Bm(){return s.jsx(vm,{children:s.jsx(Ah,{})})}function Um(){return s.jsx(Vh,{basename:Mm,children:s.jsxs(Dh,{children:[s.jsx(ke,{path:"/",element:s.jsx(xm,{})}),s.jsx(ke,{path:"/worklist",element:s.jsx(jm,{})}),s.jsx(ke,{path:"/marketplace",element:s.jsx(km,{})}),s.jsx(ke,{path:"/projects",element:s.jsx(zm,{})}),s.jsx(ke,{path:"/favorites",element:s.jsx(Cm,{})}),s.jsxs(ke,{element:s.jsx(Bm,{}),children:[s.jsx(ke,{path:"/agents/create",element:s.jsx(Pm,{})}),s.jsx(ke,{path:"/agents/create/instructions",element:s.jsx(Rm,{})}),s.jsx(ke,{path:"/agents/create/intelligence",element:s.jsx(Im,{})}),s.jsx(ke,{path:"/agents/create/knowledge",element:s.jsx(Dm,{})}),s.jsx(ke,{path:"/agents/create/preview",element:s.jsx(Lm,{})}),s.jsx(ke,{path:"/agents/create/publish",element:s.jsx(Om,{})})]}),s.jsx(ke,{path:"*",element:s.jsx(Rh,{to:"/",replace:!0})})]})})}Na.createRoot(document.getElementById("root")).render(s.jsx(ii.StrictMode,{children:s.jsx(Um,{})}));
