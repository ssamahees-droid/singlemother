import React from 'react';
import { ShieldCheck, X } from 'lucide-react';
import type { Language } from '../types';

export const PrivacyPolicyModal: React.FC<{
  open: boolean;
  onClose: () => void;
  lang: Language;
}> = ({ open, onClose, lang }) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'ar' ? 'سياسة الخصوصية وحماية البيانات' : 'Privacy & Data Protection Policy'}
    >
      <div className="w-full max-w-2xl max-h-[85vh] overflow-y-auto bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 sm:p-8 space-y-5 text-[#343139] dark:text-[#F8F3EF]">
        <div className="flex items-start justify-between gap-4 border-b border-[#EAD8DC] dark:border-[#3A323B] pb-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-[#633B52] dark:text-[#EAD8DC] shrink-0" />
            <h2 className="text-lg font-bold">
              {lang === 'ar'
                ? 'سياسة الخصوصية وحماية البيانات — SINGLE MOTHER'
                : 'Privacy & Data Protection Policy — SINGLE MOTHER'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={lang === 'ar' ? 'إغلاق' : 'Close'}
            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl border border-[#EAD8DC] dark:border-[#3A323B]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-4 text-xs sm:text-sm leading-relaxed text-[#6E6670] dark:text-[#C8BAC4]">
          <section className="space-y-1">
            <h3 className="text-sm font-bold text-[#343139] dark:text-[#F8F3EF]">
              {lang === 'ar' ? '1. سرية المساحات الشخصية والمالية' : '1. Strict Private Workspace Isolation'}
            </h3>
            <p>
              {lang === 'ar'
                ? 'يومياتكِ في "دفتر أنا"، سجل مشاعركِ، محكمة الأفكار، تفريغ الذهن، مهامكِ، بيانات أبنائكِ التنظيمية، وسجلاتكِ المالية محفوظة في مسارات معزولة باسم حسابكِ فقط، ولا يمكن لأي عضوة أو مشرفة أو مديرة نظام الاطلاع عليها.'
                : 'Your private journal, emotion logs, CBT records, brain dumps, planner tasks, child organizer notes, and financial entries are strictly isolated to your authenticated user ID. Neither community members nor platform admins can read them.'}
            </p>
          </section>

          <section className="space-y-1">
            <h3 className="text-sm font-bold text-[#343139] dark:text-[#F8F3EF]">
              {lang === 'ar' ? '2. تقليل جمع البيانات وحماية الأبناء' : '2. Data Minimization & Child Privacy'}
            </h3>
            <p>
              {lang === 'ar'
                ? 'لا نطلب صور أطفال أو أرقام هويات أو عناوين سكن أو بيانات بنكية. في تنظيم احتياجات الأبناء نكتفي بلقب مختصر وفئة عمرية فقط.'
                : 'We never request children’s photos, ID numbers, home addresses, or bank credentials. Child organizer profiles use only a nickname and general age group.'}
            </p>
          </section>

          <section className="space-y-1">
            <h3 className="text-sm font-bold text-[#343139] dark:text-[#F8F3EF]">
              {lang === 'ar' ? '3. النشر المجهول في المجتمع' : '3. Anonymous Community Participation'}
            </h3>
            <p>
              {lang === 'ar'
                ? 'عند اختيار "النشر بهوية مجهولة"، يُخفى اسمكِ الظاهر عن العضوات في المنشورات والتعليقات. يُحتفظ بالمعرّف التقني داخلياً فقط لتمكينكِ من التعديل والحذف، ولمنع إساءة الاستخدام أو كشف الهوية.'
                : 'When posting anonymously, your display name is hidden from other members. Your technical UID stays protected internally only to let you edit/delete your posts and enforce safety moderation.'}
            </p>
          </section>

          <section className="space-y-1">
            <h3 className="text-sm font-bold text-[#343139] dark:text-[#F8F3EF]">
              {lang === 'ar' ? '4. معالجة الذكاء الاصطناعي بموافقة مستقلة' : '4. Separate Opt-In AI Processing Consent'}
            </h3>
            <p>
              {lang === 'ar'
                ? 'لا تُرسل أي بيانات إلى المساعد الذكي تلقائياً. عند تفعيلكِ موافقة المساعد الذكي، تُعالج فقط الرسالة التي تكتبينها وقت الطلب عبر الخادم الآمن دون كشف مفاتيح API، ويمكنكِ إيقاف هذه الموافقة في أي وقت من حسابكِ.'
                : 'No personal data is ever sent to AI automatically. Only when you explicitly enable AI consent is the prompt you submit processed via our secure server endpoint. You can revoke consent anytime in Account Settings.'}
            </p>
          </section>

          <section className="space-y-1">
            <h3 className="text-sm font-bold text-[#343139] dark:text-[#F8F3EF]">
              {lang === 'ar' ? '5. حقوقكِ في التصدير والحذف والحدود الطبية' : '5. Export, Deletion & Non-Medical Notice'}
            </h3>
            <p>
              {lang === 'ar'
                ? 'يمكنكِ تصدير جميع بياناتكِ بصيغة JSON أو حذف حسابكِ نهائياً في أي وقت من صفحة "حسابي". المنصة أداة دعم وتنظيم ولا تقدم تشخيصاً طبياً أو خدمات طوارئ.'
                : 'You can export all your personal data as JSON or permanently delete your account anytime from Account Settings. This platform is a support and organization tool, not a medical or emergency service.'}
            </p>
          </section>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] px-6 rounded-xl bg-[#633B52] text-white text-xs font-semibold"
          >
            {lang === 'ar' ? 'فهمت' : 'Got It'}
          </button>
        </div>
      </div>
    </div>
  );
};
