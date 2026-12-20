/**
 * Background library_add: large imports return a host job id, report progress,
 * and remain safely retryable when ctx.jobs or an agent owner is absent.
 * @module dsh-library/test/background.spec
 */
import { writeFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { callTool, mountHarness, unmountHarness } from './harness.ts'

interface FakeHandle {
  append: ReturnType<typeof vi.fn>
  updateProgress: ReturnType<typeof vi.fn>
}
interface FakeOutcome {
  status: 'completed' | 'killed' | 'failed'
  detail?: string
  result?: string
  output?: string
}
interface FakeHooks {
  cancel: () => void
  done: Promise<FakeOutcome>
  readOutput: () => string
}
interface FakeSpec {
  kind: string
  label: string
  owner: string
  run: (handle?: FakeHandle) => FakeHooks
}
interface FakeRecord {
  spec: FakeSpec
  handle: FakeHandle
  hooks: FakeHooks
}

/** Minimal host-jobs face: starts the run synchronously and exposes its hooks. */
class FakeJobs {
  readonly records = new Map<string, FakeRecord>()
  cancelOnStart = false
  start(spec: FakeSpec): string {
    const id = `library-add-fake-${this.records.size + 1}`
    const handle: FakeHandle = { append: vi.fn(), updateProgress: vi.fn() }
    const hooks = spec.run(handle)
    this.records.set(id, { spec, handle, hooks })
    if (this.cancelOnStart) hooks.cancel()
    return id
  }
}

const CONTENT = 'abcdefghij'.repeat(12) // > 1 chunk at chunkSize 40

function writeDoc(harness: Awaited<ReturnType<typeof mountHarness>>, name = 'large.txt'): string {
  const filePath = path.join(harness.sandbox, name)
  writeFileSync(filePath, CONTENT, 'utf8')
  return filePath
}

describe('library_add background mode', () => {
  it('auto-backgrounds over maxSyncChunks and reports progress through the job handle', async () => {
    const harness = await mountHarness({
      chunkSize: 40,
      chunkOverlap: 1,
      maxSyncChunks: 1,
      embedding: { maxBatchItems: 1 },
    })
    try {
      const jobs = new FakeJobs()
      harness.ctx.provide('jobs', jobs as never)
      const filePath = writeDoc(harness)
      const result = await callTool(harness, 'library_add', { path: filePath, library: 'docs' })
      expect(result.isError).toBe(false)
      if (result.isError) throw new Error(result.error.message)
      const value = result.value as { kind: string; jobId: string; library: string; chunks: number; chars: number }
      expect(value.kind).toBe('background')
      expect(value.library).toBe('docs')
      expect(value.chunks).toBeGreaterThan(1)
      const record = jobs.records.get(value.jobId)
      expect(record).toBeDefined()
      if (record === undefined) throw new Error('job not recorded')
      expect(record.spec.kind).toBe('library-add')
      expect(record.spec.owner).toBe(harness.agent.id)
      expect(record.spec.label).toContain('library_add docs')
      const outcome = await record.hooks.done
      expect(outcome.status).toBe('completed')
      expect(outcome.detail).toMatch(/^indexed \d+ chunk\(s\)$/)
      expect(record.handle.updateProgress).toHaveBeenCalledWith(`embedded ${value.chunks}/${value.chunks} chunks`)
      expect(record.handle.append).toHaveBeenCalledWith(expect.stringContaining('Indexed'))
      const listed = await callTool(harness, 'library_list', { library: 'docs' })
      expect(listed.isError).toBe(false)
      if (!listed.isError) expect((listed.value as { entries: unknown[] }).entries).toHaveLength(1)
    } finally {
      await unmountHarness(harness)
    }
  })

  it('honours explicit background: false over the automatic threshold', async () => {
    const harness = await mountHarness({ chunkSize: 40, chunkOverlap: 1, maxSyncChunks: 1 })
    try {
      const jobs = new FakeJobs()
      harness.ctx.provide('jobs', jobs as never)
      const filePath = writeDoc(harness)
      const result = await callTool(harness, 'library_add', { path: filePath, library: 'docs', background: false })
      expect(result.isError).toBe(false)
      if (!result.isError) {
        expect((result.value as { documentId?: string }).documentId).toBeTypeOf('string')
      }
      expect(jobs.records.size).toBe(0)
    } finally {
      await unmountHarness(harness)
    }
  })

  it('fails loud for explicit background: true when jobs or an agent owner is missing', async () => {
    const harness = await mountHarness({ chunkSize: 40, chunkOverlap: 1 })
    try {
      const filePath = writeDoc(harness)
      const result = await callTool(harness, 'library_add', { path: filePath, library: 'docs', background: true })
      expect(result.isError).toBe(true)
      if (result.isError) expect(result.error.message).toMatch(/ctx\.jobs/u)
    } finally {
      await unmountHarness(harness)
    }
  })

  it('settles as killed and writes nothing when the job is cancelled before embedding starts', async () => {
    const harness = await mountHarness({ chunkSize: 40, chunkOverlap: 1, maxSyncChunks: 1 })
    try {
      const jobs = new FakeJobs()
      jobs.cancelOnStart = true
      harness.ctx.provide('jobs', jobs as never)
      const filePath = writeDoc(harness)
      const result = await callTool(harness, 'library_add', { path: filePath, library: 'docs' })
      expect(result.isError).toBe(false)
      if (result.isError) throw new Error(result.error.message)
      const value = result.value as { jobId: string }
      const record = jobs.records.get(value.jobId)
      expect(record).toBeDefined()
      if (record === undefined) throw new Error('job not recorded')
      const outcome = await record.hooks.done
      expect(outcome.status).toBe('killed')
      expect(record.handle.append).toHaveBeenCalledWith(expect.stringContaining('cancelled'))
      const listed = await callTool(harness, 'library_list', { library: 'docs' })
      expect(listed.isError).toBe(false)
      if (!listed.isError) expect((listed.value as { entries: unknown[] }).entries).toHaveLength(0)
    } finally {
      await unmountHarness(harness)
    }
  })

  it('falls back to synchronous import when automatic backgrounding is unavailable', async () => {
    const harness = await mountHarness({ chunkSize: 40, chunkOverlap: 1, maxSyncChunks: 1 })
    try {
      const filePath = writeDoc(harness)
      const result = await callTool(harness, 'library_add', { path: filePath, library: 'docs' })
      expect(result.isError).toBe(false)
      if (!result.isError) {
        const value = result.value as { documentId?: string; chunks?: number }
        expect(value.documentId).toBeTypeOf('string')
        expect(value.chunks).toBeGreaterThan(1)
      }
    } finally {
      await unmountHarness(harness)
    }
  })
})
