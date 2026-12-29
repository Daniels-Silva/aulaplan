import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

function getSupabaseAdmin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}

export async function GET(req: Request) {
  try {
    const adminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase()
    if (!adminEmail) {
      return NextResponse.json(
        { error: 'ADMIN_EMAIL não configurado no .env.local.' },
        { status: 500 }
      )
    }

    // 1. Confere o token de login enviado pelo front-end
    const authHeader = req.headers.get('authorization') || ''
    const token = authHeader.replace(/^Bearer\s+/i, '').trim()

    if (!token) {
      return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 })
    }

    const supabaseAdmin = getSupabaseAdmin()
    const { data: userData, error: userError } = await supabaseAdmin.auth.getUser(token)

    if (userError || !userData?.user) {
      return NextResponse.json({ error: 'Sessão inválida.' }, { status: 401 })
    }

    // 2. Garante que só o SEU e-mail consegue acessar
    if ((userData.user.email || '').toLowerCase() !== adminEmail) {
      return NextResponse.json(
        { error: 'Acesso restrito ao administrador.' },
        { status: 403 }
      )
    }

    // 3. Busca os dados consolidados de todos os usuários
    const [resPessoas, resAssinaturas, resPlanos, resAulas, resArquivos] =
      await Promise.all([
        supabaseAdmin
          .from('pessoas')
          .select('id, nome, email, documento, created_at')
          .order('created_at', { ascending: false }),
        supabaseAdmin
          .from('assinaturas')
          .select('pessoa_id, status, planos(nome, preco)')
          .eq('status', 'ativa'),
        supabaseAdmin
          .from('planos')
          .select('id, nome, preco'),
        supabaseAdmin
          .from('aulas')
          .select('pessoa_id'),
        supabaseAdmin
          .from('arquivos')
          .select('pessoa_id, tamanho_bytes')
      ])

    if (resPessoas.error) {
      return NextResponse.json(
        { error: resPessoas.error.message },
        { status: 500 }
      )
    }

    const planoPro = (resPlanos.data || []).find((p) => Number(p.preco || 0) > 0)
    const precoPro = Number(planoPro?.preco || 39.9)

    // Mapeia assinaturas ativas por pessoa_id
    const mapaAssinaturas = new Map<string, { planoNome: string; preco: number }>()
    for (const a of resAssinaturas.data || []) {
      const rel = a.planos as
        | { nome: string; preco: number }
        | { nome: string; preco: number }[]
        | null
      const p = Array.isArray(rel) ? rel[0] : rel
      if (p) {
        mapaAssinaturas.set(a.pessoa_id, {
          planoNome: p.nome,
          preco: Number(p.preco || 0)
        })
      }
    }

    // Conta aulas por pessoa_id
    const mapaAulas = new Map<string, number>()
    for (const aula of resAulas.data || []) {
      mapaAulas.set(aula.pessoa_id, (mapaAulas.get(aula.pessoa_id) || 0) + 1)
    }

    // Soma arquivos e bytes por pessoa_id
    const mapaArquivos = new Map<string, { qtd: number; bytes: number }>()
    for (const arq of resArquivos.data || []) {
      const atual = mapaArquivos.get(arq.pessoa_id) || { qtd: 0, bytes: 0 }
      mapaArquivos.set(arq.pessoa_id, {
        qtd: atual.qtd + 1,
        bytes: atual.bytes + Number(arq.tamanho_bytes || 0)
      })
    }

    let totalPro = 0
    let totalBytesGeral = 0

    const usuarios = (resPessoas.data || []).map((p) => {
      const ass = mapaAssinaturas.get(p.id)
      const planoNome = ass?.planoNome || 'Gratuito'
      const isPro = (ass?.preco || 0) > 0
      const statsArq = mapaArquivos.get(p.id) || { qtd: 0, bytes: 0 }

      if (isPro) totalPro += 1
      totalBytesGeral += statsArq.bytes

      return {
        id: p.id,
        nome: p.nome || 'Sem nome',
        email: p.email || '',
        documento: p.documento || null,
        planoNome,
        isPro,
        totalAulas: mapaAulas.get(p.id) || 0,
        totalArquivos: statsArq.qtd,
        storageBytes: statsArq.bytes,
        createdAt: p.created_at
      }
    })

    return NextResponse.json({
      resumo: {
        totalUsuarios: usuarios.length,
        totalPro,
        totalGratuito: usuarios.length - totalPro,
        mrrEstimado: totalPro * precoPro,
        totalBytesGeral
      },
      usuarios
    })
  } catch {
    return NextResponse.json(
      { error: 'Erro interno ao carregar painel admin.' },
      { status: 500 }
    )
  }
}