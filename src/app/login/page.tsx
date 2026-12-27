'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Sparkles, CheckCircle2, ArrowLeft } from 'lucide-react'
import { supabase } from '@/lib/supabase'

type ModoAuth = 'login' | 'cadastro' | 'recuperar'

export default function LoginPage() {
  const router = useRouter()
  const [modo, setModo] = useState<ModoAuth>('login')
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [mensagem, setMensagem] = useState('')
  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(false)

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        router.push('/dashboard')
      }
    })
  }, [router])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setCarregando(true)
    setMensagem('')
    setErro('')

    if (modo === 'cadastro') {
      const { error } = await supabase.auth.signUp({
        email,
        password: senha,
        options: {
          data: { nome }
        }
      })

      if (error) {
        setErro(`Erro ao cadastrar: ${error.message}`)
      } else {
        setMensagem('Conta criada com sucesso! Verifique seu e-mail ou faça login.')
        setModo('login')
      }
    } else if (modo === 'recuperar') {
      const redirectTo = `${window.location.origin}/redefinir-senha`
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo
      })

      if (error) {
        setErro(`Erro ao enviar e-mail de recuperação: ${error.message}`)
      } else {
        setMensagem('Enviamos um link de recuperação para o seu e-mail. Confira sua caixa de entrada e spam.')
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password: senha
      })

      if (error) {
        setErro(`Erro ao entrar: ${error.message}`)
      } else {
        router.push('/dashboard')
      }
    }

    setCarregando(false)
  }

  return (
    <main className="min-h-screen flex flex-col lg:flex-row bg-[#F4F0E8] text-[#292B28]">
      {/* Lado Esquerdo - Apresentação Editorial */}
      <div className="hidden lg:flex lg:w-1/2 bg-[#292B28] text-[#F4F0E8] p-12 flex-col justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#B96F50] text-[#F4F0E8]">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-bold text-lg tracking-tight leading-none">AulaPlan</h2>
            <span className="text-xs font-medium text-[#A3A88A]">Gestão Pedagógica</span>
          </div>
        </div>

        <div className="max-w-md space-y-6">
          <h1 className="text-3xl font-bold leading-tight tracking-tight">
            Planeje suas aulas, turmas e materiais em um só lugar.
          </h1>
          <p className="text-sm text-[#F4F0E8]/70 leading-relaxed">
            Feito para professores que querem ganhar tempo, manter o histórico pedagógico organizado e acessar tudo de qualquer dispositivo.
          </p>
          <ul className="space-y-3 text-sm text-[#F4F0E8]/85">
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-[#A3A88A] shrink-0" />
              <span>Organização por cursos, disciplinas e turmas</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-[#A3A88A] shrink-0" />
              <span>Repositório seguro de PDFs, slides e atividades</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-[#A3A88A] shrink-0" />
              <span>Planos de aula prontos para visualizar e imprimir</span>
            </li>
          </ul>
        </div>

        <p className="text-xs text-[#F4F0E8]/45">
          © {new Date().getFullYear()} AulaPlan — Todos os direitos reservados.
        </p>
      </div>

      {/* Lado Direito - Formulário */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-sm border border-[#D8D2C5]">
          <div className="lg:hidden flex items-center justify-center gap-2.5 mb-6">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#B96F50] text-[#F4F0E8]">
              <Sparkles className="h-4 w-4" />
            </div>
            <span className="font-bold text-lg text-[#292B28]">AulaPlan</span>
          </div>

          <h2 className="text-2xl font-bold text-[#292B28] text-center">
            {modo === 'login' && 'Entrar na conta'}
            {modo === 'cadastro' && 'Criar conta'}
            {modo === 'recuperar' && 'Recuperar senha'}
          </h2>
          <p className="text-sm text-[#292B28]/65 text-center mt-1 mb-6">
            {modo === 'login' && 'Acesse seu painel de gestão pedagógica'}
            {modo === 'cadastro' && 'Comece gratuitamente a organizar suas aulas'}
            {modo === 'recuperar' && 'Informe seu e-mail para receber o link de redefinição'}
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            {modo === 'cadastro' && (
              <div>
                <label className="block text-sm font-medium mb-1">Nome completo</label>
                <input
                  type="text"
                  required
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Ex: Prof. Daniel Silva"
                  className="w-full rounded-xl border border-[#D8D2C5] bg-white px-3.5 py-2.5 text-sm focus:border-[#B96F50] focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-medium mb-1">E-mail</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu@email.com"
                className="w-full rounded-xl border border-[#D8D2C5] bg-white px-3.5 py-2.5 text-sm focus:border-[#B96F50] focus:outline-none"
              />
            </div>

            {modo !== 'recuperar' && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-sm font-medium">Senha</label>
                  {modo === 'login' && (
                    <button
                      type="button"
                      onClick={() => {
                        setModo('recuperar')
                        setErro('')
                        setMensagem('')
                      }}
                      className="text-xs font-medium text-[#B96F50] hover:underline"
                    >
                      Esqueci minha senha
                    </button>
                  )}
                </div>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  className="w-full rounded-xl border border-[#D8D2C5] bg-white px-3.5 py-2.5 text-sm focus:border-[#B96F50] focus:outline-none"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={carregando}
              className="w-full rounded-xl bg-[#B96F50] py-2.5 text-sm font-semibold text-[#F4F0E8] hover:bg-[#a65f42] disabled:opacity-50 transition-colors"
            >
              {carregando
                ? 'Aguarde...'
                : modo === 'cadastro'
                ? 'Criar conta'
                : modo === 'recuperar'
                ? 'Enviar link de recuperação'
                : 'Entrar'}
            </button>
          </form>

          {erro && (
            <div className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700 border border-rose-200 text-center">
              {erro}
            </div>
          )}

          {mensagem && (
            <div className="mt-4 rounded-xl bg-[#A3A88A]/20 p-3 text-sm text-[#292B28] border border-[#A3A88A]/40 text-center">
              {mensagem}
            </div>
          )}

          <div className="mt-6 text-center text-sm">
            {modo === 'recuperar' ? (
              <button
                type="button"
                onClick={() => {
                  setModo('login')
                  setErro('')
                  setMensagem('')
                }}
                className="inline-flex items-center gap-1.5 text-[#292B28]/75 hover:text-[#292B28] font-medium"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Voltar para o login</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setModo(modo === 'login' ? 'cadastro' : 'login')
                  setErro('')
                  setMensagem('')
                }}
                className="text-[#B96F50] hover:underline font-medium"
              >
                {modo === 'cadastro'
                  ? 'Já tem conta? Faça login'
                  : 'Não tem conta? Cadastre-se'}
              </button>
            )}
          </div>
        </div>
      </div>
    </main>
  )
}