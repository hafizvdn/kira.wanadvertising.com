import { Flag, Layers, SignpostBig, Sticker } from 'lucide-react'

export const CALCULATORS = [
  {
    id: 'banner',
    name: 'Banner',
    icon: Flag,
    desc: 'Tarpaulin, bunting, mesh',
    rateKey: 'banner.tarpaulin',
    accent: {
      icon: 'bg-sky-500/12 text-sky-700 ring-sky-500/30 dark:bg-sky-400/15 dark:text-sky-300 dark:ring-sky-400/30',
      cardHover: 'group-hover:border-sky-500/70 dark:group-hover:border-sky-400/60',
      arrowHover: 'group-hover:border-sky-500 group-hover:bg-sky-500 group-hover:text-white dark:group-hover:border-sky-400 dark:group-hover:bg-sky-400 dark:group-hover:text-slate-950',
      rate: 'text-sky-700 dark:text-sky-300',
      tabActive: 'data-[state=active]:bg-sky-500 data-[state=active]:text-white dark:data-[state=active]:bg-sky-400 dark:data-[state=active]:text-slate-950',
    },
  },
  {
    id: 'sticker',
    name: 'Sticker',
    icon: Sticker,
    desc: 'Roll 50″ · print 48″',
    rateKey: 'sticker.white',
    accent: {
      icon: 'bg-cream text-cream-foreground ring-brand/40 dark:ring-brand/25',
      cardHover: 'group-hover:border-brand/80',
      arrowHover: 'group-hover:border-brand group-hover:bg-brand group-hover:text-brand-foreground',
      rate: 'text-cream-foreground',
      tabActive: 'data-[state=active]:bg-brand data-[state=active]:text-brand-foreground dark:data-[state=active]:bg-brand dark:data-[state=active]:text-brand-foreground',
    },
  },
  {
    id: 'board',
    name: 'Board',
    icon: Layers,
    desc: '48 × 96″ board nesting',
    rateKey: 'board.acrylic.3',
    accent: {
      icon: 'bg-emerald-500/12 text-emerald-700 ring-emerald-500/30 dark:bg-emerald-400/15 dark:text-emerald-300 dark:ring-emerald-400/30',
      cardHover: 'group-hover:border-emerald-500/70 dark:group-hover:border-emerald-400/60',
      arrowHover: 'group-hover:border-emerald-500 group-hover:bg-emerald-500 group-hover:text-white dark:group-hover:border-emerald-400 dark:group-hover:bg-emerald-400 dark:group-hover:text-slate-950',
      rate: 'text-emerald-700 dark:text-emerald-300',
      tabActive: 'data-[state=active]:bg-emerald-500 data-[state=active]:text-white dark:data-[state=active]:bg-emerald-400 dark:data-[state=active]:text-slate-950',
    },
  },
  {
    id: 'signboard',
    name: 'Signboard',
    icon: SignpostBig,
    desc: 'Standard, lightboard, road, 2D LED',
    rateKey: 'signboard.lightbox_uv_package',
    accent: {
      icon: 'bg-rose-500/12 text-rose-700 ring-rose-500/30 dark:bg-rose-400/15 dark:text-rose-300 dark:ring-rose-400/30',
      cardHover: 'group-hover:border-rose-500/70 dark:group-hover:border-rose-400/60',
      arrowHover: 'group-hover:border-rose-500 group-hover:bg-rose-500 group-hover:text-white dark:group-hover:border-rose-400 dark:group-hover:bg-rose-400 dark:group-hover:text-slate-950',
      rate: 'text-rose-700 dark:text-rose-300',
      tabActive: 'data-[state=active]:bg-rose-500 data-[state=active]:text-white dark:data-[state=active]:bg-rose-400 dark:data-[state=active]:text-slate-950',
    },
  },
] as const
