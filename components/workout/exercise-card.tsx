import { BicepsFlexed, ChevronRight, History, Layers, Sparkles, TimerReset, Trophy } from 'lucide-react'
import { ExerciseIcon } from '@/components/exercise-icon'
import { useProfile } from '@/hooks/use-profile'
import { REST_PRESETS } from '@/lib/config'
import { coachLabel, formatClock, formatRestLabel, formatWeight } from '@/lib/format'
import type { SessionRecord } from '@/lib/records'
import type { Exercise, ExerciseLog } from '@/lib/types'
import { SetRow } from './set-row'

const BADGE_CLASS =
  'inline-flex items-center gap-1.5 rounded-full border border-[#8a6a36] px-2.5 py-1 text-[#f0d9a4]'

interface Props {
  index: number
  exercise: Exercise
  log: ExerciseLog
  /** Texte de rappel de la séance précédente (« 80 kg × 10 ») ou null. */
  previous: string | null
  /** Série qui bat un record et critères battus, ou null. */
  record: SessionRecord | null
  expanded: boolean
  onToggleExpanded: () => void
  onField: (setIndex: number, field: 'weight' | 'reps', value: string) => void
  onToggleSet: (setIndex: number) => void
  onNote: (note: string) => void
  onRestSeconds: (seconds: number) => void
}

export function ExerciseCard({
  index,
  exercise,
  log,
  previous,
  record,
  expanded,
  onToggleExpanded,
  onField,
  onToggleSet,
  onNote,
  onRestSeconds,
}: Props) {
  const { coachName } = useProfile()
  const cardio = exercise.kind === 'cardio'
  const doneCount = log.sets.filter((s) => s.done).length
  const complete = doneCount === log.sets.length
  const recordSet = record ? log.sets[record.index] : undefined

  return (
    <article className={expanded ? 'exercise-card is-expanded' : 'exercise-card'}>
      <button type="button" className="exercise-heading" onClick={onToggleExpanded} aria-expanded={expanded}>
        <div className="exercise-heading-left">
          <span className="exercise-order">0{index + 1}</span>
          <ExerciseIcon type={exercise.icon} />
          <div>
            <h3>{exercise.name}</h3>
            <p>{exercise.detail}</p>
          </div>
        </div>
        <div className="exercise-heading-right">
          <span className="progress-mini" style={complete ? { color: 'var(--primary)' } : undefined}>
            {doneCount}/{log.sets.length}
          </span>
          <ChevronRight size={18} className={expanded ? 'rotate-90' : ''} />
        </div>
      </button>

      {expanded && (
        <div className="exercise-body">
          <div className="coach-tip">
            <div className="coach-tip-icon">
              <Sparkles size={15} />
            </div>
            <div>
              <span className="tip-label">{coachLabel(coachName)}</span>
              <p>{exercise.coachTip}</p>
            </div>
          </div>

          <div className="history-line">
            <History size={14} /> Dernière séance <strong>{previous ?? '—'}</strong>
          </div>

          {record && recordSet && (
            <div className="record-banner flex-wrap" role="status">
              <Trophy size={14} />
              <span>
                Nouveau record :{' '}
                <strong>
                  {formatWeight(recordSet.weight)} kg × {recordSet.reps}
                </strong>
              </span>
              <div className="flex w-full flex-wrap gap-1.5 pt-0.5">
                {record.weight && (
                  <span className={BADGE_CLASS}>
                    <BicepsFlexed size={14} aria-hidden="true" /> Charge max
                  </span>
                )}
                {record.volume && (
                  <span className={BADGE_CLASS}>
                    <Layers size={14} aria-hidden="true" /> Volume
                  </span>
                )}
              </div>
            </div>
          )}

          {!cardio && (
            <div className="rest-presets" role="group" aria-label={`Temps de repos pour ${exercise.name}`}>
              <TimerReset size={14} />
              <span className="rest-presets-label">Repos</span>
              {REST_PRESETS.map((seconds) => (
                <button
                  key={seconds}
                  type="button"
                  className={log.restSeconds === seconds ? 'rest-chip active' : 'rest-chip'}
                  aria-pressed={log.restSeconds === seconds}
                  aria-label={formatRestLabel(seconds)}
                  onClick={() => onRestSeconds(seconds)}
                >
                  {formatClock(seconds)}
                </button>
              ))}
            </div>
          )}

          <div className={cardio ? 'sets-head cardio' : 'sets-head'}>
            <span>Série</span>
            <span>{cardio ? 'Durée' : 'Poids'}</span>
            {!cardio && <span>Reps</span>}
            <span className="sr-only">Valider</span>
          </div>
          <div className="sets-list">
            {log.sets.map((set, i) => (
              <SetRow
                key={i}
                number={i + 1}
                set={set}
                kind={exercise.kind}
                record={i === record?.index}
                onChange={(field, value) => onField(i, field, value)}
                onToggle={() => onToggleSet(i)}
              />
            ))}
          </div>

          <label className="note-wrap">
            <span>Note de ressenti</span>
            <textarea
              rows={2}
              value={log.note}
              onChange={(e) => onNote(e.target.value)}
              placeholder="Comment tu te sens sur cet exercice ?"
              autoComplete="off"
            />
          </label>
        </div>
      )}
    </article>
  )
}
