import { useLook } from '@/features/settings/look'

/** The mountains are switched off (Settings → Theme → Mountains): the same screens without the pictures. */
export const useCalm = (): boolean => useLook(l => !!l.calm)
