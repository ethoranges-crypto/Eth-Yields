import Link from "next/link";
import { DM_Sans } from "next/font/google";

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
});

type HeaderProps = {
  updatedAt?: string; // ISO timestamp
};

function minsAgo(updatedAt?: string) {
  if (!updatedAt) return null;
  const diffMs = Date.now() - new Date(updatedAt).getTime();
  const mins = Math.max(0, Math.floor(diffMs / 60000));
  return mins;
}

export default function Header({ updatedAt }: HeaderProps) {
  const m = minsAgo(updatedAt);

  return (
    <header className={`border-b-2 border-violet-200/50 bg-violet-100/80 backdrop-blur-md ${dmSans.className}`}>
      <div className="mx-auto flex max-w-6xl items-center gap-6 px-6 py-4">
        <Link href="/" className="flex items-center gap-2 font-bold text-slate-800">
          <img 
            src="/logo.png" 
            alt="ETH Yields Logo" 
            className="h-8 w-8 object-contain"
          />
          <span>ETH YIELDS</span>
        </Link>

        <Link
          href="/yield-sources"
          className="text-sm font-medium text-slate-700 hover:text-violet-600 transition-colors"
        >
          Yield Sources
        </Link>

        <div className="text-sm text-slate-600 font-medium">
          Updated: {m === null ? "—" : `${m}m`} ago
        </div>

        <div className="ml-auto flex items-center gap-4 text-sm font-medium">
          <a
            href="https://discord.com"
            target="_blank"
            rel="noreferrer"
            className="text-slate-700 hover:text-violet-600 transition-colors"
          >
            Discord
          </a>
          <a
            href="https://twitter.com"
            target="_blank"
            rel="noreferrer"
            className="text-slate-700 hover:text-violet-600 transition-colors"
          >
            Twitter
          </a>
        </div>
      </div>
    </header>
  );
}