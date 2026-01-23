import Link from "next/link";
import Header from "@/components/Header";
import { getYields } from "@/lib/yields";
import { DM_Sans } from "next/font/google";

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
    const { updatedAt } = await getYields();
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
        <Header updatedAt={updatedAt} />

        {/* HERO */}
        <section className="mx-auto max-w-6xl px-6 py-16">
          <div className="max-w-3xl">
            <h1 className="text-4xl font-bold leading-tight text-slate-900 drop-shadow-sm">
              Earn yield on ETH without selling your ETH
            </h1>
            <p className="mt-4 text-lg text-slate-700">
              ETH-denominated yield compounds with ETH itself — so if ETH appreciates
              over time, your yield can become supercharged in $ terms.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/yield-sources"
                className="rounded-lg bg-violet-100/80 border-2 border-violet-200/50 px-6 py-3 font-semibold text-slate-800 hover:bg-violet-200/80 shadow-lg transition-colors"
              >
                View Yield Sources
              </Link>
              <a
                href="#why"
                className="rounded-lg border-2 border-violet-400 bg-white/90 px-6 py-3 font-semibold text-violet-700 hover:bg-white shadow-lg transition-colors"
              >
                Learn why ETH matters
              </a>
            </div>
          </div>
        </section>

        {/* WHY ETH YIELDS MATTER */}
        <section id="why" className="mx-auto max-w-6xl px-6 py-12">
          <h2 className="text-2xl font-bold text-slate-900 drop-shadow-sm">Why ETH yields matter</h2>

          <div className="mt-6 grid gap-4 md:grid-cols-3">
            <Card
              title="$-denominated upside + yield"
              body="If ETH appreciates over time, earning yield in ETH can translate into strong $-denominated returns."
            />
            <Card
              title="No impermanent loss"
              body="Focus on ETH-native strategies. Keep clean exposure to ETH without LP-style dilution."
            />
            <Card
              title="ETH captures ecosystem value"
              body="As the leading smart contract ecosystem, DeFi growth tends to increase demand for ETH as collateral and settlement."
            />
          </div>
        </section>

        {/* ETH IS THE INDEX - With Box */}
        <section className="mx-auto max-w-6xl px-6 py-12">
          <div className="rounded-xl border-2 border-violet-200/50 bg-violet-100/40 p-8 backdrop-blur-sm shadow-lg">
            <h3 className="text-xl font-bold text-slate-900">ETH is the index</h3>
            <ul className="mt-4 space-y-2 text-slate-800">
              <li>• DeFi activity ultimately settles into ETH demand (fees, collateral, liquidity).</li>
              <li>• If DeFi does well, ETH often benefits — owning ETH is like owning the S&P 500 of crypto.</li>
              <li>• Pairing ETH exposure with ETH yield is a simple long-term strategy.</li>
            </ul>

            <div className="mt-6">
              <Link
                href="/yield-sources"
                className="inline-block rounded-lg bg-violet-100/80 border-2 border-violet-200/50 px-6 py-3 font-semibold text-slate-800 hover:bg-violet-200/80 shadow-lg transition-colors"
              >
                Go to Yield Sources →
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