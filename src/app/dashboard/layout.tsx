'use client'

import { useEffect, useState } from 'react'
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
  Sparkles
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

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const [perfil, setPerfil] = useState<PerfilProfessor | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [menuAbertoMobile, setMenuAbertoMobile] = useState(false)

  useEffect(() => {
    async function verificarSessao() {
      const dados = await getPerfilProfessor()
      if (!dados) {
        router.replace('/')
        return
      }
      setPerfil(dados)
      setCarregando(false)
    }
    verificarSessao()
  }, [router])

  async function handleLogout() {
    await supabase.auth.signOut()
    router.replace('/')
  }

  function obterIniciais(nome?: string) {
    if (!nome) return 'PR'
    const partes = nome.trim().split(' ')
    if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase()
    return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase()
  }

  if (carregando) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-offwhite text-grafite/70 text-sm">
        <div className="flex items-center gap-2.5">
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-terracota border-t-transparent" />
          <span>Carregando ambiente pedagógico...</span>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-offwhite text-grafite">
      {/* Cabeçalho Mobile */}
      <header className="md:hidden flex items-center justify-between bg-grafite text-offwhite px-4 py-3 sticky top-0 z-30">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-terracota text-offwhite">
            <Sparkles className="h-4 w-4" />
          </div>
          <span className="font-bold tracking-tight">AulaPlan</span>
        </div>
        <button
          onClick={() => setMenuAbertoMobile(!menuAbertoMobile)}
          className="rounded-lg p-2 text-areia hover:bg-white/10"
          aria-label="Abrir menu"
        >
          {menuAbertoMobile ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      {/* Backdrop Mobile */}
      {menuAbertoMobile && (
        <div
          onClick={() => setMenuAbertoMobile(false)}
          className="fixed inset-0 bg-grafite/60 z-30 md:hidden"
        />
      )}

      {/* Menu Lateral (Sidebar Grafite) */}
      <aside
        className={`fixed md:sticky top-0 left-0 z-40 h-screen w-64 bg-grafite text-offwhite flex flex-col justify-between transition-transform duration-200 ease-in-out ${
          menuAbertoMobile ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div>
          {/* Identidade Visual do Produto */}
          <div className="p-6 border-b border-white/10 flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-terracota text-offwhite shadow-sm">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-bold text-base text-offwhite tracking-tight leading-none">
                AulaPlan
              </h2>
              <span className="text-[11px] font-medium text-salvia">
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
                      ? 'bg-terracota text-offwhite font-semibold shadow-sm'
                      : 'text-areia/80 hover:bg-white/5 hover:text-offwhite'
                  }`}
                >
                  <Icone
                    className={`h-4 w-4 shrink-0 ${
                      ativo ? 'text-offwhite' : 'text-salvia'
                    }`}
                  />
                  <span>{item.label}</span>
                </Link>
              )
            })}
          </nav>
        </div>

        {/* Perfil e Sair no Rodapé */}
        <div className="p-4 border-t border-white/10 space-y-3 bg-black/15">
          <div className="flex items-center gap-3 px-1">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-salvia/20 border border-salvia/40 text-offwhite font-bold text-xs">
              {obterIniciais(perfil?.nome)}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-offwhite truncate">
                {perfil?.nome || 'Professor(a)'}
              </p>
              <p className="text-xs text-areia/60 truncate">{perfil?.email}</p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-areia hover:bg-terracota hover:text-offwhite hover:border-terracota transition-colors"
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