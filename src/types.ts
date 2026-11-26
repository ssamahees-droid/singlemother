import { Timestamp } from 'firebase/firestore';

export type Language = 'ar' | 'en';
export type DailyEnergy = 'low' | 'medium' | 'steady';
export type StaffRoleType = 'admin' | 'moderator' | 'content_manager' | 'community_manager';
export type AppRole = StaffRoleType | 'member';

export type AppView =
  | 'home'
  | 'inner_space'
  | 'life_organizer'
  | 'community'
  | 'opportunities'
  | 'finance'
  | 'beyond'
  | 'companion'
  | 'safety'
  | 'account'
  | 'brand'
  | 'ui_showcase'
  | 'admin';

export type ShortcutId =
  | 'mood'
  | 'brain_dump'
  | 'hard_day'
  | 'busy_day'
  | 'journal'
  | 'finance_add'
  | 'community_vent'
  | 'companion';

export interface UserProfile {
  uid: string;
  displayName: string;
  language: Language;
  dailyEnergy?: DailyEnergy;
  shortcutModules?: ShortcutId[];
  bio?: string;
  avatarPreset?: string;
  monthlyBudget?: number;
  consentAccepted: boolean;
  accountStatus: 'active' | 'restricted';
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface UserPrivatePreferences {
  uid: string;
  email?: string;
  notificationsEnabled: boolean;
  communityReminders: boolean;
  defaultAnonymousPosts: boolean;
  aiConsentAccepted?: boolean;
  blockedUserIds?: string[];
  hiddenPostIds?: string[];
  updatedAt?: Timestamp;
}

export interface AuditLog {
  id: string;
  actorUid: string;
  actorRole: StaffRoleType;
  action: string;
  targetType:
    | 'user'
    | 'staff_role'
    | 'post'
    | 'comment'
    | 'report'
    | 'safety_resource'
    | 'article'
    | 'job'
    | 'learning'
    | 'group'
    | 'announcement';
  targetId: string;
  details?: string;
  createdAt?: Timestamp;
}

export interface StaffRoleDoc {
  uid: string;
  displayName: string;
  email?: string;
  role: StaffRoleType;
  assignedBy: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface MoodEntry {
  id: string;
  userId: string;
  emotion: string;
  intensity: number;
  trigger?: string;
  needNow?: string;
  note?: string;
  createdAt?: Timestamp;
}

export type BrainDumpBucket = 'today' | 'later' | 'help' | 'drop';

export interface BrainDumpItem {
  id: string;
  userId: string;
  text: string;
  bucket: BrainDumpBucket;
  convertedToTask: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface CbtRecord {
  id: string;
  userId: string;
  painfulThought: string;
  evidenceFor?: string;
  evidenceAgainst?: string;
  distortion?: string;
  alternatives?: string;
  balancedThought: string;
  outcome?: string;
  createdAt?: Timestamp;
}

export type JournalCategory = 'journal' | 'thoughts' | 'joy' | 'win' | 'notes' | 'goals';

export interface JournalEntry {
  id: string;
  userId: string;
  category: JournalCategory;
  title: string;
  content: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export type TaskPriority = 'essential' | 'extra' | 'self' | 'normal';
export type TaskCategory = 'home' | 'kids' | 'appointments' | 'personal';

export interface PlannerTask {
  id: string;
  userId: string;
  title: string;
  dueDate?: string;
  weekKey?: string;
  priority: TaskPriority;
  category: TaskCategory;
  childId?: string;
  completed: boolean;
  notes?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ChildProfile {
  id: string;
  userId: string;
  nickname: string;
  ageGroup: string;
  notes?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface MealSlot {
  day: string;
  meal: string;
}

export interface GroceryItem {
  name: string;
  checked: boolean;
}

export interface MealPlan {
  id: string;
  userId: string;
  weekKey: string;
  budgetTier: 'tight' | 'moderate' | 'flexible';
  prepEffort: 'minimal' | 'standard';
  meals: MealSlot[];
  groceries: GroceryItem[];
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export type FinanceEntryType = 'income' | 'expense' | 'saving_goal' | 'commitment';

export interface FinanceEntry {
  id: string;
  userId: string;
  type: FinanceEntryType;
  category: string;
  title: string;
  amount: number;
  targetAmount?: number;
  entryDate: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export type BeyondKind = 'dream' | 'goal' | 'hobby' | 'challenge' | 'skill' | 'win' | 'learning';

export interface BeyondItem {
  id: string;
  userId: string;
  kind: BeyondKind;
  title: string;
  notes?: string;
  completed: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface CareerProject {
  id: string;
  userId: string;
  kind: 'micro_business' | 'cv_profile';
  title: string;
  summary?: string;
  estimatedCost?: number;
  firstStep?: string;
  marketingPlan?: string;
  skills?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export type CommunitySection =
  | 'vent'
  | 'been_there'
  | 'experience'
  | 'question'
  | 'small_wins'
  | 'learn_together'
  | 'weekly_activities';

export interface CommunityPost {
  id: string;
  authorId: string;
  authorDisplayName: string;
  isAnonymous: boolean;
  section: CommunitySection;
  title: string;
  body: string;
  moderationStatus: 'pending' | 'approved' | 'rejected';
  commentsCount: number;
  supportCount: number;
  lastCommentId?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface CommunityComment {
  id: string;
  postId: string;
  authorId: string;
  authorDisplayName: string;
  isAnonymous: boolean;
  body: string;
  moderationStatus: 'approved' | 'hidden';
  createdAt?: Timestamp;
}

export interface CommunityGroup {
  id: string;
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  type: 'group' | 'meetup' | 'activity';
  scheduleText?: string;
  meetingUrl?: string;
  isActive: boolean;
  createdBy: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ModerationReport {
  id: string;
  reporterId: string;
  targetType: 'post' | 'comment' | 'member';
  targetId: string;
  postId?: string;
  reason: string;
  details?: string;
  status: 'open' | 'reviewing' | 'resolved' | 'dismissed';
  reviewedBy?: string;
  resolutionNote?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface LibraryArticle {
  id: string;
  titleAr: string;
  titleEn: string;
  topic: string;
  summaryAr: string;
  summaryEn: string;
  bodyAr: string;
  bodyEn: string;
  sourceAttribution: string;
  isPublished: boolean;
  createdBy: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface VerifiedJob {
  id: string;
  organization: string;
  title: string;
  description: string;
  skillsRequired: string;
  requirements: string;
  sourceUrl: string;
  verifiedDate: string;
  workType: 'full_time' | 'part_time' | 'freelance' | 'flexible';
  remoteMode: 'remote' | 'onsite' | 'hybrid';
  isPublished: boolean;
  createdBy: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface LearningResource {
  id: string;
  titleAr: string;
  titleEn: string;
  category: 'digital' | 'career' | 'languages' | 'communication' | 'time' | 'financial';
  provider: string;
  url: string;
  isFree: boolean;
  isPublished: boolean;
  createdBy: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface SafetyResource {
  id: string;
  country: string;
  organizationName: string;
  contactInfo: string;
  descriptionAr: string;
  descriptionEn: string;
  isActive: boolean;
  updatedBy: string;
  updatedAt?: Timestamp;
}

export interface Announcement {
  id: string;
  titleAr: string;
  titleEn: string;
  bodyAr: string;
  bodyEn: string;
  isActive: boolean;
  createdBy: string;
  createdAt?: Timestamp;
}
