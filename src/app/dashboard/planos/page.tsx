'use client'

import { useEffect, useState } from 'react'
import { CheckCircle2, Sparkles, HardDrive, ShieldCheck, ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { getPerfilProfessor } from '@/lib/auth'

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

function formatarTamanhoUsado(bytes: number) {
  if (bytes === 0) return '0 MB'
  const mb = bytes / (1024 * 1024)
  if (mb < 1) return `${(bytes / 1024).toFixed(0)} KB`
  if (mb >= 1024) return `${(mb / 1024).toFixed(2)} GB`
  return `${mb.toFixed(1)} MB`
}

function formatarPreco(preco: number | null) {
  if (!preco || Number(preco) === 0) return 'Grátis'
  return Number(preco).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  })
}

export default function PlanosPage() {
  const [planos, setPlanos] = useState<Plano[]>([])
  const [planoAtualNome, setPlanoAtualNome] = useState('Gratuito')
  const [usadoBytes, setUsadoBytes] = useState(0)
  const [arquivosTotal, setArquivosTotal] = useState(0)
  const [cpfCnpj, setCpfCnpj] = useState('')
  const [carregando, setCarregando] = useState(true)
  const [processandoId, setProcessandoId] = useState<string | null>(null)
  const [erro, setErro] = useState('')

  useEffect(() => {
    async function carregar() {
      const [resPlanos, resAssinatura, resUso] = await Promise.all([
        supabase
          .from('planos')
          .select('id, nome, descricao, limite_arquivos, limite_storage_bytes, preco')
          .eq('status', 'ativo')
          .order('preco', { ascending: true }),
        supabase
          .from('assinaturas')
          .select('status, planos(nome)')
          .eq('status', 'ativa')
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle(),
        supabase
          .from('uso_armazenamento')
          .select('storage_usado_bytes, arquivos_total')
          .maybeSingle()
      ])

      setPlanos((resPlanos.data as Plano[]) || [])

      const planoRel = resAssinatura.data?.planos as
        | { nome: string }
        | { nome: string }[]
        | null
        | undefined
      const nomeAtivo = Array.isArray(planoRel) ? planoRel[0]?.nome : planoRel?.nome
      if (nomeAtivo) setPlanoAtualNome(nomeAtivo)

      setUsadoBytes(Number(resUso.data?.storage_usado_bytes || 0))
      setArquivosTotal(Number(resUso.data?.arquivos_total || 0))
      setCarregando(false)
    }
    carregar()
  }, [])

  async function handleAssinar(plano: Plano) {
    setErro('')

    const apenasDigitos = cpfCnpj.replace(/\D/g, '')
    if (apenasDigitos.length !== 11 && apenasDigitos.length !== 14) {
      setErro('Informe um CPF (11 dígitos) ou CNPJ (14 dígitos) válido para gerar a cobrança.')
      return
    }

    setProcessandoId(plano.id)

    try {
      const perfil = await getPerfilProfessor()
      if (!perfil) {
        setErro('Sessão expirada. Faça login novamente.')
        setProcessandoId(null)
        return
      }

      const p = perfil as {
        pessoaId?: string
        pessoa_id?: string
        id?: string
        nome?: string
        email?: string
      }

      const { data: sessionData } = await supabase.auth.getSession()
      const token = sessionData.session?.access_token

      const res = await fetch('/api/asaas/checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          pessoaId: p.pessoaId || p.pessoa_id || p.id,
          nome: p.nome,
          email: p.email,
          cpfCnpj: apenasDigitos,
          planoId: plano.id
        })
      })

      const dados = await res.json()
      const linkPagamento = dados.invoiceUrl || dados.url

      if (!res.ok || !linkPagamento) {
        setErro(
          dados.error ||
            'Não foi possível iniciar o checkout. Confira suas chaves do Asaas no .env.local.'
        )
        setProcessandoId(null)
        return
      }

      window.location.href = linkPagamento
    } catch {
      setErro('Erro de conexão ao tentar abrir o pagamento.')
      setProcessandoId(null)
    }
  }

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#292B28]/60 hover:text-[#292B28] mb-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Voltar para Visão Geral</span>
          </Link>
          <h1 className="text-2xl font-bold text-[#292B28] tracking-tight">
            Planos e Assinatura
          </h1>
          <p className="text-sm text-[#292B28]/70 mt-0.5">
            Gerencie seu plano atual e libere mais espaço para seus materiais de aula.
          </p>
        </div>

        <div className="rounded-xl bg-white border border-[#D8D2C5] px-4 py-2.5 flex items-center gap-3 text-xs">
          <HardDrive className="h-4 w-4 text-[#B96F50]" />
          <div>
            <p className="font-semibold text-[#292B28]">Plano atual: {planoAtualNome}</p>
            <p className="text-[#292B28]/65">
              Uso: {formatarTamanhoUsado(usadoBytes)} ({arquivosTotal} arquivos)
            </p>
          </div>
        </div>
      </div>

      {erro && (
        <div className="rounded-xl bg-rose-50 p-3.5 text-sm text-rose-700 border border-rose-200">
          {erro}
        </div>
      )}

      {carregando ? (
        <div className="rounded-2xl bg-white p-10 text-center text-sm text-[#292B28]/60 border border-[#D8D2C5]">
          Carregando planos...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {planos.map((plano) => {
            const ehPago = Number(plano.preco || 0) > 0
            const ehAtual = plano.nome.toLowerCase() === planoAtualNome.toLowerCase()

            return (
              <div
                key={plano.id}
                className={`rounded-2xl p-7 border flex flex-col justify-between space-y-6 shadow-2xs ${
                  ehPago
                    ? 'bg-[#292B28] text-[#F4F0E8] border-[#B96F50]'
                    : 'bg-white text-[#292B28] border-[#D8D2C5]'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-xl font-bold flex items-center gap-2">
                      {ehPago && <Sparkles className="h-4 w-4 text-[#B96F50]" />}
                      <span>{plano.nome}</span>
                    </h2>
                    {ehAtual && (
                      <span className="rounded-full bg-[#A3A88A]/30 px-2.5 py-0.5 text-[11px] font-semibold">
                        Plano atual
                      </span>
                    )}
                    {ehPago && !ehAtual && (
                      <span className="rounded-full bg-[#B96F50] px-2.5 py-0.5 text-[11px] font-semibold text-[#F4F0E8]">
                        Recomendado
                      </span>
                    )}
                  </div>

                  <p className={`text-sm ${ehPago ? 'text-[#F4F0E8]/70' : 'text-[#292B28]/70'}`}>
                    {plano.descricao || 'Ideal para organizar sua rotina docente.'}
                  </p>

                  <div className="pt-2">
                    <span className="text-3xl font-bold">{formatarPreco(plano.preco)}</span>
                    {ehPago && (
                      <span className={`text-sm ${ehPago ? 'text-[#F4F0E8]/65' : 'text-[#292B28]/65'}`}>
                        {' '}
                        /mês
                      </span>
                    )}
                  </div>

                  <ul className="space-y-2.5 pt-3 text-sm">
                    <li className="flex items-center gap-2">
                      <CheckCircle2
                        className={`h-4 w-4 shrink-0 ${ehPago ? 'text-[#B96F50]' : 'text-[#A3A88A]'}`}
                      />
                      <span>Até {plano.limite_arquivos || 0} arquivos enviados</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2
                        className={`h-4 w-4 shrink-0 ${ehPago ? 'text-[#B96F50]' : 'text-[#A3A88A]'}`}
                      />
                      <span>{formatarLimiteBytes(plano.limite_storage_bytes)} de armazenamento seguro</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2
                        className={`h-4 w-4 shrink-0 ${ehPago ? 'text-[#B96F50]' : 'text-[#A3A88A]'}`}
                      />
                      <span>Cursos, disciplinas, turmas e aulas ilimitadas</span>
                    </li>
                  </ul>
                </div>

                {ehAtual ? (
                  <button
                    disabled
                    className={`w-full rounded-xl py-2.5 text-sm font-semibold opacity-70 cursor-default ${
                      ehPago ? 'bg-white/15 text-[#F4F0E8]' : 'bg-[#EAE5DA] text-[#292B28]'
                    }`}
                  >
                    Seu plano atual
                  </button>
                ) : ehPago ? (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-[11px] font-medium text-[#F4F0E8]/75 mb-1">
                        CPF ou CNPJ (obrigatório para cobrança)
                      </label>
                      <input
                        type="text"
                        value={cpfCnpj}
                        onChange={(e) => setCpfCnpj(e.target.value)}
                        placeholder="000.000.000-00"
                        maxLength={18}
                        className="w-full rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-sm text-[#F4F0E8] placeholder:text-[#F4F0E8]/40 focus:border-[#B96F50] focus:outline-none"
                      />
                    </div>

                    <button
                      onClick={() => handleAssinar(plano)}
                      disabled={processandoId === plano.id}
                      className="w-full rounded-xl bg-[#B96F50] py-2.5 text-sm font-semibold text-[#F4F0E8] hover:bg-[#a65f42] disabled:opacity-50 transition-colors"
                    >
                      {processandoId === plano.id ? 'Abrindo pagamento...' : 'Fazer Upgrade para Pro'}
                    </button>
                  </div>
                ) : (
                  <div />
                )}
              </div>
            )
          })}
        </div>
      )}

      <p className="text-xs text-[#292B28]/60 flex items-center gap-1.5">
        <ShieldCheck className="h-4 w-4 text-[#A3A88A]" />
        <span>Pagamento processado com segurança pelo Asaas via Pix, boleto ou cartão.</span>
      </p>
    </div>
  )
}