import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test, { after } from 'node:test'
import {
  SHARED_CONTEXT_NAME,
  SHARED_CONTEXT_ORDER,
  fallbackMessageFromEvent,
  isSideChatChild,
  messageText,
  sharedContextText,
} from '../lib/shared-context.js'
import { apply as applyHost, inject as hostInject } from '../index.js'

const testHome = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-side-chat-test-'))
const previousDshHome = process.env.DSH_HOME
process.env.DSH_HOME = testHome
after(() => {
  if (previousDshHome === undefined) delete process.env.DSH_HOME
  else process.env.DSH_HOME = previousDshHome
  fs.rmSync(testHome, { recursive: true, force: true })
})

let nextId = 0
const userEvent = (seq, text, sourceKind = 'user') => ({
  type: 'user/message', seq, time: 1000 + seq,
  data: { id: `u${nextId++}`, role: 'user', source: { kind: sourceKind }, content: [{ type: 'text', text }] },
})
const assistantEvent = (seq, content) => ({
  type: 'assistant/message', seq, time: 1000 + seq,
  data: {
    turn: 1, step: 1,
    message: {
      id: `a${nextId++}`, role: 'assistant', source: { kind: 'model', provider: 'p', model: 'm' },
      content,
    },
  },
})
const toolResultEvent = (seq, text, isError = false) => ({
  type: 'tool/result', seq, time: 1000 + seq,
  data: {
    turn: 1, step: 1,
    message: {
      id: `t${nextId++}`, role: 'tool', source: { kind: 'tool', callId: 'call-1' }, toolCallId: 'call-1',
      content: [{ type: 'text', text }], ...(isError ? { isError: true } : {}),
    },
  },
})
const child = {
  header: { origin: 'side', parentSession: 'main' },
  inheritedEventCount: 4,
}
const main = { surface: { nodes: [0, 1, 2, 3, 4, 5, 6] }, deriveEventMessage: fallbackMessageFromEvent }
const oldEvents = [
  userEvent(0, 'old main user text'),
  assistantEvent(1, [{ type: 'text', text: 'old main answer' }]),
  toolResultEvent(2, 'old tool output'),
  assistantEvent(3, [{ type: 'text', text: 'old closure' }]),
]
const newEvents = [
  userEvent(4, 'new main request'),
  assistantEvent(5, [
    { type: 'reasoning', text: 'HIDDEN REASONING' },
    { type: 'text', text: 'new main answer' },
    { type: 'tool-call', id: 'call-1', name: 'read_file', arguments: '{"path":"a.txt"}' },
  ]),
  toolResultEvent(6, 'new file content'),
]
function cached(events) { return { events: new Map(events.map(event => [event.seq, event])) } }

test('identifies only origin=side children with a parent session', () => {
  assert.equal(isSideChatChild(child), true)
  assert.equal(isSideChatChild({ header: { origin: 'subagent', parentSession: 'main' } }), false)
  assert.equal(isSideChatChild({ header: { origin: 'side' } }), false)
  assert.equal(isSideChatChild({ header: { parentSession: 'main' } }), false)
  assert.equal(isSideChatChild(null), false)
})

test('message serialization keeps text, tool calls, and attachments while dropping reasoning', () => {
  const message = {
    role: 'assistant',
    content: [
      { type: 'reasoning', text: 'private reasoning' },
      { type: 'text', text: 'visible text' },
      { type: 'image', attachment: { name: 'plot.png' } },
      { type: 'file', attachment: { name: 'notes.md' } },
      { type: 'tool-call', id: 'c1', name: 'search', arguments: '{"q":"term"}' },
    ],
  }
  const text = messageText(message)
  assert.match(text, /visible text/)
  assert.match(text, /\[image: plot\.png\]/)
  assert.match(text, /\[file: notes\.md\]/)
  assert.match(text, /\[tool call: search \{"q":"term"\}\]/)
  assert.doesNotMatch(text, /private reasoning/)
  assert.equal(messageText({ role: 'tool', content: [{ type: 'text', text: 'denied' }], isError: true }), '[tool error]\ndenied')
  assert.equal(messageText({ role: 'user', content: 'plain string' }), 'plain string')
  assert.equal(fallbackMessageFromEvent(newEvents[0]).role, 'user')
  assert.equal(fallbackMessageFromEvent(newEvents[1]).role, 'assistant')
  assert.equal(fallbackMessageFromEvent(newEvents[2]).role, 'tool')
  assert.equal(fallbackMessageFromEvent({ type: 'turn/end', data: {} }), null)
})

test('shared context includes only main messages committed after the fork cut', () => {
  const cache = cached([...oldEvents, ...newEvents])
  const text = sharedContextText(child, main, cache)
  assert.match(text, /^Shared context from the main conversation\./)
  assert.match(text, /new main request/)
  assert.match(text, /new main answer/)
  assert.match(text, /\[tool call: read_file \{"path":"a\.txt"\}\]/)
  assert.match(text, /new file content/)
  assert.doesNotMatch(text, /old main user text|old main answer|old tool output|old closure/)
  assert.doesNotMatch(text, /HIDDEN REASONING/)
  assert.match(text, /### Main conversation · user/)
  assert.match(text, /### Main conversation · assistant/)
  assert.match(text, /### Main conversation · tool result/)

  // The same helper works for a cold main Session via the cached surface.
  assert.equal(sharedContextText(child, undefined, { ...cache, surfaceNodes: main.surface.nodes }), text)
})

test('shared context is cumulative and grows when the main adds more messages', () => {
  const cache = cached([...oldEvents, ...newEvents])
  const before = sharedContextText(child, main, cache)
  const extra = assistantEvent(7, [{ type: 'text', text: 'fresh main follow-up' }])
  main.surface.nodes.push(7)
  cache.events.set(7, extra)
  const after = sharedContextText(child, main, cache)
  assert.notEqual(after, before)
  assert.match(after, /new main request/)
  assert.match(after, /fresh main follow-up/)
})

test('shared context is empty for non-side sessions and when nothing new exists', () => {
  const cache = cached([...oldEvents, ...newEvents])
  assert.equal(sharedContextText({ header: { origin: 'subagent', parentSession: 'main' }, inheritedEventCount: 0 }, main, cache), '')
  assert.equal(sharedContextText({ header: { origin: 'side' }, inheritedEventCount: 4 }, main, cache), '')
  const noNew = { ...main, surface: { nodes: [0, 1, 2, 3] } }
  assert.equal(sharedContextText(child, noNew, cache), '')
})

function hostHarness() {
  const listeners = new Map()
  const currentMainEvents = [userEvent(0, 'inherited first'), assistantEvent(1, [{ type: 'text', text: 'inherited answer' }])]
  const mainSession = {
    id: 'main',
    header: { origin: undefined },
    inheritedEventCount: 0,
    surface: { nodes: currentMainEvents.map(event => event.seq) },
    deriveEventMessage: fallbackMessageFromEvent,
    events: currentMainEvents,
  }
  const sideSession = {
    id: 'side', header: { origin: 'side', parentSession: 'main' }, inheritedEventCount: 2,
    inheritedEventCountIsLive: 2,
    surface: { nodes: [] },
    deriveEventMessage: fallbackMessageFromEvent,
    events: [],
  }
  const sessions = new Map([['main', mainSession], ['side', sideSession]])
  const query = {
    async readSurface(id) {
      const session = sessions.get(id)
      if (!session) throw new Error('missing')
      return { events: session.id === 'main' ? [...session.events] : [] }
    },
  }
  const state = { definition: undefined, warnings: [], webRoute: undefined }
  const ctx = {
    logger: { warn(message) { state.warnings.push(String(message)) } },
    on(name, listener) { listeners.set(name, listener); return () => listeners.delete(name) },
    effect(effect) { return effect() },
    get(name) { return name === 'sessionQuery' ? query : undefined },
    sessions: {
      list: () => [...sessions.values()],
      get: id => sessions.get(id),
    },
    systemPrompt: { context(definition) { state.definition = definition; return () => {} } },
    webServer: { register(route) { state.webRoute = route; return () => {} } },
  }
  return { ctx, state, listeners, sessions, mainSession, sideSession, query }
}

const tick = () => new Promise(resolve => setTimeout(resolve, 0))

test('Host plugin registers a required live prompt context and syncs only new main messages', async () => {
  const harness = hostHarness()
  assert.deepEqual([...hostInject], ['systemPrompt', 'sessions', 'sessionQuery', 'webServer'])
  applyHost(harness.ctx)
  await tick()
  const definition = harness.state.definition
  assert.ok(definition)
  assert.equal(definition.name, SHARED_CONTEXT_NAME)
  assert.equal(definition.order, SHARED_CONTEXT_ORDER)
  assert.equal(definition.required, true)
  assert.equal(definition.interpolate, false)
  assert.equal(harness.state.webRoute.path, '/api/side-chat')
  assert.equal(harness.state.webRoute.auth, 'required')

  // Initial hydration: main seqs 0 and 1 are inherited by the side child, so no delta exists.
  assert.equal(definition.text({ session: harness.sideSession }), '')
  assert.equal(definition.text({ session: harness.mainSession }), '')
  assert.equal(definition.text({}), '')

  // A committed main message updates the cache via session/event and immediately reaches the next side step.
  const next = userEvent(2, 'live main follow-up')
  harness.mainSession.events.push(next)
  harness.mainSession.surface.nodes.push(next.seq)
  harness.listeners.get('session/event')(harness.mainSession, next)
  const live = definition.text({ session: harness.sideSession })
  assert.match(live, /live main follow-up/)
  assert.doesNotMatch(live, /inherited first|inherited answer/)

  // Main keeps its own log: the plugin reading it never appends or replaces an event.
  assert.deepEqual(harness.mainSession.events.map(event => event.seq), [0, 1, 2])

  // Writing into the side Session is not observed by the main Session's context.
  const sideOnly = userEvent(3, 'only in the side chat')
  harness.sideSession.events.push(sideOnly)
  harness.listeners.get('session/event')(harness.sideSession, sideOnly)
  assert.equal(definition.text({ session: harness.mainSession }), '')
  assert.match(definition.text({ session: harness.sideSession }), /live main follow-up/)
  assert.doesNotMatch(definition.text({ session: harness.sideSession }), /only in the side chat/)
  assert.deepEqual(harness.mainSession.events.map(event => event.seq), [0, 1, 2],
    'a side-chat event must not append to or replace main-chat log entries')
})

test('Host hydration is idempotent and logs no warnings for a normal live pair', async () => {
  const harness = hostHarness()
  applyHost(harness.ctx)
  await tick()
  await tick()
  harness.listeners.get('session/created')(harness.mainSession)
  harness.listeners.get('agent/created')({ agent: { session: harness.sideSession } })
  await tick()
  assert.equal(harness.state.definition.text({ session: harness.sideSession }), '')
  assert.deepEqual(harness.state.warnings, [])
})

function callWebRoute(handler, { method = 'GET', url, body }) {
  return new Promise((resolve, reject) => {
    const bytes = body === undefined ? [] : [Buffer.from(JSON.stringify(body), 'utf8')]
    const request = {
      method, url, headers: {},
      async *[Symbol.asyncIterator]() { for (const byte of bytes) yield byte },
    }
    let status = 200
    let payload = ''
    const response = {
      headersSent: false,
      setHeader() {},
      writeHead(nextStatus) { status = nextStatus; this.headersSent = true },
      end(value) { payload = String(value ?? ''); this.headersSent = true; resolve({ status, body: JSON.parse(payload) }) },
    }
    Promise.resolve(handler(request, response)).catch(reject)
  })
}

test('per-side-chat context injection can be turned off and persists across Host reload', async () => {
  const first = hostHarness()
  applyHost(first.ctx)
  await tick()
  const definition = first.state.definition
  const handler = first.state.webRoute.handler

  const next = userEvent(2, 'live main update before toggling')
  first.mainSession.events.push(next)
  first.mainSession.surface.nodes.push(next.seq)
  first.listeners.get('session/event')(first.mainSession, next)
  assert.match(definition.text({ session: first.sideSession }), /live main update before toggling/)

  let result = await callWebRoute(handler, { url: '/api/side-chat/context?sessionId=side' })
  assert.equal(result.status, 200)
  assert.equal(result.body.enabled, true)

  const blocked = path.join(testHome, 'side-chat', 'context-injection.json')
  fs.mkdirSync(blocked, { recursive: true })
  try {
    const failed = await callWebRoute(handler, {
      method: 'POST', url: '/api/side-chat/context', body: { sessionId: 'side', enabled: false },
    })
    assert.equal(failed.status, 500)
    assert.match(definition.text({ session: first.sideSession }), /live main update/)
  } finally { fs.rmdirSync(blocked) }

  result = await callWebRoute(handler, {
    method: 'POST', url: '/api/side-chat/context', body: { sessionId: 'side', enabled: false },
  })
  assert.equal(result.status, 200)
  assert.equal(result.body.enabled, false)
  assert.equal(definition.text({ session: first.sideSession }), '',
    'no main-chat context is injected while the side chat has opted out')

  // A fresh Host plugin instance reads the same preference file, as after a reload.
  const second = hostHarness()
  applyHost(second.ctx)
  await tick()
  const later = userEvent(2, 'live main update after reload')
  second.mainSession.events.push(later)
  second.mainSession.surface.nodes.push(later.seq)
  second.listeners.get('session/event')(second.mainSession, later)
  assert.equal(second.state.definition.text({ session: second.sideSession }), '',
    'the opt-out survives a Host plugin reload')

  result = await callWebRoute(second.state.webRoute.handler, {
    method: 'POST', url: '/api/side-chat/context', body: { sessionId: 'side', enabled: true },
  })
  assert.equal(result.status, 200)
  assert.equal(result.body.enabled, true)
  assert.match(second.state.definition.text({ session: second.sideSession }), /live main update after reload/)

  // Bad requests are rejected explicitly and cannot change a preference.
  result = await callWebRoute(handler, {
    method: 'POST', url: '/api/side-chat/context', body: { sessionId: 'not-a-side-chat', enabled: false },
  })
  assert.equal(result.status, 404)
  assert.equal(result.body.ok, false)
  result = await callWebRoute(handler, { method: 'POST', url: '/api/side-chat/context', body: { sessionId: 'side' } })
  assert.equal(result.status, 400)
  result = await callWebRoute(handler, { method: 'GET', url: '/api/side-chat/nope' })
  assert.equal(result.status, 404)
})

test('bounded delta retains newest messages and marks omissions', () => {
  const child = { header: { origin: 'side', parentSession: 'a' }, inheritedEventCount: 0 }
  const parent = { surface: { nodes: [0, 1] }, deriveEventMessage: e => e }
  const events = new Map(['x'.repeat(10000), 'latest'].map((text, i) => [i, { role: 'user', content: [{ type: 'text', text }] }]))
  const delta = sharedContextText(child, parent, { events }, 1024)
  assert.ok(delta.length <= 1024)
  assert.match(delta, /omitted/)
  assert.match(delta, /latest$/)
  assert.ok(sharedContextText(child, parent, { events }, 0).length > 10000)
})

test('modes, selected events and reasoning isolation',()=>{
 const cache=cached(newEvents),session={surface:{nodes:[4,5,6]}}
 const read=(mode,selected)=>sharedContextText(child,session,cache,48000,{mode,selected})
 assert.equal(read('off'),'')
 assert.doesNotMatch(read('light'),/new file content/)
 assert.doesNotMatch(read('smart',[5]),/new main request|HIDDEN/)
 assert.match(read('full',[6]),/new file content/)
})
