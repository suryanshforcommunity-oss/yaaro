import type { Metadata } from 'next'
import Link from 'next/link'
import { ShieldCheck, ArrowLeft, Lock, Mail } from 'lucide-react'

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description:
    'How YAARO protects your personal dossier, chat history, and two-party digital rent agreements with row-level encryption and zero data brokering.',
}

export default function PrivacyPolicyPage() {
  const year = new Date().getFullYear()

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
            <span>DATA PROTECTION &amp; PRIVACY CHARTER</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-black uppercase tracking-tight text-deepgreen">
            PRIVACY POLICY
          </h1>
          <p className="font-serif italic text-sm text-deepgreen/80">
            Your living dossier, private conversations, and two-party rent agreements belong strictly to you.
          </p>
        </div>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="border-2 border-deepgreen bg-cream-light p-6 shadow-[4px_4px_0px_#263F32] space-y-2">
            <h2 className="font-serif font-black uppercase text-lg text-deepgreen flex items-center gap-2">
              <Lock className="w-4 h-4 text-tomato" />
              <span>1. Zero Broker Data Sales</span>
            </h2>
            <p className="font-serif text-sm text-deepgreen/85 leading-relaxed">
              YAARO never sells, rents, or shares your phone number, email, or living preferences with real estate brokers, telemarketers, or third-party ad networks.
            </p>
          </div>

          <div className="border-2 border-deepgreen bg-cream-light p-6 shadow-[4px_4px_0px_#263F32] space-y-2">
            <h2 className="font-serif font-black uppercase text-lg text-deepgreen">
              2. Two-Party Rent Agreement Isolation
            </h2>
            <p className="font-serif text-sm text-deepgreen/85 leading-relaxed">
              Digital rent agreements are locked behind mutual roommate confirmation and enforced by server-side and database row-level security so only the two confirmed participants can read or modify them.
            </p>
          </div>

          <div className="border-2 border-deepgreen bg-cream-light p-6 shadow-[4px_4px_0px_#263F32] space-y-2">
            <h2 className="font-serif font-black uppercase text-lg text-deepgreen">
              3. Granular Profile Visibility
            </h2>
            <p className="font-serif text-sm text-deepgreen/85 leading-relaxed">
              You control what is visible on discovery cards from your{' '}
              <Link href="/profile/privacy" className="text-tomato underline font-bold">
                Privacy Controls
              </Link>{' '}
              at any time, including incognito mode and unmatching/blocking.
            </p>
          </div>

          <div className="border-2 border-deepgreen bg-cream-light p-6 shadow-[4px_4px_0px_#263F32] space-y-2">
            <h2 className="font-serif font-black uppercase text-lg text-deepgreen">
              4. Data Deletion &amp; Contact
            </h2>
            <p className="font-serif text-sm text-deepgreen/85 leading-relaxed">
              To request full account export or deletion, email our privacy officer directly at{' '}
              <a
                href="mailto:privacy@yaaro.live"
                className="text-tomato underline font-bold inline-flex items-center gap-1"
              >
                <Mail className="w-3.5 h-3.5" />
                privacy@yaaro.live
              </a>
              .
            </p>
          </div>
        </section>
      </main>

      <footer className="max-w-4xl mx-auto w-full pt-6 border-t border-deepgreen/20 flex flex-col sm:flex-row items-center justify-between gap-3 font-mono text-[11px] text-deepgreen/60">
        <span>© {year} YAARO Co-Living Technologies Pvt. Ltd.</span>
        <div className="flex flex-wrap items-center gap-4">
          <Link href="/guidelines" className="hover:text-tomato underline">
            Community Guidelines
          </Link>
          <Link href="/hra" className="hover:text-tomato underline">
            HRA Split Calculator
          </Link>
        </div>
      </footer>
    </div>
  )
}
