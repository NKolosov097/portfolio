'use client'

import styles from './Contact.module.css'

import { useContext, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Form } from '@/home-sections/Contact/components/Form/Form'
import { WinterSnowman } from '@/home-sections/Contact/components/WinterSnowman/WinterSnowman'
import { Tag } from '@/components/Tag/Tag'

import { ETabID } from '@/constants/header.constants'
import { EAppearance } from '@/constants/theme.constants'
import { AppearanceContext } from '@/contexts/appearance'
import { scrollToLocationHash } from '@/helpers/scrollTo'

/** Keeps the winter decoration below every form state without changing the form itself. */
export const Contact = () => {
  const { t } = useTranslation()
  const { appearance } = useContext(AppearanceContext)

  useEffect(() => {
    scrollToLocationHash(ETabID.contact)
  }, [])

  return (
    <section id={ETabID.contact} className={styles.section}>
      <Tag title={t('headerTabs.contact')} />

      <h2 className="section-header">{t('contact.header')}</h2>

      <Form />

      {appearance === EAppearance.winter && (
        <div className={styles.snowman}>
          <WinterSnowman />
        </div>
      )}
    </section>
  )
}

export default Contact
