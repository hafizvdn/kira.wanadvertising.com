import { Home } from 'lucide-react'
import { Fragment } from 'react'
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { useI18n } from '@/lib/i18n-context'
import { findEssentialProduct } from '@/lib/pricing/essentials'
import { getInkjetCategoryBySlug } from '@/lib/pricing/inkjet'
import type { Route } from '@/lib/router'

interface Crumb {
  label: string
  href?: string
}

export function AppBreadcrumb({ route, sub }: { route: Route; sub: string | null }) {
  const { lang, t } = useI18n()
  if (route === 'home') return null

  const crumbs: Crumb[] = []

  if (route === 'inkjet') {
    const cat = getInkjetCategoryBySlug(sub)
    if (cat?.live) {
      crumbs.push({ label: t.catInkjet, href: '#/inkjet' }, { label: cat.name })
    } else {
      crumbs.push({ label: t.catInkjet })
    }
  } else if (route === 'essentials') {
    const prod = findEssentialProduct(sub)
    if (prod) {
      crumbs.push({ label: t.catEssentials, href: '#/essentials' }, { label: prod.name[lang] })
    } else {
      crumbs.push({ label: t.catEssentials })
    }
  } else if (route === 'sticker') {
    crumbs.push({ label: t.catSticker })
  } else if (route === 'board') {
    crumbs.push({ label: t.catBoard })
  } else if (route === 'signboard') {
    crumbs.push({ label: t.catSignboard })
  } else if (route === 'quote') {
    crumbs.push({ label: t.quote })
  } else if (route === 'admin') {
    crumbs.push({ label: t.adminLink })
  }

  return (
    <div className="no-print mx-auto w-full max-w-6xl px-4 pt-3.5 sm:px-6 xl:max-w-[1380px] xl:px-8 2xl:max-w-[1760px]">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink href="#/" className="inline-flex items-center gap-1.5 font-medium">
              <Home className="size-3.5" />
              <span>{t.backHome}</span>
            </BreadcrumbLink>
          </BreadcrumbItem>

          {crumbs.map((c, i) => {
            const isLast = i === crumbs.length - 1
            return (
              <Fragment key={c.label}>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  {isLast || !c.href ? (
                    <BreadcrumbPage>{c.label}</BreadcrumbPage>
                  ) : (
                    <BreadcrumbLink href={c.href} className="font-medium">
                      {c.label}
                    </BreadcrumbLink>
                  )}
                </BreadcrumbItem>
              </Fragment>
            )
          })}
        </BreadcrumbList>
      </Breadcrumb>
    </div>
  )
}
