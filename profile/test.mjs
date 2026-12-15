import test from 'node:test';
import assert from 'node:assert/strict';
import { languageShares, streaks } from './metrics.mjs';
import { collect } from './fetch.mjs';

test('a tile is a percentage point, including ties and small languages',()=>{
  assert.deepEqual(languageShares({a:1,b:1,c:1}).map(r=>r.count),[34,33,33]);
  assert.deepEqual(languageShares({}),[]);
  const rows=languageShares({a:70,b:11,c:8,d:4,e:3,f:2,g:2});
  assert.equal(rows.at(-1).name,'Other');
  assert.equal(rows.reduce((s,r)=>s+r.count,0),100);
});
test('calendar includes the last unfinished day only when active',()=>{
  const d=[['2026-01-01',1],['2026-01-02',1],['2026-01-03',0]];
  assert.deepEqual(streaks(d),{best:['2026-01-01','2026-01-02'],current:['2026-01-01','2026-01-02']});
  assert.deepEqual(streaks([...d,['2026-01-04',0]]).current,[]);
  assert.equal(streaks([...d,['2026-01-04',1]]).current.length,1);
  assert.equal(streaks([d[0],['2026-01-05',1]]).best.length,1);
});
test('GraphQL pagination aggregates language bytes and stars once per repository',async()=>{
  const result=await collect('example',async (_,v)=>({user:{
    followers:{totalCount:0},
    contributionsCollection:{totalCommitContributions:1,totalPullRequestContributions:0,
      totalIssueContributions:0,contributionCalendar:{totalContributions:1,
        weeks:[{contributionDays:[{date:'2026-01-01',contributionCount:1}]}]}},
    repositories:{totalCount:2,pageInfo:{hasNextPage:!v.after,endCursor:'second'},
      nodes:[{stargazerCount:1,languages:{edges:[{node:{name:'CSS'},size:10}]}}]}
  }}));
  assert.equal(result.total,1);
  assert.equal(result.stars,2);
  assert.deepEqual(result.languages,{CSS:20});
});
