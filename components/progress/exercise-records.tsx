'use client'

import { useMemo, useState } from 'react'
import { Trophy } from 'lucide-react'
import { formatDayMonth, formatShortDate } from '@/lib/dates'
import { formatCompact, formatNumber, pluralize } from '@/lib/format'
import { buildExerciseStats, exercisesWithRecords, setVolume } from '@/lib/records'
import type { SessionLog } from '@/lib/types'

interface Props {
  sessions: Record<string, SessionLog>
}

/** Records par exercice : record (charge × reps), 1RM estimé, rep max et évolution de la meilleure charge. */
export function ExerciseRecords({ sessions }: Props) {
  const [pickedId, setPickedId] = useState('')

  const options = exercisesWithRecords(sessions)
  const selectedId = options.find((o) => o.id === pickedId)?.id ?? options[0]?.id ?? null
  const stats = useMemo(
    () => (selectedId ? buildExerciseStats(sessions, selectedId) : null),
    [sessions, selectedId],
  )

  const last = stats?.perSession.slice(-8) ?? []
  const maxWeight = Math.max(1, ...last.map((s) => s.weight))

  return (
    <div className="panel">
      <div className="panel-heading">
        <div>
          <h2>Records par exercice</h2>
          <p>Record, rep max et évolution.</p>
        </div>
        <Trophy size={20} />
      </div>

      {!stats || !selectedId ? (
        <p className="data-note">
          Valide des séries avec une charge pour voir tes records ici.
        </p>
      ) : (
        <>
          <label className="history-select-label">
            <span>Exercice</span>
            <select
              className="history-select"
              value={selectedId}
              onChange={(e) => setPickedId(e.target.value)}
            >
              {options.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </select>
          </label>

          <div className="metric-grid">
            <div className="metric-card">
              <span>Record (charge × reps)</span>
              <strong>
                {formatNumber(stats.best.weight)} <small>kg × {stats.best.reps}</small>
              </strong>
              <em>
                <Trophy size={13} /> {formatNumber(setVolume(stats.best))} kg · {formatShortDate(stats.best.date)}
              </em>
            </div>
            <div className="metric-card">
              <span>1RM estimé</span>
              <strong>
                {formatNumber(stats.oneRepMax.value)} <small>kg</small>
              </strong>
              <em>
                d’après {formatNumber(stats.oneRepMax.weight)} kg × {stats.oneRepMax.reps}
              </em>
            </div>
          </div>

          <p className="picker-title rm-title">REP MAX</p>
          <div className="rm-list">
            {stats.repMax.map((r) => {
              const isRecord = r.weight === stats.best.weight && r.reps === stats.best.reps
              return (
                <div className={isRecord ? 'rm-row is-best' : 'rm-row'} key={r.reps}>
                  <span className="rm-reps">
                    {r.reps} {pluralize(r.reps, 'rep')}
                  </span>
                  <span className="rm-weight">
                    {formatNumber(r.weight)} kg {isRecord && <Trophy size={12} />}
                  </span>
                  <span className="rm-date">{formatShortDate(r.date)}</span>
                </div>
              )
            })}
          </div>

          <p className="picker-title rm-title">MEILLEURE CHARGE PAR SÉANCE</p>
          <div className="chart">
            <div className="chart-y">
              <span>{formatCompact(maxWeight)}</span>
              <span>{formatCompact(maxWeight / 2)}</span>
              <span>0</span>
            </div>
            <div className="bars">
              {last.map((s, i) => (
                <div className="bar-group" key={`${s.date}-${i}`}>
                  <div
                    className="bar"
                    style={{ height: `${Math.max(6, Math.round((s.weight / maxWeight) * 100))}%` }}
                  />
                  <span>{formatDayMonth(s.date)}</span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
