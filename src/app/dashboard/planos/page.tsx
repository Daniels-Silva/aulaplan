'use client'

import { useEffect, useState } from 'react'
import { Check, Sparkles, X, ShieldCheck, ArrowRight, Loader2, AlertTriangle } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { getPerfilProfessor } from '@/lib/auth'

interface Plano {
  id: string
  nome: string
  preco: number
  limite_arquivos: number
  limite_storage_bytes: number
}

function formatarStorage(bytes: number) {
  const mb = bytes / (1024 * 1024)
  if (mb >= 1024) return `${(mb / 1024).toFixed(0)} GB`
  return `${mb.toFixed(0)} MB`
}

function formatarPreco(valor: number) {
  return valor.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  })
}

export default function PlanosPage() {
  const [planos, setPlanos] = useState<Plano[]>([])
  const [planoAtivoNome, setPlanoAtivoNome] = useState<string>('Gratuito')
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')

  // Estado do modal de checkout (Upgrade)
  const [modalAberto, setModalAberto] = useState(false)
  const [planoSelecionado, setPlanoSelecionado] = useState<Plano | null>(null)
  const [cpfCnpj, setCpfCnpj] = useState('')
  const [whatsapp, setWhatsapp] = useState('')
  const [processando, setProcessando] = useState(false)
  const [erroModal, setErroModal] = useState('')

  // Estado do modal de cancelamento
  const [modalCancelarAberto, setModalCancelarAberto] = useState(false)
  const [cancelando, setCancelando] = useState(false)
  const [erroCancelar, setErroCancelar] = useState('')

  async function carregarPlanos() {
    setCarregando(true)
    setErro('')

    const [resPlanos, resAssinatura] = await Promise.all([
      supabase
        .from('planos')
        .select('id, nome, preco, limite_arquivos, limite_storage_bytes')
        .order('preco', { ascending: true }),
      supabase
        .from('assinaturas')
        .select('status, planos(nome)')
        .eq('status', 'ativa')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()
    ])

    if (resPlanos.error) {
      setErro(`Erro ao carregar planos: ${resPlanos.error.message}`)
    } else {
      setPlanos(resPlanos.data || [])
    }

    if (resAssinatura.data?.planos) {
      const rel = resAssinatura.data.planos as { nome: string } | { nome: string }[]
      const nome = Array.isArray(rel) ? rel[0]?.nome : rel.nome
      setPlanoAtivoNome(nome || 'Gratuito')
    } else {
      setPlanoAtivoNome('Gratuito')
    }

    // Se já existir documento salvo em pessoas, pré-preenche
    const perfil = await getPerfilProfessor()
    if (perfil) {
      const { data: pessoa } = await supabase
        .from('pessoas')
        .select('documento')
        .eq('id', perfil.pessoaId)
        .maybeSingle()

      if (pessoa?.documento) {
        setCpfCnpj(pessoa.documento)
      }
    }

    setCarregando(false)
  }

  useEffect(() => {
    carregarPlanos()
  }, [])

  function abrirModalUpgrade(plano: Plano) {
    setPlanoSelecionado(plano)
    setErroModal('')
    setSucesso('')
    setModalAberto(true)
  }

  function fecharModal() {
    if (processando) return
    setModalAberto(false)
    setErroModal('')
  }

  async function handleConfirmarAssinatura(e: React.FormEvent) {
    e.preventDefault()
    if (!planoSelecionado) return

    const documentoLimpo = cpfCnpj.replace(/\D/g, '')
    if (documentoLimpo.length !== 11 && documentoLimpo.length !== 14) {
      setErroModal('Informe um CPF (11 dígitos) ou CNPJ (14 dígitos) válido.')
      return
    }

    setProcessando(true)
    setErroModal('')

    try {
      const perfil = await getPerfilProfessor()
      if (!perfil) {
        setErroModal('Sessão expirada. Faça login novamente.')
        setProcessando(false)
        return
      }

      // 1. Salva o CPF/CNPJ na tabela pessoas para futuras cobranças
      await supabase
        .from('pessoas')
        .update({ documento: documentoLimpo })
        .eq('id', perfil.pessoaId)

      // 2. Chama o backend do Asaas com o cpfCnpj
      const response = await fetch('/api/asaas/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pessoaId: perfil.pessoaId,
          nome: perfil.nome,
          email: perfil.email,
          cpfCnpj: documentoLimpo,
          telefone: whatsapp.replace(/\D/g, '') || undefined,
          planoId: planoSelecionado.id
        })
      })

      const data = await response.json()

      if (!response.ok) {
        setErroModal(data?.error || 'Não foi possível iniciar o pagamento no Asaas.')
        setProcessando(false)
        return
      }

      const checkoutUrl = data.invoiceUrl || data.url || data.paymentLink
      if (checkoutUrl) {
        window.location.href = checkoutUrl
      } else {
        setErroModal('Assinatura criada, mas o link de pagamento não foi retornado.')
        setProcessando(false)
      }
    } catch {
      setErroModal('Erro de conexão ao processar sua assinatura. Tente novamente.')
      setProcessando(false)
    }
  }

  async function handleConfirmarCancelamento() {
    setCancelando(true)
    setErroCancelar('')
    setSucesso('')

    try {
      const perfil = await getPerfilProfessor()
      if (!perfil) {
        setErroCancelar('Sessão expirada. Faça login novamente.')
        setCancelando(false)
        return
      }

      const response = await fetch('/api/asaas/cancelar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pessoaId: perfil.pessoaId })
      })

      const data = await response.json()

      if (!response.ok) {
        setErroCancelar(data?.error || 'Não foi possível cancelar sua assinatura.')
        setCancelando(false)
        return
      }

      setModalCancelarAberto(false)
      setSucesso('Sua assinatura foi cancelada com sucesso. Você voltou para o plano Gratuito.')
      await carregarPlanos()
    } catch {
      setErroCancelar('Erro de conexão ao cancelar sua assinatura. Tente novamente.')
    } finally {
      setCancelando(false)
    }
  }

  return (
    <div className="max-w-5xl space-y-8">
      {/* Cabeçalho */}
      <div>
        <h1 className="text-2xl font-bold text-[#292B28] tracking-tight">
          Planos e Assinatura
        </h1>
        <p className="text-sm text-[#292B28]/70 mt-0.5">
          Seu plano atual é{' '}
          <strong className="text-[#292B28]">{planoAtivoNome}</strong>. Escolha o plano
          ideal para a sua rotina de aulas.
        </p>
      </div>

      {erro && (
        <div className="rounded-xl bg-rose-50 p-3.5 text-sm text-rose-700 border border-rose-200">
          {erro}
        </div>
      )}

      {sucesso && (
        <div className="rounded-xl bg-[#A3A88A]/25 p-3.5 text-sm text-[#292B28] border border-[#A3A88A]">
          {sucesso}
        </div>
      )}

      {carregando ? (
        <div className="p-8 text-sm text-[#292B28]/60">Carregando planos...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {planos.map((plano) => {
            const isPro = plano.preco > 0
            const isAtual = planoAtivoNome.toLowerCase() === plano.nome.toLowerCase()

            return (
              <div
                key={plano.id}
                className={`relative rounded-2xl p-7 flex flex-col justify-between border transition-all ${
                  isPro
                    ? 'bg-[#292B28] text-[#F4F0E8] border-[#292B28] shadow-xl'
                    : 'bg-white text-[#292B28] border-[#D8D2C5] shadow-2xs'
                }`}
              >
                {isPro && (
                  <span className="absolute -top-3 right-6 inline-flex items-center gap-1 rounded-full bg-[#B96F50] px-3 py-1 text-[11px] font-bold text-[#F4F0E8] uppercase tracking-wider shadow-sm">
                    <Sparkles className="h-3 w-3" />
                    Recomendado
                  </span>
                )}

                <div className="space-y-5">
                  <div>
                    <h2 className="text-xl font-bold">{plano.nome}</h2>
                    <div className="mt-3 flex items-baseline gap-1">
                      <span className="text-3xl font-extrabold tracking-tight">
                        {plano.preco === 0 ? 'Grátis' : formatarPreco(plano.preco)}
                      </span>
                      {plano.preco > 0 && (
                        <span className="text-sm opacity-70">/mês</span>
                      )}
                    </div>
                  </div>

                  <ul className="space-y-3 text-sm pt-2 border-t border-current/10">
                    <li className="flex items-center gap-2.5">
                      <Check
                        className={`h-4 w-4 shrink-0 ${
                          isPro ? 'text-[#A3A88A]' : 'text-[#B96F50]'
                        }`}
                      />
                      <span>
                        Até <strong>{plano.limite_arquivos}</strong> arquivos enviados
                      </span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <Check
                        className={`h-4 w-4 shrink-0 ${
                          isPro ? 'text-[#A3A88A]' : 'text-[#B96F50]'
                        }`}
                      />
                      <span>
                        <strong>{formatarStorage(plano.limite_storage_bytes)}</strong> de
                        armazenamento
                      </span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <Check
                        className={`h-4 w-4 shrink-0 ${
                          isPro ? 'text-[#A3A88A]' : 'text-[#B96F50]'
                        }`}
                      />
                      <span>Cursos, disciplinas, turmas e planos de aula ilimitados</span>
                    </li>
                    {isPro && (
                      <li className="flex items-center gap-2.5">
                        <Check className="h-4 w-4 shrink-0 text-[#A3A88A]" />
                        <span>Cancelamento livre a qualquer momento, sem multa</span>
                      </li>
                    )}
                  </ul>
                </div>

                <div className="pt-7 space-y-2.5">
                  {isAtual ? (
                    <>
                      <div
                        className={`w-full rounded-xl px-4 py-2.5 text-center text-sm font-semibold border ${
                          isPro
                            ? 'border-[#A3A88A]/50 bg-[#A3A88A]/20 text-[#A3A88A]'
                            : 'border-[#D8D2C5] bg-[#EAE5DA] text-[#292B28]/70'
                        }`}
                      >
                        Seu plano atual
                      </div>

                      {isPro && (
                        <button
                          type="button"
                          onClick={() => {
                            setErroCancelar('')
                            setModalCancelarAberto(true)
                          }}
                          className="w-full text-center text-xs text-[#F4F0E8]/60 hover:text-rose-300 underline-offset-2 hover:underline transition-colors pt-1"
                        >
                          Cancelar assinatura
                        </button>
                      )}
                    </>
                  ) : isPro ? (
                    <button
                      onClick={() => abrirModalUpgrade(plano)}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#B96F50] px-4 py-3 text-sm font-semibold text-[#F4F0E8] hover:bg-[#a65f42] transition-colors shadow-sm"
                    >
                      <span>Fazer Upgrade para {plano.nome}</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  ) : (
                    <div className="w-full rounded-xl border border-[#D8D2C5] px-4 py-2.5 text-center text-sm font-medium text-[#292B28]/60">
                      Plano gratuito
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Modal Rápido de CPF/CNPJ antes do Asaas */}
      {modalAberto && planoSelecionado && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={fecharModal}
            className="fixed inset-0 bg-[#292B28]/60 backdrop-blur-[1px]"
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl bg-[#F4F0E8] shadow-2xl border border-[#D8D2C5] overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#D8D2C5] bg-white">
              <div>
                <h2 className="font-bold text-[#292B28]">
                  Quase lá! Dados para cobrança
                </h2>
                <p className="text-xs text-[#292B28]/60">
                  Plano {planoSelecionado.nome} —{' '}
                  {formatarPreco(planoSelecionado.preco)}/mês
                </p>
              </div>
              <button
                onClick={fecharModal}
                disabled={processando}
                className="rounded-lg p-1.5 text-[#292B28]/50 hover:bg-[#F4F0E8] hover:text-[#292B28]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmarAssinatura} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#292B28] mb-1">
                  CPF ou CNPJ *
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={cpfCnpj}
                  onChange={(e) => setCpfCnpj(e.target.value)}
                  placeholder="Somente números (ex: 12345678900)"
                  maxLength={18}
                  className="w-full rounded-xl border border-[#D8D2C5] bg-white px-3.5 py-2.5 text-sm text-[#292B28] focus:border-[#B96F50] focus:outline-none"
                />
                <p className="text-[11px] text-[#292B28]/55 mt-1">
                  Exigido pelo Asaas para emitir sua cobrança com segurança.
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#292B28] mb-1">
                  WhatsApp (opcional)
                </label>
                <input
                  type="tel"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder="Ex: (19) 99999-9999"
                  maxLength={15}
                  className="w-full rounded-xl border border-[#D8D2C5] bg-white px-3.5 py-2.5 text-sm text-[#292B28] focus:border-[#B96F50] focus:outline-none"
                />
              </div>

              {erroModal && (
                <div className="rounded-xl bg-rose-50 p-3 text-xs text-rose-700 border border-rose-200">
                  {erroModal}
                </div>
              )}

              <div className="flex items-center gap-2 text-[11px] text-[#292B28]/60 pt-1">
                <ShieldCheck className="h-4 w-4 text-[#A3A88A] shrink-0" />
                <span>Pagamento seguro processado via Asaas (Pix, Cartão ou Boleto).</span>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={fecharModal}
                  disabled={processando}
                  className="rounded-xl border border-[#D8D2C5] bg-white px-4 py-2 text-sm font-medium text-[#292B28] hover:bg-[#EAE5DA] disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={processando}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#B96F50] px-5 py-2 text-sm font-semibold text-[#F4F0E8] hover:bg-[#a65f42] disabled:opacity-50"
                >
                  {processando && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>{processando ? 'Redirecionando...' : 'Ir para pagamento'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de Confirmação de Cancelamento */}
      {modalCancelarAberto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => !cancelando && setModalCancelarAberto(false)}
            className="fixed inset-0 bg-[#292B28]/60 backdrop-blur-[1px]"
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl bg-[#F4F0E8] shadow-2xl border border-[#D8D2C5] overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#D8D2C5] bg-white">
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0" />
                <h2 className="font-bold text-[#292B28]">Cancelar assinatura</h2>
              </div>
              <button
                onClick={() => setModalCancelarAberto(false)}
                disabled={cancelando}
                className="rounded-lg p-1.5 text-[#292B28]/50 hover:bg-[#F4F0E8] hover:text-[#292B28]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-sm text-[#292B28]/85">
                Tem certeza que deseja cancelar seu plano <strong>{planoAtivoNome}</strong>?
                Suas cobranças futuras no Asaas serão interrompidas e sua conta voltará para
                os limites do plano <strong>Gratuito</strong>.
              </p>

              <p className="text-xs text-[#292B28]/60">
                Seus cursos, turmas e planos de aula já criados não serão apagados.
              </p>

              {erroCancelar && (
                <div className="rounded-xl bg-rose-50 p-3 text-xs text-rose-700 border border-rose-200">
                  {erroCancelar}
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalCancelarAberto(false)}
                  disabled={cancelando}
                  className="rounded-xl border border-[#D8D2C5] bg-white px-4 py-2 text-sm font-medium text-[#292B28] hover:bg-[#EAE5DA] disabled:opacity-50"
                >
                  Manter plano Pro
                </button>
                <button
                  type="button"
                  onClick={handleConfirmarCancelamento}
                  disabled={cancelando}
                  className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                >
                  {cancelando && <Loader2 className="bg-red-600 hover:bg-red-700 text-white" />}
                  <span>{cancelando ? 'Cancelando...' : 'Sim, cancelar'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}