'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Sparkles, CheckCircle2, ArrowRight, BookOpen, CalendarDays, FolderOpen } from 'lucide-react'
import { supabase } from '@/lib/supabase'

export default function AuthPage() {
  const router = useRouter()
  const [modoCadastro, setModoCadastro] = useState(false)
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState('')
  const [mensagem, setMensagem] = useState('')

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        router.replace('/dashboard')
      }
    })
  }, [router])

  async function garantirPerfilBanco(authUserId: string, userEmail: string, userName?: string) {
    const { data: usuarioExistente } = await supabase
      .from('usuarios')
      .select('id, pessoa_id')
      .eq('auth_user_id', authUserId)
      .maybeSingle()

    if (usuarioExistente) {
      await supabase
        .from('usuarios')
        .update({ ultimo_login_at: new Date().toISOString() })
        .eq('id', usuarioExistente.id)
      return
    }

    const nomeFinal = userName?.trim() || userEmail.split('@')[0]

    const { data: novaPessoa, error: erroPessoa } = await supabase
      .from('pessoas')
      .insert({
        nome: nomeFinal,
        email: userEmail
      })
      .select('id')
      .single()

    if (erroPessoa || !novaPessoa) {
      throw new Error(`Erro ao criar registro em pessoas: ${erroPessoa?.message}`)
    }

    const { error: erroUsuario } = await supabase.from('usuarios').insert({
      pessoa_id: novaPessoa.id,
      auth_user_id: authUserId,
      ativo: true,
      ultimo_login_at: new Date().toISOString()
    })

    if (erroUsuario) {
      throw new Error(`Erro ao criar registro em usuarios: ${erroUsuario.message}`)
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setCarregando(true)
    setErro('')
    setMensagem('')

    try {
      if (modoCadastro) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { nome }
          }
        })

        if (error) throw error

        if (data.user && data.session) {
          await garantirPerfilBanco(data.user.id, email, nome)
          router.push('/dashboard')
        } else {
          setMensagem(
            'Cadastro realizado! Verifique seu e-mail para confirmar a conta ou faça login.'
          )
          setModoCadastro(false)
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password
        })

        if (error) throw error

        if (data.user) {
          await garantirPerfilBanco(
            data.user.id,
            data.user.email || email,
            data.user.user_metadata?.nome
          )
          router.push('/dashboard')
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Ocorreu um erro inesperado.'
      setErro(msg)
    } finally {
      setCarregando(false)
    }
  }

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-offwhite text-grafite">
      {/* Coluna Esquerda: Apresentação Editorial */}
      <div className="lg:col-span-6 bg-grafite text-offwhite p-8 sm:p-12 lg:p-16 flex flex-col justify-between">
        <div>
          <div className="inline-flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-terracota text-offwhite shadow-sm">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <span className="font-bold text-xl tracking-tight block leading-none">
                AulaPlan
              </span>
              <span className="text-xs font-medium text-salvia">
                Gestão Pedagógica
              </span>
            </div>
          </div>

          <div className="mt-14 lg:mt-20 space-y-6 max-w-lg">
            <span className="inline-block rounded-full bg-white/10 border border-white/15 px-3 py-1 text-xs font-medium text-areia">
              Feito para professores organizados
            </span>

            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight text-offwhite">
              Seus planos de aula, turmas e materiais em um só caderno digital.
            </h1>

            <p className="text-sm sm:text-base text-areia/80 leading-relaxed">
              Estruture roteiros pedagógicos completos, vincule disciplinas e turmas e acesse seus PDFs e slides de qualquer sala de aula.
            </p>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-white/10 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-areia/85">
          <div className="flex items-start gap-2.5">
            <CalendarDays className="h-4 w-4 text-terracota shrink-0 mt-0.5" />
            <span>Roteiros prontos para sala e impressão</span>
          </div>
          <div className="flex items-start gap-2.5">
            <BookOpen className="h-4 w-4 text-salvia shrink-0 mt-0.5" />
            <span>Cursos, disciplinas e turmas conectados</span>
          </div>
          <div className="flex items-start gap-2.5">
            <FolderOpen className="h-4 w-4 text-terracota shrink-0 mt-0.5" />
            <span>Repositório privado de materiais</span>
          </div>
        </div>
      </div>

      {/* Coluna Direita: Formulário de Acesso */}
      <div className="lg:col-span-6 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md space-y-6 rounded-2xl bg-white/95 p-8 shadow-sm border border-areia">
          <div>
            <h2 className="text-2xl font-bold text-grafite tracking-tight">
              {modoCadastro ? 'Criar conta de professor' : 'Entrar no AulaPlan'}
            </h2>
            <p className="mt-1 text-sm text-grafite/70">
              {modoCadastro
                ? 'Configure seu ambiente pedagógico gratuitamente.'
                : 'Acesse seus planejamentos, turmas e materiais.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {modoCadastro && (
              <div>
                <label className="block text-sm font-medium text-grafite mb-1">
                  Nome completo
                </label>
                <input
                  type="text"
                  required
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Ex: Prof. Daniel Silva"
                  className="w-full rounded-xl border border-areia bg-offwhite/50 px-3.5 py-2.5 text-sm text-grafite placeholder:text-grafite/40 focus:border-terracota focus:bg-white focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-grafite mb-1">
                E-mail
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="professor@escola.com"
                className="w-full rounded-xl border border-areia bg-offwhite/50 px-3.5 py-2.5 text-sm text-grafite placeholder:text-grafite/40 focus:border-terracota focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-grafite mb-1">
                Senha
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mínimo 6 caracteres"
                className="w-full rounded-xl border border-areia bg-offwhite/50 px-3.5 py-2.5 text-sm text-grafite placeholder:text-grafite/40 focus:border-terracota focus:bg-white focus:outline-none"
              />
            </div>

            {erro && (
              <div className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700 border border-rose-200">
                {erro}
              </div>
            )}

            {mensagem && (
              <div className="flex items-start gap-2 rounded-xl bg-salvia/20 p-3 text-sm text-grafite border border-salvia">
                <CheckCircle2 className="h-4 w-4 text-grafite shrink-0 mt-0.5" />
                <span>{mensagem}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={carregando}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-terracota px-4 py-2.5 text-sm font-semibold text-offwhite shadow-sm hover:bg-terracota-hover disabled:opacity-50 transition-colors"
            >
              <span>
                {carregando
                  ? 'Aguarde...'
                  : modoCadastro
                  ? 'Criar minha conta'
                  : 'Entrar no painel'}
              </span>
              {!carregando && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          <div className="pt-4 border-t border-areia/70 text-center text-sm text-grafite/75">
            {modoCadastro ? 'Já possui uma conta?' : 'Ainda não tem cadastro?'}{' '}
            <button
              type="button"
              onClick={() => {
                setModoCadastro(!modoCadastro)
                setErro('')
                setMensagem('')
              }}
              className="font-semibold text-terracota hover:text-terracota-hover"
            >
              {modoCadastro ? 'Fazer login' : 'Cadastre-se gratuitamente'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}