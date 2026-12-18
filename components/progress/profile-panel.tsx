'use client'

import { useState } from 'react'
import { Check, UserRound } from 'lucide-react'
import type { Profile } from '@/lib/types'

interface Props {
  profile: Profile
  onSave: (changes: Pick<Profile, 'userName' | 'coachName'>) => void
}

/** Prénom affiché et coach (facultatif). */
export function ProfilePanel({ profile, onSave }: Props) {
  const [userName, setUserName] = useState(profile.userName)
  const [coachName, setCoachName] = useState(profile.coachName)
  const [saved, setSaved] = useState(false)

  const name = userName.trim()
  const coach = coachName.trim()
  const changed = name !== profile.userName || coach !== profile.coachName

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name || !changed) return
    onSave({ userName: name, coachName: coach })
    setSaved(true)
    window.setTimeout(() => setSaved(false), 2500)
  }

  return (
    <div className="panel">
      <div className="panel-heading">
        <div>
          <h2>Profil</h2>
          <p>Personnalise l’app et le résumé de séance.</p>
        </div>
        <UserRound size={20} />
      </div>

      <form className="sync-form" onSubmit={submit}>
        <label>
          <span>Ton prénom</span>
          <input
            value={userName}
            maxLength={20}
            autoComplete="given-name"
            onChange={(e) => setUserName(e.target.value)}
          />
        </label>
        <label>
          <span>Ton coach (facultatif)</span>
          <input
            value={coachName}
            maxLength={20}
            autoComplete="off"
            placeholder="Laisse vide si tu n’en as pas"
            onChange={(e) => setCoachName(e.target.value)}
          />
        </label>
        <button type="submit" className="finish-button" disabled={!name || !changed}>
          <Check size={17} /> Enregistrer
        </button>
      </form>
      {saved && (
        <p className="data-note" role="status">
          Profil enregistré.
        </p>
      )}
    </div>
  )
}
