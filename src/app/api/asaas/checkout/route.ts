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

    const body = await req.json()
    const { pessoaId, nome, email, cpfCnpj, planoId } = body

    if (!pessoaId || !email || !planoId) {
      return NextResponse.json(
        { error: 'Dados incompletos para iniciar a assinatura.' },
        { status: 400 }
      )
    }

    if (!ASAAS_API_KEY) {
      return NextResponse.json(
        { error: 'ASAAS_API_KEY não configurada no servidor.' },
        { status: 500 }
      )
    }

    if (!ASAAS_API_KEY) {
      return NextResponse.json(
        { error: 'ASAAS_API_KEY não configurada no servidor.' },
        { status: 500 }
      )
    }

    if (!ASAAS_API_KEY) {
      return NextResponse.json(
        { error: 'ASAAS_API_KEY não configurada no servidor.' },
        { status: 500 }
      )
    }

    const supabaseAdmin = getSupabaseAdmin()

    // 1. Busca o plano real no banco (evita manipulação de preço)
    const { data: plano, error: planoError } = await supabaseAdmin
      .from('planos')
      .select('id, nome, preco')
      .eq('id', planoId)
      .single()

    if (planoError || !plano || !plano.preco || Number(plano.preco) <= 0) {
      return NextResponse.json(
        { error: 'Plano inválido para cobrança.' },
        { status: 400 }
      )
    }

    // 2. Cria o cliente no Asaas
    const customerRes = await fetch(`${ASAAS_BASE_URL}/customers`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        access_token: ASAAS_API_KEY
      },
      body: JSON.stringify({
        name: nome || email.split('@')[0],
        email,
        cpfCnpj: cpfCnpj ? cpfCnpj.replace(/\D/g, '') : undefined
      })
    })

    const customerData = await customerRes.json()
    if (!customerRes.ok) {
      return NextResponse.json(
        { error: customerData.errors?.[0]?.description || 'Erro ao criar cliente no Asaas.' },
        { status: 400 }
      )
    }

    // 3. Cria a assinatura mensal (UNDEFINED permite o cliente escolher Pix, Boleto ou Cartão)
    const proximoVencimento = new Date()
    proximoVencimento.setDate(proximoVencimento.getDate() + 1)
    const nextDueDate = proximoVencimento.toISOString().split('T')[0]

    const subRes = await fetch(`${ASAAS_BASE_URL}/subscriptions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        access_token: ASAAS_API_KEY
      },
      body: JSON.stringify({
        customer: customerData.id,
        billingType: 'UNDEFINED',
        value: Number(plano.preco),
        nextDueDate,
        cycle: 'MONTHLY',
        description: `Assinatura AulaPlan — Plano ${plano.nome}`
      })
    })

    const subData = await subRes.json()
    if (!subRes.ok) {
      return NextResponse.json(
        { error: subData.errors?.[0]?.description || 'Erro ao criar assinatura no Asaas.' },
        { status: 400 }
      )
    }

    // 4. Registra a assinatura como pendente no Supabase
    await supabaseAdmin.from('assinaturas').insert({
      pessoa_id: pessoaId,
      plano_id: plano.id,
      status: 'pendente',
      asaas_customer_id: customerData.id,
      asaas_subscription_id: subData.id,
      inicio_em: new Date().toISOString()
    })

    // 5. Busca o link da primeira cobrança para redirecionar o professor
    const paymentsRes = await fetch(`${ASAAS_BASE_URL}/subscriptions/${subData.id}/payments`, {
      headers: { access_token: ASAAS_API_KEY }
    })
    const paymentsData = await paymentsRes.json()
    const invoiceUrl = paymentsData?.data?.[0]?.invoiceUrl || null

    return NextResponse.json({
      subscriptionId: subData.id,
      invoiceUrl
    })
  } catch (err) {
    console.error('Erro no checkout Asaas:', err)
    return NextResponse.json(
      { error: 'Erro interno ao processar assinatura.' },
      { status: 500 }
    )
  }
}