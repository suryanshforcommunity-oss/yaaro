/**
 * Pure security & state-machine helpers for two-party roommate confirmations
 * and strict two-party rent agreement access control.
 */

export interface ConversationParticipants {
  participant_one: string
  participant_two: string
}

export type ConfirmationStatus = 'none' | 'pending_second_party' | 'mutually_confirmed' | 'declined'

export interface RoommateConfirmationState {
  status: ConfirmationStatus
  initiatorId: string | null
  confirmedBy: string[]
}

/**
 * Strictly verifies that `userId` is one of the two participants of the conversation.
 * Prevents any third-party user/hacker from reading or modifying another pair's chat or rent agreement.
 */
export function assertConversationParticipant(
  conv: ConversationParticipants | null | undefined,
  userId: string | null | undefined
): void {
  if (!userId) {
    throw new Error('UNAUTHORIZED: Authentication required.')
  }
  if (!conv) {
    throw new Error('NOT_FOUND: Conversation not found.')
  }
  if (conv.participant_one !== userId && conv.participant_two !== userId) {
    throw new Error('FORBIDDEN: Access denied. Only the two conversation participants may access this record.')
  }
}

/**
 * Computes the two-sided roommate confirmation state from chronological system messages.
 */
export function deriveConfirmationState(
  messages: Array<{ sender_id?: string; senderId?: string; message_type?: string; messageType?: string; content: string }>
): RoommateConfirmationState {
  let state: RoommateConfirmationState = {
    status: 'none',
    initiatorId: null,
    confirmedBy: [],
  }

  for (const m of messages) {
    const type = m.message_type || m.messageType
    if (type !== 'system_match' && !m.content.startsWith('{"type":"roommate_confirmation"')) {
      continue
    }
    try {
      const parsed = JSON.parse(m.content)
      if (parsed?.type === 'roommate_confirmation') {
        state = {
          status: parsed.status || 'none',
          initiatorId: parsed.initiatorId || null,
          confirmedBy: Array.isArray(parsed.confirmedBy) ? parsed.confirmedBy : [],
        }
      }
    } catch {
      // ignore non-JSON system messages
    }
  }

  return state
}

/**
 * Advances the mutual roommate confirmation state machine.
 * One user confirming alone NEVER marks the pair as mutually confirmed.
 */
export function advanceMutualConfirmation(
  current: RoommateConfirmationState,
  actingUserId: string,
  conv: ConversationParticipants
): RoommateConfirmationState {
  assertConversationParticipant(conv, actingUserId)

  if (current.status === 'mutually_confirmed') {
    return current
  }

  if (current.status === 'none' || current.status === 'declined') {
    return {
      status: 'pending_second_party',
      initiatorId: actingUserId,
      confirmedBy: [actingUserId],
    }
  }

  // Pending second party
  if (current.confirmedBy.includes(actingUserId)) {
    // Same user clicked again — still waiting for the other roommate!
    return current
  }

  const nextConfirmed = Array.from(new Set([...current.confirmedBy, actingUserId]))
  const bothConfirmed =
    nextConfirmed.includes(conv.participant_one) && nextConfirmed.includes(conv.participant_two)

  return {
    status: bothConfirmed ? 'mutually_confirmed' : 'pending_second_party',
    initiatorId: current.initiatorId,
    confirmedBy: nextConfirmed,
  }
}

/**
 * Verifies both participant membership AND mutual roommate confirmation before
 * allowing access to generate, read, or modify a shared Rent Agreement.
 */
export function assertRentAgreementAccess(
  conv: ConversationParticipants | null | undefined,
  userId: string | null | undefined,
  confirmation?: RoommateConfirmationState
): void {
  assertConversationParticipant(conv, userId)
  if (confirmation && confirmation.status !== 'mutually_confirmed') {
    throw new Error(
      'CONFIRMATION_REQUIRED: Both roommates must confirm each other before accessing or generating the shared Rent Agreement.'
    )
  }
}

/**
 * Builds a safe WhatsApp click-to-chat URL for a matched flatmate.
 */
export function buildWhatsAppChatUrl(phone: string | null | undefined, recipientName: string): string {
  const digits = (phone || '').replace(/\D/g, '')
  const text = encodeURIComponent(
    `Hi ${recipientName}! Connecting with you from YAARO.live regarding our flatmate match.`
  )
  if (digits.length >= 10) {
    const normalized = digits.length === 10 ? `91${digits}` : digits
    return `https://wa.me/${normalized}?text=${text}`
  }
  return `https://api.whatsapp.com/send?text=${text}`
}
