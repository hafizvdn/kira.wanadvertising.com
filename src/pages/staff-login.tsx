import { Eye, EyeOff, KeyRound, Loader2, ShieldCheck, TriangleAlert, UserRound } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { staffLogin } from '@/lib/prices'
import { currentDevice, loadStaffName, STAFF_SESSION_DAYS, type StaffCred } from '@/lib/staff'

const YEAR = new Date().getFullYear()

/** Full-screen staff login shown before the calculators. The password is checked by the Google Apps Script. */
export default function StaffLogin({ onSuccess, message }: { onSuccess: (cred: StaffCred, name: string, expires?: number) => void; message?: string | null }) {
  const [name, setName] = useState(loadStaffName)
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(message ?? null)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const who = name.trim().replace(/\s+/g, ' ')
    const pw = password.trim()
    if (!who) { setError('Enter your name.'); return }
    if (!pw) { setError('Enter the staff password.'); return }
    setBusy(true)
    setError(null)
    const res = await staffLogin(undefined, pw, { name: who, device: currentDevice() })
    setBusy(false)
    if (res.ok) onSuccess(res.cred, who, res.expires)
    else setError(res.error)
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-black/10 bg-brand text-brand-foreground dark:border-border dark:bg-card/90 dark:text-foreground dark:backdrop-blur-md">
        <div className="mx-auto flex h-15 max-w-6xl items-center justify-center gap-2.5 px-4">
          <img
            src="/favicon.svg"
            alt=""
            className="size-8 shrink-0 rounded-lg ring-1 ring-black/15 dark:ring-white/10"
          />
          <div className="flex flex-col leading-none">
            <span className="text-base font-extrabold tracking-tight sm:text-lg dark:text-brand">WAN ADVERTISING</span>
            <span className="mt-0.5 text-[10px] font-medium tracking-[0.24em] text-black/60 dark:text-muted-foreground">PRINT &amp; SIGNS</span>
          </div>
        </div>
      </header>
      <main className="flex flex-1 items-center justify-center px-4 py-8 sm:py-12">
        <Card className="w-full max-w-md gap-0 overflow-hidden border border-border/80 bg-card py-0 shadow-sm ring-0">
          <CardHeader className="flex flex-col items-center gap-0 border-b border-border/60 px-6 py-6 text-center [.border-b]:pb-6">
            <div className="mb-3 grid size-12 place-items-center rounded-2xl bg-cream text-cream-foreground ring-1 ring-brand/40 dark:ring-brand/25">
              <ShieldCheck className="size-6" />
            </div>
            <CardTitle className="text-xl font-extrabold tracking-tight">Staff Login</CardTitle>
            <p className="mt-1 text-sm text-muted-foreground">Price Calculator · WAN ADVERTISING staff only</p>
          </CardHeader>
          <CardContent className="p-6">
            <form onSubmit={submit} className="grid gap-4">
              <div className="grid gap-1.5">
                <Label htmlFor="staff-name" className="text-[13px] font-medium text-muted-foreground">Your name</Label>
                <div className="relative">
                  <UserRound className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="staff-name" autoComplete="name" autoCapitalize="words" maxLength={40} autoFocus={!name}
                    value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Ali"
                    className="h-11 bg-card pr-3.5 pl-10 text-base dark:bg-input/30"
                  />
                </div>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="staff-pw" className="text-[13px] font-medium text-muted-foreground">Staff password</Label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="staff-pw" type={show ? 'text' : 'password'} autoComplete="current-password" autoFocus={!!name}
                    value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter password"
                    className="h-11 bg-card pr-10 pl-10 text-base dark:bg-input/30"
                  />
                  <button
                    type="button" onClick={() => setShow((v) => !v)} aria-label={show ? 'Hide password' : 'Show password'}
                    className="absolute inset-y-0 right-1 flex w-9 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
                  >
                    {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </div>
              {error && (
                <div role="alert" className="flex items-start gap-2 rounded-xl bg-destructive/10 p-3 text-xs font-medium text-destructive ring-1 ring-destructive/25">
                  <TriangleAlert className="mt-0.5 size-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}
              <Button type="submit" disabled={busy} className="mt-1 h-11 w-full text-sm font-bold">
                {busy ? <><Loader2 className="size-4 animate-spin" /> Checking…</> : 'Enter'}
              </Button>
              <p className="text-center text-xs text-muted-foreground">You'll stay logged in on this device for {STAFF_SESSION_DAYS} days.</p>
            </form>
          </CardContent>
        </Card>
      </main>
      <footer className="py-4 text-center text-xs text-muted-foreground">
        WAN ADVERTISING © {YEAR} · Price Calculator
      </footer>
    </div>
  )
}
