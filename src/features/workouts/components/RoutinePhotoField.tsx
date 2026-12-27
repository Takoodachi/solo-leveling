import { useRef } from 'react'
import { ImagePlus } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { shrinkPhoto } from '@/lib/image'

// Sharp across a phone-wide card and the routine page's hero, and about 100 KB, since it syncs
const PHOTO_SIDE = 960
const PHOTO_QUALITY = 0.72

interface Props {
  image: string | undefined
  onChange: (image: string | undefined) => void
}

/** The routine editor's photo: Add, or a look at it with Change and Remove. */
export default function RoutinePhotoField({ image, onChange }: Props) {
  const input = useRef<HTMLInputElement>(null)

  async function pick(file: File | undefined) {
    if (!file) return
    try {
      onChange(await shrinkPhoto(file, PHOTO_SIDE, PHOTO_QUALITY))
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <Label>Photo</Label>
      <div className="flex items-center gap-3">
        {image && <img src={image} alt="" className="h-16 w-24 shrink-0 rounded-2xl object-cover" />}
        <Button type="button" variant="secondary" className="gap-2" onClick={() => input.current?.click()}>
          <ImagePlus size={16} /> {image ? 'Change' : 'Add photo'}
        </Button>
        {image && <Button type="button" variant="ghost" onClick={() => onChange(undefined)}>Remove</Button>}
        <input
          ref={input}
          type="file"
          accept="image/*"
          hidden
          onChange={e => {
            void pick(e.target.files?.[0])
            e.target.value = ''
          }}
        />
      </div>
      <p className="text-sm text-muted-foreground">Shown behind the routine on Home, Workouts and its own page.</p>
    </div>
  )
}
