'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Mail, Lock, User, Loader2, CheckCircle2 } from 'lucide-react'
import { supabase } from '@/lib/supabase'

type Modo = 'login' | 'cadastro' | 'recuperar'

export default function LoginPage() {
  const router = useRouter()

  const [modo, setModo] = useState<Modo>('login')
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErro('')
    setSucesso('')
    setCarregando(true)

    try {
      if (modo === 'login') {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password: senha
        })

        if (error) {
          setErro('E-mail ou senha inválidos. Verifique seus dados e tente novamente.')
          return
        }

        router.replace('/dashboard')
        return
      }

      if (modo === 'cadastro') {
        if (!nome.trim()) {
          setErro('Informe seu nome completo para criar a conta.')
          return
        }
        if (senha.length < 6) {
          setErro('A senha deve ter pelo menos 6 caracteres.')
          return
        }

        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password: senha,
          options: {
            data: {
              nome: nome.trim()
            }
          }
        })

        if (error) {
          setErro(error.message || 'Não foi possível criar sua conta.')
          return
        }

        // Se a confirmação de e-mail estiver desligada, já entra direto no dashboard
        if (data.session) {
          router.replace('/dashboard')
          return
        }

        setSucesso('Conta criada! Verifique seu e-mail para confirmar o cadastro e fazer login.')
        setModo('login')
        return
      }

      if (modo === 'recuperar') {
        const redirectTo = `${window.location.origin}/redefinir-senha`
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo
        })

        if (error) {
          setErro(error.message || 'Não foi possível enviar o e-mail de recuperação.')
          return
        }

        setSucesso('Enviamos um link de recuperação para o seu e-mail.')
      }
    } catch {
      setErro('Ocorreu um erro inesperado. Tente novamente.')
    } finally {
      setCarregando(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F4F0E8] text-[#292B28]">
      {/* Coluna Esquerda - Apresentação da Marca (Desktop) */}
      <div className="hidden lg:flex lg:w-1/2 bg-[#292B28] text-[#F4F0E8] p-12 flex-col justify-between relative overflow-hidden">
        <div className="flex items-center gap-3 z-10">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F4F0E8] overflow-hidden shadow-sm">
              <img
                src="/logo-sederis.png"
                alt="Sederis"
                className="h-9 w-9 scale-110 object-contain"
              />
            </div>
            <div>
              <span className="block font-bold text-xl tracking-tight leading-none">
                Sederis
              </span>
              <span className="block text-xs font-medium text-[#A3A88A]">
                Gestão Pedagógica
              </span>
            </div>
          </Link>
        </div>

        <div className="max-w-md space-y-6 z-10">
          <h1 className="text-4xl font-extrabold tracking-tight leading-tight">
            Ordem e clareza para quem transforma vidas ensinando.
          </h1>
          <p className="text-[#F4F0E8]/75 text-base leading-relaxed">
            Centralize seus planos de aula, cursos, disciplinas, turmas e materiais
            em um ambiente feito para a rotina real do professor.
          </p>
        </div>

        <div className="text-xs text-[#F4F0E8]/50 z-10">
          © {new Date().getFullYear()} Sederis • Todos os direitos reservados
        </div>

        {/* Detalhe decorativo sutil */}
        <div className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-[#B96F50]/15 blur-3xl" />
      </div>

      {/* Coluna Direita - Formulário */}
      <div className="flex-1 flex flex-col justify-center items-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-6">
          {/* Topo Mobile / Voltar */}
          <div className="flex items-center justify-between">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#292B28]/70 hover:text-[#292B28] transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Voltar ao início</span>
            </Link>

            <div className="flex lg:hidden items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white border border-[#D8D2C5] overflow-hidden">
                <img
                  src="/logo-sederis.png"
                  alt="Sederis"
                  className="h-7 w-7 scale-110 object-contain"
                />
              </div>
              <span className="font-bold text-base">Sederis</span>
            </div>
          </div>

          <div className="rounded-2xl bg-white p-8 shadow-sm border border-[#D8D2C5] space-y-6">
            <div className="space-y-1.5">
              <h2 className="text-2xl font-bold tracking-tight text-[#292B28]">
                {modo === 'login' && 'Entrar na sua conta'}
                {modo === 'cadastro' && 'Criar conta gratuita'}
                {modo === 'recuperar' && 'Recuperar senha'}
              </h2>
              <p className="text-sm text-[#292B28]/65">
                {modo === 'login' && 'Bem-vindo(a) de volta ao seu espaço pedagógico.'}
                {modo === 'cadastro' && 'Comece a organizar suas aulas em menos de 1 minuto.'}
                {modo === 'recuperar' && 'Informe seu e-mail para receber o link de redefinição.'}
              </p>
            </div>

            {erro && (
              <div className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700 border border-rose-200">
                {erro}
              </div>
            )}

            {sucesso && (
              <div className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800 border border-emerald-200 flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600" />
                <span>{sucesso}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {modo === 'cadastro' && (
                <div>
                  <label className="block text-sm font-medium text-[#292B28] mb-1">
                    Nome completo
                  </label>
                  <div className="relative">
                    <User className="h-4 w-4 text-[#292B28]/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={nome}
                      onChange={(e) => setNome(e.target.value)}
                      placeholder="Ex: Prof. Daniel Silva"
                      className="w-full rounded-xl border border-[#D8D2C5] bg-[#F4F0E8]/40 pl-10 pr-3.5 py-2.5 text-sm text-[#292B28] placeholder:text-[#292B28]/40 focus:border-[#B96F50] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-[#292B28] mb-1">
                  E-mail
                </label>
                <div className="relative">
                  <Mail className="h-4 w-4 text-[#292B28]/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="voce@exemplo.com"
                    className="w-full rounded-xl border border-[#D8D2C5] bg-[#F4F0E8]/40 pl-10 pr-3.5 py-2.5 text-sm text-[#292B28] placeholder:text-[#292B28]/40 focus:border-[#B96F50] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {modo !== 'recuperar' && (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-sm font-medium text-[#292B28]">
                      Senha
                    </label>
                    {modo === 'login' && (
                      <button
                        type="button"
                        onClick={() => {
                          setErro('')
                          setSucesso('')
                          setModo('recuperar')
                        }}
                        className="text-xs font-medium text-[#B96F50] hover:underline"
                      >
                        Esqueci minha senha
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="h-4 w-4 text-[#292B28]/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={senha}
                      onChange={(e) => setSenha(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-xl border border-[#D8D2C5] bg-[#F4F0E8]/40 pl-10 pr-3.5 py-2.5 text-sm text-[#292B28] placeholder:text-[#292B28]/40 focus:border-[#B96F50] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={carregando}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#B96F50] px-4 py-3 text-sm font-semibold text-[#F4F0E8] shadow-sm hover:bg-[#a65f42] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {carregando && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>
                  {modo === 'login' && (carregando ? 'Entrando...' : 'Entrar')}
                  {modo === 'cadastro' && (carregando ? 'Criando conta...' : 'Criar conta')}
                  {modo === 'recuperar' && (carregando ? 'Enviando...' : 'Enviar link')}
                </span>
              </button>
            </form>

            <div className="pt-4 border-t border-[#D8D2C5] text-center text-sm text-[#292B28]/70">
              {modo === 'login' && (
                <>
                  Não tem conta?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setErro('')
                      setSucesso('')
                      setModo('cadastro')
                    }}
                    className="font-semibold text-[#B96F50] hover:underline"
                  >
                    Cadastre-se grátis
                  </button>
                </>
              )}

              {modo === 'cadastro' && (
                <>
                  Já tem uma conta?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setErro('')
                      setSucesso('')
                      setModo('login')
                    }}
                    className="font-semibold text-[#B96F50] hover:underline"
                  >
                    Fazer login
                  </button>
                </>
              )}

              {modo === 'recuperar' && (
                <button
                  type="button"
                  onClick={() => {
                    setErro('')
                    setSucesso('')
                    setModo('login')
                  }}
                  className="font-semibold text-[#B96F50] hover:underline"
                >
                  Voltar para o login
                </button>
              )}
            </div>
          </div>

          <p className="text-center text-xs text-[#292B28]/55">
            Ao continuar, você concorda com os{' '}
            <Link href="/termos" className="underline hover:text-[#292B28]">
              Termos de Uso
            </Link>{' '}
            e a{' '}
            <Link href="/privacidade" className="underline hover:text-[#292B28]">
              Política de Privacidade
            </Link>
            .
          </p>
        </div>
      </div>
    </div>
  )
}