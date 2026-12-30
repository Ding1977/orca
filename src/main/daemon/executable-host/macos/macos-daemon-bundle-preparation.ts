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

/** The check takes about 1 s on Apple silicon and 9 to 43 s on Intel, where waiting for it is no use. */
const WAITS_FOR_COPY = process.arch === 'arm64'
/** A hard limit: a disk or codesign that hangs holds no terminal longer. */
const TAKEOVER_COPY_WAIT_MS = 5_000
/** Where nothing waits, the check stays clear of the app's start. */
const BACKGROUND_COPY_DELAY_MS = WAITS_FOR_COPY ? 0 : 30_000
const BACKGROUND_COPY_TIMEOUT_MS = 5 * 60_000
const BACKGROUND_QUERY_TIMEOUT_MS = 60_000

const backgroundCopies = new Map<string, Promise<boolean>>()

/** Whether a takeover can start now; if not, the copy goes on being made for the next start. */
export async function isMacTakeoverCopyReady(root: string, signal?: AbortSignal): Promise<boolean> {
  const startedAt = Date.now()
  const ready = await Promise.race([
    findOrPrepareCopy(root),
    delay(TAKEOVER_COPY_WAIT_MS, false, { ref: false, signal }).catch(() => false)
  ])
  console.warn(
    `[daemon] macOS terminal host copy ${ready ? 'ready' : 'not ready'} for a takeover after ${Date.now() - startedAt} ms`
  )
  return ready
}

async function findOrPrepareCopy(root: string): Promise<boolean> {
  if (await findCheckedMacDaemonCopy(root)) {
    return true
  }
  // Once per app run, and never on a launch's time, so a slow check still finishes.
  const prepared = backgroundCopies.get(root) ?? prepareCopyInBackground(root)
  backgroundCopies.set(root, prepared)
  return WAITS_FOR_COPY ? prepared : false
}

async function prepareCopyInBackground(root: string): Promise<boolean> {
  try {
    await delay(BACKGROUND_COPY_DELAY_MS, undefined, { ref: false })
    await removeAbandonedMacStagingCopies(root)
    const signal = AbortSignal.timeout(BACKGROUND_COPY_TIMEOUT_MS)
    await materializeMacDaemonBundle(root, signal, undefined, {
      requireRecord: true,
      queryTimeoutMs: BACKGROUND_QUERY_TIMEOUT_MS
    })
    console.warn('[daemon] macOS terminal host copy is checked and ready for a takeover')
    return true
  } catch (error) {
    console.warn('[daemon] Could not prepare the macOS terminal host copy for a takeover', error)
    return false
  }
}
