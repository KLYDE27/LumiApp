// =============================================================================
// MOCK DATA — Temporary placeholder values used until Supabase is wired up.
//
// BACKEND TEAM: When your Supabase tables & RLS are ready, you do NOT need to
// edit screen files. Just swap the service functions in /services/* to call
// real Supabase queries instead of returning these arrays.
// =============================================================================

import type {
  ChatSession,
  ChatMessage,
  KnowledgeDocument,
  Contribution,
  Reward,
  Quest,
  AppNotification,
  DashboardStats,
  CommonQuestion,
  User,
} from '@/types';

// -----------------------------------------------------------------------------
// USERS — seed accounts for preview
// -----------------------------------------------------------------------------
export const MOCK_STUDENT: User = {
  id: 'user-student-1',
  email: 'student@pup.edu.ph',
  fullName: 'John Dela Cruz',
  role: 'student',
  studentId: '2021-00123',
  department: 'College of Engineering',
  sparks: 1250,
  totalContributions: 8,
  totalChats: 34,
  createdAt: '2025-01-15T00:00:00Z',
};

export const MOCK_ADMIN: User = {
  id: 'user-admin-1',
  email: 'nina@pup.edu.ph',
  fullName: 'Nina Santos',
  role: 'admin',
  department: 'Registrar Office',
  sparks: 0,
  totalContributions: 0,
  totalChats: 127,
  createdAt: '2024-06-01T00:00:00Z',
};

// -----------------------------------------------------------------------------
// CHAT SESSIONS
// -----------------------------------------------------------------------------
export const MOCK_CHAT_SESSIONS: ChatSession[] = [
  {
    id: 'chat-1',
    userId: 'user-student-1',
    title: 'When will I get my TOR?',
    preview: "I've checked the records for your document status. Here is...",
    category: 'Registrar',
    isPinned: true,
    isStarred: false,
    isHandoff: false,
    unreadCount: 1,
    unreadCountAdmin: 0,
    lastMessageAt: '2026-04-21T09:02:00Z',
    createdAt: '2026-04-21T08:34:00Z',
  },
  {
    id: 'chat-2',
    userId: 'user-student-1',
    title: 'Ano mga documents na kailangan pa makapag internship?',
    preview: 'Para sa mga bagong HTE (kumpanya na wala pang MOA sa...',
    category: 'Internship',
    isPinned: false,
    isStarred: true,
    isHandoff: false,
    unreadCount: 0,
    unreadCountAdmin: 0,
    lastMessageAt: '2026-04-18T14:00:00Z',
    createdAt: '2026-04-18T13:45:00Z',
  },
  {
    id: 'chat-3',
    userId: 'user-student-1',
    title: "I'm currently applying for ethics in research",
    preview: "While I can't answer you directly, here are some related topics discussed...",
    category: 'General',
    isPinned: false,
    isStarred: false,
    isHandoff: true,                       // <-- escalated to admin
    handoffAdminId: 'user-admin-1',
    handoffReason: 'Low confidence + specific policy question',
    confidenceScore: 0.42,
    unreadCount: 0,
    unreadCountAdmin: 1,                   // admin has an unread from student
    lastMessageAt: '2026-04-21T09:27:00Z',
    createdAt: '2026-04-21T09:25:00Z',
  },
  {
    id: 'chat-4',
    userId: 'user-student-1',
    title: 'How do I apply for DOST scholarship?',
    preview: 'The DOST-SEI scholarship accepts applications every...',
    category: 'Scholarship',
    isPinned: false,
    isStarred: false,
    isHandoff: false,
    unreadCount: 0,
    unreadCountAdmin: 0,
    lastMessageAt: '2026-04-14T11:00:00Z',
    createdAt: '2026-04-14T10:50:00Z',
  },
];

export const MOCK_MESSAGES: Record<string, ChatMessage[]> = {
  'chat-1': [
    {
      id: 'msg-1-1',
      sessionId: 'chat-1',
      role: 'assistant',
      content: "Hi! I'm Lumi AI. How can I help you today?",
      createdAt: '2026-04-21T08:34:00Z',
    },
    {
      id: 'msg-1-2',
      sessionId: 'chat-1',
      role: 'user',
      senderId: 'user-student-1',
      content: 'When will I get my TOR?',
      createdAt: '2026-04-21T08:35:00Z',
    },
    {
      id: 'msg-1-3',
      sessionId: 'chat-1',
      role: 'assistant',
      content: "I've checked the records for your document status. Transcript of Records (TOR) requests typically take 15–20 working days to process after submission. You can track your request via the ODRS (Online Document Request System) portal at the PUP website. If you submitted more than 20 working days ago, I recommend visiting the Registrar's Office directly at the Ground Floor of the Main Building.",
      createdAt: '2026-04-21T08:36:00Z',
    },
  ],
  'chat-2': [
    {
      id: 'msg-2-1',
      sessionId: 'chat-2',
      role: 'assistant',
      content: "Hi! I'm Lumi AI. How can I help you today?",
      createdAt: '2026-04-18T13:45:00Z',
    },
    {
      id: 'msg-2-2',
      sessionId: 'chat-2',
      role: 'user',
      senderId: 'user-student-1',
      content: 'Ano mga documents na kailangan pa makapag internship?',
      createdAt: '2026-04-18T13:46:00Z',
    },
    {
      id: 'msg-2-3',
      sessionId: 'chat-2',
      role: 'assistant',
      content: "Para sa mga bagong HTE (kumpanya na wala pang MOA sa PUP), kailangan mo ng:\n\n• Endorsement Letter mula sa iyong Dean\n• Company Acceptance Letter\n• MOA (Memorandum of Agreement) — dapat i-sign ng both parties\n• OJT Form 1 (Student Information)\n• Medical Certificate\n\nPara naman sa mga existing HTE partners ng PUP, hindi na kailangan ng bagong MOA. Makipag-coordinate sa iyong OJT Coordinator para sa kumpletong listahan ng requirements sa iyong kolehiyo.",
      createdAt: '2026-04-18T14:00:00Z',
    },
  ],
  'chat-3': [
    {
      id: 'msg-3-1',
      sessionId: 'chat-3',
      role: 'assistant',
      content: "I've analyzed the 2026 Student Handbook and Registrar FAQs. What can I help with today?",
      createdAt: '2026-04-21T09:25:00Z',
    },
    {
      id: 'msg-3-2',
      sessionId: 'chat-3',
      role: 'user',
      senderId: 'user-student-1',
      content: "I'm currently applying for ethics in research review. Do I need to submit both PDF and printed copies?",
      createdAt: '2026-04-21T09:26:00Z',
    },
    {
      id: 'msg-3-3',
      sessionId: 'chat-3',
      role: 'system',
      content: 'Your conversation has been escalated to a staff member. An admin will join this chat shortly.',
      createdAt: '2026-04-21T09:27:00Z',
    },
  ],
  'chat-4': [
    {
      id: 'msg-4-1',
      sessionId: 'chat-4',
      role: 'assistant',
      content: "Hi! I'm Lumi AI. How can I help you today?",
      createdAt: '2026-04-14T10:50:00Z',
    },
    {
      id: 'msg-4-2',
      sessionId: 'chat-4',
      role: 'user',
      senderId: 'user-student-1',
      content: 'How do I apply for DOST scholarship?',
      createdAt: '2026-04-14T10:51:00Z',
    },
    {
      id: 'msg-4-3',
      sessionId: 'chat-4',
      role: 'assistant',
      content: "The DOST-SEI scholarship accepts applications every January to March. Here's how to apply:\n\n• Visit the official DOST-SEI website (sei.dost.gov.ph)\n• Download and fill out the RA 7687 or Merit Scholarship application form\n• Prepare your Grade 12 report card or most recent academic records\n• Submit to the nearest DOST Regional Office or through their online portal\n\nFor PUP students already enrolled, you may also inquire at the Office of Student Services (OSS) at the Student Center Building — they assist with scholarship applications and endorsement letters.",
      createdAt: '2026-04-14T11:00:00Z',
    },
  ],
};

// -----------------------------------------------------------------------------
// KNOWLEDGE DOCUMENTS
// -----------------------------------------------------------------------------
export const MOCK_DOCUMENTS: KnowledgeDocument[] = [
  { id: 'doc-1', title: "Student Handbook '25-'26", category: 'Handbook', fileUrl: '', fileType: 'pdf', fileSize: 2264925, sizeLabel: '2.16 mb', uploadedAt: '2025-01-10T00:00:00Z', uploadedBy: 'user-admin-1' },
  { id: 'doc-2', title: 'Special Request Guidelines', category: 'Guideline', fileUrl: '', fileType: 'pdf', fileSize: 2264925, sizeLabel: '2.16 mb', uploadedAt: '2026-01-15T00:00:00Z', uploadedBy: 'user-admin-1' },
  { id: 'doc-3', title: 'Enrollment Manual 2026', category: 'Memo', fileUrl: '', fileType: 'pdf', fileSize: 1468006, sizeLabel: '1.4 mb', uploadedAt: '2026-02-01T00:00:00Z', uploadedBy: 'user-admin-1' },
];

// -----------------------------------------------------------------------------
// CONTRIBUTIONS
// -----------------------------------------------------------------------------
export const MOCK_CONTRIBUTIONS: Contribution[] = [
  { id: 'c-1', userId: 'user-student-1', userName: 'John Dela Cruz', content: 'Updated late-enrollment penalty policy for students paying via online banking methods.', category: 'Enrollment', subject: 'Late enrollment penalty', attachments: [], status: 'pending', sparksAwarded: 0, submittedAt: '2026-04-18T00:00:00Z' },
  { id: 'c-2', userId: 'user-student-1', userName: 'John Dela Cruz', content: 'Library hours extension during finals week until 10:00 PM.', category: 'Library', subject: 'Finals week hours', attachments: [], status: 'approved', sparksAwarded: 50, submittedAt: '2026-04-14T00:00:00Z', reviewedAt: '2026-04-15T00:00:00Z', reviewedBy: 'user-admin-1' },
  { id: 'c-3', userId: 'user-student-1', userName: 'John Dela Cruz', content: 'New kiosk payment method available at the registrar building.', category: 'Payment', subject: 'Kiosk payment', attachments: [], status: 'rejected', sparksAwarded: 0, adminNote: 'Already covered in Handbook §4.2', submittedAt: '2026-04-07T00:00:00Z', reviewedAt: '2026-04-09T00:00:00Z', reviewedBy: 'user-admin-1' },
  { id: 'c-4', userId: 'user-student-2', userName: 'Maria Santos', content: 'Paying tuition via the new kiosk near registrar now accepts GCash.', category: 'Payment', subject: 'GCash kiosk', attachments: [], status: 'pending', sparksAwarded: 0, submittedAt: '2026-04-18T00:00:00Z' },
  { id: 'c-5', userId: 'user-student-3', userName: 'Pedro Reyes', content: "The library posted a sign saying it's open until 10:00 PM for finals week.", category: 'Library', subject: 'Library hours', attachments: [], status: 'pending', sparksAwarded: 0, submittedAt: '2026-04-18T00:00:00Z' },
];

// -----------------------------------------------------------------------------
// REWARDS
// -----------------------------------------------------------------------------
export const MOCK_REWARDS: Reward[] = [
  {
    id: 'r-1', title: 'Printing Services', description: 'Printing for thesis and reports.',
    longDescription: 'Professional Printing for your Thesis and Reports',
    category: 'Printing', cost: 150, isPromo: true, available: true,
    features: ['Includes Cover', 'Ready in 2 hours', 'Up to 50 pages'],
    terms: ['Finality of Redemption: Once a reward is redeemed, the transaction is final.', 'Redemption voucher expires in 7 days.', 'Non-transferable.'],
  },
  {
    id: 'r-2', title: "Scholar's Meal", description: 'Free meal from partnered stalls.',
    longDescription: 'Enjoy a free meal from any of our partnered food stalls on campus.',
    category: 'Meal', cost: 150, isPromo: true, available: true,
    features: ['Choice of rice meal', 'Includes drink', 'Valid any weekday'],
    terms: ['One per student per week.', 'Valid at participating stalls only.', 'Cannot be combined with other promos.'],
  },
  { id: 'r-3', title: 'WiFi Day Pass', description: 'Premium campus WiFi for 24 hours.', category: 'Internet', cost: 80, isPromo: false, available: true, features: ['Premium speed', '24-hour validity'], terms: ['Single device only.'] },
  { id: 'r-4', title: 'Stationery Kit', description: 'Pens, highlighters, and sticky notes.', category: 'Stationery', cost: 200, isPromo: true, available: false, features: ['3 pens', '2 highlighters', 'Sticky note pack'], terms: ['Limited stock.'] },
  { id: 'r-5', title: 'Binding Service', description: 'Professional binding for thesis and reports.', category: 'Printing', cost: 100, isPromo: false, available: true, features: ['Hardbound option', 'Ready same day'], terms: ['One binding per redemption.'] },
  { id: 'r-6', title: 'Coffee Voucher', description: 'Free brewed coffee at Main Canteen.', category: 'Promo', cost: 50, isPromo: true, available: true, features: ['Any size', 'Valid for hot or iced'], terms: ['Weekdays only.'] },
];

// -----------------------------------------------------------------------------
// QUESTS
// -----------------------------------------------------------------------------
export const MOCK_QUESTS: Quest[] = [
  { id: 'q-1', title: 'First Contribution', description: 'Make your first FAQ suggestion.', sparks: 50, completed: true },
  { id: 'q-2', title: 'Ask Lumi 5 Questions', description: 'Use the chat feature 5 times.', sparks: 30, completed: false, progress: 0.6 },
  { id: 'q-3', title: 'Rate a Response', description: 'Give feedback on an AI answer.', sparks: 20, completed: false },
  { id: 'q-4', title: 'Share a Document', description: 'Upload a campus document.', sparks: 100, completed: false },
  { id: 'q-5', title: 'Contribution Approved', description: 'Have a suggestion accepted by admin.', sparks: 150, completed: false },
];

// -----------------------------------------------------------------------------
// NOTIFICATIONS
// -----------------------------------------------------------------------------
export const MOCK_NOTIFICATIONS: AppNotification[] = [
  { id: 'n-1', userId: 'user-student-1', type: 'contribution_approved', title: 'Contribution Approved', message: 'Your library hours suggestion was approved! +50 Sparks', read: false, actionRoute: '/(tabs)/share', createdAt: '2026-04-21T08:00:00Z' },
  { id: 'n-2', userId: 'user-student-1', type: 'new_promo', title: 'New Promo Available', message: 'Free coffee at Main Canteen — 50 Sparks only.', read: false, actionRoute: '/(tabs)/exchange', createdAt: '2026-04-21T07:00:00Z' },
  { id: 'n-3', userId: 'user-student-1', type: 'handoff_reply', title: 'Admin Replied', message: 'Nina from Registrar replied to your ethics question.', read: true, actionRoute: '/chat-session', actionParams: { chatId: 'chat-3' }, createdAt: '2026-04-20T14:00:00Z' },
  { id: 'n-4', userId: 'user-admin-1', type: 'handoff_assigned', title: 'New Handoff', message: 'A student question needs your review.', read: false, actionRoute: '/(admin)/handoffs', createdAt: '2026-04-21T09:27:00Z' },
];

// -----------------------------------------------------------------------------
// DASHBOARD STATS (admin home)
// -----------------------------------------------------------------------------
export const MOCK_DASHBOARD: DashboardStats = {
  resolutionRate: 92,
  resolvedToday: 253,
  urgentHandoffs: 10,
  pendingApprovals: 10,
  commonQuestions: 4,
  faqSuggestions: 13,
  topRequestedDocument: 'TOR',
};

// -----------------------------------------------------------------------------
// COMMON QUESTIONS (analytics)
// -----------------------------------------------------------------------------
export const MOCK_COMMON_QUESTIONS: CommonQuestion[] = [
  { id: 'q-1', question: 'How do I get my Transcript of Records?', askedCount: 124, category: 'Registrar', lastAskedAt: '2026-04-21T08:00:00Z' },
  { id: 'q-2', question: 'When is the next enrollment period?', askedCount: 98, category: 'Enrollment', lastAskedAt: '2026-04-20T00:00:00Z' },
  { id: 'q-3', question: 'How to apply for DOST scholarship?', askedCount: 76, category: 'Scholarship', lastAskedAt: '2026-04-19T00:00:00Z' },
  { id: 'q-4', question: 'What documents are needed for internship?', askedCount: 54, category: 'Internship', lastAskedAt: '2026-04-20T12:00:00Z' },
];