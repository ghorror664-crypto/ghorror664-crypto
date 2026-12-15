import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import * as icons from 'simple-icons';
import subsetFont from 'subset-font';
import { languageShares, streaks } from './metrics.mjs';

const path = name => new URL(name, import.meta.url);
const read = async name => JSON.parse(await readFile(path(name),'utf8'));
const conf = await read('config.json');
const stats = await read('data/github.json').catch(err=>{
  if (err.code!=='ENOENT') throw err;
  console.warn('Preview only. Showing clearly marked sample cards.');
  const days=Array.from({length:365},(_,i)=>[
    new Date(Date.UTC(2025,0,i+1)).toISOString().slice(0,10), (i*19%7)%4
  ]);
  return {sample:true,commits:120,prs:11,issues:7,stars:20,repos:10,days,
    total:days.reduce((s,[,n])=>s+n,0), languages:{JavaScript:40,Python:35,CSS:25}};
});
if (!stats.sample && stats.login!==conf.username) throw Error('Data belongs to another user');
const root='https://github.com/'+conf.username;
const raw='https://raw.githubusercontent.com/'+conf.username+'/'+conf.username+'/main/profile/cards/';
const font = await readFile(path('../node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-600-normal.woff2'));
const fonts = new Map();
const profile = new Map();
const photo = sharp(path(conf.avatar.file).pathname).rotate();
if (conf.avatar.crop) {
  const [left,top,width,height]=conf.avatar.crop;
  photo.extract({left,top,width,height});
}
const pixels = await photo.flatten({background:'#fff'}).resize(40,40).greyscale().raw().toBuffer();
const boards = {
  light:{bg:'#FBF3EC',edge:'#EAD3CC',ink:'#1E0B0C',dim:'#7A5E5A',accent:'#B31016',
    ramp:['#F1E2DD','#F7C6BF','#F08A80','#E1141A','#9A0B10'],
    avatar:['#F1E2DD','#F7C6BF','#F4A398','#F08A80','#E9514C','#E1141A','#9A0B10'],
    languages:['#9A0B10','#E1141A','#F08A80','#773143','#C36753','#F7C6BF']},
  dark:{bg:'#140A0B',edge:'#2E1A1C',ink:'#FBF3EC',dim:'#A98F8B',accent:'#FF5A5E',
    ramp:['#24100F','#5A0D12','#9A1218','#E1141A','#FF5A5E'],
    avatar:['#24100F','#470F14','#6E1015','#9A1218','#E1141A','#FF5A5E','#FFADA2'],
    languages:['#FF5A5E','#E1141A','#FFABA3','#A9466A','#D57A54','#84272B']}
};
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const range=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const num=x=>Number(x.toFixed(2));
const fmt=n=>n.toLocaleString('en-US');
const date=iso=>new Date(iso+'T12:00:00Z');
const month=iso=>date(iso).toLocaleString('en-US',{month:'short',timeZone:'UTC'});
const day=iso=>date(iso).getUTCDate();
const short=iso=>month(iso)+' '+day(iso);
const stamp=iso=>month(iso)+' '+iso.slice(0,4);
const span=ds=>ds.length ? short(ds[0])+(ds.length>1?' - '+short(ds.at(-1)):''):'';
const hash=s=>createHash('sha1').update(s).digest('hex').slice(0,7);
const keyframes=`
@keyframes pop{0%,2%{opacity:0;transform:scale(.38)}6%{opacity:1;transform:scale(1.06)}9%,82%{opacity:1;transform:scale(1)}90%,100%{opacity:0;transform:scale(.38)}}
@keyframes graph{0%,3%{opacity:.35;transform:scale(.85)}8%,82%{opacity:1;transform:scale(1)}91%,100%{opacity:.35;transform:scale(.85)}}
@keyframes fade{0%,2%{opacity:0;transform:translateY(7px)}7%,83%{opacity:1;transform:translateY(0)}91%,100%{opacity:0;transform:translateY(-4px)}}
@keyframes flip{0%,1%{opacity:0;transform:perspective(400px) rotateY(-90deg)}8%,82%{opacity:1;transform:perspective(400px) rotateY(0deg)}90%,100%{opacity:0;transform:perspective(400px) rotateY(90deg)}}
@keyframes drop{0%,2%{opacity:0;transform:translateY(-26px)}6%{opacity:1;transform:translateY(3px)}8%,82%{opacity:1;transform:translateY(0)}92%,100%{opacity:0;transform:translateY(10px)}}
@keyframes line{0%{transform:scaleY(0)}12%,82%{transform:scaleY(1)}92%,100%{transform:scaleY(0)}}
@keyframes sweep{0%,11%{opacity:0;transform:translateX(-140px)}13%,23%{opacity:.6}26%,100%{opacity:0;transform:translateX(1050px)}}
@keyframes noise{0%,3%{opacity:.78}10%,83%{opacity:0}93%,100%{opacity:.78}}
@keyframes flash{0%,6%{opacity:0;transform:scale(.2)}10%{opacity:1;transform:scale(1.35)}14%,82%{opacity:1;transform:scale(1)}90%,100%{opacity:0;transform:scale(.3)}}
@media (prefers-reduced-motion:reduce){.a{animation:none!important}}
`;
function motion(name,delay=0){
  return ` class="a" style="animation-name:${name};animation-delay:${Math.round(delay*1000)-3700}ms"`;
}
const group=(body,name='fade',delay=0)=>`<g${motion(name,delay)}>${body}</g>`;
const rect=(x,y,w,h,fill,r=4,extra='')=>`<rect x="${num(x)}" y="${num(y)}" width="${num(w)}" height="${num(h)}" rx="${r}" fill="${fill}"${extra}/>`;
const sq=(x,y,w,fill,extra='',r=3)=>rect(x,y,w,w,fill,r,extra);
const translate=(x,y,body)=>`<g transform="translate(${num(x)} ${num(y)})">${body}</g>`;
const lineIcons={
  race:'M4 21V4l5-1 6 2 5-1v11l-5 1-6-2-5 1M9 3v11m6-9v11M4 9l5-1 6 2 5-1',
  chat:'M3 4h18v13H10l-6 4V4m4 5h8m-8 4h5',
  palette:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  pin:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0zM15 10a3 3 0 1 0-6 0 3 3 0 0 0 6 0',
  arrow:'M5 19 19 5M5 5h14v14',
  mail:'M2 5h20v14H2zM2 6l10 7 10-7',
  Linkedin:'M4 9v11M4 4v.5M10 9v11m0-7c3-6 10-6 10 1v6',
  repo:'M5 19V5a2 2 0 0 1 2-2h12v18H7a2 2 0 0 1 0-4h12M9 7h6'
};
function icon(key,x,y,size,color){
  const shape=icons['si'+key];
  if (!shape && !lineIcons[key]) throw Error('Missing icon '+key);
  const path=shape?`<path d="${shape.path}" fill="${color}"/>`:
    `<path d="${lineIcons[key]}" stroke="${color}" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
  return translate(x,y,`<g transform="scale(${size/24})">${path}</g>`);
}

async function card(key,w,h,title,render,dynamic=false) {
  const label = (dynamic && stats.sample?'Sample data · ':'')+title;
  profile.set(key,label);
  for (const [mode,c] of Object.entries(boards)) {
    let glyphs='';
    const t=(x,y,s,size=28,color=c.ink,anchor='start',extra='')=>{
      glyphs+=s;
      return `<text x="${num(x)}" y="${num(y)}" font-size="${size}" textLength="${num([...String(s)].length*size*.6)}" lengthAdjust="spacingAndGlyphs" text-anchor="${anchor}" fill="${color}"${extra}>${esc(s)}</text>`;
    };
    const heading=(s,x=42,y=61,size=34)=>range(4,i=>sq(x+16*(i%2),y-26+16*Math.floor(i/2),13,c.ramp[[3,2,1,4][i]],motion('pop',i*.08),3))+t(x+46,y,s,size);
    const content=render(c,t,heading)+(dynamic && stats.sample?t(w-25,32,'Sample data',19,c.accent,'end'):'');
    const chars=[...new Set(glyphs)].sort().join('');
    if (!fonts.has(chars))
      fonts.set(chars,(await subsetFont(font,chars,{targetFormat:'woff2'})).toString('base64'));
    const styles=keyframes.split('\n').filter(s=>!s.startsWith('@keyframes')||content.includes('animation-name:'+s.split(' ')[1].split('{')[0]+';')).join('\n');
    const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}">
<title>${esc(label)}</title>
<style>
/* JetBrains Mono subset, SIL OFL 1.1. See profile/OFL.txt */
@font-face{font-family:JB;src:url(data:font/woff2;base64,${fonts.get(chars)}) format("woff2");font-weight:600}
text{font-family:JB,monospace;font-weight:600;font-variant-ligatures:none}
.a{transform-box:fill-box;transform-origin:center;animation-duration:12s;animation-iteration-count:infinite;animation-fill-mode:both;animation-timing-function:ease-in-out}
${styles}</style>
${rect(1,1,w-2,h-2,c.bg,24,` stroke="${c.edge}" stroke-width="2"`)}
${content}
</svg>\n`;
    await writeFile(path('cards/'+key+'-'+mode+'.svg'),svg);
  }
}
await mkdir(path('cards/'),{recursive:true});

// Seven rows per letter, five bits per row. The extra column separates letters.
const alphabet={
  A:[14,17,17,31,17,17,17], B:[30,17,17,30,17,17,30], C:[15,16,16,16,16,16,15],
  D:[30,17,17,17,17,17,30], E:[31,16,16,30,16,16,31], F:[31,16,16,30,16,16,16],
  G:[15,16,16,23,17,17,15], H:[17,17,17,31,17,17,17], I:[31,4,4,4,4,4,31],
  J:[7,2,2,2,2,18,12], K:[17,18,20,24,20,18,17], L:[16,16,16,16,16,16,31],
  M:[17,27,21,21,17,17,17], N:[17,25,25,21,19,19,17], O:[14,17,17,17,17,17,14],
  P:[30,17,17,30,16,16,16], Q:[14,17,17,17,21,18,13], R:[30,17,17,30,20,18,17],
  S:[15,16,16,14,1,1,30], T:[31,4,4,4,4,4,4], U:[17,17,17,17,17,17,14],
  V:[17,17,17,17,17,10,4], W:[17,17,17,21,21,21,10], X:[17,17,10,4,10,17,17],
  Y:[17,17,10,4,4,4,4], Z:[31,1,2,4,8,16,31], ' ':[0,0,0,0,0,0,0]
};
await card('header',1280,420,`${conf.name} · ${conf.role} · ${conf.location} · ${conf.status}`,(c,t)=>{
  const avatar=range(40,x=>group(range(40,y=>{
    const v=pixels[40*y+x]/255;
    const intensity=conf.avatar.background==='dark'?v:1-v;
    const shade=Math.max(0,Math.min(6,Math.round((intensity-.075)*7.2)));
    return sq(x*8.8,y*8.8,7.6,c.avatar[shade],'',1.65);
  }),'graph',Math.abs(20-x)*.036));
  const name=conf.name.toUpperCase(), n=name.length*6-1, step=808/n;
  let noise='',tiles='',cutout='',base='';
  for(let x=0;x<n;x++){
    let col='',rcol='';
    for(let y=0;y<7;y++){
      const block=fill=>sq(x*step,y*step,step-2.7,fill,'',3.4);
      const k=parseInt(hash(x+','+y).slice(0,3),16)%10;
      base+=block(c.ramp[0]);
      if(k<6) rcol+=block(c.ramp[k%4+1]);
      if(alphabet[name[Math.floor(x/6)]][y] & (16>>(x%6))) {
        col+=block(c.ramp[y<2?4:3]); cutout+=block('#fff');
      }
    }
    noise+='<g opacity="0"'+motion('noise',x*.017)+'>'+rcol+'</g>';
    tiles+=group(col,'pop',.35+x*.021);
  }
  const sweep=`<defs><clipPath id="letters">${cutout}</clipPath><linearGradient id="shine"><stop stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><g clip-path="url(#letters)">${rect(0,0,130,180,'url(#shine)',0,' opacity="0"'+motion('sweep'))}</g>`;
  return translate(34,34,avatar)+t(431,72,'@'+conf.username,28,c.dim)
    +rect(985,34,250,54,c.ramp[0],27)+sq(1008,53,16,c.accent,'',5)+t(1040,70,conf.status.toUpperCase(),24,c.accent)
    +translate(431,121,base+noise+tiles+sweep)
    +group(t(431,319,conf.role,35)+icon('pin',430,344,31,c.accent)+t(476,370,conf.location,28,c.dim),'fade',.48);
});

await card('about',1280,340,conf.about.map(([s,d])=>s+' ('+d+')').join('. '),(c,t)=>{
  let rows='';
  conf.about.forEach(([s,d],i)=>{
    const y=135+i*55;
    rows+=group(sq(53,y-18,19,i?c.ramp[2]:c.accent,` stroke="${c.bg}" stroke-width="4"`,4)
      +t(100,y,hash(s),26,c.accent)+t(250,y,s,28)
      +(i?'':t(287+s.length*16.8,y,'(HEAD -> main)',24,c.accent))
      +t(1235,y,d,25,c.dim,'end'),'fade',.18+i*.32);
  });
  return t(45,63,'$',35,c.accent)+t(85,63,'git log --graph',34)+t(1234,61,'ABOUT ME',23,c.dim,'end')
    +rect(45,88,1190,2,c.edge,0)
    +rect(60,126,5,165,c.ramp[2],2,' class="a" style="animation-name:line;animation-delay:-3700ms;transform-origin:top"')+rows;
});

await card('stack',1280,108+151*Math.ceil(conf.tools.length/8),'Tools · '+conf.tools.map(([n])=>n).join(', '),(c,t,H)=>
  H('Tech stack')+conf.tools.map(([label,key],i)=>{
    const x=43+i%8*151, y=91+Math.floor(i/8)*151;
    return group(sq(x,y,135,c.ramp[0],'',15)+icon(key,x+39,y+19,57,c.accent)
      +t(x+67.5,y+112,label,Math.min(23,Math.floor(204/label.length)),c.ink,'middle'),'flip',i*.12);
  }).join(''));

const metrics=[['Commits',stats.commits],['PRs',stats.prs],['Issues',stats.issues],['Stars',stats.stars],['Repos',stats.repos]];
const last=stats.days.at(-1)[0], first=stats.days[0][0];
await card('stats',630,414,'Public GitHub stats as of '+last+' · '+metrics.map(([k,n])=>k+' '+n).join(', '),(c,t,H)=>{
  const max=Math.max(1,...metrics.map(([,n])=>n));
  let out=H('GitHub stats',32,57,32);
  const height=9;
  metrics.forEach(([label,value],i)=>{
    const cx=79+i*118;
    const level=value?Math.max(1,Math.round(height*Math.log1p(value)/Math.log1p(max))):0;
    out+=range(height,j=>rect(cx-34,298-21*j,68,16,c.ramp[0],3));
    out+=range(level,j=>group(range(4,k=>sq(cx-34+18*k,298-21*j,15,c.ramp[j===level-1?4:3],'',3)),'drop',i*.18+j*.08));
    out+=group(t(cx,300-21*level,fmt(value),29,value?c.ink:c.dim,'middle'),'fade',.45+i*.18+level*.08)
      +t(cx,348,label,23,c.ink,'middle');
  });
  return out+t(315,389,'12 months to '+short(last)+', '+last.slice(0,4),20,c.dim,'middle');
},true);

const shares=languageShares(stats.languages);
await card('languages',630,414,'Share of code by size on '+last+' · '+shares.map(r=>r.name+' '+r.count+'%').join(', '),(c,t,H)=>{
  let out=H('Languages',32,57,32), n=0;
  const gap=Math.min(51,260/Math.max(1,shares.length-1));
  shares.forEach(({name,count},i)=>{
    const y=239-(shares.length-1)*gap/2+i*gap;
    const color=c.languages[i];
    out+=range(count,()=>{
      const j=n++;
      return sq(33+j%10*28.6,92+Math.floor(j/10)*28.6,24.5,color,motion('pop',j*.014),4);
    });
    out+=group(sq(345,y-16,18,color,'',4)
      +t(377,y,name,Math.min(23,Math.floor(234/name.length)),c.ink)
      +t(600,y,count+'%',23,c.dim,'end'),'fade',i*.14);
  });
  return out+(n?'':t(33,216,'No public code yet',26,c.dim));
},true);

const {best,current}=streaks(stats.days);
await card('streak',1280,322,`${stats.total} contributions · Current streak ${current.length} days · Longest ${best.length} days ${span(best)} · ${stamp(first)} to ${stamp(last)}`,(c,t,H)=>{
  let out=H('Contributions')+t(893,60,stamp(first)+' - '+short(last)+', '+last.slice(0,4),24,c.dim,'end');
  const offset=date(first).getUTCDay(), columns=Math.ceil((offset+stats.days.length)/7);
  const dx=797/columns, max=Math.max(1,...stats.days.map(([,n])=>n));
  let prev=-4;
  for(let i=0;i<stats.days.length;i++){
    const [iso,count]=stats.days[i], col=Math.floor((i+offset)/7), row=(i+offset)%7;
    const x=96+col*dx, y=122+row*17;
    if(day(iso)===1 && col-prev>=3 && col<columns-1) {
      prev=col; out+=t(x,106,month(iso),19,c.dim);
    }
    if(col===1 && row%2) out+=t(42,y+13,['','Mon','','Wed','','Fri',''][row],19,c.dim);
    const level=count?Math.max(1,Math.ceil(4*Math.sqrt(count/max))):0;
    out+=sq(x,y,dx-2.3,c.ramp[level],motion('graph',col*.019+row*.023),2.5);
    const pos=best.indexOf(iso);
    if(pos>=0) out+=sq(x-1,y-1,dx-.3,c.ramp[4],motion('flash',1.02+1.3*pos/best.length)+` stroke="${c.ink}" stroke-width="1.5"`,2.5);
  }
  out+=sq(43,268,16,c.ramp[4],` stroke="${c.ink}" stroke-width="1.5"`,3)
    +t(74,283,best.length?'Best run · '+span(best):'Best run',22,c.dim)
    +t(676,282,'Less',20,c.dim)+range(5,i=>sq(739+21*i,266,17,c.ramp[i]))+t(853,282,'More',20,c.dim);
  out+=rect(934,36,2,246,c.edge,0);
  return out+[['Total',stats.total],['Current',current.length],['Longest',best.length]].map(([label,n],i)=>{
    const y=75+85*i;
    const detail=i===0?'contributions':n===1?'day':'days';
    return group(t(975,y,label,25,c.dim)+t(1233,y,fmt(n),33,c.ink,'end')
      +t(1233,y+30,i===1&&n?span(current):detail,20,c.dim,'end'),'fade',.2+i*.26);
  }).join('');
},true);

await card('projects',1280,100,'Selected projects · Open a card to see its repository',(c,t,H)=>
  H('Selected projects')+t(1233,59,'OPEN REPOSITORY',23,c.dim,'end')+icon('arrow',973,37,26,c.accent));

function wrap(s,n){
  const lines=[''];
  for(const word of s.split(' ')){
    const next=(lines.at(-1)+' '+word).trim();
    if(next.length>n) lines.push(word);
    else lines[lines.length-1]=next;
  }
  return lines;
}
const dots={Python:'#3572A5',TypeScript:'#3178C6',JavaScript:'#E7BC22'};
for(const [i,project] of conf.projects.entries()){
  const {repo,summary,language,tags}=project;
  await card('project-'+i,630,293,repo+' · '+summary+' '+[language,...tags].join(', '),(c,t)=>{
    let out=group(icon('repo',29,36,36,c.accent)+t(81,66,repo,37)+icon('arrow',559,33,39,c.accent),'fade',.15);
    const lines=wrap(summary,36);
    if(lines.length>3) throw Error('Please shorten '+repo);
    out+=group(lines.map((s,j)=>t(34,119+j*35,s,26,c.dim)).join(''),'fade',.35);
    out+=rect(34,208,562,2,c.edge,0)+`<circle cx="43" cy="249" r="9" fill="${dots[language]||c.accent}"/>`+t(65,257,language,23);
    let right=597;
    [...tags].reverse().forEach((label,j)=>{
      const w=label.length*12.6+28;
      right-=w;
      out+=group(rect(right,228,w,42,c.ramp[0],9)+t(right+w/2,256,label,21,c.accent,'middle'),'pop',.54+j*.14);
      right-=10;
    });
    return out;
  });
}
for(const [i,[label,key]] of conf.links.entries()){
  await card('link-'+i,300,94,label,(c,t)=>{
    const size=Math.min(30,Math.floor(310/label.length)), x=(300-label.length*size*.6-57)/2;
    return group(icon(key,x,27,40,c.accent)+t(x+56,47+size*.345,label,size),'flip',i*.11);
  });
}
await card('footer',1280,128,'git push origin main · Everything up-to-date',(c,t)=>
  t(42,74,'$',30,c.accent)+t(80,74,'git push origin main',28)
  +range(24,i=>sq(464+16*i,58,13,c.ramp[0])+sq(464+16*i,58,13,c.ramp[i%6===5?4:3],motion('pop',.055*i)))
  +group(t(1235,74,'Everything up-to-date',27,c.dim,'end'),'fade',1.52));

const pic=(key,width=100,url='')=>{
  const block=`<picture>
    <source media="(prefers-color-scheme: dark)" srcset="${raw}${key}-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="${raw}${key}-light.svg">
    <img width="${width}%" src="./profile/cards/${key}-light.svg" alt="${esc(profile.get(key))}">
  </picture>`;
  return url?`<a href="${esc(url)}">${block}</a>`:block;
};
const row=(...cards)=>'<p align="center">\n  '+cards.join('\n  ')+'\n</p>';
const project=i=>pic('project-'+i,49,root+'/'+conf.projects[i].repo);
const nav=[`<a href="${esc(conf.contact.url)}">${esc(conf.contact.label)}</a>`];
nav.push(`<a href="${root}/${conf.username}/blob/main/README.uz.md">O‘zbekcha</a>`);
const content=[
  row(pic('header')),row(nav.join(' &nbsp; · &nbsp; ')),row(pic('about')),row(pic('stack')),
  row(pic('stats',49),pic('languages',49)),row(pic('streak')),
  row(pic('projects')),row(project(0),project(1)),row(project(2),project(3)),
  row(...conf.links.map(([, ,url],i)=>pic('link-'+i,23,url))),row(pic('footer'))
].join('\n\n')+'\n';

await writeFile(path('../README.md'),content);
await mkdir(path('data/'),{recursive:true});
const preview=content.replaceAll(raw,'../cards/').replaceAll('./profile/cards/','../cards/');
await writeFile(path('data/preview.html'),`<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(conf.name)} · GitHub</title>
<style>body{max-width:860px;margin:12px auto;padding:0 12px;background:#fff;font:16px/1.5 system-ui}p{margin:0 0 12px}a{color:#0969da}img{vertical-align:middle;max-width:100%}@media(prefers-color-scheme:dark){body{background:#0d1117;color:#eee}a{color:#58a6ff}}</style>
<body>${preview}</body></html>`);
console.log('Rendered',profile.size*2,'SVGs. Open profile/data/preview.html to preview.');

