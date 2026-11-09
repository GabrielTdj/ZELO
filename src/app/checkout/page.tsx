import Link from 'next/link';
import { ArrowLeft, CircleAlert } from 'lucide-react';
import ZeloLogo from '@/components/ZeloLogo';
import ZeloThemeBackground from '@/components/ZeloThemeBackground';

export default function CheckoutPage() {
  return (
    <div className="min-h-screen relative overflow-hidden bg-[var(--bg-primary)] text-[var(--fg-primary)] flex flex-col">
      <ZeloThemeBackground />
      <header className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 min-h-[44px]" aria-label="Voltar ao início">
          <ArrowLeft className="w-4 h-4 text-emerald-600" aria-hidden="true" />
          <ZeloLogo size="sm" showText />
        </Link>
      </header>

      <main id="main-content" className="relative z-10 flex-1 flex items-center px-4 sm:px-6 py-16">
        <section className="w-full max-w-2xl mx-auto rounded-3xl bg-white dark:bg-[#1C1C20] border border-zinc-200 dark:border-zinc-800 p-7 sm:p-10 shadow-[0_18px_50px_-24px_rgba(24,24,27,0.35)]">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-700 dark:text-amber-300 flex items-center justify-center">
            <CircleAlert className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1 className="mt-6 text-3xl sm:text-4xl font-black tracking-[-0.035em] text-balance">Contratação indisponível nesta versão</h1>
          <p className="mt-4 text-base leading-relaxed text-zinc-600 dark:text-zinc-300">
            O catálogo público de planos e preços ainda não possui aprovação comercial registrada. Nenhum pagamento será iniciado por esta tela até que versão, moeda, condições e responsável pela aprovação estejam documentados.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row gap-3">
            <Link href="/" className="btn btn-primary px-7 py-3.5 text-sm">Voltar ao início</Link>
            <Link href="/login" className="btn btn-secondary px-7 py-3.5 text-sm">Acessar ambiente</Link>
          </div>
        </section>
      </main>
    </div>
  );
}
