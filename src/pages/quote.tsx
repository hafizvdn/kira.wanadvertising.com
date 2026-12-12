import { ArrowLeft, Download, Loader2, Printer, Share2 } from 'lucide-react'
import { Fragment, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useI18n } from '@/lib/i18n-context'
import { usePrice } from '@/lib/price-context'
import { addDays, COMPANY, loadQuote, quoteDateText, quoteNumber, quoteText, splitSpec, whatsappUrl } from '@/lib/quote'
import { buildQuotePdf, loadLogo, quotePdfName } from '@/lib/quote-pdf'
import { money } from '@/lib/units'

export default function QuotePage() {
  const { lang, t } = useI18n()
  const line = useMemo(loadQuote, [])
  const validity = usePrice('quote.validity_days', 14)
  const now = useMemo(() => new Date(), [])
  const no = useMemo(() => quoteNumber(now), [now])
  const [busy, setBusy] = useState<'share' | 'download' | null>(null)
  // Not saved on purpose: a customer's name must not carry over to the next quotation.
  const [cust, setCust] = useState({ name: '', phone: '' })
  if (!line) {
    return (
      <main className="mx-auto max-w-xl px-4 py-16 text-center">
        <p className="mb-4 text-muted-foreground">{t.quoteNoQuote}</p>
        <Button asChild><a href="#/">{t.quoteGoCalc}</a></Button>
      </main>
    )
  }

  const makePdf = async () => new File([await buildQuotePdf(line, { no, date: now, validityDays: validity, lang, customer: cust, logo: await loadLogo() })], quotePdfName(no), { type: 'application/pdf' })
  const download = (file: File) => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(file)
    a.download = file.name
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000)
  }
  const run = async (kind: 'share' | 'download') => {
    setBusy(kind)
    try {
      const file = await makePdf()
      if (kind === 'download') return download(file)
      const text = quoteText(line, validity, lang)
      if (navigator.canShare?.({ files: [file] })) {
        // Phone share sheet: WhatsApp, Gmail, etc. with the PDF attached.
        await navigator.share({ files: [file], title: file.name, text }).catch((e: Error) => {
          if (e.name !== 'AbortError') throw e
        })
      } else {
        // Desktop: no file sharing, so download it and open WhatsApp with the summary.
        download(file)
        window.open(whatsappUrl(text), '_blank', 'noopener')
        toast.success(t.quotePdfDownloadedAttach)
      }
    } catch {
      toast.error(t.quotePdfFailed)
    } finally {
      setBusy(null)
    }
  }

  const specList = (
    <dl className="mt-1.5 grid grid-cols-[6.5rem_1fr] gap-x-3 gap-y-0.5 text-xs">
      {line.spec.map((s) => {
        const [k, v] = splitSpec(s)
        return v === null
          ? <dd key={s} className="col-span-2 text-muted-foreground">{k}</dd>
          : <Fragment key={s}><dt className="text-muted-foreground">{k}</dt><dd>{v}</dd></Fragment>
      })}
    </dl>
  )

  return (
    <main className="mx-auto max-w-3xl px-4 py-5 sm:px-6 sm:py-8 print:max-w-none print:p-0">
      <div className="no-print mb-5 grid grid-cols-2 gap-2 sm:flex sm:items-center">
        <Button className="col-span-2 h-11 bg-[#25D366] px-5 font-semibold text-white hover:bg-[#1ebe5b] sm:order-last sm:ml-auto" disabled={busy !== null} onClick={() => void run('share')}>
          {busy === 'share' ? <Loader2 className="animate-spin" /> : <Share2 />} {t.quoteShare}
        </Button>
        <Button variant="outline" className="h-10 bg-card px-4 sm:order-first" onClick={() => history.back()}><ArrowLeft /> {t.quoteBack}</Button>
        <Button variant="outline" className="h-10 bg-card px-4" disabled={busy !== null} onClick={() => void run('download')}>
          {busy === 'download' ? <Loader2 className="animate-spin" /> : <Download />} {t.quoteDownloadPdf}
        </Button>
        <Button variant="outline" className="col-span-2 h-10 bg-card px-4 sm:col-span-1" onClick={() => window.print()}><Printer /> {t.quotePrint}</Button>
      </div>
      <div className="no-print mb-5 grid gap-2 sm:grid-cols-2">
        <Input className="h-10 bg-card" placeholder={t.quoteCustomerName} value={cust.name} onChange={(e) => setCust({ ...cust, name: e.target.value })} />
        <Input className="h-10 bg-card" placeholder={t.quoteCustomerPhone} inputMode="tel" value={cust.phone} onChange={(e) => setCust({ ...cust, phone: e.target.value })} />
      </div>
      <article className="rounded-2xl border border-border/80 bg-card p-6 text-card-foreground shadow-sm sm:p-10 print:rounded-none print:border-0 print:bg-white print:p-0 print:text-[#242424] print:shadow-none">
        <header className="flex flex-col gap-4 border-b-4 border-brand pb-5 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex items-center gap-3">
              {/* White backing: the logo's black lettering disappears on dark themes. */}
              <img src="/wan-logo-full.png" alt={COMPANY.name} className="h-14 w-auto max-w-full rounded-lg bg-white px-3 py-2 object-contain sm:h-20" />
            </div>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{COMPANY.address}<br />{COMPANY.phone} · {COMPANY.email} · {COMPANY.web}<br />{COMPANY.ssm}</p>
          </div>
          <div className="rounded-lg bg-muted/60 px-3 py-2 sm:bg-transparent sm:p-0 sm:text-right">
            <h1 className="text-xl font-extrabold tracking-widest sm:text-2xl">{t.quoteHeading}</h1>
            <p className="flex justify-between gap-3 text-sm sm:block"><span>No:</span> <b>{no}</b></p>
            <p className="flex justify-between gap-3 text-sm sm:block"><span>{t.quoteDate}</span> <span>{quoteDateText(now, lang)}</span></p>
            <p className="flex justify-between gap-3 text-sm sm:block"><span>{t.quoteValidUntil}</span> <span>{quoteDateText(addDays(now, validity), lang)}</span></p>
          </div>
        </header>
        {(cust.name.trim() || cust.phone.trim()) && (
          <div className="mt-5 text-sm">
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">{t.quotePreparedFor}</p>
            {cust.name.trim() && <p className="font-semibold">{cust.name}</p>}
            {cust.phone.trim() && <p className="text-muted-foreground">{cust.phone}</p>}
          </div>
        )}
        {/* Phone: a stacked card instead of a 4-column table that has to squeeze or scroll. */}
        <div className="mt-6 sm:hidden print:hidden">
          <div className="rounded-xl border border-border/80 p-4">
            <p className="font-semibold">{line.item}</p>
            {specList}
            <div className="mt-3 flex items-baseline justify-between border-t border-dashed border-border pt-3 text-sm">
              <span className="tabular-nums text-muted-foreground">{line.qty} × {money(line.unitPrice)}</span>
              <span className="tabular-nums">{money(line.total)}</span>
            </div>
          </div>
          <div className="mt-2 flex items-center justify-between rounded-xl bg-brand px-4 py-3 text-brand-foreground">
            <span className="font-bold">{t.quoteTotal}</span>
            <span className="text-xl font-extrabold tabular-nums">{money(line.total)}</span>
          </div>
        </div>
        <div className="mt-6 hidden overflow-x-auto sm:block print:block">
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
                  {specList}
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
          {line.paymentNote && (
            <p className="mb-2 rounded-lg bg-red-600/10 px-3 py-2 text-xs font-bold text-red-700 dark:bg-red-500/15 dark:text-red-300 print:border print:border-red-600 print:bg-white print:text-red-700">
              • {line.paymentNote}
            </p>
          )}
          <p>• {t.quoteValidPrefix} {validity} {t.quoteValidSuffix}</p>
          <p>• {t.quoteExcl}</p>
          <p>• {t.quoteArtwork}</p>
          <div className="grid grid-cols-[2fr_1fr] gap-8 pt-14 text-[11px]">
            <div className="border-t border-foreground/40 pt-1">{t.quoteAcceptedBy}</div>
            <div className="border-t border-foreground/40 pt-1">{t.quoteAcceptDate}</div>
          </div>
          <p className="pt-6 text-center">{t.quoteThanks} {COMPANY.name}.</p>
        </footer>
        <div className="-mx-6 -mb-6 mt-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 rounded-b-2xl border-t-4 border-brand bg-neutral-950 px-6 py-3 text-xs text-white sm:-mx-10 sm:-mb-10 sm:px-10 print:m-0 print:mt-8 print:rounded-none print:[print-color-adjust:exact]">
          <span>{COMPANY.contacts.map((c) => `${c.phone} (${c.name})`).join('  ·  ')}</span>
          <span className="font-semibold text-brand">{COMPANY.web}</span>
        </div>
      </article>
    </main>
  )
}
