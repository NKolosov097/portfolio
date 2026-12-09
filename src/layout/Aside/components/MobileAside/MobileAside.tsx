'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import styles from '@/layout/Aside/aside.module.css'

import { Button, Drawer } from '@gravity-ui/uikit'

import { AsideContent } from '@/layout/Aside/components/AsideContent/AsideContent'
import { AsideFrost } from '@/layout/Aside/components/AsideFrost/AsideFrost'

import { AsideLightboxContext } from '@/layout/Aside/context/AsideLightbox.context'
import { IAsideLightboxContext } from '@/layout/Aside/types/aside.type'
import { useSwipeToClose } from '@/layout/Aside/hooks/useSwipeToClose'
import { useAsideStore } from '@/providers/stores/AsideStore.provider'
import { CircleXmark } from '@gravity-ui/icons'
import { prefersReducedMotion } from '@/helpers/prefersReducedMotion'
import { cancelIdle, requestIdle } from '@/helpers/idleCallback'

// Keep drawer controls outside the scrolling profile while preserving their keyboard order.
export const MobileAside = () => {
  const { t } = useTranslation()

  const { isOpenDrawer, setIsOpenDrawer } = useAsideStore((state) => state)

  const [isLightboxOpen, setIsLightboxOpen] = useState(false)
  const [isFrostMounted, setIsFrostMounted] = useState(false)
  const [isPrepared, setIsPrepared] = useState(false)
  const floatingRef = useRef<HTMLDivElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)

  // Share the same dismissal path between the close button, swipe and Drawer controls.
  const handleCloseDrawer = useCallback(() => {
    setIsOpenDrawer(false)
  }, [setIsOpenDrawer])

  // Reset scrolling while visible and retain immediately painted reduced-motion frost through exit.
  const handleTransitionIn = useCallback(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0
    }
    if (prefersReducedMotion()) {
      setIsFrostMounted(true)
    }
  }, [])

  // Gravity's wall-clock callback can precede the native transform under CPU throttling.
  const handleTransitionInComplete = useCallback(() => {
    const panel = floatingRef.current

    if (!panel) {
      return
    }

    // Ignore completion from a removed panel or an entry interrupted by dismissal.
    const revealFrost = () => {
      if (
        panel.isConnected &&
        floatingRef.current === panel &&
        panel.parentElement?.dataset.floatingUiStatus === 'open'
      ) {
        setIsFrostMounted(true)
      }
    }

    // A motion-preference change settles an open panel even when its transition is canceled.
    const handleTransitionCanceled = () => {
      if (prefersReducedMotion()) {
        revealFrost()
      }
    }

    const transition = panel
      .getAnimations()
      .find(
        (animation) =>
          animation instanceof CSSTransition && animation.transitionProperty === 'transform',
      )

    if (transition) {
      void transition.finished.then(revealFrost, handleTransitionCanceled)
    } else {
      revealFrost()
    }
  }, [])

  // Keep painted frost through exit, then prepare a fresh reveal for the next opening.
  const handleTransitionOutComplete = useCallback(() => {
    setIsFrostMounted(false)
  }, [])

  /** Stable identity so the nested avatar does not re-render on every drawer render. */
  const lightboxContextValue = useMemo<IAsideLightboxContext>(
    () => ({ onLightboxOpenChange: setIsLightboxOpen }),
    [],
  )

  const swipeToCloseRef = useSwipeToClose({ onClose: handleCloseDrawer, isEnabled: isOpenDrawer })

  // Prepare the narrow-screen portal away from the first tap and release it on desktop.
  useEffect(() => {
    const viewport = window.matchMedia('(max-width: 1024px)')
    let idleHandle: number | undefined

    // Cancel obsolete idle work before adapting the hidden profile to the viewport.
    const handleViewportChange = () => {
      if (idleHandle !== undefined) {
        cancelIdle(idleHandle)
        idleHandle = undefined
      }

      if (viewport.matches) {
        idleHandle = requestIdle(() => {
          idleHandle = undefined
          setIsPrepared(true)
        })
      } else {
        setIsPrepared(false)
        setIsOpenDrawer(false)
        setIsLightboxOpen(false)
      }
    }

    handleViewportChange()
    viewport.addEventListener('change', handleViewportChange)

    return () => {
      viewport.removeEventListener('change', handleViewportChange)
      if (idleHandle !== undefined) {
        cancelIdle(idleHandle)
      }
    }
  }, [setIsOpenDrawer])

  return (
    <Drawer
      open={isOpenDrawer}
      onOpenChange={(isOpen) => !isOpen && handleCloseDrawer()}
      onTransitionIn={handleTransitionIn}
      onTransitionInComplete={handleTransitionInComplete}
      onTransitionOutComplete={handleTransitionOutComplete}
      floatingRef={floatingRef}
      keepMounted={isPrepared}
      size={400}
      disableBodyScrollLock={!isOpenDrawer}
      className={styles.drawer}
      contentClassName={styles.drawerItem}
      disableEscapeKeyDown={isLightboxOpen}
    >
      <div
        id="aside-card"
        ref={swipeToCloseRef}
        data-testid="aside-drawer"
        className={styles.drawerItemContent}
      >
        <Button
          data-testid="aside-close-profile"
          view="flat"
          pin="circle-circle"
          size="m"
          aria-label={t('aside.closeProfile')}
          className={styles.closeIcon}
          onClick={handleCloseDrawer}
        >
          <CircleXmark />
        </Button>
        <div ref={scrollRef} className={styles.drawerScrollContent} tabIndex={-1}>
          <AsideLightboxContext.Provider value={lightboxContextValue}>
            <AsideContent />
          </AsideLightboxContext.Provider>
        </div>
        {(isFrostMounted || (isOpenDrawer && prefersReducedMotion())) && <AsideFrost isMobile />}
      </div>
    </Drawer>
  )
}
