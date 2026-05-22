# Lumi AI — Frontend Base

Mobile app for PUP Manila's AI campus assistant. Students ask Lumi AI campus questions, contribute FAQs for sparks (points) they can redeem for rewards, and can be handed off to human admins when the AI isn't confident. Admins manage the knowledge base, review suggestions, and take over escalated chats in real time.

This README is written for the **backend reference** of the project. The frontend base is complete and runs on mock data. Just swap those mocks for real Supabase queries — and this doc tells you exactly where.

---

## Table of contents

1. [Quick start](#quick-start)
2. [Tech stack](#tech-stack)
3. [Project structure](#project-structure)
4. [How the frontend talks to the backend](#how-the-frontend-talks-to-the-backend)
5. [Backend integration guide](#backend-integration-guide)
6. [Supabase schema](#supabase-schema)
7. [Realtime setup](#realtime-setup)
8. [Storage buckets](#storage-buckets)
9. [RAG / Gemini integration](#rag--gemini-integration)
10. [Adding new categories / rewards / filters](#adding-new-categories--rewards--filters)
11. [Feature map](#feature-map)

---

## Quick start

```bash
# 1. Install dependencies
npm install

# Additional runtime deps (add to package.json)
npm install @supabase/supabase-js @react-native-async-storage/async-storage \
            react-native-url-polyfill expo-document-picker expo-linear-gradient \
            lucide-react-native expo-router expo-font

# 2. Create a .env file at the project root
cat > .env <<EOF
EXPO_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=YOUR_ANON_KEY
EXPO_PUBLIC_RAG_API=https://your-rag-api.example.com
EOF

# 3. Start Expo
npx expo start
```

**Mock mode:** If `EXPO_PUBLIC_SUPABASE_URL` is missing, the app auto-falls back to mock data (see `lib/mock-data.ts`). You'll see the login screen with a hint: use an email starting with `nina` or `admin` to preview the admin view, anything else for student.

---

## Tech stack

| Layer | Tech |
|---|---|
| Framework | React Native (Expo SDK 50+) |
| Routing | `expo-router` (file-based) |
| State | React Context (Auth, Points, Notifications) |
| Backend | Supabase (Postgres + Auth + Storage + Realtime) |
| AI backend | External Gemini RAG service (your own endpoint) |
| Styling | StyleSheet + `constants/theme.ts` tokens |
| Icons | `lucide-react-native` |

---

## Project structure

```
app/
├── _layout.tsx                      Root — wires AuthProvider → PointsProvider → NotificationsProvider
├── (auth)/
│   ├── _layout.tsx
│   ├── login.tsx                    Email/password + Google OAuth
│   ├── register.tsx                 With role toggle (student/admin)
│   └── forgot-password.tsx
├── (tabs)/                          STUDENT tabs (auto-redirects admin → /(admin))
│   ├── _layout.tsx
│   ├── index.tsx                    Home: Lumi chat card, quick access, horizontal rewards
│   ├── chats.tsx                    Chat history + filters (Chats/Pinned/Starred/Category/Handoffs)
│   ├── share.tsx                    Documents browser + Contribute modal (with file uploads)
│   ├── exchange.tsx                 Rewards marketplace + Quests modal
│   └── profile.tsx                  Settings + logout (shared with admin)
├── (admin)/                         ADMIN tabs
│   ├── _layout.tsx
│   ├── index.tsx                    Dashboard with clickable stat cards
│   ├── chats.tsx                    Handoff queue with filters (All/Mine/Unclaimed)
│   ├── share.tsx                    Knowledge Management (upload + review suggestions)
│   ├── profile.tsx                  Re-exports (tabs)/profile.tsx
│   ├── handoffs.tsx                 Full urgent handoffs list
│   ├── pending-approvals.tsx        Full pending contributions list
│   └── common-questions.tsx         Ranked FAQ analytics
├── chat-session.tsx                 Student chat — ?autoSubmit= for home quick-ask
├── admin-chat-session.tsx           Admin takeover chat — real-time with student
└── reward/[id].tsx                  Reward detail + confirm-redemption modal

components/
├── themed-text.tsx
└── lumi/LumiHeader.tsx              Global header — context-driven, clickable notifications

constants/
└── theme.ts                         Colors, Spacing, Radius, Fonts tokens

contexts/
├── AuthContext.tsx                  useAuth() + useProtectedRoute() guard
├── PointsContext.tsx                usePoints() — live balance + redeem()
└── NotificationsContext.tsx         useNotifications() — realtime + deep-link tap

lib/
├── supabase.ts                      Client singleton — reads EXPO_PUBLIC_* env vars
└── mock-data.ts                     All mock arrays in ONE file (backend can delete this once live)

services/                            ★ THE SWAP ZONE — EVERY SUPABASE CALL LIVES HERE ★
├── auth.service.ts
├── chat.service.ts
├── knowledge.service.ts
├── reward.service.ts
├── points.service.ts
├── notification.service.ts
└── dashboard.service.ts

types/
└── index.ts                         Shared TypeScript types — backend tables must match
```

---

## How the frontend talks to the backend

**Rule of thumb: screens never import `supabase` directly.** They only import from `services/`. This means:

- You can rewrite a service function without touching any screen.
- Mock data and real data use the exact same TypeScript signature.
- Screens never need to know whether they're in mock mode.

Every service function has this shape:

```ts
export async function someFunction(params): Promise<SomeType> {
  if (USE_MOCK_DATA) {
    // Returns mock data from lib/mock-data.ts
    return MOCK_SOMETHING;
  }

  // TODO SUPABASE:
  const { data, error } = await supabase.from('...')...;
  if (error) throw error;
  return rowToSomeType(data);
}
```

**`USE_MOCK_DATA`** is auto-set to `true` when env vars are missing, so dev-with-no-backend still works.

---

## Backend integration guide

### What you need to do

1. **Provision a Supabase project** (free tier is fine for dev).
2. **Run the schema SQL** below in the SQL editor.
3. **Enable Email + Google auth** in Dashboard → Authentication → Providers.
4. **Create the Storage buckets** below and set their policies.
5. **Add env vars** to the frontend `.env`.
6. **Delete or update** `lib/mock-data.ts` when you're ready to go fully live (optional — leaving it in won't break anything because `USE_MOCK_DATA` is `false` in production).

### What you do NOT need to do

- You don't need to edit any screen in `app/`.
- You don't need to edit any context in `contexts/`.
- You don't need to edit `types/index.ts` unless you add a new data shape.

### What you may want to do

Every service file has `// TODO SUPABASE:` blocks. The queries are already written — they assume the schema below. If your schema differs, adjust the query and the row-to-camelCase mapper at the bottom of each service file.

---

## Supabase schema

Run this in SQL Editor. Every table maps 1:1 to a type in `types/index.ts`.

```sql
-- =============================================================================
-- PROFILES (extends auth.users)
-- =============================================================================
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null,
  role text not null check (role in ('student','admin')),
  student_id text,
  department text,
  avatar_url text,
  sparks int not null default 0 check (sparks >= 0),
  total_contributions int not null default 0,
  total_chats int not null default 0,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
create policy "Profiles are viewable by all authenticated users"
  on public.profiles for select using (auth.role() = 'authenticated');
create policy "Users can update own profile"
  on public.profiles for update using (auth.uid() = id);

-- =============================================================================
-- CHAT SESSIONS & MESSAGES
-- =============================================================================
create table public.chat_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  preview text not null default '',
  category text,
  is_pinned bool not null default false,
  is_starred bool not null default false,
  is_handoff bool not null default false,
  handoff_admin_id uuid references public.profiles(id),
  handoff_reason text,
  confidence_score float,
  unread_count int not null default 0,
  unread_count_admin int not null default 0,
  last_message_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.chat_sessions(id) on delete cascade,
  role text not null check (role in ('user','assistant','admin','system')),
  content text not null,
  sender_id uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create index on public.chat_messages(session_id);
create index on public.chat_sessions(user_id);
create index on public.chat_sessions(is_handoff);

alter table public.chat_sessions enable row level security;
alter table public.chat_messages enable row level security;

-- Students see their own chats; admins see all handoff chats
create policy "Students see own sessions"
  on public.chat_sessions for select
  using (
    user_id = auth.uid()
    or (is_handoff = true and exists (select 1 from profiles where id = auth.uid() and role = 'admin'))
  );
create policy "Students update own sessions, admins update handoffs"
  on public.chat_sessions for update
  using (
    user_id = auth.uid()
    or (is_handoff = true and exists (select 1 from profiles where id = auth.uid() and role = 'admin'))
  );
create policy "Anyone can create sessions for themselves"
  on public.chat_sessions for insert
  with check (user_id = auth.uid());

create policy "See messages in sessions you can see"
  on public.chat_messages for select
  using (
    exists (
      select 1 from chat_sessions s
      where s.id = session_id
        and (s.user_id = auth.uid() or (s.is_handoff and exists (select 1 from profiles where id = auth.uid() and role = 'admin')))
    )
  );
create policy "Write messages in sessions you can see"
  on public.chat_messages for insert
  with check (
    exists (
      select 1 from chat_sessions s
      where s.id = session_id
        and (s.user_id = auth.uid() or (s.is_handoff and exists (select 1 from profiles where id = auth.uid() and role = 'admin')))
    )
  );

-- =============================================================================
-- DOCUMENTS (knowledge base)
-- =============================================================================
create table public.documents (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null,
  file_url text not null,
  file_type text not null,
  file_size bigint not null,
  size_label text not null,
  uploaded_at timestamptz not null default now(),
  uploaded_by uuid not null references public.profiles(id)
);

alter table public.documents enable row level security;
create policy "Documents readable by all authenticated"
  on public.documents for select using (auth.role() = 'authenticated');
create policy "Only admins upload documents"
  on public.documents for insert with check (
    exists (select 1 from profiles where id = auth.uid() and role = 'admin')
  );

-- =============================================================================
-- CONTRIBUTIONS (student-suggested FAQs)
-- =============================================================================
create table public.contributions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  content text not null,
  category text not null,
  subject text,
  attachments jsonb not null default '[]'::jsonb,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  sparks_awarded int not null default 0,
  admin_note text,
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references public.profiles(id)
);

alter table public.contributions enable row level security;
create policy "Users see own contributions, admins see all"
  on public.contributions for select
  using (
    user_id = auth.uid()
    or exists (select 1 from profiles where id = auth.uid() and role = 'admin')
  );
create policy "Users create own contributions"
  on public.contributions for insert with check (user_id = auth.uid());
create policy "Only admins review contributions"
  on public.contributions for update using (
    exists (select 1 from profiles where id = auth.uid() and role = 'admin')
  );

-- =============================================================================
-- REWARDS
-- =============================================================================
create table public.rewards (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  long_description text,
  category text not null,
  cost int not null check (cost > 0),
  is_promo bool not null default false,
  available bool not null default true,
  stock int,
  icon_url text,
  features jsonb not null default '[]'::jsonb,
  terms jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.rewards enable row level security;
create policy "Rewards readable by all authenticated"
  on public.rewards for select using (auth.role() = 'authenticated');
create policy "Only admins mutate rewards"
  on public.rewards for all using (
    exists (select 1 from profiles where id = auth.uid() and role = 'admin')
  );

-- =============================================================================
-- QUESTS
-- =============================================================================
create table public.quests (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  sparks int not null,
  category text,
  active bool not null default true
);

create table public.user_quest_progress (
  user_id uuid not null references public.profiles(id) on delete cascade,
  quest_id uuid not null references public.quests(id) on delete cascade,
  completed bool not null default false,
  progress float not null default 0,
  completed_at timestamptz,
  primary key (user_id, quest_id)
);

alter table public.quests enable row level security;
alter table public.user_quest_progress enable row level security;
create policy "Quests readable by all authenticated"
  on public.quests for select using (auth.role() = 'authenticated');
create policy "Users see own quest progress"
  on public.user_quest_progress for select using (user_id = auth.uid());

-- =============================================================================
-- POINTS LEDGER
-- =============================================================================
create table public.points_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null check (type in ('contribution_approved','quest_completed','reward_redeemed','bonus','admin_adjustment')),
  amount int not null,
  reference_id uuid,
  description text not null,
  created_at timestamptz not null default now()
);

alter table public.points_transactions enable row level security;
create policy "Users see own transactions"
  on public.points_transactions for select using (user_id = auth.uid());

-- Atomic points RPC (prevents races, enforces non-negative balance)
create or replace function public.adjust_sparks(
  p_user_id uuid,
  p_amount int,
  p_type text,
  p_description text,
  p_reference_id uuid default null
) returns int
language plpgsql security definer as $$
declare new_balance int;
begin
  update public.profiles
  set sparks = sparks + p_amount
  where id = p_user_id
  returning sparks into new_balance;

  if new_balance is null then raise exception 'User not found'; end if;
  if new_balance < 0 then raise exception 'Insufficient sparks'; end if;

  insert into public.points_transactions (user_id, type, amount, description, reference_id)
  values (p_user_id, p_type, p_amount, p_description, p_reference_id);

  return new_balance;
end; $$;

grant execute on function public.adjust_sparks to authenticated;

-- =============================================================================
-- NOTIFICATIONS
-- =============================================================================
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null,
  title text not null,
  message text not null,
  read bool not null default false,
  action_route text,
  action_params jsonb,
  created_at timestamptz not null default now()
);

create index on public.notifications(user_id, read);

alter table public.notifications enable row level security;
create policy "Users see own notifications"
  on public.notifications for select using (user_id = auth.uid());
create policy "Users mark own notifications read"
  on public.notifications for update using (user_id = auth.uid());

-- =============================================================================
-- COMMON QUESTIONS (analytics / aggregated from chat logs)
-- =============================================================================
create table public.common_questions (
  id uuid primary key default gen_random_uuid(),
  question text not null,
  asked_count int not null default 0,
  category text not null,
  last_asked_at timestamptz not null default now()
);

alter table public.common_questions enable row level security;
create policy "Common questions visible to admins"
  on public.common_questions for select using (
    exists (select 1 from profiles where id = auth.uid() and role = 'admin')
  );

-- =============================================================================
-- DASHBOARD STATS RPC (aggregates for admin home)
-- =============================================================================
create or replace function public.get_dashboard_stats()
returns json
language plpgsql security definer as $$
declare result json;
begin
  select json_build_object(
    'resolutionRate',        92,                              -- TODO compute from actual logs
    'resolvedToday',         (select count(*) from chat_sessions where last_message_at::date = now()::date and is_handoff = false),
    'urgentHandoffs',        (select count(*) from chat_sessions where is_handoff = true),
    'pendingApprovals',      (select count(*) from contributions where status = 'pending'),
    'commonQuestions',       (select count(*) from common_questions),
    'faqSuggestions',        (select count(*) from contributions),
    'topRequestedDocument',  (select title from documents order by uploaded_at desc limit 1)
  ) into result;
  return result;
end; $$;

grant execute on function public.get_dashboard_stats to authenticated;
```

---

## Realtime setup (not sure if it's needed to be implemented this consultation)

For student ↔ admin chat handoff to work in real time, enable replication on these tables in Dashboard → Database → Replication:

- `chat_messages` (INSERT)
- `profiles` (UPDATE — for live sparks balance)
- `notifications` (INSERT)

Or via SQL:

```sql
alter publication supabase_realtime add table public.chat_messages;
alter publication supabase_realtime add table public.profiles;
alter publication supabase_realtime add table public.notifications;
```

The frontend subscribes via:
- `ChatService.subscribeToMessages(sessionId, cb)`
- `PointsService.subscribeToSparks(userId, cb)`
- `NotificationService.subscribeToNotifications(userId, cb)`

---

## Storage buckets

Create these in Dashboard → Storage:

| Bucket | Public? | Purpose |
|---|---|---|
| `documents` | Yes | Admin-uploaded PDFs/DOCX (knowledge base) |
| `contribution-attachments` | Authenticated-only | Student-uploaded files attached to suggestions |

RLS policies:

```sql
-- documents bucket — admins insert, everyone reads
create policy "Anyone can view documents"
  on storage.objects for select using (bucket_id = 'documents');
create policy "Only admins can upload documents"
  on storage.objects for insert with check (
    bucket_id = 'documents'
    and exists (select 1 from profiles where id = auth.uid() and role = 'admin')
  );

-- contribution-attachments — users upload own files, admins read all
create policy "Users upload to own attachment folder"
  on storage.objects for insert with check (
    bucket_id = 'contribution-attachments'
    and (storage.foldername(name))[1] = 'contributions'
    and (storage.foldername(name))[2] = auth.uid()::text
  );
create policy "Admins read all attachments"
  on storage.objects for select using (
    bucket_id = 'contribution-attachments'
    and exists (select 1 from profiles where id = auth.uid() and role = 'admin')
  );
```

---

## RAG / Gemini integration

The frontend doesn't know anything about Gemini. It calls one function:

```ts
// services/chat.service.ts
export async function askLumiAI(sessionId, userMessage) {
  // Replace body with a call to your RAG backend
  const res = await fetch(`${process.env.EXPO_PUBLIC_RAG_API}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sessionId, message: userMessage }),
  });
  return res.json(); // shape: { answer: string, confidence: number, sources?: string[] }
}
```

### Handoff trigger (User-confirmed, not automatic. Also not sure if needed to be implemented for the consultation)

**behavior:**
1. Your RAG returns `{ answer, confidence (?), sources }` where `sources` is an array of document titles (optional).
2. If your RAG indicates it couldn't find good matches (you decide the threshold internally):
   - Frontend shows the AI's answer to the student
   - Frontend shows a "Talk to Admin" button below the message
   - Student taps button → sees a confirmation modal explaining their conversation will be shared
   - Student confirms → frontend calls `ChatService.requestHandoff(sessionId)`
3. `requestHandoff()` flips `chat_sessions.is_handoff = true` and inserts a system message.
4. Backend creates a notification for admins: `{ type: 'handoff_assigned', action_route: '/(admin)/handoffs' }`.

**Example low-confidence response from your RAG:**
```json
{
  "answer": "I couldn't find exact information about that in my knowledge base. The closest documents I found are:\n\n• Student Handbook Section 4.2 - Late Enrollment Policies\n• Registrar FAQ - Payment Deadlines\n• Memo 2024-15 - Fee Schedule Updates\n\nIf you're not satisfied with this answer, would you like me to connect you with a staff member for direct assistance?",
  "confidence": 0.35,
  "sources": ["Handbook §4.2", "Registrar FAQ", "Memo 2024-15"]
}
```

**Important:** The `confidence` value is used internally by the frontend to decide whether to show the "Talk to Admin" button, but it is **never displayed** to students or admins. Users only see the helpful/unhelpful nature of the answer itself.


---

## Adding new categories / rewards / filters

Everything that looks like a list is defined in ONE place and reused:

| What to change | Where |
|---|---|
| Student contribution categories (dropdown) | `app/(tabs)/share.tsx` — `CATEGORIES` array |
| Student exchange category chips | `app/(tabs)/exchange.tsx` — `CATEGORY_ORDER` array |
| Student chat filter tabs | `app/(tabs)/chats.tsx` — `FILTERS` array |
| Admin contribution filter | `app/(admin)/share.tsx` — `CATEGORY_FILTER` array |
| Admin chats filter | `app/(admin)/chats.tsx` — `FILTERS` array |
| Base sparks reward for a contribution | `services/knowledge.service.ts` — `BASE_REWARD` constant |
| File-attachment bonus | `services/knowledge.service.ts` — `ATTACHMENT_BONUS` constant |
| Brand colors / spacing / fonts | `constants/theme.ts` |

For dynamic data (rewards, quests, documents, contributions), just insert rows into the matching Supabase table — the UI picks them up automatically.

---

## Feature map

### Student features

| Feature | File | Notes |
|---|---|---|
| Login / register / password reset | `app/(auth)/*` | Auto-redirects by role on success |
| Home quick-ask → chat | `app/(tabs)/index.tsx` | Uses `?autoSubmit=` route param, clears input after |
| Chat with Lumi AI | `app/chat-session.tsx` | Creates session on first send |
| Pinned/starred/category/handoff filters | `app/(tabs)/chats.tsx` | Categories auto-derived from sessions |
| Contribute FAQ with subject + category + file | `app/(tabs)/share.tsx` | Attachments → +50 sparks bonus on approve |
| Horizontal rewards with See More | `app/(tabs)/index.tsx` | Routes to /(tabs)/exchange |
| Reward category filter + search | `app/(tabs)/exchange.tsx` | Groups by category with horizontal scroll |
| Reward detail + confirm modal | `app/reward/[id].tsx` | Atomic deduct via `adjust_sparks` RPC |
| Live sparks balance everywhere | `contexts/PointsContext.tsx` | One source of truth |
| Clickable notifications | `components/lumi/LumiHeader.tsx` | Deep-link routing via `handleTap()` |
| Admin takeover chat UI | `app/chat-session.tsx` | Handoff banner + coral admin bubbles |

### Admin features

| Feature | File | Notes |
|---|---|---|
| Dashboard with clickable stats | `app/(admin)/index.tsx` | Each stat routes to a drill-down page |
| Full handoffs list | `app/(admin)/handoffs.tsx` | Shows claimed / unclaimed / confidence |
| Full pending approvals list | `app/(admin)/pending-approvals.tsx` | Taps route to review hub |
| Common questions analytics | `app/(admin)/common-questions.tsx` | Ranked by ask count |
| Knowledge management hub | `app/(admin)/share.tsx` | Upload + search + filter + review modal |
| Approve/reject with note | `app/(admin)/share.tsx` | Auto-awards sparks via service |
| Real-time takeover chat | `app/admin-chat-session.tsx` | Claims on mount, resolve on button |
| Role-based route guards | `contexts/AuthContext.tsx` | `useProtectedRoute()` |

---

## Support / gotchas

- **Logo:** Placeholders throughout — search `logoPlaceholder` and `bigIconPlaceholder` and swap for `<Image>`.
- **TypeScript strictness:** `types/index.ts` is source of truth. If you change a type, the compiler will scream everywhere a screen relies on it — follow the errors.
