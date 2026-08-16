import { describe, expect, it, vi } from 'vitest'
import type { ClientContext } from '@deepseek-ai/dsh-client-runtime/client'
import { apply } from '../src/client/index.tsx'

describe('client plugin registration', () => {
  it('shadows the built-in user renderer at a lower priority', () => {
    const register = vi.fn((_options: unknown, _component: unknown) => () => {})
    const localeRegister = vi.fn((_namespace: string, _dictionaries: unknown) => () => {})
    const ctx = {
      effect: vi.fn((install: () => unknown) => install()),
      locale: { register: localeRegister },
      slots: {
        inject: vi.fn((_name: string, install: () => unknown) => install()),
        register,
      },
    } as unknown as ClientContext

    apply(ctx)

    expect(register).toHaveBeenCalledOnce()
    expect(register.mock.calls[0]?.[0]).toMatchObject({
      name: 'conversation.chat.node',
      key: 'user',
      priority: -10,
      locale: 'message-edit',
    })
    expect(localeRegister).toHaveBeenCalledOnce()
  })
})
