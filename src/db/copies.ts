import Dexie, { type Table } from 'dexie'

export type BackupRow = Record<string, unknown>
/** The user's own rows, by table (features/settings/backup.ts). */
export type BackupData = Record<string, BackupRow[]>

export interface SavedCopy {
  /** The day it was made (YYYY-MM-DD), or 'before': how things were when a copy last overwrote something. */
  key: string
  at: number
  data: BackupData
}

/**
 * Copies of the user's data kept on this device. A database of its own, so nothing that goes
 * wrong with the main one, or with an upgrade of it, takes the copies along.
 */
export const copiesDb = new Dexie('solo-copies') as Dexie & { copies: Table<SavedCopy, string> }
copiesDb.version(1).stores({ copies: 'key, at' })
