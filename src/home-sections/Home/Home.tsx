'use client'

import styles from './Home.module.css'

import { useContext, useEffect, useState } from 'react'
import dynamic from 'next/dynamic'
import { useTranslation } from 'react-i18next'

import { ETabID } from '@/constants/header.constants'
import { EAppearance } from '@/constants/theme.constants'
import { AppearanceContext } from '@/contexts/appearance'
import { Tag } from '@/components/Tag/Tag'
// Halloween is archived; the scene stays in the tree for the next season.
// import { HalloweenArt } from '@/home-sections/Home/components/HalloweenArt/HalloweenArt'
import { Sparkle } from '@/home-sections/Home/components/Sparkle/Sparkle'
import { SnowText } from '@/home-sections/Home/components/SnowText/SnowText'
import { SantaFlight } from '@/home-sections/Home/components/SantaFlight/SantaFlight'
import { WinterTree } from '@/home-sections/Home/components/WinterTree/WinterTree'
import { cancelIdle, requestIdle } from '@/helpers/idleCallback'
import { ESparkleFieldPreset } from '@/home-sections/Home/types/home.type'

/**
 * Decorative only, so it is kept out of the server payload and off the hero's
 * LCP path entirely; it is requested once the browser reports itself idle.
 */
const SparkleField = dynamic(
  () =>
    import('@/home-sections/Home/components/SparkleField/SparkleField').then(
      (module) => module.SparkleField,
    ),
  { ssr: false },
)

/** Hero section rendering the intro heading plus the decorative field, as snow or as sparkles. */
export const Home = () => {
  const { t } = useTranslation()
  const { appearance } = useContext(AppearanceContext)

  const [isFieldEnabled, setIsFieldEnabled] = useState(false)

  const isWinter = appearance === EAppearance.winter

  const lastName = t('lastName')
  const lastNameChars = Array.from(lastName)
  const lastGlyph = lastNameChars.at(-1) ?? ''
  const lastNameHead = lastNameChars.slice(0, -1).join('')

  /** Defers mounting the decorative sparkle field until the browser is idle, keeping it off the hero's critical path. */
  useEffect(() => {
    const handle = requestIdle(() => setIsFieldEnabled(true))

    return () => cancelIdle(handle)
  }, [])

  return (
    <section id={ETabID.home} className={styles.section}>
      {isWinter && <SantaFlight />}
      {/* Archived Halloween scene; restore this slot together with the import above.
      <div
        className={
          isHalloween ? styles.halloweenArt : `${styles.halloweenArt} ${styles.artHidden}`
        }
        data-testid={isHalloween ? 'home-halloween-art' : undefined}
      >
        {isHalloween && <HalloweenArt />}
      </div> */}

      {isFieldEnabled && (
        <SparkleField preset={isWinter ? ESparkleFieldPreset.snow : ESparkleFieldPreset.sparkles} />
      )}

      <Tag title={t('headerTabs.home')} />

      <h2
        className={styles.header}
        aria-label={`${t('Im')} ${t('firstName')} ${lastName}`}
        data-testid="home-heading"
      >
        <SnowText text={t('Im')} part="intro" isWinter={isWinter} />{' '}
        <SnowText text={t('firstName')} part="firstName" isWinter={isWinter} />{' '}
        <span className={styles.lastName}>
          <SnowText text={lastNameHead} part="lastName" isWinter={isWinter} />
          {lastGlyph && (
            <span className={styles.lastGlyph}>
              <SnowText text={lastGlyph} part="lastName" isWinter={isWinter} />
              <span className={styles.sparkle}>
                <Sparkle />
              </span>
            </span>
          )}
        </span>
      </h2>

      <h3 className={styles.profession}>Software Engineer</h3>
      {isWinter && (
        <div className={styles.winterTree} aria-hidden="true">
          <WinterTree />
        </div>
      )}
    </section>
  )
}

export default Home
