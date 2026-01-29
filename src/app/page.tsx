// src/app/page.tsx
import Link from "next/link";
import Header from "@/components/Header";
import { DM_Sans } from "next/font/google";

export const revalidate = 300; // seconds (5 minutes)

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
});

export const metadata = {
  title: "ETH Yields - Earn yield on ETH",
  description: "ETH-denominated yield opportunities",
  icons: {
    icon: '/favicon.png',
  },
};

export default async function Home() {
  // REMOVED: const { updatedAt } = await getYields();
  // We don't need to fetch all yields just for the homepage!
  
  return (
    <main className={`min-h-screen relative overflow-hidden ${dmSans.className}`}>
      {/* Background Image - Full Visibility */}
      <div 
        className="fixed inset-0 z-0"
        style={{ 
          backgroundImage: 'url(/background.png)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat'
        }}
      />
      
      {/* Light overlay for text readability */}
      <div className="fixed inset-0 z-[1] bg-gradient-to-b from-white/50 via-white/40 to-white/60" />
      
      {/* Content with higher z-index */}
      <div className="relative z-10">
        {/* Pass undefined for updatedAt - Header will handle it */}
        <Header updatedAt={undefined} />

        {/* HERO */}
        <section className="mx-auto max-w-6xl px-6 py-16">
          <div className="max-w-3xl">
            <h1 className="text-4xl font-bold leading-tight text-slate-900 drop-shadow-sm">
              The Ultimate Productive Asset
            </h1>
            <p className="mt-4 text-lg text-slate-700">
            Ethereum is the "digital oil" of the onchain economy — a productive asset that earns yield by powering transactions, securing the network, and serving as core collateral across DeFi.
            As global digital activity moves onchain, ETH uniquely captures this demand, giving it asymmetric long-term upside. <br /><br />In English, farming ETH will generate outsized dollar denominated yields over time.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/yield-sources"
                className="rounded-lg bg-violet-100/80 border-2 border-violet-200/50 px-6 py-3 font-semibold text-slate-800 hover:bg-violet-200/80 shadow-lg transition-colors"
              >
                Farm Ser?
              </Link>
              
            </div>
          </div>
        </section>

        {/* WHY ETH YIELDS MATTER */}
        <section id="why" className="mx-auto max-w-6xl px-6 py-12">
          <h2 className="text-2xl font-bold text-slate-900 drop-shadow-sm">The Crop🌽</h2>

          <div className="mt-6 grid gap-4 md:grid-cols-3">
            <Card
              title="Outsized Dollar Denominated Yields"
              body="As onchain adoption grows and ETH appreciates, ETH-denominated yield compounds into significantly higher dollar-denominated returns."
            />
            <Card
              title="No impermanent loss"
              body="ETH-denominated LPs avoid impermanent loss - the silent killer of yield."
            />
            <Card
              title="Compound your conviction"
              body="Compound your exposure to the leader in smart contract infrastructure, scalability, developer mindshare, TVL, and real-world asset adoption."
            />
          </div>
        </section>

        {/* ETH IS THE INDEX - With Box */}
        <section className="mx-auto max-w-6xl px-6 py-12">
          <div className="rounded-xl border-2 border-violet-200/50 bg-violet-100/40 p-8 backdrop-blur-sm shadow-lg">
            <h3 className="text-xl font-bold text-slate-900">The Defi Index</h3>
            <ul className="mt-4 space-y-2 text-slate-800">
              <li>ETH is the index: Ethereum captures the aggregate value of DeFi - usage, TVL, developer mindshare, RWAs, institutional adoption, and so much more - so when DeFi grows, ETHs implied value increases</li>
              <li>Tokens are stocks, ETH is the NASDAQ: Individual DeFi tokens are company-level bets, while ETH functions like an index - the base asset that benefits from the success of the entire ecosystem.</li>
             
            </ul>

            <div className="mt-6">
              <Link
                href="/yield-sources"
                className="inline-block rounded-lg bg-violet-100/80 border-2 border-violet-200/50 px-6 py-3 font-semibold text-slate-800 hover:bg-violet-200/80 shadow-lg transition-colors"
              >
                ETH Farms →
              </Link>
            </div>
          </div>
        </section>

        {/* FOOTER - Plain Text */}
        <footer className="px-6 py-8">
          <div className="mx-auto max-w-6xl text-center text-sm text-slate-700 drop-shadow-sm">
            Data is aggregated automatically. Not financial advice. DYOR.
          </div>
        </footer>
      </div>
    </main>
  );
}

function Card({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-xl border-2 border-violet-200/50 bg-violet-100/40 p-5 backdrop-blur-sm shadow-lg hover:shadow-xl transition-shadow">
      <div className="font-bold text-slate-900 drop-shadow-sm">{title}</div>
      <div className="mt-2 text-sm text-slate-800">{body}</div>
    </div>
  );
}