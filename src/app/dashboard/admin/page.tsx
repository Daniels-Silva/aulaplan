'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  Users,
  Sparkles,
  DollarSign,
  HardDrive,
  Search,
  Copy,
  Check,
  ShieldAlert,
  RefreshCw,
  BookOpen,
  FolderOpen
} from 'lucide-react'
import { supabase } from '@/lib/supabase'

interface UsuarioAdmin {
  id: string
  nome: string
  email: string
  documento: string | null
  planoNome: string
  isPro: boolean
  totalAulas: number
  totalArquivos: number
  storageBytes: number
  createdAt: string
}

interface ResumoAdmin {
  totalUsuarios: number
  totalPro: number
  totalGratuito: number
  mrrEstimado: number
  totalBytesGeral: number
}

function formatarTamanho(bytes: number) {
  if (!bytes || bytes === 0) return '0 MB'
  const mb = bytes / (1024 * 1024)
  if (mb < 1) return `${(bytes / 1024).toFixed(0)} KB`
  if (mb >= 1024) return `${(mb / 1024).toFixed(2)} GB`
  return `${mb.toFixed(1)} MB`
}

function formatarMoeda(valor: number) {
  return valor.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  })
}

function formatarData(iso: string) {
  if (!iso) return '-'
  return new Date(iso).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  })
}

export default function AdminPage() {
  const [resumo, setResumo] = useState<ResumoAdmin | null>(null)
  const [usuarios, setUsuarios] = useState<UsuarioAdmin[]>([])
  const [busca, setBusca] = useState('')
  const [filtroPlano, setFiltroPlano] = useState<'todos' | 'pro' | 'gratuito'>('todos')
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [acessoNegado, setAcessoNegado] = useState(false)
  const [copiadoId, setCopiadoId] = useState<string | null>(null)

  async function carregarAdmin() {
    setCarregando(true)
    setErro('')
    setAcessoNegado(false)

    try {
      const { data: sessionData } = await supabase.auth.getSession()
      const token = sessionData?.session?.access_token

      if (!token) {
        setErro('Sessão expirada. Faça login novamente.')
        setCarregando(false)
        return
      }

      const res = await fetch('/api/admin/usuarios', {
        headers: {
          Authorization: `Bearer ${token}`
        }
      })

      const data = await res.json()

      if (res.status === 403) {
        setAcessoNegado(true)
        setCarregando(false)
        return
      }

      if (!res.ok) {
        setErro(data?.error || 'Erro ao carregar dados do painel admin.')
        setCarregando(false)
        return
      }

      setResumo(data.resumo)
      setUsuarios(data.usuarios || [])
    } catch {
      setErro('Erro de conexão ao buscar dados administrativos.')
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    carregarAdmin()
  }, [])

  function copiarId(id: string) {
    navigator.clipboard.writeText(id)
    setCopiadoId(id)
    setTimeout(() => setCopiadoId(null), 1500)
  }

  const usuariosFiltrados = useMemo(() => {
    return usuarios.filter((u) => {
      if (filtroPlano === 'pro' && !u.isPro) return false
      if (filtroPlano === 'gratuito' && u.isPro) return false

      if (busca.trim()) {
        const termo = busca.toLowerCase()
        const bateNome = u.nome.toLowerCase().includes(termo)
        const bateEmail = u.email.toLowerCase().includes(termo)
        const bateId = u.id.toLowerCase().includes(termo)
        if (!bateNome && !bateEmail && !bateId) return false
      }
      return true
    })
  }, [usuarios, busca, filtroPlano])

  if (acessoNegado) {
    return (
      <div className="max-w-lg mx-auto mt-16 rounded-2xl bg-white p-8 border border-[#D8D2C5] text-center space-y-3 shadow-2xs">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h1 className="text-xl font-bold text-[#292B28]">Acesso restrito</h1>
        <p className="text-sm text-[#292B28]/70">
          Esta área é exclusiva do administrador do AulaPlan.
        </p>
      </div>
    )
  }

  return (
    <div className="max-w-6xl space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#292B28] tracking-tight">
            Painel do Administrador
          </h1>
          <p className="text-sm text-[#292B28]/70 mt-0.5">
            Visão geral de contas, assinaturas, receita estimada e uso de armazenamento.
          </p>
        </div>

        <button
          onClick={carregarAdmin}
          disabled={carregando}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#D8D2C5] bg-white px-4 py-2 text-sm font-medium text-[#292B28] hover:bg-[#EAE5DA] transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${carregando ? 'animate-spin' : ''}`} />
          <span>Atualizar</span>
        </button>
      </div>

      {erro && (
        <div className="rounded-xl bg-rose-50 p-3.5 text-sm text-rose-700 border border-rose-200">
          {erro}
        </div>
      )}

      {/* Cards de Resumo */}
      {resumo && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl bg-white p-5 border border-[#D8D2C5] shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#292B28]/60 uppercase tracking-wider">
                Total de Usuários
              </span>
              <Users className="h-4 w-4 text-[#B96F50]" />
            </div>
            <p className="text-2xl font-bold text-[#292B28] mt-2">
              {resumo.totalUsuarios}
            </p>
            <p className="text-xs text-[#292B28]/55 mt-1">
              {resumo.totalGratuito} no Gratuito
            </p>
          </div>

          <div className="rounded-2xl bg-[#292B28] p-5 border border-[#292B28] text-[#F4F0E8] shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#F4F0E8]/70 uppercase tracking-wider">
                Assinantes Pro
              </span>
              <Sparkles className="h-4 w-4 text-[#A3A88A]" />
            </div>
            <p className="text-2xl font-bold mt-2">{resumo.totalPro}</p>
            <p className="text-xs text-[#A3A88A] mt-1">
              Planos ativos no Asaas
            </p>
          </div>

          <div className="rounded-2xl bg-white p-5 border border-[#D8D2C5] shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#292B28]/60 uppercase tracking-wider">
                MRR Estimado
              </span>
              <DollarSign className="h-4 w-4 text-[#A3A88A]" />
            </div>
            <p className="text-2xl font-bold text-[#292B28] mt-2">
              {formatarMoeda(resumo.mrrEstimado)}
            </p>
            <p className="text-xs text-[#292B28]/55 mt-1">Receita mensal recorrente</p>
          </div>

          <div className="rounded-2xl bg-white p-5 border border-[#D8D2C5] shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#292B28]/60 uppercase tracking-wider">
                Storage Total
              </span>
              <HardDrive className="h-4 w-4 text-[#B96F50]" />
            </div>
            <p className="text-2xl font-bold text-[#292B28] mt-2">
              {formatarTamanho(resumo.totalBytesGeral)}
            </p>
            <p className="text-xs text-[#292B28]/55 mt-1">Ocupado no Supabase</p>
          </div>
        </div>
      )}

      {/* Filtros e Busca */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-[#292B28]/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por nome, e-mail ou ID..."
            className="w-full rounded-xl border border-[#D8D2C5] bg-white pl-10 pr-4 py-2.5 text-sm text-[#292B28] placeholder:text-[#292B28]/40 focus:border-[#B96F50] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1.5 rounded-xl bg-white border border-[#D8D2C5] p-1">
          {(['todos', 'pro', 'gratuito'] as const).map((op) => (
            <button
              key={op}
              onClick={() => setFiltroPlano(op)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold capitalize transition-colors ${
                filtroPlano === op
                  ? 'bg-[#292B28] text-[#F4F0E8]'
                  : 'text-[#292B28]/65 hover:bg-[#F4F0E8]'
              }`}
            >
              {op}
            </button>
          ))}
        </div>
      </div>

      {/* Tabela de Usuários */}
      <div className="rounded-2xl bg-white border border-[#D8D2C5] shadow-2xs overflow-hidden">
        <div className="px-6 py-4 border-b border-[#D8D2C5]/70 flex items-center justify-between">
          <span className="font-semibold text-sm text-[#292B28]">
            Usuários cadastrados ({usuariosFiltrados.length})
          </span>
        </div>

        {carregando ? (
          <div className="p-8 text-sm text-[#292B28]/60">Carregando usuários...</div>
        ) : usuariosFiltrados.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#292B28]/60">
            Nenhum usuário encontrado com esse filtro.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F4F0E8]/60 text-[11px] uppercase tracking-wider text-[#292B28]/60 border-b border-[#D8D2C5]/70">
                <tr>
                  <th className="px-6 py-3 font-semibold">Professor / ID</th>
                  <th className="px-4 py-3 font-semibold">Plano</th>
                  <th className="px-4 py-3 font-semibold">Aulas</th>
                  <th className="px-4 py-3 font-semibold">Arquivos / Uso</th>
                  <th className="px-4 py-3 font-semibold">Cadastro</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D8D2C5]/50">
                {usuariosFiltrados.map((u) => (
                  <tr key={u.id} className="hover:bg-[#F4F0E8]/40 transition-colors">
                    <td className="px-6 py-4">
                      <p className="font-semibold text-[#292B28]">{u.nome}</p>
                      <p className="text-xs text-[#292B28]/65">{u.email}</p>
                      <button
                        type="button"
                        onClick={() => copiarId(u.id)}
                        className="mt-1 inline-flex items-center gap-1 rounded bg-[#F4F0E8] px-1.5 py-0.5 font-mono text-[10px] text-[#292B28]/70 hover:text-[#292B28] transition-colors"
                        title="Copiar pessoa_id"
                      >
                        <span>{u.id.slice(0, 8)}...</span>
                        {copiadoId === u.id ? (
                          <Check className="h-3 w-3 text-emerald-600" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                      </button>
                    </td>

                    <td className="px-4 py-4">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          u.isPro
                            ? 'bg-[#292B28] text-[#A3A88A]'
                            : 'bg-[#EAE5DA] text-[#292B28]/75'
                        }`}
                      >
                        {u.isPro && <Sparkles className="h-3 w-3" />}
                        {u.planoNome}
                      </span>
                    </td>

                    <td className="px-4 py-4">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#292B28]/80">
                        <BookOpen className="h-3.5 w-3.5 text-[#B96F50]" />
                        {u.totalAulas}
                      </span>
                    </td>

                    <td className="px-4 py-4">
                      <div className="inline-flex items-center gap-1.5 text-xs text-[#292B28]/80">
                        <FolderOpen className="h-3.5 w-3.5 text-[#A3A88A]" />
                        <span>
                          <strong>{u.totalArquivos}</strong> arq. ({formatarTamanho(u.storageBytes)})
                        </span>
                      </div>
                    </td>

                    <td className="px-4 py-4 text-xs text-[#292B28]/65">
                      {formatarData(u.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}