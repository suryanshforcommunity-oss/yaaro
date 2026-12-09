import type { Metadata } from 'next'
import Link from 'next/link'
import { ShieldCheck, ArrowLeft, CheckCircle2 } from 'lucide-react'

export const metadata: Metadata = {
  title: 'Community Guidelines',
  description:
    'The YAARO Collective Living Charter: zero brokerage, mutual respect, verified identities, and safe flatmate co-living across Urban India.',
}

export default function CommunityGuidelinesPage() {
  const year = new Date().getFullYear()

  const rules = [
    {
      title: 'Zero Commercial Brokerage',
      body: 'YAARO is strictly for genuine flatmates, co-livers, and direct homeowners. Commercial brokers, hidden commissions, and bait-and-switch listings are permanently banned.',
    },
    {
      title: 'Authentic Email & Identity Verification',
      body: 'Every member is encouraged to verify their email anchor so flatmates know they are speaking to a real, accountable resident.',
    },
    {
      title: 'Mutual Two-Sided Roommate Confirmation',
      body: 'No one can unilaterally declare a roommate pairing or generate a binding rent compact. Both flatmates must explicitly confirm on their own accounts.',
    },
    {
      title: 'Respectful Domestic Communication',
      body: 'Harassment, discriminatory listings, or unsolicited spam result in immediate reporting, blocking, and compliance suspension.',
    },
  ]

  return (
    <div className="min-h-screen bg-cream text-deepgreen font-serif antialiased flex flex-col justify-between p-4 sm:p-8">
      <header className="max-w-4xl mx-auto w-full pt-4 pb-6 flex items-center justify-between border-b-2 border-deepgreen">
        <Link href="/" className="text-3xl font-black uppercase tracking-tighter text-deepgreen">
          YAARO<span className="text-tomato font-serif italic text-2xl lowercase">.live</span>
        </Link>
        <Link
          href="/"
          className="font-mono text-xs uppercase font-bold text-deepgreen hover:text-tomato flex items-center gap-1.5"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back Home</span>
        </Link>
      </header>

      <main className="max-w-4xl mx-auto w-full py-10 space-y-8">
        <div className="border-b-2 border-deepgreen pb-6 space-y-2">
          <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-tomato font-bold">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>THE COLLECTIVE CHARTER</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-black uppercase tracking-tight text-deepgreen">
            COMMUNITY GUIDELINES
          </h1>
          <p className="font-serif italic text-sm text-deepgreen/80">
            Standards that keep YAARO safe, transparent, and welcoming for young adults moving across cities.
          </p>
        </div>

        <div className="space-y-4">
          {rules.map((r, idx) => (
            <div
              key={idx}
              className="border-2 border-deepgreen bg-cream-light p-6 shadow-[4px_4px_0px_#263F32] flex items-start gap-4"
            >
              <CheckCircle2 className="w-5 h-5 text-tomato shrink-0 mt-1" />
              <div className="space-y-1">
                <h2 className="font-serif font-black uppercase text-lg text-deepgreen">{r.title}</h2>
                <p className="font-serif text-sm text-deepgreen/85 leading-relaxed">{r.body}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="p-6 bg-butter/40 border-2 border-deepgreen flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-serif font-black uppercase text-base text-deepgreen">
              Need to Report a Listing or User?
            </h2>
            <p className="font-serif italic text-xs text-deepgreen/80">
              Use the in-app Report &amp; Block button or email our Trust &amp; Safety desk.
            </p>
          </div>
          <a
            href="mailto:safety@yaaro.live"
            className="px-5 py-2.5 bg-deepgreen hover:bg-tomato text-cream font-mono text-xs font-bold uppercase transition-colors shadow-[2px_2px_0px_#E95D43] text-center"
          >
            Email safety@yaaro.live
          </a>
        </div>
      </main>

      <footer className="max-w-4xl mx-auto w-full pt-6 border-t border-deepgreen/20 flex flex-col sm:flex-row items-center justify-between gap-3 font-mono text-[11px] text-deepgreen/60">
        <span>© {year} YAARO Co-Living Technologies Pvt. Ltd.</span>
        <div className="flex flex-wrap items-center gap-4">
          <Link href="/privacy" className="hover:text-tomato underline">
            Privacy Policy
          </Link>
          <Link href="/hra" className="hover:text-tomato underline">
            HRA Split Calculator
          </Link>
        </div>
      </footer>
    </div>
  )
}
