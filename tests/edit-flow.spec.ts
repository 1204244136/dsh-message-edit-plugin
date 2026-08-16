import { describe, expect, it, vi } from 'vitest'
import type { ClientContext, SessionId } from '@deepseek-ai/dsh-client-runtime/client'
import { createMessageEditDraft, MessageEditError } from '../src/client/edit-flow.ts'

const SOURCE_ID = 'source' as SessionId
const CHILD_ID = 'child' as SessionId

function snapshot(overrides: Record<string, unknown> = {}) {
  return {
    hasMore: false,
    nodes: [],
    turnEnds: new Map<number, number>(),
    turnTimings: new Map<number, unknown>(),
    ...overrides,
  }
}

function harness(options: {
  sourceSnapshot?: ReturnType<typeof snapshot>
  loadOlder?: () => Promise<void>
  workspaces?: readonly { workspaceId: string; sessionIds: readonly SessionId[] }[]
  draft?: string
  archiveSession?: (sessionId: SessionId) => Promise<void>
  title?: string
} = {}) {
  let currentSnapshot = options.sourceSnapshot ?? snapshot()
  const source = {
    getSnapshot: vi.fn(() => currentSnapshot),
    loadOlder: vi.fn(options.loadOlder ?? (async () => {})),
  }
  const input = {
    state: { getSnapshot: vi.fn(() => ({ draft: options.draft ?? '' })) },
    setDraft: vi.fn(),
  }
  const childSession = {
    rename: vi.fn(async (title: string) => ({ ok: true as const, value: { title, seq: 0 } })),
  }
  const sessions = {
    list: {
      getSnapshot: vi.fn(() => ({
        byId: { [SOURCE_ID]: { title: options.title ?? 'Original title' } },
      })),
    },
    binding: vi.fn((id: SessionId) => {
      if (id === SOURCE_ID) return { session: source }
      if (id === CHILD_ID) return { session: childSession }
      return undefined
    }),
    fork: vi.fn(async () => CHILD_ID),
    scope: vi.fn((id: SessionId) => id === CHILD_ID ? {} : undefined),
    open: vi.fn(),
  }
  const workspaces = {
    list: { getSnapshot: vi.fn(() => ({ items: options.workspaces ?? [] })) },
    connectWorkspace: vi.fn(async () => CHILD_ID),
    insertSessionBefore: vi.fn(async () => ({})),
    archiveSession: vi.fn(options.archiveSession ?? (async () => {})),
  }
  const conversation = {
    input: { for: vi.fn(() => input) },
  }
  const ctx = { sessions, workspaces, conversation } as unknown as ClientContext
  return {
    ctx,
    source,
    sessions,
    workspaces,
    input,
    childSession,
    setSnapshot(next: ReturnType<typeof snapshot>) { currentSnapshot = next },
  }
}

describe('createMessageEditDraft', () => {
  it('forks a later message at the previous completed turn', async () => {
    const h = harness({
      sourceSnapshot: snapshot({ turnEnds: new Map([[1, 41], [2, 99]]) }),
      workspaces: [{ workspaceId: 'workspace-1', sessionIds: [SOURCE_ID] }],
    })

    await expect(createMessageEditDraft(h.ctx, {
      sessionId: SOURCE_ID,
      messageSeq: 50,
      text: 'revise me',
    })).resolves.toBe(CHILD_ID)

    expect(h.sessions.fork).toHaveBeenCalledWith({
      sessionId: SOURCE_ID,
      atSeq: 41,
    })
    expect(h.input.setDraft).toHaveBeenCalledWith('revise me')
    expect(h.childSession.rename).toHaveBeenCalledWith('Original title')
    expect(h.workspaces.insertSessionBefore).toHaveBeenCalledWith(
      'workspace-1', CHILD_ID, SOURCE_ID,
    )
    expect(h.sessions.open).toHaveBeenCalledWith(CHILD_ID)
    expect(h.workspaces.archiveSession).toHaveBeenCalledWith(SOURCE_ID)
  })

  it('loads older pages until the previous turn end is available', async () => {
    const h = harness({
      sourceSnapshot: snapshot({ hasMore: true }),
      workspaces: [{ workspaceId: 'workspace-1', sessionIds: [SOURCE_ID] }],
    })
    h.source.loadOlder.mockImplementationOnce(async () => {
      h.setSnapshot(snapshot({ turnEnds: new Map([[3, 87]]) }))
    })

    await createMessageEditDraft(h.ctx, {
      sessionId: SOURCE_ID,
      messageSeq: 100,
      text: 'older',
    })

    expect(h.source.loadOlder).toHaveBeenCalledOnce()
    expect(h.sessions.fork).toHaveBeenCalledWith(expect.objectContaining({ atSeq: 87 }))
  })

  it('replaces the visible source with a blank session for a first-turn edit', async () => {
    const h = harness({
      sourceSnapshot: snapshot({ turnEnds: new Map([[1, 41], [2, 99]]) }),
      workspaces: [{ workspaceId: 'workspace-1', sessionIds: [SOURCE_ID] }],
    })

    await createMessageEditDraft(h.ctx, {
      sessionId: SOURCE_ID,
      messageSeq: 10,
      text: 'first',
    })

    expect(h.workspaces.connectWorkspace).toHaveBeenCalledWith('workspace-1')
    expect(h.sessions.fork).not.toHaveBeenCalled()
    expect(h.childSession.rename).toHaveBeenCalledWith('Original title')
    expect(h.workspaces.archiveSession).toHaveBeenCalledWith(SOURCE_ID)
  })

  it('rejects in-place editing outside a workspace', async () => {
    const h = harness()

    await expect(createMessageEditDraft(h.ctx, {
      sessionId: SOURCE_ID,
      messageSeq: 10,
      text: 'first',
    })).rejects.toMatchObject({ code: 'workspace' } satisfies Partial<MessageEditError>)
  })

  it('does not overwrite a draft in a reused blank session', async () => {
    const h = harness({
      workspaces: [{ workspaceId: 'workspace-1', sessionIds: [SOURCE_ID] }],
      draft: 'keep this',
    })

    await expect(createMessageEditDraft(h.ctx, {
      sessionId: SOURCE_ID,
      messageSeq: 10,
      text: 'first',
    })).rejects.toMatchObject({ code: 'draftConflict' } satisfies Partial<MessageEditError>)
    expect(h.input.setDraft).not.toHaveBeenCalled()
    expect(h.sessions.open).not.toHaveBeenCalled()
  })

  it('restores the source and archives a fork when visible replacement fails', async () => {
    const h = harness({
      sourceSnapshot: snapshot({ turnEnds: new Map([[1, 41]]) }),
      workspaces: [{ workspaceId: 'workspace-1', sessionIds: [SOURCE_ID] }],
      archiveSession: async (sessionId) => {
        if (sessionId === SOURCE_ID) throw new Error('archive failed')
      },
    })

    await expect(createMessageEditDraft(h.ctx, {
      sessionId: SOURCE_ID,
      messageSeq: 50,
      text: 'revise me',
    })).rejects.toMatchObject({ code: 'replace' } satisfies Partial<MessageEditError>)

    expect(h.sessions.open.mock.calls).toEqual([[CHILD_ID], [SOURCE_ID]])
    expect(h.workspaces.archiveSession.mock.calls).toEqual([[SOURCE_ID], [CHILD_ID]])
  })
})
