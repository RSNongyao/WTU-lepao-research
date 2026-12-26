define("pages_run/runing.js",function(require,module,exports,window,document,frames,self,location,navigator,localStorage,history,Caches,screen,alert,confirm,prompt,XMLHttpRequest,WebSocket,Reporter,webkit,WeixinJSCore){
require("./common/vendor.js"),(global.webpackJsonp=global.webpackJsonp||[]).push([["pages_run/runing"],{
1233:function(t,e,n){
}
,2109:function(t,e,n){
"use strict";
(function(t,i){
Object.defineProperty(e,"__esModule",{
value:!0}
),e.default=void 0;
var a=n("26cb"),o=n("ed08"),r=n("09cb"),s=h(n("5a0c")),c=h(n("b047")),u=n("22ce"),l=n("365c"),f=h(n("371c")),d=n("e510"),p=n("d4e0");
function h(t){
return t&&t.__esModule?t:{
default:t}
}
function m(t){
return m="function"==typeof Symbol&&"symbol"==typeof Symbol.iterator?function(t){
return typeof t}
:function(t){
return t&&"function"==typeof Symbol&&t.constructor===Symbol&&t!==Symbol.prototype?"symbol":typeof t}
,m(t)}
function g(t,e){
return function(t){
if(Array.isArray(t))return t}
(t)||function(t,e){
var n=null==t?null:"undefined"!=typeof Symbol&&t[Symbol.iterator]||t["@@iterator"];
if(null!=n){
var i,a,o,r,s=[],c=!0,u=!1;
try{
if(o=(n=n.call(t)).next,0===e){
if(Object(n)!==n)return;
c=!1}
else for(;
!(c=(i=o.call(n)).done)&&(s.push(i.value),s.length!==e);
c=!0);
}
catch(t){
u=!0,a=t}
finally{
try{
if(!c&&null!=n.return&&(r=n.return(),Object(r)!==r))return}
finally{
if(u)throw a}
}
return s}
}
(t,e)||b(t,e)||function(){
throw new TypeError("Invalid attempt to destructure non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.")}
()}
function y(){
/*! regenerator-runtime -- Copyright (c) 2014-present, Facebook, Inc. -- license (MIT): https://github.com/babel/babel/blob/main/packages/babel-helpers/LICENSE */var t,e,n="function"==typeof Symbol?Symbol:{},i=n.iterator||"@@iterator",a=n.toStringTag||"@@toStringTag";function o(n,i,a,o){var c=i&&i.prototype instanceof s?i:s,u=Object.create(c.prototype);return v(u,"_invoke",function(n,i,a){var o,s,c,u=0,l=a||[],f=!1,d={p:0,n:0,v:t,a:p,f:p.bind(t,4),d:function(e,n){return o=e,s=0,c=t,d.n=n,r}};function p(n,i){for(s=n,c=i,e=0;!f&&u&&!a&&e<l.length;e++){var a,o=l[e],p=d.p,h=o[2];n>3?(a=h===i)&&(c=o[(s=o[4])?5:(s=3,3)],o[4]=o[5]=t):o[0]<=p&&((a=n<2&&p<o[1])?(s=0,d.v=i,d.n=o[1]):p<h&&(a=n<3||o[0]>i||i>h)&&(o[4]=n,o[5]=i,d.n=h,s=0))}if(a||n>1)return r;throw f=!0,i}return function(a,l,h){if(u>1)throw TypeError("Generator is already running");for(f&&1===l&&p(l,h),s=l,c=h;(e=s<2?t:c)||!f;){o||(s?s<3?(s>1&&(d.n=-1),p(s,c)):d.n=c:d.v=c);try{if(u=2,o){if(s||(a="next"),e=o[a]){if(!(e=e.call(o,c)))throw TypeError("iterator result is not an object");if(!e.done)return e;c=e.value,s<2&&(s=0)}else 1===s&&(e=o.return)&&e.call(o),s<2&&(c=TypeError("The iterator does not provide a '"+a+"' method"),s=1);o=t}else if((e=(f=d.n<0)?c:n.call(i,d))!==r)break}catch(e){o=t,s=1,c=e}finally{u=1}}return{value:e,done:f}}}(n,a,o),!0),u}var r={};function s(){}function c(){}function u(){}e=Object.getPrototypeOf;var l=[][i]?e(e([][i]())):(v(e={},i,(function(){return this})),e),f=u.prototype=s.prototype=Object.create(l);function d(t){return Object.setPrototypeOf?Object.setPrototypeOf(t,u):(t.__proto__=u,v(t,a,"GeneratorFunction")),t.prototype=Object.create(f),t}return c.prototype=u,v(f,"constructor",u),v(u,"constructor",c),c.displayName="GeneratorFunction",v(u,a,"GeneratorFunction"),v(f),v(f,a,"Generator"),v(f,i,(function(){return this})),v(f,"toString",(function(){return"[object Generator]"})),(y=function(){return{w:o,m:d}})()}function v(t,e,n,i){var a=Object.defineProperty;try{a({},"",{})}catch(t){a=0}v=function(t,e,n,i){function o(e,n){v(t,e,(function(t){return this._invoke(e,n,t)}))}e?a?a(t,e,{value:n,enumerable:!i,configurable:!i,writable:!i}):t[e]=n:(o("next",0),o("throw",1),o("return",2))},v(t,e,n,i)}function k(t,e,n,i,a,o,r){try{var s=t[o](r),c=s.value}catch(t){return void n(t)}s.done?e(c):Promise.resolve(c).then(i,a)}function w(t){return function(){var e=this,n=arguments;return new Promise((function(i,a){var o=t.apply(e,n);function r(t){k(o,i,a,r,s,"next",t)}function s(t){k(o,i,a,r,s,"throw",t)}r(void 0)}))}}function S(t){return function(t){if(Array.isArray(t))return _(t)}(t)||function(t){if("undefined"!=typeof Symbol&&null!=t[Symbol.iterator]||null!=t["@@iterator"])return Array.from(t)}(t)||b(t)||function(){throw new TypeError("Invalid attempt to spread non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.")}()}function b(t,e){if(t){if("string"==typeof t)return _(t,e);var n={}.toString.call(t).slice(8,-1);return"Object"===n&&t.constructor&&(n=t.constructor.name),"Map"===n||"Set"===n?Array.from(t):"Arguments"===n||/^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(n)?_(t,e):void 0}
}
function _(t,e){
(null==e||e>t.length)&&(e=t.length);
for(var n=0,i=Array(e);
n<e;
n++)i[n]=t[n];
return i}
function T(t,e){
var n=Object.keys(t);
if(Object.getOwnPropertySymbols){
var i=Object.getOwnPropertySymbols(t);
e&&(i=i.filter((function(e){
return Object.getOwnPropertyDescriptor(t,e).enumerable}
))),n.push.apply(n,i)}
return n}
function C(t){
for(var e=1;
e<arguments.length;
e++){
var n=null!=arguments[e]?arguments[e]:{
}
;
e%2?T(Object(n),!0).forEach((function(e){
I(t,e,n[e])}
)):Object.getOwnPropertyDescriptors?Object.defineProperties(t,Object.getOwnPropertyDescriptors(n)):T(Object(n)).forEach((function(e){
Object.defineProperty(t,e,Object.getOwnPropertyDescriptor(n,e))}
))}
return t}
function I(t,e,n){
return(e=function(t){
var e=function(t,e){
if("object"!=m(t)||!t)return t;
var n=t[Symbol.toPrimitive];
if(void 0!==n){
var i=n.call(t,"string");
if("object"!=m(i))return i;
throw new TypeError("@@toPrimitive must return a primitive value.")}
return String(t)}
(t);
return"symbol"==m(e)?e:e+""}
(e))in t?Object.defineProperty(t,e,{
value:n,enumerable:!0,configurable:!0,writable:!0}
):t[e]=n,t}
var O,x,P=null,R=!1,D=null,A=0,N=null,M=null,L=null,H=null,G=null,E=null,F=t.getStorageSync("platform"),j=null,U=null,$=null;
e.default={
name:"Runing",components:{
RunTipsModal:function(){
n.e("components/RunTipsModal/index").then(function(){
return resolve(n("d773"))}
.bind(null,n)).catch(n.oe)}
}
,data:function(){
return{
confirmStyle:{
marginRight:"40rpx"}
,cancelStyle:{
marginLeft:"40rpx",transform:"rotateZ(360deg)"}
,scrollIntoView:"",wxInfo:[],missFlag:!1,scrollTop:0,logNum:0,checkGpsNum:0,checkGps:!1,isMoreArrow:!0,isViewError:!1,onlyOneAuto:!1,pageShow:!0,hideback:!1,isShow:!0,miss_num:null,miss_site_num:null,intervalTime:!1,isCheckGround:!1,scale:16,showPassSetting:!1,usedRefreshcount:0,setting:{
showLocation:!0}
,mapCtx:null,limitMax:3,showMask:!1,animation:{
}
,countDownTimer:null,showTips:!0,clockTipsMap:{
1:{
tag:"自由打卡",tips:"本跑区为自由打卡模式，可自行安排顺序经过所有打卡点"}
,2:{
tag:"定向打卡",tips:"当前打卡点打卡后再分配下一个，经过时系统自动打卡"}
}
,touching:!1,touchLimit:0,showAniCount:0,btnMap:{
0:[{
key:"SETTING",label:"开启位置",type:"primary"}
],1:[{
key:"START",label:"开始乐跑",type:"primary"}
],2:[{
key:"PAUSE",label:"长按暂停",type:"dark"}
],3:[{
key:"STOP",label:"结束跑步",type:"dark"}
,{
key:"RESTART",label:"继续跑步",type:"primary"}
]}
,showRunTipsModal:!1,realRefreshCount:null,compareDis:0,minute3:0,restartLimit:!1,deviceOff:[],offlinePoints:[],runOff:null,endNumDown:!0,showOffDeviceTip:!1,isHBDZKJ:!1,logUploadDw:!1}
}
,watch:{
distance:function(t,e){
this.capture_type1&&t-this.compareDis>=1&&(this.compareDis=t,this.handleClickIcon("ZHUAPAI"))}
,realClocks:function(t,e){
t.length-e.length>=1&&t.length>3&&this.scrollToBottom(!0)}
}
,computed:C(C(C({
}
,(0,a.mapGetters)("map",["isRunningAreaValid","inZonePointsLength","calcFullPoints","logLogic","isLimitRangePassRate","isLimitRangePassNum","pointList","show_point_num","settings","isLimitRange","clocksNum","capture_type","capture_config","now","latitude","longitude","point","areaCode","points","time","distance","logMode","clocks","markers","btnState","isStart","isRuning","isPause","polyline","polygons","runZoneLatlngs","avgPace","minDistance","type","isFreeType","isDX","isOffLine","refreshClockCount","logMaxDistance","passRules","pointNum","beforePass","startTime","config","allClocks","is_capture_zone","step_info","gyr","is_limit_range","run_zone_latlng_invalid"])),(0,a.mapGetters)("user",["uid","isTeacher","studentNum"])),{
}
,{
openSort:function(){
return-1!=this.pointList.findIndex((function(t){
return 0!=t.index}
))}
,deviceOffTxt:function(){
return this.deviceOff.map((function(t){
return"".concat(t.address||t.name)}
)).join(",")}
,point_ids:function(){
return S(new Set([].concat(S(this.clocks),S(this.allClocks)).map((function(t){
return t.id}
)))).join(",")}
,capture_type1:function(){
return 1==this.is_capture_zone&&1==this.capture_type}
,capture_type2:function(){
return 1==this.is_capture_zone&&2==this.capture_type}
,capture_type3:function(){
return 1==this.is_capture_zone&&this.show_point_num>0}
,realClocksIds:function(){
return this.realClocks.map((function(t){
return t.id}
)).join(",")}
,autoUpdateDis:function(){
return this.capture_type2||this.isOffLine?50:this.logMaxDistance}
,modal:function(){
var t=this,e=[{
content:!this.beforePass&&"本次跑步距离过短，此次记录将不会保存"}
].concat(S(this.passRules.map((function(e){
return C(C({
}
,e),{
}
,{
content:!t.isFreeType&&e.content}
)}
))));
return(this.runOff||this.deviceOff.length>0)&&(e=e.filter((function(t){
return"min_log_num"!=t.key}
))),e.some((function(t){
return t.content}
))?{
key:0,title:"跑步提示",content:e.find((function(t){
return t.content}
)).content,btns:[{
key:"STOP",type:"default",value:"结束跑步"}
,{
key:"RESTART",type:"primary",value:"继续跑步"}
]}
:2==this.logLogic||3==this.logLogic?this.isRunningAreaValid?null:{
key:0,title:"跑步提示",content:"本次跑步未满足跑区范围内要求，可能不会关联成绩，确定结束吗?",btns:[{
key:"STOP",type:"default",value:"结束跑步"}
,{
key:"RESTART",type:"primary",value:"继续跑步"}
]}
:this.capture_type1&&!this.runOff&&0==this.deviceOff.length?this.miss_num&&this.miss_num>0?{
key:0,title:"跑步提示",content:"还需抓拍".concat(this.miss_num,"次，现在结束成绩无效，确定要结束吗？"),btns:[{
key:"STOP",type:"default",value:"结束跑步"}
,{
key:"RESTART",type:"primary",value:"继续跑步"}
]}
:this.miss_site_num&&this.miss_site_num>0?{
key:0,title:"跑步提示",content:"还需抓拍".concat(this.miss_site_num,"个点，现在结束成绩无效，确定要结束吗？"),btns:[{
key:"STOP",type:"default",value:"结束跑步"}
,{
key:"RESTART",type:"primary",value:"继续跑步"}
]}
:null:null}
,navs:function(){
var t=this,e=[{
group:"left",key:"XIANXITONGBU",icon:"/static/images/icon-run-tongbu.png",label:"线下同步",code:["1","2"],hide:this.isFreeType||!this.isOffLine||!this.pointNum}
,{
group:"left",key:"TONGBU",icon:"/static/images/icon-run-tongbu.png",label:"记录上传",code:["1"],hide:!0}
,{
group:"left",key:"wgdk",icon:"/static/images/icon-run-tongbu.png",label:"无感打卡同步",code:["1"],hide:!this.capture_type2||this.capture_type2&&!this.isStart}
,{
group:"left",key:"PAIZHAO",icon:"/static/images/icon-run-paizhao.png",label:"拍照",code:["1"],hide:1e3*this.distance<500||this.isTeacher}
,{
group:"right",key:"ZHUAPAI",icon:"/static/images/zp.png",label:"抓拍同步",code:["1"],hide:!this.isStart||1!=this.is_capture_zone||1!=this.capture_type}
,{
group:"right",key:"HEGEBIAOZHUN",icon:"/static/images/icon-run-hegebiaozhun.png",label:"合格标准",code:["1"],hide:this.passRules.length<=0}
,{
group:"right",key:"SHEZHI",icon:"/static/images/icon-run-shezhi.png",label:"设置",code:["1","2"]}
,{
group:"right",key:"DINGWEI",icon:"/static/images/icon-run-dingwei.png",label:"定位",code:["1","2"]}
].filter((function(t){
return!(null!=t&&t.hide)}
));
return{
left:e.filter((function(e){
return"left"==e.group&&e.code.includes("".concat(t.type))}
)),right:e.filter((function(e){
return"right"==e.group&&e.code.includes("".concat(t.type))}
))}
}
,btns:function(){
return this.btnMap[this.btnState]}
,showIconBtns:function(){
return"1"==this.btnState}
,clockTips:function(){
return this.isOffLine&&0!=this.pointNum?{
tag:"线下打卡",tips:"请前往线下设备打卡，打卡后可点击左侧同步按钮查看打卡状态"}
:null!==(t=null===(e=this.clockTipsMap)||void 0===e?void 0:e[this.logMode])&&void 0!==t?t:null;
var t,e}
,showState:function(){
return{
avgPace:this.avgPace?this.avgPace:"00′00″",time:this.time?(0,r.formatTime)(this.time):"00:00:00",distance:this.distance?(0,r.formatDistance)(this.distance):"00.00"}
}
,showStates:function(){
var t=this;
return[{
key:"avgPace",label:"平均配速",value:""}
,{
key:"time",label:"用时",value:""}
,{
key:"distance",label:"公里数",value:""}
].map((function(e){
return C(C({
}
,e),{
}
,{
value:t.showState[e.key]}
)}
))}
,realMarkers:function(){
var t=this,e=[];
return this.isDX?(this.showClocks.forEach((function(n,i){
n.dis&&1e3*t.distance>=n.dis&&e.push(t.markers[i])}
)),e):this.markers}
,realClocks:function(){
var t=this,e=[];
if(this.isDX){
"0.0"!=this.distance&&this.showClocks.forEach((function(n,i){
n.dis&&1e3*t.distance>=n.dis&&(n.dktime||(t.wxInfo.push("".concat(n.title," 定向  ").concat((0,s.default)(Date.now()).format("HH:mm:ss"))),t.setClocksState({
i:i,dktime:Date.now()}
)),e.push(n))}
));
var n=e.length;
n<this.clocksNum&&this.showClocks.length&&e.push({
title:this.showClocks[n].dis?"待分配（再跑"+(this.showClocks[n].dis-1e3*Number(this.distance))+"米后分配打卡点）":"待分配",to:!0,passTxt:"",icon:"/static/icon-location.png"}
)}
else e=this.showClocks;
return e}
,showClocks:{
get:function(){
var t=this,e=this.clocks.map((function(e){
return C(C({
}
,e),{
}
,{
title:t.point.latitude&&t.point.longitude?"".concat(e.title,"（距你").concat((0,r.formatDis)(e.disFrom),"）"):e.title,icon:"",passTxt:e.pass?"已打卡":"未打卡"}
)}
)).map((function(e){
return t.capture_type2?C(C({
}
,e),{
}
,{
icon:e.pass?"/static/wg2.png":"/static/wg1.png"}
):C(C({
}
,e),{
}
,{
icon:e.pass?"/static/icon-location-pass.png":"/static/icon-location.png"}
)}
));
return e.length?this.isDX&&e.length<this.clocksNum&&(e=[].concat(S(e),[{
title:"待分配",to:!0,icon:"/static/icon-location-to.png",passTxt:""}
])):e=[],e}
}
}
),onLoad:function(){
var e=this;
return w(y().m((function n(){
var i,a,o;
return y().w((function(n){
for(;
;
)switch(n.n){
case 0:if((i=t.getStorageSync("wxInfo"))&&(e.wxInfo=JSON.parse(i)),O=[],x=0,a=setTimeout(w(y().m((function t(){
var n;
return y().w((function(t){
for(;
;
)switch(t.n){
case 0:if(clearTimeout(a),!e.isStart){
t.n=3;
break}
if(1!=e.is_capture_zone){
t.n=1;
break}
e.handleClickIcon("ZHUAPAI",!1),t.n=3;
break;
case 1:return t.n=2,e.$api(u.getTimestampV278,{
game_id:e.areaCode,point_ids:e.point_ids}
);
case 2:n=t.v,e.updateDeviceOff(n.offlinePoints);
case 3:return t.a(2)}
}
),t)}
))),0),e.isStart){
n.n=1;
break}
e.showPassModal(),n.n=2;
break;
case 1:n.n=2;
break;
case 2:e.mapCtx=t.createMapContext("mymap"),e.getrefreshCount(),e.checkStatus(),o=setTimeout((function(){
clearTimeout(o),e.getLocation()}
),500),e.realClocks.length>3&&e.scrollToBottom(!0);
case 3:return n.a(2)}
}
),n)}
)))()}
,onShow:function(){
var e=this;
return w(y().m((function n(){
return y().w((function(n){
for(;
;
)switch(n.n){
case 0:return e.runOff=t.getStorageSync("runOff"),t.getStorageSync("deviceOff")&&(e.deviceOff=JSON.parse(t.getStorageSync("deviceOff"))),clearInterval(D),D=setInterval((function(){
if(A++,e.isStart){
if(!e.startTime){
var n=t.getStorageSync("startTime");
R||(R=!0,f.default.info("st恢复 ".concat(e.uid," ").concat(e.distance,"-").concat(e.time," ").concat(n," ").concat(JSON.stringify(e.wxInfo)))),n&&e.setRunTimestamp({
key:"startTime",time:n}
)}
A%2==0&&N&&e.updateSetLocation(N),e.updatePointsState()}
}
),1e3),e.isRuning&&!P&&e.startTimer(!1),e.isStart||(e.setNowTime(),e.setClocks()),n.n=1,(0,d.getSetting)("scope.userLocationBackground");
case 1:n.v?e.isStart||e.setBtnState("1"):e.isStart?(e.pauseRun(),(0,d.openSettingLocation)(void 0,!1)):e.setBtnState("0"),e.updateOss();
case 2:return n.a(2)}
}
),n)}
)))()}
,onHide:function(){
this.wxInfo.length&&t.setStorageSync("wxInfo",JSON.stringify(this.wxInfo))}
,onUnload:function(){
clearInterval(D),this.stepStop();
var e=t.getStorageSync("countTime");
e&&t.setStorageSync("countTime","".concat(e.split("n")[0],"n").concat(this.realRefreshCount-this.usedRefreshcount||0))}
,methods:C(C(C({
test2:function(){
this.updateSetLocation([{
latitude:30.4803,longitude:114.422}
,{
latitude:30.4803,longitude:114.4221}
].sort((function(){
return Math.random()-.5}
))[0])}
,test:function(){
this.updateSetLocation([{
latitude:30.4801,longitude:114.4221}
,{
latitude:30.4801,longitude:114.422}
,{
latitude:30.4801,longitude:114.421}
].sort((function(){
return Math.random()-.5}
))[0])}
,updateDeviceOff:function(){
var e=arguments.length>0&&void 0!==arguments[0]?arguments[0]:[];
this.deviceOff.length||(this.deviceOff=e,t.setStorageSync("deviceOff",JSON.stringify(e)))}
}
,(0,a.mapActions)("map",["uploadFile","uploadRecord","setRecordImg","setNowTime","setClocks","setClocksState","setLocation","setBtnState","setRunTimestamp","setTime","runStampStart","setPauseStamp","setStop","setType","setMapConfig","setMap","uploadLog"])),(0,a.mapActions)("config",["updateOss"])),{
}
,{
know:function(){
this.showPassSetting=!1,this.showOffDeviceTip&&(this.showOffDeviceTip=!1,this.setRunTimestamp({
key:"startTime"}
),this.startRun())}
,scrollToBottom:function(){
var t=this,e=arguments.length>0&&void 0!==arguments[0]&&arguments[0];
this.isMoreArrow=!!e,clearTimeout(L),this.scrollIntoView="",L=setTimeout((function(){
t.scrollIntoView=e?"bottom":"top",clearTimeout(L)}
),300)}
,checkMissNum:function(){
var e=this;
return w(y().m((function n(){
var i,a,o,r,c;
return y().w((function(n){
for(;
;
)switch(n.n){
case 0:if(e.startTime){
n.n=1;
break}
return n.a(2);
case 1:if(!e.capture_type2||3!=e.areaCode&&2!=e.areaCode){
n.n=4;
break}
if(!(1e3*e.distance>=1200)){
n.n=3;
break}
if(e.missFlag){
n.n=3;
break}
return n.n=2,e.handleClickIcon("ZHUAPAI",!1);
case 2:i=n.v,e.missFlag=!0,a=i.data,(void 0===a?[]:a).length||(e.pauseRun(),t.showModal({
title:"检测到您长时间没有抓拍记录，此次跑步记录无效",showCancel:!1,success:function(){
t.removeStorageSync("miss_dis"),e.missFlag=!1,e.wxInfo.push("长时间没抓拍 ".concat((0,s.default)(Date.now()).format("HH:mm:ss"))),e.stopRun()}
}
));
case 3:n.n=10;
break;
case 4:if(0==e.miss_num||1!==e.is_capture_zone||3!=e.areaCode&&2!=e.areaCode){
n.n=10;
break}
if(o=t.getStorageSync("miss_dis"),!((r=t.getStorageSync("miss_max")||0)>=e.miss_num&&r&&o&&e.distance>=1*o)){
n.n=10;
break}
if(e.handleClickIcon("ZHUAPAI",!1),!(r-e.miss_num<1)){
n.n=9;
break}
c=o,n.n=.4===c?5:.8===c?6:1.2===c?7:8;
break;
case 5:return t.setStorageSync("miss_dis",.8),n.a(3,8);
case 6:return t.setStorageSync("miss_dis",1.2),n.a(3,8);
case 7:return e.missFlag||(e.missFlag=!0,e.pauseRun(),t.showModal({
title:"检测到您长时间没有抓拍记录，此次跑步记录无效",showCancel:!1,success:function(){
t.removeStorageSync("miss_dis"),e.missFlag=!1,e.wxInfo.push("长时间没抓拍 ".concat(r,"  ").concat(e.miss_num,"  ").concat((0,s.default)(Date.now()).format("HH:mm:ss"))),e.stopRun()}
}
)),n.a(3,8);
case 8:n.n=10;
break;
case 9:t.removeStorageSync("miss_dis");
case 10:return n.a(2)}
}
),n)}
)))()}
,updateSetLocation:function(t){
var e=this;
return w(y().m((function n(){
var i,a,o,s,c,u,l,f,d,p,h,m,g,v,k,w,S;
return y().w((function(n){
for(;
;
)switch(n.n){
case 0:if(i=(new Date).getTime(),a=e.point,o=a.latitude,s=a.longitude,c=t.latitude,u=t.longitude,o!=c||s!=u){
n.n=1;
break}
return n.a(2);
case 1:if(l=0,f=0,d=0,e.points.length&&(p=e.points[e.points.length-1],h=p[6]?p[6].split(" ")[0]:null,l=parseInt((i-h)/1e3),d=(0,r.calcDistance)(p[0],p[1],c,u),f="number"==typeof(m=d/l)?Number(m.toFixed(2)):m),g=!0,e.isLimitRange&&e.runZoneLatlngs.length&&(g=(0,r.isInsidePolygon)(u,c,e.runZoneLatlngs,e.is_limit_range?e.run_zone_latlng_invalid:[])),e.points.length&&!(f<=6&&d)){
n.n=3;
break}
return n.n=2,e.getRegion();
case 2:v=n.v,k="fix"==v||(0,r.checkOutRegion)(t,v.southwest,v.northeast),w=e.isRuning,S=null,e.isFreeType||(d>150&&(S=!0,w=!1),g||(S=!0)),d=e.restartLimit?0:d,e.restartLimit=!1,e.setLocation(C(C({
}
,t),{
}
,{
latitude:c,longitude:u,speed:f,isOut:k,desc:"".concat(i," ").concat(e.isRuning?d:"s","_").concat(l),status:w,dis:d,lose:S}
));
case 3:return n.a(2)}
}
),n)}
)))()}
,updatePointsState:function(){
var t=this,e=this.clocks.findIndex((function(t){
return!t.pass}
));
this.clocks.forEach(function(){
var n=w(y().m((function n(i,a){
var o,r,c,l,f,d,p,h,m,g;
return y().w((function(n){
for(;
;
)switch(n.n){
case 0:if(i.pass){
n.n=8;
break}
if(!(i.disFrom>t.autoUpdateDis)){
n.n=1;
break}
return n.a(2);
case 1:if(!t.isDX){
n.n=3;
break}
if(!(i.dis&&1e3*t.distance>=i.dis)){
n.n=2;
break}
n.n=3;
break;
case 2:return t.wxInfo.push("实际距离 ".concat(i.address," ").concat(i.dis," ").concat(t.distance)),n.a(2);
case 3:if(!t.isOffLine||-1==e){
n.n=4;
break}
new Promise(function(){
var e=w(y().m((function e(n,o){
var r,s,c,l,f;
return y().w((function(e){
for(;
;
)switch(e.n){
case 0:if(t.isCheckGround){
e.n=2;
break}
return t.isCheckGround=!0,e.n=1,t.$api(u.getVenaPointInfo,{
start_time:parseInt(t.startTime/1e3),game_id:t.areaCode,point_ids:t.point_ids}
);
case 1:r=e.v,t.updateDeviceOff(r.offlinePoints),s=r.list,c=setTimeout((function(){
clearTimeout(c),t.isCheckGround=!1}
),3e3),s.length&&(l=t.calcNeedIndex(),t.isDX?(f=s.filter((function(t){
return t.point_id==i.id}
)).length,f==l[a]&&t.setClocksState({
id:i.id,clocksNum:t.clocksNum,writeIndex:a,query_data:{
distance:t.distance,latitude:t.point.latitude,longitude:t.point.longitude,point_id:i.id,time:parseInt(Date.now()/1e3)}
}
)):s.forEach((function(e,n){
t.clocks.forEach(function(){
var n=w(y().m((function n(i,a){
var o;
return y().w((function(n){
for(;
;
)switch(n.n){
case 0:o=s.filter((function(t){
return t.point_id==i.id}
)).length,e.point_id!=i.id||o!=l[a]||i.pass||t.setClocksState({
id:i.id,clocksNum:t.clocksNum,writeIndex:a,query_data:{
distance:t.distance,latitude:t.point.latitude,longitude:t.point.longitude,point_id:i.id,time:parseInt(Date.now()/1e3)}
}
);
case 1:return n.a(2)}
}
),n)}
)));
return function(t,e){
return n.apply(this,arguments)}
}
())}
)));
case 2:return e.a(2)}
}
),e)}
)));
return function(t,n){
return e.apply(this,arguments)}
}
()),n.n=8;
break;
case 4:if(!t.capture_type2||-1==e){
n.n=7;
break}
if(o=i.pass?i.clocktime:parseInt(Date.now()/1e3),i.clocktime||t.setClocksState({
i:a,clocktime:o}
),t.isDX&&(r=i.dktime),A%3!=0){
n.n=6;
break}
return n.n=5,t.handleClickIcon("ZHUAPAI",!1,"".concat((0,s.default)(Date.now()).format("mm:ss")," ").concat(t.isFreeType?0:1));
case 5:c=n.v,t.wxInfo.push("".concat(0!=c.data.length?c.data.length:"")),l=i.id,f=(0,s.default)(1e3*o),c.data&&(m=c.data.filter((function(t){
return t.point_id==l}
)).filter((function(e){
d=(0,s.default)(e.event_time,"YYYY-MM-DD HH:mm:ss"),p=d.diff(f,"second"),h=Math.abs(p)<=t.capture_config.capture_interval;
var n=!0;
if(t.startTime){
var i=(0,s.default)(t.startTime);
n=d.isAfter(i)}
var a=!0;
if(t.isDX&&r){
var o=(0,s.default)(r);
a=d.isAfter(o)}
return h&&n&&a}
)),p&&t.wxInfo.push("余 ".concat(p," ")),m.length>=1&&(t.setClocksState({
i:a,clocktime:o}
),t.setClocksState({
id:i.id,clocksNum:t.clocksNum,query_data:{
distance:t.distance,latitude:t.point.latitude,longitude:t.point.longitude,point_id:i.id,time:o}
}
)));
case 6:n.n=8;
break;
case 7:t.intervalTime||(t.intervalTime=!0,g=setTimeout((function(){
clearTimeout(g),t.intervalTime=!1}
),5e3),t.setClocksState({
id:i.id,clocksNum:t.clocksNum,query_data:{
distance:t.distance,latitude:t.point.latitude,longitude:t.point.longitude,point_id:i.id,time:parseInt(Date.now()/1e3)}
}
));
case 8:return n.a(2)}
}
),n)}
)));
return function(t,e){
return n.apply(this,arguments)}
}
())}
,endRecordStep:function(){
var t=this;
return w(y().m((function e(){
return y().w((function(e){
for(;
;
)switch(e.n){
case 0:t.stepStop(),t.setMap({
gyr:JSON.stringify(O),step_info:[].concat(S(t.step_info),[(0,p.calculateSteps)(O.map((function(t){
return{
x:t.ax,y:t.ay,z:t.az}
}
)),O.map((function(t){
return{
x:t.gx,y:t.gy,z:t.gz}
}
)),200)])}
),O=[],x=0;
case 1:return e.a(2)}
}
),e)}
)))()}
,listenerAcc:function(t){
var e=(new Date).getTime();
e-x>=60&&(x=e,O.push({
t:e,ax:t.x,ay:t.y,az:t.z,gx:j,gy:U,gz:$}
))}
,listenerGyr:function(t){
j=t.x,U=t.y,$=t.z}
,copy:function(){
var e=this;
return w(y().m((function n(){
return y().w((function(n){
for(;
;
)switch(n.n){
case 0:t.showModal({
title:"".concat(O.length,"组 步数估算").concat(JSON.stringify(e.step_info))}
);
case 1:return n.a(2)}
}
),n)}
)))()}
,stepChange:function(){
i.onAccelerometerChange(this.listenerAcc),i.onGyroscopeChange(this.listenerGyr)}
,stepStart:function(){
var t=this,e=new Promise((function(t,e){
i.startAccelerometer({
interval:"game",success:function(){
t()}
,fail:function(t){
e(t)}
}
)}
)),n=new Promise((function(t,e){
i.startGyroscope({
interval:"game",success:function(){
t()}
,fail:function(t){
e(t)}
}
)}
));
Promise.all([e,n]).then((function(e){
t.stepChange(),txt||t.setMap({
step_info:[]}
)}
)).catch((function(e){
t.$u.toast(e.errMsg)}
))}
,stepStop:function(){
i.offAccelerometerChange(this.listenerAcc),i.stopAccelerometer(),i.offGyroscopeChange(this.listenerGyr),i.stopGyroscope()}
,rendererror:function(){
this.isViewError=!0}
,needLog:function(){
var t=new Date,e=new Date;
return e.setHours(6),e.setMinutes(0),t>e}
,beforeleave:function(){
var t=this;
this.isShow=!1,this.$nextTick((function(){
t.pageShow?t.isShow=!0:t.handleBack()}
))}
,getrefreshCount:function(){
var e=(0,s.default)().format("YYYY-MM-DD"),n=t.getStorageSync("countTime"),i=n?n.split("n")[0]:null,a=this.refreshClockCount;
i?(0,s.default)(e).diff((0,s.default)(i),"days")>0?(t.setStorageSync("countTime","".concat(e,"n").concat(a)),this.realRefreshCount=a):this.realRefreshCount=n.split("n")[1]:(t.setStorageSync("countTime","".concat(e,"n").concat(a)),this.realRefreshCount=a)}
,calcNeedIndex:function(){
var t=this,e=[];
return this.allClocks.forEach((function(n,i){
var a=0;
t.allClocks.forEach((function(t,e){
n.id==t.id&&e<=i&&a++}
)),e.push(a)}
)),e}
,showPassModal:function(){
!this.isFreeType&&this.passRules.length&&(this.showPassSetting=!0)}
,moveToLocation:function(){
var t=this;
this.mapCtx.moveToLocation(),this.mapCtx.getScale({
success:function(e){
t.scale=e.scale,t.$nextTick((function(){
t.scale=16}
))}
}
)}
,getLocation:function(){
var t=this;
return w(y().m((function e(){
var n,a,o,r;
return y().w((function(e){
for(;
;
)switch(e.n){
case 0:return e.n=1,i.getLocation({
type:"gcj02",altitude:!1,isHighAccuracy:!0}
);
case 1:if(n=e.v,a=g(n,2),o=a[0],r=a[1],!o){
e.n=2;
break}
return t.$toast("获取位置失败，请开启位置"),N=null,e.a(2,null);
case 2:N=C(C({
}
,r),{
}
,{
latitude:parseFloat(r.latitude.toFixed(6)),longitude:parseFloat(r.longitude.toFixed(6))}
),t.updateSetLocation(N);
case 3:return e.a(2)}
}
),e)}
)))()}
,beforeHandleClickBtn:function(t){
this.hideback=!0,this.handleClickBtn(t)}
,handleClickBtn:(0,c.default)(function(){
var e=w(y().m((function e(n){
var i,a,o,r;
return y().w((function(e){
for(;
;
)switch(e.n){
case 0:r=n,e.n="SETTING"===r?1:"START"===r?2:"RESTART"===r?5:6;
break;
case 1:return(0,d.openSettingLocation)(),e.a(3,13);
case 2:return e.n=3,this.$api(u.getTimestampV278,{
game_id:this.areaCode,point_ids:this.point_ids}
);
case 3:if(i=e.v,a=i.offlinePoints,o=void 0===a?[]:a,this.deviceOff=o,t.setStorageSync("deviceOff",JSON.stringify(o)),!this.deviceOff.length||this.isFreeType){
e.n=4;
break}
return this.showOffDeviceTip=!0,this.showPassSetting=!0,e.a(2);
case 4:return this.setRunTimestamp({
key:"startTime"}
),this.capture_type1&&this.handleClickIcon("ZHUAPAI",!1),this.startRun(),e.a(3,13);
case 5:return this.restartLimit=!0,this.startRun(!1),e.a(3,13);
case 6:if(1!==this.is_capture_zone){
e.n=10;
break}
if(!this.capture_type2){
e.n=8;
break}
return e.n=7,this.handleClickIcon("wgdk",!1);
case 7:e.n=9;
break;
case 8:return e.n=9,this.handleClickIcon("ZHUAPAI",!1);
case 9:if(!this.miss_num||!this.modal){
e.n=10;
break}
return this.showRunTipsModal=!0,this.pauseRun(),e.a(2);
case 10:if(!this.modal){
e.n=11;
break}
return this.showRunTipsModal=!0,this.pauseRun(),e.a(2);
case 11:this.isTeacher&&this.setType(1);
case 12:return this.stopRun(),e.a(3,13);
case 13:return e.a(2)}
}
),e,this)}
)));
return function(t){
return e.apply(this,arguments)}
}
(),500),handleTouchstart:function(){
var t=this;
this.touchLimit>=3||(this.touching=!0,this.showAniCount=1,clearInterval(M),M=setInterval((function(){
t.showAniCount--}
),1e3))}
,handleTouchend:function(){
this.touching=!1,this.triggerTouchend()}
,triggerTouchend:function(){
this.showAniCount<=0&&(this.pauseRun(),i.vibrateShort()),M&&clearInterval(M)}
,startRun:function(){
var e=arguments,n=this;
return w(y().m((function a(){
var o,r,c,f;
return y().w((function(a){
for(;
;
)switch(a.n){
case 0:if(o=!(e.length>0&&void 0!==e[0])||e[0],r=!n.isFreeType&&!n.clocks.length&&0!=n.pointNum,n.isStart){
a.n=4;
break}
if(n.setMap({
time:0,startStamp:0,baseTime:0,pause_sum:0,pauseStamp:0}
),n.wxInfo=[],t.removeStorageSync("wxInfo"),n.wxInfo.push("开始跑步 ".concat((0,s.default)(Date.now()).format("YYYY-MM-DD HH:mm:ss"))),!r){
a.n=1;
break}
return i.showToast({
icon:"none",title:"跑区分配点失败，请切换跑区或刷新打卡点重试",duration:2500}
),a.a(2);
case 1:return a.n=2,n.$api(u.beforeRunV260);
case 2:return c=a.v,f=c||{
}
,n.setMapConfig(f),a.n=3,n.startCountDown();
case 3:n.setBtnState("2"),!n.isFreeType&&n.areaCode&&n.$api(u.getTimestampV278,{
game_id:n.areaCode,point_ids:n.point_ids}
).then((function(t){
n.updateDeviceOff(t.offlinePoints)}
)),a.n=5;
break;
case 4:n.wxInfo.push("继续 ".concat((0,s.default)(Date.now()).format("mm:ss"))),r&&(n.onlyOneAuto||(n.onlyOneAuto=!0,n.setClocks())),n.setBtnState("2");
case 5:if(n.startListener(),!o){
a.n=7;
break}
return a.n=6,(0,l.getStudentVenaPoint)({
point_info:JSON.stringify(n.allClocks.map((function(t){
return t.id}
)))}
);
case 6:a.v;
case 7:n.startTimer();
case 8:return a.a(2)}
}
),a)}
)))()}
,pauseRun:function(){
this.wxInfo.push("暂停 ".concat(this.checkGpsNum," ").concat((0,s.default)(Date.now()).format("mm:ss"))),1===this.is_capture_zone&&this.capture_type2&&this.handleClickIcon("wgdk",!1),this.setBtnState("3"),this.setPauseStamp(),this.clearTimer(),this.stepStop()}
,stopRun:function(){
var e=this;
return w(y().m((function n(){
var a,r,c,l,f;
return y().w((function(n){
for(;
;
)switch(n.n){
case 0:if(e.isStart){
n.n=1;
break}
return n.a(2);
case 1:return a=!1,e.modal&&("本次跑步打卡次数不够，将不会关联成绩，确定结束吗"===e.modal.content&&(a=!0)),clearInterval(D),A=0,e.clearTimer(),e.stopListener(),N=null,r=e.beforePass,e.touchLimit=0,e.hideback=!1,e.runOff=!1,e.deviceOff=[],e.endNumDown=!0,t.removeStorageSync("runOff"),t.removeStorageSync("deviceOff"),e.wxInfo.push("结束跑步 ".concat((0,s.default)(Date.now()).format("YYYY-MM-DD HH:mm:ss"))),e.setRunTimestamp({
key:"endTime"}
),e.endRecordStep(),t.removeStorageSync("time100"),t.removeStorageSync("100Distance"),i.removeStorageSync("isStartNum"),e.checkGpsNum=0,e.isPause||e.setTime(),n.n=2,e.setStop();
case 2:if(c=n.v,e.setBtnState("1"),!c){
n.n=7;
break}
if(!a){
n.n=6;
break}
return n.n=3,(0,o.createTxt)("".concat(e.uid," ").concat(JSON.stringify(e.wxInfo)));
case 3:return l=n.v,n.n=4,e.uploadLog({
filePath:l}
);
case 4:return f=n.v,t.removeStorageSync("wxInfo"),n.n=5,e.$api(u.app_log,{
fileName:f}
);
case 5:n.v;
case 6:r?e.toDetail({
_id:c,auto:1,from_source:"runing"}
):(e.uploadRecord(c),i.redirectTo({
url:"/pages/run/index"}
)),n.n=8;
break;
case 7:setTimeout((function(){
e.handleBack()}
),0),e.setClocks();
case 8:return n.a(2)}
}
),n)}
)))()}
,startTimer:function(){
var e=this,n=!(arguments.length>0&&void 0!==arguments[0])||arguments[0];
this.stepStop(),this.stepStart(),this.clearTimer(),n&&this.runStampStart(),P=setInterval(w(y().m((function n(){
var i,a;
return y().w((function(n){
for(;
;
)switch(n.n){
case 0:if(e.setTime(),!/ios/.test(F)){
n.n=1;
break}
if(!t.getStorageSync("gpsModal")){
n.n=1;
break}
return t.showModal({
title:"检测GPS位置权限关闭，请开启",showCancel:!1}
),e.pauseRun(),n.a(2);
case 1:if(0===e.minute3&&e.startTime&&1==e.is_capture_zone&&1==e.capture_type&&Date.now()-e.startTime>18e4&&(e.minute3=1),e.checkGps){
n.n=4;
break}
if(e.checkGps=!0,i=t.getSystemSetting(),a=i.locationEnabled,e.checkGps=!1,0!=a){
n.n=4;
break}
if(e.checkGpsNum++,!(e.checkGpsNum>=4)){
n.n=2;
break}
return t.showModal({
title:"检测频繁关闭定位权限，已结束跑步",showCancel:!1}
),e.wxInfo.push("频繁关闭定位强制 ".concat((0,s.default)(Date.now()).format("HH:mm:ss"))),e.stopRun(),n.a(2);
case 2:t.showModal({
title:"检测GPS位置权限关闭，请开启",showCancel:!1}
),e.wxInfo.push("检测关闭定位 ".concat(e.checkGpsNum," ").concat((0,s.default)(Date.now()).format("HH:mm:ss")));
case 3:e.pauseRun();
case 4:e.time&&e.time%60==0&&(e.setMap({
step_info:[].concat(S(e.step_info),[(0,p.calculateSteps)(O.map((function(t){
return{
x:t.ax,y:t.ay,z:t.az}
}
)),O.map((function(t){
return{
x:t.gx,y:t.gy,z:t.gz}
}
)),200)])}
),O=[]);
case 5:return n.a(2)}
}
),n)}
))),1e3)}
,clearTimer:function(){
P&&clearInterval(P),P=null}
,startCountDown:function(){
var e=this;
return t.removeStorageSync("time100"),t.removeStorageSync("100Distance"),this.intervalTime=!0,new Promise((function(n,a){
e.showMask=!0;
var r=i.createAnimation({
duration:1e3,timingFunction:"ease",delay:0}
),s=function(){
r.scale(0,0).step({
duration:0}
),e.animation=r.export(),setTimeout((function(){
r.scale(1.8,2.8).step({
duration:1e3}
),e.animation=r.export()}
),100)}
;
s(),e.settings.voice?((0,o.playAudio)("https://data.lptiyu.com/Public/Static/wp_assets/assets/audio/321.mp3"),H=setTimeout((function(){
clearTimeout(H),(0,o.playAudio)("https://data.lptiyu.com/Public/Static/wp_assets/assets/audio/run.mp3"),G=setTimeout((function(){
clearTimeout(G),e.intervalTime=!1}
),1500)}
),4e3)):e.intervalTime=!1,e.endNumDown=!1;
var c=setInterval((function(){
e.limitMax--,e.limitMax<=0?(e.endNumDown=!0,e.runOff=e.deviceOff.length,e.runOff&&t.setStorageSync("runOff",e.runOff),c&&clearInterval(c),e.showMask=!1,e.limitMax=3,e.animation={
}
,i.vibrateLong(),n(),t.setStorageSync("miss_dis",.4),t.setStorageSync("miss_max",e.miss_num),e.setMap({
gyr:[]}
)):s()}
),1200)}
))}
,handleBack:function(){
(this.isStart||(this.pageShow=!1),this.hideback)||(getCurrentPages().length<=1?i.reLaunch({
url:"/pages/run/index"}
):this.$goBack())}
,handleReloadClocks:function(){
this.isStart||this.refreshClockCount<=0||(this.usedRefreshcount>=this.realRefreshCount?this.$toast("刷新次数已达上限"):(this.setClocks(this.showClocks),this.usedRefreshcount++,this.$toast("打卡点已更新，今日还可刷新".concat(this.realRefreshCount-this.usedRefreshcount,"次"))))}
,handleClickClose:function(){
this.showTips=!1}
,getRegion:function(){
var t=this;
return new Promise((function(e,n){
var i=setTimeout((function(){
e("fix")}
),1e3);
t.mapCtx.getRegion({
success:function(t){
clearTimeout(i),e(t)}
,fail:function(){
clearTimeout(i),e(null)}
}
)}
))}
,startListener:function(){
var e=this;
return new Promise((function(n,i){
t.startLocationUpdateBackground({
success:function(){
t.onLocationChange((function(t){
N=C(C({
}
,t),{
}
,{
latitude:parseFloat(t.latitude.toFixed(6)),longitude:parseFloat(t.longitude.toFixed(6))}
)}
))}
,fail:function(t){
e.$toast("定位失败，正在重试"),e.logUploadDw||(e.logUploadDw=!0,f.default.info("".concat(e.uid," 定位失败 ").concat(JSON.stringify(t))),e.stop())}
}
)}
))}
,stop:function(){
var t=this;
this.stopListener(),setTimeout((function(){
t.startListener()}
),4e3)}
,stopListener:function(){
t.offLocationChange(),t.stopLocationUpdate()}
,handleClickModal:function(t){
var e=this;
return w(y().m((function n(){
var i;
return y().w((function(n){
for(;
;
)switch(n.n){
case 0:i=t.key,n.n="STOP"===i?1:"RESTART"===i?2:3;
break;
case 1:return e.stopRun(),n.a(3,4);
case 2:return e.startRun(!1),n.a(3,4);
case 3:return n.a(3,4);
case 4:e.showRunTipsModal=!1;
case 5:return n.a(2)}
}
),n)}
)))()}
,toDetail:function(t){
this.stopListener(),i.redirectTo({
url:"/pages_run/detail".concat(o.qs.stringify(t))}
)}
,handleClickIcon:function(t){
var e=arguments,n=this;
return w(y().m((function a(){
var o,r,c,l,f,d,p,h,m,v,k,S;
return y().w((function(a){
for(;
;
)switch(a.n){
case 0:o=!(e.length>1&&void 0!==e[1])||e[1],r=e.length>2&&void 0!==e[2]?e[2]:"",S=t,a.n="wgdk"===S?1:"ZHUAPAI"===S?3:"TONGBU"===S?5:"XIANXITONGBU"===S?6:"PAIZHAO"===S?10:"HEGEBIAOZHUN"===S?11:"DINGWEI"===S?12:"SHEZHI"===S?13:14;
break;
case 1:return c=n.clocks.findIndex((function(t){
return!t.pass}
)),a.n=2,n.handleClickIcon("ZHUAPAI",!1);
case 2:return l=a.v,o&&n.$toast("同步成功"),n.clocks.forEach(function(){
var t=w(y().m((function t(e,i){
var a,o,r,u,f,d,p,h,m;
return y().w((function(t){
for(;
;
)switch(t.n){
case 0:if(a=e.address,e.pass){
t.n=3;
break}
if(!n.isDX){
t.n=2;
break}
if(!(e.dis&&1e3*n.distance>=e.dis)){
t.n=1;
break}
t.n=2;
break;
case 1:return t.a(2);
case 2:n.capture_type2&&-1!=c&&(o=e.pass?e.clocktime:parseInt(Date.now()/1e3),n.isDX&&(r=e.dktime),e.clocktime&&e.pass||n.setClocksState({
i:i,clocktime:o}
),u=(0,s.default)(1e3*o),h=e.id,l.data&&(m=l.data.filter((function(t){
return t.point_id==h}
)).filter((function(t){
f=(0,s.default)(t.event_time,"YYYY-MM-DD HH:mm:ss"),d=f.diff(u,"second"),p=Math.abs(d)<=n.capture_config.capture_interval;
var e=!0;
if(n.startTime){
var i=(0,s.default)(n.startTime);
e=f.isAfter(i)}
var a=!0;
if(n.isDX&&r){
var o=(0,s.default)(r);
a=f.isAfter(o)}
return p&&e&&a}
)),d&&n.wxInfo.push("".concat(a," ").concat(e.disFrom,"-").concat(n.autoUpdateDis," 主动 差 ").concat(d," ").concat((0,s.default)(1e3*o).format("mm:ss")," ").concat(n.isFreeType?0:1)),m.length>=1&&(n.wxInfo.push("".concat(e.address," 主动成功  ").concat((0,s.default)(1e3*o).format("HH:mm:ss"))),n.setClocksState({
i:i,clocktime:o}
),n.setClocksState({
id:e.id,clocksNum:n.clocksNum,query_data:{
distance:n.distance,latitude:n.point.latitude,longitude:n.point.longitude,point_id:e.id,time:o}
}
))));
case 3:return t.a(2)}
}
),t)}
)));
return function(e,n){
return t.apply(this,arguments)}
}
()),a.a(3,14);
case 3:if(f=parseInt((new Date).getTime()/1e3),r&&n.wxInfo.push("".concat(r," ").concat(n.areaCode," ").concat(n.point_ids," ").concat(n.startTime?parseInt(n.startTime/1e3):f)),!n.isFreeType||n.realClocks.length){
a.n=4;
break}
return a.a(2,{
data:[]}
);
case 4:return a.a(2,new Promise(function(){
var t=w(y().m((function t(e,i){
var a;
return y().w((function(t){
for(;
;
)switch(t.n){
case 0:return t.n=1,n.$api(u.getCaptureStatus,{
game_id:n.areaCode,point_ids:n.point_ids,start_time:n.startTime?parseInt(n.startTime/1e3):f,end_time:f,distance:"0.0"===n.distance?.1:n.distance,ids:n.capture_type3?n.realClocksIds:""}
);
case 1:a=t.v,n.miss_num=a.miss_num||0,n.miss_site_num=a.miss_site_num||0,e(a),n.updateDeviceOff(a.offlinePoints),n.capture_type1&&o&&(n.$toast("抓拍次数已同步"),n.minute3=2);
case 2:return t.a(2)}
}
),t)}
)));
return function(e,n){
return t.apply(this,arguments)}
}
()));
case 5:return i.navigateTo({
url:"/pages_run/upload"}
),a.a(3,14);
case 6:if(n.isStart&&n.isRuning){
a.n=7;
break}
return n.$toast("请处于跑步中"),a.a(2);
case 7:if(d=n.clocks.findIndex((function(t){
return!t.pass}
)),!n.isOffLine||-1==d){
a.n=9;
break}
return a.n=8,n.$api(u.getVenaPointInfo,{
start_time:parseInt(n.startTime/1e3),game_id:n.areaCode,point_ids:n.point_ids}
);
case 8:p=a.v,n.updateDeviceOff(p.offlinePoints),(h=p.list).length?(n.$toast("同步成功"),n.isCheckGround=!1,m=n.calcNeedIndex(),n.isDX?(v=n.clocks[d],k=h.filter((function(t){
return t.point_id==v.id}
)).length,k==m[d]&&n.setClocksState({
id:v.id,clocksNum:n.clocksNum,writeIndex:d,query_data:{
distance:n.distance,latitude:n.point.latitude,longitude:n.point.longitude,point_id:v.id,time:parseInt(Date.now()/1e3)}
}
)):h.forEach((function(t,e){
n.clocks.forEach(function(){
var e=w(y().m((function e(i,a){
var o;
return y().w((function(e){
for(;
;
)switch(e.n){
case 0:o=h.filter((function(t){
return t.point_id==i.id}
)).length,t.point_id!=i.id||o!=m[a]||i.pass||n.setClocksState({
id:i.id,clocksNum:n.clocksNum,writeIndex:a,query_data:{
distance:n.distance,latitude:n.point.latitude,longitude:n.point.longitude,point_id:i.id,time:parseInt(Date.now()/1e3)}
}
);
case 1:return e.a(2)}
}
),e)}
)));
return function(t,n){
return e.apply(this,arguments)}
}
())}
))):n.$toast("未查询到");
case 9:return a.a(3,14);
case 10:return i.chooseImage({
sourceType:["camera"],success:function(){
var t=w(y().m((function t(e){
var a,o,r;
return y().w((function(t){
for(;
;
)switch(t.n){
case 0:return n.pauseRun(),a=g(e.tempFilePaths,1),o=a[0],i.showLoading({
title:"上传中...",mask:!0}
),clearTimeout(E),E=setTimeout((function(){
clearTimeout(E),i.hideLoading()}
),3e3),t.n=1,n.uploadFile({
filePath:o,key:"pic"}
);
case 1:if(r=(r=t.v).split("Public/Upload/pic/")[1],i.hideLoading(),r){
t.n=2;
break}
return n.$toast("上传失败"),t.a(2);
case 2:n.$toast("上传成功"),n.setRecordImg(r);
case 3:return t.a(2)}
}
),t)}
)));
return function(e){
return t.apply(this,arguments)}
}
()}
),a.a(3,14);
case 11:return n.showPassModal(),a.a(3,14);
case 12:return n.moveToLocation(),a.a(3,14);
case 13:return i.navigateTo({
url:"/pages_run/settings"}
),a.a(3,14);
case 14:return a.a(2)}
}
),a)}
)))()}
,checkStatus:function(){
this.isRuning&&!P&&this.pauseRun()}
}
)}
}
).call(this,n("bc2e").default,n("543d").default)}
,"5b39":function(t,e,n){
"use strict";
n.r(e);
var i=n("7a39"),a=n("65d2");
for(var o in a)["default"].indexOf(o)<0&&function(t){
n.d(e,t,(function(){
return a[t]}
))}
(o);
n("ff0d"),n("8d9a");
var r=n("f0c5"),s=Object(r.a)(a.default,i.b,i.c,!1,null,"40781154",null,!1,i.a,void 0);
e.default=s.exports}
,"65d2":function(t,e,n){
"use strict";
n.r(e);
var i=n("2109"),a=n.n(i);
for(var o in i)["default"].indexOf(o)<0&&function(t){
n.d(e,t,(function(){
return i[t]}
))}
(o);
e.default=a.a}
,"6bec":function(t,e,n){
"use strict";
(function(t,e){
n("6cdc"),n("de89"),a(n("66fd"));
var i=a(n("5b39"));
function a(t){
return t&&t.__esModule?t:{
default:t}
}
t.__webpack_require_UNI_MP_PLUGIN__=n,e(i.default)}
).call(this,n("bc2e").default,n("543d").createPage)}
,"7a39":function(t,e,n){
"use strict";
n.d(e,"b",(function(){
return a}
)),n.d(e,"c",(function(){
return o}
)),n.d(e,"a",(function(){
return i}
));
var i={
uIcon:function(){
return n.e("node-modules/uview-ui/components/u-icon/u-icon").then(n.bind(null,"f86b"))}
,uModal:function(){
return n.e("node-modules/uview-ui/components/u-modal/u-modal").then(n.bind(null,"078c"))}
}
,a=function(){
var t=this,e=(t.$createElement,t._self._c,t.isViewError?null:!t.isFreeType&&t.deviceOff.length&&t.endNumDown&&t.isStart),n=t.isViewError?!t.isFreeType&&t.deviceOff.length&&t.endNumDown&&t.isStart:null,i=t.__map(t.navs.right,(function(e,n){
return{
$orig:t.__get_orig(e),g2:"ZHUAPAI"===e.key&&1==t.minute3&&!t.deviceOff.length}
}
)),a=t.realClocks.length&&!t.isFreeType,o=a?t.__map(t.realClocks,(function(e,n){
return{
$orig:t.__get_orig(e),g4:t.capture_type2&&-1==e.title.indexOf("待分配")}
}
)):null,r=t.realClocks.length>3&&!t.isFreeType;
t._isMounted||(t.e0=function(e){
t.isMoreArrow=!0}
,t.e1=function(e){
t.isMoreArrow=!1}
),t.$mp.data=Object.assign({
}
,{
$root:{
g0:e,g1:n,l0:i,g3:a,l1:o,g5:r}
}
)}
,o=[]}
,"8d9a":function(t,e,n){
"use strict";
var i=n("f8f6");
n.n(i).a}
,f8f6:function(t,e,n){
}
,ff0d:function(t,e,n){
"use strict";
var i=n("1233");
n.n(i).a}
}
,[["6bec","common/runtime","common/vendor","pages_run/common/vendor"]]]);
}
,{
isPage:true,isComponent:true,currentFile:'pages_run/runing.js'}
);
require("pages_run/runing.js");
$gwx6_XC_7=function(_,_v,_n,_p,_s,_wp,_wl,$gwn,$gwl,$gwh,wh,$gstack,$gwrt,gra,grb,TestTest,wfor,_ca,_da,_r,_rz,_o,_oz,_1,_1z,_2,_2z,_m,_mz,nv_getDate,nv_getRegExp,nv_console,nv_parseInt,nv_parseFloat,nv_isNaN,nv_isFinite,nv_decodeURI,nv_decodeURIComponent,nv_encodeURI,nv_encodeURIComponent,$gdc,nv_JSON,_af,_gv,_ai,_grp,_gd,_gapi,$ixc,_ic,_w,_ev,_tsd){
return function(path,global){
if(typeof global==='undefined'){
if (typeof __GWX_GLOBAL__==='undefined')global={
}
;
else global=__GWX_GLOBAL__;
}
if(typeof __WXML_GLOBAL__ === 'undefined') {
__WXML_GLOBAL__={
}
;
}
__WXML_GLOBAL__.modules = __WXML_GLOBAL__.modules || {
}
;
var e_={
}
if(typeof(global.entrys)==='undefined')global.entrys={
}
;
e_=global.entrys;
var d_={
}
if(typeof(global.defines)==='undefined')global.defines={
}
;
d_=global.defines;
var f_={
}
if(typeof(global.modules)==='undefined')global.modules={
}
;
f_=global.modules || {
}
;
var p_={
}
__WXML_GLOBAL__.ops_cached = __WXML_GLOBAL__.ops_cached || {
}
__WXML_GLOBAL__.ops_set = __WXML_GLOBAL__.ops_set || {
}
;
__WXML_GLOBAL__.ops_init = __WXML_GLOBAL__.ops_init || {
}
;
var z=__WXML_GLOBAL__.ops_set.$gwx6_XC_7 || [];
function gz$gwx6_XC_7_1(){
if( __WXML_GLOBAL__.ops_cached.$gwx6_XC_7_1)return __WXML_GLOBAL__.ops_cached.$gwx6_XC_7_1
__WXML_GLOBAL__.ops_cached.$gwx6_XC_7_1=[];
(function(z){
var a=11;
function Z(ops){
z.push(ops)}
Z([3,'score data-v-f09dd594'])
Z([3,'__l'])
Z([3,'__e'])
Z([3,'data-v-f09dd594'])
Z([[4],[[5],[[4],[[5],[[5],[1,'^onBack']],[[4],[[5],[[4],[[5],[1,'$goBack']]]]]]]]])
Z([3,'乐跑成绩'])
Z([3,'06a442f1-1'])
Z(z[1])
Z(z[2])
Z(z[2])
Z([1,true])
Z(z[3])
Z([[4],[[5],[[5],[[4],[[5],[[5],[1,'^onChange']],[[4],[[5],[[4],[[5],[1,'onChange']]]]]]]],[[4],[[5],[[5],[1,'^input']],[[4],[[5],[[4],[[5],[[5],[1,'__set_model']],[[4],[[5],[[5],[[5],[[5],[1,'']],[1,'term']],[1,'$event']],[[4],[[5]]]]]]]]]]]]])
Z([[7],[3,'showTerms']])
Z([[7],[3,'term']])
Z([3,'06a442f1-2'])
}
)(__WXML_GLOBAL__.ops_cached.$gwx6_XC_7_1);
return __WXML_GLOBAL__.ops_cached.$gwx6_XC_7_1
}
__WXML_GLOBAL__.ops_set.$gwx6_XC_7=z;
__WXML_GLOBAL__.ops_init.$gwx6_XC_7=true;
var x=['./pages_run/score.wxml'];
d_[x[0]]={
}
var m0=function(e,s,r,gg){
var z=gz$gwx6_XC_7_1()
var hYD=_n('view')
_rz(z,hYD,'class',0,e,s,gg)
var oZD=_mz(z,'c-navbar',['bind:__l',1,'bind:onBack',1,'class',2,'data-event-opts',3,'title',4,'vueId',5],[],e,s,gg)
_(hYD,oZD)
var c1D=_mz(z,'school-term',['bind:__l',7,'bind:input',1,'bind:onChange',2,'black',3,'class',4,'data-event-opts',5,'list',6,'value',7,'vueId',8],[],e,s,gg)
_(hYD,c1D)
_(r,hYD)
return r
}
e_[x[0]]={
f:m0,j:[],i:[],ti:[],ic:[]}
if(path&&e_[path]){
return function(env,dd,global){
$gwxc=0;
var root={
"tag":"wx-page"}
;
root.children=[]
;
g="$gwx6_XC_7";
var main=e_[path].f
if (typeof global==="undefined")global={
}
;
global.f=$gdc(f_[path],"",1);
try{
main(env,{
}
,root,global);
_tsd(root)
}
catch(err){
console.log(err)
}
;
g="";
return root;
}
}
}
}
(__g.a,__g.b,__g.c,__g.d,__g.e,__g.f,__g.g,__g.h,__g.i,__g.j,__g.k,__g.l,__g.m,__g.n,__g.o,__g.p,__g.q,__g.r,__g.s,__g.t,__g.u,__g.v,__g.w,__g.x,__g.y,__g.z,__g.A,__g.B,__g.C,__g.D,__g.E,__g.F,__g.G,__g.H,__g.I,__g.J,__g.K,__g.L,__g.M,__g.N,__g.O,__g.P,__g.Q,__g.R,__g.S,__g.T,__g.U,__g.V,__g.W,__g.X,__g.Y,__g.Z,__g.aa);
if(__vd_version_info__.delayedGwx||false)$gwx6_XC_7();
	if (__vd_version_info__.delayedGwx) __wxAppCode__['pages_run/score.wxml'] = [$gwx6_XC_7, './pages_run/score.wxml'];
else __wxAppCode__['pages_run/score.wxml'] = $gwx6_XC_7( './pages_run/score.wxml' );
	;
__wxRoute = "pages_run/score";
__wxRouteBegin = true;
__wxAppCurrentFile__="pages_run/score.js";