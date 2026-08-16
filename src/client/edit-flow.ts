import type { ClientContext, SessionId, WorkspaceId } from '@deepseek-ai/dsh-client-runtime/client'
import type {} from '@deepseek-ai/dsh-client-ui-conversation/client'

/** User-facing failure categories for the edit flow. */
export type MessageEditErrorCode =
  | 'history'
  | 'workspace'
  | 'draftConflict'
  | 'session'
  | 'replace'
  | 'generic'

/** Expected edit-flow failure with a stable localization key. */
export class MessageEditError extends Error {
  /** @param code - User-facing failure category. */
  constructor(readonly code: MessageEditErrorCode) {
    super(`message edit failed: ${code}`)
    this.name = 'MessageEditError'
  }
}

/** Input required to create an editable branch. */
export interface MessageEditRequest {
  sessionId: SessionId
  messageSeq: number
  text: string
}

function historyFingerprint(snapshot: {
  readonly hasMore: boolean
  readonly nodes: readonly unknown[]
  readonly turnEnds: ReadonlyMap<number, number>
  readonly turnTimings: ReadonlyMap<number, unknown>
}): string {
  return `${snapshot.hasMore}:${snapshot.nodes.length}:${snapshot.turnEnds.size}:${snapshot.turnTimings.size}`
}

function latestTurnEndBefore(snapshot: {
  readonly turnEnds: ReadonlyMap<number, number>
}, messageSeq: number): number | undefined {
  let latest: number | undefined
  for (const seq of snapshot.turnEnds.values()) {
    if (seq < messageSeq && (latest === undefined || seq > latest)) latest = seq
  }
  return latest
}

async function previousTurnEnd(
  ctx: ClientContext,
  sessionId: SessionId,
  messageSeq: number,
): Promise<number | undefined> {
  const session = ctx.sessions.binding(sessionId)?.session
  if (session === undefined) throw new MessageEditError('session')

  let stagnantPages = 0
  for (let page = 0; page < 256; page += 1) {
    const snapshot = session.getSnapshot()
    const seq = latestTurnEndBefore(snapshot, messageSeq)
    if (seq !== undefined) return seq
    if (!snapshot.hasMore) return undefined

    const before = historyFingerprint(snapshot)
    await session.loadOlder()
    const after = session.getSnapshot()
    stagnantPages = historyFingerprint(after) === before ? stagnantPages + 1 : 0
    if (stagnantPages >= 3) throw new MessageEditError('history')
  }
  throw new MessageEditError('history')
}

interface MessageEditTarget {
  sessionId: SessionId
  workspaceId: WorkspaceId
  cleanupOnFailure: boolean
}

function sourceWorkspace(ctx: ClientContext, sessionId: SessionId): {
  workspaceId: WorkspaceId
} {
  const workspace = ctx.workspaces.list.getSnapshot().items
    .find(item => item.sessionIds.includes(sessionId))
  if (workspace === undefined) throw new MessageEditError('workspace')
  return workspace
}

async function targetSession(ctx: ClientContext, request: MessageEditRequest): Promise<MessageEditTarget> {
  const { workspaceId } = sourceWorkspace(ctx, request.sessionId)
  const atSeq = await previousTurnEnd(ctx, request.sessionId, request.messageSeq)
  if (atSeq !== undefined) {
    const sessionId = await ctx.sessions.fork({
      sessionId: request.sessionId,
      atSeq,
    })
    return { sessionId, workspaceId, cleanupOnFailure: true }
  }

  const sessionId = await ctx.workspaces.connectWorkspace(workspaceId)
  return { sessionId, workspaceId, cleanupOnFailure: false }
}

/**
 * Create or reuse the session that precedes a sent message, then put the
 * original plain text in its composer without submitting it.
 * @param ctx - Client root context with session, workspace, and conversation services.
 * @param request - Source session, durable message sequence, and original message text.
 * @returns the session selected for editing.
 */
export async function createMessageEditDraft(
  ctx: ClientContext,
  request: MessageEditRequest,
): Promise<SessionId> {
  let target: MessageEditTarget | undefined
  let targetOpened = false
  try {
    const currentTarget = await targetSession(ctx, request)
    target = currentTarget
    const actx = ctx.sessions.scope(currentTarget.sessionId)
    if (actx === undefined) throw new MessageEditError('session')

    const input = ctx.conversation.input.for(actx)
    const existing = input.state.getSnapshot().draft
    if (existing !== '' && existing !== request.text) throw new MessageEditError('draftConflict')
    input.setDraft(request.text)

    const targetFace = ctx.sessions.binding(currentTarget.sessionId)?.session
    if (targetFace === undefined) throw new MessageEditError('session')
    const sourceTitle = ctx.sessions.list.getSnapshot().byId[request.sessionId]?.title
    if (sourceTitle !== undefined && sourceTitle !== '') {
      const renamed = await targetFace.rename(sourceTitle)
      if (!renamed.ok) throw new MessageEditError('replace')
    }

    await ctx.workspaces.insertSessionBefore(
      currentTarget.workspaceId,
      currentTarget.sessionId,
      request.sessionId,
    )
    ctx.sessions.open(currentTarget.sessionId)
    targetOpened = true
    await ctx.workspaces.archiveSession(request.sessionId)
    return currentTarget.sessionId
  } catch (error) {
    if (targetOpened) ctx.sessions.open(request.sessionId)
    if (target?.cleanupOnFailure === true) {
      try {
        await ctx.workspaces.archiveSession(target.sessionId)
      } catch {
        // Preserve the original replacement failure when cleanup also fails.
      }
    }
    if (error instanceof MessageEditError) throw error
    throw new MessageEditError(target === undefined ? 'generic' : 'replace')
  }
}

/** Focus the active composer after navigation has mounted it. */
export function focusComposer(): void {
  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(() => {
      const textarea = document.querySelector<HTMLTextAreaElement>(
        '[data-composer-card] textarea:not([disabled])',
      )
      if (textarea === null) return
      textarea.focus()
      textarea.setSelectionRange(textarea.value.length, textarea.value.length)
    })
  })
}
