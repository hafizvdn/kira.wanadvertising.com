import { Lock, PencilLine } from 'lucide-react'
import type { ReactNode } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import type { Rate } from '@/lib/price-context'
import { convertUnit, UNITS, type Unit } from '@/lib/units'
import { cn } from '@/lib/utils'

export const num = (s: string) => (s.trim() === '' ? NaN : Number(s))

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

export function NumberField({ id, label, value, onChange, suffix, hint, step, integer, className, placeholder }: {
  id: string; label: ReactNode; value: string; onChange: (v: string) => void; suffix?: string; hint?: ReactNode
  step?: string; integer?: boolean; className?: string; placeholder?: string
}) {
  const n = num(value)
  const invalid = value !== '' && (!Number.isFinite(n) || n < 0 || (integer && !Number.isInteger(n)))
  return (
    <Field label={label} htmlFor={id} hint={hint} className={className}>
      <div className="relative">
        <Input
          id={id} type="number" inputMode={integer ? 'numeric' : 'decimal'} step={step ?? (integer ? '1' : 'any')} min={0}
          value={value} placeholder={placeholder} aria-invalid={invalid || undefined}
          onChange={(e) => onChange(e.target.value)} onFocus={(e) => e.target.select()}
          className={cn('h-11 bg-card text-base dark:bg-input/30', suffix && 'pr-12')}
        />
        {suffix && <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted-foreground">{suffix}</span>}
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

export function DimensionFields({ dims, onChange, units = ['in', 'ft', 'cm', 'mm'] }: { dims: Dims; onChange: (d: Dims) => void; units?: Unit[] }) {
  const changeUnit = (u: Unit) => {
    const conv = (s: string) => (Number.isFinite(num(s)) ? String(convertUnit(num(s), dims.unit, u)) : s)
    onChange({ unit: u, w: conv(dims.w), h: conv(dims.h) })
  }
  return (
    <>
      <Field label="Unit" className="col-span-2">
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
                  'h-9 rounded-lg text-sm font-medium transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring',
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
      <NumberField id="w" label="Width" value={dims.w} onChange={(w) => onChange({ ...dims, w })} suffix={UNITS[dims.unit].short} />
      <NumberField id="h" label="Height" value={dims.h} onChange={(h) => onChange({ ...dims, h })} suffix={UNITS[dims.unit].short} />
    </>
  )
}

export function RateField({ rate, label, suffix = 'RM/sqft', className }: { rate: Rate; label: ReactNode; suffix?: string; className?: string }) {
  const fromSheet = rate.sheet !== null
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
        : <span className="text-amber-700 dark:text-amber-400">Not in price sheet — enter rate</span>}
    >
      <div className="relative">
        {!rate.editable
          ? <Lock className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          : <PencilLine className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-amber-600 dark:text-amber-400" />}
        <Input
          id={rate.key} type="number" inputMode="decimal" step="0.01" min={0} readOnly={!rate.editable}
          value={rate.text} placeholder="0.00" onChange={(e) => rate.setText(e.target.value)} onFocus={(e) => rate.editable && e.target.select()}
          className={cn('h-11 pr-20 pl-9 text-base', rate.editable ? 'bg-card dark:bg-input/30' : 'bg-muted/60 text-foreground dark:bg-muted/70')}
        />
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-muted-foreground">{suffix}</span>
      </div>
    </Field>
  )
}
