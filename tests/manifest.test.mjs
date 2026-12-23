import assert from 'node:assert/strict'
import { existsSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const readJson = name => JSON.parse(readFileSync(path.join(root, name), 'utf8'))

test('manifest declares a web client, host patch, and supported DSH range', () => {
  const pkg = readJson('package.json')
  assert.equal(pkg.name, '@local/dsh-side-chat')
  assert.equal(pkg.type, 'module')
  assert.equal(pkg.engines.dsh, '^0.3.0-rc.4')
  assert.equal(pkg.exports['.'], './index.js')
  assert.equal(pkg.exports['./client'], './client.js')
  assert.equal(pkg.exports['./icon'], './icon.svg')
  assert.equal(pkg.dsh.bundle.patch, './cordis.patch.yml')
  assert.equal(pkg.dsh.client.platform, 'web')
  assert.equal(pkg.dsh.client.immediately, true)
  assert.ok(pkg.dsh.client.inject.includes('@deepseek-ai/dsh-client-ui-sidebar-right'))
  assert.ok(pkg.dsh.client.inject.includes('@deepseek-ai/dsh-client-ui-conversation'))
  assert.ok(pkg.dsh.client.inject.includes('@deepseek-ai/dsh-client-resources'))
  for (const required of ['index.js', 'client.js', 'lib/*.js', 'cordis.patch.yml', 'locale/*.json', 'icon.svg', 'README.md']) {
    assert.ok(pkg.files.includes(required), `files must include ${required}`)
  }
  for (const relative of ['index.js', 'client.js', 'lib/shared-context.js', 'cordis.patch.yml', 'locale/zh.json', 'locale/en.json', 'icon.svg', 'README.md']) {
    assert.equal(existsSync(path.join(root, relative)), true, `${relative} must exist`)
  }
})

test('patch inserts exactly this plugin under its stable row id', () => {
  const patch = readFileSync(path.join(root, 'cordis.patch.yml'), 'utf8')
  assert.match(patch, /^\s*-\s+insert:/m)
  assert.match(patch, /^\s*-\s+id:\s*side-chat\s*$/m)
  assert.match(patch, /^\s*name:\s*'@local\/dsh-side-chat'\s*$/m)
})

test('both plugin locales carry useful display metadata and no dangling detail path', () => {
  const zh = readJson('locale/zh.json').meta
  const en = readJson('locale/en.json').meta
  assert.equal(zh.title, '侧边聊天')
  assert.match(zh.description, /侧边聊天/)
  assert.match(zh.description, /附件/)
  assert.match(zh.description, /模型/)
  assert.match(zh.description, /共享主对话上下文/)
  assert.match(zh.description, /实时同步/)
  assert.match(zh.description, /不显示主对话记录/)
  assert.match(zh.description, /注入主对话上下文/)
  assert.match(zh.description, /默认开启/)
  assert.match(zh.description, /关闭后/)
  assert.equal(en.title, 'Side chat')
  assert.match(en.description, /Side chat/)
  assert.match(en.description, /attachments/)
  assert.match(en.description, /model selection/)
  assert.match(en.description, /share the main conversation's context/)
  assert.match(en.description, /synchronized/)
  assert.match(en.description, /Inject main-chat context/)
  assert.match(en.description, /on by default/)
  assert.match(en.description, /when off/i)
  assert.equal(zh.detail, undefined)
  assert.equal(en.detail, undefined)
  assert.ok(readFileSync(path.join(root, 'README.md'), 'utf8').length > 500)
})

test('icon is a small, self-contained SVG with the expected geometry', () => {
  const icon = readFileSync(path.join(root, 'icon.svg'), 'utf8')
  assert.match(icon, /^<svg\b/)
  assert.match(icon, /width="36"/)
  assert.match(icon, /height="36"/)
  assert.match(icon, /viewBox="0 0 36 36"/)
  assert.doesNotMatch(icon, /<script|<style|<image|<foreignObject|<text|\son\w+=/i)
  assert.ok(statSync(path.join(root, 'icon.svg')).size < 256 * 1024)
})

test('client runtime has only the React runtime import and loads through the module loader', () => {
  const source = readFileSync(path.join(root, 'client.js'), 'utf8')
  assert.match(source, /window\.__ModuleLoader__\.load\(\{/)
  assert.match(source, /id: '@local\/dsh-side-chat'/)
  assert.deepEqual([...source.matchAll(/require\((['"])(.*?)\1\)/g)].map(match => match[2]), ['react'])
})
