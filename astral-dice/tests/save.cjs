'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

const files=['data','routes','techniques','engine','icons','story','app'];
const js=Object.fromEntries(files.map(name=>[name,fs.readFileSync(path.join(__dirname,'../js',name+'.js'),'utf8')]));
const key=i=>'astral-dice.game.'+i;
const pageOf=raw=>JSON.parse(raw).story.page;

// Each VM is a real app controller with its own state and shared fake
// localStorage. Mock only DOM, drawing, timers and the file/download APIs.
// Drive the commands rendered by the app through its registered click handler.
function tab(storage){
  const elements=new Map(),listeners=new Map(),downloads=[];
  function element(selector){
    if(!elements.has(selector)){
      elements.set(selector,{innerHTML:'',textContent:'',hidden:false,style:{},
        classList:{add(){},remove(){},toggle(){}},
        querySelector:s=>element(selector+' '+s),click(){}});
    }
    return elements.get(selector);
  }
  let choosing=false;
  element('#import').click=()=>{choosing=true};
  const document={
    querySelector:element,querySelectorAll:()=>[],
    addEventListener:(event,fn)=>listeners.set(event,fn),
    createElement:tag=>{
      assert.equal(tag,'a');
      return {click(){downloads.push(this.href)}};
    }
  };
  const localStorage={
    getItem:k=>storage.get(k)??null,
    setItem:(k,v)=>storage.set(k,v),
    removeItem:k=>storage.delete(k)
  };
  const context=vm.createContext({
    document,localStorage,window:{},location:{protocol:'http:'},
    performance:{now:()=>100},structuredClone,
    Blob:class{constructor(parts){this.raw=parts.join('')}},
    URL:{createObjectURL:blob=>blob.raw,revokeObjectURL(){}},
    setTimeout(){},clearTimeout(){},setInterval(){},requestAnimationFrame(){},
    addEventListener(){},ResizeObserver:class{observe(){}},
    matchMedia:()=>({matches:true})
  });
  for(const name of files){
    if(name==='app'){
      vm.runInContext('Star.Scene=class{resize(){} refresh(){} draw(){}}; Star.cinema=()=>{};',context);
    }
    vm.runInContext(js[name],context,{filename:name+'.js'});
  }
  const markup=()=>!element('#overlay').hidden?element('#overlay').innerHTML:
    (element('#welcome').hidden?['#nav','#top','#console']:['#begin','#titleNav']).map(s=>element(s).innerHTML).join('');
  async function click(cmd){
    assert(markup().includes('data-do="'+cmd+'"'),'button is not rendered: '+cmd);
    listeners.get('click')({target:{closest:()=>({dataset:{do:cmd},disabled:false})}});
    // The app's listener invokes an async handler without awaiting it.
    await new Promise(resolve=>setImmediate(resolve));
  }
  async function download(cmd){
    const count=downloads.length;
    await click(cmd);
    assert.equal(downloads.length,count+1,'expected one download');
    return downloads.at(-1);
  }
  async function original(){
    // Select by the actual confirmation label, not by a hardcoded command.
    const match=element('#overlay').innerHTML.match(/<button data-do="([^"]+)"[^>]*>导出原档<\/button>/);
    assert(match,'the confirmation should offer an original-save backup');
    return download(match[1]);
  }
  async function importSave(i,raw){
    await click('import:'+i);
    assert(choosing,'file chooser was not opened');
    choosing=false;
    await element('#import').onchange({target:{files:[{size:Buffer.byteLength(raw),text:async()=>raw}],value:'test.json'}});
    assert(element('#overlay').innerHTML.includes('data-do="acceptSlot"'),'import should require confirmation');
  }
  return {click,download,original,importSave,toast:()=>element('#toast').textContent};
}

async function twoTabs(late){
  const storage=new Map();
  const a=tab(storage);
  await a.click('start');
  const old=storage.get(key(1));
  assert.equal(pageOf(old),0);
  const b=tab(storage);
  await b.click('open:1');
  await b.click('advanceStory');
  const newer=storage.get(key(1));
  assert.equal(pageOf(newer),1);

  await a.click('slots');
  assert.match(a.toast(),/自动保存已暂停/);
  assert.equal(pageOf(await a.download('backup:1')),0,'active-slot export keeps current progress');
  await a.importSave(1,old);
  assert.equal(storage.get(key(1)),newer,'opening import must not write');
  assert.equal(await a.original(),newer,'confirmation backup must equal stored bytes');

  if(late){
    await b.click('advanceStory');
    const latest=storage.get(key(1));
    assert.equal(pageOf(latest),2);
    await a.click('acceptSlot');
    assert.equal(storage.get(key(1)),latest,'newer concurrent save must survive stale confirmation');
    assert.match(a.toast(),/刚刚发生变化/);
  }else{
    await a.click('acceptSlot');
    assert.equal(pageOf(storage.get(key(1))),0,'confirmed import restores selected progress');

    await a.click('slots');
    await a.click('copy:2');
    await a.click('acceptSlot');
    const old2=storage.get(key(2));
    assert.equal(pageOf(old2),0);
    await a.click('open:1');
    await a.click('advanceStory');
    await a.click('slots');
    await a.click('copy:2');
    assert.equal(await a.original(),old2,'copy confirmation backs up its destination');
    await a.click('acceptSlot');
    const new2=storage.get(key(2));
    assert.equal(pageOf(new2),1);
    await a.click('delete:2');
    assert.equal(await a.original(),new2,'delete confirmation backs up its destination');
    await a.click('acceptSlot');
    assert.equal(storage.get(key(2)),undefined);
    assert.equal(pageOf(storage.get(key(1))),1,'deletion must not affect active slot');
  }
}

(async()=>{
  await twoTabs(false);
  console.log('PASS active-slot original backup, ordinary export, inactive copy/delete');
  await twoTabs(true);
  console.log('PASS post-confirmation concurrent write blocks overwrite');
})().catch(e=>{console.error(e);process.exitCode=1});
