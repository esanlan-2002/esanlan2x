import { candles } from "./data.js";
import { decide, targetForDecision } from "./racer.js";
const asset = process.argv[2] ?? "BTC";
const all = await candles(asset, "4h", 120);
let equity=1, peak=1, dd=0, held=0, changes=0;
for(let i=119;i<all.length-1;i++) {
  const d=await decide({asset,interval:"4h",candles:all.slice(i-119,i+1)});
  const next=targetForDecision(d) ?? held;
  const fee=Math.abs(next-held)*0.0005;
  if(next!==held) changes++;
  held=next;
  equity*=1-fee;
  equity*=1+held*(all[i+1].c/all[i+1].o-1);
  peak=Math.max(peak,equity); dd=Math.max(dd,1-equity/peak);
}
console.log(JSON.stringify({asset,changes,returnPct:(equity-1)*100,maxDrawdownPct:dd*100,candles:all.length}));
