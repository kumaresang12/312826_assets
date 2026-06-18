function pu(e,t){for(var r=0;r<t.length;r++){const n=t[r];if(typeof n!="string"&&!Array.isArray(n)){for(const i in n)if(i!=="default"&&!(i in e)){const s=Object.getOwnPropertyDescriptor(n,i);s&&Object.defineProperty(e,i,s.get?s:{enumerable:!0,get:()=>n[i]})}}}return Object.freeze(Object.defineProperty(e,Symbol.toStringTag,{value:"Module"}))}(function(){const t=document.createElement("link").relList;if(t&&t.supports&&t.supports("modulepreload"))return;for(const i of document.querySelectorAll('link[rel="modulepreload"]'))n(i);new MutationObserver(i=>{for(const s of i)if(s.type==="childList")for(const l of s.addedNodes)l.tagName==="LINK"&&l.rel==="modulepreload"&&n(l)}).observe(document,{childList:!0,subtree:!0});function r(i){const s={};return i.integrity&&(s.integrity=i.integrity),i.referrerPolicy&&(s.referrerPolicy=i.referrerPolicy),i.crossOrigin==="use-credentials"?s.credentials="include":i.crossOrigin==="anonymous"?s.credentials="omit":s.credentials="same-origin",s}function n(i){if(i.ep)return;i.ep=!0;const s=r(i);fetch(i.href,s)}})();function fu(e){return e&&e.__esModule&&Object.prototype.hasOwnProperty.call(e,"default")?e.default:e}var Oo={exports:{}},Pa={},Mo={exports:{}},D={};/**
 * @license React
 * react.production.min.js
 *
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */var Nn=Symbol.for("react.element"),hu=Symbol.for("react.portal"),mu=Symbol.for("react.fragment"),gu=Symbol.for("react.strict_mode"),vu=Symbol.for("react.profiler"),xu=Symbol.for("react.provider"),yu=Symbol.for("react.context"),wu=Symbol.for("react.forward_ref"),ju=Symbol.for("react.suspense"),bu=Symbol.for("react.memo"),ku=Symbol.for("react.lazy"),wl=Symbol.iterator;function Nu(e){return e===null||typeof e!="object"?null:(e=wl&&e[wl]||e["@@iterator"],typeof e=="function"?e:null)}var Bo={isMounted:function(){return!1},enqueueForceUpdate:function(){},enqueueReplaceState:function(){},enqueueSetState:function(){}},Uo=Object.assign,Wo={};function Er(e,t,r){this.props=e,this.context=t,this.refs=Wo,this.updater=r||Bo}Er.prototype.isReactComponent={};Er.prototype.setState=function(e,t){if(typeof e!="object"&&typeof e!="function"&&e!=null)throw Error("setState(...): takes an object of state variables to update or a function which returns an object of state variables.");this.updater.enqueueSetState(this,e,t,"setState")};Er.prototype.forceUpdate=function(e){this.updater.enqueueForceUpdate(this,e,"forceUpdate")};function Vo(){}Vo.prototype=Er.prototype;function bs(e,t,r){this.props=e,this.context=t,this.refs=Wo,this.updater=r||Bo}var ks=bs.prototype=new Vo;ks.constructor=bs;Uo(ks,Er.prototype);ks.isPureReactComponent=!0;var jl=Array.isArray,Ho=Object.prototype.hasOwnProperty,Ns={current:null},Qo={key:!0,ref:!0,__self:!0,__source:!0};function Ko(e,t,r){var n,i={},s=null,l=null;if(t!=null)for(n in t.ref!==void 0&&(l=t.ref),t.key!==void 0&&(s=""+t.key),t)Ho.call(t,n)&&!Qo.hasOwnProperty(n)&&(i[n]=t[n]);var o=arguments.length-2;if(o===1)i.children=r;else if(1<o){for(var c=Array(o),u=0;u<o;u++)c[u]=arguments[u+2];i.children=c}if(e&&e.defaultProps)for(n in o=e.defaultProps,o)i[n]===void 0&&(i[n]=o[n]);return{$$typeof:Nn,type:e,key:s,ref:l,props:i,_owner:Ns.current}}function Su(e,t){return{$$typeof:Nn,type:e.type,key:t,ref:e.ref,props:e.props,_owner:e._owner}}function Ss(e){return typeof e=="object"&&e!==null&&e.$$typeof===Nn}function zu(e){var t={"=":"=0",":":"=2"};return"$"+e.replace(/[=:]/g,function(r){return t[r]})}var bl=/\/+/g;function Ja(e,t){return typeof e=="object"&&e!==null&&e.key!=null?zu(""+e.key):t.toString(36)}function Kn(e,t,r,n,i){var s=typeof e;(s==="undefined"||s==="boolean")&&(e=null);var l=!1;if(e===null)l=!0;else switch(s){case"string":case"number":l=!0;break;case"object":switch(e.$$typeof){case Nn:case hu:l=!0}}if(l)return l=e,i=i(l),e=n===""?"."+Ja(l,0):n,jl(i)?(r="",e!=null&&(r=e.replace(bl,"$&/")+"/"),Kn(i,t,r,"",function(u){return u})):i!=null&&(Ss(i)&&(i=Su(i,r+(!i.key||l&&l.key===i.key?"":(""+i.key).replace(bl,"$&/")+"/")+e)),t.push(i)),1;if(l=0,n=n===""?".":n+":",jl(e))for(var o=0;o<e.length;o++){s=e[o];var c=n+Ja(s,o);l+=Kn(s,t,r,c,i)}else if(c=Nu(e),typeof c=="function")for(e=c.call(e),o=0;!(s=e.next()).done;)s=s.value,c=n+Ja(s,o++),l+=Kn(s,t,r,c,i);else if(s==="object")throw t=String(e),Error("Objects are not valid as a React child (found: "+(t==="[object Object]"?"object with keys {"+Object.keys(e).join(", ")+"}":t)+"). If you meant to render a collection of children, use an array instead.");return l}function _n(e,t,r){if(e==null)return e;var n=[],i=0;return Kn(e,n,"","",function(s){return t.call(r,s,i++)}),n}function Cu(e){if(e._status===-1){var t=e._result;t=t(),t.then(function(r){(e._status===0||e._status===-1)&&(e._status=1,e._result=r)},function(r){(e._status===0||e._status===-1)&&(e._status=2,e._result=r)}),e._status===-1&&(e._status=0,e._result=t)}if(e._status===1)return e._result.default;throw e._result}var be={current:null},Yn={transition:null},Eu={ReactCurrentDispatcher:be,ReactCurrentBatchConfig:Yn,ReactCurrentOwner:Ns};function Yo(){throw Error("act(...) is not supported in production builds of React.")}D.Children={map:_n,forEach:function(e,t,r){_n(e,function(){t.apply(this,arguments)},r)},count:function(e){var t=0;return _n(e,function(){t++}),t},toArray:function(e){return _n(e,function(t){return t})||[]},only:function(e){if(!Ss(e))throw Error("React.Children.only expected to receive a single React element child.");return e}};D.Component=Er;D.Fragment=mu;D.Profiler=vu;D.PureComponent=bs;D.StrictMode=gu;D.Suspense=ju;D.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED=Eu;D.act=Yo;D.cloneElement=function(e,t,r){if(e==null)throw Error("React.cloneElement(...): The argument must be a React element, but you passed "+e+".");var n=Uo({},e.props),i=e.key,s=e.ref,l=e._owner;if(t!=null){if(t.ref!==void 0&&(s=t.ref,l=Ns.current),t.key!==void 0&&(i=""+t.key),e.type&&e.type.defaultProps)var o=e.type.defaultProps;for(c in t)Ho.call(t,c)&&!Qo.hasOwnProperty(c)&&(n[c]=t[c]===void 0&&o!==void 0?o[c]:t[c])}var c=arguments.length-2;if(c===1)n.children=r;else if(1<c){o=Array(c);for(var u=0;u<c;u++)o[u]=arguments[u+2];n.children=o}return{$$typeof:Nn,type:e.type,key:i,ref:s,props:n,_owner:l}};D.createContext=function(e){return e={$$typeof:yu,_currentValue:e,_currentValue2:e,_threadCount:0,Provider:null,Consumer:null,_defaultValue:null,_globalName:null},e.Provider={$$typeof:xu,_context:e},e.Consumer=e};D.createElement=Ko;D.createFactory=function(e){var t=Ko.bind(null,e);return t.type=e,t};D.createRef=function(){return{current:null}};D.forwardRef=function(e){return{$$typeof:wu,render:e}};D.isValidElement=Ss;D.lazy=function(e){return{$$typeof:ku,_payload:{_status:-1,_result:e},_init:Cu}};D.memo=function(e,t){return{$$typeof:bu,type:e,compare:t===void 0?null:t}};D.startTransition=function(e){var t=Yn.transition;Yn.transition={};try{e()}finally{Yn.transition=t}};D.unstable_act=Yo;D.useCallback=function(e,t){return be.current.useCallback(e,t)};D.useContext=function(e){return be.current.useContext(e)};D.useDebugValue=function(){};D.useDeferredValue=function(e){return be.current.useDeferredValue(e)};D.useEffect=function(e,t){return be.current.useEffect(e,t)};D.useId=function(){return be.current.useId()};D.useImperativeHandle=function(e,t,r){return be.current.useImperativeHandle(e,t,r)};D.useInsertionEffect=function(e,t){return be.current.useInsertionEffect(e,t)};D.useLayoutEffect=function(e,t){return be.current.useLayoutEffect(e,t)};D.useMemo=function(e,t){return be.current.useMemo(e,t)};D.useReducer=function(e,t,r){return be.current.useReducer(e,t,r)};D.useRef=function(e){return be.current.useRef(e)};D.useState=function(e){return be.current.useState(e)};D.useSyncExternalStore=function(e,t,r){return be.current.useSyncExternalStore(e,t,r)};D.useTransition=function(){return be.current.useTransition()};D.version="18.3.1";Mo.exports=D;var g=Mo.exports;const yr=fu(g),Fu=pu({__proto__:null,default:yr},[g]);/**
 * @license React
 * react-jsx-runtime.production.min.js
 *
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */var _u=g,Pu=Symbol.for("react.element"),Tu=Symbol.for("react.fragment"),Ru=Object.prototype.hasOwnProperty,$u=_u.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED.ReactCurrentOwner,Au={key:!0,ref:!0,__self:!0,__source:!0};function Go(e,t,r){var n,i={},s=null,l=null;r!==void 0&&(s=""+r),t.key!==void 0&&(s=""+t.key),t.ref!==void 0&&(l=t.ref);for(n in t)Ru.call(t,n)&&!Au.hasOwnProperty(n)&&(i[n]=t[n]);if(e&&e.defaultProps)for(n in t=e.defaultProps,t)i[n]===void 0&&(i[n]=t[n]);return{$$typeof:Pu,type:e,key:s,ref:l,props:i,_owner:$u.current}}Pa.Fragment=Tu;Pa.jsx=Go;Pa.jsxs=Go;Oo.exports=Pa;var a=Oo.exports,Si={},Xo={exports:{}},Ae={},Jo={exports:{}},Zo={};/**
 * @license React
 * scheduler.production.min.js
 *
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */(function(e){function t(j,E){var L=j.length;j.push(E);e:for(;0<L;){var V=L-1>>>1,re=j[V];if(0<i(re,E))j[V]=E,j[L]=re,L=V;else break e}}function r(j){return j.length===0?null:j[0]}function n(j){if(j.length===0)return null;var E=j[0],L=j.pop();if(L!==E){j[0]=L;e:for(var V=0,re=j.length,Dt=re>>>1;V<Dt;){var nt=2*(V+1)-1,Ar=j[nt],at=nt+1,qt=j[at];if(0>i(Ar,L))at<re&&0>i(qt,Ar)?(j[V]=qt,j[at]=L,V=at):(j[V]=Ar,j[nt]=L,V=nt);else if(at<re&&0>i(qt,L))j[V]=qt,j[at]=L,V=at;else break e}}return E}function i(j,E){var L=j.sortIndex-E.sortIndex;return L!==0?L:j.id-E.id}if(typeof performance=="object"&&typeof performance.now=="function"){var s=performance;e.unstable_now=function(){return s.now()}}else{var l=Date,o=l.now();e.unstable_now=function(){return l.now()-o}}var c=[],u=[],v=1,f=null,y=3,x=!1,b=!1,m=!1,S=typeof setTimeout=="function"?setTimeout:null,h=typeof clearTimeout=="function"?clearTimeout:null,d=typeof setImmediate<"u"?setImmediate:null;typeof navigator<"u"&&navigator.scheduling!==void 0&&navigator.scheduling.isInputPending!==void 0&&navigator.scheduling.isInputPending.bind(navigator.scheduling);function p(j){for(var E=r(u);E!==null;){if(E.callback===null)n(u);else if(E.startTime<=j)n(u),E.sortIndex=E.expirationTime,t(c,E);else break;E=r(u)}}function w(j){if(m=!1,p(j),!b)if(r(c)!==null)b=!0,he(k);else{var E=r(u);E!==null&&de(w,E.startTime-j)}}function k(j,E){b=!1,m&&(m=!1,h(P),P=-1),x=!0;var L=y;try{for(p(E),f=r(c);f!==null&&(!(f.expirationTime>E)||j&&!A());){var V=f.callback;if(typeof V=="function"){f.callback=null,y=f.priorityLevel;var re=V(f.expirationTime<=E);E=e.unstable_now(),typeof re=="function"?f.callback=re:f===r(c)&&n(c),p(E)}else n(c);f=r(c)}if(f!==null)var Dt=!0;else{var nt=r(u);nt!==null&&de(w,nt.startTime-E),Dt=!1}return Dt}finally{f=null,y=L,x=!1}}var z=!1,F=null,P=-1,C=5,T=-1;function A(){return!(e.unstable_now()-T<C)}function Y(){if(F!==null){var j=e.unstable_now();T=j;var E=!0;try{E=F(!0,j)}finally{E?W():(z=!1,F=null)}}else z=!1}var W;if(typeof d=="function")W=function(){d(Y)};else if(typeof MessageChannel<"u"){var Ne=new MessageChannel,I=Ne.port2;Ne.port1.onmessage=Y,W=function(){I.postMessage(null)}}else W=function(){S(Y,0)};function he(j){F=j,z||(z=!0,W())}function de(j,E){P=S(function(){j(e.unstable_now())},E)}e.unstable_IdlePriority=5,e.unstable_ImmediatePriority=1,e.unstable_LowPriority=4,e.unstable_NormalPriority=3,e.unstable_Profiling=null,e.unstable_UserBlockingPriority=2,e.unstable_cancelCallback=function(j){j.callback=null},e.unstable_continueExecution=function(){b||x||(b=!0,he(k))},e.unstable_forceFrameRate=function(j){0>j||125<j?console.error("forceFrameRate takes a positive int between 0 and 125, forcing frame rates higher than 125 fps is not supported"):C=0<j?Math.floor(1e3/j):5},e.unstable_getCurrentPriorityLevel=function(){return y},e.unstable_getFirstCallbackNode=function(){return r(c)},e.unstable_next=function(j){switch(y){case 1:case 2:case 3:var E=3;break;default:E=y}var L=y;y=E;try{return j()}finally{y=L}},e.unstable_pauseExecution=function(){},e.unstable_requestPaint=function(){},e.unstable_runWithPriority=function(j,E){switch(j){case 1:case 2:case 3:case 4:case 5:break;default:j=3}var L=y;y=j;try{return E()}finally{y=L}},e.unstable_scheduleCallback=function(j,E,L){var V=e.unstable_now();switch(typeof L=="object"&&L!==null?(L=L.delay,L=typeof L=="number"&&0<L?V+L:V):L=V,j){case 1:var re=-1;break;case 2:re=250;break;case 5:re=1073741823;break;case 4:re=1e4;break;default:re=5e3}return re=L+re,j={id:v++,callback:E,priorityLevel:j,startTime:L,expirationTime:re,sortIndex:-1},L>V?(j.sortIndex=L,t(u,j),r(c)===null&&j===r(u)&&(m?(h(P),P=-1):m=!0,de(w,L-V))):(j.sortIndex=re,t(c,j),b||x||(b=!0,he(k))),j},e.unstable_shouldYield=A,e.unstable_wrapCallback=function(j){var E=y;return function(){var L=y;y=E;try{return j.apply(this,arguments)}finally{y=L}}}})(Zo);Jo.exports=Zo;var Lu=Jo.exports;/**
 * @license React
 * react-dom.production.min.js
 *
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */var Iu=g,$e=Lu;function _(e){for(var t="https://reactjs.org/docs/error-decoder.html?invariant="+e,r=1;r<arguments.length;r++)t+="&args[]="+encodeURIComponent(arguments[r]);return"Minified React error #"+e+"; visit "+t+" for the full message or use the non-minified dev environment for full errors and additional helpful warnings."}var qo=new Set,an={};function Jt(e,t){wr(e,t),wr(e+"Capture",t)}function wr(e,t){for(an[e]=t,e=0;e<t.length;e++)qo.add(t[e])}var dt=!(typeof window>"u"||typeof window.document>"u"||typeof window.document.createElement>"u"),zi=Object.prototype.hasOwnProperty,Du=/^[:A-Z_a-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD][:A-Z_a-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD\-.0-9\u00B7\u0300-\u036F\u203F-\u2040]*$/,kl={},Nl={};function Ou(e){return zi.call(Nl,e)?!0:zi.call(kl,e)?!1:Du.test(e)?Nl[e]=!0:(kl[e]=!0,!1)}function Mu(e,t,r,n){if(r!==null&&r.type===0)return!1;switch(typeof t){case"function":case"symbol":return!0;case"boolean":return n?!1:r!==null?!r.acceptsBooleans:(e=e.toLowerCase().slice(0,5),e!=="data-"&&e!=="aria-");default:return!1}}function Bu(e,t,r,n){if(t===null||typeof t>"u"||Mu(e,t,r,n))return!0;if(n)return!1;if(r!==null)switch(r.type){case 3:return!t;case 4:return t===!1;case 5:return isNaN(t);case 6:return isNaN(t)||1>t}return!1}function ke(e,t,r,n,i,s,l){this.acceptsBooleans=t===2||t===3||t===4,this.attributeName=n,this.attributeNamespace=i,this.mustUseProperty=r,this.propertyName=e,this.type=t,this.sanitizeURL=s,this.removeEmptyString=l}var fe={};"children dangerouslySetInnerHTML defaultValue defaultChecked innerHTML suppressContentEditableWarning suppressHydrationWarning style".split(" ").forEach(function(e){fe[e]=new ke(e,0,!1,e,null,!1,!1)});[["acceptCharset","accept-charset"],["className","class"],["htmlFor","for"],["httpEquiv","http-equiv"]].forEach(function(e){var t=e[0];fe[t]=new ke(t,1,!1,e[1],null,!1,!1)});["contentEditable","draggable","spellCheck","value"].forEach(function(e){fe[e]=new ke(e,2,!1,e.toLowerCase(),null,!1,!1)});["autoReverse","externalResourcesRequired","focusable","preserveAlpha"].forEach(function(e){fe[e]=new ke(e,2,!1,e,null,!1,!1)});"allowFullScreen async autoFocus autoPlay controls default defer disabled disablePictureInPicture disableRemotePlayback formNoValidate hidden loop noModule noValidate open playsInline readOnly required reversed scoped seamless itemScope".split(" ").forEach(function(e){fe[e]=new ke(e,3,!1,e.toLowerCase(),null,!1,!1)});["checked","multiple","muted","selected"].forEach(function(e){fe[e]=new ke(e,3,!0,e,null,!1,!1)});["capture","download"].forEach(function(e){fe[e]=new ke(e,4,!1,e,null,!1,!1)});["cols","rows","size","span"].forEach(function(e){fe[e]=new ke(e,6,!1,e,null,!1,!1)});["rowSpan","start"].forEach(function(e){fe[e]=new ke(e,5,!1,e.toLowerCase(),null,!1,!1)});var zs=/[\-:]([a-z])/g;function Cs(e){return e[1].toUpperCase()}"accent-height alignment-baseline arabic-form baseline-shift cap-height clip-path clip-rule color-interpolation color-interpolation-filters color-profile color-rendering dominant-baseline enable-background fill-opacity fill-rule flood-color flood-opacity font-family font-size font-size-adjust font-stretch font-style font-variant font-weight glyph-name glyph-orientation-horizontal glyph-orientation-vertical horiz-adv-x horiz-origin-x image-rendering letter-spacing lighting-color marker-end marker-mid marker-start overline-position overline-thickness paint-order panose-1 pointer-events rendering-intent shape-rendering stop-color stop-opacity strikethrough-position strikethrough-thickness stroke-dasharray stroke-dashoffset stroke-linecap stroke-linejoin stroke-miterlimit stroke-opacity stroke-width text-anchor text-decoration text-rendering underline-position underline-thickness unicode-bidi unicode-range units-per-em v-alphabetic v-hanging v-ideographic v-mathematical vector-effect vert-adv-y vert-origin-x vert-origin-y word-spacing writing-mode xmlns:xlink x-height".split(" ").forEach(function(e){var t=e.replace(zs,Cs);fe[t]=new ke(t,1,!1,e,null,!1,!1)});"xlink:actuate xlink:arcrole xlink:role xlink:show xlink:title xlink:type".split(" ").forEach(function(e){var t=e.replace(zs,Cs);fe[t]=new ke(t,1,!1,e,"http://www.w3.org/1999/xlink",!1,!1)});["xml:base","xml:lang","xml:space"].forEach(function(e){var t=e.replace(zs,Cs);fe[t]=new ke(t,1,!1,e,"http://www.w3.org/XML/1998/namespace",!1,!1)});["tabIndex","crossOrigin"].forEach(function(e){fe[e]=new ke(e,1,!1,e.toLowerCase(),null,!1,!1)});fe.xlinkHref=new ke("xlinkHref",1,!1,"xlink:href","http://www.w3.org/1999/xlink",!0,!1);["src","href","action","formAction"].forEach(function(e){fe[e]=new ke(e,1,!1,e.toLowerCase(),null,!0,!0)});function Es(e,t,r,n){var i=fe.hasOwnProperty(t)?fe[t]:null;(i!==null?i.type!==0:n||!(2<t.length)||t[0]!=="o"&&t[0]!=="O"||t[1]!=="n"&&t[1]!=="N")&&(Bu(t,r,i,n)&&(r=null),n||i===null?Ou(t)&&(r===null?e.removeAttribute(t):e.setAttribute(t,""+r)):i.mustUseProperty?e[i.propertyName]=r===null?i.type===3?!1:"":r:(t=i.attributeName,n=i.attributeNamespace,r===null?e.removeAttribute(t):(i=i.type,r=i===3||i===4&&r===!0?"":""+r,n?e.setAttributeNS(n,t,r):e.setAttribute(t,r))))}var ht=Iu.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED,Pn=Symbol.for("react.element"),tr=Symbol.for("react.portal"),rr=Symbol.for("react.fragment"),Fs=Symbol.for("react.strict_mode"),Ci=Symbol.for("react.profiler"),ec=Symbol.for("react.provider"),tc=Symbol.for("react.context"),_s=Symbol.for("react.forward_ref"),Ei=Symbol.for("react.suspense"),Fi=Symbol.for("react.suspense_list"),Ps=Symbol.for("react.memo"),vt=Symbol.for("react.lazy"),rc=Symbol.for("react.offscreen"),Sl=Symbol.iterator;function Lr(e){return e===null||typeof e!="object"?null:(e=Sl&&e[Sl]||e["@@iterator"],typeof e=="function"?e:null)}var q=Object.assign,Za;function Hr(e){if(Za===void 0)try{throw Error()}catch(r){var t=r.stack.trim().match(/\n( *(at )?)/);Za=t&&t[1]||""}return`
`+Za+e}var qa=!1;function ei(e,t){if(!e||qa)return"";qa=!0;var r=Error.prepareStackTrace;Error.prepareStackTrace=void 0;try{if(t)if(t=function(){throw Error()},Object.defineProperty(t.prototype,"props",{set:function(){throw Error()}}),typeof Reflect=="object"&&Reflect.construct){try{Reflect.construct(t,[])}catch(u){var n=u}Reflect.construct(e,[],t)}else{try{t.call()}catch(u){n=u}e.call(t.prototype)}else{try{throw Error()}catch(u){n=u}e()}}catch(u){if(u&&n&&typeof u.stack=="string"){for(var i=u.stack.split(`
`),s=n.stack.split(`
`),l=i.length-1,o=s.length-1;1<=l&&0<=o&&i[l]!==s[o];)o--;for(;1<=l&&0<=o;l--,o--)if(i[l]!==s[o]){if(l!==1||o!==1)do if(l--,o--,0>o||i[l]!==s[o]){var c=`
`+i[l].replace(" at new "," at ");return e.displayName&&c.includes("<anonymous>")&&(c=c.replace("<anonymous>",e.displayName)),c}while(1<=l&&0<=o);break}}}finally{qa=!1,Error.prepareStackTrace=r}return(e=e?e.displayName||e.name:"")?Hr(e):""}function Uu(e){switch(e.tag){case 5:return Hr(e.type);case 16:return Hr("Lazy");case 13:return Hr("Suspense");case 19:return Hr("SuspenseList");case 0:case 2:case 15:return e=ei(e.type,!1),e;case 11:return e=ei(e.type.render,!1),e;case 1:return e=ei(e.type,!0),e;default:return""}}function _i(e){if(e==null)return null;if(typeof e=="function")return e.displayName||e.name||null;if(typeof e=="string")return e;switch(e){case rr:return"Fragment";case tr:return"Portal";case Ci:return"Profiler";case Fs:return"StrictMode";case Ei:return"Suspense";case Fi:return"SuspenseList"}if(typeof e=="object")switch(e.$$typeof){case tc:return(e.displayName||"Context")+".Consumer";case ec:return(e._context.displayName||"Context")+".Provider";case _s:var t=e.render;return e=e.displayName,e||(e=t.displayName||t.name||"",e=e!==""?"ForwardRef("+e+")":"ForwardRef"),e;case Ps:return t=e.displayName||null,t!==null?t:_i(e.type)||"Memo";case vt:t=e._payload,e=e._init;try{return _i(e(t))}catch{}}return null}function Wu(e){var t=e.type;switch(e.tag){case 24:return"Cache";case 9:return(t.displayName||"Context")+".Consumer";case 10:return(t._context.displayName||"Context")+".Provider";case 18:return"DehydratedFragment";case 11:return e=t.render,e=e.displayName||e.name||"",t.displayName||(e!==""?"ForwardRef("+e+")":"ForwardRef");case 7:return"Fragment";case 5:return t;case 4:return"Portal";case 3:return"Root";case 6:return"Text";case 16:return _i(t);case 8:return t===Fs?"StrictMode":"Mode";case 22:return"Offscreen";case 12:return"Profiler";case 21:return"Scope";case 13:return"Suspense";case 19:return"SuspenseList";case 25:return"TracingMarker";case 1:case 0:case 17:case 2:case 14:case 15:if(typeof t=="function")return t.displayName||t.name||null;if(typeof t=="string")return t}return null}function Rt(e){switch(typeof e){case"boolean":case"number":case"string":case"undefined":return e;case"object":return e;default:return""}}function nc(e){var t=e.type;return(e=e.nodeName)&&e.toLowerCase()==="input"&&(t==="checkbox"||t==="radio")}function Vu(e){var t=nc(e)?"checked":"value",r=Object.getOwnPropertyDescriptor(e.constructor.prototype,t),n=""+e[t];if(!e.hasOwnProperty(t)&&typeof r<"u"&&typeof r.get=="function"&&typeof r.set=="function"){var i=r.get,s=r.set;return Object.defineProperty(e,t,{configurable:!0,get:function(){return i.call(this)},set:function(l){n=""+l,s.call(this,l)}}),Object.defineProperty(e,t,{enumerable:r.enumerable}),{getValue:function(){return n},setValue:function(l){n=""+l},stopTracking:function(){e._valueTracker=null,delete e[t]}}}}function Tn(e){e._valueTracker||(e._valueTracker=Vu(e))}function ac(e){if(!e)return!1;var t=e._valueTracker;if(!t)return!0;var r=t.getValue(),n="";return e&&(n=nc(e)?e.checked?"true":"false":e.value),e=n,e!==r?(t.setValue(e),!0):!1}function ia(e){if(e=e||(typeof document<"u"?document:void 0),typeof e>"u")return null;try{return e.activeElement||e.body}catch{return e.body}}function Pi(e,t){var r=t.checked;return q({},t,{defaultChecked:void 0,defaultValue:void 0,value:void 0,checked:r??e._wrapperState.initialChecked})}function zl(e,t){var r=t.defaultValue==null?"":t.defaultValue,n=t.checked!=null?t.checked:t.defaultChecked;r=Rt(t.value!=null?t.value:r),e._wrapperState={initialChecked:n,initialValue:r,controlled:t.type==="checkbox"||t.type==="radio"?t.checked!=null:t.value!=null}}function ic(e,t){t=t.checked,t!=null&&Es(e,"checked",t,!1)}function Ti(e,t){ic(e,t);var r=Rt(t.value),n=t.type;if(r!=null)n==="number"?(r===0&&e.value===""||e.value!=r)&&(e.value=""+r):e.value!==""+r&&(e.value=""+r);else if(n==="submit"||n==="reset"){e.removeAttribute("value");return}t.hasOwnProperty("value")?Ri(e,t.type,r):t.hasOwnProperty("defaultValue")&&Ri(e,t.type,Rt(t.defaultValue)),t.checked==null&&t.defaultChecked!=null&&(e.defaultChecked=!!t.defaultChecked)}function Cl(e,t,r){if(t.hasOwnProperty("value")||t.hasOwnProperty("defaultValue")){var n=t.type;if(!(n!=="submit"&&n!=="reset"||t.value!==void 0&&t.value!==null))return;t=""+e._wrapperState.initialValue,r||t===e.value||(e.value=t),e.defaultValue=t}r=e.name,r!==""&&(e.name=""),e.defaultChecked=!!e._wrapperState.initialChecked,r!==""&&(e.name=r)}function Ri(e,t,r){(t!=="number"||ia(e.ownerDocument)!==e)&&(r==null?e.defaultValue=""+e._wrapperState.initialValue:e.defaultValue!==""+r&&(e.defaultValue=""+r))}var Qr=Array.isArray;function fr(e,t,r,n){if(e=e.options,t){t={};for(var i=0;i<r.length;i++)t["$"+r[i]]=!0;for(r=0;r<e.length;r++)i=t.hasOwnProperty("$"+e[r].value),e[r].selected!==i&&(e[r].selected=i),i&&n&&(e[r].defaultSelected=!0)}else{for(r=""+Rt(r),t=null,i=0;i<e.length;i++){if(e[i].value===r){e[i].selected=!0,n&&(e[i].defaultSelected=!0);return}t!==null||e[i].disabled||(t=e[i])}t!==null&&(t.selected=!0)}}function $i(e,t){if(t.dangerouslySetInnerHTML!=null)throw Error(_(91));return q({},t,{value:void 0,defaultValue:void 0,children:""+e._wrapperState.initialValue})}function El(e,t){var r=t.value;if(r==null){if(r=t.children,t=t.defaultValue,r!=null){if(t!=null)throw Error(_(92));if(Qr(r)){if(1<r.length)throw Error(_(93));r=r[0]}t=r}t==null&&(t=""),r=t}e._wrapperState={initialValue:Rt(r)}}function sc(e,t){var r=Rt(t.value),n=Rt(t.defaultValue);r!=null&&(r=""+r,r!==e.value&&(e.value=r),t.defaultValue==null&&e.defaultValue!==r&&(e.defaultValue=r)),n!=null&&(e.defaultValue=""+n)}function Fl(e){var t=e.textContent;t===e._wrapperState.initialValue&&t!==""&&t!==null&&(e.value=t)}function lc(e){switch(e){case"svg":return"http://www.w3.org/2000/svg";case"math":return"http://www.w3.org/1998/Math/MathML";default:return"http://www.w3.org/1999/xhtml"}}function Ai(e,t){return e==null||e==="http://www.w3.org/1999/xhtml"?lc(t):e==="http://www.w3.org/2000/svg"&&t==="foreignObject"?"http://www.w3.org/1999/xhtml":e}var Rn,oc=function(e){return typeof MSApp<"u"&&MSApp.execUnsafeLocalFunction?function(t,r,n,i){MSApp.execUnsafeLocalFunction(function(){return e(t,r,n,i)})}:e}(function(e,t){if(e.namespaceURI!=="http://www.w3.org/2000/svg"||"innerHTML"in e)e.innerHTML=t;else{for(Rn=Rn||document.createElement("div"),Rn.innerHTML="<svg>"+t.valueOf().toString()+"</svg>",t=Rn.firstChild;e.firstChild;)e.removeChild(e.firstChild);for(;t.firstChild;)e.appendChild(t.firstChild)}});function sn(e,t){if(t){var r=e.firstChild;if(r&&r===e.lastChild&&r.nodeType===3){r.nodeValue=t;return}}e.textContent=t}var Gr={animationIterationCount:!0,aspectRatio:!0,borderImageOutset:!0,borderImageSlice:!0,borderImageWidth:!0,boxFlex:!0,boxFlexGroup:!0,boxOrdinalGroup:!0,columnCount:!0,columns:!0,flex:!0,flexGrow:!0,flexPositive:!0,flexShrink:!0,flexNegative:!0,flexOrder:!0,gridArea:!0,gridRow:!0,gridRowEnd:!0,gridRowSpan:!0,gridRowStart:!0,gridColumn:!0,gridColumnEnd:!0,gridColumnSpan:!0,gridColumnStart:!0,fontWeight:!0,lineClamp:!0,lineHeight:!0,opacity:!0,order:!0,orphans:!0,tabSize:!0,widows:!0,zIndex:!0,zoom:!0,fillOpacity:!0,floodOpacity:!0,stopOpacity:!0,strokeDasharray:!0,strokeDashoffset:!0,strokeMiterlimit:!0,strokeOpacity:!0,strokeWidth:!0},Hu=["Webkit","ms","Moz","O"];Object.keys(Gr).forEach(function(e){Hu.forEach(function(t){t=t+e.charAt(0).toUpperCase()+e.substring(1),Gr[t]=Gr[e]})});function cc(e,t,r){return t==null||typeof t=="boolean"||t===""?"":r||typeof t!="number"||t===0||Gr.hasOwnProperty(e)&&Gr[e]?(""+t).trim():t+"px"}function dc(e,t){e=e.style;for(var r in t)if(t.hasOwnProperty(r)){var n=r.indexOf("--")===0,i=cc(r,t[r],n);r==="float"&&(r="cssFloat"),n?e.setProperty(r,i):e[r]=i}}var Qu=q({menuitem:!0},{area:!0,base:!0,br:!0,col:!0,embed:!0,hr:!0,img:!0,input:!0,keygen:!0,link:!0,meta:!0,param:!0,source:!0,track:!0,wbr:!0});function Li(e,t){if(t){if(Qu[e]&&(t.children!=null||t.dangerouslySetInnerHTML!=null))throw Error(_(137,e));if(t.dangerouslySetInnerHTML!=null){if(t.children!=null)throw Error(_(60));if(typeof t.dangerouslySetInnerHTML!="object"||!("__html"in t.dangerouslySetInnerHTML))throw Error(_(61))}if(t.style!=null&&typeof t.style!="object")throw Error(_(62))}}function Ii(e,t){if(e.indexOf("-")===-1)return typeof t.is=="string";switch(e){case"annotation-xml":case"color-profile":case"font-face":case"font-face-src":case"font-face-uri":case"font-face-format":case"font-face-name":case"missing-glyph":return!1;default:return!0}}var Di=null;function Ts(e){return e=e.target||e.srcElement||window,e.correspondingUseElement&&(e=e.correspondingUseElement),e.nodeType===3?e.parentNode:e}var Oi=null,hr=null,mr=null;function _l(e){if(e=Cn(e)){if(typeof Oi!="function")throw Error(_(280));var t=e.stateNode;t&&(t=La(t),Oi(e.stateNode,e.type,t))}}function uc(e){hr?mr?mr.push(e):mr=[e]:hr=e}function pc(){if(hr){var e=hr,t=mr;if(mr=hr=null,_l(e),t)for(e=0;e<t.length;e++)_l(t[e])}}function fc(e,t){return e(t)}function hc(){}var ti=!1;function mc(e,t,r){if(ti)return e(t,r);ti=!0;try{return fc(e,t,r)}finally{ti=!1,(hr!==null||mr!==null)&&(hc(),pc())}}function ln(e,t){var r=e.stateNode;if(r===null)return null;var n=La(r);if(n===null)return null;r=n[t];e:switch(t){case"onClick":case"onClickCapture":case"onDoubleClick":case"onDoubleClickCapture":case"onMouseDown":case"onMouseDownCapture":case"onMouseMove":case"onMouseMoveCapture":case"onMouseUp":case"onMouseUpCapture":case"onMouseEnter":(n=!n.disabled)||(e=e.type,n=!(e==="button"||e==="input"||e==="select"||e==="textarea")),e=!n;break e;default:e=!1}if(e)return null;if(r&&typeof r!="function")throw Error(_(231,t,typeof r));return r}var Mi=!1;if(dt)try{var Ir={};Object.defineProperty(Ir,"passive",{get:function(){Mi=!0}}),window.addEventListener("test",Ir,Ir),window.removeEventListener("test",Ir,Ir)}catch{Mi=!1}function Ku(e,t,r,n,i,s,l,o,c){var u=Array.prototype.slice.call(arguments,3);try{t.apply(r,u)}catch(v){this.onError(v)}}var Xr=!1,sa=null,la=!1,Bi=null,Yu={onError:function(e){Xr=!0,sa=e}};function Gu(e,t,r,n,i,s,l,o,c){Xr=!1,sa=null,Ku.apply(Yu,arguments)}function Xu(e,t,r,n,i,s,l,o,c){if(Gu.apply(this,arguments),Xr){if(Xr){var u=sa;Xr=!1,sa=null}else throw Error(_(198));la||(la=!0,Bi=u)}}function Zt(e){var t=e,r=e;if(e.alternate)for(;t.return;)t=t.return;else{e=t;do t=e,t.flags&4098&&(r=t.return),e=t.return;while(e)}return t.tag===3?r:null}function gc(e){if(e.tag===13){var t=e.memoizedState;if(t===null&&(e=e.alternate,e!==null&&(t=e.memoizedState)),t!==null)return t.dehydrated}return null}function Pl(e){if(Zt(e)!==e)throw Error(_(188))}function Ju(e){var t=e.alternate;if(!t){if(t=Zt(e),t===null)throw Error(_(188));return t!==e?null:e}for(var r=e,n=t;;){var i=r.return;if(i===null)break;var s=i.alternate;if(s===null){if(n=i.return,n!==null){r=n;continue}break}if(i.child===s.child){for(s=i.child;s;){if(s===r)return Pl(i),e;if(s===n)return Pl(i),t;s=s.sibling}throw Error(_(188))}if(r.return!==n.return)r=i,n=s;else{for(var l=!1,o=i.child;o;){if(o===r){l=!0,r=i,n=s;break}if(o===n){l=!0,n=i,r=s;break}o=o.sibling}if(!l){for(o=s.child;o;){if(o===r){l=!0,r=s,n=i;break}if(o===n){l=!0,n=s,r=i;break}o=o.sibling}if(!l)throw Error(_(189))}}if(r.alternate!==n)throw Error(_(190))}if(r.tag!==3)throw Error(_(188));return r.stateNode.current===r?e:t}function vc(e){return e=Ju(e),e!==null?xc(e):null}function xc(e){if(e.tag===5||e.tag===6)return e;for(e=e.child;e!==null;){var t=xc(e);if(t!==null)return t;e=e.sibling}return null}var yc=$e.unstable_scheduleCallback,Tl=$e.unstable_cancelCallback,Zu=$e.unstable_shouldYield,qu=$e.unstable_requestPaint,te=$e.unstable_now,ep=$e.unstable_getCurrentPriorityLevel,Rs=$e.unstable_ImmediatePriority,wc=$e.unstable_UserBlockingPriority,oa=$e.unstable_NormalPriority,tp=$e.unstable_LowPriority,jc=$e.unstable_IdlePriority,Ta=null,et=null;function rp(e){if(et&&typeof et.onCommitFiberRoot=="function")try{et.onCommitFiberRoot(Ta,e,void 0,(e.current.flags&128)===128)}catch{}}var Ke=Math.clz32?Math.clz32:ip,np=Math.log,ap=Math.LN2;function ip(e){return e>>>=0,e===0?32:31-(np(e)/ap|0)|0}var $n=64,An=4194304;function Kr(e){switch(e&-e){case 1:return 1;case 2:return 2;case 4:return 4;case 8:return 8;case 16:return 16;case 32:return 32;case 64:case 128:case 256:case 512:case 1024:case 2048:case 4096:case 8192:case 16384:case 32768:case 65536:case 131072:case 262144:case 524288:case 1048576:case 2097152:return e&4194240;case 4194304:case 8388608:case 16777216:case 33554432:case 67108864:return e&130023424;case 134217728:return 134217728;case 268435456:return 268435456;case 536870912:return 536870912;case 1073741824:return 1073741824;default:return e}}function ca(e,t){var r=e.pendingLanes;if(r===0)return 0;var n=0,i=e.suspendedLanes,s=e.pingedLanes,l=r&268435455;if(l!==0){var o=l&~i;o!==0?n=Kr(o):(s&=l,s!==0&&(n=Kr(s)))}else l=r&~i,l!==0?n=Kr(l):s!==0&&(n=Kr(s));if(n===0)return 0;if(t!==0&&t!==n&&!(t&i)&&(i=n&-n,s=t&-t,i>=s||i===16&&(s&4194240)!==0))return t;if(n&4&&(n|=r&16),t=e.entangledLanes,t!==0)for(e=e.entanglements,t&=n;0<t;)r=31-Ke(t),i=1<<r,n|=e[r],t&=~i;return n}function sp(e,t){switch(e){case 1:case 2:case 4:return t+250;case 8:case 16:case 32:case 64:case 128:case 256:case 512:case 1024:case 2048:case 4096:case 8192:case 16384:case 32768:case 65536:case 131072:case 262144:case 524288:case 1048576:case 2097152:return t+5e3;case 4194304:case 8388608:case 16777216:case 33554432:case 67108864:return-1;case 134217728:case 268435456:case 536870912:case 1073741824:return-1;default:return-1}}function lp(e,t){for(var r=e.suspendedLanes,n=e.pingedLanes,i=e.expirationTimes,s=e.pendingLanes;0<s;){var l=31-Ke(s),o=1<<l,c=i[l];c===-1?(!(o&r)||o&n)&&(i[l]=sp(o,t)):c<=t&&(e.expiredLanes|=o),s&=~o}}function Ui(e){return e=e.pendingLanes&-1073741825,e!==0?e:e&1073741824?1073741824:0}function bc(){var e=$n;return $n<<=1,!($n&4194240)&&($n=64),e}function ri(e){for(var t=[],r=0;31>r;r++)t.push(e);return t}function Sn(e,t,r){e.pendingLanes|=t,t!==536870912&&(e.suspendedLanes=0,e.pingedLanes=0),e=e.eventTimes,t=31-Ke(t),e[t]=r}function op(e,t){var r=e.pendingLanes&~t;e.pendingLanes=t,e.suspendedLanes=0,e.pingedLanes=0,e.expiredLanes&=t,e.mutableReadLanes&=t,e.entangledLanes&=t,t=e.entanglements;var n=e.eventTimes;for(e=e.expirationTimes;0<r;){var i=31-Ke(r),s=1<<i;t[i]=0,n[i]=-1,e[i]=-1,r&=~s}}function $s(e,t){var r=e.entangledLanes|=t;for(e=e.entanglements;r;){var n=31-Ke(r),i=1<<n;i&t|e[n]&t&&(e[n]|=t),r&=~i}}var U=0;function kc(e){return e&=-e,1<e?4<e?e&268435455?16:536870912:4:1}var Nc,As,Sc,zc,Cc,Wi=!1,Ln=[],Nt=null,St=null,zt=null,on=new Map,cn=new Map,yt=[],cp="mousedown mouseup touchcancel touchend touchstart auxclick dblclick pointercancel pointerdown pointerup dragend dragstart drop compositionend compositionstart keydown keypress keyup input textInput copy cut paste click change contextmenu reset submit".split(" ");function Rl(e,t){switch(e){case"focusin":case"focusout":Nt=null;break;case"dragenter":case"dragleave":St=null;break;case"mouseover":case"mouseout":zt=null;break;case"pointerover":case"pointerout":on.delete(t.pointerId);break;case"gotpointercapture":case"lostpointercapture":cn.delete(t.pointerId)}}function Dr(e,t,r,n,i,s){return e===null||e.nativeEvent!==s?(e={blockedOn:t,domEventName:r,eventSystemFlags:n,nativeEvent:s,targetContainers:[i]},t!==null&&(t=Cn(t),t!==null&&As(t)),e):(e.eventSystemFlags|=n,t=e.targetContainers,i!==null&&t.indexOf(i)===-1&&t.push(i),e)}function dp(e,t,r,n,i){switch(t){case"focusin":return Nt=Dr(Nt,e,t,r,n,i),!0;case"dragenter":return St=Dr(St,e,t,r,n,i),!0;case"mouseover":return zt=Dr(zt,e,t,r,n,i),!0;case"pointerover":var s=i.pointerId;return on.set(s,Dr(on.get(s)||null,e,t,r,n,i)),!0;case"gotpointercapture":return s=i.pointerId,cn.set(s,Dr(cn.get(s)||null,e,t,r,n,i)),!0}return!1}function Ec(e){var t=Bt(e.target);if(t!==null){var r=Zt(t);if(r!==null){if(t=r.tag,t===13){if(t=gc(r),t!==null){e.blockedOn=t,Cc(e.priority,function(){Sc(r)});return}}else if(t===3&&r.stateNode.current.memoizedState.isDehydrated){e.blockedOn=r.tag===3?r.stateNode.containerInfo:null;return}}}e.blockedOn=null}function Gn(e){if(e.blockedOn!==null)return!1;for(var t=e.targetContainers;0<t.length;){var r=Vi(e.domEventName,e.eventSystemFlags,t[0],e.nativeEvent);if(r===null){r=e.nativeEvent;var n=new r.constructor(r.type,r);Di=n,r.target.dispatchEvent(n),Di=null}else return t=Cn(r),t!==null&&As(t),e.blockedOn=r,!1;t.shift()}return!0}function $l(e,t,r){Gn(e)&&r.delete(t)}function up(){Wi=!1,Nt!==null&&Gn(Nt)&&(Nt=null),St!==null&&Gn(St)&&(St=null),zt!==null&&Gn(zt)&&(zt=null),on.forEach($l),cn.forEach($l)}function Or(e,t){e.blockedOn===t&&(e.blockedOn=null,Wi||(Wi=!0,$e.unstable_scheduleCallback($e.unstable_NormalPriority,up)))}function dn(e){function t(i){return Or(i,e)}if(0<Ln.length){Or(Ln[0],e);for(var r=1;r<Ln.length;r++){var n=Ln[r];n.blockedOn===e&&(n.blockedOn=null)}}for(Nt!==null&&Or(Nt,e),St!==null&&Or(St,e),zt!==null&&Or(zt,e),on.forEach(t),cn.forEach(t),r=0;r<yt.length;r++)n=yt[r],n.blockedOn===e&&(n.blockedOn=null);for(;0<yt.length&&(r=yt[0],r.blockedOn===null);)Ec(r),r.blockedOn===null&&yt.shift()}var gr=ht.ReactCurrentBatchConfig,da=!0;function pp(e,t,r,n){var i=U,s=gr.transition;gr.transition=null;try{U=1,Ls(e,t,r,n)}finally{U=i,gr.transition=s}}function fp(e,t,r,n){var i=U,s=gr.transition;gr.transition=null;try{U=4,Ls(e,t,r,n)}finally{U=i,gr.transition=s}}function Ls(e,t,r,n){if(da){var i=Vi(e,t,r,n);if(i===null)pi(e,t,n,ua,r),Rl(e,n);else if(dp(i,e,t,r,n))n.stopPropagation();else if(Rl(e,n),t&4&&-1<cp.indexOf(e)){for(;i!==null;){var s=Cn(i);if(s!==null&&Nc(s),s=Vi(e,t,r,n),s===null&&pi(e,t,n,ua,r),s===i)break;i=s}i!==null&&n.stopPropagation()}else pi(e,t,n,null,r)}}var ua=null;function Vi(e,t,r,n){if(ua=null,e=Ts(n),e=Bt(e),e!==null)if(t=Zt(e),t===null)e=null;else if(r=t.tag,r===13){if(e=gc(t),e!==null)return e;e=null}else if(r===3){if(t.stateNode.current.memoizedState.isDehydrated)return t.tag===3?t.stateNode.containerInfo:null;e=null}else t!==e&&(e=null);return ua=e,null}function Fc(e){switch(e){case"cancel":case"click":case"close":case"contextmenu":case"copy":case"cut":case"auxclick":case"dblclick":case"dragend":case"dragstart":case"drop":case"focusin":case"focusout":case"input":case"invalid":case"keydown":case"keypress":case"keyup":case"mousedown":case"mouseup":case"paste":case"pause":case"play":case"pointercancel":case"pointerdown":case"pointerup":case"ratechange":case"reset":case"resize":case"seeked":case"submit":case"touchcancel":case"touchend":case"touchstart":case"volumechange":case"change":case"selectionchange":case"textInput":case"compositionstart":case"compositionend":case"compositionupdate":case"beforeblur":case"afterblur":case"beforeinput":case"blur":case"fullscreenchange":case"focus":case"hashchange":case"popstate":case"select":case"selectstart":return 1;case"drag":case"dragenter":case"dragexit":case"dragleave":case"dragover":case"mousemove":case"mouseout":case"mouseover":case"pointermove":case"pointerout":case"pointerover":case"scroll":case"toggle":case"touchmove":case"wheel":case"mouseenter":case"mouseleave":case"pointerenter":case"pointerleave":return 4;case"message":switch(ep()){case Rs:return 1;case wc:return 4;case oa:case tp:return 16;case jc:return 536870912;default:return 16}default:return 16}}var jt=null,Is=null,Xn=null;function _c(){if(Xn)return Xn;var e,t=Is,r=t.length,n,i="value"in jt?jt.value:jt.textContent,s=i.length;for(e=0;e<r&&t[e]===i[e];e++);var l=r-e;for(n=1;n<=l&&t[r-n]===i[s-n];n++);return Xn=i.slice(e,1<n?1-n:void 0)}function Jn(e){var t=e.keyCode;return"charCode"in e?(e=e.charCode,e===0&&t===13&&(e=13)):e=t,e===10&&(e=13),32<=e||e===13?e:0}function In(){return!0}function Al(){return!1}function Le(e){function t(r,n,i,s,l){this._reactName=r,this._targetInst=i,this.type=n,this.nativeEvent=s,this.target=l,this.currentTarget=null;for(var o in e)e.hasOwnProperty(o)&&(r=e[o],this[o]=r?r(s):s[o]);return this.isDefaultPrevented=(s.defaultPrevented!=null?s.defaultPrevented:s.returnValue===!1)?In:Al,this.isPropagationStopped=Al,this}return q(t.prototype,{preventDefault:function(){this.defaultPrevented=!0;var r=this.nativeEvent;r&&(r.preventDefault?r.preventDefault():typeof r.returnValue!="unknown"&&(r.returnValue=!1),this.isDefaultPrevented=In)},stopPropagation:function(){var r=this.nativeEvent;r&&(r.stopPropagation?r.stopPropagation():typeof r.cancelBubble!="unknown"&&(r.cancelBubble=!0),this.isPropagationStopped=In)},persist:function(){},isPersistent:In}),t}var Fr={eventPhase:0,bubbles:0,cancelable:0,timeStamp:function(e){return e.timeStamp||Date.now()},defaultPrevented:0,isTrusted:0},Ds=Le(Fr),zn=q({},Fr,{view:0,detail:0}),hp=Le(zn),ni,ai,Mr,Ra=q({},zn,{screenX:0,screenY:0,clientX:0,clientY:0,pageX:0,pageY:0,ctrlKey:0,shiftKey:0,altKey:0,metaKey:0,getModifierState:Os,button:0,buttons:0,relatedTarget:function(e){return e.relatedTarget===void 0?e.fromElement===e.srcElement?e.toElement:e.fromElement:e.relatedTarget},movementX:function(e){return"movementX"in e?e.movementX:(e!==Mr&&(Mr&&e.type==="mousemove"?(ni=e.screenX-Mr.screenX,ai=e.screenY-Mr.screenY):ai=ni=0,Mr=e),ni)},movementY:function(e){return"movementY"in e?e.movementY:ai}}),Ll=Le(Ra),mp=q({},Ra,{dataTransfer:0}),gp=Le(mp),vp=q({},zn,{relatedTarget:0}),ii=Le(vp),xp=q({},Fr,{animationName:0,elapsedTime:0,pseudoElement:0}),yp=Le(xp),wp=q({},Fr,{clipboardData:function(e){return"clipboardData"in e?e.clipboardData:window.clipboardData}}),jp=Le(wp),bp=q({},Fr,{data:0}),Il=Le(bp),kp={Esc:"Escape",Spacebar:" ",Left:"ArrowLeft",Up:"ArrowUp",Right:"ArrowRight",Down:"ArrowDown",Del:"Delete",Win:"OS",Menu:"ContextMenu",Apps:"ContextMenu",Scroll:"ScrollLock",MozPrintableKey:"Unidentified"},Np={8:"Backspace",9:"Tab",12:"Clear",13:"Enter",16:"Shift",17:"Control",18:"Alt",19:"Pause",20:"CapsLock",27:"Escape",32:" ",33:"PageUp",34:"PageDown",35:"End",36:"Home",37:"ArrowLeft",38:"ArrowUp",39:"ArrowRight",40:"ArrowDown",45:"Insert",46:"Delete",112:"F1",113:"F2",114:"F3",115:"F4",116:"F5",117:"F6",118:"F7",119:"F8",120:"F9",121:"F10",122:"F11",123:"F12",144:"NumLock",145:"ScrollLock",224:"Meta"},Sp={Alt:"altKey",Control:"ctrlKey",Meta:"metaKey",Shift:"shiftKey"};function zp(e){var t=this.nativeEvent;return t.getModifierState?t.getModifierState(e):(e=Sp[e])?!!t[e]:!1}function Os(){return zp}var Cp=q({},zn,{key:function(e){if(e.key){var t=kp[e.key]||e.key;if(t!=="Unidentified")return t}return e.type==="keypress"?(e=Jn(e),e===13?"Enter":String.fromCharCode(e)):e.type==="keydown"||e.type==="keyup"?Np[e.keyCode]||"Unidentified":""},code:0,location:0,ctrlKey:0,shiftKey:0,altKey:0,metaKey:0,repeat:0,locale:0,getModifierState:Os,charCode:function(e){return e.type==="keypress"?Jn(e):0},keyCode:function(e){return e.type==="keydown"||e.type==="keyup"?e.keyCode:0},which:function(e){return e.type==="keypress"?Jn(e):e.type==="keydown"||e.type==="keyup"?e.keyCode:0}}),Ep=Le(Cp),Fp=q({},Ra,{pointerId:0,width:0,height:0,pressure:0,tangentialPressure:0,tiltX:0,tiltY:0,twist:0,pointerType:0,isPrimary:0}),Dl=Le(Fp),_p=q({},zn,{touches:0,targetTouches:0,changedTouches:0,altKey:0,metaKey:0,ctrlKey:0,shiftKey:0,getModifierState:Os}),Pp=Le(_p),Tp=q({},Fr,{propertyName:0,elapsedTime:0,pseudoElement:0}),Rp=Le(Tp),$p=q({},Ra,{deltaX:function(e){return"deltaX"in e?e.deltaX:"wheelDeltaX"in e?-e.wheelDeltaX:0},deltaY:function(e){return"deltaY"in e?e.deltaY:"wheelDeltaY"in e?-e.wheelDeltaY:"wheelDelta"in e?-e.wheelDelta:0},deltaZ:0,deltaMode:0}),Ap=Le($p),Lp=[9,13,27,32],Ms=dt&&"CompositionEvent"in window,Jr=null;dt&&"documentMode"in document&&(Jr=document.documentMode);var Ip=dt&&"TextEvent"in window&&!Jr,Pc=dt&&(!Ms||Jr&&8<Jr&&11>=Jr),Ol=" ",Ml=!1;function Tc(e,t){switch(e){case"keyup":return Lp.indexOf(t.keyCode)!==-1;case"keydown":return t.keyCode!==229;case"keypress":case"mousedown":case"focusout":return!0;default:return!1}}function Rc(e){return e=e.detail,typeof e=="object"&&"data"in e?e.data:null}var nr=!1;function Dp(e,t){switch(e){case"compositionend":return Rc(t);case"keypress":return t.which!==32?null:(Ml=!0,Ol);case"textInput":return e=t.data,e===Ol&&Ml?null:e;default:return null}}function Op(e,t){if(nr)return e==="compositionend"||!Ms&&Tc(e,t)?(e=_c(),Xn=Is=jt=null,nr=!1,e):null;switch(e){case"paste":return null;case"keypress":if(!(t.ctrlKey||t.altKey||t.metaKey)||t.ctrlKey&&t.altKey){if(t.char&&1<t.char.length)return t.char;if(t.which)return String.fromCharCode(t.which)}return null;case"compositionend":return Pc&&t.locale!=="ko"?null:t.data;default:return null}}var Mp={color:!0,date:!0,datetime:!0,"datetime-local":!0,email:!0,month:!0,number:!0,password:!0,range:!0,search:!0,tel:!0,text:!0,time:!0,url:!0,week:!0};function Bl(e){var t=e&&e.nodeName&&e.nodeName.toLowerCase();return t==="input"?!!Mp[e.type]:t==="textarea"}function $c(e,t,r,n){uc(n),t=pa(t,"onChange"),0<t.length&&(r=new Ds("onChange","change",null,r,n),e.push({event:r,listeners:t}))}var Zr=null,un=null;function Bp(e){Hc(e,0)}function $a(e){var t=sr(e);if(ac(t))return e}function Up(e,t){if(e==="change")return t}var Ac=!1;if(dt){var si;if(dt){var li="oninput"in document;if(!li){var Ul=document.createElement("div");Ul.setAttribute("oninput","return;"),li=typeof Ul.oninput=="function"}si=li}else si=!1;Ac=si&&(!document.documentMode||9<document.documentMode)}function Wl(){Zr&&(Zr.detachEvent("onpropertychange",Lc),un=Zr=null)}function Lc(e){if(e.propertyName==="value"&&$a(un)){var t=[];$c(t,un,e,Ts(e)),mc(Bp,t)}}function Wp(e,t,r){e==="focusin"?(Wl(),Zr=t,un=r,Zr.attachEvent("onpropertychange",Lc)):e==="focusout"&&Wl()}function Vp(e){if(e==="selectionchange"||e==="keyup"||e==="keydown")return $a(un)}function Hp(e,t){if(e==="click")return $a(t)}function Qp(e,t){if(e==="input"||e==="change")return $a(t)}function Kp(e,t){return e===t&&(e!==0||1/e===1/t)||e!==e&&t!==t}var Ge=typeof Object.is=="function"?Object.is:Kp;function pn(e,t){if(Ge(e,t))return!0;if(typeof e!="object"||e===null||typeof t!="object"||t===null)return!1;var r=Object.keys(e),n=Object.keys(t);if(r.length!==n.length)return!1;for(n=0;n<r.length;n++){var i=r[n];if(!zi.call(t,i)||!Ge(e[i],t[i]))return!1}return!0}function Vl(e){for(;e&&e.firstChild;)e=e.firstChild;return e}function Hl(e,t){var r=Vl(e);e=0;for(var n;r;){if(r.nodeType===3){if(n=e+r.textContent.length,e<=t&&n>=t)return{node:r,offset:t-e};e=n}e:{for(;r;){if(r.nextSibling){r=r.nextSibling;break e}r=r.parentNode}r=void 0}r=Vl(r)}}function Ic(e,t){return e&&t?e===t?!0:e&&e.nodeType===3?!1:t&&t.nodeType===3?Ic(e,t.parentNode):"contains"in e?e.contains(t):e.compareDocumentPosition?!!(e.compareDocumentPosition(t)&16):!1:!1}function Dc(){for(var e=window,t=ia();t instanceof e.HTMLIFrameElement;){try{var r=typeof t.contentWindow.location.href=="string"}catch{r=!1}if(r)e=t.contentWindow;else break;t=ia(e.document)}return t}function Bs(e){var t=e&&e.nodeName&&e.nodeName.toLowerCase();return t&&(t==="input"&&(e.type==="text"||e.type==="search"||e.type==="tel"||e.type==="url"||e.type==="password")||t==="textarea"||e.contentEditable==="true")}function Yp(e){var t=Dc(),r=e.focusedElem,n=e.selectionRange;if(t!==r&&r&&r.ownerDocument&&Ic(r.ownerDocument.documentElement,r)){if(n!==null&&Bs(r)){if(t=n.start,e=n.end,e===void 0&&(e=t),"selectionStart"in r)r.selectionStart=t,r.selectionEnd=Math.min(e,r.value.length);else if(e=(t=r.ownerDocument||document)&&t.defaultView||window,e.getSelection){e=e.getSelection();var i=r.textContent.length,s=Math.min(n.start,i);n=n.end===void 0?s:Math.min(n.end,i),!e.extend&&s>n&&(i=n,n=s,s=i),i=Hl(r,s);var l=Hl(r,n);i&&l&&(e.rangeCount!==1||e.anchorNode!==i.node||e.anchorOffset!==i.offset||e.focusNode!==l.node||e.focusOffset!==l.offset)&&(t=t.createRange(),t.setStart(i.node,i.offset),e.removeAllRanges(),s>n?(e.addRange(t),e.extend(l.node,l.offset)):(t.setEnd(l.node,l.offset),e.addRange(t)))}}for(t=[],e=r;e=e.parentNode;)e.nodeType===1&&t.push({element:e,left:e.scrollLeft,top:e.scrollTop});for(typeof r.focus=="function"&&r.focus(),r=0;r<t.length;r++)e=t[r],e.element.scrollLeft=e.left,e.element.scrollTop=e.top}}var Gp=dt&&"documentMode"in document&&11>=document.documentMode,ar=null,Hi=null,qr=null,Qi=!1;function Ql(e,t,r){var n=r.window===r?r.document:r.nodeType===9?r:r.ownerDocument;Qi||ar==null||ar!==ia(n)||(n=ar,"selectionStart"in n&&Bs(n)?n={start:n.selectionStart,end:n.selectionEnd}:(n=(n.ownerDocument&&n.ownerDocument.defaultView||window).getSelection(),n={anchorNode:n.anchorNode,anchorOffset:n.anchorOffset,focusNode:n.focusNode,focusOffset:n.focusOffset}),qr&&pn(qr,n)||(qr=n,n=pa(Hi,"onSelect"),0<n.length&&(t=new Ds("onSelect","select",null,t,r),e.push({event:t,listeners:n}),t.target=ar)))}function Dn(e,t){var r={};return r[e.toLowerCase()]=t.toLowerCase(),r["Webkit"+e]="webkit"+t,r["Moz"+e]="moz"+t,r}var ir={animationend:Dn("Animation","AnimationEnd"),animationiteration:Dn("Animation","AnimationIteration"),animationstart:Dn("Animation","AnimationStart"),transitionend:Dn("Transition","TransitionEnd")},oi={},Oc={};dt&&(Oc=document.createElement("div").style,"AnimationEvent"in window||(delete ir.animationend.animation,delete ir.animationiteration.animation,delete ir.animationstart.animation),"TransitionEvent"in window||delete ir.transitionend.transition);function Aa(e){if(oi[e])return oi[e];if(!ir[e])return e;var t=ir[e],r;for(r in t)if(t.hasOwnProperty(r)&&r in Oc)return oi[e]=t[r];return e}var Mc=Aa("animationend"),Bc=Aa("animationiteration"),Uc=Aa("animationstart"),Wc=Aa("transitionend"),Vc=new Map,Kl="abort auxClick cancel canPlay canPlayThrough click close contextMenu copy cut drag dragEnd dragEnter dragExit dragLeave dragOver dragStart drop durationChange emptied encrypted ended error gotPointerCapture input invalid keyDown keyPress keyUp load loadedData loadedMetadata loadStart lostPointerCapture mouseDown mouseMove mouseOut mouseOver mouseUp paste pause play playing pointerCancel pointerDown pointerMove pointerOut pointerOver pointerUp progress rateChange reset resize seeked seeking stalled submit suspend timeUpdate touchCancel touchEnd touchStart volumeChange scroll toggle touchMove waiting wheel".split(" ");function At(e,t){Vc.set(e,t),Jt(t,[e])}for(var ci=0;ci<Kl.length;ci++){var di=Kl[ci],Xp=di.toLowerCase(),Jp=di[0].toUpperCase()+di.slice(1);At(Xp,"on"+Jp)}At(Mc,"onAnimationEnd");At(Bc,"onAnimationIteration");At(Uc,"onAnimationStart");At("dblclick","onDoubleClick");At("focusin","onFocus");At("focusout","onBlur");At(Wc,"onTransitionEnd");wr("onMouseEnter",["mouseout","mouseover"]);wr("onMouseLeave",["mouseout","mouseover"]);wr("onPointerEnter",["pointerout","pointerover"]);wr("onPointerLeave",["pointerout","pointerover"]);Jt("onChange","change click focusin focusout input keydown keyup selectionchange".split(" "));Jt("onSelect","focusout contextmenu dragend focusin keydown keyup mousedown mouseup selectionchange".split(" "));Jt("onBeforeInput",["compositionend","keypress","textInput","paste"]);Jt("onCompositionEnd","compositionend focusout keydown keypress keyup mousedown".split(" "));Jt("onCompositionStart","compositionstart focusout keydown keypress keyup mousedown".split(" "));Jt("onCompositionUpdate","compositionupdate focusout keydown keypress keyup mousedown".split(" "));var Yr="abort canplay canplaythrough durationchange emptied encrypted ended error loadeddata loadedmetadata loadstart pause play playing progress ratechange resize seeked seeking stalled suspend timeupdate volumechange waiting".split(" "),Zp=new Set("cancel close invalid load scroll toggle".split(" ").concat(Yr));function Yl(e,t,r){var n=e.type||"unknown-event";e.currentTarget=r,Xu(n,t,void 0,e),e.currentTarget=null}function Hc(e,t){t=(t&4)!==0;for(var r=0;r<e.length;r++){var n=e[r],i=n.event;n=n.listeners;e:{var s=void 0;if(t)for(var l=n.length-1;0<=l;l--){var o=n[l],c=o.instance,u=o.currentTarget;if(o=o.listener,c!==s&&i.isPropagationStopped())break e;Yl(i,o,u),s=c}else for(l=0;l<n.length;l++){if(o=n[l],c=o.instance,u=o.currentTarget,o=o.listener,c!==s&&i.isPropagationStopped())break e;Yl(i,o,u),s=c}}}if(la)throw e=Bi,la=!1,Bi=null,e}function Q(e,t){var r=t[Ji];r===void 0&&(r=t[Ji]=new Set);var n=e+"__bubble";r.has(n)||(Qc(t,e,2,!1),r.add(n))}function ui(e,t,r){var n=0;t&&(n|=4),Qc(r,e,n,t)}var On="_reactListening"+Math.random().toString(36).slice(2);function fn(e){if(!e[On]){e[On]=!0,qo.forEach(function(r){r!=="selectionchange"&&(Zp.has(r)||ui(r,!1,e),ui(r,!0,e))});var t=e.nodeType===9?e:e.ownerDocument;t===null||t[On]||(t[On]=!0,ui("selectionchange",!1,t))}}function Qc(e,t,r,n){switch(Fc(t)){case 1:var i=pp;break;case 4:i=fp;break;default:i=Ls}r=i.bind(null,t,r,e),i=void 0,!Mi||t!=="touchstart"&&t!=="touchmove"&&t!=="wheel"||(i=!0),n?i!==void 0?e.addEventListener(t,r,{capture:!0,passive:i}):e.addEventListener(t,r,!0):i!==void 0?e.addEventListener(t,r,{passive:i}):e.addEventListener(t,r,!1)}function pi(e,t,r,n,i){var s=n;if(!(t&1)&&!(t&2)&&n!==null)e:for(;;){if(n===null)return;var l=n.tag;if(l===3||l===4){var o=n.stateNode.containerInfo;if(o===i||o.nodeType===8&&o.parentNode===i)break;if(l===4)for(l=n.return;l!==null;){var c=l.tag;if((c===3||c===4)&&(c=l.stateNode.containerInfo,c===i||c.nodeType===8&&c.parentNode===i))return;l=l.return}for(;o!==null;){if(l=Bt(o),l===null)return;if(c=l.tag,c===5||c===6){n=s=l;continue e}o=o.parentNode}}n=n.return}mc(function(){var u=s,v=Ts(r),f=[];e:{var y=Vc.get(e);if(y!==void 0){var x=Ds,b=e;switch(e){case"keypress":if(Jn(r)===0)break e;case"keydown":case"keyup":x=Ep;break;case"focusin":b="focus",x=ii;break;case"focusout":b="blur",x=ii;break;case"beforeblur":case"afterblur":x=ii;break;case"click":if(r.button===2)break e;case"auxclick":case"dblclick":case"mousedown":case"mousemove":case"mouseup":case"mouseout":case"mouseover":case"contextmenu":x=Ll;break;case"drag":case"dragend":case"dragenter":case"dragexit":case"dragleave":case"dragover":case"dragstart":case"drop":x=gp;break;case"touchcancel":case"touchend":case"touchmove":case"touchstart":x=Pp;break;case Mc:case Bc:case Uc:x=yp;break;case Wc:x=Rp;break;case"scroll":x=hp;break;case"wheel":x=Ap;break;case"copy":case"cut":case"paste":x=jp;break;case"gotpointercapture":case"lostpointercapture":case"pointercancel":case"pointerdown":case"pointermove":case"pointerout":case"pointerover":case"pointerup":x=Dl}var m=(t&4)!==0,S=!m&&e==="scroll",h=m?y!==null?y+"Capture":null:y;m=[];for(var d=u,p;d!==null;){p=d;var w=p.stateNode;if(p.tag===5&&w!==null&&(p=w,h!==null&&(w=ln(d,h),w!=null&&m.push(hn(d,w,p)))),S)break;d=d.return}0<m.length&&(y=new x(y,b,null,r,v),f.push({event:y,listeners:m}))}}if(!(t&7)){e:{if(y=e==="mouseover"||e==="pointerover",x=e==="mouseout"||e==="pointerout",y&&r!==Di&&(b=r.relatedTarget||r.fromElement)&&(Bt(b)||b[ut]))break e;if((x||y)&&(y=v.window===v?v:(y=v.ownerDocument)?y.defaultView||y.parentWindow:window,x?(b=r.relatedTarget||r.toElement,x=u,b=b?Bt(b):null,b!==null&&(S=Zt(b),b!==S||b.tag!==5&&b.tag!==6)&&(b=null)):(x=null,b=u),x!==b)){if(m=Ll,w="onMouseLeave",h="onMouseEnter",d="mouse",(e==="pointerout"||e==="pointerover")&&(m=Dl,w="onPointerLeave",h="onPointerEnter",d="pointer"),S=x==null?y:sr(x),p=b==null?y:sr(b),y=new m(w,d+"leave",x,r,v),y.target=S,y.relatedTarget=p,w=null,Bt(v)===u&&(m=new m(h,d+"enter",b,r,v),m.target=p,m.relatedTarget=S,w=m),S=w,x&&b)t:{for(m=x,h=b,d=0,p=m;p;p=er(p))d++;for(p=0,w=h;w;w=er(w))p++;for(;0<d-p;)m=er(m),d--;for(;0<p-d;)h=er(h),p--;for(;d--;){if(m===h||h!==null&&m===h.alternate)break t;m=er(m),h=er(h)}m=null}else m=null;x!==null&&Gl(f,y,x,m,!1),b!==null&&S!==null&&Gl(f,S,b,m,!0)}}e:{if(y=u?sr(u):window,x=y.nodeName&&y.nodeName.toLowerCase(),x==="select"||x==="input"&&y.type==="file")var k=Up;else if(Bl(y))if(Ac)k=Qp;else{k=Vp;var z=Wp}else(x=y.nodeName)&&x.toLowerCase()==="input"&&(y.type==="checkbox"||y.type==="radio")&&(k=Hp);if(k&&(k=k(e,u))){$c(f,k,r,v);break e}z&&z(e,y,u),e==="focusout"&&(z=y._wrapperState)&&z.controlled&&y.type==="number"&&Ri(y,"number",y.value)}switch(z=u?sr(u):window,e){case"focusin":(Bl(z)||z.contentEditable==="true")&&(ar=z,Hi=u,qr=null);break;case"focusout":qr=Hi=ar=null;break;case"mousedown":Qi=!0;break;case"contextmenu":case"mouseup":case"dragend":Qi=!1,Ql(f,r,v);break;case"selectionchange":if(Gp)break;case"keydown":case"keyup":Ql(f,r,v)}var F;if(Ms)e:{switch(e){case"compositionstart":var P="onCompositionStart";break e;case"compositionend":P="onCompositionEnd";break e;case"compositionupdate":P="onCompositionUpdate";break e}P=void 0}else nr?Tc(e,r)&&(P="onCompositionEnd"):e==="keydown"&&r.keyCode===229&&(P="onCompositionStart");P&&(Pc&&r.locale!=="ko"&&(nr||P!=="onCompositionStart"?P==="onCompositionEnd"&&nr&&(F=_c()):(jt=v,Is="value"in jt?jt.value:jt.textContent,nr=!0)),z=pa(u,P),0<z.length&&(P=new Il(P,e,null,r,v),f.push({event:P,listeners:z}),F?P.data=F:(F=Rc(r),F!==null&&(P.data=F)))),(F=Ip?Dp(e,r):Op(e,r))&&(u=pa(u,"onBeforeInput"),0<u.length&&(v=new Il("onBeforeInput","beforeinput",null,r,v),f.push({event:v,listeners:u}),v.data=F))}Hc(f,t)})}function hn(e,t,r){return{instance:e,listener:t,currentTarget:r}}function pa(e,t){for(var r=t+"Capture",n=[];e!==null;){var i=e,s=i.stateNode;i.tag===5&&s!==null&&(i=s,s=ln(e,r),s!=null&&n.unshift(hn(e,s,i)),s=ln(e,t),s!=null&&n.push(hn(e,s,i))),e=e.return}return n}function er(e){if(e===null)return null;do e=e.return;while(e&&e.tag!==5);return e||null}function Gl(e,t,r,n,i){for(var s=t._reactName,l=[];r!==null&&r!==n;){var o=r,c=o.alternate,u=o.stateNode;if(c!==null&&c===n)break;o.tag===5&&u!==null&&(o=u,i?(c=ln(r,s),c!=null&&l.unshift(hn(r,c,o))):i||(c=ln(r,s),c!=null&&l.push(hn(r,c,o)))),r=r.return}l.length!==0&&e.push({event:t,listeners:l})}var qp=/\r\n?/g,ef=/\u0000|\uFFFD/g;function Xl(e){return(typeof e=="string"?e:""+e).replace(qp,`
`).replace(ef,"")}function Mn(e,t,r){if(t=Xl(t),Xl(e)!==t&&r)throw Error(_(425))}function fa(){}var Ki=null,Yi=null;function Gi(e,t){return e==="textarea"||e==="noscript"||typeof t.children=="string"||typeof t.children=="number"||typeof t.dangerouslySetInnerHTML=="object"&&t.dangerouslySetInnerHTML!==null&&t.dangerouslySetInnerHTML.__html!=null}var Xi=typeof setTimeout=="function"?setTimeout:void 0,tf=typeof clearTimeout=="function"?clearTimeout:void 0,Jl=typeof Promise=="function"?Promise:void 0,rf=typeof queueMicrotask=="function"?queueMicrotask:typeof Jl<"u"?function(e){return Jl.resolve(null).then(e).catch(nf)}:Xi;function nf(e){setTimeout(function(){throw e})}function fi(e,t){var r=t,n=0;do{var i=r.nextSibling;if(e.removeChild(r),i&&i.nodeType===8)if(r=i.data,r==="/$"){if(n===0){e.removeChild(i),dn(t);return}n--}else r!=="$"&&r!=="$?"&&r!=="$!"||n++;r=i}while(r);dn(t)}function Ct(e){for(;e!=null;e=e.nextSibling){var t=e.nodeType;if(t===1||t===3)break;if(t===8){if(t=e.data,t==="$"||t==="$!"||t==="$?")break;if(t==="/$")return null}}return e}function Zl(e){e=e.previousSibling;for(var t=0;e;){if(e.nodeType===8){var r=e.data;if(r==="$"||r==="$!"||r==="$?"){if(t===0)return e;t--}else r==="/$"&&t++}e=e.previousSibling}return null}var _r=Math.random().toString(36).slice(2),qe="__reactFiber$"+_r,mn="__reactProps$"+_r,ut="__reactContainer$"+_r,Ji="__reactEvents$"+_r,af="__reactListeners$"+_r,sf="__reactHandles$"+_r;function Bt(e){var t=e[qe];if(t)return t;for(var r=e.parentNode;r;){if(t=r[ut]||r[qe]){if(r=t.alternate,t.child!==null||r!==null&&r.child!==null)for(e=Zl(e);e!==null;){if(r=e[qe])return r;e=Zl(e)}return t}e=r,r=e.parentNode}return null}function Cn(e){return e=e[qe]||e[ut],!e||e.tag!==5&&e.tag!==6&&e.tag!==13&&e.tag!==3?null:e}function sr(e){if(e.tag===5||e.tag===6)return e.stateNode;throw Error(_(33))}function La(e){return e[mn]||null}var Zi=[],lr=-1;function Lt(e){return{current:e}}function K(e){0>lr||(e.current=Zi[lr],Zi[lr]=null,lr--)}function H(e,t){lr++,Zi[lr]=e.current,e.current=t}var $t={},xe=Lt($t),Ce=Lt(!1),Qt=$t;function jr(e,t){var r=e.type.contextTypes;if(!r)return $t;var n=e.stateNode;if(n&&n.__reactInternalMemoizedUnmaskedChildContext===t)return n.__reactInternalMemoizedMaskedChildContext;var i={},s;for(s in r)i[s]=t[s];return n&&(e=e.stateNode,e.__reactInternalMemoizedUnmaskedChildContext=t,e.__reactInternalMemoizedMaskedChildContext=i),i}function Ee(e){return e=e.childContextTypes,e!=null}function ha(){K(Ce),K(xe)}function ql(e,t,r){if(xe.current!==$t)throw Error(_(168));H(xe,t),H(Ce,r)}function Kc(e,t,r){var n=e.stateNode;if(t=t.childContextTypes,typeof n.getChildContext!="function")return r;n=n.getChildContext();for(var i in n)if(!(i in t))throw Error(_(108,Wu(e)||"Unknown",i));return q({},r,n)}function ma(e){return e=(e=e.stateNode)&&e.__reactInternalMemoizedMergedChildContext||$t,Qt=xe.current,H(xe,e),H(Ce,Ce.current),!0}function eo(e,t,r){var n=e.stateNode;if(!n)throw Error(_(169));r?(e=Kc(e,t,Qt),n.__reactInternalMemoizedMergedChildContext=e,K(Ce),K(xe),H(xe,e)):K(Ce),H(Ce,r)}var st=null,Ia=!1,hi=!1;function Yc(e){st===null?st=[e]:st.push(e)}function lf(e){Ia=!0,Yc(e)}function It(){if(!hi&&st!==null){hi=!0;var e=0,t=U;try{var r=st;for(U=1;e<r.length;e++){var n=r[e];do n=n(!0);while(n!==null)}st=null,Ia=!1}catch(i){throw st!==null&&(st=st.slice(e+1)),yc(Rs,It),i}finally{U=t,hi=!1}}return null}var or=[],cr=0,ga=null,va=0,Ie=[],De=0,Kt=null,lt=1,ot="";function Ot(e,t){or[cr++]=va,or[cr++]=ga,ga=e,va=t}function Gc(e,t,r){Ie[De++]=lt,Ie[De++]=ot,Ie[De++]=Kt,Kt=e;var n=lt;e=ot;var i=32-Ke(n)-1;n&=~(1<<i),r+=1;var s=32-Ke(t)+i;if(30<s){var l=i-i%5;s=(n&(1<<l)-1).toString(32),n>>=l,i-=l,lt=1<<32-Ke(t)+i|r<<i|n,ot=s+e}else lt=1<<s|r<<i|n,ot=e}function Us(e){e.return!==null&&(Ot(e,1),Gc(e,1,0))}function Ws(e){for(;e===ga;)ga=or[--cr],or[cr]=null,va=or[--cr],or[cr]=null;for(;e===Kt;)Kt=Ie[--De],Ie[De]=null,ot=Ie[--De],Ie[De]=null,lt=Ie[--De],Ie[De]=null}var Re=null,Te=null,G=!1,Qe=null;function Xc(e,t){var r=Oe(5,null,null,0);r.elementType="DELETED",r.stateNode=t,r.return=e,t=e.deletions,t===null?(e.deletions=[r],e.flags|=16):t.push(r)}function to(e,t){switch(e.tag){case 5:var r=e.type;return t=t.nodeType!==1||r.toLowerCase()!==t.nodeName.toLowerCase()?null:t,t!==null?(e.stateNode=t,Re=e,Te=Ct(t.firstChild),!0):!1;case 6:return t=e.pendingProps===""||t.nodeType!==3?null:t,t!==null?(e.stateNode=t,Re=e,Te=null,!0):!1;case 13:return t=t.nodeType!==8?null:t,t!==null?(r=Kt!==null?{id:lt,overflow:ot}:null,e.memoizedState={dehydrated:t,treeContext:r,retryLane:1073741824},r=Oe(18,null,null,0),r.stateNode=t,r.return=e,e.child=r,Re=e,Te=null,!0):!1;default:return!1}}function qi(e){return(e.mode&1)!==0&&(e.flags&128)===0}function es(e){if(G){var t=Te;if(t){var r=t;if(!to(e,t)){if(qi(e))throw Error(_(418));t=Ct(r.nextSibling);var n=Re;t&&to(e,t)?Xc(n,r):(e.flags=e.flags&-4097|2,G=!1,Re=e)}}else{if(qi(e))throw Error(_(418));e.flags=e.flags&-4097|2,G=!1,Re=e}}}function ro(e){for(e=e.return;e!==null&&e.tag!==5&&e.tag!==3&&e.tag!==13;)e=e.return;Re=e}function Bn(e){if(e!==Re)return!1;if(!G)return ro(e),G=!0,!1;var t;if((t=e.tag!==3)&&!(t=e.tag!==5)&&(t=e.type,t=t!=="head"&&t!=="body"&&!Gi(e.type,e.memoizedProps)),t&&(t=Te)){if(qi(e))throw Jc(),Error(_(418));for(;t;)Xc(e,t),t=Ct(t.nextSibling)}if(ro(e),e.tag===13){if(e=e.memoizedState,e=e!==null?e.dehydrated:null,!e)throw Error(_(317));e:{for(e=e.nextSibling,t=0;e;){if(e.nodeType===8){var r=e.data;if(r==="/$"){if(t===0){Te=Ct(e.nextSibling);break e}t--}else r!=="$"&&r!=="$!"&&r!=="$?"||t++}e=e.nextSibling}Te=null}}else Te=Re?Ct(e.stateNode.nextSibling):null;return!0}function Jc(){for(var e=Te;e;)e=Ct(e.nextSibling)}function br(){Te=Re=null,G=!1}function Vs(e){Qe===null?Qe=[e]:Qe.push(e)}var of=ht.ReactCurrentBatchConfig;function Br(e,t,r){if(e=r.ref,e!==null&&typeof e!="function"&&typeof e!="object"){if(r._owner){if(r=r._owner,r){if(r.tag!==1)throw Error(_(309));var n=r.stateNode}if(!n)throw Error(_(147,e));var i=n,s=""+e;return t!==null&&t.ref!==null&&typeof t.ref=="function"&&t.ref._stringRef===s?t.ref:(t=function(l){var o=i.refs;l===null?delete o[s]:o[s]=l},t._stringRef=s,t)}if(typeof e!="string")throw Error(_(284));if(!r._owner)throw Error(_(290,e))}return e}function Un(e,t){throw e=Object.prototype.toString.call(t),Error(_(31,e==="[object Object]"?"object with keys {"+Object.keys(t).join(", ")+"}":e))}function no(e){var t=e._init;return t(e._payload)}function Zc(e){function t(h,d){if(e){var p=h.deletions;p===null?(h.deletions=[d],h.flags|=16):p.push(d)}}function r(h,d){if(!e)return null;for(;d!==null;)t(h,d),d=d.sibling;return null}function n(h,d){for(h=new Map;d!==null;)d.key!==null?h.set(d.key,d):h.set(d.index,d),d=d.sibling;return h}function i(h,d){return h=Pt(h,d),h.index=0,h.sibling=null,h}function s(h,d,p){return h.index=p,e?(p=h.alternate,p!==null?(p=p.index,p<d?(h.flags|=2,d):p):(h.flags|=2,d)):(h.flags|=1048576,d)}function l(h){return e&&h.alternate===null&&(h.flags|=2),h}function o(h,d,p,w){return d===null||d.tag!==6?(d=ji(p,h.mode,w),d.return=h,d):(d=i(d,p),d.return=h,d)}function c(h,d,p,w){var k=p.type;return k===rr?v(h,d,p.props.children,w,p.key):d!==null&&(d.elementType===k||typeof k=="object"&&k!==null&&k.$$typeof===vt&&no(k)===d.type)?(w=i(d,p.props),w.ref=Br(h,d,p),w.return=h,w):(w=aa(p.type,p.key,p.props,null,h.mode,w),w.ref=Br(h,d,p),w.return=h,w)}function u(h,d,p,w){return d===null||d.tag!==4||d.stateNode.containerInfo!==p.containerInfo||d.stateNode.implementation!==p.implementation?(d=bi(p,h.mode,w),d.return=h,d):(d=i(d,p.children||[]),d.return=h,d)}function v(h,d,p,w,k){return d===null||d.tag!==7?(d=Ht(p,h.mode,w,k),d.return=h,d):(d=i(d,p),d.return=h,d)}function f(h,d,p){if(typeof d=="string"&&d!==""||typeof d=="number")return d=ji(""+d,h.mode,p),d.return=h,d;if(typeof d=="object"&&d!==null){switch(d.$$typeof){case Pn:return p=aa(d.type,d.key,d.props,null,h.mode,p),p.ref=Br(h,null,d),p.return=h,p;case tr:return d=bi(d,h.mode,p),d.return=h,d;case vt:var w=d._init;return f(h,w(d._payload),p)}if(Qr(d)||Lr(d))return d=Ht(d,h.mode,p,null),d.return=h,d;Un(h,d)}return null}function y(h,d,p,w){var k=d!==null?d.key:null;if(typeof p=="string"&&p!==""||typeof p=="number")return k!==null?null:o(h,d,""+p,w);if(typeof p=="object"&&p!==null){switch(p.$$typeof){case Pn:return p.key===k?c(h,d,p,w):null;case tr:return p.key===k?u(h,d,p,w):null;case vt:return k=p._init,y(h,d,k(p._payload),w)}if(Qr(p)||Lr(p))return k!==null?null:v(h,d,p,w,null);Un(h,p)}return null}function x(h,d,p,w,k){if(typeof w=="string"&&w!==""||typeof w=="number")return h=h.get(p)||null,o(d,h,""+w,k);if(typeof w=="object"&&w!==null){switch(w.$$typeof){case Pn:return h=h.get(w.key===null?p:w.key)||null,c(d,h,w,k);case tr:return h=h.get(w.key===null?p:w.key)||null,u(d,h,w,k);case vt:var z=w._init;return x(h,d,p,z(w._payload),k)}if(Qr(w)||Lr(w))return h=h.get(p)||null,v(d,h,w,k,null);Un(d,w)}return null}function b(h,d,p,w){for(var k=null,z=null,F=d,P=d=0,C=null;F!==null&&P<p.length;P++){F.index>P?(C=F,F=null):C=F.sibling;var T=y(h,F,p[P],w);if(T===null){F===null&&(F=C);break}e&&F&&T.alternate===null&&t(h,F),d=s(T,d,P),z===null?k=T:z.sibling=T,z=T,F=C}if(P===p.length)return r(h,F),G&&Ot(h,P),k;if(F===null){for(;P<p.length;P++)F=f(h,p[P],w),F!==null&&(d=s(F,d,P),z===null?k=F:z.sibling=F,z=F);return G&&Ot(h,P),k}for(F=n(h,F);P<p.length;P++)C=x(F,h,P,p[P],w),C!==null&&(e&&C.alternate!==null&&F.delete(C.key===null?P:C.key),d=s(C,d,P),z===null?k=C:z.sibling=C,z=C);return e&&F.forEach(function(A){return t(h,A)}),G&&Ot(h,P),k}function m(h,d,p,w){var k=Lr(p);if(typeof k!="function")throw Error(_(150));if(p=k.call(p),p==null)throw Error(_(151));for(var z=k=null,F=d,P=d=0,C=null,T=p.next();F!==null&&!T.done;P++,T=p.next()){F.index>P?(C=F,F=null):C=F.sibling;var A=y(h,F,T.value,w);if(A===null){F===null&&(F=C);break}e&&F&&A.alternate===null&&t(h,F),d=s(A,d,P),z===null?k=A:z.sibling=A,z=A,F=C}if(T.done)return r(h,F),G&&Ot(h,P),k;if(F===null){for(;!T.done;P++,T=p.next())T=f(h,T.value,w),T!==null&&(d=s(T,d,P),z===null?k=T:z.sibling=T,z=T);return G&&Ot(h,P),k}for(F=n(h,F);!T.done;P++,T=p.next())T=x(F,h,P,T.value,w),T!==null&&(e&&T.alternate!==null&&F.delete(T.key===null?P:T.key),d=s(T,d,P),z===null?k=T:z.sibling=T,z=T);return e&&F.forEach(function(Y){return t(h,Y)}),G&&Ot(h,P),k}function S(h,d,p,w){if(typeof p=="object"&&p!==null&&p.type===rr&&p.key===null&&(p=p.props.children),typeof p=="object"&&p!==null){switch(p.$$typeof){case Pn:e:{for(var k=p.key,z=d;z!==null;){if(z.key===k){if(k=p.type,k===rr){if(z.tag===7){r(h,z.sibling),d=i(z,p.props.children),d.return=h,h=d;break e}}else if(z.elementType===k||typeof k=="object"&&k!==null&&k.$$typeof===vt&&no(k)===z.type){r(h,z.sibling),d=i(z,p.props),d.ref=Br(h,z,p),d.return=h,h=d;break e}r(h,z);break}else t(h,z);z=z.sibling}p.type===rr?(d=Ht(p.props.children,h.mode,w,p.key),d.return=h,h=d):(w=aa(p.type,p.key,p.props,null,h.mode,w),w.ref=Br(h,d,p),w.return=h,h=w)}return l(h);case tr:e:{for(z=p.key;d!==null;){if(d.key===z)if(d.tag===4&&d.stateNode.containerInfo===p.containerInfo&&d.stateNode.implementation===p.implementation){r(h,d.sibling),d=i(d,p.children||[]),d.return=h,h=d;break e}else{r(h,d);break}else t(h,d);d=d.sibling}d=bi(p,h.mode,w),d.return=h,h=d}return l(h);case vt:return z=p._init,S(h,d,z(p._payload),w)}if(Qr(p))return b(h,d,p,w);if(Lr(p))return m(h,d,p,w);Un(h,p)}return typeof p=="string"&&p!==""||typeof p=="number"?(p=""+p,d!==null&&d.tag===6?(r(h,d.sibling),d=i(d,p),d.return=h,h=d):(r(h,d),d=ji(p,h.mode,w),d.return=h,h=d),l(h)):r(h,d)}return S}var kr=Zc(!0),qc=Zc(!1),xa=Lt(null),ya=null,dr=null,Hs=null;function Qs(){Hs=dr=ya=null}function Ks(e){var t=xa.current;K(xa),e._currentValue=t}function ts(e,t,r){for(;e!==null;){var n=e.alternate;if((e.childLanes&t)!==t?(e.childLanes|=t,n!==null&&(n.childLanes|=t)):n!==null&&(n.childLanes&t)!==t&&(n.childLanes|=t),e===r)break;e=e.return}}function vr(e,t){ya=e,Hs=dr=null,e=e.dependencies,e!==null&&e.firstContext!==null&&(e.lanes&t&&(ze=!0),e.firstContext=null)}function Be(e){var t=e._currentValue;if(Hs!==e)if(e={context:e,memoizedValue:t,next:null},dr===null){if(ya===null)throw Error(_(308));dr=e,ya.dependencies={lanes:0,firstContext:e}}else dr=dr.next=e;return t}var Ut=null;function Ys(e){Ut===null?Ut=[e]:Ut.push(e)}function ed(e,t,r,n){var i=t.interleaved;return i===null?(r.next=r,Ys(t)):(r.next=i.next,i.next=r),t.interleaved=r,pt(e,n)}function pt(e,t){e.lanes|=t;var r=e.alternate;for(r!==null&&(r.lanes|=t),r=e,e=e.return;e!==null;)e.childLanes|=t,r=e.alternate,r!==null&&(r.childLanes|=t),r=e,e=e.return;return r.tag===3?r.stateNode:null}var xt=!1;function Gs(e){e.updateQueue={baseState:e.memoizedState,firstBaseUpdate:null,lastBaseUpdate:null,shared:{pending:null,interleaved:null,lanes:0},effects:null}}function td(e,t){e=e.updateQueue,t.updateQueue===e&&(t.updateQueue={baseState:e.baseState,firstBaseUpdate:e.firstBaseUpdate,lastBaseUpdate:e.lastBaseUpdate,shared:e.shared,effects:e.effects})}function ct(e,t){return{eventTime:e,lane:t,tag:0,payload:null,callback:null,next:null}}function Et(e,t,r){var n=e.updateQueue;if(n===null)return null;if(n=n.shared,O&2){var i=n.pending;return i===null?t.next=t:(t.next=i.next,i.next=t),n.pending=t,pt(e,r)}return i=n.interleaved,i===null?(t.next=t,Ys(n)):(t.next=i.next,i.next=t),n.interleaved=t,pt(e,r)}function Zn(e,t,r){if(t=t.updateQueue,t!==null&&(t=t.shared,(r&4194240)!==0)){var n=t.lanes;n&=e.pendingLanes,r|=n,t.lanes=r,$s(e,r)}}function ao(e,t){var r=e.updateQueue,n=e.alternate;if(n!==null&&(n=n.updateQueue,r===n)){var i=null,s=null;if(r=r.firstBaseUpdate,r!==null){do{var l={eventTime:r.eventTime,lane:r.lane,tag:r.tag,payload:r.payload,callback:r.callback,next:null};s===null?i=s=l:s=s.next=l,r=r.next}while(r!==null);s===null?i=s=t:s=s.next=t}else i=s=t;r={baseState:n.baseState,firstBaseUpdate:i,lastBaseUpdate:s,shared:n.shared,effects:n.effects},e.updateQueue=r;return}e=r.lastBaseUpdate,e===null?r.firstBaseUpdate=t:e.next=t,r.lastBaseUpdate=t}function wa(e,t,r,n){var i=e.updateQueue;xt=!1;var s=i.firstBaseUpdate,l=i.lastBaseUpdate,o=i.shared.pending;if(o!==null){i.shared.pending=null;var c=o,u=c.next;c.next=null,l===null?s=u:l.next=u,l=c;var v=e.alternate;v!==null&&(v=v.updateQueue,o=v.lastBaseUpdate,o!==l&&(o===null?v.firstBaseUpdate=u:o.next=u,v.lastBaseUpdate=c))}if(s!==null){var f=i.baseState;l=0,v=u=c=null,o=s;do{var y=o.lane,x=o.eventTime;if((n&y)===y){v!==null&&(v=v.next={eventTime:x,lane:0,tag:o.tag,payload:o.payload,callback:o.callback,next:null});e:{var b=e,m=o;switch(y=t,x=r,m.tag){case 1:if(b=m.payload,typeof b=="function"){f=b.call(x,f,y);break e}f=b;break e;case 3:b.flags=b.flags&-65537|128;case 0:if(b=m.payload,y=typeof b=="function"?b.call(x,f,y):b,y==null)break e;f=q({},f,y);break e;case 2:xt=!0}}o.callback!==null&&o.lane!==0&&(e.flags|=64,y=i.effects,y===null?i.effects=[o]:y.push(o))}else x={eventTime:x,lane:y,tag:o.tag,payload:o.payload,callback:o.callback,next:null},v===null?(u=v=x,c=f):v=v.next=x,l|=y;if(o=o.next,o===null){if(o=i.shared.pending,o===null)break;y=o,o=y.next,y.next=null,i.lastBaseUpdate=y,i.shared.pending=null}}while(!0);if(v===null&&(c=f),i.baseState=c,i.firstBaseUpdate=u,i.lastBaseUpdate=v,t=i.shared.interleaved,t!==null){i=t;do l|=i.lane,i=i.next;while(i!==t)}else s===null&&(i.shared.lanes=0);Gt|=l,e.lanes=l,e.memoizedState=f}}function io(e,t,r){if(e=t.effects,t.effects=null,e!==null)for(t=0;t<e.length;t++){var n=e[t],i=n.callback;if(i!==null){if(n.callback=null,n=r,typeof i!="function")throw Error(_(191,i));i.call(n)}}}var En={},tt=Lt(En),gn=Lt(En),vn=Lt(En);function Wt(e){if(e===En)throw Error(_(174));return e}function Xs(e,t){switch(H(vn,t),H(gn,e),H(tt,En),e=t.nodeType,e){case 9:case 11:t=(t=t.documentElement)?t.namespaceURI:Ai(null,"");break;default:e=e===8?t.parentNode:t,t=e.namespaceURI||null,e=e.tagName,t=Ai(t,e)}K(tt),H(tt,t)}function Nr(){K(tt),K(gn),K(vn)}function rd(e){Wt(vn.current);var t=Wt(tt.current),r=Ai(t,e.type);t!==r&&(H(gn,e),H(tt,r))}function Js(e){gn.current===e&&(K(tt),K(gn))}var X=Lt(0);function ja(e){for(var t=e;t!==null;){if(t.tag===13){var r=t.memoizedState;if(r!==null&&(r=r.dehydrated,r===null||r.data==="$?"||r.data==="$!"))return t}else if(t.tag===19&&t.memoizedProps.revealOrder!==void 0){if(t.flags&128)return t}else if(t.child!==null){t.child.return=t,t=t.child;continue}if(t===e)break;for(;t.sibling===null;){if(t.return===null||t.return===e)return null;t=t.return}t.sibling.return=t.return,t=t.sibling}return null}var mi=[];function Zs(){for(var e=0;e<mi.length;e++)mi[e]._workInProgressVersionPrimary=null;mi.length=0}var qn=ht.ReactCurrentDispatcher,gi=ht.ReactCurrentBatchConfig,Yt=0,J=null,ae=null,le=null,ba=!1,en=!1,xn=0,cf=0;function me(){throw Error(_(321))}function qs(e,t){if(t===null)return!1;for(var r=0;r<t.length&&r<e.length;r++)if(!Ge(e[r],t[r]))return!1;return!0}function el(e,t,r,n,i,s){if(Yt=s,J=t,t.memoizedState=null,t.updateQueue=null,t.lanes=0,qn.current=e===null||e.memoizedState===null?ff:hf,e=r(n,i),en){s=0;do{if(en=!1,xn=0,25<=s)throw Error(_(301));s+=1,le=ae=null,t.updateQueue=null,qn.current=mf,e=r(n,i)}while(en)}if(qn.current=ka,t=ae!==null&&ae.next!==null,Yt=0,le=ae=J=null,ba=!1,t)throw Error(_(300));return e}function tl(){var e=xn!==0;return xn=0,e}function Ze(){var e={memoizedState:null,baseState:null,baseQueue:null,queue:null,next:null};return le===null?J.memoizedState=le=e:le=le.next=e,le}function Ue(){if(ae===null){var e=J.alternate;e=e!==null?e.memoizedState:null}else e=ae.next;var t=le===null?J.memoizedState:le.next;if(t!==null)le=t,ae=e;else{if(e===null)throw Error(_(310));ae=e,e={memoizedState:ae.memoizedState,baseState:ae.baseState,baseQueue:ae.baseQueue,queue:ae.queue,next:null},le===null?J.memoizedState=le=e:le=le.next=e}return le}function yn(e,t){return typeof t=="function"?t(e):t}function vi(e){var t=Ue(),r=t.queue;if(r===null)throw Error(_(311));r.lastRenderedReducer=e;var n=ae,i=n.baseQueue,s=r.pending;if(s!==null){if(i!==null){var l=i.next;i.next=s.next,s.next=l}n.baseQueue=i=s,r.pending=null}if(i!==null){s=i.next,n=n.baseState;var o=l=null,c=null,u=s;do{var v=u.lane;if((Yt&v)===v)c!==null&&(c=c.next={lane:0,action:u.action,hasEagerState:u.hasEagerState,eagerState:u.eagerState,next:null}),n=u.hasEagerState?u.eagerState:e(n,u.action);else{var f={lane:v,action:u.action,hasEagerState:u.hasEagerState,eagerState:u.eagerState,next:null};c===null?(o=c=f,l=n):c=c.next=f,J.lanes|=v,Gt|=v}u=u.next}while(u!==null&&u!==s);c===null?l=n:c.next=o,Ge(n,t.memoizedState)||(ze=!0),t.memoizedState=n,t.baseState=l,t.baseQueue=c,r.lastRenderedState=n}if(e=r.interleaved,e!==null){i=e;do s=i.lane,J.lanes|=s,Gt|=s,i=i.next;while(i!==e)}else i===null&&(r.lanes=0);return[t.memoizedState,r.dispatch]}function xi(e){var t=Ue(),r=t.queue;if(r===null)throw Error(_(311));r.lastRenderedReducer=e;var n=r.dispatch,i=r.pending,s=t.memoizedState;if(i!==null){r.pending=null;var l=i=i.next;do s=e(s,l.action),l=l.next;while(l!==i);Ge(s,t.memoizedState)||(ze=!0),t.memoizedState=s,t.baseQueue===null&&(t.baseState=s),r.lastRenderedState=s}return[s,n]}function nd(){}function ad(e,t){var r=J,n=Ue(),i=t(),s=!Ge(n.memoizedState,i);if(s&&(n.memoizedState=i,ze=!0),n=n.queue,rl(ld.bind(null,r,n,e),[e]),n.getSnapshot!==t||s||le!==null&&le.memoizedState.tag&1){if(r.flags|=2048,wn(9,sd.bind(null,r,n,i,t),void 0,null),oe===null)throw Error(_(349));Yt&30||id(r,t,i)}return i}function id(e,t,r){e.flags|=16384,e={getSnapshot:t,value:r},t=J.updateQueue,t===null?(t={lastEffect:null,stores:null},J.updateQueue=t,t.stores=[e]):(r=t.stores,r===null?t.stores=[e]:r.push(e))}function sd(e,t,r,n){t.value=r,t.getSnapshot=n,od(t)&&cd(e)}function ld(e,t,r){return r(function(){od(t)&&cd(e)})}function od(e){var t=e.getSnapshot;e=e.value;try{var r=t();return!Ge(e,r)}catch{return!0}}function cd(e){var t=pt(e,1);t!==null&&Ye(t,e,1,-1)}function so(e){var t=Ze();return typeof e=="function"&&(e=e()),t.memoizedState=t.baseState=e,e={pending:null,interleaved:null,lanes:0,dispatch:null,lastRenderedReducer:yn,lastRenderedState:e},t.queue=e,e=e.dispatch=pf.bind(null,J,e),[t.memoizedState,e]}function wn(e,t,r,n){return e={tag:e,create:t,destroy:r,deps:n,next:null},t=J.updateQueue,t===null?(t={lastEffect:null,stores:null},J.updateQueue=t,t.lastEffect=e.next=e):(r=t.lastEffect,r===null?t.lastEffect=e.next=e:(n=r.next,r.next=e,e.next=n,t.lastEffect=e)),e}function dd(){return Ue().memoizedState}function ea(e,t,r,n){var i=Ze();J.flags|=e,i.memoizedState=wn(1|t,r,void 0,n===void 0?null:n)}function Da(e,t,r,n){var i=Ue();n=n===void 0?null:n;var s=void 0;if(ae!==null){var l=ae.memoizedState;if(s=l.destroy,n!==null&&qs(n,l.deps)){i.memoizedState=wn(t,r,s,n);return}}J.flags|=e,i.memoizedState=wn(1|t,r,s,n)}function lo(e,t){return ea(8390656,8,e,t)}function rl(e,t){return Da(2048,8,e,t)}function ud(e,t){return Da(4,2,e,t)}function pd(e,t){return Da(4,4,e,t)}function fd(e,t){if(typeof t=="function")return e=e(),t(e),function(){t(null)};if(t!=null)return e=e(),t.current=e,function(){t.current=null}}function hd(e,t,r){return r=r!=null?r.concat([e]):null,Da(4,4,fd.bind(null,t,e),r)}function nl(){}function md(e,t){var r=Ue();t=t===void 0?null:t;var n=r.memoizedState;return n!==null&&t!==null&&qs(t,n[1])?n[0]:(r.memoizedState=[e,t],e)}function gd(e,t){var r=Ue();t=t===void 0?null:t;var n=r.memoizedState;return n!==null&&t!==null&&qs(t,n[1])?n[0]:(e=e(),r.memoizedState=[e,t],e)}function vd(e,t,r){return Yt&21?(Ge(r,t)||(r=bc(),J.lanes|=r,Gt|=r,e.baseState=!0),t):(e.baseState&&(e.baseState=!1,ze=!0),e.memoizedState=r)}function df(e,t){var r=U;U=r!==0&&4>r?r:4,e(!0);var n=gi.transition;gi.transition={};try{e(!1),t()}finally{U=r,gi.transition=n}}function xd(){return Ue().memoizedState}function uf(e,t,r){var n=_t(e);if(r={lane:n,action:r,hasEagerState:!1,eagerState:null,next:null},yd(e))wd(t,r);else if(r=ed(e,t,r,n),r!==null){var i=je();Ye(r,e,n,i),jd(r,t,n)}}function pf(e,t,r){var n=_t(e),i={lane:n,action:r,hasEagerState:!1,eagerState:null,next:null};if(yd(e))wd(t,i);else{var s=e.alternate;if(e.lanes===0&&(s===null||s.lanes===0)&&(s=t.lastRenderedReducer,s!==null))try{var l=t.lastRenderedState,o=s(l,r);if(i.hasEagerState=!0,i.eagerState=o,Ge(o,l)){var c=t.interleaved;c===null?(i.next=i,Ys(t)):(i.next=c.next,c.next=i),t.interleaved=i;return}}catch{}finally{}r=ed(e,t,i,n),r!==null&&(i=je(),Ye(r,e,n,i),jd(r,t,n))}}function yd(e){var t=e.alternate;return e===J||t!==null&&t===J}function wd(e,t){en=ba=!0;var r=e.pending;r===null?t.next=t:(t.next=r.next,r.next=t),e.pending=t}function jd(e,t,r){if(r&4194240){var n=t.lanes;n&=e.pendingLanes,r|=n,t.lanes=r,$s(e,r)}}var ka={readContext:Be,useCallback:me,useContext:me,useEffect:me,useImperativeHandle:me,useInsertionEffect:me,useLayoutEffect:me,useMemo:me,useReducer:me,useRef:me,useState:me,useDebugValue:me,useDeferredValue:me,useTransition:me,useMutableSource:me,useSyncExternalStore:me,useId:me,unstable_isNewReconciler:!1},ff={readContext:Be,useCallback:function(e,t){return Ze().memoizedState=[e,t===void 0?null:t],e},useContext:Be,useEffect:lo,useImperativeHandle:function(e,t,r){return r=r!=null?r.concat([e]):null,ea(4194308,4,fd.bind(null,t,e),r)},useLayoutEffect:function(e,t){return ea(4194308,4,e,t)},useInsertionEffect:function(e,t){return ea(4,2,e,t)},useMemo:function(e,t){var r=Ze();return t=t===void 0?null:t,e=e(),r.memoizedState=[e,t],e},useReducer:function(e,t,r){var n=Ze();return t=r!==void 0?r(t):t,n.memoizedState=n.baseState=t,e={pending:null,interleaved:null,lanes:0,dispatch:null,lastRenderedReducer:e,lastRenderedState:t},n.queue=e,e=e.dispatch=uf.bind(null,J,e),[n.memoizedState,e]},useRef:function(e){var t=Ze();return e={current:e},t.memoizedState=e},useState:so,useDebugValue:nl,useDeferredValue:function(e){return Ze().memoizedState=e},useTransition:function(){var e=so(!1),t=e[0];return e=df.bind(null,e[1]),Ze().memoizedState=e,[t,e]},useMutableSource:function(){},useSyncExternalStore:function(e,t,r){var n=J,i=Ze();if(G){if(r===void 0)throw Error(_(407));r=r()}else{if(r=t(),oe===null)throw Error(_(349));Yt&30||id(n,t,r)}i.memoizedState=r;var s={value:r,getSnapshot:t};return i.queue=s,lo(ld.bind(null,n,s,e),[e]),n.flags|=2048,wn(9,sd.bind(null,n,s,r,t),void 0,null),r},useId:function(){var e=Ze(),t=oe.identifierPrefix;if(G){var r=ot,n=lt;r=(n&~(1<<32-Ke(n)-1)).toString(32)+r,t=":"+t+"R"+r,r=xn++,0<r&&(t+="H"+r.toString(32)),t+=":"}else r=cf++,t=":"+t+"r"+r.toString(32)+":";return e.memoizedState=t},unstable_isNewReconciler:!1},hf={readContext:Be,useCallback:md,useContext:Be,useEffect:rl,useImperativeHandle:hd,useInsertionEffect:ud,useLayoutEffect:pd,useMemo:gd,useReducer:vi,useRef:dd,useState:function(){return vi(yn)},useDebugValue:nl,useDeferredValue:function(e){var t=Ue();return vd(t,ae.memoizedState,e)},useTransition:function(){var e=vi(yn)[0],t=Ue().memoizedState;return[e,t]},useMutableSource:nd,useSyncExternalStore:ad,useId:xd,unstable_isNewReconciler:!1},mf={readContext:Be,useCallback:md,useContext:Be,useEffect:rl,useImperativeHandle:hd,useInsertionEffect:ud,useLayoutEffect:pd,useMemo:gd,useReducer:xi,useRef:dd,useState:function(){return xi(yn)},useDebugValue:nl,useDeferredValue:function(e){var t=Ue();return ae===null?t.memoizedState=e:vd(t,ae.memoizedState,e)},useTransition:function(){var e=xi(yn)[0],t=Ue().memoizedState;return[e,t]},useMutableSource:nd,useSyncExternalStore:ad,useId:xd,unstable_isNewReconciler:!1};function Ve(e,t){if(e&&e.defaultProps){t=q({},t),e=e.defaultProps;for(var r in e)t[r]===void 0&&(t[r]=e[r]);return t}return t}function rs(e,t,r,n){t=e.memoizedState,r=r(n,t),r=r==null?t:q({},t,r),e.memoizedState=r,e.lanes===0&&(e.updateQueue.baseState=r)}var Oa={isMounted:function(e){return(e=e._reactInternals)?Zt(e)===e:!1},enqueueSetState:function(e,t,r){e=e._reactInternals;var n=je(),i=_t(e),s=ct(n,i);s.payload=t,r!=null&&(s.callback=r),t=Et(e,s,i),t!==null&&(Ye(t,e,i,n),Zn(t,e,i))},enqueueReplaceState:function(e,t,r){e=e._reactInternals;var n=je(),i=_t(e),s=ct(n,i);s.tag=1,s.payload=t,r!=null&&(s.callback=r),t=Et(e,s,i),t!==null&&(Ye(t,e,i,n),Zn(t,e,i))},enqueueForceUpdate:function(e,t){e=e._reactInternals;var r=je(),n=_t(e),i=ct(r,n);i.tag=2,t!=null&&(i.callback=t),t=Et(e,i,n),t!==null&&(Ye(t,e,n,r),Zn(t,e,n))}};function oo(e,t,r,n,i,s,l){return e=e.stateNode,typeof e.shouldComponentUpdate=="function"?e.shouldComponentUpdate(n,s,l):t.prototype&&t.prototype.isPureReactComponent?!pn(r,n)||!pn(i,s):!0}function bd(e,t,r){var n=!1,i=$t,s=t.contextType;return typeof s=="object"&&s!==null?s=Be(s):(i=Ee(t)?Qt:xe.current,n=t.contextTypes,s=(n=n!=null)?jr(e,i):$t),t=new t(r,s),e.memoizedState=t.state!==null&&t.state!==void 0?t.state:null,t.updater=Oa,e.stateNode=t,t._reactInternals=e,n&&(e=e.stateNode,e.__reactInternalMemoizedUnmaskedChildContext=i,e.__reactInternalMemoizedMaskedChildContext=s),t}function co(e,t,r,n){e=t.state,typeof t.componentWillReceiveProps=="function"&&t.componentWillReceiveProps(r,n),typeof t.UNSAFE_componentWillReceiveProps=="function"&&t.UNSAFE_componentWillReceiveProps(r,n),t.state!==e&&Oa.enqueueReplaceState(t,t.state,null)}function ns(e,t,r,n){var i=e.stateNode;i.props=r,i.state=e.memoizedState,i.refs={},Gs(e);var s=t.contextType;typeof s=="object"&&s!==null?i.context=Be(s):(s=Ee(t)?Qt:xe.current,i.context=jr(e,s)),i.state=e.memoizedState,s=t.getDerivedStateFromProps,typeof s=="function"&&(rs(e,t,s,r),i.state=e.memoizedState),typeof t.getDerivedStateFromProps=="function"||typeof i.getSnapshotBeforeUpdate=="function"||typeof i.UNSAFE_componentWillMount!="function"&&typeof i.componentWillMount!="function"||(t=i.state,typeof i.componentWillMount=="function"&&i.componentWillMount(),typeof i.UNSAFE_componentWillMount=="function"&&i.UNSAFE_componentWillMount(),t!==i.state&&Oa.enqueueReplaceState(i,i.state,null),wa(e,r,i,n),i.state=e.memoizedState),typeof i.componentDidMount=="function"&&(e.flags|=4194308)}function Sr(e,t){try{var r="",n=t;do r+=Uu(n),n=n.return;while(n);var i=r}catch(s){i=`
Error generating stack: `+s.message+`
`+s.stack}return{value:e,source:t,stack:i,digest:null}}function yi(e,t,r){return{value:e,source:null,stack:r??null,digest:t??null}}function as(e,t){try{console.error(t.value)}catch(r){setTimeout(function(){throw r})}}var gf=typeof WeakMap=="function"?WeakMap:Map;function kd(e,t,r){r=ct(-1,r),r.tag=3,r.payload={element:null};var n=t.value;return r.callback=function(){Sa||(Sa=!0,hs=n),as(e,t)},r}function Nd(e,t,r){r=ct(-1,r),r.tag=3;var n=e.type.getDerivedStateFromError;if(typeof n=="function"){var i=t.value;r.payload=function(){return n(i)},r.callback=function(){as(e,t)}}var s=e.stateNode;return s!==null&&typeof s.componentDidCatch=="function"&&(r.callback=function(){as(e,t),typeof n!="function"&&(Ft===null?Ft=new Set([this]):Ft.add(this));var l=t.stack;this.componentDidCatch(t.value,{componentStack:l!==null?l:""})}),r}function uo(e,t,r){var n=e.pingCache;if(n===null){n=e.pingCache=new gf;var i=new Set;n.set(t,i)}else i=n.get(t),i===void 0&&(i=new Set,n.set(t,i));i.has(r)||(i.add(r),e=_f.bind(null,e,t,r),t.then(e,e))}function po(e){do{var t;if((t=e.tag===13)&&(t=e.memoizedState,t=t!==null?t.dehydrated!==null:!0),t)return e;e=e.return}while(e!==null);return null}function fo(e,t,r,n,i){return e.mode&1?(e.flags|=65536,e.lanes=i,e):(e===t?e.flags|=65536:(e.flags|=128,r.flags|=131072,r.flags&=-52805,r.tag===1&&(r.alternate===null?r.tag=17:(t=ct(-1,1),t.tag=2,Et(r,t,1))),r.lanes|=1),e)}var vf=ht.ReactCurrentOwner,ze=!1;function we(e,t,r,n){t.child=e===null?qc(t,null,r,n):kr(t,e.child,r,n)}function ho(e,t,r,n,i){r=r.render;var s=t.ref;return vr(t,i),n=el(e,t,r,n,s,i),r=tl(),e!==null&&!ze?(t.updateQueue=e.updateQueue,t.flags&=-2053,e.lanes&=~i,ft(e,t,i)):(G&&r&&Us(t),t.flags|=1,we(e,t,n,i),t.child)}function mo(e,t,r,n,i){if(e===null){var s=r.type;return typeof s=="function"&&!ul(s)&&s.defaultProps===void 0&&r.compare===null&&r.defaultProps===void 0?(t.tag=15,t.type=s,Sd(e,t,s,n,i)):(e=aa(r.type,null,n,t,t.mode,i),e.ref=t.ref,e.return=t,t.child=e)}if(s=e.child,!(e.lanes&i)){var l=s.memoizedProps;if(r=r.compare,r=r!==null?r:pn,r(l,n)&&e.ref===t.ref)return ft(e,t,i)}return t.flags|=1,e=Pt(s,n),e.ref=t.ref,e.return=t,t.child=e}function Sd(e,t,r,n,i){if(e!==null){var s=e.memoizedProps;if(pn(s,n)&&e.ref===t.ref)if(ze=!1,t.pendingProps=n=s,(e.lanes&i)!==0)e.flags&131072&&(ze=!0);else return t.lanes=e.lanes,ft(e,t,i)}return is(e,t,r,n,i)}function zd(e,t,r){var n=t.pendingProps,i=n.children,s=e!==null?e.memoizedState:null;if(n.mode==="hidden")if(!(t.mode&1))t.memoizedState={baseLanes:0,cachePool:null,transitions:null},H(pr,Pe),Pe|=r;else{if(!(r&1073741824))return e=s!==null?s.baseLanes|r:r,t.lanes=t.childLanes=1073741824,t.memoizedState={baseLanes:e,cachePool:null,transitions:null},t.updateQueue=null,H(pr,Pe),Pe|=e,null;t.memoizedState={baseLanes:0,cachePool:null,transitions:null},n=s!==null?s.baseLanes:r,H(pr,Pe),Pe|=n}else s!==null?(n=s.baseLanes|r,t.memoizedState=null):n=r,H(pr,Pe),Pe|=n;return we(e,t,i,r),t.child}function Cd(e,t){var r=t.ref;(e===null&&r!==null||e!==null&&e.ref!==r)&&(t.flags|=512,t.flags|=2097152)}function is(e,t,r,n,i){var s=Ee(r)?Qt:xe.current;return s=jr(t,s),vr(t,i),r=el(e,t,r,n,s,i),n=tl(),e!==null&&!ze?(t.updateQueue=e.updateQueue,t.flags&=-2053,e.lanes&=~i,ft(e,t,i)):(G&&n&&Us(t),t.flags|=1,we(e,t,r,i),t.child)}function go(e,t,r,n,i){if(Ee(r)){var s=!0;ma(t)}else s=!1;if(vr(t,i),t.stateNode===null)ta(e,t),bd(t,r,n),ns(t,r,n,i),n=!0;else if(e===null){var l=t.stateNode,o=t.memoizedProps;l.props=o;var c=l.context,u=r.contextType;typeof u=="object"&&u!==null?u=Be(u):(u=Ee(r)?Qt:xe.current,u=jr(t,u));var v=r.getDerivedStateFromProps,f=typeof v=="function"||typeof l.getSnapshotBeforeUpdate=="function";f||typeof l.UNSAFE_componentWillReceiveProps!="function"&&typeof l.componentWillReceiveProps!="function"||(o!==n||c!==u)&&co(t,l,n,u),xt=!1;var y=t.memoizedState;l.state=y,wa(t,n,l,i),c=t.memoizedState,o!==n||y!==c||Ce.current||xt?(typeof v=="function"&&(rs(t,r,v,n),c=t.memoizedState),(o=xt||oo(t,r,o,n,y,c,u))?(f||typeof l.UNSAFE_componentWillMount!="function"&&typeof l.componentWillMount!="function"||(typeof l.componentWillMount=="function"&&l.componentWillMount(),typeof l.UNSAFE_componentWillMount=="function"&&l.UNSAFE_componentWillMount()),typeof l.componentDidMount=="function"&&(t.flags|=4194308)):(typeof l.componentDidMount=="function"&&(t.flags|=4194308),t.memoizedProps=n,t.memoizedState=c),l.props=n,l.state=c,l.context=u,n=o):(typeof l.componentDidMount=="function"&&(t.flags|=4194308),n=!1)}else{l=t.stateNode,td(e,t),o=t.memoizedProps,u=t.type===t.elementType?o:Ve(t.type,o),l.props=u,f=t.pendingProps,y=l.context,c=r.contextType,typeof c=="object"&&c!==null?c=Be(c):(c=Ee(r)?Qt:xe.current,c=jr(t,c));var x=r.getDerivedStateFromProps;(v=typeof x=="function"||typeof l.getSnapshotBeforeUpdate=="function")||typeof l.UNSAFE_componentWillReceiveProps!="function"&&typeof l.componentWillReceiveProps!="function"||(o!==f||y!==c)&&co(t,l,n,c),xt=!1,y=t.memoizedState,l.state=y,wa(t,n,l,i);var b=t.memoizedState;o!==f||y!==b||Ce.current||xt?(typeof x=="function"&&(rs(t,r,x,n),b=t.memoizedState),(u=xt||oo(t,r,u,n,y,b,c)||!1)?(v||typeof l.UNSAFE_componentWillUpdate!="function"&&typeof l.componentWillUpdate!="function"||(typeof l.componentWillUpdate=="function"&&l.componentWillUpdate(n,b,c),typeof l.UNSAFE_componentWillUpdate=="function"&&l.UNSAFE_componentWillUpdate(n,b,c)),typeof l.componentDidUpdate=="function"&&(t.flags|=4),typeof l.getSnapshotBeforeUpdate=="function"&&(t.flags|=1024)):(typeof l.componentDidUpdate!="function"||o===e.memoizedProps&&y===e.memoizedState||(t.flags|=4),typeof l.getSnapshotBeforeUpdate!="function"||o===e.memoizedProps&&y===e.memoizedState||(t.flags|=1024),t.memoizedProps=n,t.memoizedState=b),l.props=n,l.state=b,l.context=c,n=u):(typeof l.componentDidUpdate!="function"||o===e.memoizedProps&&y===e.memoizedState||(t.flags|=4),typeof l.getSnapshotBeforeUpdate!="function"||o===e.memoizedProps&&y===e.memoizedState||(t.flags|=1024),n=!1)}return ss(e,t,r,n,s,i)}function ss(e,t,r,n,i,s){Cd(e,t);var l=(t.flags&128)!==0;if(!n&&!l)return i&&eo(t,r,!1),ft(e,t,s);n=t.stateNode,vf.current=t;var o=l&&typeof r.getDerivedStateFromError!="function"?null:n.render();return t.flags|=1,e!==null&&l?(t.child=kr(t,e.child,null,s),t.child=kr(t,null,o,s)):we(e,t,o,s),t.memoizedState=n.state,i&&eo(t,r,!0),t.child}function Ed(e){var t=e.stateNode;t.pendingContext?ql(e,t.pendingContext,t.pendingContext!==t.context):t.context&&ql(e,t.context,!1),Xs(e,t.containerInfo)}function vo(e,t,r,n,i){return br(),Vs(i),t.flags|=256,we(e,t,r,n),t.child}var ls={dehydrated:null,treeContext:null,retryLane:0};function os(e){return{baseLanes:e,cachePool:null,transitions:null}}function Fd(e,t,r){var n=t.pendingProps,i=X.current,s=!1,l=(t.flags&128)!==0,o;if((o=l)||(o=e!==null&&e.memoizedState===null?!1:(i&2)!==0),o?(s=!0,t.flags&=-129):(e===null||e.memoizedState!==null)&&(i|=1),H(X,i&1),e===null)return es(t),e=t.memoizedState,e!==null&&(e=e.dehydrated,e!==null)?(t.mode&1?e.data==="$!"?t.lanes=8:t.lanes=1073741824:t.lanes=1,null):(l=n.children,e=n.fallback,s?(n=t.mode,s=t.child,l={mode:"hidden",children:l},!(n&1)&&s!==null?(s.childLanes=0,s.pendingProps=l):s=Ua(l,n,0,null),e=Ht(e,n,r,null),s.return=t,e.return=t,s.sibling=e,t.child=s,t.child.memoizedState=os(r),t.memoizedState=ls,e):al(t,l));if(i=e.memoizedState,i!==null&&(o=i.dehydrated,o!==null))return xf(e,t,l,n,o,i,r);if(s){s=n.fallback,l=t.mode,i=e.child,o=i.sibling;var c={mode:"hidden",children:n.children};return!(l&1)&&t.child!==i?(n=t.child,n.childLanes=0,n.pendingProps=c,t.deletions=null):(n=Pt(i,c),n.subtreeFlags=i.subtreeFlags&14680064),o!==null?s=Pt(o,s):(s=Ht(s,l,r,null),s.flags|=2),s.return=t,n.return=t,n.sibling=s,t.child=n,n=s,s=t.child,l=e.child.memoizedState,l=l===null?os(r):{baseLanes:l.baseLanes|r,cachePool:null,transitions:l.transitions},s.memoizedState=l,s.childLanes=e.childLanes&~r,t.memoizedState=ls,n}return s=e.child,e=s.sibling,n=Pt(s,{mode:"visible",children:n.children}),!(t.mode&1)&&(n.lanes=r),n.return=t,n.sibling=null,e!==null&&(r=t.deletions,r===null?(t.deletions=[e],t.flags|=16):r.push(e)),t.child=n,t.memoizedState=null,n}function al(e,t){return t=Ua({mode:"visible",children:t},e.mode,0,null),t.return=e,e.child=t}function Wn(e,t,r,n){return n!==null&&Vs(n),kr(t,e.child,null,r),e=al(t,t.pendingProps.children),e.flags|=2,t.memoizedState=null,e}function xf(e,t,r,n,i,s,l){if(r)return t.flags&256?(t.flags&=-257,n=yi(Error(_(422))),Wn(e,t,l,n)):t.memoizedState!==null?(t.child=e.child,t.flags|=128,null):(s=n.fallback,i=t.mode,n=Ua({mode:"visible",children:n.children},i,0,null),s=Ht(s,i,l,null),s.flags|=2,n.return=t,s.return=t,n.sibling=s,t.child=n,t.mode&1&&kr(t,e.child,null,l),t.child.memoizedState=os(l),t.memoizedState=ls,s);if(!(t.mode&1))return Wn(e,t,l,null);if(i.data==="$!"){if(n=i.nextSibling&&i.nextSibling.dataset,n)var o=n.dgst;return n=o,s=Error(_(419)),n=yi(s,n,void 0),Wn(e,t,l,n)}if(o=(l&e.childLanes)!==0,ze||o){if(n=oe,n!==null){switch(l&-l){case 4:i=2;break;case 16:i=8;break;case 64:case 128:case 256:case 512:case 1024:case 2048:case 4096:case 8192:case 16384:case 32768:case 65536:case 131072:case 262144:case 524288:case 1048576:case 2097152:case 4194304:case 8388608:case 16777216:case 33554432:case 67108864:i=32;break;case 536870912:i=268435456;break;default:i=0}i=i&(n.suspendedLanes|l)?0:i,i!==0&&i!==s.retryLane&&(s.retryLane=i,pt(e,i),Ye(n,e,i,-1))}return dl(),n=yi(Error(_(421))),Wn(e,t,l,n)}return i.data==="$?"?(t.flags|=128,t.child=e.child,t=Pf.bind(null,e),i._reactRetry=t,null):(e=s.treeContext,Te=Ct(i.nextSibling),Re=t,G=!0,Qe=null,e!==null&&(Ie[De++]=lt,Ie[De++]=ot,Ie[De++]=Kt,lt=e.id,ot=e.overflow,Kt=t),t=al(t,n.children),t.flags|=4096,t)}function xo(e,t,r){e.lanes|=t;var n=e.alternate;n!==null&&(n.lanes|=t),ts(e.return,t,r)}function wi(e,t,r,n,i){var s=e.memoizedState;s===null?e.memoizedState={isBackwards:t,rendering:null,renderingStartTime:0,last:n,tail:r,tailMode:i}:(s.isBackwards=t,s.rendering=null,s.renderingStartTime=0,s.last=n,s.tail=r,s.tailMode=i)}function _d(e,t,r){var n=t.pendingProps,i=n.revealOrder,s=n.tail;if(we(e,t,n.children,r),n=X.current,n&2)n=n&1|2,t.flags|=128;else{if(e!==null&&e.flags&128)e:for(e=t.child;e!==null;){if(e.tag===13)e.memoizedState!==null&&xo(e,r,t);else if(e.tag===19)xo(e,r,t);else if(e.child!==null){e.child.return=e,e=e.child;continue}if(e===t)break e;for(;e.sibling===null;){if(e.return===null||e.return===t)break e;e=e.return}e.sibling.return=e.return,e=e.sibling}n&=1}if(H(X,n),!(t.mode&1))t.memoizedState=null;else switch(i){case"forwards":for(r=t.child,i=null;r!==null;)e=r.alternate,e!==null&&ja(e)===null&&(i=r),r=r.sibling;r=i,r===null?(i=t.child,t.child=null):(i=r.sibling,r.sibling=null),wi(t,!1,i,r,s);break;case"backwards":for(r=null,i=t.child,t.child=null;i!==null;){if(e=i.alternate,e!==null&&ja(e)===null){t.child=i;break}e=i.sibling,i.sibling=r,r=i,i=e}wi(t,!0,r,null,s);break;case"together":wi(t,!1,null,null,void 0);break;default:t.memoizedState=null}return t.child}function ta(e,t){!(t.mode&1)&&e!==null&&(e.alternate=null,t.alternate=null,t.flags|=2)}function ft(e,t,r){if(e!==null&&(t.dependencies=e.dependencies),Gt|=t.lanes,!(r&t.childLanes))return null;if(e!==null&&t.child!==e.child)throw Error(_(153));if(t.child!==null){for(e=t.child,r=Pt(e,e.pendingProps),t.child=r,r.return=t;e.sibling!==null;)e=e.sibling,r=r.sibling=Pt(e,e.pendingProps),r.return=t;r.sibling=null}return t.child}function yf(e,t,r){switch(t.tag){case 3:Ed(t),br();break;case 5:rd(t);break;case 1:Ee(t.type)&&ma(t);break;case 4:Xs(t,t.stateNode.containerInfo);break;case 10:var n=t.type._context,i=t.memoizedProps.value;H(xa,n._currentValue),n._currentValue=i;break;case 13:if(n=t.memoizedState,n!==null)return n.dehydrated!==null?(H(X,X.current&1),t.flags|=128,null):r&t.child.childLanes?Fd(e,t,r):(H(X,X.current&1),e=ft(e,t,r),e!==null?e.sibling:null);H(X,X.current&1);break;case 19:if(n=(r&t.childLanes)!==0,e.flags&128){if(n)return _d(e,t,r);t.flags|=128}if(i=t.memoizedState,i!==null&&(i.rendering=null,i.tail=null,i.lastEffect=null),H(X,X.current),n)break;return null;case 22:case 23:return t.lanes=0,zd(e,t,r)}return ft(e,t,r)}var Pd,cs,Td,Rd;Pd=function(e,t){for(var r=t.child;r!==null;){if(r.tag===5||r.tag===6)e.appendChild(r.stateNode);else if(r.tag!==4&&r.child!==null){r.child.return=r,r=r.child;continue}if(r===t)break;for(;r.sibling===null;){if(r.return===null||r.return===t)return;r=r.return}r.sibling.return=r.return,r=r.sibling}};cs=function(){};Td=function(e,t,r,n){var i=e.memoizedProps;if(i!==n){e=t.stateNode,Wt(tt.current);var s=null;switch(r){case"input":i=Pi(e,i),n=Pi(e,n),s=[];break;case"select":i=q({},i,{value:void 0}),n=q({},n,{value:void 0}),s=[];break;case"textarea":i=$i(e,i),n=$i(e,n),s=[];break;default:typeof i.onClick!="function"&&typeof n.onClick=="function"&&(e.onclick=fa)}Li(r,n);var l;r=null;for(u in i)if(!n.hasOwnProperty(u)&&i.hasOwnProperty(u)&&i[u]!=null)if(u==="style"){var o=i[u];for(l in o)o.hasOwnProperty(l)&&(r||(r={}),r[l]="")}else u!=="dangerouslySetInnerHTML"&&u!=="children"&&u!=="suppressContentEditableWarning"&&u!=="suppressHydrationWarning"&&u!=="autoFocus"&&(an.hasOwnProperty(u)?s||(s=[]):(s=s||[]).push(u,null));for(u in n){var c=n[u];if(o=i!=null?i[u]:void 0,n.hasOwnProperty(u)&&c!==o&&(c!=null||o!=null))if(u==="style")if(o){for(l in o)!o.hasOwnProperty(l)||c&&c.hasOwnProperty(l)||(r||(r={}),r[l]="");for(l in c)c.hasOwnProperty(l)&&o[l]!==c[l]&&(r||(r={}),r[l]=c[l])}else r||(s||(s=[]),s.push(u,r)),r=c;else u==="dangerouslySetInnerHTML"?(c=c?c.__html:void 0,o=o?o.__html:void 0,c!=null&&o!==c&&(s=s||[]).push(u,c)):u==="children"?typeof c!="string"&&typeof c!="number"||(s=s||[]).push(u,""+c):u!=="suppressContentEditableWarning"&&u!=="suppressHydrationWarning"&&(an.hasOwnProperty(u)?(c!=null&&u==="onScroll"&&Q("scroll",e),s||o===c||(s=[])):(s=s||[]).push(u,c))}r&&(s=s||[]).push("style",r);var u=s;(t.updateQueue=u)&&(t.flags|=4)}};Rd=function(e,t,r,n){r!==n&&(t.flags|=4)};function Ur(e,t){if(!G)switch(e.tailMode){case"hidden":t=e.tail;for(var r=null;t!==null;)t.alternate!==null&&(r=t),t=t.sibling;r===null?e.tail=null:r.sibling=null;break;case"collapsed":r=e.tail;for(var n=null;r!==null;)r.alternate!==null&&(n=r),r=r.sibling;n===null?t||e.tail===null?e.tail=null:e.tail.sibling=null:n.sibling=null}}function ge(e){var t=e.alternate!==null&&e.alternate.child===e.child,r=0,n=0;if(t)for(var i=e.child;i!==null;)r|=i.lanes|i.childLanes,n|=i.subtreeFlags&14680064,n|=i.flags&14680064,i.return=e,i=i.sibling;else for(i=e.child;i!==null;)r|=i.lanes|i.childLanes,n|=i.subtreeFlags,n|=i.flags,i.return=e,i=i.sibling;return e.subtreeFlags|=n,e.childLanes=r,t}function wf(e,t,r){var n=t.pendingProps;switch(Ws(t),t.tag){case 2:case 16:case 15:case 0:case 11:case 7:case 8:case 12:case 9:case 14:return ge(t),null;case 1:return Ee(t.type)&&ha(),ge(t),null;case 3:return n=t.stateNode,Nr(),K(Ce),K(xe),Zs(),n.pendingContext&&(n.context=n.pendingContext,n.pendingContext=null),(e===null||e.child===null)&&(Bn(t)?t.flags|=4:e===null||e.memoizedState.isDehydrated&&!(t.flags&256)||(t.flags|=1024,Qe!==null&&(vs(Qe),Qe=null))),cs(e,t),ge(t),null;case 5:Js(t);var i=Wt(vn.current);if(r=t.type,e!==null&&t.stateNode!=null)Td(e,t,r,n,i),e.ref!==t.ref&&(t.flags|=512,t.flags|=2097152);else{if(!n){if(t.stateNode===null)throw Error(_(166));return ge(t),null}if(e=Wt(tt.current),Bn(t)){n=t.stateNode,r=t.type;var s=t.memoizedProps;switch(n[qe]=t,n[mn]=s,e=(t.mode&1)!==0,r){case"dialog":Q("cancel",n),Q("close",n);break;case"iframe":case"object":case"embed":Q("load",n);break;case"video":case"audio":for(i=0;i<Yr.length;i++)Q(Yr[i],n);break;case"source":Q("error",n);break;case"img":case"image":case"link":Q("error",n),Q("load",n);break;case"details":Q("toggle",n);break;case"input":zl(n,s),Q("invalid",n);break;case"select":n._wrapperState={wasMultiple:!!s.multiple},Q("invalid",n);break;case"textarea":El(n,s),Q("invalid",n)}Li(r,s),i=null;for(var l in s)if(s.hasOwnProperty(l)){var o=s[l];l==="children"?typeof o=="string"?n.textContent!==o&&(s.suppressHydrationWarning!==!0&&Mn(n.textContent,o,e),i=["children",o]):typeof o=="number"&&n.textContent!==""+o&&(s.suppressHydrationWarning!==!0&&Mn(n.textContent,o,e),i=["children",""+o]):an.hasOwnProperty(l)&&o!=null&&l==="onScroll"&&Q("scroll",n)}switch(r){case"input":Tn(n),Cl(n,s,!0);break;case"textarea":Tn(n),Fl(n);break;case"select":case"option":break;default:typeof s.onClick=="function"&&(n.onclick=fa)}n=i,t.updateQueue=n,n!==null&&(t.flags|=4)}else{l=i.nodeType===9?i:i.ownerDocument,e==="http://www.w3.org/1999/xhtml"&&(e=lc(r)),e==="http://www.w3.org/1999/xhtml"?r==="script"?(e=l.createElement("div"),e.innerHTML="<script><\/script>",e=e.removeChild(e.firstChild)):typeof n.is=="string"?e=l.createElement(r,{is:n.is}):(e=l.createElement(r),r==="select"&&(l=e,n.multiple?l.multiple=!0:n.size&&(l.size=n.size))):e=l.createElementNS(e,r),e[qe]=t,e[mn]=n,Pd(e,t,!1,!1),t.stateNode=e;e:{switch(l=Ii(r,n),r){case"dialog":Q("cancel",e),Q("close",e),i=n;break;case"iframe":case"object":case"embed":Q("load",e),i=n;break;case"video":case"audio":for(i=0;i<Yr.length;i++)Q(Yr[i],e);i=n;break;case"source":Q("error",e),i=n;break;case"img":case"image":case"link":Q("error",e),Q("load",e),i=n;break;case"details":Q("toggle",e),i=n;break;case"input":zl(e,n),i=Pi(e,n),Q("invalid",e);break;case"option":i=n;break;case"select":e._wrapperState={wasMultiple:!!n.multiple},i=q({},n,{value:void 0}),Q("invalid",e);break;case"textarea":El(e,n),i=$i(e,n),Q("invalid",e);break;default:i=n}Li(r,i),o=i;for(s in o)if(o.hasOwnProperty(s)){var c=o[s];s==="style"?dc(e,c):s==="dangerouslySetInnerHTML"?(c=c?c.__html:void 0,c!=null&&oc(e,c)):s==="children"?typeof c=="string"?(r!=="textarea"||c!=="")&&sn(e,c):typeof c=="number"&&sn(e,""+c):s!=="suppressContentEditableWarning"&&s!=="suppressHydrationWarning"&&s!=="autoFocus"&&(an.hasOwnProperty(s)?c!=null&&s==="onScroll"&&Q("scroll",e):c!=null&&Es(e,s,c,l))}switch(r){case"input":Tn(e),Cl(e,n,!1);break;case"textarea":Tn(e),Fl(e);break;case"option":n.value!=null&&e.setAttribute("value",""+Rt(n.value));break;case"select":e.multiple=!!n.multiple,s=n.value,s!=null?fr(e,!!n.multiple,s,!1):n.defaultValue!=null&&fr(e,!!n.multiple,n.defaultValue,!0);break;default:typeof i.onClick=="function"&&(e.onclick=fa)}switch(r){case"button":case"input":case"select":case"textarea":n=!!n.autoFocus;break e;case"img":n=!0;break e;default:n=!1}}n&&(t.flags|=4)}t.ref!==null&&(t.flags|=512,t.flags|=2097152)}return ge(t),null;case 6:if(e&&t.stateNode!=null)Rd(e,t,e.memoizedProps,n);else{if(typeof n!="string"&&t.stateNode===null)throw Error(_(166));if(r=Wt(vn.current),Wt(tt.current),Bn(t)){if(n=t.stateNode,r=t.memoizedProps,n[qe]=t,(s=n.nodeValue!==r)&&(e=Re,e!==null))switch(e.tag){case 3:Mn(n.nodeValue,r,(e.mode&1)!==0);break;case 5:e.memoizedProps.suppressHydrationWarning!==!0&&Mn(n.nodeValue,r,(e.mode&1)!==0)}s&&(t.flags|=4)}else n=(r.nodeType===9?r:r.ownerDocument).createTextNode(n),n[qe]=t,t.stateNode=n}return ge(t),null;case 13:if(K(X),n=t.memoizedState,e===null||e.memoizedState!==null&&e.memoizedState.dehydrated!==null){if(G&&Te!==null&&t.mode&1&&!(t.flags&128))Jc(),br(),t.flags|=98560,s=!1;else if(s=Bn(t),n!==null&&n.dehydrated!==null){if(e===null){if(!s)throw Error(_(318));if(s=t.memoizedState,s=s!==null?s.dehydrated:null,!s)throw Error(_(317));s[qe]=t}else br(),!(t.flags&128)&&(t.memoizedState=null),t.flags|=4;ge(t),s=!1}else Qe!==null&&(vs(Qe),Qe=null),s=!0;if(!s)return t.flags&65536?t:null}return t.flags&128?(t.lanes=r,t):(n=n!==null,n!==(e!==null&&e.memoizedState!==null)&&n&&(t.child.flags|=8192,t.mode&1&&(e===null||X.current&1?ie===0&&(ie=3):dl())),t.updateQueue!==null&&(t.flags|=4),ge(t),null);case 4:return Nr(),cs(e,t),e===null&&fn(t.stateNode.containerInfo),ge(t),null;case 10:return Ks(t.type._context),ge(t),null;case 17:return Ee(t.type)&&ha(),ge(t),null;case 19:if(K(X),s=t.memoizedState,s===null)return ge(t),null;if(n=(t.flags&128)!==0,l=s.rendering,l===null)if(n)Ur(s,!1);else{if(ie!==0||e!==null&&e.flags&128)for(e=t.child;e!==null;){if(l=ja(e),l!==null){for(t.flags|=128,Ur(s,!1),n=l.updateQueue,n!==null&&(t.updateQueue=n,t.flags|=4),t.subtreeFlags=0,n=r,r=t.child;r!==null;)s=r,e=n,s.flags&=14680066,l=s.alternate,l===null?(s.childLanes=0,s.lanes=e,s.child=null,s.subtreeFlags=0,s.memoizedProps=null,s.memoizedState=null,s.updateQueue=null,s.dependencies=null,s.stateNode=null):(s.childLanes=l.childLanes,s.lanes=l.lanes,s.child=l.child,s.subtreeFlags=0,s.deletions=null,s.memoizedProps=l.memoizedProps,s.memoizedState=l.memoizedState,s.updateQueue=l.updateQueue,s.type=l.type,e=l.dependencies,s.dependencies=e===null?null:{lanes:e.lanes,firstContext:e.firstContext}),r=r.sibling;return H(X,X.current&1|2),t.child}e=e.sibling}s.tail!==null&&te()>zr&&(t.flags|=128,n=!0,Ur(s,!1),t.lanes=4194304)}else{if(!n)if(e=ja(l),e!==null){if(t.flags|=128,n=!0,r=e.updateQueue,r!==null&&(t.updateQueue=r,t.flags|=4),Ur(s,!0),s.tail===null&&s.tailMode==="hidden"&&!l.alternate&&!G)return ge(t),null}else 2*te()-s.renderingStartTime>zr&&r!==1073741824&&(t.flags|=128,n=!0,Ur(s,!1),t.lanes=4194304);s.isBackwards?(l.sibling=t.child,t.child=l):(r=s.last,r!==null?r.sibling=l:t.child=l,s.last=l)}return s.tail!==null?(t=s.tail,s.rendering=t,s.tail=t.sibling,s.renderingStartTime=te(),t.sibling=null,r=X.current,H(X,n?r&1|2:r&1),t):(ge(t),null);case 22:case 23:return cl(),n=t.memoizedState!==null,e!==null&&e.memoizedState!==null!==n&&(t.flags|=8192),n&&t.mode&1?Pe&1073741824&&(ge(t),t.subtreeFlags&6&&(t.flags|=8192)):ge(t),null;case 24:return null;case 25:return null}throw Error(_(156,t.tag))}function jf(e,t){switch(Ws(t),t.tag){case 1:return Ee(t.type)&&ha(),e=t.flags,e&65536?(t.flags=e&-65537|128,t):null;case 3:return Nr(),K(Ce),K(xe),Zs(),e=t.flags,e&65536&&!(e&128)?(t.flags=e&-65537|128,t):null;case 5:return Js(t),null;case 13:if(K(X),e=t.memoizedState,e!==null&&e.dehydrated!==null){if(t.alternate===null)throw Error(_(340));br()}return e=t.flags,e&65536?(t.flags=e&-65537|128,t):null;case 19:return K(X),null;case 4:return Nr(),null;case 10:return Ks(t.type._context),null;case 22:case 23:return cl(),null;case 24:return null;default:return null}}var Vn=!1,ve=!1,bf=typeof WeakSet=="function"?WeakSet:Set,$=null;function ur(e,t){var r=e.ref;if(r!==null)if(typeof r=="function")try{r(null)}catch(n){ee(e,t,n)}else r.current=null}function ds(e,t,r){try{r()}catch(n){ee(e,t,n)}}var yo=!1;function kf(e,t){if(Ki=da,e=Dc(),Bs(e)){if("selectionStart"in e)var r={start:e.selectionStart,end:e.selectionEnd};else e:{r=(r=e.ownerDocument)&&r.defaultView||window;var n=r.getSelection&&r.getSelection();if(n&&n.rangeCount!==0){r=n.anchorNode;var i=n.anchorOffset,s=n.focusNode;n=n.focusOffset;try{r.nodeType,s.nodeType}catch{r=null;break e}var l=0,o=-1,c=-1,u=0,v=0,f=e,y=null;t:for(;;){for(var x;f!==r||i!==0&&f.nodeType!==3||(o=l+i),f!==s||n!==0&&f.nodeType!==3||(c=l+n),f.nodeType===3&&(l+=f.nodeValue.length),(x=f.firstChild)!==null;)y=f,f=x;for(;;){if(f===e)break t;if(y===r&&++u===i&&(o=l),y===s&&++v===n&&(c=l),(x=f.nextSibling)!==null)break;f=y,y=f.parentNode}f=x}r=o===-1||c===-1?null:{start:o,end:c}}else r=null}r=r||{start:0,end:0}}else r=null;for(Yi={focusedElem:e,selectionRange:r},da=!1,$=t;$!==null;)if(t=$,e=t.child,(t.subtreeFlags&1028)!==0&&e!==null)e.return=t,$=e;else for(;$!==null;){t=$;try{var b=t.alternate;if(t.flags&1024)switch(t.tag){case 0:case 11:case 15:break;case 1:if(b!==null){var m=b.memoizedProps,S=b.memoizedState,h=t.stateNode,d=h.getSnapshotBeforeUpdate(t.elementType===t.type?m:Ve(t.type,m),S);h.__reactInternalSnapshotBeforeUpdate=d}break;case 3:var p=t.stateNode.containerInfo;p.nodeType===1?p.textContent="":p.nodeType===9&&p.documentElement&&p.removeChild(p.documentElement);break;case 5:case 6:case 4:case 17:break;default:throw Error(_(163))}}catch(w){ee(t,t.return,w)}if(e=t.sibling,e!==null){e.return=t.return,$=e;break}$=t.return}return b=yo,yo=!1,b}function tn(e,t,r){var n=t.updateQueue;if(n=n!==null?n.lastEffect:null,n!==null){var i=n=n.next;do{if((i.tag&e)===e){var s=i.destroy;i.destroy=void 0,s!==void 0&&ds(t,r,s)}i=i.next}while(i!==n)}}function Ma(e,t){if(t=t.updateQueue,t=t!==null?t.lastEffect:null,t!==null){var r=t=t.next;do{if((r.tag&e)===e){var n=r.create;r.destroy=n()}r=r.next}while(r!==t)}}function us(e){var t=e.ref;if(t!==null){var r=e.stateNode;switch(e.tag){case 5:e=r;break;default:e=r}typeof t=="function"?t(e):t.current=e}}function $d(e){var t=e.alternate;t!==null&&(e.alternate=null,$d(t)),e.child=null,e.deletions=null,e.sibling=null,e.tag===5&&(t=e.stateNode,t!==null&&(delete t[qe],delete t[mn],delete t[Ji],delete t[af],delete t[sf])),e.stateNode=null,e.return=null,e.dependencies=null,e.memoizedProps=null,e.memoizedState=null,e.pendingProps=null,e.stateNode=null,e.updateQueue=null}function Ad(e){return e.tag===5||e.tag===3||e.tag===4}function wo(e){e:for(;;){for(;e.sibling===null;){if(e.return===null||Ad(e.return))return null;e=e.return}for(e.sibling.return=e.return,e=e.sibling;e.tag!==5&&e.tag!==6&&e.tag!==18;){if(e.flags&2||e.child===null||e.tag===4)continue e;e.child.return=e,e=e.child}if(!(e.flags&2))return e.stateNode}}function ps(e,t,r){var n=e.tag;if(n===5||n===6)e=e.stateNode,t?r.nodeType===8?r.parentNode.insertBefore(e,t):r.insertBefore(e,t):(r.nodeType===8?(t=r.parentNode,t.insertBefore(e,r)):(t=r,t.appendChild(e)),r=r._reactRootContainer,r!=null||t.onclick!==null||(t.onclick=fa));else if(n!==4&&(e=e.child,e!==null))for(ps(e,t,r),e=e.sibling;e!==null;)ps(e,t,r),e=e.sibling}function fs(e,t,r){var n=e.tag;if(n===5||n===6)e=e.stateNode,t?r.insertBefore(e,t):r.appendChild(e);else if(n!==4&&(e=e.child,e!==null))for(fs(e,t,r),e=e.sibling;e!==null;)fs(e,t,r),e=e.sibling}var ue=null,He=!1;function gt(e,t,r){for(r=r.child;r!==null;)Ld(e,t,r),r=r.sibling}function Ld(e,t,r){if(et&&typeof et.onCommitFiberUnmount=="function")try{et.onCommitFiberUnmount(Ta,r)}catch{}switch(r.tag){case 5:ve||ur(r,t);case 6:var n=ue,i=He;ue=null,gt(e,t,r),ue=n,He=i,ue!==null&&(He?(e=ue,r=r.stateNode,e.nodeType===8?e.parentNode.removeChild(r):e.removeChild(r)):ue.removeChild(r.stateNode));break;case 18:ue!==null&&(He?(e=ue,r=r.stateNode,e.nodeType===8?fi(e.parentNode,r):e.nodeType===1&&fi(e,r),dn(e)):fi(ue,r.stateNode));break;case 4:n=ue,i=He,ue=r.stateNode.containerInfo,He=!0,gt(e,t,r),ue=n,He=i;break;case 0:case 11:case 14:case 15:if(!ve&&(n=r.updateQueue,n!==null&&(n=n.lastEffect,n!==null))){i=n=n.next;do{var s=i,l=s.destroy;s=s.tag,l!==void 0&&(s&2||s&4)&&ds(r,t,l),i=i.next}while(i!==n)}gt(e,t,r);break;case 1:if(!ve&&(ur(r,t),n=r.stateNode,typeof n.componentWillUnmount=="function"))try{n.props=r.memoizedProps,n.state=r.memoizedState,n.componentWillUnmount()}catch(o){ee(r,t,o)}gt(e,t,r);break;case 21:gt(e,t,r);break;case 22:r.mode&1?(ve=(n=ve)||r.memoizedState!==null,gt(e,t,r),ve=n):gt(e,t,r);break;default:gt(e,t,r)}}function jo(e){var t=e.updateQueue;if(t!==null){e.updateQueue=null;var r=e.stateNode;r===null&&(r=e.stateNode=new bf),t.forEach(function(n){var i=Tf.bind(null,e,n);r.has(n)||(r.add(n),n.then(i,i))})}}function We(e,t){var r=t.deletions;if(r!==null)for(var n=0;n<r.length;n++){var i=r[n];try{var s=e,l=t,o=l;e:for(;o!==null;){switch(o.tag){case 5:ue=o.stateNode,He=!1;break e;case 3:ue=o.stateNode.containerInfo,He=!0;break e;case 4:ue=o.stateNode.containerInfo,He=!0;break e}o=o.return}if(ue===null)throw Error(_(160));Ld(s,l,i),ue=null,He=!1;var c=i.alternate;c!==null&&(c.return=null),i.return=null}catch(u){ee(i,t,u)}}if(t.subtreeFlags&12854)for(t=t.child;t!==null;)Id(t,e),t=t.sibling}function Id(e,t){var r=e.alternate,n=e.flags;switch(e.tag){case 0:case 11:case 14:case 15:if(We(t,e),Je(e),n&4){try{tn(3,e,e.return),Ma(3,e)}catch(m){ee(e,e.return,m)}try{tn(5,e,e.return)}catch(m){ee(e,e.return,m)}}break;case 1:We(t,e),Je(e),n&512&&r!==null&&ur(r,r.return);break;case 5:if(We(t,e),Je(e),n&512&&r!==null&&ur(r,r.return),e.flags&32){var i=e.stateNode;try{sn(i,"")}catch(m){ee(e,e.return,m)}}if(n&4&&(i=e.stateNode,i!=null)){var s=e.memoizedProps,l=r!==null?r.memoizedProps:s,o=e.type,c=e.updateQueue;if(e.updateQueue=null,c!==null)try{o==="input"&&s.type==="radio"&&s.name!=null&&ic(i,s),Ii(o,l);var u=Ii(o,s);for(l=0;l<c.length;l+=2){var v=c[l],f=c[l+1];v==="style"?dc(i,f):v==="dangerouslySetInnerHTML"?oc(i,f):v==="children"?sn(i,f):Es(i,v,f,u)}switch(o){case"input":Ti(i,s);break;case"textarea":sc(i,s);break;case"select":var y=i._wrapperState.wasMultiple;i._wrapperState.wasMultiple=!!s.multiple;var x=s.value;x!=null?fr(i,!!s.multiple,x,!1):y!==!!s.multiple&&(s.defaultValue!=null?fr(i,!!s.multiple,s.defaultValue,!0):fr(i,!!s.multiple,s.multiple?[]:"",!1))}i[mn]=s}catch(m){ee(e,e.return,m)}}break;case 6:if(We(t,e),Je(e),n&4){if(e.stateNode===null)throw Error(_(162));i=e.stateNode,s=e.memoizedProps;try{i.nodeValue=s}catch(m){ee(e,e.return,m)}}break;case 3:if(We(t,e),Je(e),n&4&&r!==null&&r.memoizedState.isDehydrated)try{dn(t.containerInfo)}catch(m){ee(e,e.return,m)}break;case 4:We(t,e),Je(e);break;case 13:We(t,e),Je(e),i=e.child,i.flags&8192&&(s=i.memoizedState!==null,i.stateNode.isHidden=s,!s||i.alternate!==null&&i.alternate.memoizedState!==null||(ll=te())),n&4&&jo(e);break;case 22:if(v=r!==null&&r.memoizedState!==null,e.mode&1?(ve=(u=ve)||v,We(t,e),ve=u):We(t,e),Je(e),n&8192){if(u=e.memoizedState!==null,(e.stateNode.isHidden=u)&&!v&&e.mode&1)for($=e,v=e.child;v!==null;){for(f=$=v;$!==null;){switch(y=$,x=y.child,y.tag){case 0:case 11:case 14:case 15:tn(4,y,y.return);break;case 1:ur(y,y.return);var b=y.stateNode;if(typeof b.componentWillUnmount=="function"){n=y,r=y.return;try{t=n,b.props=t.memoizedProps,b.state=t.memoizedState,b.componentWillUnmount()}catch(m){ee(n,r,m)}}break;case 5:ur(y,y.return);break;case 22:if(y.memoizedState!==null){ko(f);continue}}x!==null?(x.return=y,$=x):ko(f)}v=v.sibling}e:for(v=null,f=e;;){if(f.tag===5){if(v===null){v=f;try{i=f.stateNode,u?(s=i.style,typeof s.setProperty=="function"?s.setProperty("display","none","important"):s.display="none"):(o=f.stateNode,c=f.memoizedProps.style,l=c!=null&&c.hasOwnProperty("display")?c.display:null,o.style.display=cc("display",l))}catch(m){ee(e,e.return,m)}}}else if(f.tag===6){if(v===null)try{f.stateNode.nodeValue=u?"":f.memoizedProps}catch(m){ee(e,e.return,m)}}else if((f.tag!==22&&f.tag!==23||f.memoizedState===null||f===e)&&f.child!==null){f.child.return=f,f=f.child;continue}if(f===e)break e;for(;f.sibling===null;){if(f.return===null||f.return===e)break e;v===f&&(v=null),f=f.return}v===f&&(v=null),f.sibling.return=f.return,f=f.sibling}}break;case 19:We(t,e),Je(e),n&4&&jo(e);break;case 21:break;default:We(t,e),Je(e)}}function Je(e){var t=e.flags;if(t&2){try{e:{for(var r=e.return;r!==null;){if(Ad(r)){var n=r;break e}r=r.return}throw Error(_(160))}switch(n.tag){case 5:var i=n.stateNode;n.flags&32&&(sn(i,""),n.flags&=-33);var s=wo(e);fs(e,s,i);break;case 3:case 4:var l=n.stateNode.containerInfo,o=wo(e);ps(e,o,l);break;default:throw Error(_(161))}}catch(c){ee(e,e.return,c)}e.flags&=-3}t&4096&&(e.flags&=-4097)}function Nf(e,t,r){$=e,Dd(e)}function Dd(e,t,r){for(var n=(e.mode&1)!==0;$!==null;){var i=$,s=i.child;if(i.tag===22&&n){var l=i.memoizedState!==null||Vn;if(!l){var o=i.alternate,c=o!==null&&o.memoizedState!==null||ve;o=Vn;var u=ve;if(Vn=l,(ve=c)&&!u)for($=i;$!==null;)l=$,c=l.child,l.tag===22&&l.memoizedState!==null?No(i):c!==null?(c.return=l,$=c):No(i);for(;s!==null;)$=s,Dd(s),s=s.sibling;$=i,Vn=o,ve=u}bo(e)}else i.subtreeFlags&8772&&s!==null?(s.return=i,$=s):bo(e)}}function bo(e){for(;$!==null;){var t=$;if(t.flags&8772){var r=t.alternate;try{if(t.flags&8772)switch(t.tag){case 0:case 11:case 15:ve||Ma(5,t);break;case 1:var n=t.stateNode;if(t.flags&4&&!ve)if(r===null)n.componentDidMount();else{var i=t.elementType===t.type?r.memoizedProps:Ve(t.type,r.memoizedProps);n.componentDidUpdate(i,r.memoizedState,n.__reactInternalSnapshotBeforeUpdate)}var s=t.updateQueue;s!==null&&io(t,s,n);break;case 3:var l=t.updateQueue;if(l!==null){if(r=null,t.child!==null)switch(t.child.tag){case 5:r=t.child.stateNode;break;case 1:r=t.child.stateNode}io(t,l,r)}break;case 5:var o=t.stateNode;if(r===null&&t.flags&4){r=o;var c=t.memoizedProps;switch(t.type){case"button":case"input":case"select":case"textarea":c.autoFocus&&r.focus();break;case"img":c.src&&(r.src=c.src)}}break;case 6:break;case 4:break;case 12:break;case 13:if(t.memoizedState===null){var u=t.alternate;if(u!==null){var v=u.memoizedState;if(v!==null){var f=v.dehydrated;f!==null&&dn(f)}}}break;case 19:case 17:case 21:case 22:case 23:case 25:break;default:throw Error(_(163))}ve||t.flags&512&&us(t)}catch(y){ee(t,t.return,y)}}if(t===e){$=null;break}if(r=t.sibling,r!==null){r.return=t.return,$=r;break}$=t.return}}function ko(e){for(;$!==null;){var t=$;if(t===e){$=null;break}var r=t.sibling;if(r!==null){r.return=t.return,$=r;break}$=t.return}}function No(e){for(;$!==null;){var t=$;try{switch(t.tag){case 0:case 11:case 15:var r=t.return;try{Ma(4,t)}catch(c){ee(t,r,c)}break;case 1:var n=t.stateNode;if(typeof n.componentDidMount=="function"){var i=t.return;try{n.componentDidMount()}catch(c){ee(t,i,c)}}var s=t.return;try{us(t)}catch(c){ee(t,s,c)}break;case 5:var l=t.return;try{us(t)}catch(c){ee(t,l,c)}}}catch(c){ee(t,t.return,c)}if(t===e){$=null;break}var o=t.sibling;if(o!==null){o.return=t.return,$=o;break}$=t.return}}var Sf=Math.ceil,Na=ht.ReactCurrentDispatcher,il=ht.ReactCurrentOwner,Me=ht.ReactCurrentBatchConfig,O=0,oe=null,ne=null,pe=0,Pe=0,pr=Lt(0),ie=0,jn=null,Gt=0,Ba=0,sl=0,rn=null,Se=null,ll=0,zr=1/0,it=null,Sa=!1,hs=null,Ft=null,Hn=!1,bt=null,za=0,nn=0,ms=null,ra=-1,na=0;function je(){return O&6?te():ra!==-1?ra:ra=te()}function _t(e){return e.mode&1?O&2&&pe!==0?pe&-pe:of.transition!==null?(na===0&&(na=bc()),na):(e=U,e!==0||(e=window.event,e=e===void 0?16:Fc(e.type)),e):1}function Ye(e,t,r,n){if(50<nn)throw nn=0,ms=null,Error(_(185));Sn(e,r,n),(!(O&2)||e!==oe)&&(e===oe&&(!(O&2)&&(Ba|=r),ie===4&&wt(e,pe)),Fe(e,n),r===1&&O===0&&!(t.mode&1)&&(zr=te()+500,Ia&&It()))}function Fe(e,t){var r=e.callbackNode;lp(e,t);var n=ca(e,e===oe?pe:0);if(n===0)r!==null&&Tl(r),e.callbackNode=null,e.callbackPriority=0;else if(t=n&-n,e.callbackPriority!==t){if(r!=null&&Tl(r),t===1)e.tag===0?lf(So.bind(null,e)):Yc(So.bind(null,e)),rf(function(){!(O&6)&&It()}),r=null;else{switch(kc(n)){case 1:r=Rs;break;case 4:r=wc;break;case 16:r=oa;break;case 536870912:r=jc;break;default:r=oa}r=Qd(r,Od.bind(null,e))}e.callbackPriority=t,e.callbackNode=r}}function Od(e,t){if(ra=-1,na=0,O&6)throw Error(_(327));var r=e.callbackNode;if(xr()&&e.callbackNode!==r)return null;var n=ca(e,e===oe?pe:0);if(n===0)return null;if(n&30||n&e.expiredLanes||t)t=Ca(e,n);else{t=n;var i=O;O|=2;var s=Bd();(oe!==e||pe!==t)&&(it=null,zr=te()+500,Vt(e,t));do try{Ef();break}catch(o){Md(e,o)}while(!0);Qs(),Na.current=s,O=i,ne!==null?t=0:(oe=null,pe=0,t=ie)}if(t!==0){if(t===2&&(i=Ui(e),i!==0&&(n=i,t=gs(e,i))),t===1)throw r=jn,Vt(e,0),wt(e,n),Fe(e,te()),r;if(t===6)wt(e,n);else{if(i=e.current.alternate,!(n&30)&&!zf(i)&&(t=Ca(e,n),t===2&&(s=Ui(e),s!==0&&(n=s,t=gs(e,s))),t===1))throw r=jn,Vt(e,0),wt(e,n),Fe(e,te()),r;switch(e.finishedWork=i,e.finishedLanes=n,t){case 0:case 1:throw Error(_(345));case 2:Mt(e,Se,it);break;case 3:if(wt(e,n),(n&130023424)===n&&(t=ll+500-te(),10<t)){if(ca(e,0)!==0)break;if(i=e.suspendedLanes,(i&n)!==n){je(),e.pingedLanes|=e.suspendedLanes&i;break}e.timeoutHandle=Xi(Mt.bind(null,e,Se,it),t);break}Mt(e,Se,it);break;case 4:if(wt(e,n),(n&4194240)===n)break;for(t=e.eventTimes,i=-1;0<n;){var l=31-Ke(n);s=1<<l,l=t[l],l>i&&(i=l),n&=~s}if(n=i,n=te()-n,n=(120>n?120:480>n?480:1080>n?1080:1920>n?1920:3e3>n?3e3:4320>n?4320:1960*Sf(n/1960))-n,10<n){e.timeoutHandle=Xi(Mt.bind(null,e,Se,it),n);break}Mt(e,Se,it);break;case 5:Mt(e,Se,it);break;default:throw Error(_(329))}}}return Fe(e,te()),e.callbackNode===r?Od.bind(null,e):null}function gs(e,t){var r=rn;return e.current.memoizedState.isDehydrated&&(Vt(e,t).flags|=256),e=Ca(e,t),e!==2&&(t=Se,Se=r,t!==null&&vs(t)),e}function vs(e){Se===null?Se=e:Se.push.apply(Se,e)}function zf(e){for(var t=e;;){if(t.flags&16384){var r=t.updateQueue;if(r!==null&&(r=r.stores,r!==null))for(var n=0;n<r.length;n++){var i=r[n],s=i.getSnapshot;i=i.value;try{if(!Ge(s(),i))return!1}catch{return!1}}}if(r=t.child,t.subtreeFlags&16384&&r!==null)r.return=t,t=r;else{if(t===e)break;for(;t.sibling===null;){if(t.return===null||t.return===e)return!0;t=t.return}t.sibling.return=t.return,t=t.sibling}}return!0}function wt(e,t){for(t&=~sl,t&=~Ba,e.suspendedLanes|=t,e.pingedLanes&=~t,e=e.expirationTimes;0<t;){var r=31-Ke(t),n=1<<r;e[r]=-1,t&=~n}}function So(e){if(O&6)throw Error(_(327));xr();var t=ca(e,0);if(!(t&1))return Fe(e,te()),null;var r=Ca(e,t);if(e.tag!==0&&r===2){var n=Ui(e);n!==0&&(t=n,r=gs(e,n))}if(r===1)throw r=jn,Vt(e,0),wt(e,t),Fe(e,te()),r;if(r===6)throw Error(_(345));return e.finishedWork=e.current.alternate,e.finishedLanes=t,Mt(e,Se,it),Fe(e,te()),null}function ol(e,t){var r=O;O|=1;try{return e(t)}finally{O=r,O===0&&(zr=te()+500,Ia&&It())}}function Xt(e){bt!==null&&bt.tag===0&&!(O&6)&&xr();var t=O;O|=1;var r=Me.transition,n=U;try{if(Me.transition=null,U=1,e)return e()}finally{U=n,Me.transition=r,O=t,!(O&6)&&It()}}function cl(){Pe=pr.current,K(pr)}function Vt(e,t){e.finishedWork=null,e.finishedLanes=0;var r=e.timeoutHandle;if(r!==-1&&(e.timeoutHandle=-1,tf(r)),ne!==null)for(r=ne.return;r!==null;){var n=r;switch(Ws(n),n.tag){case 1:n=n.type.childContextTypes,n!=null&&ha();break;case 3:Nr(),K(Ce),K(xe),Zs();break;case 5:Js(n);break;case 4:Nr();break;case 13:K(X);break;case 19:K(X);break;case 10:Ks(n.type._context);break;case 22:case 23:cl()}r=r.return}if(oe=e,ne=e=Pt(e.current,null),pe=Pe=t,ie=0,jn=null,sl=Ba=Gt=0,Se=rn=null,Ut!==null){for(t=0;t<Ut.length;t++)if(r=Ut[t],n=r.interleaved,n!==null){r.interleaved=null;var i=n.next,s=r.pending;if(s!==null){var l=s.next;s.next=i,n.next=l}r.pending=n}Ut=null}return e}function Md(e,t){do{var r=ne;try{if(Qs(),qn.current=ka,ba){for(var n=J.memoizedState;n!==null;){var i=n.queue;i!==null&&(i.pending=null),n=n.next}ba=!1}if(Yt=0,le=ae=J=null,en=!1,xn=0,il.current=null,r===null||r.return===null){ie=1,jn=t,ne=null;break}e:{var s=e,l=r.return,o=r,c=t;if(t=pe,o.flags|=32768,c!==null&&typeof c=="object"&&typeof c.then=="function"){var u=c,v=o,f=v.tag;if(!(v.mode&1)&&(f===0||f===11||f===15)){var y=v.alternate;y?(v.updateQueue=y.updateQueue,v.memoizedState=y.memoizedState,v.lanes=y.lanes):(v.updateQueue=null,v.memoizedState=null)}var x=po(l);if(x!==null){x.flags&=-257,fo(x,l,o,s,t),x.mode&1&&uo(s,u,t),t=x,c=u;var b=t.updateQueue;if(b===null){var m=new Set;m.add(c),t.updateQueue=m}else b.add(c);break e}else{if(!(t&1)){uo(s,u,t),dl();break e}c=Error(_(426))}}else if(G&&o.mode&1){var S=po(l);if(S!==null){!(S.flags&65536)&&(S.flags|=256),fo(S,l,o,s,t),Vs(Sr(c,o));break e}}s=c=Sr(c,o),ie!==4&&(ie=2),rn===null?rn=[s]:rn.push(s),s=l;do{switch(s.tag){case 3:s.flags|=65536,t&=-t,s.lanes|=t;var h=kd(s,c,t);ao(s,h);break e;case 1:o=c;var d=s.type,p=s.stateNode;if(!(s.flags&128)&&(typeof d.getDerivedStateFromError=="function"||p!==null&&typeof p.componentDidCatch=="function"&&(Ft===null||!Ft.has(p)))){s.flags|=65536,t&=-t,s.lanes|=t;var w=Nd(s,o,t);ao(s,w);break e}}s=s.return}while(s!==null)}Wd(r)}catch(k){t=k,ne===r&&r!==null&&(ne=r=r.return);continue}break}while(!0)}function Bd(){var e=Na.current;return Na.current=ka,e===null?ka:e}function dl(){(ie===0||ie===3||ie===2)&&(ie=4),oe===null||!(Gt&268435455)&&!(Ba&268435455)||wt(oe,pe)}function Ca(e,t){var r=O;O|=2;var n=Bd();(oe!==e||pe!==t)&&(it=null,Vt(e,t));do try{Cf();break}catch(i){Md(e,i)}while(!0);if(Qs(),O=r,Na.current=n,ne!==null)throw Error(_(261));return oe=null,pe=0,ie}function Cf(){for(;ne!==null;)Ud(ne)}function Ef(){for(;ne!==null&&!Zu();)Ud(ne)}function Ud(e){var t=Hd(e.alternate,e,Pe);e.memoizedProps=e.pendingProps,t===null?Wd(e):ne=t,il.current=null}function Wd(e){var t=e;do{var r=t.alternate;if(e=t.return,t.flags&32768){if(r=jf(r,t),r!==null){r.flags&=32767,ne=r;return}if(e!==null)e.flags|=32768,e.subtreeFlags=0,e.deletions=null;else{ie=6,ne=null;return}}else if(r=wf(r,t,Pe),r!==null){ne=r;return}if(t=t.sibling,t!==null){ne=t;return}ne=t=e}while(t!==null);ie===0&&(ie=5)}function Mt(e,t,r){var n=U,i=Me.transition;try{Me.transition=null,U=1,Ff(e,t,r,n)}finally{Me.transition=i,U=n}return null}function Ff(e,t,r,n){do xr();while(bt!==null);if(O&6)throw Error(_(327));r=e.finishedWork;var i=e.finishedLanes;if(r===null)return null;if(e.finishedWork=null,e.finishedLanes=0,r===e.current)throw Error(_(177));e.callbackNode=null,e.callbackPriority=0;var s=r.lanes|r.childLanes;if(op(e,s),e===oe&&(ne=oe=null,pe=0),!(r.subtreeFlags&2064)&&!(r.flags&2064)||Hn||(Hn=!0,Qd(oa,function(){return xr(),null})),s=(r.flags&15990)!==0,r.subtreeFlags&15990||s){s=Me.transition,Me.transition=null;var l=U;U=1;var o=O;O|=4,il.current=null,kf(e,r),Id(r,e),Yp(Yi),da=!!Ki,Yi=Ki=null,e.current=r,Nf(r),qu(),O=o,U=l,Me.transition=s}else e.current=r;if(Hn&&(Hn=!1,bt=e,za=i),s=e.pendingLanes,s===0&&(Ft=null),rp(r.stateNode),Fe(e,te()),t!==null)for(n=e.onRecoverableError,r=0;r<t.length;r++)i=t[r],n(i.value,{componentStack:i.stack,digest:i.digest});if(Sa)throw Sa=!1,e=hs,hs=null,e;return za&1&&e.tag!==0&&xr(),s=e.pendingLanes,s&1?e===ms?nn++:(nn=0,ms=e):nn=0,It(),null}function xr(){if(bt!==null){var e=kc(za),t=Me.transition,r=U;try{if(Me.transition=null,U=16>e?16:e,bt===null)var n=!1;else{if(e=bt,bt=null,za=0,O&6)throw Error(_(331));var i=O;for(O|=4,$=e.current;$!==null;){var s=$,l=s.child;if($.flags&16){var o=s.deletions;if(o!==null){for(var c=0;c<o.length;c++){var u=o[c];for($=u;$!==null;){var v=$;switch(v.tag){case 0:case 11:case 15:tn(8,v,s)}var f=v.child;if(f!==null)f.return=v,$=f;else for(;$!==null;){v=$;var y=v.sibling,x=v.return;if($d(v),v===u){$=null;break}if(y!==null){y.return=x,$=y;break}$=x}}}var b=s.alternate;if(b!==null){var m=b.child;if(m!==null){b.child=null;do{var S=m.sibling;m.sibling=null,m=S}while(m!==null)}}$=s}}if(s.subtreeFlags&2064&&l!==null)l.return=s,$=l;else e:for(;$!==null;){if(s=$,s.flags&2048)switch(s.tag){case 0:case 11:case 15:tn(9,s,s.return)}var h=s.sibling;if(h!==null){h.return=s.return,$=h;break e}$=s.return}}var d=e.current;for($=d;$!==null;){l=$;var p=l.child;if(l.subtreeFlags&2064&&p!==null)p.return=l,$=p;else e:for(l=d;$!==null;){if(o=$,o.flags&2048)try{switch(o.tag){case 0:case 11:case 15:Ma(9,o)}}catch(k){ee(o,o.return,k)}if(o===l){$=null;break e}var w=o.sibling;if(w!==null){w.return=o.return,$=w;break e}$=o.return}}if(O=i,It(),et&&typeof et.onPostCommitFiberRoot=="function")try{et.onPostCommitFiberRoot(Ta,e)}catch{}n=!0}return n}finally{U=r,Me.transition=t}}return!1}function zo(e,t,r){t=Sr(r,t),t=kd(e,t,1),e=Et(e,t,1),t=je(),e!==null&&(Sn(e,1,t),Fe(e,t))}function ee(e,t,r){if(e.tag===3)zo(e,e,r);else for(;t!==null;){if(t.tag===3){zo(t,e,r);break}else if(t.tag===1){var n=t.stateNode;if(typeof t.type.getDerivedStateFromError=="function"||typeof n.componentDidCatch=="function"&&(Ft===null||!Ft.has(n))){e=Sr(r,e),e=Nd(t,e,1),t=Et(t,e,1),e=je(),t!==null&&(Sn(t,1,e),Fe(t,e));break}}t=t.return}}function _f(e,t,r){var n=e.pingCache;n!==null&&n.delete(t),t=je(),e.pingedLanes|=e.suspendedLanes&r,oe===e&&(pe&r)===r&&(ie===4||ie===3&&(pe&130023424)===pe&&500>te()-ll?Vt(e,0):sl|=r),Fe(e,t)}function Vd(e,t){t===0&&(e.mode&1?(t=An,An<<=1,!(An&130023424)&&(An=4194304)):t=1);var r=je();e=pt(e,t),e!==null&&(Sn(e,t,r),Fe(e,r))}function Pf(e){var t=e.memoizedState,r=0;t!==null&&(r=t.retryLane),Vd(e,r)}function Tf(e,t){var r=0;switch(e.tag){case 13:var n=e.stateNode,i=e.memoizedState;i!==null&&(r=i.retryLane);break;case 19:n=e.stateNode;break;default:throw Error(_(314))}n!==null&&n.delete(t),Vd(e,r)}var Hd;Hd=function(e,t,r){if(e!==null)if(e.memoizedProps!==t.pendingProps||Ce.current)ze=!0;else{if(!(e.lanes&r)&&!(t.flags&128))return ze=!1,yf(e,t,r);ze=!!(e.flags&131072)}else ze=!1,G&&t.flags&1048576&&Gc(t,va,t.index);switch(t.lanes=0,t.tag){case 2:var n=t.type;ta(e,t),e=t.pendingProps;var i=jr(t,xe.current);vr(t,r),i=el(null,t,n,e,i,r);var s=tl();return t.flags|=1,typeof i=="object"&&i!==null&&typeof i.render=="function"&&i.$$typeof===void 0?(t.tag=1,t.memoizedState=null,t.updateQueue=null,Ee(n)?(s=!0,ma(t)):s=!1,t.memoizedState=i.state!==null&&i.state!==void 0?i.state:null,Gs(t),i.updater=Oa,t.stateNode=i,i._reactInternals=t,ns(t,n,e,r),t=ss(null,t,n,!0,s,r)):(t.tag=0,G&&s&&Us(t),we(null,t,i,r),t=t.child),t;case 16:n=t.elementType;e:{switch(ta(e,t),e=t.pendingProps,i=n._init,n=i(n._payload),t.type=n,i=t.tag=$f(n),e=Ve(n,e),i){case 0:t=is(null,t,n,e,r);break e;case 1:t=go(null,t,n,e,r);break e;case 11:t=ho(null,t,n,e,r);break e;case 14:t=mo(null,t,n,Ve(n.type,e),r);break e}throw Error(_(306,n,""))}return t;case 0:return n=t.type,i=t.pendingProps,i=t.elementType===n?i:Ve(n,i),is(e,t,n,i,r);case 1:return n=t.type,i=t.pendingProps,i=t.elementType===n?i:Ve(n,i),go(e,t,n,i,r);case 3:e:{if(Ed(t),e===null)throw Error(_(387));n=t.pendingProps,s=t.memoizedState,i=s.element,td(e,t),wa(t,n,null,r);var l=t.memoizedState;if(n=l.element,s.isDehydrated)if(s={element:n,isDehydrated:!1,cache:l.cache,pendingSuspenseBoundaries:l.pendingSuspenseBoundaries,transitions:l.transitions},t.updateQueue.baseState=s,t.memoizedState=s,t.flags&256){i=Sr(Error(_(423)),t),t=vo(e,t,n,r,i);break e}else if(n!==i){i=Sr(Error(_(424)),t),t=vo(e,t,n,r,i);break e}else for(Te=Ct(t.stateNode.containerInfo.firstChild),Re=t,G=!0,Qe=null,r=qc(t,null,n,r),t.child=r;r;)r.flags=r.flags&-3|4096,r=r.sibling;else{if(br(),n===i){t=ft(e,t,r);break e}we(e,t,n,r)}t=t.child}return t;case 5:return rd(t),e===null&&es(t),n=t.type,i=t.pendingProps,s=e!==null?e.memoizedProps:null,l=i.children,Gi(n,i)?l=null:s!==null&&Gi(n,s)&&(t.flags|=32),Cd(e,t),we(e,t,l,r),t.child;case 6:return e===null&&es(t),null;case 13:return Fd(e,t,r);case 4:return Xs(t,t.stateNode.containerInfo),n=t.pendingProps,e===null?t.child=kr(t,null,n,r):we(e,t,n,r),t.child;case 11:return n=t.type,i=t.pendingProps,i=t.elementType===n?i:Ve(n,i),ho(e,t,n,i,r);case 7:return we(e,t,t.pendingProps,r),t.child;case 8:return we(e,t,t.pendingProps.children,r),t.child;case 12:return we(e,t,t.pendingProps.children,r),t.child;case 10:e:{if(n=t.type._context,i=t.pendingProps,s=t.memoizedProps,l=i.value,H(xa,n._currentValue),n._currentValue=l,s!==null)if(Ge(s.value,l)){if(s.children===i.children&&!Ce.current){t=ft(e,t,r);break e}}else for(s=t.child,s!==null&&(s.return=t);s!==null;){var o=s.dependencies;if(o!==null){l=s.child;for(var c=o.firstContext;c!==null;){if(c.context===n){if(s.tag===1){c=ct(-1,r&-r),c.tag=2;var u=s.updateQueue;if(u!==null){u=u.shared;var v=u.pending;v===null?c.next=c:(c.next=v.next,v.next=c),u.pending=c}}s.lanes|=r,c=s.alternate,c!==null&&(c.lanes|=r),ts(s.return,r,t),o.lanes|=r;break}c=c.next}}else if(s.tag===10)l=s.type===t.type?null:s.child;else if(s.tag===18){if(l=s.return,l===null)throw Error(_(341));l.lanes|=r,o=l.alternate,o!==null&&(o.lanes|=r),ts(l,r,t),l=s.sibling}else l=s.child;if(l!==null)l.return=s;else for(l=s;l!==null;){if(l===t){l=null;break}if(s=l.sibling,s!==null){s.return=l.return,l=s;break}l=l.return}s=l}we(e,t,i.children,r),t=t.child}return t;case 9:return i=t.type,n=t.pendingProps.children,vr(t,r),i=Be(i),n=n(i),t.flags|=1,we(e,t,n,r),t.child;case 14:return n=t.type,i=Ve(n,t.pendingProps),i=Ve(n.type,i),mo(e,t,n,i,r);case 15:return Sd(e,t,t.type,t.pendingProps,r);case 17:return n=t.type,i=t.pendingProps,i=t.elementType===n?i:Ve(n,i),ta(e,t),t.tag=1,Ee(n)?(e=!0,ma(t)):e=!1,vr(t,r),bd(t,n,i),ns(t,n,i,r),ss(null,t,n,!0,e,r);case 19:return _d(e,t,r);case 22:return zd(e,t,r)}throw Error(_(156,t.tag))};function Qd(e,t){return yc(e,t)}function Rf(e,t,r,n){this.tag=e,this.key=r,this.sibling=this.child=this.return=this.stateNode=this.type=this.elementType=null,this.index=0,this.ref=null,this.pendingProps=t,this.dependencies=this.memoizedState=this.updateQueue=this.memoizedProps=null,this.mode=n,this.subtreeFlags=this.flags=0,this.deletions=null,this.childLanes=this.lanes=0,this.alternate=null}function Oe(e,t,r,n){return new Rf(e,t,r,n)}function ul(e){return e=e.prototype,!(!e||!e.isReactComponent)}function $f(e){if(typeof e=="function")return ul(e)?1:0;if(e!=null){if(e=e.$$typeof,e===_s)return 11;if(e===Ps)return 14}return 2}function Pt(e,t){var r=e.alternate;return r===null?(r=Oe(e.tag,t,e.key,e.mode),r.elementType=e.elementType,r.type=e.type,r.stateNode=e.stateNode,r.alternate=e,e.alternate=r):(r.pendingProps=t,r.type=e.type,r.flags=0,r.subtreeFlags=0,r.deletions=null),r.flags=e.flags&14680064,r.childLanes=e.childLanes,r.lanes=e.lanes,r.child=e.child,r.memoizedProps=e.memoizedProps,r.memoizedState=e.memoizedState,r.updateQueue=e.updateQueue,t=e.dependencies,r.dependencies=t===null?null:{lanes:t.lanes,firstContext:t.firstContext},r.sibling=e.sibling,r.index=e.index,r.ref=e.ref,r}function aa(e,t,r,n,i,s){var l=2;if(n=e,typeof e=="function")ul(e)&&(l=1);else if(typeof e=="string")l=5;else e:switch(e){case rr:return Ht(r.children,i,s,t);case Fs:l=8,i|=8;break;case Ci:return e=Oe(12,r,t,i|2),e.elementType=Ci,e.lanes=s,e;case Ei:return e=Oe(13,r,t,i),e.elementType=Ei,e.lanes=s,e;case Fi:return e=Oe(19,r,t,i),e.elementType=Fi,e.lanes=s,e;case rc:return Ua(r,i,s,t);default:if(typeof e=="object"&&e!==null)switch(e.$$typeof){case ec:l=10;break e;case tc:l=9;break e;case _s:l=11;break e;case Ps:l=14;break e;case vt:l=16,n=null;break e}throw Error(_(130,e==null?e:typeof e,""))}return t=Oe(l,r,t,i),t.elementType=e,t.type=n,t.lanes=s,t}function Ht(e,t,r,n){return e=Oe(7,e,n,t),e.lanes=r,e}function Ua(e,t,r,n){return e=Oe(22,e,n,t),e.elementType=rc,e.lanes=r,e.stateNode={isHidden:!1},e}function ji(e,t,r){return e=Oe(6,e,null,t),e.lanes=r,e}function bi(e,t,r){return t=Oe(4,e.children!==null?e.children:[],e.key,t),t.lanes=r,t.stateNode={containerInfo:e.containerInfo,pendingChildren:null,implementation:e.implementation},t}function Af(e,t,r,n,i){this.tag=t,this.containerInfo=e,this.finishedWork=this.pingCache=this.current=this.pendingChildren=null,this.timeoutHandle=-1,this.callbackNode=this.pendingContext=this.context=null,this.callbackPriority=0,this.eventTimes=ri(0),this.expirationTimes=ri(-1),this.entangledLanes=this.finishedLanes=this.mutableReadLanes=this.expiredLanes=this.pingedLanes=this.suspendedLanes=this.pendingLanes=0,this.entanglements=ri(0),this.identifierPrefix=n,this.onRecoverableError=i,this.mutableSourceEagerHydrationData=null}function pl(e,t,r,n,i,s,l,o,c){return e=new Af(e,t,r,o,c),t===1?(t=1,s===!0&&(t|=8)):t=0,s=Oe(3,null,null,t),e.current=s,s.stateNode=e,s.memoizedState={element:n,isDehydrated:r,cache:null,transitions:null,pendingSuspenseBoundaries:null},Gs(s),e}function Lf(e,t,r){var n=3<arguments.length&&arguments[3]!==void 0?arguments[3]:null;return{$$typeof:tr,key:n==null?null:""+n,children:e,containerInfo:t,implementation:r}}function Kd(e){if(!e)return $t;e=e._reactInternals;e:{if(Zt(e)!==e||e.tag!==1)throw Error(_(170));var t=e;do{switch(t.tag){case 3:t=t.stateNode.context;break e;case 1:if(Ee(t.type)){t=t.stateNode.__reactInternalMemoizedMergedChildContext;break e}}t=t.return}while(t!==null);throw Error(_(171))}if(e.tag===1){var r=e.type;if(Ee(r))return Kc(e,r,t)}return t}function Yd(e,t,r,n,i,s,l,o,c){return e=pl(r,n,!0,e,i,s,l,o,c),e.context=Kd(null),r=e.current,n=je(),i=_t(r),s=ct(n,i),s.callback=t??null,Et(r,s,i),e.current.lanes=i,Sn(e,i,n),Fe(e,n),e}function Wa(e,t,r,n){var i=t.current,s=je(),l=_t(i);return r=Kd(r),t.context===null?t.context=r:t.pendingContext=r,t=ct(s,l),t.payload={element:e},n=n===void 0?null:n,n!==null&&(t.callback=n),e=Et(i,t,l),e!==null&&(Ye(e,i,l,s),Zn(e,i,l)),l}function Ea(e){if(e=e.current,!e.child)return null;switch(e.child.tag){case 5:return e.child.stateNode;default:return e.child.stateNode}}function Co(e,t){if(e=e.memoizedState,e!==null&&e.dehydrated!==null){var r=e.retryLane;e.retryLane=r!==0&&r<t?r:t}}function fl(e,t){Co(e,t),(e=e.alternate)&&Co(e,t)}function If(){return null}var Gd=typeof reportError=="function"?reportError:function(e){console.error(e)};function hl(e){this._internalRoot=e}Va.prototype.render=hl.prototype.render=function(e){var t=this._internalRoot;if(t===null)throw Error(_(409));Wa(e,t,null,null)};Va.prototype.unmount=hl.prototype.unmount=function(){var e=this._internalRoot;if(e!==null){this._internalRoot=null;var t=e.containerInfo;Xt(function(){Wa(null,e,null,null)}),t[ut]=null}};function Va(e){this._internalRoot=e}Va.prototype.unstable_scheduleHydration=function(e){if(e){var t=zc();e={blockedOn:null,target:e,priority:t};for(var r=0;r<yt.length&&t!==0&&t<yt[r].priority;r++);yt.splice(r,0,e),r===0&&Ec(e)}};function ml(e){return!(!e||e.nodeType!==1&&e.nodeType!==9&&e.nodeType!==11)}function Ha(e){return!(!e||e.nodeType!==1&&e.nodeType!==9&&e.nodeType!==11&&(e.nodeType!==8||e.nodeValue!==" react-mount-point-unstable "))}function Eo(){}function Df(e,t,r,n,i){if(i){if(typeof n=="function"){var s=n;n=function(){var u=Ea(l);s.call(u)}}var l=Yd(t,n,e,0,null,!1,!1,"",Eo);return e._reactRootContainer=l,e[ut]=l.current,fn(e.nodeType===8?e.parentNode:e),Xt(),l}for(;i=e.lastChild;)e.removeChild(i);if(typeof n=="function"){var o=n;n=function(){var u=Ea(c);o.call(u)}}var c=pl(e,0,!1,null,null,!1,!1,"",Eo);return e._reactRootContainer=c,e[ut]=c.current,fn(e.nodeType===8?e.parentNode:e),Xt(function(){Wa(t,c,r,n)}),c}function Qa(e,t,r,n,i){var s=r._reactRootContainer;if(s){var l=s;if(typeof i=="function"){var o=i;i=function(){var c=Ea(l);o.call(c)}}Wa(t,l,e,i)}else l=Df(r,t,e,i,n);return Ea(l)}Nc=function(e){switch(e.tag){case 3:var t=e.stateNode;if(t.current.memoizedState.isDehydrated){var r=Kr(t.pendingLanes);r!==0&&($s(t,r|1),Fe(t,te()),!(O&6)&&(zr=te()+500,It()))}break;case 13:Xt(function(){var n=pt(e,1);if(n!==null){var i=je();Ye(n,e,1,i)}}),fl(e,1)}};As=function(e){if(e.tag===13){var t=pt(e,134217728);if(t!==null){var r=je();Ye(t,e,134217728,r)}fl(e,134217728)}};Sc=function(e){if(e.tag===13){var t=_t(e),r=pt(e,t);if(r!==null){var n=je();Ye(r,e,t,n)}fl(e,t)}};zc=function(){return U};Cc=function(e,t){var r=U;try{return U=e,t()}finally{U=r}};Oi=function(e,t,r){switch(t){case"input":if(Ti(e,r),t=r.name,r.type==="radio"&&t!=null){for(r=e;r.parentNode;)r=r.parentNode;for(r=r.querySelectorAll("input[name="+JSON.stringify(""+t)+'][type="radio"]'),t=0;t<r.length;t++){var n=r[t];if(n!==e&&n.form===e.form){var i=La(n);if(!i)throw Error(_(90));ac(n),Ti(n,i)}}}break;case"textarea":sc(e,r);break;case"select":t=r.value,t!=null&&fr(e,!!r.multiple,t,!1)}};fc=ol;hc=Xt;var Of={usingClientEntryPoint:!1,Events:[Cn,sr,La,uc,pc,ol]},Wr={findFiberByHostInstance:Bt,bundleType:0,version:"18.3.1",rendererPackageName:"react-dom"},Mf={bundleType:Wr.bundleType,version:Wr.version,rendererPackageName:Wr.rendererPackageName,rendererConfig:Wr.rendererConfig,overrideHookState:null,overrideHookStateDeletePath:null,overrideHookStateRenamePath:null,overrideProps:null,overridePropsDeletePath:null,overridePropsRenamePath:null,setErrorHandler:null,setSuspenseHandler:null,scheduleUpdate:null,currentDispatcherRef:ht.ReactCurrentDispatcher,findHostInstanceByFiber:function(e){return e=vc(e),e===null?null:e.stateNode},findFiberByHostInstance:Wr.findFiberByHostInstance||If,findHostInstancesForRefresh:null,scheduleRefresh:null,scheduleRoot:null,setRefreshHandler:null,getCurrentFiber:null,reconcilerVersion:"18.3.1-next-f1338f8080-20240426"};if(typeof __REACT_DEVTOOLS_GLOBAL_HOOK__<"u"){var Qn=__REACT_DEVTOOLS_GLOBAL_HOOK__;if(!Qn.isDisabled&&Qn.supportsFiber)try{Ta=Qn.inject(Mf),et=Qn}catch{}}Ae.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED=Of;Ae.createPortal=function(e,t){var r=2<arguments.length&&arguments[2]!==void 0?arguments[2]:null;if(!ml(t))throw Error(_(200));return Lf(e,t,null,r)};Ae.createRoot=function(e,t){if(!ml(e))throw Error(_(299));var r=!1,n="",i=Gd;return t!=null&&(t.unstable_strictMode===!0&&(r=!0),t.identifierPrefix!==void 0&&(n=t.identifierPrefix),t.onRecoverableError!==void 0&&(i=t.onRecoverableError)),t=pl(e,1,!1,null,null,r,!1,n,i),e[ut]=t.current,fn(e.nodeType===8?e.parentNode:e),new hl(t)};Ae.findDOMNode=function(e){if(e==null)return null;if(e.nodeType===1)return e;var t=e._reactInternals;if(t===void 0)throw typeof e.render=="function"?Error(_(188)):(e=Object.keys(e).join(","),Error(_(268,e)));return e=vc(t),e=e===null?null:e.stateNode,e};Ae.flushSync=function(e){return Xt(e)};Ae.hydrate=function(e,t,r){if(!Ha(t))throw Error(_(200));return Qa(null,e,t,!0,r)};Ae.hydrateRoot=function(e,t,r){if(!ml(e))throw Error(_(405));var n=r!=null&&r.hydratedSources||null,i=!1,s="",l=Gd;if(r!=null&&(r.unstable_strictMode===!0&&(i=!0),r.identifierPrefix!==void 0&&(s=r.identifierPrefix),r.onRecoverableError!==void 0&&(l=r.onRecoverableError)),t=Yd(t,null,e,1,r??null,i,!1,s,l),e[ut]=t.current,fn(e),n)for(e=0;e<n.length;e++)r=n[e],i=r._getVersion,i=i(r._source),t.mutableSourceEagerHydrationData==null?t.mutableSourceEagerHydrationData=[r,i]:t.mutableSourceEagerHydrationData.push(r,i);return new Va(t)};Ae.render=function(e,t,r){if(!Ha(t))throw Error(_(200));return Qa(null,e,t,!1,r)};Ae.unmountComponentAtNode=function(e){if(!Ha(e))throw Error(_(40));return e._reactRootContainer?(Xt(function(){Qa(null,null,e,!1,function(){e._reactRootContainer=null,e[ut]=null})}),!0):!1};Ae.unstable_batchedUpdates=ol;Ae.unstable_renderSubtreeIntoContainer=function(e,t,r,n){if(!Ha(r))throw Error(_(200));if(e==null||e._reactInternals===void 0)throw Error(_(38));return Qa(e,t,r,!1,n)};Ae.version="18.3.1-next-f1338f8080-20240426";function Xd(){if(!(typeof __REACT_DEVTOOLS_GLOBAL_HOOK__>"u"||typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE!="function"))try{__REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(Xd)}catch(e){console.error(e)}}Xd(),Xo.exports=Ae;var Bf=Xo.exports,Fo=Bf;Si.createRoot=Fo.createRoot,Si.hydrateRoot=Fo.hydrateRoot;/**
 * @remix-run/router v1.23.2
 *
 * Copyright (c) Remix Software Inc.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE.md file in the root directory of this source tree.
 *
 * @license MIT
 */function bn(){return bn=Object.assign?Object.assign.bind():function(e){for(var t=1;t<arguments.length;t++){var r=arguments[t];for(var n in r)Object.prototype.hasOwnProperty.call(r,n)&&(e[n]=r[n])}return e},bn.apply(this,arguments)}var kt;(function(e){e.Pop="POP",e.Push="PUSH",e.Replace="REPLACE"})(kt||(kt={}));const _o="popstate";function Uf(e){e===void 0&&(e={});function t(n,i){let{pathname:s,search:l,hash:o}=n.location;return xs("",{pathname:s,search:l,hash:o},i.state&&i.state.usr||null,i.state&&i.state.key||"default")}function r(n,i){return typeof i=="string"?i:Fa(i)}return Vf(t,r,null,e)}function Z(e,t){if(e===!1||e===null||typeof e>"u")throw new Error(t)}function gl(e,t){if(!e){typeof console<"u"&&console.warn(t);try{throw new Error(t)}catch{}}}function Wf(){return Math.random().toString(36).substr(2,8)}function Po(e,t){return{usr:e.state,key:e.key,idx:t}}function xs(e,t,r,n){return r===void 0&&(r=null),bn({pathname:typeof e=="string"?e:e.pathname,search:"",hash:""},typeof t=="string"?Pr(t):t,{state:r,key:t&&t.key||n||Wf()})}function Fa(e){let{pathname:t="/",search:r="",hash:n=""}=e;return r&&r!=="?"&&(t+=r.charAt(0)==="?"?r:"?"+r),n&&n!=="#"&&(t+=n.charAt(0)==="#"?n:"#"+n),t}function Pr(e){let t={};if(e){let r=e.indexOf("#");r>=0&&(t.hash=e.substr(r),e=e.substr(0,r));let n=e.indexOf("?");n>=0&&(t.search=e.substr(n),e=e.substr(0,n)),e&&(t.pathname=e)}return t}function Vf(e,t,r,n){n===void 0&&(n={});let{window:i=document.defaultView,v5Compat:s=!1}=n,l=i.history,o=kt.Pop,c=null,u=v();u==null&&(u=0,l.replaceState(bn({},l.state,{idx:u}),""));function v(){return(l.state||{idx:null}).idx}function f(){o=kt.Pop;let S=v(),h=S==null?null:S-u;u=S,c&&c({action:o,location:m.location,delta:h})}function y(S,h){o=kt.Push;let d=xs(m.location,S,h);u=v()+1;let p=Po(d,u),w=m.createHref(d);try{l.pushState(p,"",w)}catch(k){if(k instanceof DOMException&&k.name==="DataCloneError")throw k;i.location.assign(w)}s&&c&&c({action:o,location:m.location,delta:1})}function x(S,h){o=kt.Replace;let d=xs(m.location,S,h);u=v();let p=Po(d,u),w=m.createHref(d);l.replaceState(p,"",w),s&&c&&c({action:o,location:m.location,delta:0})}function b(S){let h=i.location.origin!=="null"?i.location.origin:i.location.href,d=typeof S=="string"?S:Fa(S);return d=d.replace(/ $/,"%20"),Z(h,"No window.location.(origin|href) available to create URL for href: "+d),new URL(d,h)}let m={get action(){return o},get location(){return e(i,l)},listen(S){if(c)throw new Error("A history only accepts one active listener");return i.addEventListener(_o,f),c=S,()=>{i.removeEventListener(_o,f),c=null}},createHref(S){return t(i,S)},createURL:b,encodeLocation(S){let h=b(S);return{pathname:h.pathname,search:h.search,hash:h.hash}},push:y,replace:x,go(S){return l.go(S)}};return m}var To;(function(e){e.data="data",e.deferred="deferred",e.redirect="redirect",e.error="error"})(To||(To={}));function Hf(e,t,r){return r===void 0&&(r="/"),Qf(e,t,r)}function Qf(e,t,r,n){let i=typeof t=="string"?Pr(t):t,s=Cr(i.pathname||"/",r);if(s==null)return null;let l=Jd(e);Kf(l);let o=null;for(let c=0;o==null&&c<l.length;++c){let u=ah(s);o=rh(l[c],u)}return o}function Jd(e,t,r,n){t===void 0&&(t=[]),r===void 0&&(r=[]),n===void 0&&(n="");let i=(s,l,o)=>{let c={relativePath:o===void 0?s.path||"":o,caseSensitive:s.caseSensitive===!0,childrenIndex:l,route:s};c.relativePath.startsWith("/")&&(Z(c.relativePath.startsWith(n),'Absolute route path "'+c.relativePath+'" nested under path '+('"'+n+'" is not valid. An absolute child route path ')+"must start with the combined path of all its parent routes."),c.relativePath=c.relativePath.slice(n.length));let u=Tt([n,c.relativePath]),v=r.concat(c);s.children&&s.children.length>0&&(Z(s.index!==!0,"Index routes must not have child routes. Please remove "+('all child routes from route path "'+u+'".')),Jd(s.children,t,v,u)),!(s.path==null&&!s.index)&&t.push({path:u,score:eh(u,s.index),routesMeta:v})};return e.forEach((s,l)=>{var o;if(s.path===""||!((o=s.path)!=null&&o.includes("?")))i(s,l);else for(let c of Zd(s.path))i(s,l,c)}),t}function Zd(e){let t=e.split("/");if(t.length===0)return[];let[r,...n]=t,i=r.endsWith("?"),s=r.replace(/\?$/,"");if(n.length===0)return i?[s,""]:[s];let l=Zd(n.join("/")),o=[];return o.push(...l.map(c=>c===""?s:[s,c].join("/"))),i&&o.push(...l),o.map(c=>e.startsWith("/")&&c===""?"/":c)}function Kf(e){e.sort((t,r)=>t.score!==r.score?r.score-t.score:th(t.routesMeta.map(n=>n.childrenIndex),r.routesMeta.map(n=>n.childrenIndex)))}const Yf=/^:[\w-]+$/,Gf=3,Xf=2,Jf=1,Zf=10,qf=-2,Ro=e=>e==="*";function eh(e,t){let r=e.split("/"),n=r.length;return r.some(Ro)&&(n+=qf),t&&(n+=Xf),r.filter(i=>!Ro(i)).reduce((i,s)=>i+(Yf.test(s)?Gf:s===""?Jf:Zf),n)}function th(e,t){return e.length===t.length&&e.slice(0,-1).every((n,i)=>n===t[i])?e[e.length-1]-t[t.length-1]:0}function rh(e,t,r){let{routesMeta:n}=e,i={},s="/",l=[];for(let o=0;o<n.length;++o){let c=n[o],u=o===n.length-1,v=s==="/"?t:t.slice(s.length)||"/",f=ys({path:c.relativePath,caseSensitive:c.caseSensitive,end:u},v),y=c.route;if(!f)return null;Object.assign(i,f.params),l.push({params:i,pathname:Tt([s,f.pathname]),pathnameBase:ch(Tt([s,f.pathnameBase])),route:y}),f.pathnameBase!=="/"&&(s=Tt([s,f.pathnameBase]))}return l}function ys(e,t){typeof e=="string"&&(e={path:e,caseSensitive:!1,end:!0});let[r,n]=nh(e.path,e.caseSensitive,e.end),i=t.match(r);if(!i)return null;let s=i[0],l=s.replace(/(.)\/+$/,"$1"),o=i.slice(1);return{params:n.reduce((u,v,f)=>{let{paramName:y,isOptional:x}=v;if(y==="*"){let m=o[f]||"";l=s.slice(0,s.length-m.length).replace(/(.)\/+$/,"$1")}const b=o[f];return x&&!b?u[y]=void 0:u[y]=(b||"").replace(/%2F/g,"/"),u},{}),pathname:s,pathnameBase:l,pattern:e}}function nh(e,t,r){t===void 0&&(t=!1),r===void 0&&(r=!0),gl(e==="*"||!e.endsWith("*")||e.endsWith("/*"),'Route path "'+e+'" will be treated as if it were '+('"'+e.replace(/\*$/,"/*")+'" because the `*` character must ')+"always follow a `/` in the pattern. To get rid of this warning, "+('please change the route path to "'+e.replace(/\*$/,"/*")+'".'));let n=[],i="^"+e.replace(/\/*\*?$/,"").replace(/^\/*/,"/").replace(/[\\.*+^${}|()[\]]/g,"\\$&").replace(/\/:([\w-]+)(\?)?/g,(l,o,c)=>(n.push({paramName:o,isOptional:c!=null}),c?"/?([^\\/]+)?":"/([^\\/]+)"));return e.endsWith("*")?(n.push({paramName:"*"}),i+=e==="*"||e==="/*"?"(.*)$":"(?:\\/(.+)|\\/*)$"):r?i+="\\/*$":e!==""&&e!=="/"&&(i+="(?:(?=\\/|$))"),[new RegExp(i,t?void 0:"i"),n]}function ah(e){try{return e.split("/").map(t=>decodeURIComponent(t).replace(/\//g,"%2F")).join("/")}catch(t){return gl(!1,'The URL path "'+e+'" could not be decoded because it is is a malformed URL segment. This is probably due to a bad percent '+("encoding ("+t+").")),e}}function Cr(e,t){if(t==="/")return e;if(!e.toLowerCase().startsWith(t.toLowerCase()))return null;let r=t.endsWith("/")?t.length-1:t.length,n=e.charAt(r);return n&&n!=="/"?null:e.slice(r)||"/"}const ih=/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i,sh=e=>ih.test(e);function lh(e,t){t===void 0&&(t="/");let{pathname:r,search:n="",hash:i=""}=typeof e=="string"?Pr(e):e,s;if(r)if(sh(r))s=r;else{if(r.includes("//")){let l=r;r=r.replace(/\/\/+/g,"/"),gl(!1,"Pathnames cannot have embedded double slashes - normalizing "+(l+" -> "+r))}r.startsWith("/")?s=$o(r.substring(1),"/"):s=$o(r,t)}else s=t;return{pathname:s,search:dh(n),hash:uh(i)}}function $o(e,t){let r=t.replace(/\/+$/,"").split("/");return e.split("/").forEach(i=>{i===".."?r.length>1&&r.pop():i!=="."&&r.push(i)}),r.length>1?r.join("/"):"/"}function ki(e,t,r,n){return"Cannot include a '"+e+"' character in a manually specified "+("`to."+t+"` field ["+JSON.stringify(n)+"].  Please separate it out to the ")+("`to."+r+"` field. Alternatively you may provide the full path as ")+'a string in <Link to="..."> and the router will parse it for you.'}function oh(e){return e.filter((t,r)=>r===0||t.route.path&&t.route.path.length>0)}function vl(e,t){let r=oh(e);return t?r.map((n,i)=>i===r.length-1?n.pathname:n.pathnameBase):r.map(n=>n.pathnameBase)}function xl(e,t,r,n){n===void 0&&(n=!1);let i;typeof e=="string"?i=Pr(e):(i=bn({},e),Z(!i.pathname||!i.pathname.includes("?"),ki("?","pathname","search",i)),Z(!i.pathname||!i.pathname.includes("#"),ki("#","pathname","hash",i)),Z(!i.search||!i.search.includes("#"),ki("#","search","hash",i)));let s=e===""||i.pathname==="",l=s?"/":i.pathname,o;if(l==null)o=r;else{let f=t.length-1;if(!n&&l.startsWith("..")){let y=l.split("/");for(;y[0]==="..";)y.shift(),f-=1;i.pathname=y.join("/")}o=f>=0?t[f]:"/"}let c=lh(i,o),u=l&&l!=="/"&&l.endsWith("/"),v=(s||l===".")&&r.endsWith("/");return!c.pathname.endsWith("/")&&(u||v)&&(c.pathname+="/"),c}const Tt=e=>e.join("/").replace(/\/\/+/g,"/"),ch=e=>e.replace(/\/+$/,"").replace(/^\/*/,"/"),dh=e=>!e||e==="?"?"":e.startsWith("?")?e:"?"+e,uh=e=>!e||e==="#"?"":e.startsWith("#")?e:"#"+e;function ph(e){return e!=null&&typeof e.status=="number"&&typeof e.statusText=="string"&&typeof e.internal=="boolean"&&"data"in e}const qd=["post","put","patch","delete"];new Set(qd);const fh=["get",...qd];new Set(fh);/**
 * React Router v6.30.3
 *
 * Copyright (c) Remix Software Inc.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE.md file in the root directory of this source tree.
 *
 * @license MIT
 */function kn(){return kn=Object.assign?Object.assign.bind():function(e){for(var t=1;t<arguments.length;t++){var r=arguments[t];for(var n in r)Object.prototype.hasOwnProperty.call(r,n)&&(e[n]=r[n])}return e},kn.apply(this,arguments)}const Ka=g.createContext(null),eu=g.createContext(null),mt=g.createContext(null),Ya=g.createContext(null),rt=g.createContext({outlet:null,matches:[],isDataRoute:!1}),tu=g.createContext(null);function hh(e,t){let{relative:r}=t===void 0?{}:t;Tr()||Z(!1);let{basename:n,navigator:i}=g.useContext(mt),{hash:s,pathname:l,search:o}=Ga(e,{relative:r}),c=l;return n!=="/"&&(c=l==="/"?n:Tt([n,l])),i.createHref({pathname:c,search:o,hash:s})}function Tr(){return g.useContext(Ya)!=null}function Rr(){return Tr()||Z(!1),g.useContext(Ya).location}function ru(e){g.useContext(mt).static||g.useLayoutEffect(e)}function ce(){let{isDataRoute:e}=g.useContext(rt);return e?_h():mh()}function mh(){Tr()||Z(!1);let e=g.useContext(Ka),{basename:t,future:r,navigator:n}=g.useContext(mt),{matches:i}=g.useContext(rt),{pathname:s}=Rr(),l=JSON.stringify(vl(i,r.v7_relativeSplatPath)),o=g.useRef(!1);return ru(()=>{o.current=!0}),g.useCallback(function(u,v){if(v===void 0&&(v={}),!o.current)return;if(typeof u=="number"){n.go(u);return}let f=xl(u,JSON.parse(l),s,v.relative==="path");e==null&&t!=="/"&&(f.pathname=f.pathname==="/"?t:Tt([t,f.pathname])),(v.replace?n.replace:n.push)(f,v.state,v)},[t,n,l,s,e])}const gh=g.createContext(null);function vh(e){let t=g.useContext(rt).outlet;return t&&g.createElement(gh.Provider,{value:e},t)}function xh(){let{matches:e}=g.useContext(rt),t=e[e.length-1];return t?t.params:{}}function Ga(e,t){let{relative:r}=t===void 0?{}:t,{future:n}=g.useContext(mt),{matches:i}=g.useContext(rt),{pathname:s}=Rr(),l=JSON.stringify(vl(i,n.v7_relativeSplatPath));return g.useMemo(()=>xl(e,JSON.parse(l),s,r==="path"),[e,l,s,r])}function yh(e,t){return wh(e,t)}function wh(e,t,r,n){Tr()||Z(!1);let{navigator:i}=g.useContext(mt),{matches:s}=g.useContext(rt),l=s[s.length-1],o=l?l.params:{};l&&l.pathname;let c=l?l.pathnameBase:"/";l&&l.route;let u=Rr(),v;if(t){var f;let S=typeof t=="string"?Pr(t):t;c==="/"||(f=S.pathname)!=null&&f.startsWith(c)||Z(!1),v=S}else v=u;let y=v.pathname||"/",x=y;if(c!=="/"){let S=c.replace(/^\//,"").split("/");x="/"+y.replace(/^\//,"").split("/").slice(S.length).join("/")}let b=Hf(e,{pathname:x}),m=Sh(b&&b.map(S=>Object.assign({},S,{params:Object.assign({},o,S.params),pathname:Tt([c,i.encodeLocation?i.encodeLocation(S.pathname).pathname:S.pathname]),pathnameBase:S.pathnameBase==="/"?c:Tt([c,i.encodeLocation?i.encodeLocation(S.pathnameBase).pathname:S.pathnameBase])})),s,r,n);return t&&m?g.createElement(Ya.Provider,{value:{location:kn({pathname:"/",search:"",hash:"",state:null,key:"default"},v),navigationType:kt.Pop}},m):m}function jh(){let e=Fh(),t=ph(e)?e.status+" "+e.statusText:e instanceof Error?e.message:JSON.stringify(e),r=e instanceof Error?e.stack:null,i={padding:"0.5rem",backgroundColor:"rgba(200,200,200, 0.5)"};return g.createElement(g.Fragment,null,g.createElement("h2",null,"Unexpected Application Error!"),g.createElement("h3",{style:{fontStyle:"italic"}},t),r?g.createElement("pre",{style:i},r):null,null)}const bh=g.createElement(jh,null);class kh extends g.Component{constructor(t){super(t),this.state={location:t.location,revalidation:t.revalidation,error:t.error}}static getDerivedStateFromError(t){return{error:t}}static getDerivedStateFromProps(t,r){return r.location!==t.location||r.revalidation!=="idle"&&t.revalidation==="idle"?{error:t.error,location:t.location,revalidation:t.revalidation}:{error:t.error!==void 0?t.error:r.error,location:r.location,revalidation:t.revalidation||r.revalidation}}componentDidCatch(t,r){console.error("React Router caught the following error during render",t,r)}render(){return this.state.error!==void 0?g.createElement(rt.Provider,{value:this.props.routeContext},g.createElement(tu.Provider,{value:this.state.error,children:this.props.component})):this.props.children}}function Nh(e){let{routeContext:t,match:r,children:n}=e,i=g.useContext(Ka);return i&&i.static&&i.staticContext&&(r.route.errorElement||r.route.ErrorBoundary)&&(i.staticContext._deepestRenderedBoundaryId=r.route.id),g.createElement(rt.Provider,{value:t},n)}function Sh(e,t,r,n){var i;if(t===void 0&&(t=[]),r===void 0&&(r=null),n===void 0&&(n=null),e==null){var s;if(!r)return null;if(r.errors)e=r.matches;else if((s=n)!=null&&s.v7_partialHydration&&t.length===0&&!r.initialized&&r.matches.length>0)e=r.matches;else return null}let l=e,o=(i=r)==null?void 0:i.errors;if(o!=null){let v=l.findIndex(f=>f.route.id&&(o==null?void 0:o[f.route.id])!==void 0);v>=0||Z(!1),l=l.slice(0,Math.min(l.length,v+1))}let c=!1,u=-1;if(r&&n&&n.v7_partialHydration)for(let v=0;v<l.length;v++){let f=l[v];if((f.route.HydrateFallback||f.route.hydrateFallbackElement)&&(u=v),f.route.id){let{loaderData:y,errors:x}=r,b=f.route.loader&&y[f.route.id]===void 0&&(!x||x[f.route.id]===void 0);if(f.route.lazy||b){c=!0,u>=0?l=l.slice(0,u+1):l=[l[0]];break}}}return l.reduceRight((v,f,y)=>{let x,b=!1,m=null,S=null;r&&(x=o&&f.route.id?o[f.route.id]:void 0,m=f.route.errorElement||bh,c&&(u<0&&y===0?(Ph("route-fallback"),b=!0,S=null):u===y&&(b=!0,S=f.route.hydrateFallbackElement||null)));let h=t.concat(l.slice(0,y+1)),d=()=>{let p;return x?p=m:b?p=S:f.route.Component?p=g.createElement(f.route.Component,null):f.route.element?p=f.route.element:p=v,g.createElement(Nh,{match:f,routeContext:{outlet:v,matches:h,isDataRoute:r!=null},children:p})};return r&&(f.route.ErrorBoundary||f.route.errorElement||y===0)?g.createElement(kh,{location:r.location,revalidation:r.revalidation,component:m,error:x,children:d(),routeContext:{outlet:null,matches:h,isDataRoute:!0}}):d()},null)}var nu=function(e){return e.UseBlocker="useBlocker",e.UseRevalidator="useRevalidator",e.UseNavigateStable="useNavigate",e}(nu||{}),au=function(e){return e.UseBlocker="useBlocker",e.UseLoaderData="useLoaderData",e.UseActionData="useActionData",e.UseRouteError="useRouteError",e.UseNavigation="useNavigation",e.UseRouteLoaderData="useRouteLoaderData",e.UseMatches="useMatches",e.UseRevalidator="useRevalidator",e.UseNavigateStable="useNavigate",e.UseRouteId="useRouteId",e}(au||{});function zh(e){let t=g.useContext(Ka);return t||Z(!1),t}function Ch(e){let t=g.useContext(eu);return t||Z(!1),t}function Eh(e){let t=g.useContext(rt);return t||Z(!1),t}function iu(e){let t=Eh(),r=t.matches[t.matches.length-1];return r.route.id||Z(!1),r.route.id}function Fh(){var e;let t=g.useContext(tu),r=Ch(),n=iu();return t!==void 0?t:(e=r.errors)==null?void 0:e[n]}function _h(){let{router:e}=zh(nu.UseNavigateStable),t=iu(au.UseNavigateStable),r=g.useRef(!1);return ru(()=>{r.current=!0}),g.useCallback(function(i,s){s===void 0&&(s={}),r.current&&(typeof i=="number"?e.navigate(i):e.navigate(i,kn({fromRouteId:t},s)))},[e,t])}const Ao={};function Ph(e,t,r){Ao[e]||(Ao[e]=!0)}function Th(e,t){e==null||e.v7_startTransition,e==null||e.v7_relativeSplatPath}function Rh(e){let{to:t,replace:r,state:n,relative:i}=e;Tr()||Z(!1);let{future:s,static:l}=g.useContext(mt),{matches:o}=g.useContext(rt),{pathname:c}=Rr(),u=ce(),v=xl(t,vl(o,s.v7_relativeSplatPath),c,i==="path"),f=JSON.stringify(v);return g.useEffect(()=>u(JSON.parse(f),{replace:r,state:n,relative:i}),[u,f,i,r,n]),null}function $h(e){return vh(e.context)}function se(e){Z(!1)}function Ah(e){let{basename:t="/",children:r=null,location:n,navigationType:i=kt.Pop,navigator:s,static:l=!1,future:o}=e;Tr()&&Z(!1);let c=t.replace(/^\/*/,"/"),u=g.useMemo(()=>({basename:c,navigator:s,static:l,future:kn({v7_relativeSplatPath:!1},o)}),[c,o,s,l]);typeof n=="string"&&(n=Pr(n));let{pathname:v="/",search:f="",hash:y="",state:x=null,key:b="default"}=n,m=g.useMemo(()=>{let S=Cr(v,c);return S==null?null:{location:{pathname:S,search:f,hash:y,state:x,key:b},navigationType:i}},[c,v,f,y,x,b,i]);return m==null?null:g.createElement(mt.Provider,{value:u},g.createElement(Ya.Provider,{children:r,value:m}))}function Lh(e){let{children:t,location:r}=e;return yh(ws(t),r)}new Promise(()=>{});function ws(e,t){t===void 0&&(t=[]);let r=[];return g.Children.forEach(e,(n,i)=>{if(!g.isValidElement(n))return;let s=[...t,i];if(n.type===g.Fragment){r.push.apply(r,ws(n.props.children,s));return}n.type!==se&&Z(!1),!n.props.index||!n.props.children||Z(!1);let l={id:n.props.id||s.join("-"),caseSensitive:n.props.caseSensitive,element:n.props.element,Component:n.props.Component,index:n.props.index,path:n.props.path,loader:n.props.loader,action:n.props.action,errorElement:n.props.errorElement,ErrorBoundary:n.props.ErrorBoundary,hasErrorBoundary:n.props.ErrorBoundary!=null||n.props.errorElement!=null,shouldRevalidate:n.props.shouldRevalidate,handle:n.props.handle,lazy:n.props.lazy};n.props.children&&(l.children=ws(n.props.children,s)),r.push(l)}),r}/**
 * React Router DOM v6.30.3
 *
 * Copyright (c) Remix Software Inc.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE.md file in the root directory of this source tree.
 *
 * @license MIT
 */function _a(){return _a=Object.assign?Object.assign.bind():function(e){for(var t=1;t<arguments.length;t++){var r=arguments[t];for(var n in r)Object.prototype.hasOwnProperty.call(r,n)&&(e[n]=r[n])}return e},_a.apply(this,arguments)}function su(e,t){if(e==null)return{};var r={},n=Object.keys(e),i,s;for(s=0;s<n.length;s++)i=n[s],!(t.indexOf(i)>=0)&&(r[i]=e[i]);return r}function Ih(e){return!!(e.metaKey||e.altKey||e.ctrlKey||e.shiftKey)}function Dh(e,t){return e.button===0&&(!t||t==="_self")&&!Ih(e)}const Oh=["onClick","relative","reloadDocument","replace","state","target","to","preventScrollReset","viewTransition"],Mh=["aria-current","caseSensitive","className","end","style","to","viewTransition","children"],Bh="6";try{window.__reactRouterVersion=Bh}catch{}const Uh=g.createContext({isTransitioning:!1}),Wh="startTransition",Lo=Fu[Wh];function Vh(e){let{basename:t,children:r,future:n,window:i}=e,s=g.useRef();s.current==null&&(s.current=Uf({window:i,v5Compat:!0}));let l=s.current,[o,c]=g.useState({action:l.action,location:l.location}),{v7_startTransition:u}=n||{},v=g.useCallback(f=>{u&&Lo?Lo(()=>c(f)):c(f)},[c,u]);return g.useLayoutEffect(()=>l.listen(v),[l,v]),g.useEffect(()=>Th(n),[n]),g.createElement(Ah,{basename:t,children:r,location:o.location,navigationType:o.action,navigator:l,future:n})}const Hh=typeof window<"u"&&typeof window.document<"u"&&typeof window.document.createElement<"u",Qh=/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i,Kh=g.forwardRef(function(t,r){let{onClick:n,relative:i,reloadDocument:s,replace:l,state:o,target:c,to:u,preventScrollReset:v,viewTransition:f}=t,y=su(t,Oh),{basename:x}=g.useContext(mt),b,m=!1;if(typeof u=="string"&&Qh.test(u)&&(b=u,Hh))try{let p=new URL(window.location.href),w=u.startsWith("//")?new URL(p.protocol+u):new URL(u),k=Cr(w.pathname,x);w.origin===p.origin&&k!=null?u=k+w.search+w.hash:m=!0}catch{}let S=hh(u,{relative:i}),h=Gh(u,{replace:l,state:o,target:c,preventScrollReset:v,relative:i,viewTransition:f});function d(p){n&&n(p),p.defaultPrevented||h(p)}return g.createElement("a",_a({},y,{href:b||S,onClick:m||s?n:d,ref:r,target:c}))}),Vr=g.forwardRef(function(t,r){let{"aria-current":n="page",caseSensitive:i=!1,className:s="",end:l=!1,style:o,to:c,viewTransition:u,children:v}=t,f=su(t,Mh),y=Ga(c,{relative:f.relative}),x=Rr(),b=g.useContext(eu),{navigator:m,basename:S}=g.useContext(mt),h=b!=null&&Xh(y)&&u===!0,d=m.encodeLocation?m.encodeLocation(y).pathname:y.pathname,p=x.pathname,w=b&&b.navigation&&b.navigation.location?b.navigation.location.pathname:null;i||(p=p.toLowerCase(),w=w?w.toLowerCase():null,d=d.toLowerCase()),w&&S&&(w=Cr(w,S)||w);const k=d!=="/"&&d.endsWith("/")?d.length-1:d.length;let z=p===d||!l&&p.startsWith(d)&&p.charAt(k)==="/",F=w!=null&&(w===d||!l&&w.startsWith(d)&&w.charAt(d.length)==="/"),P={isActive:z,isPending:F,isTransitioning:h},C=z?n:void 0,T;typeof s=="function"?T=s(P):T=[s,z?"active":null,F?"pending":null,h?"transitioning":null].filter(Boolean).join(" ");let A=typeof o=="function"?o(P):o;return g.createElement(Kh,_a({},f,{"aria-current":C,className:T,ref:r,style:A,to:c,viewTransition:u}),typeof v=="function"?v(P):v)});var js;(function(e){e.UseScrollRestoration="useScrollRestoration",e.UseSubmit="useSubmit",e.UseSubmitFetcher="useSubmitFetcher",e.UseFetcher="useFetcher",e.useViewTransitionState="useViewTransitionState"})(js||(js={}));var Io;(function(e){e.UseFetcher="useFetcher",e.UseFetchers="useFetchers",e.UseScrollRestoration="useScrollRestoration"})(Io||(Io={}));function Yh(e){let t=g.useContext(Ka);return t||Z(!1),t}function Gh(e,t){let{target:r,replace:n,state:i,preventScrollReset:s,relative:l,viewTransition:o}=t===void 0?{}:t,c=ce(),u=Rr(),v=Ga(e,{relative:l});return g.useCallback(f=>{if(Dh(f,r)){f.preventDefault();let y=n!==void 0?n:Fa(u)===Fa(v);c(e,{replace:y,state:i,preventScrollReset:s,relative:l,viewTransition:o})}},[u,c,v,n,i,r,e,s,l,o])}function Xh(e,t){t===void 0&&(t={});let r=g.useContext(Uh);r==null&&Z(!1);let{basename:n}=Yh(js.useViewTransitionState),i=Ga(e,{relative:t.relative});if(!r.isTransitioning)return!1;let s=Cr(r.currentLocation.pathname,n)||r.currentLocation.pathname,l=Cr(r.nextLocation.pathname,n)||r.nextLocation.pathname;return ys(i.pathname,l)!=null||ys(i.pathname,s)!=null}const N="/demo/test-figma-four-screens/".replace(/\/$/,""),B=`${N}/api/v1`;async function Do(e={}){const t=new URLSearchParams;Object.entries(e).forEach(([n,i])=>{i===void 0||i===""||i===null||t.set(n,String(i))});const r=await fetch(`${B}/tasks?${t}`);if(!r.ok)throw new Error(await r.text());return r.json()}async function Jh(e,t){const r=await fetch(`${B}/tasks/${e}`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify(t)});if(!r.ok)throw new Error(await r.text());return r.json()}async function lu(){const e=await fetch(`${B}/clients`);if(!e.ok)throw new Error(await e.text());return e.json()}async function yl(e={}){const t=new URLSearchParams;Object.entries(e).forEach(([n,i])=>{i===void 0||i===""||i===null||t.set(n,String(i))});const r=await fetch(`${B}/projects?${t}`);if(!r.ok)throw new Error(await r.text());return r.json()}async function Zh(e){const t=await fetch(`${B}/projects`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(e)});if(!t.ok)throw new Error(await t.text());return t.json()}async function qh(e){const t=await fetch(`${B}/projects/${e}`,{method:"DELETE"});if(!t.ok)throw new Error(await t.text())}async function em(e){const t=await fetch(`${B}/projects/${e}/archive`,{method:"PATCH"});if(!t.ok)throw new Error(await t.text());return t.json()}async function ou(e={}){const t=new URLSearchParams;Object.entries(e).forEach(([n,i])=>{i===void 0||i===""||i===null||t.set(n,String(i))});const r=await fetch(`${B}/agents?${t}`);if(!r.ok)throw new Error(await r.text());return r.json()}async function tm(e){const t=await fetch(`${B}/agents`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(e)});if(!t.ok)throw new Error(await t.text());return t.json()}async function rm(e){const t=await fetch(`${B}/agents/${e}/publish`,{method:"PATCH"});if(!t.ok)throw new Error(await t.text());return t.json()}async function nm(e){const t=await fetch(`${B}/agents/${e}/clone`,{method:"POST"});if(!t.ok)throw new Error(await t.text());return t.json()}async function am(e,t){const r=await fetch(`${B}/agents/${e}/preview`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(t)});if(!r.ok)throw new Error(await r.text());return r.json()}async function cu(e={}){const t=new URLSearchParams;Object.entries(e).forEach(([n,i])=>{i===void 0||i===""||i===null||t.set(n,String(i))});const r=await fetch(`${B}/chats?${t}`);if(!r.ok)throw new Error(await r.text());return r.json()}async function im(e){const t=await fetch(`${B}/chats`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(e)});if(!t.ok)throw new Error(await t.text());return t.json()}async function sm(e){const t=await fetch(`${B}/chats/${e}`);if(!t.ok)throw new Error(await t.text());return t.json()}async function lm(e){const t=await fetch(`${B}/chats/${e}`,{method:"DELETE"});if(!t.ok)throw new Error(await t.text())}async function om(e,t){const r=await fetch(`${B}/chats/${e}/messages`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(t)});if(!r.ok)throw new Error(await r.text());return r.json()}async function cm(e,t,r){const n=await fetch(`${B}/chats/${e}/messages/${t}/feedback`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(r)});if(!n.ok)throw new Error(await n.text());return n.json()}async function dm(e,t){const r=await fetch(`${B}/chats/${e}/messages/${t}/copy`,{method:"POST"});if(!r.ok)throw new Error(await r.text());return r.json()}async function um(e={}){const t=new URLSearchParams;Object.entries(e).forEach(([n,i])=>{i===void 0||i===""||i===null||t.set(n,String(i))});const r=await fetch(`${B}/favorites?${t}`);if(!r.ok)throw new Error(await r.text());return r.json()}async function pm(e){const t=await fetch(`${B}/favorites`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(e)});if(!t.ok)throw new Error(await t.text());return t.json()}async function fm(e){const t=await fetch(`${B}/favorites/${e}`,{method:"DELETE"});if(!t.ok)throw new Error(await t.text())}async function hm(e={}){const t=new URLSearchParams;Object.entries(e).forEach(([n,i])=>{i===void 0||i===""||i===null||t.set(n,String(i))});const r=await fetch(`${B}/notifications?${t}`);if(!r.ok)throw new Error(await r.text());return r.json()}async function mm(e){const t=await fetch(`${B}/notifications/${e}/read`,{method:"PATCH"});if(!t.ok)throw new Error(await t.text());return t.json()}async function gm(){const e=await fetch(`${B}/notifications/read-all`,{method:"PATCH"});if(!e.ok)throw new Error(await e.text());return e.json()}async function vm(){const e=await fetch(`${B}/ai-models`);if(!e.ok)throw new Error(await e.text());return e.json()}async function xm(){const e=await fetch(`${B}/instruction-templates`);if(!e.ok)throw new Error(await e.text());return e.json()}async function ym(e){const t=await fetch(`${B}/instructions/generate`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(e)});if(!t.ok)throw new Error(await t.text());return t.json()}async function wm(e){const t=await fetch(`${B}/instructions/improve`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(e)});if(!t.ok)throw new Error(await t.text());return t.json()}async function jm(){const e=await fetch(`${B}/dashboard/stats`);if(!e.ok)throw new Error(await e.text());return e.json()}const du=g.createContext(null);function bm({children:e}){const[t,r]=g.useState({identity:null,instructions:null,intelligence:null,knowledge:null,draftAgentId:null});return a.jsx(du.Provider,{value:{state:t,setState:r},children:e})}function $r(){const e=g.useContext(du);if(!e)throw new Error("useAgentCreationWizard must be used within AgentCreationWizardProvider");return e}function ye({children:e,projects:t=[],chats:r=[],onNewChat:n,onCreateProject:i,onNotificationsClick:s,onSearchClick:l,onThemeToggle:o}){const c=ce(),[u,v]=yr.useState(!0),[f,y]=yr.useState(!0);return a.jsxs("div",{className:"app-shell",children:[a.jsxs("div",{className:"sidebar-logo",children:[a.jsx("div",{className:"sidebar-logo-icon"}),a.jsxs("span",{className:"sidebar-logo-text",children:[a.jsx("span",{children:"RE"}),"INVENTION.AI"]})]}),a.jsxs("aside",{className:"sidebar",children:[a.jsx("div",{className:"sidebar-top",children:a.jsxs("button",{className:"new-chat-btn",onClick:n,children:[a.jsx("div",{className:"new-chat-icon",children:a.jsx("img",{src:`${N}/icons/stars-01.svg`,alt:"stars",style:{width:20,height:20}})}),a.jsx("span",{className:"new-chat-text",children:"New Chat"})]})}),a.jsxs("nav",{className:"sidebar-nav",children:[a.jsxs(Vr,{to:"/",className:({isActive:x})=>`nav-item${x?" active":""}`,children:[a.jsx("div",{className:"nav-icon-wrapper",children:a.jsx("img",{src:`${N}/icons/container.svg`,alt:"Dashboard",className:"nav-icon"})}),a.jsx("span",{children:"Dashboard"})]}),a.jsxs(Vr,{to:"/worklist",className:({isActive:x})=>`nav-item${x?" active":""}`,children:[a.jsx("div",{className:"nav-icon-wrapper",children:a.jsx("img",{src:`${N}/icons/container-1.svg`,alt:"Worklist",className:"nav-icon"})}),a.jsx("span",{children:"Worklist"})]}),a.jsxs(Vr,{to:"/marketplace",className:({isActive:x})=>`nav-item${x?" active":""}`,children:[a.jsx("div",{className:"nav-icon-wrapper",children:a.jsx("img",{src:`${N}/icons/container-2.svg`,alt:"Marketplace",className:"nav-icon"})}),a.jsx("span",{children:"Marketplace"})]}),a.jsxs(Vr,{to:"/projects",className:({isActive:x})=>`nav-item${x?" active":""}`,children:[a.jsx("div",{className:"nav-icon-wrapper",children:a.jsx("img",{src:`${N}/icons/background.svg`,alt:"Projects",className:"nav-icon"})}),a.jsx("span",{children:"Projects"})]}),a.jsxs(Vr,{to:"/favorites",className:({isActive:x})=>`nav-item${x?" active":""}`,children:[a.jsx("div",{className:"nav-icon-wrapper",children:a.jsx("img",{src:`${N}/icons/bookmark.svg`,alt:"Favorites",className:"nav-icon"})}),a.jsx("span",{children:"Favorites"})]})]}),a.jsx("div",{className:"sidebar-middle",children:a.jsxs("div",{className:"sidebar-middle-inner",children:[a.jsx("div",{className:"sidebar-divider"}),a.jsxs("div",{className:"sidebar-section",children:[a.jsxs("div",{className:"sidebar-section-header",onClick:()=>v(!u),children:[a.jsx("span",{className:"sidebar-section-title",children:"Projects"}),a.jsx("img",{src:`${N}/icons/button.svg`,alt:"expand",className:"sidebar-section-chevron",style:{transform:u?"rotate(0deg)":"rotate(-90deg)"}})]}),u&&a.jsxs("div",{className:"sidebar-section-list",children:[a.jsxs("div",{className:"sidebar-list-item",onClick:i,children:[a.jsx("img",{src:`${N}/icons/button-1.svg`,alt:"create",className:"sidebar-list-icon"}),a.jsx("span",{className:"sidebar-list-text",children:"Create Project"})]}),t.slice(0,3).map(x=>a.jsxs("div",{className:"sidebar-list-item",onClick:()=>c(`/projects/${x.id}`),children:[a.jsx("img",{src:`${N}/icons/button-2.svg`,alt:"project",className:"sidebar-list-icon"}),a.jsx("span",{className:"sidebar-list-text",children:x.name.length>18?x.name.slice(0,18)+"…":x.name}),a.jsx("img",{src:`${N}/icons/button-3.svg`,alt:"chevron",className:"sidebar-list-chevron"})]},x.id))]})]}),a.jsx("div",{className:"sidebar-divider"}),a.jsxs("div",{className:"sidebar-section",children:[a.jsxs("div",{className:"sidebar-section-header",onClick:()=>y(!f),children:[a.jsx("span",{className:"sidebar-section-title",children:"Recent Chats"}),a.jsx("img",{src:`${N}/icons/button.svg`,alt:"expand",className:"sidebar-section-chevron",style:{transform:f?"rotate(0deg)":"rotate(-90deg)"}})]}),f&&a.jsxs("div",{className:"sidebar-section-list",children:[a.jsxs("div",{className:"sidebar-list-item",onClick:n,children:[a.jsx("img",{src:`${N}/icons/button-7.svg`,alt:"new chat",className:"sidebar-list-icon"}),a.jsx("span",{className:"sidebar-list-text",children:"Start new chat"})]}),r.slice(0,3).map(x=>a.jsxs("div",{className:"sidebar-list-item",onClick:()=>c(`/chat/${x.id}`),children:[a.jsx("img",{src:`${N}/icons/button-8.svg`,alt:"chat",className:"sidebar-list-icon"}),a.jsx("span",{className:"sidebar-list-text",children:x.title.length>20?x.title.slice(0,20)+"…":x.title})]},x.id))]})]}),a.jsx("div",{className:"sidebar-divider"}),a.jsx("div",{className:"sidebar-section",children:a.jsxs("div",{className:"sidebar-section-header",onClick:()=>c("/archives"),children:[a.jsx("span",{className:"sidebar-section-title",children:"Archives"}),a.jsx("img",{src:`${N}/icons/button-11.svg`,alt:"expand",className:"sidebar-section-chevron"})]})})]})}),a.jsx("div",{className:"sidebar-bottom",children:a.jsxs("div",{className:"user-profile",children:[a.jsxs("div",{className:"user-avatar-wrapper",children:[a.jsx("div",{className:"user-avatar",children:a.jsx("div",{style:{width:42,height:42,background:"var(--color-light)",borderRadius:"50%"}})}),a.jsx("div",{className:"user-status"})]}),a.jsxs("div",{className:"user-info",children:[a.jsx("span",{className:"user-name",children:"Matthew Hogger"}),a.jsx("span",{className:"user-role",children:"Solution Architect"})]})]})})]}),a.jsxs("div",{className:"main-area",children:[a.jsxs("header",{className:"topbar",children:[a.jsx("div",{}),a.jsxs("div",{className:"topbar-right",children:[a.jsx("button",{className:"topbar-icon-btn",onClick:l,children:a.jsx("img",{src:`${N}/icons/search-lg.svg`,alt:"Search",className:"topbar-icon"})}),a.jsx("button",{className:"topbar-icon-btn",onClick:o,children:a.jsx("img",{src:`${N}/icons/moon-01.svg`,alt:"Theme",className:"topbar-icon"})}),a.jsxs("button",{className:"topbar-icon-btn",onClick:s,children:[a.jsx("img",{src:`${N}/icons/bell-01.svg`,alt:"Notifications",className:"topbar-icon"}),a.jsx("div",{className:"notification-dot"})]})]})]}),a.jsx("main",{className:"page-content",children:e})]})]})}function km(){const e=ce(),[t,r]=g.useState(null),[n,i]=g.useState([]),[s,l]=g.useState([]),[o,c]=g.useState(!0),[u,v]=g.useState(null),[f,y]=g.useState(""),[x,b]=g.useState(!1),[m,S]=g.useState(!1),[h,d]=g.useState(null);g.useEffect(()=>{(async()=>{c(!0),v(null);try{const[he,de,j]=await Promise.all([jm(),cu({page_size:10}),yl({page_size:10})]);r(he),i(de.items),l(j.items)}catch(he){v(he.message)}finally{c(!1)}})()},[]);const p=I=>{I.preventDefault(),f.trim()&&e(`/chat/new?message=${encodeURIComponent(f)}`)},w=I=>{e(`/chat/new?prompt=${I}`)},k=()=>e("/chat/new"),z=()=>e("/projects"),F=()=>e("/notifications"),P=()=>{},C=()=>{},T=()=>{b(!x),x&&S(!1)},A=I=>{d(I),S(!1)},Y=()=>{b(!1),e("/agents/create")},W=()=>{b(!1)},Ne=()=>{b(!1)};return g.useEffect(()=>{const I=he=>{he.target.closest(".chat-input-wrapper")||(b(!1),S(!1))};return x&&document.addEventListener("click",I),()=>document.removeEventListener("click",I)},[x]),a.jsxs(ye,{projects:s.map(I=>({id:I.id,name:I.name})),chats:n.map(I=>({id:I.id,title:I.title})),onNewChat:k,onCreateProject:z,onNotificationsClick:F,onSearchClick:P,onThemeToggle:C,children:[a.jsxs("div",{className:"home-background",children:[a.jsx("div",{className:"bg-ellipse bg-ellipse-1"}),a.jsx("div",{className:"bg-ellipse bg-ellipse-2"}),a.jsx("div",{className:"bg-ellipse bg-ellipse-3"}),a.jsx("div",{className:"bg-ellipse bg-ellipse-4"}),a.jsx("div",{className:"bg-ellipse bg-ellipse-5"}),a.jsx("div",{className:"bg-ellipse bg-ellipse-6"})]}),a.jsxs("div",{className:"home-content",children:[u&&a.jsxs("div",{style:{color:"red",marginBottom:16},children:[u,a.jsx("button",{onClick:()=>window.location.reload(),style:{marginLeft:8},children:"Retry"})]}),o?a.jsx("div",{style:{color:"var(--color-primary)"},children:"Loading..."}):a.jsxs(a.Fragment,{children:[a.jsxs("div",{className:"hero-section",style:{position:"relative"},children:[a.jsxs("div",{className:"hero-title",children:[a.jsx("span",{className:"hero-reinvent",children:"Reinvent "}),a.jsx("span",{className:"hero-subtitle",children:"What's Next."})]}),a.jsxs("a",{className:"library-link",onClick:()=>e("/marketplace"),children:[a.jsx("span",{className:"library-link-text",children:"Library"}),a.jsx("img",{src:`${N}/icons/arrow-3.svg`,alt:"arrow",className:"library-link-arrow"})]}),a.jsxs("div",{className:"feature-cards",children:[a.jsx("div",{className:"feature-card",onClick:()=>w("nextbest"),children:a.jsxs("div",{className:"feature-card-content",children:[a.jsx("img",{src:`${N}/icons/dataflow-01.svg`,alt:"dataflow",className:"feature-card-icon"}),a.jsxs("div",{className:"feature-card-text",children:[a.jsx("span",{className:"normal",children:"Identify the "}),a.jsx("span",{className:"bold",children:"next best move"}),a.jsx("span",{className:"normal",children:" for your client and account"})]})]})}),a.jsx("div",{className:"feature-card",onClick:()=>w("whitespace"),children:a.jsxs("div",{className:"feature-card-content",children:[a.jsx("img",{src:`${N}/icons/stars-01.svg`,alt:"stars",className:"feature-card-icon"}),a.jsxs("div",{className:"feature-card-text",children:[a.jsx("span",{className:"normal",children:"Surface "}),a.jsx("span",{className:"bold",children:"white-space and growth opportunities"})]})]})}),a.jsx("div",{className:"feature-card",onClick:()=>w("nextwave"),children:a.jsxs("div",{className:"feature-card-content",children:[a.jsx("img",{src:`${N}/icons/dataflow-01.svg`,alt:"dataflow",className:"feature-card-icon"}),a.jsxs("div",{className:"feature-card-text",children:[a.jsx("span",{className:"normal",children:"Identify "}),a.jsx("span",{className:"bold",children:"next-wave reinvention opportunities"}),a.jsx("span",{className:"normal",children:" in client processes"})]})]})})]}),a.jsxs("div",{className:"carousel-dots",children:[a.jsx("div",{className:"carousel-dot active"}),a.jsx("div",{className:"carousel-dot"}),a.jsx("div",{className:"carousel-dot"})]})]}),a.jsxs("form",{className:"chat-input-wrapper",onSubmit:p,style:{position:"relative"},children:[a.jsxs("div",{className:"chat-box",children:[a.jsx("div",{className:"chat-box-top",children:a.jsx("input",{type:"text",className:"chat-box-input",placeholder:"Ask anything...",value:f,onChange:I=>y(I.target.value)})}),a.jsxs("div",{className:"chat-box-bottom",children:[a.jsxs("div",{className:"chat-box-left",children:[a.jsxs("div",{className:"chat-box-tag",children:[a.jsx("span",{className:"chat-box-tag-text",children:"Agent"}),a.jsx("img",{src:`${N}/icons/chevron-down.svg`,alt:"chevron",className:"chat-box-tag-icon"})]}),a.jsxs("div",{className:"chat-box-tag",children:[a.jsx("span",{className:"chat-box-tag-text",children:"Auto"}),a.jsx("img",{src:`${N}/icons/chevron-down.svg`,alt:"chevron",className:"chat-box-tag-icon"})]})]}),a.jsxs("div",{className:"chat-box-right",children:[a.jsx("button",{type:"button",className:"chat-box-action",onClick:I=>{I.stopPropagation(),T()},style:{borderColor:x?"var(--color-accent)":"var(--color-border)"},children:a.jsx("img",{src:`${N}/icons/plus.svg`,alt:"add",className:"chat-box-action-icon"})}),a.jsx("button",{type:"button",className:"chat-box-action",children:a.jsx("img",{src:`${N}/icons/microphone-01.svg`,alt:"mic",className:"chat-box-action-icon"})}),a.jsx("button",{type:"submit",className:"chat-box-action",style:{background:"linear-gradient(134deg, #46AFB8, #D9A439)",border:"none"},children:a.jsx("img",{src:`${N}/icons/arrow-3.svg`,alt:"send",className:"chat-box-arrow-icon",style:{transform:"rotate(-90deg)",filter:"brightness(0) invert(1)"}})})]})]})]}),x&&a.jsx("div",{className:"actions-panel",onClick:I=>I.stopPropagation(),children:a.jsxs("div",{className:"actions-panel-inner",children:[a.jsxs("div",{className:"actions-panel-section",children:[a.jsxs("button",{className:"action-button",onClick:W,children:[a.jsx("img",{src:`${N}/icons/paperclip.svg`,alt:"paperclip",style:{width:20,height:20}}),a.jsx("span",{className:"action-button-text",children:"Add files or photos"})]}),a.jsxs("div",{className:"action-button-with-dropdown",children:[a.jsxs("button",{className:"action-button",onClick:()=>S(!m),style:{width:"100%"},children:[a.jsx("img",{src:`${N}/icons/container-6.svg`,alt:"project",style:{width:20,height:20}}),a.jsx("span",{className:"action-button-text",style:{flex:1,textAlign:"left"},children:"Add to project"}),a.jsx("img",{src:`${N}/icons/chevron-down.svg`,alt:"chevron",style:{width:20,height:20,transform:m?"rotate(180deg)":"rotate(-90deg)"}})]}),m&&a.jsx("div",{className:"project-dropdown",children:s.length===0?a.jsx("div",{className:"project-dropdown-empty",children:"No projects available"}):s.map(I=>a.jsx("button",{className:`project-dropdown-item${h===I.id?" selected":""}`,onClick:()=>A(I.id),children:I.name},I.id))})]})]}),a.jsx("div",{className:"actions-panel-divider"}),a.jsxs("div",{className:"actions-panel-section",children:[a.jsxs("button",{className:"action-button action-button-highlight",onClick:Y,children:[a.jsxs("div",{className:"action-button-agent-icon",children:[a.jsx("div",{className:"agent-icon-top"}),a.jsx("div",{className:"agent-icon-bottom"})]}),a.jsx("span",{className:"action-button-text",style:{color:"var(--color-accent)"},children:"Create an Agent"})]}),a.jsxs("button",{className:"action-button action-button-disabled",onClick:Ne,children:[a.jsx("img",{src:`${N}/icons/route.svg`,alt:"route",style:{width:20,height:20,opacity:.5}}),a.jsx("span",{className:"action-button-text",style:{opacity:.5},children:"Add Connectors"})]})]})]})})]})]}),a.jsx("span",{className:"footer-text",children:"© 2026 Accenture. All rights reserved."})]}),a.jsx("style",{children:`
        .actions-panel {
          position: absolute;
          top: 100%;
          left: 50%;
          transform: translateX(-50%);
          width: 240px;
          background: var(--color-secondary);
          border: 1px solid var(--color-border);
          border-radius: 8px;
          box-shadow: 0px 4px 22px 0px rgba(116, 119, 122, 0.2);
          z-index: 100;
          margin-top: var(--space-2);
        }
        .actions-panel-inner {
          display: flex;
          flex-direction: column;
          padding: var(--space-3);
          gap: var(--space-2);
        }
        .actions-panel-section {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }
        .actions-panel-divider {
          height: 1px;
          background: var(--color-border);
          margin: var(--space-2) 0;
        }
        .action-button {
          display: flex;
          align-items: center;
          gap: var(--space-2);
          padding: 6px var(--space-2);
          background: transparent;
          border: none;
          border-radius: 6px;
          cursor: pointer;
          transition: background 0.15s;
          width: 100%;
        }
        .action-button:hover {
          background: rgba(0, 0, 0, 0.03);
        }
        .action-button-highlight {
          background: var(--color-light);
        }
        .action-button-highlight:hover {
          background: rgba(245, 248, 248, 0.8);
        }
        .action-button-disabled {
          cursor: default;
        }
        .action-button-disabled:hover {
          background: transparent;
        }
        .action-button-text {
          font-family: var(--font-inter);
          font-size: 14px;
          font-weight: 400;
          line-height: 100%;
          letter-spacing: -0.14px;
          color: var(--color-primary);
        }
        .action-button-with-dropdown {
          position: relative;
        }
        .action-button-agent-icon {
          width: 20px;
          height: 20px;
          position: relative;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
        }
        .agent-icon-top {
          width: 12px;
          height: 9px;
          border: 1px solid var(--color-accent);
          border-radius: 5px;
          margin-bottom: 2px;
          position: relative;
        }
        .agent-icon-top::before,
        .agent-icon-top::after {
          content: '';
          position: absolute;
          width: 2px;
          height: 2px;
          background: var(--color-accent);
          border-radius: 1px;
          top: 3px;
        }
        .agent-icon-top::before {
          left: 3px;
        }
        .agent-icon-top::after {
          right: 3px;
        }
        .agent-icon-bottom {
          width: 16px;
          height: 7px;
          border: 1px solid var(--color-accent);
          border-radius: 5px;
        }
        .project-dropdown {
          position: absolute;
          top: 100%;
          left: 0;
          right: 0;
          background: var(--color-secondary);
          border: 1px solid var(--color-border);
          border-radius: 6px;
          box-shadow: 0px 4px 12px 0px rgba(0, 0, 0, 0.1);
          z-index: 101;
          margin-top: var(--space-1);
          max-height: 160px;
          overflow-y: auto;
        }
        .project-dropdown-item {
          display: block;
          width: 100%;
          padding: var(--space-2) var(--space-3);
          background: transparent;
          border: none;
          text-align: left;
          font-family: var(--font-inter);
          font-size: 13px;
          font-weight: 400;
          color: var(--color-primary);
          cursor: pointer;
          transition: background 0.15s;
        }
        .project-dropdown-item:hover {
          background: var(--color-light);
        }
        .project-dropdown-item.selected {
          background: var(--color-light);
          color: var(--color-accent);
          font-weight: 500;
        }
        .project-dropdown-empty {
          padding: var(--space-3);
          font-size: 13px;
          color: var(--color-primary);
          text-align: center;
        }
      `})]})}const Nm={Review:"#3B82F6",Approve:"#10B981","Input Required":"#F59E0B"},Sm={"Mark as completed":"#6B7280",Completed:"#10B981"};function zm(){const e=ce(),[t,r]=g.useState([]),[n,i]=g.useState(!0),[s,l]=g.useState(null),[o,c]=g.useState(1),[u,v]=g.useState(0),[f,y]=g.useState(""),[x,b]=g.useState(null),[m,S]=g.useState(null),[h,d]=g.useState([]),[p,w]=g.useState("assigned_at"),[k,z]=g.useState("desc"),[F,P]=g.useState([]),[C,T]=g.useState([]),[A,Y]=g.useState(null),[W,Ne]=g.useState(!1),[I,he]=g.useState(!1),de=g.useRef(null),j=g.useRef(null),E=g.useRef(null),L=f!==""||x!==null||m!==null||h.length>0,V=g.useCallback(async(R=1,M=!1)=>{M?he(!0):i(!0),l(null);try{const _e={page:R,page_size:10,sort_by:p,order:k};f&&(_e.search=f),x&&(_e.client_id=x),m&&(_e.project_id=m),h.length===1&&(_e.task_type=h[0]);const Xe=await Do(_e);r(M?Fn=>[...Fn,...Xe.items]:Xe.items),c(Xe.pagination.page),v(Xe.pagination.total_pages),Ne(Xe.pagination.page<Xe.pagination.total_pages)}catch(_e){l(_e.message)}finally{i(!1),he(!1)}},[f,x,m,h,p,k]);g.useEffect(()=>{(async()=>{i(!0);try{const[M,_e,Xe]=await Promise.all([Do({page:1,page_size:10,sort_by:"assigned_at",order:"desc"}),lu(),yl({page:1,page_size:100})]);r(M.items),c(M.pagination.page),v(M.pagination.total_pages),Ne(M.pagination.page<M.pagination.total_pages),P(_e.items),T(Xe.items)}catch(M){l(M.message)}finally{i(!1)}})()},[]),g.useEffect(()=>(E.current&&clearTimeout(E.current),E.current=setTimeout(()=>{V(1,!1)},300),()=>{E.current&&clearTimeout(E.current)}),[f,x,m,h,p,k,V]),g.useEffect(()=>(de.current&&de.current.disconnect(),de.current=new IntersectionObserver(R=>{R[0].isIntersecting&&W&&!I&&!n&&at()},{threshold:.1}),j.current&&de.current.observe(j.current),()=>{de.current&&de.current.disconnect()}),[W,I,n,o]);const re=R=>{y(R)},Dt=(R,M)=>{R==="client"?b(M):R==="project"?S(M):R==="taskType"&&d(M)},nt=R=>{p===R?z(k==="asc"?"desc":"asc"):(w(R),z("asc"))},Ar=async R=>{Y(R.id);try{const M=R.status==="Completed"?"Mark as completed":"Completed",_e=await Jh(R.id,{status:M});r(Xe=>Xe.map(Fn=>Fn.id===R.id?_e:Fn))}catch(M){l(M.message)}finally{Y(null)}},at=()=>{W&&!I&&V(o+1,!0)},qt=R=>{e(`/tasks/${R.id}`)},uu=R=>{d(M=>M.includes(R)?M.filter(_e=>_e!==R):[...M,R])},Xa=["client_name","project_name","step_name","task_type"];return a.jsx(ye,{children:a.jsxs("div",{className:"page-content",style:{padding:"var(--space-6)",paddingTop:"calc(var(--topbar-height) + var(--space-6))"},children:[a.jsxs("div",{className:"page-header",style:{marginBottom:"var(--space-6)"},children:[a.jsx("h1",{style:{fontSize:"1.5rem",fontWeight:600,color:"var(--color-accent)"},children:"Worklist"}),a.jsx("p",{style:{fontSize:"0.875rem",color:"var(--color-primary)",marginTop:"var(--space-1)"},children:"Manage your pending tasks and assignments"})]}),a.jsxs("div",{className:"filter-bar",style:{display:"flex",flexWrap:"wrap",gap:"var(--space-3)",marginBottom:"var(--space-4)",padding:"var(--space-4)",background:"var(--color-secondary)",borderRadius:"8px",border:"1px solid var(--color-border)"},children:[a.jsx("input",{type:"text",placeholder:"Search tasks...",value:f,onChange:R=>re(R.target.value),style:{flex:"1 1 200px",padding:"var(--space-2) var(--space-3)",border:"1px solid var(--color-border)",borderRadius:"6px",fontSize:"0.875rem",outline:"none",background:"var(--color-secondary)",color:"var(--color-accent)"}}),a.jsxs("select",{value:x||"",onChange:R=>Dt("client",R.target.value||null),style:{flex:"0 1 180px",padding:"var(--space-2) var(--space-3)",border:"1px solid var(--color-border)",borderRadius:"6px",fontSize:"0.875rem",outline:"none",background:"var(--color-secondary)",color:"var(--color-accent)",cursor:"pointer"},children:[a.jsx("option",{value:"",children:"All Clients"}),F.map(R=>a.jsx("option",{value:R.id,children:R.name},R.id))]}),a.jsxs("select",{value:m||"",onChange:R=>Dt("project",R.target.value||null),style:{flex:"0 1 180px",padding:"var(--space-2) var(--space-3)",border:"1px solid var(--color-border)",borderRadius:"6px",fontSize:"0.875rem",outline:"none",background:"var(--color-secondary)",color:"var(--color-accent)",cursor:"pointer"},children:[a.jsx("option",{value:"",children:"All Projects"}),C.map(R=>a.jsx("option",{value:R.id,children:R.name},R.id))]}),a.jsxs("div",{style:{display:"flex",gap:"var(--space-2)",alignItems:"center",flexWrap:"wrap"},children:[a.jsx("span",{style:{fontSize:"0.75rem",color:"var(--color-primary)"},children:"Task Type:"}),["Review","Approve","Input Required"].map(R=>a.jsxs("label",{style:{display:"flex",alignItems:"center",gap:"var(--space-1)",fontSize:"0.75rem",color:"var(--color-accent)",cursor:"pointer"},children:[a.jsx("input",{type:"checkbox",checked:h.includes(R),onChange:()=>uu(R),style:{cursor:"pointer"}}),R]},R))]})]}),s&&a.jsxs("div",{className:"error-banner",role:"alert",style:{padding:"var(--space-3) var(--space-4)",background:"#FEF2F2",border:"1px solid #FCA5A5",borderRadius:"6px",color:"#DC2626",marginBottom:"var(--space-4)",display:"flex",alignItems:"center",justifyContent:"space-between"},children:[a.jsx("span",{children:s}),a.jsx("button",{onClick:()=>V(1,!1),style:{padding:"var(--space-1) var(--space-3)",background:"#DC2626",color:"white",border:"none",borderRadius:"4px",cursor:"pointer",fontSize:"0.75rem"},children:"Retry"})]}),n&&a.jsx("div",{className:"skeleton-container",style:{display:"flex",flexDirection:"column",gap:"var(--space-2)"},children:Array.from({length:5}).map((R,M)=>a.jsx("div",{className:"skeleton-row",style:{height:"48px",borderRadius:"4px",background:"linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%)",backgroundSize:"200% 100%",animation:"skeleton-pulse 1.5s infinite"}},M))}),!n&&!L&&t.length===0&&a.jsxs("div",{className:"empty-state",style:{textAlign:"center",padding:"var(--space-16) var(--space-4)",color:"var(--color-text-secondary)"},children:[a.jsx("p",{style:{fontSize:"1rem",fontWeight:500,color:"var(--color-accent)"},children:"No tasks pending"}),a.jsx("p",{style:{fontSize:"0.875rem",marginTop:"var(--space-2)",color:"var(--color-primary)"},children:"You're all caught up! New tasks will appear here when assigned."})]}),!n&&L&&t.length===0&&a.jsxs("div",{className:"empty-state",style:{textAlign:"center",padding:"var(--space-16) var(--space-4)",color:"var(--color-text-secondary)"},children:[a.jsx("p",{style:{fontSize:"1rem",fontWeight:500,color:"var(--color-accent)"},children:"No matching tasks found"}),a.jsx("p",{style:{fontSize:"0.875rem",marginTop:"var(--space-2)",color:"var(--color-primary)"},children:"Try adjusting your filters to find what you're looking for."})]}),!n&&t.length>0&&a.jsxs("div",{className:"data-table-wrapper",style:{overflowX:"auto"},children:[a.jsxs("table",{style:{width:"100%",borderCollapse:"collapse",background:"var(--color-secondary)",borderRadius:"8px",overflow:"hidden",border:"1px solid var(--color-border)"},children:[a.jsx("thead",{children:a.jsx("tr",{style:{background:"var(--color-light)"},children:[{key:"client_name",label:"Client"},{key:"project_name",label:"Project"},{key:"step_name",label:"Step"},{key:"task_type",label:"Task Type"},{key:"status",label:"Status"}].map(R=>a.jsxs("th",{onClick:()=>Xa.includes(R.key)&&nt(R.key),style:{padding:"var(--space-3) var(--space-4)",textAlign:"left",fontSize:"0.75rem",fontWeight:600,color:"var(--color-accent)",borderBottom:"1px solid var(--color-border)",cursor:Xa.includes(R.key)?"pointer":"default",whiteSpace:"nowrap",userSelect:"none"},children:[R.label,Xa.includes(R.key)&&p===R.key&&a.jsx("span",{style:{marginLeft:"var(--space-1)"},children:k==="asc"?"↑":"↓"})]},R.key))})}),a.jsx("tbody",{children:t.map(R=>a.jsxs("tr",{onClick:()=>qt(R),style:{cursor:"pointer",transition:"background 0.15s"},onMouseEnter:M=>M.currentTarget.style.background="var(--color-light)",onMouseLeave:M=>M.currentTarget.style.background="transparent",children:[a.jsx("td",{style:{padding:"var(--space-3) var(--space-4)",fontSize:"0.875rem",color:"var(--color-accent)",borderBottom:"1px solid var(--color-border)"},children:R.client_name}),a.jsx("td",{style:{padding:"var(--space-3) var(--space-4)",fontSize:"0.875rem",color:"var(--color-accent)",borderBottom:"1px solid var(--color-border)"},children:R.project_name}),a.jsx("td",{style:{padding:"var(--space-3) var(--space-4)",fontSize:"0.875rem",color:"var(--color-accent)",borderBottom:"1px solid var(--color-border)"},children:R.step_name}),a.jsx("td",{style:{padding:"var(--space-3) var(--space-4)",borderBottom:"1px solid var(--color-border)"},children:a.jsx("span",{style:{display:"inline-block",padding:"var(--space-1) var(--space-2)",borderRadius:"4px",fontSize:"0.75rem",fontWeight:500,color:"white",background:Nm[R.task_type]||"var(--color-primary)"},children:R.task_type})}),a.jsx("td",{style:{padding:"var(--space-3) var(--space-4)",borderBottom:"1px solid var(--color-border)"},children:a.jsx("button",{onClick:M=>{M.stopPropagation(),Ar(R)},disabled:A===R.id,style:{display:"inline-block",padding:"var(--space-1) var(--space-2)",borderRadius:"4px",fontSize:"0.75rem",fontWeight:500,color:"white",background:Sm[R.status]||"var(--color-primary)",border:"none",cursor:A===R.id?"wait":"pointer",opacity:A===R.id?.7:1,transition:"opacity 0.15s"},children:A===R.id?"Updating...":R.status})})]},R.id))})]}),a.jsx("div",{ref:j,style:{height:"1px"}}),I&&a.jsx("div",{style:{display:"flex",justifyContent:"center",padding:"var(--space-4)",color:"var(--color-primary)",fontSize:"0.875rem"},children:"Loading more..."})]})]})})}const Cm=["Active","Completed","On Hold","Archived"],Em=["Research","Data Analysis","Support","Creative","Custom"],Fm=["GPT-5.4","GPT-5.3","GPT-40","Claude Sonnet"];function _m(){const e=ce(),[t,r]=g.useState([]),[n,i]=g.useState(!0),[s,l]=g.useState(null),[o,c]=g.useState(1),[u,v]=g.useState(0),[f,y]=g.useState(""),[x,b]=g.useState(null),[m,S]=g.useState(null),[h,d]=g.useState(new Set),[p,w]=g.useState(null),[k,z]=g.useState(null),[F,P]=g.useState(null),C=async(j=1)=>{i(!0),l(null);try{const E={page:j,page_size:12,status:"Published"};f&&(E.search=f),x&&(E.category=x),m&&(E.model=m);const L=await ou(E);r(L.items),v(L.pagination.total_pages),c(L.pagination.page)}catch(E){l(E.message)}finally{i(!1)}};g.useEffect(()=>{C(1)},[f,x,m]);const T=j=>{y(j)},A=(j,E)=>{j==="category"?b(E||null):S(E||null)},Y=async j=>{if(!h.has(j.id)){z(j.id);try{await pm({item_type:"agent",item_id:j.id}),d(E=>new Set(E).add(j.id)),P(`Added "${j.name}" to favorites`)}catch(E){P(E.message)}finally{z(null)}}},W=async j=>{w(j.id);try{const E=await nm(j.id);P(`Cloned "${j.name}" successfully`),e(`/agents/${E.id}`)}catch(E){P(E.message)}finally{w(null)}},Ne=j=>{e(`/agents/${j.id}`)},I=j=>{e(`/chat/new?agent=${j.id}`)},he=()=>{e("/agents/create")},de=()=>{o<u&&C(o+1)};return g.useEffect(()=>{if(F){const j=setTimeout(()=>P(null),3e3);return()=>clearTimeout(j)}},[F]),a.jsx(ye,{children:a.jsxs("div",{className:"page-content",style:{padding:"var(--space-6)",paddingTop:"calc(var(--topbar-height) + var(--space-4))"},children:[a.jsxs("div",{className:"page-header",style:{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"var(--space-6)"},children:[a.jsxs("div",{children:[a.jsx("h1",{style:{fontSize:"1.75rem",fontWeight:600,color:"var(--color-accent)",marginBottom:"var(--space-1)"},children:"Marketplace"}),a.jsx("p",{style:{fontSize:"0.875rem",color:"var(--color-primary)"},children:"Discover and use AI agents from the community"})]}),a.jsx("button",{onClick:he,style:{padding:"var(--space-2) var(--space-4)",background:"linear-gradient(90deg, var(--color-teal-start), var(--color-gold-end))",color:"var(--color-secondary)",border:"none",borderRadius:"8px",fontSize:"0.875rem",fontWeight:500,cursor:"pointer"},children:"Create Agent"})]}),a.jsxs("div",{className:"filter-bar",style:{display:"flex",gap:"var(--space-4)",marginBottom:"var(--space-6)",flexWrap:"wrap"},children:[a.jsx("input",{type:"text",placeholder:"Search agents...",value:f,onChange:j=>T(j.target.value),style:{flex:"1 1 200px",minWidth:"200px",padding:"var(--space-2) var(--space-3)",border:"1px solid var(--color-border)",borderRadius:"8px",fontSize:"0.875rem",color:"var(--color-accent)",background:"var(--color-secondary)",outline:"none"}}),a.jsxs("select",{value:x||"",onChange:j=>A("category",j.target.value),style:{padding:"var(--space-2) var(--space-3)",border:"1px solid var(--color-border)",borderRadius:"8px",fontSize:"0.875rem",color:"var(--color-accent)",background:"var(--color-secondary)",cursor:"pointer",minWidth:"150px"},children:[a.jsx("option",{value:"",children:"All Categories"}),Em.map(j=>a.jsx("option",{value:j,children:j},j))]}),a.jsxs("select",{value:m||"",onChange:j=>A("model",j.target.value),style:{padding:"var(--space-2) var(--space-3)",border:"1px solid var(--color-border)",borderRadius:"8px",fontSize:"0.875rem",color:"var(--color-accent)",background:"var(--color-secondary)",cursor:"pointer",minWidth:"150px"},children:[a.jsx("option",{value:"",children:"All Models"}),Fm.map(j=>a.jsx("option",{value:j,children:j},j))]})]}),s&&a.jsxs("div",{className:"error-banner",role:"alert",style:{padding:"var(--space-3) var(--space-4)",background:"#FEF2F2",border:"1px solid #FCA5A5",borderRadius:"6px",color:"#DC2626",marginBottom:"var(--space-4)",display:"flex",justifyContent:"space-between",alignItems:"center"},children:[a.jsx("span",{children:s}),a.jsx("button",{onClick:()=>C(o),style:{padding:"var(--space-1) var(--space-3)",background:"transparent",border:"1px solid #DC2626",borderRadius:"4px",color:"#DC2626",cursor:"pointer",fontSize:"0.75rem"},children:"Retry"})]}),n&&a.jsx("div",{className:"skeleton-container",style:{display:"grid",gridTemplateColumns:"repeat(auto-fill, minmax(280px, 1fr))",gap:"var(--space-4)"},children:Array.from({length:6}).map((j,E)=>a.jsx("div",{className:"skeleton-row",style:{height:"200px",borderRadius:"12px",background:"linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%)",backgroundSize:"200% 100%",animation:"skeleton-pulse 1.5s infinite"}},E))}),!n&&t.length===0&&a.jsxs("div",{className:"empty-state",style:{textAlign:"center",padding:"var(--space-16) var(--space-4)",color:"var(--color-text-secondary)"},children:[a.jsx("p",{style:{fontSize:"1rem",fontWeight:500,color:"var(--color-accent)"},children:"No agents found"}),a.jsx("p",{style:{fontSize:"0.875rem",marginTop:"var(--space-2)",color:"var(--color-primary)"},children:"Try adjusting your filters or create your first agent to get started."})]}),!n&&t.length>0&&a.jsxs(a.Fragment,{children:[a.jsx("div",{className:"agents-grid",style:{display:"grid",gridTemplateColumns:"repeat(auto-fill, minmax(280px, 1fr))",gap:"var(--space-4)"},children:t.map(j=>a.jsxs("div",{className:"agent-card",style:{background:"var(--color-secondary)",border:"1px solid var(--color-border)",borderRadius:"12px",padding:"var(--space-4)",cursor:"pointer",transition:"box-shadow 0.15s, transform 0.15s",display:"flex",flexDirection:"column",gap:"var(--space-3)"},onClick:()=>Ne(j),onMouseEnter:E=>{E.currentTarget.style.boxShadow="0px 4px 16px rgba(0,0,0,0.08)",E.currentTarget.style.transform="translateY(-2px)"},onMouseLeave:E=>{E.currentTarget.style.boxShadow="none",E.currentTarget.style.transform="translateY(0)"},children:[a.jsxs("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"flex-start"},children:[a.jsx("div",{style:{width:"48px",height:"48px",borderRadius:"12px",background:"linear-gradient(135deg, var(--color-teal-start), var(--color-gold-end))",display:"flex",alignItems:"center",justifyContent:"center",color:"var(--color-secondary)",fontSize:"1.25rem",fontWeight:600},children:j.icon||j.name.charAt(0).toUpperCase()}),a.jsxs("div",{style:{display:"flex",gap:"var(--space-2)"},children:[a.jsx("button",{onClick:E=>{E.stopPropagation(),Y(j)},disabled:k===j.id,style:{width:"32px",height:"32px",borderRadius:"8px",border:"1px solid var(--color-border)",background:h.has(j.id)?"var(--color-warning)":"transparent",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",fontSize:"0.875rem",color:h.has(j.id)?"var(--color-secondary)":"var(--color-primary)"},title:"Add to favorites",children:k===j.id?"...":"★"}),a.jsx("button",{onClick:E=>{E.stopPropagation(),W(j)},disabled:p===j.id,style:{width:"32px",height:"32px",borderRadius:"8px",border:"1px solid var(--color-border)",background:"transparent",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",fontSize:"0.75rem",color:"var(--color-primary)"},title:"Clone agent",children:p===j.id?"...":"⧉"})]})]}),a.jsxs("div",{children:[a.jsx("h3",{style:{fontSize:"1rem",fontWeight:600,color:"var(--color-accent)",marginBottom:"var(--space-1)"},children:j.name}),a.jsx("p",{style:{fontSize:"0.8125rem",color:"var(--color-primary)",lineHeight:1.5,display:"-webkit-box",WebkitLineClamp:2,WebkitBoxOrient:"vertical",overflow:"hidden",minHeight:"2.4em"},children:j.description||"No description provided"})]}),a.jsxs("div",{style:{display:"flex",gap:"var(--space-2)",flexWrap:"wrap"},children:[j.category&&a.jsx("span",{style:{padding:"var(--space-1) var(--space-2)",background:"var(--color-light)",borderRadius:"4px",fontSize:"0.6875rem",color:"var(--color-primary)"},children:j.category}),a.jsx("span",{style:{padding:"var(--space-1) var(--space-2)",background:"var(--color-light)",borderRadius:"4px",fontSize:"0.6875rem",color:"var(--color-primary)"},children:j.model})]}),a.jsxs("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",marginTop:"auto",paddingTop:"var(--space-2)"},children:[a.jsxs("span",{style:{fontSize:"0.75rem",color:"var(--color-primary)"},children:[j.usage_count," uses"]}),a.jsx("button",{onClick:E=>{E.stopPropagation(),I(j)},style:{padding:"var(--space-1) var(--space-3)",background:"var(--color-accent)",color:"var(--color-secondary)",border:"none",borderRadius:"6px",fontSize:"0.75rem",fontWeight:500,cursor:"pointer"},children:"Use Agent"})]})]},j.id))}),o<u&&a.jsx("div",{className:"pagination",style:{display:"flex",justifyContent:"center",marginTop:"var(--space-8)"},children:a.jsx("button",{onClick:de,style:{padding:"var(--space-2) var(--space-6)",background:"transparent",border:"1px solid var(--color-border)",borderRadius:"8px",fontSize:"0.875rem",color:"var(--color-accent)",cursor:"pointer"},children:"Load More"})})]}),F&&a.jsx("div",{style:{position:"fixed",bottom:"var(--space-6)",right:"var(--space-6)",padding:"var(--space-3) var(--space-4)",background:"var(--color-accent)",color:"var(--color-secondary)",borderRadius:"8px",fontSize:"0.875rem",boxShadow:"0px 4px 12px rgba(0,0,0,0.15)",zIndex:1e3},children:F})]})})}function Pm({columns:e,data:t,sortable:r=!1,onSort:n,onRowClick:i,isLoading:s=!1}){const[l,o]=yr.useState(null),[c,u]=yr.useState("asc"),v=f=>{if(!r)return;const y=l===f&&c==="asc"?"desc":"asc";o(f),u(y),n==null||n(f,y)};return s?a.jsx("div",{className:"data-table-loading",children:"Loading..."}):t.length===0?a.jsx("div",{className:"data-table-empty",children:"No items found."}):a.jsx("div",{className:"data-table-wrapper",children:a.jsxs("table",{className:"data-table",children:[a.jsx("thead",{children:a.jsx("tr",{children:e.map(f=>a.jsxs("th",{onClick:()=>v(String(f.key)),style:{cursor:r?"pointer":"default"},children:[f.header,r&&l===String(f.key)&&a.jsx("span",{children:c==="asc"?" ↑":" ↓"})]},String(f.key)))})}),a.jsx("tbody",{children:t.map((f,y)=>a.jsx("tr",{onClick:()=>i==null?void 0:i(f),style:{cursor:i?"pointer":"default"},children:e.map(x=>a.jsx("td",{children:x.render?x.render(f[x.key],f):String(f[x.key]??"")},String(x.key)))},y))})]})})}function Tm(){const e=ce(),[t,r]=g.useState([]),[n,i]=g.useState([]),[s,l]=g.useState(!0),[o,c]=g.useState(null),[u,v]=g.useState(!1),[f,y]=g.useState(1),[x,b]=g.useState(0),[m,S]=g.useState({}),[h,d]=g.useState(null),[p,w]=g.useState(null),[k,z]=g.useState({name:"",description:"",client_id:""}),[F,P]=g.useState(null),[C,T]=g.useState(!1),A=async(j={})=>{l(!0),c(null);try{const E=await yl({...j,page:f,page_size:10});r(E.items),b(E.pagination.total_pages)}catch(E){c(E.message)}finally{l(!1)}},Y=async()=>{try{const j=await lu();i(j.items)}catch(j){console.error("Failed to load clients:",j)}};g.useEffect(()=>{Promise.all([A(m),Y()])},[]),g.useEffect(()=>{A(m)},[m,f]),g.useEffect(()=>{if(h){const j=setTimeout(()=>d(null),3e3);return()=>clearTimeout(j)}},[h]);const W=async j=>{if(j.preventDefault(),!k.name.trim()){P("Project name is required");return}if(!k.client_id){P("Please select a client");return}T(!0),P(null);try{await Zh(k),d("Project created successfully"),v(!1),z({name:"",description:"",client_id:""}),A(m)}catch(E){P(E.message)}finally{T(!1)}},Ne=async j=>{if(window.confirm("Archive this project?")){w(j);try{await em(j),d("Project archived"),A(m)}catch(E){d(E.message)}finally{w(null)}}},I=async j=>{if(window.confirm("Delete this project? This cannot be undone.")){w(j);try{await qh(j),d("Project deleted"),A(m)}catch(E){d(E.message)}finally{w(null)}}},he=j=>({display:"inline-block",padding:"var(--space-1) var(--space-2)",borderRadius:"4px",fontSize:"12px",fontWeight:500,color:"#FFFFFF",background:{Active:"#10B981",Completed:"#3B82F6","On Hold":"#F59E0B",Archived:"#6B7280"}[j]||"var(--color-muted)"}),de=[{key:"name",header:"Project Name",render:(j,E)=>a.jsx("span",{style:{color:"var(--color-accent)",fontWeight:500,cursor:"pointer"},onClick:L=>{L.stopPropagation(),e(`/projects/${E.id}`)},children:E.name})},{key:"client_name",header:"Client"},{key:"status",header:"Status",render:j=>a.jsx("span",{style:he(j),children:j})},{key:"task_count",header:"Tasks",render:j=>a.jsx("span",{children:j??0})},{key:"created_at",header:"Created",render:j=>a.jsx("span",{children:new Date(j).toLocaleDateString()})},{key:"id",header:"Actions",render:(j,E)=>a.jsxs("div",{style:{display:"flex",gap:"var(--space-2)"},onClick:L=>L.stopPropagation(),children:[a.jsx("button",{onClick:()=>Ne(E.id),disabled:p===E.id,style:{padding:"var(--space-1) var(--space-2)",fontSize:"12px",border:"1px solid var(--color-border)",borderRadius:"4px",background:"transparent",cursor:p===E.id?"not-allowed":"pointer",color:"var(--color-primary)"},children:p===E.id?"Archiving...":"Archive"}),a.jsx("button",{onClick:()=>I(E.id),disabled:p===E.id,style:{padding:"var(--space-1) var(--space-2)",fontSize:"12px",border:"1px solid #FCA5A5",borderRadius:"4px",background:"transparent",cursor:p===E.id?"not-allowed":"pointer",color:"#DC2626"},children:p===E.id?"Deleting...":"Delete"})]})}];return a.jsxs(ye,{children:[a.jsxs("div",{style:{padding:"var(--space-6)",paddingTop:"calc(var(--topbar-height) + var(--space-6))"},children:[h&&a.jsx("div",{style:{position:"fixed",top:"var(--space-4)",right:"var(--space-4)",padding:"var(--space-3) var(--space-4)",background:"var(--color-accent)",color:"var(--color-secondary)",borderRadius:"6px",zIndex:1e3,fontSize:"14px"},children:h}),a.jsxs("div",{className:"page-header",style:{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"var(--space-6)"},children:[a.jsx("h1",{style:{fontSize:"24px",fontWeight:600,color:"var(--color-accent)"},children:"Projects"}),a.jsx("button",{onClick:()=>v(!0),style:{padding:"var(--space-2) var(--space-4)",background:"linear-gradient(90deg, var(--color-teal-start), var(--color-gold-end))",color:"#FFFFFF",border:"none",borderRadius:"8px",fontSize:"14px",fontWeight:500,cursor:"pointer"},children:"Create Project"})]}),a.jsxs("div",{className:"filter-bar",style:{display:"flex",gap:"var(--space-4)",marginBottom:"var(--space-6)",flexWrap:"wrap"},children:[a.jsx("input",{type:"text",placeholder:"Search projects...",value:m.search||"",onChange:j=>S({...m,search:j.target.value}),style:{padding:"var(--space-2) var(--space-3)",border:"1px solid var(--color-border)",borderRadius:"6px",fontSize:"14px",minWidth:"200px",outline:"none"}}),a.jsxs("select",{value:m.client_id||"",onChange:j=>S({...m,client_id:j.target.value||void 0}),style:{padding:"var(--space-2) var(--space-3)",border:"1px solid var(--color-border)",borderRadius:"6px",fontSize:"14px",minWidth:"150px",background:"var(--color-secondary)",cursor:"pointer"},children:[a.jsx("option",{value:"",children:"All Clients"}),n.map(j=>a.jsx("option",{value:j.id,children:j.name},j.id))]}),a.jsxs("select",{value:m.status||"",onChange:j=>S({...m,status:j.target.value||void 0}),style:{padding:"var(--space-2) var(--space-3)",border:"1px solid var(--color-border)",borderRadius:"6px",fontSize:"14px",minWidth:"150px",background:"var(--color-secondary)",cursor:"pointer"},children:[a.jsx("option",{value:"",children:"All Statuses"}),Cm.map(j=>a.jsx("option",{value:j,children:j},j))]})]}),o&&a.jsxs("div",{className:"error-banner",role:"alert",style:{padding:"var(--space-3) var(--space-4)",background:"#FEF2F2",border:"1px solid #FCA5A5",borderRadius:"6px",color:"#DC2626",marginBottom:"var(--space-4)",display:"flex",justifyContent:"space-between",alignItems:"center"},children:[a.jsx("span",{children:o}),a.jsx("button",{onClick:()=>A(m),style:{padding:"var(--space-1) var(--space-3)",border:"1px solid #DC2626",borderRadius:"4px",background:"transparent",color:"#DC2626",cursor:"pointer",fontSize:"12px"},children:"Retry"})]}),a.jsxs("div",{className:"data-table-wrapper",children:[s&&a.jsx("div",{className:"skeleton-container",style:{display:"flex",flexDirection:"column",gap:"var(--space-2)"},children:Array.from({length:5}).map((j,E)=>a.jsx("div",{className:"skeleton-row",style:{height:"48px",borderRadius:"4px",background:"linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%)",backgroundSize:"200% 100%",animation:"skeleton-pulse 1.5s infinite"}},E))}),!s&&t.length===0&&a.jsxs("div",{className:"empty-state",style:{textAlign:"center",padding:"var(--space-16) var(--space-4)",color:"var(--color-text-secondary)"},children:[a.jsx("p",{style:{fontSize:"1rem",fontWeight:500,color:"var(--color-accent)"},children:"No projects yet"}),a.jsx("p",{style:{fontSize:"0.875rem",marginTop:"var(--space-2)",color:"var(--color-primary)"},children:"Create your first project to get started."}),a.jsx("button",{onClick:()=>v(!0),style:{marginTop:"var(--space-4)",padding:"var(--space-2) var(--space-4)",background:"linear-gradient(90deg, var(--color-teal-start), var(--color-gold-end))",color:"#FFFFFF",border:"none",borderRadius:"8px",fontSize:"14px",fontWeight:500,cursor:"pointer"},children:"Create Project"})]}),!s&&t.length>0&&a.jsx(Pm,{columns:de,data:t,sortable:!0,onRowClick:j=>e(`/projects/${j.id}`)})]}),!s&&x>1&&a.jsxs("div",{style:{display:"flex",justifyContent:"center",alignItems:"center",gap:"var(--space-4)",marginTop:"var(--space-6)"},children:[a.jsx("button",{onClick:()=>y(j=>Math.max(1,j-1)),disabled:f===1,style:{padding:"var(--space-2) var(--space-3)",border:"1px solid var(--color-border)",borderRadius:"6px",background:"transparent",cursor:f===1?"not-allowed":"pointer",color:f===1?"var(--color-muted)":"var(--color-accent)"},children:"Previous"}),a.jsxs("span",{style:{fontSize:"14px",color:"var(--color-primary)"},children:["Page ",f," of ",x]}),a.jsx("button",{onClick:()=>y(j=>Math.min(x,j+1)),disabled:f===x,style:{padding:"var(--space-2) var(--space-3)",border:"1px solid var(--color-border)",borderRadius:"6px",background:"transparent",cursor:f===x?"not-allowed":"pointer",color:f===x?"var(--color-muted)":"var(--color-accent)"},children:"Next"})]}),u&&a.jsx("div",{style:{position:"fixed",top:0,left:0,right:0,bottom:0,background:"rgba(0, 0, 0, 0.5)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:1e3},onClick:()=>v(!1),children:a.jsxs("div",{style:{background:"var(--color-secondary)",borderRadius:"12px",padding:"var(--space-6)",width:"100%",maxWidth:"480px",boxShadow:"0px 4px 24px rgba(0, 0, 0, 0.15)"},onClick:j=>j.stopPropagation(),children:[a.jsx("h2",{style:{fontSize:"20px",fontWeight:600,color:"var(--color-accent)",marginBottom:"var(--space-6)"},children:"Create Project"}),a.jsxs("form",{onSubmit:W,children:[F&&a.jsx("div",{style:{padding:"var(--space-2) var(--space-3)",background:"#FEF2F2",border:"1px solid #FCA5A5",borderRadius:"6px",color:"#DC2626",marginBottom:"var(--space-4)",fontSize:"14px"},children:F}),a.jsxs("div",{style:{marginBottom:"var(--space-4)"},children:[a.jsxs("label",{style:{display:"block",marginBottom:"var(--space-1)",fontSize:"14px",fontWeight:500,color:"var(--color-accent)"},children:["Project Name ",a.jsx("span",{style:{color:"#DC2626"},children:"*"})]}),a.jsx("input",{type:"text",value:k.name,onChange:j=>z({...k,name:j.target.value}),style:{width:"100%",padding:"var(--space-2) var(--space-3)",border:"1px solid var(--color-border)",borderRadius:"6px",fontSize:"14px",outline:"none"},placeholder:"Enter project name"})]}),a.jsxs("div",{style:{marginBottom:"var(--space-4)"},children:[a.jsx("label",{style:{display:"block",marginBottom:"var(--space-1)",fontSize:"14px",fontWeight:500,color:"var(--color-accent)"},children:"Description"}),a.jsx("textarea",{value:k.description||"",onChange:j=>z({...k,description:j.target.value}),rows:3,style:{width:"100%",padding:"var(--space-2) var(--space-3)",border:"1px solid var(--color-border)",borderRadius:"6px",fontSize:"14px",outline:"none",resize:"vertical",fontFamily:"inherit"},placeholder:"Enter project description (optional)"})]}),a.jsxs("div",{style:{marginBottom:"var(--space-6)"},children:[a.jsxs("label",{style:{display:"block",marginBottom:"var(--space-1)",fontSize:"14px",fontWeight:500,color:"var(--color-accent)"},children:["Client ",a.jsx("span",{style:{color:"#DC2626"},children:"*"})]}),a.jsxs("select",{value:k.client_id,onChange:j=>z({...k,client_id:j.target.value}),style:{width:"100%",padding:"var(--space-2) var(--space-3)",border:"1px solid var(--color-border)",borderRadius:"6px",fontSize:"14px",background:"var(--color-secondary)",cursor:"pointer"},children:[a.jsx("option",{value:"",children:"Select a client"}),n.map(j=>a.jsx("option",{value:j.id,children:j.name},j.id))]})]}),a.jsxs("div",{style:{display:"flex",justifyContent:"flex-end",gap:"var(--space-3)"},children:[a.jsx("button",{type:"button",onClick:()=>{v(!1),z({name:"",description:"",client_id:""}),P(null)},style:{padding:"var(--space-2) var(--space-4)",border:"1px solid var(--color-border)",borderRadius:"8px",background:"transparent",fontSize:"14px",cursor:"pointer",color:"var(--color-primary)"},children:"Cancel"}),a.jsx("button",{type:"submit",disabled:C,style:{padding:"var(--space-2) var(--space-4)",background:"linear-gradient(90deg, var(--color-teal-start), var(--color-gold-end))",color:"#FFFFFF",border:"none",borderRadius:"8px",fontSize:"14px",fontWeight:500,cursor:C?"not-allowed":"pointer",opacity:C?.7:1},children:C?"Creating...":"Create Project"})]})]})]})})]}),a.jsx("style",{children:`
        @keyframes skeleton-pulse {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
        .data-table {
          width: 100%;
          border-collapse: collapse;
          background: var(--color-secondary);
          border-radius: 8px;
          overflow: hidden;
          box-shadow: 0px 1px 3px rgba(0, 0, 0, 0.08);
        }
        .data-table th {
          text-align: left;
          padding: var(--space-3) var(--space-4);
          background: var(--color-light);
          font-size: 12px;
          font-weight: 600;
          color: var(--color-primary);
          text-transform: uppercase;
          letter-spacing: 0.5px;
          border-bottom: 1px solid var(--color-border);
        }
        .data-table td {
          padding: var(--space-3) var(--space-4);
          font-size: 14px;
          color: var(--color-accent);
          border-bottom: 1px solid var(--color-border);
        }
        .data-table tr:last-child td {
          border-bottom: none;
        }
        .data-table tbody tr:hover {
          background: rgba(0, 0, 0, 0.02);
        }
      `})]})}function Rm(){const e=ce(),[t,r]=g.useState([]),[n,i]=g.useState(!0),[s,l]=g.useState(null),[o,c]=g.useState("all"),[u,v]=g.useState(null),f=async()=>{i(!0),l(null);try{const m={};o!=="all"&&(m.type=o);const S=await um(m);r(S.items)}catch(m){l(m.message)}finally{i(!1)}};g.useEffect(()=>{f()},[o]);const y=m=>{c(m)},x=async(m,S)=>{if(S.stopPropagation(),!u){v(m);try{await fm(m),r(h=>h.filter(d=>d.id!==m))}catch(h){l(h.message)}finally{v(null)}}},b=m=>{m.item_type==="agent"?e("/marketplace"):m.item_type==="project"&&e("/projects")};return a.jsx(ye,{children:a.jsxs("div",{className:"page-content",style:{padding:"var(--space-6)"},children:[a.jsxs("div",{className:"page-header",style:{marginBottom:"var(--space-6)"},children:[a.jsx("h1",{style:{fontSize:"1.75rem",fontWeight:600,color:"var(--color-accent)",marginBottom:"var(--space-2)"},children:"Favorites"}),a.jsx("p",{style:{fontSize:"0.875rem",color:"var(--color-primary)",marginBottom:"var(--space-4)"},children:"Your saved agents and projects"})]}),a.jsx("div",{className:"filter-tabs",style:{display:"flex",gap:"var(--space-2)",marginBottom:"var(--space-6)"},children:["all","agent","project"].map(m=>a.jsx("button",{onClick:()=>y(m),style:{padding:"var(--space-2) var(--space-4)",borderRadius:"8px",border:o===m?"2px solid var(--color-warning)":"1px solid var(--color-border)",background:o===m?"rgba(70, 175, 184, 0.1)":"var(--color-secondary)",color:o===m?"var(--color-accent)":"var(--color-primary)",fontWeight:o===m?500:400,fontSize:"0.875rem",cursor:"pointer",transition:"all 0.15s"},children:m==="all"?"All":m==="agent"?"Agents":"Projects"},m))}),s&&a.jsx("div",{className:"error-banner",role:"alert",style:{padding:"var(--space-3) var(--space-4)",background:"#FEF2F2",border:"1px solid #FCA5A5",borderRadius:"6px",color:"#DC2626",marginBottom:"var(--space-4)"},children:s}),n&&a.jsx("div",{className:"skeleton-container",style:{display:"flex",flexDirection:"column",gap:"var(--space-4)"},children:Array.from({length:5}).map((m,S)=>a.jsx("div",{className:"skeleton-row",style:{height:"96px",borderRadius:"12px",background:"linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%)",backgroundSize:"200% 100%",animation:"skeleton-pulse 1.5s infinite"}},S))}),!n&&t.length===0&&a.jsxs("div",{className:"empty-state",style:{textAlign:"center",padding:"var(--space-16) var(--space-4)",color:"var(--color-text-secondary)"},children:[a.jsx("p",{style:{fontSize:"1rem",fontWeight:500,color:"var(--color-accent)"},children:"No favorites yet"}),a.jsx("p",{style:{fontSize:"0.875rem",marginTop:"var(--space-2)",color:"var(--color-primary)"},children:"Save agents or projects to quickly access them here."})]}),!n&&t.length>0&&a.jsx("div",{className:"favorites-grid",style:{display:"grid",gridTemplateColumns:"repeat(auto-fill, minmax(300px, 1fr))",gap:"var(--space-4)"},children:t.map(m=>a.jsxs("div",{onClick:()=>b(m),style:{background:"var(--color-secondary)",border:"1px solid var(--color-border)",borderRadius:"12px",padding:"var(--space-4)",cursor:"pointer",transition:"box-shadow 0.15s, transform 0.15s",position:"relative"},onMouseEnter:S=>{S.currentTarget.style.boxShadow="0px 4px 16px rgba(0, 0, 0, 0.08)",S.currentTarget.style.transform="translateY(-2px)"},onMouseLeave:S=>{S.currentTarget.style.boxShadow="none",S.currentTarget.style.transform="translateY(0)"},children:[a.jsxs("div",{style:{display:"flex",alignItems:"flex-start",justifyContent:"space-between"},children:[a.jsxs("div",{style:{flex:1},children:[a.jsx("div",{style:{display:"inline-block",padding:"var(--space-1) var(--space-2)",background:m.item_type==="agent"?"rgba(70, 175, 184, 0.15)":"rgba(217, 164, 57, 0.15)",color:m.item_type==="agent"?"var(--color-warning)":"var(--color-gold-end)",borderRadius:"4px",fontSize:"0.75rem",fontWeight:500,textTransform:"capitalize",marginBottom:"var(--space-2)"},children:m.item_type}),a.jsx("h3",{style:{fontSize:"1rem",fontWeight:500,color:"var(--color-accent)",marginBottom:"var(--space-1)",lineHeight:1.4},children:m.item_name}),m.item_description&&a.jsx("p",{style:{fontSize:"0.875rem",color:"var(--color-primary)",lineHeight:1.5,overflow:"hidden",textOverflow:"ellipsis",display:"-webkit-box",WebkitLineClamp:2,WebkitBoxOrient:"vertical"},children:m.item_description})]}),a.jsx("button",{onClick:S=>x(m.id,S),disabled:u===m.id,style:{padding:"var(--space-1) var(--space-2)",background:"transparent",border:"1px solid var(--color-border)",borderRadius:"6px",color:u===m.id?"var(--color-muted)":"var(--color-primary)",fontSize:"0.75rem",cursor:u===m.id?"not-allowed":"pointer",transition:"all 0.15s",whiteSpace:"nowrap"},onMouseEnter:S=>{u!==m.id&&(S.currentTarget.style.borderColor="#DC2626",S.currentTarget.style.color="#DC2626")},onMouseLeave:S=>{S.currentTarget.style.borderColor="var(--color-border)",S.currentTarget.style.color="var(--color-primary)"},children:u===m.id?"Removing...":"Remove"})]}),a.jsxs("div",{style:{marginTop:"var(--space-3)",paddingTop:"var(--space-3)",borderTop:"1px solid var(--color-border)",fontSize:"0.75rem",color:"var(--color-primary)"},children:["Added ",new Date(m.created_at).toLocaleDateString()]})]},m.id))})]})})}const $m=[{key:"identity",label:"Identity"},{key:"instructions",label:"Instructions"},{key:"intelligence",label:"Intelligence"},{key:"knowledge",label:"Knowledge"},{key:"preview",label:"Test & Preview"},{key:"publish",label:"Publish"}],Am=[{id:"robot",src:`${N}/icons/agent-creation-8.svg`},{id:"chat",src:`${N}/icons/agent-creation-9.svg`},{id:"heart",src:`${N}/icons/agent-creation-10.svg`},{id:"bolt",src:`${N}/icons/agent-creation-11.svg`},{id:"chart",src:`${N}/icons/agent-creation-12.svg`},{id:"star",src:`${N}/icons/rain-cloud.svg`}];function Lm(){const e=ce(),{state:t,setState:r}=$r(),[n,i]=g.useState(""),[s,l]=g.useState(""),[o,c]=g.useState(null);g.useEffect(()=>{t.identity&&(i(t.identity.name),l(t.identity.description),c(t.identity.icon))},[]);const u=(m,S)=>{m==="name"&&i(S),m==="description"&&l(S)},v=m=>{c(m===o?null:m)},f=()=>{r(m=>({...m,identity:{name:n,description:s,icon:o}})),e("/agents/create/instructions")},y=()=>{window.confirm("Discard changes?")&&e("/")},x=()=>{window.confirm("Discard changes?")&&e("/")},b=1/6*100;return a.jsx(ye,{children:a.jsxs("div",{className:"wizard-page",children:[a.jsxs("div",{className:"wizard-layout",children:[a.jsxs("aside",{className:"wizard-sidebar",children:[a.jsxs("div",{className:"wizard-sidebar-header",children:[a.jsx("span",{className:"wizard-sidebar-title",children:"Create Agent"}),a.jsx("div",{className:"wizard-progress-bar",children:a.jsx("div",{className:"wizard-progress-fill",style:{width:`${b}%`}})}),a.jsx("span",{className:"wizard-progress-text",children:"5% completed"})]}),a.jsx("div",{className:"wizard-divider"}),a.jsx("nav",{className:"wizard-stepper",children:$m.map((m,S)=>a.jsxs("div",{className:`wizard-step ${S===0?"active":""}`,children:[a.jsx("div",{className:`wizard-step-circle ${S===0?"active":""}`}),a.jsx("span",{className:`wizard-step-label ${S===0?"active":""}`,children:m.label})]},m.key))})]}),a.jsxs("main",{className:"wizard-content",children:[a.jsxs("div",{className:"wizard-content-header",children:[a.jsxs("div",{className:"wizard-tab",children:[a.jsx("span",{className:"wizard-tab-text",children:"Agent creation"}),a.jsx("button",{className:"wizard-tab-close",onClick:x,children:a.jsx("img",{src:`${N}/icons/agent-creation-6.svg`,alt:"close",style:{width:16,height:16}})})]}),a.jsx("button",{className:"wizard-add-tab",children:a.jsx("img",{src:`${N}/icons/plus.svg`,alt:"add",style:{width:14,height:14}})})]}),a.jsxs("div",{className:"wizard-form-area",children:[a.jsxs("div",{className:"wizard-form-header",children:[a.jsx("h1",{className:"wizard-form-title",children:"Create Your Agent Identity"}),a.jsx("p",{className:"wizard-form-subtitle",children:"Start with the basics - what to call this agent and how to identify it across your workspace"})]}),a.jsxs("div",{className:"wizard-form",children:[a.jsxs("div",{className:"form-field",children:[a.jsx("label",{className:"form-label",children:"Agent Name *"}),a.jsx("input",{type:"text",className:"form-input",placeholder:"e.g., Research Assistant, Data Analyst...",value:n,onChange:m=>u("name",m.target.value)})]}),a.jsxs("div",{className:"form-field",children:[a.jsxs("label",{className:"form-label",children:["Agent Description",a.jsx("img",{src:`${N}/icons/info-circle.svg`,alt:"info",className:"form-label-icon"})]}),a.jsx("textarea",{className:"form-textarea",placeholder:"Describe what your agent does...",value:s,onChange:m=>u("description",m.target.value),rows:4})]}),a.jsxs("div",{className:"form-field",children:[a.jsx("label",{className:"form-label",children:"Select Agent Icon"}),a.jsx("div",{className:"icon-selector",children:Am.map(m=>a.jsx("button",{className:`icon-option ${o===m.id?"selected":""}`,onClick:()=>v(m.id),children:a.jsx("img",{src:m.src,alt:m.id,style:{width:24,height:24}})},m.id))})]})]})]}),a.jsxs("div",{className:"wizard-footer",children:[a.jsx("button",{className:"btn-secondary",onClick:y,children:"Previous"}),a.jsx("button",{className:"btn-primary",onClick:f,disabled:!n.trim(),children:"Next"})]})]}),a.jsxs("aside",{className:"chat-panel",children:[a.jsxs("div",{className:"chat-panel-header",children:[a.jsx("span",{className:"chat-panel-title",children:"Chat"}),a.jsxs("div",{className:"chat-panel-actions",children:[a.jsx("img",{src:`${N}/icons/clock-fast-forward.svg`,alt:"history",style:{width:18,height:18}}),a.jsx("img",{src:`${N}/icons/agent-creation-7.svg`,alt:"expand",style:{width:11,height:11}})]})]}),a.jsx("div",{className:"chat-panel-content",children:a.jsxs("div",{className:"chat-message",children:[a.jsx("p",{className:"chat-message-text",children:"Create an agent to automate tasks, generate insights, and support your workflows. Customize its behavior, knowledge, and capabilities to get consistent, goal-driven results"}),a.jsxs("div",{className:"chat-message-meta",children:[a.jsxs("span",{className:"chat-message-time",children:[a.jsx("img",{src:`${N}/icons/clock.svg`,alt:"clock",style:{width:16,height:16}}),"2s"]}),a.jsx("button",{className:"chat-action-btn",children:a.jsx("img",{src:`${N}/icons/copy-06.svg`,alt:"copy",style:{width:16,height:16}})}),a.jsx("button",{className:"chat-action-btn",children:a.jsx("img",{src:`${N}/icons/thumbs-up.svg`,alt:"thumbs up",style:{width:16,height:16}})}),a.jsx("button",{className:"chat-action-btn",children:a.jsx("img",{src:`${N}/icons/thumbs-down.svg`,alt:"thumbs down",style:{width:16,height:16}})}),a.jsx("button",{className:"chat-action-btn",children:a.jsx("img",{src:`${N}/icons/container-6.svg`,alt:"more",style:{width:16,height:16}})})]})]})}),a.jsxs("div",{className:"chat-panel-input",children:[a.jsx("textarea",{className:"chat-input",placeholder:"Type here",rows:2}),a.jsxs("div",{className:"chat-input-actions",children:[a.jsxs("div",{className:"chat-input-left",children:[a.jsxs("div",{className:"chat-select",children:[a.jsx("span",{children:"Agent"}),a.jsx("img",{src:`${N}/icons/chevron-down.svg`,alt:"chevron",style:{width:18,height:18}})]}),a.jsxs("div",{className:"chat-select",children:[a.jsx("span",{children:"Auto"}),a.jsx("img",{src:`${N}/icons/chevron-down.svg`,alt:"chevron",style:{width:18,height:18}})]})]}),a.jsxs("div",{className:"chat-input-right",children:[a.jsx("button",{className:"chat-input-btn",children:a.jsx("img",{src:`${N}/icons/plus.svg`,alt:"plus",style:{width:18,height:18}})}),a.jsx("button",{className:"chat-input-btn",children:a.jsx("img",{src:`${N}/icons/microphone-01.svg`,alt:"mic",style:{width:18,height:18}})}),a.jsx("button",{className:"chat-input-btn send",children:a.jsx("img",{src:`${N}/icons/arrow-3-2.svg`,alt:"send",style:{width:12,height:12}})})]})]})]})]})]}),a.jsx("style",{children:`
          .wizard-page {
            position: relative;
            min-height: 100%;
            background: linear-gradient(155deg, #FFFFFF 0%, #F6F9F8 100%);
          }
          .wizard-layout {
            display: flex;
            min-height: calc(100vh - var(--topbar-height));
            padding-top: var(--space-4);
          }
          .wizard-sidebar {
            width: 197px;
            min-width: 197px;
            background: #FFFFFF;
            border: 1px solid var(--color-border);
            border-radius: 8px;
            margin-left: var(--space-4);
            padding: var(--space-4);
            display: flex;
            flex-direction: column;
            height: fit-content;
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
            width: 100%;
            height: 6px;
            background: rgba(223, 231, 232, 0.6);
            border-radius: 888px;
            overflow: hidden;
          }
          .wizard-progress-fill {
            height: 100%;
            background: linear-gradient(153deg, var(--color-teal-start) 0%, var(--color-gold-end) 100%);
            border-radius: 888px;
            transition: width 0.3s ease;
          }
          .wizard-progress-text {
            font-size: 10px;
            font-weight: 400;
            color: var(--color-primary);
            letter-spacing: -0.1px;
          }
          .wizard-divider {
            height: 1px;
            background: var(--color-border);
            margin: var(--space-4) 0;
          }
          .wizard-stepper {
            display: flex;
            flex-direction: column;
            gap: var(--space-5);
          }
          .wizard-step {
            display: flex;
            align-items: center;
            gap: var(--space-2);
          }
          .wizard-step-circle {
            width: 14px;
            height: 14px;
            border-radius: 50%;
            border: 1px solid var(--color-border);
            flex-shrink: 0;
          }
          .wizard-step-circle.active {
            border: 2px solid var(--color-teal-start);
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
          .wizard-content {
            flex: 1;
            display: flex;
            flex-direction: column;
            margin: 0 var(--space-4);
            background: #FFFFFF;
            border: 1px solid var(--color-border);
            border-radius: 0;
            overflow: hidden;
          }
          .wizard-content-header {
            display: flex;
            align-items: center;
            gap: var(--space-2);
            padding: var(--space-2) var(--space-4);
            border-bottom: 1px solid var(--color-border);
            background: #FFFFFF;
          }
          .wizard-tab {
            display: flex;
            align-items: center;
            gap: var(--space-2);
            padding: var(--space-2) var(--space-3);
            background: #FFFFFF;
            border-radius: 4px;
          }
          .wizard-tab-text {
            font-size: 12px;
            font-weight: 400;
            color: var(--color-accent);
            letter-spacing: -0.12px;
          }
          .wizard-tab-close {
            background: none;
            border: none;
            cursor: pointer;
            padding: 0;
            display: flex;
            align-items: center;
            justify-content: center;
          }
          .wizard-add-tab {
            background: none;
            border: none;
            cursor: pointer;
            padding: var(--space-1);
            display: flex;
            align-items: center;
            justify-content: center;
          }
          .wizard-form-area {
            flex: 1;
            padding: var(--space-8) var(--space-6);
            overflow-y: auto;
          }
          .wizard-form-header {
            margin-bottom: var(--space-8);
          }
          .wizard-form-title {
            font-size: 18px;
            font-weight: 500;
            color: var(--color-accent);
            margin-bottom: var(--space-2);
          }
          .wizard-form-subtitle {
            font-size: 14px;
            font-weight: 400;
            color: var(--color-primary);
          }
          .wizard-form {
            display: flex;
            flex-direction: column;
            gap: var(--space-6);
            max-width: 771px;
          }
          .form-field {
            display: flex;
            flex-direction: column;
            gap: var(--space-2);
          }
          .form-label {
            font-size: 12px;
            font-weight: 400;
            color: var(--color-primary);
            letter-spacing: -0.12px;
            display: flex;
            align-items: center;
            gap: var(--space-1);
          }
          .form-label-icon {
            width: 15px;
            height: 15px;
          }
          .form-input {
            height: 40px;
            padding: 0 var(--space-4);
            border: 1px solid var(--color-border);
            border-radius: 8px;
            font-size: 14px;
            font-weight: 400;
            color: var(--color-accent);
            background: #FFFFFF;
            outline: none;
            letter-spacing: -0.28px;
          }
          .form-input::placeholder {
            color: rgba(116, 119, 122, 0.5);
          }
          .form-input:focus {
            border-color: var(--color-teal-start);
          }
          .form-textarea {
            padding: var(--space-3) var(--space-4);
            border: 1px solid var(--color-border);
            border-radius: 8px;
            font-size: 14px;
            font-weight: 400;
            color: var(--color-accent);
            background: #FFFFFF;
            outline: none;
            resize: vertical;
            min-height: 113px;
            font-family: var(--font-inter);
            letter-spacing: -0.28px;
            line-height: 23px;
          }
          .form-textarea::placeholder {
            color: rgba(116, 119, 122, 0.5);
          }
          .form-textarea:focus {
            border-color: var(--color-teal-start);
          }
          .icon-selector {
            display: flex;
            gap: var(--space-3);
          }
          .icon-option {
            width: 54px;
            height: 54px;
            display: flex;
            align-items: center;
            justify-content: center;
            background: #FFFFFF;
            border: 1px solid var(--color-border);
            border-radius: 8px;
            cursor: pointer;
            transition: border-color 0.15s, background 0.15s;
          }
          .icon-option:hover {
            border-color: var(--color-teal-start);
          }
          .icon-option.selected {
            border-color: var(--color-teal-start);
            background: rgba(70, 175, 184, 0.1);
          }
          .wizard-footer {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: var(--space-4) var(--space-4);
            background: #FFFEFE;
            border-radius: 8px;
            box-shadow: 0px -2px 17px 0px rgba(55, 99, 103, 0.08);
            margin: var(--space-4);
          }
          .btn-primary {
            height: 40px;
            padding: 0 var(--space-4);
            min-width: 120px;
            background: var(--color-teal-start);
            color: #FFFFFF;
            border: none;
            border-radius: 8px;
            font-size: 14px;
            font-weight: 500;
            cursor: pointer;
            transition: opacity 0.15s;
          }
          .btn-primary:hover:not(:disabled) {
            opacity: 0.9;
          }
          .btn-primary:disabled {
            opacity: 0.5;
            cursor: not-allowed;
          }
          .btn-secondary {
            height: 40px;
            padding: 0 var(--space-4);
            min-width: 96px;
            background: #FFFFFF;
            color: var(--color-accent);
            border: 1px solid var(--color-teal-start);
            border-radius: 8px;
            font-size: 14px;
            font-weight: 500;
            cursor: pointer;
            transition: background 0.15s;
          }
          .btn-secondary:hover {
            background: rgba(70, 175, 184, 0.05);
          }
          .chat-panel {
            width: 409px;
            min-width: 409px;
            background: #FFFFFF;
            border: 1px solid var(--color-border);
            display: flex;
            flex-direction: column;
            margin-right: var(--space-4);
          }
          .chat-panel-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: var(--space-3) var(--space-4);
            border-bottom: 1px solid var(--color-border);
          }
          .chat-panel-title {
            font-size: 12px;
            font-weight: 400;
            color: var(--color-accent);
            letter-spacing: -0.12px;
          }
          .chat-panel-actions {
            display: flex;
            align-items: center;
            gap: var(--space-3);
          }
          .chat-panel-content {
            flex: 1;
            padding: var(--space-4);
            overflow-y: auto;
          }
          .chat-message {
            display: flex;
            flex-direction: column;
            gap: var(--space-4);
          }
          .chat-message-text {
            font-size: 14px;
            font-weight: 400;
            color: var(--color-accent);
            line-height: 150%;
            letter-spacing: -0.15px;
          }
          .chat-message-meta {
            display: flex;
            align-items: center;
            gap: var(--space-4);
          }
          .chat-message-time {
            display: flex;
            align-items: center;
            gap: var(--space-1);
            font-size: 11px;
            font-weight: 400;
            color: var(--color-primary);
            letter-spacing: -0.12px;
          }
          .chat-action-btn {
            background: none;
            border: none;
            cursor: pointer;
            padding: 0;
            display: flex;
            align-items: center;
            justify-content: center;
          }
          .chat-panel-input {
            padding: var(--space-3);
            border: 1px solid var(--color-border);
            border-radius: 8px;
            margin: var(--space-3);
            display: flex;
            flex-direction: column;
            gap: var(--space-3);
          }
          .chat-input {
            border: none;
            outline: none;
            font-size: 14px;
            font-weight: 400;
            color: var(--color-accent);
            resize: none;
            font-family: var(--font-inter);
            letter-spacing: -0.35px;
          }
          .chat-input::placeholder {
            color: var(--color-primary);
          }
          .chat-input-actions {
            display: flex;
            justify-content: space-between;
            align-items: center;
          }
          .chat-input-left {
            display: flex;
            gap: var(--space-2);
          }
          .chat-select {
            display: flex;
            align-items: center;
            gap: var(--space-2);
            padding: var(--space-1) var(--space-3);
            background: var(--color-light);
            border-radius: 8px;
            font-size: 14px;
            font-weight: 400;
            color: var(--color-primary);
            letter-spacing: -0.28px;
            cursor: pointer;
          }
          .chat-input-right {
            display: flex;
            gap: var(--space-2);
          }
          .chat-input-btn {
            width: 30px;
            height: 30px;
            border: 1px solid var(--color-border);
            border-radius: 58px;
            background: none;
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            transition: background 0.15s;
          }
          .chat-input-btn:hover {
            background: rgba(0, 0, 0, 0.03);
          }
          .chat-input-btn.send {
            background: none;
          }
        `})]})})}function Im(){const e=ce(),[t,r]=g.useState([]),[n,i]=g.useState(!0),[s,l]=g.useState(null),[o,c]=g.useState(null),u=async()=>{i(!0),l(null);try{const b=(await cu({})).items.filter(m=>m.is_archived);r(b)}catch(x){l(x.message)}finally{i(!1)}};g.useEffect(()=>{u()},[]);const v=async x=>{if(window.confirm("Delete this chat permanently?")){c(x);try{await lm(x),r(b=>b.filter(m=>m.id!==x))}catch(b){l(b.message)}finally{c(null)}}},f=x=>{e(`/chat/${x}`)},y=x=>x?new Date(x).toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"}):"";return a.jsx(ye,{children:a.jsxs("div",{className:"page-content",style:{padding:"var(--space-6)"},children:[a.jsxs("div",{className:"page-header",style:{marginBottom:"var(--space-6)",paddingTop:"var(--space-16)"},children:[a.jsx("h1",{style:{fontSize:"1.75rem",fontWeight:600,color:"var(--color-accent)",marginBottom:"var(--space-2)"},children:"Archives"}),a.jsx("p",{style:{fontSize:"0.875rem",color:"var(--color-primary)"},children:"View and manage your archived chats"})]}),s&&a.jsx("div",{className:"error-banner",role:"alert",style:{padding:"var(--space-3) var(--space-4)",background:"#FEF2F2",border:"1px solid #FCA5A5",borderRadius:"6px",color:"#DC2626",marginBottom:"var(--space-4)"},children:s}),n&&a.jsx("div",{className:"skeleton-container",style:{display:"flex",flexDirection:"column",gap:"var(--space-2)"},children:Array.from({length:5}).map((x,b)=>a.jsx("div",{className:"skeleton-row",style:{height:"72px",borderRadius:"8px",background:"linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%)",backgroundSize:"200% 100%",animation:"skeleton-pulse 1.5s infinite"}},b))}),!n&&t.length===0&&a.jsxs("div",{className:"empty-state",style:{textAlign:"center",padding:"var(--space-16) var(--space-4)",color:"var(--color-text-secondary)"},children:[a.jsx("p",{style:{fontSize:"1rem",fontWeight:500,color:"var(--color-primary)"},children:"No archived chats"}),a.jsx("p",{style:{fontSize:"0.875rem",marginTop:"var(--space-2)",color:"var(--color-primary)"},children:"Chats you archive will appear here for easy access."})]}),!n&&t.length>0&&a.jsx("div",{className:"archives-list",style:{display:"flex",flexDirection:"column",gap:"var(--space-3)"},children:t.map(x=>a.jsxs("div",{className:"archive-item",style:{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"var(--space-4)",background:"var(--color-secondary)",border:"1px solid var(--color-border)",borderRadius:"8px",cursor:"pointer",transition:"box-shadow 0.15s, transform 0.15s"},onClick:()=>f(x.id),onMouseEnter:b=>{b.currentTarget.style.boxShadow="0px 4px 12px rgba(0,0,0,0.08)",b.currentTarget.style.transform="translateY(-1px)"},onMouseLeave:b=>{b.currentTarget.style.boxShadow="none",b.currentTarget.style.transform="none"},children:[a.jsxs("div",{style:{flex:1,minWidth:0},children:[a.jsx("div",{style:{fontSize:"0.9375rem",fontWeight:500,color:"var(--color-accent)",marginBottom:"var(--space-1)",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"},children:x.title}),a.jsxs("div",{style:{display:"flex",alignItems:"center",gap:"var(--space-3)",fontSize:"0.75rem",color:"var(--color-primary)"},children:[x.agent_name&&a.jsxs("span",{children:["Agent: ",x.agent_name]}),x.project_name&&a.jsxs("span",{children:["Project: ",x.project_name]}),x.last_message_at&&a.jsxs("span",{children:["Last message: ",y(x.last_message_at)]}),!x.last_message_at&&x.created_at&&a.jsxs("span",{children:["Created: ",y(x.created_at)]})]})]}),a.jsx("button",{onClick:b=>{b.stopPropagation(),v(x.id)},disabled:o===x.id,style:{padding:"var(--space-2) var(--space-3)",fontSize:"0.8125rem",fontWeight:500,color:"#DC2626",background:"transparent",border:"1px solid #FCA5A5",borderRadius:"6px",cursor:o===x.id?"not-allowed":"pointer",opacity:o===x.id?.6:1,transition:"background 0.15s",marginLeft:"var(--space-4)",flexShrink:0},onMouseEnter:b=>{o!==x.id&&(b.currentTarget.style.background="#FEF2F2")},onMouseLeave:b=>{b.currentTarget.style.background="transparent"},children:o===x.id?"Deleting...":"Delete"})]},x.id))})]})})}function Dm(){var w;const e=ce(),[t,r]=g.useState(null),[n,i]=g.useState([]),[s,l]=g.useState(!1),[o,c]=g.useState(!0),[u,v]=g.useState(null),[f,y]=g.useState("");g.useEffect(()=>{(async()=>{c(!0),v(null);try{const z=await ou({status:"Published"});i(z.items)}catch(z){v(z.message)}finally{c(!1)}})()},[]);const x=k=>{r(k===""?null:k)},b=async k=>{if(k.preventDefault(),!!f.trim()){l(!0),v(null);try{const z={agent_id:t,initial_message:f.trim()},F=await im(z);e(`/chat/${F.id}`)}catch(z){v(z.message),l(!1)}}},m=()=>{y(""),r(null)},S=()=>{e("/projects")},h=()=>{e("/notifications")},d=()=>{},p=()=>{};return a.jsx(ye,{onNewChat:m,onCreateProject:S,onNotificationsClick:h,onSearchClick:d,onThemeToggle:p,children:a.jsxs("div",{className:"new-chat-layout",children:[u&&a.jsx("div",{className:"error-banner",role:"alert",style:{padding:"var(--space-3) var(--space-4)",background:"#FEF2F2",border:"1px solid #FCA5A5",borderRadius:"6px",color:"#DC2626",marginBottom:"var(--space-4)"},children:u}),a.jsxs("div",{className:"new-chat-content",children:[a.jsxs("div",{className:"new-chat-header",children:[a.jsx("h1",{className:"new-chat-title",children:"Start a New Chat"}),a.jsx("p",{className:"new-chat-subtitle",children:"Select an agent and send your first message"})]}),a.jsxs("div",{className:"agent-selector",children:[a.jsx("label",{htmlFor:"agent-select",className:"agent-selector-label",children:"Select Agent"}),o?a.jsx("div",{className:"skeleton-container",style:{display:"flex",flexDirection:"column",gap:"var(--space-2)"},children:a.jsx("div",{className:"skeleton-row",style:{height:"44px",borderRadius:"8px",background:"linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%)",backgroundSize:"200% 100%",animation:"skeleton-pulse 1.5s infinite"}})}):a.jsxs("select",{id:"agent-select",className:"agent-selector-dropdown",value:t||"",onChange:k=>x(k.target.value),children:[a.jsx("option",{value:"",children:"Auto (No specific agent)"}),n.map(k=>a.jsxs("option",{value:k.id,children:[k.name," - ",k.category||"Custom"]},k.id))]}),!o&&n.length===0&&a.jsx("p",{className:"agent-selector-empty",children:"No published agents available"})]}),a.jsx("form",{className:"chat-input-wrapper",onSubmit:b,children:a.jsxs("div",{className:"chat-box",children:[a.jsx("div",{className:"chat-box-top",children:a.jsx("input",{type:"text",className:"chat-box-input",placeholder:"Type your message to start the conversation...",value:f,onChange:k=>y(k.target.value),disabled:s})}),a.jsxs("div",{className:"chat-box-bottom",children:[a.jsx("div",{className:"chat-box-left",children:a.jsx("div",{className:"chat-box-tag",children:a.jsx("span",{className:"chat-box-tag-text",children:t?((w=n.find(k=>k.id===t))==null?void 0:w.name)||"Agent":"Auto"})})}),a.jsx("div",{className:"chat-box-right",children:a.jsx("button",{type:"submit",className:"chat-submit-btn",disabled:s||!f.trim(),children:s?"Creating...":"Send"})})]})]})}),t&&a.jsx("div",{className:"selected-agent-info",children:(()=>{const k=n.find(z=>z.id===t);return k?a.jsxs(a.Fragment,{children:[a.jsx("h3",{className:"selected-agent-name",children:k.name}),k.description&&a.jsx("p",{className:"selected-agent-description",children:k.description}),a.jsxs("div",{className:"selected-agent-meta",children:[a.jsx("span",{className:"selected-agent-model",children:k.model}),k.category&&a.jsx("span",{className:"selected-agent-category",children:k.category})]})]}):null})()})]}),a.jsx("style",{children:`
          .new-chat-layout {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            min-height: 100%;
            padding: var(--space-6);
          }
          .new-chat-content {
            width: 100%;
            max-width: 600px;
            display: flex;
            flex-direction: column;
            gap: var(--space-6);
          }
          .new-chat-header {
            text-align: center;
          }
          .new-chat-title {
            font-family: var(--font-inter);
            font-size: 2rem;
            font-weight: 300;
            color: var(--color-accent);
            margin-bottom: var(--space-2);
          }
          .new-chat-subtitle {
            font-size: 1rem;
            color: var(--color-primary);
          }
          .agent-selector {
            display: flex;
            flex-direction: column;
            gap: var(--space-2);
          }
          .agent-selector-label {
            font-size: 0.875rem;
            font-weight: 500;
            color: var(--color-accent);
          }
          .agent-selector-dropdown {
            width: 100%;
            padding: var(--space-3) var(--space-4);
            border: 1px solid var(--color-border);
            border-radius: 8px;
            font-size: 0.875rem;
            color: var(--color-accent);
            background: var(--color-secondary);
            cursor: pointer;
            outline: none;
          }
          .agent-selector-dropdown:focus {
            border-color: var(--color-warning);
          }
          .agent-selector-empty {
            font-size: 0.875rem;
            color: var(--color-primary);
            font-style: italic;
          }
          .chat-input-wrapper {
            width: 100%;
          }
          .chat-submit-btn {
            padding: var(--space-2) var(--space-4);
            background: linear-gradient(90deg, var(--color-teal-start), var(--color-gold-end));
            border: none;
            border-radius: 8px;
            color: var(--color-secondary);
            font-size: 0.875rem;
            font-weight: 500;
            cursor: pointer;
            transition: opacity 0.15s;
          }
          .chat-submit-btn:hover:not(:disabled) {
            opacity: 0.9;
          }
          .chat-submit-btn:disabled {
            opacity: 0.5;
            cursor: not-allowed;
          }
          .selected-agent-info {
            padding: var(--space-4);
            background: var(--color-light);
            border-radius: 12px;
          }
          .selected-agent-name {
            font-size: 1rem;
            font-weight: 500;
            color: var(--color-accent);
            margin-bottom: var(--space-2);
          }
          .selected-agent-description {
            font-size: 0.875rem;
            color: var(--color-primary);
            margin-bottom: var(--space-3);
            line-height: 1.5;
          }
          .selected-agent-meta {
            display: flex;
            gap: var(--space-2);
          }
          .selected-agent-model,
          .selected-agent-category {
            padding: var(--space-1) var(--space-2);
            background: var(--color-secondary);
            border-radius: 4px;
            font-size: 0.75rem;
            color: var(--color-primary);
          }
        `})]})})}function Om(){const e=ce(),[t,r]=g.useState([]),[n,i]=g.useState(0),[s,l]=g.useState(!0),[o,c]=g.useState(!1),[u,v]=g.useState(null),[f,y]=g.useState(!1),[x,b]=g.useState(null),m=async()=>{l(!0),v(null);try{const w=await hm({unread_only:o});r(w.items),i(w.unread_count)}catch(w){v(w.message)}finally{l(!1)}};g.useEffect(()=>{m()},[o]);const S=async w=>{if(w.is_read){w.link_url&&e(w.link_url);return}b(w.id);try{await mm(w.id),r(k=>k.map(z=>z.id===w.id?{...z,is_read:!0}:z)),i(k=>Math.max(0,k-1)),w.link_url&&e(w.link_url)}catch(k){v(k.message)}finally{b(null)}},h=async()=>{y(!0);try{await gm(),r(w=>w.map(k=>({...k,is_read:!0}))),i(0)}catch(w){v(w.message)}finally{y(!1)}},d=w=>{const k=new Date(w),F=new Date().getTime()-k.getTime(),P=Math.floor(F/6e4),C=Math.floor(F/36e5),T=Math.floor(F/864e5);return P<1?"Just now":P<60?`${P}m ago`:C<24?`${C}h ago`:T<7?`${T}d ago`:k.toLocaleDateString()},p=w=>{switch(w){case"task_assigned":return"Task";case"agent_published":return"Agent";case"project_update":return"Project";case"system":return"System";default:return w}};return a.jsx(ye,{children:a.jsxs("div",{style:{padding:"var(--space-6)",maxWidth:"800px",margin:"0 auto",marginTop:"var(--topbar-height)"},children:[a.jsxs("div",{className:"page-header",style:{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"var(--space-6)"},children:[a.jsxs("div",{children:[a.jsx("h1",{style:{fontSize:"1.5rem",fontWeight:600,color:"var(--color-accent)",marginBottom:"var(--space-1)"},children:"Notifications"}),a.jsx("p",{style:{fontSize:"0.875rem",color:"var(--color-primary)"},children:n>0?`${n} unread`:"All caught up"})]}),a.jsxs("div",{style:{display:"flex",gap:"var(--space-3)",alignItems:"center"},children:[a.jsxs("label",{style:{display:"flex",alignItems:"center",gap:"var(--space-2)",fontSize:"0.875rem",color:"var(--color-primary)",cursor:"pointer"},children:[a.jsx("input",{type:"checkbox",checked:o,onChange:w=>c(w.target.checked),style:{width:"16px",height:"16px",cursor:"pointer"}}),"Unread only"]}),a.jsx("button",{onClick:h,disabled:f||n===0,style:{padding:"var(--space-2) var(--space-4)",fontSize:"0.875rem",fontWeight:500,color:"var(--color-secondary)",background:n===0?"var(--color-muted)":"var(--color-accent)",border:"none",borderRadius:"8px",cursor:n===0?"not-allowed":"pointer",opacity:f?.7:1},children:f?"Marking...":"Mark all read"})]})]}),u&&a.jsx("div",{className:"error-banner",role:"alert",style:{padding:"var(--space-3) var(--space-4)",background:"#FEF2F2",border:"1px solid #FCA5A5",borderRadius:"6px",color:"#DC2626",marginBottom:"var(--space-4)"},children:u}),s&&a.jsx("div",{className:"skeleton-container",style:{display:"flex",flexDirection:"column",gap:"var(--space-2)"},children:Array.from({length:5}).map((w,k)=>a.jsx("div",{className:"skeleton-row",style:{height:"80px",borderRadius:"8px",background:"linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%)",backgroundSize:"200% 100%",animation:"skeleton-pulse 1.5s infinite"}},k))}),!s&&t.length===0&&a.jsxs("div",{className:"empty-state",style:{textAlign:"center",padding:"var(--space-16) var(--space-4)",color:"var(--color-text-secondary)"},children:[a.jsx("p",{style:{fontSize:"1rem",fontWeight:500,color:"var(--color-accent)"},children:"No notifications"}),a.jsx("p",{style:{fontSize:"0.875rem",marginTop:"var(--space-2)",color:"var(--color-primary)"},children:o?"No unread notifications. Try showing all notifications.":"You have no notifications yet."})]}),!s&&t.length>0&&a.jsx("div",{className:"notifications-list",style:{display:"flex",flexDirection:"column",gap:"var(--space-2)"},children:t.map(w=>a.jsxs("div",{className:"notification-item",onClick:()=>S(w),style:{display:"flex",gap:"var(--space-4)",padding:"var(--space-4)",background:w.is_read?"var(--color-secondary)":"var(--color-light)",border:"1px solid var(--color-border)",borderRadius:"8px",cursor:"pointer",transition:"background 0.15s, box-shadow 0.15s",opacity:x===w.id?.7:1},onMouseEnter:k=>{k.currentTarget.style.boxShadow="0px 2px 8px 0px rgba(0,0,0,0.08)"},onMouseLeave:k=>{k.currentTarget.style.boxShadow="none"},children:[a.jsx("div",{style:{width:"8px",height:"8px",borderRadius:"50%",background:w.is_read?"transparent":"var(--color-warning)",marginTop:"var(--space-2)",flexShrink:0}}),a.jsxs("div",{style:{flex:1,minWidth:0},children:[a.jsxs("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"flex-start",gap:"var(--space-3)",marginBottom:"var(--space-1)"},children:[a.jsx("span",{style:{fontSize:"0.75rem",fontWeight:500,color:"var(--color-secondary)",background:"var(--color-accent)",padding:"2px var(--space-2)",borderRadius:"4px",textTransform:"uppercase",letterSpacing:"0.5px"},children:p(w.type)}),a.jsx("span",{style:{fontSize:"0.75rem",color:"var(--color-primary)",flexShrink:0},children:d(w.created_at)})]}),a.jsx("h3",{style:{fontSize:"0.9375rem",fontWeight:w.is_read?400:500,color:"var(--color-accent)",marginBottom:"var(--space-1)",lineHeight:1.4},children:w.title}),a.jsx("p",{style:{fontSize:"0.875rem",color:"var(--color-primary)",lineHeight:1.5,overflow:"hidden",textOverflow:"ellipsis",display:"-webkit-box",WebkitLineClamp:2,WebkitBoxOrient:"vertical"},children:w.message}),w.link_url&&a.jsx("span",{style:{display:"inline-block",marginTop:"var(--space-2)",fontSize:"0.8125rem",color:"var(--color-warning)",fontWeight:500},children:"View details →"})]})]},w.id))})]})})}function Mm(){var h,d;const e=ce(),{state:t,setState:r}=$r(),[n,i]=g.useState(((h=t.instructions)==null?void 0:h.content)||""),[s,l]=g.useState(((d=t.instructions)==null?void 0:d.template)||null),[o,c]=g.useState([]),[u,v]=g.useState(!1);g.useEffect(()=>{(async()=>{try{const w=await xm();c(w.items)}catch(w){console.error(w)}})()},[]);const f=p=>{l(p.id),i(p.content)},y=async()=>{var p,w;if(!(!((p=t.identity)!=null&&p.name)||!((w=t.identity)!=null&&w.description))){v(!0);try{const k=await ym({agent_name:t.identity.name,agent_description:t.identity.description});i(k.instructions)}catch(k){console.error(k)}finally{v(!1)}}},x=async()=>{if(!(!n||n.length<10)){v(!0);try{const p=await wm({current_instructions:n});i(p.instructions)}catch(p){console.error(p)}finally{v(!1)}}},b=()=>{r(p=>({...p,instructions:{content:n,template:s}})),e("/agents/create")},m=()=>{r(p=>({...p,instructions:{content:n,template:s}})),e("/agents/create/intelligence")},S=[{label:"Identity",completed:!0},{label:"Instructions",active:!0},{label:"Intelligence",completed:!1},{label:"Knowledge",completed:!1},{label:"Test & Preview",completed:!1},{label:"Publish",completed:!1}];return a.jsxs(ye,{children:[a.jsxs("div",{className:"wizard-page",children:[a.jsxs("div",{className:"wizard-background",children:[a.jsx("div",{className:"wizard-bg-ellipse wizard-bg-ellipse-1"}),a.jsx("div",{className:"wizard-bg-ellipse wizard-bg-ellipse-2"}),a.jsx("div",{className:"wizard-bg-ellipse wizard-bg-ellipse-3"})]}),a.jsxs("div",{className:"wizard-layout",children:[a.jsxs("div",{className:"wizard-sidebar",children:[a.jsxs("div",{className:"wizard-sidebar-header",children:[a.jsx("h2",{className:"wizard-sidebar-title",children:"Create Agent"}),a.jsxs("div",{className:"wizard-progress-container",children:[a.jsx("div",{className:"wizard-progress-bar",children:a.jsx("div",{className:"wizard-progress-fill",style:{width:"18%"}})}),a.jsx("span",{className:"wizard-progress-text",children:"10% completed"})]})]}),a.jsx("div",{className:"wizard-stepper",children:S.map((p,w)=>a.jsxs("div",{className:"wizard-step",children:[a.jsx("div",{className:`wizard-step-indicator ${p.completed?"completed":""} ${p.active?"active":""}`,children:p.completed&&a.jsx("img",{src:`${N}/icons/check.svg`,alt:"check",style:{width:10,height:10}})}),a.jsx("span",{className:`wizard-step-label ${p.active?"active":""} ${p.completed?"completed":""}`,children:p.label})]},w))})]}),a.jsxs("div",{className:"wizard-content",children:[a.jsxs("div",{className:"wizard-content-header",children:[a.jsx("h1",{className:"wizard-content-title",children:"Define Agent Instructions"}),a.jsx("p",{className:"wizard-content-subtitle",children:"Tell your agent how to behave and what to prioritize"})]}),a.jsxs("div",{className:"wizard-form-section",children:[a.jsxs("div",{className:"template-section",children:[a.jsx("label",{className:"template-label",children:"Quick Templates"}),a.jsxs("div",{className:"template-buttons",children:[o.map(p=>a.jsxs("button",{className:`template-btn ${s===p.id?"selected":""}`,onClick:()=>f(p),children:[a.jsx("div",{className:"template-icon-placeholder"}),a.jsx("span",{children:p.name})]},p.id)),o.length===0&&a.jsxs(a.Fragment,{children:[a.jsxs("button",{className:"template-btn",disabled:!0,children:[a.jsx("div",{className:"template-icon-placeholder"}),a.jsx("span",{children:"News Digest"})]}),a.jsxs("button",{className:"template-btn",disabled:!0,children:[a.jsx("div",{className:"template-icon-placeholder"}),a.jsx("span",{children:"Data Analyst"})]}),a.jsxs("button",{className:"template-btn",disabled:!0,children:[a.jsx("div",{className:"template-icon-placeholder"}),a.jsx("span",{children:"Support Agent"})]}),a.jsxs("button",{className:"template-btn",disabled:!0,children:[a.jsx("div",{className:"template-icon-placeholder"}),a.jsx("span",{children:"Researcher"})]}),a.jsxs("button",{className:"template-btn",disabled:!0,children:[a.jsx("div",{className:"template-icon-placeholder"}),a.jsx("span",{children:"Custom"})]})]})]})]}),a.jsxs("div",{className:"instructions-editor",children:[a.jsxs("div",{className:"instructions-editor-header",children:[a.jsxs("div",{className:"instructions-label-group",children:[a.jsx("span",{className:"instructions-label",children:"Agent Instructions*"}),a.jsx("img",{src:`${N}/icons/info-circle.svg`,alt:"info",style:{width:15,height:15}})]}),a.jsxs("div",{className:"ai-actions",children:[a.jsxs("button",{className:"ai-action-btn",onClick:y,disabled:u,children:[a.jsx("img",{src:`${N}/icons/button-26.svg`,alt:"generate",style:{width:16,height:16}}),a.jsx("span",{children:u?"Generating…":"Generate with AI"})]}),a.jsx("div",{className:"ai-actions-divider"}),a.jsxs("button",{className:"ai-action-btn",onClick:x,disabled:u||n.length<10,children:[a.jsx("img",{src:`${N}/icons/button-27.svg`,alt:"improve",style:{width:16,height:16}}),a.jsx("span",{children:"Improve"})]})]})]}),a.jsx("div",{className:"instructions-editor-divider"}),a.jsx("textarea",{className:"instructions-textarea",value:n,onChange:p=>i(p.target.value),placeholder:`Your responsibilities include:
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
Maintain [insert standards, e.g., data privacy, compliance guidelines, internal policies] at all times.`})]})]}),a.jsxs("div",{className:"wizard-footer",children:[a.jsx("button",{className:"wizard-btn-secondary",onClick:b,children:"Previous"}),a.jsx("button",{className:"wizard-btn-primary",onClick:m,children:"Next"})]})]}),a.jsxs("div",{className:"chat-panel",children:[a.jsxs("div",{className:"chat-panel-header",children:[a.jsx("span",{className:"chat-panel-title",children:"Chat"}),a.jsxs("div",{className:"chat-panel-actions",children:[a.jsx("img",{src:`${N}/icons/clock-fast-forward.svg`,alt:"history",style:{width:18,height:18}}),a.jsx("div",{className:"chat-panel-expand",children:a.jsx("div",{className:"expand-icon"})})]})]}),a.jsxs("div",{className:"chat-panel-content",children:[a.jsx("p",{className:"chat-panel-message",children:"Create an agent to automate tasks, generate insights, and support your workflows. Customize its behavior, knowledge, and capabilities to get consistent, goal-driven results"}),a.jsxs("div",{className:"chat-panel-meta",children:[a.jsxs("div",{className:"chat-meta-item",children:[a.jsx("img",{src:`${N}/icons/clock.svg`,alt:"time",style:{width:16,height:16}}),a.jsx("span",{children:"2s"})]}),a.jsx("img",{src:`${N}/icons/copy-06.svg`,alt:"copy",style:{width:16,height:16,cursor:"pointer"}}),a.jsx("img",{src:`${N}/icons/thumbs-up.svg`,alt:"thumbs up",style:{width:16,height:16,cursor:"pointer"}}),a.jsx("img",{src:`${N}/icons/thumbs-down.svg`,alt:"thumbs down",style:{width:16,height:16,cursor:"pointer"}}),a.jsxs("div",{className:"chat-meta-dots",children:[a.jsx("span",{}),a.jsx("span",{}),a.jsx("span",{})]})]})]}),a.jsx("div",{className:"chat-panel-input-container",children:a.jsxs("div",{className:"chat-panel-input-box",children:[a.jsx("input",{type:"text",placeholder:"Type here",className:"chat-panel-input"}),a.jsxs("div",{className:"chat-panel-input-actions",children:[a.jsxs("div",{className:"chat-input-tags",children:[a.jsxs("div",{className:"chat-input-tag",children:[a.jsx("span",{children:"Agent"}),a.jsx("img",{src:`${N}/icons/chevron-down.svg`,alt:"dropdown",style:{width:18,height:18}})]}),a.jsxs("div",{className:"chat-input-tag",children:[a.jsx("span",{children:"Auto"}),a.jsx("img",{src:`${N}/icons/chevron-down.svg`,alt:"dropdown",style:{width:18,height:18}})]})]}),a.jsxs("div",{className:"chat-input-buttons",children:[a.jsx("button",{className:"chat-input-btn",children:a.jsx("img",{src:`${N}/icons/plus.svg`,alt:"add",style:{width:18,height:18}})}),a.jsx("button",{className:"chat-input-btn",children:a.jsx("img",{src:`${N}/icons/microphone-01.svg`,alt:"mic",style:{width:18,height:18}})}),a.jsx("button",{className:"chat-input-btn send",children:a.jsx("img",{src:`${N}/icons/arrow-3-2.svg`,alt:"send",style:{width:12,height:12}})})]})]})]})})]})]})]}),a.jsx("style",{children:`
        .wizard-page {
          position: relative;
          min-height: 100vh;
          background: linear-gradient(155deg, #FFFFFF 0%, #F6F9F8 100%);
        }
        .wizard-background {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          overflow: hidden;
          pointer-events: none;
        }
        .wizard-bg-ellipse {
          position: absolute;
          border-radius: 50%;
          filter: blur(300px);
        }
        .wizard-bg-ellipse-1 {
          width: 496px;
          height: 496px;
          top: -356px;
          left: 647px;
          background: rgba(239, 236, 229, 0.54);
        }
        .wizard-bg-ellipse-2 {
          width: 496px;
          height: 496px;
          top: 396px;
          left: 683px;
          background: rgba(159, 220, 225, 0.2);
        }
        .wizard-bg-ellipse-3 {
          width: 496px;
          height: 496px;
          top: 792px;
          left: 832px;
          background: rgba(239, 227, 203, 0.15);
        }
        .wizard-layout {
          position: relative;
          display: flex;
          gap: 0;
          padding: var(--space-4);
          max-width: 1400px;
          margin: 0 auto;
          min-height: calc(100vh - var(--topbar-height));
          padding-top: calc(var(--topbar-height) + var(--space-4));
        }
        .wizard-sidebar {
          width: 197px;
          min-width: 197px;
          background: #FFFFFF;
          border: 1px solid var(--color-border);
          border-radius: 8px;
          padding: var(--space-4);
          margin-right: var(--space-4);
          height: fit-content;
        }
        .wizard-sidebar-header {
          margin-bottom: var(--space-6);
        }
        .wizard-sidebar-title {
          font-size: 14px;
          font-weight: 500;
          color: var(--color-accent);
          letter-spacing: -0.14px;
          margin-bottom: var(--space-3);
        }
        .wizard-progress-container {
          display: flex;
          flex-direction: column;
          gap: var(--space-1);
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
        }
        .wizard-progress-text {
          font-size: 10px;
          font-weight: 400;
          color: var(--color-primary);
          letter-spacing: -0.1px;
        }
        .wizard-stepper {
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
          font-weight: 400;
          color: var(--color-primary);
          line-height: 150%;
          letter-spacing: -0.14px;
        }
        .wizard-step-label.active,
        .wizard-step-label.completed {
          font-weight: 500;
          color: var(--color-accent);
        }
        .wizard-content {
          flex: 1;
          display: flex;
          flex-direction: column;
          min-width: 0;
        }
        .wizard-content-header {
          margin-bottom: var(--space-6);
        }
        .wizard-content-title {
          font-size: 18px;
          font-weight: 500;
          color: var(--color-accent);
          margin-bottom: var(--space-2);
        }
        .wizard-content-subtitle {
          font-size: 14px;
          font-weight: 400;
          color: var(--color-primary);
        }
        .wizard-form-section {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: var(--space-4);
        }
        .template-section {
          display: flex;
          flex-direction: column;
          gap: var(--space-2);
        }
        .template-label {
          font-size: 12px;
          font-weight: 400;
          color: var(--color-primary);
          letter-spacing: -0.12px;
        }
        .template-buttons {
          display: flex;
          flex-wrap: wrap;
          gap: var(--space-3);
        }
        .template-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          padding: 9px 25px;
          background: #FFFFFF;
          border: 1px solid var(--color-border);
          border-radius: 8px;
          font-size: 14px;
          font-weight: 400;
          color: var(--color-primary);
          cursor: pointer;
          transition: all 0.15s;
        }
        .template-btn:hover:not(:disabled) {
          border-color: #46AFB8;
        }
        .template-btn.selected {
          border-color: #46AFB8;
          background: rgba(70, 175, 184, 0.05);
        }
        .template-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        .template-icon-placeholder {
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
        .ai-actions {
          display: flex;
          align-items: center;
          gap: var(--space-2);
        }
        .ai-action-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: var(--space-2);
          padding: 4px 0;
          background: none;
          border: none;
          font-size: 14px;
          font-weight: 500;
          color: var(--color-primary);
          cursor: pointer;
          transition: color 0.15s;
        }
        .ai-action-btn:hover:not(:disabled) {
          color: var(--color-accent);
        }
        .ai-action-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
        .ai-actions-divider {
          width: 1px;
          height: 24px;
          background: var(--color-border);
          margin: 0 var(--space-2);
        }
        .instructions-editor-divider {
          height: 1px;
          background: var(--color-border);
        }
        .instructions-textarea {
          flex: 1;
          padding: var(--space-4);
          border: none;
          outline: none;
          resize: none;
          font-family: var(--font-inter);
          font-size: 14px;
          font-weight: 400;
          line-height: 23px;
          letter-spacing: -0.28px;
          color: var(--color-accent);
          background: transparent;
        }
        .instructions-textarea::placeholder {
          color: rgba(116, 119, 122, 0.5);
        }
        .wizard-footer {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: var(--space-4);
          background: #FFFEFE;
          border-radius: 8px;
          box-shadow: 0px -2px 17px 0px rgba(55, 99, 103, 0.08);
          margin-top: var(--space-4);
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
          transition: background 0.15s;
        }
        .wizard-btn-secondary:hover {
          background: rgba(70, 175, 184, 0.05);
        }
        .wizard-btn-primary {
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 12px 16px;
          min-width: 120px;
          background: #46AFB8;
          border: none;
          border-radius: 8px;
          font-size: 14px;
          font-weight: 500;
          color: #FFFFFF;
          cursor: pointer;
          transition: background 0.15s;
        }
        .wizard-btn-primary:hover {
          background: #3d9aa2;
        }
        .chat-panel {
          width: 376px;
          min-width: 376px;
          background: #FFFFFF;
          border: 1px solid var(--color-border);
          border-radius: 0;
          margin-left: var(--space-4);
          display: flex;
          flex-direction: column;
          height: calc(100vh - var(--topbar-height) - var(--space-8));
        }
        .chat-panel-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: var(--space-4);
          border-bottom: 1px solid var(--color-border);
        }
        .chat-panel-title {
          font-size: 12px;
          font-weight: 400;
          color: var(--color-accent);
          letter-spacing: -0.12px;
        }
        .chat-panel-actions {
          display: flex;
          align-items: center;
          gap: var(--space-3);
        }
        .chat-panel-expand {
          display: flex;
          align-items: center;
          cursor: pointer;
        }
        .expand-icon {
          display: flex;
          gap: 2px;
        }
        .expand-icon::before,
        .expand-icon::after {
          content: '';
          width: 5px;
          height: 11px;
          border: 2px solid var(--color-primary);
          border-radius: 1px;
        }
        .chat-panel-content {
          flex: 1;
          padding: var(--space-4);
          overflow-y: auto;
        }
        .chat-panel-message {
          font-size: 14px;
          font-weight: 400;
          line-height: 150%;
          letter-spacing: -0.15px;
          color: var(--color-accent);
          margin-bottom: var(--space-4);
        }
        .chat-panel-meta {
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
          font-weight: 400;
          color: var(--color-primary);
          letter-spacing: -0.12px;
        }
        .chat-meta-dots {
          display: flex;
          flex-direction: column;
          gap: 3px;
        }
        .chat-meta-dots span {
          width: 3px;
          height: 3px;
          background: var(--color-primary);
          border-radius: 50%;
        }
        .chat-panel-input-container {
          padding: var(--space-3);
          border-top: 1px solid var(--color-border);
        }
        .chat-panel-input-box {
          border: 1px solid var(--color-border);
          border-radius: 8px;
          padding: var(--space-3);
        }
        .chat-panel-input {
          width: 100%;
          border: none;
          outline: none;
          font-size: 14px;
          font-weight: 400;
          color: var(--color-accent);
          margin-bottom: var(--space-3);
        }
        .chat-panel-input::placeholder {
          color: var(--color-primary);
        }
        .chat-panel-input-actions {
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
          gap: 6px;
          padding: 5px 12px;
          background: #F5F8F8;
          border-radius: 8px;
          font-size: 14px;
          font-weight: 400;
          color: var(--color-primary);
          cursor: pointer;
        }
        .chat-input-buttons {
          display: flex;
          gap: var(--space-2);
        }
        .chat-input-btn {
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
        .chat-input-btn:hover {
          background: rgba(0, 0, 0, 0.03);
        }
        .chat-input-btn.send {
          background: transparent;
        }
        @media (max-width: 1200px) {
          .chat-panel {
            display: none;
          }
        }
        @media (max-width: 768px) {
          .wizard-layout {
            flex-direction: column;
          }
          .wizard-sidebar {
            width: 100%;
            margin-right: 0;
            margin-bottom: var(--space-4);
          }
          .wizard-stepper {
            flex-direction: row;
            flex-wrap: wrap;
            gap: var(--space-3);
          }
        }
      `})]})}function Bm(){const{id:e}=xh(),t=ce(),[r,n]=g.useState(null),[i,s]=g.useState([]),[l,o]=g.useState(!0),[c,u]=g.useState(!1),[v,f]=g.useState(null),[y,x]=g.useState(""),[b,m]=g.useState(null),[S,h]=g.useState({}),d=g.useRef(null),p=()=>{var C;(C=d.current)==null||C.scrollIntoView({behavior:"smooth"})},w=async()=>{if(e){o(!0),f(null);try{const C=await sm(e);n(C),s(C.messages||[]);const T={};(C.messages||[]).forEach(A=>{A.feedback&&(T[A.id]=A.feedback)}),h(T)}catch(C){f(C.message)}finally{o(!1)}}};g.useEffect(()=>{w()},[e]),g.useEffect(()=>{p()},[i,c]),g.useEffect(()=>{if(b){const C=setTimeout(()=>m(null),3e3);return()=>clearTimeout(C)}},[b]);const k=async C=>{if(C.preventDefault(),!e||!y.trim()||c)return;const T=y.trim();x(""),u(!0),f(null);try{const A=await om(e,{content:T});s(Y=>[...Y,A.user_message,A.assistant_message])}catch(A){f(A.message)}finally{u(!1)}},z=async(C,T)=>{if(e)try{await cm(e,C,{feedback:T}),h(A=>({...A,[C]:T})),m(`Feedback submitted: ${T==="thumbs_up"?"Positive":"Negative"}`)}catch(A){m(A.message)}},F=async(C,T)=>{if(e)try{await navigator.clipboard.writeText(T),await dm(e,C),m("Message copied to clipboard")}catch(A){m(A.message)}},P=C=>new Date(C).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"});return a.jsxs(ye,{onNewChat:()=>t("/chat/new"),children:[a.jsxs("div",{className:"chat-layout",style:{display:"flex",flexDirection:"column",height:"100%",maxHeight:"calc(100vh - var(--topbar-height))",paddingTop:"var(--space-16)"},children:[a.jsx("div",{className:"chat-header",style:{padding:"var(--space-4) var(--space-6)",borderBottom:"1px solid var(--color-border)",background:"var(--color-secondary)",flexShrink:0},children:a.jsxs("div",{style:{display:"flex",alignItems:"center",gap:"var(--space-3)"},children:[a.jsx("button",{onClick:()=>t(-1),style:{background:"none",border:"none",cursor:"pointer",padding:"var(--space-2)",borderRadius:"6px",color:"var(--color-accent)",fontSize:"0.875rem",fontWeight:500},children:"← Back"}),a.jsxs("div",{style:{flex:1},children:[a.jsx("h1",{style:{fontSize:"1.25rem",fontWeight:600,color:"var(--color-accent)",margin:0},children:l?"Loading...":(r==null?void 0:r.title)||"Chat"}),r&&a.jsxs("div",{style:{display:"flex",gap:"var(--space-3)",fontSize:"0.75rem",color:"var(--color-primary)",marginTop:"var(--space-1)"},children:[r.agent_name&&a.jsxs("span",{children:["Agent: ",r.agent_name]}),r.project_name&&a.jsxs("span",{children:["Project: ",r.project_name]})]})]})]})}),v&&a.jsx("div",{className:"error-banner",role:"alert",style:{padding:"var(--space-3) var(--space-4)",background:"#FEF2F2",border:"1px solid #FCA5A5",borderRadius:"6px",color:"#DC2626",margin:"var(--space-4) var(--space-6)",flexShrink:0},children:v}),a.jsxs("div",{className:"messages-container",style:{flex:1,overflowY:"auto",padding:"var(--space-6)",display:"flex",flexDirection:"column",gap:"var(--space-4)"},children:[l&&a.jsx("div",{className:"skeleton-container",style:{display:"flex",flexDirection:"column",gap:"var(--space-4)"},children:Array.from({length:5}).map((C,T)=>a.jsx("div",{className:"skeleton-row",style:{height:"64px",borderRadius:"12px",background:"linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%)",backgroundSize:"200% 100%",animation:"skeleton-pulse 1.5s infinite",alignSelf:T%2===0?"flex-end":"flex-start",width:"70%"}},T))}),!l&&i.length===0&&a.jsxs("div",{className:"empty-state",style:{textAlign:"center",padding:"var(--space-16) var(--space-4)",color:"var(--color-text-secondary)"},children:[a.jsx("p",{style:{fontSize:"1rem",fontWeight:500,color:"var(--color-primary)"},children:"No messages yet"}),a.jsx("p",{style:{fontSize:"0.875rem",marginTop:"var(--space-2)",color:"var(--color-primary)"},children:"Start the conversation by typing a message below."})]}),!l&&i.map(C=>a.jsxs("div",{className:"message-bubble",style:{display:"flex",flexDirection:"column",alignSelf:C.role==="user"?"flex-end":"flex-start",maxWidth:"70%"},children:[a.jsx("div",{style:{padding:"var(--space-3) var(--space-4)",borderRadius:C.role==="user"?"16px 16px 4px 16px":"16px 16px 16px 4px",background:C.role==="user"?"linear-gradient(135deg, var(--color-warning) 0%, var(--color-gold-end) 100%)":"var(--color-light)",color:C.role==="user"?"var(--color-secondary)":"var(--color-accent)",fontSize:"0.875rem",lineHeight:1.5,wordBreak:"break-word"},children:C.content}),a.jsxs("div",{style:{display:"flex",alignItems:"center",gap:"var(--space-2)",marginTop:"var(--space-1)",paddingLeft:C.role==="user"?"0":"var(--space-2)",paddingRight:C.role==="user"?"var(--space-2)":"0",justifyContent:C.role==="user"?"flex-end":"flex-start"},children:[a.jsx("span",{style:{fontSize:"0.6875rem",color:"var(--color-primary)"},children:P(C.created_at)}),C.response_time_ms&&a.jsxs("span",{style:{fontSize:"0.6875rem",color:"var(--color-primary)"},children:["• ",C.response_time_ms,"ms"]}),C.role==="assistant"&&a.jsxs("div",{style:{display:"flex",gap:"var(--space-1)",marginLeft:"var(--space-2)"},children:[a.jsx("button",{onClick:()=>F(C.id,C.content),style:{background:"none",border:"1px solid var(--color-border)",borderRadius:"4px",padding:"2px 6px",fontSize:"0.6875rem",color:"var(--color-primary)",cursor:"pointer"},children:"Copy"}),a.jsx("button",{onClick:()=>z(C.id,"thumbs_up"),style:{background:S[C.id]==="thumbs_up"?"var(--color-info)":"none",border:"1px solid var(--color-border)",borderRadius:"4px",padding:"2px 6px",fontSize:"0.6875rem",color:S[C.id]==="thumbs_up"?"var(--color-secondary)":"var(--color-primary)",cursor:"pointer"},children:"👍"}),a.jsx("button",{onClick:()=>z(C.id,"thumbs_down"),style:{background:S[C.id]==="thumbs_down"?"#DC2626":"none",border:"1px solid var(--color-border)",borderRadius:"4px",padding:"2px 6px",fontSize:"0.6875rem",color:S[C.id]==="thumbs_down"?"var(--color-secondary)":"var(--color-primary)",cursor:"pointer"},children:"👎"})]})]})]},C.id)),c&&a.jsx("div",{style:{alignSelf:"flex-start",maxWidth:"70%",padding:"var(--space-3) var(--space-4)",borderRadius:"16px 16px 16px 4px",background:"var(--color-light)",color:"var(--color-primary)",fontSize:"0.875rem"},children:a.jsxs("div",{style:{display:"flex",gap:"4px",alignItems:"center"},children:[a.jsx("span",{style:{animation:"pulse 1s infinite"},children:"●"}),a.jsx("span",{style:{animation:"pulse 1s infinite 0.2s"},children:"●"}),a.jsx("span",{style:{animation:"pulse 1s infinite 0.4s"},children:"●"}),a.jsx("span",{style:{marginLeft:"var(--space-2)"},children:"AI is typing..."})]})}),a.jsx("div",{ref:d})]}),a.jsx("form",{onSubmit:k,className:"chat-input",style:{padding:"var(--space-4) var(--space-6)",borderTop:"1px solid var(--color-border)",background:"var(--color-secondary)",flexShrink:0},children:a.jsxs("div",{style:{display:"flex",alignItems:"center",gap:"var(--space-3)",padding:"var(--space-3) var(--space-4)",background:"var(--color-light)",borderRadius:"12px",border:"1px solid var(--color-border)"},children:[a.jsx("input",{type:"text",value:y,onChange:C=>x(C.target.value),placeholder:"Type your message...",disabled:c||l,style:{flex:1,border:"none",outline:"none",background:"transparent",fontSize:"0.875rem",color:"var(--color-accent)"}}),a.jsx("button",{type:"submit",disabled:!y.trim()||c||l,style:{padding:"var(--space-2) var(--space-4)",borderRadius:"8px",border:"none",background:y.trim()&&!c?"linear-gradient(135deg, var(--color-warning) 0%, var(--color-gold-end) 100%)":"var(--color-muted)",color:y.trim()&&!c?"var(--color-secondary)":"var(--color-primary)",fontWeight:500,fontSize:"0.875rem",cursor:y.trim()&&!c?"pointer":"not-allowed"},children:c?"Sending...":"Send"})]})})]}),b&&a.jsx("div",{style:{position:"fixed",bottom:"var(--space-6)",right:"var(--space-6)",padding:"var(--space-3) var(--space-4)",background:"var(--color-accent)",color:"var(--color-secondary)",borderRadius:"8px",fontSize:"0.875rem",boxShadow:"0px 4px 12px rgba(0,0,0,0.15)",zIndex:1e3},children:b}),a.jsx("style",{children:`
        @keyframes pulse {
          0%, 100% { opacity: 0.3; }
          50% { opacity: 1; }
        }
      `})]})}function Um(){var F,P;const e=ce(),{state:t,setState:r}=$r(),[n,i]=g.useState(((F=t.intelligence)==null?void 0:F.model)||"GPT-5.4"),[s,l]=g.useState(((P=t.intelligence)==null?void 0:P.promptExamples)||["","",""]),[o,c]=g.useState([]),[u,v]=g.useState(!1),[f,y]=g.useState(!0),[x,b]=g.useState(!1);g.useEffect(()=>{(async()=>{try{const[T]=await Promise.all([vm()]);c(T.items)}catch(T){console.error(T)}finally{y(!1)}})()},[]);const m=C=>{i(C),v(!1)},S=()=>{s.length<10&&l([...s,""])},h=(C,T)=>{const A=[...s];A[C]=T,l(A)},d=C=>{const T=s.filter((A,Y)=>Y!==C);l(T)},p=()=>{r(C=>({...C,intelligence:{model:n,promptExamples:s}})),e("/agents/create/knowledge")},w=()=>{r(C=>({...C,intelligence:{model:n,promptExamples:s}})),e("/agents/create/instructions")},k=o.find(C=>C.id===n||C.name===n),z=[{label:"Identity",completed:!!t.identity},{label:"Instructions",completed:!!t.instructions},{label:"Intelligence",completed:!1,active:!0},{label:"Knowledge",completed:!1},{label:"Test & Preview",completed:!1},{label:"Publish",completed:!1}];return a.jsxs(ye,{children:[a.jsxs("div",{className:"wizard-layout",children:[a.jsx("div",{className:"wizard-sidebar",children:a.jsxs("div",{className:"wizard-sidebar-card",children:[a.jsx("h2",{className:"wizard-sidebar-title",children:"Create Agent"}),a.jsx("div",{className:"wizard-progress-bar",children:a.jsx("div",{className:"wizard-progress-fill",style:{width:"47%"}})}),a.jsx("span",{className:"wizard-progress-text",children:"20% completed"}),a.jsx("div",{className:"wizard-divider"}),a.jsx("div",{className:"wizard-steps",children:z.map((C,T)=>a.jsxs("div",{className:"wizard-step",children:[C.completed?a.jsx("div",{className:"wizard-step-icon wizard-step-icon--completed",children:a.jsx("img",{src:`${N}/icons/check.svg`,alt:"check",style:{width:10,height:10}})}):C.active?a.jsx("div",{className:"wizard-step-icon wizard-step-icon--active"}):a.jsx("div",{className:"wizard-step-icon wizard-step-icon--pending"}),a.jsx("span",{className:`wizard-step-label ${C.active?"wizard-step-label--active":""} ${C.completed?"wizard-step-label--completed":""}`,children:C.label})]},C.label))})]})}),a.jsxs("div",{className:"wizard-content",children:[a.jsxs("div",{className:"wizard-content-inner",children:[a.jsxs("div",{className:"wizard-header",children:[a.jsx("h1",{className:"wizard-title",children:"Choose your model"}),a.jsx("p",{className:"wizard-subtitle",children:"Select the AI model that powers this agent, and provide example prompts to guide users."})]}),a.jsxs("div",{className:"wizard-form",children:[a.jsxs("div",{className:"form-group",children:[a.jsx("label",{className:"form-label",children:"Model Selection"}),a.jsxs("div",{className:"model-selector",onClick:()=>v(!u),children:[a.jsx("span",{className:k?"model-selector-value":"model-selector-placeholder",children:(k==null?void 0:k.name)||"Select the model the agent will use"}),a.jsx("img",{src:`${N}/icons/outline.svg`,alt:"chevron",className:"model-selector-chevron",style:{transform:u?"rotate(180deg)":"rotate(90deg)"}})]}),u&&a.jsx("div",{className:"model-dropdown",children:f?a.jsx("div",{className:"model-dropdown-loading",children:"Loading models..."}):o.map(C=>a.jsxs("div",{className:`model-dropdown-item ${n===C.id||n===C.name?"model-dropdown-item--selected":""}`,onClick:()=>m(C.id),children:[a.jsx("span",{className:"model-dropdown-name",children:C.name}),C.is_recommended&&a.jsx("span",{className:"model-dropdown-badge",children:"Recommended"})]},C.id))})]}),a.jsxs("div",{className:"form-group",children:[a.jsxs("div",{className:"prompt-examples-header",children:[a.jsxs("div",{className:"prompt-examples-label-wrapper",children:[a.jsx("label",{className:"form-label",children:"Prompt Examples"}),a.jsxs("div",{className:"info-icon-wrapper",onMouseEnter:()=>b(!0),onMouseLeave:()=>b(!1),children:[a.jsx("img",{src:`${N}/icons/info-circle.svg`,alt:"info",style:{width:15,height:15}}),x&&a.jsx("div",{className:"tooltip",children:"Test your agent with example prompts. Improve it by adding conversation starters for common tasks."})]})]}),a.jsxs("button",{className:"add-example-btn",onClick:S,disabled:s.length>=10,children:[a.jsx("div",{className:"add-example-icon",children:a.jsx("img",{src:`${N}/icons/button-34.svg`,alt:"plus",style:{width:12,height:12}})}),a.jsx("span",{children:"Add Example"})]})]}),a.jsx("div",{className:"prompt-examples",children:s.map((C,T)=>a.jsxs("div",{className:"example-row",children:[a.jsx("input",{type:"text",className:"example-input",placeholder:`Example ${T+1}: "What are the latest tech trends?"`,value:C,onChange:A=>h(T,A.target.value)}),a.jsx("button",{className:"example-toggle-btn",children:a.jsx("div",{className:"toggle-track",children:a.jsx("div",{className:"toggle-thumb"})})}),a.jsx("button",{className:"example-delete-btn",onClick:()=>d(T),children:a.jsx("img",{src:`${N}/icons/trash-01.svg`,alt:"delete",style:{width:20,height:20}})})]},T))})]})]})]}),a.jsxs("div",{className:"wizard-footer",children:[a.jsx("button",{className:"wizard-btn wizard-btn--secondary",onClick:w,children:"Previous"}),a.jsx("button",{className:"wizard-btn wizard-btn--primary",onClick:p,children:"Next"})]})]}),a.jsxs("div",{className:"chat-panel",children:[a.jsxs("div",{className:"chat-panel-header",children:[a.jsx("span",{className:"chat-panel-title",children:"Chat"}),a.jsxs("div",{className:"chat-panel-actions",children:[a.jsx("img",{src:`${N}/icons/clock-fast-forward.svg`,alt:"history",style:{width:18,height:18}}),a.jsx("div",{className:"chat-panel-tabs",children:a.jsx("img",{src:`${N}/icons/agent-creation-126.svg`,alt:"tabs",style:{width:11,height:11}})})]})]}),a.jsxs("div",{className:"chat-panel-content",children:[a.jsx("p",{className:"chat-panel-intro",children:"Create an agent to automate tasks, generate insights, and support your workflows. Customize its behavior, knowledge, and capabilities to get consistent, goal-driven results"}),a.jsxs("div",{className:"chat-panel-meta",children:[a.jsxs("div",{className:"chat-meta-item",children:[a.jsx("img",{src:`${N}/icons/clock.svg`,alt:"time",style:{width:16,height:16}}),a.jsx("span",{children:"2s"})]}),a.jsx("img",{src:`${N}/icons/copy-06.svg`,alt:"copy",style:{width:16,height:16,cursor:"pointer"}}),a.jsx("img",{src:`${N}/icons/thumbs-up.svg`,alt:"thumbs up",style:{width:16,height:16,cursor:"pointer"}}),a.jsx("img",{src:`${N}/icons/thumbs-down.svg`,alt:"thumbs down",style:{width:16,height:16,cursor:"pointer"}}),a.jsx("div",{className:"chat-meta-more",children:a.jsx("img",{src:`${N}/icons/container-6.svg`,alt:"more",style:{width:3,height:14}})})]})]}),a.jsx("div",{className:"chat-panel-input-wrapper",children:a.jsxs("div",{className:"chat-panel-input-box",children:[a.jsx("input",{type:"text",placeholder:"Type here",className:"chat-panel-input"}),a.jsxs("div",{className:"chat-panel-input-actions",children:[a.jsxs("div",{className:"chat-input-tags",children:[a.jsxs("div",{className:"chat-input-tag",children:[a.jsx("span",{children:"Agent"}),a.jsx("img",{src:`${N}/icons/chevron-down.svg`,alt:"chevron",style:{width:18,height:18}})]}),a.jsxs("div",{className:"chat-input-tag",children:[a.jsx("span",{children:"Auto"}),a.jsx("img",{src:`${N}/icons/chevron-down.svg`,alt:"chevron",style:{width:18,height:18}})]})]}),a.jsxs("div",{className:"chat-input-btns",children:[a.jsx("button",{className:"chat-input-btn",children:a.jsx("img",{src:`${N}/icons/plus.svg`,alt:"plus",style:{width:18,height:18}})}),a.jsx("button",{className:"chat-input-btn",children:a.jsx("img",{src:`${N}/icons/microphone-01.svg`,alt:"mic",style:{width:18,height:18}})}),a.jsx("button",{className:"chat-input-btn chat-input-btn--send",children:a.jsx("img",{src:`${N}/icons/arrow-3-11.svg`,alt:"send",style:{width:12,height:12}})})]})]})]})})]})]}),a.jsx("style",{children:`
        .wizard-layout {
          display: flex;
          min-height: calc(100vh - var(--topbar-height));
          background: linear-gradient(155deg, #FFFFFF 0%, #F6F9F8 100%);
          position: relative;
        }
        .wizard-sidebar {
          width: 197px;
          min-width: 197px;
          padding: var(--space-4);
          padding-top: 66px;
        }
        .wizard-sidebar-card {
          background: #FFFFFF;
          border: 1px solid var(--color-border);
          border-radius: 8px;
          padding: var(--space-4);
        }
        .wizard-sidebar-title {
          font-size: 14px;
          font-weight: 500;
          color: var(--color-accent);
          letter-spacing: -0.14px;
          margin-bottom: var(--space-3);
        }
        .wizard-progress-bar {
          height: 6px;
          background: rgba(223, 231, 232, 0.6);
          border-radius: 888px;
          margin-bottom: var(--space-2);
        }
        .wizard-progress-fill {
          height: 100%;
          background: linear-gradient(153deg, var(--color-teal-start), var(--color-gold-end));
          border-radius: 888px;
        }
        .wizard-progress-text {
          font-size: 10px;
          color: var(--color-primary);
          letter-spacing: -0.1px;
        }
        .wizard-divider {
          height: 1px;
          background: var(--color-border);
          margin: var(--space-4) 0;
        }
        .wizard-steps {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }
        .wizard-step {
          display: flex;
          align-items: center;
          gap: var(--space-2);
        }
        .wizard-step-icon {
          width: 14px;
          height: 14px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .wizard-step-icon--completed {
          background: var(--color-warning);
        }
        .wizard-step-icon--active {
          border: 2px solid var(--color-warning);
          background: transparent;
        }
        .wizard-step-icon--pending {
          border: 1px solid var(--color-border);
          background: transparent;
        }
        .wizard-step-label {
          font-size: 14px;
          font-weight: 400;
          color: var(--color-primary);
          line-height: 150%;
          letter-spacing: -0.14px;
        }
        .wizard-step-label--active,
        .wizard-step-label--completed {
          font-weight: 500;
          color: var(--color-accent);
        }
        .wizard-content {
          flex: 1;
          display: flex;
          flex-direction: column;
          padding: var(--space-6);
          padding-top: 81px;
          max-width: 800px;
        }
        .wizard-content-inner {
          flex: 1;
        }
        .wizard-header {
          margin-bottom: var(--space-6);
        }
        .wizard-title {
          font-size: 18px;
          font-weight: 500;
          color: var(--color-accent);
          margin-bottom: var(--space-2);
        }
        .wizard-subtitle {
          font-size: 14px;
          font-weight: 400;
          color: var(--color-primary);
          line-height: 100%;
        }
        .wizard-form {
          display: flex;
          flex-direction: column;
          gap: var(--space-6);
        }
        .form-group {
          display: flex;
          flex-direction: column;
          gap: var(--space-2);
        }
        .form-label {
          font-size: 12px;
          font-weight: 400;
          color: var(--color-primary);
          letter-spacing: -0.12px;
        }
        .model-selector {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: var(--space-4) var(--space-4);
          background: #FFFFFF;
          border: 1px solid var(--color-border);
          border-radius: 8px;
          cursor: pointer;
          height: 60px;
        }
        .model-selector-placeholder {
          font-size: 14px;
          color: rgba(116, 119, 122, 0.5);
          letter-spacing: -0.28px;
        }
        .model-selector-value {
          font-size: 14px;
          color: var(--color-accent);
          letter-spacing: -0.28px;
        }
        .model-selector-chevron {
          width: 20px;
          height: 20px;
          transition: transform 0.2s;
        }
        .model-dropdown {
          position: absolute;
          top: 100%;
          left: 0;
          right: 0;
          background: #FFFFFF;
          border: 1px solid var(--color-border);
          border-radius: 8px;
          box-shadow: 0px 4px 10px 0px rgba(0, 0, 0, 0.09);
          z-index: 100;
          margin-top: var(--space-1);
        }
        .form-group {
          position: relative;
        }
        .model-dropdown-loading {
          padding: var(--space-4);
          font-size: 14px;
          color: var(--color-primary);
          text-align: center;
        }
        .model-dropdown-item {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: var(--space-3) var(--space-4);
          cursor: pointer;
          transition: background 0.15s;
        }
        .model-dropdown-item:hover {
          background: rgba(0, 0, 0, 0.03);
        }
        .model-dropdown-item--selected {
          background: rgba(70, 175, 184, 0.1);
        }
        .model-dropdown-name {
          font-size: 14px;
          color: var(--color-accent);
        }
        .model-dropdown-badge {
          font-size: 10px;
          color: var(--color-warning);
          background: rgba(70, 175, 184, 0.1);
          padding: 2px 8px;
          border-radius: 4px;
        }
        .prompt-examples-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .prompt-examples-label-wrapper {
          display: flex;
          align-items: center;
          gap: var(--space-2);
        }
        .info-icon-wrapper {
          position: relative;
          cursor: pointer;
        }
        .tooltip {
          position: absolute;
          top: 100%;
          left: 0;
          width: 229px;
          background: #FFFFFF;
          border: 1px solid var(--color-primary);
          border-radius: 4px;
          box-shadow: 0px 4px 10px 0px rgba(0, 0, 0, 0.09);
          padding: 9px 11px;
          font-size: 11px;
          font-family: var(--font-graphik);
          line-height: 16px;
          letter-spacing: -0.22px;
          color: var(--color-primary);
          z-index: 100;
          margin-top: var(--space-2);
        }
        .add-example-btn {
          display: flex;
          align-items: center;
          gap: var(--space-2);
          background: transparent;
          border: none;
          cursor: pointer;
          padding: 4px 5px;
          border-radius: 10px;
        }
        .add-example-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
        .add-example-icon {
          width: 20px;
          height: 20px;
          border-radius: 888px;
          background: linear-gradient(151deg, var(--color-teal-start), var(--color-gold-end));
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .add-example-btn span {
          font-size: 14px;
          font-weight: 500;
          color: var(--color-accent);
          letter-spacing: -0.15px;
        }
        .prompt-examples {
          display: flex;
          flex-direction: column;
          gap: var(--space-2);
        }
        .example-row {
          display: flex;
          gap: var(--space-2);
        }
        .example-input {
          flex: 1;
          padding: var(--space-3) var(--space-4);
          background: #FFFFFF;
          border: 1px solid var(--color-border);
          border-radius: 8px;
          font-size: 14px;
          color: var(--color-accent);
          letter-spacing: -0.28px;
          height: 48px;
        }
        .example-input::placeholder {
          color: rgba(116, 119, 122, 0.5);
        }
        .example-toggle-btn {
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
        .toggle-track {
          width: 24px;
          height: 8px;
          background: var(--color-border);
          border-radius: 777px;
          position: relative;
        }
        .toggle-thumb {
          width: 12px;
          height: 12px;
          background: var(--color-primary);
          border-radius: 50%;
          position: absolute;
          top: -2px;
          right: 0;
        }
        .example-delete-btn {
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
        .example-delete-btn:hover {
          background: rgba(0, 0, 0, 0.03);
        }
        .wizard-footer {
          display: flex;
          justify-content: space-between;
          padding: var(--space-4) 0;
          background: #FFFEFE;
          border-radius: 8px;
          box-shadow: 0px -2px 17px 0px rgba(55, 99, 103, 0.08);
          margin-top: var(--space-8);
          padding: var(--space-4) var(--space-4);
        }
        .wizard-btn {
          padding: var(--space-3) var(--space-4);
          border-radius: 8px;
          font-size: 14px;
          font-weight: 500;
          cursor: pointer;
          transition: opacity 0.15s;
        }
        .wizard-btn:hover {
          opacity: 0.9;
        }
        .wizard-btn--secondary {
          background: #FFFFFF;
          border: 1px solid var(--color-warning);
          color: var(--color-accent);
        }
        .wizard-btn--primary {
          background: var(--color-warning);
          border: none;
          color: #FFFFFF;
          min-width: 120px;
        }
        .chat-panel {
          width: 376px;
          min-width: 376px;
          border-left: 1px solid var(--color-border);
          background: #FFFFFF;
          display: flex;
          flex-direction: column;
          padding-top: 15px;
        }
        .chat-panel-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 var(--space-4);
          height: 48px;
          border-bottom: 1px solid var(--color-border);
        }
        .chat-panel-title {
          font-size: 12px;
          font-weight: 400;
          color: var(--color-accent);
          letter-spacing: -0.12px;
        }
        .chat-panel-actions {
          display: flex;
          align-items: center;
          gap: var(--space-4);
        }
        .chat-panel-tabs {
          cursor: pointer;
        }
        .chat-panel-content {
          flex: 1;
          padding: var(--space-4);
          overflow-y: auto;
        }
        .chat-panel-intro {
          font-size: 14px;
          font-weight: 400;
          color: var(--color-accent);
          line-height: 150%;
          letter-spacing: -0.15px;
          margin-bottom: var(--space-4);
        }
        .chat-panel-meta {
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
          font-weight: 400;
          color: var(--color-primary);
          letter-spacing: -0.12px;
        }
        .chat-meta-more {
          cursor: pointer;
        }
        .chat-panel-input-wrapper {
          padding: var(--space-3);
        }
        .chat-panel-input-box {
          border: 1px solid var(--color-border);
          border-radius: 8px;
          padding: var(--space-3);
        }
        .chat-panel-input {
          width: 100%;
          border: none;
          outline: none;
          font-size: 14px;
          color: var(--color-accent);
          margin-bottom: var(--space-6);
        }
        .chat-panel-input::placeholder {
          color: var(--color-primary);
        }
        .chat-panel-input-actions {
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
          background: #F5F8F8;
          border-radius: 8px;
          padding: 5px var(--space-3);
        }
        .chat-input-tag span {
          font-size: 14px;
          color: var(--color-primary);
          letter-spacing: -0.28px;
        }
        .chat-input-btns {
          display: flex;
          gap: var(--space-2);
        }
        .chat-input-btn {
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
        .chat-input-btn--send {
          background: transparent;
        }
      `})]})}const Wm=[{key:"identity",label:"Identity",completed:!0},{key:"instructions",label:"Instructions",completed:!0},{key:"intelligence",label:"Intelligence",completed:!0},{key:"knowledge",label:"Knowledge",completed:!1,current:!0},{key:"preview",label:"Test & Preview",completed:!1},{key:"publish",label:"Publish",completed:!1}];function Vm(){var h;const e=ce(),{state:t,setState:r}=$r(),[n,i]=g.useState(((h=t.knowledge)==null?void 0:h.files)||[]),[s,l]=g.useState(!1),[o,c]=g.useState(!1),u=g.useRef(null),v=d=>{d.preventDefault(),c(!1);const p=Array.from(d.dataTransfer.files).filter(w=>{var z;const k=(z=w.name.split(".").pop())==null?void 0:z.toLowerCase();return["pdf","docx","csv","txt"].includes(k||"")});p.length>0&&i(w=>[...w,...p])},f=d=>{if(d.target.files){const p=Array.from(d.target.files).filter(w=>{var z;const k=(z=w.name.split(".").pop())==null?void 0:z.toLowerCase();return["pdf","docx","csv","txt"].includes(k||"")});i(w=>[...w,...p])}u.current&&(u.current.value="")},y=d=>{i(p=>p.filter((w,k)=>k!==d))},x=()=>{r(d=>({...d,knowledge:{files:n}})),e("/agents/create/preview")},b=()=>{r(d=>({...d,knowledge:{files:n}})),e("/agents/create/intelligence")},m=d=>d<1024?`${d} B`:d<1024*1024?`${(d/1024).toFixed(1)} KB`:`${(d/(1024*1024)).toFixed(1)} MB`,S=35;return a.jsxs(ye,{children:[a.jsx("style",{children:`
        .wizard-layout {
          display: flex;
          min-height: calc(100vh - var(--topbar-height));
          background: linear-gradient(155deg, #FFFFFF 0%, #F6F9F8 100%);
          position: relative;
        }
        .wizard-sidebar {
          width: 197px;
          min-width: 197px;
          background: var(--color-secondary);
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
        .wizard-progress-text {
          font-size: 10px;
          font-weight: 400;
          color: var(--color-primary);
          letter-spacing: -0.1px;
          margin-bottom: var(--space-2);
        }
        .wizard-progress-bar {
          height: 6px;
          background: rgba(223, 231, 232, 0.6);
          border-radius: 888px;
          margin-bottom: var(--space-6);
          overflow: hidden;
        }
        .wizard-progress-fill {
          height: 100%;
          background: linear-gradient(153deg, var(--color-teal-start), var(--color-gold-end));
          border-radius: 888px;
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
          background: var(--color-warning);
        }
        .wizard-step-indicator.current {
          border: 2px solid var(--color-warning);
          background: transparent;
        }
        .wizard-step-indicator.pending {
          border: 1px solid var(--color-border);
          background: transparent;
        }
        .wizard-step-label {
          font-size: 14px;
          font-weight: 400;
          line-height: 150%;
          letter-spacing: -0.14px;
          color: var(--color-primary);
        }
        .wizard-step-label.active {
          font-weight: 500;
          color: var(--color-accent);
        }
        .wizard-content {
          flex: 1;
          padding: var(--space-6) var(--space-8);
          display: flex;
          flex-direction: column;
        }
        .wizard-header {
          margin-bottom: var(--space-6);
        }
        .wizard-title {
          font-size: 18px;
          font-weight: 500;
          color: var(--color-accent);
          margin-bottom: var(--space-2);
        }
        .wizard-subtitle {
          font-size: 14px;
          font-weight: 400;
          color: var(--color-primary);
        }
        .wizard-form {
          flex: 1;
        }
        .form-label {
          font-size: 12px;
          font-weight: 400;
          color: var(--color-primary);
          letter-spacing: -0.12px;
          margin-bottom: var(--space-2);
          display: block;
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
          transition: border-color 0.15s, background 0.15s;
          min-height: 176px;
        }
        .file-dropzone:hover,
        .file-dropzone.drag-over {
          border-color: var(--color-warning);
          background: rgba(70, 175, 184, 0.05);
        }
        .file-dropzone-icon {
          width: 30px;
          height: 30px;
          margin-bottom: var(--space-2);
        }
        .file-dropzone-text {
          font-size: 14px;
          font-weight: 500;
          color: var(--color-accent);
          letter-spacing: -0.31px;
          text-align: center;
          margin-bottom: var(--space-1);
        }
        .file-dropzone-hint {
          font-size: 12px;
          font-weight: 400;
          color: var(--color-primary);
          letter-spacing: -0.15px;
          text-align: center;
        }
        .file-list {
          margin-top: var(--space-4);
          display: flex;
          flex-direction: column;
          gap: var(--space-2);
        }
        .file-item {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: var(--space-3) var(--space-4);
          background: var(--color-secondary);
          border: 1px solid var(--color-border);
          border-radius: 8px;
        }
        .file-item-info {
          display: flex;
          align-items: center;
          gap: var(--space-3);
        }
        .file-item-icon {
          width: 20px;
          height: 20px;
        }
        .file-item-name {
          font-size: 14px;
          font-weight: 400;
          color: var(--color-accent);
        }
        .file-item-size {
          font-size: 12px;
          font-weight: 400;
          color: var(--color-primary);
          margin-left: var(--space-2);
        }
        .file-item-remove {
          background: none;
          border: none;
          cursor: pointer;
          padding: var(--space-1);
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .file-item-remove:hover {
          opacity: 0.7;
        }
        .wizard-footer {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: var(--space-4) var(--space-6);
          background: var(--color-secondary);
          border-radius: 8px;
          box-shadow: 0px -2px 17px 0px rgba(55, 99, 103, 0.08);
          margin-top: var(--space-6);
        }
        .wizard-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          padding: var(--space-3) var(--space-4);
          border-radius: 8px;
          font-size: 14px;
          font-weight: 500;
          cursor: pointer;
          transition: background 0.15s, opacity 0.15s;
        }
        .wizard-btn-secondary {
          background: var(--color-secondary);
          border: 1px solid var(--color-warning);
          color: var(--color-accent);
        }
        .wizard-btn-secondary:hover {
          background: rgba(70, 175, 184, 0.05);
        }
        .wizard-btn-primary {
          background: var(--color-warning);
          border: none;
          color: var(--color-secondary);
          min-width: 120px;
        }
        .wizard-btn-primary:hover {
          opacity: 0.9;
        }
        .chat-panel {
          width: 376px;
          min-width: 376px;
          border-left: 1px solid var(--color-border);
          background: var(--color-secondary);
          display: flex;
          flex-direction: column;
          height: calc(100vh - var(--topbar-height));
        }
        .chat-panel-header {
          padding: var(--space-4);
          border-bottom: 1px solid var(--color-border);
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .chat-panel-title {
          font-size: 12px;
          font-weight: 400;
          color: var(--color-accent);
          letter-spacing: -0.12px;
        }
        .chat-panel-actions {
          display: flex;
          align-items: center;
          gap: var(--space-2);
        }
        .chat-panel-action {
          background: none;
          border: none;
          cursor: pointer;
          padding: var(--space-1);
        }
        .chat-panel-content {
          flex: 1;
          padding: var(--space-4);
          overflow-y: auto;
        }
        .chat-panel-message {
          font-size: 14px;
          font-weight: 400;
          line-height: 150%;
          letter-spacing: -0.15px;
          color: var(--color-accent);
          margin-bottom: var(--space-4);
        }
        .chat-panel-meta {
          display: flex;
          align-items: center;
          gap: var(--space-4);
          margin-top: var(--space-3);
        }
        .chat-panel-meta-item {
          display: flex;
          align-items: center;
          gap: var(--space-1);
        }
        .chat-panel-meta-text {
          font-size: 11px;
          font-weight: 400;
          color: var(--color-primary);
          letter-spacing: -0.12px;
        }
        .chat-panel-input {
          padding: var(--space-3);
          border-top: 1px solid var(--color-border);
        }
        .chat-input-box {
          border: 1px solid var(--color-border);
          border-radius: 8px;
          padding: var(--space-3);
        }
        .chat-input-field {
          width: 100%;
          border: none;
          outline: none;
          font-size: 14px;
          font-weight: 400;
          color: var(--color-accent);
          background: transparent;
          margin-bottom: var(--space-4);
        }
        .chat-input-field::placeholder {
          color: var(--color-primary);
        }
        .chat-input-actions {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .chat-input-tags {
          display: flex;
          gap: var(--space-2);
        }
        .chat-input-tag {
          display: flex;
          align-items: center;
          gap: var(--space-2);
          padding: var(--space-1) var(--space-3);
          background: #F5F8F8;
          border-radius: 8px;
        }
        .chat-input-tag-text {
          font-size: 14px;
          font-weight: 400;
          color: var(--color-primary);
          letter-spacing: -0.28px;
        }
        .chat-input-buttons {
          display: flex;
          gap: var(--space-2);
        }
        .chat-input-btn {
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
        .chat-input-btn:hover {
          background: rgba(0, 0, 0, 0.03);
        }
      `}),a.jsxs("div",{className:"wizard-layout",children:[a.jsxs("div",{className:"wizard-sidebar",children:[a.jsx("div",{className:"wizard-sidebar-title",children:"Create Agent"}),a.jsxs("div",{className:"wizard-progress-text",children:[S,"% completed"]}),a.jsx("div",{className:"wizard-progress-bar",children:a.jsx("div",{className:"wizard-progress-fill",style:{width:`${S}%`}})}),a.jsx("div",{className:"wizard-steps",children:Wm.map((d,p)=>a.jsxs("div",{className:"wizard-step",children:[a.jsx("div",{className:`wizard-step-indicator ${d.completed?"completed":d.current?"current":"pending"}`,children:d.completed&&a.jsx("img",{src:`${N}/icons/check.svg`,alt:"check",style:{width:10,height:10}})}),a.jsx("span",{className:`wizard-step-label ${d.completed||d.current?"active":""}`,children:d.label})]},d.key))})]}),a.jsxs("div",{className:"wizard-content",children:[a.jsxs("div",{className:"wizard-header",children:[a.jsx("h1",{className:"wizard-title",children:"Connect knowledge"}),a.jsx("p",{className:"wizard-subtitle",children:"Upload files to make your agent smarter."})]}),a.jsxs("div",{className:"wizard-form",children:[a.jsx("label",{className:"form-label",children:"Upload Agent Knowledge Base"}),a.jsxs("div",{className:`file-dropzone ${o?"drag-over":""}`,onClick:()=>{var d;return(d=u.current)==null?void 0:d.click()},onDragOver:d=>{d.preventDefault(),c(!0)},onDragLeave:()=>c(!1),onDrop:v,children:[a.jsx("img",{src:`${N}/icons/paragraph.svg`,alt:"upload",className:"file-dropzone-icon"}),a.jsx("div",{className:"file-dropzone-text",children:"Drop files here or click to upload"}),a.jsx("div",{className:"file-dropzone-hint",children:"Supports: PDF, DOCX, CSV, TXT"})]}),a.jsx("input",{ref:u,type:"file",accept:".pdf,.docx,.csv,.txt",multiple:!0,style:{display:"none"},onChange:f}),n.length>0&&a.jsx("div",{className:"file-list",children:n.map((d,p)=>a.jsxs("div",{className:"file-item",children:[a.jsxs("div",{className:"file-item-info",children:[a.jsx("img",{src:`${N}/icons/clipboard-check.svg`,alt:"file",className:"file-item-icon"}),a.jsx("span",{className:"file-item-name",children:d.name}),a.jsx("span",{className:"file-item-size",children:m(d.size)})]}),a.jsx("button",{className:"file-item-remove",onClick:()=>y(p),children:a.jsx("img",{src:`${N}/icons/agent-creation-6.svg`,alt:"remove",style:{width:16,height:16}})})]},`${d.name}-${p}`))})]}),a.jsxs("div",{className:"wizard-footer",children:[a.jsx("button",{className:"wizard-btn wizard-btn-secondary",onClick:b,children:"Previous"}),a.jsx("button",{className:"wizard-btn wizard-btn-primary",onClick:x,children:"Next"})]})]}),a.jsxs("div",{className:"chat-panel",children:[a.jsxs("div",{className:"chat-panel-header",children:[a.jsx("span",{className:"chat-panel-title",children:"Chat"}),a.jsxs("div",{className:"chat-panel-actions",children:[a.jsx("button",{className:"chat-panel-action",children:a.jsx("img",{src:`${N}/icons/clock-fast-forward.svg`,alt:"history",style:{width:18,height:18}})}),a.jsx("button",{className:"chat-panel-action",children:a.jsx("img",{src:`${N}/icons/agent-creation-7.svg`,alt:"expand",style:{width:11,height:11}})})]})]}),a.jsxs("div",{className:"chat-panel-content",children:[a.jsx("p",{className:"chat-panel-message",children:"Create an agent to automate tasks, generate insights, and support your workflows. Customize its behavior, knowledge, and capabilities to get consistent, goal-driven results"}),a.jsxs("div",{className:"chat-panel-meta",children:[a.jsxs("div",{className:"chat-panel-meta-item",children:[a.jsx("img",{src:`${N}/icons/clock.svg`,alt:"time",style:{width:16,height:16}}),a.jsx("span",{className:"chat-panel-meta-text",children:"2s"})]}),a.jsx("button",{className:"chat-panel-action",children:a.jsx("img",{src:`${N}/icons/copy-06.svg`,alt:"copy",style:{width:16,height:16}})}),a.jsx("button",{className:"chat-panel-action",children:a.jsx("img",{src:`${N}/icons/thumbs-up.svg`,alt:"thumbs up",style:{width:16,height:16}})}),a.jsx("button",{className:"chat-panel-action",children:a.jsx("img",{src:`${N}/icons/thumbs-down.svg`,alt:"thumbs down",style:{width:16,height:16}})}),a.jsx("button",{className:"chat-panel-action",children:a.jsx("img",{src:`${N}/icons/container-6.svg`,alt:"more",style:{width:16,height:16}})})]})]}),a.jsx("div",{className:"chat-panel-input",children:a.jsxs("div",{className:"chat-input-box",children:[a.jsx("input",{type:"text",className:"chat-input-field",placeholder:"Type here"}),a.jsxs("div",{className:"chat-input-actions",children:[a.jsxs("div",{className:"chat-input-tags",children:[a.jsxs("div",{className:"chat-input-tag",children:[a.jsx("span",{className:"chat-input-tag-text",children:"Agent"}),a.jsx("img",{src:`${N}/icons/chevron-down.svg`,alt:"dropdown",style:{width:18,height:18}})]}),a.jsxs("div",{className:"chat-input-tag",children:[a.jsx("span",{className:"chat-input-tag-text",children:"Auto"}),a.jsx("img",{src:`${N}/icons/chevron-down.svg`,alt:"dropdown",style:{width:18,height:18}})]})]}),a.jsxs("div",{className:"chat-input-buttons",children:[a.jsx("button",{className:"chat-input-btn",children:a.jsx("img",{src:`${N}/icons/plus.svg`,alt:"add",style:{width:18,height:18}})}),a.jsx("button",{className:"chat-input-btn",children:a.jsx("img",{src:`${N}/icons/microphone-01.svg`,alt:"mic",style:{width:18,height:18}})}),a.jsx("button",{className:"chat-input-btn",children:a.jsx("img",{src:`${N}/icons/arrow-3-2.svg`,alt:"send",style:{width:12,height:12}})})]})]})]})})]})]})]})}function Hm(){var w,k;const e=ce(),{state:t,setState:r}=$r(),[n,i]=g.useState([]),[s,l]=g.useState(!1),[o,c]=g.useState(t.draftAgentId),[u,v]=g.useState(""),[f,y]=g.useState(null),[x,b]=g.useState(!1);g.useEffect(()=>{(async()=>{var F,P,C,T;if(!o){if(!((F=t.identity)!=null&&F.name)||!((P=t.intelligence)!=null&&P.model)){y("Please complete previous steps first");return}b(!0);try{const A={name:t.identity.name,description:t.identity.description||null,icon:t.identity.icon||null,instructions:((C=t.instructions)==null?void 0:C.content)||null,instruction_template:((T=t.instructions)==null?void 0:T.template)||null,model:t.intelligence.model,prompt_examples:t.intelligence.promptExamples||[]},Y=await tm(A);c(Y.id),r(W=>({...W,draftAgentId:Y.id}))}catch(A){y(A.message)}finally{b(!1)}}})()},[o,t.identity,t.instructions,t.intelligence,r]);const m=async()=>{if(!u.trim()||!o||s)return;const z=u.trim();v(""),i(F=>[...F,{role:"user",content:z}]),l(!0),y(null);try{const F=await am(o,{message:z});i(P=>[...P,{role:"assistant",content:F.response}])}catch(F){y(F.message)}finally{l(!1)}},S=()=>{i([])},h=()=>{e("/agents/create/publish")},d=z=>{z.key==="Enter"&&!z.shiftKey&&(z.preventDefault(),m())},p=[{name:"Identity",completed:!!t.identity},{name:"Instructions",completed:!!t.instructions},{name:"Intelligence",completed:!!t.intelligence},{name:"Knowledge",completed:!!t.knowledge},{name:"Test & Preview",completed:!1,current:!0},{name:"Publish",completed:!1}];return a.jsxs(ye,{children:[a.jsxs("div",{className:"preview-page-bg",children:[a.jsx("div",{className:"bg-ellipse bg-ellipse-1"}),a.jsx("div",{className:"bg-ellipse bg-ellipse-2"}),a.jsx("div",{className:"bg-ellipse bg-ellipse-3"})]}),a.jsxs("div",{className:"wizard-layout",children:[a.jsxs("aside",{className:"wizard-sidebar",children:[a.jsxs("div",{className:"wizard-sidebar-header",children:[a.jsx("h2",{className:"wizard-sidebar-title",children:"Create Agent"}),a.jsx("div",{className:"wizard-progress-bar",children:a.jsx("div",{className:"wizard-progress-fill",style:{width:"80%"}})}),a.jsx("span",{className:"wizard-progress-text",children:"80% completed"})]}),a.jsx("div",{className:"wizard-steps",children:p.map((z,F)=>a.jsxs("div",{className:`wizard-step${z.current?" current":""}${z.completed?" completed":""}`,children:[a.jsx("div",{className:"wizard-step-indicator",children:z.completed?a.jsx("div",{className:"wizard-step-check",children:a.jsx("img",{src:`${N}/icons/check.svg`,alt:"check",style:{width:10,height:10}})}):z.current?a.jsx("div",{className:"wizard-step-current"}):a.jsx("div",{className:"wizard-step-empty"})}),a.jsx("span",{className:`wizard-step-label${z.completed||z.current?" active":""}`,children:z.name})]},z.name))})]}),a.jsxs("main",{className:"wizard-main",children:[a.jsxs("div",{className:"preview-header-section",children:[a.jsx("h1",{className:"preview-title",children:"Preview Your Agent"}),a.jsx("p",{className:"preview-subtitle",children:"Chat with your agent live using the instructions you defined. Refine before publishing."})]}),f&&a.jsx("div",{className:"preview-error",children:f}),a.jsxs("div",{className:"preview-chat-container",children:[a.jsxs("div",{className:"preview-chat-header",children:[a.jsxs("span",{className:"preview-chat-title",children:[((w=t.identity)==null?void 0:w.name)||"Research Assistant"," - Live Test"]}),a.jsxs("button",{className:"preview-clear-btn",onClick:S,children:[a.jsx("img",{src:`${N}/icons/container-12.svg`,alt:"clear",style:{width:14,height:14}}),a.jsx("span",{children:"Clear Chat"})]})]}),a.jsxs("div",{className:"preview-messages",children:[n.length===0&&!x&&a.jsxs("div",{className:"preview-empty-state",children:[a.jsx("div",{className:"preview-agent-avatar",children:a.jsxs("div",{className:"preview-avatar-rings",children:[a.jsx("div",{className:"preview-avatar-ring ring-1"}),a.jsx("div",{className:"preview-avatar-ring ring-2"}),a.jsx("div",{className:"preview-avatar-ring ring-3"})]})}),a.jsx("h3",{className:"preview-agent-name",children:"Preview Agent"}),a.jsxs("p",{className:"preview-agent-intro",children:["Hello! I'm your ",((k=t.identity)==null?void 0:k.name)||"Research Assistant",". I can help you analyze data, summarize reports, and find insights. Try asking me a question!"]})]}),x&&a.jsx("div",{className:"preview-loading",children:"Creating draft agent..."}),n.map((z,F)=>a.jsx("div",{className:`preview-message ${z.role}`,children:a.jsx("div",{className:"preview-message-content",children:z.content})},F)),s&&a.jsx("div",{className:"preview-message assistant",children:a.jsx("div",{className:"preview-message-content typing",children:"Typing..."})})]}),a.jsxs("div",{className:"preview-input-container",children:[a.jsx("textarea",{className:"preview-input",placeholder:"Type here",value:u,onChange:z=>v(z.target.value),onKeyDown:d,disabled:!o||s}),a.jsxs("div",{className:"preview-input-actions",children:[a.jsxs("div",{className:"preview-input-tags",children:[a.jsxs("div",{className:"preview-input-tag",children:[a.jsx("span",{children:"Agent"}),a.jsx("img",{src:`${N}/icons/chevron-down.svg`,alt:"chevron",style:{width:18,height:18}})]}),a.jsxs("div",{className:"preview-input-tag",children:[a.jsx("span",{children:"Auto"}),a.jsx("img",{src:`${N}/icons/chevron-down.svg`,alt:"chevron",style:{width:18,height:18}})]})]}),a.jsxs("div",{className:"preview-input-btns",children:[a.jsx("button",{className:"preview-action-btn",children:a.jsx("img",{src:`${N}/icons/plus.svg`,alt:"plus",style:{width:18,height:18}})}),a.jsx("button",{className:"preview-action-btn",children:a.jsx("img",{src:`${N}/icons/microphone-01.svg`,alt:"mic",style:{width:18,height:18}})}),a.jsx("button",{className:"preview-send-btn",onClick:m,disabled:!o||s||!u.trim(),children:a.jsx("img",{src:`${N}/icons/arrow-3-2.svg`,alt:"send",style:{width:12,height:12}})})]})]})]})]})]}),a.jsxs("aside",{className:"wizard-info-panel",children:[a.jsx("p",{className:"wizard-info-text",children:"Create an agent to automate tasks, generate insights, and support your workflows. Customize its behavior, knowledge, and capabilities to get consistent, goal-driven results"}),a.jsxs("div",{className:"wizard-info-meta",children:[a.jsxs("div",{className:"wizard-info-meta-item",children:[a.jsx("img",{src:`${N}/icons/clock.svg`,alt:"clock",style:{width:16,height:16}}),a.jsx("span",{children:"2s"})]}),a.jsx("img",{src:`${N}/icons/copy-06.svg`,alt:"copy",style:{width:16,height:16}}),a.jsx("img",{src:`${N}/icons/thumbs-up.svg`,alt:"thumbs up",style:{width:16,height:16}}),a.jsx("img",{src:`${N}/icons/thumbs-down.svg`,alt:"thumbs down",style:{width:16,height:16}})]})]})]}),a.jsxs("div",{className:"wizard-footer",children:[a.jsx("button",{className:"wizard-btn-secondary",onClick:()=>e("/agents/create/knowledge"),children:"Previous"}),a.jsx("button",{className:"wizard-btn-primary",onClick:h,children:"Next"})]}),a.jsx("style",{children:`
        .preview-page-bg {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          overflow: hidden;
          pointer-events: none;
        }
        .wizard-layout {
          display: flex;
          gap: var(--space-6);
          padding: var(--space-6);
          padding-top: calc(var(--topbar-height) + var(--space-4));
          min-height: calc(100vh - 73px);
          position: relative;
        }
        .wizard-sidebar {
          width: 197px;
          min-width: 197px;
          background: var(--color-secondary);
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
          color: var(--color-accent);
          margin-bottom: var(--space-3);
          letter-spacing: -0.14px;
        }
        .wizard-progress-bar {
          height: 6px;
          background: rgba(223, 231, 232, 0.6);
          border-radius: 888px;
          overflow: hidden;
          margin-bottom: var(--space-2);
        }
        .wizard-progress-fill {
          height: 100%;
          background: linear-gradient(153deg, var(--color-teal-start), var(--color-gold-end));
          border-radius: 888px;
        }
        .wizard-progress-text {
          font-size: 10px;
          color: var(--color-primary);
          letter-spacing: -0.1px;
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
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .wizard-step-check {
          width: 14px;
          height: 14px;
          background: var(--color-warning);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .wizard-step-current {
          width: 14px;
          height: 14px;
          border: 2px solid var(--color-warning);
          border-radius: 50%;
        }
        .wizard-step-empty {
          width: 14px;
          height: 14px;
          border: 1px solid var(--color-border);
          border-radius: 50%;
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
        .wizard-main {
          flex: 1;
          max-width: 771px;
        }
        .preview-header-section {
          margin-bottom: var(--space-4);
        }
        .preview-title {
          font-size: 18px;
          font-weight: 500;
          color: var(--color-accent);
          margin-bottom: var(--space-2);
        }
        .preview-subtitle {
          font-size: 14px;
          font-weight: 400;
          color: var(--color-primary);
        }
        .preview-error {
          background: rgba(239, 68, 68, 0.1);
          border: 1px solid rgba(239, 68, 68, 0.3);
          color: #ef4444;
          padding: var(--space-3);
          border-radius: 8px;
          margin-bottom: var(--space-4);
          font-size: 14px;
        }
        .preview-chat-container {
          background: var(--color-secondary);
          border: 1px solid #E5E7EB;
          border-radius: 10px;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          height: 680px;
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
        .preview-messages {
          flex: 1;
          overflow-y: auto;
          padding: var(--space-4);
          display: flex;
          flex-direction: column;
        }
        .preview-empty-state {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          height: 100%;
          text-align: center;
        }
        .preview-agent-avatar {
          width: 98px;
          height: 98px;
          position: relative;
          margin-bottom: var(--space-4);
        }
        .preview-avatar-rings {
          position: relative;
          width: 100%;
          height: 100%;
        }
        .preview-avatar-ring {
          position: absolute;
          border-radius: 50%;
          border: 2px solid;
          border-image: linear-gradient(to bottom right, #E5C990, var(--color-warning)) 1;
        }
        .preview-avatar-ring.ring-1 {
          width: 98px;
          height: 98px;
          top: 0;
          left: 0;
          opacity: 0.5;
          border: 2px solid rgba(229, 201, 144, 0.5);
          border-radius: 50%;
        }
        .preview-avatar-ring.ring-2 {
          width: 76px;
          height: 76px;
          top: 11px;
          left: 11px;
          opacity: 0.7;
          border: 2px solid rgba(70, 175, 184, 0.7);
          border-radius: 50%;
        }
        .preview-avatar-ring.ring-3 {
          width: 40px;
          height: 40px;
          top: 29px;
          left: 29px;
          border: 12px solid;
          border-color: rgba(70, 175, 184, 0.3);
          border-radius: 50%;
        }
        .preview-agent-name {
          font-size: 20px;
          font-weight: 600;
          color: var(--color-accent);
          margin-bottom: var(--space-3);
          letter-spacing: -0.6px;
        }
        .preview-agent-intro {
          font-size: 14px;
          font-weight: 400;
          color: var(--color-primary);
          line-height: 21px;
          letter-spacing: -0.14px;
          max-width: 332px;
        }
        .preview-loading {
          display: flex;
          align-items: center;
          justify-content: center;
          height: 100%;
          color: var(--color-primary);
          font-size: 14px;
        }
        .preview-message {
          max-width: 80%;
          margin-bottom: var(--space-3);
        }
        .preview-message.user {
          align-self: flex-end;
        }
        .preview-message.assistant {
          align-self: flex-start;
        }
        .preview-message-content {
          padding: var(--space-3) var(--space-4);
          border-radius: 12px;
          font-size: 14px;
          line-height: 21px;
        }
        .preview-message.user .preview-message-content {
          background: var(--color-warning);
          color: var(--color-secondary);
        }
        .preview-message.assistant .preview-message-content {
          background: var(--color-light);
          color: var(--color-accent);
        }
        .preview-message-content.typing {
          color: var(--color-primary);
          font-style: italic;
        }
        .preview-input-container {
          padding: var(--space-4);
          border-top: 1px solid #E5E7EB;
        }
        .preview-input {
          width: 100%;
          min-height: 44px;
          border: 1px solid var(--color-border);
          border-radius: 8px;
          padding: var(--space-3);
          font-size: 14px;
          font-family: var(--font-inter);
          resize: none;
          color: var(--color-accent);
          margin-bottom: var(--space-3);
        }
        .preview-input::placeholder {
          color: var(--color-primary);
        }
        .preview-input:focus {
          outline: none;
          border-color: var(--color-warning);
        }
        .preview-input:disabled {
          background: var(--color-light);
          cursor: not-allowed;
        }
        .preview-input-actions {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .preview-input-tags {
          display: flex;
          gap: var(--space-2);
        }
        .preview-input-tag {
          display: flex;
          align-items: center;
          gap: var(--space-1);
          padding: var(--space-1) var(--space-3);
          background: var(--color-light);
          border-radius: 8px;
          font-size: 14px;
          color: var(--color-primary);
          cursor: pointer;
        }
        .preview-input-btns {
          display: flex;
          gap: var(--space-2);
        }
        .preview-action-btn {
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
        .preview-action-btn:hover {
          background: var(--color-light);
        }
        .preview-send-btn {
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
        .preview-send-btn:hover:not(:disabled) {
          background: var(--color-light);
        }
        .preview-send-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
        .wizard-info-panel {
          width: 353px;
          min-width: 353px;
        }
        .wizard-info-text {
          font-size: 14px;
          font-weight: 400;
          color: var(--color-accent);
          line-height: 150%;
          letter-spacing: -0.15px;
          margin-bottom: var(--space-4);
        }
        .wizard-info-meta {
          display: flex;
          align-items: center;
          gap: var(--space-4);
        }
        .wizard-info-meta-item {
          display: flex;
          align-items: center;
          gap: var(--space-1);
          font-size: 11px;
          color: var(--color-primary);
          letter-spacing: -0.12px;
        }
        .wizard-footer {
          position: fixed;
          bottom: 0;
          left: var(--sidebar-width);
          right: 0;
          height: 73px;
          background: var(--color-secondary);
          border-radius: 8px;
          box-shadow: 0px -2px 17px 0px rgba(55, 99, 103, 0.08);
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 var(--space-6);
          margin: 0 var(--space-4) var(--space-4) var(--space-4);
        }
        .wizard-btn-secondary {
          padding: var(--space-3) var(--space-4);
          background: var(--color-secondary);
          border: 1px solid var(--color-warning);
          border-radius: 8px;
          font-size: 14px;
          font-weight: 500;
          color: var(--color-accent);
          cursor: pointer;
          min-width: 96px;
        }
        .wizard-btn-secondary:hover {
          background: var(--color-light);
        }
        .wizard-btn-primary {
          padding: var(--space-3) var(--space-4);
          background: var(--color-warning);
          border: none;
          border-radius: 8px;
          font-size: 14px;
          font-weight: 500;
          color: var(--color-secondary);
          cursor: pointer;
          min-width: 120px;
        }
        .wizard-btn-primary:hover {
          opacity: 0.9;
        }
        @media (max-width: 768px) {
          .wizard-layout {
            flex-direction: column;
          }
          .wizard-sidebar {
            width: 100%;
            min-width: 100%;
          }
          .wizard-info-panel {
            width: 100%;
            min-width: 100%;
          }
          .wizard-footer {
            left: 0;
          }
        }
      `})]})}const Ni=[{key:"identity",label:"Identity",route:"/agents/create"},{key:"instructions",label:"Instructions",route:"/agents/create/instructions"},{key:"intelligence",label:"Intelligence",route:"/agents/create/intelligence"},{key:"knowledge",label:"Knowledge",route:"/agents/create/knowledge"},{key:"preview",label:"Test & Preview",route:"/agents/create/preview"},{key:"publish",label:"Publish",route:"/agents/create/publish"}];function Qm(){var x,b,m,S,h,d,p,w,k,z,F,P,C,T,A,Y;const e=ce(),{state:t}=$r(),[r,n]=g.useState(!1),[i,s]=g.useState(!1),[l,o]=g.useState(null),c=W=>{e(W)},u=async()=>{if(!t.draftAgentId){o("No agent draft found. Please complete the previous steps.");return}n(!0),o(null);try{await rm(t.draftAgentId),s(!0)}catch(W){o(W.message)}finally{n(!1)}},v=[!!t.identity,!!t.instructions,!!t.intelligence,!!t.knowledge,!0,!1],f=v.filter(Boolean).length,y=Math.round(f/Ni.length*100);return i?a.jsx(ye,{children:a.jsxs("div",{className:"wizard-layout",children:[a.jsxs("aside",{className:"wizard-sidebar",children:[a.jsxs("div",{className:"wizard-sidebar-header",children:[a.jsx("h2",{className:"wizard-title",children:"Create Agent"}),a.jsx("span",{className:"wizard-progress-text",children:"100% completed"})]}),a.jsx("div",{className:"wizard-progress-bar",children:a.jsx("div",{className:"wizard-progress-fill",style:{width:"100%"}})}),a.jsx("nav",{className:"wizard-steps",children:Ni.map((W,Ne)=>a.jsxs("div",{className:"wizard-step completed",children:[a.jsx("div",{className:"wizard-step-indicator completed",children:a.jsx("img",{src:`${N}/icons/check.svg`,alt:"check",style:{width:10,height:10}})}),a.jsx("span",{className:"wizard-step-label",children:W.label})]},W.key))})]}),a.jsx("main",{className:"review-content",children:a.jsxs("div",{className:"publish-success",children:[a.jsx("div",{className:"publish-success-icon",children:a.jsx("img",{src:`${N}/icons/check.svg`,alt:"success",style:{width:48,height:48}})}),a.jsx("h1",{className:"publish-success-title",children:"Agent Published Successfully!"}),a.jsxs("p",{className:"publish-success-text",children:['Your agent "',((x=t.identity)==null?void 0:x.name)||"Agent",'" is now live and available in the workspace.']}),a.jsx("button",{className:"publish-success-btn",onClick:()=>e("/marketplace"),children:"Go to Marketplace"})]})}),a.jsxs("aside",{className:"chat-panel",children:[a.jsxs("div",{className:"chat-panel-header",children:[a.jsx("span",{className:"chat-panel-title",children:"Chat"}),a.jsxs("div",{className:"chat-panel-icons",children:[a.jsx("img",{src:`${N}/icons/clock-fast-forward.svg`,alt:"history",style:{width:18,height:18}}),a.jsx("img",{src:`${N}/icons/agent-creation-90.svg`,alt:"expand",style:{width:11,height:11}})]})]}),a.jsx("div",{className:"chat-panel-body",children:a.jsx("p",{className:"chat-panel-message",children:"Your agent has been successfully created and is ready to use."})}),a.jsxs("div",{className:"chat-panel-input-wrapper",children:[a.jsx("input",{type:"text",placeholder:"Type here",className:"chat-panel-input"}),a.jsxs("div",{className:"chat-panel-input-actions",children:[a.jsxs("div",{className:"chat-panel-dropdowns",children:[a.jsxs("div",{className:"chat-panel-dropdown",children:[a.jsx("span",{children:"Agent"}),a.jsx("img",{src:`${N}/icons/chevron-down.svg`,alt:"chevron",style:{width:18,height:18}})]}),a.jsxs("div",{className:"chat-panel-dropdown",children:[a.jsx("span",{children:"Auto"}),a.jsx("img",{src:`${N}/icons/chevron-down.svg`,alt:"chevron",style:{width:18,height:18}})]})]}),a.jsxs("div",{className:"chat-panel-action-btns",children:[a.jsx("button",{className:"chat-panel-action-btn",children:a.jsx("img",{src:`${N}/icons/plus.svg`,alt:"plus",style:{width:18,height:18}})}),a.jsx("button",{className:"chat-panel-action-btn",children:a.jsx("img",{src:`${N}/icons/microphone-01.svg`,alt:"mic",style:{width:18,height:18}})}),a.jsx("button",{className:"chat-panel-action-btn",children:a.jsx("img",{src:`${N}/icons/arrow-3-8.svg`,alt:"send",style:{width:12,height:12}})})]})]})]})]})]})}):a.jsxs(ye,{children:[a.jsx("style",{children:`
        .wizard-layout {
          display: flex;
          min-height: calc(100vh - var(--topbar-height));
          background: linear-gradient(155deg, #FFFFFF 0%, #F6F9F8 100%);
          position: relative;
        }
        .wizard-sidebar {
          width: 197px;
          min-width: 197px;
          background: #FFFFFF;
          border: 1px solid var(--color-border);
          border-radius: 8px;
          margin: var(--space-4);
          padding: var(--space-4);
          display: flex;
          flex-direction: column;
          gap: var(--space-4);
          height: fit-content;
        }
        .wizard-sidebar-header {
          display: flex;
          flex-direction: column;
          gap: var(--space-2);
        }
        .wizard-title {
          font-size: 14px;
          font-weight: 500;
          color: #1D163D;
          letter-spacing: -0.14px;
        }
        .wizard-progress-text {
          font-size: 10px;
          font-weight: 400;
          color: #74777A;
          letter-spacing: -0.1px;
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
          gap: var(--space-5);
          padding-top: var(--space-4);
          border-top: 1px solid var(--color-border);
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
        .wizard-step-label {
          font-size: 14px;
          font-weight: 500;
          color: #1D163D;
          line-height: 150%;
          letter-spacing: -0.14px;
        }
        .review-content {
          flex: 1;
          padding: var(--space-4);
          display: flex;
          flex-direction: column;
          gap: var(--space-6);
          max-width: 800px;
        }
        .review-header {
          display: flex;
          flex-direction: column;
          gap: var(--space-2);
        }
        .review-title {
          font-size: 18px;
          font-weight: 500;
          color: #1D163D;
          line-height: 100%;
        }
        .review-subtitle {
          font-size: 14px;
          font-weight: 400;
          color: #74777A;
          line-height: 100%;
        }
        .summary-cards {
          display: flex;
          flex-direction: column;
          gap: var(--space-4);
        }
        .summary-card {
          background: #FFFFFF;
          border-radius: 8px;
          padding: var(--space-3) var(--space-4);
          display: flex;
          flex-direction: column;
          gap: var(--space-3);
        }
        .summary-card-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding-bottom: var(--space-3);
          border-bottom: 1px solid var(--color-border);
        }
        .summary-card-title {
          font-size: 16px;
          font-weight: 500;
          color: #1F2937;
          line-height: 24px;
          letter-spacing: -0.31px;
        }
        .summary-card-edit {
          display: flex;
          align-items: center;
          gap: var(--space-1);
          background: none;
          border: none;
          cursor: pointer;
          padding: 0;
        }
        .summary-card-edit-text {
          font-size: 14px;
          font-weight: 500;
          color: #1D163D;
          line-height: 20px;
          letter-spacing: -0.15px;
        }
        .summary-card-body {
          display: flex;
          align-items: flex-start;
          gap: var(--space-4);
        }
        .summary-card-icon {
          width: 40px;
          height: 40px;
          border-radius: 8px;
          border: 1px solid var(--color-border);
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          overflow: hidden;
        }
        .summary-card-icon img {
          width: 24px;
          height: 24px;
          border-radius: 28px;
        }
        .summary-card-info {
          display: flex;
          flex-direction: column;
          gap: 0;
        }
        .summary-card-name {
          font-size: 14px;
          font-weight: 500;
          color: #1D163D;
          line-height: 24px;
          letter-spacing: -0.31px;
        }
        .summary-card-desc {
          font-size: 14px;
          font-weight: 400;
          color: #74777A;
          line-height: 20px;
          letter-spacing: -0.15px;
        }
        .summary-card-content {
          display: flex;
          flex-direction: column;
          gap: var(--space-1);
        }
        .summary-card-label {
          font-size: 14px;
          font-weight: 500;
          color: #1D163D;
          line-height: 24px;
          letter-spacing: -0.31px;
        }
        .summary-card-value {
          font-size: 14px;
          font-weight: 400;
          color: #74777A;
          line-height: 23px;
          letter-spacing: -0.28px;
        }
        .model-row {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
        }
        .model-info {
          display: flex;
          flex-direction: column;
          gap: 0;
        }
        .model-name {
          font-size: 14px;
          font-weight: 400;
          color: #1D163D;
          line-height: 100%;
          letter-spacing: -0.14px;
        }
        .model-desc {
          font-size: 14px;
          font-weight: 400;
          color: #74777A;
          line-height: 100%;
          letter-spacing: -0.14px;
          margin-top: var(--space-1);
        }
        .recommended-badge {
          display: flex;
          align-items: center;
          gap: var(--space-2);
          padding: 3px var(--space-2);
          background: #FFFFFF;
          border: 1px solid #C3DDED;
          border-radius: 3px;
        }
        .recommended-dot {
          width: 5px;
          height: 5px;
          border-radius: 50%;
          background: #46AFB8;
        }
        .recommended-text {
          font-size: 10px;
          font-weight: 400;
          color: #1D163D;
          line-height: 150%;
          letter-spacing: -0.1px;
        }
        .wizard-footer {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: var(--space-4);
          background: #FFFEFE;
          border-radius: 8px;
          box-shadow: 0px -2px 17px 0px rgba(55, 99, 103, 0.08);
          margin-top: auto;
          position: sticky;
          bottom: 0;
        }
        .wizard-btn-prev {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: var(--space-3);
          padding: var(--space-3) var(--space-4);
          background: #FFFFFF;
          border: 1px solid var(--color-border);
          border-radius: 8px;
          font-size: 14px;
          font-weight: 500;
          color: #1D163D;
          cursor: pointer;
          transition: background 0.15s;
        }
        .wizard-btn-prev:hover {
          background: rgba(0, 0, 0, 0.03);
        }
        .wizard-btn-publish {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: var(--space-3);
          padding: var(--space-3) var(--space-4);
          background: #46AFB8;
          border: none;
          border-radius: 8px;
          font-size: 14px;
          font-weight: 500;
          color: #FFFFFF;
          cursor: pointer;
          transition: background 0.15s;
          min-width: 134px;
        }
        .wizard-btn-publish:hover:not(:disabled) {
          background: #3a9da5;
        }
        .wizard-btn-publish:disabled {
          opacity: 0.7;
          cursor: not-allowed;
        }
        .error-banner {
          background: #FEE2E2;
          border: 1px solid #F87171;
          border-radius: 8px;
          padding: var(--space-3) var(--space-4);
          color: #B91C1C;
          font-size: 14px;
        }
        .chat-panel {
          width: 376px;
          min-width: 376px;
          background: #FFFFFF;
          border-left: 1px solid var(--color-border);
          display: flex;
          flex-direction: column;
        }
        .chat-panel-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: var(--space-4);
          border-bottom: 1px solid var(--color-border);
        }
        .chat-panel-title {
          font-size: 12px;
          font-weight: 400;
          color: #1D163D;
          line-height: 20px;
          letter-spacing: -0.12px;
        }
        .chat-panel-icons {
          display: flex;
          align-items: center;
          gap: var(--space-3);
        }
        .chat-panel-body {
          flex: 1;
          padding: var(--space-4);
          overflow-y: auto;
        }
        .chat-panel-message {
          font-size: 14px;
          font-weight: 400;
          color: #1D163D;
          line-height: 150%;
          letter-spacing: -0.15px;
        }
        .chat-panel-message strong {
          font-weight: 600;
        }
        .chat-panel-input-wrapper {
          padding: var(--space-3);
          border: 1px solid var(--color-border);
          border-radius: 8px;
          margin: var(--space-3);
          display: flex;
          flex-direction: column;
          gap: var(--space-4);
        }
        .chat-panel-input {
          border: none;
          outline: none;
          font-size: 14px;
          font-weight: 400;
          color: #1D163D;
          line-height: 20px;
          letter-spacing: -0.35px;
        }
        .chat-panel-input::placeholder {
          color: #74777A;
        }
        .chat-panel-input-actions {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .chat-panel-dropdowns {
          display: flex;
          gap: var(--space-2);
        }
        .chat-panel-dropdown {
          display: flex;
          align-items: center;
          gap: var(--space-1);
          padding: var(--space-1) var(--space-3);
          background: #F5F8F8;
          border-radius: 8px;
          cursor: pointer;
        }
        .chat-panel-dropdown span {
          font-size: 14px;
          font-weight: 400;
          color: #74777A;
          line-height: 21px;
          letter-spacing: -0.28px;
        }
        .chat-panel-action-btns {
          display: flex;
          gap: var(--space-2);
        }
        .chat-panel-action-btn {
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
        .chat-feedback {
          display: flex;
          align-items: center;
          gap: var(--space-4);
          padding: var(--space-3) 0;
        }
        .chat-feedback-item {
          display: flex;
          align-items: center;
          gap: var(--space-1);
        }
        .chat-feedback-item span {
          font-size: 11px;
          font-weight: 400;
          color: #74777A;
          line-height: 150%;
          letter-spacing: -0.12px;
        }
        .publish-success {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
          padding: var(--space-16);
          gap: var(--space-4);
        }
        .publish-success-icon {
          width: 96px;
          height: 96px;
          border-radius: 50%;
          background: linear-gradient(153deg, #46AFB8 0%, #D9A439 100%);
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .publish-success-title {
          font-size: 24px;
          font-weight: 500;
          color: #1D163D;
        }
        .publish-success-text {
          font-size: 16px;
          color: #74777A;
          max-width: 400px;
        }
        .publish-success-btn {
          margin-top: var(--space-4);
          padding: var(--space-3) var(--space-6);
          background: #46AFB8;
          border: none;
          border-radius: 8px;
          color: #FFFFFF;
          font-size: 14px;
          font-weight: 500;
          cursor: pointer;
        }
      `}),a.jsxs("div",{className:"wizard-layout",children:[a.jsxs("aside",{className:"wizard-sidebar",children:[a.jsxs("div",{className:"wizard-sidebar-header",children:[a.jsx("h2",{className:"wizard-title",children:"Create Agent"}),a.jsxs("span",{className:"wizard-progress-text",children:[y,"% completed"]})]}),a.jsx("div",{className:"wizard-progress-bar",children:a.jsx("div",{className:"wizard-progress-fill",style:{width:`${y}%`}})}),a.jsx("nav",{className:"wizard-steps",children:Ni.map((W,Ne)=>{const I=v[Ne];return a.jsxs("div",{className:`wizard-step${I?" completed":""}`,children:[a.jsx("div",{className:`wizard-step-indicator${I?" completed":""}`,children:I&&a.jsx("img",{src:`${N}/icons/check.svg`,alt:"check",style:{width:7,height:5}})}),a.jsx("span",{className:"wizard-step-label",children:W.label})]},W.key)})})]}),a.jsxs("main",{className:"review-content",children:[a.jsxs("div",{className:"review-header",children:[a.jsx("h1",{className:"review-title",children:"Review & Publish"}),a.jsx("p",{className:"review-subtitle",children:"Everything looks good? Hit publish to deploy your agent to the workspace."})]}),l&&a.jsx("div",{className:"error-banner",children:l}),a.jsxs("div",{className:"summary-cards",children:[a.jsxs("div",{className:"summary-card",children:[a.jsxs("div",{className:"summary-card-header",children:[a.jsx("span",{className:"summary-card-title",children:"Identity"}),a.jsxs("button",{className:"summary-card-edit",onClick:()=>c("/agents/create"),children:[a.jsx("img",{src:`${N}/icons/button-30.svg`,alt:"edit",style:{width:14,height:14}}),a.jsx("span",{className:"summary-card-edit-text",children:"Edit"})]})]}),a.jsxs("div",{className:"summary-card-body",children:[a.jsx("div",{className:"summary-card-icon",children:(b=t.identity)!=null&&b.icon?a.jsx("img",{src:t.identity.icon,alt:"agent"}):a.jsx("div",{style:{width:24,height:24,background:"#DFE7E8",borderRadius:28}})}),a.jsxs("div",{className:"summary-card-info",children:[a.jsx("span",{className:"summary-card-name",children:((m=t.identity)==null?void 0:m.name)||"Research Assistant"}),a.jsx("span",{className:"summary-card-desc",children:(S=t.identity)!=null&&S.description?t.identity.description.length>70?t.identity.description.slice(0,70)+"...":t.identity.description:"A Research Assistant agent that gathers, analyzes, and synthesizes information ..."})]})]})]}),a.jsxs("div",{className:"summary-card",children:[a.jsxs("div",{className:"summary-card-header",children:[a.jsx("span",{className:"summary-card-title",children:"Instructions"}),a.jsxs("button",{className:"summary-card-edit",onClick:()=>c("/agents/create/instructions"),children:[a.jsx("img",{src:`${N}/icons/button-30.svg`,alt:"edit",style:{width:14,height:14}}),a.jsx("span",{className:"summary-card-edit-text",children:"Edit"})]})]}),a.jsxs("div",{className:"summary-card-content",children:[a.jsx("span",{className:"summary-card-label",children:((h=t.instructions)==null?void 0:h.template)||"Custom Template"}),a.jsx("span",{className:"summary-card-value",children:(d=t.instructions)!=null&&d.content?t.instructions.content.length>100?t.instructions.content.slice(0,100)+"...":t.instructions.content:"Act as a reliable research partner that gathers, analyzes, and synthesizes information to deliver clear, ..."})]})]}),a.jsxs("div",{className:"summary-card",children:[a.jsxs("div",{className:"summary-card-header",children:[a.jsx("span",{className:"summary-card-title",children:"Intelligence Model"}),a.jsxs("button",{className:"summary-card-edit",onClick:()=>c("/agents/create/intelligence"),children:[a.jsx("img",{src:`${N}/icons/button-30.svg`,alt:"edit",style:{width:14,height:14}}),a.jsx("span",{className:"summary-card-edit-text",children:"Edit"})]})]}),a.jsxs("div",{className:"model-row",children:[a.jsxs("div",{className:"model-info",children:[a.jsx("span",{className:"model-name",children:((p=t.intelligence)==null?void 0:p.model)||"GPT-5.4"}),a.jsx("span",{className:"model-desc",children:"Most capable model for complex reasoning"})]}),(((w=t.intelligence)==null?void 0:w.model)==="GPT-5.4"||!((k=t.intelligence)!=null&&k.model))&&a.jsxs("div",{className:"recommended-badge",children:[a.jsx("div",{className:"recommended-dot"}),a.jsx("span",{className:"recommended-text",children:"Recommended"})]})]})]})]}),a.jsxs("div",{className:"wizard-footer",children:[a.jsx("button",{className:"wizard-btn-prev",onClick:()=>e("/agents/create/preview"),children:"Previous"}),a.jsx("button",{className:"wizard-btn-publish",onClick:u,disabled:r,children:r?"Publishing...":"Publish Agent"})]})]}),a.jsxs("aside",{className:"chat-panel",children:[a.jsxs("div",{className:"chat-panel-header",children:[a.jsx("span",{className:"chat-panel-title",children:"Chat"}),a.jsxs("div",{className:"chat-panel-icons",children:[a.jsx("img",{src:`${N}/icons/clock-fast-forward.svg`,alt:"history",style:{width:18,height:18}}),a.jsx("img",{src:`${N}/icons/agent-creation-90.svg`,alt:"expand",style:{width:11,height:11}})]})]}),a.jsxs("div",{className:"chat-panel-body",children:[a.jsxs("p",{className:"chat-panel-message",children:["Your agent has been successfully created and is ready to use.",a.jsx("br",{}),a.jsx("br",{}),a.jsx("strong",{children:"Identity:"})," ",((z=t.identity)==null?void 0:z.name)||"Research Assistant",a.jsx("br",{}),a.jsx("br",{}),a.jsx("strong",{children:"Description:"})," ",((F=t.identity)==null?void 0:F.description)||"A Research Assistant agent that gathers, analyzes, and synthesizes information to deliver clear, accurate, and actionable insights",a.jsx("br",{}),a.jsx("br",{}),a.jsx("strong",{children:"Instructions:"})," ",((P=t.instructions)==null?void 0:P.template)||"Custom Template",a.jsx("br",{}),((C=t.instructions)==null?void 0:C.content)||"Act as a reliable research partner that gathers, analyzes, and synthesizes information to deliver clear, accurate, and actionable insights",a.jsx("br",{}),a.jsx("br",{}),a.jsx("strong",{children:"Intelligence Model:"})," ",((T=t.intelligence)==null?void 0:T.model)||"GPT-5.4"," (Recommended) – Most capable model for complex reasoning",a.jsx("br",{}),a.jsx("br",{}),a.jsx("strong",{children:"Knowledge & Connectors:"})," ",(Y=(A=t.knowledge)==null?void 0:A.files)!=null&&Y.length?`${t.knowledge.files.length} files`:"Google Drive"]}),a.jsxs("div",{className:"chat-feedback",children:[a.jsxs("div",{className:"chat-feedback-item",children:[a.jsx("img",{src:`${N}/icons/clock.svg`,alt:"time",style:{width:16,height:16}}),a.jsx("span",{children:"2s"})]}),a.jsx("img",{src:`${N}/icons/copy-06.svg`,alt:"copy",style:{width:16,height:16,cursor:"pointer"}}),a.jsx("img",{src:`${N}/icons/thumbs-up.svg`,alt:"thumbs up",style:{width:16,height:16,cursor:"pointer"}}),a.jsx("img",{src:`${N}/icons/thumbs-down.svg`,alt:"thumbs down",style:{width:16,height:16,cursor:"pointer"}}),a.jsx("img",{src:`${N}/icons/container-6.svg`,alt:"more",style:{width:16,height:16,cursor:"pointer"}})]})]}),a.jsxs("div",{className:"chat-panel-input-wrapper",children:[a.jsx("input",{type:"text",placeholder:"Type here",className:"chat-panel-input"}),a.jsxs("div",{className:"chat-panel-input-actions",children:[a.jsxs("div",{className:"chat-panel-dropdowns",children:[a.jsxs("div",{className:"chat-panel-dropdown",children:[a.jsx("span",{children:"Agent"}),a.jsx("img",{src:`${N}/icons/chevron-down.svg`,alt:"chevron",style:{width:18,height:18}})]}),a.jsxs("div",{className:"chat-panel-dropdown",children:[a.jsx("span",{children:"Auto"}),a.jsx("img",{src:`${N}/icons/chevron-down.svg`,alt:"chevron",style:{width:18,height:18}})]})]}),a.jsxs("div",{className:"chat-panel-action-btns",children:[a.jsx("button",{className:"chat-panel-action-btn",children:a.jsx("img",{src:`${N}/icons/plus.svg`,alt:"plus",style:{width:18,height:18}})}),a.jsx("button",{className:"chat-panel-action-btn",children:a.jsx("img",{src:`${N}/icons/microphone-01.svg`,alt:"mic",style:{width:18,height:18}})}),a.jsx("button",{className:"chat-panel-action-btn",children:a.jsx("img",{src:`${N}/icons/arrow-3-8.svg`,alt:"send",style:{width:12,height:12}})})]})]})]})]})]})]})}const Km=N||"/";function Ym(){return a.jsx(bm,{children:a.jsx($h,{})})}function Gm(){return a.jsx(Vh,{basename:Km,children:a.jsxs(Lh,{children:[a.jsx(se,{path:"/",element:a.jsx(km,{})}),a.jsx(se,{path:"/worklist",element:a.jsx(zm,{})}),a.jsx(se,{path:"/marketplace",element:a.jsx(_m,{})}),a.jsx(se,{path:"/projects",element:a.jsx(Tm,{})}),a.jsx(se,{path:"/favorites",element:a.jsx(Rm,{})}),a.jsx(se,{path:"/archives",element:a.jsx(Im,{})}),a.jsx(se,{path:"/chat/new",element:a.jsx(Dm,{})}),a.jsx(se,{path:"/notifications",element:a.jsx(Om,{})}),a.jsx(se,{path:"/chat/:id",element:a.jsx(Bm,{})}),a.jsxs(se,{element:a.jsx(Ym,{}),children:[a.jsx(se,{path:"/agents/create",element:a.jsx(Lm,{})}),a.jsx(se,{path:"/agents/create/instructions",element:a.jsx(Mm,{})}),a.jsx(se,{path:"/agents/create/intelligence",element:a.jsx(Um,{})}),a.jsx(se,{path:"/agents/create/knowledge",element:a.jsx(Vm,{})}),a.jsx(se,{path:"/agents/create/preview",element:a.jsx(Hm,{})}),a.jsx(se,{path:"/agents/create/publish",element:a.jsx(Qm,{})})]}),a.jsx(se,{path:"*",element:a.jsx(Rh,{to:"/",replace:!0})})]})})}Si.createRoot(document.getElementById("root")).render(a.jsx(yr.StrictMode,{children:a.jsx(Gm,{})}));
