import Link from 'next/link'
import {
  ArrowRight,
  CalendarDays,
  Check,
  FolderOpen,
  GraduationCap,
  ShieldCheck,
  Sparkles,
  Users
} from 'lucide-react'

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#F4F0E8] text-[#292B28] selection:bg-[#B96F50]/20 selection:text-[#292B28]">
      {/* Cabeçalho / Navegação */}
      <header className="sticky top-0 z-30 border-b border-[#D8D2C5]/80 bg-[#F4F0E8]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white border border-[#D8D2C5] overflow-hidden shadow-sm">
              <img
                src="/logo-sederis.png"
                alt="Sederis"
                className="h-9 w-9 scale-110 object-contain"
              />
            </div>
            <div>
              <span className="block font-bold text-lg tracking-tight leading-none">
                Sederis
              </span>
              <span className="block text-[11px] font-medium text-[#292B28]/60">
                Gestão Pedagógica
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-[#292B28]/75">
            <a href="#recursos" className="hover:text-[#292B28] transition-colors">
              Recursos
            </a>
            <a href="#planos" className="hover:text-[#292B28] transition-colors">
              Planos
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-xl px-4 py-2 text-sm font-semibold text-[#292B28]/80 hover:text-[#292B28] transition-colors"
            >
              Entrar
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-xl bg-[#B96F50] px-4 py-2 text-sm font-semibold text-[#F4F0E8] shadow-sm hover:bg-[#a65f42] transition-colors"
            >
              <span>Começar grátis</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="mx-auto max-w-6xl px-6 pt-16 pb-20 md:pt-24 md:pb-28">
        <div className="mx-auto max-w-3xl text-center space-y-6">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#D8D2C5] bg-white px-4 py-1.5 text-xs font-semibold text-[#292B28]/80 shadow-2xs">
            <Sparkles className="h-3.5 w-3.5 text-[#B96F50]" />
            <span>Ordem, clareza e método para a sua rotina docente</span>
          </span>

          <h1 className="text-4xl font-extrabold tracking-tight text-[#292B28] sm:text-5xl md:text-6xl leading-[1.1]">
            O espaço editorial do professor para{' '}
            <span className="text-[#B96F50]">planejar aulas</span> sem caos.
          </h1>

          <p className="mx-auto max-w-2xl text-base sm:text-lg text-[#292B28]/70 leading-relaxed">
            Organize cursos, disciplinas, turmas, planos de aula e materiais em um só
            lugar. Menos tempo procurando arquivos soltos, mais foco no que importa: ensinar.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Link
              href="/login"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#292B28] px-7 py-3.5 text-sm font-semibold text-[#F4F0E8] shadow-md hover:bg-[#3a3d38] transition-colors"
            >
              <span>Criar conta gratuita</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="#planos"
              className="w-full sm:w-auto inline-flex items-center justify-center rounded-xl border border-[#D8D2C5] bg-white px-7 py-3.5 text-sm font-semibold text-[#292B28] hover:bg-[#EAE5DA] transition-colors"
            >
              Ver planos e preços
            </a>
          </div>

          <p className="text-xs text-[#292B28]/55">
            Sem cartão de crédito para começar • Cancele quando quiser
          </p>
        </div>
      </section>

      {/* Recursos */}
      <section
        id="recursos"
        className="border-y border-[#D8D2C5] bg-white py-20 px-6"
      >
        <div className="mx-auto max-w-6xl space-y-12">
          <div className="max-w-2xl space-y-2">
            <span className="text-xs font-bold uppercase tracking-widest text-[#B96F50]">
              Recursos
            </span>
            <h2 className="text-3xl font-bold tracking-tight text-[#292B28]">
              Tudo o que você precisa para conduzir suas turmas com leveza
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="rounded-2xl border border-[#D8D2C5] bg-[#F4F0E8]/60 p-6 space-y-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#B96F50]/15 text-[#B96F50]">
                <CalendarDays className="h-5 w-5" />
              </div>
              <h3 className="font-bold text-base text-[#292B28]">
                Planos de Aula
              </h3>
              <p className="text-sm text-[#292B28]/70 leading-relaxed">
                Registre objetivos, conteúdo, data, duração e vincule anexos diretamente
                a cada encontro.
              </p>
            </div>

            <div className="rounded-2xl border border-[#D8D2C5] bg-[#F4F0E8]/60 p-6 space-y-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#A3A88A]/25 text-[#292B28]">
                <GraduationCap className="h-5 w-5" />
              </div>
              <h3 className="font-bold text-base text-[#292B28]">
                Cursos e Disciplinas
              </h3>
              <p className="text-sm text-[#292B28]/70 leading-relaxed">
                Estruture sua grade de ensino com clareza para reutilizar e encontrar
                qualquer disciplina em segundos.
              </p>
            </div>

            <div className="rounded-2xl border border-[#D8D2C5] bg-[#F4F0E8]/60 p-6 space-y-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#B96F50]/15 text-[#B96F50]">
                <Users className="h-5 w-5" />
              </div>
              <h3 className="font-bold text-base text-[#292B28]">
                Gestão de Turmas
              </h3>
              <p className="text-sm text-[#292B28]/70 leading-relaxed">
                Acompanhe séries, turnos, salas e anos letivos separados por turma sem
                misturar planejamentos.
              </p>
            </div>

            <div className="rounded-2xl border border-[#D8D2C5] bg-[#F4F0E8]/60 p-6 space-y-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#A3A88A]/25 text-[#292B28]">
                <FolderOpen className="h-5 w-5" />
              </div>
              <h3 className="font-bold text-base text-[#292B28]">
                Arquivos Seguros
              </h3>
              <p className="text-sm text-[#292B28]/70 leading-relaxed">
                Armazenamento privado com acesso protegido exclusivamente para a sua
                conta de professor.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Planos */}
      <section id="planos" className="mx-auto max-w-5xl px-6 py-20 space-y-12">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="text-xs font-bold uppercase tracking-widest text-[#B96F50]">
            Planos
          </span>
          <h2 className="text-3xl font-bold tracking-tight text-[#292B28]">
            Comece de graça e evolua quando precisar
          </h2>
          <p className="text-sm text-[#292B28]/70">
            Sem taxas escondidas. Você pode mudar ou cancelar seu plano a qualquer momento.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Plano Gratuito */}
          <div className="rounded-2xl border border-[#D8D2C5] bg-white p-8 flex flex-col justify-between shadow-2xs">
            <div className="space-y-5">
              <div>
                <h3 className="text-xl font-bold text-[#292B28]">Gratuito</h3>
                <div className="mt-3 flex items-baseline gap-1">
                  <span className="text-3xl font-extrabold tracking-tight">R$ 0</span>
                  <span className="text-sm text-[#292B28]/60">/mês</span>
                </div>
              </div>

              <ul className="space-y-3 text-sm pt-4 border-t border-[#D8D2C5]">
                <li className="flex items-center gap-2.5">
                  <Check className="h-4 w-4 shrink-0 text-[#B96F50]" />
                  <span>Até <strong>5 arquivos</strong> enviados</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="h-4 w-4 shrink-0 text-[#B96F50]" />
                  <span><strong>20 MB</strong> de armazenamento privado</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="h-4 w-4 shrink-0 text-[#B96F50]" />
                  <span>Cursos, disciplinas, turmas e aulas ilimitados</span>
                </li>
              </ul>
            </div>

            <Link
              href="/login"
              className="mt-8 inline-flex w-full items-center justify-center rounded-xl border border-[#D8D2C5] bg-[#F4F0E8] px-4 py-3 text-sm font-semibold text-[#292B28] hover:bg-[#EAE5DA] transition-colors"
            >
              Começar gratuitamente
            </Link>
          </div>

          {/* Plano Pro */}
          <div className="relative rounded-2xl border border-[#292B28] bg-[#292B28] text-[#F4F0E8] p-8 flex flex-col justify-between shadow-xl">
            <span className="absolute -top-3 right-6 inline-flex items-center gap-1 rounded-full bg-[#B96F50] px-3 py-1 text-[11px] font-bold text-[#F4F0E8] uppercase tracking-wider shadow-sm">
              <Sparkles className="h-3 w-3" />
              Recomendado
            </span>

            <div className="space-y-5">
              <div>
                <h3 className="text-xl font-bold">Pro</h3>
                <div className="mt-3 flex items-baseline gap-1">
                  <span className="text-3xl font-extrabold tracking-tight">
                    R$ 39,90
                  </span>
                  <span className="text-sm opacity-70">/mês</span>
                </div>
              </div>

              <ul className="space-y-3 text-sm pt-4 border-t border-white/15">
                <li className="flex items-center gap-2.5">
                  <Check className="h-4 w-4 shrink-0 text-[#A3A88A]" />
                  <span>Muito mais espaço para materiais, PDFs e slides</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="h-4 w-4 shrink-0 text-[#A3A88A]" />
                  <span>Cursos, disciplinas, turmas e planos de aula ilimitados</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="h-4 w-4 shrink-0 text-[#A3A88A]" />
                  <span>Cancelamento livre a qualquer momento, sem multa</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-[#A3A88A]" />
                  <span>Pagamento seguro via Pix, Cartão ou Boleto</span>
                </li>
              </ul>
            </div>

            <Link
              href="/login"
              className="mt-8 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#B96F50] px-4 py-3 text-sm font-semibold text-[#F4F0E8] hover:bg-[#a65f42] transition-colors shadow-sm"
            >
              <span>Assinar o Pro</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Rodapé */}
      <footer className="border-t border-[#D8D2C5] bg-white px-6 py-8">
        <div className="mx-auto flex max-w-6xl flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#292B28]/65">
          <div className="flex items-center gap-2">
            <img
              src="/logo-sederis.png"
              alt="Sederis"
              className="h-5 w-5 object-contain"
            />
            <span className="font-semibold text-[#292B28]">Sederis</span>
            <span>• © {new Date().getFullYear()}</span>
          </div>

          <div className="flex items-center gap-6">
            <Link href="/termos" className="hover:text-[#292B28] transition-colors">
              Termos de Uso
            </Link>
            <Link href="/privacidade" className="hover:text-[#292B28] transition-colors">
              Política de Privacidade
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}