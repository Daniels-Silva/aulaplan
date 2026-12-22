'use client'

import { useEffect, useState, useRef } from 'react'
import {
  FolderPlus,
  Upload,
  Folder,
  FileText,
  Trash2,
  ExternalLink,
  ChevronRight,
  Home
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

export default function ArquivosPage() {
  const [pastas, setPastas] = useState<Pasta[]>([])
  const [arquivos, setArquivos] = useState<Arquivo[]>([])
  const [pastaAtualId, setPastaAtualId] = useState<string | null>(null)
  const [caminhoPastas, setCaminhoPastas] = useState<Pasta[]>([])

  const [novaPastaNome, setNovaPastaNome] = useState('')
  const [criandoPasta, setCriandoPasta] = useState(false)
  const [enviandoArquivo, setEnviandoArquivo] = useState(false)
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')

  const inputFileRef = useRef<HTMLInputElement | null>(null)

  async function carregarConteudo() {
    setCarregando(true)
    setErro('')

    let queryPastas = supabase
      .from('pastas')
      .select('id, nome, pasta_pai_id, created_at')
      .order('nome', { ascending: true })

    if (pastaAtualId) {
      queryPastas = queryPastas.eq('pasta_pai_id', pastaAtualId)
    } else {
      queryPastas = queryPastas.is('pasta_pai_id', null)
    }

    let queryArquivos = supabase
      .from('arquivos')
      .select('id, nome, storage_key, mime_type, tamanho_bytes, pasta_id, created_at')
      .order('created_at', { ascending: false })

    if (pastaAtualId) {
      queryArquivos = queryArquivos.eq('pasta_id', pastaAtualId)
    } else {
      queryArquivos = queryArquivos.is('pasta_id', null)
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
  }, [pastaAtualId])

  async function handleCriarPasta(e: React.FormEvent) {
    e.preventDefault()
    if (!novaPastaNome.trim()) return

    setCriandoPasta(true)
    setErro('')

    const perfil = await getPerfilProfessor()
    if (!perfil) {
      setErro('Sessão expirada. Faça login novamente.')
      setCriandoPasta(false)
      return
    }

    const { error } = await supabase.from('pastas').insert({
      pessoa_id: perfil.pessoaId,
      nome: novaPastaNome.trim(),
      pasta_pai_id: pastaAtualId
    })

    if (error) {
      setErro(`Erro ao criar pasta: ${error.message}`)
    } else {
      setNovaPastaNome('')
      await carregarConteudo()
    }
    setCriandoPasta(false)
  }

  async function handleUploadArquivos(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files
    if (!files || files.length === 0) return

    setEnviandoArquivo(true)
    setErro('')

    const perfil = await getPerfilProfessor()
    if (!perfil) {
      setErro('Sessão expirada. Faça login novamente.')
      setEnviandoArquivo(false)
      return
    }

    for (let i = 0; i < files.length; i++) {
      const file = files[i]
      const nomeLimpo = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
      const storageKey = `${perfil.authUserId}/${Date.now()}_${nomeLimpo}`

      const { error: uploadError } = await supabase.storage
        .from('materiais-aulas')
        .upload(storageKey, file)

      if (uploadError) {
        setErro(`Erro ao enviar "${file.name}": ${uploadError.message}`)
        continue
      }

      const { error: dbError } = await supabase.from('arquivos').insert({
        pessoa_id: perfil.pessoaId,
        pasta_id: pastaAtualId,
        nome: file.name,
        storage_key: storageKey,
        mime_type: file.type || null,
        tamanho_bytes: file.size
      })

      if (dbError) {
        setErro(`Erro ao salvar registro de "${file.name}": ${dbError.message}`)
      }
    }

    if (inputFileRef.current) {
      inputFileRef.current.value = ''
    }
    await carregarConteudo()
    setEnviandoArquivo(false)
  }

  async function handleAbrirArquivo(storageKey: string) {
    setErro('')
    const { data, error } = await supabase.storage
      .from('materiais-aulas')
      .createSignedUrl(storageKey, 60)

    if (error || !data?.signedUrl) {
      setErro(`Erro ao gerar link do arquivo: ${error?.message || 'Link indisponível'}`)
      return
    }

    window.open(data.signedUrl, '_blank', 'noopener,noreferrer')
  }

  async function handleExcluirArquivo(arquivo: Arquivo) {
    if (!confirm(`Excluir permanentemente o arquivo "${arquivo.nome}"?`)) return

    const { count, error: checkError } = await supabase
      .from('aula_arquivos')
      .select('id', { count: 'exact', head: true })
      .eq('arquivo_id', arquivo.id)

    if (checkError) {
      setErro(`Erro ao verificar vínculos: ${checkError.message}`)
      return
    }

    if (count && count > 0) {
      setErro(
        `Este arquivo está anexado a ${count} aula(s). Remova o anexo da aula em "Minhas Aulas" antes de excluí-lo.`
      )
      return
    }

    const { error: dbError } = await supabase.from('arquivos').delete().eq('id', arquivo.id)
    if (dbError) {
      setErro(`Erro ao remover registro do banco: ${dbError.message}`)
      return
    }

    const { error: storageError } = await supabase.storage
      .from('materiais-aulas')
      .remove([arquivo.storage_key])

    if (storageError) {
      setErro(`Registro removido, mas houve erro ao limpar o Storage: ${storageError.message}`)
    }

    await carregarConteudo()
  }

  async function handleExcluirPasta(pasta: Pasta) {
    if (!confirm(`Excluir a pasta "${pasta.nome}"? (Ela deve estar vazia)`)) return

    const { error } = await supabase.from('pastas').delete().eq('id', pasta.id)
    if (error) {
      setErro(`Não foi possível excluir a pasta (verifique se está vazia): ${error.message}`)
    } else {
      await carregarConteudo()
    }
  }

  function entrarNaPasta(pasta: Pasta) {
    setCaminhoPastas([...caminhoPastas, pasta])
    setPastaAtualId(pasta.id)
  }

  function navegarParaBreadcrumb(index: number) {
    if (index === -1) {
      setCaminhoPastas([])
      setPastaAtualId(null)
    } else {
      const novoCaminho = caminhoPastas.slice(0, index + 1)
      setCaminhoPastas(novoCaminho)
      setPastaAtualId(novoCaminho[novoCaminho.length - 1].id)
    }
  }

  function formatarTamanho(bytes: number | null) {
    if (!bytes) return '0 KB'
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
  }

  return (
    <div className="max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-grafite tracking-tight">Arquivos e Pastas</h1>
        <p className="text-sm text-grafite/70 mt-0.5">
          Organize seus PDFs, slides, listas de exercícios e materiais de apoio para anexar às aulas.
        </p>
      </div>

      {/* Ações: Nova Pasta + Upload de Arquivos */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <form
          onSubmit={handleCriarPasta}
          className="flex gap-2 rounded-2xl bg-white/95 p-4 shadow-2xs border border-areia"
        >
          <input
            type="text"
            value={novaPastaNome}
            onChange={(e) => setNovaPastaNome(e.target.value)}
            placeholder="Nome da nova pasta..."
            className="flex-1 rounded-xl border border-areia bg-offwhite/60 px-3.5 py-2 text-sm text-grafite placeholder:text-grafite/45 focus:border-terracota focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={criandoPasta || !novaPastaNome.trim()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-grafite px-4 py-2 text-sm font-medium text-offwhite hover:bg-grafite/90 disabled:opacity-50 transition-colors"
          >
            <FolderPlus className="h-4 w-4" />
            <span>{criandoPasta ? 'Criando...' : 'Pasta'}</span>
          </button>
        </form>

        <div className="flex items-center justify-between rounded-2xl bg-white/95 p-4 shadow-2xs border border-areia">
          <span className="text-sm text-grafite/75">Enviar materiais para esta pasta</span>
          <label className="cursor-pointer inline-flex items-center gap-2 rounded-xl bg-terracota px-4 py-2 text-sm font-semibold text-offwhite hover:bg-terracota-hover transition-colors shadow-sm">
            <Upload className="h-4 w-4" />
            <span>{enviandoArquivo ? 'Enviando...' : 'Selecionar arquivos'}</span>
            <input
              ref={inputFileRef}
              type="file"
              multiple
              onChange={handleUploadArquivos}
              disabled={enviandoArquivo}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {/* Navegação de Caminho (Breadcrumb) */}
      <nav className="flex flex-wrap items-center gap-1.5 rounded-xl bg-white/95 px-4 py-3 text-sm border border-areia shadow-2xs">
        <button
          onClick={() => navegarParaBreadcrumb(-1)}
          className="inline-flex items-center gap-1.5 font-semibold text-terracota hover:text-terracota-hover"
        >
          <Home className="h-3.5 w-3.5" />
          <span>Início (Raiz)</span>
        </button>

        {caminhoPastas.map((pasta, idx) => (
          <div key={pasta.id} className="flex items-center gap-1.5">
            <ChevronRight className="h-4 w-4 text-grafite/35" />
            <button
              onClick={() => navegarParaBreadcrumb(idx)}
              className="font-medium text-grafite/80 hover:text-terracota"
            >
              {pasta.nome}
            </button>
          </div>
        ))}
      </nav>

      {erro && (
        <div className="rounded-xl bg-rose-50 p-3.5 text-sm text-rose-700 border border-rose-200">
          {erro}
        </div>
      )}

      {/* Conteúdo da Pasta Atual */}
      <div className="rounded-2xl bg-white/95 shadow-2xs border border-areia overflow-hidden">
        {carregando ? (
          <div className="p-6 text-sm text-grafite/60">Carregando conteúdo...</div>
        ) : pastas.length === 0 && arquivos.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-salvia/25 text-grafite">
              <Folder className="h-5 w-5" />
            </div>
            <p className="text-sm font-medium text-grafite">Esta pasta está vazia</p>
            <p className="text-xs text-grafite/65">
              Crie uma subpasta ou envie arquivos usando os botões acima.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-areia/50">
            {/* Listagem de Pastas */}
            {pastas.map((pasta) => (
              <li
                key={pasta.id}
                className="flex items-center justify-between px-6 py-3.5 hover:bg-offwhite/60 transition-colors"
              >
                <button
                  onClick={() => entrarNaPasta(pasta)}
                  className="flex items-center gap-3.5 text-left flex-1 group"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-areia/70 text-grafite group-hover:bg-terracota/15 group-hover:text-terracota transition-colors">
                    <Folder className="h-4 w-4" />
                  </div>
                  <span className="font-semibold text-grafite group-hover:text-terracota transition-colors">
                    {pasta.nome}
                  </span>
                </button>

                <button
                  onClick={() => handleExcluirPasta(pasta)}
                  className="inline-flex items-center justify-center rounded-xl border border-rose-200 bg-white p-1.5 text-rose-600 hover:bg-rose-50 transition-colors"
                  title="Excluir pasta"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}

            {/* Listagem de Arquivos */}
            {arquivos.map((arquivo) => (
              <li
                key={arquivo.id}
                className="flex items-center justify-between px-6 py-3.5 hover:bg-offwhite/60 transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-salvia/25 text-grafite">
                    <FileText className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-grafite truncate">{arquivo.nome}</p>
                    <p className="text-xs text-grafite/60">
                      {formatarTamanho(arquivo.tamanho_bytes)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 ml-4">
                  <button
                    onClick={() => handleAbrirArquivo(arquivo.storage_key)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-areia bg-offwhite/60 px-3 py-1.5 text-xs font-medium text-grafite hover:bg-areia/40 hover:text-terracota transition-colors"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>Abrir / Baixar</span>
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
    </div>
  )
}