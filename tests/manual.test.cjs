const test = require('node:test')
const assert = require('node:assert/strict')
const vm = require('node:vm')
const workflow = require('../00-start-here.json')

function run(amount) {
  let items=[]
  for (const node of workflow.nodes) {
    if (node.type !== 'n8n-nodes-base.code') continue
    const input = items
    const src = '(function(){'+node.parameters.jsCode+'})()'
    items = JSON.parse(JSON.stringify(vm.runInNewContext(src, {$input:{all:()=>input}},{timeout:1000})))
    if (node.name === 'Sample orders' && amount) items[1].json.expectedAmount=amount
  }
  return items.map(x=>x.json)
}

test('manual workflow is offline and distinguishes valid, amount mismatch and duplicate',()=>{
  assert.equal(workflow.active,false)
  for (const node of workflow.nodes) {
    assert.ok(['code','manualTrigger','stickyNote'].includes(node.type.split('.').at(-1)))
    assert.equal(node.credentials,undefined)
  }
  const result=run()
  assert.deepEqual(result.map(r=>r.code),['200200','200402','200501'])
  assert.deepEqual(result.map(r=>r.state),['valid','amount_mismatch','duplicate'])
  assert.ok(result.every(r=>r.simulation===true))
  assert.deepEqual(run(199).map(r=>r.state),['valid','valid','duplicate'])
})

test('Live files have separate authorization steps, no exported credentials and no saved sample runs',()=>{
  for(const name of require('node:fs').readdirSync(__dirname+'/../workflows')){
    const w=require('../workflows/'+name)
    assert.equal(w.active,false)
    assert.deepEqual(w.pinData,{})
    assert.equal(w.settings.saveManualExecutions,false)
    for(const n of w.nodes){
      assert.equal(n.credentials,undefined)
      if(n.type==='n8n-nodes-base.httpRequest') {
        assert.equal(n.parameters.genericAuthType,'httpHeaderAuth')
        assert.equal(n.parameters.options.redirect.redirect.followRedirects,false)
      }
      if(n.type==='n8n-nodes-base.webhook'){
        if(n.name==='Receive Queue Callback') assert.equal(n.parameters.options.ipWhitelist,'192.0.2.1')
        else assert.equal(n.parameters.authentication,'headerAuth')
      }
    }
  }
})
