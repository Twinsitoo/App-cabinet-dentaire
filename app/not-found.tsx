import Link from "next/link";
import { ToothMark } from "@/components/logo";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-4 text-center">
      <div>
        <ToothMark className="mx-auto size-14" />
        <h1 className="mt-6 text-3xl font-extrabold text-ink">Page introuvable</h1>
        <p className="mt-2 text-ink-2">Cette page n&apos;existe pas (ou plus).</p>
        <div className="mt-6 flex justify-center gap-3">
          <Link href="/" className="rounded-xl bg-ink px-5 py-3 text-sm font-semibold text-white">Accueil</Link>
          <Link href="/demo" className="rounded-xl border border-line bg-white px-5 py-3 text-sm font-semibold text-ink">Démo</Link>
        </div>
      </div>
    </main>
  );
}
