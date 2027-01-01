'use client'

import { useMemo, useState } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'
import { Trophy } from 'lucide-react'
import { addDays, formatDayMonth, formatShortDate } from '@/lib/dates'
import { formatCompact, formatNumber } from '@/lib/format'
import { setVolume } from '@/lib/records'
import type { SessionPoint, SetRecord } from '@/lib/records'

/** Valeur tracée. Les mêmes clés servent aux trophées (SessionPoint.records). */
type Metric = keyof SessionPoint['records']
type Period = '8' | '90' | 'all'

const METRICS: { id: Metric; label: string }[] = [
  { id: 'weight', label: 'Charge' },
  { id: 'volume', label: 'Volume' },
  { id: 'oneRepMax', label: '1RM' },
]

const PERIODS: { id: Period; label: string }[] = [
  { id: '8', label: '8 séances' },
  { id: '90', label: '3 mois' },
  { id: 'all', label: 'Tout' },
]

/** Nombre minimum de séances pour tracer une courbe. */
const MIN_POINTS = 3

// Dimensions du dessin (viewBox) : le SVG s'adapte à la largeur de l'écran.
const W = 320
const H = 190
const PAD = { top: 30, right: 14, bottom: 26, left: 38 }
const INNER_W = W - PAD.left - PAD.right
const INNER_H = H - PAD.top - PAD.bottom

/** Valeur tracée pour une séance. */
function valueOf(point: SessionPoint, metric: Metric): number {
  if (metric === 'weight') return point.heaviest.weight
  if (metric === 'volume') return setVolume(point.best)
  return point.oneRepMax.value
}

/** Série à l'origine de la valeur tracée. */
function setOf(point: SessionPoint, metric: Metric): SetRecord {
  if (metric === 'weight') return point.heaviest
  if (metric === 'volume') return point.best
  return point.oneRepMax
}

const axisLabel = (value: number) => (value >= 1000 ? formatCompact(value) : formatNumber(value))

interface Props {
  /** Un point par séance, dans l'ordre chronologique. */
  points: SessionPoint[]
  todayIso: string
}

/** Courbe d'évolution d'un exercice : valeur (charge / volume / 1RM), période, trophée sur les records. */
export function ExerciseChart({ points, todayIso }: Props) {
  const [metric, setMetric] = useState<Metric>('volume')
  const [period, setPeriod] = useState<Period>('8')
  const [picked, setPicked] = useState<number | null>(null)

  const visible = useMemo(() => {
    if (period === 'all') return points
    if (period === '8') return points.slice(-8)
    const since = addDays(todayIso, -90)
    return points.filter((p) => p.date > since)
  }, [points, period, todayIso])

  if (points.length < MIN_POINTS) {
    return <p className="data-note">Pas encore assez de séances pour tracer une courbe (3 minimum).</p>
  }

  return (
    <>
      <div className="line-controls" role="group" aria-label="Valeur affichée">
        {METRICS.map((m) => (
          <button
            key={m.id}
            type="button"
            className={metric === m.id ? 'filter active' : 'filter'}
            aria-pressed={metric === m.id}
            onClick={() => {
              setMetric(m.id)
              setPicked(null)
            }}
          >
            {m.label}
          </button>
        ))}
      </div>
      <div className="line-controls" role="group" aria-label="Période">
        {PERIODS.map((p) => (
          <button
            key={p.id}
            type="button"
            className={period === p.id ? 'filter active' : 'filter'}
            aria-pressed={period === p.id}
            onClick={() => {
              setPeriod(p.id)
              setPicked(null)
            }}
          >
            {p.label}
          </button>
        ))}
      </div>

      {visible.length >= MIN_POINTS ? (
        <Curve points={visible} metric={metric} selected={picked} onSelect={setPicked} />
      ) : (
        <p className="data-note">Pas assez de séances sur cette période.</p>
      )}
    </>
  )
}

interface CurveProps {
  points: SessionPoint[]
  metric: Metric
  selected: number | null
  onSelect: (index: number) => void
}

function Curve({ points, metric, selected, onSelect }: CurveProps) {
  const n = points.length
  const values = points.map((p) => valueOf(p, metric))
  const min = Math.min(...values)
  const max = Math.max(...values)
  // Marge visuelle : les points ne collent pas aux bords. Les repères affichés restent le min et le max réels.
  const pad = Math.max((max - min) * 0.15, max * 0.03, 1)
  const lo = Math.max(0, min - pad)
  const span = max + pad - lo

  const px = (i: number) => PAD.left + (i / (n - 1)) * INNER_W
  const py = (v: number) => PAD.top + INNER_H - ((v - lo) / span) * INNER_H

  const ticks = min === max ? [min] : [min, (min + max) / 2, max]
  const labelAt = new Set(n <= 6 ? points.map((_, i) => i) : [0, Math.floor((n - 1) / 2), n - 1])
  const path = values
    .map((v, i) => `${i === 0 ? 'M' : 'L'}${px(i).toFixed(1)} ${py(v).toFixed(1)}`)
    .join(' ')

  const current = selected !== null && selected < n ? selected : n - 1
  const point = points[current]
  const shown = setOf(point, metric)
  const detail =
    metric === 'oneRepMax'
      ? `d’après ${formatNumber(shown.weight)} kg × ${shown.reps}`
      : `${formatNumber(shown.weight)} kg × ${shown.reps}`

  const pickFromPointer = (e: PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * W
    const index = Math.round(((x - PAD.left) / INNER_W) * (n - 1))
    onSelect(Math.min(n - 1, Math.max(0, index)))
  }

  const onKey = (e: KeyboardEvent<SVGSVGElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault()
      onSelect(Math.max(0, current - 1))
    } else if (e.key === 'ArrowRight') {
      e.preventDefault()
      onSelect(Math.min(n - 1, current + 1))
    }
  }

  return (
    <>
      <div className="line-readout" role="status">
        <div>
          <strong>{formatNumber(values[current])} kg</strong>
          <span>
            {detail} · {formatShortDate(point.date)}
          </span>
        </div>
        {point.records[metric] && (
          <em>
            <Trophy size={13} /> Record battu
          </em>
        )}
      </div>

      <svg
        className="line-chart"
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`Évolution sur ${n} séances. Flèches gauche et droite pour parcourir les points.`}
        tabIndex={0}
        onPointerDown={pickFromPointer}
        onPointerMove={pickFromPointer}
        onKeyDown={onKey}
      >
        {ticks.map((t) => (
          <g key={t}>
            <line className="line-grid" x1={PAD.left} x2={W - PAD.right} y1={py(t)} y2={py(t)} />
            <text className="line-axis" x={PAD.left - 6} y={py(t) + 3} textAnchor="end">
              {axisLabel(t)}
            </text>
          </g>
        ))}

        <line className="line-guide" x1={px(current)} x2={px(current)} y1={PAD.top} y2={PAD.top + INNER_H} />
        <path className="line-path" d={path} />

        {points.map((p, i) => {
          const isRecord = p.records[metric]
          const classes = ['line-dot', isRecord ? 'is-record' : '', i === current ? 'is-selected' : '']
            .filter(Boolean)
            .join(' ')
          return (
            <g key={`${p.date}-${i}`}>
              <circle className={classes} cx={px(i)} cy={py(values[i])} r={i === current ? 5.5 : 4} />
              {isRecord && (
                <Trophy className="line-trophy" size={13} x={px(i) - 6.5} y={py(values[i]) - 24} />
              )}
            </g>
          )
        })}

        {points.map(
          (p, i) =>
            labelAt.has(i) && (
              <text key={`l-${p.date}-${i}`} className="line-axis" x={px(i)} y={H - 8} textAnchor="middle">
                {formatDayMonth(p.date)}
              </text>
            ),
        )}
      </svg>
    </>
  )
}
