import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

export default function TermosPage() {
  return (
    <main className="min-h-screen bg-[#F4F0E8] text-[#292B28] py-12 px-6">
      <div className="max-w-3xl mx-auto space-y-8">
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white border border-[#D8D2C5] overflow-hidden shadow-sm">
              <img
                src="/logo-sederis.png"
                alt="Sederis"
                className="h-9 w-9 scale-110 object-contain"
              />
            </div>
            <div>
              <span className="block font-bold text-lg leading-none">Sederis</span>
              <span className="block text-[11px] font-medium text-[#292B28]/60">
                Gestão Pedagógica
              </span>
            </div>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#292B28]/70 hover:text-[#292B28] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Voltar</span>
          </Link>
        </div>

        <article className="rounded-2xl bg-white p-8 md:p-10 shadow-sm border border-[#D8D2C5] space-y-6 text-sm leading-relaxed text-[#292B28]/85">
          <header className="border-b border-[#D8D2C5] pb-5">
            <h1 className="text-2xl font-bold text-[#292B28]">Termos de Uso</h1>
            <p className="text-xs text-[#292B28]/55 mt-1">
              Última atualização: 31/12/2026
            </p>
          </header>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#292B28]">1. Aceitação dos Termos</h2>
            <p>
              Ao criar uma conta e utilizar o <strong>Sederis</strong>, você concorda com estes Termos de Uso.
              O sistema oferece ferramentas digitais para planejamento de aulas, organização de cursos,
              disciplinas, turmas e armazenamento de materiais pedagógicos.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#292B28]">2. Conta e Responsabilidade</h2>
            <p>
              Você é responsável por manter a confidencialidade do seu e-mail e senha de acesso, bem como
              por todo o conteúdo e arquivos enviados na sua conta.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#292B28]">3. Planos, Limites e Assinaturas</h2>
            <p>
              O Sederis disponibiliza plano gratuito com limites de armazenamento e quantidade de arquivos,
              além de planos pagos mediante assinatura recorrente. Os limites e valores vigentes ficam
              sempre visíveis na plataforma. O cancelamento pode ser solicitado a qualquer momento, sem multa.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#292B28]">4. Propriedade do Conteúdo</h2>
            <p>
              Todos os planos de aula, textos e arquivos enviados pelo professor permanecem de sua exclusiva
              propriedade. O Sederis apenas armazena e disponibiliza esses dados para o próprio titular da conta.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#292B28]">5. Disponibilidade e Suporte</h2>
            <p>
              Trabalhamos para manter a plataforma disponível e segura continuamente. Eventuais manutenções
              programadas ou dúvidas podem ser tratadas pelo canal de suporte oficial do Sederis.
            </p>
          </section>
        </article>
      </div>
    </main>
  )
}