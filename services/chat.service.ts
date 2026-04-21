// =============================================================================
// CHAT SERVICE
// Handles chat sessions, messages, and the AI handoff flow where an admin
// can take over a session the AI couldn't confidently answer.
//
// REALTIME: `subscribeToMessages` uses Supabase realtime so student and admin
// see each other's messages instantly when a session is in handoff mode.
// =============================================================================

import { supabase, USE_MOCK_DATA } from '@/lib/supabase';
import { MOCK_CHAT_SESSIONS, MOCK_MESSAGES } from '@/lib/mock-data';
import type { ChatSession, ChatMessage, MessageRole } from '@/types';

// -----------------------------------------------------------------------------
// LIST SESSIONS (student side — their own chats)
// -----------------------------------------------------------------------------
export async function getSessionsForUser(userId: string): Promise<ChatSession[]> {
  if (USE_MOCK_DATA) {
    return MOCK_CHAT_SESSIONS.filter((s) => s.userId === userId);
  }

  // TODO SUPABASE:
  const { data, error } = await supabase
    .from('chat_sessions')
    .select('*')
    .eq('user_id', userId)
    .order('last_message_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map(rowToSession);
}

// -----------------------------------------------------------------------------
// LIST HANDOFF SESSIONS (admin side — chats assigned to or unassigned)
// -----------------------------------------------------------------------------
export async function getHandoffSessions(adminId?: string): Promise<ChatSession[]> {
  if (USE_MOCK_DATA) {
    return MOCK_CHAT_SESSIONS.filter((s) => s.isHandoff);
  }

  // TODO SUPABASE:
  let query = supabase
    .from('chat_sessions')
    .select('*')
    .eq('is_handoff', true)
    .order('last_message_at', { ascending: false });

  // Admin can filter to their own handoffs or see all unassigned
  if (adminId) {
    query = query.or(`handoff_admin_id.eq.${adminId},handoff_admin_id.is.null`);
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []).map(rowToSession);
}

// -----------------------------------------------------------------------------
// GET MESSAGES FOR A SESSION
// -----------------------------------------------------------------------------
export async function getMessages(sessionId: string): Promise<ChatMessage[]> {
  if (USE_MOCK_DATA) {
    return MOCK_MESSAGES[sessionId] ?? [];
  }

  // TODO SUPABASE:
  const { data, error } = await supabase
    .from('chat_messages')
    .select('*')
    .eq('session_id', sessionId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data ?? []).map(rowToMessage);
}

// -----------------------------------------------------------------------------
// SEND A MESSAGE (user, admin, or assistant)
// -----------------------------------------------------------------------------
export async function sendMessage(
  sessionId: string,
  role: MessageRole,
  content: string,
  senderId?: string
): Promise<ChatMessage> {
  if (USE_MOCK_DATA) {
    const msg: ChatMessage = {
      id: `msg-${Date.now()}`,
      sessionId,
      role,
      content,
      senderId,
      createdAt: new Date().toISOString(),
    };
    MOCK_MESSAGES[sessionId] = [...(MOCK_MESSAGES[sessionId] ?? []), msg];
    return msg;
  }

  // TODO SUPABASE:
  const { data, error } = await supabase
    .from('chat_messages')
    .insert({
      session_id: sessionId,
      role,
      content,
      sender_id: senderId,
    })
    .select()
    .single();
  if (error) throw error;

  // Also update session's preview & last_message_at
  await supabase
    .from('chat_sessions')
    .update({
      preview: content.slice(0, 120),
      last_message_at: new Date().toISOString(),
    })
    .eq('id', sessionId);

  return rowToMessage(data);
}

// -----------------------------------------------------------------------------
// CREATE A NEW SESSION
// -----------------------------------------------------------------------------
export async function createSession(
  userId: string,
  firstMessage: string
): Promise<ChatSession> {
  if (USE_MOCK_DATA) {
    const newSession: ChatSession = {
      id: `chat-${Date.now()}`,
      userId,
      title: firstMessage.slice(0, 60),
      preview: firstMessage.slice(0, 120),
      category: 'General',
      isPinned: false,
      isStarred: false,
      isHandoff: false,
      unreadCount: 0,
      unreadCountAdmin: 0,
      lastMessageAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    };
    MOCK_CHAT_SESSIONS.unshift(newSession);
    return newSession;
  }

  // TODO SUPABASE:
  const { data, error } = await supabase
    .from('chat_sessions')
    .insert({
      user_id: userId,
      title: firstMessage.slice(0, 60),
      preview: firstMessage.slice(0, 120),
      category: 'General',
    })
    .select()
    .single();
  if (error) throw error;
  return rowToSession(data);
}

// -----------------------------------------------------------------------------
// ADMIN TAKEOVER — claim a handoff session
// -----------------------------------------------------------------------------
export async function claimHandoff(sessionId: string, adminId: string): Promise<void> {
  if (USE_MOCK_DATA) {
    const s = MOCK_CHAT_SESSIONS.find((x) => x.id === sessionId);
    if (s) s.handoffAdminId = adminId;
    return;
  }

  // TODO SUPABASE:
  const { error } = await supabase
    .from('chat_sessions')
    .update({ handoff_admin_id: adminId })
    .eq('id', sessionId);
  if (error) throw error;
}

// -----------------------------------------------------------------------------
// REQUEST HANDOFF — student explicitly asks to talk to an admin
// This is the NEW handoff trigger (replaces confidence-based auto-handoff).
// Called when student taps "Talk to Admin" after a low-confidence AI response.
// -----------------------------------------------------------------------------
export async function requestHandoff(sessionId: string, reason?: string): Promise<void> {
  if (USE_MOCK_DATA) {
    const s = MOCK_CHAT_SESSIONS.find((x) => x.id === sessionId);
    if (s) {
      s.isHandoff = true;
      s.handoffReason = reason ?? 'Student requested human assistance';
    }
    return;
  }

  // TODO SUPABASE:
  const { error } = await supabase
    .from('chat_sessions')
    .update({ 
      is_handoff: true,
      handoff_reason: reason ?? 'Student requested human assistance'
    })
    .eq('id', sessionId);
  if (error) throw error;

  // Insert system message so the student sees confirmation
  await sendMessage(
    sessionId,
    'system',
    'Your conversation has been escalated to a staff member. An admin will join this chat shortly.'
  );

  // TODO BACKEND: The backend should also create a notification for admins:
  // INSERT INTO notifications (user_id, type, title, message, action_route, action_params)
  // SELECT id, 'handoff_assigned', 'New Handoff', 'A student needs help', '/(admin)/handoffs', json_build_object('chatId', sessionId)
  // FROM profiles WHERE role = 'admin';
}

// -----------------------------------------------------------------------------
// RESOLVE HANDOFF — admin marks session as answered, returns to AI mode
// -----------------------------------------------------------------------------
export async function resolveHandoff(sessionId: string): Promise<void> {
  if (USE_MOCK_DATA) {
    const s = MOCK_CHAT_SESSIONS.find((x) => x.id === sessionId);
    if (s) s.isHandoff = false;
    return;
  }

  // TODO SUPABASE:
  const { error } = await supabase
    .from('chat_sessions')
    .update({ is_handoff: false })
    .eq('id', sessionId);
  if (error) throw error;
}

// -----------------------------------------------------------------------------
// TOGGLE PIN / STAR
// -----------------------------------------------------------------------------
export async function togglePin(sessionId: string, value: boolean): Promise<void> {
  if (USE_MOCK_DATA) {
    const s = MOCK_CHAT_SESSIONS.find((x) => x.id === sessionId);
    if (s) s.isPinned = value;
    return;
  }
  const { error } = await supabase.from('chat_sessions').update({ is_pinned: value }).eq('id', sessionId);
  if (error) throw error;
}

export async function toggleStar(sessionId: string, value: boolean): Promise<void> {
  if (USE_MOCK_DATA) {
    const s = MOCK_CHAT_SESSIONS.find((x) => x.id === sessionId);
    if (s) s.isStarred = value;
    return;
  }
  const { error } = await supabase.from('chat_sessions').update({ is_starred: value }).eq('id', sessionId);
  if (error) throw error;
}

// -----------------------------------------------------------------------------
// REALTIME — subscribe to new messages in a session
// -----------------------------------------------------------------------------
export function subscribeToMessages(
  sessionId: string,
  onNewMessage: (msg: ChatMessage) => void
): () => void {
  if (USE_MOCK_DATA) return () => {};

  // TODO SUPABASE:
  const channel = supabase
    .channel(`chat-${sessionId}`)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'chat_messages', filter: `session_id=eq.${sessionId}` },
      (payload: any) => onNewMessage(rowToMessage(payload.new))
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

// -----------------------------------------------------------------------------
// AI / RAG ENDPOINT — sends the user's question to your Gemini RAG backend
// Replace with your actual RAG API contract.
//
// NEW CONTRACT (user-confirmed handoff):
// - Your RAG should return: { answer: string, confidence: number, sources?: string[] }
// - Frontend shows the answer + sources to the student
// - If confidence < 0.5, frontend shows a "Talk to Admin" button
// - Student taps button → frontend calls ChatService.requestHandoff()
// - NO automatic handoff based on confidence
// -----------------------------------------------------------------------------
export async function askLumiAI(
  sessionId: string,
  userMessage: string
): Promise<{ answer: string; confidence: number; sources?: string[] }> {
  // TODO: Replace with your RAG backend endpoint
  // const res = await fetch(`${process.env.EXPO_PUBLIC_RAG_API}/chat`, {
  //   method: 'POST',
  //   headers: { 'Content-Type': 'application/json' },
  //   body: JSON.stringify({ sessionId, message: userMessage }),
  // });
  // return res.json();

  // Mock response
  await new Promise((r) => setTimeout(r, 1000));
  
  // Simulate low confidence occasionally (for testing the handoff button)
  const isLowConfidence = Math.random() < 0.3;
  
  return {
    answer: isLowConfidence
      ? "I couldn't find exact information about that in my knowledge base. The closest documents I found are:\n\n• Student Handbook Section 4.2 - Late Enrollment Policies\n• Registrar FAQ - Payment Deadlines\n• Memo 2024-15 - Fee Schedule Updates\n\nIf you're not satisfied with this answer, would you like me to connect you with a staff member for direct assistance?"
      : 'This is a placeholder response from Lumi AI. Connect your Gemini RAG backend in services/chat.service.ts askLumiAI().',
    confidence: isLowConfidence ? 0.35 : 0.87,
    sources: isLowConfidence ? ['Handbook §4.2', 'Registrar FAQ', 'Memo 2024-15'] : undefined,
  };
}

// -----------------------------------------------------------------------------
// ROW MAPPERS (snake_case → camelCase)
// -----------------------------------------------------------------------------
function rowToSession(row: any): ChatSession {
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    preview: row.preview,
    category: row.category,
    isPinned: row.is_pinned,
    isStarred: row.is_starred,
    isHandoff: row.is_handoff,
    handoffAdminId: row.handoff_admin_id,
    handoffReason: row.handoff_reason,
    confidenceScore: row.confidence_score,
    unreadCount: row.unread_count ?? 0,
    unreadCountAdmin: row.unread_count_admin ?? 0,
    lastMessageAt: row.last_message_at,
    createdAt: row.created_at,
  };
}

function rowToMessage(row: any): ChatMessage {
  return {
    id: row.id,
    sessionId: row.session_id,
    role: row.role,
    content: row.content,
    senderId: row.sender_id,
    createdAt: row.created_at,
  };
}
