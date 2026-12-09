import { NextRequest, NextResponse } from 'next/server'
import { handleRazorpayWebhook } from '@/lib/razorpay-webhook'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  const rawBody = await request.text()
  const signature = request.headers.get('x-razorpay-signature')
  const eventId = request.headers.get('x-razorpay-event-id')

  const result = await handleRazorpayWebhook(rawBody, signature, eventId)
  return NextResponse.json(result.body, { status: result.status })
}
