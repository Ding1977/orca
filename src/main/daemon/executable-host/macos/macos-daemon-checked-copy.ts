import { lstat, open, readdir, readFile, realpath, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { getAppEnvironment } from '#shared/app-lifecycle/app-environment'
import { isPlainRecord } from '#shared/validation/plain-record'
import {
  appBundleForMainExecutable,
  describeMacDaemonCopy,
  isCopyComplete,
  macDaemonCopyBundlePath,
  MAC_DAEMON_COPY_PREFIX,
  MAC_TERMINAL_HOST_BUNDLE
} from './macos-daemon-bundle'

/** Not the JIT helper's `ready-for`: that one marks a Bun copy. */
const CHECKED_FILE = 'checked-copy'

export const macDaemonHelperIn = (appBundle: string): string =>
  join(appBundle, 'Contents', 'Helpers', MAC_TERMINAL_HOST_BUNDLE)

/** Each file's inode, size and mtime: any file changed, added or removed since shows, without codesign. */
export async function describeMacBundleFiles(bundle: string): Promise<string> {
  const entries = await readdir(bundle, { recursive: true, withFileTypes: true })
  const lines = await Promise.all(
    entries
      .filter((entry) => !entry.isDirectory())
      .map(async (entry) => {
        const path = join(entry.parentPath, entry.name)
        const { ino, size, mtimeMs } = await lstat(path)
        return `${path.slice(bundle.length)} ${ino} ${size} ${mtimeMs}`
      })
  )
  return lines.sort().join('\n')
}

type CheckedCopyRecord = { version: string; source: string; sourceFiles: string; files: string }

/** Call only once the copy's full signature check passed; `sourceFiles` is from before it was copied. */
export async function recordCheckedMacDaemonCopy(
  directory: string,
  source: string,
  sourceFiles: string
): Promise<void> {
  // A power cut must not leave an empty program that counts as checked.
  const file = await open(describeMacDaemonCopy(directory, 'node').execPath, 'r')
  await file.sync().finally(() => file.close())
  const record: CheckedCopyRecord = {
    version: getAppEnvironment().getVersion(),
    source,
    sourceFiles,
    files: await describeMacBundleFiles(macDaemonCopyBundlePath(directory))
  }
  await writeFile(join(directory, CHECKED_FILE), JSON.stringify(record), { mode: 0o600 })
}

async function readRecord(directory: string): Promise<Record<string, unknown> | null> {
  try {
    const record: unknown = JSON.parse(await readFile(join(directory, CHECKED_FILE), 'utf8'))
    return isPlainRecord(record) ? record : null
  } catch {
    return null
  }
}

/** `unknown`: copied by an Orca that kept no record. */
export async function macDaemonCopyCheckState(
  directory: string
): Promise<'unchanged' | 'changed' | 'unknown'> {
  const record = await readRecord(directory)
  if (!record) {
    return 'unknown'
  }
  const files = await describeMacBundleFiles(macDaemonCopyBundlePath(directory)).catch(() => null)
  return files !== null && record.files === files ? 'unchanged' : 'changed'
}

/** The running app's helper copy that passed its signature check, neither changed since; costs only file stats. */
export async function findCheckedMacDaemonCopy(root: string): Promise<string | null> {
  try {
    const source = macDaemonHelperIn(await realpath(appBundleForMainExecutable(process.execPath)))
    const version = getAppEnvironment().getVersion()
    const names = (await readdir(root)).filter(
      (name) => name.startsWith(MAC_DAEMON_COPY_PREFIX) && !name.includes('.staging-')
    )
    for (const directory of names.map((name) => join(root, name))) {
      const record = await readRecord(directory)
      if (
        record?.version === version &&
        record.source === source &&
        record.sourceFiles === (await describeMacBundleFiles(source)) &&
        (await macDaemonCopyCheckState(directory)) === 'unchanged' &&
        (await isCopyComplete(describeMacDaemonCopy(directory, 'node')))
      ) {
        return directory
      }
    }
  } catch {
    // Nothing to reuse: the caller checks the signature itself.
  }
  return null
}
