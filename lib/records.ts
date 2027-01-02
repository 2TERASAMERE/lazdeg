import { getExercise } from './data'
import { parseNumber } from './format'
import type { SessionLog } from './types'

export interface SetRecord {
  weight: number
  reps: number
  /** Date locale AAAA-MM-JJ. */
  date: string
}

export interface OneRepMaxRecord extends SetRecord {
  /** 1RM estimé (kg). */
  value: number
}

/** Résumé d'une séance pour un exercice : sert à tracer la courbe d'évolution. */
export interface SessionPoint {
  /** Date locale AAAA-MM-JJ. */
  date: string
  /** Série la plus lourde de la séance. */
  heaviest: SetRecord
  /** Série au plus grand « charge × reps » de la séance. */
  best: SetRecord
  /** Meilleur 1RM estimé de la séance. */
  oneRepMax: OneRepMaxRecord
  /** Pour chaque critère : la séance bat le meilleur des séances précédentes (strictement supérieur). */
  records: { weight: boolean; volume: boolean; oneRepMax: boolean }
}

export interface ExerciseStats {
  /** Record de volume : série au plus grand « charge × reps » (à égalité : la plus lourde, puis la plus ancienne). */
  best: SetRecord
  oneRepMax: OneRepMaxRecord
  /** Meilleur poids pour chaque nombre de reps exact, du plus petit au plus grand nombre de reps. */
  repMax: SetRecord[]
  /** Un point par séance, dans l'ordre chronologique. */
  perSession: SessionPoint[]
}

/** Formule d'Epley. Peu fiable au-delà de ~12 reps. */
export function estimateOneRepMax(weight: number, reps: number): number {
  return reps <= 1 ? weight : weight * (1 + reps / 30)
}

/** Volume d'une série : charge × répétitions (kg). */
export const setVolume = (s: SetRecord) => s.weight * s.reps

/** `a` est un meilleur record que `b` : plus de volume, à égalité la série la plus lourde. */
const isBetterSet = (a: SetRecord, b: SetRecord | undefined) =>
  !b || setVolume(a) > setVolume(b) || (setVolume(a) === setVolume(b) && a.weight > b.weight)

/** `a` est plus lourde que `b` (à égalité de poids : plus de reps). */
const isHeavier = (a: SetRecord, b: SetRecord | undefined) =>
  !b || a.weight > b.weight || (a.weight === b.weight && a.reps > b.reps)

/** Séries validées d'un exercice avec poids et reps > 0. */
function validSets(session: SessionLog, exerciseId: string): SetRecord[] {
  const log = session.exercises[exerciseId]
  if (!log) return []
  return log.sets
    .filter((s) => s.done)
    .map((s) => ({
      weight: parseNumber(s.weight),
      reps: Math.round(parseNumber(s.reps)),
      date: session.date,
    }))
    .filter((s) => s.weight > 0 && s.reps > 0)
}

/** Exercices de musculation ayant au moins une série exploitable, triés par nom. */
export function exercisesWithRecords(
  sessions: Record<string, SessionLog>,
): { id: string; name: string }[] {
  const ids = new Set<string>()
  for (const session of Object.values(sessions)) {
    for (const id of Object.keys(session.exercises)) {
      if (ids.has(id) || getExercise(id)?.kind !== 'strength') continue
      if (validSets(session, id).length > 0) ids.add(id)
    }
  }
  return [...ids]
    .map((id) => ({ id, name: getExercise(id)?.name ?? id }))
    .sort((a, b) => a.name.localeCompare(b.name, 'fr'))
}

export function buildExerciseStats(
  sessions: Record<string, SessionLog>,
  exerciseId: string,
): ExerciseStats | null {
  const ordered = Object.values(sessions).sort(
    (a, b) => a.date.localeCompare(b.date) || a.startedAt - b.startedAt,
  )

  let best: SetRecord | undefined
  let oneRepMax: OneRepMaxRecord | undefined
  const repMax = new Map<number, SetRecord>()
  const perSession: SessionPoint[] = []
  // Meilleurs résultats des séances déjà traitées, pour chaque critère.
  let prior = { weight: 0, volume: 0, oneRepMax: 0 }

  for (const session of ordered) {
    let heaviest: SetRecord | undefined
    let sessionBest: SetRecord | undefined
    let sessionRm: OneRepMaxRecord | undefined

    for (const set of validSets(session, exerciseId)) {
      if (isBetterSet(set, best)) best = set
      if (isHeavier(set, repMax.get(set.reps))) repMax.set(set.reps, set)
      if (isHeavier(set, heaviest)) heaviest = set
      if (isBetterSet(set, sessionBest)) sessionBest = set
      const value = estimateOneRepMax(set.weight, set.reps)
      if (!sessionRm || value > sessionRm.value) sessionRm = { ...set, value }
      if (!oneRepMax || value > oneRepMax.value) oneRepMax = { ...set, value }
    }

    if (heaviest && sessionBest && sessionRm) {
      const hasHistory = perSession.length > 0
      perSession.push({
        date: session.date,
        heaviest,
        best: sessionBest,
        oneRepMax: sessionRm,
        records: {
          weight: hasHistory && heaviest.weight > prior.weight,
          volume: hasHistory && setVolume(sessionBest) > prior.volume,
          oneRepMax: hasHistory && sessionRm.value > prior.oneRepMax,
        },
      })
      prior = {
        weight: Math.max(prior.weight, heaviest.weight),
        volume: Math.max(prior.volume, setVolume(sessionBest)),
        oneRepMax: Math.max(prior.oneRepMax, sessionRm.value),
      }
    }
  }

  if (!best || !oneRepMax) return null
  return {
    best,
    oneRepMax,
    repMax: [...repMax.values()].sort((a, b) => a.reps - b.reps),
    perSession,
  }
}

/** `other` a eu lieu avant `session` (même jour : départ plus tôt). */
const isEarlier = (other: SessionLog, session: SessionLog) =>
  other.id !== session.id &&
  (other.date < session.date || (other.date === session.date && other.startedAt < session.startedAt))

/** Série mise en avant en séance et critères qu'elle bat. */
export interface SessionRecord {
  index: number
  weight: boolean
  volume: boolean
}

/**
 * Série de `session` qui bat les séances antérieures (même exercice) en charge max ou en « charge × reps ».
 * Une seule série par exercice : la meilleure en « charge × reps » parmi celles qui battent un record.
 * Renvoie null s'il n'y en a pas, ou tant qu'il n'y a pas d'historique.
 * Le 1RM estimé n'est suivi que dans la courbe de progression.
 */
export function findSessionRecord(
  sessions: Record<string, SessionLog>,
  session: SessionLog,
  exerciseId: string,
): SessionRecord | null {
  const log = session.exercises[exerciseId]
  if (!log) return null

  let hasHistory = false
  let maxWeight = 0
  let maxVolume = 0
  for (const other of Object.values(sessions)) {
    if (!isEarlier(other, session)) continue
    for (const set of validSets(other, exerciseId)) {
      hasHistory = true
      maxWeight = Math.max(maxWeight, set.weight)
      maxVolume = Math.max(maxVolume, setVolume(set))
    }
  }
  if (!hasHistory) return null

  let best: SetRecord | undefined
  let record: SessionRecord | null = null
  for (let i = 0; i < log.sets.length; i++) {
    const s = log.sets[i]
    if (!s.done) continue
    const candidate: SetRecord = {
      weight: parseNumber(s.weight),
      reps: Math.round(parseNumber(s.reps)),
      date: session.date,
    }
    if (candidate.weight <= 0 || candidate.reps <= 0) continue
    const weight = candidate.weight > maxWeight
    const volume = setVolume(candidate) > maxVolume
    if ((weight || volume) && isBetterSet(candidate, best)) {
      best = candidate
      record = { index: i, weight, volume }
    }
  }
  return record
}
