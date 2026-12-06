import { X } from 'lucide-react'
import { createPortal } from 'react-dom'
import { Button } from '@/components/ui/button'
import type { Lang } from '@/lib/i18n'
import {
  BC_CORNER_NAMES, BC_CORNER_PATTERNS, BC_FOIL_COLOURS, type BcDerived, type BcSpecState,
} from '@/lib/pricing/business-card'
import { cn } from '@/lib/utils'

interface PreviewProps {
  state: BcSpecState
  derived: BcDerived
  lang: Lang
  expanded?: boolean
}

const fmtMm = (v: number) => `${Number(v.toFixed(2))} mm`

export function BusinessCardV73Preview({ state, derived, lang, expanded }: PreviewProps) {
  const ratio = derived.previewWidth / Math.max(1, derived.previewHeight)
  const maxBoxH = expanded ? 280 : 185
  const maxBoxW = expanded ? 440 : 310
  const cardW = Math.min(maxBoxW, Math.round(maxBoxH * ratio))
  const cardH = Math.round(cardW / ratio)

  const roundedCorners = derived.roundedPattern
    ? (BC_CORNER_PATTERNS[derived.roundedPattern] ?? BC_CORNER_NAMES)
    : null
  const cornerRadii = roundedCorners
    ? BC_CORNER_NAMES.map((name) => (roundedCorners.includes(name) ? '26px' : '2px')).join(' ')
    : '2px'

  const isTwoSided = state.sides === '2 muka'
  const isFold = state.category === 'Thin Fold' || state.category === 'Fat Fold'
  const isPlastic = derived.plastic
  const isDieCut = state.category === 'Custom Die-Cut'
  const hasSpot = Boolean(derived.effectiveSpotUV) || derived.effectiveLegacyExtra === 'Spot UV'
  const hasEmboss = derived.standard && derived.effectiveEmbossing !== 'Not Required'
  const holeSize = derived.standard && state.holePunching !== 'no' ? state.holePunching : null

  // Collect active foil colours for badge display
  const activeFoils: { name: string; hex: string }[] = []
  if (derived.standard && (derived.activeStampingMode.front > 0 || derived.activeStampingMode.back > 0)) {
    const names = [
      ...(derived.activeStampingMode.front >= 1 ? [state.foilFront1] : []),
      ...(derived.activeStampingMode.front >= 2 ? [state.foilFront2] : []),
      ...(derived.activeStampingMode.back >= 1 ? [state.foilBack1] : []),
      ...(derived.activeStampingMode.back >= 2 ? [state.foilBack2] : []),
    ]
    for (const n of names) {
      const f = BC_FOIL_COLOURS.find((c) => c.name === n)
      if (f && !activeFoils.some((x) => x.name === f.name)) activeFoils.push(f)
    }
  } else if (!derived.standard && derived.effectiveLegacyExtra === 'Hot Stamping') {
    const f1 = BC_FOIL_COLOURS.find((c) => c.name === state.legacyFoil)
    if (f1) activeFoils.push(f1)
    if (state.legacySecondFoil !== 'None' && state.legacySecondFoil !== state.legacyFoil) {
      const f2 = BC_FOIL_COLOURS.find((c) => c.name === state.legacySecondFoil)
      if (f2) activeFoils.push(f2)
    }
  }

  const caption = derived.sizeReady
    ? [
        state.category,
        `${derived.sizeLabel} (W × H)`,
        state.orientation,
        derived.surfaceOptions.find((o) => o.value === derived.effectiveSurface)?.label ?? derived.effectiveSurface,
        ...derived.extraLabels,
      ].filter(Boolean).join(' · ')
    : (lang === 'ms' ? 'Pilih atau masukkan saiz yang sah untuk pratonton kad.' : 'Select or enter a valid size to preview the card.')

  return (
    <div className="flex flex-col items-center">
      <div
        className={cn(
          'relative flex w-full items-center justify-center',
          derived.sizeReady ? 'px-10 pt-6 pb-3' : 'py-4',
        )}
        style={{ minHeight: expanded ? 320 : 215 }}
      >
        <div className="relative" style={{ width: cardW, maxWidth: '100%' }}>
          {/* Width measurement label */}
          {derived.sizeReady && (
            <span className="pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 whitespace-nowrap text-[11px] font-semibold tabular-nums text-muted-foreground">
              {fmtMm(derived.previewWidth)}
            </span>
          )}
          {/* Height measurement label */}
          {derived.sizeReady && (
            <span className="pointer-events-none absolute top-1/2 -left-2 -translate-x-full -translate-y-1/2 whitespace-nowrap text-[11px] font-semibold tabular-nums text-muted-foreground">
              {fmtMm(derived.previewHeight)}
            </span>
          )}

          {/* Back-side peek card when 2-sided */}
          {isTwoSided && (
            <div
              aria-hidden="true"
              style={{ borderRadius: cornerRadii, height: cardH }}
              className="pointer-events-none absolute -top-2 -right-2.5 w-full border border-slate-400/50 bg-[#1e293b] shadow-sm"
            >
              <div className="absolute inset-x-0 bottom-0 h-2.5 bg-brand" />
            </div>
          )}

          {/* Main Front Card */}
          <div
            style={{
              width: '100%',
              height: cardH,
              borderRadius: cornerRadii,
            }}
            className={cn(
              'relative flex flex-col items-center justify-center gap-1.5 overflow-hidden border shadow-md transition-all duration-150',
              isPlastic
                ? 'border-sky-300/80 bg-gradient-to-br from-white/75 via-sky-50/70 to-slate-100/75 text-slate-800 backdrop-blur-sm'
                : 'border-neutral-400/70 bg-white text-[#24231e]',
              isDieCut && 'border-dashed border-2 border-violet-500/70',
            )}
          >
            {/* Brand left edge stripe */}
            <div className="absolute inset-y-0 left-0 w-2 bg-brand" />

            {/* Fold crease indicator */}
            {isFold && (
              <div
                className={cn(
                  'pointer-events-none absolute border-dashed border-amber-600/55',
                  state.category === 'Thin Fold'
                    ? 'inset-x-0 top-1/2 border-t-2'
                    : 'inset-y-0 left-1/2 border-l-2',
                )}
              />
            )}

            {/* Hole punch indicator on shorter side */}
            {holeSize && (
              <span
                title={`Hole Punching ${holeSize}`}
                style={{ width: holeSize === '5 mm' ? 14 : 9, height: holeSize === '5 mm' ? 14 : 9 }}
                className={cn(
                  'absolute rounded-full border border-neutral-500 bg-muted shadow-inner',
                  state.orientation === 'Landscape' ? 'top-1/2 left-4 -translate-y-1/2' : 'top-3 left-1/2 -translate-x-1/2',
                )}
              />
            )}

            {/* Spot UV diagonal gloss shimmer */}
            {hasSpot && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-br from-transparent via-sky-400/20 to-transparent"
              />
            )}

            {/* Card title & accent bar */}
            <b className="relative z-10 px-4 text-center text-xs leading-tight font-extrabold tracking-wide sm:text-sm">
              {isPlastic ? 'PLASTIC CARD' : 'BUSINESS CARD'}
            </b>
            <span className="relative z-10 h-1 w-9 rounded-full bg-brand" />

            {/* Finish micro-badges */}
            {(hasSpot || hasEmboss || activeFoils.length > 0) && (
              <div className="relative z-10 mt-1 flex flex-wrap items-center justify-center gap-1 px-3">
                {hasSpot && (
                  <span className="rounded-full bg-sky-600 px-1.5 py-0.5 text-[9px] font-bold text-white">
                    SPOT UV
                  </span>
                )}
                {hasEmboss && (
                  <span className="rounded-full bg-neutral-800 px-1.5 py-0.5 text-[9px] font-bold text-white">
                    EMBOSS
                  </span>
                )}
                {activeFoils.map((f) => (
                  <span
                    key={f.name}
                    className="inline-flex items-center gap-1 rounded-full border border-black/15 bg-white/90 px-1.5 py-0.5 text-[9px] font-bold text-neutral-800"
                  >
                    <span className="size-2 rounded-full border border-black/20" style={{ backgroundColor: f.hex }} />
                    {f.name}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <p className="mt-1.5 text-center text-xs text-muted-foreground">{caption}</p>
    </div>
  )
}

export function HotStampingGuideDialog({
  open,
  onClose,
  lang,
}: {
  open: boolean
  onClose: () => void
  lang: Lang
}) {
  if (!open) return null
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="bc-stamping-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-2xl">
        <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
          <h2 id="bc-stamping-dialog-title" className="text-base font-bold">
            {lang === 'ms' ? 'Contoh Warna Hot Stamping (6 Foil)' : 'Hot Stamping Foil Colours (6 Options)'}
          </h2>
          <Button type="button" variant="ghost" size="icon" className="size-8" onClick={onClose} aria-label="Close">
            <X className="size-4" />
          </Button>
        </div>

        <div className="space-y-4 p-5">
          <p className="text-xs leading-relaxed text-muted-foreground">
            {lang === 'ms'
              ? 'Hot stamping menggunakan foil logam berkilat pada logo atau nama. Pilihan bahagian Belakang memerlukan Gloss Art Card.'
              : 'Hot stamping applies metallic foil onto your logo or text. Back-side stamping requires Gloss Art Card stock.'}
          </p>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {BC_FOIL_COLOURS.map((foil) => (
              <div
                key={foil.name}
                className="flex flex-col items-center gap-2 rounded-xl border border-border/80 bg-[#1e1d1a] p-4 text-center shadow-sm"
              >
                <div
                  className="flex h-12 w-full items-center justify-center rounded-lg border border-white/15 font-extrabold tracking-widest shadow-inner"
                  style={{
                    background: `linear-gradient(135deg, ${foil.hex} 0%, #ffffff99 48%, ${foil.hex} 100%)`,
                    color: foil.name === 'Black' ? '#f8fafc' : '#18181b',
                  }}
                >
                  WAN
                </div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                  <span className="size-2.5 rounded-full border border-white/30" style={{ backgroundColor: foil.hex }} />
                  {foil.name}
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end">
            <Button type="button" onClick={onClose} className="h-9 px-5 font-semibold">
              {lang === 'ms' ? 'Tutup' : 'Close'}
            </Button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}
