import SessionTimer from "@/components/session-timer";
import Sidebar from "@/components/sidebar";
import { viewerIsReviewer } from "@/lib/api";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[var(--bg)]">
      <Sidebar reviewer={await viewerIsReviewer()} />
      <main className="flex-1 min-w-0 bg-[var(--bg)]">
        <div className="relative">
          <SessionTimer />
        </div>
        {children}
      </main>
    </div>
  );
}
