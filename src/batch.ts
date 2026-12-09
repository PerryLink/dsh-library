/**
 * Plugin-side batch entry for table writes.
 *
 * The mounted `@deepseek-ai/dsh-storage-domain` 0.2.3-alpha.4 `KvTable` has
 * `deleteMany` (one job on the domain write chain, one backend batch call) but
 * no bulk put, and its `KvUnit` counterpart has `deleteRecords` without a
 * `putRecords`. A `single`-layout unit republishes its whole document on every
 * `put`, so an N-record import costs N whole-unit publishes; only a host bulk
 * put — or the `per-record` layout, which is a medium migration — removes
 * that. This module centralises the remaining case:
 *
 * - a host table that exposes `putMany` gets one call for the whole batch
 *   (forward compatible; one full publish for N records);
 * - otherwise the records are written in order with one `put` each, which is
 *   exactly the pre-batch behaviour and keeps the index durable at every step.
 *
 * The storage format is untouched: callers pass the same `[key, record]`
 * pairs, in the same order, that they used to pass to `put`. Remove already
 * has a true batch (`deleteMany`) and does not go through here.
 * @module dsh-library/batch
 */

import type { KvTable } from '@deepseek-ai/dsh-storage-domain'

/**
 * A table handle that MAY expose a host-level bulk put. The installed
 * 0.2.3-alpha.4 host does not; the optional member is probed at run time so a
 * newer host enables the single-publish path without a source change here.
 */
export type BulkPutTable<K extends string, V> = KvTable<K, V> & {
  putMany?(entries: readonly (readonly [K, V])[]): Promise<void>
}

/** Which path one batch took (empty batches never touch the medium). */
export type PutManyMode = 'bulk' | 'sequential' | 'empty'

/**
 * Write one ordered batch of records through the best write path the mounted
 * host offers.
 * @param table - declared table handle.
 * @param entries - `[key, record]` pairs in write order.
 * @returns the path taken; `bulk` means the host applied the batch in one call.
 */
export async function putMany<K extends string, V>(
  table: KvTable<K, V>,
  entries: readonly (readonly [K, V])[],
): Promise<PutManyMode> {
  if (entries.length === 0) return 'empty'
  const bulk = (table as BulkPutTable<K, V>).putMany
  if (typeof bulk === 'function') {
    await bulk.call(table, entries)
    return 'bulk'
  }
  for (const [key, value] of entries) await table.put(key, value)
  return 'sequential'
}
