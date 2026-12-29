import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import fs from 'fs'
import path from 'path'

function getEnvLocal(chave: string) {
  try {
    const envPath = path.join(process.cwd(), '.env.local')
    const conteudo = fs.readFileSync(envPath, 'utf8')
    const linha = conteudo.split(/\r?\n/).find((l) => l.startsWith(`${chave}=`))
    if (!linha) return ''
    return linha.slice(chave.length + 1).trim().replace(/^['"]|['"]$/g, '')
  } catch {
    return ''
  }
}

function getSupabaseAdmin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}

export async function POST(req: Request) {
  try {
    const ASAAS_BASE_URL = (
      process.env.ASAAS_API_URL || getEnvLocal('ASAAS_API_URL') || 'https://sandbox.asaas.com/api/v3'
    ).trim()

    const ASAAS_API_KEY = (
      process.env.ASAAS_API_KEY || getEnvLocal('ASAAS_API_KEY')
    ).trim().replace(/^['"]|['"]$/g, '')

    const { pessoaId } = await req.json()

    if (!pessoaId) {
      return NextResponse.json({ error: 'pessoaId obrigatório.' }, { status: 400 })
    }

    const supabaseAdmin = getSupabaseAdmin()

    // 1. Busca a assinatura ativa do professor
    const { data: assinatura, error } = await supabaseAdmin
      .from('assinaturas')
      .select('id, asaas_subscription_id')
      .eq('pessoa_id', pessoaId)
      .eq('status', 'ativa')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (error || !assinatura) {
      return NextResponse.json(
        { error: 'Nenhuma assinatura ativa encontrada.' },
        { status: 404 }
      )
    }

    // 2. Cancela no Asaas (se tiver ID de assinatura lá)
    if (assinatura.asaas_subscription_id && ASAAS_API_KEY) {
      const resAsaas = await fetch(
        `${ASAAS_BASE_URL}/subscriptions/${assinatura.asaas_subscription_id}`,
        {
          method: 'DELETE',
          headers: {
            access_token: ASAAS_API_KEY,
            'Content-Type': 'application/json'
          }
        }
      )

      if (!resAsaas.ok) {
        const errData = await resAsaas.json().catch(() => ({}))
        return NextResponse.json(
          { error: errData?.errors?.[0]?.description || 'Erro ao cancelar no Asaas.' },
          { status: 500 }
        )
      }
    }

    // 3. Atualiza o status no Supabase
    await supabaseAdmin
      .from('assinaturas')
      .update({
        status: 'cancelada',
        fim_em: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .eq('id', assinatura.id)

    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json(
      { error: 'Erro interno ao cancelar assinatura.' },
      { status: 500 }
    )
  }
}