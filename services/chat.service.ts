// =============================================================================
// CHAT SERVICE (Supabase + Direct Gemini Integration)
// =============================================================================

import { supabase } from '@/lib/supabase';
import type { ChatMessage, ChatSession, MessageRole } from '@/types';
import { GoogleGenerativeAI } from '@google/generative-ai';

// -----------------------------------------------------------------------------
// LIST SESSIONS
// -----------------------------------------------------------------------------
export async function getSessionsForUser(userId: string): Promise<ChatSession[]> {
  const { data, error } = await supabase
    .from('chat_sessions')
    .select('*')
    .eq('user_id', userId)
    .order('last_message_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map(rowToSession);
}

export async function getHandoffSessions(adminId?: string): Promise<ChatSession[]> {
  let query = supabase
    .from('chat_sessions')
    .select('*')
    .eq('is_handoff', true)
    .order('last_message_at', { ascending: false });

  if (adminId) {
    query = query.or(`handoff_admin_id.eq.${adminId},handoff_admin_id.is.null`);
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []).map(rowToSession);
}

// -----------------------------------------------------------------------------
// GET MESSAGES
// -----------------------------------------------------------------------------
export async function getMessages(sessionId: string): Promise<ChatMessage[]> {
  const { data, error } = await supabase
    .from('chat_messages')
    .select('*')
    .eq('session_id', sessionId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data ?? []).map(rowToMessage);
}

// -----------------------------------------------------------------------------
// SEND MESSAGE
// -----------------------------------------------------------------------------
export async function sendMessage(
  sessionId: string,
  role: MessageRole,
  content: string,
  senderId?: string
): Promise<ChatMessage> {
  const { data, error } = await supabase
    .from('chat_messages')
    .insert({ session_id: sessionId, role, content, sender_id: senderId })
    .select()
    .single();
  if (error) throw error;

  await supabase
    .from('chat_sessions')
    .update({ preview: content.slice(0, 120), last_message_at: new Date().toISOString() })
    .eq('id', sessionId);

  return rowToMessage(data);
}

// -----------------------------------------------------------------------------
// CREATE SESSION
// -----------------------------------------------------------------------------
export async function createSession(userId: string, firstMessage: string): Promise<ChatSession> {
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
// HANDOFF LOGIC
// -----------------------------------------------------------------------------
export async function claimHandoff(sessionId: string, adminId: string): Promise<void> {
  const { error } = await supabase.from('chat_sessions').update({ handoff_admin_id: adminId }).eq('id', sessionId);
  if (error) throw error;
}

export async function requestHandoff(sessionId: string, reason?: string): Promise<void> {
  const { error } = await supabase
    .from('chat_sessions')
    .update({ is_handoff: true, handoff_reason: reason ?? 'Student requested human assistance' })
    .eq('id', sessionId);
  if (error) throw error;

  await sendMessage(
    sessionId,
    'system',
    'Your conversation has been escalated to a staff member. An admin will join this chat shortly.'
  );

  // Send a notification to admins
  const { data: admins } = await supabase.from('profiles').select('id').eq('role', 'admin');
  if (admins && admins.length > 0) {
    const notifications = admins.map((admin) => ({
      user_id: admin.id,
      type: 'handoff_assigned',
      title: 'New Handoff Request',
      message: 'A student requested human assistance.',
      action_route: '/(admin)/handoffs',
    }));
    await supabase.from('notifications').insert(notifications);
  }
}

export async function resolveHandoff(sessionId: string): Promise<void> {
  const { error } = await supabase.from('chat_sessions').update({ is_handoff: false }).eq('id', sessionId);
  if (error) throw error;
}

export async function togglePin(sessionId: string, value: boolean): Promise<void> {
  const { error } = await supabase.from('chat_sessions').update({ is_pinned: value }).eq('id', sessionId);
  if (error) throw error;
}

export async function toggleStar(sessionId: string, value: boolean): Promise<void> {
  const { error } = await supabase.from('chat_sessions').update({ is_starred: value }).eq('id', sessionId);
  if (error) throw error;
}

// -----------------------------------------------------------------------------
// REALTIME
// -----------------------------------------------------------------------------
export function subscribeToMessages(sessionId: string, onNewMessage: (msg: ChatMessage) => void): () => void {
  const channel = supabase
    .channel(`chat-${sessionId}`)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'chat_messages', filter: `session_id=eq.${sessionId}` },
      (payload: any) => onNewMessage(rowToMessage(payload.new))
    )
    .subscribe();

  return () => { supabase.removeChannel(channel); };
}

// -----------------------------------------------------------------------------
// DIRECT GEMINI AI INTEGRATION
// -----------------------------------------------------------------------------
export async function askLumiAI(
  sessionId: string,
  userMessage: string
): Promise<{ answer: string; confidence: number; sources?: string[] }> {
  try {
    const apiKey = process.env.EXPO_PUBLIC_GEMINI_API_KEY;
    if (!apiKey) throw new Error("Missing Gemini API Key. Check your .env file.");

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

    // Tell the AI how to act
    const prompt = `You are Lumi AI, a helpful campus assistant for PUP (Polytechnic University of the Philippines) Manila students. Be concise, friendly, and helpful. The student is asking: ${userMessage}`;
    
    const result = await model.generateContent(prompt);
    const text = result.response.text();

    return {
      answer: text,
      confidence: 0.9, // High confidence so it doesn't immediately hand off to admin
    };
  } catch (error) {
    console.error('Gemini Error:', error);
    return {
      answer: "I'm having trouble connecting to my AI brain right now. If you need urgent help, you can request to talk to an admin!",
      confidence: 0.1, // Low confidence triggers the "Talk to Admin" button
    };
  }
}

// -----------------------------------------------------------------------------
// ROW MAPPERS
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