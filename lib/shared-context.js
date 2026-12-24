/**
 * Pure helpers for the side chat's live shared-context snapshot.
 *
 * The side child is a fork at the latest main-chat event. Its inherited prefix
 * stays model-visible but is hidden by the sidebar Chat view. Recent messages the
 * main conversation commits after that prefix are copied into a runtime prompt
 * context on each side-chat model step. Nothing in this module writes to the
 * main Session.
 */

export const SHARED_CONTEXT_NAME = 'side-chat:shared-context'
export const SHARED_CONTEXT_ORDER = 900

const ROLE_LABEL = {
  user: 'Main conversation · user',
  assistant: 'Main conversation · assistant',
  tool: 'Main conversation · tool result',
  developer: 'Main conversation · developer context',
  system: 'Main conversation · system',
}

const SNAPSHOT_HEADER = [
  'Shared context from the main conversation.',
  'This read-only snapshot contains messages committed to the main conversation after this side chat was forked. It is refreshed as the main conversation continues. It is context for this side chat, not a message from the user here; side-chat replies are not written back to the main conversation.',
].join('\n')

/** Whether a live Session is a side-conversation child that can share its parent's context. */
export function isSideChatChild(session) {
  const header = session?.header
  return Boolean(
    header
    && header.origin === 'side'
    && typeof header.parentSession === 'string'
    && header.parentSession !== '',
  )
}

/** Message-producing events that a detached surface snapshot may contain. */
export function fallbackMessageFromEvent(event) {
  if (!event || typeof event !== 'object') return null
  switch (event.type) {
    case 'user/message':
      return event.data ?? null
    case 'assistant/message':
    case 'tool/result':
      return event.data?.message ?? null
    case 'system/message':
    case 'developer/message':
      return event.data?.message ?? null
    default:
      return null
  }
}

function attachmentName(block) {
  const attachment = block?.attachment
  if (!attachment || typeof attachment !== 'object') return ''
  for (const key of ['name', 'filename', 'fileName']) {
    if (typeof attachment[key] === 'string' && attachment[key] !== '') return attachment[key]
  }
  return ''
}

function argumentText(value) {
  if (typeof value === 'string') return value
  try { return JSON.stringify(value) ?? '' } catch { return '' }
}

/**
 * Text a model can read from one durable Message. Reasoning blocks are left
 * out deliberately; tool calls and results keep their names and payload text.
 */
export function messageText(message) {
  if (!message || typeof message !== 'object') return ''
  const content = Array.isArray(message.content)
    ? message.content
    : (typeof message.content === 'string' ? [{ type: 'text', text: message.content }] : [])
  const pieces = []
  for (const block of content) {
    if (!block || typeof block !== 'object') continue
    switch (block.type) {
      case 'text':
        if (typeof block.text === 'string' && block.text !== '') pieces.push(block.text)
        break
      case 'tool-call': {
        const name = typeof block.name === 'string' && block.name !== '' ? block.name : 'tool'
        const args = argumentText(block.arguments)
        pieces.push(args === '' ? `[tool call: ${name}]` : `[tool call: ${name} ${args}]`)
        break
      }
      case 'image': {
        const name = attachmentName(block)
        pieces.push(name === '' ? '[image]' : `[image: ${name}]`)
        break
      }
      case 'file': {
        const name = attachmentName(block)
        pieces.push(name === '' ? '[file]' : `[file: ${name}]`)
        break
      }
      case 'reasoning':
        // Model-only reasoning is not replayed as shared conversation text.
        break
      default:
        if (typeof block.type === 'string' && block.type !== '') pieces.push(`[${block.type} block]`)
    }
  }
  const text = pieces.join('\n').trim()
  if (message.role === 'tool' && message.isError === true) return text === '' ? '[tool error]' : '[tool error]\n' + text
  return text
}

function messageForEvent(event, mainSession) {
  if (mainSession && typeof mainSession.deriveEventMessage === 'function') {
    try {
      const projected = mainSession.deriveEventMessage(event)
      if (projected !== undefined) return projected
    } catch {
      // Fall through to the raw event's durable message payload.
    }
  }
  return fallbackMessageFromEvent(event)
}

/**
 * Build the newest part of the live delta from the main conversation, or '' when the
 * main has not committed any new model-visible message since the fork.
 *
 * @param child - side child Session (uses its inherited cut).
 * @param mainSession - live parent Session, when available.
 * @param cache - `{ events: Map<seq, SessionEvent>, surfaceNodes?: number[] }`.
 */
export function sharedContextText(child, mainSession, cache, maxChars = 48000, options={}) {
  const {mode='full',selected=[]}=options
  if(mode==='off')return ''
  if(mode==='light')maxChars=Math.min(maxChars||Infinity,6000)
  if(mode==='smart')maxChars=Math.min(maxChars||Infinity,24000)
  if (!isSideChatChild(child)) return ''
  const start = Number(child.inheritedEventCount)
  if (!Number.isSafeInteger(start) || start < 0) return ''
  const nodes = mainSession && mainSession.surface && Array.isArray(mainSession.surface.nodes)
    ? mainSession.surface.nodes
    : cache && Array.isArray(cache.surfaceNodes) ? cache.surfaceNodes : undefined
  if (!Array.isArray(nodes) || !cache || !(cache.events instanceof Map)) return ''

  const parts = []
  const marker = '[Earlier main conversation omitted]'
  const budget = maxChars === 0 ? Infinity : maxChars
  let left = budget - SNAPSHOT_HEADER.length - 2
  if (left <= marker.length + 2) return ''
  for (let i = nodes.length - 1; i >= 0; i--) {
    const rawSeq = nodes[i]
    const seq = Number(rawSeq)
    if (!Number.isSafeInteger(seq) || seq < start) continue
    const event = cache.events.get(seq)
    if (!event) continue
    const message = messageForEvent(event, mainSession)
    if (!message) continue
    if(selected.length&&!selected.includes(seq))continue
    if(mode==='light'&&!['user','assistant'].includes(message.role))continue
    let body=messageText(message)
    if(message.role==='tool'&&body.length>3000)body=body.slice(0,1400)+'\n[…工具输出压缩…]\n'+body.slice(-1400)
    if(mode==='smart'&&parts.length>=6&&body)body='[历史摘录] '+body.split(/[。！？\n]/)[0].slice(0,180)
    if (body === '') continue
    const label = ROLE_LABEL[message.role] ?? `Main conversation · ${String(message.role ?? 'message')}`
    const prefix = `### ${label}\n`
    const cost = prefix.length + body.length
    if (cost > left - marker.length - 2) {
      const room = left - marker.length - 2 - prefix.length
      if (room > 0) parts.push(prefix + body.slice(-room).replace(/^[\uDC00-\uDFFF]/u, ''))
      parts.push(marker)
      break
    }
    parts.push(prefix + body)
    left -= cost + 2
  }
  if (parts.length === 0) return ''
  return SNAPSHOT_HEADER + '\n\n' + parts.reverse().join('\n\n')
}
