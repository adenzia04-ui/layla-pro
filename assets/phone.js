/* Live home screen: the visitor's own clock, date and prayer times. */
(function(){
const el=document.getElementById('livephone')||{set innerHTML(v){}};
const TZ={"Asia/Kuala_Lumpur":[3.14,101.69,"Kuala Lumpur",20,18],"Asia/Kuching":[1.55,110.35,"Kuching",20,18],"Asia/Singapore":[1.35,103.82,"Singapore",20,18],"Asia/Jakarta":[-6.2,106.85,"Jakarta",20,18],"Asia/Brunei":[4.9,114.94,"Brunei",20,18],
"Asia/Qatar":[25.29,51.53,"Doha",18.5,-90],"Asia/Dubai":[25.2,55.27,"Dubai",18.5,-90],"Asia/Riyadh":[24.71,46.68,"Riyadh",18.5,-90],"Asia/Kuwait":[29.38,47.99,"Kuwait",18.5,-90],"Asia/Bahrain":[26.23,50.59,"Manama",18.5,-90],"Asia/Muscat":[23.59,58.41,"Muscat",18.5,-90],"Asia/Baghdad":[33.31,44.36,"Baghdad"],"Asia/Tehran":[35.69,51.39,"Tehran"],
"Asia/Karachi":[24.86,67.0,"Karachi"],"Asia/Kolkata":[28.61,77.21,"Delhi"],"Asia/Calcutta":[28.61,77.21,"Delhi"],"Asia/Dhaka":[23.81,90.41,"Dhaka"],"Asia/Manila":[14.6,120.98,"Manila"],"Asia/Tokyo":[35.68,139.69,"Tokyo"],
"Africa/Cairo":[30.04,31.24,"Cairo"],"Africa/Lagos":[6.52,3.38,"Lagos"],"Africa/Casablanca":[33.57,-7.59,"Casablanca"],"Europe/Istanbul":[41.01,28.98,"Istanbul"],
"Europe/London":[51.51,-0.13,"London"],"Europe/Paris":[48.86,2.35,"Paris"],"Europe/Berlin":[52.52,13.4,"Berlin"],"Europe/Amsterdam":[52.37,4.9,"Amsterdam"],
"America/Toronto":[43.65,-79.38,"Toronto"],"America/Vancouver":[49.28,-123.12,"Vancouver"],"America/Edmonton":[53.55,-113.49,"Edmonton"],"America/New_York":[40.71,-74.0,"New York"],"America/Chicago":[41.88,-87.63,"Chicago"],"America/Los_Angeles":[34.05,-118.24,"Los Angeles"],
"Australia/Sydney":[-33.87,151.21,"Sydney"],"Australia/Melbourne":[-37.81,144.96,"Melbourne"]};
let tz='UTC'; try{tz=Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC';}catch(e){}
const R=Math.PI/180,sin=x=>Math.sin(x*R),cos=x=>Math.cos(x*R),tan=x=>Math.tan(x*R),asin=x=>Math.asin(x)/R,acos=x=>Math.acos(x)/R,atan2=(y,x)=>Math.atan2(y,x)/R,fix=(a,b)=>{a%=b;return a<0?a+b:a};
function times(day){
  const off=-day.getTimezoneOffset()/60, z=TZ[tz]||[25,off*15,tz.split('/').pop().replace(/_/g,' ')];
  const lat=z[0],lng=z[1],fa=z[3]||18,ia=z[4]||17;
  const jd=Date.UTC(day.getFullYear(),day.getMonth(),day.getDate())/864e5+2440587.5-lng/360;
  const D=jd-2451545,g=fix(357.529+.98560028*D,360),q=fix(280.459+.98564736*D,360),L=fix(q+1.915*sin(g)+.02*sin(2*g),360),e=23.439-.00000036*D;
  const RA=fix(atan2(cos(e)*sin(L),cos(L))/15,24),dec=asin(sin(e)*sin(L)),eq=q/15-RA;
  const noon=12+off-lng/15-eq, T=a=>acos((-sin(a)-sin(dec)*sin(lat))/(cos(dec)*cos(lat)))/15;
  const asrA=-Math.atan(1/(1+tan(Math.abs(lat-dec))))/R;
  let fajr=noon-T(fa),rise=noon-T(.833),set=noon+T(.833),isha=noon+T(ia),asr=noon+T(asrA);
  if(ia<0)isha=set+2/60+1.5; if(isNaN(fajr))fajr=rise-1.5; if(isNaN(isha))isha=set+1.5; set+=2/60;
  const at=h=>new Date(day.getFullYear(),day.getMonth(),day.getDate(),0,Math.round(h*60));
  return {rise:at(rise),city:z[2],list:[['Fajr',at(fajr)],['Dhuhr',at(noon+1/60)],['Asr',at(asr)],['Maghrib',at(set)],['Isha',at(isha)]]};
}
const hm=d=>{let h=d.getHours()%12||12;return h+':'+String(d.getMinutes()).padStart(2,'0')};
const ap=d=>d.getHours()<12?'AM':'PM';
function draw(){
  const now=new Date(), t=times(now), tm=times(new Date(now.getFullYear(),now.getMonth(),now.getDate()+1)), ty=times(new Date(now.getFullYear(),now.getMonth(),now.getDate()-1));
  let i=t.list.findIndex(p=>p[1]>now), next=i<0?['Fajr',tm.list[0][1]]:t.list[i];
  const mins=Math.round((next[1]-now)/6e4), cd=(mins>=60?Math.floor(mins/60)+' h ':'')+(mins%60)+' min';
  // tahajjud: last third of the night
  let mg=t.list[3][1],fj=tm.list[0][1]; if(now<t.list[0][1]){mg=ty.list[3][1];fj=t.list[0][1];}
  const third=new Date(fj-(fj-mg)/3), open=now>=third&&now<fj;
  let date='',hij=''; try{date=now.toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'});const pt={};new Intl.DateTimeFormat('en-u-ca-islamic-umalqura',{day:'numeric',month:'long',year:'numeric'}).formatToParts(now).forEach(x=>pt[x.type]=x.value);hij=pt.day+' '+pt.month+' '+String(pt.year).replace(/\D/g,'')+' AH';}catch(e){}
  const pos=i<0?100:Math.max(0,Math.min(100,i*25));
  el.innerHTML=`<div class="lp"><div class="lp__earth"></div>
  <div class="lp__bar"><span>${hm(now)}</span><span class="lp__icons"><svg viewBox="0 0 18 12" width="4.4cqw"><rect x="0" y="8" width="3" height="4" rx="1"/><rect x="5" y="5.5" width="3" height="6.5" rx="1"/><rect x="10" y="3" width="3" height="9" rx="1"/><rect x="15" y="0" width="3" height="12" rx="1"/></svg><svg viewBox="0 0 16 12" width="4.2cqw"><path d="M8 11.5l2.3-2.6a3.3 3.3 0 0 0-4.6 0z"/><path d="M3.6 6.9a6.2 6.2 0 0 1 8.8 0l-1.4 1.6a4.2 4.2 0 0 0-6 0z"/><path d="M1.2 4.3a9.6 9.6 0 0 1 13.6 0l-1.4 1.6a7.6 7.6 0 0 0-10.8 0z"/></svg><b class="lp__bat">64</b></span></div>
  <div class="lp__in"><div class="lp__av"></div><div class="lp__hi">Assalamu alaikum</div><div class="lp__name">Aden</div><div class="lp__date">${date}</div><div class="lp__hijri">${hij}</div>
  <div class="lp__next">NEXT · ${next[0].toUpperCase()}</div>
  <div class="lp__row"><div class="lp__big">${hm(next[1])}<small>${ap(next[1])}</small></div><div class="lp__in2">in ${cd}</div></div>
  <div class="lp__line"><b style="left:calc(${pos}% - 1.1cqw)"></b></div>
  <div class="lp__times">${t.list.map((p,k)=>`<div class="${k===i?'on':''}">${p[0]}<b>${hm(p[1])}</b><i></i></div>`).join('')}</div>
  <div class="lp__count">0 of 5 today · 🔥 0 days</div>
  <div class="lp__mf"><span>MAIN FEATURES</span><i></i></div>
  <div class="lp__feat"><div><em><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg></em>Prayer Times</div><div><em><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/></svg></em>Qibla</div><div><em><svg viewBox="0 0 24 24"><circle cx="12" cy="4" r="1.4"/><circle cx="16.5" cy="5.5" r="1.4"/><circle cx="18.8" cy="9.5" r="1.4"/><circle cx="7.5" cy="5.5" r="1.4"/><circle cx="5.2" cy="9.5" r="1.4"/><circle cx="6.5" cy="13.8" r="1.4"/><circle cx="17.5" cy="13.8" r="1.4"/><path d="M12 15v6M10 19h4"/></svg></em>Tasbih</div><div><em><svg viewBox="0 0 24 24"><path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-3 2-4 2-7 1 1 2 2 2 4 1-2 1-4 1-7z"/></svg></em>Prayer Streak</div></div>
  <div class="lp__card lp__card--t"><p>${open?'TAHAJJUD IS OPEN NOW':'TAHAJJUD OPENS AT '+hm(third)+' '+ap(third)}</p><h4>${hm(third)} ${ap(third)} — ${hm(fj)} ${ap(fj)}</h4><span>${open?'The last third of the night has begun.':'The last third of the night.'}</span><u><svg viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg></u></div>
  <div class="lp__card lp__card--a"><p>${now.getHours()<12?'MORNING':'EVENING'} ADHKAR</p><h5>${now.getHours()<12?'Begin your day with remembrance':'End your day with remembrance'}</h5><s>▶</s></div>
  <div class="lp__card lp__card--r"><p>CONTINUE READING</p><h5>Al-Mulk · Ayah 1</h5><q>ٱلْمُلْك</q></div>
  </div>
  <div class="lp__tabs"><span class="on"><svg viewBox="0 0 24 24" class="f"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/></svg>Home</span><span><svg viewBox="0 0 24 24"><path d="M3 5h6a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2H3zM21 5h-6a3 3 0 0 0-3 3v12a2 2 0 0 1 2-2h7z"/></svg>Qur’an</span><span><svg viewBox="0 0 24 24"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0 0 12 3z"/></svg>Soul</span><span><svg viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>Tahajjud</span></div></div>`;
}
const h24=d=>String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');
function share(){const now=new Date(),t=times(now),tm=times(new Date(now.getFullYear(),now.getMonth(),now.getDate()+1));
 const L=t.list,i=L.findIndex(p=>p[1]>now),nx=i<0?['Fajr',tm.list[0][1]]:L[i],m=Math.round((nx[1]-now)/6e4);
 window.LAYL_TIMES={fajr:h24(L[0][1]),rise:h24(t.rise),dhuhr:h24(L[1][1]),asr:h24(L[2][1]),maghrib:h24(L[3][1]),isha:h24(L[4][1]),next:nx[0],inText:'in '+(m>=60?Math.floor(m/60)+' h ':'')+(m%60)+' min'};
 const T=window.LAYL_TIMES,ids={fajr:T.fajr,dhuhr:T.dhuhr,asr:T.asr,maghrib:T.maghrib,isha:T.isha};
 for(const k in ids){const b=document.querySelector('#'+k+' .ch__time b'); if(b)b.textContent=ids[k];}}
share(); draw(); setInterval(()=>{share();draw();},15000);
})();
