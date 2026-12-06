import type { Lang } from '@/lib/i18n'
import type { EssentialProduct } from '@/lib/pricing/essentials'

interface Props {
  product: EssentialProduct
  opts: Record<string, string>
  qty: number
  lang: Lang
  expanded?: boolean
}

export function EssentialProductPreview({ product, opts, qty, lang, expanded }: Props) {
  const cls = expanded ? 'mx-auto block h-auto max-h-[70vh] w-full max-w-[540px]' : 'mx-auto block h-auto max-h-[38vh] w-full max-w-[380px]'
  const caption = product.fields
    .map((f) => {
      const val = opts[f.key] ?? f.defaultValue
      return (f.options.find((o) => o.id === val) ?? f.options[0]).label[lang]
    })
    .join(' · ')

  let graphic: React.ReactNode = null

  if (product.id === 'arch_file') {
    const is3 = (opts.spine ?? '3in') === '3in'
    const isGloss = opts.lam === 'gloss'
    const isFullIn = opts.inner === 'printed'
    const spineW = is3 ? 52 : 36
    const spineX = 112 - spineW / 2
    const coverX = spineX + spineW
    graphic = (
      <svg viewBox="0 0 360 220" className={cls} role="img" aria-label={product.name[lang]}>
        <defs>
          <linearGradient id="af-gloss" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.38" />
            <stop offset="45%" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="60%" stopColor="#ffffff" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
        </defs>
        <ellipse cx="184" cy="196" rx="112" ry="10" fill="#000000" fillOpacity="0.12" />
        <path
          d={`M ${coverX + 108} 26 L ${coverX + 132} 34 L ${coverX + 132} 188 L ${coverX + 108} 180 Z`}
          fill={isFullIn ? '#312e81' : '#f8fafc'}
          stroke="#64748b"
          strokeWidth="1.4"
        />
        {isFullIn && (
          <path
            d={`M ${coverX + 114} 58 L ${coverX + 126} 62 L ${coverX + 126} 112 L ${coverX + 114} 108 Z`}
            fill="#ffcc08"
            fillOpacity="0.85"
          />
        )}
        <path
          d={`M ${coverX + 108} 88 C ${coverX + 122} 84, ${coverX + 122} 122, ${coverX + 108} 118`}
          fill="none"
          stroke="#94a3b8"
          strokeWidth="3"
        />
        <rect x={spineX} y="22" width={spineW} height="164" rx="4" fill="#1e1b4b" stroke="#4338ca" strokeWidth="1.5" />
        <rect x={spineX + 6} y="42" width={spineW - 12} height="52" rx="3" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" />
        <rect x={spineX + 9} y="48" width={spineW - 18} height="8" rx="1.5" fill="#ffcc08" />
        <line x1={spineX + 10} y1="65" x2={spineX + spineW - 10} y2="65" stroke="#94a3b8" strokeWidth="2" />
        <line x1={spineX + 10} y1="73" x2={spineX + spineW - 14} y2="73" stroke="#cbd5e1" strokeWidth="2" />
        <line x1={spineX + 10} y1="81" x2={spineX + spineW - 12} y2="81" stroke="#cbd5e1" strokeWidth="2" />
        <circle cx={spineX + spineW / 2} cy="148" r="10" fill="#cbd5e1" stroke="#64748b" strokeWidth="1.5" />
        <circle cx={spineX + spineW / 2} cy="148" r="6.5" fill="#0f172a" />
        <rect x={coverX} y="22" width="114" height="164" rx="3" fill="#312e81" stroke="#4338ca" strokeWidth="1.5" />
        <rect x={coverX} y="22" width="114" height="28" rx="3" fill="#ffcc08" />
        <text x={coverX + 57} y="40" textAnchor="middle" fontSize="11" fontWeight="800" fill="#1e1b4b">WAN ADV</text>
        <text x={coverX + 57} y="94" textAnchor="middle" fontSize="13" fontWeight="800" fill="#ffffff">ARCH FILE</text>
        <text x={coverX + 57} y="112" textAnchor="middle" fontSize="11" fill="#c7d2fe">{is3 ? '3″ SPINE' : '2″ SPINE'}</text>
        {isGloss && <rect x={spineX} y="22" width={spineW + 114} height="164" rx="4" fill="url(#af-gloss)" />}
        <path d={`M ${spineX} 13 H ${spineX + spineW} M ${spineX} 9 V 17 M ${spineX + spineW} 9 V 17`} stroke="var(--muted-foreground)" strokeWidth="1.2" />
        <text x={spineX + spineW / 2} y="206" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--muted-foreground)">
          {is3 ? '3″' : '2″'} spine
        </text>
        <text x={coverX + 57} y="206" textAnchor="middle" fontSize="11" fill="var(--muted-foreground)">
          {isFullIn ? (lang === 'ms' ? 'Dalam Bercetak' : 'Printed Inner') : (lang === 'ms' ? 'Dalam Putih' : 'Plain Inner')}
        </text>
      </svg>
    )
  } else if (product.id === 'bill_book') {
    const size = opts.size ?? 'a5'
    const is3Ply = opts.ply === '3ply'
    const hasNum = (opts.num ?? 'yes') === 'yes'
    const sets = opts.sets ?? '50'
    const dims = size === 'a4'
      ? { w: 126, h: 162, lbl: 'A4 (210×297mm)' }
      : size === 'a6'
        ? { w: 92, h: 122, lbl: 'A6 (105×148mm)' }
        : { w: 110, h: 146, lbl: 'A5 (148×210mm)' }
    const x = 166 - dims.w / 2
    const y = 104 - dims.h / 2
    graphic = (
      <svg viewBox="0 0 360 220" className={cls} role="img" aria-label={product.name[lang]}>
        {is3Ply && (
          <>
            <rect x={x + 22} y={y + 12} width={dims.w} height={dims.h} rx="4" fill="#fbcfe8" stroke="#ec4899" strokeWidth="1.3" />
            <text x={x + dims.w + 26} y={y + 34} fontSize="11" fontWeight="700" fill="#db2777">3. Pink</text>
          </>
        )}
        <rect x={x + 11} y={y + 6} width={dims.w} height={dims.h} rx="4" fill="#fef08a" stroke="#ca8a04" strokeWidth="1.3" />
        <text x={x + dims.w + 26} y={y + 20} fontSize="11" fontWeight="700" fill="#a16207">2. Yellow</text>
        <rect x={x} y={y} width={dims.w} height={dims.h} rx="4" fill="#ffffff" stroke="#64748b" strokeWidth="1.5" />
        <rect x={x} y={y} width={dims.w} height="15" rx="3" fill="#1e293b" />
        {hasNum && (
          <line x1={x + 4} y1={y + 21} x2={x + dims.w - 4} y2={y + 21} stroke="#94a3b8" strokeWidth="1.2" strokeDasharray="3 3" />
        )}
        <rect x={x + 10} y={y + 27} width="38" height="7" rx="1.5" fill="#0f172a" />
        <rect x={x + 10} y={y + 37} width="52" height="4" rx="1" fill="#cbd5e1" />
        {hasNum && (
          <text x={x + dims.w - 8} y={y + 36} textAnchor="end" fontSize="11" fontWeight="800" fill="#dc2626">No. 0001</text>
        )}
        <rect x={x + 10} y={y + 49} width={dims.w - 20} height="11" rx="1.5" fill="#e2e8f0" />
        {[0, 1, 2, 3, 4].map((row) => {
          const ry = y + 66 + row * 12
          return ry < y + dims.h - 20
            ? <line key={row} x1={x + 10} y1={ry} x2={x + dims.w - 10} y2={ry} stroke="#e2e8f0" strokeWidth="1.2" />
            : null
        })}
        <rect x={x + dims.w - 42} y={y + dims.h - 17} width="32" height="9" rx="1.5" fill="#ffcc08" />
        <text x={x + dims.w + 26} y={y + 7} fontSize="11" fontWeight="700" fill="var(--foreground)">1. White</text>
        <text x="180" y="206" textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--muted-foreground)">
          {dims.lbl} · {is3Ply ? '3-Ply' : '2-Ply'} · {sets} {lang === 'ms' ? 'set' : 'sets'}
        </text>
      </svg>
    )
  } else if (product.id === 'business_card') {
    const is2s = (opts.sides ?? '2s') === '2s'
    const isIvory = opts.paper === 'ivory'
    const is310 = opts.paper === '310'
    const isSpot = opts.finish === 'spotuv'
    const isRound = opts.finish === 'round'
    const rx = isRound ? 18 : 7
    const cardFill = isIvory ? '#fffbeb' : '#ffffff'
    const backFill = isIvory ? '#fef3c7' : '#1e293b'
    graphic = (
      <svg viewBox="0 0 360 220" className={cls} role="img" aria-label={product.name[lang]}>
        <defs>
          <linearGradient id="bc-uv" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0" />
            <stop offset="46%" stopColor="#ffffff" stopOpacity="0.72" />
            <stop offset="54%" stopColor="#38bdf8" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
        </defs>
        {is2s && (
          <g transform="translate(115, 22) rotate(5)">
            <rect x="0" y="0" width="186" height="110" rx={rx} fill={backFill} stroke="#64748b" strokeWidth={is310 ? 2.4 : 1.4} />
            <rect x="0" y="88" width="186" height="22" rx="4" fill="#ffcc08" />
            <text x="93" y="54" textAnchor="middle" fontSize="14" fontWeight="800" fill={isIvory ? '#242424' : '#ffcc08'}>
              WAN ADVERTISING
            </text>
            <text x="93" y="72" textAnchor="middle" fontSize="11" fill={isIvory ? '#78716c' : '#cbd5e1'}>
              www.wanadvertising.com
            </text>
          </g>
        )}
        <g transform={`translate(${is2s ? 46 : 87}, ${is2s ? 66 : 44})`}>
          <rect x="3" y={is310 ? 6 : 3} width="186" height="110" rx={rx} fill="#94a3b8" fillOpacity="0.45" />
          <rect x="0" y="0" width="186" height="110" rx={rx} fill={cardFill} stroke="#64748b" strokeWidth="1.4" />
          <rect x="0" y="0" width="12" height="110" rx={isRound ? 8 : 4} fill="#ffcc08" />
          <circle cx="38" cy="36" r="13" fill="#242424" />
          <text x="38" y="40" textAnchor="middle" fontSize="11" fontWeight="800" fill="#ffcc08">W</text>
          <text x="60" y="34" fontSize="13" fontWeight="800" fill="#1e293b">AHMAD FAIZAL</text>
          <text x="60" y="48" fontSize="11" fill="#64748b">Sales Executive</text>
          <line x1="26" y1="66" x2="170" y2="66" stroke="#e2e8f0" strokeWidth="1.2" />
          <text x="26" y="83" fontSize="11" fill="#475569">+60 12-345 6789</text>
          <text x="26" y="97" fontSize="11" fill="#64748b">sales@wanadvertising.com</text>
          {isSpot && (
            <>
              <rect x="0" y="0" width="186" height="110" rx={rx} fill="url(#bc-uv)" />
              <rect x="122" y="8" width="56" height="18" rx="9" fill="#0284c7" />
              <text x="150" y="20" textAnchor="middle" fontSize="10" fontWeight="700" fill="#ffffff">SPOT UV</text>
            </>
          )}
        </g>
        <text x="180" y="206" textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--muted-foreground)">
          90 × 54 mm · {is2s ? (lang === 'ms' ? 'Depan & Belakang' : 'Front & Back') : (lang === 'ms' ? 'Depan Sahaja' : 'Front Only')}
        </text>
      </svg>
    )
  } else if (product.id === 'envelope') {
    const size = opts.size ?? 'dl'
    const hasWin = opts.window === 'yes'
    const isFull = (opts.color ?? 'full') === 'full'
    const dims = size === 'dl'
      ? { w: 236, h: 108, lbl: 'DL · 110 × 220 mm' }
      : size === 'c5'
        ? { w: 204, h: 138, lbl: 'C5 (A5) · 162 × 229 mm' }
        : { w: 186, h: 152, lbl: 'C4 (A4) · 229 × 324 mm' }
    const x = (360 - dims.w) / 2
    const y = 98 - dims.h / 2
    const accent = isFull ? '#ffcc08' : '#334155'
    const accent2 = isFull ? '#0ea5e9' : '#64748b'
    graphic = (
      <svg viewBox="0 0 360 220" className={cls} role="img" aria-label={product.name[lang]}>
        <rect x={x + 3} y={y + 4} width={dims.w} height={dims.h} rx="6" fill="#000000" fillOpacity="0.1" />
        <rect x={x} y={y} width={dims.w} height={dims.h} rx="6" fill="#ffffff" stroke="#64748b" strokeWidth="1.5" />
        <path d={`M ${x + 3} ${y + 3} L ${x + dims.w / 2} ${y + dims.h * 0.42} L ${x + dims.w - 3} ${y + 3}`} fill="none" stroke="#e2e8f0" strokeWidth="1.3" />
        <rect x={x + 12} y={y + 12} width="18" height="18" rx="4" fill={accent} />
        <rect x={x + 35} y={y + 14} width="54" height="6" rx="1.5" fill="#1e293b" />
        <rect x={x + 35} y={y + 23} width="38" height="4" rx="1" fill="#94a3b8" />
        <rect x={x} y={y + dims.h - 10} width={dims.w * 0.65} height="10" rx="2" fill={accent} />
        <rect x={x + dims.w * 0.65} y={y + dims.h - 10} width={dims.w * 0.35} height="10" rx="2" fill={accent2} />
        {hasWin ? (
          <>
            <rect x={x + 22} y={y + dims.h * 0.48} width="92" height="32" rx="4" fill="#e0f2fe" stroke="#64748b" strokeWidth="1.3" />
            <line x1={x + 30} y1={y + dims.h * 0.48 + 10} x2={x + 92} y2={y + dims.h * 0.48 + 10} stroke="#475569" strokeWidth="2" />
            <line x1={x + 30} y1={y + dims.h * 0.48 + 18} x2={x + 102} y2={y + dims.h * 0.48 + 18} stroke="#64748b" strokeWidth="1.6" />
            <line x1={x + 30} y1={y + dims.h * 0.48 + 25} x2={x + 80} y2={y + dims.h * 0.48 + 25} stroke="#94a3b8" strokeWidth="1.6" />
          </>
        ) : (
          <>
            <line x1={x + 24} y1={y + dims.h * 0.62} x2={x + 96} y2={y + dims.h * 0.62} stroke="#cbd5e1" strokeWidth="2" />
            <line x1={x + 24} y1={y + dims.h * 0.62 + 9} x2={x + 82} y2={y + dims.h * 0.62 + 9} stroke="#e2e8f0" strokeWidth="2" />
          </>
        )}
        <rect x={x + dims.w - 30} y={y + 12} width="18" height="20" rx="2" fill="none" stroke="#cbd5e1" strokeDasharray="3 2" strokeWidth="1.2" />
        <text x="180" y="206" textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--muted-foreground)">
          {dims.lbl} · {isFull ? 'CMYK' : '1C'}
        </text>
      </svg>
    )
  } else if (product.id === 'folder') {
    const twoP = opts.pocket === '2p'
    const twoS = opts.sides === '2s'
    const isGloss = opts.lam === 'gloss'
    const innerFill = twoS ? '#312e81' : '#f8fafc'
    const pocketFill = twoS ? '#4338ca' : '#e2e8f0'
    const pocketStroke = twoS ? '#6366f1' : '#94a3b8'
    graphic = (
      <svg viewBox="0 0 360 220" className={cls} role="img" aria-label={product.name[lang]}>
        <defs>
          <linearGradient id="fl-gloss" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.35" />
            <stop offset="55%" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.22" />
          </linearGradient>
        </defs>
        <rect x="44" y="24" width="134" height="162" rx="4" fill={innerFill} stroke="#64748b" strokeWidth="1.5" />
        <rect x="182" y="24" width="134" height="162" rx="4" fill={innerFill} stroke="#64748b" strokeWidth="1.5" />
        <rect x="176" y="24" width="8" height="162" fill="#cbd5e1" fillOpacity="0.6" />
        <line x1="180" y1="24" x2="180" y2="186" stroke="#64748b" strokeDasharray="4 3" strokeWidth="1.2" />
        {twoS ? (
          <>
            <rect x="56" y="42" width="110" height="12" rx="3" fill="#ffcc08" />
            <text x="111" y="76" textAnchor="middle" fontSize="11" fontWeight="700" fill="#e0e7ff">INSIDE PRINT</text>
          </>
        ) : (
          <text x="111" y="76" textAnchor="middle" fontSize="11" fontWeight="600" fill="#94a3b8">
            {lang === 'ms' ? 'Dalam Putih' : 'Plain Inside'}
          </text>
        )}
        {twoP && (
          <>
            <path d="M 44 128 L 160 128 L 176 146 L 176 186 L 44 186 Z" fill={pocketFill} stroke={pocketStroke} strokeWidth="1.4" />
            <text x="108" y="166" textAnchor="middle" fontSize="11" fontWeight="700" fill={twoS ? '#ffffff' : '#475569'}>
              Pocket 1
            </text>
          </>
        )}
        <path d="M 184 146 L 200 128 L 316 128 L 316 186 L 184 186 Z" fill={pocketFill} stroke={pocketStroke} strokeWidth="1.4" />
        <rect x="218" y="144" width="66" height="32" rx="3" fill="#ffcc08" stroke="#a16207" strokeWidth="1" />
        <line x1="212" y1="158" x2="222" y2="168" stroke="#1e293b" strokeWidth="1.6" />
        <line x1="290" y1="158" x2="280" y2="168" stroke="#1e293b" strokeWidth="1.6" />
        <text x="251" y="164" textAnchor="middle" fontSize="10" fontWeight="800" fill="#242424">CARD SLIT</text>
        {isGloss && <rect x="44" y="24" width="272" height="162" rx="4" fill="url(#fl-gloss)" />}
        <text x="180" y="206" textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--muted-foreground)">
          A4 Open Spread · {twoP ? (lang === 'ms' ? '2 Poket' : '2 Pockets') : (lang === 'ms' ? '1 Poket + Slot Kad' : '1 Pocket + Card Slit')}
        </text>
      </svg>
    )
  } else if (product.id === 'hardcover_menu') {
    const size = opts.size ?? 'a4'
    const bind = opts.bind ?? 'screw'
    const pages = opts.pages ?? '8p'
    const isGloss = opts.lam === 'gloss'
    const dims = size === 'a5'
      ? { w: 106, h: 144, lbl: 'A5 Menu' }
      : size === 'slim'
        ? { w: 92, h: 168, lbl: 'Long / Slim Menu' }
        : { w: 126, h: 164, lbl: 'A4 Menu' }
    const stack = pages === '20p' ? 18 : pages === '16p' ? 14 : pages === '12p' ? 10 : 6
    const x = 180 - dims.w / 2
    const y = 100 - dims.h / 2
    const pageNum = pages.replace('p', '')
    graphic = (
      <svg viewBox="0 0 360 220" className={cls} role="img" aria-label={product.name[lang]}>
        <defs>
          <linearGradient id="hc-gloss" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.32" />
            <stop offset="50%" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.18" />
          </linearGradient>
        </defs>
        <ellipse cx="184" cy={y + dims.h + 10} rx={dims.w * 0.65} ry="8" fill="#000000" fillOpacity="0.14" />
        <rect x={x + 6} y={y + 4} width={dims.w + stack} height={dims.h - 4} rx="4" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1.2" />
        {Array.from({ length: Math.floor(stack / 3) }).map((_, k) => (
          <line key={k} x1={x + dims.w + 3 + k * 3} y1={y + 6} x2={x + dims.w + 3 + k * 3} y2={y + dims.h - 2} stroke="#cbd5e1" strokeWidth="1" />
        ))}
        <rect x={x} y={y} width={dims.w} height={dims.h} rx="5" fill="#4c0519" stroke="#881337" strokeWidth="1.8" />
        <rect x={x} y={y} width="18" height={dims.h} rx="3" fill="#3b0714" />
        <line x1={x + 18} y1={y} x2={x + 18} y2={y + dims.h} stroke="#fbbf24" strokeOpacity="0.35" strokeWidth="1.2" />
        {bind === 'screw' ? (
          <>
            {[y + 28, y + dims.h / 2, y + dims.h - 28].map((cy, idx) => (
              <g key={idx}>
                <circle cx={x + 9} cy={cy} r="4.5" fill="#fbbf24" stroke="#92400e" strokeWidth="1.2" />
                <line x1={x + 6} y1={cy} x2={x + 12} y2={cy} stroke="#78350f" strokeWidth="1.2" />
              </g>
            ))}
          </>
        ) : bind === 'wire' ? (
          <>
            {Array.from({ length: 9 }).map((_, k) => {
              const wy = y + 14 + k * ((dims.h - 28) / 8)
              return <rect key={k} x={x - 5} y={wy - 2.5} width="15" height="5" rx="2.5" fill="#e2e8f0" stroke="#64748b" strokeWidth="1" />
            })}
          </>
        ) : (
          <line x1={x + 9} y1={y + 10} x2={x + 9} y2={y + dims.h - 10} stroke="#fbbf24" strokeDasharray="4 3" strokeWidth="1.4" strokeOpacity="0.7" />
        )}
        <rect x={x + 26} y={y + 14} width={dims.w - 36} height={dims.h - 28} rx="3" fill="none" stroke="#fbbf24" strokeWidth="1.2" strokeOpacity="0.8" />
        <text x={x + 26 + (dims.w - 36) / 2} y={y + dims.h * 0.45} textAnchor="middle" fontSize="15" fontWeight="800" letterSpacing="2" fill="#fde68a">
          MENU
        </text>
        <line x1={x + 40} y1={y + dims.h * 0.54} x2={x + dims.w - 24} y2={y + dims.h * 0.54} stroke="#fbbf24" strokeWidth="1" strokeOpacity="0.6" />
        <text x={x + 26 + (dims.w - 36) / 2} y={y + dims.h * 0.66} textAnchor="middle" fontSize="10" fontWeight="600" fill="#fda4af">
          {pageNum} {lang === 'ms' ? 'M/S' : 'PAGES'}
        </text>
        {isGloss && <rect x={x} y={y} width={dims.w} height={dims.h} rx="5" fill="url(#hc-gloss)" />}
        <text x="180" y="208" textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--muted-foreground)">
          {dims.lbl} · {pageNum} {lang === 'ms' ? 'muka surat' : 'pages'}
        </text>
      </svg>
    )
  }

  return (
    <div>
      {graphic}
      <p className="mt-2 text-center text-xs text-muted-foreground">
        {caption} · {qty} {product.unit[lang]}
      </p>
    </div>
  )
}
