import { parseRateInput, rowFullKey, type AdminRow } from './admin'
import { BOARD_THICKNESS } from './pricing/board'

export type AdminCategoryId = 'banner' | 'sticker' | 'board' | 'signboard' | 'essentials' | 'quote'

export interface AdminCatalogItem {
  id: string
  calculator: AdminCategoryId
  key: string
  sheetLabel: string
  title: { en: string; ms: string }
  desc: { en: string; ms: string }
  unit: string
  integer?: boolean
  /** Excluded from headline filled/total progress badge (e.g. Business Card v95 fallback). */
  fallbackOnly?: boolean
}

export interface AdminDraftRow extends AdminRow {
  rateText: string
  /** True when this row came from the Google Sheet (exists on server). */
  inSheet: boolean
  /** True when the user explicitly added a custom row not in the built-in catalog. */
  isCustomNew?: boolean
}

export const BOARD_MATRIX_MATERIALS = [
  { key: 'acrylic', name: 'Acrylic' },
  { key: 'high_impact', name: 'High Impact' },
  { key: 'pvc', name: 'PVC Board' },
  { key: 'acp', name: 'ACP' },
] as const

export const BOARD_MATRIX_THICKNESS = BOARD_THICKNESS

const STATIC_CATALOG: AdminCatalogItem[] = [
  // Banner
  {
    id: 'banner.tarpaulin', calculator: 'banner', key: 'tarpaulin', sheetLabel: 'Tarpaulin (RM/sqft)',
    title: { en: 'Tarpaulin', ms: 'Tarpaulin' }, desc: { en: 'Standard outdoor vinyl banner', ms: 'Banner luar biasa (kalis air)' }, unit: 'RM/sqft',
  },
  {
    id: 'banner.bunting', calculator: 'banner', key: 'bunting', sheetLabel: 'Bunting (RM/sqft)',
    title: { en: 'Bunting', ms: 'Bunting' }, desc: { en: 'Vertical hanging / stand display', ms: 'Bunting menegak / stand' }, unit: 'RM/sqft',
  },
  {
    id: 'banner.mesh', calculator: 'banner', key: 'mesh', sheetLabel: 'Mesh Banner (RM/sqft)',
    title: { en: 'Mesh Banner', ms: 'Mesh Banner' }, desc: { en: 'Wind-through perforated banner', ms: 'Banner berlubang tahan angin' }, unit: 'RM/sqft',
  },
  {
    id: 'banner.finish.eyelet', calculator: 'banner', key: 'finish.eyelet', sheetLabel: 'Eyelet charge per piece (RM)',
    title: { en: 'Eyelet', ms: 'Eyelet' }, desc: { en: 'Corner metal rings', ms: 'Lubang cincin bucu' }, unit: 'RM/pc',
  },
  {
    id: 'banner.finish.rope', calculator: 'banner', key: 'finish.rope', sheetLabel: 'Rope charge per piece (RM)',
    title: { en: 'Rope', ms: 'Tali (Rope)' }, desc: { en: 'Hanging rope included', ms: 'Termasuk tali gantung' }, unit: 'RM/pc',
  },
  {
    id: 'banner.finish.pole_pocket', calculator: 'banner', key: 'finish.pole_pocket', sheetLabel: 'Pole pocket charge per piece (RM)',
    title: { en: 'Pole Pocket', ms: 'Poket Kayu' }, desc: { en: 'Top & bottom sleeve', ms: 'Poket atas & bawah' }, unit: 'RM/pc',
  },
  {
    id: 'banner.minimum', calculator: 'banner', key: 'minimum', sheetLabel: 'Minimum charge per piece (RM)',
    title: { en: 'Min Charge / Piece', ms: 'Minimum / Keping' }, desc: { en: 'Floor price for very small banners', ms: 'Harga lantai untuk banner kecil' }, unit: 'RM',
  },

  // Sticker
  {
    id: 'sticker.white', calculator: 'sticker', key: 'white', sheetLabel: 'White sticker (RM/sqft)',
    title: { en: 'White Sticker', ms: 'White Sticker' }, desc: { en: 'Standard print run', ms: 'Cetakan biasa' }, unit: 'RM/sqft',
  },
  {
    id: 'sticker.transparent', calculator: 'sticker', key: 'transparent', sheetLabel: 'Transparent sticker (RM/sqft)',
    title: { en: 'Transparent', ms: 'Transparent' }, desc: { en: 'Clear adhesive film', ms: 'Pelekat lutsinar' }, unit: 'RM/sqft',
  },
  {
    id: 'sticker.mirror', calculator: 'sticker', key: 'mirror', sheetLabel: 'Mirrorkote sticker (RM/sqft)',
    title: { en: 'Mirrorkote', ms: 'Mirrorkote' }, desc: { en: 'Gloss paper label', ms: 'Pelekat kertas berkilat' }, unit: 'RM/sqft',
  },
  {
    id: 'sticker.vinyl', calculator: 'sticker', key: 'vinyl', sheetLabel: 'Vinyl sticker (RM/sqft)',
    title: { en: 'Vinyl Sticker', ms: 'Vinyl Sticker' }, desc: { en: 'Waterproof outdoor vinyl', ms: 'Vinyl kalis air' }, unit: 'RM/sqft',
  },
  {
    id: 'sticker.white_short', calculator: 'sticker', key: 'white_short', sheetLabel: 'White sticker short run (RM/sqft)',
    title: { en: 'White Sticker (Short Run)', ms: 'White Sticker (Larian Pendek)' }, desc: { en: 'Used when roll length <= short-run limit', ms: 'Digunakan bila panjang gulungan <= had' }, unit: 'RM/sqft',
  },
  {
    id: 'sticker.short_run_max_in', calculator: 'sticker', key: 'short_run_max_in', sheetLabel: 'Short run max length (inch)',
    title: { en: 'Short Run Max Length', ms: 'Had Larian Pendek' }, desc: { en: 'Cutoff roll length in inches', ms: 'Panjang gulungan dalam inci' }, unit: 'inch', integer: true,
  },
  {
    id: 'sticker.minimum', calculator: 'sticker', key: 'minimum', sheetLabel: 'Minimum charge (RM)',
    title: { en: 'Min Order Charge', ms: 'Caj Minimum Tempahan' }, desc: { en: 'Minimum RM per sticker job', ms: 'Minimum RM setiap tempahan' }, unit: 'RM',
  },

  // Board UV add-on (Board 4×9 thickness matrix generated below)
  {
    id: 'board.uv', calculator: 'board', key: 'uv', sheetLabel: 'UV printed sticker on board (RM/sqft)',
    title: { en: 'UV Printed Sticker on Board', ms: 'UV Printed Sticker atas Board' },
    desc: { en: 'Added on top of the board rate below whenever UV finish is chosen.', ms: 'Ditambah atas kadar board di bawah bila kemasan UV dipilih.' },
    unit: 'RM/sqft',
  },

  // Signboard
  {
    id: 'signboard.base.acp', calculator: 'signboard', key: 'base.acp', sheetLabel: 'ACP Board (RM/sqft)',
    title: { en: 'ACP Board', ms: 'ACP Board' }, desc: { en: 'Aluminium Composite Panel', ms: 'Aluminium Composite Panel' }, unit: 'RM/sqft',
  },
  {
    id: 'signboard.base.metal', calculator: 'signboard', key: 'base.metal', sheetLabel: 'Metal Sheet (RM/sqft)',
    title: { en: 'Metal Sheet', ms: 'Metal Sheet' }, desc: { en: 'Painted / galvanized metal', ms: 'Kepingan logam / besi' }, unit: 'RM/sqft',
  },
  {
    id: 'signboard.base.acrylic', calculator: 'signboard', key: 'base.acrylic', sheetLabel: 'Acrylic Board (RM/sqft)',
    title: { en: 'Acrylic Board', ms: 'Acrylic Board' }, desc: { en: 'Rigid acrylic panel', ms: 'Papan akrilik' }, unit: 'RM/sqft',
  },
  {
    id: 'signboard.base.pvc', calculator: 'signboard', key: 'base.pvc', sheetLabel: 'PVC Foam Board (RM/sqft)',
    title: { en: 'PVC Foam Board', ms: 'PVC Foam Board' }, desc: { en: 'Lightweight indoor/outdoor PVC', ms: 'Papan PVC ringan' }, unit: 'RM/sqft',
  },
  {
    id: 'signboard.base.tarpaulin', calculator: 'signboard', key: 'base.tarpaulin', sheetLabel: 'Tarpaulin (RM/sqft)',
    title: { en: 'Tarpaulin', ms: 'Tarpaulin' }, desc: { en: 'Tensioned tarpaulin frame', ms: 'Bingkai tarpaulin' }, unit: 'RM/sqft',
  },
  {
    id: 'signboard.base.polycarbonate', calculator: 'signboard', key: 'base.polycarbonate', sheetLabel: 'Polycarbonate (RM/sqft)',
    title: { en: 'Polycarbonate', ms: 'Polycarbonate' }, desc: { en: 'Translucent polycarbonate sheet', ms: 'Papan polikarbonat' }, unit: 'RM/sqft',
  },
  {
    id: 'signboard.base.poly_lightbox', calculator: 'signboard', key: 'base.poly_lightbox', sheetLabel: 'Polycarbonate Lightbox 6mm (RM/sqft)',
    title: { en: 'Polycarbonate Lightbox 6mm', ms: 'Polycarbonate Lightbox 6mm' }, desc: { en: 'For Lightboard Plain / Colored Vinyl', ms: 'Untuk Lightboard Plain / Vinyl' }, unit: 'RM/sqft',
  },
  {
    id: 'signboard.lightbox_uv_package', calculator: 'signboard', key: 'lightbox_uv_package', sheetLabel: 'Lightboard UV 1200dpi package (RM/sqft)',
    title: { en: 'Lightboard UV 1200dpi Package', ms: 'Pakej Lightboard UV 1200dpi' }, desc: { en: 'All-in rate (frame & LED included)', ms: 'Pakej lengkap (bingkai & lampu)' }, unit: 'RM/sqft',
  },
  {
    id: 'signboard.minimum', calculator: 'signboard', key: 'minimum', sheetLabel: 'Minimum charge per unit (RM)',
    title: { en: 'Minimum Charge / Unit', ms: 'Caj Minimum / Unit' }, desc: { en: 'Floor price per signboard', ms: 'Harga lantai setiap papan tanda' }, unit: 'RM',
  },

  // Business Essentials
  {
    id: 'essentials.arch_file', calculator: 'essentials', key: 'arch_file', sheetLabel: 'Arch File (RM/pc)',
    title: { en: 'Arch File', ms: 'Arch File' }, desc: { en: 'Hardcover lever arch file', ms: 'Fail keras pejabat' }, unit: 'RM/pc',
  },
  {
    id: 'essentials.bill_book', calculator: 'essentials', key: 'bill_book', sheetLabel: 'Bill Book (RM/book)',
    title: { en: 'Bill Book', ms: 'Bill Book' }, desc: { en: 'NCR receipt / invoice book', ms: 'Buku bil / resit NCR' }, unit: 'RM/book',
  },
  {
    id: 'essentials.envelope', calculator: 'essentials', key: 'envelope', sheetLabel: 'Envelope (RM/pc)',
    title: { en: 'Envelope', ms: 'Sampul Surat (Envelope)' }, desc: { en: 'Custom printed envelope', ms: 'Sampul surat bercetak' }, unit: 'RM/pc',
  },
  {
    id: 'essentials.folder', calculator: 'essentials', key: 'folder', sheetLabel: 'Folder (RM/pc)',
    title: { en: 'Folder', ms: 'Folder' }, desc: { en: 'Presentation pocket folder', ms: 'Folder poket pembentangan' }, unit: 'RM/pc',
  },
  {
    id: 'essentials.hardcover_menu', calculator: 'essentials', key: 'hardcover_menu', sheetLabel: 'Hard Cover Menu (RM/pc)',
    title: { en: 'Hard Cover Menu', ms: 'Hard Cover Menu' }, desc: { en: 'Restaurant hardcover menu', ms: 'Menu kulit keras restoran' }, unit: 'RM/pc',
  },
  {
    id: 'essentials.minimum', calculator: 'essentials', key: 'minimum', sheetLabel: 'Business Essentials minimum charge (RM)',
    title: { en: 'Minimum Charge', ms: 'Caj Minimum' }, desc: { en: 'Applies to Essentials orders', ms: 'Untuk tempahan Essentials' }, unit: 'RM',
  },
  {
    id: 'essentials.business_card', calculator: 'essentials', key: 'business_card', sheetLabel: 'Business Card (RM/box)',
    title: { en: 'Business Card (Fallback)', ms: 'Business Card (Sandaran)' },
    desc: { en: 'Built-in v95 supplier tables are active; fallback only.', ms: 'Jadual kos pembekal v95 aktif; sandaran sahaja.' },
    unit: 'RM/box', fallbackOnly: true,
  },

  // Quote
  {
    id: 'quote.validity_days', calculator: 'quote', key: 'validity_days', sheetLabel: 'Quotation validity (days)',
    title: { en: 'Quotation Validity', ms: 'Tempoh Sah Sebut Harga' }, desc: { en: 'Shown on WhatsApp & PDF quotes', ms: 'Dipaparkan dalam WhatsApp & PDF' }, unit: 'days', integer: true,
  },
]

const BOARD_MATRIX_CATALOG: AdminCatalogItem[] = BOARD_MATRIX_MATERIALS.flatMap((m) =>
  BOARD_MATRIX_THICKNESS.map((mm) => ({
    id: `board.${m.key}.${mm}`,
    calculator: 'board' as const,
    key: `${m.key}.${mm}`,
    sheetLabel: `${m.name} ${mm}mm (RM/sqft)`,
    title: { en: `${m.name} ${mm}mm`, ms: `${m.name} ${mm}mm` },
    desc: { en: 'Board rate per sqft', ms: 'Kadar papan per sqft' },
    unit: 'RM/sqft',
  })),
)

export const ADMIN_CATALOG: readonly AdminCatalogItem[] = [...STATIC_CATALOG, ...BOARD_MATRIX_CATALOG]

export const ADMIN_CATALOG_BY_ID: ReadonlyMap<string, AdminCatalogItem> = new Map(
  ADMIN_CATALOG.map((item) => [item.id, item]),
)

export function catalogItemsFor(category: AdminCategoryId, includeFallback = false): AdminCatalogItem[] {
  return ADMIN_CATALOG.filter((item) => item.calculator === category && (includeFallback || !item.fallbackOnly))
}

/**
 * Merges live Google Sheet rows with the known calculator catalog so every product is ready to edit,
 * while preserving any unknown/extra rows from the Sheet untouched.
 */
export function buildAdminDraft(sheetRows: AdminRow[]): AdminDraftRow[] {
  const byId = new Map<string, AdminRow>()
  for (const row of sheetRows) {
    const id = rowFullKey(row)
    if (id) byId.set(id, row)
  }

  const out: AdminDraftRow[] = []
  const seen = new Set<string>()

  for (const item of ADMIN_CATALOG) {
    seen.add(item.id)
    const existing = byId.get(item.id)
    if (existing) {
      out.push({
        ...existing,
        rateText: existing.rate === null ? '' : String(existing.rate),
        inSheet: true,
      })
    } else {
      out.push({
        calculator: item.calculator,
        key: item.key,
        label: item.sheetLabel,
        rate: null,
        rateText: '',
        note: '',
        inSheet: false,
      })
    }
  }

  // Keep any extra/custom Sheet rows not in our built-in catalog so nothing is ever lost.
  for (const row of sheetRows) {
    const id = rowFullKey(row)
    if (!id || seen.has(id)) continue
    seen.add(id)
    out.push({
      ...row,
      rateText: row.rate === null ? '' : String(row.rate),
      inSheet: true,
    })
  }

  return out
}

/**
 * Returns only rows that genuinely need to be written to Google Sheet:
 * - Existing Sheet rows whose rate, label, or note changed
 * - Catalog slots not yet in Sheet ONLY if the user typed a rate or note
 * - Explicitly added custom rows
 */
export function diffAdminDraft(originalRows: AdminRow[], draftRows: AdminDraftRow[]): AdminRow[] {
  const origById = new Map(originalRows.map((r) => [rowFullKey(r), r]))
  const changed: AdminRow[] = []

  for (const row of draftRows) {
    const id = rowFullKey(row)
    if (!id) continue
    const prev = origById.get(id)
    const clean: AdminRow = {
      calculator: row.calculator,
      key: row.key,
      label: row.label,
      rate: row.rate,
      note: row.note,
    }
    if (!prev) {
      if (row.isCustomNew || row.rate !== null || row.note.trim() !== '') {
        changed.push(clean)
      }
      continue
    }
    if (prev.rate !== row.rate || prev.label !== row.label || prev.note !== row.note) {
      changed.push(clean)
    }
  }

  return changed
}

/** Returns IDs of draft rows whose rateText is non-empty and invalid (negative or NaN). */
export function findInvalidDraftIds(draftRows: AdminDraftRow[]): Set<string> {
  const invalid = new Set<string>()
  for (const row of draftRows) {
    if (!parseRateInput(row.rateText).valid) {
      invalid.add(rowFullKey(row))
    }
  }
  return invalid
}
