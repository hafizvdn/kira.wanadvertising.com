import { Copy, MessageCircle, Printer } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { useI18n } from '@/lib/i18n-context'
import { usePrice } from '@/lib/price-context'
import { quoteText, saveQuote, whatsappUrl, type QuoteLine } from '@/lib/quote'
import { go } from '@/lib/router'

export function QuoteActions({ line }: { line: QuoteLine | null }) {
  const { lang, t } = useI18n()
  const validity = usePrice('quote.validity_days', 14)
  const text = line ? quoteText(line, validity, lang) : ''
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); toast.success(t.copiedToast) }
    catch { window.prompt(t.copy + ':', text) }
  }
  const cls = 'h-12 flex-1 text-sm font-semibold lg:h-11'
  const outlineCls = cls + ' bg-card text-foreground dark:border-border dark:bg-background dark:hover:bg-muted'
  return (
    <div className="flex gap-2">
      <Button variant="outline" className={outlineCls} disabled={!line} onClick={copy}><Copy /> {t.copy}</Button>
      <Button className={cls + ' bg-[#25D366] text-white hover:bg-[#1ebe5b]'} disabled={!line} onClick={() => window.open(whatsappUrl(text), '_blank')}>
        <MessageCircle /> {t.whatsapp}
      </Button>
      <Button variant="outline" className={outlineCls} disabled={!line} onClick={() => { if (line) { saveQuote(line); go('quote') } }}>
        <Printer /> {t.quote}
      </Button>
    </div>
  )
}
