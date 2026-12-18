'use client'

import { useMemo, useState } from 'react'
import { Check, Copy, Trash2 } from 'lucide-react'
import { formatShortDate } from '@/lib/dates'
import type { SessionLog } from '@/lib/types'
import { hasProgress, sessionLabel } from '@/lib/workout'

interface Props {
  sessions: Record<string, SessionLog>
  onDelete: (sessionId: string) => void
}

/** Historique des séances (avec au moins une série validée) : liste déroulante, résumé copiable, suppression. */
export function SessionHistory({ sessions, onDelete }: Props) {
  const [pickedId, setPickedId] = useState('')
  const [copyState, setCopyState] = useState<'idle' | 'ok' | 'error'>('idle')

  const finished = useMemo(
    () =>
      Object.values(sessions)
        .filter(hasProgress)
        .sort((a, b) => b.date.localeCompare(a.date) || (b.finishedAt ?? b.startedAt) - (a.finishedAt ?? a.startedAt)),
    [sessions],
  )

  const selected = finished.find((s) => s.id === pickedId) ?? finished[0]

  const copy = async () => {
    if (!selected?.summary) return
    try {
      await navigator.clipboard.writeText(selected.summary)
      setCopyState('ok')
    } catch {
      setCopyState('error')
    }
    window.setTimeout(() => setCopyState('idle'), 2500)
  }

  const remove = () => {
    if (!selected) return
    if (
      window.confirm(
        `Supprimer la séance « ${sessionLabel(selected)} » du ${formatShortDate(selected.date)} ? Elle disparaîtra aussi de tes stats et records.`,
      )
    ) {
      onDelete(selected.id)
      setPickedId('')
      setCopyState('idle')
    }
  }

  return (
    <div className="panel">
      <div className="panel-heading">
        <div>
          <h2>Historique des séances</h2>
          <p>Retrouve, copie ou supprime une séance.</p>
        </div>
      </div>

      {!selected ? (
        <p className="data-note">Aucune séance pour l’instant. Valide une série pour l’ajouter ici.</p>
      ) : (
        <>
          <label className="history-select-label">
            <span>Séance</span>
            <select
              className="history-select"
              value={selected.id}
              onChange={(e) => {
                setPickedId(e.target.value)
                setCopyState('idle')
              }}
            >
              {finished.map((s) => (
                <option key={s.id} value={s.id}>
                  {formatShortDate(s.date)} · {sessionLabel(s)}
                </option>
              ))}
            </select>
          </label>

          {selected.summary ? (
            <pre className="share-preview history-summary" tabIndex={0} aria-label="Résumé de la séance">
              {selected.summary}
            </pre>
          ) : (
            <p className="data-note">
              Séance non terminée : pas de résumé. Appuie sur « Terminer & partager la séance » pour en générer un.
            </p>
          )}

          <div className="data-actions">
            {selected.summary && (
              <button type="button" className="secondary-button" onClick={copy}>
                {copyState === 'ok' ? <Check size={15} /> : <Copy size={15} />}
                {copyState === 'ok'
                  ? 'Résumé copié'
                  : copyState === 'error'
                    ? 'Copie impossible : sélectionne le texte'
                    : 'Copier le résumé'}
              </button>
            )}
            <button type="button" className="danger-button" onClick={remove}>
              <Trash2 size={14} /> Supprimer cette séance
            </button>
          </div>
        </>
      )}
    </div>
  )
}
