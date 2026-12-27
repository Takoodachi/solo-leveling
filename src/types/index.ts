export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack'

export interface FoodIngredient {
  foodUuid: string
  grams: number
}

export interface Food {
  uuid: string
  name: string
  kcalPerServing: number
  protein: number // g
  carbs: number // g
  fat: number // g
  servingSize: number
  servingUnit: string
  /** What one serving weighs (g) or, for a drink, holds (ml), for a built-in measured in a portion such as a bowl, so it can be logged in grams and ounces. From the catalog only, never synced. */
  servingGrams?: number
  servingMl?: number
  isCustom: boolean
  isFavorite: boolean
  ingredients?: FoodIngredient[]
  notes?: string
  removed?: boolean // taken off the food lists; the row stays, so the days it was logged on still add up
  updatedAt: number
  syncPending?: boolean
}

export interface FoodLog {
  uuid: string
  date: string // YYYY-MM-DD
  foodId: string
  servings: number
  mealType: MealType
  updatedAt: number
  syncPending?: boolean
}

/** A named set of foods logged together in one tap ("My usual breakfast"). */
export interface SavedMeal {
  uuid: string
  name: string
  items: { foodId: string; servings: number }[]
  mealType?: MealType // the meal it was saved from; listed first there
  updatedAt: number
  syncPending?: boolean
}

export interface BodyMetric {
  uuid: string
  date: string // YYYY-MM-DD
  weightKg: number
  notes?: string
  updatedAt: number
  syncPending?: boolean
}

export interface UserStats {
  id: 1
  xp: number
  level: number
  currentStreak: number
  longestStreak: number
  lastLogDate: string | null // YYYY-MM-DD
  /** Unused since November 2026 (a 3-day window replaced freezes, lib/streak.ts); still synced as it was. */
  streakFreezes: number
  freezeWeek?: string
  updatedAt?: number
  syncPending?: boolean
}

export interface Targets {
  id: 1
  dailyKcal: number
  dailyProtein: number // g
  dailyCarbs: number // g
  dailyFat: number // g
  updatedAt: number
  syncPending?: boolean
}

export interface Achievement {
  uuid: string
  key: string
  unlockedAt: number
  progress: number
  updatedAt: number
  syncPending?: boolean
}

export type ReminderDays = 'daily' | 'workout-days'

/** What the app can remind you about (Settings → Reminders). */
export type ReminderKind = 'workout' | 'stretch' | 'creatine' | 'magnesium' | 'food' | 'weight' | 'water' | 'recap'

export interface ReminderPref {
  on: boolean
  time: string // HH:mm, local
  /** Workout and stretching: every day, or only the days with a scheduled routine. */
  days?: ReminderDays
}

export type HomeWidgetId = 'workout' | 'quest' | 'steps' | 'calories' | 'water' | 'creatine' | 'magnesium' | 'macros' | 'goals' | 'rank' | 'leaderboard' | 'streak'

/** Pages that can sit in the two customizable bottom-bar slots (Home and Settings are fixed). */
export type NavTabId = 'workouts' | 'nutrition' | 'analytics' | 'strength' | 'leaderboard' | 'profile'

/** What a long-press on the Android app's icon can offer (features/settings/appShortcuts.ts). */
export type AppShortcutId = 'workout' | 'food' | 'weight' | 'water' | 'steps' | 'recap' | 'ranks' | 'leaderboard' | 'analytics'

/** A palette the user mixed themselves: three "H S% L%" colours, the rest is derived (features/settings/themeBuilder.ts). */
export interface CustomTheme {
  mode: 'dark' | 'light'
  accent: string
  background: string
  /** The far end of the accent gradient (unset = follows the accent). */
  gradient?: string
}

export type TrainingLevel = 'beginner' | 'intermediate' | 'advanced'
/** How cards are drawn (features/settings/cardStyle.ts). */
export type CardStyle = 'solid' | 'glass' | 'outline' | 'glow' | 'raised' | 'aura'
export type VolumeMuscle =
  | 'chest' | 'shoulders' | 'triceps' | 'biceps' | 'forearms' | 'abs'
  | 'quads' | 'adductors' | 'abductors' | 'glutes' | 'hamstrings' | 'calves'
  | 'lower-back' | 'traps' | 'lats'

/** What the account remembers of the Android app's Samsung Health link (features/health/healthPrefs.ts). */
/** Things the app does by itself that can each be switched off (features/settings/extras.ts). */
export type ExtraKey = 'checkIn' | 'recapBanner' | 'caffeine' | 'highFives' | 'rankUps' | 'haptics' | 'stretchSounds' | 'autoRest' | 'workoutNotice'
/** false = off; a key that isn't there is on. */
export type Extras = Partial<Record<ExtraKey, boolean>>

export interface HealthPrefs {
  background?: boolean // steps were kept syncing while the app is closed
}

/** Something the + button can offer (components/quickActions.ts). */
export type QuickActionId = 'workout' | 'food' | 'weight' | 'steps' | 'water' | 'scan' | 'creatine' | 'magnesium'

/** What the workout screen can leave out (features/settings/look.ts). */
export type WorkoutPart = 'last' | 'pace' | 'rank' | 'notes' | 'music'

/** One goal for a year: so many workouts, steps or km of cardio, or one lift to a weight (features/goals/yearGoals.ts). */
export type YearGoal =
  | { kind: 'workouts' | 'steps' | 'distance'; target: number }
  | { kind: 'lift'; exerciseId: string; target: number; from: number } // kg; from = the best when it was set

export interface YearGoals {
  year: number
  items: YearGoal[]
}

/** How the app looks for this account (`settings.look`, one synced column; read through features/settings/look.ts). */
export interface Look {
  workout?: 'classic' // the workout screen from before December 2026 (unset = the new one, one set at a time)
  bigNumbers?: boolean // the new workout screen's weight and reps under each other, with − and +
  hide?: WorkoutPart[] // what the new workout screen leaves out
  auto?: { day: string; night: string } // one theme for the phone's light mode and one for its dark mode (ids, as `theme`; unset = `theme`, always)
  corners?: 'soft' | 'sharp' // unset = round
  text?: 'small' | 'large' // unset = normal
  calm?: boolean // no mountains (components/Vista); unset = drawn
  add?: QuickActionId[] // what the + button offers, in order (unset = the first five; components/quickActions.ts)
  title?: string // the achievement worn under the name (its key; features/settings/flair.ts)
  frame?: string // the rank worn as a frame around the photo (its tier's key)
  goals?: YearGoals // up to three for a year, private; read through `goalsFrom` (features/goals/yearGoals.ts)
}

export interface Settings {
  id: 1
  displayName?: string
  heightCm?: number
  weightUnit?: WeightUnit // every weight shown and typed in it, the body's and what's lifted (unset = kg; features/settings/units.ts)
  heightUnit?: HeightUnit // cm, or feet and inches (unset = cm)
  sex?: 'male' | 'female'
  goalType?: 'cut' | 'maintain' | 'bulk'
  goalPace?: number // a cut's pace, % of body weight a week (0.25 | 0.5 | 0.75; unset = 0.5; targetSuggestion.ts)
  goalWeightKg?: number // the weight aimed for, kg (shown in the account's unit); the weight page projects when the trend gets there
  trainingDayCarbs?: boolean // carbs for fat on planned workout days, back on rest days (unset = on; lib/macroTargets.ts)
  dynamicTargetsEnabled?: boolean // subtract step calories from what was eaten (unset = on; `countsSteps`)
  activityWindowDays?: number // legacy (rolling-average activity targets), unused
  dailyStepGoal?: number
  weeklyWorkoutGoal?: number
  defaultRestSeconds?: number
  reminderEnabled?: boolean // legacy workout reminder (before `reminders`); read through `reminderPrefs`
  reminderTime?: string // HH:mm
  reminderDays?: ReminderDays
  reminders?: Partial<Record<ReminderKind, ReminderPref>> // what to be reminded of, and when
  creatineEnabled?: boolean // legacy (before homeWidgets): false hid the creatine card
  homeWidgets?: HomeWidgetId[] // Home cards in display order (unset = all, default order)
  waterGoalMl?: number
  waterGlassMl?: number
  trainingLevel?: TrainingLevel // weekly set-volume targets, picked by hand (unset = intermediate); `trainingSince` goes before it
  trainingSince?: string // YYYY-MM-DD, roughly when they started training: the level follows from it (`levelSince`; '' = cleared)
  radarMuscles?: VolumeMuscle[] // muscles on the volume radar (unset = default twelve)
  shareOnLeaderboard?: boolean // friends leaderboard (unset = shared)
  shareRoutines?: boolean // your routines on your leaderboard profile (unset = shown)
  theme?: string // colour palette id (features/settings/themes.ts; unset = the default dark theme)
  navTabs?: NavTabId[] // the two bottom-bar slots beside + (unset = workouts, analytics)
  avatar?: string // profile photo: a small JPEG data URL (≈10 KB), shared on the leaderboard
  showSearch?: boolean // search bar on Home (unset = shown)
  workoutTips?: boolean // "what to try today" on each lift in the logger (unset = shown)
  appShortcuts?: AppShortcutId[] // long-press actions on the Android app's icon, in order (unset = workout, food, weight)
  customTheme?: CustomTheme // the user's own palette, on screen when theme = 'custom'
  cardStyle?: CardStyle // how cards are drawn (unset = solid; read it through `cardStyleOf`)
  achievementGoals?: string[] // achievement keys picked as goals (features/gamification/goals.ts)
  health?: HealthPrefs // the Android app's Samsung Health link, so a fresh install asks for background access again by itself
  extras?: Extras // what the app does by itself, each switchable (Settings → Extras; unset = all on)
  weekPlans?: WeekPlan[] // saved weekly plans, at most one in use (features/workouts/plans.ts)
  gyms?: Gym[] | null // the gyms trained at, whose machines keep their own numbers (features/workouts/gyms.ts)
  look?: Look | null // how the app looks (features/settings/look.ts)
  updatedAt?: number
  syncPending?: boolean
}

export interface DailyActivity {
  uuid: string
  date: string // YYYY-MM-DD
  steps: number
  updatedAt: number
  syncPending?: boolean
}

// ── Workouts ──────────────────────────────────────────────────────────────────

export type ExerciseType = 'strength' | 'cardio' | 'bodyweight' | 'flexibility'

export interface Exercise {
  uuid: string
  name: string
  category: string
  type: ExerciseType
  defaultUnit: 'kg' | 'lb' | 'min' | 'reps' | 'km'
  isCustom: boolean
  muscles?: string[]
  musclesSecondary?: string[]
  instructions?: string
  updatedAt: number
  syncPending?: boolean
}

/** The unit an exercise is logged in. Stored weights are always kg. */
export type WeightUnit = 'kg' | 'lb'
export type HeightUnit = 'cm' | 'ftin'

/**
 * What the user has set up for an exercise: their note (machine settings, grip, cues)
 * and the unit they log it in. One row per exercise (id `note-<exerciseId>`), kept apart
 * from `exercises` because built-ins are re-seeded on every start and never synced.
 * Clearing a note saves text = ''.
 */
export interface ExerciseNote {
  uuid: string
  exerciseId: string
  text: string
  /** Unset = kg. The logger shows and takes this unit; see features/workouts/units.ts. */
  unit?: WeightUnit | null
  updatedAt: number
  syncPending?: boolean
}

export type RoutineCategory = 'strength' | 'cardio' | 'core' | 'mobility' | 'stretching' | 'full-body'
export type RoutineLevel = 'beginner' | 'intermediate' | 'advanced'

export interface RoutineExercise {
  exerciseId: string
  sets: number
  reps: number // target reps (minutes for cardio and timed sets, seconds for a stretch)
  restSec: number
  /** Your note on the exercise in this routine only ("bar on hook 5" at home), shown on its card in the workout. Private: never shared. */
  note?: string
}

export interface Routine {
  uuid: string
  name: string
  category: RoutineCategory
  level: RoutineLevel
  estDurationMin?: number
  notes?: string
  exercises: RoutineExercise[]
  scheduleDays: number[] // 0 = Sunday … 6 = Saturday
  /** A photo of the user's own behind the routine (a JPEG data URL, about 100 KB); synced, never shared. */
  image?: string
  updatedAt: number
  syncPending?: boolean
}

/**
 * A saved week: a routine (or rest) for each weekday. The plan in use is the routines' own
 * `scheduleDays`, which everything else reads; its `days` are only brought up to date when
 * another plan is put in use (features/workouts/plans.ts).
 */
export interface WeekPlan {
  id: string
  name: string
  days: (string | null)[] // each day's workout: 7 routine uuids or null for none, Sunday first (index = getDay())
  stretches?: (string | null)[] // each day's stretch, the same way (unset on a plan from before a day could hold both)
  active?: boolean
}

/** A gym trained at (features/workouts/gyms.ts): machines and cables keep their numbers apart at each. */
export interface Gym {
  id: string
  name: string
  /** Its machines are the ones that count for ranks (unset on every gym = the first). */
  ranked?: boolean
}

export interface Workout {
  uuid: string
  date: string // YYYY-MM-DD
  name?: string
  routineId?: string
  gym?: string | null // the gym it was at (unset = the first gym; features/workouts/gyms.ts)
  notes: string
  durationMin: number
  startedAt?: number
  createdAt: number
  avgHeartRate?: number
  kcalEst?: number
  updatedAt: number
  syncPending?: boolean
}

/** A row that carries on the set before it with no rest: a drop set, rest-pause or partials (features/workouts/setKinds.ts). */
export type SetKind = 'drop' | 'rest-pause' | 'partials'

export interface WorkoutSet {
  uuid: string
  workoutId: string
  exerciseId: string
  setIndex: number
  reps?: number
  weight?: number // kg
  duration?: number // minutes
  distanceKm?: number
  /** Cardio's effort; on a lift, 10 = taken to failure ("None" left), 7 / 8 = 3+ / 1–2 left (effort.ts). */
  rpe?: number
  /** Unset on an ordinary set. */
  kind?: SetKind | null
  updatedAt: number
  syncPending?: boolean
}

/**
 * The photo behind the app (`image-<screen>`) and how it's shown (`look-<screen>`), synced so a
 * reinstall brings it back; phones and computers keep one each. Two rows, so changing the look
 * doesn't rewrite the picture. See features/settings/wallpaper.ts.
 */
export interface WallpaperRow {
  uuid: string
  dataUrl?: string | null
  dim?: number | null
  blur?: number | null
  updatedAt: number
  syncPending?: boolean
}

/** Local-only: the in-progress workout, persisted so a reload doesn't lose it. */
export interface WorkoutDraftRow {
  id: 1
  draftJson: string
  restTimerEndAt: number | null
  updatedAt: number
}

// ── Challenges (personal) ─────────────────────────────────────────────────────

export type ChallengeMetric = 'workouts' | 'steps' | 'volume' | 'food-days' | 'protein-days'

export interface Challenge {
  uuid: string
  title: string
  metric: ChallengeMetric
  target: number
  startDate: string // YYYY-MM-DD, inclusive
  endDate: string // YYYY-MM-DD, inclusive
  createdAt: number
  updatedAt: number
  syncPending?: boolean
}

// ── Daily check-ins ───────────────────────────────────────────────────────────

/**
 * 'achxp': the one row that marks the XP for earlier achievements as paid (lib/achievementEval.ts).
 * 'skip': the day's planned workout is skipped (Home's card; no dot, card or reminder for it).
 * 'pause': training is paused that day (features/workouts/pause.ts): like a skip, and no stretching reminder either.
 * 'targets': the week's check-in was answered (`targets-<Monday>`; amount = the kcal applied, 0 = kept).
 */
export type CheckinKey = 'creatine' | 'magnesium' | 'water' | 'quest' | 'achxp' | 'skip' | 'pause' | 'targets'

/**
 * One row per habit per day (id `creatine-YYYY-MM-DD`, `magnesium-YYYY-MM-DD`, `water-YYYY-MM-DD`).
 * Unticking sets done = false; water keeps a running `amount` in ml.
 * `quest-YYYY-MM-DD` (done) records that the day's quest XP was given, so it's given once.
 * `skip-YYYY-MM-DD` (done) skips that day's planned workout; undoing it sets done = false.
 */
export interface Checkin {
  uuid: string
  date: string // YYYY-MM-DD
  key: CheckinKey
  done: boolean
  amount?: number
  updatedAt: number
  syncPending?: boolean
}

// ── Sync bookkeeping (local-only) ─────────────────────────────────────────────

/** A row deleted on this device that still has to be tombstoned on the server. */
export interface PendingDelete {
  key: string // `${remoteTable}:${uuid}`
  table: string // remote (Supabase) table name
  uuid: string
  deletedAt: number
}

// View types (not stored, derived from joins)
export interface FoodLogWithFood extends FoodLog {
  food: Food
}

export interface WorkoutSetWithExercise extends WorkoutSet {
  exercise: Exercise
}

export interface WorkoutWithSets extends Workout {
  sets: WorkoutSetWithExercise[]
}

export interface DailyNutrition {
  kcal: number
  protein: number
  carbs: number
  fat: number
}
