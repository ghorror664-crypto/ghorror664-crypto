import { mkdir, readFile, writeFile, rename } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const here = name => new URL(name, import.meta.url);
const query = `query Profile($login:String!,$after:String) {
  user(login:$login) {
    followers { totalCount }
    contributionsCollection {
      totalCommitContributions totalPullRequestContributions totalIssueContributions
      contributionCalendar {
        totalContributions weeks {
          contributionDays { date contributionCount }
        }
      }
    }
    repositories(first:100,after:$after,ownerAffiliations:[OWNER],privacy:PUBLIC,isFork:false) {
      totalCount pageInfo { hasNextPage endCursor }
      nodes {
        stargazerCount
        languages(first:100,orderBy:{field:SIZE,direction:DESC}) {
          edges { size node { name } }
        }
      }
    }
  }
}`;

export async function collect(login, request) {
  let after = null, result;
  const languages = {};
  do {
    const {user} = await request(query, {login, after});
    const {repositories:repos, contributionsCollection:c} = user;
    const calendar = c.contributionCalendar;
    result ??= {
      login, commits:c.totalCommitContributions, prs:c.totalPullRequestContributions,
      issues:c.totalIssueContributions, stars:0, repos:repos.totalCount,
      followers:user.followers.totalCount, languages, total:calendar.totalContributions,
      days:calendar.weeks.flatMap(w=>w.contributionDays.map(d=>[d.date,d.contributionCount]))
    };
    for (const repo of repos.nodes) {
      result.stars += repo.stargazerCount;
      for (const {node,size} of repo.languages.edges)
        languages[node.name] = (languages[node.name] || 0) + size;
    }
    after = repos.pageInfo.hasNextPage ? repos.pageInfo.endCursor : null;
  } while (after);
  if (!result.days.length || result.days.reduce((n,[,v])=>n+v,0) !== result.total)
    throw Error('Incomplete GitHub contribution calendar');
  return result;
}

async function main() {
  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    console.log('GITHUB_TOKEN is unset. Leaving the local data unchanged.');
    return;
  }
  const {username} = JSON.parse(await readFile(here('config.json'),'utf8'));
  const result = await collect(username, async (query,variables)=>{
    const r = await fetch('https://api.github.com/graphql', {
      method:'POST', signal:AbortSignal.timeout(30000),
      headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
      body:JSON.stringify({query,variables})
    });
    if (!r.ok) throw Error('GitHub GraphQL returned HTTP '+r.status);
    const {data,errors} = await r.json();
    if (errors?.length) throw Error(errors.map(e=>e.message).join(', '));
    return data;
  });
  await mkdir(here('data/'),{recursive:true});
  await writeFile(here('data/github.json.tmp'),JSON.stringify(result));
  await rename(here('data/github.json.tmp'),here('data/github.json'));
  console.log('Fetched public GitHub data for @'+username);
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
