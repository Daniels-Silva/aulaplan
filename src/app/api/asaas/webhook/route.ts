import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

function getSupabaseAdmin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}

export async function POST(req: Request) {
  try {
    // Validação opcional do token de segurança do webhook
    const webhookTokenEsperado = process.env.ASAAS_WEBHOOK_TOKEN
    if (webhookTokenEsperado) {
      const tokenRecebido = req.headers.get('asaas-access-token')
      if (tokenRecebido !== webhookTokenEsperado) {
        return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
      }
    }

    const body = await req.json()
    const evento = body?.event as string | undefined
    const subscriptionId =
      (body?.payment?.subscription as string | undefined) ||
      (body?.subscription?.id as string | undefined)

    if (!evento || !subscriptionId) {
      return NextResponse.json({ received: true })
    }

    const supabaseAdmin = getSupabaseAdmin()

    if (evento === 'PAYMENT_CONFIRMED' || evento === 'PAYMENT_RECEIVED') {
      await supabaseAdmin
        .from('assinaturas')
        .update({
          status: 'ativa',
          updated_at: new Date().toISOString()
        })
        .eq('asaas_subscription_id', subscriptionId)
    }

    if (
      evento === 'PAYMENT_OVERDUE' ||
      evento === 'SUBSCRIPTION_DELETED' ||
      evento === 'SUBSCRIPTION_INACTIVATED'
    ) {
      await supabaseAdmin
        .from('assinaturas')
        .update({
          status: 'cancelada',
          fim_em: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .eq('asaas_subscription_id', subscriptionId)
    }

    return NextResponse.json({ received: true })
  } catch (err) {
    console.error('Erro no webhook Asaas:', err)
    return NextResponse.json({ error: 'Erro no webhook' }, { status: 500 })
  }
}