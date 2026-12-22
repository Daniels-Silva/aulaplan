'use client'

import { useEffect, useState } from 'react'
import { Plus, Search, Users, BookOpen, Pencil, Trash2, X } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { getPerfilProfessor } from '@/lib/auth'

interface Disciplina {
  id: string
  nome: string
}

interface Turma {
  id: string
  nome: string
  serie_ano: string | null
  periodo: string | null
  ano_letivo: number | null
  disciplina_id: string | null
  status: string | null
  disciplinas?: { nome: string } | { nome: string }[] | null
}

export default function TurmasPage() {
  const [turmas, setTurmas] = useState<Turma[]>([])
  const [disciplinas, setDisciplinas] = useState<Disciplina[]>([])
  const [busca, setBusca] = useState('')
  const [modalAberto, setModalAberto] = useState(false)

  const [nome, setNome] = useState('')
  const [disciplinaId, setDisciplinaId] = useState('')
  const [serieAno, setSerieAno] = useState('')
  const [periodo, setPeriodo] = useState('')
  const [anoLetivo, setAnoLetivo] = useState<string>(new Date().getFullYear().toString())

  const [editandoId, setEditandoId] = useState<string | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')

  async function carregarDados() {
    setCarregando(true)
    setErro('')

    const [resTurmas, resDisciplinas] = await Promise.all([
      supabase
        .from('turmas')
        .select('id, nome, serie_ano, periodo, ano_letivo, disciplina_id, status, disciplinas(nome)')
        .order('created_at', { ascending: false }),
      supabase
        .from('disciplinas')
        .select('id, nome')
        .eq('status', 'ativo')
        .order('nome', { ascending: true })
    ])

    if (resTurmas.error) {
      setErro(`Erro ao carregar turmas: ${resTurmas.error.message}`)
    } else {
      setTurmas(resTurmas.data || [])
    }

    if (!resDisciplinas.error) {
      setDisciplinas(resDisciplinas.data || [])
    }

    setCarregando(false)
  }

  useEffect(() => {
    carregarDados()
  }, [])

  function limparFormulario() {
    setEditandoId(null)
    setNome('')
    setDisciplinaId('')
    setSerieAno('')
    setPeriodo('')
    setAnoLetivo(new Date().getFullYear().toString())
    setErro('')
  }

  function abrirNovaTurma() {
    limparFormulario()
    setModalAberto(true)
  }

  function fecharModal() {
    setModalAberto(false)
    limparFormulario()
  }

  async function handleSalvar(e: React.FormEvent) {
    e.preventDefault()
    setSalvando(true)
    setErro('')

    const perfil = await getPerfilProfessor()
    if (!perfil) {
      setErro('Sessão expirada. Faça login novamente.')
      setSalvando(false)
      return
    }

    const payload = {
      nome,
      disciplina_id: disciplinaId || null,
      serie_ano: serieAno || null,
      periodo: periodo || null,
      ano_letivo: anoLetivo ? parseInt(anoLetivo, 10) : null
    }

    if (editandoId) {
      const { error } = await supabase
        .from('turmas')
        .update({
          ...payload,
          updated_at: new Date().toISOString()
        })
        .eq('id', editandoId)

      if (error) {
        setErro(`Erro ao atualizar turma: ${error.message}`)
        setSalvando(false)
        return
      }
    } else {
      const { error } = await supabase.from('turmas').insert({
        pessoa_id: perfil.pessoaId,
        ...payload,
        status: 'ativo'
      })

      if (error) {
        setErro(`Erro ao cadastrar turma: ${error.message}`)
        setSalvando(false)
        return
      }
    }

    fecharModal()
    await carregarDados()
    setSalvando(false)
  }

  function iniciarEdicao(turma: Turma) {
    setEditandoId(turma.id)
    setNome(turma.nome)
    setDisciplinaId(turma.disciplina_id || '')
    setSerieAno(turma.serie_ano || '')
    setPeriodo(turma.periodo || '')
    setAnoLetivo(turma.ano_letivo ? turma.ano_letivo.toString() : '')
    setErro('')
    setModalAberto(true)
  }

  async function handleExcluir(id: string) {
    if (!confirm('Tem certeza que deseja excluir esta turma?')) return

    const { error } = await supabase.from('turmas').delete().eq('id', id)
    if (error) {
      setErro(`Erro ao excluir: ${error.message}`)
    } else {
      await carregarDados()
    }
  }

  function obterNomeDisciplina(turma: Turma) {
    if (!turma.disciplinas) return null
    if (Array.isArray(turma.disciplinas)) return turma.disciplinas[0]?.nome
    return turma.disciplinas.nome
  }

  const turmasFiltradas = turmas.filter((t) =>
    t.nome.toLowerCase().includes(busca.toLowerCase())
  )

  return (
    <div className="max-w-5xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-grafite tracking-tight">Turmas</h1>
          <p className="text-sm text-grafite/70 mt-0.5">
            Cadastre suas turmas, séries, turnos e períodos letivos.
          </p>
        </div>

        <button
          onClick={abrirNovaTurma}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-terracota px-4 py-2.5 text-sm font-semibold text-offwhite shadow-sm hover:bg-terracota-hover transition-colors"
        >
          <Plus className="h-4 w-4" />
          <span>Nova Turma</span>
        </button>
      </div>

      {/* Barra de Busca */}
      <div className="relative">
        <Search className="h-4 w-4 text-grafite/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar turma pelo nome..."
          className="w-full rounded-xl border border-areia bg-white/90 pl-10 pr-4 py-2.5 text-sm text-grafite placeholder:text-grafite/45 focus:border-terracota focus:bg-white focus:outline-none shadow-2xs"
        />
      </div>

      {erro && !modalAberto && (
        <div className="rounded-xl bg-rose-50 p-3.5 text-sm text-rose-700 border border-rose-200">
          {erro}
        </div>
      )}

      {/* Lista de Turmas */}
      <div className="rounded-2xl bg-white/95 shadow-2xs border border-areia overflow-hidden">
        <div className="px-6 py-4 border-b border-areia/70 bg-areia/20 flex items-center justify-between">
          <span className="font-semibold text-sm text-grafite">
            Turmas cadastradas ({turmasFiltradas.length})
          </span>
        </div>

        {carregando ? (
          <div className="p-6 text-sm text-grafite/60">Carregando turmas...</div>
        ) : turmasFiltradas.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-salvia/25 text-grafite">
              <Users className="h-5 w-5" />
            </div>
            <p className="text-sm font-medium text-grafite">Nenhuma turma encontrada</p>
            <p className="text-xs text-grafite/65">
              Clique em <strong>Nova Turma</strong> acima para cadastrar.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-areia/50">
            {turmasFiltradas.map((turma) => {
              const nomeDisc = obterNomeDisciplina(turma)
              const detalhes = [turma.serie_ano, turma.periodo, turma.ano_letivo]
                .filter(Boolean)
                .join(' • ')

              return (
                <li
                  key={turma.id}
                  className="flex items-center justify-between px-6 py-4 hover:bg-offwhite/60 transition-colors"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-areia/60 text-grafite">
                      <Users className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold text-grafite">{turma.nome}</h3>
                        {nomeDisc && (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-salvia/25 px-2.5 py-0.5 text-xs font-medium text-grafite">
                            <BookOpen className="h-3 w-3 text-grafite/70" />
                            {nomeDisc}
                          </span>
                        )}
                      </div>
                      {detalhes && <p className="text-sm text-grafite/65 mt-0.5">{detalhes}</p>}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 ml-4">
                    <button
                      onClick={() => iniciarEdicao(turma)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-areia bg-offwhite/60 px-3 py-1.5 text-xs font-medium text-grafite hover:bg-areia/40 transition-colors"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>Editar</span>
                    </button>
                    <button
                      onClick={() => handleExcluir(turma.id)}
                      className="inline-flex items-center justify-center rounded-xl border border-rose-200 bg-white p-1.5 text-rose-600 hover:bg-rose-50 transition-colors"
                      title="Excluir turma"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      {/* Modal Criar / Editar Turma */}
      {modalAberto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={fecharModal}
            className="fixed inset-0 bg-grafite/50 backdrop-blur-[1px]"
          />
          <div className="relative z-10 w-full max-w-xl rounded-2xl bg-offwhite shadow-2xl border border-areia overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-areia bg-white">
              <h2 className="font-bold text-grafite">
                {editandoId ? 'Editar Turma' : 'Nova Turma'}
              </h2>
              <button
                onClick={fecharModal}
                className="rounded-lg p-1.5 text-grafite/50 hover:bg-offwhite hover:text-grafite"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSalvar} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-grafite mb-1">
                    Nome da turma *
                  </label>
                  <input
                    type="text"
                    required
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    placeholder="Ex: Turma A, 1º Semestre - ADS..."
                    className="w-full rounded-xl border border-areia bg-white px-3.5 py-2.5 text-sm text-grafite focus:border-terracota focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-grafite mb-1">
                    Disciplina vinculada
                  </label>
                  <select
                    value={disciplinaId}
                    onChange={(e) => setDisciplinaId(e.target.value)}
                    className="w-full rounded-xl border border-areia bg-white px-3 py-2.5 text-sm text-grafite focus:border-terracota focus:outline-none"
                  >
                    <option value="">-- Selecione (opcional) --</option>
                    {disciplinas.map((disc) => (
                      <option key={disc.id} value={disc.id}>
                        {disc.nome}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-grafite mb-1">
                    Série / Sala
                  </label>
                  <input
                    type="text"
                    value={serieAno}
                    onChange={(e) => setSerieAno(e.target.value)}
                    placeholder="Ex: Sala 01, 3ª Série..."
                    className="w-full rounded-xl border border-areia bg-white px-3.5 py-2 text-sm text-grafite focus:border-terracota focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-grafite mb-1">
                    Turno / Período
                  </label>
                  <select
                    value={periodo}
                    onChange={(e) => setPeriodo(e.target.value)}
                    className="w-full rounded-xl border border-areia bg-white px-3 py-2 text-sm text-grafite focus:border-terracota focus:outline-none"
                  >
                    <option value="">-- Selecione --</option>
                    <option value="Manhã">Manhã</option>
                    <option value="Tarde">Tarde</option>
                    <option value="Noite">Noite</option>
                    <option value="Integral">Integral</option>
                    <option value="EAD / Flexível">EAD / Flexível</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-grafite mb-1">
                    Ano Letivo
                  </label>
                  <input
                    type="number"
                    value={anoLetivo}
                    onChange={(e) => setAnoLetivo(e.target.value)}
                    placeholder="2026"
                    className="w-full rounded-xl border border-areia bg-white px-3.5 py-2 text-sm text-grafite focus:border-terracota focus:outline-none"
                  />
                </div>
              </div>

              {erro && (
                <div className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700 border border-rose-200">
                  {erro}
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={fecharModal}
                  className="rounded-xl border border-areia bg-white px-4 py-2 text-sm font-medium text-grafite hover:bg-areia/40"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvando}
                  className="rounded-xl bg-terracota px-5 py-2 text-sm font-semibold text-offwhite hover:bg-terracota-hover disabled:opacity-50"
                >
                  {salvando ? 'Salvando...' : editandoId ? 'Salvar alterações' : 'Cadastrar turma'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}