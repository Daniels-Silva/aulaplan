'use client'

import { useEffect, useState, useMemo, useRef } from 'react'
import {
  Plus,
  Search,
  Calendar,
  Clock,
  GraduationCap,
  Paperclip,
  Pencil,
  Trash2,
  Eye,
  Printer,
  X,
  BookOpen,
  Users,
  Filter,
  Copy,
  Upload,
  AlertCircle
} from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { getPerfilProfessor } from '@/lib/auth'

interface OpcaoSimples {
  id: string
  nome: string
}

interface ArquivoOpcao {
  id: string
  nome: string
  storage_key: string
}

interface AulaItem {
  id: string
  titulo: string
  curso_id: string | null
  objetivo: string | null
  conteudo: string | null
  metodologia: string | null
  avaliacao: string | null
  data_aula: string | null
  duracao_min: number | null
  status: string | null
  cursos?: { nome: string } | { nome: string }[] | null
  aula_disciplinas?: { disciplina_id: string; disciplinas?: { nome: string } | { nome: string }[] | null }[]
  aula_turmas?: { turma_id: string; turmas?: { nome: string } | { nome: string }[] | null }[]
  aula_arquivos?: { arquivo_id: string; arquivos?: ArquivoOpcao | ArquivoOpcao[] | null }[]
}

export default function AulasPage() {
  const [aulas, setAulas] = useState<AulaItem[]>([])
  const [cursos, setCursos] = useState<OpcaoSimples[]>([])
  const [disciplinas, setDisciplinas] = useState<OpcaoSimples[]>([])
  const [turmas, setTurmas] = useState<OpcaoSimples[]>([])
  const [arquivosDisponiveis, setArquivosDisponiveis] = useState<ArquivoOpcao[]>([])

  // Filtros e Busca
  const [busca, setBusca] = useState('')
  const [filtroStatus, setFiltroStatus] = useState('todas')
  const [filtroDisciplina, setFiltroDisciplina] = useState('')
  const [filtroTurma, setFiltroTurma] = useState('')

  // Controle de Gaveta (Formulário) e Modal (Visualização)
  const [gavetaAberta, setGavetaAberta] = useState(false)
  const [aulaVisualizando, setAulaVisualizando] = useState<AulaItem | null>(null)

  // Campos do formulário
  const [titulo, setTitulo] = useState('')
  const [cursoId, setCursoId] = useState('')
  const [dataAula, setDataAula] = useState('')
  const [duracaoMin, setDuracaoMin] = useState('50')
  const [status, setStatus] = useState('planejada')
  const [objetivo, setObjetivo] = useState('')
  const [conteudo, setConteudo] = useState('')
  const [metodologia, setMetodologia] = useState('')
  const [avaliacao, setAvaliacao] = useState('')

  // Seleções múltiplas
  const [disciplinasSelecionadas, setDisciplinasSelecionadas] = useState<string[]>([])
  const [turmasSelecionadas, setTurmasSelecionadas] = useState<string[]>([])
  const [arquivosSelecionados, setArquivosSelecionados] = useState<string[]>([])

  const [editandoId, setEditandoId] = useState<string | null>(null)
  const [duplicando, setDuplicando] = useState(false)
  const [carregando, setCarregando] = useState(true)
  const [salvando, setSalvando] = useState(false)
  const [enviandoAnexo, setEnviandoAnexo] = useState(false)
  const [erro, setErro] = useState('')

  const inputAnexoRef = useRef<HTMLInputElement | null>(null)

  async function carregarTudo() {
    setCarregando(true)
    setErro('')

    const [resAulas, resCursos, resDisciplinas, resTurmas, resArquivos] = await Promise.all([
      supabase
        .from('aulas')
        .select(`
          id, titulo, curso_id, objetivo, conteudo, metodologia, avaliacao, data_aula, duracao_min, status,
          cursos ( nome ),
          aula_disciplinas ( disciplina_id, disciplinas ( nome ) ),
          aula_turmas ( turma_id, turmas ( nome ) ),
          aula_arquivos ( arquivo_id, arquivos ( id, nome, storage_key ) )
        `)
        .order('data_aula', { ascending: false, nullsFirst: false })
        .order('created_at', { ascending: false }),
      supabase.from('cursos').select('id, nome').eq('status', 'ativo').order('nome'),
      supabase.from('disciplinas').select('id, nome').eq('status', 'ativo').order('nome'),
      supabase.from('turmas').select('id, nome').eq('status', 'ativo').order('nome'),
      supabase.from('arquivos').select('id, nome, storage_key').order('nome')
    ])

    if (resAulas.error) {
      setErro(`Erro ao carregar aulas: ${resAulas.error.message}`)
    } else {
      setAulas((resAulas.data as unknown as AulaItem[]) || [])
    }

    setCursos(resCursos.data || [])
    setDisciplinas(resDisciplinas.data || [])
    setTurmas(resTurmas.data || [])
    setArquivosDisponiveis(resArquivos.data || [])
    setCarregando(false)
  }

  useEffect(() => {
    carregarTudo()
  }, [])

  const aulasFiltradas = useMemo(() => {
    return aulas.filter((aula) => {
      if (filtroStatus !== 'todas' && (aula.status || 'planejada') !== filtroStatus) {
        return false
      }
      if (
        filtroDisciplina &&
        !aula.aula_disciplinas?.some((d) => d.disciplina_id === filtroDisciplina)
      ) {
        return false
      }
      if (filtroTurma && !aula.aula_turmas?.some((t) => t.turma_id === filtroTurma)) {
        return false
      }
      if (busca.trim()) {
        const termo = busca.toLowerCase()
        const bateTitulo = aula.titulo.toLowerCase().includes(termo)
        const bateConteudo = (aula.conteudo || '').toLowerCase().includes(termo)
        const bateObjetivo = (aula.objetivo || '').toLowerCase().includes(termo)
        if (!bateTitulo && !bateConteudo && !bateObjetivo) return false
      }
      return true
    })
  }, [aulas, filtroStatus, filtroDisciplina, filtroTurma, busca])

  function toggleItem(lista: string[], setLista: (v: string[]) => void, id: string) {
    if (lista.includes(id)) {
      setLista(lista.filter((item) => item !== id))
    } else {
      setLista([...lista, id])
    }
  }

  function limparFormulario() {
    setEditandoId(null)
    setDuplicando(false)
    setTitulo('')
    setCursoId('')
    setDataAula('')
    setDuracaoMin('50')
    setStatus('planejada')
    setObjetivo('')
    setConteudo('')
    setMetodologia('')
    setAvaliacao('')
    setDisciplinasSelecionadas([])
    setTurmasSelecionadas([])
    setArquivosSelecionados([])
    setErro('')
  }

  function abrirNovaAula() {
    limparFormulario()
    setGavetaAberta(true)
  }

  function fecharGaveta() {
    setGavetaAberta(false)
    limparFormulario()
  }

  async function handleUploadAnexoDireto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    setEnviandoAnexo(true)
    setErro('')

    const perfil = await getPerfilProfessor()
    if (!perfil) {
      setErro('Sessão expirada. Faça login novamente.')
      setEnviandoAnexo(false)
      e.target.value = ''
      return
    }

    // 1. Consulta o uso atual e os limites do plano do professor
    const [resUso, resAssinatura, resPlanoGratuito] = await Promise.all([
      supabase
        .from('uso_armazenamento')
        .select('storage_usado_bytes, arquivos_total')
        .maybeSingle(),
      supabase
        .from('assinaturas')
        .select('status, planos(nome, limite_arquivos, limite_storage_bytes)')
        .eq('status', 'ativa')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from('planos')
        .select('nome, limite_arquivos, limite_storage_bytes')
        .eq('nome', 'Gratuito')
        .maybeSingle()
    ])

    const planoAtivoRel = resAssinatura.data?.planos as
      | { nome: string; limite_arquivos: number; limite_storage_bytes: number }
      | { nome: string; limite_arquivos: number; limite_storage_bytes: number }[]
      | null
      | undefined

    const planoAtivo = Array.isArray(planoAtivoRel) ? planoAtivoRel[0] : planoAtivoRel
    const plano = planoAtivo || resPlanoGratuito.data || {
      nome: 'Gratuito',
      limite_arquivos: 5,
      limite_storage_bytes: 20971520
    }

    const bytesUsados = Number(resUso.data?.storage_usado_bytes || 0)
    const arquivosUsados = Number(resUso.data?.arquivos_total || 0)
    const limiteBytes = Number(plano.limite_storage_bytes || 20971520)
    const limiteArquivos = Number(plano.limite_arquivos || 5)

    if (arquivosUsados + 1 > limiteArquivos) {
      setErro(
        `Você chegou ao limite do plano ${plano.nome} (${limiteArquivos} arquivos). Exclua arquivos antigos ou faça upgrade para o plano Pro.`
      )
      setEnviandoAnexo(false)
      e.target.value = ''
      return
    }

    if (bytesUsados + file.size > limiteBytes) {
      const limiteMb = (limiteBytes / (1024 * 1024)).toFixed(0)
      setErro(
        `Espaço insuficiente no plano ${plano.nome} (limite de ${limiteMb} MB). O arquivo "${file.name}" ultrapassa sua cota atual.`
      )
      setEnviandoAnexo(false)
      e.target.value = ''
      return
    }

    // 2. Faz upload no Storage e registra na tabela arquivos
    const nomeLimpo = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
    const storageKey = `${perfil.authUserId}/${Date.now()}_${nomeLimpo}`

    const { error: uploadError } = await supabase.storage
      .from('materiais-aulas')
      .upload(storageKey, file)

    if (uploadError) {
      setErro(`Erro no upload de "${file.name}": ${uploadError.message}`)
      setEnviandoAnexo(false)
      e.target.value = ''
      return
    }

    const { data: novoArquivo, error: dbError } = await supabase
      .from('arquivos')
      .insert({
        pessoa_id: perfil.pessoaId,
        pasta_id: null,
        nome: file.name,
        storage_key: storageKey,
        mime_type: file.type || null,
        tamanho_bytes: file.size
      })
      .select('id, nome, storage_key')
      .single()

    if (dbError || !novoArquivo) {
      setErro(`Arquivo enviado, mas falhou ao registrar no banco: ${dbError?.message || 'Erro'}`)
    } else {
      // Adiciona na lista e já deixa marcado/vinculado nesta aula
      setArquivosDisponiveis((prev) =>
        [...prev, novoArquivo].sort((a, b) => a.nome.localeCompare(b.nome))
      )
      setArquivosSelecionados((prev) => [...prev, novoArquivo.id])
    }

    e.target.value = ''
    setEnviandoAnexo(false)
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

    const dadosAula = {
      curso_id: cursoId || null,
      titulo,
      objetivo: objetivo || null,
      conteudo: conteudo || null,
      metodologia: metodologia || null,
      avaliacao: avaliacao || null,
      data_aula: dataAula || null,
      duracao_min: duracaoMin ? parseInt(duracaoMin, 10) : null,
      status
    }

    let aulaId = editandoId

    if (editandoId) {
      const { error } = await supabase
        .from('aulas')
        .update({ ...dadosAula, updated_at: new Date().toISOString() })
        .eq('id', editandoId)

      if (error) {
        setErro(`Erro ao atualizar aula: ${error.message}`)
        setSalvando(false)
        return
      }

      await Promise.all([
        supabase.from('aula_disciplinas').delete().eq('aula_id', editandoId),
        supabase.from('aula_turmas').delete().eq('aula_id', editandoId),
        supabase.from('aula_arquivos').delete().eq('aula_id', editandoId)
      ])
    } else {
      const { data: novaAula, error } = await supabase
        .from('aulas')
        .insert({
          pessoa_id: perfil.pessoaId,
          ...dadosAula
        })
        .select('id')
        .single()

      if (error || !novaAula) {
        setErro(`Erro ao criar aula: ${error?.message || 'Falha ao obter ID'}`)
        setSalvando(false)
        return
      }

      aulaId = novaAula.id
    }

    if (aulaId) {
      const promessas = []

      if (disciplinasSelecionadas.length > 0) {
        promessas.push(
          supabase.from('aula_disciplinas').insert(
            disciplinasSelecionadas.map((disciplina_id) => ({ aula_id: aulaId, disciplina_id }))
          )
        )
      }

      if (turmasSelecionadas.length > 0) {
        promessas.push(
          supabase.from('aula_turmas').insert(
            turmasSelecionadas.map((turma_id) => ({ aula_id: aulaId, turma_id }))
          )
        )
      }

      if (arquivosSelecionados.length > 0) {
        promessas.push(
          supabase.from('aula_arquivos').insert(
            arquivosSelecionados.map((arquivo_id) => ({ aula_id: aulaId, arquivo_id }))
          )
        )
      }

      promessas.push(
        supabase.from('aula_historico').insert({
          aula_id: aulaId,
          usuario_id: perfil.usuarioId,
          acao: editandoId ? 'edicao' : 'criacao',
          descricao: editandoId ? `Aula "${titulo}" atualizada` : `Aula "${titulo}" criada`
        })
      )

      await Promise.all(promessas)
    }

    fecharGaveta()
    await carregarTudo()
    setSalvando(false)
  }

  function iniciarEdicao(aula: AulaItem) {
    setEditandoId(aula.id)
    setDuplicando(false)
    setTitulo(aula.titulo)
    setCursoId(aula.curso_id || '')
    setDataAula(aula.data_aula || '')
    setDuracaoMin(aula.duracao_min ? aula.duracao_min.toString() : '')
    setStatus(aula.status || 'planejada')
    setObjetivo(aula.objetivo || '')
    setConteudo(aula.conteudo || '')
    setMetodologia(aula.metodologia || '')
    setAvaliacao(aula.avaliacao || '')

    setDisciplinasSelecionadas(aula.aula_disciplinas?.map((d) => d.disciplina_id) || [])
    setTurmasSelecionadas(aula.aula_turmas?.map((t) => t.turma_id) || [])
    setArquivosSelecionados(aula.aula_arquivos?.map((a) => a.arquivo_id) || [])
    setErro('')
    setGavetaAberta(true)
  }

  function iniciarDuplicacao(aula: AulaItem) {
    setEditandoId(null)
    setDuplicando(true)
    setTitulo(`${aula.titulo} (Cópia)`)
    setCursoId(aula.curso_id || '')
    setDataAula('')
    setDuracaoMin(aula.duracao_min ? aula.duracao_min.toString() : '50')
    setStatus('rascunho')
    setObjetivo(aula.objetivo || '')
    setConteudo(aula.conteudo || '')
    setMetodologia(aula.metodologia || '')
    setAvaliacao(aula.avaliacao || '')

    setDisciplinasSelecionadas(aula.aula_disciplinas?.map((d) => d.disciplina_id) || [])
    setTurmasSelecionadas(aula.aula_turmas?.map((t) => t.turma_id) || [])
    setArquivosSelecionados(aula.aula_arquivos?.map((a) => a.arquivo_id) || [])
    setErro('')
    setGavetaAberta(true)
  }

  async function handleExcluir(id: string) {
    if (!confirm('Tem certeza que deseja excluir este plano de aula?')) return

    const { error } = await supabase.from('aulas').delete().eq('id', id)
    if (error) {
      setErro(`Erro ao excluir aula: ${error.message}`)
    } else {
      await carregarTudo()
    }
  }

  async function handleAbrirAnexo(storageKey: string) {
    const { data, error } = await supabase.storage
      .from('materiais-aulas')
      .createSignedUrl(storageKey, 60)

    if (error || !data?.signedUrl) {
      setErro(`Erro ao abrir material: ${error?.message || 'URL indisponível'}`)
      return
    }
    window.open(data.signedUrl, '_blank', 'noopener,noreferrer')
  }

  function extrairNome(rel: { nome: string } | { nome: string }[] | null | undefined) {
    if (!rel) return null
    return Array.isArray(rel) ? rel[0]?.nome : rel.nome
  }

  return (
    <div className="max-w-6xl space-y-6">
      {/* Cabeçalho da Página */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-grafite tracking-tight">Minhas Aulas</h1>
          <p className="text-sm text-grafite/70 mt-0.5">
            Organize seus roteiros pedagógicos, vincule turmas e anexe materiais de apoio.
          </p>
        </div>

        <button
          onClick={abrirNovaAula}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-terracota px-4 py-2.5 text-sm font-semibold text-offwhite shadow-sm hover:bg-terracota-hover transition-colors"
        >
          <Plus className="h-4 w-4" />
          <span>Nova Aula</span>
        </button>
      </div>

      {/* Abas de Status + Barra de Filtros */}
      <div className="rounded-2xl bg-white/90 p-4 shadow-2xs border border-areia space-y-4">
        <div className="flex flex-wrap items-center gap-2 border-b border-areia/60 pb-3">
          {[
            { id: 'todas', label: 'Todas', count: aulas.length },
            {
              id: 'planejada',
              label: 'Planejadas',
              count: aulas.filter((a) => (a.status || 'planejada') === 'planejada').length
            },
            {
              id: 'rascunho',
              label: 'Rascunhos',
              count: aulas.filter((a) => a.status === 'rascunho').length
            },
            {
              id: 'concluida',
              label: 'Concluídas',
              count: aulas.filter((a) => a.status === 'concluida').length
            }
          ].map((aba) => {
            const ativa = filtroStatus === aba.id
            return (
              <button
                key={aba.id}
                onClick={() => setFiltroStatus(aba.id)}
                className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  ativa
                    ? 'bg-terracota text-offwhite'
                    : 'bg-offwhite text-grafite/75 hover:bg-areia/60 hover:text-grafite'
                }`}
              >
                <span>{aba.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.2 text-[11px] ${
                    ativa ? 'bg-black/20 text-offwhite' : 'bg-white text-grafite/80'
                  }`}
                >
                  {aba.count}
                </span>
              </button>
            )
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="h-4 w-4 text-grafite/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar por tema, objetivo ou conteúdo..."
              className="w-full rounded-xl border border-areia bg-offwhite/60 pl-10 pr-3 py-2 text-sm text-grafite placeholder:text-grafite/45 focus:border-terracota focus:bg-white focus:outline-none"
            />
          </div>

          <div className="relative">
            <Filter className="h-4 w-4 text-grafite/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <select
              value={filtroDisciplina}
              onChange={(e) => setFiltroDisciplina(e.target.value)}
              className="w-full rounded-xl border border-areia bg-offwhite/60 pl-10 pr-3 py-2 text-sm text-grafite/85 focus:border-terracota focus:bg-white focus:outline-none"
            >
              <option value="">Todas as disciplinas</option>
              {disciplinas.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.nome}
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={filtroTurma}
              onChange={(e) => setFiltroTurma(e.target.value)}
              className="w-full rounded-xl border border-areia bg-offwhite/60 px-3.5 py-2 text-sm text-grafite/85 focus:border-terracota focus:bg-white focus:outline-none"
            >
              <option value="">Todas as turmas</option>
              {turmas.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nome}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {erro && !gavetaAberta && (
        <div className="rounded-xl bg-rose-50 p-3.5 text-sm text-rose-700 border border-rose-200">
          {erro}
        </div>
      )}

      {/* Listagem de Planos de Aula */}
      <div className="space-y-4">
        {carregando ? (
          <div className="rounded-2xl bg-white/90 p-8 text-center text-sm text-grafite/60 border border-areia">
            Carregando seus planos de aula...
          </div>
        ) : aulasFiltradas.length === 0 ? (
          <div className="rounded-2xl bg-white/90 p-12 text-center border border-areia space-y-3">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-terracota/15 text-terracota">
              <Calendar className="h-6 w-6" />
            </div>
            <h3 className="font-semibold text-grafite">Nenhuma aula encontrada</h3>
            <p className="text-sm text-grafite/65 max-w-md mx-auto">
              {aulas.length === 0
                ? 'Você ainda não criou nenhum plano de aula. Clique no botão abaixo para começar.'
                : 'Nenhuma aula corresponde aos filtros aplicados no momento.'}
            </p>
            {aulas.length === 0 && (
              <button
                onClick={abrirNovaAula}
                className="inline-flex items-center gap-2 rounded-xl bg-terracota px-4 py-2 text-sm font-semibold text-offwhite hover:bg-terracota-hover"
              >
                <Plus className="h-4 w-4" />
                <span>Criar primeira aula</span>
              </button>
            )}
          </div>
        ) : (
          aulasFiltradas.map((aula) => {
            const nomeCurso = extrairNome(aula.cursos)
            const nomesDisc =
              aula.aula_disciplinas?.map((d) => extrairNome(d.disciplinas)).filter(Boolean) || []
            const nomesTurmas =
              aula.aula_turmas?.map((t) => extrairNome(t.turmas)).filter(Boolean) || []
            const anexos =
              (aula.aula_arquivos
                ?.map((a) => (Array.isArray(a.arquivos) ? a.arquivos[0] : a.arquivos))
                .filter(Boolean) as ArquivoOpcao[]) || []

            return (
              <div
                key={aula.id}
                className="rounded-2xl bg-white/95 p-6 shadow-2xs border border-areia hover:border-terracota/50 transition-all space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                          aula.status === 'concluida'
                            ? 'bg-salvia/30 text-grafite border border-salvia'
                            : aula.status === 'rascunho'
                            ? 'bg-areia/70 text-grafite/80 border border-areia'
                            : 'bg-terracota/15 text-terracota border border-terracota/30'
                        }`}
                      >
                        {aula.status || 'planejada'}
                      </span>

                      {aula.data_aula && (
                        <span className="inline-flex items-center gap-1 text-xs text-grafite/65">
                          <Calendar className="h-3.5 w-3.5 text-salvia" />
                          {new Date(aula.data_aula + 'T12:00:00').toLocaleDateString('pt-BR')}
                        </span>
                      )}

                      {aula.duracao_min && (
                        <span className="inline-flex items-center gap-1 text-xs text-grafite/65">
                          <Clock className="h-3.5 w-3.5 text-salvia" />
                          {aula.duracao_min} min
                        </span>
                      )}

                      {nomeCurso && (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-terracota bg-terracota/10 px-2.5 py-0.5 rounded-md">
                          <GraduationCap className="h-3.5 w-3.5" />
                          {nomeCurso}
                        </span>
                      )}
                    </div>

                    <h3 className="text-lg font-bold text-grafite">{aula.titulo}</h3>
                  </div>

                  {/* Ações do Card */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      onClick={() => setAulaVisualizando(aula)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-areia bg-offwhite/60 px-3 py-1.5 text-xs font-medium text-grafite hover:bg-areia/40 hover:text-terracota transition-colors"
                      title="Visualizar plano completo"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>Visualizar</span>
                    </button>

                    <button
                      onClick={() => iniciarDuplicacao(aula)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-areia bg-offwhite/60 px-3 py-1.5 text-xs font-medium text-grafite hover:bg-areia/40 transition-colors"
                      title="Duplicar esta aula como rascunho"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      <span>Duplicar</span>
                    </button>

                    <button
                      onClick={() => iniciarEdicao(aula)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-areia bg-offwhite/60 px-3 py-1.5 text-xs font-medium text-grafite hover:bg-areia/40 transition-colors"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>Editar</span>
                    </button>

                    <button
                      onClick={() => handleExcluir(aula.id)}
                      className="inline-flex items-center justify-center rounded-xl border border-rose-200 bg-white p-1.5 text-rose-600 hover:bg-rose-50 transition-colors"
                      title="Excluir aula"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Etiquetas de Disciplinas e Turmas */}
                {(nomesDisc.length > 0 || nomesTurmas.length > 0) && (
                  <div className="flex flex-wrap gap-2">
                    {nomesDisc.map((nd, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-salvia/25 px-2.5 py-1 text-xs text-grafite font-medium"
                      >
                        <BookOpen className="h-3 w-3 text-grafite/70" />
                        {nd}
                      </span>
                    ))}
                    {nomesTurmas.map((nt, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-areia/60 px-2.5 py-1 text-xs text-grafite font-medium"
                      >
                        <Users className="h-3 w-3 text-grafite/70" />
                        {nt}
                      </span>
                    ))}
                  </div>
                )}

                {/* Resumo Pedagógico */}
                {(aula.objetivo || aula.conteudo) && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1 text-sm">
                    {aula.objetivo && (
                      <div className="rounded-xl bg-offwhite/80 p-3 border border-areia/60">
                        <span className="block text-[11px] font-semibold uppercase tracking-wider text-grafite/50 mb-0.5">
                          Objetivo
                        </span>
                        <p className="text-grafite/85 line-clamp-2">{aula.objetivo}</p>
                      </div>
                    )}
                    {aula.conteudo && (
                      <div className="rounded-xl bg-offwhite/80 p-3 border border-areia/60">
                        <span className="block text-[11px] font-semibold uppercase tracking-wider text-grafite/50 mb-0.5">
                          Conteúdo
                        </span>
                        <p className="text-grafite/85 line-clamp-2">{aula.conteudo}</p>
                      </div>
                    )}
                  </div>
                )}

                {/* Anexos */}
                {anexos.length > 0 && (
                  <div className="pt-3 border-t border-areia/60 flex flex-wrap items-center gap-2">
                    <span className="text-xs font-medium text-grafite/55">Materiais:</span>
                    {anexos.map((anexo) => (
                      <button
                        key={anexo.id}
                        type="button"
                        onClick={() => handleAbrirAnexo(anexo.storage_key)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-offwhite px-2.5 py-1 text-xs font-medium text-grafite border border-areia/80 hover:bg-terracota/10 hover:text-terracota hover:border-terracota/40 transition-colors"
                      >
                        <Paperclip className="h-3 w-3" />
                        {anexo.nome}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )
          })
        )}
      </div>

      {/* GAVETA LATERAL (DRAWER) PARA CRIAR / EDITAR / DUPLICAR AULA */}
      {gavetaAberta && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            onClick={fecharGaveta}
            className="fixed inset-0 bg-grafite/50 backdrop-blur-[1px]"
          />
          <div className="relative z-10 w-full max-w-2xl bg-offwhite h-full shadow-2xl flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-areia bg-white">
              <div>
                <h2 className="text-lg font-bold text-grafite">
                  {editandoId
                    ? 'Editar Plano de Aula'
                    : duplicando
                    ? 'Duplicar Plano de Aula'
                    : 'Novo Plano de Aula'}
                </h2>
                <p className="text-xs text-grafite/65">
                  {duplicando
                    ? 'Revise os dados copiados antes de salvar o novo plano.'
                    : 'Preencha os campos pedagógicos e vincule seus materiais.'}
                </p>
              </div>
              <button
                onClick={fecharGaveta}
                className="rounded-lg p-2 text-grafite/50 hover:bg-offwhite hover:text-grafite"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSalvar} className="flex-1 overflow-y-auto p-6 space-y-5">
              {/* Banner de aviso quando estiver duplicando */}
              {duplicando && (
                <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-sm text-amber-900">
                  <AlertCircle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                  <p>
                    Aula duplicada como <strong>rascunho</strong>. Atente-se à{' '}
                    <strong>Data da Aula</strong>, à <strong>Disciplina</strong> e à{' '}
                    <strong>Turma</strong> antes de salvar.
                  </p>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-grafite mb-1">
                  Título / Tema da Aula *
                </label>
                <input
                  type="text"
                  required
                  value={titulo}
                  onChange={(e) => setTitulo(e.target.value)}
                  placeholder="Ex: Aula 01 - Introdução a Algoritmos e Variáveis"
                  className="w-full rounded-xl border border-areia bg-white px-3.5 py-2.5 text-sm text-grafite focus:border-terracota focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-grafite mb-1">Curso</label>
                  <select
                    value={cursoId}
                    onChange={(e) => setCursoId(e.target.value)}
                    className="w-full rounded-xl border border-areia bg-white px-3 py-2 text-sm text-grafite focus:border-terracota focus:outline-none"
                  >
                    <option value="">-- Selecione (opcional) --</option>
                    {cursos.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nome}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-grafite mb-1">Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="w-full rounded-xl border border-areia bg-white px-3 py-2 text-sm text-grafite focus:border-terracota focus:outline-none"
                  >
                    <option value="rascunho">Rascunho</option>
                    <option value="planejada">Planejada</option>
                    <option value="concluida">Concluída</option>
                  </select>
                </div>

                <div>
                  <label className="flex items-center justify-between text-sm font-medium text-grafite mb-1">
                    <span>Data da Aula</span>
                    {duplicando && !dataAula && (
                      <span className="text-[11px] font-semibold text-amber-700">
                        Defina a nova data
                      </span>
                    )}
                  </label>
                  <input
                    type="date"
                    value={dataAula}
                    onChange={(e) => setDataAula(e.target.value)}
                    className={`w-full rounded-xl border px-3 py-2 text-sm text-grafite focus:outline-none transition-colors ${
                      duplicando && !dataAula
                        ? 'border-amber-400 bg-amber-50/70 ring-1 ring-amber-300 focus:border-amber-500'
                        : 'border-areia bg-white focus:border-terracota'
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-grafite mb-1">
                    Duração (minutos)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={duracaoMin}
                    onChange={(e) => setDuracaoMin(e.target.value)}
                    className="w-full rounded-xl border border-areia bg-white px-3 py-2 text-sm text-grafite focus:border-terracota focus:outline-none"
                  />
                </div>
              </div>

              {/* Vínculos múltiplos */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div
                  className={`rounded-xl border p-3 bg-white transition-colors ${
                    duplicando ? 'border-amber-300 ring-1 ring-amber-200/70' : 'border-areia'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 mb-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-grafite/60">
                      Disciplinas
                    </p>
                    {duplicando && (
                      <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                        Revisar
                      </span>
                    )}
                  </div>
                  {disciplinas.length === 0 ? (
                    <p className="text-xs text-grafite/45">Nenhuma cadastrada.</p>
                  ) : (
                    <div className="space-y-1.5 max-h-32 overflow-y-auto">
                      {disciplinas.map((d) => (
                        <label key={d.id} className="flex items-center gap-2 text-xs cursor-pointer">
                          <input
                            type="checkbox"
                            checked={disciplinasSelecionadas.includes(d.id)}
                            onChange={() =>
                              toggleItem(disciplinasSelecionadas, setDisciplinasSelecionadas, d.id)
                            }
                            className="rounded border-areia text-terracota focus:ring-terracota"
                          />
                          <span className="truncate text-grafite">{d.nome}</span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>

                <div
                  className={`rounded-xl border p-3 bg-white transition-colors ${
                    duplicando ? 'border-amber-300 ring-1 ring-amber-200/70' : 'border-areia'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 mb-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-grafite/60">
                      Turmas
                    </p>
                    {duplicando && (
                      <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                        Revisar
                      </span>
                    )}
                  </div>
                  {turmas.length === 0 ? (
                    <p className="text-xs text-grafite/45">Nenhuma cadastrada.</p>
                  ) : (
                    <div className="space-y-1.5 max-h-32 overflow-y-auto">
                      {turmas.map((t) => (
                        <label key={t.id} className="flex items-center gap-2 text-xs cursor-pointer">
                          <input
                            type="checkbox"
                            checked={turmasSelecionadas.includes(t.id)}
                            onChange={() =>
                              toggleItem(turmasSelecionadas, setTurmasSelecionadas, t.id)
                            }
                            className="rounded border-areia text-terracota focus:ring-terracota"
                          />
                          <span className="truncate text-grafite">{t.nome}</span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-xl border border-areia p-3 bg-white flex flex-col">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-grafite/60">
                      Materiais
                    </p>
                    <button
                      type="button"
                      onClick={() => inputAnexoRef.current?.click()}
                      disabled={enviandoAnexo}
                      className="inline-flex items-center gap-1 rounded-md bg-terracota/10 px-1.5 py-0.5 text-[10px] font-semibold text-terracota hover:bg-terracota/20 disabled:opacity-50 transition-colors"
                      title="Enviar novo arquivo do computador"
                    >
                      <Upload className="h-2.5 w-2.5" />
                      <span>{enviandoAnexo ? 'Subindo...' : 'Enviar novo'}</span>
                    </button>
                    <input
                      ref={inputAnexoRef}
                      type="file"
                      onChange={handleUploadAnexoDireto}
                      className="hidden"
                    />
                  </div>

                  {arquivosDisponiveis.length === 0 ? (
                    <p className="text-xs text-grafite/45">Nenhum arquivo.</p>
                  ) : (
                    <div className="space-y-1.5 max-h-32 overflow-y-auto">
                      {arquivosDisponiveis.map((arq) => (
                        <label key={arq.id} className="flex items-center gap-2 text-xs cursor-pointer">
                          <input
                            type="checkbox"
                            checked={arquivosSelecionados.includes(arq.id)}
                            onChange={() =>
                              toggleItem(arquivosSelecionados, setArquivosSelecionados, arq.id)
                            }
                            className="rounded border-areia text-terracota focus:ring-terracota"
                          />
                          <span className="truncate text-grafite">{arq.nome}</span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-grafite mb-1">
                  Objetivos de Aprendizagem
                </label>
                <textarea
                  rows={3}
                  value={objetivo}
                  onChange={(e) => setObjetivo(e.target.value)}
                  placeholder="O que os alunos devem compreender ao final da aula..."
                  className="w-full rounded-xl border border-areia bg-white px-3.5 py-2 text-sm text-grafite focus:border-terracota focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-grafite mb-1">
                  Conteúdo Programático
                </label>
                <textarea
                  rows={3}
                  value={conteudo}
                  onChange={(e) => setConteudo(e.target.value)}
                  placeholder="Tópicos, conceitos e exemplos abordados..."
                  className="w-full rounded-xl border border-areia bg-white px-3.5 py-2 text-sm text-grafite focus:border-terracota focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-grafite mb-1">
                  Metodologia / Estratégia
                </label>
                <textarea
                  rows={2}
                  value={metodologia}
                  onChange={(e) => setMetodologia(e.target.value)}
                  placeholder="Ex: Aula expositiva dialogada, prática em laboratório..."
                  className="w-full rounded-xl border border-areia bg-white px-3.5 py-2 text-sm text-grafite focus:border-terracota focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-grafite mb-1">
                  Avaliação / Atividade
                </label>
                <textarea
                  rows={2}
                  value={avaliacao}
                  onChange={(e) => setAvaliacao(e.target.value)}
                  placeholder="Forma de verificação da aprendizagem ou exercício..."
                  className="w-full rounded-xl border border-areia bg-white px-3.5 py-2 text-sm text-grafite focus:border-terracota focus:outline-none"
                />
              </div>

              {erro && (
                <div className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700 border border-rose-200">
                  {erro}
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-areia">
                <button
                  type="button"
                  onClick={fecharGaveta}
                  className="rounded-xl border border-areia bg-white px-4 py-2.5 text-sm font-medium text-grafite hover:bg-areia/40"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvando || enviandoAnexo}
                  className="rounded-xl bg-terracota px-6 py-2.5 text-sm font-semibold text-offwhite shadow-sm hover:bg-terracota-hover disabled:opacity-50"
                >
                  {salvando ? 'Salvando...' : editandoId ? 'Salvar alterações' : 'Salvar Plano de Aula'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL DE VISUALIZAÇÃO / IMPRESSÃO DO PLANO DE AULA */}
      {aulaVisualizando && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setAulaVisualizando(null)}
            className="fixed inset-0 bg-grafite/60 backdrop-blur-[1px]"
          />
          <div className="relative z-10 w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white shadow-2xl border border-areia">
            <div className="flex items-center justify-between px-6 py-4 border-b border-areia bg-offwhite/60 print:hidden">
              <span className="text-xs font-semibold uppercase tracking-wider text-terracota">
                Documento de Planejamento
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-terracota px-3.5 py-1.5 text-xs font-semibold text-offwhite hover:bg-terracota-hover"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Imprimir / PDF</span>
                </button>
                <button
                  onClick={() => setAulaVisualizando(null)}
                  className="rounded-lg p-1.5 text-grafite/50 hover:bg-areia/50 hover:text-grafite"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="p-8 space-y-6">
              <div className="border-b border-areia pb-5">
                <div className="flex flex-wrap items-center gap-3 text-xs text-grafite/65 mb-2">
                  {extrairNome(aulaVisualizando.cursos) && (
                    <span className="font-semibold text-terracota">
                      {extrairNome(aulaVisualizando.cursos)}
                    </span>
                  )}
                  {aulaVisualizando.data_aula && (
                    <span>
                      Data: {new Date(aulaVisualizando.data_aula + 'T12:00:00').toLocaleDateString('pt-BR')}
                    </span>
                  )}
                  {aulaVisualizando.duracao_min && (
                    <span>Duração: {aulaVisualizando.duracao_min} minutos</span>
                  )}
                </div>
                <h2 className="text-2xl font-bold text-grafite">{aulaVisualizando.titulo}</h2>
              </div>

              <div className="space-y-4 text-sm">
                <div>
                  <h4 className="font-bold text-grafite uppercase text-xs tracking-wider mb-1">
                    1. Objetivos de Aprendizagem
                  </h4>
                  <p className="text-grafite/85 whitespace-pre-line">
                    {aulaVisualizando.objetivo || 'Não informado.'}
                  </p>
                </div>

                <div>
                  <h4 className="font-bold text-grafite uppercase text-xs tracking-wider mb-1">
                    2. Conteúdo Programático
                  </h4>
                  <p className="text-grafite/85 whitespace-pre-line">
                    {aulaVisualizando.conteudo || 'Não informado.'}
                  </p>
                </div>

                <div>
                  <h4 className="font-bold text-grafite uppercase text-xs tracking-wider mb-1">
                    3. Metodologia / Estratégia Didática
                  </h4>
                  <p className="text-grafite/85 whitespace-pre-line">
                    {aulaVisualizando.metodologia || 'Não informado.'}
                  </p>
                </div>

                <div>
                  <h4 className="font-bold text-grafite uppercase text-xs tracking-wider mb-1">
                    4. Avaliação / Atividades
                  </h4>
                  <p className="text-grafite/85 whitespace-pre-line">
                    {aulaVisualizando.avaliacao || 'Não informado.'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}