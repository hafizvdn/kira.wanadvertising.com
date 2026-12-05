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

export function Field({ label, htmlFor, hint, children, className }: { label: ReactNode; htmlFor?: string; hint?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={cn('grid gap-1.5', className)}>
      <Label htmlFor={htmlFor} className="text-[13px] font-medium text-muted-foreground">{label}</Label>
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
          className={cn('h-11 bg-white text-base', suffix && 'pr-12')}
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
        <SelectTrigger id={id} className="h-11 w-full bg-white text-base data-[size=default]:h-11">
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
      <SelectField id="unit" label="Unit" value={dims.unit} onChange={changeUnit}
        options={Object.fromEntries(units.map((u) => [u, `${UNITS[u].label} (${UNITS[u].short})`]))} className="col-span-2" />
      <NumberField id="w" label="Width" value={dims.w} onChange={(w) => onChange({ ...dims, w })} suffix={UNITS[dims.unit].short} />
      <NumberField id="h" label="Height" value={dims.h} onChange={(h) => onChange({ ...dims, h })} suffix={UNITS[dims.unit].short} />
    </>
  )
}

export function RateField({ rate, label, suffix = 'RM/sqft', className }: { rate: Rate; label: ReactNode; suffix?: string; className?: string }) {
  const fromSheet = rate.sheet !== null
  return (
    <Field
      label={label} htmlFor={rate.key} className={className}
      hint={fromSheet
        ? rate.overridden ? <span className="text-amber-700">Override active · sheet rate RM {rate.sheet}</span> : 'From price sheet'
        : <span className="text-amber-700">Not in price sheet — enter rate</span>}
    >
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          {!rate.editable
            ? <Lock className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            : <PencilLine className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-amber-600" />}
          <Input
            id={rate.key} type="number" inputMode="decimal" step="0.01" min={0} readOnly={!rate.editable}
            value={rate.text} placeholder="0.00" onChange={(e) => rate.setText(e.target.value)} onFocus={(e) => rate.editable && e.target.select()}
            className={cn('h-11 pr-20 pl-9 text-base', rate.editable ? 'bg-white' : 'bg-muted/60 text-foreground')}
          />
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-muted-foreground">{suffix}</span>
        </div>
        {fromSheet && (
          <label className="flex min-h-11 cursor-pointer items-center gap-2 text-xs text-muted-foreground">
            <Switch checked={rate.overridden} onCheckedChange={rate.setOverridden} aria-label={'Override ' + label} />
            <span className="hidden sm:inline">Override</span>
          </label>
        )}
      </div>
    </Field>
  )
}
