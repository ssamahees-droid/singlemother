import React, { useEffect, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  BookOpen,
  Briefcase,
  Check,
  ClipboardList,
  Flag,
  Megaphone,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { OperationType, db, reportFirestoreError } from '../lib/firebase';
import type {
  Announcement,
  AuditLog,
  CommunityGroup,
  CommunityPost,
  LearningResource,
  LibraryArticle,
  ModerationReport,
  SafetyResource,
  StaffRoleDoc,
  StaffRoleType,
  UserProfile,
  VerifiedJob,
} from '../types';

type AdminTab =
  | 'overview'
  | 'users_roles'
  | 'moderation'
  | 'reports'
  | 'library'
  | 'jobs_learning'
  | 'groups'
  | 'safety'
  | 'announcements'
  | 'audit_logs';

async function recordAuditLog(params: {
  actorUid: string;
  actorRole: string;
  action: string;
  targetType: AuditLog['targetType'];
  targetId: string;
  details?: string;
}) {
  if (!['admin', 'moderator', 'content_manager', 'community_manager'].includes(params.actorRole)) {
    return;
  }
  try {
    await addDoc(collection(db, 'audit_logs'), {
      actorUid: params.actorUid,
      actorRole: params.actorRole,
      action: params.action.slice(0, 80),
      targetType: params.targetType,
      targetId: params.targetId.slice(0, 128) || 'unknown',
      ...(params.details ? { details: params.details.slice(0, 500) } : {}),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Do not block primary staff action if audit log write fails transiently
  }
}

export const AdminDashboardModule: React.FC = () => {
  const { user, role, lang, notifyError, notifySuccess } = useApp();

  // Granular RBAC permissions per role
  const canOverview = role === 'admin';
  const canUsersRoles = role === 'admin';
  const canModeration = role === 'admin' || role === 'moderator' || role === 'community_manager';
  const canReports = role === 'admin' || role === 'moderator';
  const canRestrictMembers = role === 'admin' || role === 'moderator';
  const canLibrary = role === 'admin' || role === 'content_manager';
  const canJobsLearning = role === 'admin' || role === 'content_manager';
  const canGroups = role === 'admin' || role === 'community_manager';
  const canSafety = role === 'admin';
  const canAnnouncements = role === 'admin' || role === 'community_manager';
  const canAuditLogs = role === 'admin';

  const availableTabs: { id: AdminTab; ar: string; en: string; visible: boolean }[] = [
    { id: 'overview', ar: 'إحصائيات عامة', en: 'Overview', visible: canOverview },
    { id: 'users_roles', ar: 'المستخدمون والصلاحيات', en: 'Users & RBAC', visible: canUsersRoles },
    { id: 'moderation', ar: 'مراجعة المشاركات', en: 'Post Queue', visible: canModeration },
    { id: 'reports', ar: 'البلاغات والقيود', en: 'Reports', visible: canReports },
    { id: 'library', ar: 'إدارة المكتبة', en: 'Library', visible: canLibrary },
    { id: 'jobs_learning', ar: 'فرص العمل والتعلم', en: 'Jobs & Learning', visible: canJobsLearning },
    { id: 'groups', ar: 'المجموعات واللقاءات', en: 'Groups & Meetups', visible: canGroups },
    { id: 'safety', ar: 'الموارد النفسية والطوارئ', en: 'Safety Resources', visible: canSafety },
    { id: 'announcements', ar: 'الإعلانات الداخلية', en: 'Announcements', visible: canAnnouncements },
    { id: 'audit_logs', ar: 'سجل العمليات الإدارية', en: 'Audit Logs', visible: canAuditLogs },
  ];

  const firstAllowed = availableTabs.find((t) => t.visible)?.id || 'moderation';
  const [activeTab, setActiveTab] = useState<AdminTab>(firstAllowed);

  useEffect(() => {
    const stillValid = availableTabs.some((t) => t.id === activeTab && t.visible);
    if (!stillValid) setActiveTab(firstAllowed);
  }, [role]);

  // Collections State
  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [staffRoles, setStaffRoles] = useState<StaffRoleDoc[]>([]);
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [reports, setReports] = useState<ModerationReport[]>([]);
  const [articles, setArticles] = useState<LibraryArticle[]>([]);
  const [jobs, setJobs] = useState<VerifiedJob[]>([]);
  const [learning, setLearning] = useState<LearningResource[]>([]);
  const [groups, setGroups] = useState<CommunityGroup[]>([]);
  const [safetyResources, setSafetyResources] = useState<SafetyResource[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);

  useEffect(() => {
    if (!user || role === 'member') return;
    const unsubs: (() => void)[] = [];

    const handleAdminListErr = (err: unknown, path: string) => {
      reportFirestoreError(err, OperationType.LIST, path);
      notifyError(err, 'تعذر تحميل بعض بيانات لوحة الإدارة مؤقتاً.', 'Could not load some admin dashboard data right now.');
    };

    if (canUsersRoles || canReports) {
      unsubs.push(
        onSnapshot(
          collection(db, 'users'),
          (snap) => setUsersList(snap.docs.map((d) => d.data() as UserProfile)),
          (err) => handleAdminListErr(err, 'users')
        )
      );
    }

    if (canUsersRoles) {
      unsubs.push(
        onSnapshot(
          collection(db, 'staff_roles'),
          (snap) => setStaffRoles(snap.docs.map((d) => d.data() as StaffRoleDoc)),
          (err) => handleAdminListErr(err, 'staff_roles')
        )
      );
    }

    if (canModeration || canOverview) {
      unsubs.push(
        onSnapshot(
          query(collection(db, 'community_posts'), orderBy('createdAt', 'desc')),
          (snap) => setPosts(snap.docs.map((d) => ({ id: d.id, ...d.data() } as CommunityPost))),
          (err) => handleAdminListErr(err, 'community_posts')
        )
      );
    }

    if (canReports || canOverview) {
      unsubs.push(
        onSnapshot(
          query(collection(db, 'reports'), orderBy('createdAt', 'desc')),
          (snap) => setReports(snap.docs.map((d) => ({ id: d.id, ...d.data() } as ModerationReport))),
          (err) => handleAdminListErr(err, 'reports')
        )
      );
    }

    if (canLibrary || canOverview) {
      unsubs.push(
        onSnapshot(
          query(collection(db, 'library_articles'), orderBy('createdAt', 'desc')),
          (snap) => setArticles(snap.docs.map((d) => ({ id: d.id, ...d.data() } as LibraryArticle))),
          (err) => handleAdminListErr(err, 'library_articles')
        )
      );
    }

    if (canJobsLearning || canOverview) {
      unsubs.push(
        onSnapshot(
          query(collection(db, 'verified_jobs'), orderBy('createdAt', 'desc')),
          (snap) => setJobs(snap.docs.map((d) => ({ id: d.id, ...d.data() } as VerifiedJob))),
          (err) => handleAdminListErr(err, 'verified_jobs')
        )
      );
      unsubs.push(
        onSnapshot(
          query(collection(db, 'learning_resources'), orderBy('createdAt', 'desc')),
          (snap) => setLearning(snap.docs.map((d) => ({ id: d.id, ...d.data() } as LearningResource))),
          (err) => handleAdminListErr(err, 'learning_resources')
        )
      );
    }

    if (canGroups || canOverview) {
      unsubs.push(
        onSnapshot(
          query(collection(db, 'community_groups'), orderBy('createdAt', 'desc')),
          (snap) => setGroups(snap.docs.map((d) => ({ id: d.id, ...d.data() } as CommunityGroup))),
          (err) => handleAdminListErr(err, 'community_groups')
        )
      );
    }

    if (canSafety) {
      unsubs.push(
        onSnapshot(
          collection(db, 'safety_resources'),
          (snap) => setSafetyResources(snap.docs.map((d) => ({ id: d.id, ...d.data() } as SafetyResource))),
          (err) => handleAdminListErr(err, 'safety_resources')
        )
      );
    }

    if (canAnnouncements) {
      unsubs.push(
        onSnapshot(
          query(collection(db, 'announcements'), orderBy('createdAt', 'desc')),
          (snap) => setAnnouncements(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Announcement))),
          (err) => handleAdminListErr(err, 'announcements')
        )
      );
    }

    if (canAuditLogs) {
      unsubs.push(
        onSnapshot(
          query(collection(db, 'audit_logs'), orderBy('createdAt', 'desc')),
          (snap) => setAuditLogs(snap.docs.map((d) => ({ id: d.id, ...d.data() } as AuditLog))),
          () => setAuditLogs([])
        )
      );
    }

    return () => unsubs.forEach((u) => u());
  }, [user, role, notifyError]);

  if (!user || role === 'member') {
    return (
      <div className="bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-8 text-center">
        <p className="text-sm font-semibold">
          {lang === 'ar' ? 'هذه اللوحة مخصصة لفريق الإدارة والإشراف فقط.' : 'Access restricted to platform staff.'}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold">{lang === 'ar' ? 'لوحة الإدارة والإشراف' : 'Admin & Moderation Console'}</h1>
          <p className="text-xs text-[#6E6670]">
            {lang === 'ar' ? 'صلاحيتكِ الحالية:' : 'Your active role:'}{' '}
            <strong className="text-[#633B52] dark:text-[#EAD8DC]">{role}</strong>
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        {availableTabs
          .filter((t) => t.visible)
          .map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 ${
                activeTab === t.id
                  ? 'bg-[#633B52] text-white'
                  : 'bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B]'
              }`}
            >
              {lang === 'ar' ? t.ar : t.en}
            </button>
          ))}
      </div>

      {activeTab === 'overview' && canOverview && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-2xl p-5 space-y-1">
            <p className="text-xs text-[#6E6670]">{lang === 'ar' ? 'إجمالي العضوات' : 'Total Members'}</p>
            <p className="text-2xl font-bold font-mono-nums">{usersList.length}</p>
          </div>
          <div className="bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-2xl p-5 space-y-1">
            <p className="text-xs text-[#6E6670]">{lang === 'ar' ? 'مشاركات قيد المراجعة' : 'Pending Posts'}</p>
            <p className="text-2xl font-bold font-mono-nums text-[#C9826B]">
              {posts.filter((p) => p.moderationStatus === 'pending').length}
            </p>
          </div>
          <div className="bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-2xl p-5 space-y-1">
            <p className="text-xs text-[#6E6670]">{lang === 'ar' ? 'بلاغات مفتوحة' : 'Open Reports'}</p>
            <p className="text-2xl font-bold font-mono-nums text-[#B91C1C]">
              {reports.filter((r) => r.status === 'open').length}
            </p>
          </div>
          <div className="bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-2xl p-5 space-y-1">
            <p className="text-xs text-[#6E6670]">{lang === 'ar' ? 'وظائف موثقة ومقالات' : 'Jobs & Articles'}</p>
            <p className="text-2xl font-bold font-mono-nums">{jobs.length + articles.length}</p>
          </div>
        </div>
      )}

      {activeTab === 'users_roles' && canUsersRoles && (
        <UsersAndRbacSection
          currentUid={user.uid}
          currentRole={role}
          lang={lang}
          usersList={usersList}
          staffRoles={staffRoles}
        />
      )}

      {activeTab === 'moderation' && canModeration && (
        <PostModerationSection currentUid={user.uid} currentRole={role} lang={lang} posts={posts} />
      )}

      {activeTab === 'reports' && canReports && (
        <ReportsSection
          currentUid={user.uid}
          currentRole={role}
          lang={lang}
          reports={reports}
          usersList={usersList}
          canRestrict={canRestrictMembers}
        />
      )}

      {activeTab === 'library' && canLibrary && (
        <LibraryAdminSection currentUid={user.uid} currentRole={role} lang={lang} articles={articles} />
      )}

      {activeTab === 'jobs_learning' && canJobsLearning && (
        <JobsAndLearningAdminSection
          currentUid={user.uid}
          currentRole={role}
          lang={lang}
          jobs={jobs}
          learning={learning}
        />
      )}

      {activeTab === 'groups' && canGroups && (
        <GroupsAdminSection currentUid={user.uid} currentRole={role} lang={lang} groups={groups} />
      )}

      {activeTab === 'safety' && canSafety && (
        <SafetyAdminSection currentUid={user.uid} currentRole={role} lang={lang} resources={safetyResources} />
      )}

      {activeTab === 'announcements' && canAnnouncements && (
        <AnnouncementsAdminSection
          currentUid={user.uid}
          currentRole={role}
          lang={lang}
          announcements={announcements}
        />
      )}

      {activeTab === 'audit_logs' && canAuditLogs && (
        <AuditLogsSection lang={lang} logs={auditLogs} />
      )}
    </div>
  );
};

// --- Sub-sections ---
const UsersAndRbacSection: React.FC<{
  currentUid: string;
  currentRole: string;
  lang: 'ar' | 'en';
  usersList: UserProfile[];
  staffRoles: StaffRoleDoc[];
}> = ({ currentUid, currentRole, lang, usersList, staffRoles }) => {
  const { notifyError, notifySuccess } = useApp();

  const assignRole = async (target: UserProfile, nextRole: StaffRoleType | 'member') => {
    try {
      const ref = doc(db, 'staff_roles', target.uid);
      if (nextRole === 'member') {
        await deleteDoc(ref);
      } else if (staffRoles.some((s) => s.uid === target.uid)) {
        await updateDoc(ref, {
          displayName: target.displayName,
          role: nextRole,
          assignedBy: currentUid,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          uid: target.uid,
          displayName: target.displayName,
          role: nextRole,
          assignedBy: currentUid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await recordAuditLog({
        actorUid: currentUid,
        actorRole: currentRole,
        action: 'assign_role',
        targetType: 'staff_role',
        targetId: target.uid,
        details: `Set role to ${nextRole} for ${target.displayName}`,
      });
      notifySuccess('تم تحديث صلاحية الحساب.', 'Account role updated.');
    } catch (err) {
      reportFirestoreError(err, OperationType.WRITE, `staff_roles/${target.uid}`);
      notifyError(err, 'تعذر تحديث صلاحية الحساب.', 'Could not update account role.');
    }
  };

  const toggleStatus = async (target: UserProfile) => {
    const nextStatus = target.accountStatus === 'active' ? 'restricted' : 'active';
    try {
      await updateDoc(doc(db, 'users', target.uid), {
        accountStatus: nextStatus,
        updatedAt: serverTimestamp(),
      });
      await recordAuditLog({
        actorUid: currentUid,
        actorRole: currentRole,
        action: nextStatus === 'restricted' ? 'restrict_user' : 'activate_user',
        targetType: 'user',
        targetId: target.uid,
        details: `${nextStatus} (${target.displayName})`,
      });
      notifySuccess('تم تحديث حالة الحساب.', 'Account status updated.');
    } catch (err) {
      reportFirestoreError(err, OperationType.UPDATE, `users/${target.uid}`);
      notifyError(err, 'تعذر تحديث حالة الحساب.', 'Could not update account status.');
    }
  };

  return (
    <div className="bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-4">
      <div className="flex items-center gap-2">
        <Users className="w-4 h-4 text-[#633B52]" />
        <h2 className="text-base font-bold">
          {lang === 'ar' ? 'إدارة العضوات وتعيين الصلاحيات' : 'Member Directory & Staff RBAC'}
        </h2>
      </div>
      <div className="divide-y divide-[#EAD8DC] dark:divide-[#3A323B]">
        {usersList.map((u) => {
          const staff = staffRoles.find((s) => s.uid === u.uid);
          return (
            <div key={u.uid} className="py-3 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold">{u.displayName}</p>
                <p className="text-xs font-mono-nums text-[#6E6670]">
                  {u.uid.slice(0, 10)} · {u.accountStatus}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={staff?.role || 'member'}
                  onChange={(e) => assignRole(u, e.target.value as StaffRoleType | 'member')}
                  className="min-h-[38px] px-3 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-xs"
                >
                  <option value="member">Member</option>
                  <option value="moderator">Moderator</option>
                  <option value="content_manager">Content Manager</option>
                  <option value="community_manager">Community Manager</option>
                  <option value="admin">Admin</option>
                </select>
                <button
                  onClick={() => toggleStatus(u)}
                  className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold border ${
                    u.accountStatus === 'restricted'
                      ? 'border-[#633B52] text-[#633B52]'
                      : 'border-[#B91C1C]/40 text-[#B91C1C]'
                  }`}
                >
                  {u.accountStatus === 'restricted'
                    ? lang === 'ar'
                      ? 'رفع التقييد'
                      : 'Unrestrict'
                    : lang === 'ar'
                    ? 'تقييد مؤقت'
                    : 'Restrict'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const PostModerationSection: React.FC<{
  currentUid: string;
  currentRole: string;
  lang: 'ar' | 'en';
  posts: CommunityPost[];
}> = ({ currentUid, currentRole, lang, posts }) => {
  const { notifyError, notifySuccess } = useApp();
  const [migrating, setMigrating] = useState(false);
  const [migrationNote, setMigrationNote] = useState<string | null>(null);

  const legacyAnonPostsCount = posts.filter((p) => p.isAnonymous && p.authorId !== 'anonymous').length;

  const setStatus = async (id: string, moderationStatus: 'approved' | 'rejected') => {
    try {
      await updateDoc(doc(db, 'community_posts', id), {
        moderationStatus,
        updatedAt: serverTimestamp(),
      });
      await recordAuditLog({
        actorUid: currentUid,
        actorRole: currentRole,
        action: `post_${moderationStatus}`,
        targetType: 'post',
        targetId: id,
      });
      notifySuccess(
        moderationStatus === 'approved' ? 'تم اعتماد المشاركة.' : 'تم رفض المشاركة.',
        moderationStatus === 'approved' ? 'Post approved.' : 'Post rejected.'
      );
    } catch (err) {
      reportFirestoreError(err, OperationType.UPDATE, `community_posts/${id}`);
      notifyError(err, 'تعذر تحديث حالة المشاركة.', 'Could not update post status.');
    }
  };

  const migrateLegacyAnonymousContent = async () => {
    if (migrating) return;
    setMigrating(true);
    setMigrationNote(null);
    let migratedPosts = 0;
    let migratedComments = 0;

    try {
      for (const p of posts) {
        if (p.isAnonymous && p.authorId && p.authorId !== 'anonymous') {
          const batch = writeBatch(db);
          const authorMapRef = doc(db, 'community_post_authors', p.id);
          const existingMap = await getDoc(authorMapRef).catch(() => null);
          if (!existingMap?.exists()) {
            batch.set(authorMapRef, {
              postId: p.id,
              authorId: p.authorId,
              createdAt: serverTimestamp(),
            });
          }
          batch.update(doc(db, 'community_posts', p.id), {
            authorId: 'anonymous',
            authorDisplayName: lang === 'ar' ? 'عضوة مجهولة' : 'Anonymous Member',
            updatedAt: serverTimestamp(),
          });
          await batch.commit();
          migratedPosts += 1;
        }

        const commentsSnap = await getDocs(collection(db, 'community_posts', p.id, 'comments'));
        for (const cDoc of commentsSnap.docs) {
          const cData = cDoc.data() as { isAnonymous?: boolean; authorId?: string };
          if (cData.isAnonymous && cData.authorId && cData.authorId !== 'anonymous') {
            const cBatch = writeBatch(db);
            const cAuthorRef = doc(db, 'community_comment_authors', cDoc.id);
            const existingCMap = await getDoc(cAuthorRef).catch(() => null);
            if (!existingCMap?.exists()) {
              cBatch.set(cAuthorRef, {
                commentId: cDoc.id,
                postId: p.id,
                authorId: cData.authorId,
                createdAt: serverTimestamp(),
              });
            }
            cBatch.update(doc(db, 'community_posts', p.id, 'comments', cDoc.id), {
              authorId: 'anonymous',
              authorDisplayName: lang === 'ar' ? 'عضوة مجهولة' : 'Anonymous Member',
            });
            await cBatch.commit();
            migratedComments += 1;
          }
        }
      }

      if (migratedPosts > 0 || migratedComments > 0) {
        await recordAuditLog({
          actorUid: currentUid,
          actorRole: currentRole,
          action: 'migrate_legacy_anonymous_content',
          targetType: 'post',
          targetId: 'legacy_privacy_scrub',
          details: `Scrubbed ${migratedPosts} legacy anonymous posts and ${migratedComments} comments`,
        });
      }

      const msg =
        lang === 'ar'
          ? `اكتمل الفحص والترحيل: تمت حماية ${migratedPosts} منشورات و${migratedComments} تعليقات مجهولة قديمة.`
          : `Privacy scan complete: migrated ${migratedPosts} legacy anonymous posts and ${migratedComments} comments.`;
      setMigrationNote(msg);
      notifySuccess(msg, msg);
    } catch (err) {
      reportFirestoreError(err, OperationType.WRITE, 'community_posts/migration');
      notifyError(err, 'تعذر إكمال ترحيل بعض المشاركات المجهولة القديمة.', 'Could not migrate all legacy anonymous content.');
    } finally {
      setMigrating(false);
    }
  };

  return (
    <div className="bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-bold">{lang === 'ar' ? 'مراجعة مشاركات المجتمع' : 'Community Post Moderation'}</h2>
        <button
          type="button"
          disabled={migrating}
          onClick={migrateLegacyAnonymousContent}
          className="min-h-[36px] px-3.5 rounded-xl border border-[#633B52]/40 text-[#633B52] dark:text-[#EAD8DC] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
        >
          <ShieldCheck className="w-4 h-4" />
          <span>
            {migrating
              ? lang === 'ar'
                ? 'جاري حماية المنشورات القديمة...'
                : 'Migrating legacy posts...'
              : lang === 'ar'
              ? `فحص وترحيل الخصوصية القديمة (${legacyAnonPostsCount})`
              : `Scrub Legacy Anon Privacy (${legacyAnonPostsCount})`}
          </span>
        </button>
      </div>
      {migrationNote && (
        <p className="text-xs text-[#633B52] dark:text-[#EAD8DC] bg-[#F8F3EF] dark:bg-[#19161A] px-3.5 py-2.5 rounded-xl">
          {migrationNote}
        </p>
      )}
      {posts.length === 0 ? (
        <p className="text-xs text-[#6E6670]">{lang === 'ar' ? 'لا توجد مشاركات.' : 'No posts.'}</p>
      ) : (
        <div className="divide-y divide-[#EAD8DC] dark:divide-[#3A323B]">
          {posts.map((p) => (
            <div key={p.id} className="py-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6E6670]">
                <span>
                  {p.authorDisplayName} · {p.section} · <strong>{p.moderationStatus}</strong>
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setStatus(p.id, 'approved')}
                    className="min-h-[34px] px-3 rounded-lg bg-[#633B52] text-white text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{lang === 'ar' ? 'اعتماد' : 'Approve'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatus(p.id, 'rejected')}
                    className="min-h-[34px] px-3 rounded-lg border border-[#B91C1C]/40 text-[#B91C1C] text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>{lang === 'ar' ? 'رفض' : 'Reject'}</span>
                  </button>
                </div>
              </div>
              <p className="text-sm font-bold">{p.title}</p>
              <p className="text-xs text-[#6E6670]">{p.body}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const ReportsSection: React.FC<{
  currentUid: string;
  currentRole: string;
  lang: 'ar' | 'en';
  reports: ModerationReport[];
  usersList: UserProfile[];
  canRestrict: boolean;
}> = ({ currentUid, currentRole, lang, reports, usersList, canRestrict }) => {
  const { notifyError, notifySuccess } = useApp();

  const resolveReport = async (id: string, status: 'resolved' | 'dismissed') => {
    try {
      await updateDoc(doc(db, 'reports', id), {
        status,
        reviewedBy: currentUid,
        resolutionNote: status,
        updatedAt: serverTimestamp(),
      });
      await recordAuditLog({
        actorUid: currentUid,
        actorRole: currentRole,
        action: `report_${status}`,
        targetType: 'report',
        targetId: id,
      });
      notifySuccess('تم تحديث حالة البلاغ.', 'Report status updated.');
    } catch (err) {
      reportFirestoreError(err, OperationType.UPDATE, `reports/${id}`);
      notifyError(err, 'تعذر تحديث البلاغ.', 'Could not update report.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Flag className="w-4 h-4 text-[#C9826B]" />
          <h2 className="text-base font-bold">{lang === 'ar' ? 'البلاغات الواردة' : 'Incoming Reports'}</h2>
        </div>
        {reports.length === 0 ? (
          <p className="text-xs text-[#6E6670]">{lang === 'ar' ? 'لا توجد بلاغات.' : 'No reports.'}</p>
        ) : (
          <div className="divide-y divide-[#EAD8DC] dark:divide-[#3A323B]">
            {reports.map((r) => (
              <div key={r.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-xs font-semibold">
                    {r.targetType} · {r.reason} · <span className="text-[#C9826B]">{r.status}</span>
                  </p>
                  {r.details && <p className="text-xs text-[#6E6670]">{r.details}</p>}
                </div>
                {(r.status === 'open' || r.status === 'reviewing') && (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => resolveReport(r.id, 'resolved')}
                      className="min-h-[34px] px-3 rounded-lg bg-[#633B52] text-white text-xs font-semibold"
                    >
                      {lang === 'ar' ? 'تمت المعالجة' : 'Resolve'}
                    </button>
                    <button
                      onClick={() => resolveReport(r.id, 'dismissed')}
                      className="min-h-[34px] px-3 rounded-lg border border-[#EAD8DC] dark:border-[#3A323B] text-xs"
                    >
                      {lang === 'ar' ? 'تجاهل' : 'Dismiss'}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {canRestrict && usersList.length > 0 && (
        <div className="bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-3">
          <h3 className="text-sm font-bold">{lang === 'ar' ? 'تقييد الحسابات المسيئة' : 'Member Account Restrictions'}</h3>
          <div className="divide-y divide-[#EAD8DC] dark:divide-[#3A323B]">
            {usersList.map((u) => (
              <div key={u.uid} className="py-2.5 flex items-center justify-between text-xs">
                <span>
                  {u.displayName} ({u.accountStatus})
                </span>
                <button
                  onClick={() => {
                    const nextStatus = u.accountStatus === 'active' ? 'restricted' : 'active';
                    updateDoc(doc(db, 'users', u.uid), {
                      accountStatus: nextStatus,
                      updatedAt: serverTimestamp(),
                    })
                      .then(() =>
                        recordAuditLog({
                          actorUid: currentUid,
                          actorRole: currentRole,
                          action: nextStatus === 'restricted' ? 'restrict_user' : 'activate_user',
                          targetType: 'user',
                          targetId: u.uid,
                          details: `${nextStatus} (${u.displayName})`,
                        })
                      )
                      .catch((err) => {
                        reportFirestoreError(err, OperationType.UPDATE, `users/${u.uid}`);
                        notifyError(err, 'تعذر تحديث حالة الحساب.', 'Could not update member status.');
                      });
                  }}
                  className="px-3 py-1 rounded-lg border border-[#B91C1C]/40 text-[#B91C1C]"
                >
                  {u.accountStatus === 'active' ? (lang === 'ar' ? 'تقييد' : 'Restrict') : lang === 'ar' ? 'تفعيل' : 'Activate'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

const LibraryAdminSection: React.FC<{
  currentUid: string;
  currentRole: string;
  lang: 'ar' | 'en';
  articles: LibraryArticle[];
}> = ({ currentUid, currentRole, lang, articles }) => {
  const { notifyError, notifySuccess } = useApp();
  const [titleAr, setTitleAr] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [topic, setTopic] = useState('الضغط النفسي');
  const [summaryAr, setSummaryAr] = useState('');
  const [summaryEn, setSummaryEn] = useState('');
  const [bodyAr, setBodyAr] = useState('');
  const [bodyEn, setBodyEn] = useState('');
  const [sourceAttribution, setSourceAttribution] = useState('');
  const [saving, setSaving] = useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const ref = await addDoc(collection(db, 'library_articles'), {
        titleAr: titleAr.trim(),
        titleEn: titleEn.trim(),
        topic: topic.trim(),
        summaryAr: summaryAr.trim(),
        summaryEn: summaryEn.trim(),
        bodyAr: bodyAr.trim(),
        bodyEn: bodyEn.trim(),
        sourceAttribution: sourceAttribution.trim(),
        isPublished: true,
        createdBy: currentUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await recordAuditLog({
        actorUid: currentUid,
        actorRole: currentRole,
        action: 'create_article',
        targetType: 'article',
        targetId: ref.id,
        details: titleEn.trim() || titleAr.trim(),
      });
      setTitleAr('');
      setTitleEn('');
      setSummaryAr('');
      setSummaryEn('');
      setBodyAr('');
      setBodyEn('');
      setSourceAttribution('');
      notifySuccess('تم نشر المقال وتسجيله في السجل الإداري.', 'Article published and logged.');
    } catch (err) {
      reportFirestoreError(err, OperationType.CREATE, 'library_articles');
      notifyError(err, 'تعذر نشر المقال.', 'Could not publish article.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteArticle = async (a: LibraryArticle) => {
    try {
      await deleteDoc(doc(db, 'library_articles', a.id));
      await recordAuditLog({
        actorUid: currentUid,
        actorRole: currentRole,
        action: 'delete_article',
        targetType: 'article',
        targetId: a.id,
        details: a.titleEn || a.titleAr,
      });
      notifySuccess('تم حذف المقال.', 'Article deleted.');
    } catch (err) {
      reportFirestoreError(err, OperationType.DELETE, `library_articles/${a.id}`);
      notifyError(err, 'تعذر حذف المقال.', 'Could not delete article.');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <form
        onSubmit={handleCreate}
        className="lg:col-span-6 bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-3"
      >
        <div className="flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-[#633B52]" />
          <h2 className="text-base font-bold">{lang === 'ar' ? 'نشر مقال تثقيفي موثّق' : 'Publish Library Article'}</h2>
        </div>
        <input required value={titleAr} onChange={(e) => setTitleAr(e.target.value)} placeholder="العنوان بالعربية" className="w-full min-h-[40px] px-3 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-xs" />
        <input required value={titleEn} onChange={(e) => setTitleEn(e.target.value)} placeholder="Title in English" className="w-full min-h-[40px] px-3 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-xs" />
        <input required value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Topic / الموضوع" className="w-full min-h-[40px] px-3 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-xs" />
        <input required value={summaryAr} onChange={(e) => setSummaryAr(e.target.value)} placeholder="ملخص عربي" className="w-full min-h-[40px] px-3 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-xs" />
        <input required value={summaryEn} onChange={(e) => setSummaryEn(e.target.value)} placeholder="English summary" className="w-full min-h-[40px] px-3 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-xs" />
        <textarea required rows={3} value={bodyAr} onChange={(e) => setBodyAr(e.target.value)} placeholder="المحتوى بالعربية" className="w-full p-3 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-xs" />
        <textarea required rows={3} value={bodyEn} onChange={(e) => setBodyEn(e.target.value)} placeholder="Body in English" className="w-full p-3 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-xs" />
        <input required value={sourceAttribution} onChange={(e) => setSourceAttribution(e.target.value)} placeholder="المصدر العلمي الموثق (WHO, APA...)" className="w-full min-h-[40px] px-3 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-xs" />
        <button type="submit" disabled={saving} className="w-full min-h-[42px] rounded-xl bg-[#633B52] disabled:opacity-50 text-white text-xs font-semibold">
          {lang === 'ar' ? 'نشر المقال' : 'Publish Article'}
        </button>
      </form>

      <div className="lg:col-span-6 bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-3">
        <h3 className="text-base font-bold">{lang === 'ar' ? 'المقالات المنشورة' : 'Published Articles'}</h3>
        <div className="divide-y divide-[#EAD8DC] dark:divide-[#3A323B]">
          {articles.map((a) => (
            <div key={a.id} className="py-3 flex items-center justify-between gap-2 text-xs">
              <div>
                <p className="font-bold">{lang === 'ar' ? a.titleAr : a.titleEn}</p>
                <p className="text-[#6E6670]">{a.sourceAttribution}</p>
              </div>
              <button
                type="button"
                onClick={() => handleDeleteArticle(a)}
                className="text-[#6E6670] hover:text-[#B91C1C]"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const JobsAndLearningAdminSection: React.FC<{
  currentUid: string;
  currentRole: string;
  lang: 'ar' | 'en';
  jobs: VerifiedJob[];
  learning: LearningResource[];
}> = ({ currentUid, currentRole, lang, jobs, learning }) => {
  const { notifyError, notifySuccess } = useApp();
  const [org, setOrg] = useState('');
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [skills, setSkills] = useState('');
  const [reqs, setReqs] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [verifiedDate, setVerifiedDate] = useState(new Date().toISOString().slice(0, 10));
  const [workType, setWorkType] = useState<'full_time' | 'part_time' | 'freelance' | 'flexible'>('flexible');
  const [remoteMode, setRemoteMode] = useState<'remote' | 'onsite' | 'hybrid'>('remote');

  const [resAr, setResAr] = useState('');
  const [resEn, setResEn] = useState('');
  const [resProvider, setResProvider] = useState('');
  const [resUrl, setResUrl] = useState('');
  const [resCat, setResCat] = useState<'digital' | 'career' | 'languages' | 'communication' | 'time' | 'financial'>('digital');

  const publishJob = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const ref = await addDoc(collection(db, 'verified_jobs'), {
        organization: org.trim(),
        title: title.trim(),
        description: desc.trim(),
        skillsRequired: skills.trim(),
        requirements: reqs.trim(),
        sourceUrl: sourceUrl.trim(),
        verifiedDate,
        workType,
        remoteMode,
        isPublished: true,
        createdBy: currentUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await recordAuditLog({
        actorUid: currentUid,
        actorRole: currentRole,
        action: 'create_job',
        targetType: 'job',
        targetId: ref.id,
        details: `${org.trim()} - ${title.trim()}`,
      });
      setOrg('');
      setTitle('');
      setDesc('');
      setSkills('');
      setReqs('');
      setSourceUrl('');
      notifySuccess('تم نشر فرصة العمل وتسجيلها في السجل.', 'Verified job published.');
    } catch (err) {
      reportFirestoreError(err, OperationType.CREATE, 'verified_jobs');
      notifyError(err, 'تعذر نشر فرصة العمل.', 'Could not publish job.');
    }
  };

  const deleteJob = async (j: VerifiedJob) => {
    try {
      await deleteDoc(doc(db, 'verified_jobs', j.id));
      await recordAuditLog({
        actorUid: currentUid,
        actorRole: currentRole,
        action: 'delete_job',
        targetType: 'job',
        targetId: j.id,
        details: `${j.organization} - ${j.title}`,
      });
      notifySuccess('تم حذف الوظيفة.', 'Job deleted.');
    } catch (err) {
      reportFirestoreError(err, OperationType.DELETE, `verified_jobs/${j.id}`);
      notifyError(err, 'تعذر حذف الوظيفة.', 'Could not delete job.');
    }
  };

  const publishLearning = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const ref = await addDoc(collection(db, 'learning_resources'), {
        titleAr: resAr.trim(),
        titleEn: resEn.trim(),
        category: resCat,
        provider: resProvider.trim(),
        url: resUrl.trim(),
        isFree: true,
        isPublished: true,
        createdBy: currentUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await recordAuditLog({
        actorUid: currentUid,
        actorRole: currentRole,
        action: 'create_learning',
        targetType: 'learning',
        targetId: ref.id,
        details: `${resProvider.trim()} - ${resEn.trim() || resAr.trim()}`,
      });
      setResAr('');
      setResEn('');
      setResProvider('');
      setResUrl('');
      notifySuccess('تم نشر المسار التعليمي.', 'Learning track published.');
    } catch (err) {
      reportFirestoreError(err, OperationType.CREATE, 'learning_resources');
      notifyError(err, 'تعذر نشر المسار التعليمي.', 'Could not publish learning track.');
    }
  };

  const deleteLearning = async (l: LearningResource) => {
    try {
      await deleteDoc(doc(db, 'learning_resources', l.id));
      await recordAuditLog({
        actorUid: currentUid,
        actorRole: currentRole,
        action: 'delete_learning',
        targetType: 'learning',
        targetId: l.id,
        details: l.titleEn || l.titleAr,
      });
      notifySuccess('تم حذف المسار التعليمي.', 'Learning resource deleted.');
    } catch (err) {
      reportFirestoreError(err, OperationType.DELETE, `learning_resources/${l.id}`);
      notifyError(err, 'تعذر حذف المسار التعليمي.', 'Could not delete learning resource.');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <form
        onSubmit={publishJob}
        className="lg:col-span-6 bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-3"
      >
        <div className="flex items-center gap-2">
          <Briefcase className="w-4 h-4 text-[#633B52]" />
          <h2 className="text-base font-bold">{lang === 'ar' ? 'نشر فرصة عمل موثّقة' : 'Publish Verified Job'}</h2>
        </div>
        <input required value={org} onChange={(e) => setOrg(e.target.value)} placeholder="اسم الجهة / Organization" className="w-full min-h-[40px] px-3 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-xs" />
        <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="المسمى الوظيفي / Title" className="w-full min-h-[40px] px-3 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-xs" />
        <textarea required rows={2} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="طبيعة الوظيفة / Description" className="w-full p-3 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-xs" />
        <input required value={skills} onChange={(e) => setSkills(e.target.value)} placeholder="المهارات المطلوبة" className="w-full min-h-[40px] px-3 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-xs" />
        <input required value={reqs} onChange={(e) => setReqs(e.target.value)} placeholder="شروط التقديم" className="w-full min-h-[40px] px-3 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-xs" />
        <input required type="url" value={sourceUrl} onChange={(e) => setSourceUrl(e.target.value)} placeholder="https://... رابط المصدر الأصلي" className="w-full min-h-[40px] px-3 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-xs" />
        <div className="grid grid-cols-3 gap-2">
          <input type="date" value={verifiedDate} onChange={(e) => setVerifiedDate(e.target.value)} className="min-h-[38px] px-2 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-xs" />
          <select value={workType} onChange={(e) => setWorkType(e.target.value as any)} className="min-h-[38px] px-2 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-xs">
            <option value="flexible">Flexible</option>
            <option value="part_time">Part Time</option>
            <option value="full_time">Full Time</option>
            <option value="freelance">Freelance</option>
          </select>
          <select value={remoteMode} onChange={(e) => setRemoteMode(e.target.value as any)} className="min-h-[38px] px-2 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-xs">
            <option value="remote">Remote</option>
            <option value="hybrid">Hybrid</option>
            <option value="onsite">Onsite</option>
          </select>
        </div>
        <button type="submit" className="w-full min-h-[42px] rounded-xl bg-[#633B52] text-white text-xs font-semibold">
          {lang === 'ar' ? 'نشر الفرصة الموثقة' : 'Publish Verified Job'}
        </button>

        <div className="pt-3 border-t border-[#EAD8DC] dark:border-[#3A323B] space-y-2">
          {jobs.map((j) => (
            <div key={j.id} className="flex items-center justify-between text-xs">
              <span>{j.title} · {j.organization}</span>
              <button
                type="button"
                onClick={() => deleteJob(j)}
                className="text-[#B91C1C]"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </form>

      <form
        onSubmit={publishLearning}
        className="lg:col-span-6 bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-3 h-fit"
      >
        <h2 className="text-base font-bold">{lang === 'ar' ? 'إضافة مورد تعليمي مجاني' : 'Add Free Learning Track'}</h2>
        <input required value={resAr} onChange={(e) => setResAr(e.target.value)} placeholder="العنوان بالعربية" className="w-full min-h-[40px] px-3 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-xs" />
        <input required value={resEn} onChange={(e) => setResEn(e.target.value)} placeholder="Title in English" className="w-full min-h-[40px] px-3 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-xs" />
        <input required value={resProvider} onChange={(e) => setResProvider(e.target.value)} placeholder="الجهة المقدّمة" className="w-full min-h-[40px] px-3 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-xs" />
        <input required type="url" value={resUrl} onChange={(e) => setResUrl(e.target.value)} placeholder="https://..." className="w-full min-h-[40px] px-3 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-xs" />
        <select value={resCat} onChange={(e) => setResCat(e.target.value as any)} className="w-full min-h-[40px] px-3 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-xs">
          <option value="digital">Digital</option>
          <option value="career">Career</option>
          <option value="languages">Languages</option>
          <option value="communication">Communication</option>
          <option value="time">Time Management</option>
          <option value="financial">Financial</option>
        </select>
        <button type="submit" className="w-full min-h-[42px] rounded-xl bg-[#633B52] text-white text-xs font-semibold">
          {lang === 'ar' ? 'نشر المسار التعليمي' : 'Publish Resource'}
        </button>

        <div className="pt-3 border-t border-[#EAD8DC] dark:border-[#3A323B] space-y-2">
          {learning.map((l) => (
            <div key={l.id} className="flex items-center justify-between text-xs">
              <span>{lang === 'ar' ? l.titleAr : l.titleEn}</span>
              <button
                type="button"
                onClick={() => deleteLearning(l)}
                className="text-[#B91C1C]"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </form>
    </div>
  );
};

const GroupsAdminSection: React.FC<{
  currentUid: string;
  currentRole: string;
  lang: 'ar' | 'en';
  groups: CommunityGroup[];
}> = ({ currentUid, currentRole, lang, groups }) => {
  const { notifyError, notifySuccess } = useApp();
  const [titleAr, setTitleAr] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [descAr, setDescAr] = useState('');
  const [descEn, setDescEn] = useState('');
  const [type, setType] = useState<'group' | 'meetup' | 'activity'>('meetup');
  const [scheduleText, setScheduleText] = useState('');
  const [meetingUrl, setMeetingUrl] = useState('');

  const createGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const ref = await addDoc(collection(db, 'community_groups'), {
        titleAr: titleAr.trim(),
        titleEn: titleEn.trim(),
        descriptionAr: descAr.trim(),
        descriptionEn: descEn.trim(),
        type,
        scheduleText: scheduleText.trim(),
        meetingUrl: meetingUrl.trim(),
        isActive: true,
        createdBy: currentUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await recordAuditLog({
        actorUid: currentUid,
        actorRole: currentRole,
        action: 'create_group',
        targetType: 'group',
        targetId: ref.id,
        details: `${type} - ${titleEn.trim() || titleAr.trim()}`,
      });
      setTitleAr('');
      setTitleEn('');
      setDescAr('');
      setDescEn('');
      setScheduleText('');
      setMeetingUrl('');
      notifySuccess('تم نشر المجموعة وتسجيلها في السجل.', 'Group published.');
    } catch (err) {
      reportFirestoreError(err, OperationType.CREATE, 'community_groups');
      notifyError(err, 'تعذر إنشاء المجموعة.', 'Could not create group.');
    }
  };

  const deleteGroup = async (g: CommunityGroup) => {
    try {
      await deleteDoc(doc(db, 'community_groups', g.id));
      await recordAuditLog({
        actorUid: currentUid,
        actorRole: currentRole,
        action: 'delete_group',
        targetType: 'group',
        targetId: g.id,
        details: g.titleEn || g.titleAr,
      });
      notifySuccess('تم حذف المجموعة.', 'Group deleted.');
    } catch (err) {
      reportFirestoreError(err, OperationType.DELETE, `community_groups/${g.id}`);
      notifyError(err, 'تعذر حذف المجموعة.', 'Could not delete group.');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <form onSubmit={createGroup} className="lg:col-span-6 bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-3">
        <h2 className="text-base font-bold">{lang === 'ar' ? 'إضافة مجموعة / لقاء أونلاين / نشاط' : 'Add Group, Meetup, or Activity'}</h2>
        <select value={type} onChange={(e) => setType(e.target.value as any)} className="w-full min-h-[40px] px-3 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-xs">
          <option value="meetup">Online Meetup / لقاء أونلاين</option>
          <option value="group">Thematic Group / مجموعة موضوعية</option>
          <option value="activity">Weekly Activity / نشاط جماعي</option>
        </select>
        <input required value={titleAr} onChange={(e) => setTitleAr(e.target.value)} placeholder="العنوان بالعربية" className="w-full min-h-[40px] px-3 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-xs" />
        <input required value={titleEn} onChange={(e) => setTitleEn(e.target.value)} placeholder="Title in English" className="w-full min-h-[40px] px-3 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-xs" />
        <textarea required rows={2} value={descAr} onChange={(e) => setDescAr(e.target.value)} placeholder="الوصف بالعربية" className="w-full p-3 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-xs" />
        <textarea required rows={2} value={descEn} onChange={(e) => setDescEn(e.target.value)} placeholder="Description in English" className="w-full p-3 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-xs" />
        <input value={scheduleText} onChange={(e) => setScheduleText(e.target.value)} placeholder="الموعد (مثلاً: الخميس 8 مساءً)" className="w-full min-h-[40px] px-3 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-xs" />
        <input type="url" value={meetingUrl} onChange={(e) => setMeetingUrl(e.target.value)} placeholder="https://... رابط اللقاء (اختياري)" className="w-full min-h-[40px] px-3 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-xs" />
        <button type="submit" className="w-full min-h-[42px] rounded-xl bg-[#633B52] text-white text-xs font-semibold">
          {lang === 'ar' ? 'نشر' : 'Publish'}
        </button>
      </form>

      <div className="lg:col-span-6 bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-3">
        <h3 className="text-base font-bold">{lang === 'ar' ? 'المجموعات واللقاءات الحالية' : 'Active Groups & Meetups'}</h3>
        {groups.map((g) => (
          <div key={g.id} className="py-2.5 flex items-center justify-between text-xs border-b border-[#EAD8DC] dark:border-[#3A323B]">
            <span>{lang === 'ar' ? g.titleAr : g.titleEn}</span>
            <button
              type="button"
              onClick={() => deleteGroup(g)}
              className="text-[#B91C1C]"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

const SafetyAdminSection: React.FC<{
  currentUid: string;
  currentRole: string;
  lang: 'ar' | 'en';
  resources: SafetyResource[];
}> = ({ currentUid, currentRole, lang, resources }) => {
  const { notifyError, notifySuccess } = useApp();
  const [country, setCountry] = useState('');
  const [org, setOrg] = useState('');
  const [contact, setContact] = useState('');
  const [descAr, setDescAr] = useState('');
  const [descEn, setDescEn] = useState('');

  const addSafety = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const ref = await addDoc(collection(db, 'safety_resources'), {
        country: country.trim(),
        organizationName: org.trim(),
        contactInfo: contact.trim(),
        descriptionAr: descAr.trim(),
        descriptionEn: descEn.trim(),
        isActive: true,
        updatedBy: currentUid,
        updatedAt: serverTimestamp(),
      });
      await recordAuditLog({
        actorUid: currentUid,
        actorRole: currentRole,
        action: 'create_safety_resource',
        targetType: 'safety_resource',
        targetId: ref.id,
        details: `${country.trim()} - ${org.trim()}`,
      });
      setCountry('');
      setOrg('');
      setContact('');
      setDescAr('');
      setDescEn('');
      notifySuccess('تم حفظ مورد الطوارئ الموثق.', 'Verified safety resource saved.');
    } catch (err) {
      reportFirestoreError(err, OperationType.CREATE, 'safety_resources');
      notifyError(err, 'تعذر حفظ مورد الطوارئ.', 'Could not save safety resource.');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <form onSubmit={addSafety} className="lg:col-span-6 bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-3">
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-[#B91C1C]" />
          <h2 className="text-base font-bold">{lang === 'ar' ? 'إضافة جهة دعم نفسي / طوارئ موثّقة' : 'Add Verified Safety Resource'}</h2>
        </div>
        <input required value={country} onChange={(e) => setCountry(e.target.value)} placeholder="الدولة / Country" className="w-full min-h-[40px] px-3 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-xs" />
        <input required value={org} onChange={(e) => setOrg(e.target.value)} placeholder="اسم الجهة المختصة" className="w-full min-h-[40px] px-3 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-xs" />
        <input required value={contact} onChange={(e) => setContact(e.target.value)} placeholder="الرقم الرسمي أو الموقع الموثق" className="w-full min-h-[40px] px-3 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-xs" />
        <input required value={descAr} onChange={(e) => setDescAr(e.target.value)} placeholder="وصف الخدمة بالعربية" className="w-full min-h-[40px] px-3 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-xs" />
        <input required value={descEn} onChange={(e) => setDescEn(e.target.value)} placeholder="Service description in English" className="w-full min-h-[40px] px-3 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-xs" />
        <button type="submit" className="w-full min-h-[42px] rounded-xl bg-[#633B52] text-white text-xs font-semibold">
          {lang === 'ar' ? 'حفظ المورد الموثق' : 'Save Verified Resource'}
        </button>
      </form>

      <div className="lg:col-span-6 bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-3">
        <h3 className="text-base font-bold">{lang === 'ar' ? 'الموارد الموثّقة الحالية' : 'Verified Safety Resources'}</h3>
        {resources.map((r) => (
          <div key={r.id} className="py-2.5 flex items-center justify-between text-xs border-b border-[#EAD8DC] dark:border-[#3A323B]">
            <span>{r.country} · {r.organizationName} ({r.contactInfo})</span>
            <button
              type="button"
              onClick={() =>
                deleteDoc(doc(db, 'safety_resources', r.id))
                  .then(() =>
                    recordAuditLog({
                      actorUid: currentUid,
                      actorRole: currentRole,
                      action: 'delete_safety_resource',
                      targetType: 'safety_resource',
                      targetId: r.id,
                      details: r.organizationName,
                    })
                  )
                  .then(() => notifySuccess('تم حذف المورد.', 'Resource deleted.'))
                  .catch((err) => {
                    reportFirestoreError(err, OperationType.DELETE, `safety_resources/${r.id}`);
                    notifyError(err, 'تعذر حذف المورد.', 'Could not delete resource.');
                  })
              }
              className="text-[#B91C1C]"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

const AnnouncementsAdminSection: React.FC<{
  currentUid: string;
  currentRole: string;
  lang: 'ar' | 'en';
  announcements: Announcement[];
}> = ({ currentUid, currentRole, lang, announcements }) => {
  const { notifyError, notifySuccess } = useApp();
  const [titleAr, setTitleAr] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [bodyAr, setBodyAr] = useState('');
  const [bodyEn, setBodyEn] = useState('');

  const addAnn = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const ref = await addDoc(collection(db, 'announcements'), {
        titleAr: titleAr.trim(),
        titleEn: titleEn.trim(),
        bodyAr: bodyAr.trim(),
        bodyEn: bodyEn.trim(),
        isActive: true,
        createdBy: currentUid,
        createdAt: serverTimestamp(),
      });
      await recordAuditLog({
        actorUid: currentUid,
        actorRole: currentRole,
        action: 'create_announcement',
        targetType: 'announcement',
        targetId: ref.id,
        details: titleEn.trim() || titleAr.trim(),
      });
      setTitleAr('');
      setTitleEn('');
      setBodyAr('');
      setBodyEn('');
      notifySuccess('تم نشر الإعلان وتسجيله.', 'Announcement published and logged.');
    } catch (err) {
      reportFirestoreError(err, OperationType.CREATE, 'announcements');
      notifyError(err, 'تعذر نشر الإعلان.', 'Could not publish announcement.');
    }
  };

  const deleteAnn = async (a: Announcement) => {
    try {
      await deleteDoc(doc(db, 'announcements', a.id));
      await recordAuditLog({
        actorUid: currentUid,
        actorRole: currentRole,
        action: 'delete_announcement',
        targetType: 'announcement',
        targetId: a.id,
        details: a.titleEn || a.titleAr,
      });
      notifySuccess('تم حذف الإعلان.', 'Announcement deleted.');
    } catch (err) {
      reportFirestoreError(err, OperationType.DELETE, `announcements/${a.id}`);
      notifyError(err, 'تعذر حذف الإعلان.', 'Could not delete announcement.');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <form onSubmit={addAnn} className="lg:col-span-6 bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-3">
        <div className="flex items-center gap-2">
          <Megaphone className="w-4 h-4 text-[#633B52]" />
          <h2 className="text-base font-bold">{lang === 'ar' ? 'إعلان داخلي للمنصة' : 'Platform Announcement'}</h2>
        </div>
        <input required value={titleAr} onChange={(e) => setTitleAr(e.target.value)} placeholder="العنوان بالعربية" className="w-full min-h-[40px] px-3 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-xs" />
        <input required value={titleEn} onChange={(e) => setTitleEn(e.target.value)} placeholder="Title in English" className="w-full min-h-[40px] px-3 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-xs" />
        <textarea required rows={2} value={bodyAr} onChange={(e) => setBodyAr(e.target.value)} placeholder="النص بالعربية" className="w-full p-3 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-xs" />
        <textarea required rows={2} value={bodyEn} onChange={(e) => setBodyEn(e.target.value)} placeholder="Body in English" className="w-full p-3 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-xs" />
        <button type="submit" className="w-full min-h-[42px] rounded-xl bg-[#633B52] text-white text-xs font-semibold">
          {lang === 'ar' ? 'نشر الإعلان' : 'Publish Announcement'}
        </button>
      </form>

      <div className="lg:col-span-6 bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-3">
        <h3 className="text-base font-bold">{lang === 'ar' ? 'الإعلانات النشطة' : 'Announcements'}</h3>
        {announcements.map((a) => (
          <div key={a.id} className="py-2.5 flex items-center justify-between text-xs border-b border-[#EAD8DC] dark:border-[#3A323B]">
            <span>{lang === 'ar' ? a.titleAr : a.titleEn}</span>
            <button
              type="button"
              onClick={() => deleteAnn(a)}
              className="text-[#B91C1C]"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

const AuditLogsSection: React.FC<{ lang: 'ar' | 'en'; logs: AuditLog[] }> = ({ lang, logs }) => (
  <div className="bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-4">
    <div className="flex items-center gap-2">
      <ClipboardList className="w-4 h-4 text-[#633B52]" />
      <h2 className="text-base font-bold">
        {lang === 'ar' ? 'سجل العمليات الإدارية غير القابل للتعديل' : 'Immutable Staff Audit Logs'}
      </h2>
    </div>
    {logs.length === 0 ? (
      <p className="text-xs text-[#6E6670]">
        {lang === 'ar' ? 'لا توجد عمليات مسجلة بعد.' : 'No audit events recorded yet.'}
      </p>
    ) : (
      <div className="divide-y divide-[#EAD8DC] dark:divide-[#3A323B] max-h-[500px] overflow-y-auto">
        {logs.map((log) => (
          <div key={log.id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="space-y-0.5">
              <p className="font-semibold text-[#343139] dark:text-[#F8F3EF]">
                {log.action} · {log.targetType} ({log.targetId.slice(0, 12)})
              </p>
              {log.details && <p className="text-[#6E6670] dark:text-[#C8BAC4]">{log.details}</p>}
            </div>
            <span className="font-mono-nums text-[#6E6670]">
              {log.actorRole} · {log.actorUid.slice(0, 8)}
            </span>
          </div>
        ))}
      </div>
    )}
  </div>
);
