import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'HRA & Rent Split Calculator',
  description:
    'Calculate fair flatmate rent splits, 2-month refundable security deposit shares, and estimated Indian HRA tax exemption under Section 10(13A).',
}

export default function HraLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
