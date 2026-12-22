import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from './locales/en.json'
import ar from './locales/ar.json'

/**
 * The languages of the UI. `dir` goes to <html dir>, `locale` is the BCP 47 tag used by Intl for dates and numbers.
 * ar-EG: Gregorian calendar, Arabic-Indic digits (٠١٢٣). Use 'ar-EG-u-nu-latn' to keep Latin digits (0123) instead.
 * To add a language: add a JSON file in ./locales, import it below, and add an entry here.
 */
export const LANGUAGES = {
  en: { dir: 'ltr', locale: 'en-US' },
  ar: { dir: 'rtl', locale: 'ar-EG' },
}
export const DEFAULT_LANGUAGE = 'en'
const STORAGE_KEY = 'scim.lang'

const isSupported = (lng) => typeof lng === 'string' && Object.prototype.hasOwnProperty.call(LANGUAGES, lng)

function storedLanguage() {
  try {
    const value = localStorage.getItem(STORAGE_KEY)
    return isSupported(value) ? value : null
  } catch {
    return null // storage blocked: the choice then lasts until the page is reloaded
  }
}

/** Keeps <html lang dir> and the page title in step with the active language. */
function applyToDocument(lng) {
  const language = isSupported(lng) ? lng : DEFAULT_LANGUAGE
  const root = document.documentElement
  root.lang = language
  root.dir = LANGUAGES[language].dir
  document.title = i18n.t('app.name')
}

i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, ar: { translation: ar } },
  lng: storedLanguage() || DEFAULT_LANGUAGE, // English unless the user chose Arabic earlier
  fallbackLng: DEFAULT_LANGUAGE,
  supportedLngs: Object.keys(LANGUAGES),
  interpolation: { escapeValue: false }, // React already escapes
  returnNull: false,
  react: { useSuspense: false },
  // The resources are bundled, so start synchronously: the first render is already in the right language
  initImmediate: false, // i18next 23
  initAsync: false, // i18next 24+
})

applyToDocument(i18n.language)
i18n.on('languageChanged', applyToDocument)

/** Switches the language at once (no reload) and remembers the choice. */
export function setLanguage(lng) {
  if (!isSupported(lng)) return
  i18n.changeLanguage(lng)
  try {
    localStorage.setItem(STORAGE_KEY, lng)
  } catch {
    /* ignore */
  }
}

export default i18n
