import { ArrowLeft, Printer } from 'lucide-react'
import { useMemo } from 'react'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useI18n } from '@/lib/i18n-context'
import { usePrice } from '@/lib/price-context'
import { COMPANY, loadQuote, quoteNumber } from '@/lib/quote'
import { money } from '@/lib/units'

export default function QuotePage() {
  const { lang, t } = useI18n()
  const line = useMemo(loadQuote, [])
  const validity = usePrice('quote.validity_days', 14)
  const now = new Date()
  if (!line) {
    return (
      <main className="mx-auto max-w-xl px-4 py-16 text-center">
        <p className="mb-4 text-muted-foreground">{t.quoteNoQuote}</p>
        <Button asChild><a href="#/">{t.quoteGoCalc}</a></Button>
      </main>
    )
  }
  return (
    <main className="mx-auto max-w-3xl px-4 py-5 sm:px-6 sm:py-8 print:max-w-none print:p-0">
      <div className="no-print mb-5 flex items-center justify-between gap-2">
        <Button variant="outline" className="h-10 bg-card px-4" onClick={() => history.back()}><ArrowLeft /> {t.quoteBack}</Button>
        <Button className="h-10 px-5 font-semibold" onClick={() => window.print()}><Printer /> {t.quotePrint}</Button>
      </div>
      <article className="rounded-2xl border border-border/80 bg-card p-6 text-card-foreground shadow-sm sm:p-10 print:rounded-none print:border-0 print:bg-white print:p-0 print:text-[#242424] print:shadow-none">
        <header className="flex flex-col gap-4 border-b-4 border-brand pb-5 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="inline-block rounded-md bg-brand px-2 py-1 text-xl font-extrabold tracking-tight text-brand-foreground">{COMPANY.name}</div>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{COMPANY.address}<br />{COMPANY.phone} · {COMPANY.email} · {COMPANY.web}<br />{COMPANY.ssm}</p>
          </div>
          <div className="sm:text-right">
            <h1 className="text-2xl font-extrabold tracking-widest">{t.quoteHeading}</h1>
            <p className="text-sm">No: <b>{quoteNumber(now)}</b></p>
            <p className="text-sm">{t.quoteDate} {now.toLocaleDateString(lang === 'ms' ? 'ms-MY' : 'en-MY', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
          </div>
        </header>
        <div className="-mx-2 mt-6 overflow-x-auto sm:mx-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-cream hover:bg-cream">
                <TableHead>{t.quoteItem}</TableHead><TableHead className="text-right">{t.quoteQty}</TableHead>
                <TableHead className="text-right">{t.quoteUnitRm}</TableHead><TableHead className="text-right">{t.quoteTotalRm}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow className="align-top">
                <TableCell className="whitespace-normal">
                  <div className="font-semibold">{line.item}</div>
                  <ul className="mt-1 text-xs text-muted-foreground">{line.spec.map((s) => <li key={s}>{s}</li>)}</ul>
                </TableCell>
                <TableCell className="text-right tabular-nums">{line.qty}</TableCell>
                <TableCell className="text-right tabular-nums">{line.unitPrice.toFixed(2)}</TableCell>
                <TableCell className="text-right tabular-nums">{line.total.toFixed(2)}</TableCell>
              </TableRow>
            </TableBody>
            <TableFooter>
              <TableRow className="bg-brand text-brand-foreground hover:bg-brand">
                <TableCell colSpan={3} className="text-right font-bold">{t.quoteTotal}</TableCell>
                <TableCell className="text-right text-lg font-extrabold tabular-nums">{money(line.total)}</TableCell>
              </TableRow>
            </TableFooter>
          </Table>
        </div>
        <footer className="mt-8 space-y-1 text-xs text-muted-foreground">
          <p>• {t.quoteValidPrefix} {validity} {t.quoteValidSuffix}</p>
          <p>• {t.quoteExcl}</p>
          <p>• {t.quoteArtwork}</p>
          <p className="pt-6 text-center">{t.quoteThanks} {COMPANY.name}.</p>
        </footer>
      </article>
    </main>
  )
}
