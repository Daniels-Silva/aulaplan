'use client'

import { useEffect, useState } from 'react'
import { Plus, Search, GraduationCap, Pencil, Trash2, X } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { getPerfilProfessor } from '@/lib/auth'

interface Curso {
  id: string
  nome: string
  descricao: string | null
  status: string | null
  created_at: string
}

export default function CursosPage() {
  const [cursos, setCursos] = useState<Curso[]>([])
  const [busca, setBusca] = useState('')
  const [modalAberto, setModalAberto] = useState(false)

  const [nome, setNome] = useState('')
  const [descricao, setDescricao] = useState('')
  const [editandoId, setEditandoId] = useState<string | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')

  async function carregarCursos() {
    setCarregando(true)
    setErro('')

    const { data, error } = await supabase
      .from('cursos')
      .select('id, nome, descricao, status, created_at')
      .order('created_at', { ascending: false })

    if (error) {
      setErro(`Erro ao carregar cursos: ${error.message}`)
    } else {
      setCursos(data || [])
    }
    setCarregando(false)
  }

  useEffect(() => {
    carregarCursos()
  }, [])

  function abrirNovoCurso() {
    setEditandoId(null)
    setNome('')
    setDescricao('')
    setErro('')
    setModalAberto(true)
  }

  function abrirEdicao(curso: Curso) {
    setEditandoId(curso.id)
    setNome(curso.nome)
    setDescricao(curso.descricao || '')
    setErro('')
    setModalAberto(true)
  }

  function fecharModal() {
    setModalAberto(false)
    setEditandoId(null)
    setNome('')
    setDescricao('')
    setErro('')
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

    if (editandoId) {
      const { error } = await supabase
        .from('cursos')
        .update({
          nome,
          descricao: descricao || null,
          updated_at: new Date().toISOString()
        })
        .eq('id', editandoId)

      if (error) {
        setErro(`Erro ao atualizar curso: ${error.message}`)
        setSalvando(false)
        return
      }
    } else {
      const { error } = await supabase.from('cursos').insert({
        pessoa_id: perfil.pessoaId,
        nome,
        descricao: descricao || null,
        status: 'ativo'
      })

      if (error) {
        setErro(`Erro ao cadastrar curso: ${error.message}`)
        setSalvando(false)
        return
      }
    }

    fecharModal()
    await carregarCursos()
    setSalvando(false)
  }

  async function handleExcluir(id: string) {
    if (!confirm('Tem certeza que deseja excluir este curso?')) return

    const { error } = await supabase.from('cursos').delete().eq('id', id)
    if (error) {
      setErro(`Erro ao excluir: ${error.message}`)
    } else {
      await carregarCursos()
    }
  }

  const cursosFiltrados = cursos.filter((c) =>
    c.nome.toLowerCase().includes(busca.toLowerCase())
  )

  return (
    <div className="max-w-5xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-grafite tracking-tight">Cursos</h1>
          <p className="text-sm text-grafite/70 mt-0.5">
            Cadastre e organize os cursos ou níveis de ensino em que leciona.
          </p>
        </div>

        <button
          onClick={abrirNovoCurso}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-terracota px-4 py-2.5 text-sm font-semibold text-offwhite shadow-sm hover:bg-terracota-hover transition-colors"
        >
          <Plus className="h-4 w-4" />
          <span>Novo Curso</span>
        </button>
      </div>

      {/* Barra de Busca */}
      <div className="relative">
        <Search className="h-4 w-4 text-grafite/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar curso pelo nome..."
          className="w-full rounded-xl border border-areia bg-white/90 pl-10 pr-4 py-2.5 text-sm text-grafite placeholder:text-grafite/45 focus:border-terracota focus:bg-white focus:outline-none shadow-2xs"
        />
      </div>

      {erro && !modalAberto && (
        <div className="rounded-xl bg-rose-50 p-3.5 text-sm text-rose-700 border border-rose-200">
          {erro}
        </div>
      )}

      {/* Lista de Cursos */}
      <div className="rounded-2xl bg-white/95 shadow-2xs border border-areia overflow-hidden">
        <div className="px-6 py-4 border-b border-areia/70 bg-areia/20 flex items-center justify-between">
          <span className="font-semibold text-sm text-grafite">
            Cursos cadastrados ({cursosFiltrados.length})
          </span>
        </div>

        {carregando ? (
          <div className="p-6 text-sm text-grafite/60">Carregando cursos...</div>
        ) : cursosFiltrados.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-terracota/15 text-terracota">
              <GraduationCap className="h-5 w-5" />
            </div>
            <p className="text-sm font-medium text-grafite">Nenhum curso encontrado</p>
            <p className="text-xs text-grafite/65">
              Clique em <strong>Novo Curso</strong> acima para cadastrar.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-areia/50">
            {cursosFiltrados.map((curso) => (
              <li
                key={curso.id}
                className="flex items-center justify-between px-6 py-4 hover:bg-offwhite/60 transition-colors"
              >
                <div className="flex items-start gap-3.5">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-areia/60 text-grafite">
                    <GraduationCap className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-grafite">{curso.nome}</h3>
                    {curso.descricao && (
                      <p className="text-sm text-grafite/65 mt-0.5">{curso.descricao}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 ml-4">
                  <button
                    onClick={() => abrirEdicao(curso)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-areia bg-offwhite/60 px-3 py-1.5 text-xs font-medium text-grafite hover:bg-areia/40 transition-colors"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>Editar</span>
                  </button>
                  <button
                    onClick={() => handleExcluir(curso.id)}
                    className="inline-flex items-center justify-center rounded-xl border border-rose-200 bg-white p-1.5 text-rose-600 hover:bg-rose-50 transition-colors"
                    title="Excluir curso"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Modal Criar / Editar Curso */}
      {modalAberto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={fecharModal}
            className="fixed inset-0 bg-grafite/50 backdrop-blur-[1px]"
          />
          <div className="relative z-10 w-full max-w-lg rounded-2xl bg-offwhite shadow-2xl border border-areia overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-areia bg-white">
              <h2 className="font-bold text-grafite">
                {editandoId ? 'Editar Curso' : 'Novo Curso'}
              </h2>
              <button
                onClick={fecharModal}
                className="rounded-lg p-1.5 text-grafite/50 hover:bg-offwhite hover:text-grafite"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSalvar} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-grafite mb-1">
                  Nome do curso *
                </label>
                <input
                  type="text"
                  required
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Ex: Desenvolvimento de Sistemas, Ensino Médio..."
                  className="w-full rounded-xl border border-areia bg-white px-3.5 py-2.5 text-sm text-grafite focus:border-terracota focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-grafite mb-1">
                  Descrição (opcional)
                </label>
                <textarea
                  rows={3}
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                  placeholder="Breve resumo ou observação sobre o curso"
                  className="w-full rounded-xl border border-areia bg-white px-3.5 py-2.5 text-sm text-grafite focus:border-terracota focus:outline-none"
                />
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
                  {salvando ? 'Salvando...' : editandoId ? 'Salvar alterações' : 'Cadastrar curso'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}