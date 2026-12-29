'use strict';
/* Qibla, worked out on the device with no connection: great-circle bearing to the Kaaba, position from GPS (or a chosen
   town), direction from the compass — or from the sun or the pole star when there is no compass. */
window.Qibla=(()=>{
const KA=[21.4225,39.8262],rad=Math.PI/180,mod=x=>((x%360)+360)%360,dif=(a,b)=>((b-a+540)%360)-180;
const bearing=(la,lo)=>{const p=la*rad,q=KA[0]*rad,d=(KA[1]-lo)*rad;return mod(Math.atan2(Math.sin(d),Math.cos(p)*Math.tan(q)-Math.sin(p)*Math.cos(d))/rad)};
const dist=(la,lo)=>{const p=la*rad,q=KA[0]*rad,a=Math.sin((q-p)/2)**2+Math.cos(p)*Math.cos(q)*Math.sin((KA[1]-lo)*rad/2)**2;return 12742*Math.asin(Math.sqrt(a))};
// NOAA solar position: azimuth from true north, clockwise, and elevation, in degrees
function sun(la,lo,t=Date.now()){const j=t/864e5+2440587.5,T=(j-2451545)/36525,L=mod(280.46646+T*(36000.76983+T*.0003032)),M=(357.52911+T*(35999.05029-.0001537*T))*rad,e=.016708634-T*.000042037;
  const C=Math.sin(M)*(1.914602-T*.004817)+Math.sin(2*M)*(.019993-.000101*T)+Math.sin(3*M)*.000289,om=(125.04-1934.136*T)*rad,ap=(L+C-.00569-.00478*Math.sin(om))*rad,ob=(23.439291-T*.0130042+.00256*Math.cos(om))*rad,dc=Math.asin(Math.sin(ob)*Math.sin(ap));
  const y=Math.tan(ob/2)**2,E=4/rad*(y*Math.sin(2*L*rad)-2*e*Math.sin(M)+4*e*y*Math.sin(M)*Math.cos(2*L*rad)-.5*y*y*Math.sin(4*L*rad)-1.25*e*e*Math.sin(2*M));
  const mins=((t/6e4)%1440+1440)%1440,H=(((mins+E+4*lo)%1440+1440)%1440)/4-180,h=H*rad,p=la*rad,el=Math.asin(Math.sin(p)*Math.sin(dc)+Math.cos(p)*Math.cos(dc)*Math.cos(h));
  return{az:mod(Math.atan2(Math.sin(h),Math.cos(h)*Math.sin(p)-Math.tan(dc)*Math.cos(p))/rad+180),el:el/rad}}
const TOWNS='مسقط 23.588 58.383|صلالة 17.019 54.09|صحار 24.342 56.729|نزوى 22.933 57.533|صور 22.567 59.529|إبراء 22.691 58.533|عبري 23.225 56.516|الرستاق 23.391 57.424|البريمي 24.251 55.793|خصب 26.18 56.247|هيما 19.959 56.276|الدقم 19.662 57.705|ثمريت 17.667 54.03|شصر (الربع الخالي) 18.255 53.652|مكة 21.389 39.857|المدينة المنورة 24.468 39.611|الرياض 24.713 46.675|جدة 21.543 39.173|الدمام 26.42 50.09|دبي 25.205 55.271|أبوظبي 24.453 54.377|الدوحة 25.285 51.531|المنامة 26.228 50.586|الكويت 29.376 47.977|صنعاء 15.369 44.191|عدن 12.785 45.019|دمشق 33.514 36.277|حلب 36.202 37.134|عمّان 31.954 35.911|القدس 31.768 35.214|بيروت 33.894 35.502|بغداد 33.315 44.366|القاهرة 30.044 31.236|الخرطوم 15.501 32.56|طرابلس 32.887 13.191|تونس 36.806 10.181|الجزائر 36.754 3.059|الرباط 34.021 -6.842|نواكشوط 18.079 -15.965|إسطنبول 41.008 28.978|كراتشي 24.861 67.01|دلهي 28.614 77.209|كوالالمبور 3.139 101.687|جاكرتا -6.208 106.846|لندن 51.507 -0.128|نيويورك 40.713 -74.006'.split('|').map(s=>{const m=s.match(/^(.*) (-?[\d.]+) (-?[\d.]+)$/);return[m[1],+m[2],+m[3]]});
/* compass: true heading of the top of the phone when flat, or of the way its back faces when held up */
let cb=null,decl=0,seen=false,sx=0,sy=0,last=0,raw=null,off=0,offT=0,hist=[],acc=null,up=false;
const angle=()=>screen.orientation?.angle??window.orientation??0,fixedNow=()=>offT&&Date.now()-offT<18e5;
function feed(h,o={}){if(!isFinite(h)||!cb)return;const t=performance.now();raw=h=mod(h);seen=true;if('up'in o)up=o.up;if('acc'in o)acc=o.acc;
  // average on the circle; follow quick turns fast and hold still when the hand only trembles
  const a=h*rad,cur=Math.atan2(sy,sx)/rad,d=Math.abs(dif(cur,h)),k=!sx&&!sy?1:d>25?.45:d>6?.22:.09;sx+=(Math.cos(a)-sx)*k;sy+=(Math.sin(a)-sy)*k;
  hist.push([t,h]);while(hist.length&&t-hist[0][0]>1500)hist.shift();if(t-last<45)return;last=t;
  let flips=0,p=0;for(let i=1;i<hist.length;i++){const v=dif(hist[i-1][1],hist[i][1]);if(Math.abs(v)>14){if(p&&Math.sign(v)!==Math.sign(p))flips++;p=v}}
  cb(mod(Math.atan2(sy,sx)/rad+(fixedNow()?off:0)),{weak:!fixedNow()&&(acc!==null&&acc>25||flips>=3),fixed:!!fixedNow(),up})}
// W3C angles → direction on the ground. Past about 60° of tilt the top of the phone points at the sky, so use its back.
function ground(al,be,ga){const a=al*rad,b=be*rad,g=ga*rad,ca=Math.cos(a),sa=Math.sin(a),cb_=Math.cos(b),sb=Math.sin(b),cg=Math.cos(g),sg=Math.sin(g),w=angle()*rad;
  const X=[ca*cg-sa*sb*sg,sa*cg+ca*sb*sg,-cb_*sg],Y=[-sa*cb_,ca*cb_,sb],Z=[ca*sg+sa*sb*cg,sa*sg-ca*sb*cg,cb_*cg],T=[0,1,2].map(i=>Y[i]*Math.cos(w)+X[i]*Math.sin(w)),u=T[2]>(up?.78:.87);const v=u?[-Z[0],-Z[1]]:T;return{h:Math.atan2(v[0],v[1])/rad,up:u}}
const onOri=e=>{if(window.__nativeHeading)return;if(typeof e.webkitCompassHeading==='number'&&e.webkitCompassHeading>=0)feed(e.webkitCompassHeading+decl+angle(),{acc:e.webkitCompassAccuracy<0?90:e.webkitCompassAccuracy});else if((e.absolute||e.type==='deviceorientationabsolute')&&e.alpha!==null){const r=ground(e.alpha,e.beta||0,e.gamma||0);feed(r.h+decl,{up:r.up})}};
async function start(f,la,lo){stop();cb=f;decl=window.MagDecl?.(la,lo)||0;seen=false;sx=sy=0;hist=[];acc=null;up=false;if(window.SamminiApp)window.SamminiApp.compass(true,la,lo);
  try{if(typeof DeviceOrientationEvent!=='undefined'&&DeviceOrientationEvent.requestPermission)await DeviceOrientationEvent.requestPermission()}catch{}
  addEventListener('deviceorientationabsolute',onOri);addEventListener('deviceorientation',onOri);await new Promise(r=>setTimeout(r,1800));return seen}
function stop(){cb=null;window.SamminiApp?.compass(false,0,0);removeEventListener('deviceorientationabsolute',onOri);removeEventListener('deviceorientation',onOri)}
// the phone now points at something whose true direction is known: cancel the compass error
function fix(az){if(!seen)return null;off=dif(mod(Math.atan2(sy,sx)/rad),az);offT=Date.now();return off}
window.__native=(h,a,u)=>{window.__nativeHeading=true;feed(h,{acc:a===undefined?null:a<=1?90:5,up:!!u})};
let locOk=null;window.__nativeLoc=(la,lo,ac)=>locOk?.(isFinite(la)&&ac>=0?{la,lo,ac}:null);
function locate(){return new Promise((ok,no)=>{if(window.SamminiApp){const t=setTimeout(()=>{locOk=null;no({code:3})},95000);locOk=p=>{clearTimeout(t);locOk=null;p?ok(p):no({code:1})};window.SamminiApp.locate();return}
  if(!navigator.geolocation)return no({code:2});navigator.geolocation.getCurrentPosition(p=>ok({la:p.coords.latitude,lo:p.coords.longitude,ac:p.coords.accuracy}),no,{enableHighAccuracy:true,timeout:90000,maximumAge:6e5})})}
return{bearing,dist,sun,TOWNS,start,stop,locate,mod,dif,fix,ground}})();
