window.__ModuleLoader__.load({
  id: '@local/dsh-side-chat',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const NS = 'sideChat'
    const TAB_ID = '@local/dsh-side-chat'
    const TAB_KIND = 'side-chat'
    const GUIDE_ID = 'side-chat'
    const GUIDE_ORDER = 15
    const GUIDE_KIND = 'guide'
    const RESOURCE_PROTOCOL = 'sidechat'
    const ADDRESS_PREFIX = 'dsh-resource://sidechat/session/'
    const CONVERSATION_SLOT = 'sideChat.conversation'
    const CONTEXT_PREF_ENDPOINT = '/api/side-chat/context'

    const STRINGS = {
      zh: {
        tabTitle: '侧边聊天',
        guideTitle: '基于当前对话的侧边聊天',
        guideDescription: '共享当前对话的上下文，不显示主对话记录',
        loadingTitle: '正在准备侧边聊天',
        loadingHint: '正在连接主对话的共享上下文…',
        errorTitle: '暂时无法开启侧边聊天',
        errorNoContext: '当前主对话还没有可共享的上下文。请先在主对话中开始对话，然后再试。',
        errorMigration: '主对话需要先完成数据升级。请回到主对话打开一次，然后再试。',
        errorSource: '这份对话不能作为侧边聊天的来源。请回到普通主对话后再试。',
        errorOpen: '侧边聊天已创建，但右侧聊天视图未能打开。你可以重试，或在主面板中打开它。',
        errorGeneric: '创建侧边聊天时遇到了问题。请稍后重试。',
        errorDetails: '技术详情',
        retry: '重试',
        backToTools: '返回开始界面',
        openInMain: '在主面板中打开',
        openingConversation: '正在打开侧边聊天…',
        openingConversationFailed: '暂时无法打开这份侧边聊天。',
        injectContextToggle: '注入主对话上下文',
        contextOnNote: '已开启 · 仅显示本侧聊',
        contextOffNote: '未注入 · 仅显示本侧聊',
        contextToggleFailed: '切换失败，请重试',
        sharedStatusHint: '开启后，主对话新增的内容会在侧聊下次发送前同步；关闭后，后续侧聊请求不再注入主对话上下文。侧聊消息始终不会写回主对话。',
      },
      en: {
        tabTitle: 'Side chat',
        guideTitle: 'Side chat from this conversation',
        guideDescription: 'Share this conversation’s context without showing its history',
        loadingTitle: 'Preparing your side chat',
        loadingHint: 'Connecting to the main conversation’s shared context…',
        errorTitle: 'Side chat could not start',
        errorNoContext: 'The main conversation has no context to share yet. Start a conversation in the main chat, then try again.',
        errorMigration: 'The main conversation must finish its data migration first. Open it once in the main chat, then try again.',
        errorSource: 'This conversation cannot be used as the source of a side chat. Return to a regular main conversation and try again.',
        errorOpen: 'The side chat was created, but the sidebar chat view did not open. Retry, or open it in the main panel.',
        errorGeneric: 'Something went wrong while starting the side chat. Please try again.',
        errorDetails: 'Technical details',
        retry: 'Retry',
        backToTools: 'Back to tools',
        openInMain: 'Open in main panel',
        openingConversation: 'Opening this side chat…',
        openingConversationFailed: 'This side chat could not be opened.',
        injectContextToggle: 'Inject main-chat context',
        contextOnNote: 'On · only this side chat is shown',
        contextOffNote: 'Off · side-chat content only',
        contextToggleFailed: 'Could not change this setting. Try again.',
        sharedStatusHint: 'When on, new main-chat context is synchronized before the next side-chat send. When off, later side-chat requests do not receive main-chat context. Side-chat messages are never written to the main conversation.',
      },
    }

    const ERROR_COPY = {
      'session/fork-unavailable': 'errorNoContext',
      'session/migration-required': 'errorMigration',
      'gateway/bad-request': 'errorSource',
      'session/not-found': 'errorSource',
    }

    const CSS = [
      '.dsh-side-chat-root { box-sizing: border-box; display: flex; width: 100%; min-height: 100%; padding: 24px 18px; color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; line-height: 1.5; text-align: center; }',
      '.dsh-side-chat-view { display: flex; flex-direction: column; align-items: center; width: 100%; max-width: 320px; margin: auto; }',
      '.dsh-side-chat-message { display: flex; flex-direction: column; align-items: center; width: 100%; }',
      '.dsh-side-chat-badge { display: flex; align-items: center; justify-content: center; width: 52px; height: 52px; margin-bottom: 16px; border: 0.5px solid var(--dsw-alias-border-l1); border-radius: 16px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }',
      '.dsh-side-chat-root[data-side-chat-state="error"] .dsh-side-chat-badge { color: var(--dsw-alias-state-error-primary); }',
      '.dsh-side-chat-title { margin: 0 0 6px; color: var(--dsw-alias-label-primary); font-size: 15px; font-weight: 600; line-height: 22px; }',
      '.dsh-side-chat-copy { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 20px; text-wrap: pretty; }',
      '.dsh-side-chat-spinner { box-sizing: border-box; width: 18px; height: 18px; margin-top: 16px; border: 2px solid var(--dsw-alias-border-l2); border-top-color: var(--dsw-alias-label-primary); border-radius: 50%; animation: dsh-side-chat-spin 700ms linear infinite; }',
      '@keyframes dsh-side-chat-spin { to { transform: rotate(360deg); } }',
      '.dsh-side-chat-actions { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 8px; margin-top: 18px; }',
      '.dsh-side-chat-button { box-sizing: border-box; height: 32px; padding: 0 14px; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 10px; outline: none; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; line-height: 20px; cursor: pointer; }',
      '.dsh-side-chat-button:hover { background: var(--dsw-alias-bg-layer-2); }',
      '.dsh-side-chat-button:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }',
      '.dsh-side-chat-button--primary { border-color: var(--dsw-alias-label-primary); background: var(--dsw-alias-label-primary); color: var(--dsw-alias-bg-base); }',
      '.dsh-side-chat-button--primary:hover { background: var(--dsw-alias-label-primary); opacity: 0.86; }',
      '.dsh-side-chat-details { box-sizing: border-box; align-self: stretch; max-width: 100%; margin-top: 14px; color: var(--dsw-alias-label-secondary); font-size: 12px; text-align: left; }',
      '.dsh-side-chat-details summary { cursor: pointer; text-align: center; user-select: none; }',
      '.dsh-side-chat-detail-text { box-sizing: border-box; max-height: 120px; margin: 8px 0 0; padding: 8px 10px; overflow: auto; border-radius: 8px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); font: inherit; white-space: pre-wrap; overflow-wrap: anywhere; }',
      '@media (prefers-reduced-motion: reduce) { .dsh-side-chat-spinner { animation: none; } }',
    ].join('\n')

    const CONVERSATION_CSS = [
      '.dsh-side-chat-conversation { display: flex; flex-direction: column; width: 100%; height: 100%; min-width: 0; min-height: 0; }',
      '.dsh-side-chat-conversation-body { display: flex; flex: 1 1 auto; width: 100%; min-width: 0; min-height: 0; }',
      '.dsh-side-chat-context-bar { display: flex; flex: 0 0 auto; flex-wrap: wrap; align-items: center; justify-content: center; gap: 4px 10px; padding: 5px 12px; border-bottom: 0.5px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12px; line-height: 18px; text-align: center; }',
      '.dsh-side-chat-context-toggle { display: inline-flex; align-items: center; gap: 6px; padding: 0; border: 0; border-radius: 4px; background: transparent; color: var(--dsw-alias-label-primary); font: inherit; font-size: 12px; line-height: 18px; cursor: pointer; }',
      '.dsh-side-chat-context-toggle:disabled { cursor: default; opacity: 0.65; }',
      '.dsh-side-chat-context-toggle:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }',
      '.dsh-side-chat-context-switch { box-sizing: border-box; position: relative; display: inline-block; flex: 0 0 auto; width: 24px; height: 14px; border-radius: 999px; background: var(--dsw-alias-border-l2); transition: background 120ms ease; }',
      '.dsh-side-chat-context-switch[data-on="true"] { background: var(--dsw-alias-brand-primary); }',
      '.dsh-side-chat-context-switch-thumb { position: absolute; top: 2px; left: 2px; width: 10px; height: 10px; border-radius: 50%; background: var(--dsw-alias-bg-base); transition: transform 120ms ease; }',
      '.dsh-side-chat-context-switch[data-on="true"] .dsh-side-chat-context-switch-thumb { transform: translateX(10px); }',
      '.dsh-side-chat-context-note { color: var(--dsw-alias-label-secondary); }',
      '.dsh-side-chat-context-error { color: var(--dsw-alias-state-error-primary); }',
      '@media (prefers-reduced-motion: reduce) { .dsh-side-chat-context-switch, .dsh-side-chat-context-switch-thumb { transition: none; } }',
      // The fork prefix is model context, not side-chat transcript. The host
      // fold removes its rows; this also hides the leftover divider and the
      // runtime-context snapshot rows that carry live main-chat updates.
      '.dsh-side-chat-conversation [data-chat-flow-kind="inherited-history"],',
      '.dsh-side-chat-conversation [data-chat-flow-kind="context"] { display: none !important; }',
      '.dsh-side-chat-resource-status { display: flex; flex: 1 1 auto; flex-direction: column; align-items: center; justify-content: center; width: 100%; min-height: 0; padding: 24px 18px; box-sizing: border-box; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 13px; line-height: 20px; text-align: center; }',
    ].join('\n')

    /** Small, theme-aware mark for the guide card. */
    function SideChatGlyph({ size = 26, className }) {
      return h('svg', {
        className,
        width: size,
        height: size,
        viewBox: '0 0 28 28',
        fill: 'none',
        'aria-hidden': true,
        focusable: false,
      },
        h('path', {
          d: 'M2 8.7A4.2 4.2 0 0 1 6.2 4.5h6.2a4.2 4.2 0 0 1 4.2 4.2v4a4.2 4.2 0 0 1-4.2 4.2H8.4L4.8 19.5v-2.7A4.2 4.2 0 0 1 2 12.7V8.7Z',
          fill: 'currentColor',
          opacity: 0.28,
        }),
        h('path', {
          d: 'M2 8.7A4.2 4.2 0 0 1 6.2 4.5h6.2a4.2 4.2 0 0 1 4.2 4.2v4a4.2 4.2 0 0 1-4.2 4.2H8.4L4.8 19.5v-2.7A4.2 4.2 0 0 1 2 12.7V8.7Z',
          stroke: 'currentColor',
          strokeWidth: 1.6,
          strokeLinejoin: 'round',
        }),
        h('rect', { x: 18.2, y: 11.8, width: 8.2, height: 9.7, rx: 3.2, fill: 'currentColor' }),
        h('path', { d: 'M21.2 20.7 20.2 24l3.8-2.5Z', fill: 'currentColor' }),
      )
    }

    function sideChatAddress(childId) {
      return ADDRESS_PREFIX + encodeURIComponent(childId)
    }

    /** Parse our own resource address into its side child Session id. */
    function parseSideChatAddress(value) {
      let url
      try { url = new URL(value) } catch (_invalidUrl) { return undefined }
      if (url.protocol !== 'dsh-resource:' || url.hostname.toLowerCase() !== RESOURCE_PROTOCOL) return undefined
      const parts = url.pathname.split('/').filter(Boolean)
      if (parts.length !== 2 || parts[0] !== 'session' || url.search !== '') return undefined
      try {
        const id = decodeURIComponent(parts[1])
        return id === '' ? undefined : id
      } catch (_invalidEncoding) {
        return undefined
      }
    }

    function errorCodeOf(error) {
      if (!error || typeof error !== 'object') return undefined
      if (error.rpcError && typeof error.rpcError.code === 'string') return error.rpcError.code
      if (typeof error.code === 'string') return error.code
      if (error.error && typeof error.error.code === 'string') return error.error.code
      return undefined
    }

    function errorCopyKeyOf(error) {
      const code = errorCodeOf(error)
      return code && Object.prototype.hasOwnProperty.call(ERROR_COPY, code) ? ERROR_COPY[code] : 'errorGeneric'
    }

    function errorDetailOf(error) {
      if (!error) return ''
      let detail = ''
      if (typeof error === 'string') detail = error
      else if (error.rpcError && typeof error.rpcError.message === 'string') detail = error.rpcError.code ? error.rpcError.code + ': ' + error.rpcError.message : error.rpcError.message
      else if (typeof error.message === 'string') detail = error.message
      else detail = String(error)
      return detail.slice(0, 600)
    }

    /**
     * The fork boundary is the latest durable main-chat event. The Host closes
     * a running turn with synthetic fork markers; that inherited prefix is
     * hidden in this tab and remains only as model context. Later main events
     * are supplied live by the Host prompt-context provider.
     */
    function latestDurableSeq(sessions, sessionId) {
      try {
        const binding = sessions.binding(sessionId)
        if (!binding || !binding.eventSource) return undefined
        const snapshot = binding.eventSource.getSnapshot()
        const entries = snapshot && Array.isArray(snapshot.entries) ? snapshot.entries : []
        for (let index = entries.length - 1; index >= 0; index -= 1) {
          const entry = entries[index]
          if (entry && entry.type === 'event' && entry.event && typeof entry.event.seq === 'number') {
            return entry.event.seq
          }
        }
      } catch (_unavailable) {
        // A hidden or replaced binding is not required to build the fork request.
      }
      return undefined
    }

    function buildForkOptions(sessionId, atSeq, onCreated) {
      return {
        sessionId,
        ...(atSeq === undefined ? {} : { atSeq }),
        origin: 'side',
        increaseTitle: true,
        ...(onCreated === undefined ? {} : { onCreated }),
      }
    }

    /**
     * Prefer the Host's clean latest-completed-turn boundary. Only when the
     * main has no completed turn yet do we let the Host close the in-flight
     * turn at its latest durable event, so a running first turn never blocks
     * opening a side chat.
     */
    async function forkSideChat(sessions, sessionId, onCreated) {
      try {
        return await sessions.fork(buildForkOptions(sessionId, undefined, onCreated))
      } catch (error) {
        if (errorCodeOf(error) !== 'session/fork-unavailable') throw error
        const atSeq = latestDurableSeq(sessions, sessionId)
        if (atSeq === undefined) throw error
        return await sessions.fork(buildForkOptions(sessionId, atSeq, onCreated))
      }
    }

    function waitForAbort(signal) {
      if (signal.aborted) return Promise.resolve()
      return new Promise((resolve) => {
        signal.addEventListener('abort', () => { resolve() }, { once: true })
      })
    }

    /** Local View for the shared embedded Conversation: always Chat. */
    function FixedChatConversationView(props) {
      return h(React.Fragment, null, props.renderSlot('conversation.session', { view: 'chat' }))
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        const t = ctx.locale.bind(NS)

        ctx.effect(
          () => ctx.locale.register(NS, { zh: STRINGS.zh, en: STRINGS.en }),
          'side-chat: UI dictionaries',
        )

        ctx.inject(['sidebarRightTabs', 'sessions', 'slots', 'resources'], (scope) => {
          const sidebarRightTabs = scope.get('sidebarRightTabs')
          const sessions = scope.get('sessions')
          const resources = scope.get('resources')
          if (!sidebarRightTabs || !sessions || !resources) return

          const uiWorkspace = scope.get('uiWorkspace')
          const uiConversation = scope.get('uiConversation')
          const openWorkspace = (workspaceId, adopt) => {
            if (uiWorkspace && typeof uiWorkspace.openWorkspace === 'function') return uiWorkspace.openWorkspace(workspaceId, adopt)
            return Promise.resolve()
          }
          const openInMain = uiWorkspace && typeof uiWorkspace.openSession === 'function'
            ? childId => uiWorkspace.openSession(childId)
            : undefined

          // One fork per (source Session, launcher tab, retry attempt). Keeping
          // the promise deduplicates React Strict Mode's setup/cleanup/setup
          // pair and a late remount while the original fork is still pending.
          const launches = new Map()
          function ensureLaunch(sessionId, tabId, attempt) {
            const key = String(sessionId) + '\u0000' + String(tabId) + '\u0000' + String(attempt)
            const existing = launches.get(key)
            if (existing) return existing
            const entry = { childId: undefined, promise: undefined }
            entry.promise = Promise.resolve()
              .then(() => forkSideChat(sessions, sessionId, (childId) => {
                entry.childId = childId
              }))
              .then((childId) => {
                if (typeof childId !== 'string' || childId === '') throw new Error('session fork returned no child session')
                entry.childId = childId
                return childId
              })
            launches.set(key, entry)
            return entry
          }

          function SideChatLauncher(props) {
            const { sessionId, useTabInfo } = props
            const tabInfo = useTabInfo()
            const tab = tabInfo.tab
            const actionsRef = React.useRef(tab.actions)
            actionsRef.current = tab.actions
            const [attempt, setAttempt] = React.useState(0)
            const [problem, setProblem] = React.useState(null)

            React.useEffect(() => {
              let active = true
              const entry = ensureLaunch(sessionId, tab.id, attempt)
              function openChat(childId) {
                try {
                  actionsRef.current.openResource(sideChatAddress(childId), { replaceTab: true })
                } catch (error) {
                  setProblem({ reason: 'open', childId, detail: errorDetailOf(error) })
                }
              }
              entry.promise.then((childId) => {
                if (!active) return
                openChat(childId)
              }, (error) => {
                if (!active) return
                // onCreated reports a child that exists even when fork later
                // rejects (for example, title rename or workspace attachment
                // failed). Open it instead of stranding it or forking again.
                if (entry.childId) {
                  openChat(entry.childId)
                  return
                }
                setProblem({ reason: errorCopyKeyOf(error), detail: errorDetailOf(error) })
              })
              return () => { active = false }
            }, [sessionId, tab.id, attempt])

            function retry() {
              if (problem && problem.childId) {
                try {
                  actionsRef.current.openResource(sideChatAddress(problem.childId), { replaceTab: true })
                  return
                } catch (error) {
                  setProblem({ reason: 'open', childId: problem.childId, detail: errorDetailOf(error) })
                  return
                }
              }
              setProblem(null)
              setAttempt(value => value + 1)
            }

            function backToTools() {
              try {
                actionsRef.current.openTab(GUIDE_KIND, { replaceTab: true })
              } catch (error) {
                setProblem(current => current
                  ? { ...current, detail: errorDetailOf(error) }
                  : { reason: 'errorGeneric', detail: errorDetailOf(error) })
              }
            }

            function openChildInMain() {
              if (!openInMain || !problem || !problem.childId) return
              try {
                openInMain(problem.childId)
              } catch (error) {
                setProblem(current => current
                  ? { ...current, detail: errorDetailOf(error) }
                  : { reason: 'errorGeneric', detail: errorDetailOf(error) })
              }
            }

            const failed = problem !== null
            const state = failed ? 'error' : 'loading'
            const copyKey = failed ? (problem.reason === 'open' ? 'errorOpen' : problem.reason) : 'loadingHint'
            const showOpenInMain = failed && Boolean(problem.childId) && Boolean(openInMain)

            return h('div', { className: 'dsh-side-chat-root', 'data-side-chat-state': state },
              h('style', null, CSS),
              h('div', { className: 'dsh-side-chat-view' },
                h('div', {
                  className: 'dsh-side-chat-message',
                  role: failed ? 'alert' : 'status',
                  'aria-live': failed ? 'assertive' : 'polite',
                  ...(failed ? {} : { 'aria-busy': 'true' }),
                },
                  h('div', { className: 'dsh-side-chat-badge' }, h(SideChatGlyph, { size: 30 })),
                  h('div', { className: 'dsh-side-chat-title' }, t(failed ? 'errorTitle' : 'loadingTitle')),
                  h('p', { className: 'dsh-side-chat-copy' }, t(copyKey)),
                  ...(failed ? [] : [h('span', { className: 'dsh-side-chat-spinner', 'aria-hidden': true })]),
                ),
                ...(failed && problem.detail
                  ? [h('details', { className: 'dsh-side-chat-details' },
                      h('summary', null, t('errorDetails')),
                      h('pre', { className: 'dsh-side-chat-detail-text' }, problem.detail),
                    )]
                  : []),
                ...(failed
                  ? [h('div', { className: 'dsh-side-chat-actions' },
                      h('button', {
                        type: 'button',
                        className: 'dsh-side-chat-button dsh-side-chat-button--primary',
                        onClick: retry,
                      }, t('retry')),
                      ...(showOpenInMain
                        ? [h('button', {
                            type: 'button',
                            className: 'dsh-side-chat-button',
                            onClick: openChildInMain,
                          }, t('openInMain'))]
                        : []),
                      h('button', {
                        type: 'button',
                        className: 'dsh-side-chat-button',
                        onClick: backToTools,
                      }, t('backToTools')),
                    )]
                  : []),
              ),
            )
          }

          /** The embedded Conversation occurrence for one side child Session. */
          function SideChatConversationPanel({ sessionId, useSession, useConversation, useSessions, renderFactorySlot }) {
            const session = useSession(value => value)
            const conversation = useConversation(value => value)
            const active = conversation.activeTargets.size > 0
              || (!session.blank && !session.awaitingFirstTurn)
              || session.running
            const shellPhase = active ? 'active' : session.promptAttempted ? 'engaging' : 'blank'
            const summaryBlank = useSessions(state => state.byId[sessionId]?.blank)
            const settling = shellPhase === 'blank' && session.openState === 'loading' && summaryBlank !== true
            const hero = shellPhase === 'blank' && (session.openState === 'open' || summaryBlank === true)
            const phase = settling ? 'settling' : hero ? 'hero' : 'active'
            return renderFactorySlot('conversation.content', {
              variant: 'embedded',
              phase,
              hero,
              onWorkspaceSelected: openWorkspace,
            }, {
              slots: { views: FixedChatConversationView },
            })
          }

          function SideChatConversationTab(props) {
            const { useTabInfo, useResource, SessionProvider } = props
            const { tab } = useTabInfo()
            const resource = useResource(tab.contentId)
            const reference = resource.value === undefined ? undefined : resource.value.reference
            const foldRef = React.useRef(undefined)
            const [contextInjection, setContextInjection] = React.useState(null)
            const [contextSaving, setContextSaving] = React.useState(false)
            const [contextError, setContextError] = React.useState(false)
            React.useLayoutEffect(() => {
              if (reference === undefined || foldRef.current === reference) return
              foldRef.current = reference
              try {
                if (uiConversation && typeof uiConversation.binding === 'function') {
                  uiConversation.binding(reference.sessionId).setInheritedHistoryFolded(true)
                }
              } catch (_foldUnavailable) {
                // The Host still shares the context even if this UI binding cannot fold.
              }
            }, [reference])
            const childSessionId = reference === undefined ? undefined : reference.sessionId
            React.useEffect(() => {
              if (childSessionId === undefined) return undefined
              let cancelled = false
              fetch(`${CONTEXT_PREF_ENDPOINT}?sessionId=${encodeURIComponent(childSessionId)}`, {
                credentials: 'same-origin',
              }).then(response => response.json()).then((data) => {
                if (cancelled) return
                if (data && data.ok === true && typeof data.enabled === 'boolean') setContextInjection(data.enabled)
                else setContextInjection(true)
              }).catch(() => {
                if (!cancelled) setContextInjection(true)
              })
              return () => { cancelled = true }
            }, [childSessionId])

            async function toggleContextInjection() {
              if (childSessionId === undefined || contextSaving || contextInjection === null) return
              const next = !contextInjection
              setContextInjection(next)
              setContextSaving(true)
              setContextError(false)
              try {
                const response = await fetch(CONTEXT_PREF_ENDPOINT, {
                  method: 'POST',
                  credentials: 'same-origin',
                  headers: { 'content-type': 'application/json' },
                  body: JSON.stringify({ sessionId: childSessionId, enabled: next }),
                })
                const data = await response.json().catch(() => null)
                if (!response.ok || !data || data.ok !== true) throw new Error('context-injection preference rejected')
                if (typeof data.enabled === 'boolean') setContextInjection(data.enabled)
              } catch (_requestFailed) {
                setContextInjection(!next)
                setContextError(true)
              } finally {
                setContextSaving(false)
              }
            }

            if (reference === undefined) {
              const loading = resource.status !== 'failed'
              const backToTools = () => {
                try { tab.actions.openTab(GUIDE_KIND, { replaceTab: true }) } catch { /* tab may already be gone */ }
              }
              return h('div', { className: 'dsh-side-chat-conversation', 'aria-busy': loading ? 'true' : undefined },
                h('style', null, CSS + '\n' + CONVERSATION_CSS),
                h('div', { className: 'dsh-side-chat-resource-status', role: loading ? 'status' : 'alert' },
                  h('div', { className: 'dsh-side-chat-resource-message' }, t(loading ? 'openingConversation' : 'openingConversationFailed')),
                  ...(loading ? [] : [h('div', { className: 'dsh-side-chat-actions' },
                    h('button', { type: 'button', className: 'dsh-side-chat-button', onClick: backToTools }, t('backToTools')),
                  )]),
                ),
              )
            }
            const injectionOn = contextInjection === true
            const toggleDisabled = contextInjection === null || contextSaving
            return h('div', { className: 'dsh-side-chat-conversation' },
              h('style', null, CONVERSATION_CSS),
              h('div', {
                className: 'dsh-side-chat-context-bar',
              },
                h('button', {
                  type: 'button',
                  role: 'switch',
                  'aria-checked': injectionOn,
                  className: 'dsh-side-chat-context-toggle',
                  disabled: toggleDisabled,
                  title: t('sharedStatusHint'),
                  onClick: toggleContextInjection,
                },
                  h('span', {
                    className: 'dsh-side-chat-context-switch',
                    'data-on': injectionOn ? 'true' : 'false',
                    'aria-hidden': true,
                  }, h('span', { className: 'dsh-side-chat-context-switch-thumb' })),
                  t('injectContextToggle'),
                ),
                ...(contextInjection === null
                  ? []
                  : [h('span', { className: 'dsh-side-chat-context-note' },
                      t(injectionOn ? 'contextOnNote' : 'contextOffNote'))]),
                ...(contextError
                  ? [h('span', { className: 'dsh-side-chat-context-error', role: 'alert' }, t('contextToggleFailed'))]
                  : []),
              ),
              h('div', { className: 'dsh-side-chat-conversation-body' },
                h(SessionProvider, { session: reference }, props.renderSlot(CONVERSATION_SLOT, {})),
              ),
            )
          }

          function SideChatTab(props) {
            const { tab } = props.useTabInfo()
            if (parseSideChatAddress(tab.contentId) !== undefined) return h(SideChatConversationTab, props)
            return h(SideChatLauncher, props)
          }

          scope.effect(
            () => resources.register({
              protocol: RESOURCE_PROTOCOL,
              async *open(address, { signal }) {
                const childId = parseSideChatAddress(address)
                if (childId === undefined) throw new Error(`invalid side-chat resource address: ${address}`)
                if (signal.aborted) return
                const reference = sessions.retain(childId, {
                  source: 'sidebarChat',
                  facets: { conversation: true },
                  signal,
                })
                try {
                  yield { ok: true, value: { reference } }
                  await waitForAbort(signal)
                } finally {
                  reference.release()
                }
              },
            }),
            'side-chat: conversation resource',
          )

          scope.effect(
            () => sidebarRightTabs.register({
              id: TAB_ID,
              kind: TAB_KIND,
              patterns: [`${ADDRESS_PREFIX}**`],
              priority: 'extension',
              canOpen: address => parseSideChatAddress(address) !== undefined,
              title: (address) => {
                const childId = parseSideChatAddress(address)
                if (childId === undefined) return t('tabTitle')
                const summary = sessions.list.getSnapshot().byId[childId]
                return summary?.displayTitle ?? summary?.title ?? t('tabTitle')
              },
              guide: [{
                id: GUIDE_ID,
                order: GUIDE_ORDER,
                title: () => t('guideTitle'),
                description: () => t('guideDescription'),
                icon: SideChatGlyph,
              }],
            }),
            'side-chat: guide entry and tab type',
          )

          scope.effect(
            () => scope.slots.inject('sidebar.right.pane.tab', () => scope.slots.register({
              name: 'sidebar.right.pane.tab',
              key: TAB_ID,
              children: { [CONVERSATION_SLOT]: { kind: 'single', scope: 'session' } },
            }, SideChatTab)),
            'side-chat: launcher and conversation tab body',
          )

          scope.effect(
            () => scope.slots.inject(CONVERSATION_SLOT, () => scope.slots.register({
              name: CONVERSATION_SLOT,
            }, SideChatConversationPanel)),
            'side-chat: embedded conversation',
          )
        })
      },
      ...(typeof globalThis !== 'undefined' && globalThis.__DSH_SIDE_CHAT_TEST__ === true
        ? {
            __testing: {
              STRINGS,
              CSS,
              CONVERSATION_CSS,
              TAB_ID,
              TAB_KIND,
              GUIDE_ID,
              GUIDE_ORDER,
              CONVERSATION_SLOT,
              sideChatAddress,
              parseSideChatAddress,
              errorCodeOf,
              errorCopyKeyOf,
              errorDetailOf,
              latestDurableSeq,
              buildForkOptions,
              forkSideChat,
            },
          }
        : {}),
    }
  },
})
