'use client'
import Link from 'next/link'
import { useEffect, useState, useRef } from 'react'
import {
  FolderPlus,
  Upload,
  Folder,
  FileText,
  Trash2,
  Download,
  ChevronRight,
  Home,
  Search,
  X,
  HardDrive,
  Paperclip
} from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { getPerfilProfessor } from '@/lib/auth'

interface Pasta {
  id: string
  nome: string
  pasta_pai_id: string | null
  created_at: string
}

interface Arquivo {
  id: string
  nome: string
  storage_key: string
  mime_type: string | null
  tamanho_bytes: number | null
  pasta_id: string | null
  created_at: string
}

function formatarTamanho(bytes: number | null) {
  if (!bytes || bytes === 0) return '0 KB'
  const kb = bytes / 1024
  if (kb < 1024) return `${kb.toFixed(0)} KB`
  const mb = kb / 1024
  if (mb >= 1024) return `${(mb / 1024).toFixed(2)} GB`
  return `${mb.toFixed(1)} MB`
}

export default function ArquivosPage() {
  const [pastas, setPastas] = useState<Pasta[]>([])
  const [arquivos, setArquivos] = useState<Arquivo[]>([])
  const [caminhoPastas, setCaminhoPastas] = useState<Pasta[]>([])
  const pastaAtual = caminhoPastas.length > 0 ? caminhoPastas[caminhoPastas.length - 1] : null

  const [busca, setBusca] = useState('')
  const [carregando, setCarregando] = useState(true)
  const [enviandoArquivo, setEnviandoArquivo] = useState(false)
  const [pastaDestinoId, setPastaDestinoId] = useState<string | null>(null)
  const [pastaDestinoNome, setPastaDestinoNome] = useState<string | null>(null)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')

  const [modalPastaAberto, setModalPastaAberto] = useState(false)
  const [nomeNovaPasta, setNomeNovaPasta] = useState('')
  const [criandoPasta, setCriandoPasta] = useState(false)

  const inputArquivoRef = useRef<HTMLInputElement | null>(null)

  async function carregarConteudo(limparErro = true) {
    setCarregando(true)
    if (limparErro) setErro('')

    const parentId = pastaAtual?.id || null

    const queryPastas = supabase
      .from('pastas')
      .select('id, nome, pasta_pai_id, created_at')
      .order('nome', { ascending: true })

    const queryArquivos = supabase
      .from('arquivos')
      .select('id, nome, storage_key, mime_type, tamanho_bytes, pasta_id, created_at')
      .order('created_at', { ascending: false })

    if (parentId) {
      queryPastas.eq('pasta_pai_id', parentId)
      queryArquivos.eq('pasta_id', parentId)
    } else {
      queryPastas.is('pasta_pai_id', null)
      queryArquivos.is('pasta_id', null)
    }

    const [resPastas, resArquivos] = await Promise.all([queryPastas, queryArquivos])

    if (resPastas.error) {
      setErro(`Erro ao carregar pastas: ${resPastas.error.message}`)
    } else {
      setPastas(resPastas.data || [])
    }

    if (resArquivos.error) {
      setErro(`Erro ao carregar arquivos: ${resArquivos.error.message}`)
    } else {
      setArquivos(resArquivos.data || [])
    }

    setCarregando(false)
  }

  useEffect(() => {
    carregarConteudo()
  }, [pastaAtual?.id])

  function entrarNaPasta(pasta: Pasta) {
    setBusca('')
    setErro('')
    setSucesso('')
    setCaminhoPastas((prev) => [...prev, pasta])
  }

  function navegarParaIndice(index: number) {
    setBusca('')
    setErro('')
    setSucesso('')
    if (index === -1) {
      setCaminhoPastas([])
    } else {
      setCaminhoPastas((prev) => prev.slice(0, index + 1))
    }
  }

  function abrirSeletorUpload(destinoId: string | null, destinoNome: string | null) {
    setPastaDestinoId(destinoId)
    setPastaDestinoNome(destinoNome)
    inputArquivoRef.current?.click()
  }

  async function handleCriarPasta(e: React.FormEvent) {
    e.preventDefault()
    if (!nomeNovaPasta.trim()) return

    setCriandoPasta(true)
    setErro('')
    setSucesso('')

    const perfil = await getPerfilProfessor()
    if (!perfil) {
      setErro('Sessão expirada. Faça login novamente.')
      setCriandoPasta(false)
      return
    }

    const { error } = await supabase.from('pastas').insert({
      pessoa_id: perfil.pessoaId,
      nome: nomeNovaPasta.trim(),
      pasta_pai_id: pastaAtual?.id || null
    })

    if (error) {
      setErro(`Erro ao criar pasta: ${error.message}`)
    } else {
      setNomeNovaPasta('')
      setModalPastaAberto(false)
      setSucesso('Pasta criada com sucesso.')
      await carregarConteudo()
    }

    setCriandoPasta(false)
  }

  async function handleUploadArquivos(e: React.ChangeEvent<HTMLInputElement>) {
    const lista = e.target.files
    if (!lista || lista.length === 0) return

    const idAlvo = pastaDestinoId
    const nomeAlvo = pastaDestinoNome

    setEnviandoArquivo(true)
    setErro('')
    setSucesso('')

    const perfil = await getPerfilProfessor()
    if (!perfil) {
      setErro('Sessão expirada. Faça login novamente.')
      setEnviandoArquivo(false)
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

    let bytesUsados = Number(resUso.data?.storage_usado_bytes || 0)
    let arquivosUsados = Number(resUso.data?.arquivos_total || 0)
    const limiteBytes = Number(plano.limite_storage_bytes || 20971520)
    const limiteArquivos = Number(plano.limite_arquivos || 5)

    let enviadosComSucesso = 0

    // 2. Valida e envia cada arquivo selecionado
    for (const file of Array.from(lista)) {
      if (arquivosUsados + 1 > limiteArquivos) {
        setErro(
          `Você chegou ao limite do plano ${plano.nome} (${limiteArquivos} arquivos). Exclua arquivos antigos ou faça upgrade para o plano Pro para liberar mais espaço.`
        )
        break
      }

      if (bytesUsados + file.size > limiteBytes) {
        const limiteMb = (limiteBytes / (1024 * 1024)).toFixed(0)
        setErro(
          `Espaço insuficiente no plano ${plano.nome} (limite de ${limiteMb} MB). O arquivo "${file.name}" ultrapassa sua cota atual.`
        )
        break
      }

      const nomeLimpo = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
      const storageKey = `${perfil.authUserId}/${Date.now()}_${nomeLimpo}`

      const { error: uploadError } = await supabase.storage
        .from('materiais-aulas')
        .upload(storageKey, file)

      if (uploadError) {
        setErro(`Erro no upload de "${file.name}": ${uploadError.message}`)
        continue
      }

      const { error: dbError } = await supabase.from('arquivos').insert({
        pessoa_id: perfil.pessoaId,
        pasta_id: idAlvo,
        nome: file.name,
        storage_key: storageKey,
        mime_type: file.type || null,
        tamanho_bytes: file.size
      })

      if (dbError) {
        setErro(`Arquivo enviado, mas falhou ao registrar no banco: ${dbError.message}`)
      } else {
        bytesUsados += file.size
        arquivosUsados += 1
        enviadosComSucesso += 1
      }
    }

    if (enviadosComSucesso > 0) {
      const ondeTexto = nomeAlvo ? ` na pasta "${nomeAlvo}"` : ' na raiz (Início)'
      setSucesso(
        enviadosComSucesso === 1
          ? `Arquivo enviado com sucesso${ondeTexto}!`
          : `${enviadosComSucesso} arquivos enviados com sucesso${ondeTexto}!`
      )
    }

    e.target.value = ''
    setEnviandoArquivo(false)
    setPastaDestinoId(null)
    setPastaDestinoNome(null)
    await carregarConteudo(false)
  }

  async function handleAbrirArquivo(arquivo: Arquivo) {
    setErro('')
    const { data, error } = await supabase.storage
      .from('materiais-aulas')
      .createSignedUrl(arquivo.storage_key, 300)

    if (error || !data?.signedUrl) {
      setErro(`Não foi possível abrir o arquivo: ${error?.message || 'Erro desconhecido'}`)
      return
    }

    window.open(data.signedUrl, '_blank', 'noopener,noreferrer')
  }

  async function handleExcluirArquivo(arquivo: Arquivo) {
    if (!confirm(`Deseja excluir o arquivo "${arquivo.nome}"?`)) return

    setErro('')
    setSucesso('')

    const { error: storageError } = await supabase.storage
      .from('materiais-aulas')
      .remove([arquivo.storage_key])

    if (storageError) {
      setErro(`Erro ao remover do armazenamento: ${storageError.message}`)
      return
    }

    const { error: dbError } = await supabase.from('arquivos').delete().eq('id', arquivo.id)
    if (dbError) {
      setErro(`Erro ao remover registro: ${dbError.message}`)
      return
    }

    setSucesso('Arquivo excluído com sucesso.')
    await carregarConteudo()
  }

  async function handleExcluirPasta(pasta: Pasta) {
    if (
      !confirm(
        `Deseja excluir a pasta "${pasta.nome}"? Certifique-se de que ela esteja vazia.`
      )
    )
      return

    setErro('')
    setSucesso('')

    const { error } = await supabase.from('pastas').delete().eq('id', pasta.id)
    if (error) {
      setErro(
        `Não foi possível excluir a pasta (verifique se ela está vazia): ${error.message}`
      )
      return
    }

    setSucesso('Pasta excluída com sucesso.')
    await carregarConteudo()
  }

  const termoBusca = busca.trim().toLowerCase()
  const pastasFiltradas = pastas.filter((p) => p.nome.toLowerCase().includes(termoBusca))
  const arquivosFiltrados = arquivos.filter((a) => a.nome.toLowerCase().includes(termoBusca))

  return (
    <div className="max-w-5xl space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#292B28] tracking-tight">
            Arquivos e Pastas
          </h1>
          <p className="text-sm text-[#292B28]/70 mt-0.5">
            Organize PDFs, slides, atividades e materiais de apoio das suas aulas.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => {
              setNomeNovaPasta('')
              setErro('')
              setModalPastaAberto(true)
            }}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#D8D2C5] bg-white px-4 py-2.5 text-sm font-medium text-[#292B28] hover:bg-[#EAE5DA] transition-colors"
          >
            <FolderPlus className="h-4 w-4 text-[#A3A88A]" />
            <span>Nova Pasta</span>
          </button>

          <button
            onClick={() => abrirSeletorUpload(pastaAtual?.id || null, pastaAtual?.nome || null)}
            disabled={enviandoArquivo}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#B96F50] px-4 py-2.5 text-sm font-semibold text-[#F4F0E8] shadow-sm hover:bg-[#a65f42] disabled:opacity-50 transition-colors"
          >
            <Upload className="h-4 w-4" />
            <span>
              {enviandoArquivo
                ? 'Enviando...'
                : pastaAtual
                ? 'Enviar para esta pasta'
                : 'Enviar arquivo (Raiz)'}
            </span>
          </button>

          <input
            ref={inputArquivoRef}
            type="file"
            multiple
            onChange={handleUploadArquivos}
            className="hidden"
          />
        </div>
      </div>

      {/* Navegação de Pastas (Breadcrumb) */}
      <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-white/80 border border-[#D8D2C5] px-4 py-2.5 text-sm">
        <button
          onClick={() => navegarParaIndice(-1)}
          className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-1 transition-colors ${
            caminhoPastas.length === 0
              ? 'font-semibold text-[#292B28]'
              : 'text-[#292B28]/65 hover:bg-[#EAE5DA] hover:text-[#292B28]'
          }`}
        >
          <Home className="h-3.5 w-3.5" />
          <span>Início</span>
        </button>

        {caminhoPastas.map((pasta, idx) => {
          const eUltima = idx === caminhoPastas.length - 1
          return (
            <div key={pasta.id} className="inline-flex items-center gap-1.5">
              <ChevronRight className="h-3.5 w-3.5 text-[#292B28]/40" />
              <button
                onClick={() => navegarParaIndice(idx)}
                className={`rounded-lg px-2 py-1 transition-colors ${
                  eUltima
                    ? 'font-semibold text-[#292B28]'
                    : 'text-[#292B28]/65 hover:bg-[#EAE5DA] hover:text-[#292B28]'
                }`}
              >
                {pasta.nome}
              </button>
            </div>
          )
        })}
      </div>

      {/* Barra de Busca */}
      <div className="relative">
        <Search className="h-4 w-4 text-[#292B28]/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar pasta ou arquivo nesta pasta..."
          className="w-full rounded-xl border border-[#D8D2C5] bg-white/90 pl-10 pr-4 py-2.5 text-sm text-[#292B28] placeholder:text-[#292B28]/45 focus:border-[#B96F50] focus:bg-white focus:outline-none shadow-2xs"
        />
      </div>

      {/* Avisos de Erro / Sucesso */}
{erro && (
        <div className="rounded-xl bg-rose-50 p-3.5 text-sm text-rose-700 border border-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span>{erro}</span>
          <div className="flex items-center gap-2 shrink-0">
            {erro.toLowerCase().includes('limite') || erro.toLowerCase().includes('espaço insuficiente') ? (
              <Link
                href="/dashboard/planos"
                className="inline-flex items-center justify-center rounded-lg bg-[#B96F50] px-3 py-1.5 text-xs font-semibold text-[#F4F0E8] hover:bg-[#a65f42] transition-colors"
              >
                Ver plano Pro
              </Link>
            ) : null}
            <button
              onClick={() => setErro('')}
              className="text-rose-500 hover:text-rose-800 shrink-0"
              aria-label="Fechar aviso"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {sucesso && (
        <div className="rounded-xl bg-[#A3A88A]/20 p-3.5 text-sm text-[#292B28] border border-[#A3A88A]/40 flex items-center justify-between gap-3">
          <span>{sucesso}</span>
          <button
            onClick={() => setSucesso('')}
            className="text-[#292B28]/60 hover:text-[#292B28] shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Conteúdo */}
      <div className="rounded-2xl bg-white/95 shadow-2xs border border-[#D8D2C5] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#D8D2C5]/70 bg-[#EAE5DA]/40 flex items-center justify-between">
          <span className="font-semibold text-sm text-[#292B28]">
            {pastasFiltradas.length} pasta(s) • {arquivosFiltrados.length} arquivo(s)
          </span>
        </div>

        {carregando ? (
          <div className="p-8 text-sm text-[#292B28]/60">Carregando arquivos e pastas...</div>
        ) : pastasFiltradas.length === 0 && arquivosFiltrados.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#A3A88A]/25 text-[#292B28]">
              <HardDrive className="h-5 w-5" />
            </div>
            <p className="text-sm font-medium text-[#292B28]">Esta pasta está vazia</p>
            <p className="text-xs text-[#292B28]/65">
              Crie uma <strong>Nova Pasta</strong> ou clique em{' '}
              <strong>{pastaAtual ? 'Enviar para esta pasta' : 'Enviar arquivo (Raiz)'}</strong>.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[#D8D2C5]/50">
            {/* Pastas */}
            {pastasFiltradas.map((pasta) => (
              <li
                key={pasta.id}
                className="flex items-center justify-between px-6 py-3.5 hover:bg-[#F4F0E8]/60 transition-colors gap-3"
              >
                <button
                  onClick={() => entrarNaPasta(pasta)}
                  className="flex items-center gap-3.5 text-left min-w-0 flex-1"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#A3A88A]/25 text-[#292B28]">
                    <Folder className="h-4 w-4" />
                  </div>
                  <span className="font-semibold text-sm text-[#292B28] truncate">
                    {pasta.nome}
                  </span>
                </button>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => abrirSeletorUpload(pasta.id, pasta.nome)}
                    disabled={enviandoArquivo}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#D8D2C5] bg-white px-3 py-1.5 text-xs font-medium text-[#292B28] hover:bg-[#EAE5DA] disabled:opacity-50 transition-colors"
                    title={`Anexar arquivo direto em "${pasta.nome}"`}
                  >
                    <Paperclip className="h-3.5 w-3.5 text-[#B96F50]" />
                    <span className="hidden sm:inline">Anexar aqui</span>
                  </button>

                  <button
                    onClick={() => handleExcluirPasta(pasta)}
                    className="inline-flex items-center justify-center rounded-xl border border-rose-200 bg-white p-1.5 text-rose-600 hover:bg-rose-50 transition-colors"
                    title="Excluir pasta"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            ))}

            {/* Arquivos */}
            {arquivosFiltrados.map((arquivo) => (
              <li
                key={arquivo.id}
                className="flex items-center justify-between px-6 py-3.5 hover:bg-[#F4F0E8]/60 transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0 flex-1">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#B96F50]/15 text-[#B96F50]">
                    <FileText className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-sm text-[#292B28] truncate">
                      {arquivo.nome}
                    </p>
                    <p className="text-xs text-[#292B28]/55">
                      {formatarTamanho(arquivo.tamanho_bytes)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 ml-4">
                  <button
                    onClick={() => handleAbrirArquivo(arquivo)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#D8D2C5] bg-white px-3 py-1.5 text-xs font-medium text-[#292B28] hover:bg-[#EAE5DA] transition-colors"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Abrir</span>
                  </button>
                  <button
                    onClick={() => handleExcluirArquivo(arquivo)}
                    className="inline-flex items-center justify-center rounded-xl border border-rose-200 bg-white p-1.5 text-rose-600 hover:bg-rose-50 transition-colors"
                    title="Excluir arquivo"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Modal Nova Pasta */}
      {modalPastaAberto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setModalPastaAberto(false)}
            className="fixed inset-0 bg-[#292B28]/50 backdrop-blur-[1px]"
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl bg-[#F4F0E8] shadow-2xl border border-[#D8D2C5] overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#D8D2C5] bg-white">
              <h2 className="font-bold text-[#292B28]">Nova Pasta</h2>
              <button
                onClick={() => setModalPastaAberto(false)}
                className="rounded-lg p-1.5 text-[#292B28]/50 hover:bg-[#F4F0E8] hover:text-[#292B28]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCriarPasta} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#292B28] mb-1">
                  Nome da pasta *
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={nomeNovaPasta}
                  onChange={(e) => setNomeNovaPasta(e.target.value)}
                  placeholder="Ex: Lógica de Programação, Slides 2026..."
                  className="w-full rounded-xl border border-[#D8D2C5] bg-white px-3.5 py-2.5 text-sm text-[#292B28] focus:border-[#B96F50] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalPastaAberto(false)}
                  className="rounded-xl border border-[#D8D2C5] bg-white px-4 py-2 text-sm font-medium text-[#292B28] hover:bg-[#EAE5DA]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={criandoPasta}
                  className="rounded-xl bg-[#B96F50] px-5 py-2 text-sm font-semibold text-[#F4F0E8] hover:bg-[#a65f42] disabled:opacity-50"
                >
                  {criandoPasta ? 'Criando...' : 'Criar pasta'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}