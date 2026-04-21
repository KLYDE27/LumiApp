// =============================================================================
// LUMI AI — DOMAIN TYPES
// Every data shape in the app lives here. Backend must match these shapes.
// Supabase tables should mirror these exactly (with snake_case columns).
// =============================================================================

// -----------------------------------------------------------------------------
// USER & AUTH
// -----------------------------------------------------------------------------
export type UserRole = 'student' | 'admin';

export type User = {
  id: string;                    // supabase auth.users.id
  email: string;
  fullName: string;
  role: UserRole;
  studentId?: string;            // PUP student number — null for admins
  department?: string;
  avatarUrl?: string;
  sparks: number;                // denormalized from points ledger for fast reads
  totalContributions: number;
  totalChats: number;
  createdAt: string;             // ISO
};

// -----------------------------------------------------------------------------
// CHAT / CONVERSATION
// -----------------------------------------------------------------------------
export type MessageRole = 'user' | 'assistant' | 'admin' | 'system';

export type ChatMessage = {
  id: string;
  sessionId: string;
  role: MessageRole;
  content: string;
  senderId?: string;             // user.id when role === 'user' | 'admin'
  createdAt: string;
};

export type ChatCategory = 'Enrollment' | 'Scholarship' | 'Registrar' | 'Internship' | 'General' | string;

export type ChatSession = {
  id: string;
  userId: string;                // the student who owns it
  title: string;                 // auto-generated from first message
  preview: string;               // last message snippet — denormalized for list
  category?: ChatCategory;
  isPinned: boolean;
  isStarred: boolean;
  isHandoff: boolean;            // true when AI escalated to an admin
  handoffAdminId?: string;       // admin who took over
  handoffReason?: string;
  confidenceScore?: number;      // 0..1 — AI's self-reported confidence
  unreadCount: number;           // for the owner
  unreadCountAdmin: number;      // for the admin side
  lastMessageAt: string;
  createdAt: string;
};

// -----------------------------------------------------------------------------
// KNOWLEDGE BASE
// -----------------------------------------------------------------------------
export type DocumentCategory = 'Handbook' | 'Memo' | 'Policy' | 'Guideline' | 'Form' | string;

export type KnowledgeDocument = {
  id: string;
  title: string;
  category: DocumentCategory;
  fileUrl: string;               // supabase storage URL
  fileType: 'pdf' | 'docx' | 'image' | string;
  fileSize: number;              // bytes
  sizeLabel: string;             // pre-formatted "2.16 mb"
  uploadedAt: string;
  uploadedBy: string;            // admin user id
};

// -----------------------------------------------------------------------------
// CONTRIBUTIONS (user-suggested FAQs / knowledge)
// -----------------------------------------------------------------------------
export type ContributionStatus = 'pending' | 'approved' | 'rejected';

export type ContributionCategory =
  | 'Enrollment'
  | 'Scholarship'
  | 'Registrar'
  | 'Internship'
  | 'Library'
  | 'Payment'
  | 'Facilities'
  | 'Other';

export type ContributionAttachment = {
  id: string;
  fileName: string;
  fileUrl: string;
  fileType: string;
  fileSize: number;
};

export type Contribution = {
  id: string;
  userId: string;
  userName?: string;             // joined from users table
  content: string;
  category: ContributionCategory;
  subject?: string;              // free-text like "Late enrollment penalty"
  attachments: ContributionAttachment[];
  status: ContributionStatus;
  sparksAwarded: number;         // 0 until approved, bonus if file attached
  adminNote?: string;            // optional feedback from rejector
  submittedAt: string;
  reviewedAt?: string;
  reviewedBy?: string;           // admin id
};

// -----------------------------------------------------------------------------
// REWARDS & QUESTS (SPARKS ECONOMY)
// -----------------------------------------------------------------------------
export type RewardCategory =
  | 'Promo'
  | 'Meal'
  | 'Stationery'
  | 'Internet'
  | 'Printing'
  | 'Other';

export type Reward = {
  id: string;
  title: string;
  description: string;
  longDescription?: string;      // shown on detail page
  category: RewardCategory;
  cost: number;                  // sparks
  isPromo: boolean;
  available: boolean;
  stock?: number;                // null = unlimited
  iconUrl?: string;
  features: string[];            // bullet points on detail page
  terms: string[];               // terms & conditions bullets
};

export type Quest = {
  id: string;
  title: string;
  description: string;
  sparks: number;
  completed: boolean;
  progress?: number;             // 0..1 for progress bars if needed
  category?: string;
};

// Points ledger — every +/- on sparks is recorded
export type PointsTransactionType = 'contribution_approved' | 'quest_completed' | 'reward_redeemed' | 'bonus' | 'admin_adjustment';

export type PointsTransaction = {
  id: string;
  userId: string;
  type: PointsTransactionType;
  amount: number;                // positive for earn, negative for spend
  referenceId?: string;          // contribution id, reward id, etc
  description: string;
  createdAt: string;
};

// -----------------------------------------------------------------------------
// NOTIFICATIONS
// -----------------------------------------------------------------------------
export type NotificationType =
  | 'contribution_approved'
  | 'contribution_rejected'
  | 'sparks_earned'
  | 'new_promo'
  | 'new_reward'
  | 'handoff_assigned'           // admin: a chat was escalated to you
  | 'handoff_reply'              // student: admin replied to your escalated chat
  | 'quest_completed'
  | 'system';

export type AppNotification = {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  read: boolean;
  // Deep-link target — the frontend uses this to route on tap.
  // Must be a valid app route path, e.g. '/(tabs)/share' or '/reward/123'
  actionRoute?: string;
  actionParams?: Record<string, string>;
  createdAt: string;
};

// -----------------------------------------------------------------------------
// ADMIN DASHBOARD STATS
// -----------------------------------------------------------------------------
export type DashboardStats = {
  resolutionRate: number;        // 0..100
  resolvedToday: number;
  urgentHandoffs: number;
  pendingApprovals: number;
  commonQuestions: number;
  faqSuggestions: number;
  topRequestedDocument: string;
};

// FAQ analytics — shown in common-questions page
export type CommonQuestion = {
  id: string;
  question: string;
  askedCount: number;
  category: string;
  lastAskedAt: string;
};
