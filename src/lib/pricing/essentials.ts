import type { Lang } from '../i18n'

export type EssentialProductId =
  | 'arch_file'
  | 'bill_book'
  | 'business_card'
  | 'envelope'
  | 'folder'
  | 'hardcover_menu'

export interface BilingualText {
  en: string
  ms: string
}

export interface EssentialOption {
  id: string
  label: BilingualText
}

export interface EssentialField {
  key: string
  label: BilingualText
  cols?: 2 | 3
  options: readonly EssentialOption[]
  defaultValue: string
}

export interface EssentialProduct {
  id: EssentialProductId
  rateKey: string
  color: 'violet' | 'sky' | 'amber' | 'emerald' | 'indigo' | 'rose'
  name: BilingualText
  shortName: BilingualText
  desc: BilingualText
  unit: BilingualText
  defaultQty: number
  qtyStep: number
  qtyPresets: readonly number[]
  rateStep: number
  fields: readonly EssentialField[]
}

export const ESSENTIAL_PRODUCTS: readonly EssentialProduct[] = [
  {
    id: 'arch_file',
    rateKey: 'essentials.arch_file',
    color: 'violet',
    name: { en: 'Arch File', ms: 'Fail Arkib (Arch File)' },
    shortName: { en: 'Arch File', ms: 'Fail Arkib' },
    desc: { en: 'Custom printed lever arch file with spine & lamination', ms: 'Fail arkib cetakan khas dengan tulang & laminasi' },
    unit: { en: 'pcs', ms: 'unit' },
    defaultQty: 50,
    qtyStep: 10,
    qtyPresets: [20, 50, 100, 200, 500],
    rateStep: 1,
    fields: [
      {
        key: 'spine',
        label: { en: 'Spine width', ms: 'Lebar tulang (spine)' },
        cols: 2,
        defaultValue: '3in',
        options: [
          { id: '2in', label: { en: '2 inch', ms: '2 inci' } },
          { id: '3in', label: { en: '3 inch', ms: '3 inci' } },
        ],
      },
      {
        key: 'lam',
        label: { en: 'Lamination', ms: 'Laminasi' },
        cols: 2,
        defaultValue: 'matte',
        options: [
          { id: 'gloss', label: { en: 'Gloss', ms: 'Berkilat (Gloss)' } },
          { id: 'matte', label: { en: 'Matte', ms: 'Matte' } },
        ],
      },
      {
        key: 'inner',
        label: { en: 'Inner print', ms: 'Cetakan dalam' },
        cols: 2,
        defaultValue: 'plain',
        options: [
          { id: 'plain', label: { en: 'Plain White', ms: 'Putih Kosong' } },
          { id: 'printed', label: { en: 'Full Print', ms: 'Cetakan Penuh' } },
        ],
      },
    ],
  },
  {
    id: 'bill_book',
    rateKey: 'essentials.bill_book',
    color: 'sky',
    name: { en: 'Bill Book', ms: 'Buku Bil / Resit' },
    shortName: { en: 'Bill Book', ms: 'Buku Bil' },
    desc: { en: 'NCR carbonless 2-ply / 3-ply receipt & invoice books', ms: 'Buku bil NCR tanpa karbon 2-lapis / 3-lapis & nombor siri' },
    unit: { en: 'books', ms: 'buku' },
    defaultQty: 20,
    qtyStep: 5,
    qtyPresets: [10, 20, 50, 100],
    rateStep: 1,
    fields: [
      {
        key: 'size',
        label: { en: 'Book size', ms: 'Saiz buku' },
        cols: 3,
        defaultValue: 'a5',
        options: [
          { id: 'a4', label: { en: 'A4', ms: 'A4' } },
          { id: 'a5', label: { en: 'A5', ms: 'A5' } },
          { id: 'a6', label: { en: 'A6', ms: 'A6' } },
        ],
      },
      {
        key: 'ply',
        label: { en: 'NCR ply', ms: 'Lapisan NCR' },
        cols: 2,
        defaultValue: '2ply',
        options: [
          { id: '2ply', label: { en: '2-Ply', ms: '2-Lapis' } },
          { id: '3ply', label: { en: '3-Ply', ms: '3-Lapis' } },
        ],
      },
      {
        key: 'sets',
        label: { en: 'Sets / book', ms: 'Set / buku' },
        cols: 2,
        defaultValue: '50',
        options: [
          { id: '50', label: { en: '50 sets', ms: '50 set' } },
          { id: '100', label: { en: '100 sets', ms: '100 set' } },
        ],
      },
      {
        key: 'num',
        label: { en: 'Numbering & perforation', ms: 'Nombor siri & garis koyak' },
        cols: 2,
        defaultValue: 'yes',
        options: [
          { id: 'yes', label: { en: 'Included', ms: 'Termasuk' } },
          { id: 'no', label: { en: 'None', ms: 'Tiada' } },
        ],
      },
    ],
  },
  {
    id: 'business_card',
    rateKey: 'essentials.business_card',
    color: 'amber',
    name: { en: 'Business Card', ms: 'Kad Perniagaan' },
    shortName: { en: 'Business Card', ms: 'Kad Bisnes' },
    desc: { en: 'Art card 260–310gsm, matte/gloss, spot UV & rounded corners', ms: 'Art card 260–310gsm, matte/gloss, spot UV & bucu bulat' },
    unit: { en: 'boxes', ms: 'kotak' },
    defaultQty: 3,
    qtyStep: 1,
    qtyPresets: [1, 2, 3, 5, 10],
    rateStep: 5,
    fields: [
      {
        key: 'paper',
        label: { en: 'Card material', ms: 'Jenis kertas' },
        cols: 3,
        defaultValue: '260',
        options: [
          { id: '260', label: { en: 'Art 260gsm', ms: 'Art 260gsm' } },
          { id: '310', label: { en: 'Art 310gsm', ms: 'Art 310gsm' } },
          { id: 'ivory', label: { en: 'Ivory 250gsm', ms: 'Ivory 250gsm' } },
        ],
      },
      {
        key: 'sides',
        label: { en: 'Print sides', ms: 'Muka cetakan' },
        cols: 2,
        defaultValue: '2s',
        options: [
          { id: '1s', label: { en: '1 Side', ms: '1 Muka' } },
          { id: '2s', label: { en: '2 Sides', ms: '2 Muka' } },
        ],
      },
      {
        key: 'finish',
        label: { en: 'Finishing', ms: 'Kemasan' },
        cols: 2,
        defaultValue: 'matte',
        options: [
          { id: 'none', label: { en: 'Standard', ms: 'Biasa' } },
          { id: 'matte', label: { en: 'Matte Lam', ms: 'Laminasi Matte' } },
          { id: 'spotuv', label: { en: 'Matte + Spot UV', ms: 'Matte + Spot UV' } },
          { id: 'round', label: { en: 'Rounded Corners', ms: 'Bucu Bulat' } },
        ],
      },
    ],
  },
  {
    id: 'envelope',
    rateKey: 'essentials.envelope',
    color: 'emerald',
    name: { en: 'Envelope', ms: 'Sampul Surat' },
    shortName: { en: 'Envelope', ms: 'Sampul Surat' },
    desc: { en: 'DL, C5, C4 custom printed corporate envelopes', ms: 'Sampul surat korporat DL, C5, C4 bercetak logo' },
    unit: { en: 'pcs', ms: 'kpg' },
    defaultQty: 500,
    qtyStep: 100,
    qtyPresets: [100, 300, 500, 1000, 2000],
    rateStep: 0.05,
    fields: [
      {
        key: 'size',
        label: { en: 'Envelope size', ms: 'Saiz sampul' },
        cols: 3,
        defaultValue: 'dl',
        options: [
          { id: 'dl', label: { en: 'DL (4.5×9.5″)', ms: 'DL (4.5×9.5″)' } },
          { id: 'c5', label: { en: 'C5 (A5)', ms: 'C5 (A5)' } },
          { id: 'c4', label: { en: 'C4 (A4)', ms: 'C4 (A4)' } },
        ],
      },
      {
        key: 'window',
        label: { en: 'Window type', ms: 'Jenis tingkap' },
        cols: 2,
        defaultValue: 'no',
        options: [
          { id: 'no', label: { en: 'Non-Window', ms: 'Tanpa Tingkap' } },
          { id: 'yes', label: { en: 'With Window', ms: 'Bertingkap' } },
        ],
      },
      {
        key: 'color',
        label: { en: 'Print colour', ms: 'Warna cetakan' },
        cols: 2,
        defaultValue: 'full',
        options: [
          { id: '1c', label: { en: '1 Colour', ms: '1 Warna' } },
          { id: 'full', label: { en: 'Full Colour', ms: 'Warna Penuh' } },
        ],
      },
    ],
  },
  {
    id: 'folder',
    rateKey: 'essentials.folder',
    color: 'indigo',
    name: { en: 'Folder', ms: 'Folder Korporat' },
    shortName: { en: 'Folder', ms: 'Folder' },
    desc: { en: 'A4 corporate presentation folder with pocket & card slit', ms: 'Folder pembentangan A4 berpoket & slot kad bisnes' },
    unit: { en: 'pcs', ms: 'unit' },
    defaultQty: 100,
    qtyStep: 50,
    qtyPresets: [50, 100, 200, 500, 1000],
    rateStep: 0.5,
    fields: [
      {
        key: 'pocket',
        label: { en: 'Pocket style', ms: 'Jenis poket' },
        cols: 2,
        defaultValue: '1p',
        options: [
          { id: '1p', label: { en: '1 Pocket + Card Slit', ms: '1 Poket + Slot Kad' } },
          { id: '2p', label: { en: '2 Pockets', ms: '2 Poket' } },
        ],
      },
      {
        key: 'sides',
        label: { en: 'Print sides', ms: 'Muka cetakan' },
        cols: 2,
        defaultValue: '1s',
        options: [
          { id: '1s', label: { en: 'Outside Only', ms: 'Luar Sahaja' } },
          { id: '2s', label: { en: 'Outside + Inside', ms: 'Luar & Dalam' } },
        ],
      },
      {
        key: 'lam',
        label: { en: 'Lamination', ms: 'Laminasi' },
        cols: 2,
        defaultValue: 'matte',
        options: [
          { id: 'matte', label: { en: 'Matte Lam', ms: 'Laminasi Matte' } },
          { id: 'gloss', label: { en: 'Gloss Lam', ms: 'Laminasi Gloss' } },
        ],
      },
    ],
  },
  {
    id: 'hardcover_menu',
    rateKey: 'essentials.hardcover_menu',
    color: 'rose',
    name: { en: 'Hard Cover Menu', ms: 'Menu Kulit Keras' },
    shortName: { en: 'Hard Cover Menu', ms: 'Menu Kulit Keras' },
    desc: { en: 'Restaurant hardcover menu with binding & laminated inner pages', ms: 'Menu restoran kulit keras dengan jilidan & helaian berlamina' },
    unit: { en: 'pcs', ms: 'buku' },
    defaultQty: 15,
    qtyStep: 5,
    qtyPresets: [5, 10, 15, 25, 50],
    rateStep: 2,
    fields: [
      {
        key: 'size',
        label: { en: 'Menu size', ms: 'Saiz menu' },
        cols: 3,
        defaultValue: 'a4',
        options: [
          { id: 'a4', label: { en: 'A4', ms: 'A4' } },
          { id: 'a5', label: { en: 'A5', ms: 'A5' } },
          { id: 'slim', label: { en: 'Long / Slim', ms: 'Panjang / Slim' } },
        ],
      },
      {
        key: 'bind',
        label: { en: 'Binding type', ms: 'Jenis jilidan' },
        cols: 3,
        defaultValue: 'screw',
        options: [
          { id: 'screw', label: { en: 'Screw Post', ms: 'Skru (Screw)' } },
          { id: 'wire', label: { en: 'Wire-O', ms: 'Wire-O' } },
          { id: 'book', label: { en: 'Book Bind', ms: 'Jilid Buku' } },
        ],
      },
      {
        key: 'pages',
        label: { en: 'Inner pages', ms: 'Muka surat dalam' },
        cols: 2,
        defaultValue: '8p',
        options: [
          { id: '8p', label: { en: '8 pages', ms: '8 muka surat' } },
          { id: '12p', label: { en: '12 pages', ms: '12 muka surat' } },
          { id: '16p', label: { en: '16 pages', ms: '16 muka surat' } },
          { id: '20p', label: { en: '20 pages', ms: '20 muka surat' } },
        ],
      },
      {
        key: 'lam',
        label: { en: 'Cover lamination', ms: 'Laminasi kulit' },
        cols: 2,
        defaultValue: 'matte',
        options: [
          { id: 'matte', label: { en: 'Matte', ms: 'Matte' } },
          { id: 'gloss', label: { en: 'Gloss', ms: 'Berkilat (Gloss)' } },
        ],
      },
    ],
  },
] as const

export function findEssentialProduct(id: string | null | undefined): EssentialProduct | null {
  if (!id) return null
  return ESSENTIAL_PRODUCTS.find((p) => p.id === id) ?? null
}

export function defaultOptionsFor(product: EssentialProduct): Record<string, string> {
  const out: Record<string, string> = {}
  for (const f of product.fields) out[f.key] = f.defaultValue
  return out
}

export function formatEssentialSpecs(
  product: EssentialProduct,
  opts: Record<string, string>,
  lang: Lang,
): string[] {
  return product.fields.map((f) => {
    const val = opts[f.key] ?? f.defaultValue
    const match = f.options.find((o) => o.id === val) ?? f.options[0]
    return `${f.label[lang]}: ${match.label[lang]}`
  })
}

export interface EssentialInput {
  qty: number
  unitRate: number | null
  addon: number
  minimum: number
}

export interface EssentialResult {
  valid: boolean
  priced: boolean
  subtotal: number
  total: number
  pricePerUnit: number
  minApplied: boolean
}

export function calcEssentials(i: EssentialInput): EssentialResult {
  const valid = Number.isInteger(i.qty) && i.qty >= 1 && Number.isFinite(i.addon) && i.addon >= 0 && Number.isFinite(i.minimum) && i.minimum >= 0
  if (!valid) return { valid: false, priced: false, subtotal: 0, total: 0, pricePerUnit: 0, minApplied: false }
  if (i.unitRate === null || !Number.isFinite(i.unitRate) || i.unitRate < 0) {
    return { valid: true, priced: false, subtotal: 0, total: 0, pricePerUnit: 0, minApplied: false }
  }
  const subtotal = i.qty * i.unitRate + i.addon
  const total = Math.max(subtotal, i.minimum)
  return {
    valid: true,
    priced: true,
    subtotal,
    total,
    pricePerUnit: total / i.qty,
    minApplied: i.minimum > 0 && subtotal < i.minimum,
  }
}
