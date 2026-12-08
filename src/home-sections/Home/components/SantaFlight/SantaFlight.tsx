'use client'

import { useEffect, useRef } from 'react'

import { cancelIdle, requestIdle } from '@/helpers/idleCallback'
import { winterPerformance } from '../../helpers/winterPerformance'
import type { SantaRenderer } from './santaController'
import styles from './SantaFlight.module.css'

interface SantaFlightProps {
  previewTime?: number | null
}

/** Gate the optional GPU scene on visibility, intersection, idle time and motion preferences. */
export function SantaFlight({ previewTime }: SantaFlightProps) {
  const marker = useRef<HTMLDivElement>(null)
  const renderer = useRef<SantaRenderer | null>(null)
  const hostRef = useRef<HTMLDivElement | null>(null)
  const recoverPreviewRef = useRef<VoidFunction | null>(null)
  const selectedTime = useRef(previewTime)
  const preview = previewTime !== undefined

  // Reuse healthy controllers and recover retired previews only for an explicit static pose.
  useEffect(() => {
    selectedTime.current = previewTime
    const host = hostRef.current
    const field = marker.current
    if (host && field) {
      const model = previewTime === -1
      host.className = model ? styles.preview : styles.portal
      ;(model ? field : document.body).append(host)
    }
    renderer.current?.seek(previewTime ?? null)
    recoverPreviewRef.current?.()
  }, [previewTime])

  // Observe the actual section: a fixed portal would otherwise appear permanently onscreen.
  useEffect(() => {
    const field = marker.current
    const section = field?.closest('[data-santa-preview]') ?? field?.closest('section')
    if (!field || !section) return
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const host = document.createElement('div')
    hostRef.current = host
    const model = selectedTime.current === -1
    host.className = model ? styles.preview : styles.portal
    host.dataset.testid = 'santa-flight'
    host.dataset.status = 'pending'
    host.dataset.running = 'false'
    host.style.visibility = 'hidden'
    host.setAttribute('aria-hidden', 'true')
    ;(model ? field : document.body).append(host)
    let active = true
    let idle = false
    let intersects = false
    let sampling = false
    let mainFrame: number | null = null
    let loading = false
    let loaded: typeof import('./santaController') | null = null

    /** Recheck every prerequisite after asynchronous imports and before creating GPU resources. */
    function eligible(): boolean {
      return active && idle && intersects && !document.hidden && !motion.matches
    }

    /** Keep one bounded RAF chain even if gate notifications synchronously reconcile the host. */
    function sampleMain(timestamp: number): void {
      mainFrame = null
      if (!sampling) return
      winterPerformance.recordMainFrame(timestamp)
      scheduleSampler()
    }

    /** Observe active main-thread delivery without per-frame React state or a polling timer. */
    function scheduleSampler(): void {
      if (sampling && mainFrame === null) mainFrame = requestAnimationFrame(sampleMain)
    }

    /** Clear evidence after inactivity while keeping a page-lifetime block sticky. */
    function reconcileSampler(): void {
      const next = !preview && eligible() && winterPerformance.status !== 'blocked'
      if (sampling !== next) {
        sampling = next
        if (!next && mainFrame !== null) {
          cancelAnimationFrame(mainFrame)
          mainFrame = null
        }
        winterPerformance.resetSamples()
      }
      scheduleSampler()
    }

    /** Require worker capabilities before requesting any controller or model implementation. */
    function admitted(): boolean {
      if (!eligible()) return false
      if (
        typeof Worker === 'undefined' ||
        typeof HTMLCanvasElement.prototype.transferControlToOffscreen !== 'function'
      ) {
        host.dataset.status = 'unavailable'
        host.dataset.backend = 'unavailable'
        if (!preview && winterPerformance.status !== 'blocked') winterPerformance.block()
        return false
      }
      if (!preview && winterPerformance.status !== 'allowed') {
        host.dataset.status = winterPerformance.status === 'blocked' ? 'unavailable' : 'pending'
        return false
      }
      return true
    }

    /** Pause immediately when hidden and never resurrect a renderer after cleanup or a theme switch. */
    function reconcile(): void {
      if (!active) return
      reconcileSampler()
      host.style.visibility = eligible() ? 'visible' : 'hidden'
      if (motion.matches) {
        renderer.current?.dispose()
        renderer.current = null
      }
      if (!eligible()) {
        renderer.current?.setRunning(false)
        return
      }
      if (
        preview &&
        selectedTime.current != null &&
        (host.dataset.status === 'retiring' || host.dataset.status === 'retired')
      ) {
        renderer.current?.dispose()
        renderer.current = null
      }
      if (renderer.current) {
        if (!preview && winterPerformance.status === 'blocked') renderer.current.retire()
        renderer.current.setRunning(true)
        return
      }
      if (!admitted()) return
      if (loaded) {
        try {
          renderer.current = loaded.createSantaController(
            host,
            selectedTime.current ?? null,
            preview ? undefined : winterPerformance.block,
          )
          renderer.current.setRunning(true)
        } catch {
          renderer.current?.dispose()
          renderer.current = null
          host.dataset.status = 'unavailable'
          host.replaceChildren()
          if (!preview && winterPerformance.status !== 'blocked') winterPerformance.block()
        }
        return
      }
      if (loading) return
      loading = true
      void import('./santaController')
        .then((module) => {
          if (!admitted()) {
            loading = false
            return
          }
          loaded = module
          loading = false
          reconcile()
        })
        .catch(() => {
          loading = false
          if (active) {
            host.dataset.status = 'unavailable'
            if (!preview && winterPerformance.status !== 'blocked') winterPerformance.block()
          }
        })
    }

    /** A resized viewport starts a fresh admission window without removing an active flight. */
    function resized(): void {
      if (!preview) winterPerformance.resetSamples()
    }

    /** Recover either ordering of a static selection and the worker's retirement notification. */
    function recoverPreview(): void {
      if (
        !active ||
        !preview ||
        selectedTime.current == null ||
        (host.dataset.status !== 'retiring' && host.dataset.status !== 'retired')
      )
        return
      reconcile()
    }

    recoverPreviewRef.current = recoverPreview
    const statusObserver = preview ? new MutationObserver(recoverPreview) : null
    statusObserver?.observe(host, { attributes: true, attributeFilter: ['data-status'] })
    const unsubscribe = preview ? null : winterPerformance.subscribe(reconcile)
    const intersection = new IntersectionObserver(([entry]) => {
      intersects = entry?.isIntersecting ?? false
      reconcile()
    })
    intersection.observe(section)
    const idleHandle = requestIdle(() => {
      idle = true
      reconcile()
    })
    window.addEventListener('resize', resized, { passive: true })
    motion.addEventListener('change', reconcile)
    document.addEventListener('visibilitychange', reconcile)

    return () => {
      active = false
      recoverPreviewRef.current = null
      statusObserver?.disconnect()
      sampling = false
      if (mainFrame !== null) cancelAnimationFrame(mainFrame)
      unsubscribe?.()
      if (!preview) winterPerformance.resetSamples()
      window.removeEventListener('resize', resized)
      cancelIdle(idleHandle)
      intersection.disconnect()
      motion.removeEventListener('change', reconcile)
      document.removeEventListener('visibilitychange', reconcile)
      renderer.current?.dispose()
      renderer.current = null
      hostRef.current = null
      host.remove()
    }
  }, [preview])

  return <div ref={marker} className={preview ? styles.stage : styles.marker} aria-hidden="true" />
}
