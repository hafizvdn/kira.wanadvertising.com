import { Flag, Layers, SignpostBig, Sticker } from 'lucide-react'

export const CALCULATORS = [
  { id: 'banner', name: 'Banner', icon: Flag, desc: 'Tarpaulin, bunting, mesh', rateKey: 'banner.tarpaulin' },
  { id: 'sticker', name: 'Sticker', icon: Sticker, desc: 'Roll 50″ · print 48″', rateKey: 'sticker.white' },
  { id: 'board', name: 'Board', icon: Layers, desc: '48 × 96″ board nesting', rateKey: 'board.acrylic.3' },
  { id: 'signboard', name: 'Signboard', icon: SignpostBig, desc: 'Lightbox, 3D, ACP', rateKey: 'signboard.lightbox' },
] as const
