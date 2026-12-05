import { ArrowLeftRight, Lock, Minus, PencilLine, Plus } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import type { Rate } from '@/lib/price-context'
import { convertUnit, stepNumber, UNITS, type Unit } from '@/lib/units'
import { cn } from '@/lib/utils'

export const num = (s: string) => (s.trim() === '' ? NaN : Number(s))

/** Press-and-hold repeating pointer button for smooth mouse/touch stepping. */
function StepButton({ onStep, label, side, children, disabled }: {
  onStep: () => void; label: string; side: 'left' | 'right'; children: ReactNode; disabled?: boolean
}) {
  const fnRef = useRef(onStep)
  const delayRef = useRef<number | null>(null)
  const intervalRef = useRef<number | null>(null)

  useEffect(() => { fnRef.current = onStep }, [onStep])

  const stop = () => {
    if (delayRef.current !== null) { window.clearTimeout(delayRef.current); delayRef.current = null }
    if (intervalRef.current !== null) { window.clearInterval(intervalRef.current); intervalRef.current = null }
  }

  useEffect(() => stop, [])

  const start = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (disabled || e.button !== 0) return
    e.preventDefault()
    fnRef.current()
    stop()
    delayRef.current = window.setTimeout(() => {
      intervalRef.current = window.setInterval(() => fnRef.current(), 75)
    }, 360)
  }

  return (
    <button
      type="button"
      tabIndex={-1}
      disabled={disabled}
      aria-label={label}
      title={label}
      onPointerDown={start}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onStep() } }}
      className={cn(
        'flex h-11 w-10 shrink-0 cursor-pointer items-center justify-center text-muted-foreground transition-colors select-none disabled:pointer-events-none disabled:opacity-40',
        side === 'left'
          ? 'border-r border-input hover:bg-red-500/15 hover:text-red-600 active:bg-red-600 active:text-white dark:hover:bg-red-500/20 dark:hover:text-red-400'
          : 'border-l border-input hover:bg-emerald-500/15 hover:text-emerald-600 active:bg-emerald-600 active:text-white dark:hover:bg-emerald-500/20 dark:hover:text-emerald-400',
      )}
    >
      {children}
    </button>
  )
}

/** Attach mouse-wheel stepping while an input is focused (non-passive so page doesn't scroll). */
function useWheelStep(
  ref: React.RefObject<HTMLInputElement | null>,
  enabled: boolean,
  onDelta: (dir: 1 | -1, fast: boolean) => void,
) {
  const fnRef = useRef(onDelta)
  useEffect(() => { fnRef.current = onDelta }, [onDelta])

  useEffect(() => {
    const el = ref.current
    if (!el || !enabled) return
    const onWheel = (e: WheelEvent) => {
      if (document.activeElement !== el || e.deltaY === 0) return
      e.preventDefault()
      fnRef.current(e.deltaY < 0 ? 1 : -1, e.shiftKey)
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [ref, enabled])
}

export function Field({ label, htmlFor, hint, labelAction, children, className }: {
  label: ReactNode; htmlFor?: string; hint?: ReactNode; labelAction?: ReactNode; children: ReactNode; className?: string
}) {
  return (
    <div className={cn('grid gap-1.5', className)}>
      <div className="flex min-h-5 items-center justify-between gap-2">
        <Label htmlFor={htmlFor} className="text-[13px] font-medium text-muted-foreground">{label}</Label>
        {labelAction}
      </div>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}

export type NumberPreset = number | { label: string; value: number }

export function NumberField({
  id, label, value, onChange, suffix, hint, step, integer, min = 0, presets, className, placeholder,
}: {
  id: string; label: ReactNode; value: string; onChange: (v: string) => void; suffix?: string; hint?: ReactNode
  step?: number; integer?: boolean; min?: number; presets?: readonly NumberPreset[]; className?: string; placeholder?: string
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const n = num(value)
  const invalid = value !== '' && (!Number.isFinite(n) || n < min || (integer && !Number.isInteger(n)))
  const delta = step ?? 1

  const bump = (dir: 1 | -1, fast = false) => {
    onChange(stepNumber(value, dir * delta * (fast ? 5 : 1), min, Boolean(integer)))
  }

  useWheelStep(inputRef, true, bump)

  return (
    <Field
      label={label}
      htmlFor={id}
      hint={hint}
      labelAction={suffix && <span className="text-[11px] font-medium text-muted-foreground/80">{suffix}</span>}
      className={className}
    >
      <div
        className={cn(
          'flex items-center overflow-hidden rounded-lg border border-input bg-card transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 dark:bg-input/30',
          invalid && 'border-destructive ring-3 ring-destructive/20 dark:border-destructive/50 dark:ring-destructive/40',
        )}
      >
        <StepButton
          side="left"
          label={`Decrease ${typeof label === 'string' ? label : 'value'} by ${delta}`}
          disabled={Number.isFinite(n) && n <= min}
          onStep={() => bump(-1)}
        >
          <Minus className="size-4" />
        </StepButton>
        <input
          ref={inputRef}
          id={id}
          type="number"
          inputMode={integer ? 'numeric' : 'decimal'}
          step={step ?? (integer ? '1' : 'any')}
          min={min}
          value={value}
          placeholder={placeholder}
          aria-invalid={invalid || undefined}
          title="Click to scroll with mouse wheel or type"
          onChange={(e) => onChange(e.target.value)}
          onFocus={(e) => e.target.select()}
          className="h-11 w-full min-w-0 bg-transparent px-2 text-center text-base font-medium tabular-nums outline-none placeholder:text-muted-foreground"
        />
        <StepButton
          side="right"
          label={`Increase ${typeof label === 'string' ? label : 'value'} by ${delta}`}
          onStep={() => bump(1)}
        >
          <Plus className="size-4" />
        </StepButton>
      </div>

      {presets && presets.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-0.5">
          {presets.map((p) => {
            const val = typeof p === 'number' ? p : p.value
            const lbl = typeof p === 'number' ? String(p) : p.label
            const active = Number.isFinite(n) && n === val
            return (
              <button
                key={lbl + val}
                type="button"
                onClick={() => onChange(String(val))}
                className={cn(
                  'h-7 cursor-pointer rounded-md border px-2 text-xs font-medium tabular-nums transition-colors',
                  active
                    ? 'border-brand/70 bg-cream font-semibold text-cream-foreground'
                    : 'border-border/80 bg-muted/40 text-muted-foreground hover:border-brand/50 hover:bg-muted hover:text-foreground',
                )}
              >
                {lbl}
              </button>
            )
          })}
        </div>
      )}
    </Field>
  )
}

/** One-click option pills for fast mouse & touch selection without opening a dropdown. */
export function ChoiceField<T extends string>({
  label, value, onChange, options, cols = 2, hint, className,
}: {
  label: ReactNode; value: T; onChange: (v: T) => void
  options: Record<string, string> | readonly string[]
  cols?: 2 | 3 | 4 | 'auto'
  hint?: ReactNode; className?: string
}) {
  const entries = Array.isArray(options) ? options.map((o) => [o, o] as const) : Object.entries(options)
  const gridCls = cols === 'auto'
    ? 'flex flex-wrap gap-1.5'
    : cols === 4
      ? 'grid grid-cols-2 gap-1.5 sm:grid-cols-4'
      : cols === 3
        ? 'grid grid-cols-3 gap-1.5'
        : 'grid grid-cols-2 gap-1.5'

  return (
    <Field label={label} hint={hint} className={className}>
      <div role="radiogroup" aria-label={typeof label === 'string' ? label : undefined} className={gridCls}>
        {entries.map(([v, l]) => {
          const active = value === v
          return (
            <button
              key={v}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(v as T)}
              className={cn(
                'min-h-10 cursor-pointer rounded-lg border px-2.5 py-1.5 text-center text-[13px] leading-tight font-medium transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring',
                cols === 'auto' && 'min-h-9 min-w-[3rem] px-3',
                active
                  ? 'border-brand bg-brand font-semibold text-brand-foreground shadow-2xs'
                  : 'border-input bg-card text-foreground/85 hover:border-brand/60 hover:bg-muted/60 dark:bg-input/30 dark:hover:bg-input/50',
              )}
            >
              {l}
            </button>
          )
        })}
      </div>
    </Field>
  )
}

export function SelectField<T extends string>({ id, label, value, onChange, options, hint, className }: {
  id: string; label: ReactNode; value: T; onChange: (v: T) => void; options: Record<string, string> | readonly string[]; hint?: ReactNode; className?: string
}) {
  const entries = Array.isArray(options) ? options.map((o) => [o, o] as const) : Object.entries(options)
  return (
    <Field label={label} htmlFor={id} hint={hint} className={className}>
      <Select value={value} onValueChange={(v) => onChange(v as T)}>
        <SelectTrigger id={id} className="h-11 w-full bg-card text-base data-[size=default]:h-11 dark:bg-input/30">
          <SelectValue />
        </SelectTrigger>
        <SelectContent position="popper">
          {entries.map(([v, l]) => <SelectItem key={v} value={v} className="py-2.5 text-base">{l}</SelectItem>)}
        </SelectContent>
      </Select>
    </Field>
  )
}

export interface Dims { unit: Unit; w: string; h: string }
export interface SizePreset { label: string; w: number; h: number; unit: Unit }

const UNIT_STEP: Record<Unit, number> = { ft: 1, in: 1, cm: 1, mm: 10 }

export function DimensionFields({
  dims, onChange, units = ['in', 'ft', 'cm', 'mm'], sizePresets, widthLabel = 'Width', heightLabel = 'Height',
}: {
  dims: Dims; onChange: (d: Dims) => void; units?: Unit[]; sizePresets?: readonly SizePreset[]; widthLabel?: string; heightLabel?: string
}) {
  const changeUnit = (u: Unit) => {
    const conv = (s: string) => (Number.isFinite(num(s)) ? String(convertUnit(num(s), dims.unit, u)) : s)
    onChange({ unit: u, w: conv(dims.w), h: conv(dims.h) })
  }
  const swap = () => onChange({ ...dims, w: dims.h, h: dims.w })
  const step = UNIT_STEP[dims.unit]

  return (
    <>
      <Field
        label="Unit"
        className="col-span-2"
        labelAction={(
          <button
            type="button"
            onClick={swap}
            className="inline-flex cursor-pointer items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            title="Swap width and height"
          >
            <ArrowLeftRight className="size-3.5" />
            Swap W↔H
          </button>
        )}
      >
        <div role="radiogroup" aria-label="Unit" className="grid grid-flow-col auto-cols-fr gap-1 rounded-xl border border-input bg-muted/45 p-1">
          {units.map((u) => {
            const active = dims.unit === u
            return (
              <button
                key={u}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => changeUnit(u)}
                title={UNITS[u].label}
                className={cn(
                  'h-9 cursor-pointer rounded-lg text-sm font-medium transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  active
                    ? 'bg-brand font-semibold text-brand-foreground shadow-2xs'
                    : 'text-muted-foreground hover:bg-background/60 hover:text-foreground',
                )}
              >
                {UNITS[u].short}
              </button>
            )
          })}
        </div>
      </Field>

      {sizePresets && sizePresets.length > 0 && (
        <div className="col-span-2 -mt-1 flex flex-wrap items-center gap-1.5">
          <span className="mr-0.5 text-[11px] font-medium text-muted-foreground">Presets:</span>
          {sizePresets.map((p) => {
            const active = dims.unit === p.unit && num(dims.w) === p.w && num(dims.h) === p.h
            return (
              <button
                key={p.label}
                type="button"
                onClick={() => onChange({ unit: p.unit, w: String(p.w), h: String(p.h) })}
                className={cn(
                  'h-7 cursor-pointer rounded-md border px-2 text-xs font-medium transition-colors',
                  active
                    ? 'border-brand/70 bg-cream font-semibold text-cream-foreground'
                    : 'border-border/80 bg-muted/40 text-muted-foreground hover:border-brand/50 hover:bg-muted hover:text-foreground',
                )}
              >
                {p.label}
              </button>
            )
          })}
        </div>
      )}

      <NumberField id="w" label={widthLabel} value={dims.w} onChange={(w) => onChange({ ...dims, w })} step={step} suffix={UNITS[dims.unit].short} />
      <NumberField id="h" label={heightLabel} value={dims.h} onChange={(h) => onChange({ ...dims, h })} step={step} suffix={UNITS[dims.unit].short} />
    </>
  )
}

export function RateField({
  rate, label, suffix = 'RM/sqft', step = 1, className,
}: {
  rate: Rate; label: ReactNode; suffix?: string; step?: number; className?: string
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const fromSheet = rate.sheet !== null
  const bump = (dir: 1 | -1, fast = false) => {
    if (!rate.editable) return
    rate.setText(stepNumber(rate.text, dir * step * (fast ? 5 : 1), 0, false))
  }

  useWheelStep(inputRef, rate.editable, bump)

  return (
    <Field
      label={label}
      htmlFor={rate.key}
      className={className}
      labelAction={fromSheet && (
        <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground">
          <span>Override</span>
          <Switch size="sm" checked={rate.overridden} onCheckedChange={rate.setOverridden} aria-label={'Override ' + label} />
        </label>
      )}
      hint={fromSheet
        ? rate.overridden ? <span className="text-amber-700 dark:text-amber-400">Override active · sheet rate RM {rate.sheet}</span> : 'From price sheet'
        : <span className="text-amber-700 dark:text-amber-400">Not in price sheet — enter rate or click − / +</span>}
    >
      {rate.editable ? (
        <div className="flex items-center overflow-hidden rounded-lg border border-input bg-card transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 dark:bg-input/30">
          <StepButton
            side="left"
            label={`Decrease ${typeof label === 'string' ? label : 'rate'} by ${step}`}
            disabled={rate.value !== null && rate.value <= 0}
            onStep={() => bump(-1)}
          >
            <Minus className="size-4" />
          </StepButton>
          <div className="relative flex-1">
            <PencilLine className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-amber-600 dark:text-amber-400" />
            <input
              ref={inputRef}
              id={rate.key}
              type="number"
              inputMode="decimal"
              step="0.01"
              min={0}
              value={rate.text}
              placeholder="0.00"
              title="Click to scroll with mouse wheel or type"
              onChange={(e) => rate.setText(e.target.value)}
              onFocus={(e) => e.target.select()}
              className="h-11 w-full min-w-0 bg-transparent pr-18 pl-8 text-base font-medium tabular-nums outline-none placeholder:text-muted-foreground"
            />
            <span className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-xs text-muted-foreground">{suffix}</span>
          </div>
          <StepButton
            side="right"
            label={`Increase ${typeof label === 'string' ? label : 'rate'} by ${step}`}
            onStep={() => bump(1)}
          >
            <Plus className="size-4" />
          </StepButton>
        </div>
      ) : (
        <div className="relative">
          <Lock className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id={rate.key}
            type="number"
            inputMode="decimal"
            step="0.01"
            min={0}
            readOnly
            value={rate.text}
            placeholder="0.00"
            className="h-11 bg-muted/60 pr-20 pl-9 text-base text-foreground dark:bg-muted/70"
          />
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-muted-foreground">{suffix}</span>
        </div>
      )}
    </Field>
  )
}
