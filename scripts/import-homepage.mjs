import { readFileSync, writeFileSync } from 'node:fs';
import { parse } from 'yaml';

const source = process.argv[2];
if (!source) throw new Error('Pass the path to homepage-config.yaml');
const config = parse(readFileSync(source,'utf8'));
const groups = parse(config.data['services.yaml']);
const services = groups.flatMap((section) => Object.entries(section).flatMap(([group, items]) =>
 items.flatMap((item) => Object.entries(item).map(([name, {href, siteMonitor}]) => {
   for(const value of [href, ...(siteMonitor === undefined ? [] : [siteMonitor])]){
     const url = new URL(value);
     if(!['http:', 'https:'].includes(url.protocol) || url.password || url.username) throw new Error('Expected HTTP(S) links without credentials');
   }
   return { group,name,href,monitor:siteMonitor };
 }))));
writeFileSync(new URL('../apps/api/homepage.local.json',import.meta.url),JSON.stringify({services,hosts:[]},null,2)+'\n',{flag:'wx',mode:0o600});
console.log(groups.length, 'groups,', services.length, 'links,', services.filter(s=>s.monitor).length, 'checks');
