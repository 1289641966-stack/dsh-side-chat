import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const plain = value => JSON.parse(JSON.stringify(value))

function loadClient() {
  let loaded
  const sandbox = {
    window: {
      __ModuleLoader__: {
        load(definition) { loaded = definition },
      },
    },
    console,
    Promise,
    URL,
    URLSearchParams,
    encodeURIComponent,
    AbortController,
    __DSH_SIDE_CHAT_TEST__: true,
  }
  vm.createContext(sandbox)
  vm.runInContext(readFileSync(path.join(root, 'client.js'), 'utf8'), sandbox, { filename: 'client.js' })
  assert.ok(loaded, 'client module must register through window.__ModuleLoader__.load')

  const React = {
    createElement(type, props, ...children) { return { type, props, children } },
    useRef(value) { return { current: value } },
    useState(value) { return [typeof value === 'function' ? value() : value, () => {}] },
    useEffect() {},
    useLayoutEffect() {},
    Fragment: Symbol('Fragment'),
  }
  const plugin = loaded.factory((id) => {
    assert.equal(id, 'react')
    return React
  })
  return { loaded, plugin, React, sandbox }
}

function makeHarness() {
  let localeId = 'zh'
  const calls = {
    effects: [], injects: [], tabs: [], slotInjections: [], slots: [], locales: [], resourceProviders: [], retained: [],
  }
  let dictionaries
  const locale = {
    register(ns, dicts) {
      calls.locales.push(ns)
      dictionaries = dicts
      return () => {}
    },
    bind(ns) {
      assert.equal(ns, 'sideChat')
      return key => dictionaries[localeId]?.[key] ?? key
    },
  }
  const sessions = {
    binding: () => undefined,
    list: { getSnapshot: () => ({ byId: { 'child-1': { displayTitle: 'Main (1)' } } }) },
    retain(childId, options) {
      calls.retained.push({ childId, options })
      return {
        sessionId: childId,
        released: false,
        release() { this.released = true },
      }
    },
  }
  const sidebarRightTabs = { register(definition) { calls.tabs.push(definition); return () => {} } }
  const slots = {
    inject(key, callback) { calls.slotInjections.push(key); return callback() },
    register(options, component) { calls.slots.push({ options, component }); return () => {} },
  }
  const resources = { register(provider) { calls.resourceProviders.push(provider); return () => {} } }
  const uiWorkspace = { openWorkspace() {}, openSession() {} }
  const services = { sidebarRightTabs, sessions, slots, resources, uiWorkspace }
  function effect(effect) { const dispose = effect(); calls.effects.push(dispose); return dispose }
  const scope = {
    effect,
    get(name) { return services[name] },
    slots,
  }
  const ctx = {
    locale,
    effect,
    inject(names, callback) { calls.injects.push(names); callback(scope) },
  }
  return { ctx, calls, services, setLocale(value) { localeId = value } }
}

test('module factory registers its resource, guide entry, tab type, and embedded conversation', () => {
  const { loaded, plugin, React } = loadClient()
  assert.equal(loaded.id, '@local/dsh-side-chat')
  assert.deepEqual([...plugin.inject], ['slots', 'locale'])
  const harness = makeHarness()
  plugin.apply(harness.ctx)

  assert.deepEqual(harness.calls.locales, ['sideChat'])
  assert.deepEqual(plain(harness.calls.injects), [['sidebarRightTabs', 'sessions', 'slots', 'resources']])
  assert.equal(harness.calls.resourceProviders.length, 1)
  assert.equal(harness.calls.resourceProviders[0].protocol, 'sidechat')
  assert.equal(harness.calls.tabs.length, 1)
  const definition = harness.calls.tabs[0]
  assert.equal(definition.id, '@local/dsh-side-chat')
  assert.equal(definition.kind, 'side-chat')
  assert.equal(definition.priority, 'extension')
  assert.deepEqual(Array.from(definition.patterns), ['dsh-resource://sidechat/session/**'])
  assert.equal(definition.canOpen('dsh-resource://sidechat/session/child-1'), true)
  assert.equal(definition.canOpen('dsh-resource://sidechat/session/child-1?extra=1'), false)
  assert.equal(definition.title('ignored'), '侧边聊天')
  assert.equal(definition.title('dsh-resource://sidechat/session/child-1'), 'Main (1)')
  assert.equal(definition.guide.length, 1)
  const entry = definition.guide[0]
  assert.equal(entry.id, 'side-chat')
  assert.equal(entry.order, 15)
  assert.equal(entry.title(), '基于当前对话的侧边聊天')
  assert.equal(entry.description(), '共享当前对话的上下文，不显示主对话记录')
  const glyph = entry.icon({ size: 26, className: 'glyph-test' })
  assert.equal(glyph.type, 'svg')
  assert.equal(glyph.props.className, 'glyph-test')
  assert.equal(glyph.props.width, 26)
  assert.equal(glyph.props['aria-hidden'], true)
  assert.ok(glyph.children.length > 0)

  assert.deepEqual(Array.from(harness.calls.slotInjections), ['sidebar.right.pane.tab', 'sideChat.conversation'])
  assert.equal(harness.calls.slots.length, 2)
  assert.equal(harness.calls.slots[0].options.name, 'sidebar.right.pane.tab')
  assert.equal(harness.calls.slots[0].options.key, definition.id)
  assert.deepEqual(plain(harness.calls.slots[0].options.children), {
    'sideChat.conversation': { kind: 'single', scope: 'session' },
  })
  assert.equal(typeof harness.calls.slots[0].component, 'function')
  assert.equal(harness.calls.slots[1].options.name, 'sideChat.conversation')
  assert.equal(typeof harness.calls.slots[1].component, 'function')
  for (const dispose of harness.calls.effects) assert.equal(typeof dispose, 'function')
  assert.ok(React)

  harness.setLocale('en')
  assert.equal(definition.title('ignored'), 'Side chat')
  assert.equal(entry.title(), 'Side chat from this conversation')
  assert.equal(entry.description(), 'Share this conversation’s context without showing its history')
})

test('resource provider retains the child with conversation facet and releases it on abort', async () => {
  const { plugin } = loadClient()
  const harness = makeHarness()
  plugin.apply(harness.ctx)
  const provider = harness.calls.resourceProviders[0]
  const controller = new AbortController()
  const stream = provider.open('dsh-resource://sidechat/session/child-1', { signal: controller.signal })
  const first = await stream.next()
  assert.equal(first.done, false)
  assert.equal(first.value.ok, true)
  assert.equal(first.value.value.reference.sessionId, 'child-1')
  assert.equal(harness.calls.retained.length, 1)
  assert.equal(harness.calls.retained[0].options.facets.conversation, true)
  assert.equal(harness.calls.retained[0].options.signal, controller.signal)
  controller.abort()
  const second = await stream.next()
  assert.equal(second.done, true)
  assert.equal(first.value.value.reference.released, true)
})

test('English and Chinese dictionaries cover the same keys', () => {
  const { plugin } = loadClient()
  const { STRINGS } = plugin.__testing
  assert.deepEqual(Object.keys(STRINGS.en).sort(), Object.keys(STRINGS.zh).sort())
  for (const key of Object.keys(STRINGS.en)) {
    assert.equal(typeof STRINGS.en[key], 'string')
    assert.equal(typeof STRINGS.zh[key], 'string')
    assert.ok(STRINGS.en[key].length > 0)
    assert.ok(STRINGS.zh[key].length > 0)
  }
})

function assertThemeOnly(css) {
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b/i)
  assert.doesNotMatch(css.replaceAll('white-space', ''), /\brgba?\(|\bhsla?\(|\b(?:white|black|red|blue|green|gray|grey)\b/i)
  assert.doesNotMatch(css, /@import|url\(|expression\(/i)
  for (const match of css.matchAll(/var\((--[a-z0-9-]+)\)/g)) assert.match(match[1], /^--dsw-alias-/)
}

test('CSS reads only host alias tokens and hides inherited/context rows inside our own wrapper', () => {
  const { plugin } = loadClient()
  const { CSS, CONVERSATION_CSS } = plugin.__testing
  assertThemeOnly(CSS)
  assertThemeOnly(CONVERSATION_CSS)
  assert.match(CSS, /var\(--dsw-alias-bg-base\)/)
  assert.match(CSS, /var\(--dsw-alias-label-primary\)/)
  assert.match(CSS, /var\(--dsw-alias-label-secondary\)/)
  assert.match(CSS, /var\(--dsw-alias-state-error-primary\)/)
  assert.match(CSS, /prefers-reduced-motion: reduce/)
  assert.match(CONVERSATION_CSS, /\.dsh-side-chat-conversation \[data-chat-flow-kind="inherited-history"\]/)
  assert.match(CONVERSATION_CSS, /\.dsh-side-chat-conversation \[data-chat-flow-kind="context"\]/)
  assert.match(CONVERSATION_CSS, /\.dsh-side-chat-context-bar\b/)
  assert.match(CONVERSATION_CSS, /\.dsh-side-chat-context-switch\b/)
  assert.match(CONVERSATION_CSS, /\.dsh-side-chat-context-switch-thumb\b/)
})

test('side-chat resource addresses parse to and from a child Session id', () => {
  const { plugin } = loadClient()
  const { sideChatAddress, parseSideChatAddress } = plugin.__testing
  assert.equal(sideChatAddress('session-123'), 'dsh-resource://sidechat/session/session-123')
  assert.equal(sideChatAddress('session/a b'), 'dsh-resource://sidechat/session/session%2Fa%20b')
  assert.equal(parseSideChatAddress(sideChatAddress('session/a b')), 'session/a b')
  assert.equal(parseSideChatAddress('dsh-resource://subagentchat/session/session-123'), undefined)
  assert.equal(parseSideChatAddress('dsh-resource://sidechat/session/session-123?x=1'), undefined)
  assert.equal(parseSideChatAddress('dsh-resource://sidechat/session/'), undefined)
  assert.equal(parseSideChatAddress('not a url'), undefined)
})

test('fork options use a clean Host cut first and only fall back to the latest durable event', async () => {
  const { plugin } = loadClient()
  const { latestDurableSeq, buildForkOptions, forkSideChat } = plugin.__testing
  const window = {
    entries: [
      { type: 'event', event: { type: 'turn/start', seq: 10 } },
      { type: 'event', event: { type: 'assistant/message', seq: 11 } },
      { type: 'transient', event: { type: 'assistant/live-chunk', seq: 12 } },
    ],
  }
  const sessions = { binding: id => id === 'main' ? { eventSource: { getSnapshot: () => window } } : undefined }
  assert.equal(latestDurableSeq(sessions, 'main'), 11)
  assert.equal(latestDurableSeq(sessions, 'missing'), undefined)
  assert.deepEqual(plain(buildForkOptions('main', 11)), {
    sessionId: 'main', atSeq: 11, origin: 'side', increaseTitle: true,
  })
  const noEvents = { binding: () => ({ eventSource: { getSnapshot: () => ({ entries: [] }) } }) }
  assert.deepEqual(plain(buildForkOptions('empty')), {
    sessionId: 'empty', origin: 'side', increaseTitle: true,
  })
  const onCreated = () => {}
  assert.equal(buildForkOptions('main', undefined, onCreated).onCreated, onCreated)
  const broken = { binding: () => { throw new Error('gone') } }
  assert.equal(latestDurableSeq(broken, 'main'), undefined)

  const calls = []
  const created = []
  const fallbackSessions = {
    ...sessions,
    async fork(options) {
      calls.push(plain(options))
      if (calls.length === 1) throw { code: 'session/fork-unavailable' }
      options.onCreated?.('child-fallback')
      return 'child-fallback'
    },
  }
  assert.equal(await forkSideChat(fallbackSessions, 'main', id => created.push(id)), 'child-fallback')
  assert.equal('atSeq' in calls[0], false, 'the first attempt delegates the clean cut to the Host')
  assert.equal(calls[1].atSeq, 11)
  assert.deepEqual(created, ['child-fallback'])

  const nonRetryable = { ...sessions, async fork() { throw { code: 'gateway/bad-request' } } }
  await assert.rejects(() => forkSideChat(nonRetryable, 'main'), error => error.code === 'gateway/bad-request')
  const unavailable = { binding: () => undefined, async fork() { throw { code: 'session/fork-unavailable' } } }
  await assert.rejects(() => forkSideChat(unavailable, 'main'), error => error.code === 'session/fork-unavailable')
})

test('fork errors map to friendly copy while retaining bounded technical details', () => {
  const { plugin } = loadClient()
  const { errorCodeOf, errorCopyKeyOf, errorDetailOf } = plugin.__testing
  assert.equal(errorCodeOf({ rpcError: { code: 'session/fork-unavailable', message: 'no completed turn' } }), 'session/fork-unavailable')
  assert.equal(errorCopyKeyOf({ rpcError: { code: 'session/fork-unavailable', message: 'x' } }), 'errorNoContext')
  assert.equal(errorCopyKeyOf({ code: 'session/migration-required' }), 'errorMigration')
  assert.equal(errorCopyKeyOf({ code: 'gateway/bad-request' }), 'errorSource')
  assert.equal(errorCopyKeyOf({ code: 'something/new' }), 'errorGeneric')
  assert.equal(errorCopyKeyOf({ code: '__proto__' }), 'errorGeneric')
  assert.equal(errorDetailOf({ rpcError: { code: 'session/fork-unavailable', message: 'x'.repeat(700) } }).length, 600)
  assert.match(errorDetailOf({ rpcError: { code: 'session/fork-unavailable', message: 'none' } }), /^session\/fork-unavailable: none$/)
  assert.equal(errorDetailOf(null), '')
})

test('the conversation tab folds inherited history instead of showing main chat rows', () => {
  const source = readFileSync(path.join(root, 'client.js'), 'utf8')
  assert.match(source, /uiConversation\.binding\(reference\.sessionId\)\.setInheritedHistoryFolded\(true\)/)
  assert.match(source, /children: \{ \[CONVERSATION_SLOT\]: \{ kind: 'single', scope: 'session' \} \}/)
  assert.match(source, /SessionProvider, \{ session: reference \}/)
  assert.match(source, /role: 'switch'/)
  assert.match(source, /'aria-checked': injectionOn/)
  assert.match(source, /const CONTEXT_PREF_ENDPOINT = '\/api\/side-chat\/context'/)
  assert.match(source, /t\('injectContextToggle'\)/)
  assert.match(source, /contextOnNote/)
  assert.match(source, /t\('sharedStatusHint'\)/)
})
