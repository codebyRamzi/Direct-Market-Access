import { useState } from 'react'
import { motion } from 'framer-motion'
import { Globe, Check } from 'lucide-react'
import { useLanguageStore } from '../store/languageStore'
import toast from 'react-hot-toast'

export default function LanguageSelector() {
  const { currentLanguage: selectedLang, setLanguage, t } = useLanguageStore()
  const [isOpen, setIsOpen] = useState(false)

  const languages = [
    { code: 'english', name: 'English', native: 'English' },
    { code: 'hindi', name: 'Hindi', native: 'हिंदी' },
    { code: 'kannada', name: 'Kannada', native: 'ಕನ್ನಡ' },
    { code: 'telugu', name: 'Telugu', native: 'తెలుగు' }
  ]

  const currentLanguage = languages.find(lang => lang.code === selectedLang)

  const updateLanguage = async (languageCode) => {
    if (!user) return

    setUpdating(true)
    try {
      // First check if profile exists
      const { data: existingProfile } = await supabase
        .from('profiles')
        .select('id')
        .eq('id', user.id)
        .single()

      if (!existingProfile) {
        // Create profile if it doesn't exist
        await supabase
          .from('profiles')
          .insert([{
            id: user.id,
            full_name: user.email?.split('@')[0] || 'User',
            role: 'buyer',
            phone: '0000000000',
            location: 'Not specified',
            language_preference: languageCode,
            verified: false
          }])
      } else {
        // Update existing profile
        const { error } = await supabase
          .from('profiles')
          .update({ language_preference: languageCode })
          .eq('id', user.id)

        if (error) throw error
      }

      toast.success('Language updated successfully!')
      setIsOpen(false)
    } catch (error) {
      console.error('Language update error:', error)
      toast.error('Failed to update language')
    } finally {
      setUpdating(false)
    }
  }

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center space-x-2 px-3 py-2 text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
      >
        <Globe className="h-4 w-4" />
        <span>{currentLanguage?.native}</span>
      </button>

      {isOpen && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border z-50"
        >
          <div className="py-2">
            {languages.map((language) => (
              <button
                key={language.code}
                onClick={() => {
                  setLanguage(language.code)
                  setIsOpen(false)
                  toast.success(`${t('languageSetTo')} ${language.name}`)
                }}
                className="w-full flex items-center justify-between px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
              >
                <div>
                  <div className="font-medium">{language.native}</div>
                  <div className="text-xs text-gray-500">{language.name}</div>
                </div>
                {selectedLang === language.code && (
                  <Check className="h-4 w-4 text-primary-600" />
                )}
              </button>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  )
}