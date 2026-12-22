import test from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'

const origin = 'https://study.example.test'
const credentials = () => ({
  username: 'test_' + randomBytes(8).toString('hex'),
  password: randomBytes(24).toString('base64url')
})

// Run the actual HTTP handler and SQLite queries without opening a network port.
test('Wordfold account and progress API', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'wordfold-accounts-'))
  const config = { DATA_DIR: dir, WORDFOLD_TEST: '1', HTTPS: '1', PUBLIC_ORIGIN: origin }
  const previous = Object.entries(config).map(([key]) => [key, process.env[key]])
  Object.assign(process.env, config)
  let server
  t.after(() => {
    server?.emit('close')
    for (const [key, value] of previous) {
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
    rmSync(dir, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 })
  })
  ;({ server } = await import('../server.mjs'))
  assert.equal(server.listening, false)
  const [handle] = server.listeners('request')
  assert.equal(typeof handle, 'function')

  async function request(route, { data, cookie = '', headers = {}, status = 200 } = {}) {
    const post = data !== undefined
    const req = Object.assign(Readable.from(post ? [Buffer.from(JSON.stringify(data))] : []), {
      url: '/api/' + route, method: post ? 'POST' : 'GET',
      socket: { remoteAddress: '192.0.2.1' },
      headers: { host: 'study.example.test', origin, 'content-type': 'application/json', cookie, ...headers }
    })
    const responseHeaders = {}
    let result
    const res = {
      headersSent: false,
      setHeader(name, value) { responseHeaders[name.toLowerCase()] = value },
      writeHead(code, values) {
        this.headersSent = true
        this.statusCode = code
        for (const [key, value] of Object.entries(values)) this.setHeader(key, value)
      },
      end(body) { result = JSON.parse(String(body)) }
    }
    await handle.call(server, req, res)
    assert.equal(res.statusCode, status, route + ' returned HTTP ' + res.statusCode)
    assert.equal(responseHeaders['cache-control'], 'no-store')
    if (status >= 400) assert.equal(typeof result.error, 'string')
    const setCookie = responseHeaders['set-cookie'] || ''
    return { body: result, cookie: setCookie.split(';')[0], setCookie }
  }

  const a = credentials(), b = credentials()
  const progress = n => ({ cards: { abrupt: { box: n } }, days: { '2026-01-01': { total: n } } })
  const me = async cookie => (await request('me', { cookie })).body
  let first, second
  await t.test('registration creates an authenticated session with no progress', async () => {
    assert.deepEqual(await me(), { name: null })
    first = await request('register', { data: a })
    assert.ok(first.body.id)
    assert.deepEqual(first.body, { id: first.body.id, name: a.username, state: null, rev: 0 })
    for (const flag of ['HttpOnly', 'Secure', 'SameSite=Lax', 'Path=/']) {
      assert.ok(first.setCookie.split('; ').includes(flag))
    }
    assert.ok(first.cookie.startsWith('__Host-wordfold=') && first.cookie.split('=')[1])
    assert.deepEqual(await me(first.cookie), first.body)
  })

  await t.test('missing or foreign origins and non-JSON writes are rejected', async () => {
    const data = { id: first.body.id, rev: 0, state: progress(1) }
    for (const headers of [{ origin: undefined }, { origin: 'https://elsewhere.example.test' }, { 'content-type': 'text/plain' }]) {
      await request('save', { cookie: first.cookie, data, headers, status: 403 })
    }
    await request('save', { data, status: 401 })
    assert.deepEqual(await me(first.cookie), first.body)
  })

  await t.test('save increments revisions and stale inserts and updates cannot overwrite progress', async () => {
    const save = (rev, box, status) => request('save', {
      data: { id: first.body.id, rev, state: progress(box) }, cookie: first.cookie, status
    })
    assert.deepEqual((await save(0, 1)).body, { rev: 1 })
    await save(0, 5, 409)
    assert.deepEqual((await save(1, 2)).body, { rev: 2 })
    await save(1, 4, 409)
    assert.deepEqual(await me(first.cookie), { ...first.body, state: progress(2), rev: 2 })
  })

  await t.test('separate accounts can study the same card without reading or changing each other’s data', async () => {
    second = await request('register', { data: b })
    assert.notEqual(second.body.id, first.body.id)
    assert.deepEqual(await me(second.cookie), { name: b.username, id: second.body.id, state: null, rev: 0 })
    await request('save', { cookie: second.cookie, data: { id: first.body.id, rev: 2, state: progress(5) }, status: 409 })
    await request('save', { cookie: second.cookie, data: { id: second.body.id, rev: 0, state: progress(3) } })
    assert.deepEqual(await me(second.cookie), { ...second.body, state: progress(3), rev: 1 })
    assert.deepEqual(await me(first.cookie), { ...first.body, state: progress(2), rev: 2 })
  })

  await t.test('logout invalidates the old session without signing out the other student', async () => {
    const out = await request('logout', { cookie: first.cookie, data: {} })
    assert.match(out.setCookie, /Max-Age=0/)
    assert.deepEqual(await me(first.cookie), { name: null })
    await request('save', { cookie: first.cookie, data: { id: first.body.id, rev: 2, state: progress(4) }, status: 401 })
    assert.deepEqual((await me(second.cookie)).state, progress(3))
  })

  await t.test('incorrect password cannot create a session', async () => {
    const failed = await request('login', { data: { ...a, password: credentials().password }, status: 401 })
    assert.equal(failed.setCookie, '')
    assert.equal(failed.body.state, undefined)
  })

  await t.test('a fresh login recovers the saved state and revision', async () => {
    const signedIn = await request('login', { data: a })
    assert.ok(signedIn.cookie && signedIn.cookie !== first.cookie)
    assert.deepEqual(signedIn.body, { ...first.body, state: progress(2), rev: 2 })
    assert.deepEqual(await me(signedIn.cookie), signedIn.body)
  })
})
