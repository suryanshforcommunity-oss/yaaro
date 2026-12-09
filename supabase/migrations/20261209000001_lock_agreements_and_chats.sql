-- ==============================================================================
-- YAARO Defense-in-Depth RLS Hardening: Conversations, Messages & Rent Agreements
-- Ensures ONLY the two participants of a conversation can read or write
-- messages and shared digital rent agreements, and ONLY the owner can read
-- their own subscription records.
-- ==============================================================================

ALTER TABLE IF EXISTS public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.subscriptions ENABLE ROW LEVEL SECURITY;

-- Conversations: strictly participant_one or participant_two
DROP POLICY IF EXISTS "Participants can view their own conversations" ON public.conversations;
CREATE POLICY "Participants can view their own conversations"
  ON public.conversations
  FOR SELECT
  USING (auth.uid() = participant_one OR auth.uid() = participant_two);

DROP POLICY IF EXISTS "Participants can create conversations they belong to" ON public.conversations;
CREATE POLICY "Participants can create conversations they belong to"
  ON public.conversations
  FOR INSERT
  WITH CHECK (auth.uid() = participant_one OR auth.uid() = participant_two);

-- Messages (including Rent Agreements): strictly participants of parent conversation
DROP POLICY IF EXISTS "Participants can view messages and agreements in their conversations" ON public.messages;
CREATE POLICY "Participants can view messages and agreements in their conversations"
  ON public.messages
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = messages.conversation_id
        AND (c.participant_one = auth.uid() OR c.participant_two = auth.uid())
    )
  );

DROP POLICY IF EXISTS "Participants can send messages in their conversations" ON public.messages;
CREATE POLICY "Participants can send messages in their conversations"
  ON public.messages
  FOR INSERT
  WITH CHECK (
    auth.uid() = sender_id
    AND EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = messages.conversation_id
        AND (c.participant_one = auth.uid() OR c.participant_two = auth.uid())
    )
  );

-- Subscriptions: users can only read their own subscription; writes restricted to service role
DROP POLICY IF EXISTS "Users can view their own subscriptions" ON public.subscriptions;
CREATE POLICY "Users can view their own subscriptions"
  ON public.subscriptions
  FOR SELECT
  USING (auth.uid() = user_id);
