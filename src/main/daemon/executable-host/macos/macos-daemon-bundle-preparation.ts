import { setTimeout as delay } from 'node:timers/promises'
import { getAppEnvironment } from '#shared/app-lifecycle/app-environment'
import * as macBundle from './macos-daemon-bundle'
import {
  materializeMacDaemonBundle,
  removeAbandonedMacStagingCopies
} from './macos-daemon-bundle-materialization'
import { findCheckedMacDaemonCopy } from './macos-daemon-checked-copy'
import { retireUnusedMacDaemonCopy } from './macos-daemon-bundle-retirement'
import { macDaemonJitCopiesToKeep, recordMacDaemonNodeStandby } from './macos-daemon-jit-copy'

/** Past a usual Bun start, which then needs no Node copy. */
const NODE_STANDBY_DELAY_MS = 2_500

type EntryFileName = Parameters<typeof materializeMacDaemonBundle>[2]

export type NodeDaemonStandby = {
  /** Resolves to Node's copy once ready, or null; the Node launch reports any failure itself. */
  settled: () => Promise<macBundle.MacDaemonBundle | null>
  discard: () => Promise<void>
}

/** Copies the Node helper beside a Bun launch that is not quick, so falling back does not start cold. */
export function startNodeDaemonStandby(
  root: string,
  entryFileName: EntryFileName,
  prepareByMs: number,
  signal: AbortSignal | undefined
): NodeDaemonStandby {
  const discarded = new AbortController()
  const expired = AbortSignal.timeout(Math.max(0, prepareByMs - Date.now()))
  const stop = AbortSignal.any([discarded.signal, expired, ...(signal ? [signal] : [])])
  let copying: Promise<macBundle.MacDaemonBundle | null> | null = null
  const timer = setTimeout(() => {
    copying = materializeMacDaemonBundle(root, stop, entryFileName).catch(() => null)
  }, NODE_STANDBY_DELAY_MS)
  return {
    settled: async () => {
      clearTimeout(timer)
      return copying
    },
    discard: async () => {
      clearTimeout(timer)
      discarded.abort()
      const bundle = await copying
      if (bundle) {
        macBundle.releaseMacDaemonCopy(bundle.directory)
        const keep = await macDaemonJitCopiesToKeep(root, getAppEnvironment().getVersion())
        if (keep.has(bundle.directory)) {
          return
        }
        await retireUnusedMacDaemonCopy(bundle.directory)
      }
    }
  }
}

/** Codesign takes 9 to 18 s on Intel, so a Bun daemon that fails must find Node's copy checked. */
export async function prepareNodeStandbyCopy(
  root: string,
  version: string,
  signal: AbortSignal
): Promise<void> {
  const { directory } = await materializeMacDaemonBundle(root, signal)
  await recordMacDaemonNodeStandby(directory, version)
}

/** The check takes about 1 s on Apple silicon and 9 to 43 s on Intel, whose terminals must not wait for it. */
const TAKEOVER_COPY_WAIT_MS = process.arch === 'arm64' ? 5_000 : 0
/** Where nothing waits, the check stays clear of the app's start. */
const BACKGROUND_COPY_DELAY_MS = TAKEOVER_COPY_WAIT_MS > 0 ? 0 : 30_000
const BACKGROUND_COPY_TIMEOUT_MS = 5 * 60_000
const BACKGROUND_QUERY_TIMEOUT_MS = 60_000

const backgroundCopies = new Map<string, Promise<boolean>>()

/** Once per app run, and never on a launch's time, so a slow check still finishes. */
function prepareCopyInBackground(root: string): Promise<boolean> {
  let pending = backgroundCopies.get(root)
  if (!pending) {
    pending = (async () => {
      await delay(BACKGROUND_COPY_DELAY_MS, undefined, { ref: false })
      await removeAbandonedMacStagingCopies(root)
      const signal = AbortSignal.timeout(BACKGROUND_COPY_TIMEOUT_MS)
      await materializeMacDaemonBundle(root, signal, undefined, {
        requireRecord: true,
        queryTimeoutMs: BACKGROUND_QUERY_TIMEOUT_MS
      })
      console.warn('[daemon] macOS terminal host copy is checked and ready for a takeover')
      return true
    })().catch((error: unknown) => {
      console.warn('[daemon] Could not prepare the macOS terminal host copy for a takeover', error)
      return false
    })
    backgroundCopies.set(root, pending)
  }
  return pending
}

/** Whether a takeover can start now; if not, the copy goes on being made for the next start. */
export async function isMacTakeoverCopyReady(root: string, signal?: AbortSignal): Promise<boolean> {
  if (await findCheckedMacDaemonCopy(root)) {
    return true
  }
  const prepared = prepareCopyInBackground(root)
  return Promise.race([
    prepared,
    delay(TAKEOVER_COPY_WAIT_MS, false, { ref: false, signal }).catch(() => false)
  ])
}
