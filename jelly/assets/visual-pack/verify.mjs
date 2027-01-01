import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const dir=path.dirname(fileURLToPath(import.meta.url));
const html=fs.readFileSync(path.join(dir,'../../index.html'),'utf8');
let scripts=0;
for(const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)){
 if(/src=|application\/ld\+json|application\/json/.test(m[1]))continue;
 if(m[2].trim()){new vm.Script(m[2]);scripts++;}
}
let ctx=vm.createContext({});vm.runInContext(fs.readFileSync(path.join(dir,'visual-pack.js'),'utf8'),ctx);
const classify=ctx.JellyVisualPack.classify;
const mapText=html.match(/var MAP_ROWS = \{([\s\S]*?)\};/)[1];
let maps=0, groups=0;
for(const m of mapText.matchAll(/(\w+):\s*'([.#|]+)'/g)){
 const grid=m[2].split('|').map(r=>r.split('')),before=JSON.stringify(grid),g=classify(grid,'#');
 assert.equal(JSON.stringify(grid),before);
 const seen=new Set();for(const a of g){for(const [r,c] of a.cells){assert.equal(grid[r][c],'#');assert(!seen.has(r+','+c));seen.add(r+','+c);}}
 if(m[1]==='donut'){assert.equal(g.length,1);assert.equal(g[0].kind,'island');}
 if(m[1]==='diamond'){assert.equal(g.length,4);assert(g.every(a=>a.kind.startsWith('lake')))}
 if(m[1]==='maze'){assert.equal(g.length,2);assert(g.every(a=>a.kind.startsWith('ridge')))}
 maps++;groups+=g.length;
}
function fn(name){let p=html.indexOf('function '+name+'(');let q=html.indexOf('\n}',p);return html.slice(p,q+2);}
let values={};const c=vm.createContext({document:{documentElement:{setAttribute:(k,v)=>values.root=v}},appEl:{dataset:{},setAttribute:(k,v)=>values.app=v},titleVisible:false,tutOn:()=>false,skin:'night',mode:'stage'});
vm.runInContext(fn('syncVisualPack'),c);
for(const skin of ['peach','honey','matcha','berry','night']){
 c.skin=skin;c.mode='stage';c.titleVisible=false;vm.runInContext('syncVisualPack()',c);assert.equal(values.root,'peach');assert.equal(c.appEl.dataset.visualMode,'stage');
 c.mode='vs';vm.runInContext('syncVisualPack()',c);assert.equal(values.root,skin);assert.equal(c.appEl.dataset.visualMode,'vs');
 c.mode='stage';c.titleVisible=true;vm.runInContext('syncVisualPack()',c);assert.equal(values.root,skin);assert.equal(c.appEl.dataset.visualMode,undefined);
}
c.titleVisible=false;c.tutOn=()=>true;vm.runInContext('syncVisualPack()',c);assert.equal(c.appEl.dataset.visualMode,undefined);
const m=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8'));
for(const a of m.assets){let p=path.join(dir,a.path);assert(fs.statSync(p).size>100);let f=fs.readFileSync(p);assert.equal(f.subarray(0,4).toString(),'RIFF');assert.equal(f.subarray(8,12).toString(),'WEBP');}
for(const w of [...Object.values(m.worlds),...Object.values(m.skins)])for(const [k,v] of Object.entries(w)){if(typeof v==='string'&&v.endsWith('.webp')&&!v.startsWith('../'))assert(fs.existsSync(path.join(dir,v)),v);}
console.log(JSON.stringify({scriptSyntax:scripts,maps,recognizedVisualGroups:groups,skinModeTransitions:15,assets:m.assets.length,gameplayBoardMutation:false,actualBrowser:'NOT_RUN'}));
