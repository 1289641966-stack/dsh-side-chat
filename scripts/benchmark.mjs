import assert from 'node:assert/strict'
import { sharedContextText } from '../lib/shared-context.js'
import { measure } from './measure.mjs'
const child = { header: { origin:'side', parentSession:'main' }, inheritedEventCount:0 }
const nodes = Array.from({length:10000}, (_,i) => i)
const events = new Map(nodes.map(i => [i, { role:'user', content:[{ type:'text', text:'x'.repeat(500) + i }] }]))
let reads = 0
const parent = { surface:{ nodes }, deriveEventMessage(event) { reads++; return event } }
await measure('shared-context', () => {
  reads = 0
  const delta = sharedContextText(child, parent, {events})
  assert.ok(delta.length <= 48000 && delta.endsWith('9999'))
  assert.ok(reads <= 100)
  return { messages:nodes.length, reads, chars:delta.length }
})
