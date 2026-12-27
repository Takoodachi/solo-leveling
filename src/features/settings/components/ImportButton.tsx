import { useRef, useState } from 'react'
import { Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import { db } from '@/db'
import { requestSync } from '@/lib/sync'
import { z } from 'zod'
import { BACKUP_TABLES } from '../backup'

const rows = z.array(z.record(z.string(), z.unknown())).optional()

// v1 backups have the first seven arrays; v2 adds workouts, routines, etc.
const backupSchema = z.object({
  version: z.number(),
  foods: rows, foodLog: rows, bodyMetrics: rows, dailyActivity: rows,
  userStats: rows, targets: rows, achievements: rows, settings: rows,
  exercises: rows, workouts: rows, workoutSets: rows, routines: rows, challenges: rows, checkins: rows,
  savedMeals: rows, exerciseNotes: rows,
})

type Backup = z.infer<typeof backupSchema>

/**
 * Merge a backup into the local database. Rows keep their original updatedAt
 * and are marked for sync, so newer data already on the server still wins.
 */
async function mergeBackup(data: Backup): Promise<number> {
  const tables = BACKUP_TABLES.map(name => db.table<Record<string, unknown>>(name))

  let count = 0
  await db.transaction('rw', tables, async () => {
    for (const name of BACKUP_TABLES) {
      const list = data[name]
      if (!list?.length) continue
      await db.table(name).bulkPut(list.map(r => ({ ...r, syncPending: true })))
      count += list.length
    }
  })
  return count
}

export default function ImportButton() {
  const fileRef = useRef<HTMLInputElement>(null)
  const [importing, setImporting] = useState(false)

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    setImporting(true)
    try {
      const raw: unknown = JSON.parse(await file.text())
      const result = backupSchema.safeParse(raw)
      if (!result.success) {
        toast.error('Invalid backup file')
        return
      }
      const count = await mergeBackup(result.data)
      requestSync()
      toast.success(`Backup merged: ${count} records`)
    } catch (err) {
      console.error('Import failed:', err)
      toast.error('Couldn’t read that file. It has to be a backup exported from here.')
    } finally {
      setImporting(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  return (
    <>
      <input
        ref={fileRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={handleFile}
      />
      <Button
        variant="secondary"
        onClick={() => fileRef.current?.click()}
        disabled={importing}
        className="gap-2 flex-1"
      >
        <Upload size={16} />
        {importing ? 'Importing…' : 'Import'}
      </Button>
    </>
  )
}
