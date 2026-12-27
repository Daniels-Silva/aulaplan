'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  Sparkles,
  CheckCircle2,
  CalendarDays,
  FolderOpen,
  Users,
  ShieldCheck,
  ArrowRight
} from 'lucide-react'
import { supabase } from '@/lib/supabase'

interface Plano {
  id: string
  nome: string
  descricao: string | null
  limite_arquivos: number | null
  limite_storage_bytes: number | null
  preco: number | null
}

function formatarLimiteBytes(bytes: number | null) {
  if (!bytes) return '0 MB'
  const mb = bytes / (1024 * 1024)
  if (mb >= 1024) return `${(mb / 1024).toFixed(0)} GB`
  return `${mb.toFixed(0)} MB`
}

function formatarPreco(preco: number | null) {
  if (!preco || Number(preco) === 0) return 'Grátis'
  return Number(preco).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  })
}

export default function LandingPage() {
  const [planos, setPlanos] = useState<Plano[]>([])
  const [carregando, setCarregando] = useState(true)

  useEffect(() => {
    async function carregarPlanos() {
      const { data } = await supabase
        .from('planos')
        .select('id, nome, descricao, limite_arquivos, limite_storage_bytes, preco')
        .eq('status', 'ativo')
        .order('preco', { ascending: true })

      setPlanos((data as Plano[]) || [])
      setCarregando(false)
    }
    carregarPlanos()
  }, [])

  return (
    <div className="min-h-screen bg-[#F4F0E8] text-[#292B28]">
      {/* Cabeçalho */}
      <header className="sticky top-0 z-30 border-b border-[#D8D2C5] bg-[#F4F0E8]/90 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#B96F50] text-[#F4F0E8] shadow-sm">
              <Sparkles className="h-4 w-4" />
            </div>
            <span className="font-bold text-lg tracking-tight">AulaPlan</span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="#planos"
              className="hidden sm:inline-block text-sm font-medium text-[#292B28]/75 hover:text-[#292B28]"
            >
              Planos
            </Link>
            <Link
              href="/login"
              className="rounded-xl border border-[#D8D2C5] bg-white px-4 py-2 text-sm font-medium text-[#292B28] hover:bg-[#EAE5DA] transition-colors"
            >
              Entrar
            </Link>
            <Link
              href="/login"
              className="rounded-xl bg-[#B96F50] px-4 py-2 text-sm font-semibold text-[#F4F0E8] hover:bg-[#a65f42] transition-colors"
            >
              Começar grátis
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-6 py-16 md:py-24 text-center space-y-6">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#A3A88A]/25 border border-[#A3A88A]/40 px-3.5 py-1 text-xs font-semibold text-[#292B28]">
          Feito para professores modernos
        </span>
        <h1 className="text-4xl md:text-5xl font-bold tracking-tight max-w-3xl mx-auto leading-tight">
          Planeje suas aulas, turmas e materiais em um só lugar.
        </h1>
        <p className="text-base md:text-lg text-[#292B28]/70 max-w-2xl mx-auto">
          Chega de perder tempo procurando PDFs no computador ou anotações soltas.
          Organize cursos, disciplinas, planos de aula e arquivos com segurança.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Link
            href="/login"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#B96F50] px-6 py-3 text-sm font-semibold text-[#F4F0E8] shadow-sm hover:bg-[#a65f42] transition-colors"
          >
            <span>Criar minha conta gratuita</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
          <a
            href="#planos"
            className="inline-flex items-center justify-center rounded-xl border border-[#D8D2C5] bg-white px-6 py-3 text-sm font-medium text-[#292B28] hover:bg-[#EAE5DA] transition-colors"
          >
            Ver planos e preços
          </a>
        </div>
      </section>

      {/* Benefícios */}
      <section className="max-w-6xl mx-auto px-6 pb-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-2xl bg-white p-6 border border-[#D8D2C5] shadow-2xs space-y-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#B96F50]/15 text-[#B96F50]">
              <CalendarDays className="h-5 w-5" />
            </div>
            <h3 className="font-bold text-lg">Aulas organizadas</h3>
            <p className="text-sm text-[#292B28]/70">
              Registre objetivos, conteúdo, metodologia, avaliação e data de cada aula em poucos cliques.
            </p>
          </div>

          <div className="rounded-2xl bg-white p-6 border border-[#D8D2C5] shadow-2xs space-y-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#A3A88A]/25 text-[#292B28]">
              <FolderOpen className="h-5 w-5" />
            </div>
            <h3 className="font-bold text-lg">Pastas e materiais</h3>
            <p className="text-sm text-[#292B28]/70">
              Crie pastas e subpastas para guardar PDFs, slides e atividades acessíveis de qualquer lugar.
            </p>
          </div>

          <div className="rounded-2xl bg-white p-6 border border-[#D8D2C5] shadow-2xs space-y-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#292B28]/10 text-[#292B28]">
              <Users className="h-5 w-5" />
            </div>
            <h3 className="font-bold text-lg">Cursos e turmas</h3>
            <p className="text-sm text-[#292B28]/70">
              Vincule cada plano às suas turmas e disciplinas sem duplicar trabalho durante o semestre.
            </p>
          </div>
        </div>
      </section>

      {/* Planos */}
      <section id="planos" className="bg-[#292B28] text-[#F4F0E8] py-16 md:py-20">
        <div className="max-w-5xl mx-auto px-6 space-y-10">
          <div className="text-center space-y-2">
            <h2 className="text-3xl font-bold tracking-tight">Planos simples e transparentes</h2>
            <p className="text-sm text-[#F4F0E8]/70">
              Comece gratuitamente e faça upgrade quando precisar de mais espaço.
            </p>
          </div>

          {carregando ? (
            <p className="text-center text-sm text-[#F4F0E8]/60">Carregando planos...</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl mx-auto">
              {planos.map((plano) => {
                const ehPago = Number(plano.preco || 0) > 0
                return (
                  <div
                    key={plano.id}
                    className={`rounded-2xl p-7 border flex flex-col justify-between space-y-6 ${
                      ehPago
                        ? 'bg-[#F4F0E8] text-[#292B28] border-[#B96F50]'
                        : 'bg-white/5 text-[#F4F0E8] border-white/15'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xl font-bold">{plano.nome}</h3>
                        {ehPago && (
                          <span className="rounded-full bg-[#B96F50] px-2.5 py-0.5 text-[11px] font-semibold text-[#F4F0E8]">
                            Recomendado
                          </span>
                        )}
                      </div>
                      <p className={`text-sm ${ehPago ? 'text-[#292B28]/70' : 'text-[#F4F0E8]/70'}`}>
                        {plano.descricao || 'Ideal para organizar sua rotina docente.'}
                      </p>
                      <div className="pt-2">
                        <span className="text-3xl font-bold">{formatarPreco(plano.preco)}</span>
                        {ehPago && (
                          <span className="text-sm text-[#292B28]/65"> /mês</span>
                        )}
                      </div>

                      <ul className="space-y-2.5 pt-3 text-sm">
                        <li className="flex items-center gap-2">
                          <CheckCircle2 className={`h-4 w-4 shrink-0 ${ehPago ? 'text-[#B96F50]' : 'text-[#A3A88A]'}`} />
                          <span>Até {plano.limite_arquivos || 0} arquivos enviados</span>
                        </li>
                        <li className="flex items-center gap-2">
                          <CheckCircle2 className={`h-4 w-4 shrink-0 ${ehPago ? 'text-[#B96F50]' : 'text-[#A3A88A]'}`} />
                          <span>{formatarLimiteBytes(plano.limite_storage_bytes)} de armazenamento seguro</span>
                        </li>
                        <li className="flex items-center gap-2">
                          <CheckCircle2 className={`h-4 w-4 shrink-0 ${ehPago ? 'text-[#B96F50]' : 'text-[#A3A88A]'}`} />
                          <span>Cursos, disciplinas, turmas e aulas ilimitadas</span>
                        </li>
                      </ul>
                    </div>

                    <Link
                      href="/login"
                      className={`w-full text-center rounded-xl py-2.5 text-sm font-semibold transition-colors ${
                        ehPago
                          ? 'bg-[#B96F50] text-[#F4F0E8] hover:bg-[#a65f42]'
                          : 'bg-white/10 text-[#F4F0E8] hover:bg-white/20'
                      }`}
                    >
                      {ehPago ? 'Assinar plano Pro' : 'Começar grátis'}
                    </Link>
                  </div>
                )
              })}
            </div>
          )}

          <p className="text-center text-xs text-[#F4F0E8]/55 inline-flex items-center justify-center gap-1.5 w-full">
            <ShieldCheck className="h-4 w-4 text-[#A3A88A]" />
            <span>Pagamento seguro via Pix, boleto ou cartão de crédito.</span>
          </p>
        </div>
      </section>

      {/* Rodapé */}
      <footer className="border-t border-[#D8D2C5] bg-[#F4F0E8] py-8 px-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#292B28]/65">
          <p>© {new Date().getFullYear()} AulaPlan — Todos os direitos reservados.</p>
          <div className="flex items-center gap-5">
            <Link href="/termos" className="hover:text-[#292B28] hover:underline">
              Termos de Uso
            </Link>
            <Link href="/privacidade" className="hover:text-[#292B28] hover:underline">
              Política de Privacidade
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}