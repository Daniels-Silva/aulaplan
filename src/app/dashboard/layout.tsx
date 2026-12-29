'use client'

import { useEffect, useState, useRef } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  LayoutDashboard,
  GraduationCap,
  BookOpen,
  Users,
  CalendarDays,
  FolderOpen,
  LogOut,
  Menu,
  X,
  Sparkles,
  HardDrive,
  Camera,
  ShieldCheck
} from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { getPerfilProfessor, PerfilProfessor } from '@/lib/auth'

const menuItens = [
  { href: '/dashboard', label: 'Visão Geral', icon: LayoutDashboard },
  { href: '/dashboard/aulas', label: 'Minhas Aulas', icon: CalendarDays },
  { href: '/dashboard/cursos', label: 'Cursos', icon: GraduationCap },
  { href: '/dashboard/disciplinas', label: 'Disciplinas', icon: BookOpen },
  { href: '/dashboard/turmas', label: 'Turmas', icon: Users },
  { href: '/dashboard/arquivos', label: 'Arquivos e Pastas', icon: FolderOpen }
]

interface ResumoUso {
  planoNome: string
  usadoBytes: number
  limiteBytes: number
  arquivosTotal: number
  limiteArquivos: number
}

function formatarTamanho(bytes: number) {
  if (bytes === 0) return '0 MB'
  const mb = bytes / (1024 * 1024)
  if (mb < 1) return `${(bytes / 1024).toFixed(0)} KB`
  if (mb >= 1024) return `${(mb / 1024).toFixed(2)} GB`
  return `${mb.toFixed(1)} MB`
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const [perfil, setPerfil] = useState<PerfilProfessor | null>(null)
  const [uso, setUso] = useState<ResumoUso | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [enviandoAvatar, setEnviandoAvatar] = useState(false)
  const [menuAbertoMobile, setMenuAbertoMobile] = useState(false)

  const inputAvatarRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    async function carregarSessaoEUso() {
      const dados = await getPerfilProfessor()
      if (!dados) {
        router.replace('/login')
        return
      }
      setPerfil(dados)

      // Busca uso atual, assinatura ativa e plano gratuito como fallback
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
        limite_storage_bytes: 20971520 // 20 MB padrão
      }

      setUso({
        planoNome: plano.nome || 'Gratuito',
        usadoBytes: Number(resUso.data?.storage_usado_bytes || 0),
        limiteBytes: Number(plano.limite_storage_bytes || 20971520),
        arquivosTotal: Number(resUso.data?.arquivos_total || 0),
        limiteArquivos: Number(plano.limite_arquivos || 5)
      })

      setCarregando(false)
    }
    carregarSessaoEUso()
  }, [router, pathname])

  async function handleLogout() {
    await supabase.auth.signOut()
    router.replace('/login')
  }

  async function handleUploadAvatar(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file || !perfil) return

    if (!file.type.startsWith('image/')) {
      alert('Selecione um arquivo de imagem (JPG, PNG, WEBP...).')
      return
    }

    if (file.size > 3 * 1024 * 1024) {
      alert('A imagem deve ter no máximo 3 MB.')
      return
    }

    setEnviandoAvatar(true)

    try {
      const extensao = file.name.split('.').pop() || 'jpg'
      const caminhoArquivo = `${perfil.authUserId}/avatar_${Date.now()}.${extensao}`

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(caminhoArquivo, file, { upsert: true })

      if (uploadError) {
        alert(`Erro ao enviar foto: ${uploadError.message}`)
        setEnviandoAvatar(false)
        return
      }

      const { data: urlData } = supabase.storage
        .from('avatars')
        .getPublicUrl(caminhoArquivo)

      const publicUrl = urlData.publicUrl

      const { error: dbError } = await supabase
        .from('pessoas')
        .update({ avatar_url: publicUrl, updated_at: new Date().toISOString() })
        .eq('id', perfil.pessoaId)

      if (dbError) {
        alert(`Foto enviada, mas erro ao salvar no perfil: ${dbError.message}`)
      } else {
        setPerfil({ ...perfil, avatarUrl: publicUrl })
      }
    } finally {
      if (inputAvatarRef.current) inputAvatarRef.current.value = ''
      setEnviandoAvatar(false)
    }
  }

  function obterIniciais(nome?: string) {
    if (!nome) return 'PR'
    const partes = nome.trim().split(' ')
    if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase()
    return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase()
  }

  const percentualUso = uso
    ? Math.min(100, Math.round((uso.usadoBytes / Math.max(1, uso.limiteBytes)) * 100))
    : 0
  const pertoDoLimite = percentualUso >= 85
  const isAdmin = (perfil?.email || '').toLowerCase() === 'danielmurielsilva@gmail.com'
  const ehGratuito = uso?.planoNome.toLowerCase().includes('gratuito')

  if (carregando) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F4F0E8] text-[#292B28]/70 text-sm">
        <div className="flex items-center gap-2.5">
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-[#B96F50] border-t-transparent" />
          <span>Carregando ambiente pedagógico...</span>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#F4F0E8] text-[#292B28]">
      {/* Cabeçalho Mobile */}
      <header className="md:hidden flex items-center justify-between bg-[#292B28] text-[#F4F0E8] border-b border-white/10 px-4 py-3 sticky top-0 z-30">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#B96F50] text-[#F4F0E8] shadow-sm">
            <Sparkles className="h-4 w-4" />
          </div>
          <span className="font-bold tracking-tight">AulaPlan</span>
        </div>
        <button
          onClick={() => setMenuAbertoMobile(!menuAbertoMobile)}
          className="rounded-lg p-2 text-[#F4F0E8]/80 hover:bg-white/10"
          aria-label="Abrir menu"
        >
          {menuAbertoMobile ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      {/* Backdrop Mobile */}
      {menuAbertoMobile && (
        <div
          onClick={() => setMenuAbertoMobile(false)}
          className="fixed inset-0 bg-[#292B28]/60 z-30 md:hidden"
        />
      )}

      {/* Menu Lateral (Sidebar) */}
      <aside
        className={`fixed md:sticky top-0 left-0 z-40 h-screen w-64 bg-[#292B28] text-[#F4F0E8] flex flex-col justify-between transition-transform duration-200 ease-in-out ${
          menuAbertoMobile ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div>
          {/* Identidade Visual do Produto */}
          <div className="p-6 border-b border-white/10 flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#B96F50] text-[#F4F0E8] shadow-sm">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-bold text-base tracking-tight leading-none">
                AulaPlan
              </h2>
              <span className="text-[11px] font-medium text-[#A3A88A]">
                Gestão Pedagógica
              </span>
            </div>
          </div>

          {/* Navegação Principal */}
          <nav className="p-3.5 space-y-1">
            {menuItens.map((item) => {
              const ativo = pathname === item.href
              const Icone = item.icon
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuAbertoMobile(false)}
                  className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                    ativo
                      ? 'bg-[#B96F50] text-[#F4F0E8] font-semibold shadow-sm'
                      : 'text-[#F4F0E8]/75 hover:bg-white/10 hover:text-[#F4F0E8]'
                  }`}
                >
                  <Icone
                    className={`h-4 w-4 shrink-0 ${
                      ativo ? 'text-[#F4F0E8]' : 'text-[#A3A88A]'
                    }`}
                  />
                  <span>{item.label}</span>
                </Link>
              )
            })}
            {isAdmin && (
  <Link
    href="/dashboard/admin"
    onClick={() => setMenuAbertoMobile(false)}
    className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
      pathname === '/dashboard/admin'
        ? 'bg-[#B96F50] text-[#F4F0E8] font-semibold shadow-sm'
        : 'text-[#F4F0E8]/75 hover:bg-white/10 hover:text-[#F4F0E8]'
    }`}
  >
    <ShieldCheck
      className={`h-4 w-4 shrink-0 ${
        pathname === '/dashboard/admin' ? 'text-[#F4F0E8]' : 'text-[#A3A88A]'
      }`}
    />
    <span>Admin</span>
  </Link>
)}
          </nav>
        </div>

        {/* Rodapé: Uso de Armazenamento + Perfil + Sair */}
        <div className="p-4 border-t border-white/10 space-y-4">
          {uso && (
            <div className="rounded-xl bg-white/5 border border-white/10 p-3 space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#F4F0E8]">
                  <HardDrive className="h-3.5 w-3.5 text-[#A3A88A]" />
                  Plano {uso.planoNome}
                </span>
                <span className="text-[#F4F0E8]/65">{percentualUso}%</span>
              </div>

              <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    pertoDoLimite ? 'bg-[#B96F50]' : 'bg-[#A3A88A]'
                  }`}
                  style={{ width: `${percentualUso}%` }}
                />
              </div>

              <p className="text-[11px] text-[#F4F0E8]/65">
                {formatarTamanho(uso.usadoBytes)} de {formatarTamanho(uso.limiteBytes)} ({uso.arquivosTotal}/{uso.limiteArquivos} arq.)
              </p>

              <Link
                href="/dashboard/planos"
                onClick={() => setMenuAbertoMobile(false)}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#A3A88A] px-3 py-1.5 text-[11px] font-bold text-[#292B28] hover:bg-[#b2b79b] transition-colors"
              >
                <Sparkles className="h-3 w-3" />
                <span>{ehGratuito ? 'Fazer Upgrade' : 'Gerenciar Plano'}</span>
              </Link>
            </div>
          )}

          {/* Avatar clicável para alterar foto + Nome/E-mail */}
          <div className="flex items-center gap-3 px-1">
            <button
              type="button"
              onClick={() => inputAvatarRef.current?.click()}
              disabled={enviandoAvatar}
              title="Clique para alterar sua foto de perfil"
              className="group relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#B96F50]/25 text-[#F4F0E8] border border-[#B96F50]/40 font-bold text-xs cursor-pointer"
            >
              {perfil?.avatarUrl ? (
                <img
                  src={perfil.avatarUrl}
                  alt={perfil.nome || 'Foto de perfil'}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span>{obterIniciais(perfil?.nome)}</span>
              )}

              <div
                className={`absolute inset-0 flex items-center justify-center bg-black/55 transition-opacity ${
                  enviandoAvatar ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                }`}
              >
                {enviandoAvatar ? (
                  <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                ) : (
                  <Camera className="h-3.5 w-3.5 text-white" />
                )}
              </div>
            </button>

            <input
              ref={inputAvatarRef}
              type="file"
              accept="image/*"
              onChange={handleUploadAvatar}
              className="hidden"
            />

            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#F4F0E8] truncate">
                {perfil?.nome || 'Professor(a)'}
              </p>
              <p className="text-xs text-[#F4F0E8]/60 truncate">{perfil?.email}</p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-[#F4F0E8]/85 hover:bg-[#B96F50] hover:border-[#B96F50] hover:text-[#F4F0E8] transition-colors"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sair da conta</span>
          </button>
        </div>
      </aside>

      {/* Área Principal de Conteúdo */}
      <main className="flex-1 p-5 md:p-8 lg:p-10 overflow-y-auto">{children}</main>
    </div>
  )
}