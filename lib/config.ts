/** Réglages simples de l'app. À terme, ils viendront du profil utilisateur (Supabase). */
export const USER_NAME = 'Akli'
export const COACH_NAME = 'Olivier'

/** Durées de repos proposées (en secondes) : 30 s, 1 min, 1 min 30, 2 min. */
export const REST_PRESETS = [30, 60, 90, 120] as const

/** Clé unique de sauvegarde locale (voir lib/storage.ts). */
export const STORAGE_KEY = 'fittracker:v1'

/** Prénom affiché pour un nouvel utilisateur, avant qu'il saisisse le sien (Profil, dans Progression). */
export const NEW_USER_NAME = 'Champion'

/**
 * Nom et slogan de l'app : titre de l'onglet et sous-titre de la topbar (quand il n'y a pas de coach).
 * Change-les ici quand tu veux. Autres idées : « Ton carnet de muscu », « Série après série », « Un jour, une séance ».
 */
export const APP_NAME = 'FitTracker'
export const APP_TAGLINE = 'Chaque série compte !'

/** Rappel de sauvegarde : jours avant le bandeau, et durée du report avec « Plus tard ». */
export const EXPORT_REMINDER_DAYS = 30
export const EXPORT_SNOOZE_DAYS = 7
