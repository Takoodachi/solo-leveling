import { lazy, Suspense, useMemo, useState, type ReactNode } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { parseISO, subDays } from 'date-fns'
import { Search, ScanLine, Loader2, WifiOff, UtensilsCrossed } from 'lucide-react'
import { db } from '@/db'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import Segmented from '@/components/Segmented'
import { useCloseOnBack } from '@/hooks/useAndroidBack'
import { useOnline } from '@/hooks/useOnline'
import { aboveKeyboard } from '@/hooks/useVisibleViewport'
import { toDateStr } from '@/lib/date'
import { useFoods, saveScannedFood, barcodeFoodId } from '../hooks/useFoods'
import { useBarcodeLookup } from '../hooks/useBarcodeLookup'
import { useOnlineFoodSearch, onlineKey, MIN_ONLINE_QUERY } from '../hooks/useOnlineFoodSearch'
import { useSavedMeals, type SavedMealWithSummary } from '../hooks/useMeals'
import type { ReviewedFood, ScannedFood } from '../openFoodFacts'
import { cafeteriaAvailable } from '../cafeteria'
import { amountDraft, servingsOf, type AmountDraft } from '../foodAmount'
import { logFoods, logMealItems, unlogFoods, amountLabel, MEAL_OPTIONS } from '../logFoods'
import { foodRows, lastUses, LIST_DAYS } from '../usualFoods'
import ScannedFoodReview from './ScannedFoodReview'
import CustomFoodForm from './CustomFoodForm'
import FoodResults from './FoodResults'
import OnlineFoodResults from './OnlineFoodResults'
import CafeteriaMenu from './CafeteriaMenu'
import QuickAddCalories from './QuickAddCalories'
import FoodAmountStep from './FoodAmountStep'
import AddedBar, { type Added } from './AddedBar'
import type { Food, MealType } from '@/types'
import { QUICK_ADD_FOOD } from '@/data/basics'

interface Props {
  open: boolean
  onClose: () => void
  date: string
  /** The meal it opens on; the sheet can pick another. */
  mealType: MealType
  /** Pre-filled search (from search on Home). */
  initialQuery?: string
  /** Opens on the barcode scanner (from the + button). */
  scanning?: boolean
}

// The barcode library is large; load it only when the scanner opens.
const BarcodeScanner = lazy(() => import('./BarcodeScanner'))

// A phone or tablet: no focus on the search by itself there, or the on-screen keyboard comes up on
// opening and again after every food added (the list view remounts it), covering the foods to pick
const TOUCH = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches

/** Adding food to a meal: what's usually eaten at it first, and it stays open to add several things. */
export default function AddFoodSheet({ open, onClose, ...rest }: Props) {
  return (
    <Sheet open={open} onOpenChange={o => !o && onClose()}>
      <SheetContent
        side="bottom"
        // As tall for every step as for the list, so going from one to the other doesn't jump
        className="flex h-[92dvh] flex-col gap-0 px-0 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pt-4 outline-none"
        style={aboveKeyboard}
        aria-describedby={undefined}
        onOpenAutoFocus={e => {
          if (!TOUCH) return
          e.preventDefault()
          ;(e.currentTarget as HTMLElement).focus()
        }}
      >
        {/* Mounted while the sheet is open: each opening starts afresh, and a closed one reads nothing */}
        <AddFood {...rest} onDone={onClose} />
      </SheetContent>
    </Sheet>
  )
}

function Title({ children }: { children: ReactNode }) {
  return (
    <SheetHeader className="shrink-0 px-12 pb-3">
      <SheetTitle className="text-center font-heading font-bold">{children}</SheetTitle>
    </SheetHeader>
  )
}

/** A step with a title of its own, over a body that scrolls. */
function Step({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <Title>{title}</Title>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
    </>
  )
}

function AddFood({ date, mealType, initialQuery = '', scanning = false, onDone }: Omit<Props, 'open' | 'onClose'> & { onDone: () => void }) {
  const [query, setQuery] = useState(initialQuery)
  const [step, setStep] = useState<'list' | 'scan' | 'quick' | 'custom'>(scanning ? 'scan' : 'list')
  const [picked, setPicked] = useState<{ food: Food; amount: AmountDraft } | null>(null)
  // The school cafeteria's menu in place of the food list (Android app only)
  const [showCafe, setShowCafe] = useState(false)
  // What's been added since the sheet opened (it stays open to add several things)
  const [added, setAdded] = useState<Added[]>([])
  // Opened from +, the meal is only a guess from the time of day, so it can be changed here
  const [meal, setMeal] = useState(mealType)
  const [openedAt] = useState(() => Date.now())
  const savedMeals = useSavedMeals()
  const { foods, searchFoods, toggleFavorite } = useFoods()
  const barcode = useBarcodeLookup()
  const onlineSearch = useOnlineFoodSearch()
  const online = useOnline()

  const logs = useLiveQuery(() => db.foodLog.where('date').aboveOrEqual(toDateStr(subDays(parseISO(date), LIST_DAYS))).toArray(), [date])
  const uses = useMemo(() => lastUses(logs ?? [], openedAt), [logs, openedAt])
  const typed = query.trim()
  const words = typed.toLowerCase().split(/\s+/).filter(Boolean)
  // Every saved meal answers to its name; without a search only this meal's are in the way
  const meals = (savedMeals ?? []).filter(m => (typed ? words.every(w => m.name.toLowerCase().includes(w)) : !m.mealType || m.mealType === meal))

  // An online search belongs to the words it was made with: other words, and it's out of sight
  const searchedOnline = onlineSearch.state?.key === onlineKey(query) ? onlineSearch.state : null
  const savedBarcodes = useMemo(
    () => new Set(foods.flatMap(f => (f.uuid.startsWith('barcode-') ? [f.uuid.slice('barcode-'.length)] : []))),
    [foods],
  )

  function back() {
    setStep('list')
    setPicked(null)
    barcode.clear()
  }
  // Android's Back goes back to the list first, then closes the sheet
  useCloseOnBack(step !== 'list' || !!picked || !!barcode.scan, back)

  async function log(food: Food, n: number) {
    const uuids = await logFoods([{ date, foodId: food.uuid, servings: n, mealType: meal }])
    setAdded(a => [...a, { label: `${food.name}, ${amountLabel(food, n)}`, kcal: food.kcalPerServing * n, uuids, foodIds: [food.uuid] }])
  }

  async function logMeal(saved: SavedMealWithSummary) {
    setQuery('')
    const uuids = await logMealItems(saved.items, date, meal)
    setAdded(a => [...a, { label: saved.name, kcal: saved.kcal, uuids, foodIds: saved.items.map(i => i.foodId) }])
  }

  async function undoLast() {
    const last = added.at(-1)
    if (!last) return
    await unlogFoods(last.uuids)
    setAdded(a => a.slice(0, -1))
  }

  // Starts from the amount logged last time, so a repeat is a tap on the food and one on Add
  function pick(food: Food, servings = uses.get(food.uuid)?.servings ?? 1) {
    setPicked({ food, amount: amountDraft(food, servings) })
  }

  // Back on the list at once: a second tap on Add mustn't log it twice
  function add({ food, amount }: { food: Food; amount: AmountDraft }) {
    setPicked(null)
    setQuery('')
    void log(food, servingsOf(food, amount))
  }

  // A product found online: one saved before goes straight to its amount, a new one is checked first
  function pickOnline(found: ScannedFood) {
    const saved = foods.find(f => f.uuid === barcodeFoodId(found.barcode))
    if (saved) pick(saved)
    else void barcode.review(found)
  }

  async function saveScan(reviewed: ReviewedFood) {
    const food = await saveScannedFood(reviewed)
    barcode.clear()
    pick(food) // one package serving, or as much as the last time
  }

  if (barcode.lookingUp) {
    return <Step title="Looking up product…"><Loader2 size={28} className="mx-auto my-6 animate-spin text-primary" /></Step>
  }

  if (barcode.scan) {
    return (
      <Step title="Check product">
        <ScannedFoodReview
          key={`${barcode.scan.barcode}-${barcode.scan.source}`}
          scan={barcode.scan}
          onBack={barcode.clear}
          onRecheck={barcode.scan.source === 'saved' ? () => void barcode.recheck() : undefined}
          onSave={saveScan}
        />
      </Step>
    )
  }

  if (step === 'scan') {
    return (
      <Step title="Scan barcode">
        <Suspense fallback={<p className="p-8 text-center text-sm text-muted-foreground">Starting camera…</p>}>
          <BarcodeScanner onResult={code => { setStep('list'); void barcode.lookup(code) }} onCancel={back} />
        </Suspense>
      </Step>
    )
  }

  if (step === 'quick') {
    return (
      <Step title={`Quick add — ${meal}`}>
        <QuickAddCalories onBack={back} onAdd={kcal => { back(); void log(QUICK_ADD_FOOD, kcal) }} />
      </Step>
    )
  }

  if (step === 'custom') {
    return (
      <Step title="Create food">
        <div className="px-4 pb-4">
          {/* Straight to its amount: it was made to be logged */}
          <CustomFoodForm initialName={typed} onSuccess={food => { setStep('list'); pick(food) }} onCancel={back} />
        </div>
      </Step>
    )
  }

  return (
    <>
      <Title>Add food</Title>
      <div className="shrink-0 px-4 pb-3">
        <Segmented size="sm" value={meal} options={MEAL_OPTIONS} onChange={setMeal} className="bg-secondary" />
      </div>

      {picked ? (
        <FoodAmountStep
          food={picked.food}
          amount={picked.amount}
          onChange={amount => setPicked({ ...picked, amount })}
          onBack={back}
          onAdd={() => add(picked)}
        />
      ) : (
        <>
          <div className="flex shrink-0 gap-2 px-4 pb-2">
            <div className="relative flex-1">
              <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder={showCafe ? 'Search the menu…' : 'Search foods…'}
                value={query}
                onChange={e => setQuery(e.target.value)}
                className="pl-11"
                autoFocus={!TOUCH}
              />
            </div>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => setStep('scan')}
              aria-label={online ? 'Scan barcode' : 'Scan barcode (offline: saved products only)'}
              className="relative size-12"
            >
              <ScanLine size={18} />
              {!online && (
                <span className="absolute -right-1 -top-1 flex size-4 items-center justify-center rounded-full bg-amber-500 text-amber-950">
                  <WifiOff className="!size-2.5" strokeWidth={3} />
                </span>
              )}
            </Button>
            {cafeteriaAvailable() && (
              <Button
                type="button"
                variant={showCafe ? 'default' : 'outline'}
                size="icon"
                className="size-12"
                onClick={() => setShowCafe(v => !v)}
                aria-label="Cafeteria menu"
                aria-pressed={showCafe}
              >
                <UtensilsCrossed size={18} />
              </Button>
            )}
          </div>
          {/* The part that gives way: with the keyboard up there's less room, and the search field and
              the buttons under the list have to stay on screen. Another meal or search starts at the top. */}
          <div key={showCafe ? 'cafe' : `${meal} ${query}`} className="min-h-[7.5rem] flex-1 overflow-y-auto overscroll-contain">
            {showCafe ? (
              <CafeteriaMenu date={date} mealType={meal} query={query} onPick={pick} />
            ) : logs && foods.length > 0 && (
              <div className="px-2 pb-2">
                <FoodResults
                  rows={foodRows(searchFoods(query), logs, uses, { meal, date, searching: typed !== '' })}
                  meals={meals}
                  searching={typed !== ''}
                  added={added}
                  onSelect={pick}
                  onQuickAdd={(food, n) => void log(food, n)}
                  onAddMeal={saved => void logMeal(saved)}
                  onToggleFavorite={food => void toggleFavorite(food.uuid)}
                />
                {typed.length >= MIN_ONLINE_QUERY && (
                  <OnlineFoodResults
                    query={typed}
                    search={searchedOnline}
                    online={online}
                    saved={savedBarcodes}
                    onSearch={() => void onlineSearch.search(query)}
                    onPick={pickOnline}
                  />
                )}
              </div>
            )}
          </div>
          {added.length > 0 && <AddedBar added={added} onUndo={() => void undoLast()} onDone={onDone} />}
          <div className="flex shrink-0 gap-1 px-4 pt-2">
            <Button variant="ghost" size="sm" className="flex-1 px-2 text-muted-foreground" onClick={() => setStep('quick')}>
              + Just calories
            </Button>
            <Button variant="ghost" size="sm" className="flex-1 px-2 text-muted-foreground" onClick={() => setStep('custom')}>
              + Create custom food
            </Button>
          </div>
        </>
      )}
    </>
  )
}
