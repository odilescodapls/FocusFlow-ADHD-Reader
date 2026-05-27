import React from 'react'

export type ReaderSettings = {
  /**
   * Letter spacing intensity from 0 (normal) to 100 (wide).
   */
  letterSpacing: number
  /**
   * Use OpenDyslexic font for reading.
   */
  useOpenDyslexic: boolean
}

type Props = {
  settings: ReaderSettings
  onChange: (next: ReaderSettings) => void
}

/**
 * Settings panel aligned with W3C COGA / WCAG 2.1 principles:
 * - Uses native form controls (range + checkbox) for predictable keyboard behavior.
 * - Clear labels, focusable inputs, and `role="switch"` for the toggle.
 */
export function SettingsPanel({ settings, onChange }: Props) {
  const spacingId = React.useId()
  const fontId = React.useId()
  const helpId = React.useId()

  return (
    <section className="text-left" aria-labelledby={helpId}>
      <h3 className="text-sm font-semibold text-stone-200" id={helpId}>
        Accessibility settings
      </h3>

      <div className="mt-3 border-b border-stone-800 pb-4">
        <label className="text-sm font-medium text-stone-200" htmlFor={spacingId}>
          Letter spacing
        </label>
        <div className="mt-2 grid grid-cols-[1fr_auto] items-center gap-3">
          <input
            id={spacingId}
            className="h-2 w-full cursor-pointer appearance-none rounded-full bg-stone-800 accent-stone-200 focus:outline-none focus:ring-2 focus:ring-stone-500 focus:ring-offset-2 focus:ring-offset-stone-950"
            type="range"
            min={0}
            max={100}
            step={5}
            value={settings.letterSpacing}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={settings.letterSpacing}
            aria-label="Letter spacing from normal to wide"
            onChange={(e) => {
              const value = Number(e.target.value)
              onChange({ ...settings, letterSpacing: Number.isFinite(value) ? value : 0 })
            }}
          />
          <div
            className="rounded-full border border-stone-700 bg-stone-950/40 px-2 py-1 text-xs text-stone-300"
            aria-hidden="true"
          >
            {settings.letterSpacing === 0 ? 'Normal' : settings.letterSpacing >= 70 ? 'Wide' : 'Medium'}
          </div>
        </div>
        <p className="mt-2 text-xs leading-5 text-stone-400">
          Increase spacing to reduce visual crowding and help tracking words.
        </p>
      </div>

      <div className="pt-4">
        <label className="flex items-center justify-between gap-3" htmlFor={fontId}>
          <span className="text-sm font-medium text-stone-200">OpenDyslexic font</span>
          <input
            id={fontId}
            className="h-5 w-5 cursor-pointer rounded border-stone-600 bg-stone-950/40 text-stone-100 focus:outline-none focus:ring-2 focus:ring-stone-500 focus:ring-offset-2 focus:ring-offset-stone-950"
            type="checkbox"
            role="switch"
            checked={settings.useOpenDyslexic}
            aria-checked={settings.useOpenDyslexic}
            onChange={(e) => onChange({ ...settings, useOpenDyslexic: e.target.checked })}
          />
        </label>
        <p className="mt-2 text-xs leading-5 text-stone-400">
          Toggle between a standard sans-serif font and OpenDyslexic (an open-source ADHD/dyslexia-friendly font).
        </p>
      </div>
    </section>
  )
}

