import { Suspense } from "react";
import Header from "@/components/Header";
import YieldTable from "@/components/YieldTable";
import { getYields } from "@/lib/yields";
import { DM_Sans } from "next/font/google";

export const revalidate = 300;

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
});

// Loading component
function YieldsLoading() {
  return (
    <section className="mx-auto max-w-6xl px-6 pb-20">
      <div className="rounded-xl border-2 border-violet-200/50 bg-violet-100/40 p-8 backdrop-blur-sm shadow-lg">
        <div className="animate-pulse space-y-4">
          <div className="h-4 bg-violet-200 rounded w-3/4"></div>
          <div className="h-4 bg-violet-200 rounded w-1/2"></div>
          <div className="h-4 bg-violet-200 rounded w-5/6"></div>
        </div>
      </div>
    </section>
  );
}

async function YieldsContent() {
  const { updatedAt, opportunities } = await getYields();
  
  return (
    <>
      <section className="mx-auto max-w-6xl px-6 py-10">
        <h1 className="text-3xl font-bold text-slate-900 drop-shadow-sm">The Infinite Garden</h1>
        <p className="mt-2 text-slate-700">
          A curated list of ETH-denominated yield strategies.
        </p>
      </section>

      <YieldTable opportunities={opportunities} />
    </>
  );
}

export default async function YieldSourcesPage() {
  const { updatedAt } = await getYields();

  return (
    <main className={`min-h-screen relative overflow-hidden ${dmSans.className}`}>
      <div 
        className="fixed inset-0 z-0"
        style={{ 
          backgroundImage: 'url(/background.png)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat'
        }}
      />
      
      <div className="fixed inset-0 z-[1] bg-gradient-to-b from-white/50 via-white/40 to-white/60" />
      
      <div className="relative z-10">
        <Header updatedAt={updatedAt} />

        <Suspense fallback={<YieldsLoading />}>
          <YieldsContent />
        </Suspense>
      </div>
    </main>
  );
}