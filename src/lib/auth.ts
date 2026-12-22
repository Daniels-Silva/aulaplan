import { supabase } from './supabase'

export interface PerfilProfessor {
  authUserId: string
  usuarioId: string
  pessoaId: string
  nome: string
  email: string
}

export async function getPerfilProfessor(): Promise<PerfilProfessor | null> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: usuario, error } = await supabase
    .from('usuarios')
    .select(`
      id,
      pessoa_id,
      pessoas (
        nome,
        email
      )
    `)
    .eq('auth_user_id', user.id)
    .single()

  if (error || !usuario) return null

  const pessoa = Array.isArray(usuario.pessoas) ? usuario.pessoas[0] : usuario.pessoas

  return {
    authUserId: user.id,
    usuarioId: usuario.id,
    pessoaId: usuario.pessoa_id,
    nome: pessoa?.nome || user.email || 'Professor(a)',
    email: pessoa?.email || user.email || ''
  }
}