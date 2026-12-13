/**
 * Shared test harness: REAL Cordis `Context`, REAL `SessionStore`/`Session`,
 * REAL `ToolRuntime`, REAL `Commands`, REAL storage stack (JSON backend +
 * storage domain), and a REAL local filesystem over a mkdtemp sandbox — the
 * plugin's index, tools, command, and injection path run for real.
 * @module dsh-library/test/harness
 */

import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { Context, type Fiber } from '@deepseek-ai/cordis'
import type { Agent } from '@deepseek-ai/dsh-agent'
import CommandRuntime from '@deepseek-ai/dsh-commands'
import LocalFileSystem from '@deepseek-ai/dsh-fs-local'
import { MessageId } from '@deepseek-ai/dsh-llm'
import { buildSessionHeader, checkSessionLog, SessionId, type Session } from '@deepseek-ai/dsh-session'
import { ArraySessionData } from '@deepseek-ai/dsh-session-data'
import PersistedSessionDataService from '@deepseek-ai/dsh-session-data-persisted'
import SessionStore from '@deepseek-ai/dsh-session-store'
import Storage from '@deepseek-ai/dsh-storage'
import * as StorageDomain from '@deepseek-ai/dsh-storage-domain'
import * as StorageJson from '@deepseek-ai/dsh-storage-json'
import ToolRuntime from '@deepseek-ai/dsh-tools'
import type { ToolExecutionResult } from '@deepseek-ai/dsh-tools'
import * as NativeToolRegistry from '@deepseek-ai/dsh-tool-registry-native'
import { CallId } from './call-id.ts'

/** Everything a mounted harness hands back to a test. */
export interface Harness {
  readonly ctx: Context
  readonly session: Session
  readonly agent: Agent
  readonly sandbox: string
  /** Messages the plugin injected through `agent.inject()` (model-visible pages). */
  readonly injected: Array<{ id: string; content: Array<{ type: string; text: string }> }>
  /** The fiber this plugin was mounted under; dispose it to prove HMR safety. */
  readonly pluginFiber: Fiber
}

let harnessCounter = 0

/**
 * R6: construct an array-backed session directly and publish it through the
 * store. Keeps the old `ctx.sessions.create` synchronous contract and the
 * `session/created` announcement. 0.3 binds the data to the mounted
 * `sessionData` service, so the harness mounts PersistedSessionDataService.
 */
function createLiveSession(ctx: Context, id: SessionId): Session {
  const sessionData = ctx.get('sessionData')
  if (sessionData === undefined) throw new Error('createLiveSession requires the sessionData service (mount PersistedSessionDataService first)')
  const data = new ArraySessionData(checkSessionLog(id, buildSessionHeader(id), undefined, undefined, 'snapshot'), sessionData)
  const session = ctx.sessions.prepare(data, { mode: 'create' })
  ctx.effect(function* () {
    yield ctx.sessions.enter(session)
    ctx.sessions.announce(session)
  }, 'test: createLiveSession')
  return session
}

/** Build a structurally complete fake agent over a real session. */
function makeAgent(session: Session, injected: Harness['injected']): Agent {
  const fake = {
    id: session.id,
    options: {},
    session,
    inbox: {},
    status: 'idle',
    ctx: new Context(),
    cancel: () => undefined,
    whenIdle: async () => undefined,
    runMaintenance: async (task: (signal: AbortSignal) => Promise<unknown>) => task(new AbortController().signal),
    send: () => undefined,
    followup: () => undefined,
    steer: () => undefined,
    inject: (message: Harness['injected'][number]) => { injected.push(message) },
  }
  return fake as unknown as Agent
}

/** Mount the whole real stack plus this plugin in one sandbox. */
export async function mountHarness(config: Record<string, unknown> = {}, existingSandbox?: string): Promise<Harness> {
  harnessCounter += 1
  const sandbox = existingSandbox ?? mkdtempSync(path.join(tmpdir(), 'dsh-library-harness-'))
  const ctx = new Context()
  await ctx.plugin(Storage)
  await ctx.plugin(StorageJson as unknown as import('@deepseek-ai/cordis').Plugin, { root: sandbox })
  await ctx.plugin(StorageDomain as unknown as import('@deepseek-ai/cordis').Plugin, { backend: 'json' })
  await ctx.plugin(CommandRuntime)
  await ctx.plugin(LocalFileSystem, { cwd: sandbox })
  await ctx.plugin(SessionStore)
  await ctx.plugin(PersistedSessionDataService)
  const session = createLiveSession(ctx, SessionId(`dsh-library-harness-${harnessCounter}`))
  session.append('turn/start', { turn: 1 })
  ctx.provide('systemPrompt', { tools: () => () => undefined, section: () => () => undefined } as never)
  await ctx.plugin(ToolRuntime)
  // 0.2.3: tools dispatch through a selected native root registry.
  await ctx.plugin(NativeToolRegistry as unknown as import('@deepseek-ai/cordis').Plugin)

  const plugin = await import('../src/index.ts')
  const pluginFiber = await ctx.plugin(plugin as unknown as import('@deepseek-ai/cordis').Plugin, config)

  const injected: Harness['injected'] = []
  const agent = makeAgent(session, injected)
  return { ctx, session, agent, sandbox, injected, pluginFiber }
}

/** Dispose a harness and remove its sandbox (its own mkdtemp dir only). */
export async function unmountHarness(harness: Harness): Promise<void> {
  rmSync(harness.sandbox, { recursive: true, force: true })
}

let callCounter = 0

/** Execute one tool through the real registry pipeline. */
export async function callTool(harness: Harness, name: string, args: unknown): Promise<ToolExecutionResult> {
  callCounter += 1
  // 0.2.2: execute() takes a whole batch and settles one result per call.
  const batch = await harness.ctx.tools.execute({
    calls: [{
      type: 'tool-call',
      id: CallId(`library-spec-${callCounter}`),
      name,
      arguments: JSON.stringify(args),
    }],
    agent: harness.agent,
    signal: new AbortController().signal,
  })
  const outcome = batch.results[0]
  if (outcome === undefined) throw new Error(`tool executor settled no result for ${name}`)
  return outcome.result
}

/** The MessageId brand factory for injection assertions. */
export { MessageId }
