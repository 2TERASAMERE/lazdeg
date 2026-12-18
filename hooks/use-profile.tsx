'use client'

import { createContext, useContext } from 'react'
import { createDefaultProfile } from '@/lib/storage'
import type { Profile } from '@/lib/types'

const ProfileContext = createContext<Profile>(createDefaultProfile())

/** Fournit le profil (prénom, coach) à toute l'app. Placé dans AppShell. */
export function ProfileProvider({ profile, children }: { profile: Profile; children: React.ReactNode }) {
  return <ProfileContext.Provider value={profile}>{children}</ProfileContext.Provider>
}

export function useProfile(): Profile {
  return useContext(ProfileContext)
}
