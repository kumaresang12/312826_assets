function md(e,t){for(var n=0;n<t.length;n++){const r=t[n];if(typeof r!="string"&&!Array.isArray(r)){for(const i in r)if(i!=="default"&&!(i in e)){const s=Object.getOwnPropertyDescriptor(r,i);s&&Object.defineProperty(e,i,s.get?s:{enumerable:!0,get:()=>r[i]})}}}return Object.freeze(Object.defineProperty(e,Symbol.toStringTag,{value:"Module"}))}(function(){const t=document.createElement("link").relList;if(t&&t.supports&&t.supports("modulepreload"))return;for(const i of document.querySelectorAll('link[rel="modulepreload"]'))r(i);new MutationObserver(i=>{for(const s of i)if(s.type==="childList")for(const o of s.addedNodes)o.tagName==="LINK"&&o.rel==="modulepreload"&&r(o)}).observe(document,{childList:!0,subtree:!0});function n(i){const s={};return i.integrity&&(s.integrity=i.integrity),i.referrerPolicy&&(s.referrerPolicy=i.referrerPolicy),i.crossOrigin==="use-credentials"?s.credentials="include":i.crossOrigin==="anonymous"?s.credentials="omit":s.credentials="same-origin",s}function r(i){if(i.ep)return;i.ep=!0;const s=n(i);fetch(i.href,s)}})();function gd(e){return e&&e.__esModule&&Object.prototype.hasOwnProperty.call(e,"default")?e.default:e}var Vl={exports:{}},Ii={},Hl={exports:{}},M={};/**
 * @license React
 * react.production.min.js
 *
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */var Cr=Symbol.for("react.element"),vd=Symbol.for("react.portal"),xd=Symbol.for("react.fragment"),yd=Symbol.for("react.strict_mode"),wd=Symbol.for("react.profiler"),jd=Symbol.for("react.provider"),kd=Symbol.for("react.context"),bd=Symbol.for("react.forward_ref"),Sd=Symbol.for("react.suspense"),Nd=Symbol.for("react.memo"),zd=Symbol.for("react.lazy"),No=Symbol.iterator;function Cd(e){return e===null||typeof e!="object"?null:(e=No&&e[No]||e["@@iterator"],typeof e=="function"?e:null)}var Ql={isMounted:function(){return!1},enqueueForceUpdate:function(){},enqueueReplaceState:function(){},enqueueSetState:function(){}},Kl=Object.assign,Yl={};function In(e,t,n){this.props=e,this.context=t,this.refs=Yl,this.updater=n||Ql}In.prototype.isReactComponent={};In.prototype.setState=function(e,t){if(typeof e!="object"&&typeof e!="function"&&e!=null)throw Error("setState(...): takes an object of state variables to update or a function which returns an object of state variables.");this.updater.enqueueSetState(this,e,t,"setState")};In.prototype.forceUpdate=function(e){this.updater.enqueueForceUpdate(this,e,"forceUpdate")};function Gl(){}Gl.prototype=In.prototype;function Cs(e,t,n){this.props=e,this.context=t,this.refs=Yl,this.updater=n||Ql}var Fs=Cs.prototype=new Gl;Fs.constructor=Cs;Kl(Fs,In.prototype);Fs.isPureReactComponent=!0;var zo=Array.isArray,Xl=Object.prototype.hasOwnProperty,Es={current:null},Jl={key:!0,ref:!0,__self:!0,__source:!0};function Zl(e,t,n){var r,i={},s=null,o=null;if(t!=null)for(r in t.ref!==void 0&&(o=t.ref),t.key!==void 0&&(s=""+t.key),t)Xl.call(t,r)&&!Jl.hasOwnProperty(r)&&(i[r]=t[r]);var l=arguments.length-2;if(l===1)i.children=n;else if(1<l){for(var c=Array(l),u=0;u<l;u++)c[u]=arguments[u+2];i.children=c}if(e&&e.defaultProps)for(r in l=e.defaultProps,l)i[r]===void 0&&(i[r]=l[r]);return{$$typeof:Cr,type:e,key:s,ref:o,props:i,_owner:Es.current}}function Fd(e,t){return{$$typeof:Cr,type:e.type,key:t,ref:e.ref,props:e.props,_owner:e._owner}}function _s(e){return typeof e=="object"&&e!==null&&e.$$typeof===Cr}function Ed(e){var t={"=":"=0",":":"=2"};return"$"+e.replace(/[=:]/g,function(n){return t[n]})}var Co=/\/+/g;function na(e,t){return typeof e=="object"&&e!==null&&e.key!=null?Ed(""+e.key):t.toString(36)}function Gr(e,t,n,r,i){var s=typeof e;(s==="undefined"||s==="boolean")&&(e=null);var o=!1;if(e===null)o=!0;else switch(s){case"string":case"number":o=!0;break;case"object":switch(e.$$typeof){case Cr:case vd:o=!0}}if(o)return o=e,i=i(o),e=r===""?"."+na(o,0):r,zo(i)?(n="",e!=null&&(n=e.replace(Co,"$&/")+"/"),Gr(i,t,n,"",function(u){return u})):i!=null&&(_s(i)&&(i=Fd(i,n+(!i.key||o&&o.key===i.key?"":(""+i.key).replace(Co,"$&/")+"/")+e)),t.push(i)),1;if(o=0,r=r===""?".":r+":",zo(e))for(var l=0;l<e.length;l++){s=e[l];var c=r+na(s,l);o+=Gr(s,t,n,c,i)}else if(c=Cd(e),typeof c=="function")for(e=c.call(e),l=0;!(s=e.next()).done;)s=s.value,c=r+na(s,l++),o+=Gr(s,t,n,c,i);else if(s==="object")throw t=String(e),Error("Objects are not valid as a React child (found: "+(t==="[object Object]"?"object with keys {"+Object.keys(e).join(", ")+"}":t)+"). If you meant to render a collection of children, use an array instead.");return o}function Tr(e,t,n){if(e==null)return e;var r=[],i=0;return Gr(e,r,"","",function(s){return t.call(n,s,i++)}),r}function _d(e){if(e._status===-1){var t=e._result;t=t(),t.then(function(n){(e._status===0||e._status===-1)&&(e._status=1,e._result=n)},function(n){(e._status===0||e._status===-1)&&(e._status=2,e._result=n)}),e._status===-1&&(e._status=0,e._result=t)}if(e._status===1)return e._result.default;throw e._result}var Se={current:null},Xr={transition:null},Pd={ReactCurrentDispatcher:Se,ReactCurrentBatchConfig:Xr,ReactCurrentOwner:Es};function ql(){throw Error("act(...) is not supported in production builds of React.")}M.Children={map:Tr,forEach:function(e,t,n){Tr(e,function(){t.apply(this,arguments)},n)},count:function(e){var t=0;return Tr(e,function(){t++}),t},toArray:function(e){return Tr(e,function(t){return t})||[]},only:function(e){if(!_s(e))throw Error("React.Children.only expected to receive a single React element child.");return e}};M.Component=In;M.Fragment=xd;M.Profiler=wd;M.PureComponent=Cs;M.StrictMode=yd;M.Suspense=Sd;M.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED=Pd;M.act=ql;M.cloneElement=function(e,t,n){if(e==null)throw Error("React.cloneElement(...): The argument must be a React element, but you passed "+e+".");var r=Kl({},e.props),i=e.key,s=e.ref,o=e._owner;if(t!=null){if(t.ref!==void 0&&(s=t.ref,o=Es.current),t.key!==void 0&&(i=""+t.key),e.type&&e.type.defaultProps)var l=e.type.defaultProps;for(c in t)Xl.call(t,c)&&!Jl.hasOwnProperty(c)&&(r[c]=t[c]===void 0&&l!==void 0?l[c]:t[c])}var c=arguments.length-2;if(c===1)r.children=n;else if(1<c){l=Array(c);for(var u=0;u<c;u++)l[u]=arguments[u+2];r.children=l}return{$$typeof:Cr,type:e.type,key:i,ref:s,props:r,_owner:o}};M.createContext=function(e){return e={$$typeof:kd,_currentValue:e,_currentValue2:e,_threadCount:0,Provider:null,Consumer:null,_defaultValue:null,_globalName:null},e.Provider={$$typeof:jd,_context:e},e.Consumer=e};M.createElement=Zl;M.createFactory=function(e){var t=Zl.bind(null,e);return t.type=e,t};M.createRef=function(){return{current:null}};M.forwardRef=function(e){return{$$typeof:bd,render:e}};M.isValidElement=_s;M.lazy=function(e){return{$$typeof:zd,_payload:{_status:-1,_result:e},_init:_d}};M.memo=function(e,t){return{$$typeof:Nd,type:e,compare:t===void 0?null:t}};M.startTransition=function(e){var t=Xr.transition;Xr.transition={};try{e()}finally{Xr.transition=t}};M.unstable_act=ql;M.useCallback=function(e,t){return Se.current.useCallback(e,t)};M.useContext=function(e){return Se.current.useContext(e)};M.useDebugValue=function(){};M.useDeferredValue=function(e){return Se.current.useDeferredValue(e)};M.useEffect=function(e,t){return Se.current.useEffect(e,t)};M.useId=function(){return Se.current.useId()};M.useImperativeHandle=function(e,t,n){return Se.current.useImperativeHandle(e,t,n)};M.useInsertionEffect=function(e,t){return Se.current.useInsertionEffect(e,t)};M.useLayoutEffect=function(e,t){return Se.current.useLayoutEffect(e,t)};M.useMemo=function(e,t){return Se.current.useMemo(e,t)};M.useReducer=function(e,t,n){return Se.current.useReducer(e,t,n)};M.useRef=function(e){return Se.current.useRef(e)};M.useState=function(e){return Se.current.useState(e)};M.useSyncExternalStore=function(e,t,n){return Se.current.useSyncExternalStore(e,t,n)};M.useTransition=function(){return Se.current.useTransition()};M.version="18.3.1";Hl.exports=M;var g=Hl.exports;const Nn=gd(g),Td=md({__proto__:null,default:Nn},[g]);/**
 * @license React
 * react-jsx-runtime.production.min.js
 *
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */var Rd=g,Id=Symbol.for("react.element"),Dd=Symbol.for("react.fragment"),Ad=Object.prototype.hasOwnProperty,Ld=Rd.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED.ReactCurrentOwner,$d={key:!0,ref:!0,__self:!0,__source:!0};function ec(e,t,n){var r,i={},s=null,o=null;n!==void 0&&(s=""+n),t.key!==void 0&&(s=""+t.key),t.ref!==void 0&&(o=t.ref);for(r in t)Ad.call(t,r)&&!$d.hasOwnProperty(r)&&(i[r]=t[r]);if(e&&e.defaultProps)for(r in t=e.defaultProps,t)i[r]===void 0&&(i[r]=t[r]);return{$$typeof:Id,type:e,key:s,ref:o,props:i,_owner:Ld.current}}Ii.Fragment=Dd;Ii.jsx=ec;Ii.jsxs=ec;Vl.exports=Ii;var a=Vl.exports,Ea={},tc={exports:{}},Le={},nc={exports:{}},rc={};/**
 * @license React
 * scheduler.production.min.js
 *
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */(function(e){function t(b,C){var T=b.length;b.push(C);e:for(;0<T;){var O=T-1>>>1,V=b[O];if(0<i(V,C))b[O]=C,b[T]=V,T=O;else break e}}function n(b){return b.length===0?null:b[0]}function r(b){if(b.length===0)return null;var C=b[0],T=b.pop();if(T!==C){b[0]=T;e:for(var O=0,V=b.length,xt=V>>>1;O<xt;){var Qe=2*(O+1)-1,Ut=b[Qe],Ke=Qe+1,R=b[Ke];if(0>i(Ut,T))Ke<V&&0>i(R,Ut)?(b[O]=R,b[Ke]=T,O=Ke):(b[O]=Ut,b[Qe]=T,O=Qe);else if(Ke<V&&0>i(R,T))b[O]=R,b[Ke]=T,O=Ke;else break e}}return C}function i(b,C){var T=b.sortIndex-C.sortIndex;return T!==0?T:b.id-C.id}if(typeof performance=="object"&&typeof performance.now=="function"){var s=performance;e.unstable_now=function(){return s.now()}}else{var o=Date,l=o.now();e.unstable_now=function(){return o.now()-l}}var c=[],u=[],v=1,f=null,h=3,w=!1,k=!1,j=!1,E=typeof setTimeout=="function"?setTimeout:null,m=typeof clearTimeout=="function"?clearTimeout:null,p=typeof setImmediate<"u"?setImmediate:null;typeof navigator<"u"&&navigator.scheduling!==void 0&&navigator.scheduling.isInputPending!==void 0&&navigator.scheduling.isInputPending.bind(navigator.scheduling);function d(b){for(var C=n(u);C!==null;){if(C.callback===null)r(u);else if(C.startTime<=b)r(u),C.sortIndex=C.expirationTime,t(c,C);else break;C=n(u)}}function x(b){if(j=!1,d(b),!k)if(n(c)!==null)k=!0,K(S);else{var C=n(u);C!==null&&I(x,C.startTime-b)}}function S(b,C){k=!1,j&&(j=!1,m(N),N=-1),w=!0;var T=h;try{for(d(C),f=n(c);f!==null&&(!(f.expirationTime>C)||b&&!B());){var O=f.callback;if(typeof O=="function"){f.callback=null,h=f.priorityLevel;var V=O(f.expirationTime<=C);C=e.unstable_now(),typeof V=="function"?f.callback=V:f===n(c)&&r(c),d(C)}else r(c);f=n(c)}if(f!==null)var xt=!0;else{var Qe=n(u);Qe!==null&&I(x,Qe.startTime-C),xt=!1}return xt}finally{f=null,h=T,w=!1}}var y=!1,z=null,N=-1,F=5,A=-1;function B(){return!(e.unstable_now()-A<F)}function G(){if(z!==null){var b=e.unstable_now();A=b;var C=!0;try{C=z(!0,b)}finally{C?X():(y=!1,z=null)}}else y=!1}var X;if(typeof p=="function")X=function(){p(G)};else if(typeof MessageChannel<"u"){var ae=new MessageChannel,ze=ae.port2;ae.port1.onmessage=G,X=function(){ze.postMessage(null)}}else X=function(){E(G,0)};function K(b){z=b,y||(y=!0,X())}function I(b,C){N=E(function(){b(e.unstable_now())},C)}e.unstable_IdlePriority=5,e.unstable_ImmediatePriority=1,e.unstable_LowPriority=4,e.unstable_NormalPriority=3,e.unstable_Profiling=null,e.unstable_UserBlockingPriority=2,e.unstable_cancelCallback=function(b){b.callback=null},e.unstable_continueExecution=function(){k||w||(k=!0,K(S))},e.unstable_forceFrameRate=function(b){0>b||125<b?console.error("forceFrameRate takes a positive int between 0 and 125, forcing frame rates higher than 125 fps is not supported"):F=0<b?Math.floor(1e3/b):5},e.unstable_getCurrentPriorityLevel=function(){return h},e.unstable_getFirstCallbackNode=function(){return n(c)},e.unstable_next=function(b){switch(h){case 1:case 2:case 3:var C=3;break;default:C=h}var T=h;h=C;try{return b()}finally{h=T}},e.unstable_pauseExecution=function(){},e.unstable_requestPaint=function(){},e.unstable_runWithPriority=function(b,C){switch(b){case 1:case 2:case 3:case 4:case 5:break;default:b=3}var T=h;h=b;try{return C()}finally{h=T}},e.unstable_scheduleCallback=function(b,C,T){var O=e.unstable_now();switch(typeof T=="object"&&T!==null?(T=T.delay,T=typeof T=="number"&&0<T?O+T:O):T=O,b){case 1:var V=-1;break;case 2:V=250;break;case 5:V=1073741823;break;case 4:V=1e4;break;default:V=5e3}return V=T+V,b={id:v++,callback:C,priorityLevel:b,startTime:T,expirationTime:V,sortIndex:-1},T>O?(b.sortIndex=T,t(u,b),n(c)===null&&b===n(u)&&(j?(m(N),N=-1):j=!0,I(x,T-O))):(b.sortIndex=V,t(c,b),k||w||(k=!0,K(S))),b},e.unstable_shouldYield=B,e.unstable_wrapCallback=function(b){var C=h;return function(){var T=h;h=C;try{return b.apply(this,arguments)}finally{h=T}}}})(rc);nc.exports=rc;var Od=nc.exports;/**
 * @license React
 * react-dom.production.min.js
 *
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */var Md=g,Ae=Od;function _(e){for(var t="https://reactjs.org/docs/error-decoder.html?invariant="+e,n=1;n<arguments.length;n++)t+="&args[]="+encodeURIComponent(arguments[n]);return"Minified React error #"+e+"; visit "+t+" for the full message or use the non-minified dev environment for full errors and additional helpful warnings."}var ic=new Set,lr={};function tn(e,t){zn(e,t),zn(e+"Capture",t)}function zn(e,t){for(lr[e]=t,e=0;e<t.length;e++)ic.add(t[e])}var dt=!(typeof window>"u"||typeof window.document>"u"||typeof window.document.createElement>"u"),_a=Object.prototype.hasOwnProperty,Bd=/^[:A-Z_a-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD][:A-Z_a-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD\-.0-9\u00B7\u0300-\u036F\u203F-\u2040]*$/,Fo={},Eo={};function Ud(e){return _a.call(Eo,e)?!0:_a.call(Fo,e)?!1:Bd.test(e)?Eo[e]=!0:(Fo[e]=!0,!1)}function Wd(e,t,n,r){if(n!==null&&n.type===0)return!1;switch(typeof t){case"function":case"symbol":return!0;case"boolean":return r?!1:n!==null?!n.acceptsBooleans:(e=e.toLowerCase().slice(0,5),e!=="data-"&&e!=="aria-");default:return!1}}function Vd(e,t,n,r){if(t===null||typeof t>"u"||Wd(e,t,n,r))return!0;if(r)return!1;if(n!==null)switch(n.type){case 3:return!t;case 4:return t===!1;case 5:return isNaN(t);case 6:return isNaN(t)||1>t}return!1}function Ne(e,t,n,r,i,s,o){this.acceptsBooleans=t===2||t===3||t===4,this.attributeName=r,this.attributeNamespace=i,this.mustUseProperty=n,this.propertyName=e,this.type=t,this.sanitizeURL=s,this.removeEmptyString=o}var me={};"children dangerouslySetInnerHTML defaultValue defaultChecked innerHTML suppressContentEditableWarning suppressHydrationWarning style".split(" ").forEach(function(e){me[e]=new Ne(e,0,!1,e,null,!1,!1)});[["acceptCharset","accept-charset"],["className","class"],["htmlFor","for"],["httpEquiv","http-equiv"]].forEach(function(e){var t=e[0];me[t]=new Ne(t,1,!1,e[1],null,!1,!1)});["contentEditable","draggable","spellCheck","value"].forEach(function(e){me[e]=new Ne(e,2,!1,e.toLowerCase(),null,!1,!1)});["autoReverse","externalResourcesRequired","focusable","preserveAlpha"].forEach(function(e){me[e]=new Ne(e,2,!1,e,null,!1,!1)});"allowFullScreen async autoFocus autoPlay controls default defer disabled disablePictureInPicture disableRemotePlayback formNoValidate hidden loop noModule noValidate open playsInline readOnly required reversed scoped seamless itemScope".split(" ").forEach(function(e){me[e]=new Ne(e,3,!1,e.toLowerCase(),null,!1,!1)});["checked","multiple","muted","selected"].forEach(function(e){me[e]=new Ne(e,3,!0,e,null,!1,!1)});["capture","download"].forEach(function(e){me[e]=new Ne(e,4,!1,e,null,!1,!1)});["cols","rows","size","span"].forEach(function(e){me[e]=new Ne(e,6,!1,e,null,!1,!1)});["rowSpan","start"].forEach(function(e){me[e]=new Ne(e,5,!1,e.toLowerCase(),null,!1,!1)});var Ps=/[\-:]([a-z])/g;function Ts(e){return e[1].toUpperCase()}"accent-height alignment-baseline arabic-form baseline-shift cap-height clip-path clip-rule color-interpolation color-interpolation-filters color-profile color-rendering dominant-baseline enable-background fill-opacity fill-rule flood-color flood-opacity font-family font-size font-size-adjust font-stretch font-style font-variant font-weight glyph-name glyph-orientation-horizontal glyph-orientation-vertical horiz-adv-x horiz-origin-x image-rendering letter-spacing lighting-color marker-end marker-mid marker-start overline-position overline-thickness paint-order panose-1 pointer-events rendering-intent shape-rendering stop-color stop-opacity strikethrough-position strikethrough-thickness stroke-dasharray stroke-dashoffset stroke-linecap stroke-linejoin stroke-miterlimit stroke-opacity stroke-width text-anchor text-decoration text-rendering underline-position underline-thickness unicode-bidi unicode-range units-per-em v-alphabetic v-hanging v-ideographic v-mathematical vector-effect vert-adv-y vert-origin-x vert-origin-y word-spacing writing-mode xmlns:xlink x-height".split(" ").forEach(function(e){var t=e.replace(Ps,Ts);me[t]=new Ne(t,1,!1,e,null,!1,!1)});"xlink:actuate xlink:arcrole xlink:role xlink:show xlink:title xlink:type".split(" ").forEach(function(e){var t=e.replace(Ps,Ts);me[t]=new Ne(t,1,!1,e,"http://www.w3.org/1999/xlink",!1,!1)});["xml:base","xml:lang","xml:space"].forEach(function(e){var t=e.replace(Ps,Ts);me[t]=new Ne(t,1,!1,e,"http://www.w3.org/XML/1998/namespace",!1,!1)});["tabIndex","crossOrigin"].forEach(function(e){me[e]=new Ne(e,1,!1,e.toLowerCase(),null,!1,!1)});me.xlinkHref=new Ne("xlinkHref",1,!1,"xlink:href","http://www.w3.org/1999/xlink",!0,!1);["src","href","action","formAction"].forEach(function(e){me[e]=new Ne(e,1,!1,e.toLowerCase(),null,!0,!0)});function Rs(e,t,n,r){var i=me.hasOwnProperty(t)?me[t]:null;(i!==null?i.type!==0:r||!(2<t.length)||t[0]!=="o"&&t[0]!=="O"||t[1]!=="n"&&t[1]!=="N")&&(Vd(t,n,i,r)&&(n=null),r||i===null?Ud(t)&&(n===null?e.removeAttribute(t):e.setAttribute(t,""+n)):i.mustUseProperty?e[i.propertyName]=n===null?i.type===3?!1:"":n:(t=i.attributeName,r=i.attributeNamespace,n===null?e.removeAttribute(t):(i=i.type,n=i===3||i===4&&n===!0?"":""+n,r?e.setAttributeNS(r,t,n):e.setAttribute(t,n))))}var mt=Md.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED,Rr=Symbol.for("react.element"),on=Symbol.for("react.portal"),ln=Symbol.for("react.fragment"),Is=Symbol.for("react.strict_mode"),Pa=Symbol.for("react.profiler"),ac=Symbol.for("react.provider"),sc=Symbol.for("react.context"),Ds=Symbol.for("react.forward_ref"),Ta=Symbol.for("react.suspense"),Ra=Symbol.for("react.suspense_list"),As=Symbol.for("react.memo"),jt=Symbol.for("react.lazy"),oc=Symbol.for("react.offscreen"),_o=Symbol.iterator;function Bn(e){return e===null||typeof e!="object"?null:(e=_o&&e[_o]||e["@@iterator"],typeof e=="function"?e:null)}var re=Object.assign,ra;function Gn(e){if(ra===void 0)try{throw Error()}catch(n){var t=n.stack.trim().match(/\n( *(at )?)/);ra=t&&t[1]||""}return`
`+ra+e}var ia=!1;function aa(e,t){if(!e||ia)return"";ia=!0;var n=Error.prepareStackTrace;Error.prepareStackTrace=void 0;try{if(t)if(t=function(){throw Error()},Object.defineProperty(t.prototype,"props",{set:function(){throw Error()}}),typeof Reflect=="object"&&Reflect.construct){try{Reflect.construct(t,[])}catch(u){var r=u}Reflect.construct(e,[],t)}else{try{t.call()}catch(u){r=u}e.call(t.prototype)}else{try{throw Error()}catch(u){r=u}e()}}catch(u){if(u&&r&&typeof u.stack=="string"){for(var i=u.stack.split(`
`),s=r.stack.split(`
`),o=i.length-1,l=s.length-1;1<=o&&0<=l&&i[o]!==s[l];)l--;for(;1<=o&&0<=l;o--,l--)if(i[o]!==s[l]){if(o!==1||l!==1)do if(o--,l--,0>l||i[o]!==s[l]){var c=`
`+i[o].replace(" at new "," at ");return e.displayName&&c.includes("<anonymous>")&&(c=c.replace("<anonymous>",e.displayName)),c}while(1<=o&&0<=l);break}}}finally{ia=!1,Error.prepareStackTrace=n}return(e=e?e.displayName||e.name:"")?Gn(e):""}function Hd(e){switch(e.tag){case 5:return Gn(e.type);case 16:return Gn("Lazy");case 13:return Gn("Suspense");case 19:return Gn("SuspenseList");case 0:case 2:case 15:return e=aa(e.type,!1),e;case 11:return e=aa(e.type.render,!1),e;case 1:return e=aa(e.type,!0),e;default:return""}}function Ia(e){if(e==null)return null;if(typeof e=="function")return e.displayName||e.name||null;if(typeof e=="string")return e;switch(e){case ln:return"Fragment";case on:return"Portal";case Pa:return"Profiler";case Is:return"StrictMode";case Ta:return"Suspense";case Ra:return"SuspenseList"}if(typeof e=="object")switch(e.$$typeof){case sc:return(e.displayName||"Context")+".Consumer";case ac:return(e._context.displayName||"Context")+".Provider";case Ds:var t=e.render;return e=e.displayName,e||(e=t.displayName||t.name||"",e=e!==""?"ForwardRef("+e+")":"ForwardRef"),e;case As:return t=e.displayName||null,t!==null?t:Ia(e.type)||"Memo";case jt:t=e._payload,e=e._init;try{return Ia(e(t))}catch{}}return null}function Qd(e){var t=e.type;switch(e.tag){case 24:return"Cache";case 9:return(t.displayName||"Context")+".Consumer";case 10:return(t._context.displayName||"Context")+".Provider";case 18:return"DehydratedFragment";case 11:return e=t.render,e=e.displayName||e.name||"",t.displayName||(e!==""?"ForwardRef("+e+")":"ForwardRef");case 7:return"Fragment";case 5:return t;case 4:return"Portal";case 3:return"Root";case 6:return"Text";case 16:return Ia(t);case 8:return t===Is?"StrictMode":"Mode";case 22:return"Offscreen";case 12:return"Profiler";case 21:return"Scope";case 13:return"Suspense";case 19:return"SuspenseList";case 25:return"TracingMarker";case 1:case 0:case 17:case 2:case 14:case 15:if(typeof t=="function")return t.displayName||t.name||null;if(typeof t=="string")return t}return null}function Lt(e){switch(typeof e){case"boolean":case"number":case"string":case"undefined":return e;case"object":return e;default:return""}}function lc(e){var t=e.type;return(e=e.nodeName)&&e.toLowerCase()==="input"&&(t==="checkbox"||t==="radio")}function Kd(e){var t=lc(e)?"checked":"value",n=Object.getOwnPropertyDescriptor(e.constructor.prototype,t),r=""+e[t];if(!e.hasOwnProperty(t)&&typeof n<"u"&&typeof n.get=="function"&&typeof n.set=="function"){var i=n.get,s=n.set;return Object.defineProperty(e,t,{configurable:!0,get:function(){return i.call(this)},set:function(o){r=""+o,s.call(this,o)}}),Object.defineProperty(e,t,{enumerable:n.enumerable}),{getValue:function(){return r},setValue:function(o){r=""+o},stopTracking:function(){e._valueTracker=null,delete e[t]}}}}function Ir(e){e._valueTracker||(e._valueTracker=Kd(e))}function cc(e){if(!e)return!1;var t=e._valueTracker;if(!t)return!0;var n=t.getValue(),r="";return e&&(r=lc(e)?e.checked?"true":"false":e.value),e=r,e!==n?(t.setValue(e),!0):!1}function oi(e){if(e=e||(typeof document<"u"?document:void 0),typeof e>"u")return null;try{return e.activeElement||e.body}catch{return e.body}}function Da(e,t){var n=t.checked;return re({},t,{defaultChecked:void 0,defaultValue:void 0,value:void 0,checked:n??e._wrapperState.initialChecked})}function Po(e,t){var n=t.defaultValue==null?"":t.defaultValue,r=t.checked!=null?t.checked:t.defaultChecked;n=Lt(t.value!=null?t.value:n),e._wrapperState={initialChecked:r,initialValue:n,controlled:t.type==="checkbox"||t.type==="radio"?t.checked!=null:t.value!=null}}function uc(e,t){t=t.checked,t!=null&&Rs(e,"checked",t,!1)}function Aa(e,t){uc(e,t);var n=Lt(t.value),r=t.type;if(n!=null)r==="number"?(n===0&&e.value===""||e.value!=n)&&(e.value=""+n):e.value!==""+n&&(e.value=""+n);else if(r==="submit"||r==="reset"){e.removeAttribute("value");return}t.hasOwnProperty("value")?La(e,t.type,n):t.hasOwnProperty("defaultValue")&&La(e,t.type,Lt(t.defaultValue)),t.checked==null&&t.defaultChecked!=null&&(e.defaultChecked=!!t.defaultChecked)}function To(e,t,n){if(t.hasOwnProperty("value")||t.hasOwnProperty("defaultValue")){var r=t.type;if(!(r!=="submit"&&r!=="reset"||t.value!==void 0&&t.value!==null))return;t=""+e._wrapperState.initialValue,n||t===e.value||(e.value=t),e.defaultValue=t}n=e.name,n!==""&&(e.name=""),e.defaultChecked=!!e._wrapperState.initialChecked,n!==""&&(e.name=n)}function La(e,t,n){(t!=="number"||oi(e.ownerDocument)!==e)&&(n==null?e.defaultValue=""+e._wrapperState.initialValue:e.defaultValue!==""+n&&(e.defaultValue=""+n))}var Xn=Array.isArray;function yn(e,t,n,r){if(e=e.options,t){t={};for(var i=0;i<n.length;i++)t["$"+n[i]]=!0;for(n=0;n<e.length;n++)i=t.hasOwnProperty("$"+e[n].value),e[n].selected!==i&&(e[n].selected=i),i&&r&&(e[n].defaultSelected=!0)}else{for(n=""+Lt(n),t=null,i=0;i<e.length;i++){if(e[i].value===n){e[i].selected=!0,r&&(e[i].defaultSelected=!0);return}t!==null||e[i].disabled||(t=e[i])}t!==null&&(t.selected=!0)}}function $a(e,t){if(t.dangerouslySetInnerHTML!=null)throw Error(_(91));return re({},t,{value:void 0,defaultValue:void 0,children:""+e._wrapperState.initialValue})}function Ro(e,t){var n=t.value;if(n==null){if(n=t.children,t=t.defaultValue,n!=null){if(t!=null)throw Error(_(92));if(Xn(n)){if(1<n.length)throw Error(_(93));n=n[0]}t=n}t==null&&(t=""),n=t}e._wrapperState={initialValue:Lt(n)}}function dc(e,t){var n=Lt(t.value),r=Lt(t.defaultValue);n!=null&&(n=""+n,n!==e.value&&(e.value=n),t.defaultValue==null&&e.defaultValue!==n&&(e.defaultValue=n)),r!=null&&(e.defaultValue=""+r)}function Io(e){var t=e.textContent;t===e._wrapperState.initialValue&&t!==""&&t!==null&&(e.value=t)}function pc(e){switch(e){case"svg":return"http://www.w3.org/2000/svg";case"math":return"http://www.w3.org/1998/Math/MathML";default:return"http://www.w3.org/1999/xhtml"}}function Oa(e,t){return e==null||e==="http://www.w3.org/1999/xhtml"?pc(t):e==="http://www.w3.org/2000/svg"&&t==="foreignObject"?"http://www.w3.org/1999/xhtml":e}var Dr,fc=function(e){return typeof MSApp<"u"&&MSApp.execUnsafeLocalFunction?function(t,n,r,i){MSApp.execUnsafeLocalFunction(function(){return e(t,n,r,i)})}:e}(function(e,t){if(e.namespaceURI!=="http://www.w3.org/2000/svg"||"innerHTML"in e)e.innerHTML=t;else{for(Dr=Dr||document.createElement("div"),Dr.innerHTML="<svg>"+t.valueOf().toString()+"</svg>",t=Dr.firstChild;e.firstChild;)e.removeChild(e.firstChild);for(;t.firstChild;)e.appendChild(t.firstChild)}});function cr(e,t){if(t){var n=e.firstChild;if(n&&n===e.lastChild&&n.nodeType===3){n.nodeValue=t;return}}e.textContent=t}var qn={animationIterationCount:!0,aspectRatio:!0,borderImageOutset:!0,borderImageSlice:!0,borderImageWidth:!0,boxFlex:!0,boxFlexGroup:!0,boxOrdinalGroup:!0,columnCount:!0,columns:!0,flex:!0,flexGrow:!0,flexPositive:!0,flexShrink:!0,flexNegative:!0,flexOrder:!0,gridArea:!0,gridRow:!0,gridRowEnd:!0,gridRowSpan:!0,gridRowStart:!0,gridColumn:!0,gridColumnEnd:!0,gridColumnSpan:!0,gridColumnStart:!0,fontWeight:!0,lineClamp:!0,lineHeight:!0,opacity:!0,order:!0,orphans:!0,tabSize:!0,widows:!0,zIndex:!0,zoom:!0,fillOpacity:!0,floodOpacity:!0,stopOpacity:!0,strokeDasharray:!0,strokeDashoffset:!0,strokeMiterlimit:!0,strokeOpacity:!0,strokeWidth:!0},Yd=["Webkit","ms","Moz","O"];Object.keys(qn).forEach(function(e){Yd.forEach(function(t){t=t+e.charAt(0).toUpperCase()+e.substring(1),qn[t]=qn[e]})});function hc(e,t,n){return t==null||typeof t=="boolean"||t===""?"":n||typeof t!="number"||t===0||qn.hasOwnProperty(e)&&qn[e]?(""+t).trim():t+"px"}function mc(e,t){e=e.style;for(var n in t)if(t.hasOwnProperty(n)){var r=n.indexOf("--")===0,i=hc(n,t[n],r);n==="float"&&(n="cssFloat"),r?e.setProperty(n,i):e[n]=i}}var Gd=re({menuitem:!0},{area:!0,base:!0,br:!0,col:!0,embed:!0,hr:!0,img:!0,input:!0,keygen:!0,link:!0,meta:!0,param:!0,source:!0,track:!0,wbr:!0});function Ma(e,t){if(t){if(Gd[e]&&(t.children!=null||t.dangerouslySetInnerHTML!=null))throw Error(_(137,e));if(t.dangerouslySetInnerHTML!=null){if(t.children!=null)throw Error(_(60));if(typeof t.dangerouslySetInnerHTML!="object"||!("__html"in t.dangerouslySetInnerHTML))throw Error(_(61))}if(t.style!=null&&typeof t.style!="object")throw Error(_(62))}}function Ba(e,t){if(e.indexOf("-")===-1)return typeof t.is=="string";switch(e){case"annotation-xml":case"color-profile":case"font-face":case"font-face-src":case"font-face-uri":case"font-face-format":case"font-face-name":case"missing-glyph":return!1;default:return!0}}var Ua=null;function Ls(e){return e=e.target||e.srcElement||window,e.correspondingUseElement&&(e=e.correspondingUseElement),e.nodeType===3?e.parentNode:e}var Wa=null,wn=null,jn=null;function Do(e){if(e=_r(e)){if(typeof Wa!="function")throw Error(_(280));var t=e.stateNode;t&&(t=Oi(t),Wa(e.stateNode,e.type,t))}}function gc(e){wn?jn?jn.push(e):jn=[e]:wn=e}function vc(){if(wn){var e=wn,t=jn;if(jn=wn=null,Do(e),t)for(e=0;e<t.length;e++)Do(t[e])}}function xc(e,t){return e(t)}function yc(){}var sa=!1;function wc(e,t,n){if(sa)return e(t,n);sa=!0;try{return xc(e,t,n)}finally{sa=!1,(wn!==null||jn!==null)&&(yc(),vc())}}function ur(e,t){var n=e.stateNode;if(n===null)return null;var r=Oi(n);if(r===null)return null;n=r[t];e:switch(t){case"onClick":case"onClickCapture":case"onDoubleClick":case"onDoubleClickCapture":case"onMouseDown":case"onMouseDownCapture":case"onMouseMove":case"onMouseMoveCapture":case"onMouseUp":case"onMouseUpCapture":case"onMouseEnter":(r=!r.disabled)||(e=e.type,r=!(e==="button"||e==="input"||e==="select"||e==="textarea")),e=!r;break e;default:e=!1}if(e)return null;if(n&&typeof n!="function")throw Error(_(231,t,typeof n));return n}var Va=!1;if(dt)try{var Un={};Object.defineProperty(Un,"passive",{get:function(){Va=!0}}),window.addEventListener("test",Un,Un),window.removeEventListener("test",Un,Un)}catch{Va=!1}function Xd(e,t,n,r,i,s,o,l,c){var u=Array.prototype.slice.call(arguments,3);try{t.apply(n,u)}catch(v){this.onError(v)}}var er=!1,li=null,ci=!1,Ha=null,Jd={onError:function(e){er=!0,li=e}};function Zd(e,t,n,r,i,s,o,l,c){er=!1,li=null,Xd.apply(Jd,arguments)}function qd(e,t,n,r,i,s,o,l,c){if(Zd.apply(this,arguments),er){if(er){var u=li;er=!1,li=null}else throw Error(_(198));ci||(ci=!0,Ha=u)}}function nn(e){var t=e,n=e;if(e.alternate)for(;t.return;)t=t.return;else{e=t;do t=e,t.flags&4098&&(n=t.return),e=t.return;while(e)}return t.tag===3?n:null}function jc(e){if(e.tag===13){var t=e.memoizedState;if(t===null&&(e=e.alternate,e!==null&&(t=e.memoizedState)),t!==null)return t.dehydrated}return null}function Ao(e){if(nn(e)!==e)throw Error(_(188))}function ep(e){var t=e.alternate;if(!t){if(t=nn(e),t===null)throw Error(_(188));return t!==e?null:e}for(var n=e,r=t;;){var i=n.return;if(i===null)break;var s=i.alternate;if(s===null){if(r=i.return,r!==null){n=r;continue}break}if(i.child===s.child){for(s=i.child;s;){if(s===n)return Ao(i),e;if(s===r)return Ao(i),t;s=s.sibling}throw Error(_(188))}if(n.return!==r.return)n=i,r=s;else{for(var o=!1,l=i.child;l;){if(l===n){o=!0,n=i,r=s;break}if(l===r){o=!0,r=i,n=s;break}l=l.sibling}if(!o){for(l=s.child;l;){if(l===n){o=!0,n=s,r=i;break}if(l===r){o=!0,r=s,n=i;break}l=l.sibling}if(!o)throw Error(_(189))}}if(n.alternate!==r)throw Error(_(190))}if(n.tag!==3)throw Error(_(188));return n.stateNode.current===n?e:t}function kc(e){return e=ep(e),e!==null?bc(e):null}function bc(e){if(e.tag===5||e.tag===6)return e;for(e=e.child;e!==null;){var t=bc(e);if(t!==null)return t;e=e.sibling}return null}var Sc=Ae.unstable_scheduleCallback,Lo=Ae.unstable_cancelCallback,tp=Ae.unstable_shouldYield,np=Ae.unstable_requestPaint,se=Ae.unstable_now,rp=Ae.unstable_getCurrentPriorityLevel,$s=Ae.unstable_ImmediatePriority,Nc=Ae.unstable_UserBlockingPriority,ui=Ae.unstable_NormalPriority,ip=Ae.unstable_LowPriority,zc=Ae.unstable_IdlePriority,Di=null,it=null;function ap(e){if(it&&typeof it.onCommitFiberRoot=="function")try{it.onCommitFiberRoot(Di,e,void 0,(e.current.flags&128)===128)}catch{}}var Ze=Math.clz32?Math.clz32:lp,sp=Math.log,op=Math.LN2;function lp(e){return e>>>=0,e===0?32:31-(sp(e)/op|0)|0}var Ar=64,Lr=4194304;function Jn(e){switch(e&-e){case 1:return 1;case 2:return 2;case 4:return 4;case 8:return 8;case 16:return 16;case 32:return 32;case 64:case 128:case 256:case 512:case 1024:case 2048:case 4096:case 8192:case 16384:case 32768:case 65536:case 131072:case 262144:case 524288:case 1048576:case 2097152:return e&4194240;case 4194304:case 8388608:case 16777216:case 33554432:case 67108864:return e&130023424;case 134217728:return 134217728;case 268435456:return 268435456;case 536870912:return 536870912;case 1073741824:return 1073741824;default:return e}}function di(e,t){var n=e.pendingLanes;if(n===0)return 0;var r=0,i=e.suspendedLanes,s=e.pingedLanes,o=n&268435455;if(o!==0){var l=o&~i;l!==0?r=Jn(l):(s&=o,s!==0&&(r=Jn(s)))}else o=n&~i,o!==0?r=Jn(o):s!==0&&(r=Jn(s));if(r===0)return 0;if(t!==0&&t!==r&&!(t&i)&&(i=r&-r,s=t&-t,i>=s||i===16&&(s&4194240)!==0))return t;if(r&4&&(r|=n&16),t=e.entangledLanes,t!==0)for(e=e.entanglements,t&=r;0<t;)n=31-Ze(t),i=1<<n,r|=e[n],t&=~i;return r}function cp(e,t){switch(e){case 1:case 2:case 4:return t+250;case 8:case 16:case 32:case 64:case 128:case 256:case 512:case 1024:case 2048:case 4096:case 8192:case 16384:case 32768:case 65536:case 131072:case 262144:case 524288:case 1048576:case 2097152:return t+5e3;case 4194304:case 8388608:case 16777216:case 33554432:case 67108864:return-1;case 134217728:case 268435456:case 536870912:case 1073741824:return-1;default:return-1}}function up(e,t){for(var n=e.suspendedLanes,r=e.pingedLanes,i=e.expirationTimes,s=e.pendingLanes;0<s;){var o=31-Ze(s),l=1<<o,c=i[o];c===-1?(!(l&n)||l&r)&&(i[o]=cp(l,t)):c<=t&&(e.expiredLanes|=l),s&=~l}}function Qa(e){return e=e.pendingLanes&-1073741825,e!==0?e:e&1073741824?1073741824:0}function Cc(){var e=Ar;return Ar<<=1,!(Ar&4194240)&&(Ar=64),e}function oa(e){for(var t=[],n=0;31>n;n++)t.push(e);return t}function Fr(e,t,n){e.pendingLanes|=t,t!==536870912&&(e.suspendedLanes=0,e.pingedLanes=0),e=e.eventTimes,t=31-Ze(t),e[t]=n}function dp(e,t){var n=e.pendingLanes&~t;e.pendingLanes=t,e.suspendedLanes=0,e.pingedLanes=0,e.expiredLanes&=t,e.mutableReadLanes&=t,e.entangledLanes&=t,t=e.entanglements;var r=e.eventTimes;for(e=e.expirationTimes;0<n;){var i=31-Ze(n),s=1<<i;t[i]=0,r[i]=-1,e[i]=-1,n&=~s}}function Os(e,t){var n=e.entangledLanes|=t;for(e=e.entanglements;n;){var r=31-Ze(n),i=1<<r;i&t|e[r]&t&&(e[r]|=t),n&=~i}}var Q=0;function Fc(e){return e&=-e,1<e?4<e?e&268435455?16:536870912:4:1}var Ec,Ms,_c,Pc,Tc,Ka=!1,$r=[],Ft=null,Et=null,_t=null,dr=new Map,pr=new Map,bt=[],pp="mousedown mouseup touchcancel touchend touchstart auxclick dblclick pointercancel pointerdown pointerup dragend dragstart drop compositionend compositionstart keydown keypress keyup input textInput copy cut paste click change contextmenu reset submit".split(" ");function $o(e,t){switch(e){case"focusin":case"focusout":Ft=null;break;case"dragenter":case"dragleave":Et=null;break;case"mouseover":case"mouseout":_t=null;break;case"pointerover":case"pointerout":dr.delete(t.pointerId);break;case"gotpointercapture":case"lostpointercapture":pr.delete(t.pointerId)}}function Wn(e,t,n,r,i,s){return e===null||e.nativeEvent!==s?(e={blockedOn:t,domEventName:n,eventSystemFlags:r,nativeEvent:s,targetContainers:[i]},t!==null&&(t=_r(t),t!==null&&Ms(t)),e):(e.eventSystemFlags|=r,t=e.targetContainers,i!==null&&t.indexOf(i)===-1&&t.push(i),e)}function fp(e,t,n,r,i){switch(t){case"focusin":return Ft=Wn(Ft,e,t,n,r,i),!0;case"dragenter":return Et=Wn(Et,e,t,n,r,i),!0;case"mouseover":return _t=Wn(_t,e,t,n,r,i),!0;case"pointerover":var s=i.pointerId;return dr.set(s,Wn(dr.get(s)||null,e,t,n,r,i)),!0;case"gotpointercapture":return s=i.pointerId,pr.set(s,Wn(pr.get(s)||null,e,t,n,r,i)),!0}return!1}function Rc(e){var t=Ht(e.target);if(t!==null){var n=nn(t);if(n!==null){if(t=n.tag,t===13){if(t=jc(n),t!==null){e.blockedOn=t,Tc(e.priority,function(){_c(n)});return}}else if(t===3&&n.stateNode.current.memoizedState.isDehydrated){e.blockedOn=n.tag===3?n.stateNode.containerInfo:null;return}}}e.blockedOn=null}function Jr(e){if(e.blockedOn!==null)return!1;for(var t=e.targetContainers;0<t.length;){var n=Ya(e.domEventName,e.eventSystemFlags,t[0],e.nativeEvent);if(n===null){n=e.nativeEvent;var r=new n.constructor(n.type,n);Ua=r,n.target.dispatchEvent(r),Ua=null}else return t=_r(n),t!==null&&Ms(t),e.blockedOn=n,!1;t.shift()}return!0}function Oo(e,t,n){Jr(e)&&n.delete(t)}function hp(){Ka=!1,Ft!==null&&Jr(Ft)&&(Ft=null),Et!==null&&Jr(Et)&&(Et=null),_t!==null&&Jr(_t)&&(_t=null),dr.forEach(Oo),pr.forEach(Oo)}function Vn(e,t){e.blockedOn===t&&(e.blockedOn=null,Ka||(Ka=!0,Ae.unstable_scheduleCallback(Ae.unstable_NormalPriority,hp)))}function fr(e){function t(i){return Vn(i,e)}if(0<$r.length){Vn($r[0],e);for(var n=1;n<$r.length;n++){var r=$r[n];r.blockedOn===e&&(r.blockedOn=null)}}for(Ft!==null&&Vn(Ft,e),Et!==null&&Vn(Et,e),_t!==null&&Vn(_t,e),dr.forEach(t),pr.forEach(t),n=0;n<bt.length;n++)r=bt[n],r.blockedOn===e&&(r.blockedOn=null);for(;0<bt.length&&(n=bt[0],n.blockedOn===null);)Rc(n),n.blockedOn===null&&bt.shift()}var kn=mt.ReactCurrentBatchConfig,pi=!0;function mp(e,t,n,r){var i=Q,s=kn.transition;kn.transition=null;try{Q=1,Bs(e,t,n,r)}finally{Q=i,kn.transition=s}}function gp(e,t,n,r){var i=Q,s=kn.transition;kn.transition=null;try{Q=4,Bs(e,t,n,r)}finally{Q=i,kn.transition=s}}function Bs(e,t,n,r){if(pi){var i=Ya(e,t,n,r);if(i===null)va(e,t,r,fi,n),$o(e,r);else if(fp(i,e,t,n,r))r.stopPropagation();else if($o(e,r),t&4&&-1<pp.indexOf(e)){for(;i!==null;){var s=_r(i);if(s!==null&&Ec(s),s=Ya(e,t,n,r),s===null&&va(e,t,r,fi,n),s===i)break;i=s}i!==null&&r.stopPropagation()}else va(e,t,r,null,n)}}var fi=null;function Ya(e,t,n,r){if(fi=null,e=Ls(r),e=Ht(e),e!==null)if(t=nn(e),t===null)e=null;else if(n=t.tag,n===13){if(e=jc(t),e!==null)return e;e=null}else if(n===3){if(t.stateNode.current.memoizedState.isDehydrated)return t.tag===3?t.stateNode.containerInfo:null;e=null}else t!==e&&(e=null);return fi=e,null}function Ic(e){switch(e){case"cancel":case"click":case"close":case"contextmenu":case"copy":case"cut":case"auxclick":case"dblclick":case"dragend":case"dragstart":case"drop":case"focusin":case"focusout":case"input":case"invalid":case"keydown":case"keypress":case"keyup":case"mousedown":case"mouseup":case"paste":case"pause":case"play":case"pointercancel":case"pointerdown":case"pointerup":case"ratechange":case"reset":case"resize":case"seeked":case"submit":case"touchcancel":case"touchend":case"touchstart":case"volumechange":case"change":case"selectionchange":case"textInput":case"compositionstart":case"compositionend":case"compositionupdate":case"beforeblur":case"afterblur":case"beforeinput":case"blur":case"fullscreenchange":case"focus":case"hashchange":case"popstate":case"select":case"selectstart":return 1;case"drag":case"dragenter":case"dragexit":case"dragleave":case"dragover":case"mousemove":case"mouseout":case"mouseover":case"pointermove":case"pointerout":case"pointerover":case"scroll":case"toggle":case"touchmove":case"wheel":case"mouseenter":case"mouseleave":case"pointerenter":case"pointerleave":return 4;case"message":switch(rp()){case $s:return 1;case Nc:return 4;case ui:case ip:return 16;case zc:return 536870912;default:return 16}default:return 16}}var Nt=null,Us=null,Zr=null;function Dc(){if(Zr)return Zr;var e,t=Us,n=t.length,r,i="value"in Nt?Nt.value:Nt.textContent,s=i.length;for(e=0;e<n&&t[e]===i[e];e++);var o=n-e;for(r=1;r<=o&&t[n-r]===i[s-r];r++);return Zr=i.slice(e,1<r?1-r:void 0)}function qr(e){var t=e.keyCode;return"charCode"in e?(e=e.charCode,e===0&&t===13&&(e=13)):e=t,e===10&&(e=13),32<=e||e===13?e:0}function Or(){return!0}function Mo(){return!1}function $e(e){function t(n,r,i,s,o){this._reactName=n,this._targetInst=i,this.type=r,this.nativeEvent=s,this.target=o,this.currentTarget=null;for(var l in e)e.hasOwnProperty(l)&&(n=e[l],this[l]=n?n(s):s[l]);return this.isDefaultPrevented=(s.defaultPrevented!=null?s.defaultPrevented:s.returnValue===!1)?Or:Mo,this.isPropagationStopped=Mo,this}return re(t.prototype,{preventDefault:function(){this.defaultPrevented=!0;var n=this.nativeEvent;n&&(n.preventDefault?n.preventDefault():typeof n.returnValue!="unknown"&&(n.returnValue=!1),this.isDefaultPrevented=Or)},stopPropagation:function(){var n=this.nativeEvent;n&&(n.stopPropagation?n.stopPropagation():typeof n.cancelBubble!="unknown"&&(n.cancelBubble=!0),this.isPropagationStopped=Or)},persist:function(){},isPersistent:Or}),t}var Dn={eventPhase:0,bubbles:0,cancelable:0,timeStamp:function(e){return e.timeStamp||Date.now()},defaultPrevented:0,isTrusted:0},Ws=$e(Dn),Er=re({},Dn,{view:0,detail:0}),vp=$e(Er),la,ca,Hn,Ai=re({},Er,{screenX:0,screenY:0,clientX:0,clientY:0,pageX:0,pageY:0,ctrlKey:0,shiftKey:0,altKey:0,metaKey:0,getModifierState:Vs,button:0,buttons:0,relatedTarget:function(e){return e.relatedTarget===void 0?e.fromElement===e.srcElement?e.toElement:e.fromElement:e.relatedTarget},movementX:function(e){return"movementX"in e?e.movementX:(e!==Hn&&(Hn&&e.type==="mousemove"?(la=e.screenX-Hn.screenX,ca=e.screenY-Hn.screenY):ca=la=0,Hn=e),la)},movementY:function(e){return"movementY"in e?e.movementY:ca}}),Bo=$e(Ai),xp=re({},Ai,{dataTransfer:0}),yp=$e(xp),wp=re({},Er,{relatedTarget:0}),ua=$e(wp),jp=re({},Dn,{animationName:0,elapsedTime:0,pseudoElement:0}),kp=$e(jp),bp=re({},Dn,{clipboardData:function(e){return"clipboardData"in e?e.clipboardData:window.clipboardData}}),Sp=$e(bp),Np=re({},Dn,{data:0}),Uo=$e(Np),zp={Esc:"Escape",Spacebar:" ",Left:"ArrowLeft",Up:"ArrowUp",Right:"ArrowRight",Down:"ArrowDown",Del:"Delete",Win:"OS",Menu:"ContextMenu",Apps:"ContextMenu",Scroll:"ScrollLock",MozPrintableKey:"Unidentified"},Cp={8:"Backspace",9:"Tab",12:"Clear",13:"Enter",16:"Shift",17:"Control",18:"Alt",19:"Pause",20:"CapsLock",27:"Escape",32:" ",33:"PageUp",34:"PageDown",35:"End",36:"Home",37:"ArrowLeft",38:"ArrowUp",39:"ArrowRight",40:"ArrowDown",45:"Insert",46:"Delete",112:"F1",113:"F2",114:"F3",115:"F4",116:"F5",117:"F6",118:"F7",119:"F8",120:"F9",121:"F10",122:"F11",123:"F12",144:"NumLock",145:"ScrollLock",224:"Meta"},Fp={Alt:"altKey",Control:"ctrlKey",Meta:"metaKey",Shift:"shiftKey"};function Ep(e){var t=this.nativeEvent;return t.getModifierState?t.getModifierState(e):(e=Fp[e])?!!t[e]:!1}function Vs(){return Ep}var _p=re({},Er,{key:function(e){if(e.key){var t=zp[e.key]||e.key;if(t!=="Unidentified")return t}return e.type==="keypress"?(e=qr(e),e===13?"Enter":String.fromCharCode(e)):e.type==="keydown"||e.type==="keyup"?Cp[e.keyCode]||"Unidentified":""},code:0,location:0,ctrlKey:0,shiftKey:0,altKey:0,metaKey:0,repeat:0,locale:0,getModifierState:Vs,charCode:function(e){return e.type==="keypress"?qr(e):0},keyCode:function(e){return e.type==="keydown"||e.type==="keyup"?e.keyCode:0},which:function(e){return e.type==="keypress"?qr(e):e.type==="keydown"||e.type==="keyup"?e.keyCode:0}}),Pp=$e(_p),Tp=re({},Ai,{pointerId:0,width:0,height:0,pressure:0,tangentialPressure:0,tiltX:0,tiltY:0,twist:0,pointerType:0,isPrimary:0}),Wo=$e(Tp),Rp=re({},Er,{touches:0,targetTouches:0,changedTouches:0,altKey:0,metaKey:0,ctrlKey:0,shiftKey:0,getModifierState:Vs}),Ip=$e(Rp),Dp=re({},Dn,{propertyName:0,elapsedTime:0,pseudoElement:0}),Ap=$e(Dp),Lp=re({},Ai,{deltaX:function(e){return"deltaX"in e?e.deltaX:"wheelDeltaX"in e?-e.wheelDeltaX:0},deltaY:function(e){return"deltaY"in e?e.deltaY:"wheelDeltaY"in e?-e.wheelDeltaY:"wheelDelta"in e?-e.wheelDelta:0},deltaZ:0,deltaMode:0}),$p=$e(Lp),Op=[9,13,27,32],Hs=dt&&"CompositionEvent"in window,tr=null;dt&&"documentMode"in document&&(tr=document.documentMode);var Mp=dt&&"TextEvent"in window&&!tr,Ac=dt&&(!Hs||tr&&8<tr&&11>=tr),Vo=" ",Ho=!1;function Lc(e,t){switch(e){case"keyup":return Op.indexOf(t.keyCode)!==-1;case"keydown":return t.keyCode!==229;case"keypress":case"mousedown":case"focusout":return!0;default:return!1}}function $c(e){return e=e.detail,typeof e=="object"&&"data"in e?e.data:null}var cn=!1;function Bp(e,t){switch(e){case"compositionend":return $c(t);case"keypress":return t.which!==32?null:(Ho=!0,Vo);case"textInput":return e=t.data,e===Vo&&Ho?null:e;default:return null}}function Up(e,t){if(cn)return e==="compositionend"||!Hs&&Lc(e,t)?(e=Dc(),Zr=Us=Nt=null,cn=!1,e):null;switch(e){case"paste":return null;case"keypress":if(!(t.ctrlKey||t.altKey||t.metaKey)||t.ctrlKey&&t.altKey){if(t.char&&1<t.char.length)return t.char;if(t.which)return String.fromCharCode(t.which)}return null;case"compositionend":return Ac&&t.locale!=="ko"?null:t.data;default:return null}}var Wp={color:!0,date:!0,datetime:!0,"datetime-local":!0,email:!0,month:!0,number:!0,password:!0,range:!0,search:!0,tel:!0,text:!0,time:!0,url:!0,week:!0};function Qo(e){var t=e&&e.nodeName&&e.nodeName.toLowerCase();return t==="input"?!!Wp[e.type]:t==="textarea"}function Oc(e,t,n,r){gc(r),t=hi(t,"onChange"),0<t.length&&(n=new Ws("onChange","change",null,n,r),e.push({event:n,listeners:t}))}var nr=null,hr=null;function Vp(e){Xc(e,0)}function Li(e){var t=pn(e);if(cc(t))return e}function Hp(e,t){if(e==="change")return t}var Mc=!1;if(dt){var da;if(dt){var pa="oninput"in document;if(!pa){var Ko=document.createElement("div");Ko.setAttribute("oninput","return;"),pa=typeof Ko.oninput=="function"}da=pa}else da=!1;Mc=da&&(!document.documentMode||9<document.documentMode)}function Yo(){nr&&(nr.detachEvent("onpropertychange",Bc),hr=nr=null)}function Bc(e){if(e.propertyName==="value"&&Li(hr)){var t=[];Oc(t,hr,e,Ls(e)),wc(Vp,t)}}function Qp(e,t,n){e==="focusin"?(Yo(),nr=t,hr=n,nr.attachEvent("onpropertychange",Bc)):e==="focusout"&&Yo()}function Kp(e){if(e==="selectionchange"||e==="keyup"||e==="keydown")return Li(hr)}function Yp(e,t){if(e==="click")return Li(t)}function Gp(e,t){if(e==="input"||e==="change")return Li(t)}function Xp(e,t){return e===t&&(e!==0||1/e===1/t)||e!==e&&t!==t}var et=typeof Object.is=="function"?Object.is:Xp;function mr(e,t){if(et(e,t))return!0;if(typeof e!="object"||e===null||typeof t!="object"||t===null)return!1;var n=Object.keys(e),r=Object.keys(t);if(n.length!==r.length)return!1;for(r=0;r<n.length;r++){var i=n[r];if(!_a.call(t,i)||!et(e[i],t[i]))return!1}return!0}function Go(e){for(;e&&e.firstChild;)e=e.firstChild;return e}function Xo(e,t){var n=Go(e);e=0;for(var r;n;){if(n.nodeType===3){if(r=e+n.textContent.length,e<=t&&r>=t)return{node:n,offset:t-e};e=r}e:{for(;n;){if(n.nextSibling){n=n.nextSibling;break e}n=n.parentNode}n=void 0}n=Go(n)}}function Uc(e,t){return e&&t?e===t?!0:e&&e.nodeType===3?!1:t&&t.nodeType===3?Uc(e,t.parentNode):"contains"in e?e.contains(t):e.compareDocumentPosition?!!(e.compareDocumentPosition(t)&16):!1:!1}function Wc(){for(var e=window,t=oi();t instanceof e.HTMLIFrameElement;){try{var n=typeof t.contentWindow.location.href=="string"}catch{n=!1}if(n)e=t.contentWindow;else break;t=oi(e.document)}return t}function Qs(e){var t=e&&e.nodeName&&e.nodeName.toLowerCase();return t&&(t==="input"&&(e.type==="text"||e.type==="search"||e.type==="tel"||e.type==="url"||e.type==="password")||t==="textarea"||e.contentEditable==="true")}function Jp(e){var t=Wc(),n=e.focusedElem,r=e.selectionRange;if(t!==n&&n&&n.ownerDocument&&Uc(n.ownerDocument.documentElement,n)){if(r!==null&&Qs(n)){if(t=r.start,e=r.end,e===void 0&&(e=t),"selectionStart"in n)n.selectionStart=t,n.selectionEnd=Math.min(e,n.value.length);else if(e=(t=n.ownerDocument||document)&&t.defaultView||window,e.getSelection){e=e.getSelection();var i=n.textContent.length,s=Math.min(r.start,i);r=r.end===void 0?s:Math.min(r.end,i),!e.extend&&s>r&&(i=r,r=s,s=i),i=Xo(n,s);var o=Xo(n,r);i&&o&&(e.rangeCount!==1||e.anchorNode!==i.node||e.anchorOffset!==i.offset||e.focusNode!==o.node||e.focusOffset!==o.offset)&&(t=t.createRange(),t.setStart(i.node,i.offset),e.removeAllRanges(),s>r?(e.addRange(t),e.extend(o.node,o.offset)):(t.setEnd(o.node,o.offset),e.addRange(t)))}}for(t=[],e=n;e=e.parentNode;)e.nodeType===1&&t.push({element:e,left:e.scrollLeft,top:e.scrollTop});for(typeof n.focus=="function"&&n.focus(),n=0;n<t.length;n++)e=t[n],e.element.scrollLeft=e.left,e.element.scrollTop=e.top}}var Zp=dt&&"documentMode"in document&&11>=document.documentMode,un=null,Ga=null,rr=null,Xa=!1;function Jo(e,t,n){var r=n.window===n?n.document:n.nodeType===9?n:n.ownerDocument;Xa||un==null||un!==oi(r)||(r=un,"selectionStart"in r&&Qs(r)?r={start:r.selectionStart,end:r.selectionEnd}:(r=(r.ownerDocument&&r.ownerDocument.defaultView||window).getSelection(),r={anchorNode:r.anchorNode,anchorOffset:r.anchorOffset,focusNode:r.focusNode,focusOffset:r.focusOffset}),rr&&mr(rr,r)||(rr=r,r=hi(Ga,"onSelect"),0<r.length&&(t=new Ws("onSelect","select",null,t,n),e.push({event:t,listeners:r}),t.target=un)))}function Mr(e,t){var n={};return n[e.toLowerCase()]=t.toLowerCase(),n["Webkit"+e]="webkit"+t,n["Moz"+e]="moz"+t,n}var dn={animationend:Mr("Animation","AnimationEnd"),animationiteration:Mr("Animation","AnimationIteration"),animationstart:Mr("Animation","AnimationStart"),transitionend:Mr("Transition","TransitionEnd")},fa={},Vc={};dt&&(Vc=document.createElement("div").style,"AnimationEvent"in window||(delete dn.animationend.animation,delete dn.animationiteration.animation,delete dn.animationstart.animation),"TransitionEvent"in window||delete dn.transitionend.transition);function $i(e){if(fa[e])return fa[e];if(!dn[e])return e;var t=dn[e],n;for(n in t)if(t.hasOwnProperty(n)&&n in Vc)return fa[e]=t[n];return e}var Hc=$i("animationend"),Qc=$i("animationiteration"),Kc=$i("animationstart"),Yc=$i("transitionend"),Gc=new Map,Zo="abort auxClick cancel canPlay canPlayThrough click close contextMenu copy cut drag dragEnd dragEnter dragExit dragLeave dragOver dragStart drop durationChange emptied encrypted ended error gotPointerCapture input invalid keyDown keyPress keyUp load loadedData loadedMetadata loadStart lostPointerCapture mouseDown mouseMove mouseOut mouseOver mouseUp paste pause play playing pointerCancel pointerDown pointerMove pointerOut pointerOver pointerUp progress rateChange reset resize seeked seeking stalled submit suspend timeUpdate touchCancel touchEnd touchStart volumeChange scroll toggle touchMove waiting wheel".split(" ");function Ot(e,t){Gc.set(e,t),tn(t,[e])}for(var ha=0;ha<Zo.length;ha++){var ma=Zo[ha],qp=ma.toLowerCase(),ef=ma[0].toUpperCase()+ma.slice(1);Ot(qp,"on"+ef)}Ot(Hc,"onAnimationEnd");Ot(Qc,"onAnimationIteration");Ot(Kc,"onAnimationStart");Ot("dblclick","onDoubleClick");Ot("focusin","onFocus");Ot("focusout","onBlur");Ot(Yc,"onTransitionEnd");zn("onMouseEnter",["mouseout","mouseover"]);zn("onMouseLeave",["mouseout","mouseover"]);zn("onPointerEnter",["pointerout","pointerover"]);zn("onPointerLeave",["pointerout","pointerover"]);tn("onChange","change click focusin focusout input keydown keyup selectionchange".split(" "));tn("onSelect","focusout contextmenu dragend focusin keydown keyup mousedown mouseup selectionchange".split(" "));tn("onBeforeInput",["compositionend","keypress","textInput","paste"]);tn("onCompositionEnd","compositionend focusout keydown keypress keyup mousedown".split(" "));tn("onCompositionStart","compositionstart focusout keydown keypress keyup mousedown".split(" "));tn("onCompositionUpdate","compositionupdate focusout keydown keypress keyup mousedown".split(" "));var Zn="abort canplay canplaythrough durationchange emptied encrypted ended error loadeddata loadedmetadata loadstart pause play playing progress ratechange resize seeked seeking stalled suspend timeupdate volumechange waiting".split(" "),tf=new Set("cancel close invalid load scroll toggle".split(" ").concat(Zn));function qo(e,t,n){var r=e.type||"unknown-event";e.currentTarget=n,qd(r,t,void 0,e),e.currentTarget=null}function Xc(e,t){t=(t&4)!==0;for(var n=0;n<e.length;n++){var r=e[n],i=r.event;r=r.listeners;e:{var s=void 0;if(t)for(var o=r.length-1;0<=o;o--){var l=r[o],c=l.instance,u=l.currentTarget;if(l=l.listener,c!==s&&i.isPropagationStopped())break e;qo(i,l,u),s=c}else for(o=0;o<r.length;o++){if(l=r[o],c=l.instance,u=l.currentTarget,l=l.listener,c!==s&&i.isPropagationStopped())break e;qo(i,l,u),s=c}}}if(ci)throw e=Ha,ci=!1,Ha=null,e}function J(e,t){var n=t[ts];n===void 0&&(n=t[ts]=new Set);var r=e+"__bubble";n.has(r)||(Jc(t,e,2,!1),n.add(r))}function ga(e,t,n){var r=0;t&&(r|=4),Jc(n,e,r,t)}var Br="_reactListening"+Math.random().toString(36).slice(2);function gr(e){if(!e[Br]){e[Br]=!0,ic.forEach(function(n){n!=="selectionchange"&&(tf.has(n)||ga(n,!1,e),ga(n,!0,e))});var t=e.nodeType===9?e:e.ownerDocument;t===null||t[Br]||(t[Br]=!0,ga("selectionchange",!1,t))}}function Jc(e,t,n,r){switch(Ic(t)){case 1:var i=mp;break;case 4:i=gp;break;default:i=Bs}n=i.bind(null,t,n,e),i=void 0,!Va||t!=="touchstart"&&t!=="touchmove"&&t!=="wheel"||(i=!0),r?i!==void 0?e.addEventListener(t,n,{capture:!0,passive:i}):e.addEventListener(t,n,!0):i!==void 0?e.addEventListener(t,n,{passive:i}):e.addEventListener(t,n,!1)}function va(e,t,n,r,i){var s=r;if(!(t&1)&&!(t&2)&&r!==null)e:for(;;){if(r===null)return;var o=r.tag;if(o===3||o===4){var l=r.stateNode.containerInfo;if(l===i||l.nodeType===8&&l.parentNode===i)break;if(o===4)for(o=r.return;o!==null;){var c=o.tag;if((c===3||c===4)&&(c=o.stateNode.containerInfo,c===i||c.nodeType===8&&c.parentNode===i))return;o=o.return}for(;l!==null;){if(o=Ht(l),o===null)return;if(c=o.tag,c===5||c===6){r=s=o;continue e}l=l.parentNode}}r=r.return}wc(function(){var u=s,v=Ls(n),f=[];e:{var h=Gc.get(e);if(h!==void 0){var w=Ws,k=e;switch(e){case"keypress":if(qr(n)===0)break e;case"keydown":case"keyup":w=Pp;break;case"focusin":k="focus",w=ua;break;case"focusout":k="blur",w=ua;break;case"beforeblur":case"afterblur":w=ua;break;case"click":if(n.button===2)break e;case"auxclick":case"dblclick":case"mousedown":case"mousemove":case"mouseup":case"mouseout":case"mouseover":case"contextmenu":w=Bo;break;case"drag":case"dragend":case"dragenter":case"dragexit":case"dragleave":case"dragover":case"dragstart":case"drop":w=yp;break;case"touchcancel":case"touchend":case"touchmove":case"touchstart":w=Ip;break;case Hc:case Qc:case Kc:w=kp;break;case Yc:w=Ap;break;case"scroll":w=vp;break;case"wheel":w=$p;break;case"copy":case"cut":case"paste":w=Sp;break;case"gotpointercapture":case"lostpointercapture":case"pointercancel":case"pointerdown":case"pointermove":case"pointerout":case"pointerover":case"pointerup":w=Wo}var j=(t&4)!==0,E=!j&&e==="scroll",m=j?h!==null?h+"Capture":null:h;j=[];for(var p=u,d;p!==null;){d=p;var x=d.stateNode;if(d.tag===5&&x!==null&&(d=x,m!==null&&(x=ur(p,m),x!=null&&j.push(vr(p,x,d)))),E)break;p=p.return}0<j.length&&(h=new w(h,k,null,n,v),f.push({event:h,listeners:j}))}}if(!(t&7)){e:{if(h=e==="mouseover"||e==="pointerover",w=e==="mouseout"||e==="pointerout",h&&n!==Ua&&(k=n.relatedTarget||n.fromElement)&&(Ht(k)||k[pt]))break e;if((w||h)&&(h=v.window===v?v:(h=v.ownerDocument)?h.defaultView||h.parentWindow:window,w?(k=n.relatedTarget||n.toElement,w=u,k=k?Ht(k):null,k!==null&&(E=nn(k),k!==E||k.tag!==5&&k.tag!==6)&&(k=null)):(w=null,k=u),w!==k)){if(j=Bo,x="onMouseLeave",m="onMouseEnter",p="mouse",(e==="pointerout"||e==="pointerover")&&(j=Wo,x="onPointerLeave",m="onPointerEnter",p="pointer"),E=w==null?h:pn(w),d=k==null?h:pn(k),h=new j(x,p+"leave",w,n,v),h.target=E,h.relatedTarget=d,x=null,Ht(v)===u&&(j=new j(m,p+"enter",k,n,v),j.target=d,j.relatedTarget=E,x=j),E=x,w&&k)t:{for(j=w,m=k,p=0,d=j;d;d=an(d))p++;for(d=0,x=m;x;x=an(x))d++;for(;0<p-d;)j=an(j),p--;for(;0<d-p;)m=an(m),d--;for(;p--;){if(j===m||m!==null&&j===m.alternate)break t;j=an(j),m=an(m)}j=null}else j=null;w!==null&&el(f,h,w,j,!1),k!==null&&E!==null&&el(f,E,k,j,!0)}}e:{if(h=u?pn(u):window,w=h.nodeName&&h.nodeName.toLowerCase(),w==="select"||w==="input"&&h.type==="file")var S=Hp;else if(Qo(h))if(Mc)S=Gp;else{S=Kp;var y=Qp}else(w=h.nodeName)&&w.toLowerCase()==="input"&&(h.type==="checkbox"||h.type==="radio")&&(S=Yp);if(S&&(S=S(e,u))){Oc(f,S,n,v);break e}y&&y(e,h,u),e==="focusout"&&(y=h._wrapperState)&&y.controlled&&h.type==="number"&&La(h,"number",h.value)}switch(y=u?pn(u):window,e){case"focusin":(Qo(y)||y.contentEditable==="true")&&(un=y,Ga=u,rr=null);break;case"focusout":rr=Ga=un=null;break;case"mousedown":Xa=!0;break;case"contextmenu":case"mouseup":case"dragend":Xa=!1,Jo(f,n,v);break;case"selectionchange":if(Zp)break;case"keydown":case"keyup":Jo(f,n,v)}var z;if(Hs)e:{switch(e){case"compositionstart":var N="onCompositionStart";break e;case"compositionend":N="onCompositionEnd";break e;case"compositionupdate":N="onCompositionUpdate";break e}N=void 0}else cn?Lc(e,n)&&(N="onCompositionEnd"):e==="keydown"&&n.keyCode===229&&(N="onCompositionStart");N&&(Ac&&n.locale!=="ko"&&(cn||N!=="onCompositionStart"?N==="onCompositionEnd"&&cn&&(z=Dc()):(Nt=v,Us="value"in Nt?Nt.value:Nt.textContent,cn=!0)),y=hi(u,N),0<y.length&&(N=new Uo(N,e,null,n,v),f.push({event:N,listeners:y}),z?N.data=z:(z=$c(n),z!==null&&(N.data=z)))),(z=Mp?Bp(e,n):Up(e,n))&&(u=hi(u,"onBeforeInput"),0<u.length&&(v=new Uo("onBeforeInput","beforeinput",null,n,v),f.push({event:v,listeners:u}),v.data=z))}Xc(f,t)})}function vr(e,t,n){return{instance:e,listener:t,currentTarget:n}}function hi(e,t){for(var n=t+"Capture",r=[];e!==null;){var i=e,s=i.stateNode;i.tag===5&&s!==null&&(i=s,s=ur(e,n),s!=null&&r.unshift(vr(e,s,i)),s=ur(e,t),s!=null&&r.push(vr(e,s,i))),e=e.return}return r}function an(e){if(e===null)return null;do e=e.return;while(e&&e.tag!==5);return e||null}function el(e,t,n,r,i){for(var s=t._reactName,o=[];n!==null&&n!==r;){var l=n,c=l.alternate,u=l.stateNode;if(c!==null&&c===r)break;l.tag===5&&u!==null&&(l=u,i?(c=ur(n,s),c!=null&&o.unshift(vr(n,c,l))):i||(c=ur(n,s),c!=null&&o.push(vr(n,c,l)))),n=n.return}o.length!==0&&e.push({event:t,listeners:o})}var nf=/\r\n?/g,rf=/\u0000|\uFFFD/g;function tl(e){return(typeof e=="string"?e:""+e).replace(nf,`
`).replace(rf,"")}function Ur(e,t,n){if(t=tl(t),tl(e)!==t&&n)throw Error(_(425))}function mi(){}var Ja=null,Za=null;function qa(e,t){return e==="textarea"||e==="noscript"||typeof t.children=="string"||typeof t.children=="number"||typeof t.dangerouslySetInnerHTML=="object"&&t.dangerouslySetInnerHTML!==null&&t.dangerouslySetInnerHTML.__html!=null}var es=typeof setTimeout=="function"?setTimeout:void 0,af=typeof clearTimeout=="function"?clearTimeout:void 0,nl=typeof Promise=="function"?Promise:void 0,sf=typeof queueMicrotask=="function"?queueMicrotask:typeof nl<"u"?function(e){return nl.resolve(null).then(e).catch(of)}:es;function of(e){setTimeout(function(){throw e})}function xa(e,t){var n=t,r=0;do{var i=n.nextSibling;if(e.removeChild(n),i&&i.nodeType===8)if(n=i.data,n==="/$"){if(r===0){e.removeChild(i),fr(t);return}r--}else n!=="$"&&n!=="$?"&&n!=="$!"||r++;n=i}while(n);fr(t)}function Pt(e){for(;e!=null;e=e.nextSibling){var t=e.nodeType;if(t===1||t===3)break;if(t===8){if(t=e.data,t==="$"||t==="$!"||t==="$?")break;if(t==="/$")return null}}return e}function rl(e){e=e.previousSibling;for(var t=0;e;){if(e.nodeType===8){var n=e.data;if(n==="$"||n==="$!"||n==="$?"){if(t===0)return e;t--}else n==="/$"&&t++}e=e.previousSibling}return null}var An=Math.random().toString(36).slice(2),rt="__reactFiber$"+An,xr="__reactProps$"+An,pt="__reactContainer$"+An,ts="__reactEvents$"+An,lf="__reactListeners$"+An,cf="__reactHandles$"+An;function Ht(e){var t=e[rt];if(t)return t;for(var n=e.parentNode;n;){if(t=n[pt]||n[rt]){if(n=t.alternate,t.child!==null||n!==null&&n.child!==null)for(e=rl(e);e!==null;){if(n=e[rt])return n;e=rl(e)}return t}e=n,n=e.parentNode}return null}function _r(e){return e=e[rt]||e[pt],!e||e.tag!==5&&e.tag!==6&&e.tag!==13&&e.tag!==3?null:e}function pn(e){if(e.tag===5||e.tag===6)return e.stateNode;throw Error(_(33))}function Oi(e){return e[xr]||null}var ns=[],fn=-1;function Mt(e){return{current:e}}function Z(e){0>fn||(e.current=ns[fn],ns[fn]=null,fn--)}function Y(e,t){fn++,ns[fn]=e.current,e.current=t}var $t={},ye=Mt($t),Ee=Mt(!1),Xt=$t;function Cn(e,t){var n=e.type.contextTypes;if(!n)return $t;var r=e.stateNode;if(r&&r.__reactInternalMemoizedUnmaskedChildContext===t)return r.__reactInternalMemoizedMaskedChildContext;var i={},s;for(s in n)i[s]=t[s];return r&&(e=e.stateNode,e.__reactInternalMemoizedUnmaskedChildContext=t,e.__reactInternalMemoizedMaskedChildContext=i),i}function _e(e){return e=e.childContextTypes,e!=null}function gi(){Z(Ee),Z(ye)}function il(e,t,n){if(ye.current!==$t)throw Error(_(168));Y(ye,t),Y(Ee,n)}function Zc(e,t,n){var r=e.stateNode;if(t=t.childContextTypes,typeof r.getChildContext!="function")return n;r=r.getChildContext();for(var i in r)if(!(i in t))throw Error(_(108,Qd(e)||"Unknown",i));return re({},n,r)}function vi(e){return e=(e=e.stateNode)&&e.__reactInternalMemoizedMergedChildContext||$t,Xt=ye.current,Y(ye,e),Y(Ee,Ee.current),!0}function al(e,t,n){var r=e.stateNode;if(!r)throw Error(_(169));n?(e=Zc(e,t,Xt),r.__reactInternalMemoizedMergedChildContext=e,Z(Ee),Z(ye),Y(ye,e)):Z(Ee),Y(Ee,n)}var ot=null,Mi=!1,ya=!1;function qc(e){ot===null?ot=[e]:ot.push(e)}function uf(e){Mi=!0,qc(e)}function Bt(){if(!ya&&ot!==null){ya=!0;var e=0,t=Q;try{var n=ot;for(Q=1;e<n.length;e++){var r=n[e];do r=r(!0);while(r!==null)}ot=null,Mi=!1}catch(i){throw ot!==null&&(ot=ot.slice(e+1)),Sc($s,Bt),i}finally{Q=t,ya=!1}}return null}var hn=[],mn=0,xi=null,yi=0,Oe=[],Me=0,Jt=null,lt=1,ct="";function Wt(e,t){hn[mn++]=yi,hn[mn++]=xi,xi=e,yi=t}function eu(e,t,n){Oe[Me++]=lt,Oe[Me++]=ct,Oe[Me++]=Jt,Jt=e;var r=lt;e=ct;var i=32-Ze(r)-1;r&=~(1<<i),n+=1;var s=32-Ze(t)+i;if(30<s){var o=i-i%5;s=(r&(1<<o)-1).toString(32),r>>=o,i-=o,lt=1<<32-Ze(t)+i|n<<i|r,ct=s+e}else lt=1<<s|n<<i|r,ct=e}function Ks(e){e.return!==null&&(Wt(e,1),eu(e,1,0))}function Ys(e){for(;e===xi;)xi=hn[--mn],hn[mn]=null,yi=hn[--mn],hn[mn]=null;for(;e===Jt;)Jt=Oe[--Me],Oe[Me]=null,ct=Oe[--Me],Oe[Me]=null,lt=Oe[--Me],Oe[Me]=null}var De=null,Ie=null,q=!1,Je=null;function tu(e,t){var n=Be(5,null,null,0);n.elementType="DELETED",n.stateNode=t,n.return=e,t=e.deletions,t===null?(e.deletions=[n],e.flags|=16):t.push(n)}function sl(e,t){switch(e.tag){case 5:var n=e.type;return t=t.nodeType!==1||n.toLowerCase()!==t.nodeName.toLowerCase()?null:t,t!==null?(e.stateNode=t,De=e,Ie=Pt(t.firstChild),!0):!1;case 6:return t=e.pendingProps===""||t.nodeType!==3?null:t,t!==null?(e.stateNode=t,De=e,Ie=null,!0):!1;case 13:return t=t.nodeType!==8?null:t,t!==null?(n=Jt!==null?{id:lt,overflow:ct}:null,e.memoizedState={dehydrated:t,treeContext:n,retryLane:1073741824},n=Be(18,null,null,0),n.stateNode=t,n.return=e,e.child=n,De=e,Ie=null,!0):!1;default:return!1}}function rs(e){return(e.mode&1)!==0&&(e.flags&128)===0}function is(e){if(q){var t=Ie;if(t){var n=t;if(!sl(e,t)){if(rs(e))throw Error(_(418));t=Pt(n.nextSibling);var r=De;t&&sl(e,t)?tu(r,n):(e.flags=e.flags&-4097|2,q=!1,De=e)}}else{if(rs(e))throw Error(_(418));e.flags=e.flags&-4097|2,q=!1,De=e}}}function ol(e){for(e=e.return;e!==null&&e.tag!==5&&e.tag!==3&&e.tag!==13;)e=e.return;De=e}function Wr(e){if(e!==De)return!1;if(!q)return ol(e),q=!0,!1;var t;if((t=e.tag!==3)&&!(t=e.tag!==5)&&(t=e.type,t=t!=="head"&&t!=="body"&&!qa(e.type,e.memoizedProps)),t&&(t=Ie)){if(rs(e))throw nu(),Error(_(418));for(;t;)tu(e,t),t=Pt(t.nextSibling)}if(ol(e),e.tag===13){if(e=e.memoizedState,e=e!==null?e.dehydrated:null,!e)throw Error(_(317));e:{for(e=e.nextSibling,t=0;e;){if(e.nodeType===8){var n=e.data;if(n==="/$"){if(t===0){Ie=Pt(e.nextSibling);break e}t--}else n!=="$"&&n!=="$!"&&n!=="$?"||t++}e=e.nextSibling}Ie=null}}else Ie=De?Pt(e.stateNode.nextSibling):null;return!0}function nu(){for(var e=Ie;e;)e=Pt(e.nextSibling)}function Fn(){Ie=De=null,q=!1}function Gs(e){Je===null?Je=[e]:Je.push(e)}var df=mt.ReactCurrentBatchConfig;function Qn(e,t,n){if(e=n.ref,e!==null&&typeof e!="function"&&typeof e!="object"){if(n._owner){if(n=n._owner,n){if(n.tag!==1)throw Error(_(309));var r=n.stateNode}if(!r)throw Error(_(147,e));var i=r,s=""+e;return t!==null&&t.ref!==null&&typeof t.ref=="function"&&t.ref._stringRef===s?t.ref:(t=function(o){var l=i.refs;o===null?delete l[s]:l[s]=o},t._stringRef=s,t)}if(typeof e!="string")throw Error(_(284));if(!n._owner)throw Error(_(290,e))}return e}function Vr(e,t){throw e=Object.prototype.toString.call(t),Error(_(31,e==="[object Object]"?"object with keys {"+Object.keys(t).join(", ")+"}":e))}function ll(e){var t=e._init;return t(e._payload)}function ru(e){function t(m,p){if(e){var d=m.deletions;d===null?(m.deletions=[p],m.flags|=16):d.push(p)}}function n(m,p){if(!e)return null;for(;p!==null;)t(m,p),p=p.sibling;return null}function r(m,p){for(m=new Map;p!==null;)p.key!==null?m.set(p.key,p):m.set(p.index,p),p=p.sibling;return m}function i(m,p){return m=Dt(m,p),m.index=0,m.sibling=null,m}function s(m,p,d){return m.index=d,e?(d=m.alternate,d!==null?(d=d.index,d<p?(m.flags|=2,p):d):(m.flags|=2,p)):(m.flags|=1048576,p)}function o(m){return e&&m.alternate===null&&(m.flags|=2),m}function l(m,p,d,x){return p===null||p.tag!==6?(p=za(d,m.mode,x),p.return=m,p):(p=i(p,d),p.return=m,p)}function c(m,p,d,x){var S=d.type;return S===ln?v(m,p,d.props.children,x,d.key):p!==null&&(p.elementType===S||typeof S=="object"&&S!==null&&S.$$typeof===jt&&ll(S)===p.type)?(x=i(p,d.props),x.ref=Qn(m,p,d),x.return=m,x):(x=si(d.type,d.key,d.props,null,m.mode,x),x.ref=Qn(m,p,d),x.return=m,x)}function u(m,p,d,x){return p===null||p.tag!==4||p.stateNode.containerInfo!==d.containerInfo||p.stateNode.implementation!==d.implementation?(p=Ca(d,m.mode,x),p.return=m,p):(p=i(p,d.children||[]),p.return=m,p)}function v(m,p,d,x,S){return p===null||p.tag!==7?(p=Gt(d,m.mode,x,S),p.return=m,p):(p=i(p,d),p.return=m,p)}function f(m,p,d){if(typeof p=="string"&&p!==""||typeof p=="number")return p=za(""+p,m.mode,d),p.return=m,p;if(typeof p=="object"&&p!==null){switch(p.$$typeof){case Rr:return d=si(p.type,p.key,p.props,null,m.mode,d),d.ref=Qn(m,null,p),d.return=m,d;case on:return p=Ca(p,m.mode,d),p.return=m,p;case jt:var x=p._init;return f(m,x(p._payload),d)}if(Xn(p)||Bn(p))return p=Gt(p,m.mode,d,null),p.return=m,p;Vr(m,p)}return null}function h(m,p,d,x){var S=p!==null?p.key:null;if(typeof d=="string"&&d!==""||typeof d=="number")return S!==null?null:l(m,p,""+d,x);if(typeof d=="object"&&d!==null){switch(d.$$typeof){case Rr:return d.key===S?c(m,p,d,x):null;case on:return d.key===S?u(m,p,d,x):null;case jt:return S=d._init,h(m,p,S(d._payload),x)}if(Xn(d)||Bn(d))return S!==null?null:v(m,p,d,x,null);Vr(m,d)}return null}function w(m,p,d,x,S){if(typeof x=="string"&&x!==""||typeof x=="number")return m=m.get(d)||null,l(p,m,""+x,S);if(typeof x=="object"&&x!==null){switch(x.$$typeof){case Rr:return m=m.get(x.key===null?d:x.key)||null,c(p,m,x,S);case on:return m=m.get(x.key===null?d:x.key)||null,u(p,m,x,S);case jt:var y=x._init;return w(m,p,d,y(x._payload),S)}if(Xn(x)||Bn(x))return m=m.get(d)||null,v(p,m,x,S,null);Vr(p,x)}return null}function k(m,p,d,x){for(var S=null,y=null,z=p,N=p=0,F=null;z!==null&&N<d.length;N++){z.index>N?(F=z,z=null):F=z.sibling;var A=h(m,z,d[N],x);if(A===null){z===null&&(z=F);break}e&&z&&A.alternate===null&&t(m,z),p=s(A,p,N),y===null?S=A:y.sibling=A,y=A,z=F}if(N===d.length)return n(m,z),q&&Wt(m,N),S;if(z===null){for(;N<d.length;N++)z=f(m,d[N],x),z!==null&&(p=s(z,p,N),y===null?S=z:y.sibling=z,y=z);return q&&Wt(m,N),S}for(z=r(m,z);N<d.length;N++)F=w(z,m,N,d[N],x),F!==null&&(e&&F.alternate!==null&&z.delete(F.key===null?N:F.key),p=s(F,p,N),y===null?S=F:y.sibling=F,y=F);return e&&z.forEach(function(B){return t(m,B)}),q&&Wt(m,N),S}function j(m,p,d,x){var S=Bn(d);if(typeof S!="function")throw Error(_(150));if(d=S.call(d),d==null)throw Error(_(151));for(var y=S=null,z=p,N=p=0,F=null,A=d.next();z!==null&&!A.done;N++,A=d.next()){z.index>N?(F=z,z=null):F=z.sibling;var B=h(m,z,A.value,x);if(B===null){z===null&&(z=F);break}e&&z&&B.alternate===null&&t(m,z),p=s(B,p,N),y===null?S=B:y.sibling=B,y=B,z=F}if(A.done)return n(m,z),q&&Wt(m,N),S;if(z===null){for(;!A.done;N++,A=d.next())A=f(m,A.value,x),A!==null&&(p=s(A,p,N),y===null?S=A:y.sibling=A,y=A);return q&&Wt(m,N),S}for(z=r(m,z);!A.done;N++,A=d.next())A=w(z,m,N,A.value,x),A!==null&&(e&&A.alternate!==null&&z.delete(A.key===null?N:A.key),p=s(A,p,N),y===null?S=A:y.sibling=A,y=A);return e&&z.forEach(function(G){return t(m,G)}),q&&Wt(m,N),S}function E(m,p,d,x){if(typeof d=="object"&&d!==null&&d.type===ln&&d.key===null&&(d=d.props.children),typeof d=="object"&&d!==null){switch(d.$$typeof){case Rr:e:{for(var S=d.key,y=p;y!==null;){if(y.key===S){if(S=d.type,S===ln){if(y.tag===7){n(m,y.sibling),p=i(y,d.props.children),p.return=m,m=p;break e}}else if(y.elementType===S||typeof S=="object"&&S!==null&&S.$$typeof===jt&&ll(S)===y.type){n(m,y.sibling),p=i(y,d.props),p.ref=Qn(m,y,d),p.return=m,m=p;break e}n(m,y);break}else t(m,y);y=y.sibling}d.type===ln?(p=Gt(d.props.children,m.mode,x,d.key),p.return=m,m=p):(x=si(d.type,d.key,d.props,null,m.mode,x),x.ref=Qn(m,p,d),x.return=m,m=x)}return o(m);case on:e:{for(y=d.key;p!==null;){if(p.key===y)if(p.tag===4&&p.stateNode.containerInfo===d.containerInfo&&p.stateNode.implementation===d.implementation){n(m,p.sibling),p=i(p,d.children||[]),p.return=m,m=p;break e}else{n(m,p);break}else t(m,p);p=p.sibling}p=Ca(d,m.mode,x),p.return=m,m=p}return o(m);case jt:return y=d._init,E(m,p,y(d._payload),x)}if(Xn(d))return k(m,p,d,x);if(Bn(d))return j(m,p,d,x);Vr(m,d)}return typeof d=="string"&&d!==""||typeof d=="number"?(d=""+d,p!==null&&p.tag===6?(n(m,p.sibling),p=i(p,d),p.return=m,m=p):(n(m,p),p=za(d,m.mode,x),p.return=m,m=p),o(m)):n(m,p)}return E}var En=ru(!0),iu=ru(!1),wi=Mt(null),ji=null,gn=null,Xs=null;function Js(){Xs=gn=ji=null}function Zs(e){var t=wi.current;Z(wi),e._currentValue=t}function as(e,t,n){for(;e!==null;){var r=e.alternate;if((e.childLanes&t)!==t?(e.childLanes|=t,r!==null&&(r.childLanes|=t)):r!==null&&(r.childLanes&t)!==t&&(r.childLanes|=t),e===n)break;e=e.return}}function bn(e,t){ji=e,Xs=gn=null,e=e.dependencies,e!==null&&e.firstContext!==null&&(e.lanes&t&&(Fe=!0),e.firstContext=null)}function We(e){var t=e._currentValue;if(Xs!==e)if(e={context:e,memoizedValue:t,next:null},gn===null){if(ji===null)throw Error(_(308));gn=e,ji.dependencies={lanes:0,firstContext:e}}else gn=gn.next=e;return t}var Qt=null;function qs(e){Qt===null?Qt=[e]:Qt.push(e)}function au(e,t,n,r){var i=t.interleaved;return i===null?(n.next=n,qs(t)):(n.next=i.next,i.next=n),t.interleaved=n,ft(e,r)}function ft(e,t){e.lanes|=t;var n=e.alternate;for(n!==null&&(n.lanes|=t),n=e,e=e.return;e!==null;)e.childLanes|=t,n=e.alternate,n!==null&&(n.childLanes|=t),n=e,e=e.return;return n.tag===3?n.stateNode:null}var kt=!1;function eo(e){e.updateQueue={baseState:e.memoizedState,firstBaseUpdate:null,lastBaseUpdate:null,shared:{pending:null,interleaved:null,lanes:0},effects:null}}function su(e,t){e=e.updateQueue,t.updateQueue===e&&(t.updateQueue={baseState:e.baseState,firstBaseUpdate:e.firstBaseUpdate,lastBaseUpdate:e.lastBaseUpdate,shared:e.shared,effects:e.effects})}function ut(e,t){return{eventTime:e,lane:t,tag:0,payload:null,callback:null,next:null}}function Tt(e,t,n){var r=e.updateQueue;if(r===null)return null;if(r=r.shared,W&2){var i=r.pending;return i===null?t.next=t:(t.next=i.next,i.next=t),r.pending=t,ft(e,n)}return i=r.interleaved,i===null?(t.next=t,qs(r)):(t.next=i.next,i.next=t),r.interleaved=t,ft(e,n)}function ei(e,t,n){if(t=t.updateQueue,t!==null&&(t=t.shared,(n&4194240)!==0)){var r=t.lanes;r&=e.pendingLanes,n|=r,t.lanes=n,Os(e,n)}}function cl(e,t){var n=e.updateQueue,r=e.alternate;if(r!==null&&(r=r.updateQueue,n===r)){var i=null,s=null;if(n=n.firstBaseUpdate,n!==null){do{var o={eventTime:n.eventTime,lane:n.lane,tag:n.tag,payload:n.payload,callback:n.callback,next:null};s===null?i=s=o:s=s.next=o,n=n.next}while(n!==null);s===null?i=s=t:s=s.next=t}else i=s=t;n={baseState:r.baseState,firstBaseUpdate:i,lastBaseUpdate:s,shared:r.shared,effects:r.effects},e.updateQueue=n;return}e=n.lastBaseUpdate,e===null?n.firstBaseUpdate=t:e.next=t,n.lastBaseUpdate=t}function ki(e,t,n,r){var i=e.updateQueue;kt=!1;var s=i.firstBaseUpdate,o=i.lastBaseUpdate,l=i.shared.pending;if(l!==null){i.shared.pending=null;var c=l,u=c.next;c.next=null,o===null?s=u:o.next=u,o=c;var v=e.alternate;v!==null&&(v=v.updateQueue,l=v.lastBaseUpdate,l!==o&&(l===null?v.firstBaseUpdate=u:l.next=u,v.lastBaseUpdate=c))}if(s!==null){var f=i.baseState;o=0,v=u=c=null,l=s;do{var h=l.lane,w=l.eventTime;if((r&h)===h){v!==null&&(v=v.next={eventTime:w,lane:0,tag:l.tag,payload:l.payload,callback:l.callback,next:null});e:{var k=e,j=l;switch(h=t,w=n,j.tag){case 1:if(k=j.payload,typeof k=="function"){f=k.call(w,f,h);break e}f=k;break e;case 3:k.flags=k.flags&-65537|128;case 0:if(k=j.payload,h=typeof k=="function"?k.call(w,f,h):k,h==null)break e;f=re({},f,h);break e;case 2:kt=!0}}l.callback!==null&&l.lane!==0&&(e.flags|=64,h=i.effects,h===null?i.effects=[l]:h.push(l))}else w={eventTime:w,lane:h,tag:l.tag,payload:l.payload,callback:l.callback,next:null},v===null?(u=v=w,c=f):v=v.next=w,o|=h;if(l=l.next,l===null){if(l=i.shared.pending,l===null)break;h=l,l=h.next,h.next=null,i.lastBaseUpdate=h,i.shared.pending=null}}while(!0);if(v===null&&(c=f),i.baseState=c,i.firstBaseUpdate=u,i.lastBaseUpdate=v,t=i.shared.interleaved,t!==null){i=t;do o|=i.lane,i=i.next;while(i!==t)}else s===null&&(i.shared.lanes=0);qt|=o,e.lanes=o,e.memoizedState=f}}function ul(e,t,n){if(e=t.effects,t.effects=null,e!==null)for(t=0;t<e.length;t++){var r=e[t],i=r.callback;if(i!==null){if(r.callback=null,r=n,typeof i!="function")throw Error(_(191,i));i.call(r)}}}var Pr={},at=Mt(Pr),yr=Mt(Pr),wr=Mt(Pr);function Kt(e){if(e===Pr)throw Error(_(174));return e}function to(e,t){switch(Y(wr,t),Y(yr,e),Y(at,Pr),e=t.nodeType,e){case 9:case 11:t=(t=t.documentElement)?t.namespaceURI:Oa(null,"");break;default:e=e===8?t.parentNode:t,t=e.namespaceURI||null,e=e.tagName,t=Oa(t,e)}Z(at),Y(at,t)}function _n(){Z(at),Z(yr),Z(wr)}function ou(e){Kt(wr.current);var t=Kt(at.current),n=Oa(t,e.type);t!==n&&(Y(yr,e),Y(at,n))}function no(e){yr.current===e&&(Z(at),Z(yr))}var ee=Mt(0);function bi(e){for(var t=e;t!==null;){if(t.tag===13){var n=t.memoizedState;if(n!==null&&(n=n.dehydrated,n===null||n.data==="$?"||n.data==="$!"))return t}else if(t.tag===19&&t.memoizedProps.revealOrder!==void 0){if(t.flags&128)return t}else if(t.child!==null){t.child.return=t,t=t.child;continue}if(t===e)break;for(;t.sibling===null;){if(t.return===null||t.return===e)return null;t=t.return}t.sibling.return=t.return,t=t.sibling}return null}var wa=[];function ro(){for(var e=0;e<wa.length;e++)wa[e]._workInProgressVersionPrimary=null;wa.length=0}var ti=mt.ReactCurrentDispatcher,ja=mt.ReactCurrentBatchConfig,Zt=0,te=null,le=null,ue=null,Si=!1,ir=!1,jr=0,pf=0;function ge(){throw Error(_(321))}function io(e,t){if(t===null)return!1;for(var n=0;n<t.length&&n<e.length;n++)if(!et(e[n],t[n]))return!1;return!0}function ao(e,t,n,r,i,s){if(Zt=s,te=t,t.memoizedState=null,t.updateQueue=null,t.lanes=0,ti.current=e===null||e.memoizedState===null?gf:vf,e=n(r,i),ir){s=0;do{if(ir=!1,jr=0,25<=s)throw Error(_(301));s+=1,ue=le=null,t.updateQueue=null,ti.current=xf,e=n(r,i)}while(ir)}if(ti.current=Ni,t=le!==null&&le.next!==null,Zt=0,ue=le=te=null,Si=!1,t)throw Error(_(300));return e}function so(){var e=jr!==0;return jr=0,e}function nt(){var e={memoizedState:null,baseState:null,baseQueue:null,queue:null,next:null};return ue===null?te.memoizedState=ue=e:ue=ue.next=e,ue}function Ve(){if(le===null){var e=te.alternate;e=e!==null?e.memoizedState:null}else e=le.next;var t=ue===null?te.memoizedState:ue.next;if(t!==null)ue=t,le=e;else{if(e===null)throw Error(_(310));le=e,e={memoizedState:le.memoizedState,baseState:le.baseState,baseQueue:le.baseQueue,queue:le.queue,next:null},ue===null?te.memoizedState=ue=e:ue=ue.next=e}return ue}function kr(e,t){return typeof t=="function"?t(e):t}function ka(e){var t=Ve(),n=t.queue;if(n===null)throw Error(_(311));n.lastRenderedReducer=e;var r=le,i=r.baseQueue,s=n.pending;if(s!==null){if(i!==null){var o=i.next;i.next=s.next,s.next=o}r.baseQueue=i=s,n.pending=null}if(i!==null){s=i.next,r=r.baseState;var l=o=null,c=null,u=s;do{var v=u.lane;if((Zt&v)===v)c!==null&&(c=c.next={lane:0,action:u.action,hasEagerState:u.hasEagerState,eagerState:u.eagerState,next:null}),r=u.hasEagerState?u.eagerState:e(r,u.action);else{var f={lane:v,action:u.action,hasEagerState:u.hasEagerState,eagerState:u.eagerState,next:null};c===null?(l=c=f,o=r):c=c.next=f,te.lanes|=v,qt|=v}u=u.next}while(u!==null&&u!==s);c===null?o=r:c.next=l,et(r,t.memoizedState)||(Fe=!0),t.memoizedState=r,t.baseState=o,t.baseQueue=c,n.lastRenderedState=r}if(e=n.interleaved,e!==null){i=e;do s=i.lane,te.lanes|=s,qt|=s,i=i.next;while(i!==e)}else i===null&&(n.lanes=0);return[t.memoizedState,n.dispatch]}function ba(e){var t=Ve(),n=t.queue;if(n===null)throw Error(_(311));n.lastRenderedReducer=e;var r=n.dispatch,i=n.pending,s=t.memoizedState;if(i!==null){n.pending=null;var o=i=i.next;do s=e(s,o.action),o=o.next;while(o!==i);et(s,t.memoizedState)||(Fe=!0),t.memoizedState=s,t.baseQueue===null&&(t.baseState=s),n.lastRenderedState=s}return[s,r]}function lu(){}function cu(e,t){var n=te,r=Ve(),i=t(),s=!et(r.memoizedState,i);if(s&&(r.memoizedState=i,Fe=!0),r=r.queue,oo(pu.bind(null,n,r,e),[e]),r.getSnapshot!==t||s||ue!==null&&ue.memoizedState.tag&1){if(n.flags|=2048,br(9,du.bind(null,n,r,i,t),void 0,null),de===null)throw Error(_(349));Zt&30||uu(n,t,i)}return i}function uu(e,t,n){e.flags|=16384,e={getSnapshot:t,value:n},t=te.updateQueue,t===null?(t={lastEffect:null,stores:null},te.updateQueue=t,t.stores=[e]):(n=t.stores,n===null?t.stores=[e]:n.push(e))}function du(e,t,n,r){t.value=n,t.getSnapshot=r,fu(t)&&hu(e)}function pu(e,t,n){return n(function(){fu(t)&&hu(e)})}function fu(e){var t=e.getSnapshot;e=e.value;try{var n=t();return!et(e,n)}catch{return!0}}function hu(e){var t=ft(e,1);t!==null&&qe(t,e,1,-1)}function dl(e){var t=nt();return typeof e=="function"&&(e=e()),t.memoizedState=t.baseState=e,e={pending:null,interleaved:null,lanes:0,dispatch:null,lastRenderedReducer:kr,lastRenderedState:e},t.queue=e,e=e.dispatch=mf.bind(null,te,e),[t.memoizedState,e]}function br(e,t,n,r){return e={tag:e,create:t,destroy:n,deps:r,next:null},t=te.updateQueue,t===null?(t={lastEffect:null,stores:null},te.updateQueue=t,t.lastEffect=e.next=e):(n=t.lastEffect,n===null?t.lastEffect=e.next=e:(r=n.next,n.next=e,e.next=r,t.lastEffect=e)),e}function mu(){return Ve().memoizedState}function ni(e,t,n,r){var i=nt();te.flags|=e,i.memoizedState=br(1|t,n,void 0,r===void 0?null:r)}function Bi(e,t,n,r){var i=Ve();r=r===void 0?null:r;var s=void 0;if(le!==null){var o=le.memoizedState;if(s=o.destroy,r!==null&&io(r,o.deps)){i.memoizedState=br(t,n,s,r);return}}te.flags|=e,i.memoizedState=br(1|t,n,s,r)}function pl(e,t){return ni(8390656,8,e,t)}function oo(e,t){return Bi(2048,8,e,t)}function gu(e,t){return Bi(4,2,e,t)}function vu(e,t){return Bi(4,4,e,t)}function xu(e,t){if(typeof t=="function")return e=e(),t(e),function(){t(null)};if(t!=null)return e=e(),t.current=e,function(){t.current=null}}function yu(e,t,n){return n=n!=null?n.concat([e]):null,Bi(4,4,xu.bind(null,t,e),n)}function lo(){}function wu(e,t){var n=Ve();t=t===void 0?null:t;var r=n.memoizedState;return r!==null&&t!==null&&io(t,r[1])?r[0]:(n.memoizedState=[e,t],e)}function ju(e,t){var n=Ve();t=t===void 0?null:t;var r=n.memoizedState;return r!==null&&t!==null&&io(t,r[1])?r[0]:(e=e(),n.memoizedState=[e,t],e)}function ku(e,t,n){return Zt&21?(et(n,t)||(n=Cc(),te.lanes|=n,qt|=n,e.baseState=!0),t):(e.baseState&&(e.baseState=!1,Fe=!0),e.memoizedState=n)}function ff(e,t){var n=Q;Q=n!==0&&4>n?n:4,e(!0);var r=ja.transition;ja.transition={};try{e(!1),t()}finally{Q=n,ja.transition=r}}function bu(){return Ve().memoizedState}function hf(e,t,n){var r=It(e);if(n={lane:r,action:n,hasEagerState:!1,eagerState:null,next:null},Su(e))Nu(t,n);else if(n=au(e,t,n,r),n!==null){var i=be();qe(n,e,r,i),zu(n,t,r)}}function mf(e,t,n){var r=It(e),i={lane:r,action:n,hasEagerState:!1,eagerState:null,next:null};if(Su(e))Nu(t,i);else{var s=e.alternate;if(e.lanes===0&&(s===null||s.lanes===0)&&(s=t.lastRenderedReducer,s!==null))try{var o=t.lastRenderedState,l=s(o,n);if(i.hasEagerState=!0,i.eagerState=l,et(l,o)){var c=t.interleaved;c===null?(i.next=i,qs(t)):(i.next=c.next,c.next=i),t.interleaved=i;return}}catch{}finally{}n=au(e,t,i,r),n!==null&&(i=be(),qe(n,e,r,i),zu(n,t,r))}}function Su(e){var t=e.alternate;return e===te||t!==null&&t===te}function Nu(e,t){ir=Si=!0;var n=e.pending;n===null?t.next=t:(t.next=n.next,n.next=t),e.pending=t}function zu(e,t,n){if(n&4194240){var r=t.lanes;r&=e.pendingLanes,n|=r,t.lanes=n,Os(e,n)}}var Ni={readContext:We,useCallback:ge,useContext:ge,useEffect:ge,useImperativeHandle:ge,useInsertionEffect:ge,useLayoutEffect:ge,useMemo:ge,useReducer:ge,useRef:ge,useState:ge,useDebugValue:ge,useDeferredValue:ge,useTransition:ge,useMutableSource:ge,useSyncExternalStore:ge,useId:ge,unstable_isNewReconciler:!1},gf={readContext:We,useCallback:function(e,t){return nt().memoizedState=[e,t===void 0?null:t],e},useContext:We,useEffect:pl,useImperativeHandle:function(e,t,n){return n=n!=null?n.concat([e]):null,ni(4194308,4,xu.bind(null,t,e),n)},useLayoutEffect:function(e,t){return ni(4194308,4,e,t)},useInsertionEffect:function(e,t){return ni(4,2,e,t)},useMemo:function(e,t){var n=nt();return t=t===void 0?null:t,e=e(),n.memoizedState=[e,t],e},useReducer:function(e,t,n){var r=nt();return t=n!==void 0?n(t):t,r.memoizedState=r.baseState=t,e={pending:null,interleaved:null,lanes:0,dispatch:null,lastRenderedReducer:e,lastRenderedState:t},r.queue=e,e=e.dispatch=hf.bind(null,te,e),[r.memoizedState,e]},useRef:function(e){var t=nt();return e={current:e},t.memoizedState=e},useState:dl,useDebugValue:lo,useDeferredValue:function(e){return nt().memoizedState=e},useTransition:function(){var e=dl(!1),t=e[0];return e=ff.bind(null,e[1]),nt().memoizedState=e,[t,e]},useMutableSource:function(){},useSyncExternalStore:function(e,t,n){var r=te,i=nt();if(q){if(n===void 0)throw Error(_(407));n=n()}else{if(n=t(),de===null)throw Error(_(349));Zt&30||uu(r,t,n)}i.memoizedState=n;var s={value:n,getSnapshot:t};return i.queue=s,pl(pu.bind(null,r,s,e),[e]),r.flags|=2048,br(9,du.bind(null,r,s,n,t),void 0,null),n},useId:function(){var e=nt(),t=de.identifierPrefix;if(q){var n=ct,r=lt;n=(r&~(1<<32-Ze(r)-1)).toString(32)+n,t=":"+t+"R"+n,n=jr++,0<n&&(t+="H"+n.toString(32)),t+=":"}else n=pf++,t=":"+t+"r"+n.toString(32)+":";return e.memoizedState=t},unstable_isNewReconciler:!1},vf={readContext:We,useCallback:wu,useContext:We,useEffect:oo,useImperativeHandle:yu,useInsertionEffect:gu,useLayoutEffect:vu,useMemo:ju,useReducer:ka,useRef:mu,useState:function(){return ka(kr)},useDebugValue:lo,useDeferredValue:function(e){var t=Ve();return ku(t,le.memoizedState,e)},useTransition:function(){var e=ka(kr)[0],t=Ve().memoizedState;return[e,t]},useMutableSource:lu,useSyncExternalStore:cu,useId:bu,unstable_isNewReconciler:!1},xf={readContext:We,useCallback:wu,useContext:We,useEffect:oo,useImperativeHandle:yu,useInsertionEffect:gu,useLayoutEffect:vu,useMemo:ju,useReducer:ba,useRef:mu,useState:function(){return ba(kr)},useDebugValue:lo,useDeferredValue:function(e){var t=Ve();return le===null?t.memoizedState=e:ku(t,le.memoizedState,e)},useTransition:function(){var e=ba(kr)[0],t=Ve().memoizedState;return[e,t]},useMutableSource:lu,useSyncExternalStore:cu,useId:bu,unstable_isNewReconciler:!1};function Ge(e,t){if(e&&e.defaultProps){t=re({},t),e=e.defaultProps;for(var n in e)t[n]===void 0&&(t[n]=e[n]);return t}return t}function ss(e,t,n,r){t=e.memoizedState,n=n(r,t),n=n==null?t:re({},t,n),e.memoizedState=n,e.lanes===0&&(e.updateQueue.baseState=n)}var Ui={isMounted:function(e){return(e=e._reactInternals)?nn(e)===e:!1},enqueueSetState:function(e,t,n){e=e._reactInternals;var r=be(),i=It(e),s=ut(r,i);s.payload=t,n!=null&&(s.callback=n),t=Tt(e,s,i),t!==null&&(qe(t,e,i,r),ei(t,e,i))},enqueueReplaceState:function(e,t,n){e=e._reactInternals;var r=be(),i=It(e),s=ut(r,i);s.tag=1,s.payload=t,n!=null&&(s.callback=n),t=Tt(e,s,i),t!==null&&(qe(t,e,i,r),ei(t,e,i))},enqueueForceUpdate:function(e,t){e=e._reactInternals;var n=be(),r=It(e),i=ut(n,r);i.tag=2,t!=null&&(i.callback=t),t=Tt(e,i,r),t!==null&&(qe(t,e,r,n),ei(t,e,r))}};function fl(e,t,n,r,i,s,o){return e=e.stateNode,typeof e.shouldComponentUpdate=="function"?e.shouldComponentUpdate(r,s,o):t.prototype&&t.prototype.isPureReactComponent?!mr(n,r)||!mr(i,s):!0}function Cu(e,t,n){var r=!1,i=$t,s=t.contextType;return typeof s=="object"&&s!==null?s=We(s):(i=_e(t)?Xt:ye.current,r=t.contextTypes,s=(r=r!=null)?Cn(e,i):$t),t=new t(n,s),e.memoizedState=t.state!==null&&t.state!==void 0?t.state:null,t.updater=Ui,e.stateNode=t,t._reactInternals=e,r&&(e=e.stateNode,e.__reactInternalMemoizedUnmaskedChildContext=i,e.__reactInternalMemoizedMaskedChildContext=s),t}function hl(e,t,n,r){e=t.state,typeof t.componentWillReceiveProps=="function"&&t.componentWillReceiveProps(n,r),typeof t.UNSAFE_componentWillReceiveProps=="function"&&t.UNSAFE_componentWillReceiveProps(n,r),t.state!==e&&Ui.enqueueReplaceState(t,t.state,null)}function os(e,t,n,r){var i=e.stateNode;i.props=n,i.state=e.memoizedState,i.refs={},eo(e);var s=t.contextType;typeof s=="object"&&s!==null?i.context=We(s):(s=_e(t)?Xt:ye.current,i.context=Cn(e,s)),i.state=e.memoizedState,s=t.getDerivedStateFromProps,typeof s=="function"&&(ss(e,t,s,n),i.state=e.memoizedState),typeof t.getDerivedStateFromProps=="function"||typeof i.getSnapshotBeforeUpdate=="function"||typeof i.UNSAFE_componentWillMount!="function"&&typeof i.componentWillMount!="function"||(t=i.state,typeof i.componentWillMount=="function"&&i.componentWillMount(),typeof i.UNSAFE_componentWillMount=="function"&&i.UNSAFE_componentWillMount(),t!==i.state&&Ui.enqueueReplaceState(i,i.state,null),ki(e,n,i,r),i.state=e.memoizedState),typeof i.componentDidMount=="function"&&(e.flags|=4194308)}function Pn(e,t){try{var n="",r=t;do n+=Hd(r),r=r.return;while(r);var i=n}catch(s){i=`
Error generating stack: `+s.message+`
`+s.stack}return{value:e,source:t,stack:i,digest:null}}function Sa(e,t,n){return{value:e,source:null,stack:n??null,digest:t??null}}function ls(e,t){try{console.error(t.value)}catch(n){setTimeout(function(){throw n})}}var yf=typeof WeakMap=="function"?WeakMap:Map;function Fu(e,t,n){n=ut(-1,n),n.tag=3,n.payload={element:null};var r=t.value;return n.callback=function(){Ci||(Ci=!0,xs=r),ls(e,t)},n}function Eu(e,t,n){n=ut(-1,n),n.tag=3;var r=e.type.getDerivedStateFromError;if(typeof r=="function"){var i=t.value;n.payload=function(){return r(i)},n.callback=function(){ls(e,t)}}var s=e.stateNode;return s!==null&&typeof s.componentDidCatch=="function"&&(n.callback=function(){ls(e,t),typeof r!="function"&&(Rt===null?Rt=new Set([this]):Rt.add(this));var o=t.stack;this.componentDidCatch(t.value,{componentStack:o!==null?o:""})}),n}function ml(e,t,n){var r=e.pingCache;if(r===null){r=e.pingCache=new yf;var i=new Set;r.set(t,i)}else i=r.get(t),i===void 0&&(i=new Set,r.set(t,i));i.has(n)||(i.add(n),e=Rf.bind(null,e,t,n),t.then(e,e))}function gl(e){do{var t;if((t=e.tag===13)&&(t=e.memoizedState,t=t!==null?t.dehydrated!==null:!0),t)return e;e=e.return}while(e!==null);return null}function vl(e,t,n,r,i){return e.mode&1?(e.flags|=65536,e.lanes=i,e):(e===t?e.flags|=65536:(e.flags|=128,n.flags|=131072,n.flags&=-52805,n.tag===1&&(n.alternate===null?n.tag=17:(t=ut(-1,1),t.tag=2,Tt(n,t,1))),n.lanes|=1),e)}var wf=mt.ReactCurrentOwner,Fe=!1;function ke(e,t,n,r){t.child=e===null?iu(t,null,n,r):En(t,e.child,n,r)}function xl(e,t,n,r,i){n=n.render;var s=t.ref;return bn(t,i),r=ao(e,t,n,r,s,i),n=so(),e!==null&&!Fe?(t.updateQueue=e.updateQueue,t.flags&=-2053,e.lanes&=~i,ht(e,t,i)):(q&&n&&Ks(t),t.flags|=1,ke(e,t,r,i),t.child)}function yl(e,t,n,r,i){if(e===null){var s=n.type;return typeof s=="function"&&!vo(s)&&s.defaultProps===void 0&&n.compare===null&&n.defaultProps===void 0?(t.tag=15,t.type=s,_u(e,t,s,r,i)):(e=si(n.type,null,r,t,t.mode,i),e.ref=t.ref,e.return=t,t.child=e)}if(s=e.child,!(e.lanes&i)){var o=s.memoizedProps;if(n=n.compare,n=n!==null?n:mr,n(o,r)&&e.ref===t.ref)return ht(e,t,i)}return t.flags|=1,e=Dt(s,r),e.ref=t.ref,e.return=t,t.child=e}function _u(e,t,n,r,i){if(e!==null){var s=e.memoizedProps;if(mr(s,r)&&e.ref===t.ref)if(Fe=!1,t.pendingProps=r=s,(e.lanes&i)!==0)e.flags&131072&&(Fe=!0);else return t.lanes=e.lanes,ht(e,t,i)}return cs(e,t,n,r,i)}function Pu(e,t,n){var r=t.pendingProps,i=r.children,s=e!==null?e.memoizedState:null;if(r.mode==="hidden")if(!(t.mode&1))t.memoizedState={baseLanes:0,cachePool:null,transitions:null},Y(xn,Re),Re|=n;else{if(!(n&1073741824))return e=s!==null?s.baseLanes|n:n,t.lanes=t.childLanes=1073741824,t.memoizedState={baseLanes:e,cachePool:null,transitions:null},t.updateQueue=null,Y(xn,Re),Re|=e,null;t.memoizedState={baseLanes:0,cachePool:null,transitions:null},r=s!==null?s.baseLanes:n,Y(xn,Re),Re|=r}else s!==null?(r=s.baseLanes|n,t.memoizedState=null):r=n,Y(xn,Re),Re|=r;return ke(e,t,i,n),t.child}function Tu(e,t){var n=t.ref;(e===null&&n!==null||e!==null&&e.ref!==n)&&(t.flags|=512,t.flags|=2097152)}function cs(e,t,n,r,i){var s=_e(n)?Xt:ye.current;return s=Cn(t,s),bn(t,i),n=ao(e,t,n,r,s,i),r=so(),e!==null&&!Fe?(t.updateQueue=e.updateQueue,t.flags&=-2053,e.lanes&=~i,ht(e,t,i)):(q&&r&&Ks(t),t.flags|=1,ke(e,t,n,i),t.child)}function wl(e,t,n,r,i){if(_e(n)){var s=!0;vi(t)}else s=!1;if(bn(t,i),t.stateNode===null)ri(e,t),Cu(t,n,r),os(t,n,r,i),r=!0;else if(e===null){var o=t.stateNode,l=t.memoizedProps;o.props=l;var c=o.context,u=n.contextType;typeof u=="object"&&u!==null?u=We(u):(u=_e(n)?Xt:ye.current,u=Cn(t,u));var v=n.getDerivedStateFromProps,f=typeof v=="function"||typeof o.getSnapshotBeforeUpdate=="function";f||typeof o.UNSAFE_componentWillReceiveProps!="function"&&typeof o.componentWillReceiveProps!="function"||(l!==r||c!==u)&&hl(t,o,r,u),kt=!1;var h=t.memoizedState;o.state=h,ki(t,r,o,i),c=t.memoizedState,l!==r||h!==c||Ee.current||kt?(typeof v=="function"&&(ss(t,n,v,r),c=t.memoizedState),(l=kt||fl(t,n,l,r,h,c,u))?(f||typeof o.UNSAFE_componentWillMount!="function"&&typeof o.componentWillMount!="function"||(typeof o.componentWillMount=="function"&&o.componentWillMount(),typeof o.UNSAFE_componentWillMount=="function"&&o.UNSAFE_componentWillMount()),typeof o.componentDidMount=="function"&&(t.flags|=4194308)):(typeof o.componentDidMount=="function"&&(t.flags|=4194308),t.memoizedProps=r,t.memoizedState=c),o.props=r,o.state=c,o.context=u,r=l):(typeof o.componentDidMount=="function"&&(t.flags|=4194308),r=!1)}else{o=t.stateNode,su(e,t),l=t.memoizedProps,u=t.type===t.elementType?l:Ge(t.type,l),o.props=u,f=t.pendingProps,h=o.context,c=n.contextType,typeof c=="object"&&c!==null?c=We(c):(c=_e(n)?Xt:ye.current,c=Cn(t,c));var w=n.getDerivedStateFromProps;(v=typeof w=="function"||typeof o.getSnapshotBeforeUpdate=="function")||typeof o.UNSAFE_componentWillReceiveProps!="function"&&typeof o.componentWillReceiveProps!="function"||(l!==f||h!==c)&&hl(t,o,r,c),kt=!1,h=t.memoizedState,o.state=h,ki(t,r,o,i);var k=t.memoizedState;l!==f||h!==k||Ee.current||kt?(typeof w=="function"&&(ss(t,n,w,r),k=t.memoizedState),(u=kt||fl(t,n,u,r,h,k,c)||!1)?(v||typeof o.UNSAFE_componentWillUpdate!="function"&&typeof o.componentWillUpdate!="function"||(typeof o.componentWillUpdate=="function"&&o.componentWillUpdate(r,k,c),typeof o.UNSAFE_componentWillUpdate=="function"&&o.UNSAFE_componentWillUpdate(r,k,c)),typeof o.componentDidUpdate=="function"&&(t.flags|=4),typeof o.getSnapshotBeforeUpdate=="function"&&(t.flags|=1024)):(typeof o.componentDidUpdate!="function"||l===e.memoizedProps&&h===e.memoizedState||(t.flags|=4),typeof o.getSnapshotBeforeUpdate!="function"||l===e.memoizedProps&&h===e.memoizedState||(t.flags|=1024),t.memoizedProps=r,t.memoizedState=k),o.props=r,o.state=k,o.context=c,r=u):(typeof o.componentDidUpdate!="function"||l===e.memoizedProps&&h===e.memoizedState||(t.flags|=4),typeof o.getSnapshotBeforeUpdate!="function"||l===e.memoizedProps&&h===e.memoizedState||(t.flags|=1024),r=!1)}return us(e,t,n,r,s,i)}function us(e,t,n,r,i,s){Tu(e,t);var o=(t.flags&128)!==0;if(!r&&!o)return i&&al(t,n,!1),ht(e,t,s);r=t.stateNode,wf.current=t;var l=o&&typeof n.getDerivedStateFromError!="function"?null:r.render();return t.flags|=1,e!==null&&o?(t.child=En(t,e.child,null,s),t.child=En(t,null,l,s)):ke(e,t,l,s),t.memoizedState=r.state,i&&al(t,n,!0),t.child}function Ru(e){var t=e.stateNode;t.pendingContext?il(e,t.pendingContext,t.pendingContext!==t.context):t.context&&il(e,t.context,!1),to(e,t.containerInfo)}function jl(e,t,n,r,i){return Fn(),Gs(i),t.flags|=256,ke(e,t,n,r),t.child}var ds={dehydrated:null,treeContext:null,retryLane:0};function ps(e){return{baseLanes:e,cachePool:null,transitions:null}}function Iu(e,t,n){var r=t.pendingProps,i=ee.current,s=!1,o=(t.flags&128)!==0,l;if((l=o)||(l=e!==null&&e.memoizedState===null?!1:(i&2)!==0),l?(s=!0,t.flags&=-129):(e===null||e.memoizedState!==null)&&(i|=1),Y(ee,i&1),e===null)return is(t),e=t.memoizedState,e!==null&&(e=e.dehydrated,e!==null)?(t.mode&1?e.data==="$!"?t.lanes=8:t.lanes=1073741824:t.lanes=1,null):(o=r.children,e=r.fallback,s?(r=t.mode,s=t.child,o={mode:"hidden",children:o},!(r&1)&&s!==null?(s.childLanes=0,s.pendingProps=o):s=Hi(o,r,0,null),e=Gt(e,r,n,null),s.return=t,e.return=t,s.sibling=e,t.child=s,t.child.memoizedState=ps(n),t.memoizedState=ds,e):co(t,o));if(i=e.memoizedState,i!==null&&(l=i.dehydrated,l!==null))return jf(e,t,o,r,l,i,n);if(s){s=r.fallback,o=t.mode,i=e.child,l=i.sibling;var c={mode:"hidden",children:r.children};return!(o&1)&&t.child!==i?(r=t.child,r.childLanes=0,r.pendingProps=c,t.deletions=null):(r=Dt(i,c),r.subtreeFlags=i.subtreeFlags&14680064),l!==null?s=Dt(l,s):(s=Gt(s,o,n,null),s.flags|=2),s.return=t,r.return=t,r.sibling=s,t.child=r,r=s,s=t.child,o=e.child.memoizedState,o=o===null?ps(n):{baseLanes:o.baseLanes|n,cachePool:null,transitions:o.transitions},s.memoizedState=o,s.childLanes=e.childLanes&~n,t.memoizedState=ds,r}return s=e.child,e=s.sibling,r=Dt(s,{mode:"visible",children:r.children}),!(t.mode&1)&&(r.lanes=n),r.return=t,r.sibling=null,e!==null&&(n=t.deletions,n===null?(t.deletions=[e],t.flags|=16):n.push(e)),t.child=r,t.memoizedState=null,r}function co(e,t){return t=Hi({mode:"visible",children:t},e.mode,0,null),t.return=e,e.child=t}function Hr(e,t,n,r){return r!==null&&Gs(r),En(t,e.child,null,n),e=co(t,t.pendingProps.children),e.flags|=2,t.memoizedState=null,e}function jf(e,t,n,r,i,s,o){if(n)return t.flags&256?(t.flags&=-257,r=Sa(Error(_(422))),Hr(e,t,o,r)):t.memoizedState!==null?(t.child=e.child,t.flags|=128,null):(s=r.fallback,i=t.mode,r=Hi({mode:"visible",children:r.children},i,0,null),s=Gt(s,i,o,null),s.flags|=2,r.return=t,s.return=t,r.sibling=s,t.child=r,t.mode&1&&En(t,e.child,null,o),t.child.memoizedState=ps(o),t.memoizedState=ds,s);if(!(t.mode&1))return Hr(e,t,o,null);if(i.data==="$!"){if(r=i.nextSibling&&i.nextSibling.dataset,r)var l=r.dgst;return r=l,s=Error(_(419)),r=Sa(s,r,void 0),Hr(e,t,o,r)}if(l=(o&e.childLanes)!==0,Fe||l){if(r=de,r!==null){switch(o&-o){case 4:i=2;break;case 16:i=8;break;case 64:case 128:case 256:case 512:case 1024:case 2048:case 4096:case 8192:case 16384:case 32768:case 65536:case 131072:case 262144:case 524288:case 1048576:case 2097152:case 4194304:case 8388608:case 16777216:case 33554432:case 67108864:i=32;break;case 536870912:i=268435456;break;default:i=0}i=i&(r.suspendedLanes|o)?0:i,i!==0&&i!==s.retryLane&&(s.retryLane=i,ft(e,i),qe(r,e,i,-1))}return go(),r=Sa(Error(_(421))),Hr(e,t,o,r)}return i.data==="$?"?(t.flags|=128,t.child=e.child,t=If.bind(null,e),i._reactRetry=t,null):(e=s.treeContext,Ie=Pt(i.nextSibling),De=t,q=!0,Je=null,e!==null&&(Oe[Me++]=lt,Oe[Me++]=ct,Oe[Me++]=Jt,lt=e.id,ct=e.overflow,Jt=t),t=co(t,r.children),t.flags|=4096,t)}function kl(e,t,n){e.lanes|=t;var r=e.alternate;r!==null&&(r.lanes|=t),as(e.return,t,n)}function Na(e,t,n,r,i){var s=e.memoizedState;s===null?e.memoizedState={isBackwards:t,rendering:null,renderingStartTime:0,last:r,tail:n,tailMode:i}:(s.isBackwards=t,s.rendering=null,s.renderingStartTime=0,s.last=r,s.tail=n,s.tailMode=i)}function Du(e,t,n){var r=t.pendingProps,i=r.revealOrder,s=r.tail;if(ke(e,t,r.children,n),r=ee.current,r&2)r=r&1|2,t.flags|=128;else{if(e!==null&&e.flags&128)e:for(e=t.child;e!==null;){if(e.tag===13)e.memoizedState!==null&&kl(e,n,t);else if(e.tag===19)kl(e,n,t);else if(e.child!==null){e.child.return=e,e=e.child;continue}if(e===t)break e;for(;e.sibling===null;){if(e.return===null||e.return===t)break e;e=e.return}e.sibling.return=e.return,e=e.sibling}r&=1}if(Y(ee,r),!(t.mode&1))t.memoizedState=null;else switch(i){case"forwards":for(n=t.child,i=null;n!==null;)e=n.alternate,e!==null&&bi(e)===null&&(i=n),n=n.sibling;n=i,n===null?(i=t.child,t.child=null):(i=n.sibling,n.sibling=null),Na(t,!1,i,n,s);break;case"backwards":for(n=null,i=t.child,t.child=null;i!==null;){if(e=i.alternate,e!==null&&bi(e)===null){t.child=i;break}e=i.sibling,i.sibling=n,n=i,i=e}Na(t,!0,n,null,s);break;case"together":Na(t,!1,null,null,void 0);break;default:t.memoizedState=null}return t.child}function ri(e,t){!(t.mode&1)&&e!==null&&(e.alternate=null,t.alternate=null,t.flags|=2)}function ht(e,t,n){if(e!==null&&(t.dependencies=e.dependencies),qt|=t.lanes,!(n&t.childLanes))return null;if(e!==null&&t.child!==e.child)throw Error(_(153));if(t.child!==null){for(e=t.child,n=Dt(e,e.pendingProps),t.child=n,n.return=t;e.sibling!==null;)e=e.sibling,n=n.sibling=Dt(e,e.pendingProps),n.return=t;n.sibling=null}return t.child}function kf(e,t,n){switch(t.tag){case 3:Ru(t),Fn();break;case 5:ou(t);break;case 1:_e(t.type)&&vi(t);break;case 4:to(t,t.stateNode.containerInfo);break;case 10:var r=t.type._context,i=t.memoizedProps.value;Y(wi,r._currentValue),r._currentValue=i;break;case 13:if(r=t.memoizedState,r!==null)return r.dehydrated!==null?(Y(ee,ee.current&1),t.flags|=128,null):n&t.child.childLanes?Iu(e,t,n):(Y(ee,ee.current&1),e=ht(e,t,n),e!==null?e.sibling:null);Y(ee,ee.current&1);break;case 19:if(r=(n&t.childLanes)!==0,e.flags&128){if(r)return Du(e,t,n);t.flags|=128}if(i=t.memoizedState,i!==null&&(i.rendering=null,i.tail=null,i.lastEffect=null),Y(ee,ee.current),r)break;return null;case 22:case 23:return t.lanes=0,Pu(e,t,n)}return ht(e,t,n)}var Au,fs,Lu,$u;Au=function(e,t){for(var n=t.child;n!==null;){if(n.tag===5||n.tag===6)e.appendChild(n.stateNode);else if(n.tag!==4&&n.child!==null){n.child.return=n,n=n.child;continue}if(n===t)break;for(;n.sibling===null;){if(n.return===null||n.return===t)return;n=n.return}n.sibling.return=n.return,n=n.sibling}};fs=function(){};Lu=function(e,t,n,r){var i=e.memoizedProps;if(i!==r){e=t.stateNode,Kt(at.current);var s=null;switch(n){case"input":i=Da(e,i),r=Da(e,r),s=[];break;case"select":i=re({},i,{value:void 0}),r=re({},r,{value:void 0}),s=[];break;case"textarea":i=$a(e,i),r=$a(e,r),s=[];break;default:typeof i.onClick!="function"&&typeof r.onClick=="function"&&(e.onclick=mi)}Ma(n,r);var o;n=null;for(u in i)if(!r.hasOwnProperty(u)&&i.hasOwnProperty(u)&&i[u]!=null)if(u==="style"){var l=i[u];for(o in l)l.hasOwnProperty(o)&&(n||(n={}),n[o]="")}else u!=="dangerouslySetInnerHTML"&&u!=="children"&&u!=="suppressContentEditableWarning"&&u!=="suppressHydrationWarning"&&u!=="autoFocus"&&(lr.hasOwnProperty(u)?s||(s=[]):(s=s||[]).push(u,null));for(u in r){var c=r[u];if(l=i!=null?i[u]:void 0,r.hasOwnProperty(u)&&c!==l&&(c!=null||l!=null))if(u==="style")if(l){for(o in l)!l.hasOwnProperty(o)||c&&c.hasOwnProperty(o)||(n||(n={}),n[o]="");for(o in c)c.hasOwnProperty(o)&&l[o]!==c[o]&&(n||(n={}),n[o]=c[o])}else n||(s||(s=[]),s.push(u,n)),n=c;else u==="dangerouslySetInnerHTML"?(c=c?c.__html:void 0,l=l?l.__html:void 0,c!=null&&l!==c&&(s=s||[]).push(u,c)):u==="children"?typeof c!="string"&&typeof c!="number"||(s=s||[]).push(u,""+c):u!=="suppressContentEditableWarning"&&u!=="suppressHydrationWarning"&&(lr.hasOwnProperty(u)?(c!=null&&u==="onScroll"&&J("scroll",e),s||l===c||(s=[])):(s=s||[]).push(u,c))}n&&(s=s||[]).push("style",n);var u=s;(t.updateQueue=u)&&(t.flags|=4)}};$u=function(e,t,n,r){n!==r&&(t.flags|=4)};function Kn(e,t){if(!q)switch(e.tailMode){case"hidden":t=e.tail;for(var n=null;t!==null;)t.alternate!==null&&(n=t),t=t.sibling;n===null?e.tail=null:n.sibling=null;break;case"collapsed":n=e.tail;for(var r=null;n!==null;)n.alternate!==null&&(r=n),n=n.sibling;r===null?t||e.tail===null?e.tail=null:e.tail.sibling=null:r.sibling=null}}function ve(e){var t=e.alternate!==null&&e.alternate.child===e.child,n=0,r=0;if(t)for(var i=e.child;i!==null;)n|=i.lanes|i.childLanes,r|=i.subtreeFlags&14680064,r|=i.flags&14680064,i.return=e,i=i.sibling;else for(i=e.child;i!==null;)n|=i.lanes|i.childLanes,r|=i.subtreeFlags,r|=i.flags,i.return=e,i=i.sibling;return e.subtreeFlags|=r,e.childLanes=n,t}function bf(e,t,n){var r=t.pendingProps;switch(Ys(t),t.tag){case 2:case 16:case 15:case 0:case 11:case 7:case 8:case 12:case 9:case 14:return ve(t),null;case 1:return _e(t.type)&&gi(),ve(t),null;case 3:return r=t.stateNode,_n(),Z(Ee),Z(ye),ro(),r.pendingContext&&(r.context=r.pendingContext,r.pendingContext=null),(e===null||e.child===null)&&(Wr(t)?t.flags|=4:e===null||e.memoizedState.isDehydrated&&!(t.flags&256)||(t.flags|=1024,Je!==null&&(js(Je),Je=null))),fs(e,t),ve(t),null;case 5:no(t);var i=Kt(wr.current);if(n=t.type,e!==null&&t.stateNode!=null)Lu(e,t,n,r,i),e.ref!==t.ref&&(t.flags|=512,t.flags|=2097152);else{if(!r){if(t.stateNode===null)throw Error(_(166));return ve(t),null}if(e=Kt(at.current),Wr(t)){r=t.stateNode,n=t.type;var s=t.memoizedProps;switch(r[rt]=t,r[xr]=s,e=(t.mode&1)!==0,n){case"dialog":J("cancel",r),J("close",r);break;case"iframe":case"object":case"embed":J("load",r);break;case"video":case"audio":for(i=0;i<Zn.length;i++)J(Zn[i],r);break;case"source":J("error",r);break;case"img":case"image":case"link":J("error",r),J("load",r);break;case"details":J("toggle",r);break;case"input":Po(r,s),J("invalid",r);break;case"select":r._wrapperState={wasMultiple:!!s.multiple},J("invalid",r);break;case"textarea":Ro(r,s),J("invalid",r)}Ma(n,s),i=null;for(var o in s)if(s.hasOwnProperty(o)){var l=s[o];o==="children"?typeof l=="string"?r.textContent!==l&&(s.suppressHydrationWarning!==!0&&Ur(r.textContent,l,e),i=["children",l]):typeof l=="number"&&r.textContent!==""+l&&(s.suppressHydrationWarning!==!0&&Ur(r.textContent,l,e),i=["children",""+l]):lr.hasOwnProperty(o)&&l!=null&&o==="onScroll"&&J("scroll",r)}switch(n){case"input":Ir(r),To(r,s,!0);break;case"textarea":Ir(r),Io(r);break;case"select":case"option":break;default:typeof s.onClick=="function"&&(r.onclick=mi)}r=i,t.updateQueue=r,r!==null&&(t.flags|=4)}else{o=i.nodeType===9?i:i.ownerDocument,e==="http://www.w3.org/1999/xhtml"&&(e=pc(n)),e==="http://www.w3.org/1999/xhtml"?n==="script"?(e=o.createElement("div"),e.innerHTML="<script><\/script>",e=e.removeChild(e.firstChild)):typeof r.is=="string"?e=o.createElement(n,{is:r.is}):(e=o.createElement(n),n==="select"&&(o=e,r.multiple?o.multiple=!0:r.size&&(o.size=r.size))):e=o.createElementNS(e,n),e[rt]=t,e[xr]=r,Au(e,t,!1,!1),t.stateNode=e;e:{switch(o=Ba(n,r),n){case"dialog":J("cancel",e),J("close",e),i=r;break;case"iframe":case"object":case"embed":J("load",e),i=r;break;case"video":case"audio":for(i=0;i<Zn.length;i++)J(Zn[i],e);i=r;break;case"source":J("error",e),i=r;break;case"img":case"image":case"link":J("error",e),J("load",e),i=r;break;case"details":J("toggle",e),i=r;break;case"input":Po(e,r),i=Da(e,r),J("invalid",e);break;case"option":i=r;break;case"select":e._wrapperState={wasMultiple:!!r.multiple},i=re({},r,{value:void 0}),J("invalid",e);break;case"textarea":Ro(e,r),i=$a(e,r),J("invalid",e);break;default:i=r}Ma(n,i),l=i;for(s in l)if(l.hasOwnProperty(s)){var c=l[s];s==="style"?mc(e,c):s==="dangerouslySetInnerHTML"?(c=c?c.__html:void 0,c!=null&&fc(e,c)):s==="children"?typeof c=="string"?(n!=="textarea"||c!=="")&&cr(e,c):typeof c=="number"&&cr(e,""+c):s!=="suppressContentEditableWarning"&&s!=="suppressHydrationWarning"&&s!=="autoFocus"&&(lr.hasOwnProperty(s)?c!=null&&s==="onScroll"&&J("scroll",e):c!=null&&Rs(e,s,c,o))}switch(n){case"input":Ir(e),To(e,r,!1);break;case"textarea":Ir(e),Io(e);break;case"option":r.value!=null&&e.setAttribute("value",""+Lt(r.value));break;case"select":e.multiple=!!r.multiple,s=r.value,s!=null?yn(e,!!r.multiple,s,!1):r.defaultValue!=null&&yn(e,!!r.multiple,r.defaultValue,!0);break;default:typeof i.onClick=="function"&&(e.onclick=mi)}switch(n){case"button":case"input":case"select":case"textarea":r=!!r.autoFocus;break e;case"img":r=!0;break e;default:r=!1}}r&&(t.flags|=4)}t.ref!==null&&(t.flags|=512,t.flags|=2097152)}return ve(t),null;case 6:if(e&&t.stateNode!=null)$u(e,t,e.memoizedProps,r);else{if(typeof r!="string"&&t.stateNode===null)throw Error(_(166));if(n=Kt(wr.current),Kt(at.current),Wr(t)){if(r=t.stateNode,n=t.memoizedProps,r[rt]=t,(s=r.nodeValue!==n)&&(e=De,e!==null))switch(e.tag){case 3:Ur(r.nodeValue,n,(e.mode&1)!==0);break;case 5:e.memoizedProps.suppressHydrationWarning!==!0&&Ur(r.nodeValue,n,(e.mode&1)!==0)}s&&(t.flags|=4)}else r=(n.nodeType===9?n:n.ownerDocument).createTextNode(r),r[rt]=t,t.stateNode=r}return ve(t),null;case 13:if(Z(ee),r=t.memoizedState,e===null||e.memoizedState!==null&&e.memoizedState.dehydrated!==null){if(q&&Ie!==null&&t.mode&1&&!(t.flags&128))nu(),Fn(),t.flags|=98560,s=!1;else if(s=Wr(t),r!==null&&r.dehydrated!==null){if(e===null){if(!s)throw Error(_(318));if(s=t.memoizedState,s=s!==null?s.dehydrated:null,!s)throw Error(_(317));s[rt]=t}else Fn(),!(t.flags&128)&&(t.memoizedState=null),t.flags|=4;ve(t),s=!1}else Je!==null&&(js(Je),Je=null),s=!0;if(!s)return t.flags&65536?t:null}return t.flags&128?(t.lanes=n,t):(r=r!==null,r!==(e!==null&&e.memoizedState!==null)&&r&&(t.child.flags|=8192,t.mode&1&&(e===null||ee.current&1?ce===0&&(ce=3):go())),t.updateQueue!==null&&(t.flags|=4),ve(t),null);case 4:return _n(),fs(e,t),e===null&&gr(t.stateNode.containerInfo),ve(t),null;case 10:return Zs(t.type._context),ve(t),null;case 17:return _e(t.type)&&gi(),ve(t),null;case 19:if(Z(ee),s=t.memoizedState,s===null)return ve(t),null;if(r=(t.flags&128)!==0,o=s.rendering,o===null)if(r)Kn(s,!1);else{if(ce!==0||e!==null&&e.flags&128)for(e=t.child;e!==null;){if(o=bi(e),o!==null){for(t.flags|=128,Kn(s,!1),r=o.updateQueue,r!==null&&(t.updateQueue=r,t.flags|=4),t.subtreeFlags=0,r=n,n=t.child;n!==null;)s=n,e=r,s.flags&=14680066,o=s.alternate,o===null?(s.childLanes=0,s.lanes=e,s.child=null,s.subtreeFlags=0,s.memoizedProps=null,s.memoizedState=null,s.updateQueue=null,s.dependencies=null,s.stateNode=null):(s.childLanes=o.childLanes,s.lanes=o.lanes,s.child=o.child,s.subtreeFlags=0,s.deletions=null,s.memoizedProps=o.memoizedProps,s.memoizedState=o.memoizedState,s.updateQueue=o.updateQueue,s.type=o.type,e=o.dependencies,s.dependencies=e===null?null:{lanes:e.lanes,firstContext:e.firstContext}),n=n.sibling;return Y(ee,ee.current&1|2),t.child}e=e.sibling}s.tail!==null&&se()>Tn&&(t.flags|=128,r=!0,Kn(s,!1),t.lanes=4194304)}else{if(!r)if(e=bi(o),e!==null){if(t.flags|=128,r=!0,n=e.updateQueue,n!==null&&(t.updateQueue=n,t.flags|=4),Kn(s,!0),s.tail===null&&s.tailMode==="hidden"&&!o.alternate&&!q)return ve(t),null}else 2*se()-s.renderingStartTime>Tn&&n!==1073741824&&(t.flags|=128,r=!0,Kn(s,!1),t.lanes=4194304);s.isBackwards?(o.sibling=t.child,t.child=o):(n=s.last,n!==null?n.sibling=o:t.child=o,s.last=o)}return s.tail!==null?(t=s.tail,s.rendering=t,s.tail=t.sibling,s.renderingStartTime=se(),t.sibling=null,n=ee.current,Y(ee,r?n&1|2:n&1),t):(ve(t),null);case 22:case 23:return mo(),r=t.memoizedState!==null,e!==null&&e.memoizedState!==null!==r&&(t.flags|=8192),r&&t.mode&1?Re&1073741824&&(ve(t),t.subtreeFlags&6&&(t.flags|=8192)):ve(t),null;case 24:return null;case 25:return null}throw Error(_(156,t.tag))}function Sf(e,t){switch(Ys(t),t.tag){case 1:return _e(t.type)&&gi(),e=t.flags,e&65536?(t.flags=e&-65537|128,t):null;case 3:return _n(),Z(Ee),Z(ye),ro(),e=t.flags,e&65536&&!(e&128)?(t.flags=e&-65537|128,t):null;case 5:return no(t),null;case 13:if(Z(ee),e=t.memoizedState,e!==null&&e.dehydrated!==null){if(t.alternate===null)throw Error(_(340));Fn()}return e=t.flags,e&65536?(t.flags=e&-65537|128,t):null;case 19:return Z(ee),null;case 4:return _n(),null;case 10:return Zs(t.type._context),null;case 22:case 23:return mo(),null;case 24:return null;default:return null}}var Qr=!1,xe=!1,Nf=typeof WeakSet=="function"?WeakSet:Set,D=null;function vn(e,t){var n=e.ref;if(n!==null)if(typeof n=="function")try{n(null)}catch(r){ie(e,t,r)}else n.current=null}function hs(e,t,n){try{n()}catch(r){ie(e,t,r)}}var bl=!1;function zf(e,t){if(Ja=pi,e=Wc(),Qs(e)){if("selectionStart"in e)var n={start:e.selectionStart,end:e.selectionEnd};else e:{n=(n=e.ownerDocument)&&n.defaultView||window;var r=n.getSelection&&n.getSelection();if(r&&r.rangeCount!==0){n=r.anchorNode;var i=r.anchorOffset,s=r.focusNode;r=r.focusOffset;try{n.nodeType,s.nodeType}catch{n=null;break e}var o=0,l=-1,c=-1,u=0,v=0,f=e,h=null;t:for(;;){for(var w;f!==n||i!==0&&f.nodeType!==3||(l=o+i),f!==s||r!==0&&f.nodeType!==3||(c=o+r),f.nodeType===3&&(o+=f.nodeValue.length),(w=f.firstChild)!==null;)h=f,f=w;for(;;){if(f===e)break t;if(h===n&&++u===i&&(l=o),h===s&&++v===r&&(c=o),(w=f.nextSibling)!==null)break;f=h,h=f.parentNode}f=w}n=l===-1||c===-1?null:{start:l,end:c}}else n=null}n=n||{start:0,end:0}}else n=null;for(Za={focusedElem:e,selectionRange:n},pi=!1,D=t;D!==null;)if(t=D,e=t.child,(t.subtreeFlags&1028)!==0&&e!==null)e.return=t,D=e;else for(;D!==null;){t=D;try{var k=t.alternate;if(t.flags&1024)switch(t.tag){case 0:case 11:case 15:break;case 1:if(k!==null){var j=k.memoizedProps,E=k.memoizedState,m=t.stateNode,p=m.getSnapshotBeforeUpdate(t.elementType===t.type?j:Ge(t.type,j),E);m.__reactInternalSnapshotBeforeUpdate=p}break;case 3:var d=t.stateNode.containerInfo;d.nodeType===1?d.textContent="":d.nodeType===9&&d.documentElement&&d.removeChild(d.documentElement);break;case 5:case 6:case 4:case 17:break;default:throw Error(_(163))}}catch(x){ie(t,t.return,x)}if(e=t.sibling,e!==null){e.return=t.return,D=e;break}D=t.return}return k=bl,bl=!1,k}function ar(e,t,n){var r=t.updateQueue;if(r=r!==null?r.lastEffect:null,r!==null){var i=r=r.next;do{if((i.tag&e)===e){var s=i.destroy;i.destroy=void 0,s!==void 0&&hs(t,n,s)}i=i.next}while(i!==r)}}function Wi(e,t){if(t=t.updateQueue,t=t!==null?t.lastEffect:null,t!==null){var n=t=t.next;do{if((n.tag&e)===e){var r=n.create;n.destroy=r()}n=n.next}while(n!==t)}}function ms(e){var t=e.ref;if(t!==null){var n=e.stateNode;switch(e.tag){case 5:e=n;break;default:e=n}typeof t=="function"?t(e):t.current=e}}function Ou(e){var t=e.alternate;t!==null&&(e.alternate=null,Ou(t)),e.child=null,e.deletions=null,e.sibling=null,e.tag===5&&(t=e.stateNode,t!==null&&(delete t[rt],delete t[xr],delete t[ts],delete t[lf],delete t[cf])),e.stateNode=null,e.return=null,e.dependencies=null,e.memoizedProps=null,e.memoizedState=null,e.pendingProps=null,e.stateNode=null,e.updateQueue=null}function Mu(e){return e.tag===5||e.tag===3||e.tag===4}function Sl(e){e:for(;;){for(;e.sibling===null;){if(e.return===null||Mu(e.return))return null;e=e.return}for(e.sibling.return=e.return,e=e.sibling;e.tag!==5&&e.tag!==6&&e.tag!==18;){if(e.flags&2||e.child===null||e.tag===4)continue e;e.child.return=e,e=e.child}if(!(e.flags&2))return e.stateNode}}function gs(e,t,n){var r=e.tag;if(r===5||r===6)e=e.stateNode,t?n.nodeType===8?n.parentNode.insertBefore(e,t):n.insertBefore(e,t):(n.nodeType===8?(t=n.parentNode,t.insertBefore(e,n)):(t=n,t.appendChild(e)),n=n._reactRootContainer,n!=null||t.onclick!==null||(t.onclick=mi));else if(r!==4&&(e=e.child,e!==null))for(gs(e,t,n),e=e.sibling;e!==null;)gs(e,t,n),e=e.sibling}function vs(e,t,n){var r=e.tag;if(r===5||r===6)e=e.stateNode,t?n.insertBefore(e,t):n.appendChild(e);else if(r!==4&&(e=e.child,e!==null))for(vs(e,t,n),e=e.sibling;e!==null;)vs(e,t,n),e=e.sibling}var fe=null,Xe=!1;function wt(e,t,n){for(n=n.child;n!==null;)Bu(e,t,n),n=n.sibling}function Bu(e,t,n){if(it&&typeof it.onCommitFiberUnmount=="function")try{it.onCommitFiberUnmount(Di,n)}catch{}switch(n.tag){case 5:xe||vn(n,t);case 6:var r=fe,i=Xe;fe=null,wt(e,t,n),fe=r,Xe=i,fe!==null&&(Xe?(e=fe,n=n.stateNode,e.nodeType===8?e.parentNode.removeChild(n):e.removeChild(n)):fe.removeChild(n.stateNode));break;case 18:fe!==null&&(Xe?(e=fe,n=n.stateNode,e.nodeType===8?xa(e.parentNode,n):e.nodeType===1&&xa(e,n),fr(e)):xa(fe,n.stateNode));break;case 4:r=fe,i=Xe,fe=n.stateNode.containerInfo,Xe=!0,wt(e,t,n),fe=r,Xe=i;break;case 0:case 11:case 14:case 15:if(!xe&&(r=n.updateQueue,r!==null&&(r=r.lastEffect,r!==null))){i=r=r.next;do{var s=i,o=s.destroy;s=s.tag,o!==void 0&&(s&2||s&4)&&hs(n,t,o),i=i.next}while(i!==r)}wt(e,t,n);break;case 1:if(!xe&&(vn(n,t),r=n.stateNode,typeof r.componentWillUnmount=="function"))try{r.props=n.memoizedProps,r.state=n.memoizedState,r.componentWillUnmount()}catch(l){ie(n,t,l)}wt(e,t,n);break;case 21:wt(e,t,n);break;case 22:n.mode&1?(xe=(r=xe)||n.memoizedState!==null,wt(e,t,n),xe=r):wt(e,t,n);break;default:wt(e,t,n)}}function Nl(e){var t=e.updateQueue;if(t!==null){e.updateQueue=null;var n=e.stateNode;n===null&&(n=e.stateNode=new Nf),t.forEach(function(r){var i=Df.bind(null,e,r);n.has(r)||(n.add(r),r.then(i,i))})}}function Ye(e,t){var n=t.deletions;if(n!==null)for(var r=0;r<n.length;r++){var i=n[r];try{var s=e,o=t,l=o;e:for(;l!==null;){switch(l.tag){case 5:fe=l.stateNode,Xe=!1;break e;case 3:fe=l.stateNode.containerInfo,Xe=!0;break e;case 4:fe=l.stateNode.containerInfo,Xe=!0;break e}l=l.return}if(fe===null)throw Error(_(160));Bu(s,o,i),fe=null,Xe=!1;var c=i.alternate;c!==null&&(c.return=null),i.return=null}catch(u){ie(i,t,u)}}if(t.subtreeFlags&12854)for(t=t.child;t!==null;)Uu(t,e),t=t.sibling}function Uu(e,t){var n=e.alternate,r=e.flags;switch(e.tag){case 0:case 11:case 14:case 15:if(Ye(t,e),tt(e),r&4){try{ar(3,e,e.return),Wi(3,e)}catch(j){ie(e,e.return,j)}try{ar(5,e,e.return)}catch(j){ie(e,e.return,j)}}break;case 1:Ye(t,e),tt(e),r&512&&n!==null&&vn(n,n.return);break;case 5:if(Ye(t,e),tt(e),r&512&&n!==null&&vn(n,n.return),e.flags&32){var i=e.stateNode;try{cr(i,"")}catch(j){ie(e,e.return,j)}}if(r&4&&(i=e.stateNode,i!=null)){var s=e.memoizedProps,o=n!==null?n.memoizedProps:s,l=e.type,c=e.updateQueue;if(e.updateQueue=null,c!==null)try{l==="input"&&s.type==="radio"&&s.name!=null&&uc(i,s),Ba(l,o);var u=Ba(l,s);for(o=0;o<c.length;o+=2){var v=c[o],f=c[o+1];v==="style"?mc(i,f):v==="dangerouslySetInnerHTML"?fc(i,f):v==="children"?cr(i,f):Rs(i,v,f,u)}switch(l){case"input":Aa(i,s);break;case"textarea":dc(i,s);break;case"select":var h=i._wrapperState.wasMultiple;i._wrapperState.wasMultiple=!!s.multiple;var w=s.value;w!=null?yn(i,!!s.multiple,w,!1):h!==!!s.multiple&&(s.defaultValue!=null?yn(i,!!s.multiple,s.defaultValue,!0):yn(i,!!s.multiple,s.multiple?[]:"",!1))}i[xr]=s}catch(j){ie(e,e.return,j)}}break;case 6:if(Ye(t,e),tt(e),r&4){if(e.stateNode===null)throw Error(_(162));i=e.stateNode,s=e.memoizedProps;try{i.nodeValue=s}catch(j){ie(e,e.return,j)}}break;case 3:if(Ye(t,e),tt(e),r&4&&n!==null&&n.memoizedState.isDehydrated)try{fr(t.containerInfo)}catch(j){ie(e,e.return,j)}break;case 4:Ye(t,e),tt(e);break;case 13:Ye(t,e),tt(e),i=e.child,i.flags&8192&&(s=i.memoizedState!==null,i.stateNode.isHidden=s,!s||i.alternate!==null&&i.alternate.memoizedState!==null||(fo=se())),r&4&&Nl(e);break;case 22:if(v=n!==null&&n.memoizedState!==null,e.mode&1?(xe=(u=xe)||v,Ye(t,e),xe=u):Ye(t,e),tt(e),r&8192){if(u=e.memoizedState!==null,(e.stateNode.isHidden=u)&&!v&&e.mode&1)for(D=e,v=e.child;v!==null;){for(f=D=v;D!==null;){switch(h=D,w=h.child,h.tag){case 0:case 11:case 14:case 15:ar(4,h,h.return);break;case 1:vn(h,h.return);var k=h.stateNode;if(typeof k.componentWillUnmount=="function"){r=h,n=h.return;try{t=r,k.props=t.memoizedProps,k.state=t.memoizedState,k.componentWillUnmount()}catch(j){ie(r,n,j)}}break;case 5:vn(h,h.return);break;case 22:if(h.memoizedState!==null){Cl(f);continue}}w!==null?(w.return=h,D=w):Cl(f)}v=v.sibling}e:for(v=null,f=e;;){if(f.tag===5){if(v===null){v=f;try{i=f.stateNode,u?(s=i.style,typeof s.setProperty=="function"?s.setProperty("display","none","important"):s.display="none"):(l=f.stateNode,c=f.memoizedProps.style,o=c!=null&&c.hasOwnProperty("display")?c.display:null,l.style.display=hc("display",o))}catch(j){ie(e,e.return,j)}}}else if(f.tag===6){if(v===null)try{f.stateNode.nodeValue=u?"":f.memoizedProps}catch(j){ie(e,e.return,j)}}else if((f.tag!==22&&f.tag!==23||f.memoizedState===null||f===e)&&f.child!==null){f.child.return=f,f=f.child;continue}if(f===e)break e;for(;f.sibling===null;){if(f.return===null||f.return===e)break e;v===f&&(v=null),f=f.return}v===f&&(v=null),f.sibling.return=f.return,f=f.sibling}}break;case 19:Ye(t,e),tt(e),r&4&&Nl(e);break;case 21:break;default:Ye(t,e),tt(e)}}function tt(e){var t=e.flags;if(t&2){try{e:{for(var n=e.return;n!==null;){if(Mu(n)){var r=n;break e}n=n.return}throw Error(_(160))}switch(r.tag){case 5:var i=r.stateNode;r.flags&32&&(cr(i,""),r.flags&=-33);var s=Sl(e);vs(e,s,i);break;case 3:case 4:var o=r.stateNode.containerInfo,l=Sl(e);gs(e,l,o);break;default:throw Error(_(161))}}catch(c){ie(e,e.return,c)}e.flags&=-3}t&4096&&(e.flags&=-4097)}function Cf(e,t,n){D=e,Wu(e)}function Wu(e,t,n){for(var r=(e.mode&1)!==0;D!==null;){var i=D,s=i.child;if(i.tag===22&&r){var o=i.memoizedState!==null||Qr;if(!o){var l=i.alternate,c=l!==null&&l.memoizedState!==null||xe;l=Qr;var u=xe;if(Qr=o,(xe=c)&&!u)for(D=i;D!==null;)o=D,c=o.child,o.tag===22&&o.memoizedState!==null?Fl(i):c!==null?(c.return=o,D=c):Fl(i);for(;s!==null;)D=s,Wu(s),s=s.sibling;D=i,Qr=l,xe=u}zl(e)}else i.subtreeFlags&8772&&s!==null?(s.return=i,D=s):zl(e)}}function zl(e){for(;D!==null;){var t=D;if(t.flags&8772){var n=t.alternate;try{if(t.flags&8772)switch(t.tag){case 0:case 11:case 15:xe||Wi(5,t);break;case 1:var r=t.stateNode;if(t.flags&4&&!xe)if(n===null)r.componentDidMount();else{var i=t.elementType===t.type?n.memoizedProps:Ge(t.type,n.memoizedProps);r.componentDidUpdate(i,n.memoizedState,r.__reactInternalSnapshotBeforeUpdate)}var s=t.updateQueue;s!==null&&ul(t,s,r);break;case 3:var o=t.updateQueue;if(o!==null){if(n=null,t.child!==null)switch(t.child.tag){case 5:n=t.child.stateNode;break;case 1:n=t.child.stateNode}ul(t,o,n)}break;case 5:var l=t.stateNode;if(n===null&&t.flags&4){n=l;var c=t.memoizedProps;switch(t.type){case"button":case"input":case"select":case"textarea":c.autoFocus&&n.focus();break;case"img":c.src&&(n.src=c.src)}}break;case 6:break;case 4:break;case 12:break;case 13:if(t.memoizedState===null){var u=t.alternate;if(u!==null){var v=u.memoizedState;if(v!==null){var f=v.dehydrated;f!==null&&fr(f)}}}break;case 19:case 17:case 21:case 22:case 23:case 25:break;default:throw Error(_(163))}xe||t.flags&512&&ms(t)}catch(h){ie(t,t.return,h)}}if(t===e){D=null;break}if(n=t.sibling,n!==null){n.return=t.return,D=n;break}D=t.return}}function Cl(e){for(;D!==null;){var t=D;if(t===e){D=null;break}var n=t.sibling;if(n!==null){n.return=t.return,D=n;break}D=t.return}}function Fl(e){for(;D!==null;){var t=D;try{switch(t.tag){case 0:case 11:case 15:var n=t.return;try{Wi(4,t)}catch(c){ie(t,n,c)}break;case 1:var r=t.stateNode;if(typeof r.componentDidMount=="function"){var i=t.return;try{r.componentDidMount()}catch(c){ie(t,i,c)}}var s=t.return;try{ms(t)}catch(c){ie(t,s,c)}break;case 5:var o=t.return;try{ms(t)}catch(c){ie(t,o,c)}}}catch(c){ie(t,t.return,c)}if(t===e){D=null;break}var l=t.sibling;if(l!==null){l.return=t.return,D=l;break}D=t.return}}var Ff=Math.ceil,zi=mt.ReactCurrentDispatcher,uo=mt.ReactCurrentOwner,Ue=mt.ReactCurrentBatchConfig,W=0,de=null,oe=null,he=0,Re=0,xn=Mt(0),ce=0,Sr=null,qt=0,Vi=0,po=0,sr=null,Ce=null,fo=0,Tn=1/0,st=null,Ci=!1,xs=null,Rt=null,Kr=!1,zt=null,Fi=0,or=0,ys=null,ii=-1,ai=0;function be(){return W&6?se():ii!==-1?ii:ii=se()}function It(e){return e.mode&1?W&2&&he!==0?he&-he:df.transition!==null?(ai===0&&(ai=Cc()),ai):(e=Q,e!==0||(e=window.event,e=e===void 0?16:Ic(e.type)),e):1}function qe(e,t,n,r){if(50<or)throw or=0,ys=null,Error(_(185));Fr(e,n,r),(!(W&2)||e!==de)&&(e===de&&(!(W&2)&&(Vi|=n),ce===4&&St(e,he)),Pe(e,r),n===1&&W===0&&!(t.mode&1)&&(Tn=se()+500,Mi&&Bt()))}function Pe(e,t){var n=e.callbackNode;up(e,t);var r=di(e,e===de?he:0);if(r===0)n!==null&&Lo(n),e.callbackNode=null,e.callbackPriority=0;else if(t=r&-r,e.callbackPriority!==t){if(n!=null&&Lo(n),t===1)e.tag===0?uf(El.bind(null,e)):qc(El.bind(null,e)),sf(function(){!(W&6)&&Bt()}),n=null;else{switch(Fc(r)){case 1:n=$s;break;case 4:n=Nc;break;case 16:n=ui;break;case 536870912:n=zc;break;default:n=ui}n=Ju(n,Vu.bind(null,e))}e.callbackPriority=t,e.callbackNode=n}}function Vu(e,t){if(ii=-1,ai=0,W&6)throw Error(_(327));var n=e.callbackNode;if(Sn()&&e.callbackNode!==n)return null;var r=di(e,e===de?he:0);if(r===0)return null;if(r&30||r&e.expiredLanes||t)t=Ei(e,r);else{t=r;var i=W;W|=2;var s=Qu();(de!==e||he!==t)&&(st=null,Tn=se()+500,Yt(e,t));do try{Pf();break}catch(l){Hu(e,l)}while(!0);Js(),zi.current=s,W=i,oe!==null?t=0:(de=null,he=0,t=ce)}if(t!==0){if(t===2&&(i=Qa(e),i!==0&&(r=i,t=ws(e,i))),t===1)throw n=Sr,Yt(e,0),St(e,r),Pe(e,se()),n;if(t===6)St(e,r);else{if(i=e.current.alternate,!(r&30)&&!Ef(i)&&(t=Ei(e,r),t===2&&(s=Qa(e),s!==0&&(r=s,t=ws(e,s))),t===1))throw n=Sr,Yt(e,0),St(e,r),Pe(e,se()),n;switch(e.finishedWork=i,e.finishedLanes=r,t){case 0:case 1:throw Error(_(345));case 2:Vt(e,Ce,st);break;case 3:if(St(e,r),(r&130023424)===r&&(t=fo+500-se(),10<t)){if(di(e,0)!==0)break;if(i=e.suspendedLanes,(i&r)!==r){be(),e.pingedLanes|=e.suspendedLanes&i;break}e.timeoutHandle=es(Vt.bind(null,e,Ce,st),t);break}Vt(e,Ce,st);break;case 4:if(St(e,r),(r&4194240)===r)break;for(t=e.eventTimes,i=-1;0<r;){var o=31-Ze(r);s=1<<o,o=t[o],o>i&&(i=o),r&=~s}if(r=i,r=se()-r,r=(120>r?120:480>r?480:1080>r?1080:1920>r?1920:3e3>r?3e3:4320>r?4320:1960*Ff(r/1960))-r,10<r){e.timeoutHandle=es(Vt.bind(null,e,Ce,st),r);break}Vt(e,Ce,st);break;case 5:Vt(e,Ce,st);break;default:throw Error(_(329))}}}return Pe(e,se()),e.callbackNode===n?Vu.bind(null,e):null}function ws(e,t){var n=sr;return e.current.memoizedState.isDehydrated&&(Yt(e,t).flags|=256),e=Ei(e,t),e!==2&&(t=Ce,Ce=n,t!==null&&js(t)),e}function js(e){Ce===null?Ce=e:Ce.push.apply(Ce,e)}function Ef(e){for(var t=e;;){if(t.flags&16384){var n=t.updateQueue;if(n!==null&&(n=n.stores,n!==null))for(var r=0;r<n.length;r++){var i=n[r],s=i.getSnapshot;i=i.value;try{if(!et(s(),i))return!1}catch{return!1}}}if(n=t.child,t.subtreeFlags&16384&&n!==null)n.return=t,t=n;else{if(t===e)break;for(;t.sibling===null;){if(t.return===null||t.return===e)return!0;t=t.return}t.sibling.return=t.return,t=t.sibling}}return!0}function St(e,t){for(t&=~po,t&=~Vi,e.suspendedLanes|=t,e.pingedLanes&=~t,e=e.expirationTimes;0<t;){var n=31-Ze(t),r=1<<n;e[n]=-1,t&=~r}}function El(e){if(W&6)throw Error(_(327));Sn();var t=di(e,0);if(!(t&1))return Pe(e,se()),null;var n=Ei(e,t);if(e.tag!==0&&n===2){var r=Qa(e);r!==0&&(t=r,n=ws(e,r))}if(n===1)throw n=Sr,Yt(e,0),St(e,t),Pe(e,se()),n;if(n===6)throw Error(_(345));return e.finishedWork=e.current.alternate,e.finishedLanes=t,Vt(e,Ce,st),Pe(e,se()),null}function ho(e,t){var n=W;W|=1;try{return e(t)}finally{W=n,W===0&&(Tn=se()+500,Mi&&Bt())}}function en(e){zt!==null&&zt.tag===0&&!(W&6)&&Sn();var t=W;W|=1;var n=Ue.transition,r=Q;try{if(Ue.transition=null,Q=1,e)return e()}finally{Q=r,Ue.transition=n,W=t,!(W&6)&&Bt()}}function mo(){Re=xn.current,Z(xn)}function Yt(e,t){e.finishedWork=null,e.finishedLanes=0;var n=e.timeoutHandle;if(n!==-1&&(e.timeoutHandle=-1,af(n)),oe!==null)for(n=oe.return;n!==null;){var r=n;switch(Ys(r),r.tag){case 1:r=r.type.childContextTypes,r!=null&&gi();break;case 3:_n(),Z(Ee),Z(ye),ro();break;case 5:no(r);break;case 4:_n();break;case 13:Z(ee);break;case 19:Z(ee);break;case 10:Zs(r.type._context);break;case 22:case 23:mo()}n=n.return}if(de=e,oe=e=Dt(e.current,null),he=Re=t,ce=0,Sr=null,po=Vi=qt=0,Ce=sr=null,Qt!==null){for(t=0;t<Qt.length;t++)if(n=Qt[t],r=n.interleaved,r!==null){n.interleaved=null;var i=r.next,s=n.pending;if(s!==null){var o=s.next;s.next=i,r.next=o}n.pending=r}Qt=null}return e}function Hu(e,t){do{var n=oe;try{if(Js(),ti.current=Ni,Si){for(var r=te.memoizedState;r!==null;){var i=r.queue;i!==null&&(i.pending=null),r=r.next}Si=!1}if(Zt=0,ue=le=te=null,ir=!1,jr=0,uo.current=null,n===null||n.return===null){ce=1,Sr=t,oe=null;break}e:{var s=e,o=n.return,l=n,c=t;if(t=he,l.flags|=32768,c!==null&&typeof c=="object"&&typeof c.then=="function"){var u=c,v=l,f=v.tag;if(!(v.mode&1)&&(f===0||f===11||f===15)){var h=v.alternate;h?(v.updateQueue=h.updateQueue,v.memoizedState=h.memoizedState,v.lanes=h.lanes):(v.updateQueue=null,v.memoizedState=null)}var w=gl(o);if(w!==null){w.flags&=-257,vl(w,o,l,s,t),w.mode&1&&ml(s,u,t),t=w,c=u;var k=t.updateQueue;if(k===null){var j=new Set;j.add(c),t.updateQueue=j}else k.add(c);break e}else{if(!(t&1)){ml(s,u,t),go();break e}c=Error(_(426))}}else if(q&&l.mode&1){var E=gl(o);if(E!==null){!(E.flags&65536)&&(E.flags|=256),vl(E,o,l,s,t),Gs(Pn(c,l));break e}}s=c=Pn(c,l),ce!==4&&(ce=2),sr===null?sr=[s]:sr.push(s),s=o;do{switch(s.tag){case 3:s.flags|=65536,t&=-t,s.lanes|=t;var m=Fu(s,c,t);cl(s,m);break e;case 1:l=c;var p=s.type,d=s.stateNode;if(!(s.flags&128)&&(typeof p.getDerivedStateFromError=="function"||d!==null&&typeof d.componentDidCatch=="function"&&(Rt===null||!Rt.has(d)))){s.flags|=65536,t&=-t,s.lanes|=t;var x=Eu(s,l,t);cl(s,x);break e}}s=s.return}while(s!==null)}Yu(n)}catch(S){t=S,oe===n&&n!==null&&(oe=n=n.return);continue}break}while(!0)}function Qu(){var e=zi.current;return zi.current=Ni,e===null?Ni:e}function go(){(ce===0||ce===3||ce===2)&&(ce=4),de===null||!(qt&268435455)&&!(Vi&268435455)||St(de,he)}function Ei(e,t){var n=W;W|=2;var r=Qu();(de!==e||he!==t)&&(st=null,Yt(e,t));do try{_f();break}catch(i){Hu(e,i)}while(!0);if(Js(),W=n,zi.current=r,oe!==null)throw Error(_(261));return de=null,he=0,ce}function _f(){for(;oe!==null;)Ku(oe)}function Pf(){for(;oe!==null&&!tp();)Ku(oe)}function Ku(e){var t=Xu(e.alternate,e,Re);e.memoizedProps=e.pendingProps,t===null?Yu(e):oe=t,uo.current=null}function Yu(e){var t=e;do{var n=t.alternate;if(e=t.return,t.flags&32768){if(n=Sf(n,t),n!==null){n.flags&=32767,oe=n;return}if(e!==null)e.flags|=32768,e.subtreeFlags=0,e.deletions=null;else{ce=6,oe=null;return}}else if(n=bf(n,t,Re),n!==null){oe=n;return}if(t=t.sibling,t!==null){oe=t;return}oe=t=e}while(t!==null);ce===0&&(ce=5)}function Vt(e,t,n){var r=Q,i=Ue.transition;try{Ue.transition=null,Q=1,Tf(e,t,n,r)}finally{Ue.transition=i,Q=r}return null}function Tf(e,t,n,r){do Sn();while(zt!==null);if(W&6)throw Error(_(327));n=e.finishedWork;var i=e.finishedLanes;if(n===null)return null;if(e.finishedWork=null,e.finishedLanes=0,n===e.current)throw Error(_(177));e.callbackNode=null,e.callbackPriority=0;var s=n.lanes|n.childLanes;if(dp(e,s),e===de&&(oe=de=null,he=0),!(n.subtreeFlags&2064)&&!(n.flags&2064)||Kr||(Kr=!0,Ju(ui,function(){return Sn(),null})),s=(n.flags&15990)!==0,n.subtreeFlags&15990||s){s=Ue.transition,Ue.transition=null;var o=Q;Q=1;var l=W;W|=4,uo.current=null,zf(e,n),Uu(n,e),Jp(Za),pi=!!Ja,Za=Ja=null,e.current=n,Cf(n),np(),W=l,Q=o,Ue.transition=s}else e.current=n;if(Kr&&(Kr=!1,zt=e,Fi=i),s=e.pendingLanes,s===0&&(Rt=null),ap(n.stateNode),Pe(e,se()),t!==null)for(r=e.onRecoverableError,n=0;n<t.length;n++)i=t[n],r(i.value,{componentStack:i.stack,digest:i.digest});if(Ci)throw Ci=!1,e=xs,xs=null,e;return Fi&1&&e.tag!==0&&Sn(),s=e.pendingLanes,s&1?e===ys?or++:(or=0,ys=e):or=0,Bt(),null}function Sn(){if(zt!==null){var e=Fc(Fi),t=Ue.transition,n=Q;try{if(Ue.transition=null,Q=16>e?16:e,zt===null)var r=!1;else{if(e=zt,zt=null,Fi=0,W&6)throw Error(_(331));var i=W;for(W|=4,D=e.current;D!==null;){var s=D,o=s.child;if(D.flags&16){var l=s.deletions;if(l!==null){for(var c=0;c<l.length;c++){var u=l[c];for(D=u;D!==null;){var v=D;switch(v.tag){case 0:case 11:case 15:ar(8,v,s)}var f=v.child;if(f!==null)f.return=v,D=f;else for(;D!==null;){v=D;var h=v.sibling,w=v.return;if(Ou(v),v===u){D=null;break}if(h!==null){h.return=w,D=h;break}D=w}}}var k=s.alternate;if(k!==null){var j=k.child;if(j!==null){k.child=null;do{var E=j.sibling;j.sibling=null,j=E}while(j!==null)}}D=s}}if(s.subtreeFlags&2064&&o!==null)o.return=s,D=o;else e:for(;D!==null;){if(s=D,s.flags&2048)switch(s.tag){case 0:case 11:case 15:ar(9,s,s.return)}var m=s.sibling;if(m!==null){m.return=s.return,D=m;break e}D=s.return}}var p=e.current;for(D=p;D!==null;){o=D;var d=o.child;if(o.subtreeFlags&2064&&d!==null)d.return=o,D=d;else e:for(o=p;D!==null;){if(l=D,l.flags&2048)try{switch(l.tag){case 0:case 11:case 15:Wi(9,l)}}catch(S){ie(l,l.return,S)}if(l===o){D=null;break e}var x=l.sibling;if(x!==null){x.return=l.return,D=x;break e}D=l.return}}if(W=i,Bt(),it&&typeof it.onPostCommitFiberRoot=="function")try{it.onPostCommitFiberRoot(Di,e)}catch{}r=!0}return r}finally{Q=n,Ue.transition=t}}return!1}function _l(e,t,n){t=Pn(n,t),t=Fu(e,t,1),e=Tt(e,t,1),t=be(),e!==null&&(Fr(e,1,t),Pe(e,t))}function ie(e,t,n){if(e.tag===3)_l(e,e,n);else for(;t!==null;){if(t.tag===3){_l(t,e,n);break}else if(t.tag===1){var r=t.stateNode;if(typeof t.type.getDerivedStateFromError=="function"||typeof r.componentDidCatch=="function"&&(Rt===null||!Rt.has(r))){e=Pn(n,e),e=Eu(t,e,1),t=Tt(t,e,1),e=be(),t!==null&&(Fr(t,1,e),Pe(t,e));break}}t=t.return}}function Rf(e,t,n){var r=e.pingCache;r!==null&&r.delete(t),t=be(),e.pingedLanes|=e.suspendedLanes&n,de===e&&(he&n)===n&&(ce===4||ce===3&&(he&130023424)===he&&500>se()-fo?Yt(e,0):po|=n),Pe(e,t)}function Gu(e,t){t===0&&(e.mode&1?(t=Lr,Lr<<=1,!(Lr&130023424)&&(Lr=4194304)):t=1);var n=be();e=ft(e,t),e!==null&&(Fr(e,t,n),Pe(e,n))}function If(e){var t=e.memoizedState,n=0;t!==null&&(n=t.retryLane),Gu(e,n)}function Df(e,t){var n=0;switch(e.tag){case 13:var r=e.stateNode,i=e.memoizedState;i!==null&&(n=i.retryLane);break;case 19:r=e.stateNode;break;default:throw Error(_(314))}r!==null&&r.delete(t),Gu(e,n)}var Xu;Xu=function(e,t,n){if(e!==null)if(e.memoizedProps!==t.pendingProps||Ee.current)Fe=!0;else{if(!(e.lanes&n)&&!(t.flags&128))return Fe=!1,kf(e,t,n);Fe=!!(e.flags&131072)}else Fe=!1,q&&t.flags&1048576&&eu(t,yi,t.index);switch(t.lanes=0,t.tag){case 2:var r=t.type;ri(e,t),e=t.pendingProps;var i=Cn(t,ye.current);bn(t,n),i=ao(null,t,r,e,i,n);var s=so();return t.flags|=1,typeof i=="object"&&i!==null&&typeof i.render=="function"&&i.$$typeof===void 0?(t.tag=1,t.memoizedState=null,t.updateQueue=null,_e(r)?(s=!0,vi(t)):s=!1,t.memoizedState=i.state!==null&&i.state!==void 0?i.state:null,eo(t),i.updater=Ui,t.stateNode=i,i._reactInternals=t,os(t,r,e,n),t=us(null,t,r,!0,s,n)):(t.tag=0,q&&s&&Ks(t),ke(null,t,i,n),t=t.child),t;case 16:r=t.elementType;e:{switch(ri(e,t),e=t.pendingProps,i=r._init,r=i(r._payload),t.type=r,i=t.tag=Lf(r),e=Ge(r,e),i){case 0:t=cs(null,t,r,e,n);break e;case 1:t=wl(null,t,r,e,n);break e;case 11:t=xl(null,t,r,e,n);break e;case 14:t=yl(null,t,r,Ge(r.type,e),n);break e}throw Error(_(306,r,""))}return t;case 0:return r=t.type,i=t.pendingProps,i=t.elementType===r?i:Ge(r,i),cs(e,t,r,i,n);case 1:return r=t.type,i=t.pendingProps,i=t.elementType===r?i:Ge(r,i),wl(e,t,r,i,n);case 3:e:{if(Ru(t),e===null)throw Error(_(387));r=t.pendingProps,s=t.memoizedState,i=s.element,su(e,t),ki(t,r,null,n);var o=t.memoizedState;if(r=o.element,s.isDehydrated)if(s={element:r,isDehydrated:!1,cache:o.cache,pendingSuspenseBoundaries:o.pendingSuspenseBoundaries,transitions:o.transitions},t.updateQueue.baseState=s,t.memoizedState=s,t.flags&256){i=Pn(Error(_(423)),t),t=jl(e,t,r,n,i);break e}else if(r!==i){i=Pn(Error(_(424)),t),t=jl(e,t,r,n,i);break e}else for(Ie=Pt(t.stateNode.containerInfo.firstChild),De=t,q=!0,Je=null,n=iu(t,null,r,n),t.child=n;n;)n.flags=n.flags&-3|4096,n=n.sibling;else{if(Fn(),r===i){t=ht(e,t,n);break e}ke(e,t,r,n)}t=t.child}return t;case 5:return ou(t),e===null&&is(t),r=t.type,i=t.pendingProps,s=e!==null?e.memoizedProps:null,o=i.children,qa(r,i)?o=null:s!==null&&qa(r,s)&&(t.flags|=32),Tu(e,t),ke(e,t,o,n),t.child;case 6:return e===null&&is(t),null;case 13:return Iu(e,t,n);case 4:return to(t,t.stateNode.containerInfo),r=t.pendingProps,e===null?t.child=En(t,null,r,n):ke(e,t,r,n),t.child;case 11:return r=t.type,i=t.pendingProps,i=t.elementType===r?i:Ge(r,i),xl(e,t,r,i,n);case 7:return ke(e,t,t.pendingProps,n),t.child;case 8:return ke(e,t,t.pendingProps.children,n),t.child;case 12:return ke(e,t,t.pendingProps.children,n),t.child;case 10:e:{if(r=t.type._context,i=t.pendingProps,s=t.memoizedProps,o=i.value,Y(wi,r._currentValue),r._currentValue=o,s!==null)if(et(s.value,o)){if(s.children===i.children&&!Ee.current){t=ht(e,t,n);break e}}else for(s=t.child,s!==null&&(s.return=t);s!==null;){var l=s.dependencies;if(l!==null){o=s.child;for(var c=l.firstContext;c!==null;){if(c.context===r){if(s.tag===1){c=ut(-1,n&-n),c.tag=2;var u=s.updateQueue;if(u!==null){u=u.shared;var v=u.pending;v===null?c.next=c:(c.next=v.next,v.next=c),u.pending=c}}s.lanes|=n,c=s.alternate,c!==null&&(c.lanes|=n),as(s.return,n,t),l.lanes|=n;break}c=c.next}}else if(s.tag===10)o=s.type===t.type?null:s.child;else if(s.tag===18){if(o=s.return,o===null)throw Error(_(341));o.lanes|=n,l=o.alternate,l!==null&&(l.lanes|=n),as(o,n,t),o=s.sibling}else o=s.child;if(o!==null)o.return=s;else for(o=s;o!==null;){if(o===t){o=null;break}if(s=o.sibling,s!==null){s.return=o.return,o=s;break}o=o.return}s=o}ke(e,t,i.children,n),t=t.child}return t;case 9:return i=t.type,r=t.pendingProps.children,bn(t,n),i=We(i),r=r(i),t.flags|=1,ke(e,t,r,n),t.child;case 14:return r=t.type,i=Ge(r,t.pendingProps),i=Ge(r.type,i),yl(e,t,r,i,n);case 15:return _u(e,t,t.type,t.pendingProps,n);case 17:return r=t.type,i=t.pendingProps,i=t.elementType===r?i:Ge(r,i),ri(e,t),t.tag=1,_e(r)?(e=!0,vi(t)):e=!1,bn(t,n),Cu(t,r,i),os(t,r,i,n),us(null,t,r,!0,e,n);case 19:return Du(e,t,n);case 22:return Pu(e,t,n)}throw Error(_(156,t.tag))};function Ju(e,t){return Sc(e,t)}function Af(e,t,n,r){this.tag=e,this.key=n,this.sibling=this.child=this.return=this.stateNode=this.type=this.elementType=null,this.index=0,this.ref=null,this.pendingProps=t,this.dependencies=this.memoizedState=this.updateQueue=this.memoizedProps=null,this.mode=r,this.subtreeFlags=this.flags=0,this.deletions=null,this.childLanes=this.lanes=0,this.alternate=null}function Be(e,t,n,r){return new Af(e,t,n,r)}function vo(e){return e=e.prototype,!(!e||!e.isReactComponent)}function Lf(e){if(typeof e=="function")return vo(e)?1:0;if(e!=null){if(e=e.$$typeof,e===Ds)return 11;if(e===As)return 14}return 2}function Dt(e,t){var n=e.alternate;return n===null?(n=Be(e.tag,t,e.key,e.mode),n.elementType=e.elementType,n.type=e.type,n.stateNode=e.stateNode,n.alternate=e,e.alternate=n):(n.pendingProps=t,n.type=e.type,n.flags=0,n.subtreeFlags=0,n.deletions=null),n.flags=e.flags&14680064,n.childLanes=e.childLanes,n.lanes=e.lanes,n.child=e.child,n.memoizedProps=e.memoizedProps,n.memoizedState=e.memoizedState,n.updateQueue=e.updateQueue,t=e.dependencies,n.dependencies=t===null?null:{lanes:t.lanes,firstContext:t.firstContext},n.sibling=e.sibling,n.index=e.index,n.ref=e.ref,n}function si(e,t,n,r,i,s){var o=2;if(r=e,typeof e=="function")vo(e)&&(o=1);else if(typeof e=="string")o=5;else e:switch(e){case ln:return Gt(n.children,i,s,t);case Is:o=8,i|=8;break;case Pa:return e=Be(12,n,t,i|2),e.elementType=Pa,e.lanes=s,e;case Ta:return e=Be(13,n,t,i),e.elementType=Ta,e.lanes=s,e;case Ra:return e=Be(19,n,t,i),e.elementType=Ra,e.lanes=s,e;case oc:return Hi(n,i,s,t);default:if(typeof e=="object"&&e!==null)switch(e.$$typeof){case ac:o=10;break e;case sc:o=9;break e;case Ds:o=11;break e;case As:o=14;break e;case jt:o=16,r=null;break e}throw Error(_(130,e==null?e:typeof e,""))}return t=Be(o,n,t,i),t.elementType=e,t.type=r,t.lanes=s,t}function Gt(e,t,n,r){return e=Be(7,e,r,t),e.lanes=n,e}function Hi(e,t,n,r){return e=Be(22,e,r,t),e.elementType=oc,e.lanes=n,e.stateNode={isHidden:!1},e}function za(e,t,n){return e=Be(6,e,null,t),e.lanes=n,e}function Ca(e,t,n){return t=Be(4,e.children!==null?e.children:[],e.key,t),t.lanes=n,t.stateNode={containerInfo:e.containerInfo,pendingChildren:null,implementation:e.implementation},t}function $f(e,t,n,r,i){this.tag=t,this.containerInfo=e,this.finishedWork=this.pingCache=this.current=this.pendingChildren=null,this.timeoutHandle=-1,this.callbackNode=this.pendingContext=this.context=null,this.callbackPriority=0,this.eventTimes=oa(0),this.expirationTimes=oa(-1),this.entangledLanes=this.finishedLanes=this.mutableReadLanes=this.expiredLanes=this.pingedLanes=this.suspendedLanes=this.pendingLanes=0,this.entanglements=oa(0),this.identifierPrefix=r,this.onRecoverableError=i,this.mutableSourceEagerHydrationData=null}function xo(e,t,n,r,i,s,o,l,c){return e=new $f(e,t,n,l,c),t===1?(t=1,s===!0&&(t|=8)):t=0,s=Be(3,null,null,t),e.current=s,s.stateNode=e,s.memoizedState={element:r,isDehydrated:n,cache:null,transitions:null,pendingSuspenseBoundaries:null},eo(s),e}function Of(e,t,n){var r=3<arguments.length&&arguments[3]!==void 0?arguments[3]:null;return{$$typeof:on,key:r==null?null:""+r,children:e,containerInfo:t,implementation:n}}function Zu(e){if(!e)return $t;e=e._reactInternals;e:{if(nn(e)!==e||e.tag!==1)throw Error(_(170));var t=e;do{switch(t.tag){case 3:t=t.stateNode.context;break e;case 1:if(_e(t.type)){t=t.stateNode.__reactInternalMemoizedMergedChildContext;break e}}t=t.return}while(t!==null);throw Error(_(171))}if(e.tag===1){var n=e.type;if(_e(n))return Zc(e,n,t)}return t}function qu(e,t,n,r,i,s,o,l,c){return e=xo(n,r,!0,e,i,s,o,l,c),e.context=Zu(null),n=e.current,r=be(),i=It(n),s=ut(r,i),s.callback=t??null,Tt(n,s,i),e.current.lanes=i,Fr(e,i,r),Pe(e,r),e}function Qi(e,t,n,r){var i=t.current,s=be(),o=It(i);return n=Zu(n),t.context===null?t.context=n:t.pendingContext=n,t=ut(s,o),t.payload={element:e},r=r===void 0?null:r,r!==null&&(t.callback=r),e=Tt(i,t,o),e!==null&&(qe(e,i,o,s),ei(e,i,o)),o}function _i(e){if(e=e.current,!e.child)return null;switch(e.child.tag){case 5:return e.child.stateNode;default:return e.child.stateNode}}function Pl(e,t){if(e=e.memoizedState,e!==null&&e.dehydrated!==null){var n=e.retryLane;e.retryLane=n!==0&&n<t?n:t}}function yo(e,t){Pl(e,t),(e=e.alternate)&&Pl(e,t)}function Mf(){return null}var ed=typeof reportError=="function"?reportError:function(e){console.error(e)};function wo(e){this._internalRoot=e}Ki.prototype.render=wo.prototype.render=function(e){var t=this._internalRoot;if(t===null)throw Error(_(409));Qi(e,t,null,null)};Ki.prototype.unmount=wo.prototype.unmount=function(){var e=this._internalRoot;if(e!==null){this._internalRoot=null;var t=e.containerInfo;en(function(){Qi(null,e,null,null)}),t[pt]=null}};function Ki(e){this._internalRoot=e}Ki.prototype.unstable_scheduleHydration=function(e){if(e){var t=Pc();e={blockedOn:null,target:e,priority:t};for(var n=0;n<bt.length&&t!==0&&t<bt[n].priority;n++);bt.splice(n,0,e),n===0&&Rc(e)}};function jo(e){return!(!e||e.nodeType!==1&&e.nodeType!==9&&e.nodeType!==11)}function Yi(e){return!(!e||e.nodeType!==1&&e.nodeType!==9&&e.nodeType!==11&&(e.nodeType!==8||e.nodeValue!==" react-mount-point-unstable "))}function Tl(){}function Bf(e,t,n,r,i){if(i){if(typeof r=="function"){var s=r;r=function(){var u=_i(o);s.call(u)}}var o=qu(t,r,e,0,null,!1,!1,"",Tl);return e._reactRootContainer=o,e[pt]=o.current,gr(e.nodeType===8?e.parentNode:e),en(),o}for(;i=e.lastChild;)e.removeChild(i);if(typeof r=="function"){var l=r;r=function(){var u=_i(c);l.call(u)}}var c=xo(e,0,!1,null,null,!1,!1,"",Tl);return e._reactRootContainer=c,e[pt]=c.current,gr(e.nodeType===8?e.parentNode:e),en(function(){Qi(t,c,n,r)}),c}function Gi(e,t,n,r,i){var s=n._reactRootContainer;if(s){var o=s;if(typeof i=="function"){var l=i;i=function(){var c=_i(o);l.call(c)}}Qi(t,o,e,i)}else o=Bf(n,t,e,i,r);return _i(o)}Ec=function(e){switch(e.tag){case 3:var t=e.stateNode;if(t.current.memoizedState.isDehydrated){var n=Jn(t.pendingLanes);n!==0&&(Os(t,n|1),Pe(t,se()),!(W&6)&&(Tn=se()+500,Bt()))}break;case 13:en(function(){var r=ft(e,1);if(r!==null){var i=be();qe(r,e,1,i)}}),yo(e,1)}};Ms=function(e){if(e.tag===13){var t=ft(e,134217728);if(t!==null){var n=be();qe(t,e,134217728,n)}yo(e,134217728)}};_c=function(e){if(e.tag===13){var t=It(e),n=ft(e,t);if(n!==null){var r=be();qe(n,e,t,r)}yo(e,t)}};Pc=function(){return Q};Tc=function(e,t){var n=Q;try{return Q=e,t()}finally{Q=n}};Wa=function(e,t,n){switch(t){case"input":if(Aa(e,n),t=n.name,n.type==="radio"&&t!=null){for(n=e;n.parentNode;)n=n.parentNode;for(n=n.querySelectorAll("input[name="+JSON.stringify(""+t)+'][type="radio"]'),t=0;t<n.length;t++){var r=n[t];if(r!==e&&r.form===e.form){var i=Oi(r);if(!i)throw Error(_(90));cc(r),Aa(r,i)}}}break;case"textarea":dc(e,n);break;case"select":t=n.value,t!=null&&yn(e,!!n.multiple,t,!1)}};xc=ho;yc=en;var Uf={usingClientEntryPoint:!1,Events:[_r,pn,Oi,gc,vc,ho]},Yn={findFiberByHostInstance:Ht,bundleType:0,version:"18.3.1",rendererPackageName:"react-dom"},Wf={bundleType:Yn.bundleType,version:Yn.version,rendererPackageName:Yn.rendererPackageName,rendererConfig:Yn.rendererConfig,overrideHookState:null,overrideHookStateDeletePath:null,overrideHookStateRenamePath:null,overrideProps:null,overridePropsDeletePath:null,overridePropsRenamePath:null,setErrorHandler:null,setSuspenseHandler:null,scheduleUpdate:null,currentDispatcherRef:mt.ReactCurrentDispatcher,findHostInstanceByFiber:function(e){return e=kc(e),e===null?null:e.stateNode},findFiberByHostInstance:Yn.findFiberByHostInstance||Mf,findHostInstancesForRefresh:null,scheduleRefresh:null,scheduleRoot:null,setRefreshHandler:null,getCurrentFiber:null,reconcilerVersion:"18.3.1-next-f1338f8080-20240426"};if(typeof __REACT_DEVTOOLS_GLOBAL_HOOK__<"u"){var Yr=__REACT_DEVTOOLS_GLOBAL_HOOK__;if(!Yr.isDisabled&&Yr.supportsFiber)try{Di=Yr.inject(Wf),it=Yr}catch{}}Le.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED=Uf;Le.createPortal=function(e,t){var n=2<arguments.length&&arguments[2]!==void 0?arguments[2]:null;if(!jo(t))throw Error(_(200));return Of(e,t,null,n)};Le.createRoot=function(e,t){if(!jo(e))throw Error(_(299));var n=!1,r="",i=ed;return t!=null&&(t.unstable_strictMode===!0&&(n=!0),t.identifierPrefix!==void 0&&(r=t.identifierPrefix),t.onRecoverableError!==void 0&&(i=t.onRecoverableError)),t=xo(e,1,!1,null,null,n,!1,r,i),e[pt]=t.current,gr(e.nodeType===8?e.parentNode:e),new wo(t)};Le.findDOMNode=function(e){if(e==null)return null;if(e.nodeType===1)return e;var t=e._reactInternals;if(t===void 0)throw typeof e.render=="function"?Error(_(188)):(e=Object.keys(e).join(","),Error(_(268,e)));return e=kc(t),e=e===null?null:e.stateNode,e};Le.flushSync=function(e){return en(e)};Le.hydrate=function(e,t,n){if(!Yi(t))throw Error(_(200));return Gi(null,e,t,!0,n)};Le.hydrateRoot=function(e,t,n){if(!jo(e))throw Error(_(405));var r=n!=null&&n.hydratedSources||null,i=!1,s="",o=ed;if(n!=null&&(n.unstable_strictMode===!0&&(i=!0),n.identifierPrefix!==void 0&&(s=n.identifierPrefix),n.onRecoverableError!==void 0&&(o=n.onRecoverableError)),t=qu(t,null,e,1,n??null,i,!1,s,o),e[pt]=t.current,gr(e),r)for(e=0;e<r.length;e++)n=r[e],i=n._getVersion,i=i(n._source),t.mutableSourceEagerHydrationData==null?t.mutableSourceEagerHydrationData=[n,i]:t.mutableSourceEagerHydrationData.push(n,i);return new Ki(t)};Le.render=function(e,t,n){if(!Yi(t))throw Error(_(200));return Gi(null,e,t,!1,n)};Le.unmountComponentAtNode=function(e){if(!Yi(e))throw Error(_(40));return e._reactRootContainer?(en(function(){Gi(null,null,e,!1,function(){e._reactRootContainer=null,e[pt]=null})}),!0):!1};Le.unstable_batchedUpdates=ho;Le.unstable_renderSubtreeIntoContainer=function(e,t,n,r){if(!Yi(n))throw Error(_(200));if(e==null||e._reactInternals===void 0)throw Error(_(38));return Gi(e,t,n,!1,r)};Le.version="18.3.1-next-f1338f8080-20240426";function td(){if(!(typeof __REACT_DEVTOOLS_GLOBAL_HOOK__>"u"||typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE!="function"))try{__REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(td)}catch(e){console.error(e)}}td(),tc.exports=Le;var Vf=tc.exports,Rl=Vf;Ea.createRoot=Rl.createRoot,Ea.hydrateRoot=Rl.hydrateRoot;/**
 * @remix-run/router v1.23.2
 *
 * Copyright (c) Remix Software Inc.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE.md file in the root directory of this source tree.
 *
 * @license MIT
 */function Nr(){return Nr=Object.assign?Object.assign.bind():function(e){for(var t=1;t<arguments.length;t++){var n=arguments[t];for(var r in n)Object.prototype.hasOwnProperty.call(n,r)&&(e[r]=n[r])}return e},Nr.apply(this,arguments)}var Ct;(function(e){e.Pop="POP",e.Push="PUSH",e.Replace="REPLACE"})(Ct||(Ct={}));const Il="popstate";function Hf(e){e===void 0&&(e={});function t(r,i){let{pathname:s,search:o,hash:l}=r.location;return ks("",{pathname:s,search:o,hash:l},i.state&&i.state.usr||null,i.state&&i.state.key||"default")}function n(r,i){return typeof i=="string"?i:Pi(i)}return Kf(t,n,null,e)}function ne(e,t){if(e===!1||e===null||typeof e>"u")throw new Error(t)}function ko(e,t){if(!e){typeof console<"u"&&console.warn(t);try{throw new Error(t)}catch{}}}function Qf(){return Math.random().toString(36).substr(2,8)}function Dl(e,t){return{usr:e.state,key:e.key,idx:t}}function ks(e,t,n,r){return n===void 0&&(n=null),Nr({pathname:typeof e=="string"?e:e.pathname,search:"",hash:""},typeof t=="string"?Ln(t):t,{state:n,key:t&&t.key||r||Qf()})}function Pi(e){let{pathname:t="/",search:n="",hash:r=""}=e;return n&&n!=="?"&&(t+=n.charAt(0)==="?"?n:"?"+n),r&&r!=="#"&&(t+=r.charAt(0)==="#"?r:"#"+r),t}function Ln(e){let t={};if(e){let n=e.indexOf("#");n>=0&&(t.hash=e.substr(n),e=e.substr(0,n));let r=e.indexOf("?");r>=0&&(t.search=e.substr(r),e=e.substr(0,r)),e&&(t.pathname=e)}return t}function Kf(e,t,n,r){r===void 0&&(r={});let{window:i=document.defaultView,v5Compat:s=!1}=r,o=i.history,l=Ct.Pop,c=null,u=v();u==null&&(u=0,o.replaceState(Nr({},o.state,{idx:u}),""));function v(){return(o.state||{idx:null}).idx}function f(){l=Ct.Pop;let E=v(),m=E==null?null:E-u;u=E,c&&c({action:l,location:j.location,delta:m})}function h(E,m){l=Ct.Push;let p=ks(j.location,E,m);u=v()+1;let d=Dl(p,u),x=j.createHref(p);try{o.pushState(d,"",x)}catch(S){if(S instanceof DOMException&&S.name==="DataCloneError")throw S;i.location.assign(x)}s&&c&&c({action:l,location:j.location,delta:1})}function w(E,m){l=Ct.Replace;let p=ks(j.location,E,m);u=v();let d=Dl(p,u),x=j.createHref(p);o.replaceState(d,"",x),s&&c&&c({action:l,location:j.location,delta:0})}function k(E){let m=i.location.origin!=="null"?i.location.origin:i.location.href,p=typeof E=="string"?E:Pi(E);return p=p.replace(/ $/,"%20"),ne(m,"No window.location.(origin|href) available to create URL for href: "+p),new URL(p,m)}let j={get action(){return l},get location(){return e(i,o)},listen(E){if(c)throw new Error("A history only accepts one active listener");return i.addEventListener(Il,f),c=E,()=>{i.removeEventListener(Il,f),c=null}},createHref(E){return t(i,E)},createURL:k,encodeLocation(E){let m=k(E);return{pathname:m.pathname,search:m.search,hash:m.hash}},push:h,replace:w,go(E){return o.go(E)}};return j}var Al;(function(e){e.data="data",e.deferred="deferred",e.redirect="redirect",e.error="error"})(Al||(Al={}));function Yf(e,t,n){return n===void 0&&(n="/"),Gf(e,t,n)}function Gf(e,t,n,r){let i=typeof t=="string"?Ln(t):t,s=Rn(i.pathname||"/",n);if(s==null)return null;let o=nd(e);Xf(o);let l=null;for(let c=0;l==null&&c<o.length;++c){let u=oh(s);l=ah(o[c],u)}return l}function nd(e,t,n,r){t===void 0&&(t=[]),n===void 0&&(n=[]),r===void 0&&(r="");let i=(s,o,l)=>{let c={relativePath:l===void 0?s.path||"":l,caseSensitive:s.caseSensitive===!0,childrenIndex:o,route:s};c.relativePath.startsWith("/")&&(ne(c.relativePath.startsWith(r),'Absolute route path "'+c.relativePath+'" nested under path '+('"'+r+'" is not valid. An absolute child route path ')+"must start with the combined path of all its parent routes."),c.relativePath=c.relativePath.slice(r.length));let u=At([r,c.relativePath]),v=n.concat(c);s.children&&s.children.length>0&&(ne(s.index!==!0,"Index routes must not have child routes. Please remove "+('all child routes from route path "'+u+'".')),nd(s.children,t,v,u)),!(s.path==null&&!s.index)&&t.push({path:u,score:rh(u,s.index),routesMeta:v})};return e.forEach((s,o)=>{var l;if(s.path===""||!((l=s.path)!=null&&l.includes("?")))i(s,o);else for(let c of rd(s.path))i(s,o,c)}),t}function rd(e){let t=e.split("/");if(t.length===0)return[];let[n,...r]=t,i=n.endsWith("?"),s=n.replace(/\?$/,"");if(r.length===0)return i?[s,""]:[s];let o=rd(r.join("/")),l=[];return l.push(...o.map(c=>c===""?s:[s,c].join("/"))),i&&l.push(...o),l.map(c=>e.startsWith("/")&&c===""?"/":c)}function Xf(e){e.sort((t,n)=>t.score!==n.score?n.score-t.score:ih(t.routesMeta.map(r=>r.childrenIndex),n.routesMeta.map(r=>r.childrenIndex)))}const Jf=/^:[\w-]+$/,Zf=3,qf=2,eh=1,th=10,nh=-2,Ll=e=>e==="*";function rh(e,t){let n=e.split("/"),r=n.length;return n.some(Ll)&&(r+=nh),t&&(r+=qf),n.filter(i=>!Ll(i)).reduce((i,s)=>i+(Jf.test(s)?Zf:s===""?eh:th),r)}function ih(e,t){return e.length===t.length&&e.slice(0,-1).every((r,i)=>r===t[i])?e[e.length-1]-t[t.length-1]:0}function ah(e,t,n){let{routesMeta:r}=e,i={},s="/",o=[];for(let l=0;l<r.length;++l){let c=r[l],u=l===r.length-1,v=s==="/"?t:t.slice(s.length)||"/",f=bs({path:c.relativePath,caseSensitive:c.caseSensitive,end:u},v),h=c.route;if(!f)return null;Object.assign(i,f.params),o.push({params:i,pathname:At([s,f.pathname]),pathnameBase:ph(At([s,f.pathnameBase])),route:h}),f.pathnameBase!=="/"&&(s=At([s,f.pathnameBase]))}return o}function bs(e,t){typeof e=="string"&&(e={path:e,caseSensitive:!1,end:!0});let[n,r]=sh(e.path,e.caseSensitive,e.end),i=t.match(n);if(!i)return null;let s=i[0],o=s.replace(/(.)\/+$/,"$1"),l=i.slice(1);return{params:r.reduce((u,v,f)=>{let{paramName:h,isOptional:w}=v;if(h==="*"){let j=l[f]||"";o=s.slice(0,s.length-j.length).replace(/(.)\/+$/,"$1")}const k=l[f];return w&&!k?u[h]=void 0:u[h]=(k||"").replace(/%2F/g,"/"),u},{}),pathname:s,pathnameBase:o,pattern:e}}function sh(e,t,n){t===void 0&&(t=!1),n===void 0&&(n=!0),ko(e==="*"||!e.endsWith("*")||e.endsWith("/*"),'Route path "'+e+'" will be treated as if it were '+('"'+e.replace(/\*$/,"/*")+'" because the `*` character must ')+"always follow a `/` in the pattern. To get rid of this warning, "+('please change the route path to "'+e.replace(/\*$/,"/*")+'".'));let r=[],i="^"+e.replace(/\/*\*?$/,"").replace(/^\/*/,"/").replace(/[\\.*+^${}|()[\]]/g,"\\$&").replace(/\/:([\w-]+)(\?)?/g,(o,l,c)=>(r.push({paramName:l,isOptional:c!=null}),c?"/?([^\\/]+)?":"/([^\\/]+)"));return e.endsWith("*")?(r.push({paramName:"*"}),i+=e==="*"||e==="/*"?"(.*)$":"(?:\\/(.+)|\\/*)$"):n?i+="\\/*$":e!==""&&e!=="/"&&(i+="(?:(?=\\/|$))"),[new RegExp(i,t?void 0:"i"),r]}function oh(e){try{return e.split("/").map(t=>decodeURIComponent(t).replace(/\//g,"%2F")).join("/")}catch(t){return ko(!1,'The URL path "'+e+'" could not be decoded because it is is a malformed URL segment. This is probably due to a bad percent '+("encoding ("+t+").")),e}}function Rn(e,t){if(t==="/")return e;if(!e.toLowerCase().startsWith(t.toLowerCase()))return null;let n=t.endsWith("/")?t.length-1:t.length,r=e.charAt(n);return r&&r!=="/"?null:e.slice(n)||"/"}const lh=/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i,ch=e=>lh.test(e);function uh(e,t){t===void 0&&(t="/");let{pathname:n,search:r="",hash:i=""}=typeof e=="string"?Ln(e):e,s;if(n)if(ch(n))s=n;else{if(n.includes("//")){let o=n;n=n.replace(/\/\/+/g,"/"),ko(!1,"Pathnames cannot have embedded double slashes - normalizing "+(o+" -> "+n))}n.startsWith("/")?s=$l(n.substring(1),"/"):s=$l(n,t)}else s=t;return{pathname:s,search:fh(r),hash:hh(i)}}function $l(e,t){let n=t.replace(/\/+$/,"").split("/");return e.split("/").forEach(i=>{i===".."?n.length>1&&n.pop():i!=="."&&n.push(i)}),n.length>1?n.join("/"):"/"}function Fa(e,t,n,r){return"Cannot include a '"+e+"' character in a manually specified "+("`to."+t+"` field ["+JSON.stringify(r)+"].  Please separate it out to the ")+("`to."+n+"` field. Alternatively you may provide the full path as ")+'a string in <Link to="..."> and the router will parse it for you.'}function dh(e){return e.filter((t,n)=>n===0||t.route.path&&t.route.path.length>0)}function bo(e,t){let n=dh(e);return t?n.map((r,i)=>i===n.length-1?r.pathname:r.pathnameBase):n.map(r=>r.pathnameBase)}function So(e,t,n,r){r===void 0&&(r=!1);let i;typeof e=="string"?i=Ln(e):(i=Nr({},e),ne(!i.pathname||!i.pathname.includes("?"),Fa("?","pathname","search",i)),ne(!i.pathname||!i.pathname.includes("#"),Fa("#","pathname","hash",i)),ne(!i.search||!i.search.includes("#"),Fa("#","search","hash",i)));let s=e===""||i.pathname==="",o=s?"/":i.pathname,l;if(o==null)l=n;else{let f=t.length-1;if(!r&&o.startsWith("..")){let h=o.split("/");for(;h[0]==="..";)h.shift(),f-=1;i.pathname=h.join("/")}l=f>=0?t[f]:"/"}let c=uh(i,l),u=o&&o!=="/"&&o.endsWith("/"),v=(s||o===".")&&n.endsWith("/");return!c.pathname.endsWith("/")&&(u||v)&&(c.pathname+="/"),c}const At=e=>e.join("/").replace(/\/\/+/g,"/"),ph=e=>e.replace(/\/+$/,"").replace(/^\/*/,"/"),fh=e=>!e||e==="?"?"":e.startsWith("?")?e:"?"+e,hh=e=>!e||e==="#"?"":e.startsWith("#")?e:"#"+e;function mh(e){return e!=null&&typeof e.status=="number"&&typeof e.statusText=="string"&&typeof e.internal=="boolean"&&"data"in e}const id=["post","put","patch","delete"];new Set(id);const gh=["get",...id];new Set(gh);/**
 * React Router v6.30.3
 *
 * Copyright (c) Remix Software Inc.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE.md file in the root directory of this source tree.
 *
 * @license MIT
 */function zr(){return zr=Object.assign?Object.assign.bind():function(e){for(var t=1;t<arguments.length;t++){var n=arguments[t];for(var r in n)Object.prototype.hasOwnProperty.call(n,r)&&(e[r]=n[r])}return e},zr.apply(this,arguments)}const Xi=g.createContext(null),ad=g.createContext(null),gt=g.createContext(null),Ji=g.createContext(null),vt=g.createContext({outlet:null,matches:[],isDataRoute:!1}),sd=g.createContext(null);function vh(e,t){let{relative:n}=t===void 0?{}:t;$n()||ne(!1);let{basename:r,navigator:i}=g.useContext(gt),{hash:s,pathname:o,search:l}=Zi(e,{relative:n}),c=o;return r!=="/"&&(c=o==="/"?r:At([r,o])),i.createHref({pathname:c,search:l,hash:s})}function $n(){return g.useContext(Ji)!=null}function On(){return $n()||ne(!1),g.useContext(Ji).location}function od(e){g.useContext(gt).static||g.useLayoutEffect(e)}function Te(){let{isDataRoute:e}=g.useContext(vt);return e?Th():xh()}function xh(){$n()||ne(!1);let e=g.useContext(Xi),{basename:t,future:n,navigator:r}=g.useContext(gt),{matches:i}=g.useContext(vt),{pathname:s}=On(),o=JSON.stringify(bo(i,n.v7_relativeSplatPath)),l=g.useRef(!1);return od(()=>{l.current=!0}),g.useCallback(function(u,v){if(v===void 0&&(v={}),!l.current)return;if(typeof u=="number"){r.go(u);return}let f=So(u,JSON.parse(o),s,v.relative==="path");e==null&&t!=="/"&&(f.pathname=f.pathname==="/"?t:At([t,f.pathname])),(v.replace?r.replace:r.push)(f,v.state,v)},[t,r,o,s,e])}const yh=g.createContext(null);function wh(e){let t=g.useContext(vt).outlet;return t&&g.createElement(yh.Provider,{value:e},t)}function Zi(e,t){let{relative:n}=t===void 0?{}:t,{future:r}=g.useContext(gt),{matches:i}=g.useContext(vt),{pathname:s}=On(),o=JSON.stringify(bo(i,r.v7_relativeSplatPath));return g.useMemo(()=>So(e,JSON.parse(o),s,n==="path"),[e,o,s,n])}function jh(e,t){return kh(e,t)}function kh(e,t,n,r){$n()||ne(!1);let{navigator:i}=g.useContext(gt),{matches:s}=g.useContext(vt),o=s[s.length-1],l=o?o.params:{};o&&o.pathname;let c=o?o.pathnameBase:"/";o&&o.route;let u=On(),v;if(t){var f;let E=typeof t=="string"?Ln(t):t;c==="/"||(f=E.pathname)!=null&&f.startsWith(c)||ne(!1),v=E}else v=u;let h=v.pathname||"/",w=h;if(c!=="/"){let E=c.replace(/^\//,"").split("/");w="/"+h.replace(/^\//,"").split("/").slice(E.length).join("/")}let k=Yf(e,{pathname:w}),j=Ch(k&&k.map(E=>Object.assign({},E,{params:Object.assign({},l,E.params),pathname:At([c,i.encodeLocation?i.encodeLocation(E.pathname).pathname:E.pathname]),pathnameBase:E.pathnameBase==="/"?c:At([c,i.encodeLocation?i.encodeLocation(E.pathnameBase).pathname:E.pathnameBase])})),s,n,r);return t&&j?g.createElement(Ji.Provider,{value:{location:zr({pathname:"/",search:"",hash:"",state:null,key:"default"},v),navigationType:Ct.Pop}},j):j}function bh(){let e=Ph(),t=mh(e)?e.status+" "+e.statusText:e instanceof Error?e.message:JSON.stringify(e),n=e instanceof Error?e.stack:null,i={padding:"0.5rem",backgroundColor:"rgba(200,200,200, 0.5)"};return g.createElement(g.Fragment,null,g.createElement("h2",null,"Unexpected Application Error!"),g.createElement("h3",{style:{fontStyle:"italic"}},t),n?g.createElement("pre",{style:i},n):null,null)}const Sh=g.createElement(bh,null);class Nh extends g.Component{constructor(t){super(t),this.state={location:t.location,revalidation:t.revalidation,error:t.error}}static getDerivedStateFromError(t){return{error:t}}static getDerivedStateFromProps(t,n){return n.location!==t.location||n.revalidation!=="idle"&&t.revalidation==="idle"?{error:t.error,location:t.location,revalidation:t.revalidation}:{error:t.error!==void 0?t.error:n.error,location:n.location,revalidation:t.revalidation||n.revalidation}}componentDidCatch(t,n){console.error("React Router caught the following error during render",t,n)}render(){return this.state.error!==void 0?g.createElement(vt.Provider,{value:this.props.routeContext},g.createElement(sd.Provider,{value:this.state.error,children:this.props.component})):this.props.children}}function zh(e){let{routeContext:t,match:n,children:r}=e,i=g.useContext(Xi);return i&&i.static&&i.staticContext&&(n.route.errorElement||n.route.ErrorBoundary)&&(i.staticContext._deepestRenderedBoundaryId=n.route.id),g.createElement(vt.Provider,{value:t},r)}function Ch(e,t,n,r){var i;if(t===void 0&&(t=[]),n===void 0&&(n=null),r===void 0&&(r=null),e==null){var s;if(!n)return null;if(n.errors)e=n.matches;else if((s=r)!=null&&s.v7_partialHydration&&t.length===0&&!n.initialized&&n.matches.length>0)e=n.matches;else return null}let o=e,l=(i=n)==null?void 0:i.errors;if(l!=null){let v=o.findIndex(f=>f.route.id&&(l==null?void 0:l[f.route.id])!==void 0);v>=0||ne(!1),o=o.slice(0,Math.min(o.length,v+1))}let c=!1,u=-1;if(n&&r&&r.v7_partialHydration)for(let v=0;v<o.length;v++){let f=o[v];if((f.route.HydrateFallback||f.route.hydrateFallbackElement)&&(u=v),f.route.id){let{loaderData:h,errors:w}=n,k=f.route.loader&&h[f.route.id]===void 0&&(!w||w[f.route.id]===void 0);if(f.route.lazy||k){c=!0,u>=0?o=o.slice(0,u+1):o=[o[0]];break}}}return o.reduceRight((v,f,h)=>{let w,k=!1,j=null,E=null;n&&(w=l&&f.route.id?l[f.route.id]:void 0,j=f.route.errorElement||Sh,c&&(u<0&&h===0?(Rh("route-fallback"),k=!0,E=null):u===h&&(k=!0,E=f.route.hydrateFallbackElement||null)));let m=t.concat(o.slice(0,h+1)),p=()=>{let d;return w?d=j:k?d=E:f.route.Component?d=g.createElement(f.route.Component,null):f.route.element?d=f.route.element:d=v,g.createElement(zh,{match:f,routeContext:{outlet:v,matches:m,isDataRoute:n!=null},children:d})};return n&&(f.route.ErrorBoundary||f.route.errorElement||h===0)?g.createElement(Nh,{location:n.location,revalidation:n.revalidation,component:j,error:w,children:p(),routeContext:{outlet:null,matches:m,isDataRoute:!0}}):p()},null)}var ld=function(e){return e.UseBlocker="useBlocker",e.UseRevalidator="useRevalidator",e.UseNavigateStable="useNavigate",e}(ld||{}),cd=function(e){return e.UseBlocker="useBlocker",e.UseLoaderData="useLoaderData",e.UseActionData="useActionData",e.UseRouteError="useRouteError",e.UseNavigation="useNavigation",e.UseRouteLoaderData="useRouteLoaderData",e.UseMatches="useMatches",e.UseRevalidator="useRevalidator",e.UseNavigateStable="useNavigate",e.UseRouteId="useRouteId",e}(cd||{});function Fh(e){let t=g.useContext(Xi);return t||ne(!1),t}function Eh(e){let t=g.useContext(ad);return t||ne(!1),t}function _h(e){let t=g.useContext(vt);return t||ne(!1),t}function ud(e){let t=_h(),n=t.matches[t.matches.length-1];return n.route.id||ne(!1),n.route.id}function Ph(){var e;let t=g.useContext(sd),n=Eh(),r=ud();return t!==void 0?t:(e=n.errors)==null?void 0:e[r]}function Th(){let{router:e}=Fh(ld.UseNavigateStable),t=ud(cd.UseNavigateStable),n=g.useRef(!1);return od(()=>{n.current=!0}),g.useCallback(function(i,s){s===void 0&&(s={}),n.current&&(typeof i=="number"?e.navigate(i):e.navigate(i,zr({fromRouteId:t},s)))},[e,t])}const Ol={};function Rh(e,t,n){Ol[e]||(Ol[e]=!0)}function Ih(e,t){e==null||e.v7_startTransition,e==null||e.v7_relativeSplatPath}function Dh(e){let{to:t,replace:n,state:r,relative:i}=e;$n()||ne(!1);let{future:s,static:o}=g.useContext(gt),{matches:l}=g.useContext(vt),{pathname:c}=On(),u=Te(),v=So(t,bo(l,s.v7_relativeSplatPath),c,i==="path"),f=JSON.stringify(v);return g.useEffect(()=>u(JSON.parse(f),{replace:n,state:r,relative:i}),[u,f,i,n,r]),null}function Ah(e){return wh(e.context)}function je(e){ne(!1)}function Lh(e){let{basename:t="/",children:n=null,location:r,navigationType:i=Ct.Pop,navigator:s,static:o=!1,future:l}=e;$n()&&ne(!1);let c=t.replace(/^\/*/,"/"),u=g.useMemo(()=>({basename:c,navigator:s,static:o,future:zr({v7_relativeSplatPath:!1},l)}),[c,l,s,o]);typeof r=="string"&&(r=Ln(r));let{pathname:v="/",search:f="",hash:h="",state:w=null,key:k="default"}=r,j=g.useMemo(()=>{let E=Rn(v,c);return E==null?null:{location:{pathname:E,search:f,hash:h,state:w,key:k},navigationType:i}},[c,v,f,h,w,k,i]);return j==null?null:g.createElement(gt.Provider,{value:u},g.createElement(Ji.Provider,{children:n,value:j}))}function $h(e){let{children:t,location:n}=e;return jh(Ss(t),n)}new Promise(()=>{});function Ss(e,t){t===void 0&&(t=[]);let n=[];return g.Children.forEach(e,(r,i)=>{if(!g.isValidElement(r))return;let s=[...t,i];if(r.type===g.Fragment){n.push.apply(n,Ss(r.props.children,s));return}r.type!==je&&ne(!1),!r.props.index||!r.props.children||ne(!1);let o={id:r.props.id||s.join("-"),caseSensitive:r.props.caseSensitive,element:r.props.element,Component:r.props.Component,index:r.props.index,path:r.props.path,loader:r.props.loader,action:r.props.action,errorElement:r.props.errorElement,ErrorBoundary:r.props.ErrorBoundary,hasErrorBoundary:r.props.ErrorBoundary!=null||r.props.errorElement!=null,shouldRevalidate:r.props.shouldRevalidate,handle:r.props.handle,lazy:r.props.lazy};r.props.children&&(o.children=Ss(r.props.children,s)),n.push(o)}),n}/**
 * React Router DOM v6.30.3
 *
 * Copyright (c) Remix Software Inc.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE.md file in the root directory of this source tree.
 *
 * @license MIT
 */function Ti(){return Ti=Object.assign?Object.assign.bind():function(e){for(var t=1;t<arguments.length;t++){var n=arguments[t];for(var r in n)Object.prototype.hasOwnProperty.call(n,r)&&(e[r]=n[r])}return e},Ti.apply(this,arguments)}function dd(e,t){if(e==null)return{};var n={},r=Object.keys(e),i,s;for(s=0;s<r.length;s++)i=r[s],!(t.indexOf(i)>=0)&&(n[i]=e[i]);return n}function Oh(e){return!!(e.metaKey||e.altKey||e.ctrlKey||e.shiftKey)}function Mh(e,t){return e.button===0&&(!t||t==="_self")&&!Oh(e)}const Bh=["onClick","relative","reloadDocument","replace","state","target","to","preventScrollReset","viewTransition"],Uh=["aria-current","caseSensitive","className","end","style","to","viewTransition","children"],Wh="6";try{window.__reactRouterVersion=Wh}catch{}const Vh=g.createContext({isTransitioning:!1}),Hh="startTransition",Ml=Td[Hh];function Qh(e){let{basename:t,children:n,future:r,window:i}=e,s=g.useRef();s.current==null&&(s.current=Hf({window:i,v5Compat:!0}));let o=s.current,[l,c]=g.useState({action:o.action,location:o.location}),{v7_startTransition:u}=r||{},v=g.useCallback(f=>{u&&Ml?Ml(()=>c(f)):c(f)},[c,u]);return g.useLayoutEffect(()=>o.listen(v),[o,v]),g.useEffect(()=>Ih(r),[r]),g.createElement(Lh,{basename:t,children:n,location:l.location,navigationType:l.action,navigator:o,future:r})}const Kh=typeof window<"u"&&typeof window.document<"u"&&typeof window.document.createElement<"u",Yh=/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i,Gh=g.forwardRef(function(t,n){let{onClick:r,relative:i,reloadDocument:s,replace:o,state:l,target:c,to:u,preventScrollReset:v,viewTransition:f}=t,h=dd(t,Bh),{basename:w}=g.useContext(gt),k,j=!1;if(typeof u=="string"&&Yh.test(u)&&(k=u,Kh))try{let d=new URL(window.location.href),x=u.startsWith("//")?new URL(d.protocol+u):new URL(u),S=Rn(x.pathname,w);x.origin===d.origin&&S!=null?u=S+x.search+x.hash:j=!0}catch{}let E=vh(u,{relative:i}),m=Jh(u,{replace:o,state:l,target:c,preventScrollReset:v,relative:i,viewTransition:f});function p(d){r&&r(d),d.defaultPrevented||m(d)}return g.createElement("a",Ti({},h,{href:k||E,onClick:j||s?r:p,ref:n,target:c}))}),sn=g.forwardRef(function(t,n){let{"aria-current":r="page",caseSensitive:i=!1,className:s="",end:o=!1,style:l,to:c,viewTransition:u,children:v}=t,f=dd(t,Uh),h=Zi(c,{relative:f.relative}),w=On(),k=g.useContext(ad),{navigator:j,basename:E}=g.useContext(gt),m=k!=null&&Zh(h)&&u===!0,p=j.encodeLocation?j.encodeLocation(h).pathname:h.pathname,d=w.pathname,x=k&&k.navigation&&k.navigation.location?k.navigation.location.pathname:null;i||(d=d.toLowerCase(),x=x?x.toLowerCase():null,p=p.toLowerCase()),x&&E&&(x=Rn(x,E)||x);const S=p!=="/"&&p.endsWith("/")?p.length-1:p.length;let y=d===p||!o&&d.startsWith(p)&&d.charAt(S)==="/",z=x!=null&&(x===p||!o&&x.startsWith(p)&&x.charAt(p.length)==="/"),N={isActive:y,isPending:z,isTransitioning:m},F=y?r:void 0,A;typeof s=="function"?A=s(N):A=[s,y?"active":null,z?"pending":null,m?"transitioning":null].filter(Boolean).join(" ");let B=typeof l=="function"?l(N):l;return g.createElement(Gh,Ti({},f,{"aria-current":F,className:A,ref:n,style:B,to:c,viewTransition:u}),typeof v=="function"?v(N):v)});var Ns;(function(e){e.UseScrollRestoration="useScrollRestoration",e.UseSubmit="useSubmit",e.UseSubmitFetcher="useSubmitFetcher",e.UseFetcher="useFetcher",e.useViewTransitionState="useViewTransitionState"})(Ns||(Ns={}));var Bl;(function(e){e.UseFetcher="useFetcher",e.UseFetchers="useFetchers",e.UseScrollRestoration="useScrollRestoration"})(Bl||(Bl={}));function Xh(e){let t=g.useContext(Xi);return t||ne(!1),t}function Jh(e,t){let{target:n,replace:r,state:i,preventScrollReset:s,relative:o,viewTransition:l}=t===void 0?{}:t,c=Te(),u=On(),v=Zi(e,{relative:o});return g.useCallback(f=>{if(Mh(f,n)){f.preventDefault();let h=r!==void 0?r:Pi(u)===Pi(v);c(e,{replace:h,state:i,preventScrollReset:s,relative:o,viewTransition:l})}},[u,c,v,r,i,n,e,s,o,l])}function Zh(e,t){t===void 0&&(t={});let n=g.useContext(Vh);n==null&&ne(!1);let{basename:r}=Xh(Ns.useViewTransitionState),i=Zi(e,{relative:t.relative});if(!n.isTransitioning)return!1;let s=Rn(n.currentLocation.pathname,r)||n.currentLocation.pathname,o=Rn(n.nextLocation.pathname,r)||n.nextLocation.pathname;return bs(i.pathname,o)!=null||bs(i.pathname,s)!=null}const P="/demo/test-figma-four-screens/".replace(/\/$/,""),H=P;async function qh(){const e=await fetch(`${H}/api/v1/notifications/count`);if(!e.ok)throw new Error(await e.text());return e.json()}async function em(e={}){const t=new URLSearchParams;Object.entries(e).forEach(([r,i])=>{i===void 0||i===""||i===null||t.set(r,String(i))});const n=await fetch(`${H}/api/v1/tasks?${t}`);if(!n.ok)throw new Error(await n.text());return n.json()}async function tm(e,t){const n=await fetch(`${H}/api/v1/tasks/${e}`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify(t)});if(!n.ok)throw new Error(await n.text());return n.json()}async function pd(){const e=await fetch(`${H}/api/v1/clients`);if(!e.ok)throw new Error(await e.text());return e.json()}async function Ri(e={}){const t=new URLSearchParams;Object.entries(e).forEach(([r,i])=>{i===void 0||i===""||i===null||t.set(r,String(i))});const n=await fetch(`${H}/api/v1/projects?${t}`);if(!n.ok)throw new Error(await n.text());return n.json()}async function nm(e){const t=await fetch(`${H}/api/v1/projects`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(e)});if(!t.ok)throw new Error(await t.text());return t.json()}async function rm(e){const t=await fetch(`${H}/api/v1/projects/${e}`,{method:"DELETE"});if(!t.ok)throw new Error(await t.text())}async function im(e){const t=await fetch(`${H}/api/v1/projects/${e}/archive`,{method:"PATCH"});if(!t.ok)throw new Error(await t.text());return t.json()}async function am(e={}){const t=new URLSearchParams;Object.entries(e).forEach(([r,i])=>{i===void 0||i===""||i===null||t.set(r,String(i))});const n=await fetch(`${H}/api/v1/chats?${t}`);if(!n.ok)throw new Error(await n.text());return n.json()}async function zs(e){const t=await fetch(`${H}/api/v1/chats`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(e)});if(!t.ok)throw new Error(await t.text());return t.json()}async function sm(e={}){const t=new URLSearchParams;Object.entries(e).forEach(([r,i])=>{i===void 0||i===""||i===null||t.set(r,String(i))});const n=await fetch(`${H}/api/v1/agents?${t}`);if(!n.ok)throw new Error(await n.text());return n.json()}async function om(e){const t=await fetch(`${H}/api/v1/agents`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(e)});if(!t.ok)throw new Error(await t.text());return t.json()}async function fd(e){const t=await fetch(`${H}/api/v1/agents/${e}`);if(!t.ok)throw new Error(await t.text());return t.json()}async function qi(e,t){const n=await fetch(`${H}/api/v1/agents/${e}`,{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(t)});if(!n.ok)throw new Error(await n.text());return n.json()}async function lm(e){const t=await fetch(`${H}/api/v1/agents/${e}/publish`,{method:"POST"});if(!t.ok)throw new Error(await t.text());return t.json()}async function cm(e,t){const n=await fetch(`${H}/api/v1/agents/${e}/preview`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(t)});if(!n.ok)throw new Error(await n.text());return n.json()}async function um(e){const t=await fetch(`${H}/api/v1/agents/${e}/preview/clear`,{method:"POST"});if(!t.ok)throw new Error(await t.text());return t.json()}async function dm(e){const t=await fetch(`${H}/api/v1/agents/${e}/knowledge`);if(!t.ok)throw new Error(await t.text());return t.json()}async function pm(e,t){const n=new FormData;n.append("file",t);const r=await fetch(`${H}/api/v1/agents/${e}/knowledge`,{method:"POST",body:n});if(!r.ok)throw new Error(await r.text());return r.json()}async function fm(e,t){const n=await fetch(`${H}/api/v1/agents/${e}/knowledge/${t}`,{method:"DELETE"});if(!n.ok)throw new Error(await n.text())}async function Ul(e){const t=await fetch(`${H}/api/v1/agents/instructions/generate`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(e)});if(!t.ok)throw new Error(await t.text());return t.json()}async function hm(e){const t=await fetch(`${H}/api/v1/agents/instructions/improve`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(e)});if(!t.ok)throw new Error(await t.text());return t.json()}async function mm(){const e=await fetch(`${H}/api/v1/models`);if(!e.ok)throw new Error(await e.text());return e.json()}async function gm(e){const t=await fetch(`${H}/api/v1/models/recommend`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(e)});if(!t.ok)throw new Error(await t.text());return t.json()}async function vm(e={}){const t=new URLSearchParams;Object.entries(e).forEach(([r,i])=>{i===void 0||i===""||i===null||t.set(r,String(i))});const n=await fetch(`${H}/api/v1/favorites?${t}`);if(!n.ok)throw new Error(await n.text());return n.json()}async function xm(e){const t=await fetch(`${H}/api/v1/favorites`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(e)});if(!t.ok)throw new Error(await t.text());return t.json()}async function ym(e){const t=await fetch(`${H}/api/v1/favorites/${e}`,{method:"DELETE"});if(!t.ok)throw new Error(await t.text())}async function wm(){const e=await fetch(`${H}/api/v1/user/profile`);if(!e.ok)throw new Error(await e.text());return e.json()}async function jm(e={}){const t=new URLSearchParams;Object.entries(e).forEach(([r,i])=>{i===void 0||i===""||i===null||t.set(r,String(i))});const n=await fetch(`${H}/api/v1/archives?${t}`);if(!n.ok)throw new Error(await n.text());return n.json()}async function km(e){const t=await fetch(`${H}/api/v1/archives/${e}/restore`,{method:"POST"});if(!t.ok)throw new Error(await t.text());return t.json()}const bm={agentId:null,identity:null,instructions:null,intelligence:null,knowledge:null,currentStep:1},hd=g.createContext(null);function Sm({children:e}){const[t,n]=g.useState(bm);return a.jsx(hd.Provider,{value:{state:t,setState:n},children:e})}function Mn(){const e=g.useContext(hd);if(!e)throw new Error("useAgentCreationWizard must be used within AgentCreationWizardProvider");return e}function He({children:e,userProfile:t,notificationCount:n=0,recentProjects:r=[],recentChats:i=[],onNewChat:s,onCreateProject:o}){const l=Te(),[c,u]=Nn.useState(!0),[v,f]=Nn.useState(!0);return a.jsxs("div",{className:"app-shell",children:[a.jsxs("aside",{className:"sidebar",children:[a.jsxs("div",{className:"sidebar-top",children:[a.jsx("div",{className:"sidebar-new-chat",children:a.jsxs("button",{className:"new-chat-btn",onClick:s,children:[a.jsx("span",{className:"new-chat-icon-wrap",children:a.jsx("img",{src:`${P}/icons/stars-01.svg`,alt:"AI",style:{width:18,height:18}})}),a.jsx("span",{className:"new-chat-text",children:"New Chat"})]})}),a.jsxs("nav",{className:"sidebar-nav",children:[a.jsxs(sn,{to:"/",className:({isActive:h})=>`nav-item ${h?"active":""}`,children:[a.jsx("span",{className:"nav-icon-wrap",children:a.jsx("img",{src:`${P}/icons/container.svg`,alt:"Dashboard",style:{width:22,height:22}})}),a.jsx("span",{className:"nav-label",children:"Dashboard"})]}),a.jsxs(sn,{to:"/worklist",className:({isActive:h})=>`nav-item ${h?"active":""}`,children:[a.jsx("span",{className:"nav-icon-wrap",children:a.jsx("img",{src:`${P}/icons/container-1.svg`,alt:"Worklist",style:{width:22,height:22}})}),a.jsx("span",{className:"nav-label",children:"Worklist"})]}),a.jsxs(sn,{to:"/marketplace",className:({isActive:h})=>`nav-item ${h?"active":""}`,children:[a.jsx("span",{className:"nav-icon-wrap",children:a.jsx("img",{src:`${P}/icons/container-2.svg`,alt:"Marketplace",style:{width:22,height:22}})}),a.jsx("span",{className:"nav-label",children:"Marketplace"})]}),a.jsxs(sn,{to:"/projects",className:({isActive:h})=>`nav-item ${h?"active":""}`,children:[a.jsx("span",{className:"nav-icon-wrap",children:a.jsx("img",{src:`${P}/icons/background.svg`,alt:"Projects",style:{width:22,height:22}})}),a.jsx("span",{className:"nav-label",children:"Projects"})]}),a.jsxs(sn,{to:"/favorites",className:({isActive:h})=>`nav-item ${h?"active":""}`,children:[a.jsx("span",{className:"nav-icon-wrap",children:a.jsx("img",{src:`${P}/icons/bookmark.svg`,alt:"Favorites",style:{width:22,height:22}})}),a.jsx("span",{className:"nav-label",children:"Favorites"})]})]})]}),a.jsxs("div",{className:"sidebar-middle",children:[a.jsx("div",{className:"sidebar-divider"}),a.jsxs("div",{className:"sidebar-section",children:[a.jsxs("button",{className:"section-header",onClick:()=>u(!c),children:[a.jsx("span",{className:"section-title",children:"Projects"}),a.jsx("img",{src:`${P}/icons/button.svg`,alt:"toggle",style:{width:14,height:14,transform:c?"rotate(0deg)":"rotate(-90deg)"}})]}),c&&a.jsxs("div",{className:"section-items",children:[a.jsxs("button",{className:"section-item create-item",onClick:o,children:[a.jsx("img",{src:`${P}/icons/button-1.svg`,alt:"Create",style:{width:18,height:18}}),a.jsx("span",{children:"Create Project"})]}),r.slice(0,3).map(h=>a.jsxs("button",{className:"section-item",onClick:()=>l(`/projects/${h.id}`),children:[a.jsx("img",{src:`${P}/icons/button-2.svg`,alt:"Project",style:{width:18,height:18}}),a.jsx("span",{className:"truncate-text",children:h.name})]},h.id))]})]}),a.jsx("div",{className:"sidebar-divider"}),a.jsxs("div",{className:"sidebar-section",children:[a.jsxs("button",{className:"section-header",onClick:()=>f(!v),children:[a.jsx("span",{className:"section-title",children:"Recent Chats"}),a.jsx("img",{src:`${P}/icons/button.svg`,alt:"toggle",style:{width:14,height:14,transform:v?"rotate(0deg)":"rotate(-90deg)"}})]}),v&&a.jsxs("div",{className:"section-items",children:[a.jsxs("button",{className:"section-item create-item",onClick:s,children:[a.jsx("img",{src:`${P}/icons/button-7.svg`,alt:"New Chat",style:{width:18,height:18}}),a.jsx("span",{children:"Start new chat"})]}),i.slice(0,3).map(h=>a.jsxs("button",{className:"section-item",onClick:()=>l(`/chats/${h.id}`),children:[a.jsx("img",{src:`${P}/icons/button-8.svg`,alt:"Chat",style:{width:18,height:18}}),a.jsx("span",{className:"truncate-text",children:h.title})]},h.id))]})]}),a.jsx("div",{className:"sidebar-divider"}),a.jsx("div",{className:"sidebar-section",children:a.jsxs(sn,{to:"/archives",className:"section-header archive-link",children:[a.jsx("span",{className:"section-title",children:"Archives"}),a.jsx("img",{src:`${P}/icons/button-11.svg`,alt:"arrow",style:{width:14,height:14}})]})})]}),a.jsx("div",{className:"sidebar-bottom",children:a.jsxs("div",{className:"user-profile",children:[a.jsxs("div",{className:"user-avatar",children:[t!=null&&t.avatar_url?a.jsx("img",{src:t.avatar_url,alt:t.name}):a.jsx("div",{className:"avatar-placeholder"}),a.jsx("span",{className:"online-indicator"})]}),a.jsxs("div",{className:"user-info",children:[a.jsx("span",{className:"user-name",children:(t==null?void 0:t.name)||"User"}),a.jsx("span",{className:"user-role",children:(t==null?void 0:t.role)||"Member"})]})]})})]}),a.jsxs("div",{className:"main-area",children:[a.jsxs("header",{className:"topbar",children:[a.jsxs("div",{className:"topbar-logo",children:[a.jsx("div",{className:"logo-icon",children:a.jsx("img",{src:`${P}/icons/home-6.svg`,alt:"Logo",style:{width:24,height:24}})}),a.jsxs("span",{className:"logo-text",children:[a.jsx("span",{className:"logo-re",children:"RE"}),"INVENTION.AI"]})]}),a.jsxs("div",{className:"topbar-actions",children:[a.jsx("button",{className:"icon-button",onClick:()=>{},children:a.jsx("img",{src:`${P}/icons/search-lg.svg`,alt:"Search",style:{width:20,height:20}})}),a.jsx("button",{className:"icon-button",onClick:()=>{},children:a.jsx("img",{src:`${P}/icons/moon-01.svg`,alt:"Theme",style:{width:20,height:20}})}),a.jsxs("button",{className:"icon-button notification-btn",onClick:()=>l("/notifications"),children:[a.jsx("img",{src:`${P}/icons/bell-01.svg`,alt:"Notifications",style:{width:20,height:20}}),n>0&&a.jsx("span",{className:"notification-badge"})]})]})]}),a.jsx("main",{className:"page-content",children:e})]})]})}function Nm(){const e=Te(),[t,n]=g.useState(null),[r,i]=g.useState([]),[s,o]=g.useState([]),[l,c]=g.useState(0),[u,v]=g.useState(""),[f,h]=g.useState(null),[w,k]=g.useState(!1),[j,E]=g.useState(!1),[m,p]=g.useState(!1),[d,x]=g.useState(null),[S,y]=g.useState([]),z=g.useRef(null),N=g.useRef(null);g.useEffect(()=>{(async()=>{try{const[C,T,O,V]=await Promise.all([wm(),Ri({page_size:3,sort_by:"updated_at",order:"desc"}),am({page_size:3}),qh()]);n(C),i(T.items),o(O.items),c(V.unread_count)}catch(C){h(C.message)}})()},[]),g.useEffect(()=>{const b=C=>{N.current&&!N.current.contains(C.target)&&(E(!1),p(!1))};return j&&document.addEventListener("mousedown",b),()=>document.removeEventListener("mousedown",b)},[j]);const F=async()=>{try{const b=await zs({});e(`/chats/${b.id}`)}catch(b){h(b.message)}},A=async()=>{if(!(!u.trim()||w)){k(!0);try{const b=await zs({initial_message:u,project_id:d||void 0});e(`/chats/${b.id}`)}catch(b){h(b.message)}finally{k(!1)}}},B=()=>{E(!j),p(!1)},G=()=>{var b;(b=z.current)==null||b.click()},X=b=>{const C=b.target.files;C&&C.length>0&&y(T=>[...T,...Array.from(C)]),E(!1)},ae=b=>{x(b),p(!1)},ze=()=>{E(!1),e("/agents/create")},K=b=>{b.key==="Enter"&&!b.shiftKey&&(b.preventDefault(),A())},I=[{id:1,icon:"dataflow-01.svg",text:'Identify the <span class="bold">next best move</span> for your client and account'},{id:2,icon:"stars-01.svg",text:'Surface <span class="bold">white-space and growth opportunities</span>'},{id:3,icon:"dataflow-01.svg",text:'Identify <span class="bold">next-wave reinvention opportunities</span> in client processes'}];return a.jsx(He,{userProfile:t,notificationCount:l,recentProjects:r,recentChats:s,onNewChat:F,onCreateProject:()=>e("/projects"),children:a.jsxs("div",{className:"home-page",children:[a.jsxs("div",{className:"home-background",children:[a.jsx("div",{className:"bg-ellipse bg-ellipse-1"}),a.jsx("div",{className:"bg-ellipse bg-ellipse-2"}),a.jsx("div",{className:"bg-ellipse bg-ellipse-3"}),a.jsx("div",{className:"bg-ellipse bg-ellipse-4"}),a.jsx("div",{className:"bg-ellipse bg-ellipse-5"}),a.jsx("div",{className:"bg-gradient bg-gradient-1"}),a.jsx("div",{className:"bg-gradient bg-gradient-2"}),a.jsxs("div",{className:"bg-bubble-group",children:[a.jsx("div",{className:"bubble bubble-large"}),a.jsx("div",{className:"bubble bubble-medium"}),a.jsx("div",{className:"bubble bubble-small"})]})]}),f&&a.jsxs("div",{className:"error-banner",children:[a.jsx("span",{children:f}),a.jsx("button",{onClick:()=>h(null),children:"×"})]}),a.jsxs("div",{className:"home-content",children:[a.jsxs("div",{className:"hero-section",children:[a.jsxs("div",{className:"hero-title",children:[a.jsx("span",{className:"gradient-text",children:"Reinvent"}),a.jsx("span",{className:"hero-subtitle",children:"What's Next."})]}),a.jsxs("div",{className:"library-link",onClick:()=>e("/marketplace"),children:[a.jsx("span",{children:"Library"}),a.jsx("img",{src:`${P}/icons/arrow-3.svg`,alt:"arrow",style:{width:14,height:14}})]})]}),a.jsx("div",{className:"library-cards",children:I.map(b=>a.jsxs("div",{className:"library-card",children:[a.jsx("div",{className:"card-border"}),a.jsxs("div",{className:"card-content",children:[a.jsx("div",{className:"card-icon",children:a.jsx("img",{src:`${P}/icons/${b.icon}`,alt:"",style:{width:31,height:29}})}),a.jsx("div",{className:"card-text",dangerouslySetInnerHTML:{__html:b.text}})]})]},b.id))}),a.jsxs("div",{className:"carousel-dots",children:[a.jsx("div",{className:"dot active"}),a.jsx("div",{className:"dot"}),a.jsx("div",{className:"dot"})]}),a.jsxs("div",{className:"chat-input-section",children:[a.jsxs("div",{className:"chat-box",children:[a.jsx("div",{className:"chat-top",children:a.jsx("input",{type:"text",placeholder:"I am looking for help with reinvention journey to create a strategic roadmap with a journey plan",value:u,onChange:b=>v(b.target.value),onKeyDown:K})}),a.jsxs("div",{className:"chat-bottom",children:[a.jsxs("div",{className:"chat-left",children:[a.jsxs("button",{className:"chat-pill",children:[a.jsx("span",{children:"Agent"}),a.jsx("img",{src:`${P}/icons/chevron-down.svg`,alt:"expand",style:{width:12,height:12}})]}),a.jsxs("button",{className:"chat-pill",children:[a.jsx("span",{children:"Auto"}),a.jsx("img",{src:`${P}/icons/chevron-down.svg`,alt:"expand",style:{width:12,height:12}})]})]}),a.jsxs("div",{className:"chat-right",style:{position:"relative"},children:[a.jsx("button",{className:"chat-action-btn",onClick:B,style:{border:"1px solid var(--color-accent)"},children:a.jsx("img",{src:`${P}/icons/plus.svg`,alt:"add",style:{width:16,height:16}})}),a.jsx("button",{className:"chat-action-btn",children:a.jsx("img",{src:`${P}/icons/microphone-01.svg`,alt:"voice",style:{width:16,height:16}})}),a.jsx("button",{className:"chat-action-btn",onClick:A,disabled:w||!u.trim(),style:{background:"linear-gradient(134deg, #46AFB8 0%, #D9A439 100%)",border:"none"},children:a.jsx("img",{src:`${P}/icons/arrow-3.svg`,alt:"send",style:{width:12,height:12,transform:"rotate(-90deg)",filter:"brightness(0) invert(1)"}})}),j&&a.jsx("div",{ref:N,className:"chat-actions-panel",style:{position:"absolute",bottom:"100%",right:0,width:"240px",background:"var(--color-secondary)",border:"1px solid var(--color-border)",borderRadius:"8px",boxShadow:"0 4px 22px 0 rgba(116, 119, 122, 0.20)",zIndex:100,padding:"12px",marginBottom:"8px"},children:a.jsxs("div",{style:{display:"flex",flexDirection:"column",gap:"6px"},children:[a.jsxs("button",{className:"action-button",onClick:G,style:{display:"flex",alignItems:"center",gap:"8px",padding:"6px 8px",background:"transparent",border:"none",borderRadius:"6px",cursor:"pointer",width:"100%",textAlign:"left"},children:[a.jsx("img",{src:`${P}/icons/paperclip.svg`,alt:"attach",style:{width:20,height:20}}),a.jsx("span",{style:{fontFamily:"var(--font-family)",fontSize:"14px",fontWeight:400,color:"var(--color-primary)",letterSpacing:"-0.14px"},children:"Add files or photos"})]}),a.jsxs("div",{style:{position:"relative"},children:[a.jsxs("button",{className:"action-button",onClick:()=>p(!m),style:{display:"flex",alignItems:"center",gap:"8px",padding:"6px 8px",background:"transparent",border:"none",borderRadius:"6px",cursor:"pointer",width:"100%",textAlign:"left"},children:[a.jsx("img",{src:`${P}/icons/container-6.svg`,alt:"project",style:{width:20,height:20}}),a.jsx("span",{style:{fontFamily:"var(--font-family)",fontSize:"14px",fontWeight:400,color:"var(--color-primary)",letterSpacing:"-0.14px",flex:1},children:"Add to project"}),a.jsx("img",{src:`${P}/icons/chevron-down.svg`,alt:"expand",style:{width:20,height:20,transform:"rotate(-90deg)"}})]}),m&&a.jsxs("div",{className:"project-dropdown",style:{position:"absolute",left:"100%",top:0,marginLeft:"4px",width:"200px",background:"var(--color-secondary)",border:"1px solid var(--color-border)",borderRadius:"8px",boxShadow:"0 4px 22px 0 rgba(116, 119, 122, 0.20)",padding:"8px",zIndex:101},children:[a.jsx("button",{onClick:()=>ae(null),style:{display:"block",width:"100%",padding:"8px",background:d===null?"var(--color-light)":"transparent",border:"none",borderRadius:"4px",cursor:"pointer",textAlign:"left",fontSize:"14px",color:"var(--color-primary)"},children:"None"}),r.map(b=>a.jsx("button",{onClick:()=>ae(b.id),style:{display:"block",width:"100%",padding:"8px",background:d===b.id?"var(--color-light)":"transparent",border:"none",borderRadius:"4px",cursor:"pointer",textAlign:"left",fontSize:"14px",color:"var(--color-primary)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"},children:b.name},b.id))]})]}),a.jsx("div",{style:{height:"1px",background:"var(--color-border)",margin:"6px 0"}}),a.jsxs("button",{className:"action-button",onClick:ze,style:{display:"flex",alignItems:"center",gap:"8px",padding:"6px 8px",background:"var(--color-light)",border:"none",borderRadius:"6px",cursor:"pointer",width:"100%",textAlign:"left"},children:[a.jsx("div",{style:{width:20,height:20,display:"flex",alignItems:"center",justifyContent:"center"},children:a.jsxs("svg",{width:"20",height:"20",viewBox:"0 0 20 20",fill:"none",children:[a.jsx("rect",{x:"4",y:"1",width:"12",height:"9",rx:"5",stroke:"var(--color-accent)",strokeWidth:"1"}),a.jsx("rect",{x:"2",y:"12",width:"16",height:"7",rx:"5",stroke:"var(--color-accent)",strokeWidth:"1"}),a.jsx("rect",{x:"7",y:"5",width:"2",height:"2",rx:"1",fill:"var(--color-accent)"}),a.jsx("rect",{x:"11",y:"5",width:"2",height:"2",rx:"1",fill:"var(--color-accent)"})]})}),a.jsx("span",{style:{fontFamily:"var(--font-family)",fontSize:"14px",fontWeight:400,color:"var(--color-accent)",letterSpacing:"-0.14px"},children:"Create an Agent"})]}),a.jsxs("button",{className:"action-button",style:{display:"flex",alignItems:"center",gap:"8px",padding:"6px 8px",background:"transparent",border:"none",borderRadius:"6px",cursor:"pointer",width:"100%",textAlign:"left",opacity:.5},disabled:!0,children:[a.jsx("img",{src:`${P}/icons/route.svg`,alt:"connectors",style:{width:20,height:20}}),a.jsx("span",{style:{fontFamily:"var(--font-family)",fontSize:"14px",fontWeight:400,color:"var(--color-primary)",letterSpacing:"-0.14px"},children:"Add Connectors"})]})]})})]})]}),S.length>0&&a.jsx("div",{style:{display:"flex",gap:"8px",flexWrap:"wrap",marginTop:"8px"},children:S.map((b,C)=>a.jsxs("div",{style:{display:"flex",alignItems:"center",gap:"4px",padding:"4px 8px",background:"var(--color-light)",borderRadius:"4px",fontSize:"12px"},children:[a.jsx("span",{children:b.name}),a.jsx("button",{onClick:()=>y(T=>T.filter((O,V)=>V!==C)),style:{background:"none",border:"none",cursor:"pointer",fontSize:"14px",color:"var(--color-primary)"},children:"×"})]},C))})]}),a.jsx("input",{ref:z,type:"file",multiple:!0,onChange:X,style:{display:"none"},accept:".pdf,.docx,.csv,.txt,image/*"})]})]}),a.jsx("div",{className:"home-footer",children:"© 2026 Accenture. All rights reserved."})]})})}function ea({columns:e,data:t,sortable:n=!1,onSort:r,onRowClick:i,loading:s=!1,emptyMessage:o="No data found."}){const[l,c]=Nn.useState(null),[u,v]=Nn.useState("asc"),f=h=>{if(!n||!r)return;const w=l===h&&u==="asc"?"desc":"asc";c(h),v(w),r(h,w)};return s?a.jsx("div",{className:"data-table-loading",children:a.jsx("div",{className:"loading-spinner"})}):t.length===0?a.jsx("div",{className:"data-table-empty",children:o}):a.jsx("div",{className:"data-table-wrapper",children:a.jsxs("table",{className:"data-table",children:[a.jsx("thead",{children:a.jsx("tr",{children:e.map(h=>a.jsxs("th",{onClick:()=>n&&f(String(h.key)),className:n?"sortable":"",children:[h.header,l===String(h.key)&&a.jsx("span",{className:"sort-indicator",children:u==="asc"?" ↑":" ↓"})]},String(h.key)))})}),a.jsx("tbody",{children:t.map((h,w)=>a.jsx("tr",{onClick:()=>i==null?void 0:i(h),className:i?"clickable":"",children:e.map(k=>a.jsx("td",{children:k.render?k.render(h[k.key],h):String(h[k.key]??"")},String(k.key)))},w))})]})})}const zm=["Review","Approve","Input Required"],Wl={Review:"#3B82F6",Approve:"#10B981","Input Required":"#F59E0B","Mark as completed":"#6B7280",Completed:"#10B981"};function Cm(){const e=Te(),[t,n]=g.useState([]),[r,i]=g.useState(!0),[s,o]=g.useState(null),[l,c]=g.useState(1),[u,v]=g.useState(0),[f,h]=g.useState(!0),[w,k]=g.useState(""),[j,E]=g.useState(null),[m,p]=g.useState(null),[d,x]=g.useState([]),[S,y]=g.useState("assigned_at"),[z,N]=g.useState("desc"),[F,A]=g.useState([]),[B,G]=g.useState([]),[X,ae]=g.useState(null),ze=g.useRef(null),[K,I]=g.useState(null),b=w||j||m||d.length>0,C=g.useCallback(async(L,U=!1)=>{U||i(!0),o(null);try{const pe={page:L,page_size:10,sort_by:S,order:z};w&&(pe.search=w),j&&(pe.client_id=j),m&&(pe.project_id=m),d.length===1&&(pe.task_type=d[0]);const yt=await em(pe);let rn=yt.items;d.length>1&&(rn=yt.items.filter(ta=>d.includes(ta.task_type))),n(U?ta=>[...ta,...rn]:rn),v(yt.pagination.total_pages),h(L<yt.pagination.total_pages),c(L)}catch(pe){o(pe.message||"Unable to load tasks. Please try again.")}finally{i(!1)}},[w,j,m,d,S,z]);g.useEffect(()=>{(async()=>{i(!0);try{const[U,pe]=await Promise.all([pd(),Ri({page_size:50})]);A(U.items),G(pe.items)}catch(U){console.error("Failed to load filter data:",U)}C(1)})()},[]),g.useEffect(()=>{C(1)},[j,m,d,S,z]);const T=L=>{k(L),K&&clearTimeout(K);const U=setTimeout(()=>{C(1)},300);I(U)},O=(L,U)=>{L==="client"?E(U||null):p(U||null)},V=L=>{x(U=>U.includes(L)?U.filter(pe=>pe!==L):[...U,L])},xt=(L,U)=>{y(L),N(U)},Qe=async L=>{ae(L.id);try{const U=L.status==="Completed"?"Mark as completed":"Completed",pe=await tm(L.id,{status:U});n(yt=>yt.map(rn=>rn.id===L.id?pe:rn))}catch(U){o(U.message||"Failed to update task status.")}finally{ae(null)}},Ut=()=>{f&&!r&&C(l+1,!0)},Ke=()=>{const L=ze.current;if(!L)return;const{scrollTop:U,scrollHeight:pe,clientHeight:yt}=L;pe-U-yt<100&&f&&!r&&Ut()},R=L=>{e(`/projects/${L.project_id}`)},$=[{key:"client_name",header:"Client"},{key:"project_name",header:"Project"},{key:"step_name",header:"Step"},{key:"task_type",header:"Task Type",render:L=>a.jsx("span",{style:{display:"inline-block",padding:"var(--space-1) var(--space-2)",borderRadius:"var(--radius-sm)",backgroundColor:Wl[L]||"var(--color-muted)",color:"var(--color-secondary)",fontSize:"var(--font-size-sm)",fontWeight:500},children:L})},{key:"status",header:"Status",render:(L,U)=>a.jsx("button",{onClick:pe=>{pe.stopPropagation(),Qe(U)},disabled:X===U.id,style:{display:"inline-block",padding:"var(--space-1) var(--space-2)",borderRadius:"var(--radius-sm)",backgroundColor:Wl[L]||"var(--color-muted)",color:"var(--color-secondary)",fontSize:"var(--font-size-sm)",fontWeight:500,border:"none",cursor:X===U.id?"wait":"pointer",opacity:X===U.id?.7:1},children:X===U.id?"Updating...":L})}],we=["client_name","project_name","step_name","task_type"];return a.jsxs(He,{children:[a.jsxs("div",{ref:ze,onScroll:Ke,style:{padding:"var(--space-6)",paddingTop:"calc(72px + var(--space-6))",height:"100%",overflowY:"auto"},children:[a.jsxs("div",{className:"page-header",style:{marginBottom:"var(--space-6)"},children:[a.jsx("h1",{style:{fontSize:"var(--font-size-2xl)",fontWeight:600,color:"var(--color-accent)"},children:"Worklist"}),a.jsx("p",{style:{fontSize:"var(--font-size-md)",color:"var(--color-primary)",marginTop:"var(--space-1)"},children:"Tasks assigned to you that require action"})]}),a.jsxs("div",{className:"filter-bar",style:{display:"flex",flexWrap:"wrap",gap:"var(--space-3)",marginBottom:"var(--space-4)",alignItems:"flex-end"},children:[a.jsxs("div",{style:{display:"flex",flexDirection:"column",gap:"var(--space-1)"},children:[a.jsx("label",{style:{fontSize:"var(--font-size-sm)",fontWeight:500,color:"var(--color-primary)"},children:"Search"}),a.jsx("input",{type:"text",placeholder:"Search tasks...",value:w,onChange:L=>T(L.target.value),style:{padding:"var(--space-2) var(--space-3)",border:"1px solid var(--color-border)",borderRadius:"var(--radius-sm)",fontSize:"var(--font-size-md)",minWidth:"200px",outline:"none"}})]}),a.jsxs("div",{style:{display:"flex",flexDirection:"column",gap:"var(--space-1)"},children:[a.jsx("label",{style:{fontSize:"var(--font-size-sm)",fontWeight:500,color:"var(--color-primary)"},children:"Client"}),a.jsxs("select",{value:j||"",onChange:L=>O("client",L.target.value),style:{padding:"var(--space-2) var(--space-3)",border:"1px solid var(--color-border)",borderRadius:"var(--radius-sm)",fontSize:"var(--font-size-md)",minWidth:"150px",background:"var(--color-secondary)",cursor:"pointer"},children:[a.jsx("option",{value:"",children:"All Clients"}),F.map(L=>a.jsx("option",{value:L.id,children:L.name},L.id))]})]}),a.jsxs("div",{style:{display:"flex",flexDirection:"column",gap:"var(--space-1)"},children:[a.jsx("label",{style:{fontSize:"var(--font-size-sm)",fontWeight:500,color:"var(--color-primary)"},children:"Project"}),a.jsxs("select",{value:m||"",onChange:L=>O("project",L.target.value),style:{padding:"var(--space-2) var(--space-3)",border:"1px solid var(--color-border)",borderRadius:"var(--radius-sm)",fontSize:"var(--font-size-md)",minWidth:"150px",background:"var(--color-secondary)",cursor:"pointer"},children:[a.jsx("option",{value:"",children:"All Projects"}),B.map(L=>a.jsx("option",{value:L.id,children:L.name},L.id))]})]}),a.jsxs("div",{style:{display:"flex",flexDirection:"column",gap:"var(--space-1)"},children:[a.jsx("label",{style:{fontSize:"var(--font-size-sm)",fontWeight:500,color:"var(--color-primary)"},children:"Task Type"}),a.jsx("div",{style:{display:"flex",gap:"var(--space-3)",flexWrap:"wrap"},children:zm.map(L=>a.jsxs("label",{style:{display:"flex",alignItems:"center",gap:"var(--space-1)",cursor:"pointer",fontSize:"var(--font-size-md)",color:"var(--color-accent)"},children:[a.jsx("input",{type:"checkbox",checked:d.includes(L),onChange:()=>V(L),style:{cursor:"pointer"}}),L]},L))})]})]}),s&&a.jsxs("div",{className:"error-state",role:"alert",style:{padding:"var(--space-3) var(--space-4)",background:"#FEF2F2",border:"1px solid #FCA5A5",borderRadius:"var(--radius-sm)",color:"#DC2626",marginBottom:"var(--space-4)",display:"flex",alignItems:"center",justifyContent:"space-between"},children:[a.jsx("span",{children:s}),a.jsx("button",{onClick:()=>C(1),style:{padding:"var(--space-1) var(--space-3)",background:"#DC2626",color:"var(--color-secondary)",border:"none",borderRadius:"var(--radius-sm)",cursor:"pointer",fontSize:"var(--font-size-sm)"},children:"Retry"})]}),a.jsx("div",{className:"data-table-wrapper",children:r&&t.length===0?a.jsx("div",{className:"skeleton-container",style:{display:"flex",flexDirection:"column",gap:"var(--space-2)"},children:Array.from({length:5}).map((L,U)=>a.jsx("div",{className:"skeleton-row",style:{height:"48px",borderRadius:"var(--radius-sm)",background:"linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%)",backgroundSize:"200% 100%",animation:"skeleton-pulse 1.5s infinite"}},U))}):!r&&t.length===0?a.jsxs("div",{className:"empty-state",style:{textAlign:"center",padding:"var(--space-16) var(--space-4)",color:"var(--color-primary)"},children:[a.jsx("p",{style:{fontSize:"1rem",fontWeight:500},children:b?"No matching tasks found":"No tasks pending"}),a.jsx("p",{style:{fontSize:"0.875rem",marginTop:"var(--space-2)"},children:b?"Try adjusting your filters to find what you are looking for.":"You have no pending tasks at the moment."})]}):a.jsxs(a.Fragment,{children:[a.jsx(ea,{columns:$,data:t,sortable:!0,onSort:(L,U)=>{we.includes(L)&&xt(L,U)},onRowClick:R,loading:!1,emptyMessage:"No tasks found."}),r&&t.length>0&&a.jsx("div",{style:{display:"flex",justifyContent:"center",padding:"var(--space-4)"},children:a.jsx("div",{className:"loading-spinner"})}),!f&&t.length>0&&a.jsx("div",{style:{textAlign:"center",padding:"var(--space-4)",color:"var(--color-primary)",fontSize:"var(--font-size-sm)"},children:"All tasks loaded"})]})})]}),a.jsx("style",{children:`
        @keyframes skeleton-pulse {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
      `})]})}const Fm=["Research","Data Analysis","Support","Creative","Custom"],Em=["name","created_at","usage_count"];function _m(){const e=Te(),[t,n]=g.useState([]),[r,i]=g.useState(!0),[s,o]=g.useState(null),[l,c]=g.useState(1),[u,v]=g.useState(0),[f,h]=g.useState(""),[w,k]=g.useState(null),[j,E]=g.useState("created_at"),[m,p]=g.useState(null),[d,x]=g.useState(null),[S,y]=g.useState(null),[z,N]=g.useState(null),F=g.useCallback(async(I=1)=>{var b,C;i(!0),o(null);try{const T={page:I,page_size:12,sort_by:j,status:"published"};f&&(T.search=f),w&&(T.category=w);const O=await sm(T);n(O.items),v(((b=O.pagination)==null?void 0:b.total_pages)||0),c(((C=O.pagination)==null?void 0:C.page)||1)}catch(T){o(T.message)}finally{i(!1)}},[f,w,j]);g.useEffect(()=>{F(1)},[F]);const A=I=>{h(I),z&&clearTimeout(z);const b=setTimeout(()=>{c(1)},300);N(b)},B=I=>{k(I||null),c(1)},G=I=>{E(I),c(1)},X=async I=>{p(I.id);try{await xm({item_type:"agent",item_id:I.id}),y(`Added "${I.name}" to favorites`)}catch(b){y(b.message)}finally{p(null)}},ae=async I=>{x(I.id);try{const b=await zs({agent_id:I.id,title:`Chat with ${I.name}`});e(`/chats/${b.id}`)}catch(b){y(b.message),x(null)}},ze=()=>{l<u&&F(l+1)},K=I=>{e(`/marketplace/${I}`)};return g.useEffect(()=>{if(S){const I=setTimeout(()=>y(null),3e3);return()=>clearTimeout(I)}},[S]),a.jsx(He,{children:a.jsxs("div",{style:{padding:"var(--space-6)",paddingTop:"calc(72px + var(--space-6))"},children:[a.jsxs("div",{className:"page-header",style:{marginBottom:"var(--space-6)"},children:[a.jsx("h1",{style:{fontSize:"var(--font-size-2xl)",fontWeight:"var(--font-weight-semibold)",color:"var(--color-accent)"},children:"Marketplace"}),a.jsx("p",{style:{fontSize:"var(--font-size-md)",color:"var(--color-primary)",marginTop:"var(--space-1)"},children:"Discover and use AI agents built by the community"})]}),a.jsxs("div",{className:"filter-bar",style:{display:"flex",flexWrap:"wrap",gap:"var(--space-4)",marginBottom:"var(--space-6)",alignItems:"center"},children:[a.jsx("input",{type:"text",placeholder:"Search agents...",value:f,onChange:I=>A(I.target.value),style:{flex:"1 1 200px",minWidth:"200px",padding:"var(--space-2) var(--space-3)",border:"1px solid var(--color-border)",borderRadius:"var(--radius-sm)",fontSize:"var(--font-size-md)",fontFamily:"var(--font-family)",outline:"none"}}),a.jsxs("select",{value:w||"",onChange:I=>B(I.target.value),style:{padding:"var(--space-2) var(--space-3)",border:"1px solid var(--color-border)",borderRadius:"var(--radius-sm)",fontSize:"var(--font-size-md)",fontFamily:"var(--font-family)",background:"var(--color-secondary)",cursor:"pointer",minWidth:"150px"},children:[a.jsx("option",{value:"",children:"All Categories"}),Fm.map(I=>a.jsx("option",{value:I,children:I},I))]}),a.jsx("select",{value:j,onChange:I=>G(I.target.value),style:{padding:"var(--space-2) var(--space-3)",border:"1px solid var(--color-border)",borderRadius:"var(--radius-sm)",fontSize:"var(--font-size-md)",fontFamily:"var(--font-family)",background:"var(--color-secondary)",cursor:"pointer",minWidth:"150px"},children:Em.map(I=>a.jsxs("option",{value:I,children:["Sort by ",I==="created_at"?"Date":I==="usage_count"?"Popularity":"Name"]},I))})]}),s&&a.jsx("div",{className:"error-banner",role:"alert",style:{padding:"var(--space-3) var(--space-4)",background:"#FEF2F2",border:"1px solid #FCA5A5",borderRadius:"6px",color:"#DC2626",marginBottom:"var(--space-4)"},children:s}),r&&a.jsx("div",{className:"skeleton-container",style:{display:"flex",flexDirection:"column",gap:"var(--space-4)"},children:a.jsx("div",{style:{display:"grid",gridTemplateColumns:"repeat(auto-fill, minmax(280px, 1fr))",gap:"var(--space-4)"},children:Array.from({length:6}).map((I,b)=>a.jsx("div",{className:"skeleton-row",style:{height:"200px",borderRadius:"var(--radius-lg)",background:"linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%)",backgroundSize:"200% 100%",animation:"skeleton-pulse 1.5s infinite"}},b))})}),!r&&t.length===0&&a.jsxs("div",{className:"empty-state",style:{textAlign:"center",padding:"var(--space-16) var(--space-4)",color:"var(--color-text-secondary)"},children:[a.jsx("p",{style:{fontSize:"1rem",fontWeight:500,color:"var(--color-primary)"},children:"No agents available"}),a.jsx("p",{style:{fontSize:"0.875rem",marginTop:"var(--space-2)",color:"var(--color-primary)"},children:"Try adjusting your filters or check back later for new agents."})]}),!r&&t.length>0&&a.jsxs(a.Fragment,{children:[a.jsx("div",{className:"agents-grid",style:{display:"grid",gridTemplateColumns:"repeat(auto-fill, minmax(280px, 1fr))",gap:"var(--space-4)"},children:t.map(I=>a.jsxs("div",{className:"agent-card",style:{background:"var(--color-secondary)",border:"1px solid var(--color-border)",borderRadius:"var(--radius-lg)",padding:"var(--space-4)",cursor:"pointer",transition:"box-shadow 0.2s, transform 0.2s",display:"flex",flexDirection:"column",gap:"var(--space-3)"},onClick:()=>K(I.id),onMouseEnter:b=>{b.currentTarget.style.boxShadow="var(--shadow-card)",b.currentTarget.style.transform="translateY(-2px)"},onMouseLeave:b=>{b.currentTarget.style.boxShadow="none",b.currentTarget.style.transform="translateY(0)"},children:[a.jsxs("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"flex-start"},children:[a.jsx("div",{style:{width:"48px",height:"48px",borderRadius:"var(--radius-md)",background:"linear-gradient(135deg, var(--color-teal-start), var(--color-gold-end))",display:"flex",alignItems:"center",justifyContent:"center",color:"var(--color-secondary)",fontSize:"var(--font-size-lg)",fontWeight:"var(--font-weight-semibold)"},children:I.icon||I.name.charAt(0).toUpperCase()}),a.jsx("button",{onClick:b=>{b.stopPropagation(),X(I)},disabled:m===I.id,style:{background:"transparent",border:"none",cursor:m===I.id?"wait":"pointer",padding:"var(--space-1)",borderRadius:"var(--radius-sm)",color:"var(--color-primary)",fontSize:"var(--font-size-lg)"},title:"Add to favorites",children:m===I.id?"...":"☆"})]}),a.jsxs("div",{children:[a.jsx("h3",{style:{fontSize:"var(--font-size-lg)",fontWeight:"var(--font-weight-medium)",color:"var(--color-accent)",marginBottom:"var(--space-1)"},children:I.name}),a.jsx("p",{style:{fontSize:"var(--font-size-sm)",color:"var(--color-primary)",display:"-webkit-box",WebkitLineClamp:2,WebkitBoxOrient:"vertical",overflow:"hidden",lineHeight:"var(--line-height-normal)"},children:I.description||"No description available"})]}),a.jsxs("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",marginTop:"auto"},children:[I.category&&a.jsx("span",{style:{fontSize:"var(--font-size-xs)",padding:"var(--space-1) var(--space-2)",background:"var(--color-light)",borderRadius:"var(--radius-full)",color:"var(--color-primary)"},children:I.category}),a.jsxs("span",{style:{fontSize:"var(--font-size-xs)",color:"var(--color-primary)"},children:[I.usage_count," uses"]})]}),a.jsx("button",{onClick:b=>{b.stopPropagation(),ae(I)},disabled:d===I.id,style:{width:"100%",padding:"var(--space-2) var(--space-4)",background:d===I.id?"var(--color-muted)":"var(--color-accent)",color:"var(--color-secondary)",border:"none",borderRadius:"var(--radius-sm)",fontSize:"var(--font-size-md)",fontWeight:"var(--font-weight-medium)",cursor:d===I.id?"wait":"pointer",transition:"background 0.2s"},children:d===I.id?"Starting...":"Use Agent"})]},I.id))}),l<u&&a.jsx("div",{className:"pagination",style:{display:"flex",justifyContent:"center",marginTop:"var(--space-8)"},children:a.jsx("button",{onClick:ze,style:{padding:"var(--space-3) var(--space-6)",background:"transparent",border:"1px solid var(--color-border)",borderRadius:"var(--radius-sm)",fontSize:"var(--font-size-md)",fontWeight:"var(--font-weight-medium)",color:"var(--color-accent)",cursor:"pointer",transition:"background 0.2s"},onMouseEnter:I=>{I.currentTarget.style.background="var(--color-light)"},onMouseLeave:I=>{I.currentTarget.style.background="transparent"},children:"Load More"})})]}),S&&a.jsx("div",{style:{position:"fixed",bottom:"var(--space-6)",right:"var(--space-6)",padding:"var(--space-3) var(--space-4)",background:"var(--color-accent)",color:"var(--color-secondary)",borderRadius:"var(--radius-sm)",boxShadow:"0 4px 12px rgba(0,0,0,0.15)",zIndex:1e3,fontSize:"var(--font-size-md)"},children:S})]})})}function Pm(){const e=Te(),[t,n]=g.useState([]),[r,i]=g.useState(!0),[s,o]=g.useState(null),[l,c]=g.useState(1),[u,v]=g.useState(0),[f,h]=g.useState(""),[w,k]=g.useState(null),[j,E]=g.useState(null),[m,p]=g.useState("updated_at"),[d,x]=g.useState("desc"),[S,y]=g.useState([]),[z,N]=g.useState(!1),[F,A]=g.useState({name:"",description:"",client_id:void 0}),[B,G]=g.useState(!1),[X,ae]=g.useState(null),[ze,K]=g.useState(null),I=async()=>{i(!0),o(null);try{const R={page:l,page_size:10,sort_by:m,order:d};f&&(R.search=f),w&&(R.client_id=w),j&&(R.status=j);const $=await Ri(R);n($.items),v($.pagination.total_pages)}catch(R){o(R.message)}finally{i(!1)}};g.useEffect(()=>{(async()=>{try{const[$,we]=await Promise.all([Ri({page:1,page_size:10,sort_by:"updated_at",order:"desc"}),pd()]);n($.items),v($.pagination.total_pages),y(we.items)}catch($){o($.message)}finally{i(!1)}})()},[]),g.useEffect(()=>{r||I()},[l,f,w,j,m,d]);const b=R=>{h(R),c(1)},C=(R,$)=>{R==="client"?k($||null):E($||null),c(1)},T=(R,$)=>{p(R),x($),c(1)},O=async R=>{if(R.preventDefault(),!!F.name.trim()){G(!0);try{const $=await nm({name:F.name,description:F.description||void 0,client_id:F.client_id||void 0});n(we=>[$,...we]),N(!1),A({name:"",description:"",client_id:void 0}),K("Project created successfully"),setTimeout(()=>K(null),3e3)}catch($){K($.message),setTimeout(()=>K(null),3e3)}finally{G(!1)}}},V=async R=>{if(window.confirm("Archive this project?")){ae(R);try{const $=await im(R);n(we=>we.map(L=>L.id===R?$:L)),K("Project archived"),setTimeout(()=>K(null),3e3)}catch($){K($.message),setTimeout(()=>K(null),3e3)}finally{ae(null)}}},xt=async R=>{if(window.confirm("Delete this project?")){ae(R);try{await rm(R),n($=>$.filter(we=>we.id!==R)),K("Project deleted"),setTimeout(()=>K(null),3e3)}catch($){K($.message),setTimeout(()=>K(null),3e3)}finally{ae(null)}}},Qe=R=>new Date(R).toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"}),Ut=R=>({display:"inline-block",padding:"var(--space-1) var(--space-2)",borderRadius:"var(--radius-sm)",fontSize:"var(--font-size-sm)",fontWeight:500,color:"#FFFFFF",background:{active:"#10B981",archived:"#6B7280",completed:"#3B82F6"}[R]||"var(--color-primary)",textTransform:"capitalize"}),Ke=[{key:"name",header:"Project Name",render:(R,$)=>a.jsx("span",{style:{color:"var(--color-warning)",cursor:"pointer",fontWeight:500},onClick:we=>{we.stopPropagation(),e(`/projects/${$.id}`)},children:$.name})},{key:"client_name",header:"Client",render:R=>a.jsx("span",{children:R||"—"})},{key:"status",header:"Status",render:R=>a.jsx("span",{style:Ut(String(R)),children:R})},{key:"created_at",header:"Created",render:R=>a.jsx("span",{children:Qe(String(R))})},{key:"id",header:"",render:(R,$)=>a.jsxs("div",{style:{display:"flex",gap:"var(--space-2)"},children:[a.jsx("button",{style:{padding:"var(--space-1) var(--space-2)",fontSize:"var(--font-size-sm)",background:"transparent",border:"1px solid var(--color-border)",borderRadius:"var(--radius-sm)",cursor:"pointer",color:"var(--color-primary)"},onClick:we=>{we.stopPropagation(),V($.id)},disabled:X===$.id||$.status==="archived",children:X===$.id?"...":"Archive"}),a.jsx("button",{style:{padding:"var(--space-1) var(--space-2)",fontSize:"var(--font-size-sm)",background:"transparent",border:"1px solid #FCA5A5",borderRadius:"var(--radius-sm)",cursor:"pointer",color:"#DC2626"},onClick:we=>{we.stopPropagation(),xt($.id)},disabled:X===$.id,children:X===$.id?"...":"Delete"})]})}];return a.jsx(He,{children:a.jsxs("div",{style:{padding:"var(--space-6)",paddingTop:"calc(72px + var(--space-6))"},children:[a.jsxs("div",{className:"page-header",style:{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"var(--space-6)"},children:[a.jsx("h1",{style:{fontSize:"var(--font-size-2xl)",fontWeight:600,color:"var(--color-accent)"},children:"Projects"}),a.jsx("button",{onClick:()=>N(!0),style:{padding:"var(--space-2) var(--space-4)",background:"var(--color-warning)",color:"var(--color-secondary)",border:"none",borderRadius:"var(--radius-sm)",fontSize:"var(--font-size-md)",fontWeight:500,cursor:"pointer"},children:"Create Project"})]}),s&&a.jsx("div",{className:"error-banner",role:"alert",style:{padding:"var(--space-3) var(--space-4)",background:"#FEF2F2",border:"1px solid #FCA5A5",borderRadius:"6px",color:"#DC2626",marginBottom:"var(--space-4)"},children:s}),a.jsxs("div",{className:"filter-bar",style:{display:"flex",gap:"var(--space-4)",marginBottom:"var(--space-4)",flexWrap:"wrap"},children:[a.jsx("input",{type:"text",placeholder:"Search projects",value:f,onChange:R=>b(R.target.value),style:{padding:"var(--space-2) var(--space-3)",border:"1px solid var(--color-border)",borderRadius:"var(--radius-sm)",fontSize:"var(--font-size-md)",minWidth:"200px",flex:1,maxWidth:"300px"}}),a.jsxs("select",{value:w||"",onChange:R=>C("client",R.target.value),style:{padding:"var(--space-2) var(--space-3)",border:"1px solid var(--color-border)",borderRadius:"var(--radius-sm)",fontSize:"var(--font-size-md)",minWidth:"150px",background:"var(--color-secondary)"},children:[a.jsx("option",{value:"",children:"All Clients"}),S.map(R=>a.jsx("option",{value:R.id,children:R.name},R.id))]}),a.jsxs("select",{value:j||"",onChange:R=>C("status",R.target.value),style:{padding:"var(--space-2) var(--space-3)",border:"1px solid var(--color-border)",borderRadius:"var(--radius-sm)",fontSize:"var(--font-size-md)",minWidth:"150px",background:"var(--color-secondary)"},children:[a.jsx("option",{value:"",children:"All Statuses"}),a.jsx("option",{value:"active",children:"Active"}),a.jsx("option",{value:"archived",children:"Archived"}),a.jsx("option",{value:"completed",children:"Completed"})]})]}),r&&a.jsx("div",{className:"skeleton-container",style:{display:"flex",flexDirection:"column",gap:"var(--space-2)"},children:Array.from({length:5}).map((R,$)=>a.jsx("div",{className:"skeleton-row",style:{height:"48px",borderRadius:"4px",background:"linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%)",backgroundSize:"200% 100%",animation:"skeleton-pulse 1.5s infinite"}},$))}),!r&&t.length===0&&a.jsxs("div",{className:"empty-state",style:{textAlign:"center",padding:"var(--space-16) var(--space-4)",color:"var(--color-text-secondary)"},children:[a.jsx("p",{style:{fontSize:"1rem",fontWeight:500},children:"No projects yet."}),a.jsx("p",{style:{fontSize:"0.875rem",marginTop:"var(--space-2)"},children:"Create your first project to get started."})]}),!r&&t.length>0&&a.jsxs(a.Fragment,{children:[a.jsx("div",{className:"data-table-wrapper",children:a.jsx(ea,{columns:Ke,data:t,sortable:!0,onSort:T,onRowClick:R=>e(`/projects/${R.id}`)})}),u>1&&a.jsxs("div",{className:"pagination",style:{display:"flex",justifyContent:"center",alignItems:"center",gap:"var(--space-2)",marginTop:"var(--space-4)"},children:[a.jsx("button",{onClick:()=>c(R=>Math.max(1,R-1)),disabled:l===1,style:{padding:"var(--space-2) var(--space-3)",border:"1px solid var(--color-border)",borderRadius:"var(--radius-sm)",background:"var(--color-secondary)",cursor:l===1?"not-allowed":"pointer",opacity:l===1?.5:1},children:"Previous"}),a.jsxs("span",{style:{fontSize:"var(--font-size-md)",color:"var(--color-primary)"},children:["Page ",l," of ",u]}),a.jsx("button",{onClick:()=>c(R=>Math.min(u,R+1)),disabled:l===u,style:{padding:"var(--space-2) var(--space-3)",border:"1px solid var(--color-border)",borderRadius:"var(--radius-sm)",background:"var(--color-secondary)",cursor:l===u?"not-allowed":"pointer",opacity:l===u?.5:1},children:"Next"})]})]}),z&&a.jsx("div",{style:{position:"fixed",top:0,left:0,right:0,bottom:0,background:"rgba(0,0,0,0.5)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:1e3},onClick:()=>N(!1),children:a.jsxs("div",{style:{background:"var(--color-secondary)",borderRadius:"var(--radius-lg)",padding:"var(--space-6)",width:"100%",maxWidth:"480px",boxShadow:"var(--shadow-card)"},onClick:R=>R.stopPropagation(),children:[a.jsx("h2",{style:{fontSize:"var(--font-size-lg)",fontWeight:600,marginBottom:"var(--space-4)",color:"var(--color-accent)"},children:"Create Project"}),a.jsxs("form",{onSubmit:O,children:[a.jsxs("div",{style:{marginBottom:"var(--space-4)"},children:[a.jsx("label",{style:{display:"block",fontSize:"var(--font-size-sm)",fontWeight:500,marginBottom:"var(--space-1)",color:"var(--color-accent)"},children:"Project Name *"}),a.jsx("input",{type:"text",value:F.name,onChange:R=>A($=>({...$,name:R.target.value})),required:!0,style:{width:"100%",padding:"var(--space-2) var(--space-3)",border:"1px solid var(--color-border)",borderRadius:"var(--radius-sm)",fontSize:"var(--font-size-md)"}})]}),a.jsxs("div",{style:{marginBottom:"var(--space-4)"},children:[a.jsx("label",{style:{display:"block",fontSize:"var(--font-size-sm)",fontWeight:500,marginBottom:"var(--space-1)",color:"var(--color-accent)"},children:"Description"}),a.jsx("textarea",{value:F.description||"",onChange:R=>A($=>({...$,description:R.target.value})),rows:3,style:{width:"100%",padding:"var(--space-2) var(--space-3)",border:"1px solid var(--color-border)",borderRadius:"var(--radius-sm)",fontSize:"var(--font-size-md)",resize:"vertical"}})]}),a.jsxs("div",{style:{marginBottom:"var(--space-6)"},children:[a.jsx("label",{style:{display:"block",fontSize:"var(--font-size-sm)",fontWeight:500,marginBottom:"var(--space-1)",color:"var(--color-accent)"},children:"Client"}),a.jsxs("select",{value:F.client_id||"",onChange:R=>A($=>({...$,client_id:R.target.value||void 0})),style:{width:"100%",padding:"var(--space-2) var(--space-3)",border:"1px solid var(--color-border)",borderRadius:"var(--radius-sm)",fontSize:"var(--font-size-md)",background:"var(--color-secondary)"},children:[a.jsx("option",{value:"",children:"Select a client"}),S.map(R=>a.jsx("option",{value:R.id,children:R.name},R.id))]})]}),a.jsxs("div",{style:{display:"flex",gap:"var(--space-3)",justifyContent:"flex-end"},children:[a.jsx("button",{type:"button",onClick:()=>N(!1),style:{padding:"var(--space-2) var(--space-4)",border:"1px solid var(--color-border)",borderRadius:"var(--radius-sm)",background:"transparent",cursor:"pointer",fontSize:"var(--font-size-md)"},children:"Cancel"}),a.jsx("button",{type:"submit",disabled:B||!F.name.trim(),style:{padding:"var(--space-2) var(--space-4)",background:"var(--color-warning)",color:"var(--color-secondary)",border:"none",borderRadius:"var(--radius-sm)",fontSize:"var(--font-size-md)",fontWeight:500,cursor:B?"not-allowed":"pointer",opacity:B?.7:1},children:B?"Creating...":"Create Project"})]})]})]})}),ze&&a.jsx("div",{style:{position:"fixed",bottom:"var(--space-6)",right:"var(--space-6)",padding:"var(--space-3) var(--space-4)",background:"var(--color-surface)",color:"var(--color-secondary)",borderRadius:"var(--radius-sm)",boxShadow:"var(--shadow-card)",zIndex:1001,fontSize:"var(--font-size-md)"},children:ze})]})})}const Tm=["News Digest","Data Analyst","Support Agent","Researcher","Custom"],Rm=["agent","project","chat"];function Im(){const e=Te(),[t,n]=g.useState([]),[r,i]=g.useState(!0),[s,o]=g.useState(null),[l,c]=g.useState(null),[u,v]=g.useState(1),[f,h]=g.useState(0),[w,k]=g.useState(null),j=async()=>{i(!0),o(null);try{const y={page:u,page_size:20};l&&(y.type=l);const z=await vm(y);n(z.items),h(z.pagination.total_pages)}catch(y){o(y.message)}finally{i(!1)}};g.useEffect(()=>{j()},[l,u]);const E=y=>{c(y),v(1)},m=async(y,z)=>{z.stopPropagation(),k(y);try{await ym(y),n(N=>N.filter(F=>F.id!==y))}catch(N){o(N.message)}finally{k(null)}},p=y=>{switch(y.item_type){case"agent":e(`/agents/${y.item_id}`);break;case"project":e(`/projects/${y.item_id}`);break;case"chat":e(`/chats/${y.item_id}`);break}},d=y=>new Date(y).toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"}),x=y=>{switch(y){case"agent":return"#8B5CF6";case"project":return"#3B82F6";case"chat":return"#10B981";default:return"var(--color-primary)"}},S=[{key:"item_name",header:"Name",render:(y,z)=>a.jsx("span",{style:{color:"var(--color-accent)",fontWeight:500,cursor:"pointer"},children:z.item_name})},{key:"item_type",header:"Type",render:y=>a.jsx("span",{style:{display:"inline-block",padding:"var(--space-1) var(--space-2)",borderRadius:"var(--radius-sm)",backgroundColor:x(y),color:"var(--color-secondary)",fontSize:"var(--font-size-sm)",fontWeight:500,textTransform:"capitalize"},children:y})},{key:"item_description",header:"Description",render:y=>a.jsx("span",{style:{color:"var(--color-primary)",fontSize:"var(--font-size-md)"},children:y||"—"})},{key:"created_at",header:"Added",render:y=>a.jsx("span",{style:{color:"var(--color-primary)",fontSize:"var(--font-size-sm)"},children:d(y)})},{key:"id",header:"",render:(y,z)=>a.jsx("button",{onClick:N=>m(z.id,N),disabled:w===z.id,style:{padding:"var(--space-1) var(--space-2)",border:"1px solid var(--color-border)",borderRadius:"var(--radius-sm)",background:"transparent",color:w===z.id?"var(--color-primary)":"var(--color-accent)",cursor:w===z.id?"not-allowed":"pointer",fontSize:"var(--font-size-sm)",fontWeight:500,transition:"background 0.2s"},onMouseEnter:N=>{w!==z.id&&(N.currentTarget.style.background="var(--color-light)")},onMouseLeave:N=>{N.currentTarget.style.background="transparent"},children:w===z.id?"Removing…":"Remove"})}];return a.jsx(He,{children:a.jsxs("main",{className:"page-content",style:{padding:"var(--space-8) var(--space-6)",paddingTop:"calc(72px + var(--space-6))"},children:[a.jsxs("div",{className:"page-header",style:{marginBottom:"var(--space-6)"},children:[a.jsx("h1",{style:{fontSize:"var(--font-size-2xl)",fontWeight:600,color:"var(--color-accent)"},children:"Favorites"}),a.jsx("p",{style:{fontSize:"var(--font-size-md)",color:"var(--color-primary)",marginTop:"var(--space-1)"},children:"Manage your bookmarked agents, projects, and chats"})]}),a.jsxs("div",{className:"type-tabs",style:{display:"flex",gap:"var(--space-2)",marginBottom:"var(--space-4)",borderBottom:"1px solid var(--color-border)",paddingBottom:"var(--space-3)"},children:[a.jsx("button",{onClick:()=>E(null),style:{padding:"var(--space-2) var(--space-4)",border:"none",borderRadius:"var(--radius-sm)",background:l===null?"var(--color-accent)":"transparent",color:l===null?"var(--color-secondary)":"var(--color-primary)",cursor:"pointer",fontSize:"var(--font-size-md)",fontWeight:500,transition:"background 0.2s, color 0.2s"},children:"All"}),Rm.map(y=>a.jsxs("button",{onClick:()=>E(y),style:{padding:"var(--space-2) var(--space-4)",border:"none",borderRadius:"var(--radius-sm)",background:l===y?"var(--color-accent)":"transparent",color:l===y?"var(--color-secondary)":"var(--color-primary)",cursor:"pointer",fontSize:"var(--font-size-md)",fontWeight:500,textTransform:"capitalize",transition:"background 0.2s, color 0.2s"},children:[y,"s"]},y))]}),s&&a.jsx("div",{className:"error-banner",role:"alert",style:{padding:"var(--space-3) var(--space-4)",background:"#FEF2F2",border:"1px solid #FCA5A5",borderRadius:"6px",color:"#DC2626",marginBottom:"var(--space-4)"},children:s}),r&&a.jsx("div",{className:"skeleton-container",style:{display:"flex",flexDirection:"column",gap:"var(--space-2)"},children:Array.from({length:5}).map((y,z)=>a.jsx("div",{className:"skeleton-row",style:{height:"48px",borderRadius:"4px",background:"linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%)",backgroundSize:"200% 100%",animation:"skeleton-pulse 1.5s infinite"}},z))}),!r&&t.length===0&&a.jsxs("div",{className:"empty-state",style:{textAlign:"center",padding:"var(--space-16) var(--space-4)",color:"var(--color-text-secondary)"},children:[a.jsx("p",{style:{fontSize:"1rem",fontWeight:500,color:"var(--color-primary)"},children:"No favorites yet"}),a.jsx("p",{style:{fontSize:"0.875rem",marginTop:"var(--space-2)",color:"var(--color-primary)"},children:"Bookmark agents, projects, and chats to quickly access them here."})]}),!r&&t.length>0&&a.jsx("div",{className:"data-table-wrapper",children:a.jsx(ea,{columns:S,data:t,onRowClick:p,sortable:!0,onSort:(y,z)=>{const N=[...t].sort((F,A)=>{const B=F[y],G=A[y];return B==null?1:G==null?-1:B<G?z==="asc"?-1:1:B>G?z==="asc"?1:-1:0});n(N)}})}),!r&&f>1&&a.jsxs("div",{style:{display:"flex",justifyContent:"center",alignItems:"center",gap:"var(--space-2)",marginTop:"var(--space-6)"},children:[a.jsx("button",{onClick:()=>v(y=>Math.max(1,y-1)),disabled:u===1,style:{padding:"var(--space-2) var(--space-3)",border:"1px solid var(--color-border)",borderRadius:"var(--radius-sm)",background:"transparent",color:u===1?"var(--color-muted)":"var(--color-accent)",cursor:u===1?"not-allowed":"pointer",fontSize:"var(--font-size-sm)"},children:"Previous"}),a.jsxs("span",{style:{fontSize:"var(--font-size-sm)",color:"var(--color-primary)"},children:["Page ",u," of ",f]}),a.jsx("button",{onClick:()=>v(y=>Math.min(f,y+1)),disabled:u===f,style:{padding:"var(--space-2) var(--space-3)",border:"1px solid var(--color-border)",borderRadius:"var(--radius-sm)",background:"transparent",color:u===f?"var(--color-muted)":"var(--color-accent)",cursor:u===f?"not-allowed":"pointer",fontSize:"var(--font-size-sm)"},children:"Next"})]})]})})}const Dm=[{value:null,label:"All"},{value:"project",label:"Projects"},{value:"chat",label:"Chats"},{value:"agent",label:"Agents"}],Am={project:"#3B82F6",chat:"#10B981",agent:"#8B5CF6"};function Lm(){const[e,t]=g.useState([]),[n,r]=g.useState(!0),[i,s]=g.useState(null),[o,l]=g.useState(null),[c,u]=g.useState(1),[v,f]=g.useState(0),[h,w]=g.useState(null),k=async()=>{var d;r(!0),s(null);try{const x={page:c,page_size:20};o&&(x.type=o);const S=await jm(x);t(S.items),f(((d=S.pagination)==null?void 0:d.total_pages)||0)}catch(x){s(x.message)}finally{r(!1)}};g.useEffect(()=>{k()},[o,c]);const j=d=>{l(d),u(1)},E=async d=>{if(window.confirm("Restore this item?")){w(d.id);try{await km(d.id),t(x=>x.filter(S=>S.id!==d.id))}catch(x){s(x.message)}finally{w(null)}}},m=d=>new Date(d).toLocaleDateString("en-US",{year:"numeric",month:"short",day:"numeric"}),p=[{key:"item_name",header:"Name",render:d=>a.jsx("span",{style:{fontWeight:500,color:"var(--color-accent)"},children:String(d)})},{key:"item_type",header:"Type",render:d=>{const x=d;return a.jsx("span",{style:{display:"inline-block",padding:"var(--space-1) var(--space-2)",borderRadius:"var(--radius-sm)",backgroundColor:Am[x],color:"var(--color-secondary)",fontSize:"var(--font-size-sm)",fontWeight:500,textTransform:"capitalize"},children:x})}},{key:"archived_at",header:"Archived",render:d=>a.jsx("span",{style:{color:"var(--color-primary)",fontSize:"var(--font-size-md)"},children:m(String(d))})},{key:"id",header:"",render:(d,x)=>a.jsx("button",{onClick:S=>{S.stopPropagation(),E(x)},disabled:h===x.id,style:{padding:"var(--space-2) var(--space-3)",borderRadius:"var(--radius-sm)",border:"1px solid var(--color-border)",background:"var(--color-secondary)",color:"var(--color-accent)",fontSize:"var(--font-size-sm)",fontWeight:500,cursor:h===x.id?"not-allowed":"pointer",opacity:h===x.id?.6:1,transition:"background 0.2s"},children:h===x.id?"Restoring…":"Restore"})}];return a.jsx(He,{children:a.jsxs("main",{className:"page-content",style:{padding:"var(--space-6)"},children:[a.jsxs("div",{className:"page-header",style:{marginBottom:"var(--space-6)",paddingTop:"var(--space-16)"},children:[a.jsx("h1",{style:{fontSize:"var(--font-size-2xl)",fontWeight:600,color:"var(--color-accent)",margin:0},children:"Archives"}),a.jsx("p",{style:{fontSize:"var(--font-size-md)",color:"var(--color-primary)",marginTop:"var(--space-2)"},children:"View and restore archived projects, chats, and agents"})]}),a.jsx("div",{className:"type-tabs",style:{display:"flex",gap:"var(--space-2)",marginBottom:"var(--space-4)",borderBottom:"1px solid var(--color-border)",paddingBottom:"var(--space-3)"},children:Dm.map(d=>a.jsx("button",{onClick:()=>j(d.value),style:{padding:"var(--space-2) var(--space-4)",borderRadius:"var(--radius-sm)",border:"none",background:o===d.value?"var(--color-accent)":"transparent",color:o===d.value?"var(--color-secondary)":"var(--color-primary)",fontSize:"var(--font-size-md)",fontWeight:500,cursor:"pointer",transition:"background 0.2s, color 0.2s"},children:d.label},d.label))}),i&&a.jsx("div",{className:"error-banner",role:"alert",style:{padding:"var(--space-3) var(--space-4)",background:"#FEF2F2",border:"1px solid #FCA5A5",borderRadius:"6px",color:"#DC2626",marginBottom:"var(--space-4)"},children:i}),n&&a.jsx("div",{className:"skeleton-container",style:{display:"flex",flexDirection:"column",gap:"var(--space-2)"},children:Array.from({length:5}).map((d,x)=>a.jsx("div",{className:"skeleton-row",style:{height:"48px",borderRadius:"4px",background:"linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%)",backgroundSize:"200% 100%",animation:"skeleton-pulse 1.5s infinite"}},x))}),!n&&e.length===0&&a.jsxs("div",{className:"empty-state",style:{textAlign:"center",padding:"var(--space-16) var(--space-4)",color:"var(--color-text-secondary)"},children:[a.jsx("p",{style:{fontSize:"1rem",fontWeight:500,color:"var(--color-primary)"},children:"No archived items"}),a.jsx("p",{style:{fontSize:"0.875rem",marginTop:"var(--space-2)",color:"var(--color-primary)"},children:"Items you archive will appear here for easy restoration."})]}),!n&&e.length>0&&a.jsx("div",{className:"data-table-wrapper",children:a.jsx(ea,{columns:p,data:e,sortable:!0,onSort:(d,x)=>{const S=[...e].sort((y,z)=>{const N=y[d],F=z[d];return N===void 0||F===void 0?0:N<F?x==="asc"?-1:1:N>F?x==="asc"?1:-1:0});t(S)},emptyMessage:"No archived items"})}),!n&&v>1&&a.jsxs("div",{style:{display:"flex",justifyContent:"center",alignItems:"center",gap:"var(--space-3)",marginTop:"var(--space-6)"},children:[a.jsx("button",{onClick:()=>u(d=>Math.max(1,d-1)),disabled:c===1,style:{padding:"var(--space-2) var(--space-3)",borderRadius:"var(--radius-sm)",border:"1px solid var(--color-border)",background:"var(--color-secondary)",color:"var(--color-accent)",cursor:c===1?"not-allowed":"pointer",opacity:c===1?.5:1},children:"Previous"}),a.jsxs("span",{style:{fontSize:"var(--font-size-md)",color:"var(--color-primary)"},children:["Page ",c," of ",v]}),a.jsx("button",{onClick:()=>u(d=>Math.min(v,d+1)),disabled:c===v,style:{padding:"var(--space-2) var(--space-3)",borderRadius:"var(--radius-sm)",border:"1px solid var(--color-border)",background:"var(--color-secondary)",color:"var(--color-accent)",cursor:c===v?"not-allowed":"pointer",opacity:c===v?.5:1},children:"Next"})]})]})})}const $m=[{id:"robot",src:`${P}/icons/agent-creation-8.svg`},{id:"chat",src:`${P}/icons/agent-creation-9.svg`},{id:"heart",src:`${P}/icons/agent-creation-10.svg`},{id:"bolt",src:`${P}/icons/agent-creation-11.svg`},{id:"chart",src:`${P}/icons/agent-creation-12.svg`},{id:"star",src:`${P}/icons/rain-cloud.svg`}],Om=[{key:"identity",label:"Identity"},{key:"instructions",label:"Instructions"},{key:"intelligence",label:"Intelligence"},{key:"knowledge",label:"Knowledge"},{key:"preview",label:"Test & Preview"},{key:"publish",label:"Publish"}];function Mm(){const e=Te(),{state:t,setState:n}=Mn(),[r,i]=g.useState(""),[s,o]=g.useState(""),[l,c]=g.useState(null),[u,v]=g.useState(!1),[f,h]=g.useState({});g.useEffect(()=>{t.identity&&(i(t.identity.name||""),o(t.identity.description||""),c(t.identity.icon||null))},[t.identity]);const w=x=>{i(x.target.value),f.name&&h(S=>({...S,name:""}))},k=x=>{o(x.target.value)},j=x=>{c(x)},E=()=>{const x={};return r.trim()||(x.name="Agent name is required"),h(x),Object.keys(x).length===0},m=async()=>{if(E()){v(!0);try{const x={name:r.trim(),description:s.trim()||void 0,icon:l||void 0},S=await om(x);n(y=>({...y,agentId:S.id,identity:{name:r.trim(),description:s.trim(),icon:l},currentStep:2})),e("/agents/create/instructions")}catch(x){h({submit:x.message})}finally{v(!1)}}},p=()=>{window.confirm("Discard agent creation?")&&e("/")},d=5;return a.jsxs(He,{children:[a.jsx("style",{children:`
        .identity-page {
          display: flex;
          gap: var(--space-6);
          padding: var(--space-6);
          min-height: calc(100vh - 72px);
          background: linear-gradient(155deg, #FFFFFF 0%, #F6F9F8 100%);
          position: relative;
        }
        .identity-page::before {
          content: '';
          position: absolute;
          top: -356px;
          left: 647px;
          width: 496px;
          height: 496px;
          background: rgba(239, 236, 229, 0.54);
          filter: blur(300px);
          pointer-events: none;
        }
        .wizard-sidebar {
          width: 197px;
          min-width: 197px;
          background: #FFFFFF;
          border: 1px solid var(--color-border);
          border-radius: var(--radius-sm);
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
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: #1D163D;
          line-height: 100%;
          letter-spacing: -0.14px;
        }
        .progress-container {
          display: flex;
          flex-direction: column;
          gap: var(--space-1);
        }
        .progress-bar-bg {
          width: 166px;
          height: 6px;
          background: rgba(223, 231, 232, 0.6);
          border-radius: 888px;
          overflow: hidden;
        }
        .progress-bar-fill {
          height: 100%;
          background: linear-gradient(153deg, #46AFB8 0%, #D9A439 100%);
          border-radius: 888px;
          transition: width 0.3s ease;
        }
        .progress-text {
          font-size: var(--font-size-xs);
          font-weight: var(--font-weight-regular);
          color: #74777A;
          letter-spacing: -0.1px;
        }
        .wizard-steps-list {
          display: flex;
          flex-direction: column;
          gap: var(--space-5);
          padding-top: var(--space-4);
          border-top: 1px solid var(--color-border);
        }
        .wizard-step-item {
          display: flex;
          align-items: center;
          gap: var(--space-2);
        }
        .step-indicator {
          width: 14px;
          height: 14px;
          border-radius: 50%;
          border: 2px solid var(--color-border);
          flex-shrink: 0;
        }
        .step-indicator.active {
          border-color: #46AFB8;
        }
        .step-indicator.completed {
          border-color: #46AFB8;
          background: #46AFB8;
        }
        .step-label {
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-regular);
          color: #74777A;
          line-height: 150%;
          letter-spacing: -0.14px;
        }
        .step-label.active {
          font-weight: var(--font-weight-medium);
          color: #1D163D;
        }
        .wizard-main {
          flex: 1;
          display: flex;
          flex-direction: column;
        }
        .wizard-header {
          margin-bottom: var(--space-8);
        }
        .wizard-title {
          font-size: var(--font-size-2xl);
          font-weight: var(--font-weight-medium);
          color: #1D163D;
          line-height: 100%;
          margin-bottom: var(--space-2);
        }
        .wizard-subtitle {
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-regular);
          color: #74777A;
          line-height: 100%;
        }
        .form-section {
          display: flex;
          flex-direction: column;
          gap: var(--space-6);
          max-width: 771px;
        }
        .form-group {
          display: flex;
          flex-direction: column;
          gap: var(--space-2);
        }
        .form-label {
          font-size: var(--font-size-sm);
          font-weight: var(--font-weight-regular);
          color: #74777A;
          letter-spacing: -0.12px;
          display: flex;
          align-items: center;
          gap: var(--space-1);
        }
        .required-asterisk {
          color: #74777A;
        }
        .form-input {
          width: 100%;
          height: 40px;
          padding: 0 15px;
          border: 1px solid var(--color-border);
          border-radius: var(--radius-sm);
          background: #FFFFFF;
          font-size: var(--font-size-md);
          font-family: var(--font-family);
          color: #1D163D;
          outline: none;
          transition: border-color 0.2s;
        }
        .form-input::placeholder {
          color: rgba(116, 119, 122, 0.5);
          letter-spacing: -0.28px;
        }
        .form-input:focus {
          border-color: #46AFB8;
        }
        .form-input.error {
          border-color: #E74C3C;
        }
        .form-textarea {
          width: 100%;
          height: 113px;
          padding: 13px 16px;
          border: 1px solid var(--color-border);
          border-radius: var(--radius-sm);
          background: #FFFFFF;
          font-size: var(--font-size-md);
          font-family: var(--font-family);
          color: #1D163D;
          outline: none;
          resize: none;
          transition: border-color 0.2s;
        }
        .form-textarea::placeholder {
          color: rgba(116, 119, 122, 0.5);
          letter-spacing: -0.28px;
        }
        .form-textarea:focus {
          border-color: #46AFB8;
        }
        .description-label-wrap {
          display: flex;
          align-items: center;
          gap: var(--space-1);
          position: relative;
        }
        .info-icon {
          width: 15px;
          height: 15px;
          cursor: help;
        }
        .error-message {
          font-size: var(--font-size-sm);
          color: #E74C3C;
          margin-top: var(--space-1);
        }
        .icon-grid {
          display: flex;
          gap: var(--space-3);
          flex-wrap: wrap;
        }
        .icon-option {
          width: 54px;
          height: 54px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #FFFFFF;
          border: 1px solid var(--color-border);
          border-radius: var(--radius-sm);
          cursor: pointer;
          transition: border-color 0.2s, background 0.2s;
        }
        .icon-option:hover {
          border-color: #46AFB8;
        }
        .icon-option.selected {
          border-color: #46AFB8;
          background: rgba(70, 175, 184, 0.1);
        }
        .icon-option img {
          width: 24px;
          height: 24px;
        }
        .wizard-footer {
          position: fixed;
          bottom: 0;
          left: 240px;
          right: 0;
          height: 73px;
          background: #FFFEFE;
          border-radius: var(--radius-sm);
          box-shadow: 0px -2px 17px 0px rgba(55, 99, 103, 0.08);
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 var(--space-4);
          z-index: 100;
        }
        .btn-previous {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: var(--space-3);
          padding: var(--space-3) var(--space-4);
          height: 40px;
          background: #FFFFFF;
          border: 1px solid #46AFB8;
          border-radius: var(--radius-sm);
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: #1D163D;
          cursor: pointer;
          transition: background 0.2s;
        }
        .btn-previous:hover {
          background: rgba(70, 175, 184, 0.1);
        }
        .btn-next {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: var(--space-3);
          padding: var(--space-3) var(--space-4);
          min-width: 120px;
          height: 40px;
          background: #46AFB8;
          border: none;
          border-radius: var(--radius-sm);
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: #FFFFFF;
          cursor: pointer;
          transition: opacity 0.2s;
        }
        .btn-next:hover {
          opacity: 0.9;
        }
        .btn-next:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        .close-tab {
          display: flex;
          align-items: center;
          gap: var(--space-2);
          position: absolute;
          top: var(--space-4);
          right: var(--space-4);
        }
        .tab-label {
          font-size: var(--font-size-sm);
          color: #1D163D;
          letter-spacing: -0.12px;
        }
        .close-btn {
          width: 16px;
          height: 16px;
          background: none;
          border: none;
          cursor: pointer;
          padding: 0;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .close-btn img {
          width: 7px;
          height: 7px;
        }
        .content-wrapper {
          padding-bottom: 100px;
        }
        .chat-panel {
          width: 376px;
          min-width: 376px;
          display: flex;
          flex-direction: column;
          gap: var(--space-4);
        }
        .chat-hint {
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-regular);
          color: #1D163D;
          line-height: 150%;
          letter-spacing: -0.15px;
        }
        .chat-actions {
          display: flex;
          align-items: center;
          gap: var(--space-4);
        }
        .chat-action-item {
          display: flex;
          align-items: center;
          gap: var(--space-1);
        }
        .chat-action-item img {
          width: 16px;
          height: 16px;
        }
        .chat-action-item span {
          font-size: 11px;
          font-weight: var(--font-weight-regular);
          color: #74777A;
          line-height: 150%;
          letter-spacing: -0.12px;
        }
      `}),a.jsxs("div",{className:"identity-page",children:[a.jsxs("div",{className:"close-tab",children:[a.jsx("span",{className:"tab-label",children:"Agent creation"}),a.jsx("button",{className:"close-btn",onClick:p,"aria-label":"Close",children:a.jsx("img",{src:`${P}/icons/agent-creation-6.svg`,alt:"Close"})})]}),a.jsxs("div",{className:"wizard-sidebar",children:[a.jsxs("div",{className:"wizard-sidebar-header",children:[a.jsx("span",{className:"wizard-sidebar-title",children:"Create Agent"}),a.jsxs("div",{className:"progress-container",children:[a.jsx("div",{className:"progress-bar-bg",children:a.jsx("div",{className:"progress-bar-fill",style:{width:`${d}%`}})}),a.jsxs("span",{className:"progress-text",children:[d,"% completed"]})]})]}),a.jsx("div",{className:"wizard-steps-list",children:Om.map((x,S)=>a.jsxs("div",{className:"wizard-step-item",children:[a.jsx("div",{className:`step-indicator ${S===0?"active":""} ${S<0?"completed":""}`}),a.jsx("span",{className:`step-label ${S===0?"active":""}`,children:x.label})]},x.key))})]}),a.jsx("div",{className:"wizard-main",children:a.jsxs("div",{className:"content-wrapper",children:[a.jsxs("div",{className:"wizard-header",children:[a.jsx("h1",{className:"wizard-title",children:"Create Your Agent Identity"}),a.jsx("p",{className:"wizard-subtitle",children:"Start with the basics - what to call this agent and how to identify it across your workspace"})]}),a.jsxs("div",{className:"form-section",children:[a.jsxs("div",{className:"form-group",children:[a.jsxs("label",{className:"form-label",children:["Agent Name ",a.jsx("span",{className:"required-asterisk",children:"*"})]}),a.jsx("input",{type:"text",className:`form-input ${f.name?"error":""}`,placeholder:"e.g., Research Assistant, Data Analyst...",value:r,onChange:w}),f.name&&a.jsx("span",{className:"error-message",children:f.name})]}),a.jsxs("div",{className:"form-group",children:[a.jsxs("div",{className:"description-label-wrap",children:[a.jsx("label",{className:"form-label",children:"Agent Description"}),a.jsx("img",{src:`${P}/icons/info-circle.svg`,alt:"Info",className:"info-icon"})]}),a.jsx("textarea",{className:"form-textarea",placeholder:"Describe what your agent does...",value:s,onChange:k})]}),a.jsxs("div",{className:"form-group",children:[a.jsx("label",{className:"form-label",children:"Select Agent Icon"}),a.jsx("div",{className:"icon-grid",children:$m.map(x=>a.jsx("button",{type:"button",className:`icon-option ${l===x.id?"selected":""}`,onClick:()=>j(x.id),children:a.jsx("img",{src:x.src,alt:x.id})},x.id))})]}),f.submit&&a.jsx("span",{className:"error-message",children:f.submit})]})]})}),a.jsxs("div",{className:"chat-panel",children:[a.jsx("p",{className:"chat-hint",children:"Create an agent to automate tasks, generate insights, and support your workflows. Customize its behavior, knowledge, and capabilities to get consistent, goal-driven results"}),a.jsxs("div",{className:"chat-actions",children:[a.jsxs("div",{className:"chat-action-item",children:[a.jsx("img",{src:`${P}/icons/clock.svg`,alt:"Time"}),a.jsx("span",{children:"2s"})]}),a.jsx("img",{src:`${P}/icons/copy-06.svg`,alt:"Copy",style:{width:16,height:16}}),a.jsx("img",{src:`${P}/icons/thumbs-up.svg`,alt:"Like",style:{width:16,height:16}}),a.jsx("img",{src:`${P}/icons/thumbs-down.svg`,alt:"Dislike",style:{width:16,height:16}}),a.jsx("img",{src:`${P}/icons/container-6.svg`,alt:"More",style:{width:16,height:16}})]})]}),a.jsxs("div",{className:"wizard-footer",children:[a.jsx("button",{className:"btn-previous",onClick:()=>e("/"),children:"Previous"}),a.jsx("button",{className:"btn-next",onClick:m,disabled:u,children:u?"Creating...":"Next"})]})]})]})}const Bm={"News Digest":"News Digest","Data Analyst":"Data Analyst","Support Agent":"Support Agent",Researcher:"Researcher",Custom:"Custom"};function Um(){var x,S;const e=Te(),{state:t,setState:n}=Mn(),[r,i]=g.useState(((x=t.instructions)==null?void 0:x.content)||""),[s,o]=g.useState(((S=t.instructions)==null?void 0:S.template)||null),[l,c]=g.useState(!1),[u,v]=g.useState(!1),[f,h]=g.useState({});g.useEffect(()=>{t.instructions&&(i(t.instructions.content),o(t.instructions.template))},[t.instructions]);const w=async y=>{var z,N;if(o(y),y==="Custom"){i("");return}c(!0),h({});try{const F=await Ul({template:y,agent_name:(z=t.identity)==null?void 0:z.name,agent_description:(N=t.identity)==null?void 0:N.description});i(F.instructions)}catch(F){h({generate:F.message})}finally{c(!1)}},k=async()=>{var y,z;if(!(!s||s==="Custom")){c(!0),h({});try{const N=await Ul({template:s,agent_name:(y=t.identity)==null?void 0:y.name,agent_description:(z=t.identity)==null?void 0:z.description});i(N.instructions)}catch(N){h({generate:N.message})}finally{c(!1)}}},j=async()=>{if(r.trim()){c(!0),h({});try{const y=await hm({current_instructions:r});i(y.instructions)}catch(y){h({improve:y.message})}finally{c(!1)}}},E=y=>{i(y),f.instructions&&h(z=>({...z,instructions:""}))},m=()=>{n(y=>({...y,instructions:{template:s,content:r}})),e("/agents/create")},p=async()=>{if(!r.trim()){h({instructions:"Instructions are required"});return}v(!0),h({});try{t.agentId&&await qi(t.agentId,{instructions:r,instruction_template:s,current_step:3}),n(y=>({...y,instructions:{template:s,content:r},currentStep:3})),e("/agents/create/intelligence")}catch(y){h({submit:y.message})}finally{v(!1)}},d=Math.round(t.currentStep/6*100);return a.jsxs(He,{children:[a.jsxs("div",{className:"instructions-page",children:[a.jsxs("div",{className:"instructions-container",children:[a.jsx("div",{className:"instructions-sidebar",children:a.jsxs("div",{className:"sidebar-card",children:[a.jsx("h3",{className:"sidebar-title",children:"Create Agent"}),a.jsxs("div",{className:"progress-section",children:[a.jsx("div",{className:"progress-bar-container",children:a.jsx("div",{className:"progress-bar",style:{width:`${d}%`}})}),a.jsxs("span",{className:"progress-text",children:[d,"% completed"]})]}),a.jsxs("div",{className:"steps-list",children:[a.jsxs("div",{className:"step-item completed",children:[a.jsx("div",{className:"step-indicator completed",children:a.jsx("img",{src:`${P}/icons/check.svg`,alt:"check",style:{width:10,height:10}})}),a.jsx("span",{className:"step-label active",children:"Identity"})]}),a.jsxs("div",{className:"step-item active",children:[a.jsx("div",{className:"step-indicator active"}),a.jsx("span",{className:"step-label active",children:"Instructions"})]}),a.jsxs("div",{className:"step-item",children:[a.jsx("div",{className:"step-indicator"}),a.jsx("span",{className:"step-label",children:"Intelligence"})]}),a.jsxs("div",{className:"step-item",children:[a.jsx("div",{className:"step-indicator"}),a.jsx("span",{className:"step-label",children:"Knowledge"})]}),a.jsxs("div",{className:"step-item",children:[a.jsx("div",{className:"step-indicator"}),a.jsx("span",{className:"step-label",children:"Test & Preview"})]}),a.jsxs("div",{className:"step-item",children:[a.jsx("div",{className:"step-indicator"}),a.jsx("span",{className:"step-label",children:"Publish"})]})]})]})}),a.jsxs("div",{className:"instructions-main",children:[a.jsxs("div",{className:"wizard-header",children:[a.jsx("h1",{className:"wizard-title",children:"Define Agent Instructions"}),a.jsx("p",{className:"wizard-subtitle",children:"Tell your agent how to behave and what to prioritize"})]}),a.jsxs("div",{className:"template-selector",children:[a.jsx("label",{className:"template-label",children:"Quick Templates"}),a.jsx("div",{className:"template-buttons",children:Tm.map(y=>a.jsxs("button",{type:"button",className:`template-button ${s===y?"selected":""}`,onClick:()=>w(y),disabled:l,children:[a.jsx("div",{className:"template-icon-placeholder"}),a.jsx("span",{children:Bm[y]})]},y))})]}),a.jsxs("div",{className:"instructions-editor",children:[a.jsxs("div",{className:"editor-header",children:[a.jsxs("div",{className:"editor-label-row",children:[a.jsx("span",{className:"editor-label",children:"Agent Instructions*"}),a.jsx("img",{src:`${P}/icons/info-circle.svg`,alt:"info",style:{width:15,height:15}})]}),a.jsxs("div",{className:"ai-buttons",children:[a.jsxs("button",{type:"button",className:"ai-button",onClick:k,disabled:l||!s||s==="Custom",children:[a.jsx("img",{src:`${P}/icons/button-26.svg`,alt:"generate",style:{width:16,height:16}}),a.jsx("span",{children:l?"Generating...":"Generate with AI"})]}),a.jsx("div",{className:"ai-divider"}),a.jsxs("button",{type:"button",className:"ai-button",onClick:j,disabled:l||!r.trim(),children:[a.jsx("img",{src:`${P}/icons/button-27.svg`,alt:"improve",style:{width:16,height:16}}),a.jsx("span",{children:l?"Improving...":"Improve"})]})]})]}),a.jsx("div",{className:"editor-divider"}),a.jsx("textarea",{className:"instructions-textarea",value:r,onChange:y=>E(y.target.value),placeholder:`Your responsibilities include:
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
Maintain [insert standards, e.g., data privacy, compliance guidelines, internal policies] at all times.`,disabled:l}),f.instructions&&a.jsx("span",{className:"error-text",children:f.instructions}),f.generate&&a.jsx("span",{className:"error-text",children:f.generate}),f.improve&&a.jsx("span",{className:"error-text",children:f.improve}),f.submit&&a.jsx("span",{className:"error-text",children:f.submit})]})]})]}),a.jsxs("div",{className:"wizard-footer",children:[a.jsx("button",{type:"button",className:"btn-previous",onClick:m,disabled:u,children:"Previous"}),a.jsx("button",{type:"button",className:"btn-next",onClick:p,disabled:u||l,children:u?"Saving...":"Next"})]})]}),a.jsx("style",{children:`
        .instructions-page {
          display: flex;
          flex-direction: column;
          min-height: calc(100vh - 72px);
          padding: var(--space-6);
          padding-top: 72px;
          background: linear-gradient(155deg, #FFFFFF 0%, #F6F9F8 100%);
        }
        .instructions-container {
          display: flex;
          gap: var(--space-6);
          flex: 1;
        }
        .instructions-sidebar {
          width: 197px;
          min-width: 197px;
        }
        .sidebar-card {
          background: #FFFFFF;
          border: 1px solid var(--color-border);
          border-radius: var(--radius-sm);
          padding: var(--space-4);
        }
        .sidebar-title {
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: var(--color-accent);
          margin-bottom: var(--space-3);
        }
        .progress-section {
          margin-bottom: var(--space-4);
        }
        .progress-bar-container {
          height: 6px;
          background: rgba(223, 231, 232, 0.6);
          border-radius: 888px;
          margin-bottom: var(--space-2);
          overflow: hidden;
        }
        .progress-bar {
          height: 100%;
          background: linear-gradient(153deg, var(--color-teal-start) 0%, var(--color-gold-end) 100%);
          border-radius: 888px;
          transition: width 0.3s ease;
        }
        .progress-text {
          font-size: var(--font-size-xs);
          color: var(--color-primary);
          letter-spacing: -0.1px;
        }
        .steps-list {
          display: flex;
          flex-direction: column;
          gap: var(--space-5);
        }
        .step-item {
          display: flex;
          align-items: center;
          gap: var(--space-2);
        }
        .step-indicator {
          width: 14px;
          height: 14px;
          border-radius: 50%;
          border: 1px solid var(--color-border);
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .step-indicator.completed {
          background: var(--color-teal-start);
          border-color: var(--color-teal-start);
        }
        .step-indicator.active {
          border: 2px solid var(--color-teal-start);
          background: transparent;
        }
        .step-label {
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-regular);
          color: var(--color-primary);
          line-height: 150%;
          letter-spacing: -0.14px;
        }
        .step-label.active {
          font-weight: var(--font-weight-medium);
          color: var(--color-accent);
        }
        .instructions-main {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: var(--space-4);
        }
        .wizard-header {
          margin-bottom: var(--space-2);
        }
        .wizard-title {
          font-size: var(--font-size-2xl);
          font-weight: var(--font-weight-medium);
          color: var(--color-accent);
          margin-bottom: var(--space-1);
        }
        .wizard-subtitle {
          font-size: var(--font-size-md);
          color: var(--color-primary);
        }
        .template-selector {
          display: flex;
          flex-direction: column;
          gap: var(--space-2);
        }
        .template-label {
          font-size: var(--font-size-sm);
          color: var(--color-primary);
          letter-spacing: -0.12px;
        }
        .template-buttons {
          display: flex;
          flex-wrap: wrap;
          gap: var(--space-3);
        }
        .template-button {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: var(--space-2);
          padding: 9px 25px 8px 25px;
          background: #FFFFFF;
          border: 1px solid var(--color-border);
          border-radius: var(--radius-sm);
          font-size: var(--font-size-md);
          color: var(--color-primary);
          cursor: pointer;
          transition: all 0.2s ease;
          line-height: 23px;
          letter-spacing: -0.28px;
        }
        .template-button:hover {
          border-color: var(--color-teal-start);
        }
        .template-button.selected {
          border-color: var(--color-teal-start);
          background: rgba(70, 175, 184, 0.05);
        }
        .template-button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        .template-icon-placeholder {
          width: 20px;
          height: 20px;
          background: var(--color-border);
          border-radius: 4px;
        }
        .instructions-editor {
          background: #FFFFFF;
          border: 1px solid var(--color-border);
          border-radius: var(--radius-sm);
          flex: 1;
          display: flex;
          flex-direction: column;
        }
        .editor-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 15px;
        }
        .editor-label-row {
          display: flex;
          align-items: center;
          gap: var(--space-1);
        }
        .editor-label {
          font-size: var(--font-size-md);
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
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: var(--color-primary);
          cursor: pointer;
          line-height: 20px;
          letter-spacing: -0.15px;
        }
        .ai-button:hover:not(:disabled) {
          color: var(--color-accent);
        }
        .ai-button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
        .ai-divider {
          width: 1px;
          height: 24px;
          background: var(--color-border);
          margin: 0 var(--space-2);
        }
        .editor-divider {
          height: 1px;
          background: var(--color-border);
        }
        .instructions-textarea {
          flex: 1;
          min-height: 400px;
          padding: var(--space-4);
          border: none;
          resize: none;
          font-family: var(--font-family);
          font-size: var(--font-size-md);
          color: var(--color-accent);
          line-height: 23px;
          letter-spacing: -0.28px;
          outline: none;
        }
        .instructions-textarea::placeholder {
          color: rgba(116, 119, 122, 0.5);
        }
        .instructions-textarea:disabled {
          background: #FAFAFA;
        }
        .error-text {
          color: #DC2626;
          font-size: var(--font-size-sm);
          padding: var(--space-2) var(--space-4);
        }
        .wizard-footer {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: var(--space-4) 0;
          margin-top: auto;
          background: #FFFEFE;
          border-radius: var(--radius-sm);
          box-shadow: 0px -2px 17px 0px rgba(55, 99, 103, 0.08);
          padding: var(--space-4) var(--space-6);
          margin: var(--space-4) 0;
        }
        .btn-previous {
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 12px 16px;
          background: #FFFFFF;
          border: 1px solid var(--color-teal-start);
          border-radius: var(--radius-sm);
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: var(--color-accent);
          cursor: pointer;
          min-width: 96px;
        }
        .btn-previous:hover:not(:disabled) {
          background: rgba(70, 175, 184, 0.05);
        }
        .btn-previous:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        .btn-next {
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 12px 16px;
          background: var(--color-teal-start);
          border: none;
          border-radius: var(--radius-sm);
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: #FFFFFF;
          cursor: pointer;
          min-width: 120px;
        }
        .btn-next:hover:not(:disabled) {
          background: #3A9DA5;
        }
        .btn-next:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        @media (max-width: 768px) {
          .instructions-container {
            flex-direction: column;
          }
          .instructions-sidebar {
            width: 100%;
            min-width: unset;
          }
          .template-buttons {
            flex-wrap: wrap;
          }
        }
      `})]})}function Wm(){var K,I,b;const e=Te(),{state:t,setState:n}=Mn(),[r,i]=g.useState([]),[s,o]=g.useState(((K=t.intelligence)==null?void 0:K.modelId)||null),[l,c]=g.useState(((b=(I=t.intelligence)==null?void 0:I.promptExamples)==null?void 0:b.map((C,T)=>({id:`${T}`,text:C,visible:!0})))||[]),[u,v]=g.useState(null),[f,h]=g.useState(!1),[w,k]=g.useState(!0),[j,E]=g.useState(!1),[m,p]=g.useState(!1),[d,x]=g.useState(null),S=async()=>{const C=await mm();i(C.items)},y=async()=>{var C;if((C=t.instructions)!=null&&C.content)try{const T=await gm({instructions:t.instructions.content});v(T),!s&&T.recommended_model_id&&o(T.recommended_model_id)}catch{}};g.useEffect(()=>{(async()=>{k(!0);try{await Promise.all([S(),y()])}catch(T){x(T.message)}finally{k(!1)}})()},[]);const z=C=>{o(C),h(!1)},N=()=>{c(C=>[...C,{id:`${Date.now()}`,text:"",visible:!0}])},F=C=>{c(T=>T.filter(O=>O.id!==C))},A=(C,T)=>{c(O=>O.map(V=>V.id===C?{...V,text:T}:V))},B=C=>{c(T=>T.map(O=>O.id===C?{...O,visible:!O.visible}:O))},G=async()=>{if(!s){x("Please select a model");return}E(!0);try{t.agentId&&await qi(t.agentId,{model_id:s,prompt_examples:l.filter(C=>C.text.trim()).map(C=>C.text),current_step:4}),n(C=>({...C,intelligence:{modelId:s,promptExamples:l.filter(T=>T.text.trim()).map(T=>T.text)},currentStep:4})),e("/agents/create/knowledge")}catch(C){x(C.message)}finally{E(!1)}},X=()=>{e("/agents/create/instructions")},ae=r.find(C=>C.id===s),ze=20;return a.jsxs(He,{children:[a.jsx("style",{children:`
        .intelligence-page {
          display: flex;
          min-height: calc(100vh - 72px);
          background: linear-gradient(155deg, #FFFFFF 0%, #F6F9F8 100%);
          padding-top: 72px;
        }
        .intelligence-sidebar {
          width: 197px;
          min-width: 197px;
          background: #FFFFFF;
          border: 1px solid var(--color-border);
          border-radius: var(--radius-sm);
          margin: var(--space-4);
          padding: var(--space-4);
          height: fit-content;
        }
        .sidebar-title {
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: var(--color-accent);
          letter-spacing: -0.14px;
          margin-bottom: var(--space-2);
        }
        .sidebar-progress-text {
          font-size: var(--font-size-xs);
          color: var(--color-primary);
          letter-spacing: -0.1px;
          margin-bottom: var(--space-2);
        }
        .progress-bar-track {
          width: 166px;
          height: 6px;
          background: rgba(223, 231, 232, 0.6);
          border-radius: 888px;
          margin-bottom: var(--space-6);
        }
        .progress-bar-fill {
          height: 6px;
          background: linear-gradient(153deg, #46AFB8 0%, #D9A439 100%);
          border-radius: 888px;
          transition: width 0.3s ease;
        }
        .steps-divider {
          width: 100%;
          height: 1px;
          background: var(--color-border);
          margin-bottom: var(--space-5);
        }
        .wizard-steps {
          display: flex;
          flex-direction: column;
          gap: var(--space-5);
        }
        .wizard-step-item {
          display: flex;
          align-items: center;
          gap: var(--space-2);
        }
        .step-indicator {
          width: 14px;
          height: 14px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .step-indicator.completed {
          background: #46AFB8;
        }
        .step-indicator.active {
          background: transparent;
          border: 2px solid #46AFB8;
        }
        .step-indicator.pending {
          background: transparent;
          border: 1px solid var(--color-border);
        }
        .step-label {
          font-size: var(--font-size-md);
          line-height: 150%;
          letter-spacing: -0.14px;
        }
        .step-label.completed, .step-label.active {
          font-weight: var(--font-weight-medium);
          color: var(--color-accent);
        }
        .step-label.pending {
          font-weight: var(--font-weight-regular);
          color: var(--color-primary);
        }
        .intelligence-main {
          flex: 1;
          padding: var(--space-4);
          padding-top: var(--space-8);
          display: flex;
          flex-direction: column;
        }
        .intelligence-header {
          margin-bottom: var(--space-6);
        }
        .intelligence-header h1 {
          font-size: var(--font-size-2xl);
          font-weight: var(--font-weight-medium);
          color: var(--color-accent);
          margin-bottom: var(--space-2);
        }
        .intelligence-header p {
          font-size: var(--font-size-md);
          color: var(--color-primary);
        }
        .form-section {
          margin-bottom: var(--space-6);
        }
        .form-label {
          font-size: var(--font-size-sm);
          color: var(--color-primary);
          letter-spacing: -0.12px;
          margin-bottom: var(--space-2);
          display: block;
        }
        .model-selector {
          position: relative;
          width: 771px;
          max-width: 100%;
        }
        .model-dropdown-trigger {
          width: 100%;
          height: 60px;
          background: #FFFFFF;
          border: 1px solid var(--color-border);
          border-radius: var(--radius-sm);
          padding: 0 var(--space-4);
          display: flex;
          align-items: center;
          justify-content: space-between;
          cursor: pointer;
          transition: border-color 0.2s;
        }
        .model-dropdown-trigger:hover {
          border-color: #46AFB8;
        }
        .model-dropdown-trigger span {
          font-size: var(--font-size-md);
          color: var(--color-primary);
          letter-spacing: -0.28px;
          line-height: 23px;
        }
        .model-dropdown-trigger span.selected {
          color: var(--color-accent);
        }
        .model-dropdown {
          position: absolute;
          top: 100%;
          left: 0;
          right: 0;
          background: #FFFFFF;
          border: 1px solid var(--color-border);
          border-radius: var(--radius-sm);
          box-shadow: 0px 4px 10px rgba(0, 0, 0, 0.09);
          z-index: 100;
          margin-top: var(--space-1);
          max-height: 240px;
          overflow-y: auto;
        }
        .model-option {
          padding: var(--space-3) var(--space-4);
          cursor: pointer;
          display: flex;
          flex-direction: column;
          gap: 2px;
          transition: background 0.15s;
        }
        .model-option:hover {
          background: var(--color-light);
        }
        .model-option.selected {
          background: rgba(70, 175, 184, 0.1);
        }
        .model-option-name {
          font-size: var(--font-size-md);
          color: var(--color-accent);
          font-weight: var(--font-weight-medium);
        }
        .model-option-desc {
          font-size: var(--font-size-sm);
          color: var(--color-primary);
        }
        .model-option-recommended {
          font-size: var(--font-size-xs);
          color: #46AFB8;
          font-weight: var(--font-weight-medium);
        }
        .prompt-examples {
          width: 771px;
          max-width: 100%;
        }
        .prompt-examples-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: var(--space-3);
        }
        .prompt-examples-label {
          display: flex;
          align-items: center;
          gap: var(--space-2);
        }
        .prompt-examples-label span {
          font-size: var(--font-size-sm);
          color: var(--color-primary);
          letter-spacing: -0.12px;
        }
        .info-icon-btn {
          background: none;
          border: none;
          cursor: pointer;
          padding: 0;
          position: relative;
        }
        .add-example-btn {
          display: flex;
          align-items: center;
          gap: var(--space-2);
          background: none;
          border: none;
          cursor: pointer;
          padding: 0;
          border-radius: 10px;
        }
        .add-example-icon {
          width: 20px;
          height: 20px;
          background: linear-gradient(151deg, #46AFB8 0%, #D9A439 100%);
          border-radius: 888px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .add-example-btn span {
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: var(--color-accent);
          letter-spacing: -0.15px;
        }
        .examples-list {
          display: flex;
          flex-direction: column;
          gap: var(--space-2);
        }
        .example-row {
          display: flex;
          gap: var(--space-2);
          width: 100%;
        }
        .example-input {
          flex: 1;
          height: 48px;
          background: #FFFFFF;
          border: 1px solid var(--color-border);
          border-radius: var(--radius-sm);
          padding: 0 var(--space-4);
          font-size: var(--font-size-md);
          color: var(--color-accent);
          letter-spacing: -0.28px;
          line-height: 23px;
        }
        .example-input::placeholder {
          color: rgba(116, 119, 122, 0.5);
        }
        .example-btn {
          width: 50px;
          height: 48px;
          background: #FFFFFF;
          border: 1px solid var(--color-border);
          border-radius: var(--radius-sm);
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: background 0.15s;
        }
        .example-btn:hover {
          background: var(--color-light);
        }
        .visibility-toggle {
          width: 24px;
          height: 12px;
          position: relative;
          cursor: pointer;
        }
        .visibility-track {
          width: 24px;
          height: 8px;
          background: var(--color-border);
          border-radius: 777px;
          position: absolute;
          top: 2px;
        }
        .visibility-thumb {
          width: 12px;
          height: 12px;
          background: var(--color-primary);
          border-radius: 50%;
          position: absolute;
          top: 0;
          transition: left 0.2s;
        }
        .visibility-toggle.visible .visibility-thumb {
          left: 12px;
          background: #46AFB8;
        }
        .visibility-toggle.hidden .visibility-thumb {
          left: 0;
        }
        .wizard-footer {
          position: fixed;
          bottom: 0;
          left: 240px;
          right: 0;
          background: #FFFEFE;
          border-radius: var(--radius-sm);
          box-shadow: 0px -2px 17px rgba(55, 99, 103, 0.08);
          padding: var(--space-4) var(--space-6);
          display: flex;
          justify-content: space-between;
          z-index: 50;
        }
        .btn-previous {
          height: 40px;
          padding: 0 var(--space-4);
          background: #FFFFFF;
          border: 1px solid #46AFB8;
          border-radius: var(--radius-sm);
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: var(--color-accent);
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: var(--space-3);
        }
        .btn-next {
          height: 40px;
          padding: 0 var(--space-4);
          background: #46AFB8;
          border: none;
          border-radius: var(--radius-sm);
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: #FFFFFF;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          min-width: 120px;
        }
        .btn-next:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        .tooltip-popup {
          position: absolute;
          top: 24px;
          left: 0;
          width: 229px;
          background: #FFFFFF;
          border: 1px solid var(--color-primary);
          border-radius: 4px;
          box-shadow: 0px 4px 10px rgba(0, 0, 0, 0.09);
          padding: 9px 11px;
          z-index: 200;
        }
        .tooltip-popup p {
          font-size: 11px;
          font-family: var(--font-family-graphik);
          color: var(--color-primary);
          line-height: 16px;
          letter-spacing: -0.22px;
        }
        .snackbar {
          position: fixed;
          bottom: 80px;
          left: 50%;
          transform: translateX(-50%);
          background: var(--color-accent);
          color: #FFFFFF;
          padding: var(--space-3) var(--space-4);
          border-radius: var(--radius-sm);
          z-index: 1000;
          font-size: var(--font-size-sm);
        }
        .loading-skeleton {
          width: 100%;
          height: 60px;
          background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
          background-size: 200% 100%;
          animation: shimmer 1.5s infinite;
          border-radius: var(--radius-sm);
        }
        @keyframes shimmer {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
        .chat-panel {
          width: 376px;
          min-width: 376px;
          background: #FFFFFF;
          border-left: 1px solid var(--color-border);
          display: flex;
          flex-direction: column;
          height: calc(100vh - 72px);
        }
        .chat-header {
          padding: var(--space-4);
          border-bottom: 1px solid var(--color-border);
        }
        .chat-header-title {
          font-size: var(--font-size-sm);
          color: var(--color-accent);
          letter-spacing: -0.12px;
        }
        .chat-content {
          flex: 1;
          padding: var(--space-4);
          overflow-y: auto;
        }
        .chat-description {
          font-size: var(--font-size-md);
          color: var(--color-accent);
          line-height: 150%;
          letter-spacing: -0.15px;
          margin-bottom: var(--space-4);
        }
        .chat-meta {
          display: flex;
          align-items: center;
          gap: var(--space-4);
        }
        .chat-meta-item {
          display: flex;
          align-items: center;
          gap: var(--space-1);
        }
        .chat-meta-item span {
          font-size: 11px;
          color: var(--color-primary);
          line-height: 150%;
          letter-spacing: -0.12px;
        }
        .chat-input-area {
          padding: var(--space-3);
          border-top: 1px solid var(--color-border);
        }
        .chat-input-box {
          background: #FFFFFF;
          border: 1px solid var(--color-border);
          border-radius: var(--radius-sm);
          padding: var(--space-3);
        }
        .chat-input-box input {
          width: 100%;
          border: none;
          outline: none;
          font-size: var(--font-size-md);
          color: var(--color-accent);
          margin-bottom: var(--space-3);
        }
        .chat-input-box input::placeholder {
          color: var(--color-primary);
        }
        .chat-input-actions {
          display: flex;
          align-items: center;
          gap: var(--space-2);
        }
        .chat-action-pill {
          height: 30px;
          padding: 0 var(--space-3);
          background: var(--color-light);
          border-radius: var(--radius-sm);
          display: flex;
          align-items: center;
          gap: var(--space-2);
          border: none;
          cursor: pointer;
        }
        .chat-action-pill span {
          font-size: var(--font-size-md);
          color: var(--color-primary);
          letter-spacing: -0.28px;
        }
        .chat-icon-btn {
          width: 30px;
          height: 30px;
          border: 1px solid var(--color-border);
          border-radius: 58px;
          background: #FFFFFF;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
        }
      `}),a.jsxs("div",{className:"intelligence-page",children:[a.jsxs("aside",{className:"intelligence-sidebar",children:[a.jsx("h2",{className:"sidebar-title",children:"Create Agent"}),a.jsxs("p",{className:"sidebar-progress-text",children:[ze,"% completed"]}),a.jsx("div",{className:"progress-bar-track",children:a.jsx("div",{className:"progress-bar-fill",style:{width:`${ze}%`}})}),a.jsx("div",{className:"steps-divider"}),a.jsxs("div",{className:"wizard-steps",children:[a.jsxs("div",{className:"wizard-step-item",children:[a.jsx("div",{className:"step-indicator completed",children:a.jsx("img",{src:`${P}/icons/check.svg`,alt:"done",style:{width:10,height:10}})}),a.jsx("span",{className:"step-label completed",children:"Identity"})]}),a.jsxs("div",{className:"wizard-step-item",children:[a.jsx("div",{className:"step-indicator completed",children:a.jsx("img",{src:`${P}/icons/check.svg`,alt:"done",style:{width:10,height:10}})}),a.jsx("span",{className:"step-label completed",children:"Instructions"})]}),a.jsxs("div",{className:"wizard-step-item",children:[a.jsx("div",{className:"step-indicator active"}),a.jsx("span",{className:"step-label active",children:"Intelligence"})]}),a.jsxs("div",{className:"wizard-step-item",children:[a.jsx("div",{className:"step-indicator pending"}),a.jsx("span",{className:"step-label pending",children:"Knowledge"})]}),a.jsxs("div",{className:"wizard-step-item",children:[a.jsx("div",{className:"step-indicator pending"}),a.jsx("span",{className:"step-label pending",children:"Test & Preview"})]}),a.jsxs("div",{className:"wizard-step-item",children:[a.jsx("div",{className:"step-indicator pending"}),a.jsx("span",{className:"step-label pending",children:"Publish"})]})]})]}),a.jsxs("main",{className:"intelligence-main",children:[a.jsxs("div",{className:"intelligence-header",children:[a.jsx("h1",{children:"Choose your model"}),a.jsx("p",{children:"Select the AI model that powers this agent, and provide example prompts to guide users."})]}),a.jsxs("div",{className:"form-section",children:[a.jsx("label",{className:"form-label",children:"Model Selection"}),w?a.jsx("div",{className:"loading-skeleton"}):a.jsxs("div",{className:"model-selector",children:[a.jsxs("div",{className:"model-dropdown-trigger",onClick:()=>h(!f),children:[a.jsx("span",{className:ae?"selected":"",children:ae?ae.name:"Select the model the agent will use"}),a.jsx("img",{src:`${P}/icons/outline.svg`,alt:"dropdown",style:{width:20,height:20,transform:f?"rotate(180deg)":"rotate(90deg)"}})]}),f&&a.jsx("div",{className:"model-dropdown",children:r.map(C=>a.jsxs("div",{className:`model-option ${s===C.id?"selected":""}`,onClick:()=>z(C.id),children:[a.jsx("span",{className:"model-option-name",children:C.name}),a.jsx("span",{className:"model-option-desc",children:C.description}),(u==null?void 0:u.recommended_model_id)===C.id&&a.jsx("span",{className:"model-option-recommended",children:"✦ Recommended"})]},C.id))})]})]}),a.jsxs("div",{className:"form-section prompt-examples",children:[a.jsxs("div",{className:"prompt-examples-header",children:[a.jsxs("div",{className:"prompt-examples-label",children:[a.jsx("span",{children:"Prompt Examples"}),a.jsxs("button",{className:"info-icon-btn",onMouseEnter:()=>p(!0),onMouseLeave:()=>p(!1),children:[a.jsx("img",{src:`${P}/icons/info-circle.svg`,alt:"info",style:{width:15,height:15}}),m&&a.jsx("div",{className:"tooltip-popup",children:a.jsx("p",{children:"Test your agent with example prompts. Improve it by adding conversation starters for common tasks."})})]})]}),a.jsxs("button",{className:"add-example-btn",onClick:N,children:[a.jsx("div",{className:"add-example-icon",children:a.jsx("img",{src:`${P}/icons/button-34.svg`,alt:"add",style:{width:12,height:12}})}),a.jsx("span",{children:"Add Example"})]})]}),a.jsx("div",{className:"examples-list",children:l.map((C,T)=>a.jsxs("div",{className:"example-row",children:[a.jsx("input",{type:"text",className:"example-input",placeholder:`Example ${T+1}: "What are the latest tech trends?"`,value:C.text,onChange:O=>A(C.id,O.target.value)}),a.jsx("button",{className:"example-btn",onClick:()=>B(C.id),title:C.visible?"Hide example":"Show example",children:a.jsxs("div",{className:`visibility-toggle ${C.visible?"visible":"hidden"}`,children:[a.jsx("div",{className:"visibility-track"}),a.jsx("div",{className:"visibility-thumb"})]})}),a.jsx("button",{className:"example-btn",onClick:()=>F(C.id),title:"Delete example",children:a.jsx("img",{src:`${P}/icons/trash-01.svg`,alt:"delete",style:{width:20,height:20}})})]},C.id))})]}),a.jsxs("div",{className:"wizard-footer",children:[a.jsx("button",{className:"btn-previous",onClick:X,children:"Previous"}),a.jsx("button",{className:"btn-next",onClick:G,disabled:j||!s,children:j?"Saving...":"Next"})]})]}),a.jsxs("aside",{className:"chat-panel",children:[a.jsx("div",{className:"chat-header",children:a.jsx("span",{className:"chat-header-title",children:"Chat"})}),a.jsxs("div",{className:"chat-content",children:[a.jsx("p",{className:"chat-description",children:"Create an agent to automate tasks, generate insights, and support your workflows. Customize its behavior, knowledge, and capabilities to get consistent, goal-driven results"}),a.jsxs("div",{className:"chat-meta",children:[a.jsxs("div",{className:"chat-meta-item",children:[a.jsx("img",{src:`${P}/icons/clock.svg`,alt:"time",style:{width:16,height:16}}),a.jsx("span",{children:"2s"})]}),a.jsx("img",{src:`${P}/icons/copy-06.svg`,alt:"copy",style:{width:16,height:16,cursor:"pointer"}}),a.jsx("img",{src:`${P}/icons/thumbs-up.svg`,alt:"like",style:{width:16,height:16,cursor:"pointer"}}),a.jsx("img",{src:`${P}/icons/thumbs-down.svg`,alt:"dislike",style:{width:16,height:16,cursor:"pointer"}}),a.jsx("img",{src:`${P}/icons/container-6.svg`,alt:"more",style:{width:16,height:16,cursor:"pointer"}})]})]}),a.jsx("div",{className:"chat-input-area",children:a.jsxs("div",{className:"chat-input-box",children:[a.jsx("input",{type:"text",placeholder:"Type here"}),a.jsxs("div",{className:"chat-input-actions",children:[a.jsxs("button",{className:"chat-action-pill",children:[a.jsx("span",{children:"Agent"}),a.jsx("img",{src:`${P}/icons/chevron-down.svg`,alt:"expand",style:{width:18,height:18}})]}),a.jsxs("button",{className:"chat-action-pill",children:[a.jsx("span",{children:"Auto"}),a.jsx("img",{src:`${P}/icons/chevron-down.svg`,alt:"expand",style:{width:18,height:18}})]}),a.jsx("div",{style:{flex:1}}),a.jsx("button",{className:"chat-icon-btn",children:a.jsx("img",{src:`${P}/icons/plus.svg`,alt:"attach",style:{width:18,height:18}})}),a.jsx("button",{className:"chat-icon-btn",children:a.jsx("img",{src:`${P}/icons/microphone-01.svg`,alt:"voice",style:{width:18,height:18}})}),a.jsx("button",{className:"chat-icon-btn",children:a.jsx("img",{src:`${P}/icons/arrow-3-11.svg`,alt:"send",style:{width:12,height:12}})})]})]})})]})]}),d&&a.jsx("div",{className:"snackbar",onClick:()=>x(null),children:d})]})}function Vm(){const e=Te(),{state:t,setState:n}=Mn(),[r,i]=g.useState([]),[s,o]=g.useState(!0),[l,c]=g.useState(!1),[u,v]=g.useState(0),[f,h]=g.useState(!1),w=g.useRef(null),k=async()=>{if(!t.agentId){o(!1);return}try{const F=await dm(t.agentId);i(F.items)}catch(F){console.error("Failed to fetch knowledge files:",F)}finally{o(!1)}};g.useEffect(()=>{k()},[t.agentId]);const j=async F=>{if(!t.agentId||F.length===0)return;c(!0),v(0);const A=F.length;let B=0;for(let G=0;G<F.length;G++)try{const X=await pm(t.agentId,F[G]);i(ae=>[...ae,X]),B++,v(Math.round(B/A*100))}catch(X){console.error("Failed to upload file:",X)}c(!1),v(0)},E=async F=>{if(t.agentId&&window.confirm("Delete this file?"))try{await fm(t.agentId,F),i(A=>A.filter(B=>B.id!==F))}catch(A){console.error("Failed to delete file:",A)}},m=async()=>{if(t.agentId)try{await qi(t.agentId,{current_step:5})}catch(F){console.error("Failed to update agent step:",F)}n(F=>({...F,knowledge:{files:r.map(A=>({id:A.id,filename:A.filename}))},currentStep:5})),e("/agents/create/preview")},p=F=>{F.preventDefault(),h(!1),F.dataTransfer.files&&j(F.dataTransfer.files)},d=F=>{F.preventDefault(),h(!0)},x=F=>{F.preventDefault(),h(!1)},S=F=>{F.target.files&&j(F.target.files)},y=()=>{var F;(F=w.current)==null||F.click()},z=F=>F<1024?`${F} B`:F<1024*1024?`${(F/1024).toFixed(1)} KB`:`${(F/(1024*1024)).toFixed(1)} MB`,N=F=>{switch(F){case"ready":return"var(--color-warning)";case"processing":return"var(--color-highlight)";case"failed":return"#E74C3C";default:return"var(--color-bg)"}};return a.jsxs(He,{children:[a.jsx("style",{children:`
        .knowledge-page {
          display: flex;
          gap: var(--space-6);
          padding: var(--space-6);
          min-height: calc(100vh - 72px);
          padding-top: 72px;
        }
        .knowledge-sidebar {
          width: 197px;
          min-width: 197px;
          background: var(--color-secondary);
          border: 1px solid var(--color-border);
          border-radius: var(--radius-sm);
          padding: var(--space-4);
          height: fit-content;
        }
        .sidebar-title {
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: var(--color-accent);
          margin-bottom: var(--space-2);
        }
        .sidebar-progress-text {
          font-size: var(--font-size-xs);
          color: var(--color-bg);
          margin-bottom: var(--space-2);
        }
        .sidebar-progress-bar {
          height: 6px;
          background: rgba(223, 231, 232, 0.6);
          border-radius: 888px;
          margin-bottom: var(--space-6);
          overflow: hidden;
        }
        .sidebar-progress-fill {
          height: 100%;
          width: 58%;
          background: linear-gradient(153deg, var(--color-teal-start) 0%, var(--color-gold-end) 100%);
          border-radius: 888px;
        }
        .sidebar-divider {
          height: 1px;
          background: var(--color-border);
          margin: var(--space-4) 0;
        }
        .step-list {
          display: flex;
          flex-direction: column;
          gap: var(--space-5);
        }
        .step-item {
          display: flex;
          align-items: center;
          gap: var(--space-2);
        }
        .step-check {
          width: 14px;
          height: 14px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .step-check.completed {
          background: var(--color-warning);
        }
        .step-check.current {
          border: 2px solid var(--color-warning);
          background: transparent;
        }
        .step-check.pending {
          border: 1px solid var(--color-border);
          background: transparent;
        }
        .step-label {
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: var(--color-accent);
          line-height: 150%;
        }
        .step-label.pending {
          font-weight: var(--font-weight-regular);
          color: var(--color-bg);
        }
        .knowledge-main {
          flex: 1;
          display: flex;
          flex-direction: column;
        }
        .knowledge-header {
          margin-bottom: var(--space-6);
        }
        .knowledge-title {
          font-size: var(--font-size-2xl);
          font-weight: var(--font-weight-medium);
          color: var(--color-accent);
          margin-bottom: var(--space-2);
        }
        .knowledge-subtitle {
          font-size: var(--font-size-md);
          color: var(--color-bg);
        }
        .upload-label {
          font-size: var(--font-size-sm);
          color: var(--color-bg);
          margin-bottom: var(--space-2);
        }
        .file-dropzone {
          border: 2px dashed #D1D5DC;
          border-radius: 10px;
          background: var(--color-secondary);
          padding: var(--space-8) var(--space-6);
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: border-color 0.2s, background 0.2s;
          min-height: 176px;
        }
        .file-dropzone.drag-over {
          border-color: var(--color-warning);
          background: rgba(70, 175, 184, 0.05);
        }
        .file-dropzone:hover {
          border-color: var(--color-warning);
        }
        .dropzone-icon {
          width: 30px;
          height: 30px;
          margin-bottom: var(--space-2);
        }
        .dropzone-text {
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: var(--color-accent);
          margin-bottom: var(--space-1);
        }
        .dropzone-hint {
          font-size: var(--font-size-sm);
          color: var(--color-bg);
        }
        .upload-progress {
          margin-top: var(--space-4);
          width: 100%;
          max-width: 300px;
        }
        .upload-progress-bar {
          height: 4px;
          background: var(--color-border);
          border-radius: 2px;
          overflow: hidden;
        }
        .upload-progress-fill {
          height: 100%;
          background: var(--color-warning);
          transition: width 0.3s;
        }
        .upload-progress-text {
          font-size: var(--font-size-sm);
          color: var(--color-bg);
          margin-top: var(--space-1);
          text-align: center;
        }
        .files-list {
          margin-top: var(--space-6);
        }
        .files-list-title {
          font-size: var(--font-size-sm);
          font-weight: var(--font-weight-medium);
          color: var(--color-accent);
          margin-bottom: var(--space-3);
        }
        .file-item {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: var(--space-3) var(--space-4);
          background: var(--color-light);
          border-radius: var(--radius-sm);
          margin-bottom: var(--space-2);
        }
        .file-info {
          display: flex;
          align-items: center;
          gap: var(--space-3);
        }
        .file-icon {
          width: 32px;
          height: 32px;
          background: var(--color-secondary);
          border-radius: var(--radius-sm);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: var(--font-size-xs);
          font-weight: var(--font-weight-medium);
          color: var(--color-warning);
        }
        .file-details {
          display: flex;
          flex-direction: column;
        }
        .file-name {
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: var(--color-accent);
        }
        .file-meta {
          font-size: var(--font-size-sm);
          color: var(--color-bg);
          display: flex;
          align-items: center;
          gap: var(--space-2);
        }
        .file-status {
          display: inline-flex;
          align-items: center;
          gap: var(--space-1);
          padding: 2px 8px;
          border-radius: 12px;
          font-size: var(--font-size-xs);
          font-weight: var(--font-weight-medium);
          text-transform: capitalize;
        }
        .file-status-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
        }
        .file-actions {
          display: flex;
          gap: var(--space-2);
        }
        .file-delete-btn {
          width: 28px;
          height: 28px;
          border: none;
          background: transparent;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: var(--radius-sm);
          transition: background 0.2s;
        }
        .file-delete-btn:hover {
          background: rgba(231, 76, 60, 0.1);
        }
        .wizard-footer {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: var(--space-4) var(--space-6);
          background: var(--color-success);
          border-radius: var(--radius-sm);
          box-shadow: 0px -2px 17px 0px rgba(55, 99, 103, 0.08);
          margin-top: auto;
        }
        .btn-previous {
          padding: var(--space-3) var(--space-4);
          background: var(--color-secondary);
          border: 1px solid var(--color-warning);
          border-radius: var(--radius-sm);
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: var(--color-accent);
          cursor: pointer;
          transition: background 0.2s;
        }
        .btn-previous:hover {
          background: var(--color-light);
        }
        .btn-next {
          padding: var(--space-3) var(--space-4);
          background: var(--color-warning);
          border: none;
          border-radius: var(--radius-sm);
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: var(--color-secondary);
          cursor: pointer;
          min-width: 120px;
          transition: opacity 0.2s;
        }
        .btn-next:hover {
          opacity: 0.9;
        }
        .btn-next:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        .loading-skeleton {
          display: flex;
          flex-direction: column;
          gap: var(--space-2);
        }
        .skeleton-item {
          height: 56px;
          background: linear-gradient(90deg, var(--color-light) 25%, var(--color-border) 50%, var(--color-light) 75%);
          background-size: 200% 100%;
          animation: skeleton-loading 1.5s infinite;
          border-radius: var(--radius-sm);
        }
        @keyframes skeleton-loading {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
        .empty-files {
          text-align: center;
          padding: var(--space-8);
          color: var(--color-bg);
          font-size: var(--font-size-md);
        }
        .hidden-input {
          display: none;
        }
      `}),a.jsxs("div",{className:"knowledge-page",children:[a.jsxs("div",{className:"knowledge-sidebar",children:[a.jsx("div",{className:"sidebar-title",children:"Create Agent"}),a.jsx("div",{className:"sidebar-progress-text",children:"35% completed"}),a.jsx("div",{className:"sidebar-progress-bar",children:a.jsx("div",{className:"sidebar-progress-fill"})}),a.jsx("div",{className:"sidebar-divider"}),a.jsxs("div",{className:"step-list",children:[a.jsxs("div",{className:"step-item",children:[a.jsx("div",{className:"step-check completed",children:a.jsx("img",{src:`${P}/icons/check.svg`,alt:"check",style:{width:10,height:10}})}),a.jsx("span",{className:"step-label",children:"Identity"})]}),a.jsxs("div",{className:"step-item",children:[a.jsx("div",{className:"step-check completed",children:a.jsx("img",{src:`${P}/icons/check.svg`,alt:"check",style:{width:10,height:10}})}),a.jsx("span",{className:"step-label",children:"Instructions"})]}),a.jsxs("div",{className:"step-item",children:[a.jsx("div",{className:"step-check completed",children:a.jsx("img",{src:`${P}/icons/check.svg`,alt:"check",style:{width:10,height:10}})}),a.jsx("span",{className:"step-label",children:"Intelligence"})]}),a.jsxs("div",{className:"step-item",children:[a.jsx("div",{className:"step-check current"}),a.jsx("span",{className:"step-label",children:"Knowledge"})]}),a.jsxs("div",{className:"step-item",children:[a.jsx("div",{className:"step-check pending"}),a.jsx("span",{className:"step-label pending",children:"Test & Preview"})]}),a.jsxs("div",{className:"step-item",children:[a.jsx("div",{className:"step-check pending"}),a.jsx("span",{className:"step-label pending",children:"Publish"})]})]})]}),a.jsxs("div",{className:"knowledge-main",children:[a.jsxs("div",{className:"knowledge-header",children:[a.jsx("h1",{className:"knowledge-title",children:"Connect knowledge"}),a.jsx("p",{className:"knowledge-subtitle",children:"Upload files to make your agent smarter."})]}),a.jsx("div",{className:"upload-label",children:"Upload Agent Knowledge Base"}),a.jsxs("div",{className:`file-dropzone ${f?"drag-over":""}`,onDrop:p,onDragOver:d,onDragLeave:x,onClick:y,children:[a.jsx("img",{src:`${P}/icons/paragraph.svg`,alt:"Upload",className:"dropzone-icon"}),a.jsx("div",{className:"dropzone-text",children:"Drop files here or click to upload"}),a.jsx("div",{className:"dropzone-hint",children:"Supports: PDF, DOCX, CSV, TXT"}),l&&a.jsxs("div",{className:"upload-progress",children:[a.jsx("div",{className:"upload-progress-bar",children:a.jsx("div",{className:"upload-progress-fill",style:{width:`${u}%`}})}),a.jsxs("div",{className:"upload-progress-text",children:["Uploading... ",u,"%"]})]})]}),a.jsx("input",{ref:w,type:"file",className:"hidden-input",multiple:!0,accept:".pdf,.docx,.csv,.txt",onChange:S}),a.jsx("div",{className:"files-list",children:s?a.jsxs("div",{className:"loading-skeleton",children:[a.jsx("div",{className:"skeleton-item"}),a.jsx("div",{className:"skeleton-item"})]}):r.length===0?a.jsx("div",{className:"empty-files",children:"No files uploaded yet."}):a.jsxs(a.Fragment,{children:[a.jsxs("div",{className:"files-list-title",children:["Uploaded Files (",r.length,")"]}),r.map(F=>a.jsxs("div",{className:"file-item",children:[a.jsxs("div",{className:"file-info",children:[a.jsx("div",{className:"file-icon",children:F.file_type}),a.jsxs("div",{className:"file-details",children:[a.jsx("div",{className:"file-name",children:F.filename}),a.jsxs("div",{className:"file-meta",children:[a.jsx("span",{children:z(F.file_size_bytes)}),a.jsxs("span",{className:"file-status",style:{background:`${N(F.status)}20`,color:N(F.status)},children:[a.jsx("span",{className:"file-status-dot",style:{background:N(F.status)}}),F.status]})]})]})]}),a.jsx("div",{className:"file-actions",children:a.jsx("button",{className:"file-delete-btn",onClick:()=>E(F.id),title:"Delete file",children:a.jsx("img",{src:`${P}/icons/agent-creation-6.svg`,alt:"Delete",style:{width:14,height:14}})})})]},F.id))]})}),a.jsxs("div",{className:"wizard-footer",children:[a.jsx("button",{className:"btn-previous",onClick:()=>e("/agents/create/intelligence"),children:"Previous"}),a.jsx("button",{className:"btn-next",onClick:m,disabled:l,children:"Next"})]})]})]})]})}function Hm(){var p;const e=Te(),{state:t,setState:n}=Mn(),[r,i]=g.useState(null),[s,o]=g.useState([]),[l,c]=g.useState(!0),[u,v]=g.useState(!1),[f,h]=g.useState(""),w=async()=>{if(!t.agentId){c(!1);return}try{const d=await fd(t.agentId);i(d)}catch(d){console.error("Failed to load agent:",d)}finally{c(!1)}};g.useEffect(()=>{w()},[t.agentId]);const k=async d=>{if(d.preventDefault(),!f.trim()||!t.agentId||u)return;const x=f.trim();o(S=>[...S,{role:"user",content:x}]),h(""),v(!0);try{const S=await cm(t.agentId,{message:x});o(y=>[...y,{role:"assistant",content:S.assistant_response}])}catch{o(y=>[...y,{role:"assistant",content:"Error: Unable to get response."}])}finally{v(!1)}},j=async()=>{if(t.agentId)try{await um(t.agentId),o([])}catch(d){console.error("Failed to clear chat:",d)}},E=async()=>{if(t.agentId)try{await qi(t.agentId,{current_step:6}),n(d=>({...d,currentStep:6})),e("/agents/create/publish")}catch(d){console.error("Failed to update agent:",d)}},m=(r==null?void 0:r.name)||((p=t.identity)==null?void 0:p.name)||"Research Assistant";return a.jsxs(He,{children:[a.jsx("style",{children:`
        .preview-page {
          padding: var(--space-6);
          padding-top: 72px;
          min-height: 100vh;
          background: linear-gradient(155deg, #FFFFFF 0%, #F6F9F8 100%);
        }
        .preview-layout {
          display: flex;
          gap: var(--space-6);
          max-width: 1200px;
          margin: 0 auto;
        }
        .preview-sidebar {
          width: 197px;
          min-width: 197px;
          background: #FFFFFF;
          border: 1px solid var(--color-border);
          border-radius: var(--radius-sm);
          padding: var(--space-4);
        }
        .preview-main {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: var(--space-6);
        }
        .preview-header-section {
          display: flex;
          flex-direction: column;
          gap: var(--space-2);
        }
        .preview-title {
          font-size: var(--font-size-2xl);
          font-weight: var(--font-weight-medium);
          color: var(--color-accent);
          line-height: 100%;
        }
        .preview-subtitle {
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-regular);
          color: var(--color-primary);
          line-height: 100%;
        }
        .sidebar-title {
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: var(--color-accent);
          margin-bottom: var(--space-2);
        }
        .sidebar-progress-wrap {
          margin-bottom: var(--space-4);
        }
        .sidebar-progress-text {
          font-size: var(--font-size-xs);
          color: var(--color-primary);
          margin-bottom: var(--space-2);
        }
        .sidebar-progress-bar {
          height: 6px;
          background: rgba(223, 231, 232, 0.6);
          border-radius: 888px;
          overflow: hidden;
        }
        .sidebar-progress-fill {
          height: 100%;
          width: 83%;
          background: linear-gradient(153deg, #46AFB8 0%, #D9A439 100%);
          border-radius: 888px;
        }
        .sidebar-divider {
          height: 1px;
          background: var(--color-border);
          margin: var(--space-4) 0;
        }
        .sidebar-steps {
          display: flex;
          flex-direction: column;
          gap: var(--space-5);
        }
        .sidebar-step {
          display: flex;
          align-items: center;
          gap: var(--space-2);
        }
        .sidebar-step-icon {
          width: 14px;
          height: 14px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .sidebar-step-icon.completed {
          background: #46AFB8;
        }
        .sidebar-step-icon.active {
          border: 2px solid #46AFB8;
          background: transparent;
        }
        .sidebar-step-icon.pending {
          border: 1px solid var(--color-border);
          background: transparent;
        }
        .sidebar-step-label {
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: var(--color-accent);
          line-height: 150%;
        }
        .sidebar-step-label.pending {
          font-weight: var(--font-weight-regular);
          color: var(--color-primary);
        }
        .preview-panel {
          background: #FFFFFF;
          border: 1px solid #E5E7EB;
          border-radius: 10px;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          height: 680px;
        }
        .preview-panel-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: var(--space-4);
          border-bottom: 1px solid #E5E7EB;
          height: 53px;
        }
        .preview-panel-title {
          font-size: var(--font-size-lg);
          font-weight: var(--font-weight-medium);
          color: #1F2937;
          line-height: 27px;
        }
        .clear-chat-btn {
          display: flex;
          align-items: center;
          gap: var(--space-1);
          background: transparent;
          border: none;
          cursor: pointer;
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: var(--color-primary);
        }
        .clear-chat-btn:hover {
          color: var(--color-accent);
        }
        .preview-messages {
          flex: 1;
          overflow-y: auto;
          padding: var(--space-4);
          display: flex;
          flex-direction: column;
        }
        .preview-empty {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
          padding: var(--space-8);
        }
        .preview-avatar {
          width: 98px;
          height: 98px;
          margin-bottom: var(--space-4);
          position: relative;
        }
        .preview-avatar-ring {
          position: absolute;
          inset: 0;
          border-radius: 50%;
          border: 2px solid transparent;
          background: linear-gradient(135deg, #E5C990, #46AFB8) border-box;
          -webkit-mask: linear-gradient(#fff 0 0) padding-box, linear-gradient(#fff 0 0);
          -webkit-mask-composite: xor;
          mask-composite: exclude;
          opacity: 0.5;
        }
        .preview-avatar-inner {
          position: absolute;
          top: 11px;
          left: 11px;
          width: 76px;
          height: 76px;
          border-radius: 50%;
          border: 2px solid transparent;
          background: linear-gradient(135deg, #E5C990, #46AFB8) border-box;
          -webkit-mask: linear-gradient(#fff 0 0) padding-box, linear-gradient(#fff 0 0);
          -webkit-mask-composite: xor;
          mask-composite: exclude;
          opacity: 0.7;
        }
        .preview-avatar-core {
          position: absolute;
          top: 29px;
          left: 29px;
          width: 40px;
          height: 40px;
          border-radius: 50%;
          border: 12px solid transparent;
          background: linear-gradient(135deg, #E5C990, #46AFB8) border-box;
          -webkit-mask: linear-gradient(#fff 0 0) padding-box, linear-gradient(#fff 0 0);
          -webkit-mask-composite: xor;
          mask-composite: exclude;
          opacity: 0.3;
        }
        .preview-agent-name {
          font-size: 20px;
          font-weight: var(--font-weight-semibold);
          color: var(--color-accent);
          line-height: 21px;
          margin-bottom: var(--space-3);
        }
        .preview-agent-desc {
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-regular);
          color: var(--color-primary);
          line-height: 21px;
          max-width: 332px;
        }
        .message-list {
          display: flex;
          flex-direction: column;
          gap: var(--space-4);
        }
        .message-item {
          display: flex;
          flex-direction: column;
          gap: var(--space-1);
        }
        .message-item.user {
          align-items: flex-end;
        }
        .message-item.assistant {
          align-items: flex-start;
        }
        .message-bubble {
          max-width: 70%;
          padding: var(--space-3) var(--space-4);
          border-radius: var(--radius-sm);
          font-size: var(--font-size-md);
          line-height: 21px;
        }
        .message-item.user .message-bubble {
          background: #46AFB8;
          color: #FFFFFF;
        }
        .message-item.assistant .message-bubble {
          background: #F5F8F8;
          color: var(--color-accent);
        }
        .typing-indicator {
          display: flex;
          gap: 4px;
          padding: var(--space-3) var(--space-4);
          background: #F5F8F8;
          border-radius: var(--radius-sm);
          width: fit-content;
        }
        .typing-dot {
          width: 8px;
          height: 8px;
          background: var(--color-primary);
          border-radius: 50%;
          animation: typing 1.4s infinite ease-in-out;
        }
        .typing-dot:nth-child(2) { animation-delay: 0.2s; }
        .typing-dot:nth-child(3) { animation-delay: 0.4s; }
        @keyframes typing {
          0%, 60%, 100% { transform: translateY(0); }
          30% { transform: translateY(-4px); }
        }
        .preview-input {
          padding: var(--space-4);
          border-top: 1px solid #E5E7EB;
        }
        .preview-input-form {
          display: flex;
          flex-direction: column;
          gap: var(--space-3);
          border: 1px solid var(--color-border);
          border-radius: var(--radius-sm);
          padding: var(--space-3);
        }
        .preview-input-field {
          border: none;
          outline: none;
          font-size: var(--font-size-md);
          font-family: var(--font-family);
          color: var(--color-accent);
          resize: none;
          min-height: 40px;
        }
        .preview-input-field::placeholder {
          color: var(--color-primary);
        }
        .preview-input-actions {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .preview-input-left {
          display: flex;
          gap: var(--space-2);
        }
        .preview-input-right {
          display: flex;
          gap: var(--space-2);
        }
        .input-pill {
          display: flex;
          align-items: center;
          gap: var(--space-1);
          padding: 5px var(--space-3);
          background: #F5F8F8;
          border-radius: var(--radius-sm);
          font-size: var(--font-size-md);
          color: var(--color-primary);
        }
        .input-icon-btn {
          width: 30px;
          height: 30px;
          border-radius: 58px;
          border: 1px solid var(--color-border);
          background: transparent;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
        }
        .input-icon-btn:hover {
          background: #F5F8F8;
        }
        .footer-actions {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: var(--space-4);
          background: #FFFEFE;
          border-radius: var(--radius-sm);
          box-shadow: 0px -2px 17px 0px rgba(55, 99, 103, 0.08);
        }
        .btn-previous {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: var(--space-3);
          padding: var(--space-3) var(--space-4);
          background: #FFFFFF;
          border: 1px solid #46AFB8;
          border-radius: var(--radius-sm);
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: var(--color-accent);
          cursor: pointer;
          min-width: 96px;
        }
        .btn-previous:hover {
          background: #F5F8F8;
        }
        .btn-next {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: var(--space-3);
          padding: var(--space-3) var(--space-4);
          background: #46AFB8;
          border: none;
          border-radius: var(--radius-sm);
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: #FFFFFF;
          cursor: pointer;
          min-width: 120px;
        }
        .btn-next:hover {
          background: #3a9aa3;
        }
        .loading-skeleton {
          background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
          background-size: 200% 100%;
          animation: shimmer 1.5s infinite;
          border-radius: var(--radius-sm);
        }
        @keyframes shimmer {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
      `}),a.jsx("div",{className:"preview-page",children:a.jsxs("div",{className:"preview-layout",children:[a.jsxs("aside",{className:"preview-sidebar",children:[a.jsx("div",{className:"sidebar-title",children:"Create Agent"}),a.jsxs("div",{className:"sidebar-progress-wrap",children:[a.jsx("div",{className:"sidebar-progress-text",children:"80% completed"}),a.jsx("div",{className:"sidebar-progress-bar",children:a.jsx("div",{className:"sidebar-progress-fill"})})]}),a.jsx("div",{className:"sidebar-divider"}),a.jsxs("div",{className:"sidebar-steps",children:[a.jsxs("div",{className:"sidebar-step",children:[a.jsx("div",{className:"sidebar-step-icon completed",children:a.jsx("img",{src:`${P}/icons/check.svg`,alt:"check",style:{width:10,height:10}})}),a.jsx("span",{className:"sidebar-step-label",children:"Identity"})]}),a.jsxs("div",{className:"sidebar-step",children:[a.jsx("div",{className:"sidebar-step-icon completed",children:a.jsx("img",{src:`${P}/icons/check.svg`,alt:"check",style:{width:10,height:10}})}),a.jsx("span",{className:"sidebar-step-label",children:"Instructions"})]}),a.jsxs("div",{className:"sidebar-step",children:[a.jsx("div",{className:"sidebar-step-icon completed",children:a.jsx("img",{src:`${P}/icons/check.svg`,alt:"check",style:{width:10,height:10}})}),a.jsx("span",{className:"sidebar-step-label",children:"Intelligence"})]}),a.jsxs("div",{className:"sidebar-step",children:[a.jsx("div",{className:"sidebar-step-icon completed",children:a.jsx("img",{src:`${P}/icons/check.svg`,alt:"check",style:{width:10,height:10}})}),a.jsx("span",{className:"sidebar-step-label",children:"Knowledge"})]}),a.jsxs("div",{className:"sidebar-step",children:[a.jsx("div",{className:"sidebar-step-icon active"}),a.jsx("span",{className:"sidebar-step-label",children:"Test & Preview"})]}),a.jsxs("div",{className:"sidebar-step",children:[a.jsx("div",{className:"sidebar-step-icon pending"}),a.jsx("span",{className:"sidebar-step-label pending",children:"Publish"})]})]})]}),a.jsxs("div",{className:"preview-main",children:[a.jsxs("div",{className:"preview-header-section",children:[a.jsx("h1",{className:"preview-title",children:"Preview Your Agent"}),a.jsx("p",{className:"preview-subtitle",children:"Chat with your agent live using the instructions you defined. Refine before publishing."})]}),a.jsxs("div",{className:"preview-panel",children:[a.jsxs("div",{className:"preview-panel-header",children:[a.jsxs("span",{className:"preview-panel-title",children:[m," - Live Test"]}),a.jsxs("button",{className:"clear-chat-btn",onClick:j,children:[a.jsx("img",{src:`${P}/icons/container-12.svg`,alt:"clear",style:{width:14,height:14}}),"Clear Chat"]})]}),a.jsx("div",{className:"preview-messages",children:l?a.jsxs("div",{className:"preview-empty",children:[a.jsx("div",{className:"loading-skeleton",style:{width:98,height:98,borderRadius:"50%",marginBottom:16}}),a.jsx("div",{className:"loading-skeleton",style:{width:150,height:22,marginBottom:12}}),a.jsx("div",{className:"loading-skeleton",style:{width:280,height:42}})]}):s.length===0?a.jsxs("div",{className:"preview-empty",children:[a.jsxs("div",{className:"preview-avatar",children:[a.jsx("div",{className:"preview-avatar-ring"}),a.jsx("div",{className:"preview-avatar-inner"}),a.jsx("div",{className:"preview-avatar-core"})]}),a.jsx("div",{className:"preview-agent-name",children:"Preview Agent"}),a.jsxs("div",{className:"preview-agent-desc",children:["Hello! I'm your ",m,". I can help you analyze data, summarize reports, and find insights. Try asking me a question!"]})]}):a.jsxs("div",{className:"message-list",children:[s.map((d,x)=>a.jsx("div",{className:`message-item ${d.role}`,children:a.jsx("div",{className:"message-bubble",children:d.content})},x)),u&&a.jsx("div",{className:"message-item assistant",children:a.jsxs("div",{className:"typing-indicator",children:[a.jsx("div",{className:"typing-dot"}),a.jsx("div",{className:"typing-dot"}),a.jsx("div",{className:"typing-dot"})]})})]})}),a.jsx("div",{className:"preview-input",children:a.jsxs("form",{className:"preview-input-form",onSubmit:k,children:[a.jsx("input",{type:"text",className:"preview-input-field",placeholder:"Type here",value:f,onChange:d=>h(d.target.value),disabled:u}),a.jsxs("div",{className:"preview-input-actions",children:[a.jsxs("div",{className:"preview-input-left",children:[a.jsxs("div",{className:"input-pill",children:[a.jsx("span",{children:"Agent"}),a.jsx("img",{src:`${P}/icons/chevron-down.svg`,alt:"expand",style:{width:18,height:18}})]}),a.jsxs("div",{className:"input-pill",children:[a.jsx("span",{children:"Auto"}),a.jsx("img",{src:`${P}/icons/chevron-down.svg`,alt:"expand",style:{width:18,height:18}})]})]}),a.jsxs("div",{className:"preview-input-right",children:[a.jsx("button",{type:"button",className:"input-icon-btn",children:a.jsx("img",{src:`${P}/icons/plus.svg`,alt:"add",style:{width:18,height:18}})}),a.jsx("button",{type:"button",className:"input-icon-btn",children:a.jsx("img",{src:`${P}/icons/microphone-01.svg`,alt:"mic",style:{width:18,height:18}})}),a.jsx("button",{type:"submit",className:"input-icon-btn",disabled:u,children:a.jsx("img",{src:`${P}/icons/arrow-3-2.svg`,alt:"send",style:{width:12,height:12}})})]})]})]})})]}),a.jsxs("div",{className:"footer-actions",children:[a.jsx("button",{type:"button",className:"btn-previous",onClick:()=>e("/agents/create/knowledge"),children:"Previous"}),a.jsx("button",{type:"button",className:"btn-next",onClick:E,children:"Next"})]})]})]})})]})}function Qm(){var d,x,S,y,z;const e=Te(),{state:t,setState:n}=Mn(),[r,i]=g.useState(null),[s,o]=g.useState(!0),[l,c]=g.useState(!1),[u,v]=g.useState(!1),[f,h]=g.useState(null);g.useEffect(()=>{n(N=>({...N,currentStep:6}))},[n]),g.useEffect(()=>{(async()=>{if(!t.agentId){o(!1);return}try{const F=await fd(t.agentId);i(F)}catch(F){h(F.message)}finally{o(!1)}})()},[t.agentId]);const w=N=>{e(N)},k=async()=>{if(t.agentId){c(!0),h(null);try{await lm(t.agentId),v(!0)}catch(N){h(N.message)}finally{c(!1)}}},j=()=>{n({agentId:null,identity:null,instructions:null,intelligence:null,knowledge:null,currentStep:1}),e("/agents/create")},E=[{key:"identity",label:"Identity",completed:!!t.identity},{key:"instructions",label:"Instructions",completed:!!t.instructions},{key:"intelligence",label:"Intelligence",completed:!!t.intelligence},{key:"knowledge",label:"Knowledge",completed:!!t.knowledge},{key:"preview",label:"Test & Preview",completed:t.currentStep>5},{key:"publish",label:"Publish",completed:!1}],m=E.filter(N=>N.completed).length,p=Math.round(m/E.length*100);return a.jsxs(He,{children:[a.jsx("style",{children:`
        .publish-page {
          display: flex;
          gap: var(--space-6);
          padding: var(--space-6);
          min-height: calc(100vh - 72px);
          background: linear-gradient(155deg, #FFFFFF 0%, #F6F9F8 100%);
        }
        .publish-sidebar {
          width: 197px;
          min-width: 197px;
          background: #FFFFFF;
          border: 1px solid var(--color-border);
          border-radius: var(--radius-sm);
          padding: var(--space-4);
          height: fit-content;
        }
        .publish-sidebar-title {
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: #1D163D;
          margin-bottom: var(--space-2);
        }
        .publish-sidebar-progress {
          font-size: var(--font-size-xs);
          color: #74777A;
          margin-bottom: var(--space-3);
        }
        .progress-bar-container {
          height: 6px;
          background: rgba(223, 231, 232, 0.6);
          border-radius: 888px;
          margin-bottom: var(--space-6);
          overflow: hidden;
        }
        .progress-bar-fill {
          height: 100%;
          background: linear-gradient(153deg, #46AFB8 0%, #D9A439 100%);
          border-radius: 888px;
          transition: width 0.3s ease;
        }
        .wizard-steps-list {
          display: flex;
          flex-direction: column;
          gap: var(--space-5);
        }
        .wizard-step-item {
          display: flex;
          align-items: center;
          gap: var(--space-2);
        }
        .step-indicator {
          width: 14px;
          height: 14px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .step-indicator.completed {
          background: #46AFB8;
        }
        .step-indicator.current {
          border: 2px solid #46AFB8;
          background: transparent;
        }
        .step-indicator.pending {
          border: 1px solid #DFE7E8;
          background: transparent;
        }
        .step-label {
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: #1D163D;
          line-height: 150%;
        }
        .publish-main {
          flex: 1;
          display: flex;
          flex-direction: column;
        }
        .publish-header {
          margin-bottom: var(--space-6);
        }
        .publish-title {
          font-size: var(--font-size-2xl);
          font-weight: var(--font-weight-medium);
          color: #1D163D;
          margin-bottom: var(--space-2);
        }
        .publish-subtitle {
          font-size: var(--font-size-md);
          color: #74777A;
        }
        .summary-sections {
          display: flex;
          flex-direction: column;
          gap: var(--space-4);
          flex: 1;
        }
        .summary-card {
          background: #FFFFFF;
          border-radius: var(--radius-sm);
          padding: var(--space-4);
        }
        .summary-card-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding-bottom: var(--space-3);
          border-bottom: 1px solid var(--color-border);
          margin-bottom: var(--space-3);
        }
        .summary-card-title {
          font-size: var(--font-size-lg);
          font-weight: var(--font-weight-medium);
          color: #1F2937;
          line-height: 24px;
        }
        .edit-button {
          display: flex;
          align-items: center;
          gap: var(--space-1);
          background: transparent;
          border: none;
          cursor: pointer;
          padding: 0;
        }
        .edit-button-text {
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: #1D163D;
        }
        .summary-card-content {
          display: flex;
          gap: var(--space-4);
        }
        .agent-icon-box {
          width: 40px;
          height: 40px;
          border: 1px solid var(--color-border);
          border-radius: var(--radius-sm);
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          overflow: hidden;
        }
        .agent-icon-box img {
          width: 24px;
          height: 24px;
          border-radius: 28px;
        }
        .agent-info {
          display: flex;
          flex-direction: column;
        }
        .agent-name {
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: #1D163D;
          line-height: 24px;
        }
        .agent-description {
          font-size: var(--font-size-md);
          color: #74777A;
          line-height: 20px;
        }
        .instructions-content {
          display: flex;
          flex-direction: column;
          gap: var(--space-1);
        }
        .instructions-template {
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: #1D163D;
          line-height: 24px;
        }
        .instructions-text {
          font-size: var(--font-size-md);
          color: #74777A;
          line-height: 23px;
        }
        .model-content {
          display: flex;
          flex-direction: column;
          gap: var(--space-1);
        }
        .model-name {
          font-size: var(--font-size-md);
          color: #1D163D;
        }
        .model-description {
          font-size: var(--font-size-md);
          color: #74777A;
        }
        .model-row {
          display: flex;
          align-items: center;
          gap: var(--space-4);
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
        .recommended-dot {
          width: 5px;
          height: 5px;
          background: #46AFB8;
          border-radius: 50%;
        }
        .recommended-text {
          font-size: var(--font-size-xs);
          color: #1D163D;
          line-height: 150%;
        }
        .wizard-footer {
          display: flex;
          justify-content: space-between;
          padding: var(--space-4) 0;
          margin-top: var(--space-6);
          background: #FFFEFE;
          border-radius: var(--radius-sm);
          box-shadow: 0px -2px 17px 0px rgba(55, 99, 103, 0.08);
          padding: var(--space-4) var(--space-6);
        }
        .btn-previous {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: var(--space-3);
          padding: var(--space-3) var(--space-4);
          background: #FFFFFF;
          border: 1px solid var(--color-border);
          border-radius: var(--radius-sm);
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: #1D163D;
          cursor: pointer;
        }
        .btn-previous:hover {
          background: var(--color-light);
        }
        .btn-publish {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: var(--space-3);
          padding: var(--space-3) var(--space-4);
          background: #46AFB8;
          border: none;
          border-radius: var(--radius-sm);
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: #FFFFFF;
          cursor: pointer;
          min-width: 134px;
        }
        .btn-publish:hover:not(:disabled) {
          opacity: 0.9;
        }
        .btn-publish:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        .error-banner {
          background: #FEE2E2;
          border: 1px solid #EF4444;
          border-radius: var(--radius-sm);
          padding: var(--space-3) var(--space-4);
          color: #DC2626;
          font-size: var(--font-size-md);
          margin-bottom: var(--space-4);
        }
        .loading-skeleton {
          background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
          background-size: 200% 100%;
          animation: shimmer 1.5s infinite;
          border-radius: var(--radius-sm);
        }
        @keyframes shimmer {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
        .skeleton-card {
          height: 121px;
          margin-bottom: var(--space-4);
        }
        .success-modal {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.5);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
        }
        .success-modal-content {
          background: #FFFFFF;
          border-radius: var(--radius-lg);
          padding: var(--space-8);
          text-align: center;
          max-width: 400px;
          width: 90%;
        }
        .success-icon {
          width: 64px;
          height: 64px;
          background: linear-gradient(153deg, #46AFB8 0%, #D9A439 100%);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          margin: 0 auto var(--space-4);
        }
        .success-title {
          font-size: var(--font-size-2xl);
          font-weight: var(--font-weight-semibold);
          color: #1D163D;
          margin-bottom: var(--space-2);
        }
        .success-message {
          font-size: var(--font-size-md);
          color: #74777A;
          margin-bottom: var(--space-6);
        }
        .success-actions {
          display: flex;
          gap: var(--space-3);
          justify-content: center;
        }
        .btn-home {
          padding: var(--space-3) var(--space-4);
          background: #FFFFFF;
          border: 1px solid var(--color-border);
          border-radius: var(--radius-sm);
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: #1D163D;
          cursor: pointer;
        }
        .btn-create-another {
          padding: var(--space-3) var(--space-4);
          background: #46AFB8;
          border: none;
          border-radius: var(--radius-sm);
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: #FFFFFF;
          cursor: pointer;
        }
      `}),a.jsxs("div",{className:"publish-page",children:[a.jsxs("div",{className:"publish-sidebar",children:[a.jsx("div",{className:"publish-sidebar-title",children:"Create Agent"}),a.jsxs("div",{className:"publish-sidebar-progress",children:[p,"% completed"]}),a.jsx("div",{className:"progress-bar-container",children:a.jsx("div",{className:"progress-bar-fill",style:{width:`${p}%`}})}),a.jsx("div",{className:"wizard-steps-list",children:E.map((N,F)=>a.jsxs("div",{className:"wizard-step-item",children:[a.jsx("div",{className:`step-indicator ${N.completed?"completed":F===5?"current":"pending"}`,children:N.completed&&a.jsx("img",{src:`${P}/icons/check.svg`,alt:"check",style:{width:10,height:10}})}),a.jsx("span",{className:"step-label",children:N.label})]},N.key))})]}),a.jsxs("div",{className:"publish-main",children:[a.jsxs("div",{className:"publish-header",children:[a.jsx("h1",{className:"publish-title",children:"Review & Publish"}),a.jsx("p",{className:"publish-subtitle",children:"Everything looks good? Hit publish to deploy your agent to the workspace."})]}),f&&a.jsx("div",{className:"error-banner",children:f}),s?a.jsxs("div",{className:"summary-sections",children:[a.jsx("div",{className:"loading-skeleton skeleton-card"}),a.jsx("div",{className:"loading-skeleton skeleton-card"}),a.jsx("div",{className:"loading-skeleton skeleton-card"})]}):a.jsxs("div",{className:"summary-sections",children:[a.jsxs("div",{className:"summary-card",children:[a.jsxs("div",{className:"summary-card-header",children:[a.jsx("span",{className:"summary-card-title",children:"Identity"}),a.jsxs("button",{className:"edit-button",onClick:()=>w("/agents/create"),children:[a.jsx("img",{src:`${P}/icons/button-30.svg`,alt:"edit",style:{width:14,height:14}}),a.jsx("span",{className:"edit-button-text",children:"Edit"})]})]}),a.jsxs("div",{className:"summary-card-content",children:[a.jsx("div",{className:"agent-icon-box",children:(d=t.identity)!=null&&d.icon?a.jsx("img",{src:t.identity.icon,alt:"Agent"}):a.jsx("img",{src:`${P}/icons/stars-01.svg`,alt:"Agent",style:{width:24,height:24}})}),a.jsxs("div",{className:"agent-info",children:[a.jsx("span",{className:"agent-name",children:((x=t.identity)==null?void 0:x.name)||(r==null?void 0:r.name)||"Research Assistant"}),a.jsx("span",{className:"agent-description",children:((S=t.identity)==null?void 0:S.description)||(r==null?void 0:r.description)||"A Research Assistant agent that gathers, analyzes, and synthesizes information ..."})]})]})]}),a.jsxs("div",{className:"summary-card",children:[a.jsxs("div",{className:"summary-card-header",children:[a.jsx("span",{className:"summary-card-title",children:"Instructions"}),a.jsxs("button",{className:"edit-button",onClick:()=>w("/agents/create/instructions"),children:[a.jsx("img",{src:`${P}/icons/button-30.svg`,alt:"edit",style:{width:14,height:14}}),a.jsx("span",{className:"edit-button-text",children:"Edit"})]})]}),a.jsxs("div",{className:"instructions-content",children:[a.jsx("span",{className:"instructions-template",children:((y=t.instructions)==null?void 0:y.template)||(r==null?void 0:r.instruction_template)||"Custom Template"}),a.jsx("span",{className:"instructions-text",children:((z=t.instructions)==null?void 0:z.content)||(r==null?void 0:r.instructions)||"Act as a reliable research partner that gathers, analyzes, and synthesizes information to deliver clear, ..."})]})]}),a.jsxs("div",{className:"summary-card",children:[a.jsxs("div",{className:"summary-card-header",children:[a.jsx("span",{className:"summary-card-title",children:"Intelligence Model"}),a.jsxs("button",{className:"edit-button",onClick:()=>w("/agents/create/intelligence"),children:[a.jsx("img",{src:`${P}/icons/button-30.svg`,alt:"edit",style:{width:14,height:14}}),a.jsx("span",{className:"edit-button-text",children:"Edit"})]})]}),a.jsxs("div",{className:"model-content",children:[a.jsxs("div",{className:"model-row",children:[a.jsx("span",{className:"model-name",children:(r==null?void 0:r.model_name)||"GPT-5.4"}),a.jsxs("div",{className:"recommended-badge",children:[a.jsx("span",{className:"recommended-dot"}),a.jsx("span",{className:"recommended-text",children:"Recommended"})]})]}),a.jsx("span",{className:"model-description",children:"Most capable model for complex reasoning"})]})]})]}),a.jsxs("div",{className:"wizard-footer",children:[a.jsx("button",{className:"btn-previous",onClick:()=>e("/agents/create/preview"),children:"Previous"}),a.jsx("button",{className:"btn-publish",onClick:k,disabled:l||s,children:l?"Publishing...":"Publish Agent"})]})]})]}),u&&a.jsx("div",{className:"success-modal",children:a.jsxs("div",{className:"success-modal-content",children:[a.jsx("div",{className:"success-icon",children:a.jsx("img",{src:`${P}/icons/check.svg`,alt:"success",style:{width:32,height:32}})}),a.jsx("h2",{className:"success-title",children:"Agent Published!"}),a.jsx("p",{className:"success-message",children:"Your agent has been successfully published and is now available in the workspace."}),a.jsxs("div",{className:"success-actions",children:[a.jsx("button",{className:"btn-home",onClick:()=>e("/"),children:"Go to Dashboard"}),a.jsx("button",{className:"btn-create-another",onClick:j,children:"Create Another"})]})]})})]})}const Km=P||"/";function Ym(){return a.jsx(Sm,{children:a.jsx(Ah,{})})}function Gm(){return a.jsx(Qh,{basename:Km,children:a.jsxs($h,{children:[a.jsx(je,{path:"/",element:a.jsx(Nm,{})}),a.jsx(je,{path:"/worklist",element:a.jsx(Cm,{})}),a.jsx(je,{path:"/marketplace",element:a.jsx(_m,{})}),a.jsx(je,{path:"/projects",element:a.jsx(Pm,{})}),a.jsx(je,{path:"/favorites",element:a.jsx(Im,{})}),a.jsx(je,{path:"/archives",element:a.jsx(Lm,{})}),a.jsxs(je,{element:a.jsx(Ym,{}),children:[a.jsx(je,{path:"/agents/create",element:a.jsx(Mm,{})}),a.jsx(je,{path:"/agents/create/instructions",element:a.jsx(Um,{})}),a.jsx(je,{path:"/agents/create/intelligence",element:a.jsx(Wm,{})}),a.jsx(je,{path:"/agents/create/knowledge",element:a.jsx(Vm,{})}),a.jsx(je,{path:"/agents/create/preview",element:a.jsx(Hm,{})}),a.jsx(je,{path:"/agents/create/publish",element:a.jsx(Qm,{})})]}),a.jsx(je,{path:"*",element:a.jsx(Dh,{to:"/",replace:!0})})]})})}Ea.createRoot(document.getElementById("root")).render(a.jsx(Nn.StrictMode,{children:a.jsx(Gm,{})}));
