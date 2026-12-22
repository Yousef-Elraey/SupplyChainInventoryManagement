import { Languages } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { LANGUAGES, setLanguage } from '../i18n/index.js'

/** English | العربية. Switches at once (no reload) and the choice is remembered in localStorage. */
export default function LanguageSwitcher() {
  const { t, i18n } = useTranslation()
  const active = i18n.language
  return (
    <div className="lang-switch" role="group" aria-label={t('language.label')}>
      <Languages size={16} aria-hidden="true" className="lang-icon" />
      {Object.keys(LANGUAGES).map((code) => (
        <button
          key={code}
          type="button"
          lang={code}
          className={code === active ? 'on' : ''}
          aria-pressed={code === active}
          onClick={() => setLanguage(code)}
        >
          {t(`language.${code}`)}
        </button>
      ))}
    </div>
  )
}
