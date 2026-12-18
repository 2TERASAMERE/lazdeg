import { Zap } from 'lucide-react'
import { useProfile } from '@/hooks/use-profile'
import { APP_TAGLINE } from '@/lib/config'

export function Topbar() {
  const { userName, coachName } = useProfile()
  return (
    <header className="topbar">
      <div className="brand">
        <div className="brand-mark">
          <Zap size={18} fill="currentColor" strokeWidth={2.5} />
        </div>
        <div>
          <strong>
            FIT<span>TRACKER</span>
          </strong>
          <small>{coachName ? `GUIDED BY ${coachName.toUpperCase()}` : APP_TAGLINE.toUpperCase()}</small>
        </div>
      </div>
      <div className="top-actions">
        <span className="avatar" aria-hidden="true">
          {userName.charAt(0).toUpperCase()}
        </span>
      </div>
    </header>
  )
}
