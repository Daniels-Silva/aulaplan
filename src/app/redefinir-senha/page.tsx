'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Sparkles } from 'lucide-react'
import { supabase } from '@/lib/supabase'

export default function RedefinirSenhaPage() {
  const router = useRouter()
  const [novaSenha, setNovaSenha] = useState('')
  const [confirmarSenha, setConfirmarSenha] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')

  async function handleAtualizarSenha(e: React.FormEvent) {
    e.preventDefault()
    setErro('')
    setSucesso('')

    if (novaSenha !== confirmarSenha) {
      setErro('As senhas não coincidem.')
      return
    }

    setSalvando(true)
    const { error } = await supabase.auth.updateUser({ password: novaSenha })

    if (error) {
      setErro(`Erro ao redefinir senha: ${error.message}`)
    } else {
      setSucesso('Senha atualizada com sucesso! Redirecionando para o painel...')
      setTimeout(() => router.replace('/dashboard'), 1500)
    }

    setSalvando(false)
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-[#F4F0E8] p-6 text-[#292B28]">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-sm border border-[#D8D2C5]">
        <div className="flex items-center justify-center gap-2.5 mb-6">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#B96F50] text-[#F4F0E8]">
            <Sparkles className="h-4 w-4" />
          </div>
          <span className="font-bold text-lg text-[#292B28]">AulaPlan</span>
        </div>

        <h1 className="text-xl font-bold text-center mb-1">Definir nova senha</h1>
        <p className="text-sm text-[#292B28]/65 text-center mb-6">
          Escolha uma nova senha segura para acessar sua conta.
        </p>

        <form onSubmit={handleAtualizarSenha} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Nova senha</label>
            <input
              type="password"
              required
              minLength={6}
              value={novaSenha}
              onChange={(e) => setNovaSenha(e.target.value)}
              placeholder="Mínimo 6 caracteres"
              className="w-full rounded-xl border border-[#D8D2C5] bg-white px-3.5 py-2.5 text-sm focus:border-[#B96F50] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Confirmar nova senha</label>
            <input
              type="password"
              required
              minLength={6}
              value={confirmarSenha}
              onChange={(e) => setConfirmarSenha(e.target.value)}
              placeholder="Repita a nova senha"
              className="w-full rounded-xl border border-[#D8D2C5] bg-white px-3.5 py-2.5 text-sm focus:border-[#B96F50] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={salvando}
            className="w-full rounded-xl bg-[#B96F50] py-2.5 text-sm font-semibold text-[#F4F0E8] hover:bg-[#a65f42] disabled:opacity-50 transition-colors"
          >
            {salvando ? 'Salvando...' : 'Atualizar senha'}
          </button>
        </form>

        {erro && (
          <div className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700 border border-rose-200 text-center">
            {erro}
          </div>
        )}

        {sucesso && (
          <div className="mt-4 rounded-xl bg-[#A3A88A]/20 p-3 text-sm text-[#292B28] border border-[#A3A88A]/40 text-center">
            {sucesso}
          </div>
        )}
      </div>
    </main>
  )
}