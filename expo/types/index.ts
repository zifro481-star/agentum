export type UserRole = "agent" | "manager" | "admin";

export interface Profile {
  id: string;
  role: UserRole | string;
  fullName: string;
  email: string;
  phone: string | null;
  avatarUrl: string | null;
  status: "active" | "inactive" | "blocked";
  agentId: string | null;
  city: string | null;
  specialization: string | null;
  activeLeads: number | null;
  totalLeads: number | null;
  totalRevenue: number | null;
  onboardingStatus: "pending" | "in_progress" | "completed" | "rejected" | null;
  rating: number | null;
  tier: "base" | "silver" | "gold" | null;
  partnerNumber: number | null;
  managerNumber: number | null;
  gender: "male" | "female" | "not_specified" | null;
  birthDay: number | null;
  birthMonth: number | null;
  birthYear: number | null;
  profession: string | null;
  preferredMessenger: "telegram" | "max" | "vk" | null;
  managerId: string | null;
  managerName: string | null;
}

export interface AgentSummary {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  phone: string | null;
  avatarUrl: string | null;
  city: string;
  specialization: string;
  activeLeads: number;
  totalLeads: number;
  totalRevenue: string;
  onboardingStatus: "pending" | "in_progress" | "completed" | "rejected";
  rating: string;
  tier: "base" | "silver" | "gold";
  refCode: string;
  partnerNumber: number;
  lastActivityAt: string | null;
  managerContactedAt: string | null;
  managerId: string | null;
  managerName: string | null;
  userStatus: "active" | "inactive" | "blocked";
  lifecycle: "registered" | "learning" | "activated" | "active" | "sleeping" | "inactive" | "blocked";
  gender: string | null;
  birthYear: number | null;
  birthDay: number | null;
  birthMonth: number | null;
  profession: string | null;
  preferredMessenger: string | null;
  createdAt: string;
  updatedAt: string;
}

export type LeadStatus =
  | "new"
  | "contacted"
  | "qualified"
  | "proposal"
  | "negotiation"
  | "won"
  | "lost";

export interface FunnelStage {
  count: number;
  totalValue: number;
}

export interface ManagerAnalytics {
  summary: {
    totalLeads: number;
    activeLeads: number;
    wonThisMonth: number;
    revenueThisMonth: number;
    openConflicts: number;
    totalAgents: number;
  };
  funnel: {
    stages: Record<LeadStatus, FunnelStage>;
    totalLeads: number;
    conversionRate: number;
  };
  segments: {
    registered: number;
    learning: number;
    activated: number;
    active: number;
    sleeping: number;
    inactive: number;
    blocked: number;
  };
  topAgents: Array<{
    rank: number;
    id: string;
    fullName: string;
    tier: "base" | "silver" | "gold";
    wonLeads: number;
    totalLeads: number;
    revenue: number;
    referralLeads: number;
  }>;
  referral: {
    totalClicks: number;
    uniqueClicks: number;
    referralLeads: number;
    referralWon: number;
    clickToLeadConversion: number;
  };
}

export interface ConversationDetail {
  id: string;
  agentId: string | null;
  managerId: string | null;
  clientName: string | null;
  mode: "manual" | "semi-auto" | "auto" | string;
  unreadCount: number;
  lastMessage: string | null;
  lastMessageAt: string | null;
  status: "waiting" | "active" | "resolved" | "escalated" | string;
  createdAt: string;
  channel: "web" | "telegram" | "max" | string;
  hasAttention: boolean;
  agentName?: string | null;
}

export interface LeadStatusUpdateRequest {
  status: LeadStatus;
  comment?: string;
  assignedAgentId?: string;
}

export interface ConversationDraftResponse {
  draft: string;
  classification?: string | null;
}

export interface Lead {
  id: string;
  fullName: string;
  phone: string;
  email: string | null;
  city: string;
  source: "website" | "telegram" | "referral" | "cold" | "partner";
  status: LeadStatus;
  comment: string | null;
  assignedAgentId: string;
  assignedManagerId: string | null;
  estimatedValue: number | null;
  createdAt: string;
  updatedAt?: string;
  managerName?: string | null;
  agentName?: string | null;
}

export interface LeadEvent {
  id: string;
  leadId: string;
  type: string;
  description: string;
  createdAt: string;
  createdBy?: string;
}

export interface CreateLeadRequest {
  fullName: string;
  phone: string;
  email?: string;
  city?: string;
  source: "partner";
  comment?: string;
}

export interface Payout {
  id: string;
  amount: number;
  commissionRate: number;
  bonusAmount: number;
  status: "pending" | "processing" | "paid" | "rejected";
  createdAt: string;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: "info" | "success" | "warning" | "error" | "news" | "giveaway" | "broadcast";
  read: boolean;
  createdAt: string;
  source: "notification" | "announcement";
}

export interface Ticker {
  id: string;
  type: "payout" | "court";
  text: string;
  isActive: boolean;
}

export interface Stats {
  activeLeads: number;
  unreadMessages: number;
  totalRevenue: number;
  conversionRate: number;
}

export interface Conversation {
  id: string;
  participantName: string;
  managerName: string | null;
  agentName: string | null;
  lastMessage: string;
  lastMessageAt: string;
  unreadCount: number;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface LearningProgress {
  allRequiredDone: boolean;
  completedModules: number;
  totalModules: number;
}

export interface TelegramStatus {
  connected: boolean;
  username?: string;
}

export interface TelegramLinkResponse {
  linkUrl: string;
}

export interface MaxStatus {
  connected: boolean;
  maxUsername?: string;
  maxFirstName?: string;
}

export interface MaxLinkResponse {
  deepLink: string;
  token: string;
  expiresAt: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  consents: string[];
  managerCode?: string;
}

export interface AuthSession {
  user: Profile;
  token?: string;
}

export interface ApiError {
  message: string;
  statusCode?: number;
}

export interface UpdateProfileRequest {
  fullName?: string;
  phone?: string;
  city?: string;
  specialization?: string;
  gender?: "male" | "female" | "not_specified";
  birthDay?: number;
  birthMonth?: number;
  birthYear?: number;
  profession?: string;
  preferredMessenger?: "telegram" | "max" | "vk";
}

export interface LearningModule {
  id: string;
  title: string;
  slug: string;
  description: string;
  isRequired: boolean;
}

export interface LearningModuleContent {
  title: string;
  sections: Array<{
    type: "text" | "heading" | "list" | "image";
    content: string;
    items?: string[];
  }>;
}

export interface MarketingAsset {
  id: string;
  title: string;
  description: string | null;
  type: "post" | "message" | "cta" | "guide" | "hook";
  category: "social" | "direct" | "howto" | "scripts";
  body: string;
  sortOrder: number;
  isFeatured: boolean;
  status: "published" | "draft" | "archived";
}

export interface ReferralData {
  refCode: string;
  refLink: string;
  clicks: number;
  leads: number;
  won: number;
  leaderboard: Array<{
    rank: number;
    name: string;
    referrals: number;
  }>;
}

export interface ConversationMessage {
  id: string;
  text: string;
  senderType: "agent" | "manager" | "system";
  createdAt: string;
}

export interface Announcement {
  id: string;
  title: string;
  type: "news" | "giveaway" | "update";
  content: string;
  imageUrl: string | null;
  authorName: string | null;
  commentCount: number;
  createdAt: string;
}

export interface AnnouncementComment {
  id: string;
  announcementId: string;
  userId: string;
  userName: string;
  userRole: "agent" | "manager" | "admin";
  text: string;
  createdAt: string;
}

export interface AnnouncementReactions {
  counts: { emoji: string; count: number }[];
  myReactions: string[];
}

export interface Vacancy {
  id: string;
  title: string;
  description: string;
  requirements: string | null;
  conditions: string | null;
  salaryFrom: number | null;
  salaryTo: number | null;
  isRemote: boolean;
  isActive: boolean;
  createdAt: string;
}

export interface AgentContract {
  id: string;
  title: string;
  fileUrl: string;
  isActive: boolean;
  createdAt: string;
}

export interface VacancyApplyRequest {
  fullName: string;
  phone: string;
  message: string;
}

export interface SocialProofEntry {
  id: string;
  fullName: string;
  lastPayout: number;
  totalEarned: number;
  dealCount: number;
  tier: "base" | "silver" | "gold";
  partnerNumber: number;
  createdAt: string;
}

export interface SocialProofData {
  totalPaid: number;
  totalDeals: number;
  totalPartners: number;
  entries: SocialProofEntry[];
}
