'use client'

import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useRouter } from 'next/navigation'

import { Button } from '@gravity-ui/uikit'

import { APPEARANCE_BOOTSTRAP_SCRIPT, EAppearance } from '@/constants/theme.constants'
import { WinterGarland } from '@/layout/WinterGarland/WinterGarland'
import { ThemeProvider } from '@/providers/Theme.provider'

interface IGlobalError extends Error {
  digest?: string
}

interface IErrorBoundaryProps {
  error: IGlobalError
}

/** Keeps the standalone error document on the same local appearance calendar as the app. */
const ErrorBoundary = ({ error }: IErrorBoundaryProps) => {
  const router = useRouter()
  const { t, i18n } = useTranslation()

  // Preserve diagnostic logging when this fallback replaces the root layout.
  useEffect(() => {
    console.error('Global handling error: \n', error)
  }, [error])

  return (
    <html lang={i18n.language} data-appearance={EAppearance.original} suppressHydrationWarning>
      <head>
        <script
          id="appearance-bootstrap"
          dangerouslySetInnerHTML={{ __html: APPEARANCE_BOOTSTRAP_SCRIPT }}
        />
      </head>
      <body className="error-body">
        <ThemeProvider>
          <WinterGarland />
          <section className="error-section">
            <h2 className="error-header">{t('error.wentWrong')}</h2>

            {typeof error?.message === 'string' && error?.message?.trim()?.length > 0 && (
              <p className="error-description">
                {t('error.description')}: {error?.message}
              </p>
            )}

            <Button size="l" className="error-body-btn" onClick={() => router.refresh()}>
              {t('error.reloadPage')}
            </Button>
          </section>
        </ThemeProvider>
      </body>
    </html>
  )
}

export default ErrorBoundary
