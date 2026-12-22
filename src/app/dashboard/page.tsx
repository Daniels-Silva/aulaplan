'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  CalendarDays,
  GraduationCap,
  BookOpen,
  Users,
  FolderOpen,
  Plus,
  Clock,
  Calendar,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight
} from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { getPerfilProfessor, PerfilProfessor } from '@/lib/auth'

interface ResumoContadores {
  cursos: number
  disciplinas: number
  turmas: number
  aulas: number
  arquivos: number
}

interface AulaAgenda {
  id: string
  titulo: string
  data_aula: string | null
  duracao_min: number | null
  status: string | null
  cursos?: { nome: string } | { nome: string }[] | null
}

const DIAS_SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']

function formatarDataISO(data: Date) {
  const ano = data.getFullYear()
  const mes = String(data.getMonth() + 1).padStart(2, '0')
  const dia = String(data.getDate()).padStart(2, '0')
  return `${ano}-${mes}-${dia}`
}

export default function DashboardHome() {
  const [perfil, setPerfil] = useState<PerfilProfessor | null>(null)
  const [contadores, setContadores] = useState<ResumoContadores>({
    cursos: 0,
    disciplinas: 0,
    turmas: 0,
    aulas: 0,
    arquivos: 0
  })
  const [aulas, setAulas] = useState<AulaAgenda[]>([])
  const [carregando, setCarregando] = useState(true)

  // Controle do Calendário
  const [mesAtual, setMesAtual] = useState(() => {
    const agora = new Date()
    return new Date(agora.getFullYear(), agora.getMonth(), 1)
  })
  const [dataSelecionada, setDataSelecionada] = useState<string | null>(null)

  const hojeISO = useMemo(() => formatarDataISO(new Date()), [])

  useEffect(() => {
    async function carregarPainel() {
      const dadosPerfil = await getPerfilProfessor()
      setPerfil(dadosPerfil)

      const [resCursos, resDisciplinas, resTurmas, resAulasCount, resArquivos, resListaAulas] =
        await Promise.all([
          supabase.from('cursos').select('id', { count: 'exact', head: true }),
          supabase.from('disciplinas').select('id', { count: 'exact', head: true }),
          supabase.from('turmas').select('id', { count: 'exact', head: true }),
          supabase.from('aulas').select('id', { count: 'exact', head: true }),
          supabase.from('arquivos').select('id', { count: 'exact', head: true }),
          supabase
            .from('aulas')
            .select('id, titulo, data_aula, duracao_min, status, cursos(nome)')
            .order('data_aula', { ascending: true, nullsFirst: false })
        ])

      setContadores({
        cursos: resCursos.count || 0,
        disciplinas: resDisciplinas.count || 0,
        turmas: resTurmas.count || 0,
        aulas: resAulasCount.count || 0,
        arquivos: resArquivos.count || 0
      })

      setAulas((resListaAulas.data as unknown as AulaAgenda[]) || [])
      setCarregando(false)
    }

    carregarPainel()
  }, [])

  function extrairNomeCurso(rel: { nome: string } | { nome: string }[] | null | undefined) {
    if (!rel) return null
    return Array.isArray(rel) ? rel[0]?.nome : rel.nome
  }

  // Mapa de aulas por data (YYYY-MM-DD)
  const aulasPorData = useMemo(() => {
    const mapa = new Map<string, AulaAgenda[]>()
    for (const aula of aulas) {
      if (!aula.data_aula) continue
      const atual = mapa.get(aula.data_aula) || []
      atual.push(aula)
      mapa.set(aula.data_aula, atual)
    }
    return mapa
  }, [aulas])

  // Dias do mês visível no calendário
  const diasDoMes = useMemo(() => {
    const ano = mesAtual.getFullYear()
    const mes = mesAtual.getMonth()
    const primeiroDiaSemana = new Date(ano, mes, 1).getDay()
    const totalDias = new Date(ano, mes + 1, 0).getDate()

    const celulas: Array<{ data: Date; iso: string } | null> = []

    for (let i = 0; i < primeiroDiaSemana; i++) {
      celulas.push(null)
    }
    for (let dia = 1; dia <= totalDias; dia++) {
      const data = new Date(ano, mes, dia)
      celulas.push({ data, iso: formatarDataISO(data) })
    }
    return celulas
  }, [mesAtual])

  const aulasExibidas = useMemo(() => {
    if (dataSelecionada) {
      return aulasPorData.get(dataSelecionada) || []
    }
    return aulas.slice(0, 6)
  }, [aulas, aulasPorData, dataSelecionada])

  const nomeMes = mesAtual.toLocaleDateString('pt-BR', {
    month: 'long',
    year: 'numeric'
  })

  const cards = [
    {
      label: 'Aulas Planejadas',
      valor: contadores.aulas,
      href: '/dashboard/aulas',
      icon: CalendarDays,
      estiloIcone: 'bg-terracota/15 text-terracota',
      bordaHover: 'hover:border-terracota/60'
    },
    {
      label: 'Cursos',
      valor: contadores.cursos,
      href: '/dashboard/cursos',
      icon: GraduationCap,
      estiloIcone: 'bg-areia/60 text-grafite',
      bordaHover: 'hover:border-salvia'
    },
    {
      label: 'Disciplinas',
      valor: contadores.disciplinas,
      href: '/dashboard/disciplinas',
      icon: BookOpen,
      estiloIcone: 'bg-salvia/30 text-grafite',
      bordaHover: 'hover:border-salvia'
    },
    {
      label: 'Turmas',
      valor: contadores.turmas,
      href: '/dashboard/turmas',
      icon: Users,
      estiloIcone: 'bg-areia/60 text-grafite',
      bordaHover: 'hover:border-salvia'
    },
    {
      label: 'Materiais',
      valor: contadores.arquivos,
      href: '/dashboard/arquivos',
      icon: FolderOpen,
      estiloIcone: 'bg-salvia/30 text-grafite',
      bordaHover: 'hover:border-salvia'
    }
  ]

  function mudarMes(delta: number) {
    setMesAtual((prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1))
  }

  function isAulaPassada(aula: AulaAgenda) {
    if (aula.status === 'concluida') return true
    if (!aula.data_aula) return false
    return aula.data_aula < hojeISO
  }

  return (
    <div className="max-w-6xl space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-grafite tracking-tight">
            Olá, {perfil?.nome || 'Professor(a)'}!
          </h1>
          <p className="text-sm text-grafite/70 mt-0.5">
            Acompanhe seus indicadores pedagógicos e suas próximas aulas agendadas.
          </p>
        </div>

        <Link
          href="/dashboard/aulas"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-terracota px-4 py-2.5 text-sm font-semibold text-offwhite shadow-sm hover:bg-terracota-hover transition-colors"
        >
          <Plus className="h-4 w-4" />
          <span>Planejar Aula</span>
        </Link>
      </div>

      {/* Cartões de Indicadores */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {cards.map((card) => {
          const Icone = card.icon
          return (
            <Link
              key={card.href}
              href={card.href}
              className={`group rounded-2xl bg-white/90 p-5 border border-areia ${card.bordaHover} hover:bg-white transition-all shadow-2xs`}
            >
              <div className="flex items-center justify-between mb-3">
                <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${card.estiloIcone}`}>
                  <Icone className="h-4 w-4" />
                </div>
                <ArrowUpRight className="h-4 w-4 text-grafite/30 group-hover:text-terracota transition-colors" />
              </div>
              <p className="text-2xl font-bold text-grafite">
                {carregando ? '...' : card.valor}
              </p>
              <p className="text-xs font-medium text-grafite/65 mt-0.5">{card.label}</p>
            </Link>
          )
        })}
      </div>

      {/* Grid Principal: Agenda de Aulas (Esquerda) + Calendário Mensal (Direita) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Coluna da Esquerda: Agenda de Aulas */}
        <div className="lg:col-span-7 rounded-2xl bg-white/90 border border-areia overflow-hidden shadow-2xs">
          <div className="flex items-center justify-between px-6 py-4 border-b border-salvia/30 bg-salvia/15">
            <div className="flex items-center gap-2.5">
              <h2 className="font-semibold text-grafite">
                {dataSelecionada
                  ? `Aulas em ${new Date(dataSelecionada + 'T12:00:00').toLocaleDateString('pt-BR')}`
                  : 'Agenda de Aulas'}
              </h2>
              {dataSelecionada && (
                <button
                  onClick={() => setDataSelecionada(null)}
                  className="text-xs font-medium text-grafite/70 underline hover:text-terracota"
                >
                  Mostrar todas
                </button>
              )}
            </div>
            <Link
              href="/dashboard/aulas"
              className="text-xs font-semibold text-terracota hover:text-terracota-hover"
            >
              Ver todas →
            </Link>
          </div>

          {carregando ? (
            <div className="p-6 text-sm text-grafite/60">Carregando agenda...</div>
          ) : aulasExibidas.length === 0 ? (
            <div className="p-8 text-center text-sm text-grafite/65">
              {dataSelecionada ? (
                <span>Nenhuma aula cadastrada para esta data.</span>
              ) : (
                <span>
                  Nenhuma aula agendada ainda. Clique em <strong>Planejar Aula</strong> para começar.
                </span>
              )}
            </div>
          ) : (
            <ul className="divide-y divide-areia/50">
              {aulasExibidas.map((aula) => {
                const cursoNome = extrairNomeCurso(aula.cursos)
                const passada = isAulaPassada(aula)
                return (
                  <li
                    key={aula.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 py-4 hover:bg-offwhite/60 transition-colors"
                  >
                    <div>
                      <p className="font-semibold text-grafite">{aula.titulo}</p>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-grafite/65 mt-1">
                        {aula.data_aula && (
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5 text-salvia" />
                            {new Date(aula.data_aula + 'T12:00:00').toLocaleDateString('pt-BR')}
                          </span>
                        )}
                        {aula.duracao_min && (
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5 text-salvia" />
                            {aula.duracao_min} min
                          </span>
                        )}
                        {cursoNome && (
                          <span className="inline-flex items-center gap-1 text-terracota font-medium">
                            <GraduationCap className="h-3.5 w-3.5" />
                            {cursoNome}
                          </span>
                        )}
                      </div>
                    </div>

                    <span
                      className={`self-start sm:self-center rounded-full px-3 py-0.5 text-xs font-semibold capitalize ${
                        passada
                          ? 'bg-salvia/30 text-grafite border border-salvia'
                          : aula.status === 'rascunho'
                          ? 'bg-areia/70 text-grafite/80 border border-areia'
                          : 'bg-terracota/15 text-terracota border border-terracota/30'
                      }`}
                    >
                      {passada && aula.status !== 'concluida'
                        ? 'Passada'
                        : aula.status || 'planejada'}
                    </span>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        {/* Coluna da Direita: Calendário Mensal */}
        <div className="lg:col-span-5 rounded-2xl bg-white/95 border border-areia overflow-hidden shadow-2xs">
          <div className="flex items-center justify-between px-5 py-4 border-b border-salvia/30 bg-salvia/20">
            <h2 className="font-semibold text-grafite capitalize">{nomeMes}</h2>
            <div className="flex items-center gap-1">
              <button
                onClick={() => mudarMes(-1)}
                className="rounded-lg p-1.5 text-grafite/70 hover:bg-white/70 hover:text-grafite transition-colors"
                aria-label="Mês anterior"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                onClick={() => mudarMes(1)}
                className="rounded-lg p-1.5 text-grafite/70 hover:bg-white/70 hover:text-grafite transition-colors"
                aria-label="Próximo mês"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="p-4">
            {/* Dias da semana */}
            <div className="grid grid-cols-7 gap-1 mb-2">
              {DIAS_SEMANA.map((dia) => (
                <div
                  key={dia}
                  className="text-center text-[11px] font-semibold uppercase tracking-wide text-grafite/55 py-1"
                >
                  {dia}
                </div>
              ))}
            </div>

            {/* Grade de dias */}
            <div className="grid grid-cols-7 gap-1.5">
              {diasDoMes.map((celula, index) => {
                if (!celula) {
                  return <div key={`vazio-${index}`} className="h-10" />
                }

                const aulasNoDia = aulasPorData.get(celula.iso) || []
                const temAula = aulasNoDia.length > 0
                const isHoje = celula.iso === hojeISO
                const isSelecionado = celula.iso === dataSelecionada
                const isPassado = celula.iso < hojeISO

                let classesDia =
                  'text-grafite/80 hover:bg-offwhite border border-transparent'

                if (temAula && isPassado) {
                  classesDia =
                    'bg-salvia text-grafite font-semibold border border-salvia hover:bg-salvia/85'
                } else if (temAula && !isPassado) {
                  classesDia =
                    'bg-terracota text-offwhite font-semibold border border-terracota hover:bg-terracota-hover'
                } else if (isHoje) {
                  classesDia =
                    'bg-areia/50 text-grafite font-bold border border-grafite/30'
                }

                if (isSelecionado) {
                  classesDia += ' ring-2 ring-grafite ring-offset-1'
                }

                return (
                  <button
                    key={celula.iso}
                    type="button"
                    onClick={() =>
                      setDataSelecionada(isSelecionado ? null : celula.iso)
                    }
                    className={`relative h-10 rounded-xl text-xs flex flex-col items-center justify-center transition-all ${classesDia}`}
                    title={
                      temAula
                        ? `${aulasNoDia.length} aula(s) neste dia`
                        : undefined
                    }
                  >
                    <span>{celula.data.getDate()}</span>
                    {temAula && aulasNoDia.length > 1 && (
                      <span className="absolute bottom-1 h-1 w-1 rounded-full bg-current opacity-80" />
                    )}
                  </button>
                )
              })}
            </div>

            {/* Legenda do Calendário */}
            <div className="mt-4 pt-3 border-t border-areia/60 flex flex-wrap items-center gap-4 text-[11px] text-grafite/75">
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-terracota" />
                <span>Aulas futuras</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-salvia" />
                <span>Aulas passadas</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-areia border border-grafite/30" />
                <span>Hoje</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}