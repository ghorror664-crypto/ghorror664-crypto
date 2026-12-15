// Allocate whole tiles using largest remainders, keeping the total exactly 100.
export function languageShares(sizes) {
  const values = Object.entries(sizes).filter(([,n])=>n>0).sort((a,b)=>b[1]-a[1]);
  if (values.length>6)
    values.splice(5,Infinity,['Other',values.slice(5).reduce((n,[,v])=>n+v,0)]);
  const total = values.reduce((n,[,v])=>n+v,0);
  const rows = values.map(([name,v])=>{
    const share = v*100/total;
    return {name, count:Math.floor(share), fraction:share%1};
  });
  const left = 100-rows.reduce((n,r)=>n+r.count,0);
  for (const r of [...rows].sort((a,b)=>b.fraction-a.fraction).slice(0,left)) r.count++;
  return rows.filter(r=>r.count);
}

export function streaks(days) {
  let best=[], run=[], current=[];
  for (let i=0; i<days.length; i++) {
    const [date,n]=days[i];
    if (i>0 && Date.parse(date)-Date.parse(days[i-1][0])!==86400000) run=[];
    if (n>0) {
      run.push(date);
      if (run.length>best.length) best=run.slice();
    } else run=[];
    // Don't break a streak before the current calendar day is over.
    if (i===days.length-2 || (i===days.length-1 && n)) current=run.slice();
  }
  return {best,current};
}
