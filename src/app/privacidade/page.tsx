import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

export default function PrivacidadePage() {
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
            <h1 className="text-2xl font-bold text-[#292B28]">Política de Privacidade (LGPD)</h1>
            <p className="text-xs text-[#292B28]/55 mt-1">
              Última atualização: 31/12/2026
            </p>
          </header>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#292B28]">1. Dados Coletados</h2>
            <p>
              Coletamos apenas os dados necessários para o funcionamento do sistema: nome, e-mail,
              informações de cadastro pedagógico (cursos, disciplinas, turmas e aulas) e os arquivos
              enviados voluntariamente pelo usuário.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#292B28]">2. Uso e Armazenamento Seguro</h2>
            <p>
              Seus dados são utilizados exclusivamente para fornecer e manter os recursos do Sederis.
              Utilizamos controle de acesso por usuário (Row Level Security) e armazenamento privado
              com links temporários para impedir o acesso de terceiros aos seus materiais.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#292B28]">3. Compartilhamento de Dados</h2>
            <p>
              Não vendemos nem compartilhamos seus dados pessoais ou pedagógicos com terceiros para fins
              publicitários. O compartilhamento ocorre apenas com provedores de infraestrutura essenciais
              (hospedagem, banco de dados e processamento de pagamentos).
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#292B28]">4. Direitos do Titular</h2>
            <p>
              De acordo com a Lei Geral de Proteção de Dados (LGPD), você pode solicitar a consulta,
              correção ou exclusão da sua conta e dos seus dados a qualquer momento pelo nosso canal de suporte.
            </p>
          </section>
        </article>
      </div>
    </main>
  )
}