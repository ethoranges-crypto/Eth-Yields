import Header from "@/components/Header";
import YieldTable from "@/components/YieldTable";
import { getYields } from "@/lib/yields";
import { DM_Sans } from "next/font/google";

export const revalidate = 300; // seconds

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
});

export default async function YieldSourcesPage() {
  const { updatedAt, opportunities } = await getYields();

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

        <section className="mx-auto max-w-6xl px-6 py-10">
          <h1 className="text-3xl font-bold text-slate-900 drop-shadow-sm">The Infinite Garden</h1>
          <p className="mt-2 text-slate-700">
            A curated list of ETH-denominated yield strategies.
          </p>
        </section>

        <YieldTable opportunities={opportunities} />
      </div>
    </main>
  );
}