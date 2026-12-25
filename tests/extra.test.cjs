const test = require('node:test')
const assert = require('node:assert/strict')
const vm = require('node:vm')
const routes = require('../routes.json')
for (const file of require('node:fs').readdirSync(__dirname+'/../workflows')) {
  const w = require('../workflows/'+file)
  const name = file.slice(3, -5)
  const route = routes[name]
  const node = label => w.nodes.find(n=>n.name===label).parameters
  function run(label,json,binary) {
    const code = node(label).jsCode
    return JSON.parse(JSON.stringify(vm.runInNewContext('(function(){'+code+'})()', {
      $input:{first:()=>({json,binary})}, $:()=>({first:()=>({json:{}})})
    }, {timeout:1000})[0].json))
  }
  test(name+' • structure and synthetic request',()=>{
    const http = node('Call Slip2Go')
    assert.equal(http.method,route.method)
    assert.ok(http.url.includes('https://connect.slip2go.com'+route.path.split('{')[0]))
    let body = {...require('../inputs/'+name+'.json')}
    if (name.startsWith('promptpay')) body.promptPayCode='0000000000'
    if (name==='slip-history') body.referenceId='demo-1'
    const upload=route.kind==='file'
    const input = run('Validate Input',{body:upload?{payload:JSON.stringify(body)}:body},upload?{file:{mimeType:'image/png'}}:undefined)
    assert.equal(input.inputValid,true)
    if(upload) {
      const value = node('Call Slip2Go With Conditions').bodyParameters.parameters[1].value
      assert.deepEqual(JSON.parse(vm.runInNewContext(value.slice(3,-2),{$json:input})),route.example)
    } else if(name==='slip-history') {
      assert.equal(vm.runInNewContext(http.url.slice(3,-2),{$json:input}),'https://connect.slip2go.com/api/verify-slip/demo-1')
      assert.equal(run('Validate Input',{body:{referenceId:'../bad'}}).inputValid,false)
    } else if (name.startsWith('promptpay')) {
      assert.deepEqual(input.apiBody,body)
      assert.equal(run('Validate Input',{body:{...body,amount:'-10'}}).inputValid,false)
    } else if (route.kind==='json') assert.deepEqual(input.apiBody,route.example)
    if (name.startsWith('truemoney')) {
      const cond={checkReceiver:[{accountNumber:'wrong'}]}
      assert.equal(run('Validate Input',{body:upload?{payload:cond}:{...body,checkCondition:cond}}).inputValid,false)
    }
    const pp=name.startsWith('promptpay')
    if (pp || route.kind==='get') {
      const code=pp?'200':'200001'
      const data=pp?{qrCode:'test',qrImageLink:'https://example.invalid'}:{test:true}
      const result=run('Read API Result',{statusCode:200,body:{code,data}})
      assert.equal(result.response.state,pp?'generated':'info')
      assert.equal(run('Read API Result',{statusCode:200,body:{code}}).response.state,'error')
    }
  })
}
