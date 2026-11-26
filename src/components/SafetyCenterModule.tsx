import React, { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { AlertTriangle, PhoneCall, ShieldCheck } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { db } from '../lib/firebase';
import type { SafetyResource } from '../types';

export const SafetyCenterModule: React.FC = () => {
  const { lang } = useApp();
  const [resources, setResources] = useState<SafetyResource[]>([]);

  useEffect(() => {
    const q = query(collection(db, 'safety_resources'), where('isActive', '==', true));
    return onSnapshot(
      q,
      (snap) => setResources(snap.docs.map((d) => ({ id: d.id, ...d.data() } as SafetyResource))),
      () => setResources([])
    );
  }, []);

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="bg-white dark:bg-[#231E24] border border-[#B91C1C]/30 rounded-3xl p-6 lg:p-8 space-y-4">
        <div className="flex items-start gap-3 text-[#B91C1C]">
          <AlertTriangle className="w-6 h-6 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h1 className="text-2xl font-bold">
              {lang === 'ar' ? 'صفحة المساعدة العاجلة والأمان' : 'Urgent Help & Safety Center'}
            </h1>
            <p className="text-sm text-[#343139] dark:text-[#F8F3EF] leading-relaxed">
              {lang === 'ar'
                ? 'تنبيه مهم: منصة Single Mother ليست خدمة طوارئ طبية أو أمنية. إذا كنتِ أنتِ أو أحد أبنائكِ في خطر فوري، أو تراودكِ أفكار لإيذاء النفس، يرجى التواصل فوراً مع خدمات الطوارئ المحلية في بلدكِ أو التوجه لأقرب مستشفى طوارئ.'
                : 'Important notice: Single Mother is not an emergency dispatch service. If you or your children are in immediate danger, or you are having thoughts of self-harm, please contact local emergency services or go to the nearest emergency room right away.'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3">
          <div className="p-4 rounded-2xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] space-y-2">
            <h2 className="text-sm font-bold flex items-center gap-2">
              <PhoneCall className="w-4 h-4 text-[#B91C1C]" />
              <span>{lang === 'ar' ? 'خطوات فورية للسلامة الآن' : 'Immediate Safety Steps'}</span>
            </h2>
            <ul className="space-y-1.5 text-xs text-[#6E6670] dark:text-[#C8BAC4] leading-relaxed">
              <li>• {lang === 'ar' ? 'اتصلي برقم الطوارئ الوطني في بلدكِ (مثل 112 أو 911 أو رقم النجدة/الإسعاف المحلي).' : 'Call your national emergency number (e.g., 112, 911, or local ambulance/police).'}</li>
              <li>• {lang === 'ar' ? 'انتقلي لمكان آمن أو تواصلي فوراً مع شخص موثوق للبقاء معكِ أو مع الأطفال.' : 'Move to a safe physical space or call a trusted person to stay with you or your children.'}</li>
              <li>• {lang === 'ar' ? 'أبعدي أي أدوات قد تسبب أذى، وركّزي على التنفس البطيء وشرب الماء.' : 'Put distance between yourself and anything unsafe, focus on slow breathing and water.'}</li>
            </ul>
          </div>

          <div className="p-4 rounded-2xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] space-y-2">
            <h2 className="text-sm font-bold flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#633B52]" />
              <span>{lang === 'ar' ? 'مبادئ الأمان لدينا' : 'How We Handle Safety'}</span>
            </h2>
            <p className="text-xs text-[#6E6670] dark:text-[#C8BAC4] leading-relaxed">
              {lang === 'ar'
                ? 'لا ننشر أرقاماً غير موثقة أو عشوائية. جميع خطوط الدعم الإضافية المعروضة أدناه يتم التحقق منها وتحديثها من قِبل إدارة المنصة.'
                : 'We never publish unverified phone numbers. Regional helplines listed below are verified and maintained by platform administrators.'}
            </p>
          </div>
        </div>
      </div>

      {/* Admin-Verified Regional Safety Resources */}
      <div className="bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 space-y-4">
        <h2 className="text-base font-bold">
          {lang === 'ar' ? 'جهات الدعم المتخصصة والموثّقة' : 'Verified Support Organizations & Helplines'}
        </h2>
        {resources.length === 0 ? (
          <p className="text-xs text-[#6E6670] leading-relaxed">
            {lang === 'ar'
              ? 'لم يتم إدراج جهات إقليمية إضافية بعد من لوحة الإدارة. في حالات الطوارئ يرجى استخدام رقم الطوارئ الرسمي المحلي في بلدكِ.'
              : 'No regional directory entries have been added by admins yet. In any emergency, please dial your official local emergency number.'}
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {resources.map((res) => (
              <div
                key={res.id}
                className="p-4 rounded-2xl bg-[#F8F3EF] dark:bg-[#19161A] border border-[#EAD8DC] dark:border-[#3A323B] space-y-1.5"
              >
                <p className="text-xs font-semibold text-[#633B52] dark:text-[#EAD8DC]">{res.country}</p>
                <h3 className="text-sm font-bold">{res.organizationName}</h3>
                <p className="text-sm font-mono-nums font-semibold">{res.contactInfo}</p>
                <p className="text-xs text-[#6E6670] dark:text-[#C8BAC4]">
                  {lang === 'ar' ? res.descriptionAr : res.descriptionEn}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
