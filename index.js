/**
 * Host half of the side-chat bundle.
 *
 * The Sidebar child is a normal side-classified fork. Its inherited prefix is
 * hidden in the Chat view. This half supplies the *live* continuation of the
 * main conversation as a durable runtime-context snapshot before each side
 * model step. It only reads the main Session; side-chat output never reaches
 * the main Session log or context.
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {
  SHARED_CONTEXT_NAME,
  SHARED_CONTEXT_ORDER,
  isSideChatChild,
  sharedContextText,
} from './lib/shared-context.js'
import { trackNativeUninstall, removeOwnedPath } from './lib/uninstall.js'

export const inject = ['systemPrompt', 'sessions', 'sessionQuery', 'webServer']

export function apply(ctx) {
  const cleanupOnUninstall = trackNativeUninstall(ctx, '@local/dsh-side-chat')
  const caches = new Map()
  let disposed = false
  const dshHome = process.env.DSH_HOME && process.env.DSH_HOME.trim() !== ''
    ? path.resolve(process.env.DSH_HOME.trim())
    : path.join(os.homedir(), '.dsh')
  const prefsPath = path.join(dshHome, 'side-chat', 'context-injection.json')
  let injectionPrefs = {}
  try {
    const parsed = JSON.parse(fs.readFileSync(prefsPath, 'utf8'))
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) injectionPrefs = parsed
  } catch { /* no preference file yet: every side chat defaults to injected context */ }

  function cacheFor(sessionId) {
    let cache = caches.get(sessionId)
    if (cache === undefined) {
      cache = { events: new Map(), surfaceNodes: undefined, hydrated: false, loading: undefined }
      caches.set(sessionId, cache)
    }
    return cache
  }

  function warn(message) {
    try { ctx.logger?.warn?.(`side-chat: ${message}`) } catch { /* logging is best effort */ }
  }

  function injectionEnabled(sessionId) {
    return injectionPrefs[sessionId] !== false
  }

  function persistInjectionPrefs() {
    try {
      fs.mkdirSync(path.dirname(prefsPath), { recursive: true })
      const temporary = prefsPath + '.tmp'
      fs.writeFileSync(temporary, JSON.stringify(injectionPrefs), 'utf8')
      fs.renameSync(temporary, prefsPath)
    } catch (error) {
      warn(`could not save context-injection preference: ${error instanceof Error ? error.message : String(error)}`)
    }
  }

  function sendJson(response, status, payload) {
    if (response.headersSent) return
    const body = Buffer.from(JSON.stringify(payload), 'utf8')
    response.writeHead(status, {
      'content-type': 'application/json; charset=utf-8',
      'content-length': body.length,
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    })
    response.end(body)
  }

  async function readJsonBody(request) {
    const chunks = []
    let size = 0
    for await (const chunk of request) {
      const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
      size += bytes.length
      if (size > 16 * 1024) throw new Error('request body too large')
      chunks.push(bytes)
    }
    if (size === 0) return {}
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  }

  /** Per-side-chat choice: whether the next side model request receives main-chat context. */
  async function handleContextPreferenceRequest(request, response) {
    try {
      const url = new URL(request.url || '/', 'http://localhost')
      const prefix = '/api/side-chat'
      if (url.pathname !== prefix + '/context') {
        sendJson(response, 404, { ok: false, error: { code: 'NOT_FOUND', message: 'unknown side-chat endpoint' } })
        return
      }
      if (request.method === 'GET') {
        const sessionId = url.searchParams.get('sessionId') || ''
        sendJson(response, 200, { ok: true, enabled: injectionEnabled(sessionId) })
        return
      }
      if (request.method !== 'POST') {
        response.setHeader?.('allow', 'GET, POST')
        sendJson(response, 405, { ok: false, error: { code: 'METHOD_NOT_ALLOWED', message: 'use GET or POST' } })
        return
      }
      let body
      try { body = await readJsonBody(request) } catch {
        sendJson(response, 400, { ok: false, error: { code: 'INVALID_JSON', message: 'body must be JSON' } })
        return
      }
      const sessionId = body && typeof body.sessionId === 'string' ? body.sessionId : ''
      if (sessionId === '' || typeof body.enabled !== 'boolean') {
        sendJson(response, 400, { ok: false, error: { code: 'INVALID_REQUEST', message: 'sessionId and boolean enabled are required' } })
        return
      }
      const session = ctx.sessions.get(sessionId)
      if (session === undefined || !isSideChatChild(session)) {
        sendJson(response, 404, { ok: false, error: { code: 'NOT_SIDE_CHAT', message: 'the session is not a live side chat' } })
        return
      }
      injectionPrefs[sessionId] = body.enabled
      persistInjectionPrefs()
      sendJson(response, 200, { ok: true, enabled: body.enabled })
    } catch (error) {
      sendJson(response, 500, { ok: false, error: { code: 'INTERNAL_ERROR', message: error instanceof Error ? error.message : String(error) } })
    }
  }

  async function readSurfaceSafe(sessionId) {
    try {
      const query = ctx.get('sessionQuery')
      if (query && typeof query.readSurface === 'function') return await query.readSurface(sessionId)
    } catch {
      // Fall back to the live Session read below.
    }
    return undefined
  }

  async function hydrate(session) {
    const cache = cacheFor(session.id)
    if (cache.hydrated) return
    if (cache.loading !== undefined) return cache.loading
    cache.loading = (async () => {
      try {
        const surface = await readSurfaceSafe(session.id)
        if (surface && Array.isArray(surface.events)) {
          for (const event of surface.events) cache.events.set(Number(event.seq), event)
          cache.surfaceNodes = surface.events.map(event => Number(event.seq))
          cache.hydrated = true
          return
        }
        if (typeof session.readEvents === 'function') {
          const events = await session.readEvents(0, Number(session.seq))
          for (const event of events) cache.events.set(Number(event.seq), event)
          cache.surfaceNodes = Array.from(session.surface.nodes, seq => Number(seq))
          cache.hydrated = true
        }
      } catch (error) {
        if (!disposed) warn(`could not read shared context for ${session.id}: ${error instanceof Error ? error.message : String(error)}`)
      }
    })().finally(() => {
      cache.loading = undefined
    })
    return cache.loading
  }

  async function hydrateCold(sessionId) {
    const cache = cacheFor(sessionId)
    if (cache.hydrated) return
    if (cache.loading !== undefined) return cache.loading
    cache.loading = (async () => {
      try {
        const surface = await readSurfaceSafe(sessionId)
        if (!surface || !Array.isArray(surface.events)) return
        for (const event of surface.events) cache.events.set(Number(event.seq), event)
        cache.surfaceNodes = surface.events.map(event => Number(event.seq))
        cache.hydrated = true
      } catch (error) {
        if (!disposed) warn(`could not read shared context for ${sessionId}: ${error instanceof Error ? error.message : String(error)}`)
      }
    })().finally(() => {
      cache.loading = undefined
    })
    return cache.loading
  }

  ctx.on('session/event', (session, event) => {
    if (disposed) return
    const cache = cacheFor(session.id)
    cache.events.set(Number(event.seq), event)
    try {
      cache.surfaceNodes = Array.from(session.surface.nodes, seq => Number(seq))
    } catch {
      // A disposed session leaves the last known surface addresses in the cache.
    }
  })

  ctx.on('session/created', (session) => {
    cacheFor(session.id)
    void hydrate(session)
  })

  ctx.on('session/disposed', (session) => {
    const cache = cacheFor(session.id)
    try {
      cache.surfaceNodes = Array.from(session.surface.nodes, seq => Number(seq))
    } catch { /* keep the last known surface */ }
  })

  // `agent/created` is serial: waiting here means a resumed or freshly forked
  // side agent has its parent's history cached before its first step.
  ctx.on('agent/created', async (payload) => {
    try {
      const child = payload?.agent?.session
      if (!isSideChatChild(child)) return
      const parentId = child.header.parentSession
      const parent = ctx.sessions.get(parentId)
      if (parent !== undefined) await hydrate(parent)
      else await hydrateCold(parentId)
    } catch (error) {
      if (!disposed) warn(`agent context hydration failed: ${error instanceof Error ? error.message : String(error)}`)
    }
  })

  ctx.effect(() => ctx.systemPrompt.context({
    name: SHARED_CONTEXT_NAME,
    order: SHARED_CONTEXT_ORDER,
    required: true,
    interpolate: false,
    text: (assembly) => {
      if (disposed) return ''
      const child = assembly && (assembly.session ?? assembly.agent?.session)
      if (!isSideChatChild(child)) return ''
      const parentId = child.header.parentSession
      if (!injectionEnabled(child.id)) return ''
      const parent = ctx.sessions.get(parentId)
      const cache = cacheFor(parentId)
      if (!cache.hydrated) {
        if (parent !== undefined) void hydrate(parent)
        else void hydrateCold(parentId)
        return ''
      }
      try {
        return sharedContextText(child, parent, cache)
      } catch (error) {
        warn(`shared context assembly failed: ${error instanceof Error ? error.message : String(error)}`)
        return ''
      }
    },
  }), 'side-chat: live shared context')

  ctx.effect(() => ctx.webServer.register({
    kind: 'prefix',
    path: '/api/side-chat',
    auth: 'required',
    handler: handleContextPreferenceRequest,
  }), 'side-chat: context-injection preference API')

  // Cold-start hydration: listener registration above is synchronous, so a
  // restarted plugin catches up existing live Session logs before use.
  for (const session of ctx.sessions.list()) void hydrate(session)

  ctx.effect(() => async () => {
    if (!cleanupOnUninstall()) return
    // Only the per-side-chat injection preferences belong to this plugin.
    // Side-chat transcripts are regular DSH Sessions and remain user history.
    await removeOwnedPath(path.join(dshHome, 'side-chat'))
  }, 'side-chat: remove injection preferences on native uninstall')
}
