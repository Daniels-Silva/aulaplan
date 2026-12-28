import { supabase } from '@/lib/supabase'

export interface PerfilProfessor {
  authUserId: string
  usuarioId: string
  pessoaId: string
  nome: string
  email: string
  avatarUrl: string | null
}

export async function getPerfilProfessor(): Promise<PerfilProfessor | null> {
  const { data: userData, error: userError } = await supabase.auth.getUser()
  const user = userData?.user

  if (userError || !user) return null

  const { data: usuario, error: usuarioError } = await supabase
    .from('usuarios')
    .select('id, pessoa_id, pessoas ( id, nome, email, avatar_url )')
    .eq('auth_user_id', user.id)
    .maybeSingle()

  if (usuarioError || !usuario) return null

  const pessoaRel = usuario.pessoas as
    | { id: string; nome: string; email: string; avatar_url: string | null }
    | { id: string; nome: string; email: string; avatar_url: string | null }[]
    | null
    | undefined

  const pessoa = Array.isArray(pessoaRel) ? pessoaRel[0] : pessoaRel

  return {
    authUserId: user.id,
    usuarioId: usuario.id,
    pessoaId: usuario.pessoa_id,
    nome: pessoa?.nome || user.user_metadata?.nome || user.email?.split('@')[0] || 'Professor(a)',
    email: pessoa?.email || user.email || '',
    avatarUrl: pessoa?.avatar_url || null
  }
}