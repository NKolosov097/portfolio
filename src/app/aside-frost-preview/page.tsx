'use client'

import { useContext, useEffect, useState } from 'react'
import Link from 'next/link'
import { Button } from '@gravity-ui/uikit'

import { AppearanceContext } from '@/contexts/appearance'
import { EAppearance } from '@/constants/theme.constants'
import styles from './preview.module.css'

type FrostMode = 'inward' | 'off'

/** Compares decoration on the existing root aside without changing its content or behavior. */
export default function AsideFrostPreview() {
  const [mode, setMode] = useState<FrostMode>('inward')
  const { appearance, isWinterSeason } = useContext(AppearanceContext)

  // Remove the preview override on unmount so normal winter decoration resumes.
  useEffect(() => {
    document.documentElement.dataset.asideFrost = mode
    return () => {
      delete document.documentElement.dataset.asideFrost
    }
  }, [mode])

  return (
    <section className={styles.preview} aria-labelledby="frost-title">
      <p className={styles.eyebrow}>Winter studies</p>
      <h1 id="frost-title">Crystals on the aside</h1>
      <p>
        Winter includes delicate feather-shaped frost growing inward from the edges of the actual
        portfolio panel. Off temporarily hides the frost while the winter border stays hidden and
        the soft glow remains.
      </p>
      <div className={styles.controls} role="group" aria-label="Aside frost direction">
        <Button
          view={mode === 'inward' ? 'action' : 'outlined'}
          selected={mode === 'inward'}
          data-testid="aside-frost-mode-inward"
          onClick={() => setMode('inward')}
        >
          Crystals
        </Button>
        <Button
          view={mode === 'off' ? 'action' : 'outlined'}
          selected={mode === 'off'}
          data-testid="aside-frost-mode-off"
          onClick={() => setMode('off')}
        >
          Off
        </Button>
      </div>
      <p className={styles.note}>
        Shallow branching feathers gather around the rounded edges, leaving the center clear.
      </p>
      <p className={styles.note}>
        Original SVG study inspired by{' '}
        <a className={styles.back} href="https://www.shadcn.io/background/solid/crystals">
          Crystals
        </a>
        .
      </p>
      {appearance !== EAppearance.winter && (
        <p role="status">
          {isWinterSeason
            ? 'Enable winter with the existing header appearance toggle to see the frost.'
            : 'Frost is available during winter, from December through February.'}
        </p>
      )}
      <p className={styles.desktopNote}>
        At widths up to 1024px, open the profile drawer to compare the frost on the existing panel.
      </p>
      <section className={styles.suggestions} aria-labelledby="placement-title">
        <h2 id="placement-title">Where else icicles could work</h2>
        <ul>
          <li>A few small icicles below the header, clear of navigation.</li>
          <li>Sparse clusters below card corners.</li>
          <li>
            One or two tiny icicles below the primary CTA, away from its label and focus ring.
          </li>
        </ul>
      </section>
      <Link className={styles.back} href="/">
        Back to portfolio
      </Link>
    </section>
  )
}
