#!/usr/bin/env node
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const root=dirname(dirname(fileURLToPath(import.meta.url)));
const node=process.execPath;
const [nodeMajor,nodeMinor]=process.versions.node.split('.').map(Number);
if(nodeMajor!==26||nodeMinor<4)throw new Error('Packaged dotfiles smoke requires Node 26.4 or later in the 26.x release line');
const npm=[join(dirname(node),'../lib/node_modules/npm/bin/npm-cli.js'),join(dirname(node),'node_modules/npm/bin/npm-cli.js')].find(existsSync);
if(!npm)throw new Error('Complete Node/npm distribution required for package smoke');
const work=realpathSync(mkdtempSync(join(tmpdir(),'cthu-packaged-dotfiles-')));
const home=join(work,'home');mkdirSync(home);
const env={...process.env,HOME:home,USERPROFILE:home,XDG_CONFIG_HOME:join(home,'.config'),XDG_DATA_HOME:join(home,'.local/share'),npm_config_cache:join(work,'cache'),npm_config_offline:'true',npm_config_audit:'false',npm_config_fund:'false',npm_config_update_notifier:'false',NOTION_TOKEN:''};
try{
  const packed=JSON.parse(execFileSync(node,[npm,'pack','--json','--ignore-scripts','--pack-destination',work],{cwd:root,env,encoding:'utf8'}))[0].filename;
  const prefix=join(work,'prefix');execFileSync(node,[npm,'install','--global','--prefix',prefix,'--ignore-scripts',join(work,packed)],{env,stdio:'pipe'});
  const installed=realpathSync(join(prefix,process.platform==='win32'?'node_modules':'lib/node_modules','cthutool'));
  if(existsSync(join(installed,'node_modules')))throw new Error('Standalone smoke unexpectedly has runtime/development node_modules');
  if(!existsSync(join(installed,'apps/cli/dist/claude-work-deploy.js')))throw new Error('Standalone package is missing the Claude Work deployment helper');
  const entry=join(installed,'apps/cli/bin/chc.mjs');const preload=join(work,'offline.mjs');
  writeFileSync(preload,"if(process.env.FIXTURE_OS)Object.defineProperty(process,'platform',{value:process.env.FIXTURE_OS});globalThis.fetch=async()=>{throw new Error('Unexpected network in offline package smoke')};");
  function invoke(args,extra={}){return execFileSync(node,['--import',pathToFileURL(preload).href,entry,...args],{cwd:work,env:{...env,PATH:join(work,'empty-bin'),...extra},encoding:'utf8',timeout:15000});}
  for(const args of [['dotfiles','--help'],['dotfiles','diff','--help'],['dotfiles','add','--help'],['dotfiles','apply','--help']])invoke(args);
  const failure=spawnSync(node,['--import',pathToFileURL(preload).href,entry,'dotfiles','diff','--only','config','--json'],{cwd:work,env:{...env,PATH:join(work,'empty-bin')},encoding:'utf8',timeout:15000});
  const plan=JSON.parse(failure.stdout);
  if(failure.status!==1||plan.result?.source!==installed||plan.result.errors.tools||!plan.result.errors.config)throw new Error('Packaged offline configuration did not use the installed source');
  console.log(`Node ${process.version} standalone package: help, active source and isolated offline preview passed.`);
}finally{rmSync(work,{recursive:true,force:true});}
