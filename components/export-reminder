'use client'

import { useEffect, useMemo, useState } from 'react'
import { Download } from 'lucide-react'
import { downloadBackup } from '@/lib/backup'
import { EXPORT_REMINDER_DAYS, EXPORT_SNOOZE_DAYS } from '@/lib/config'
import { pluralize } from '@/lib/format'
import { getLastExportAt, getSnoozeUntil, snoozeExportReminder } from '@/lib/storage'
import type { AppState } from '@/lib/types'
import { hasProgress } from '@/lib/workout'

const DAY_MS = 86_400_000

interface Props {
  state: AppState
  todayIso: string
  /** Masqué quand le cloud sert déjà de copie (ou pendant le chargement de la synchro). */
  hidden: boolean
  /** Onglet actif : le bandeau est réévalué à chaque changement d'onglet. */
  tab: string
}

/** Bandeau « pense à sauvegarder » : dernière sauvegarde trop ancienne (ou jamais faite). */
export function ExportReminder({ state, todayIso, hidden, tab }: Props) {
  // null = masqué ; days = null → jamais exporté.
  const [info, setInfo] = useState<{ days: number | null } | null>(null)

  const oldest = useMemo(() => {
    const starts = Object.values(state.sessions)
      .filter(hasProgress)
      .map((s) => s.startedAt)
    return starts.length > 0 ? Math.min(...starts) : null
  }, [state.sessions])

  useEffect(() => {
    if (hidden || oldest === null) {
      setInfo(null)
      return
    }
    const now = Date.now()
    const last = getLastExportAt()
    const due = now - (last ?? oldest) > EXPORT_REMINDER_DAYS * DAY_MS && now >= getSnoozeUntil()
    setInfo(due ? { days: last ? Math.floor((now - last) / DAY_MS) : null } : null)
  }, [hidden, oldest, tab])

  if (!info) return null

  return (
    <div className="export-banner" role="status">
      <div>
        <strong>Pense à sauvegarder tes données</strong>
        <p>
          {info.days === null
            ? 'Tu n’as encore jamais exporté de sauvegarde.'
            : `Dernière sauvegarde il y a ${info.days} ${pluralize(info.days, 'jour')}.`}{' '}
          Elles sont stockées uniquement sur cet appareil.
        </p>
      </div>
      <div className="export-banner-actions">
        <button
          type="button"
          className="export-now"
          onClick={() => {
            downloadBackup(state, todayIso)
            setInfo(null)
          }}
        >
          <Download size={15} /> Exporter
        </button>
        <button
          type="button"
          className="export-later"
          onClick={() => {
            snoozeExportReminder(EXPORT_SNOOZE_DAYS)
            setInfo(null)
          }}
        >
          Plus tard
        </button>
      </div>
    </div>
  )
}
