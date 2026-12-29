import { traceKeptRetry } from '../../../provider-relay/kept-retry-trace'
import { PrioritySemaphore } from '#shared/concurrency/priority-semaphore'
import type { StructuredAgentSessionHostSession } from '../host/structured-agent-session-host-types'
import type { RetryKeptAgent } from '../startup/structured-agent-session-kept-agent'

const REATTACH_CONCURRENCY = 4

export type StructuredAgentSessionKeptReattachesInput = {
  sessions: ReadonlyMap<string, StructuredAgentSessionHostSession>
  reattachKept: (
    sessionId: string,
    open: StructuredAgentSessionHostSession
  ) => ReturnType<RetryKeptAgent>
  settleGone: (
    sessionId: string,
    open: StructuredAgentSessionHostSession,
    since: number
  ) => Promise<void>
  /** Whether the open chat still waits on its daemon start after a failed reattach. */
  waitAgain: (sessionId: string, open: StructuredAgentSessionHostSession) => boolean
  release: (sessionId: string) => void
  warn: (sessionId: string, error: unknown) => void
}

/** Reattaches kept agents whose launch reattach failed, a few at a time across all daemon starts. */
export class StructuredAgentSessionKeptReattaches {
  /** What each open found, for a chat that starts waiting only after its reattach failed. */
  private readonly since = new WeakMap<StructuredAgentSessionHostSession, number>()
  private readonly slots = new PrioritySemaphore(REATTACH_CONCURRENCY)

  constructor(private readonly input: StructuredAgentSessionKeptReattachesInput) {}

  openedSince(open: StructuredAgentSessionHostSession): number {
    let since = this.since.get(open)
    if (since === undefined) {
      since = open.journal.cursor().sequence + 1
      this.since.set(open, since)
    }
    return since
  }

  /** Without another reattach, nothing this agent does or ends reaches the chat. */
  async reattach(id: string, open: StructuredAgentSessionHostSession): Promise<void> {
    const free = await this.slots.acquire(0)
    try {
      await this.reattachNow(id, open)
    } finally {
      free()
    }
  }

  private async reattachNow(id: string, open: StructuredAgentSessionHostSession): Promise<void> {
    if (this.input.sessions.get(id) !== open) {
      return
    }
    const since = this.openedSince(open)
    const outcome = await this.input
      .reattachKept(id, open)
      .catch((error: unknown) => this.input.warn(id, error))
    traceKeptRetry('reattach', { id, outcome: outcome ?? 'threw' })
    // A chat closed and reopened meanwhile has its own wait, which this attempt must not end.
    if (outcome === 'busy' || this.input.sessions.get(id) !== open) {
      return
    }
    if (outcome === 'gone') {
      await this.input.settleGone(id, open, since)
    } else if (
      outcome === 'attached' ||
      outcome === 'superseded' ||
      outcome === 'failed' ||
      !this.input.waitAgain(id, open)
    ) {
      this.input.release(id)
    }
  }
}
