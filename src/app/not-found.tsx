import Link from 'next/link'
import { Home, Compass, ArrowLeft } from 'lucide-react'

export default function NotFound() {
  return (
    <div className="min-h-screen bg-cream text-deepgreen font-serif antialiased flex flex-col justify-between p-4 sm:p-8">
      <header className="max-w-3xl mx-auto w-full pt-4 pb-6 flex items-center justify-between border-b-2 border-deepgreen">
        <Link href="/" className="text-3xl font-black uppercase tracking-tighter text-deepgreen">
          YAARO<span className="text-tomato font-serif italic text-2xl lowercase">.live</span>
        </Link>
        <span className="font-mono text-[10px] uppercase tracking-wider px-2 py-0.5 border border-deepgreen bg-butter text-deepgreen font-bold">
          404 // Page Not Found
        </span>
      </header>

      <main className="max-w-2xl mx-auto w-full my-auto py-12">
        <div className="border-2 border-deepgreen bg-cream-light p-6 sm:p-10 shadow-[8px_8px_0px_#263F32] space-y-6">
          <div className="font-mono text-xs uppercase tracking-widest text-tomato font-bold">
            ERR_404 // UNLISTED ADDRESS
          </div>
          <h1 className="text-4xl sm:text-6xl font-black uppercase tracking-tight text-deepgreen leading-none">
            WRONG DOOR, <span className="font-serif italic font-normal text-tomato lowercase">yaar.</span>
          </h1>
          <p className="font-serif italic text-base text-deepgreen/80 leading-relaxed">
            The page or room dossier you are looking for does not exist or has moved to a new locality.
          </p>

          <div className="flex flex-wrap gap-3 pt-2 font-mono text-xs font-bold uppercase">
            <Link
              href="/"
              className="px-5 py-3 bg-tomato hover:bg-tomato-dark text-cream border border-deepgreen shadow-[3px_3px_0px_#263F32] flex items-center gap-2 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Return Home</span>
            </Link>
            <Link
              href="/rooms"
              className="px-5 py-3 bg-cream hover:bg-butter text-deepgreen border-2 border-deepgreen shadow-[3px_3px_0px_#263F32] flex items-center gap-2 transition-colors"
            >
              <Home className="w-4 h-4 text-tomato" />
              <span>Browse Verified Rooms</span>
            </Link>
            <Link
              href="/discover"
              className="px-5 py-3 bg-deepgreen hover:bg-tomato text-cream border border-deepgreen shadow-[3px_3px_0px_#E95D43] flex items-center gap-2 transition-colors"
            >
              <Compass className="w-4 h-4" />
              <span>Discover Flatmates</span>
            </Link>
          </div>
        </div>
      </main>

      <footer className="max-w-3xl mx-auto w-full pb-4 text-center font-mono text-[10px] text-deepgreen/60">
        © {new Date().getFullYear()} YAARO Co-Living Technologies Pvt. Ltd. • Made for Urban India
      </footer>
    </div>
  )
}
