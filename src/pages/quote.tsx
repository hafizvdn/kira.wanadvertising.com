import { ArrowLeft, Download, Loader2, Printer, Share2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useI18n } from '@/lib/i18n-context'
import { usePrice } from '@/lib/price-context'
import { COMPANY, loadQuote, quoteNumber, quoteText, whatsappUrl } from '@/lib/quote'
import { buildQuotePdf, loadLogo, quotePdfName } from '@/lib/quote-pdf'
import { money } from '@/lib/units'

export default function QuotePage() {
  const { lang, t } = useI18n()
  const line = useMemo(loadQuote, [])
  const validity = usePrice('quote.validity_days', 14)
  const now = useMemo(() => new Date(), [])
  const no = useMemo(() => quoteNumber(now), [now])
  const [busy, setBusy] = useState<'share' | 'download' | null>(null)
  if (!line) {
    return (
      <main className="mx-auto max-w-xl px-4 py-16 text-center">
        <p className="mb-4 text-muted-foreground">{t.quoteNoQuote}</p>
        <Button asChild><a href="#/">{t.quoteGoCalc}</a></Button>
      </main>
    )
  }

  const makePdf = async () => new File([await buildQuotePdf(line, { no, date: now, validityDays: validity, lang, logo: await loadLogo() })], quotePdfName(no), { type: 'application/pdf' })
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
      <article className="rounded-2xl border border-border/80 bg-card p-6 text-card-foreground shadow-sm sm:p-10 print:rounded-none print:border-0 print:bg-white print:p-0 print:text-[#242424] print:shadow-none">
        <header className="flex flex-col gap-4 border-b-4 border-brand pb-5 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex items-center gap-3">
              <span className="grid size-14 shrink-0 place-items-center rounded-xl bg-black print:[print-color-adjust:exact]">
                <img src="/wan-logo.png" alt="" className="w-10" />
              </span>
              <div className="inline-block rounded-md bg-brand px-2 py-1 text-xl font-extrabold tracking-tight text-brand-foreground">{COMPANY.name}</div>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{COMPANY.address}<br />{COMPANY.phone} · {COMPANY.email} · {COMPANY.web}<br />{COMPANY.ssm}</p>
          </div>
          <div className="sm:text-right">
            <h1 className="text-2xl font-extrabold tracking-widest">{t.quoteHeading}</h1>
            <p className="text-sm">No: <b>{no}</b></p>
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
          {line.paymentNote && (
            <p className="mb-2 rounded-lg bg-red-600/10 px-3 py-2 text-xs font-bold text-red-700 dark:bg-red-500/15 dark:text-red-300 print:border print:border-red-600 print:bg-white print:text-red-700">
              • {line.paymentNote}
            </p>
          )}
          <p>• {t.quoteValidPrefix} {validity} {t.quoteValidSuffix}</p>
          <p>• {t.quoteExcl}</p>
          <p>• {t.quoteArtwork}</p>
          <p className="pt-6 text-center">{t.quoteThanks} {COMPANY.name}.</p>
        </footer>
      </article>
    </main>
  )
}
