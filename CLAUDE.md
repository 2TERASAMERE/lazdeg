# 🏋️‍♂️ FitTracker - Guided by Olivier

## 📌 Contexte du projet
Application web mobile-first de suivi d'entraînement de musculation sur-mesure.
Elle enregistre les séances, suit la progression sur machines et applique un programme personnalisé conçu par un coach ("Olivier"), avec ses conseils spécifiques pour chaque exercice.

Utilisateurs : **Akli** (propriétaire) et ses amis, sur la même URL. Chacun a son **profil** (prénom, coach facultatif) saisi dans Progression → Profil, stocké dans `AppState.profile`. Les données sont stockées **sur l'appareil** (localStorage, copie de travail qui marche hors ligne) et, si activée, **synchronisées entre appareils** via Supabase (un compte par personne, **créé à la main par Akli** dans le tableau de bord Supabase, inscriptions fermées). Les amis peuvent n'utiliser que le localStorage (export JSON recommandé).

## 🛠️ Workflow de développement
1. **Étape 1 (Réalisée) :** maquette UI générée avec **v0.dev**.
2. **Étape 2 (Réalisée) :** logique dynamique avec **Claude** : suivi en direct, chrono de repos, historique, programmes, glossaire, progression, partage au coach, sauvegarde locale.
3. **Étape 3 (En cours) :** dépôt sur **GitHub** + publication **GitHub Pages**, tests réels à la salle, ajustement des contenus d'Olivier.
4. **Étape 4 (Réalisée, à activer) :** synchronisation **Supabase** multi-appareils + glossaire éditable. Activation = étapes du README (clés dans `lib/supabase-config.ts`).
5. **Étape 5 (Réalisée) :** profil personnalisable (prénom, coach facultatif) pour ouvrir l'app à des amis.
6. **Étape 6 (Réalisée, à tester sur iPhone) :** PWA installable (manifest, icônes, service worker versionné, aide dans Progression). Reste : Capacitor / notifications si besoin du store.

## 🚀 Stack & commandes
- **Framework :** Next.js 16 (App Router), React 19, TypeScript strict
- **Styling :** CSS maison dans `app/globals.css` (classes sémantiques) ; Tailwind v4 est installé et sert de base (`@import 'tailwindcss'`)
- **Icônes :** lucide-react
- **Gestionnaire de paquets :** pnpm
- **Cloud :** Supabase (Auth e-mail/mot de passe + une table `app_state`, voir `supabase/setup.sql`), client `@supabase/supabase-js` chargé à la demande
- **Hébergement :** GitHub Pages via export statique (`output: 'export'` dans `next.config.mjs`) ; déploiement automatique par `.github/workflows/deploy.yml`
- **PWA :** `public/manifest.webmanifest` + `public/sw.js` + icônes PNG (voir section « PWA »)

```bash
pnpm install
pnpm dev         # http://localhost:3000 (pas de service worker en dev)
pnpm typecheck   # vérification TypeScript (à lancer avant chaque commit)
pnpm build       # export statique dans out/ (échoue si une erreur TypeScript existe)
```

## 🗂️ Architecture
```
app/
  layout.tsx            Layout global (lang="fr", dark, viewport mobile). Titre et description depuis lib/config.ts (APP_NAME, APP_TAGLINE). Lie le manifest et l'apple-touch-icon (avec NEXT_PUBLIC_BASE_PATH), meta iOS plein écran (appleWebApp), monte <PwaRegister />
  page.tsx              Rend <AppShell />
  globals.css           Tous les styles + variables de thème
  icon.svg              Icône de l'app (source des icônes PNG)
public/
  manifest.webmanifest  Manifest PWA (URLs relatives : compatible sous-dossier GitHub Pages)
  sw.js                 Service worker (cache versionné ; __BUILD_ID__ remplacé au déploiement)
  icons/                icon-192.png · icon-512.png · icon-maskable-512.png · apple-touch-icon.png (générés depuis app/icon.svg)
components/
  app-shell.tsx         Onglets, semaine, programmes (créer/modifier/supprimer), chrono, profil (ProfileProvider) — point d'entrée client
  topbar.tsx · bottom-nav.tsx · rest-timer-toast.tsx · exercise-icon.tsx · sync-panel.tsx · export-reminder.tsx (bandeau de rappel de sauvegarde)
  pwa-register.tsx      Enregistre le service worker (production uniquement) et lui envoie les fichiers déjà chargés
  workout/              Séance : workout-view (plusieurs séances par jour), day-strip (n'affiche que les jours programmés), exercise-card, set-row (saisie + boutons −/+ de part et d'autre des reps, trophée si record), share-modal (bouton WhatsApp désactivé)
  program/              program-view (planning hebdo + liste des programmes) · program-form (création/édition, séries/reps, glisser-déposer)
  glossary/             glossary-view (fiches + ajout/modif/suppression) · exercise-form
  progress/             progress-view (stats + profil + synchro + installation + export/import de sauvegarde) · session-history (liste déroulante des séances avec progression, résumé copiable, suppression) · exercise-records (records par exercice) · exercise-chart (courbe d'évolution SVG) · profile-panel (prénom + coach) · install-panel (aide « Installer l'app » iPhone/Android, état « installée » via display-mode: standalone)
  ui/button.tsx         Composant shadcn (non utilisé pour l'instant)
hooks/
  use-app-state.ts      État global + chargement/sauvegarde automatique
  use-profile.tsx       Contexte du profil (ProfileProvider dans AppShell, useProfile() partout ailleurs)
  use-workout.ts        Séance du jour : saisie, validation, notes, repos, fin
  use-rest-timer.ts     Chrono de repos (horodatage de fin, son, vibration)
  use-sync.ts           Synchronisation cloud (connexion, déclencheurs, fusion)
  use-wake-lock.ts      Garde l'écran allumé tant que l'app est visible (Wake Lock API)
lib/
  types.ts              Modèle de données
  data.ts               Catalogue des exercices + programmes d'Olivier + planning par défaut
  workout.ts            Logique pure : brouillon de séance (pré-remplissage), volume, durée de séance, historique, ajout des nouveaux exercices à une séance en cours, numéros de séance du jour (listRuns, sessionKey avec run), libellé (sessionLabel)
  records.ts            Logique pure : records par exercice (record = charge × reps, 1RM estimé, rep max, un point par séance pour la courbe) + findSessionRecord (série record et critères battus en séance)
  summary.ts            Génère le texte de résumé (partage + historique) ; reçoit le nom du coach en paramètre
  storage.ts            ⭐ SEUL accès au localStorage + normalisation/migration des sauvegardes (dont le profil), dates d'export/report du rappel, demande de stockage persistant
  backup.ts             Téléchargement du fichier de sauvegarde JSON (marque la date d'export)
  merge.ts              Fusion de deux états, élément par élément (cœur de la synchro)
  sync.ts               Algorithme de synchro (indépendant de Supabase) + interface SyncClient
  supabase-client.ts    Implémentation Supabase de SyncClient
  supabase-config.ts    URL + clé PUBLIQUE du projet (jamais la clé secret/service_role)
  dates.ts · format.ts (dont coachLabel) · config.ts · utils.ts
```

## 🧠 Modèle de données (`lib/types.ts`)
- `Exercise` : fiche machine (nom, muscles, réglages, `coachTip`, `kind` = `strength` | `cardio`).
- `Program` : liste ordonnée de `PlannedExercise` (séries, reps visées, charge de départ, repos). **L'ordre du tableau `items` = l'ordre des exercices dans la séance.**
- `SessionLog` : séance réalisée un jour donné. Clé = `AAAA-MM-JJ__idProgramme` (2e séance du même programme le même jour : `…__2`). Contient, par exercice, les séries `{weight, reps, done}`, la note de ressenti (texte multiligne) et le repos choisi. `summary?` = résumé texte figé à la fin de la séance (voir « Partage »). `run?` = numéro si plusieurs séances du même programme le même jour (absent = 1). `deleted?` = pierre tombale (exercices vidés).
- `Profile` : `userName`, `coachName` (peut être vide), `updatedAt`.
- `AppState` : `exercises` (catalogue complet, modifiable, copié depuis `DEFAULT_EXERCISES` au premier lancement), `customPrograms`, `assignments` (7 jours, lundi → dimanche) + `assignmentsUpdatedAt`, `profile`, `sessions`.
- Les programmes d'Olivier restent dans `lib/data.ts` (non modifiables directement ; modifiables par duplication, supprimables via une pierre tombale dans `customPrograms`, voir « Programmes »). Les exercices, eux, vivent dans l'état : ils sont éditables et synchronisés.
- **Catalogue :** `getExercise(id)` (lib/data.ts) lit un registre mis à jour par `setCatalog(state.exercises)` à chaque rendu de `AppShell`. La logique pure (volume, résumé, historique) l'utilise sans recevoir le catalogue en paramètre.

## 👤 Profil (prénom, coach)
- `AppState.profile` : `userName`, `coachName` (peut être vide), `updatedAt`. Lu partout via `useProfile()` (hooks/use-profile.tsx), **jamais** via `USER_NAME` / `COACH_NAME` de `lib/config.ts` (réservés à la migration).
- **Valeurs par défaut :** nouvel utilisateur = `NEW_USER_NAME` (« Champion ») + coach vide, `updatedAt: 0`. Ancienne sauvegarde sans profil = `USER_NAME` + `COACH_NAME` (Akli / Olivier), `updatedAt: 1` (constant : gagne face à un profil par défaut sans créer de bruit de synchro).
- **Coach vide :** topbar = slogan (`APP_TAGLINE`), résumé « Voici ma séance », étiquette « Conseil du coach » (`coachLabel()` dans lib/format.ts gère « d' » / « de »), partage « à ton coach ».
- `buildSummary(session, program, coachName)` reçoit le coach en paramètre (logique pure).
- Modification : `saveProfile` dans AppShell met `updatedAt = Date.now()` ; fusion par `newest` dans `mergeStates`. Édition via `ProfilePanel` (Progression → Profil).

## 🧩 Programmes (création, modification, ordre)
- **Programmes d'Olivier** (`lib/data.ts`) : lecture seule. Le bouton « Dupliquer pour modifier » en crée une copie (`custom-…`, nom « … (copie) ») qui s'ouvre directement en édition.
- **Supprimer un programme d'Olivier :** bouton « Supprimer » (confirmation). `deleteProgram` (AppShell) ajoute dans `customPrograms` une **pierre tombale portant le même id** que le programme par défaut (`deleted: true`, `updatedAt`), et le `useMemo` `programs` (AppShell) retire les programmes par défaut qui ont une pierre tombale. La fusion par id (`mergeById`) gère déjà la synchro. Pas de bouton de restauration (le programme se recrée à la main avec +).
- **Programmes personnalisés** (id commençant par `custom-`, voir `isCustomProgram`) : modifiables et supprimables via `ProgramForm`. `AppShell` expose `createProgram`, `updateProgram` (met `updatedAt`) et `deleteProgram` (pierre tombale).
- **`ProgramForm`** sert à créer **et** à modifier. Pour chaque exercice : séries et reps (durée en minutes pour le cardio). Les champs sont gardés en texte pendant la saisie puis bornés à l'enregistrement (séries 1–10, reps 1–100, cardio 1–180 min). Les `startWeight` et `restSeconds` existants sont conservés ; un exercice ajouté prend 3 × 10, repos 60 s (cardio : 1 série, repos 0).
- **Changer l'ordre :** poignée ⠿ (`.drag-handle`) avec *pointer events* (aucune dépendance), donc au doigt et à la souris. Au clavier : flèches haut/bas sur la poignée. La poignée doit garder `touch-action: none`, sinon la page défile au lieu de glisser.
- **Séance du jour déjà commencée :** si on ajoute des exercices au programme, `withNewExercises` (lib/workout.ts) les ajoute à la séance enregistrée. Les modifications de séries/reps ne s'appliquent qu'aux séances suivantes (les séances passées ne changent jamais).
- **Pré-remplissage d'une nouvelle séance :** `buildDraftSession` (lib/workout.ts) reprend **série par série** le poids **et** les reps de la dernière séance du même programme : la série n° i reprend la série n° i si elle était validée, sinon la dernière série validée (`doneAt`) de l'exercice. Sans historique : `startWeight` et reps cibles du programme (`item.target`). Demandé par l'utilisateur pour voir d'un coup d'œil ce qui a été fait. Conséquence : modifier les reps d'un programme n'est visible que sur un exercice sans historique ; le changement du **nombre de séries** est, lui, toujours pris en compte.

## 🔄 Règles de synchronisation (à respecter à chaque nouvelle fonctionnalité)
- **Toute modification d'un exercice, programme, séance ou du profil doit mettre à jour `updatedAt`** (`Date.now()`), y compris le planning (`assignmentsUpdatedAt`). C'est ce qui décide quelle version gagne à la fusion.
- **Ne jamais retirer un élément d'un tableau pour le supprimer** : on le marque `deleted: true` + `updatedAt` (« pierre tombale »). Sinon l'autre appareil le ressuscite. Les listes affichées filtrent `!deleted` ; l'historique des séances garde l'accès aux exercices supprimés via `getExercise`. Un programme d'Olivier supprimé = pierre tombale de même id dans `customPrograms` (jamais un simple filtrage local).
- **Supprimer une séance** (`deleteSession` dans AppShell) = pierre tombale aussi : `deleted: true`, `exercises: {}`, `summary` retiré, `updatedAt`. Ne jamais supprimer la clé de `sessions`. `hasProgress()` renvoie false pour une séance supprimée, ce qui la masque partout.
- Fusion par élément : le plus récent gagne, à égalité choix déterministe. `mergeStates` doit rester commutatif et idempotent (testé).
- L'état entier est stocké en un seul JSON dans la table `app_state` (une ligne par utilisateur, numéro de version pour détecter les écritures simultanées). Si les données grossissent trop, passer à une table par type d'élément.
- Déclencheurs : 2 s après une modification (`DEBOUNCE_MS`), retour sur l'app, retour du réseau, et vérification périodique **toutes les 24 h** (`POLL_MS = 86_400_000` dans `hooks/use-sync.ts`, valeur choisie volontairement). La synchro est facultative : sans configuration l'app reste 100 % locale.

## 👥 Amis et comptes Supabase
- **L'app n'a pas de formulaire d'inscription** : seulement « Se connecter » (`sync-panel.tsx`). Les inscriptions Supabase sont **fermées** (README, étape 4).
- **Créer un compte pour un ami :** Supabase → Authentication → Users → Add user → Create new user (e-mail + mot de passe, **Auto Confirm User** coché). Communiquer ensuite l'e-mail et le mot de passe à l'ami.
- Chaque ami a sa propre ligne dans `app_state` (RLS : `auth.uid() = user_id`) : données isolées, mais visibles par l'admin du projet (Akli).
- Tous partagent la même URL de l'app et le même projet Supabase (clés publiques déjà dans `lib/supabase-config.ts`). Aucun changement de code nécessaire pour ajouter un ami.
- Pas de changement de mot de passe dans l'app (à faire depuis le tableau de bord Supabase si besoin).
- Les amis qui ne veulent pas de synchro n'ont rien à faire : tout reste dans leur localStorage.

## 🗓️ Plusieurs séances le même jour + suppression
- **Clé de séance :** `sessionKey(date, programId, run = 1)` (lib/workout.ts). Run 1 = `AAAA-MM-JJ__idProgramme` (compatible avec les anciennes sauvegardes) ; run n ≥ 2 = `…__n`, avec `SessionLog.run = n`.
- **Onglet Séance :** `WorkoutView` garde le run affiché (`runPick`, par jour + programme). Par défaut = dernier run ayant de la progression (`listRuns`). Le bouton « Ajouter une autre séance ce jour » n'apparaît qu'une fois la séance affichée terminée (« Terminer & partager », `finishedAt` renseigné) ; les pastilles « Séance 1 / 2… » apparaissent à partir de 2 séances. Usage prévu : faire une démo à des amis, puis supprimer les séances de l'historique.
- **Libellé :** `sessionLabel()` ajoute « (n°2) » au nom du programme dans l'historique et la liste des dernières séances.
- **Suppression :** Progression → Historique des séances → « Supprimer cette séance » (confirmation). Pierre tombale (voir « Règles de synchronisation »). Une séance supprimée peut être recréée : la nouvelle remplace la pierre tombale (`useWorkout` ignore une séance `deleted`).
- L'historique liste toutes les séances avec progression (même sans « Terminer ») ; sans résumé, un message l'indique et le bouton Copier est masqué.

## 💾 Sauvegarde : rappel d'export et stockage persistant
- **Stockage persistant :** `requestPersistentStorage()` (lib/storage.ts), appelé au montage dans `use-app-state.ts`. Demande au navigateur de ne pas effacer les données ; il peut refuser, l'export reste la vraie protection.
- **Rappel d'export :** `ExportReminder` (components/export-reminder.tsx), affiché sous la topbar. Visible si : au moins une séance avec progression, pas connecté à la synchro (ni en cours de chargement), dernière sauvegarde > `EXPORT_REMINDER_DAYS` (30 j ; sans date d'export, depuis la plus ancienne séance) et pas reporté. « Plus tard » masque le bandeau `EXPORT_SNOOZE_DAYS` (7 j). Réévalué à chaque changement d'onglet.
- **Dates par appareil :** `fittracker:last-export` et `fittracker:export-snooze` (localStorage, via lib/storage.ts), **non synchronisées** et hors `AppState`.
- **Export :** `downloadBackup()` (lib/backup.ts) télécharge le JSON et marque la date ; utilisé par le bandeau et par Progression → Sauvegarde. La restauration ne marque pas d'export.

## 📲 PWA (installation écran d'accueil + hors ligne)
- **Manifest :** `public/manifest.webmanifest`, chemins **relatifs** (`start_url: "./"`, `scope: "./"`, icônes `icons/…`) : obligatoire pour le sous-dossier GitHub Pages. Lié dans `app/layout.tsx` avec `NEXT_PUBLIC_BASE_PATH` (défini dans `next.config.mjs` à partir de `BASE_PATH`).
- **Service worker :** `public/sw.js`, enregistré par `components/pwa-register.tsx` avec `${BASE_PATH}/sw.js` et le scope `${BASE_PATH}/`. **Production uniquement** (pas en `pnpm dev`).
- **Stratégie :** `/_next/static/` = cache d'abord (fichiers hachés) ; tout le reste = réseau d'abord (timeout 4 s) puis cache ; les requêtes cross-origin (Supabase) ne sont jamais interceptées. Au premier chargement, la page envoie ses fichiers au SW (message `CACHE_URLS`) pour que l'ouverture à froid hors ligne marche dès la 1re visite.
- **Mises à jour :** `sw.js` contient `__BUILD_ID__`, remplacé par `GITHUB_SHA` dans `deploy.yml` (étape « Versionner le service worker »). Chaque déploiement change donc `sw.js` : le navigateur le met à jour, `skipWaiting` + `clients.claim` l'activent, `activate` supprime les anciens caches. **Ne pas retirer ce `sed`**, sinon les anciennes versions restent en cache.
- **iOS :** `appleWebApp` (plein écran, barre d'état `black`), `apple-touch-icon` 180 px plein cadre. L'app installée a un **stockage séparé de Safari** : exporter/restaurer ou synchroniser avant d'installer (texte dans `install-panel.tsx`). Une app installée échappe à l'effacement après ~7 jours.
- **Icônes :** générées depuis `app/icon.svg` (192/512 arrondies, maskable avec marge de sécurité 78 %, apple plein cadre). À régénérer si `icon.svg` change.
- **Aide dans l'app :** `InstallPanel` (Progression, après la synchro) : étapes iPhone/Android ; affiche « App installée » en mode `standalone`.
- **Ne touche pas** aux données ni à la synchro.

## ⚙️ Comportements clés (à ne pas casser)
- **Bande des jours (onglet Séance) :** `DayStrip` n'affiche **que les jours ayant un programme assigné** (les jours de repos sont masqués). La sélection par défaut (`AppShell`) est aujourd'hui s'il est programmé, sinon le prochain jour programmé de la semaine, sinon le dernier. Si le jour choisi à la main n'est plus programmé (planning modifié), on retombe sur la sélection par défaut. Sans aucun jour programmé : bande vide + état « Journée de repos » avec le bouton « Choisir une séance ». La bande est en flex (cartes `flex: 1 1 0`, largeur max 96 px) pour rester lisible avec peu de jours.
- **Validation rapide :** bouton ✓ de 44 px. Valider une série lance le chrono avec le repos de l'exercice (préréglages 1:00 / 1:30 / 2:00, `REST_PRESETS` dans `lib/config.ts` ; le 0:30 a été retiré), **sauf** pour le cardio (repos = 0) et pour la **toute dernière série** de la séance.
- **Saisie des reps :** chaque série a un champ texte (clavier numérique) **entouré de deux boutons** : **−** à gauche, **+** à droite (`.stepper` dans `set-row.tsx`, ordre : −, champ, +). Les boutons partent de la valeur saisie (vide = 0), ne descendent jamais sous 0 et passent par `onChange('reps', …)`, donc par `setField` qui filtre déjà les caractères. Même fonctionnement pour la durée du cardio. Le champ prend la place restante (`flex: 1 1 0`). La colonne des reps est plus large que celle du poids (`1.7fr`) pour loger les boutons.
- **Note de ressenti :** `<textarea>` (2 lignes minimum, redimensionnable) : Entrée = retour à la ligne. Les retours à la ligne sont conservés dans le résumé envoyé au coach.
- **Enchaînement :** quand un exercice est terminé, le suivant s'ouvre automatiquement.
- **Chrono :** basé sur l'heure de fin (`endsAt`), pas sur un compteur : reste juste si l'écran se verrouille. Boutons −15 s / +15 s / Passer. Fin = vibration + 3 bips.
- **Historique :** « Dernière séance » = meilleure série validée de la séance précédente **du même programme**. Le **poids et les reps** de chaque série sont pré-remplis avec ceux de la série correspondante de cette séance (voir « Pré-remplissage d'une nouvelle séance »).
- **Brouillon :** une séance n'est enregistrée (et ne compte dans la progression) qu'à partir de la première modification.
- **Durée de séance :** `sessionDurationMinutes()` (lib/workout.ts) = temps entre la validation de la première et de la dernière série (`doneAt`) **+ 1 minute**. Pas de durée si aucune série validée n'a d'horodatage.
- **Partage :** `buildSummary()` produit le texte ; partage natif et copie. Le bouton WhatsApp (`wa.me`) est **désactivé** (`WHATSAPP_ENABLED = false` dans `share-modal.tsx`) : le code est conservé, remettre `true` pour le réactiver.
- **Historique des séances :** « Terminer & partager » fige le texte dans `session.summary` (via `finish` dans `use-workout.ts`). L'onglet Progression → *Historique des séances* (`session-history.tsx`) liste les séances ayant un `summary` (plus récentes d'abord) dans une liste déroulante et affiche le résumé dans un encadré, avec un bouton Copier. Rappuyer sur « Terminer, sauvegarder & partager » régénère le résumé.
- **Écran toujours allumé :** `useWakeLock()` (hooks/use-wake-lock.ts), appelé dans `AppShell`, demande un verrou d'écran tant que l'app est visible et le redemande au retour sur l'app (le navigateur le libère quand l'onglet passe en arrière-plan). Si l'API n'existe pas, rien ne se passe (pas d'erreur).
- **Records par exercice :** Progression → *Records par exercice* (`exercise-records.tsx`, calcul dans `lib/records.ts`). Liste déroulante des exercices de **musculation** ayant au moins une série validée avec poids > 0 et reps > 0. Affiche : **record = meilleure série en charge × reps** (volume de la série ; à égalité la plus lourde, puis la première date), **1RM estimé** (formule d'Epley : poids × (1 + reps/30), reps = 1 → poids), tableau **rep max** (meilleur poids pour chaque nombre de reps exact) et **courbe d'évolution** (`exercise-chart.tsx`, SVG maison sans bibliothèque) : pastilles **Charge** (poids max de la séance) / **Volume** (charge × reps de la meilleure série, vue par défaut) / **1RM**, périodes 8 séances / 3 mois (90 jours) / tout, 3 séances minimum. Un **trophée** marque les séances qui battent le meilleur des séances précédentes **sur le critère de la pastille affichée** (charge max, volume ou 1RM estimé, strictement supérieur ; `SessionPoint.records` dans lib/records.ts ; calculé sur tout l'historique même si la période est réduite ; la 1re séance n'en a pas). Toucher ou glisser sur la courbe affiche la valeur du point (flèches ← → au clavier). Tout est recalculé depuis `state.sessions` : rien n'est stocké ni synchronisé en plus. Styles : classes `.line-*` dans `globals.css` (les classes `.chart` / `.bars` / `.bar` servent encore au volume des séances).
- **Badge record (séance) :** `findSessionRecord()` (lib/records.ts) renvoie `{ index, weight, volume }` pour la série qui bat les séances **antérieures** du même exercice en **charge max** ou en **charge × reps** (strictement supérieur), sinon `null`. **Le 1RM ne déclenche rien en séance** (courbe de progression uniquement). Une seule série par exercice (la meilleure en charge × reps parmi les records) ; aucun badge sans historique. Affichage : trophée ambre à la place du numéro (`set-row.tsx`) + bandeau « Nouveau record » avec un badge par critère (`exercise-card.tsx`) : `BicepsFlexed` « Charge max », `Layers` « Volume ». Calculé à la volée : rien n'est stocké ni synchronisé.

## 📏 Conventions
- Interface et textes **en français**. Sentence case.
- **Données :** ne jamais appeler `localStorage` en dehors de `lib/storage.ts`, ni Supabase en dehors de `lib/supabase-client.ts`. Tout nouveau champ de l'état doit être géré dans `normalizeState` (valeur par défaut pour les anciennes sauvegardes) et dans `mergeStates`.
- **Noms affichés :** toujours via `useProfile()` ; ne jamais coder un prénom ou un coach en dur dans un composant.
- **Textes de marque :** nom et slogan dans `lib/config.ts` (`APP_NAME`, `APP_TAGLINE`) : un seul endroit à modifier (titre de l'onglet + sous-titre de la topbar sans coach).
- **React :** les fonctions passées à `setState(fn)` doivent rester pures (pas d'appel à un autre `setState` ni à un callback parent dedans).
- **Hydratation :** l'état local n'est lu qu'après montage (`ready` dans `use-app-state`). Ne pas afficher de dates ou de données locales avant.
- **Mobile à la salle :** cibles tactiles ≥ 44 px de haut (les boutons −/+ font 32 px de large pour 44 px de haut, faute de place) ; champs de saisie à **16 px minimum** (sinon iOS zoome) ; `inputMode="decimal"` / `"numeric"`.
- **Styles :** ajouter des classes dans `globals.css` en réutilisant les variables (`--primary`, `--amber`…). Pas de nouvelles dépendances sans en discuter (le glisser-déposer des programmes est fait à la main, sans bibliothèque).
- **Site statique obligatoire :** pas d'API routes, de Server Actions, de middleware ni de rendu dynamique côté serveur (ils casseraient l'export GitHub Pages et le futur Capacitor). Le workflow définit `BASE_PATH=/nom-du-depot` ; en local il est vide. Pour les liens et images, rester sur les composants/chemins Next (le `basePath` est géré automatiquement). **Exception :** les fichiers de `public/` référencés à la main (manifest, `sw.js`, icônes) doivent utiliser `NEXT_PUBLIC_BASE_PATH` ou des chemins relatifs.
- **Avant de livrer :** `pnpm typecheck` et `pnpm build` doivent passer. `ignoreBuildErrors` a été retiré volontairement.
- **Livraison du code (Akli commite fichier par fichier sur GitHub, chaque commit lance un build + déploiement) :** toujours donner les fichiers **dans l'ordre de dépendance**, numérotés : types et logique (`lib/`) → composants enfants → composants parents → CSS → fichier qui branche le tout en dernier. Signaler le commit qui déclenche le déploiement. Quand un état intermédiaire casse forcément le build (type modifié, prop ajoutée), indiquer d'ajouter `[skip ci]` dans le message de tous les commits **sauf le dernier**. Un build en échec ne déploie rien : l'ancienne version reste en ligne.

## 🎨 Directives de style & UI/UX
- **Thème :** dark par défaut (fond `#101211`).
- **Accents :** vert électrique `#c4f34a` pour validation/succès ; ambre `#e3ad54` pour les conseils du coach. Bleu et violet pour distinguer les programmes.
- **UX :** mobile-first, boutons larges utilisables d'une seule main.

## 🔑 Fichiers personnels de l'utilisateur
- `lib/supabase-config.ts` contient l'URL et la clé publique Supabase de l'utilisateur, saisies par lui sur GitHub. **Ne pas le remplacer ni l'inclure dans une mise à jour** (sauf demande explicite) : cela couperait la synchronisation.
- `lib/config.ts` : `USER_NAME = 'Akli'` (valeur confirmée par l'utilisateur) et `COACH_NAME = 'Olivier'` ne servent plus qu'à **migrer les anciennes sauvegardes** : ne pas les supprimer ni les écraser. `NEW_USER_NAME` (« Champion ») est le prénom des nouveaux utilisateurs.
- `lib/config.ts` : `APP_TAGLINE` (slogan), `EXPORT_REMINDER_DAYS` (30) et `EXPORT_SNOOZE_DAYS` (7) sont modifiables librement.
- `hooks/use-sync.ts` : **`POLL_MS = 86_400_000`** (24 h) est une valeur voulue par l'utilisateur. La conserver lors de toute modification de ce fichier. Le commentaire du fichier et le README indiquent bien « toutes les 24 heures ».

## ✍️ Contenus à remplacer par Olivier
Dans `lib/data.ts` : les **réglages machines**, les **conseils** (`coachTip`) des exercices hors jambes, les **charges de départ** (`startWeight`) et la composition des programmes Push/Pull sont des exemples. À faire valider par Olivier. Le nom du coach par défaut est dans `lib/config.ts`.

## 🗺️ Feuille de route
- [ ] Tester à la salle et corriger l'ergonomie (notamment la largeur des boutons −/+ sur petit écran).
- [x] Éditer un programme existant (séries, reps, ordre) : fait via `ProgramForm` ; les programmes d'Olivier se dupliquent pour être modifiés.
- [x] Boutons +/− sur les reps (et la durée du cardio), saisie au clavier conservée.
- [x] Note de ressenti sur plusieurs lignes.
- [x] Historique des séances dans Progression (liste déroulante + résumé copiable).
- [x] Durée de séance calculée de la première à la dernière série validée + 1 min.
- [x] Boutons −/+ de part et d'autre du champ des reps ; pré-remplissage poids + reps depuis la dernière séance, série par série.
- [x] Onglet Séance : la bande des jours n'affiche que les jours programmés (jours de repos masqués).
- [x] Profil personnalisable (prénom, coach facultatif) pour que des amis utilisent l'app.
- [x] Rappel d'export (bandeau après 30 jours), stockage persistant demandé au navigateur.
- [x] Plusieurs séances le même jour (démo) + suppression d'une séance depuis l'historique.
- [ ] Amis : partager l'URL, rappeler l'export JSON et l'ajout à l'écran d'accueil (iPhone) ; créer un compte Supabase à la demande (inscriptions fermées).
- [ ] Programmes/glossaire d'Olivier : décider s'il faut des programmes neutres pour les amis.
- [x] Titre de l'onglet neutre + slogan modifiable (`lib/config.ts`).
- [ ] Réactiver le bouton WhatsApp si besoin (`WHATSAPP_ENABLED` dans `share-modal.tsx`).
- [ ] Modifier la charge de départ et le temps de repos de chaque exercice depuis le formulaire de programme.
- [x] Courbe de progression par exercice (meilleure charge par séance) + records : charge max, 1RM estimé, rep max.
- [x] Badge « record » en séance : trophée sur la série + badges « Charge max » et « Volume » (1RM réservé à la courbe).
- [x] Empêcher la mise en veille de l'écran pendant l'utilisation (Wake Lock API).
- [x] PWA : manifest + icônes PNG + service worker versionné + aide d'installation dans Progression.
- [x] Tester la PWA sur iPhone : installation, ouverture en mode avion, mise à jour après un nouveau déploiement.
- [x] Programmes d'Olivier supprimables (pierre tombale de même id dans `customPrograms`).
- [x] Préréglage de repos 30 s retiré (reste 1:00 / 1:30 / 2:00).
- [x] Record d'un exercice = charge × reps (et non plus le poids seul).
- [x] Courbe d'évolution par exercice (Charge / Volume / 1RM, périodes, trophées par critère).
- [x] Trophées par critère (charge max, volume, 1RM estimé) ; pastille « Record » renommée « Volume ».
- [ ] Ajouter des tests automatisés (Vitest + Testing Library) ; le flux validation → chrono → sauvegarde → résumé a été vérifié ainsi en local mais les tests ne sont pas dans le dépôt.
- [ ] **Application mobile (suite) :** *Capacitor* (si besoin du store ou de notifications) : garder l'app **exportable en statique** (`output: 'export'`), donc pas d'API routes ni de Server Actions côté Next ; notifications locales pour le chrono quand l'app est en arrière-plan (limite actuelle : écran verrouillé = pas de bip).

## ⚠️ Limites connues
- Sans synchronisation, les données restent sur l'appareil : effacer les données du navigateur les supprime. Avec la synchronisation, le cloud sert de copie. L'onglet **Progression** permet aussi d'exporter/restaurer un fichier JSON.
- Safari iOS peut effacer les données d'un site non ouvert depuis environ 7 jours : conseiller aux amis d'installer l'app sur l'écran d'accueil (PWA) et d'exporter régulièrement.
- Stockage persistant : `navigator.storage.persist()` est une demande, le navigateur peut refuser (Firefox demande à l'utilisateur ; Safari iOS l'accorde surtout aux apps ajoutées à l'écran d'accueil). L'export reste la vraie protection.
- PWA : sur iPhone, l'app installée et Safari ont des stockages séparés (exporter/restaurer ou synchroniser avant d'installer). Le chrono en arrière-plan (écran verrouillé) reste sans bip : il faudrait des notifications push (serveur). Après un déploiement, la nouvelle version s'affiche à la 1re ouverture en ligne (réseau d'abord). Pas de service worker en `pnpm dev`.
- Synchronisation : pas de temps réel (vérification 2 s après une modification, au retour sur l'app / du réseau, et toutes les 24 h). Supprimer un exercice utilisé dans un programme le fait disparaître de ce programme (les séances passées le gardent). Les projets Supabase gratuits peuvent être mis en pause après une période d'inactivité (pour tout le monde).
- Modifier un programme ne change pas les séances déjà enregistrées : seuls les exercices ajoutés apparaissent dans une séance du jour déjà commencée (les exercices retirés ou les séries/reps modifiées y restent tels quels). Les reps cibles modifiées ne se voient que sur un exercice sans historique, car le pré-remplissage reprend la dernière séance.
- Historique des séances : seules les séances terminées après l'ajout de `summary` y apparaissent (les anciennes n'ont pas de résumé). Le résumé est figé : si tu modifies une série après avoir terminé, rappuie sur « Terminer, sauvegarder & partager » pour le mettre à jour.
- Le son et la vibration du chrono ne fonctionnent que si l'app est au premier plan (la vibration n'existe pas sur iOS Safari).
- Écran allumé : nécessite iOS 16.4+ dans Safari ; pour une app ajoutée à l'écran d'accueil, iOS 18.4+. Mode économie d'énergie = verrou refusé par iOS. Sinon, régler Réglages → Affichage et luminosité → Verrouillage auto sur « Jamais ».
- Records : seules les séries validées avec un poids sont prises en compte (ni cardio, ni poids du corps sans charge). Le 1RM est une estimation, peu fiable au-delà de ~12 reps. Le record d'un exercice = charge × reps de la meilleure série : une série légère à beaucoup de reps peut battre une série lourde à peu de reps. Les trophées de la courbe suivent trois critères (charge, volume, 1RM), ceux de la séance deux (charge, volume). En séance, si deux séries différentes battent chacune un critère, seule la meilleure en charge × reps est mise en avant.
- Courbe d'évolution : 3 séances minimum (sinon message). La courbe 1RM hérite de la fiabilité de l'estimation (peu fiable au-delà de ~12 reps). Avec beaucoup de séances (période « Tout »), les trophées peuvent se chevaucher.
- La semaine affichée est calculée au chargement ; si l'app reste ouverte après minuit, recharger la page.
