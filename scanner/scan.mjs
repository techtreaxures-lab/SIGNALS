// Trading Office background scanner (GitHub Actions). Scans six markets on hourly candles from
// Yahoo Finance (no key needed), pushes new signals to your phone through ntfy, and writes
// scanner/latest.json for the app. It only sends signals. It never places trades.
import {readFileSync,writeFileSync,existsSync} from "node:fs";
const TOPIC=process.env.NTFY_TOPIC,BRIEF=process.env.BRIEF==="1";
const YH={XAUUSD:"GC=F",US30:"YM=F",NAS100:"NQ=F",GER30:"^GDAXI",BTCUSD:"BTC-USD",ETHUSD:"ETH-USD"};
const M15={sw:30,ex:60,tp:300,fr:2};
const fm=v=>v>=1000?v.toFixed(0):v.toFixed(2);
async function push(t,m){if(!TOPIC){console.log("NTFY_TOPIC missing:",t,m);return}
 const r=await fetch("https://ntfy.sh/"+TOPIC,{method:"POST",headers:{Title:t,Priority:"high",Tags:"chart_with_upwards_trend"},body:m});console.log("push",t,r.status)}
async function yahoo(sym){
 let err="";
 for(const host of ["query1","query2"]){
  try{
   const r=await fetch(`https://${host}.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?interval=60m&range=60d`,{headers:{"User-Agent":"Mozilla/5.0"}});
   if(!r.ok){err="HTTP "+r.status;continue}
   const j=await r.json(),R=j.chart&&j.chart.result&&j.chart.result[0];
   if(!R||!R.timestamp){err="no data";continue}
   const q=R.indicators.quote[0],now=Date.now()/1000,cs=[];
   R.timestamp.forEach((t,i)=>{
    if(q.open[i]==null||q.high[i]==null||q.low[i]==null||q.close[i]==null||t+3600>now)return;
    cs.push({d:new Date(t*1000).toISOString().slice(0,16),o:q.open[i],h:q.high[i],l:q.low[i],c:q.close[i]})});
   if(cs.length>=200)return cs.slice(-500);
   err="too few candles ("+cs.length+")";
  }catch(e){err=e.message}
 }
 throw new Error(err)}
function smc(cs,P){P=P||{sw:10,ex:20,tp:120,fr:3};
 const n=cs.length,L=3,at=[];let a=0;
 for(let i=0;i<n;i++){const t=i?Math.max(cs[i].h-cs[i].l,Math.abs(cs[i].h-cs[i-1].c),Math.abs(cs[i].l-cs[i-1].c)):cs[0].h-cs[0].l;a=i?(a*13+t)/14:t;at.push(a)}
 const isH=j=>{for(let k=1;k<=L;k++)if(cs[j-k].h>=cs[j].h||cs[j+k].h>cs[j].h)return false;return true},
 isL=j=>{for(let k=1;k<=L;k++)if(cs[j-k].l<=cs[j].l||cs[j+k].l<cs[j].l)return false;return true},
 zone=(i,d,z0,z1)=>cs[i].l<=z1&&cs[i].h>=z0&&(d>0?cs[i].c>=z0:cs[i].c<=z1),
 uns=(d,ix,p,i)=>{for(let k=ix+1;k<=i;k++)if(d>0?cs[k].h>p:cs[k].l<p)return false;return true},
 candle=(i,d)=>{const x=cs[i],p=cs[i-1],r=x.h-x.l;if(r<=0)return false;const b=Math.abs(x.c-x.o),u=x.h-Math.max(x.o,x.c),w=Math.min(x.o,x.c)-x.l;
  return d>0?((x.c>x.o&&p.c<p.o&&x.c>=p.o&&x.o<=p.c)||(w>=2*b&&w>=.5*r)||(b<=.15*r&&w>1.5*u)):((x.c<x.o&&p.c>p.o&&x.c<=p.o&&x.o>=p.c)||(u>=2*b&&u>=.5*r)||(b<=.15*r&&u>1.5*w))};
 let hi=null,lo=null,bu=-1,be=-1,lg=null,sh=null,mt=0,sw=[],hh=[0,0],ll=[0,0],hc=0,lc=0,sig=null;
 const tA=()=>hc>=2&&lc>=2?(hh[1]>hh[0]&&ll[1]>ll[0]?1:hh[1]<hh[0]&&ll[1]<ll[0]?-1:0):0;
 const mkS=(d,s0,bos,ch)=>{let piv=d>0?cs[s0].l:cs[s0].h,ext=d>0?cs[s0].h:cs[s0].l,pi=s0;
  for(let k=s0;k<=bos;k++){if(d>0){if(cs[k].l<piv){piv=cs[k].l;pi=k}ext=Math.max(ext,cs[k].h)}else{if(cs[k].h>piv){piv=cs[k].h;pi=k}ext=Math.min(ext,cs[k].l)}}
  let ob=null;for(let k=Math.min(pi+1,bos);k>=Math.max(pi-5,0);k--){if(d>0?cs[k].c<cs[k].o:cs[k].c>cs[k].o){ob=[cs[k].l,cs[k].h];break}}
  return{d,sw:s0,bos,piv,ext,ob,ch}};
 const tryS=(s,i)=>{
  if(i<=s.bos)return 0;const d=s.d,c=cs[i].c;
  if((c-s.piv)*d<0||i-s.bos>P.ex)return -1;
  s.ext=d>0?Math.max(s.ext,cs[i-1].h):Math.min(s.ext,cs[i-1].l);
  const R=Math.abs(s.ext-s.piv);if(R<=0)return 0;
  const g1=s.ext-d*.5*R,g2=s.ext-d*.786*R,gp=c>=Math.min(g1,g2)&&c<=Math.max(g1,g2),ob=!!s.ob&&zone(i,d,s.ob[0],s.ob[1]);
  let fv=false;
  for(let k=s.sw;k+2<i&&!fv;k++){let z0,z1;
   if(d>0){if(!(cs[k+2].l>cs[k].h))continue;z0=cs[k].h;z1=cs[k+2].l}else{if(!(cs[k+2].h<cs[k].l))continue;z0=cs[k+2].h;z1=cs[k].l}
   let f=false;for(let m=k+3;m<i;m++)if(d>0?cs[m].l<z0:cs[m].h>z1){f=true;break}
   if(!f&&zone(i,d,z0,z1))fv=true}
  if(!(gp||fv||ob))return 0;
  const tf=tA()===d,ca=candle(i,d),conf=(tf?1:0)+(gp?1:0)+(fv?1:0)+(ob?1:0)+(ca?1:0);
  if(conf<2)return 0;
  const sl=s.piv-d*.25*at[i],risk=Math.abs(c-sl);if(risk<=0||risk>6*at[i])return 0;
  let tp=0;for(let q=sw.length-1;q>=0;q--){const w=sw[q];if(i-w.i>P.tp)break;
   if(d>0&&w.h&&w.p>=c+1.5*risk&&uns(1,w.i,w.p,i)&&(!tp||w.p<tp))tp=w.p;
   if(d<0&&!w.h&&w.p<=c-1.5*risk&&uns(-1,w.i,w.p,i)&&(!tp||w.p>tp))tp=w.p}
  if(!tp)tp=c+d*2*risk;
  return{d,entry:c,sl,tp,conf,flags:{tf,gp,fv,ob,ca,ch:s.ch},bar:i,rr:Math.abs(tp-c)/risk}};
 for(let i=2*L;i<n;i++){
  const j=i-L,c=cs[i].c;
  if(isH(j)){hi=cs[j].h;sw.push({i:j,p:hi,h:1});hh=[hh[1],hi];hc++}
  if(isL(j)){lo=cs[j].l;sw.push({i:j,p:lo,h:0});ll=[ll[1],lo];lc++}
  if(lo!==null&&cs[i].l<lo&&c>lo){bu=i;lo=null}
  if(hi!==null&&cs[i].h>hi&&c<hi){be=i;hi=null}
  if(hi!==null&&c>hi){hi=null;const ch=mt===-1;mt=1;if(bu>=0&&i-bu<=P.sw)lg=mkS(1,bu,i,ch);sh=null;be=-1}
  else if(lo!==null&&c<lo){lo=null;const ch=mt===1;mt=-1;if(be>=0&&i-be<=P.sw)sh=mkS(-1,be,i,ch);lg=null;bu=-1}
  if(lg){const r=tryS(lg,i);if(r===-1)lg=null;else if(r){if(i>=n-P.fr)sig=r;lg=null}}
  if(sh){const r=tryS(sh,i);if(r===-1)sh=null;else if(r){if(i>=n-P.fr)sig=r;sh=null}}
 }
 let note;
 if(sig)note=(sig.d>0?"BUY":"SELL")+" signal, "+sig.conf+" of 5";
 else if(lg)note="Swept a low, broke up, waiting for a pullback";
 else if(sh)note="Swept a high, broke down, waiting for a pullback";
 else if(bu>=0&&n-1-bu<=P.sw)note="Swept a low, waiting for a break up";
 else if(be>=0&&n-1-be<=P.sw)note="Swept a high, waiting for a break down";
 else note=mt>0?"Uptrend, no setup yet":mt<0?"Downtrend, no setup yet":"No setup yet";
 return{sig,note,mt}}

const SF="scanner/state.json";
const seen=existsSync(SF)?JSON.parse(readFileSync(SF,"utf8")):{};
const lines=[],fresh=[],mkts=[];
for(const x of Object.keys(YH)){
 let cs;
 try{cs=await yahoo(YH[x])}
 catch(e){console.log(x,"Yahoo failed:",e.message);lines.push(x+": no data ("+e.message+")");continue}
 const o=smc(cs,H1),last=cs[cs.length-1],src="Yahoo "+YH[x];
 lines.push(x+" (1H): "+o.note+" ("+fm(last.c)+")");console.log(x,"1H",o.note);
 mkts.push({x,src,tf:"1H",price:last.c,t:last.d,o});
 if(o.sig){const id=x+cs[o.sig.bar].d+o.sig.d;if(!seen[id]){seen[id]=1;fresh.push({x,src,g:o.sig})}}
}
for(const {x,src,g} of fresh)
 await push(x+" "+(g.d>0?"BUY":"SELL")+" signal (1H)","Entry "+fm(g.entry)+", stop "+fm(g.sl)+", target "+fm(g.tp)+" ("+g.rr.toFixed(1)+"R), "+g.conf+" of 5 confirmations. 1H candles via "+src+". Signal only, you place the trade.");
if(BRIEF)await push("Scan test",lines.join("\n"));
if(mkts.length)writeFileSync("scanner/latest.json",JSON.stringify({updated:new Date().toISOString(),markets:mkts}));
writeFileSync(SF,JSON.stringify(Object.fromEntries(Object.entries(seen).slice(-200))));
