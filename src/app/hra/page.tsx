'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Calculator } from 'lucide-react'

export default function HraSplitCalculatorPage() {
  const [totalRent, setTotalRent] = useState<number>(36000)
  const [flatmates, setFlatmates] = useState<number>(2)
  const [basicSalaryMonthly, setBasicSalaryMonthly] = useState<number>(50000)
  const [hraReceivedMonthly, setHraReceivedMonthly] = useState<number>(20000)
  const [isMetro, setIsMetro] = useState<boolean>(true)

  const safeFlatmates = Math.max(1, flatmates)
  const perPersonRent = Math.round(totalRent / safeFlatmates)
  const depositPerPerson = perPersonRent * 2 // YAARO 2-month deposit standard

  // Section 10(13A) HRA exemption (minimum of 3 limits, monthly)
  const limit1 = Math.max(0, hraReceivedMonthly)
  const limit2 = Math.max(0, perPersonRent - 0.1 * basicSalaryMonthly)
  const limit3 = Math.max(0, (isMetro ? 0.5 : 0.4) * basicSalaryMonthly)
  const monthlyHraExemption = Math.round(Math.min(limit1, limit2, limit3))
  const annualHraExemption = monthlyHraExemption * 12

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
            <Calculator className="w-3.5 h-3.5" />
            <span>DOMESTIC FINANCE UTILITY</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-black uppercase tracking-tight text-deepgreen">
            HRA &amp; RENT SPLIT CALCULATOR
          </h1>
          <p className="font-serif italic text-sm text-deepgreen/80">
            Split shared flat rent, calculate YAARO 2-month capped deposits, and estimate your monthly Section 10(13A) HRA tax exemption.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="border-2 border-deepgreen bg-cream-light p-6 shadow-[4px_4px_0px_#263F32] space-y-4 font-mono text-xs">
            <h2 className="font-serif font-black uppercase text-lg text-deepgreen">Flat &amp; Salary Inputs</h2>

            <div>
              <label className="block font-bold uppercase mb-1">Total Monthly Flat Rent (₹)</label>
              <input
                type="number"
                min={1000}
                value={totalRent}
                onChange={(e) => setTotalRent(Number(e.target.value) || 0)}
                className="w-full border-2 border-deepgreen bg-cream px-3 py-2 text-sm text-deepgreen focus:outline-none focus:border-tomato"
              />
            </div>

            <div>
              <label className="block font-bold uppercase mb-1">Number of Flatmates</label>
              <input
                type="number"
                min={1}
                max={8}
                value={flatmates}
                onChange={(e) => setFlatmates(Math.max(1, Number(e.target.value) || 1))}
                className="w-full border-2 border-deepgreen bg-cream px-3 py-2 text-sm text-deepgreen focus:outline-none focus:border-tomato"
              />
            </div>

            <div>
              <label className="block font-bold uppercase mb-1">Your Monthly Basic Salary (₹)</label>
              <input
                type="number"
                min={0}
                value={basicSalaryMonthly}
                onChange={(e) => setBasicSalaryMonthly(Number(e.target.value) || 0)}
                className="w-full border-2 border-deepgreen bg-cream px-3 py-2 text-sm text-deepgreen focus:outline-none focus:border-tomato"
              />
            </div>

            <div>
              <label className="block font-bold uppercase mb-1">Monthly HRA Received (₹)</label>
              <input
                type="number"
                min={0}
                value={hraReceivedMonthly}
                onChange={(e) => setHraReceivedMonthly(Number(e.target.value) || 0)}
                className="w-full border-2 border-deepgreen bg-cream px-3 py-2 text-sm text-deepgreen focus:outline-none focus:border-tomato"
              />
            </div>

            <label className="flex items-center gap-2 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={isMetro}
                onChange={(e) => setIsMetro(e.target.checked)}
                className="w-4 h-4 accent-tomato"
              />
              <span className="font-bold">Metro City (50% Basic HRA cap — Mumbai, Delhi, Kolkata, Chennai)</span>
            </label>
          </div>

          <div className="border-2 border-deepgreen bg-deepgreen text-cream p-6 shadow-[6px_6px_0px_#E95D43] flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <span className="font-mono text-[10px] uppercase tracking-widest text-butter font-bold block">
                CALCULATED BREAKDOWN
              </span>

              <div className="border-b border-cream/20 pb-3">
                <span className="font-mono text-xs text-cream/70 block">Your Monthly Rent Share</span>
                <span className="font-serif text-3xl font-black text-butter">
                  ₹{perPersonRent.toLocaleString('en-IN')}/mo
                </span>
              </div>

              <div className="border-b border-cream/20 pb-3">
                <span className="font-mono text-xs text-cream/70 block">
                  2-Month Deposit Share (YAARO Standard)
                </span>
                <span className="font-serif text-2xl font-black text-cream">
                  ₹{depositPerPerson.toLocaleString('en-IN')}
                </span>
              </div>

              <div>
                <span className="font-mono text-xs text-cream/70 block">
                  Estimated HRA Tax Exemption (Old Regime)
                </span>
                <span className="font-serif text-3xl font-black text-emerald-300 block">
                  ₹{monthlyHraExemption.toLocaleString('en-IN')}/mo
                </span>
                <span className="font-mono text-xs text-cream/70">
                  (₹{annualHraExemption.toLocaleString('en-IN')} per year)
                </span>
              </div>
            </div>

            <Link
              href="/expenses"
              className="w-full py-3 bg-tomato hover:bg-tomato-dark text-cream font-mono text-xs font-bold uppercase text-center border border-cream/30 transition-colors"
            >
              Open Split Ledger →
            </Link>
          </div>
        </div>
      </main>

      <footer className="max-w-4xl mx-auto w-full pt-6 border-t border-deepgreen/20 flex flex-col sm:flex-row items-center justify-between gap-3 font-mono text-[11px] text-deepgreen/60">
        <span>© {new Date().getFullYear()} YAARO Co-Living Technologies Pvt. Ltd.</span>
        <div className="flex flex-wrap items-center gap-4">
          <Link href="/privacy" className="hover:text-tomato underline">
            Privacy Policy
          </Link>
          <Link href="/guidelines" className="hover:text-tomato underline">
            Community Guidelines
          </Link>
        </div>
      </footer>
    </div>
  )
}
