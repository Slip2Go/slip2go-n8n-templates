const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const root = path.join(__dirname, '..')
const files = fs.readdirSync(path.join(root, 'workflows')).filter((f) => f.endsWith('.json'))
const workflows = Object.fromEntries(
  files.map((file) => [file, JSON.parse(fs.readFileSync(path.join(root, 'workflows', file)))])
)
function run(file, name, json, binary) {
  const node = workflows[file].nodes.find((n) => n.name === name)
  const context = {
    $input: { first: () => ({ json, binary }) },
    $: () => ({ first: () => ({ json: { requestId: 'order-test' } }) }),
  }
  return JSON.parse(
    JSON.stringify(
      vm.runInNewContext(`(function () { ${node.parameters.jsCode}\n})()`, context, {
        timeout: 1000,
      })
    )
  )
}
const qr = '01-qr-code.json'
const img = '02-image.json'
const url = '03-image-url.json'
const b64 = '04-base64.json'
const queue = '05-queue.json'
test('eleven portable workflows have complete links, no credentials/pins, and remain unpublished', () => {
  assert.equal(files.length, 11)
  for (const workflow of Object.values(workflows)) {
    assert.equal(workflow.active, false)
    assert.deepEqual(workflow.pinData, {})
    const names = new Set(workflow.nodes.map((n) => n.name))
    assert.equal(names.size, workflow.nodes.length)
    for (const [from, outputs] of Object.entries(workflow.connections)) {
      assert.ok(names.has(from))
      for (const output of outputs.main) for (const edge of output) assert.ok(names.has(edge.node))
    }
    for (const node of workflow.nodes) assert.equal(node.credentials, undefined)
    const http = workflow.nodes.find((n) => n.name === 'Call Slip2Go')
    if (workflow.name.endsWith('slip-history')) {
      assert.equal(http.parameters.url, "={{ 'https://connect.slip2go.com/api/verify-slip/' + encodeURIComponent($json.referenceId) }}")
    } else assert.ok(http.parameters.url.startsWith('https://connect.slip2go.com/api/'))
    assert.equal(http.parameters.genericAuthType, 'httpHeaderAuth')
    assert.equal(http.parameters.options.redirect.redirect.followRedirects, false)
    assert.equal(http.retryOnFail, false)
    assert.equal(http.onError, 'continueErrorOutput')
    assert.equal(workflow.connections['Call Slip2Go'].main[1][0].node, 'Network Error')
    const incoming = workflow.nodes.find(
      (n) => n.type.endsWith('.webhook') && n.name !== 'Receive Queue Callback'
    )
    assert.equal(incoming.parameters.authentication, 'headerAuth')
  }
})
test('QR flat/nested inputs construct the documented payload and preserve conditions', () => {
  const conditions = { checkDuplicate: true, checkAmount: { type: 'eq', amount: '200.31' } }
  for (const body of [
    { qrCode: ' QR_TEST ', checkCondition: conditions },
    { payload: { qrCode: 'QR_TEST', checkCondition: conditions } },
  ]) {
    const result = run(qr, 'Validate Input', { body })[0].json
    assert.equal(result.inputValid, true)
    assert.deepEqual(result.apiBody, { payload: { qrCode: 'QR_TEST', checkCondition: conditions } })
  }
})
test('bad inputs produce HTTP 400 before contacting Slip2Go', () => {
  for (const body of [
    null,
    [],
    {},
    { qrCode: 123 },
    { payload: 'bad' },
    { qrCode: 'x', checkCondition: { checkDuplicate: 'true' } },
    { qrCode: 'x', checkCondition: { checkReceiver: [] } },
    { qrCode: 'x', checkCondition: { unknown: true } },
  ]) {
    const result = run(qr, 'Validate Input', { body })[0].json
    assert.equal(result.inputValid, false)
    assert.equal(result.httpStatus, 400)
  }
})
test('image preserves the binary handle, handles file/file0, and serializes direct condition payload', () => {
  const file = { data: 'filesystem-v2:opaque-id', mimeType: 'image/png', fileName: 'test.png' }
  for (const key of ['file', 'file0']) {
    const result = run(
      img,
      'Validate Input',
      { body: { payload: '{"checkDuplicate":true}' } },
      { [key]: file }
    )[0]
    assert.deepEqual(result.binary.file, file)
    assert.deepEqual(result.json.conditions, { checkDuplicate: true })
  }
  for (const [body, binary] of [
    [{ payload: 'oops' }, { file }],
    [{}, {}],
    [{}, { file, file0: file }],
    [{}, { file: { ...file, mimeType: 'text/plain' } }],
  ]) {
    assert.equal(run(img, 'Validate Input', { body }, binary)[0].json.inputValid, false)
  }
  const http = workflows[img].nodes.find((n) => n.name === 'Call Slip2Go').parameters
  assert.equal(http.contentType, 'multipart-form-data')
  assert.equal(http.bodyParameters.parameters[0].inputDataFieldName, 'file')
  assert.equal(http.bodyParameters.parameters.length, 1)
  const conditional = workflows[img].nodes.find((n) => n.name === 'Call Slip2Go With Conditions')
  assert.equal(conditional.parameters.bodyParameters.parameters[1].name, 'payload')
  assert.equal(
    conditional.parameters.bodyParameters.parameters[1].value,
    '={{ JSON.stringify($json.conditions) }}'
  )
  const routing = workflows[img].connections['Image Has Conditions?'].main
  assert.equal(routing[0][0].node, 'Call Slip2Go With Conditions')
  assert.equal(routing[1][0].node, 'Call Slip2Go')
  const expression = workflows[img].nodes.find((n) => n.name === 'Image Has Conditions?').parameters
    .conditions.conditions[0].leftValue
  for (const [body, expected] of [
    [{}, false],
    [{ payload: '{}' }, false],
    [{ payload: '{"checkDuplicate":false}' }, true],
  ]) {
    const validated = run(img, 'Validate Input', { body }, { file })[0].json
    assert.equal(validated.inputValid, true)
    assert.equal(vm.runInNewContext(expression.slice(3, -2).trim(), { $json: validated }), expected)
  }
})
test('image URL and Base64 use their exact API keys and reject malformed values', () => {
  assert.deepEqual(
    run(url, 'Validate Input', { body: { imageUrl: 'https://example.com/slip.png' } })[0].json
      .apiBody,
    { payload: { imageUrl: 'https://example.com/slip.png' } }
  )
  for (const imageUrl of ['file:///tmp/slip', 'https://user:pass@example.com/x', 'not-url'])
    assert.equal(run(url, 'Validate Input', { body: { imageUrl } })[0].json.inputValid, false)
  assert.equal(
    run(b64, 'Validate Input', { body: { imageBase64: 'data:image/png;base64,aGVsbG8=' } })[0].json
      .inputValid,
    true
  )
  for (const imageBase64 of [
    'aGVsbG8=',
    'data:image/png;base64,...',
    'data:text/html;base64,aGVsbG8=',
  ])
    assert.equal(run(b64, 'Validate Input', { body: { imageBase64 } })[0].json.inputValid, false)
})
test('business codes are distinguished from HTTP success', () => {
  const cases = {
    200000: 'found',
    200200: 'valid',
    200401: 'receiver_mismatch',
    200402: 'amount_mismatch',
    200403: 'date_mismatch',
    200404: 'not_found',
    200500: 'fraud',
    200501: 'duplicate',
    200502: 'bank_error',
    299999: 'error',
  }
  for (const [code, state] of Object.entries(cases)) {
    const result = run(qr, 'Read API Result', {
      statusCode: 200,
      body: { code, data: { referenceId: 'ref-test' } },
    })[0].json
    assert.equal(result.response.state, state)
    assert.equal(result.response.conditionsPassed, code === '200200')
    assert.equal(result.response.requestId, 'order-test')
  }
})
test('queue acceptance requires queueId and is never a final valid slip', () => {
  const result = run(queue, 'Read API Result', {
    statusCode: 200,
    body: { code: '200202', data: { queueId: 'q-test' } },
  })[0].json
  assert.equal(result.response.queued, true)
  assert.equal(result.response.conditionsPassed, false)
  assert.equal(result.response.slipFound, false)
  assert.equal(
    run(queue, 'Read API Result', { statusCode: 200, body: { code: '200202' } })[0].json.httpStatus,
    502
  )
})
test('upstream HTTP errors and invalid/partial bodies do not pass verification', () => {
  for (const statusCode of [400, 401, 429, 500, 503]) {
    const result = run(qr, 'Read API Result', {
      statusCode,
      body: { code: '401001', message: 'Test error' },
    })[0].json
    assert.equal(result.httpStatus, statusCode)
    assert.equal(result.response.conditionsPassed, false)
  }
  for (const body of [null, '<html>error</html>', {}, { code: '200200' }])
    assert.equal(run(qr, 'Read API Result', { statusCode: 200, body })[0].json.httpStatus, 502)
  const result = run(qr, 'Network Error', { error: { message: 'private transport detail' } })[0]
    .json
  assert.equal(result.httpStatus, 502)
  assert.ok(!JSON.stringify(result).includes('private transport detail'))
})
test('callback validates final payload, preserves queueId, handles failures and marks missing IDs', () => {
  const hook = workflows[queue].nodes.find((n) => n.name === 'Receive Queue Callback')
  assert.equal(hook.parameters.options.ipWhitelist, '192.0.2.1')
  for (const code of ['200200', '200501', '500500']) {
    const result = run(queue, 'Callback Result', { body: { code, data: { queueId: 'q-test' } } })[0]
      .json
    assert.equal(result.ack.received, true)
    assert.equal(result.response.queueId, 'q-test')
    assert.equal(result.response.conditionsPassed, code === '200200')
  }
  assert.equal(
    run(queue, 'Callback Result', { body: { code: '200200' } })[0].json.response.state,
    'uncorrelated'
  )
  for (const body of [null, [], {}, { code: '200202', data: { queueId: 'q-test' } }])
    assert.equal(run(queue, 'Callback Result', { body })[0].json.httpStatus, 400)
})

test('registration probe gets HTTP 200 without treating raw slip data as verified', () => {
  const body = {
    referenceId: 'probe-ref',
    decode: 'probe-qr',
    transRef: 'probe-trans',
    dateTime: '2026-10-28T00:00:00Z',
    amount: 1,
    receiver: {},
    sender: {},
  }
  const result = run(queue, 'Callback Result', { body })[0].json
  assert.equal(result.httpStatus, 200)
  assert.equal(result.ack.received, true)
  assert.equal(result.response.state, 'unclassified')
  assert.equal(result.response.slipFound, false)
  assert.equal(result.response.conditionsPassed, false)
  assert.equal(result.response.requiresReview, true)
  assert.equal(result.response.queueId, null)
  assert.deepEqual(result.response.data, body)
  assert.equal(
    run(queue, 'Callback Result', { body: { ...body, code: 'invalid' } })[0].json.httpStatus,
    400
  )
})

test('live Queue callback data wrapper is unwrapped once and acknowledged with matching queueId', () => {
  for (const [code, state] of [
    ['200404', 'not_found'],
    ['200200', 'valid'],
    ['200501', 'duplicate'],
  ]) {
    const result = run(queue, 'Callback Result', {
      body: { data: { code, message: 'test result', data: { queueId: 'queue-test' } } },
    })[0].json
    assert.equal(result.httpStatus, 200)
    assert.deepEqual(result.ack, { received: true, queueId: 'queue-test' })
    assert.equal(result.response.code, code)
    assert.equal(result.response.state, state)
    assert.equal(result.response.conditionsPassed, code === '200200')
  }
  for (const body of [
    { data: {} },
    { data: { code: 'bad' } },
    { data: { code: '200202', data: { queueId: 'queue-test' } } },
  ]) {
    assert.equal(run(queue, 'Callback Result', { body })[0].json.httpStatus, 400)
  }
})
