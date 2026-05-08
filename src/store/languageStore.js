import { create } from 'zustand'
import { translations } from '../utils/translations'

export const useLanguageStore = create((set, get) => ({
  currentLanguage: 'english',
  
  setLanguage: (language) => {
    set({ currentLanguage: language })
    localStorage.setItem('selectedLanguage', language)
  },
  
  t: (key) => {
    const { currentLanguage } = get()
    return translations[currentLanguage]?.[key] || translations.english[key] || key
  },
  
  initialize: () => {
    const savedLanguage = localStorage.getItem('selectedLanguage')
    if (savedLanguage && translations[savedLanguage]) {
      set({ currentLanguage: savedLanguage })
    }
  }
}))