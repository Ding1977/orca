/** SCRATCH: one line per step of a kept chat's reattach; never chat content or paths. */
export function traceKeptRetry(step: string, fields: Record<string, unknown> = {}): void {
  console.warn(`[kept-retry] ${JSON.stringify({ at: Date.now(), step, ...fields })}`)
}

export function traceError(error: unknown): Record<string, unknown> {
  if (!(error instanceof Error)) {
    return { error: typeof error }
  }
  const code = 'code' in error && typeof error.code === 'string' ? error.code : undefined
  return {
    error: error.name,
    code,
    text: error.message.replace(/\S*[\\/]\S*/g, '<path>').slice(0, 160)
  }
}
