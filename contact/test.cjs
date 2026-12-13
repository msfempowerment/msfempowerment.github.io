// Run with node contact/test.cjs. All Google services are simulated.
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const sent = [];
let state;
const script = {
  ContentService:{MimeType:{JSON:'JSON'},createTextOutput:s=>({setMimeType:()=>JSON.parse(s).status})},
  MailApp:{getRemainingDailyQuota:()=>100,sendEmail:m=>sent.push(m)},
  LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock(){}})},
  PropertiesService:{getScriptProperties:()=>({getProperty:()=>state,setProperty:(_,v)=>state=v})}
};
vm.runInNewContext(fs.readFileSync(__dirname+'/Code.gs','utf8'),script);
const post = data => script.doPost({postData:{type:'text/plain',contents:JSON.stringify(data)}});
const sample={subject:'Question',message:'Test',email:'user@example.org',website:'',department:'info'};
for(const department of 'founder info partnerships outreach development administration membership volunteers careers donations events'.split(' ')){
  state=null;
  assert.equal(post({...sample,department}),'accepted');
  assert.equal(sent.at(-1).to,department+'@msfempowerment.org');
}
for(const bad of [{department:'external@example.org'},{email:'invalid'},{subject:'a\nb'},{message:' '},{website:'spam'}]){
  assert.equal(post({...sample,...bad}),'invalid');
}
assert.equal(sent.length,11);
for(let i=0;i<4;i++) assert.equal(post(sample),'accepted');
assert.equal(post(sample),'busy');
console.log('11 routes, validation and rate limit passed');
