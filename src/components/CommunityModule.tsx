import React, { useEffect, useState } from 'react';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  increment,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  Calendar,
  EyeOff,
  Flag,
  HeartHandshake,
  MessageSquare,
  Send,
  Share2,
  ShieldAlert,
  Trash2,
  UserX,
  Users,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { OperationType, db, reportFirestoreError } from '../lib/firebase';
import { hasSafetyRiskSignal, sanitizeExternalUrl } from '../lib/crisisDetection';
import type { CommunityComment, CommunityGroup, CommunityPost, CommunitySection } from '../types';

const SECTIONS: { id: CommunitySection; ar: string; en: string }[] = [
  { id: 'vent', ar: 'مساحة فضفضة', en: 'Vent Space' },
  { id: 'been_there', ar: 'أنا عديت من هنا', en: "I've Been There" },
  { id: 'experience', ar: 'خبرة تفيدك', en: 'Helpful Experience' },
  { id: 'question', ar: 'سؤال محتاجة إجابته', en: 'Need an Answer' },
  { id: 'small_wins', ar: 'إنجازات صغيرة', en: 'Small Wins' },
  { id: 'learn_together', ar: 'نتعلم سوا', en: 'Learn Together' },
  { id: 'weekly_activities', ar: 'أنشطة الأسبوع', en: 'Weekly Activities' },
];

export const CommunityModule: React.FC = () => {
  const {
    user,
    profile,
    privatePrefs,
    privatePrefsLoaded,
    blockMember,
    hidePost,
    notifyError,
    notifySuccess,
    role,
    lang,
    setActiveView,
  } = useApp();
  const [section, setSection] = useState<'all' | CommunitySection>('all');
  const [viewMode, setViewMode] = useState<'feed' | 'groups'>('feed');
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [myAnonPostIds, setMyAnonPostIds] = useState<string[]>([]);
  const [myAnonOwnPosts, setMyAnonOwnPosts] = useState<CommunityPost[]>([]);
  const [myAnonCommentIds, setMyAnonCommentIds] = useState<string[]>([]);
  const [groups, setGroups] = useState<CommunityGroup[]>([]);
  const [blockNotice, setBlockNotice] = useState<string | null>(null);

  // New post form
  const [newSection, setNewSection] = useState<CommunitySection>('vent');
  const [newTitle, setNewTitle] = useState('');
  const [newBody, setNewBody] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(privatePrefs?.defaultAnonymousPosts ?? false);
  const [postFeedback, setPostFeedback] = useState<string | null>(null);
  const [safetyWarning, setSafetyWarning] = useState(false);
  const [submittingPost, setSubmittingPost] = useState(false);

  // Comments & Reports
  const [expandedPostId, setExpandedPostId] = useState<string | null>(null);
  const [comments, setComments] = useState<CommunityComment[]>([]);
  const [commentBody, setCommentBody] = useState('');
  const [commentAnon, setCommentAnon] = useState(false);
  const [submittingComment, setSubmittingComment] = useState(false);
  const [togglingSupportId, setTogglingSupportId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [reportTarget, setReportTarget] = useState<{
    type: 'post' | 'comment' | 'member';
    id: string;
    postId?: string;
  } | null>(null);
  const [reportReason, setReportReason] = useState('abuse');
  const [reportDetails, setReportDetails] = useState('');
  const [reportSent, setReportSent] = useState(false);
  const [submittingReport, setSubmittingReport] = useState(false);

  useEffect(() => {
    setIsAnonymous(privatePrefs?.defaultAnonymousPosts ?? false);
  }, [privatePrefs?.defaultAnonymousPosts]);

  // Listen to approved posts + author's own non-anonymous & anonymous mapping docs
  useEffect(() => {
    if (!user) return;
    const isModOrMgr = role === 'admin' || role === 'moderator' || role === 'community_manager';
    const sortByCreatedDesc = (arr: CommunityPost[]) =>
      [...arr].sort((a, b) => (b.createdAt?.toMillis?.() ?? Date.now()) - (a.createdAt?.toMillis?.() ?? Date.now()));

    const q = isModOrMgr
      ? query(collection(db, 'community_posts'), orderBy('createdAt', 'desc'))
      : query(collection(db, 'community_posts'), where('moderationStatus', '==', 'approved'));

    const unsubApproved = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as CommunityPost));
        setPosts((prev) => {
          const ownPending = isModOrMgr
            ? []
            : prev.filter((p) => p.authorId === user.uid && p.moderationStatus !== 'approved');
          const mergedIds = new Set(list.map((p) => p.id));
          return sortByCreatedDesc([...list, ...ownPending.filter((p) => !mergedIds.has(p.id))]);
        });
      },
      (err) => {
        reportFirestoreError(err, OperationType.LIST, 'community_posts');
        notifyError(err, 'تعذر تحميل منشورات المجتمع حالياً.', 'Could not load community posts right now.');
      }
    );

    let unsubOwn = () => {};
    if (!isModOrMgr) {
      const ownQ = query(collection(db, 'community_posts'), where('authorId', '==', user.uid));
      unsubOwn = onSnapshot(
        ownQ,
        (snap) => {
          const mine = snap.docs.map((d) => ({ id: d.id, ...d.data() } as CommunityPost));
          setPosts((prev) => {
            const approved = prev.filter((p) => p.moderationStatus === 'approved');
            const ids = new Set(approved.map((p) => p.id));
            return sortByCreatedDesc([...mine.filter((m) => !ids.has(m.id)), ...approved]);
          });
        },
        () => {}
      );
    }

    const unsubAnonPostMap = onSnapshot(
      query(collection(db, 'community_post_authors'), where('authorId', '==', user.uid)),
      (snap) => {
        setMyAnonPostIds(snap.docs.map((d) => d.id));
      },
      () => setMyAnonPostIds([])
    );

    const unsubAnonCommentMap = onSnapshot(
      query(collection(db, 'community_comment_authors'), where('authorId', '==', user.uid)),
      (snap) => {
        setMyAnonCommentIds(snap.docs.map((d) => d.id));
      },
      () => setMyAnonCommentIds([])
    );

    const unsubGroups = onSnapshot(
      query(collection(db, 'community_groups'), where('isActive', '==', true)),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() } as CommunityGroup))
          .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
        setGroups(list);
      },
      () => setGroups([])
    );

    return () => {
      unsubApproved();
      unsubOwn();
      unsubAnonPostMap();
      unsubAnonCommentMap();
      unsubGroups();
    };
  }, [user, role, notifyError]);

  // Listen to user's own anonymous posts (including pending/rejected) via private author mapping
  useEffect(() => {
    if (!user || myAnonPostIds.length === 0) {
      setMyAnonOwnPosts([]);
      return;
    }
    const postMap = new Map<string, CommunityPost>();
    const unsubs = myAnonPostIds.slice(0, 50).map((postId) =>
      onSnapshot(
        doc(db, 'community_posts', postId),
        (snap) => {
          if (snap.exists()) {
            postMap.set(postId, { id: snap.id, ...snap.data() } as CommunityPost);
          } else {
            postMap.delete(postId);
          }
          setMyAnonOwnPosts(Array.from(postMap.values()));
        },
        () => {}
      )
    );
    return () => {
      unsubs.forEach((u) => u());
    };
  }, [user, myAnonPostIds]);

  useEffect(() => {
    if (!expandedPostId) {
      setComments([]);
      return;
    }
    const q = query(
      collection(db, 'community_posts', expandedPostId, 'comments'),
      where('moderationStatus', '==', 'approved')
    );
    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() } as CommunityComment))
          .sort((a, b) => (a.createdAt?.toMillis?.() ?? Date.now()) - (b.createdAt?.toMillis?.() ?? Date.now()));
        setComments(list);
      },
      (err) => {
        reportFirestoreError(err, OperationType.LIST, `community_posts/${expandedPostId}/comments`);
        notifyError(err, 'تعذر تحميل التعليقات حالياً.', 'Could not load comments right now.');
      }
    );
  }, [expandedPostId, notifyError]);

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profile || !newTitle.trim() || !newBody.trim() || submittingPost) return;
    if (profile.accountStatus === 'restricted') {
      setPostFeedback(
        lang === 'ar'
          ? 'حسابكِ مقيد مؤقتاً من النشر لحين مراجعة الإدارة.'
          : 'Your account is currently restricted from posting.'
      );
      return;
    }

    if (hasSafetyRiskSignal(`${newTitle} ${newBody}`)) {
      setSafetyWarning(true);
      return;
    }

    setSubmittingPost(true);
    setPostFeedback(null);
    const isAutoApproved = role === 'admin' || role === 'moderator' || role === 'community_manager';
    const displayAuthor = isAnonymous
      ? lang === 'ar'
        ? 'عضوة مجهولة'
        : 'Anonymous Member'
      : profile.displayName;

    try {
      const postRef = doc(collection(db, 'community_posts'));
      const batch = writeBatch(db);
      batch.set(postRef, {
        authorId: isAnonymous ? 'anonymous' : user.uid,
        authorDisplayName: displayAuthor,
        isAnonymous,
        section: newSection,
        title: newTitle.trim().slice(0, 180),
        body: newBody.trim().slice(0, 3000),
        moderationStatus: isAutoApproved ? 'approved' : 'pending',
        commentsCount: 0,
        supportCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      if (isAnonymous) {
        batch.set(doc(db, 'community_post_authors', postRef.id), {
          postId: postRef.id,
          authorId: user.uid,
          createdAt: serverTimestamp(),
        });
      }
      await batch.commit();
      setNewTitle('');
      setNewBody('');
      setPostFeedback(
        isAutoApproved
          ? lang === 'ar'
            ? 'تم نشر مشاركتكِ بنجاح.'
            : 'Post published.'
          : lang === 'ar'
          ? 'أُرسلت مشاركتكِ إلى طابور المراجعة الآمن وستظهر للجميع فور موافقة الإشراف.'
          : 'Your post has been sent to the safety moderation queue and will appear once approved.'
      );
    } catch (err) {
      reportFirestoreError(err, OperationType.CREATE, 'community_posts');
      notifyError(err, 'تعذر إرسال المشاركة حالياً. يرجى المحاولة مرة أخرى.', 'Could not submit post right now.');
    } finally {
      setSubmittingPost(false);
    }
  };

  const handleToggleSupport = async (post: CommunityPost) => {
    if (!user || post.moderationStatus !== 'approved' || togglingSupportId === post.id) return;
    setTogglingSupportId(post.id);
    const supportRef = doc(db, 'community_posts', post.id, 'supports', user.uid);
    const postRef = doc(db, 'community_posts', post.id);
    try {
      const existing = await getDoc(supportRef);
      const batch = writeBatch(db);
      if (existing.exists()) {
        batch.delete(supportRef);
        batch.update(postRef, {
          supportCount: increment(-1),
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(supportRef, {
          userId: user.uid,
          createdAt: serverTimestamp(),
        });
        batch.update(postRef, {
          supportCount: increment(1),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    } catch (err) {
      reportFirestoreError(err, OperationType.WRITE, `community_posts/${post.id}/supports`);
      notifyError(err, 'تعذر تحديث المساندة حالياً.', 'Could not update support count.');
    } finally {
      setTogglingSupportId(null);
    }
  };

  const handleAddComment = async (e: React.FormEvent, postId: string) => {
    e.preventDefault();
    if (!user || !profile || !commentBody.trim() || submittingComment) return;
    if (profile.accountStatus === 'restricted') {
      notifyError(
        new Error('restricted'),
        'حسابكِ مقيد مؤقتاً من التعليق لحين مراجعة الإدارة.',
        'Your account is currently restricted from commenting.'
      );
      return;
    }
    if (hasSafetyRiskSignal(commentBody)) {
      setSafetyWarning(true);
      return;
    }

    setSubmittingComment(true);
    const displayAuthor = commentAnon
      ? lang === 'ar'
        ? 'عضوة مجهولة'
        : 'Anonymous Member'
      : profile.displayName;
    const cleanBody = commentBody.trim().slice(0, 1500);

    try {
      await runTransaction(db, async (tx) => {
        const postRef = doc(db, 'community_posts', postId);
        const postSnap = await tx.get(postRef);
        if (!postSnap.exists()) {
          throw new Error('not-found');
        }
        const postData = postSnap.data() as CommunityPost;
        if (postData.moderationStatus !== 'approved') {
          throw new Error('permission-denied');
        }
        const prevCount = Math.max(0, Number(postData.commentsCount || 0));
        const commentRef = doc(collection(db, 'community_posts', postId, 'comments'));

        tx.set(commentRef, {
          postId,
          authorId: commentAnon ? 'anonymous' : user.uid,
          authorDisplayName: displayAuthor,
          isAnonymous: commentAnon,
          body: cleanBody,
          moderationStatus: 'approved',
          createdAt: serverTimestamp(),
        });
        if (commentAnon) {
          tx.set(doc(db, 'community_comment_authors', commentRef.id), {
            commentId: commentRef.id,
            postId,
            authorId: user.uid,
            createdAt: serverTimestamp(),
          });
        }
        tx.update(postRef, {
          commentsCount: prevCount + 1,
          lastCommentId: commentRef.id,
          updatedAt: serverTimestamp(),
        });
      });
      setCommentBody('');
    } catch (err) {
      reportFirestoreError(err, OperationType.WRITE, `community_posts/${postId}/comments`);
      notifyError(err, 'تعذر إضافة التعليق حالياً.', 'Could not post comment right now.');
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleDeletePost = async (post: CommunityPost) => {
    if (deletingId === post.id) return;
    setDeletingId(post.id);
    try {
      const postRef = doc(db, 'community_posts', post.id);
      const batch = writeBatch(db);
      batch.delete(postRef);
      if (post.authorId === 'anonymous') {
        const authorMapRef = doc(db, 'community_post_authors', post.id);
        const authorMapSnap = await getDoc(authorMapRef).catch(() => null);
        if (authorMapSnap?.exists()) {
          batch.delete(authorMapRef);
        }
      }
      await batch.commit();
      if (expandedPostId === post.id) {
        setExpandedPostId(null);
      }
      notifySuccess('تم حذف المشاركة.', 'Post deleted.');
    } catch (err) {
      reportFirestoreError(err, OperationType.DELETE, `community_posts/${post.id}`);
      notifyError(err, 'تعذر حذف المشاركة.', 'Could not delete post.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleDeleteComment = async (postId: string, commentId: string) => {
    if (deletingId === commentId) return;
    setDeletingId(commentId);
    try {
      await runTransaction(db, async (tx) => {
        const postRef = doc(db, 'community_posts', postId);
        const commentRef = doc(db, 'community_posts', postId, 'comments', commentId);

        const [postSnap, commentSnap] = await Promise.all([
          tx.get(postRef),
          tx.get(commentRef),
        ]);
        if (!commentSnap.exists()) return;

        const commentData = commentSnap.data() as CommunityComment;
        const authorMapRef = doc(db, 'community_comment_authors', commentId);
        const authorMapSnap =
          commentData.isAnonymous && commentData.authorId === 'anonymous'
            ? await tx.get(authorMapRef).catch(() => null)
            : null;

        tx.delete(commentRef);
        if (authorMapSnap && authorMapSnap.exists()) {
          tx.delete(authorMapRef);
        }
        if (postSnap.exists()) {
          const postData = postSnap.data() as CommunityPost;
          if (postData.moderationStatus === 'approved') {
            const prevCount = Math.max(0, Number(postData.commentsCount || 0));
            tx.update(postRef, {
              commentsCount: Math.max(0, prevCount - 1),
              lastCommentId: commentId,
              updatedAt: serverTimestamp(),
            });
          }
        }
      });
      notifySuccess('تم حذف التعليق.', 'Comment removed.');
    } catch (err) {
      reportFirestoreError(err, OperationType.DELETE, `community_posts/${postId}/comments/${commentId}`);
      notifyError(err, 'تعذر حذف التعليق.', 'Could not delete comment.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleBlockAuthor = async (authorId: string) => {
    if (!authorId || authorId === 'anonymous') return;
    try {
      await blockMember(authorId);
      setBlockNotice(
        lang === 'ar'
          ? 'تم حظر هذا الحساب ولن تظهر منشوراته أو تعليقاته لكِ. يمكنكِ إلغاء الحظر من صفحة حسابي.'
          : 'Account blocked. Their posts and comments are now hidden from you (manageable in Account Settings).'
      );
      setTimeout(() => setBlockNotice(null), 4000);
    } catch {
      // handled via notifyError in context
    }
  };

  const handleHidePost = async (postId: string) => {
    try {
      await hidePost(postId);
      setBlockNotice(
        lang === 'ar'
          ? 'تم إخفاء هذه المشاركة عن صفحتكِ لحماية راحتكِ.'
          : 'This post has been hidden from your feed.'
      );
      setTimeout(() => setBlockNotice(null), 4000);
    } catch {
      // handled via notifyError in context
    }
  };

  const handleSharePost = async (post: CommunityPost) => {
    const textToShare = `${post.title}\n\n${post.body}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: post.title,
          text: textToShare,
          url: window.location.href,
        });
      } else {
        await navigator.clipboard.writeText(`${textToShare}\n\n${window.location.href}`);
        notifySuccess(
          lang === 'ar' ? 'تم نسخ محتوى المشاركة إلى الحافظة.' : 'Post content copied to clipboard.',
          'Copied'
        );
      }
    } catch (err) {
      if ((err as { name?: string })?.name !== 'AbortError') {
        notifyError(err, lang === 'ar' ? 'تعذر مشاركة المشاركة.' : 'Could not share post.');
      }
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !reportTarget || submittingReport) return;
    setSubmittingReport(true);
    try {
      await addDoc(collection(db, 'reports'), {
        reporterId: user.uid,
        targetType: reportTarget.type,
        targetId: reportTarget.id,
        postId: reportTarget.postId || '',
        reason: reportReason,
        details: reportDetails.trim().slice(0, 1000),
        status: 'open',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setReportSent(true);
      setReportDetails('');
      setTimeout(() => {
        setReportTarget(null);
        setReportSent(false);
      }, 1200);
    } catch (err) {
      reportFirestoreError(err, OperationType.CREATE, 'reports');
      notifyError(err, 'تعذر إرسال البلاغ حالياً.', 'Could not submit report right now.');
    } finally {
      setSubmittingReport(false);
    }
  };

  const myAnonPostSet = new Set(myAnonPostIds);
  const myAnonCommentSet = new Set(myAnonCommentIds);

  // Merge approved/own non-anonymous posts with own anonymous posts (deduped)
  const mergedPostsMap = new Map<string, CommunityPost>();
  for (const p of posts) mergedPostsMap.set(p.id, p);
  for (const p of myAnonOwnPosts) mergedPostsMap.set(p.id, p);
  const allMergedPosts = Array.from(mergedPostsMap.values()).sort(
    (a, b) => (b.createdAt?.toMillis?.() ?? Date.now()) - (a.createdAt?.toMillis?.() ?? Date.now())
  );

  const blockedSet = new Set(privatePrefs?.blockedUserIds || []);
  const hiddenSet = new Set(privatePrefs?.hiddenPostIds || []);
  const unblockedPosts = allMergedPosts.filter(
    (p) => (p.authorId === 'anonymous' || !blockedSet.has(p.authorId)) && !hiddenSet.has(p.id)
  );
  const visiblePosts =
    section === 'all' ? unblockedPosts : unblockedPosts.filter((p) => p.section === section);
  const visibleComments = comments.filter(
    (c) => c.authorId === 'anonymous' || !blockedSet.has(c.authorId)
  );

  return (
    <div className="space-y-6">
      {/* Header + Charter */}
      <div className="bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold">{lang === 'ar' ? 'مجتمعنا' : 'Our Community'}</h1>
            <p className="text-sm text-[#6E6670] dark:text-[#C8BAC4]">
              {lang === 'ar'
                ? 'مساحة آمنة خاضعة للمراجعة، تحترم الخصوصية وتمنع كشف الهوية أو التشخيص الطبي غير المؤهل.'
                : 'A moderated, supportive community respecting anonymity and safety rules.'}
            </p>
          </div>
          <div className="flex items-center gap-2 bg-[#F8F3EF] dark:bg-[#19161A] p-1 rounded-xl border border-[#EAD8DC] dark:border-[#3A323B]">
            <button
              type="button"
              onClick={() => setViewMode('feed')}
              className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs font-semibold ${
                viewMode === 'feed' ? 'bg-[#633B52] text-white' : ''
              }`}
            >
              {lang === 'ar' ? 'النقاشات' : 'Discussions'}
            </button>
            <button
              type="button"
              onClick={() => setViewMode('groups')}
              className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs font-semibold ${
                viewMode === 'groups' ? 'bg-[#633B52] text-white' : ''
              }`}
            >
              {lang === 'ar' ? 'المجموعات واللقاءات' : 'Groups & Meetups'}
            </button>
          </div>
        </div>

        <div className="pt-3 border-t border-[#EAD8DC] dark:border-[#3A323B] text-xs text-[#6E6670] dark:text-[#C8BAC4] leading-relaxed">
          <strong className="text-[#343139] dark:text-[#F8F3EF]">
            {lang === 'ar' ? 'ميثاق الأمان:' : 'Community Rules:'}
          </strong>{' '}
          {lang === 'ar'
            ? 'يُمنع التنمر والإساءة، نشر بيانات شخصية أو صور وبيانات الأبناء، أو تقديم تشخيص نفسي ووصفات علاجية. المنشورات الجديدة تمر بالمراجعة لحماية الجميع.'
            : 'No abuse, bullying, personal info or children photos/details, and no unqualified medical/psychiatric diagnoses. New posts undergo safety review.'}
        </div>
      </div>

      {blockNotice && (
        <div className="p-3.5 rounded-2xl bg-[#879783]/15 border border-[#879783]/40 text-xs text-[#343139] dark:text-[#F8F3EF]">
          {blockNotice}
        </div>
      )}

      {safetyWarning && (
        <div className="p-5 rounded-2xl bg-[#B91C1C]/10 border border-[#B91C1C]/30 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-[#B91C1C] mt-0.5 shrink-0" />
            <p className="text-xs text-[#B91C1C] font-medium leading-relaxed">
              {lang === 'ar'
                ? 'نستشعر أنكِ تمرين بلحظة صعبة أو خطر الآن. حمايةً لكِ، نرجو التوجه فوراً لصفحة المساعدة العاجلة للوصول لدعم بشري متخصص.'
                : 'We detected signs of acute distress. Please open Urgent Help right away for direct human support.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveView('safety')}
            className="min-h-[40px] px-4 rounded-xl bg-[#B91C1C] text-white text-xs font-semibold"
          >
            {lang === 'ar' ? 'المساعدة العاجلة' : 'Urgent Help'}
          </button>
        </div>
      )}

      {viewMode === 'groups' ? (
        <div className="bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-4">
          <h2 className="text-lg font-bold">
            {lang === 'ar' ? 'المجموعات الموضوعية واللقاءات والأنشطة الجماعية' : 'Thematic Groups, Online Meetups & Activities'}
          </h2>
          {groups.length === 0 ? (
            <p className="text-sm text-[#6E6670] py-6">
              {lang === 'ar'
                ? 'لا توجد لقاءات أو مجموعات منشورة حالياً. يضيف مشرفو المجتمع اللقاءات الموثقة من لوحة الإدارة.'
                : 'No active groups or meetups are listed yet. Community Managers publish verified sessions from the Admin Dashboard.'}
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {groups.map((g) => {
                const safeUrl = g.meetingUrl ? sanitizeExternalUrl(g.meetingUrl) : null;
                return (
                  <div
                    key={g.id}
                    className="p-5 rounded-2xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] space-y-2.5"
                  >
                    <div className="flex items-center justify-between text-xs text-[#6E6670]">
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5" />
                        {g.type}
                      </span>
                      {g.scheduleText && (
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" />
                          {g.scheduleText}
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-bold">{lang === 'ar' ? g.titleAr : g.titleEn}</h3>
                    <p className="text-xs text-[#6E6670] dark:text-[#C8BAC4] leading-relaxed">
                      {lang === 'ar' ? g.descriptionAr : g.descriptionEn}
                    </p>
                    {safeUrl && (
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#633B52] dark:text-[#EAD8DC] pt-1"
                      >
                        <span>{lang === 'ar' ? 'رابط اللقاء / المجموعة' : 'Open Session Link'}</span>
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Create Post */}
          <form
            onSubmit={handleCreatePost}
            className="lg:col-span-5 bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-4 h-fit"
          >
            <h2 className="text-base font-bold">
              {lang === 'ar' ? 'مشاركة جديدة في المجتمع' : 'New Community Post'}
            </h2>
            <select
              value={newSection}
              onChange={(e) => setNewSection(e.target.value as CommunitySection)}
              className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-sm"
            >
              {SECTIONS.map((s) => (
                <option key={s.id} value={s.id}>
                  {lang === 'ar' ? s.ar : s.en}
                </option>
              ))}
            </select>

            <input
              type="text"
              required
              maxLength={180}
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder={lang === 'ar' ? 'عنوان المشاركة...' : 'Post title...'}
              className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-sm"
            />

            <textarea
              required
              rows={4}
              maxLength={3000}
              value={newBody}
              onChange={(e) => setNewBody(e.target.value)}
              placeholder={
                lang === 'ar'
                  ? 'شاركي تجربتكِ أو سؤالكِ دون ذكر أي بيانات شخصية أو أسماء أطفال...'
                  : 'Share your experience or question without personal details or child info...'
              }
              className="w-full p-3.5 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-sm"
            />

            <label className="flex items-center gap-2.5 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={isAnonymous}
                onChange={(e) => setIsAnonymous(e.target.checked)}
                className="w-4 h-4 accent-[#633B52]"
              />
              <span>
                {lang === 'ar'
                  ? 'نشر بهوية مجهولة (تُخفى هويتكِ عن العضوات)'
                  : 'Post anonymously (hides your name from members)'}
              </span>
            </label>

            {postFeedback && (
              <p className="text-xs text-[#633B52] dark:text-[#EAD8DC] leading-relaxed">{postFeedback}</p>
            )}

            <button
              type="submit"
              disabled={submittingPost}
              className="w-full min-h-[44px] rounded-xl bg-[#633B52] disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
            >
              <Send className="w-4 h-4" />
              <span>
                {submittingPost
                  ? lang === 'ar'
                    ? 'جاري الإرسال...'
                    : 'Submitting...'
                  : lang === 'ar'
                  ? 'إرسال المشاركة'
                  : 'Submit Post'}
              </span>
            </button>
          </form>

          {/* Feed */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center gap-2 overflow-x-auto pb-2">
              <button
                type="button"
                onClick={() => setSection('all')}
                className={`min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap ${
                  section === 'all' ? 'bg-[#633B52] text-white' : 'bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B]'
                }`}
              >
                {lang === 'ar' ? 'كل الأقسام' : 'All'}
              </button>
              {SECTIONS.map((s) => (
                <button
                  type="button"
                  key={s.id}
                  onClick={() => setSection(s.id)}
                  className={`min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap ${
                    section === s.id ? 'bg-[#633B52] text-white' : 'bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B]'
                  }`}
                >
                  {lang === 'ar' ? s.ar : s.en}
                </button>
              ))}
            </div>

            {!privatePrefsLoaded ? (
              <div className="bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-8 text-center text-sm text-[#6E6670]">
                {lang === 'ar' ? 'جاري تحميل تفضيلاتكِ وإعدادات الأمان...' : 'Loading privacy filters...'}
              </div>
            ) : visiblePosts.length === 0 ? (
              <div className="bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-8 text-center text-sm text-[#6E6670]">
                {lang === 'ar'
                  ? 'لا توجد منشورات معتمدة في هذا القسم بعد. كوني أول من يشارك تجربة حقيقية بأمان.'
                  : 'No approved posts in this section yet. Share the first grounded reflection.'}
              </div>
            ) : (
              <div className="space-y-4">
                {visiblePosts.map((post) => {
                  const secObj = SECTIONS.find((s) => s.id === post.section);
                  const isOwn = user?.uid === post.authorId || myAnonPostSet.has(post.id);
                  const canDelete = isOwn || role === 'admin' || role === 'moderator' || role === 'community_manager';
                  const isExpanded = expandedPostId === post.id;

                  return (
                    <article
                      key={post.id}
                      className="bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs text-[#6E6670]">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-[#343139] dark:text-[#F8F3EF]">
                            {post.isAnonymous
                              ? lang === 'ar'
                                ? 'عضوة مجهولة'
                                : 'Anonymous Member'
                              : post.authorDisplayName}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{secObj ? (lang === 'ar' ? secObj.ar : secObj.en) : post.section}</span>
                          {post.moderationStatus !== 'approved' && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#C9826B] font-semibold">
                                {post.moderationStatus === 'pending'
                                  ? lang === 'ar'
                                    ? 'قيد المراجعة'
                                    : 'Pending Review'
                                  : lang === 'ar'
                                  ? 'مرفوض'
                                  : 'Rejected'}
                              </span>
                            </>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          {!isOwn && post.authorId !== 'anonymous' && (
                            <button
                              type="button"
                              onClick={() => handleBlockAuthor(post.authorId)}
                              title={lang === 'ar' ? 'حظر هذا الحساب' : 'Block member'}
                              className="text-[#6E6670] hover:text-[#B91C1C]"
                            >
                              <UserX className="w-4 h-4" />
                            </button>
                          )}
                          {!isOwn && post.authorId === 'anonymous' && (
                            <button
                              type="button"
                              onClick={() => handleHidePost(post.id)}
                              title={lang === 'ar' ? 'إخفاء هذه المشاركة' : 'Hide this post'}
                              className="text-[#6E6670] hover:text-[#633B52]"
                            >
                              <EyeOff className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setReportTarget({ type: 'post', id: post.id, postId: post.id })}
                            title={lang === 'ar' ? 'إبلاغ' : 'Report'}
                            className="text-[#6E6670] hover:text-[#C9826B]"
                          >
                            <Flag className="w-4 h-4" />
                          </button>
                          {canDelete && (
                            <button
                              type="button"
                              disabled={deletingId === post.id}
                              onClick={() => handleDeletePost(post)}
                              className="text-[#6E6670] hover:text-[#B91C1C] disabled:opacity-50"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>

                      <h3 className="text-base font-bold">{post.title}</h3>
                      <p className="text-sm leading-relaxed whitespace-pre-line">{post.body}</p>

                      {post.moderationStatus === 'approved' && (
                        <div className="pt-3 border-t border-[#EAD8DC] dark:border-[#3A323B] flex items-center gap-4 text-xs">
                          <button
                            type="button"
                            disabled={togglingSupportId === post.id}
                            onClick={() => handleToggleSupport(post)}
                            className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] hover:text-[#633B52] font-medium disabled:opacity-50"
                          >
                            <HeartHandshake className="w-4 h-4" />
                            <span className="font-mono-nums">{post.supportCount}</span>
                            <span>{lang === 'ar' ? 'مساندة' : 'Support'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setExpandedPostId(isExpanded ? null : post.id)}
                            className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] font-medium"
                          >
                            <MessageSquare className="w-4 h-4" />
                            <span className="font-mono-nums">{post.commentsCount}</span>
                            <span>{lang === 'ar' ? 'تعليقات' : 'Comments'}</span>
                          </button>
                        </div>
                      )}

                      {isExpanded && (
                        <div className="pt-3 border-t border-[#EAD8DC] dark:border-[#3A323B] space-y-3">
                          {visibleComments.map((c) => {
                            const isCommentOwn = user?.uid === c.authorId || myAnonCommentSet.has(c.id);
                            const canDeleteComment =
                              isCommentOwn || role === 'admin' || role === 'moderator' || role === 'community_manager';
                            return (
                              <div
                                key={c.id}
                                className="p-3 rounded-2xl bg-[#F8F3EF] dark:bg-[#19161A] space-y-1 text-xs"
                              >
                                <div className="flex items-center justify-between">
                                  <span className="font-semibold">
                                    {c.isAnonymous
                                      ? lang === 'ar'
                                        ? 'عضوة مجهولة'
                                        : 'Anonymous Member'
                                      : c.authorDisplayName}
                                  </span>
                                  <div className="flex items-center gap-2">
                                    {!isCommentOwn && c.authorId !== 'anonymous' && (
                                      <button
                                        type="button"
                                        onClick={() => handleBlockAuthor(c.authorId)}
                                        title={lang === 'ar' ? 'حظر' : 'Block'}
                                        className="text-[#6E6670] hover:text-[#B91C1C]"
                                      >
                                        <UserX className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setReportTarget({ type: 'comment', id: c.id, postId: post.id })
                                      }
                                      className="text-[#6E6670] hover:text-[#C9826B]"
                                    >
                                      <Flag className="w-3.5 h-3.5" />
                                    </button>
                                    {canDeleteComment && (
                                      <button
                                        type="button"
                                        disabled={deletingId === c.id}
                                        onClick={() => handleDeleteComment(post.id, c.id)}
                                        className="text-[#6E6670] hover:text-[#B91C1C] disabled:opacity-50"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                  </div>
                                </div>
                                <p className="text-sm leading-relaxed">{c.body}</p>
                              </div>
                            );
                          })}

                          <form onSubmit={(e) => handleAddComment(e, post.id)} className="space-y-2">
                            <div className="flex gap-2">
                              <input
                                type="text"
                                required
                                maxLength={1500}
                                value={commentBody}
                                onChange={(e) => setCommentBody(e.target.value)}
                                placeholder={lang === 'ar' ? 'أضيفي تعليقاً داعماً ومحترماً...' : 'Add a respectful reply...'}
                                className="flex-1 min-h-[40px] px-3 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-xs"
                              />
                              <button
                                type="submit"
                                disabled={submittingComment}
                                className="min-h-[40px] px-4 rounded-xl bg-[#633B52] disabled:opacity-50 text-white text-xs font-semibold"
                              >
                                {submittingComment
                                  ? lang === 'ar'
                                    ? 'جاري...'
                                    : '...'
                                  : lang === 'ar'
                                  ? 'إرسال'
                                  : 'Reply'}
                              </button>
                            </div>
                            <label className="flex items-center gap-2 text-xs text-[#6E6670]">
                              <input
                                type="checkbox"
                                checked={commentAnon}
                                onChange={(e) => setCommentAnon(e.target.checked)}
                                className="accent-[#633B52]"
                              />
                              <span>{lang === 'ar' ? 'رد بهوية مجهولة' : 'Reply anonymously'}</span>
                            </label>
                          </form>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Report Modal */}
      {reportTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleSubmitReport}
            className="w-full max-w-md bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-4"
          >
            <h3 className="text-base font-bold">
              {lang === 'ar' ? 'إبلاغ للمراجعة والإشراف' : 'Submit Moderation Report'}
            </h3>
            <select
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              className="w-full min-h-[42px] px-3 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-sm"
            >
              <option value="abuse">{lang === 'ar' ? 'إساءة أو تنمر' : 'Abuse or bullying'}</option>
              <option value="pii_leak">{lang === 'ar' ? 'كشف بيانات شخصية أو صور أبناء' : 'Personal data / child privacy exposure'}</option>
              <option value="medical_advice">{lang === 'ar' ? 'تشخيص نفسي أو توصية علاجية غير مؤهلة' : 'Unqualified diagnosis or medical advice'}</option>
              <option value="other">{lang === 'ar' ? 'سبب آخر' : 'Other'}</option>
            </select>
            <textarea
              rows={3}
              maxLength={1000}
              value={reportDetails}
              onChange={(e) => setReportDetails(e.target.value)}
              placeholder={lang === 'ar' ? 'تفاصيل مختصرة تساعد فريق الإشراف...' : 'Brief details for moderators...'}
              className="w-full p-3 rounded-xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] text-sm"
            />
            {reportSent && (
              <p className="text-xs text-[#633B52]">{lang === 'ar' ? 'تم استلام البلاغ وسيُراجع.' : 'Report submitted.'}</p>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReportTarget(null)}
                className="min-h-[40px] px-4 rounded-xl border border-[#EAD8DC] dark:border-[#3A323B] text-xs"
              >
                {lang === 'ar' ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={submittingReport}
                className="min-h-[40px] px-4 rounded-xl bg-[#C9826B] disabled:opacity-50 text-white text-xs font-semibold"
              >
                {lang === 'ar' ? 'إرسال البلاغ' : 'Submit Report'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
