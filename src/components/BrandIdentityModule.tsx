import React, { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  HeartHandshake,
  CalendarDays,
  HeartPulse,
  Compass,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import {
  BrandEmblem,
  BrandLogoLockup,
  BrandPatternSvg,
  buildAvatarSvgString,
  buildPatternSvgString,
  buildPrimaryLogoSvgString,
  triggerPngDownload,
  triggerSvgDownload,
} from './BrandMark';
import brandStationeryImg from '../assets/images/brand_editorial_stationery_1795693228309.jpg';
import brandPortraitImg from '../assets/images/brand_editorial_portrait_1795693229359.jpg';
import studioAvatarImg from '../assets/images/single_mother_avatar_1795693739562.jpg';

const BRAND_COLORS = [
  {
    name: 'Deep Berry',
    nameAr: 'التوتي العميق',
    hex: '#633B52',
    role: 'Primary Brand Color',
    roleAr: 'اللون الرئيسي للهوية',
    meaning: 'Confidence, identity, depth, and quiet strength.',
    meaningAr: 'الثقة، الهوية المستقلة، العمق، والقوة الهادئة.',
    lightText: true,
  },
  {
    name: 'Soft Terracotta',
    nameAr: 'التراكوتا الناعم',
    hex: '#C9826B',
    role: 'Accent Color',
    roleAr: 'اللون التفاعلي والتمييزي',
    meaning: 'Warmth, vitality, and human connection.',
    meaningAr: 'الدفء، الطاقة الحية، والتواصل الإنساني.',
    lightText: true,
  },
  {
    name: 'Sage Green',
    nameAr: 'الأخضر المريمي',
    hex: '#879783',
    role: 'Secondary Color',
    roleAr: 'اللون الثانوي',
    meaning: 'Balance, renewal, grounded growth, and calm.',
    meaningAr: 'التوازن، التجدد، النمو المتزن، والهدوء.',
    lightText: true,
  },
  {
    name: 'Dusty Rose',
    nameAr: 'الوردي الترابي الهادئ',
    hex: '#EAD8DC',
    role: 'Soft Supporting Color',
    roleAr: 'لون الدعم اللطيف',
    meaning: 'Compassion, dignity, and emotional warmth without excess.',
    meaningAr: 'الاحتواء، اللطف الإنساني، والدفء العاطفي دون مبالغة.',
    lightText: false,
  },
  {
    name: 'Warm Ivory',
    nameAr: 'العاجي الدافئ',
    hex: '#F8F3EF',
    role: 'Main Background Canvas',
    roleAr: 'لون الخلفية الرئيسي',
    meaning: 'Clean, breathable, welcoming visual environment.',
    meaningAr: 'مساحة بصرية نقية، مريحة للعين، ومرحّبة.',
    lightText: false,
  },
  {
    name: 'Charcoal',
    nameAr: 'الفحمي الداكن',
    hex: '#343139',
    role: 'Main Typography Color',
    roleAr: 'لون النصوص الأساسي',
    meaning: 'Editorial clarity, crisp readability, and composed authority.',
    meaningAr: 'وضوح القراءة، التباين المريح، والاتزان.',
    lightText: true,
  },
] as const;

export const BrandIdentityModule: React.FC = () => {
  const { lang } = useApp();
  const [copiedHex, setCopiedHex] = useState<string | null>(null);
  const [avatarSurface, setAvatarSurface] = useState<'master' | 'ivory' | 'berry'>('master');
  const [patternSurface, setPatternSurface] = useState<'ivory' | 'rose' | 'berry'>('ivory');
  const [sampleEnergy, setSampleEnergy] = useState<'low' | 'medium' | 'steady'>('medium');
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});

  const copyHex = (hex: string) => {
    navigator.clipboard?.writeText(hex).catch(() => {});
    setCopiedHex(hex);
    setTimeout(() => setCopiedHex(null), 1600);
  };

  const isAr = lang === 'ar';

  return (
    <div className="space-y-10 text-[#343139] dark:text-[#F8F3EF]">
      {/* Studio Presentation Header & Editorial Showcase */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-[#F8F3EF] dark:bg-[#231E24] brand-paper border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-7 lg:p-10 flex flex-col justify-between gap-8">
          <div className="space-y-4">
            <p className="text-xs font-semibold tracking-widest uppercase text-[#633B52] dark:text-[#EAD8DC]">
              {isAr ? 'دليل الهوية البصرية الكامل' : 'Visual Brand Identity System'}
            </p>
            <h1
              className="text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold leading-tight text-[#343139] dark:text-[#F8F3EF]"
              style={{ textWrap: 'balance' }}
            >
              {isAr
                ? 'هوية SINGLE MOTHER — القوة الهادئة، الاستقلال، وبداية متزنة'
                : 'SINGLE MOTHER — Strength without harshness, warmth without sentimentality.'}
            </h1>
            <p className="text-sm sm:text-base text-[#343139]/80 dark:text-[#EAD8DC]/80 leading-relaxed max-w-2xl">
              {isAr
                ? 'نظام بصري معاصر يعبّر عن الاستقلال والكرامة والاحتواء دون شفقة؛ يجمع بين عمق التوتي، دفء التراكوتا، توازن الأخضر المريمي، وصفاء العاجي الدافئ.'
                : 'An editorial, empowering visual architecture uniting Deep Berry confidence, Soft Terracotta warmth, and Sage Green renewal across emblem, typography, social touchpoints, and digital product surfaces.'}
            </p>
          </div>

          <div className="pt-5 border-t border-[#343139]/10 dark:border-[#F8F3EF]/10 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => triggerSvgDownload('single-mother-primary-logo.svg', buildPrimaryLogoSvgString('ivory'))}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#633B52] hover:bg-[#533044] text-[#F8F3EF] text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span>{isAr ? 'تحميل الشعار الأساسي SVG' : 'Download Primary Logo SVG'}</span>
            </button>
            <button
              type="button"
              onClick={() => triggerPngDownload('single-mother-avatar-1024.png', buildAvatarSvgString(1024, false), 1024)}
              className="min-h-[44px] px-5 py-2.5 rounded-xl border border-[#633B52]/35 dark:border-[#EAD8DC]/35 text-[#633B52] dark:text-[#EAD8DC] hover:bg-[#633B52]/8 text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span>{isAr ? 'تحميل صورة الملف الشخصي 1:1 PNG' : 'Download 1:1 Avatar PNG'}</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-3xl overflow-hidden border border-[#EAD8DC] dark:border-[#3A323B] bg-[#EAD8DC]/40 dark:bg-[#231E24] relative min-h-[280px]">
          {!imgErrors.stationery ? (
            <img
              src={brandStationeryImg}
              alt="SINGLE MOTHER editorial stationery and natural materials"
              referrerPolicy="no-referrer"
              onError={() => setImgErrors((p) => ({ ...p, stationery: true }))}
              className="w-full h-full object-cover lg:h-full"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center p-8 bg-[#F8F3EF]">
              <BrandLogoLockup variant="primary" surface="ivory" />
            </div>
          )}
        </div>
      </section>

      {/* 01. Primary Logo & 02. Secondary Logo Variation */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#EAD8DC] dark:border-[#3A323B] pb-3">
          <h2 className="text-lg font-bold">
            {isAr ? '01. الشعار الأساسي والتنويعات الثانوية' : '01 & 02. Primary Logo & Secondary Variations'}
          </h2>
          <span className="text-xs text-[#343139]/70 dark:text-[#EAD8DC]/70">
            {isAr ? 'قوسان عضويان لحماية مفتوحة مع برعم متجدد في المركز' : 'Twin protective organic arcs + central botanical sprout'}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* 1. Primary Logo */}
          <div className="lg:col-span-7 bg-[#F8F3EF] brand-paper border border-[#EAD8DC] rounded-3xl p-8 sm:p-12 flex flex-col justify-between gap-8 text-[#343139]">
            <div className="flex items-center justify-between text-xs text-[#343139]/65">
              <span>{isAr ? '01. الشعار الرئيسي — Warm Ivory' : '01. Primary Lockup — Warm Ivory Canvas'}</span>
              <button
                type="button"
                onClick={() => triggerSvgDownload('single-mother-primary-ivory.svg', buildPrimaryLogoSvgString('ivory'))}
                className="inline-flex items-center gap-1.5 font-semibold text-[#633B52] hover:underline"
              >
                <Download className="w-3.5 h-3.5" />
                <span>SVG</span>
              </button>
            </div>

            <div className="py-6 flex items-center justify-center">
              <BrandLogoLockup variant="primary" surface="ivory" />
            </div>

            <p className="text-xs text-[#343139]/75 leading-relaxed max-w-lg">
              {isAr
                ? 'الاسم المكتوب بالضبط SINGLE MOTHER بخط معاصر متوازن بدون أي شعار فرعي إضافي، يرتكز على دائرة مفتوحة غير مغلقة ترمز للاحتواء دون تبعية، والبرعم يرمز للنمو وبداية متجددة.'
                : 'Exact wordmark SINGLE MOTHER in refined geometric sans-serif with open-circle protective geometry and a central botanical sprout symbolizing dignity, resilience, and renewal.'}
            </p>
          </div>

          {/* 2. Secondary Variations */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            <div className="flex-1 bg-[#633B52] rounded-3xl p-8 flex flex-col justify-between gap-6 text-[#F8F3EF]">
              <div className="flex items-center justify-between text-xs text-[#EAD8DC]">
                <span>{isAr ? '02. التنويع الثانوي — خلفية توتية' : '02. Secondary Reversed Lockup'}</span>
                <button
                  type="button"
                  onClick={() => triggerSvgDownload('single-mother-primary-berry.svg', buildPrimaryLogoSvgString('berry'))}
                  className="inline-flex items-center gap-1.5 font-semibold text-[#F8F3EF] hover:underline"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>SVG</span>
                </button>
              </div>
              <div className="py-4 flex items-center justify-center">
                <BrandLogoLockup variant="secondary" surface="berry" />
              </div>
            </div>

            <div className="flex-1 bg-[#EAD8DC]/45 dark:bg-[#2A232B] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-8 flex flex-col justify-between gap-6">
              <span className="text-xs text-[#343139]/70 dark:text-[#EAD8DC]/75">
                {isAr ? 'التنويع الأفقي للترويسات والمنصة' : '02b. Compact Horizontal Lockup'}
              </span>
              <div className="py-3 flex items-center justify-center bg-[#F8F3EF] rounded-2xl p-5 border border-[#EAD8DC]">
                <BrandLogoLockup variant="secondary" surface="ivory" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 03. Standalone 1:1 Profile Avatar + 06. Social Profile Crop + 08. App Icon */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#EAD8DC] dark:border-[#3A323B] pb-3">
          <h2 className="text-lg font-bold">
            {isAr
              ? '03 & 06 & 08. أيقونة البروفايل 1:1 وتطبيقات السوشيال ميديا وأيقونة التطبيق'
              : '03, 06 & 08. Standalone 1:1 Profile Avatar, Social Crop & App Icon'}
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setAvatarSurface('master')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                avatarSurface === 'master'
                  ? 'bg-[#633B52] text-[#F8F3EF]'
                  : 'bg-[#F8F3EF] dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B]'
              }`}
            >
              {isAr ? 'الإصدار الرسمي 1:1' : 'Studio Master 1:1'}
            </button>
            <button
              type="button"
              onClick={() => setAvatarSurface('ivory')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                avatarSurface === 'ivory'
                  ? 'bg-[#633B52] text-[#F8F3EF]'
                  : 'bg-[#F8F3EF] dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B]'
              }`}
            >
              Warm Ivory
            </button>
            <button
              type="button"
              onClick={() => setAvatarSurface('berry')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                avatarSurface === 'berry'
                  ? 'bg-[#633B52] text-[#F8F3EF]'
                  : 'bg-[#F8F3EF] dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B]'
              }`}
            >
              Deep Berry
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* 3. Standalone Profile Avatar (1:1 Square) */}
          <div className="bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 flex flex-col justify-between gap-5">
            <div className="flex items-center justify-between text-xs text-[#343139]/70 dark:text-[#EAD8DC]/75">
              <span>{isAr ? '03. أيقونة البروفايل (1:1)' : '03. Standalone Avatar (1:1)'}</span>
              {avatarSurface === 'master' ? (
                <a
                  href={studioAvatarImg}
                  download="single-mother-profile-1x1.jpg"
                  className="font-semibold text-[#633B52] dark:text-[#EAD8DC] hover:underline inline-flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>JPG</span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => triggerPngDownload('single-mother-avatar-1024.png', buildAvatarSvgString(1024, false), 1024)}
                  className="font-semibold text-[#633B52] dark:text-[#EAD8DC] hover:underline inline-flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>PNG</span>
                </button>
              )}
            </div>
            <div className="flex items-center justify-center py-2">
              {avatarSurface === 'master' && !imgErrors.studioAvatar ? (
                <img
                  src={studioAvatarImg}
                  alt="SINGLE MOTHER official 1:1 square profile picture"
                  referrerPolicy="no-referrer"
                  onError={() => setImgErrors((p) => ({ ...p, studioAvatar: true }))}
                  className="w-48 h-48 aspect-square object-cover border border-[#EAD8DC]"
                />
              ) : (
                <div
                  className={`w-48 h-48 aspect-square flex items-center justify-center border border-[#EAD8DC] ${
                    avatarSurface === 'berry' ? 'bg-[#633B52]' : 'bg-[#F8F3EF]'
                  }`}
                >
                  <BrandEmblem size={136} surface={avatarSurface === 'berry' ? 'berry' : 'ivory'} />
                </div>
              )}
            </div>
            <p className="text-xs text-[#343139]/75 dark:text-[#EAD8DC]/75 leading-relaxed">
              {isAr
                ? 'تصميم مربع متمركز عالي التباين يركّز على الرمز فقط ليبقى واضحاً فورياً عند تصغيره.'
                : '1:1 centered high-contrast emblem with generous Warm Ivory breathing room for crisp circular cropping.'}
            </p>
          </div>

          {/* 6. Social Media Profile Picture Application (Circular Crop Test) */}
          <div className="bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 flex flex-col justify-between gap-5">
            <span className="text-xs text-[#343139]/70 dark:text-[#EAD8DC]/75">
              {isAr ? '06. تطبيق صورة الحساب الدائرية' : '06. Social Circular Profile Application'}
            </span>

            <div className="space-y-4">
              {/* Simulated Social Header */}
              <div className="p-4 rounded-2xl bg-[#F8F3EF] border border-[#EAD8DC] flex items-center gap-3.5 text-[#343139]">
                {!imgErrors.studioAvatar ? (
                  <img
                    src={studioAvatarImg}
                    alt="SINGLE MOTHER circular profile preview"
                    referrerPolicy="no-referrer"
                    onError={() => setImgErrors((p) => ({ ...p, studioAvatar: true }))}
                    className="w-16 h-16 rounded-full object-cover border border-[#EAD8DC] shrink-0"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-full bg-[#633B52] flex items-center justify-center shrink-0">
                    <BrandEmblem size={44} surface="berry" />
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-sm font-semibold tracking-[0.14em] truncate" dir="ltr">
                    SINGLE MOTHER
                  </p>
                  <p className="text-xs text-[#343139]/70 truncate" dir="ltr">
                    @singlemother.community
                  </p>
                </div>
              </div>

              {/* Tiny Circular Feed Avatars (40px & 32px) */}
              <div className="p-4 rounded-2xl bg-[#343139] text-[#F8F3EF] flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  {!imgErrors.studioAvatar ? (
                    <img
                      src={studioAvatarImg}
                      alt="SINGLE MOTHER tiny circular avatar"
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 rounded-full object-cover border border-[#EAD8DC]/40 shrink-0"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-[#633B52] border border-[#EAD8DC]/30 flex items-center justify-center shrink-0">
                      <BrandEmblem size={28} surface="berry" />
                    </div>
                  )}
                  <div className="w-8 h-8 rounded-full bg-[#633B52] flex items-center justify-center shrink-0">
                    <BrandEmblem size={22} surface="berry" />
                  </div>
                </div>
                <span className="text-xs text-[#EAD8DC]">
                  {isAr ? 'وضوح كامل عند 32px و40px' : 'Legible at 32px & 40px crop'}
                </span>
              </div>
            </div>

            <p className="text-xs text-[#343139]/75 dark:text-[#EAD8DC]/75 leading-relaxed">
              {isAr
                ? 'اختبار القَص الدائري على الخلفيات الفاتحة والداكنة دون قصّ حواف القوسين.'
                : 'Circular crop stress-tested across light and dark feeds with generous protective margin.'}
            </p>
          </div>

          {/* 8. App Icon Design */}
          <div className="bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 flex flex-col justify-between gap-5">
            <div className="flex items-center justify-between text-xs text-[#343139]/70 dark:text-[#EAD8DC]/75">
              <span>{isAr ? '08. تصميم أيقونة التطبيق (iOS / Android)' : '08. App Icon Design'}</span>
              <button
                type="button"
                onClick={() => triggerPngDownload('single-mother-app-icon-512.png', buildAvatarSvgString(512, true), 512)}
                className="font-semibold text-[#633B52] dark:text-[#EAD8DC] hover:underline inline-flex items-center gap-1"
              >
                <Download className="w-3.5 h-3.5" />
                <span>512px</span>
              </button>
            </div>

            <div className="flex items-center justify-center gap-6 py-4">
              <div className="flex flex-col items-center gap-2">
                <div className="w-28 h-28 rounded-[26px] bg-[#633B52] flex items-center justify-center shadow-sm">
                  <BrandEmblem size={76} surface="berry" />
                </div>
                <span className="text-[11px] font-medium text-[#343139]/75 dark:text-[#EAD8DC]/75">
                  iOS / PWA
                </span>
              </div>
              <div className="flex flex-col items-center gap-2">
                <div className="w-24 h-24 rounded-full bg-[#F8F3EF] border border-[#EAD8DC] flex items-center justify-center">
                  <BrandEmblem size={64} surface="ivory" />
                </div>
                <span className="text-[11px] font-medium text-[#343139]/75 dark:text-[#EAD8DC]/75">
                  Android Adaptive
                </span>
              </div>
            </div>

            <p className="text-xs text-[#343139]/75 dark:text-[#EAD8DC]/75 leading-relaxed">
              {isAr
                ? 'مفعّلة فعلياً كأيقونة تثبيت تطبيق PWA الحالية على iOS وAndroid.'
                : 'Installed live as the active PWA home-screen icon across iOS and Android.'}
            </p>
          </div>
        </div>
      </section>

      {/* 04. Exact Color Palette with HEX Codes */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#EAD8DC] dark:border-[#3A323B] pb-3">
          <h2 className="text-lg font-bold">
            {isAr ? '04. لوحة الألوان الرسمية وأكواد HEX' : '04. Official Color Palette & HEX Specifications'}
          </h2>
          <span className="text-xs text-[#343139]/70 dark:text-[#EAD8DC]/70">
            {isAr ? 'اضغطي على أي كود لنسخه' : 'Click any swatch to copy HEX'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {BRAND_COLORS.map((c) => {
            const copied = copiedHex === c.hex;
            return (
              <button
                type="button"
                key={c.hex}
                onClick={() => copyHex(c.hex)}
                className="text-start bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl overflow-hidden hover:border-[#633B52] transition-colors flex flex-col"
              >
                <div
                  className="h-28 w-full p-5 flex items-end justify-between"
                  style={{ backgroundColor: c.hex }}
                >
                  <span
                    className={`font-mono-nums text-sm font-semibold ${
                      c.lightText ? 'text-[#F8F3EF]' : 'text-[#343139]'
                    }`}
                  >
                    {c.hex}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-medium ${
                      c.lightText ? 'text-[#F8F3EF]/90' : 'text-[#343139]/80'
                    }`}
                  >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? (isAr ? 'تم النسخ' : 'Copied') : isAr ? 'نسخ' : 'Copy'}</span>
                  </span>
                </div>
                <div className="p-5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold">{isAr ? c.nameAr : c.name}</h3>
                    <span className="text-xs text-[#633B52] dark:text-[#C9826B] font-medium">
                      {isAr ? c.roleAr : c.role}
                    </span>
                  </div>
                  <p className="text-xs text-[#343139]/75 dark:text-[#EAD8DC]/75 leading-relaxed">
                    {isAr ? c.meaningAr : c.meaning}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 05. Typography Pairing */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#EAD8DC] dark:border-[#3A323B] pb-3">
          <h2 className="text-lg font-bold">
            {isAr ? '05. ثنائي الخطوط والهرمية الطباعية' : '05. Typography Pairing & Editorial Hierarchy'}
          </h2>
          <span className="text-xs text-[#343139]/70 dark:text-[#EAD8DC]/70">
            Plus Jakarta Sans · Cormorant Garamond · Cairo
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 bg-[#F8F3EF] brand-paper border border-[#EAD8DC] rounded-3xl p-7 space-y-5 text-[#343139]">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-[#633B52]">
                {isAr ? 'خط الشعار والواجهة: Plus Jakarta Sans' : 'Wordmark & UI Sans: Plus Jakarta Sans'}
              </p>
              <p className="text-2xl sm:text-3xl font-semibold tracking-[0.18em] uppercase" dir="ltr">
                SINGLE MOTHER
              </p>
            </div>
            <p className="text-sm leading-relaxed text-[#343139]/80" dir="ltr">
              ABCDEFGHIJKLMNOPQRSTUVWXYZ · abcdefghijklmnopqrstuvwxyz · 0123456789
            </p>
            <div className="pt-4 border-t border-[#343139]/10 space-y-1" dir="rtl">
              <p className="text-xs font-semibold text-[#633B52]">
                {isAr ? 'المرافق العربي الواضح: Cairo' : 'Arabic Companion Face: Cairo'}
              </p>
              <p className="text-lg font-semibold">
                القوة الهادئة، الاحتواء دون شفقة، وحياة يمكن إعادة تنظيمها.
              </p>
            </div>
          </div>

          <div className="lg:col-span-6 bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-7 flex flex-col justify-between gap-5">
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#879783]">
                {isAr ? 'خط العناوين التحريرية: Cormorant Garamond' : 'Editorial Serif Accent: Cormorant Garamond'}
              </p>
              <p className="font-editorial text-3xl sm:text-4xl italic font-medium leading-snug" dir="ltr">
                Strength without harshness. A new chapter built on your own terms.
              </p>
            </div>
            <p className="text-xs text-[#343139]/75 dark:text-[#EAD8DC]/75 leading-relaxed">
              {isAr
                ? 'يجمع التناغم بين الخط الهندسي المعاصر للشعار والواجهة، وخط تحريري دافئ للاقتباسات والمنشورات المجتمعية، مع وضوح تام للعربية.'
                : 'Balanced pairing of clean geometric sans-serif for the wordmark and daily UI legibility with a refined editorial serif for storytelling and social essays.'}
            </p>
          </div>
        </div>
      </section>

      {/* 07. Social Media Post Sample & 09. Branded App Interface Elements */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#EAD8DC] dark:border-[#3A323B] pb-3">
          <h2 className="text-lg font-bold">
            {isAr
              ? '07 & 09. نموذج منشور سوشيال ميديا وتطبيق الهوية على واجهة التطبيق'
              : '07 & 09. Social Media Post Sample & Branded App Interface Elements'}
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* 7. Social Media Post Design Sample */}
          <div className="lg:col-span-6 bg-[#F8F3EF] brand-paper border border-[#EAD8DC] rounded-3xl p-6 sm:p-8 flex flex-col justify-between gap-6 text-[#343139]">
            <div className="flex items-center justify-between text-xs text-[#343139]/70">
              <span>{isAr ? '07. نموذج منشور إنستغرام / مجتمع (4:5)' : '07. Editorial Social Post Sample'}</span>
              <span>SINGLE MOTHER</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-stretch bg-white border border-[#EAD8DC] rounded-2xl overflow-hidden">
              <div className="sm:col-span-5 min-h-[240px] bg-[#EAD8DC]/35">
                {!imgErrors.portrait ? (
                  <img
                    src={brandPortraitImg}
                    alt="Independent woman in warm natural light"
                    referrerPolicy="no-referrer"
                    onError={() => setImgErrors((p) => ({ ...p, portrait: true }))}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center p-6">
                    <BrandEmblem size={64} surface="ivory" />
                  </div>
                )}
              </div>

              <div className="sm:col-span-7 p-6 flex flex-col justify-between gap-5 bg-[#F8F3EF]">
                <div className="space-y-3" dir="ltr">
                  <p className="text-[11px] font-semibold tracking-[0.18em] uppercase text-[#C9826B]">
                    NEW BEGINNING · COMMUNITY
                  </p>
                  <h3 className="font-editorial text-2xl font-semibold leading-tight text-[#343139]">
                    You are not holding things together from fragility. You are building a life with clarity.
                  </h3>
                </div>
                <div className="pt-4 border-t border-[#EAD8DC] flex items-center justify-between">
                  <BrandLogoLockup variant="secondary" surface="ivory" className="scale-90 origin-left" />
                </div>
              </div>
            </div>
          </div>

          {/* 9. Example of Branded App Interface Elements */}
          <div className="lg:col-span-6 bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-3xl p-6 sm:p-8 flex flex-col justify-between gap-5">
            <div className="flex items-center justify-between text-xs text-[#343139]/70 dark:text-[#EAD8DC]/75">
              <span>{isAr ? '09. عناصر واجهة التطبيق بالهوية الرسمية' : '09. Branded App UI Elements'}</span>
              <span>Warm Ivory · Deep Berry · Terracotta · Sage</span>
            </div>

            {/* Interactive Mini UI Frame */}
            <div className="rounded-2xl bg-[#F8F3EF] border border-[#EAD8DC] p-5 space-y-4 text-[#343139]">
              <div className="flex items-center justify-between gap-3">
                <BrandLogoLockup variant="secondary" surface="ivory" />
                <span className="text-xs font-semibold text-[#633B52]">
                  {isAr ? 'يومي وحياتي' : 'Today'}
                </span>
              </div>

              {/* Energy Selector Pill-Free Segmented Bar */}
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-[#343139]/75">
                  {isAr ? 'مستوى طاقتكِ الآن' : 'Current energy pace'}
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {(['low', 'medium', 'steady'] as const).map((lvl) => (
                    <button
                      type="button"
                      key={lvl}
                      onClick={() => setSampleEnergy(lvl)}
                      className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold transition-colors ${
                        sampleEnergy === lvl
                          ? 'bg-[#633B52] text-[#F8F3EF]'
                          : 'bg-white border border-[#EAD8DC] text-[#343139]'
                      }`}
                    >
                      {lvl === 'low'
                        ? isAr
                          ? 'منخفضة'
                          : 'Low'
                        : lvl === 'medium'
                        ? isAr
                          ? 'متوسطة'
                          : 'Balanced'
                        : isAr
                        ? 'ثابتة'
                        : 'Steady'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Sample Action Card + Buttons */}
              <div className="p-4 rounded-2xl bg-white border border-[#EAD8DC] flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="text-xs font-semibold text-[#879783]">
                    {isAr ? 'خطوة واحدة واضحة' : 'One grounded anchor'}
                  </p>
                  <p className="text-sm font-semibold">
                    {sampleEnergy === 'low'
                      ? isAr
                        ? 'تخفيف المهام غير الضرورية اليوم'
                        : 'Keep only one essential priority'
                      : isAr
                      ? '15 دقيقة لتنظيم ميزانية الأسبوع'
                      : '15-minute calm weekly reset'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSampleEnergy(sampleEnergy === 'steady' ? 'low' : 'steady')}
                  className="min-h-[38px] px-4 rounded-xl bg-[#C9826B] hover:bg-[#B8715B] text-[#F8F3EF] text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{isAr ? 'بدء الخطوة' : 'Start Step'}</span>
                </button>
              </div>

              {/* Mini Bottom Nav Sample */}
              <div className="pt-3 border-t border-[#EAD8DC] grid grid-cols-4 gap-2 text-center text-[11px] font-semibold">
                <div className="flex flex-col items-center gap-1 text-[#633B52]">
                  <HeartPulse className="w-4 h-4" />
                  <span>{isAr ? 'مساحتي' : 'Inner'}</span>
                </div>
                <div className="flex flex-col items-center gap-1 text-[#343139]/65">
                  <CalendarDays className="w-4 h-4" />
                  <span>{isAr ? 'يومي' : 'Life'}</span>
                </div>
                <div className="flex flex-col items-center gap-1 text-[#343139]/65">
                  <Compass className="w-4 h-4" />
                  <span>{isAr ? 'أنا' : 'Beyond'}</span>
                </div>
                <div className="flex flex-col items-center gap-1 text-[#C9826B]">
                  <HeartHandshake className="w-4 h-4" />
                  <span>{isAr ? 'الأمان' : 'Safety'}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 10. Simple Brand Pattern Inspired by the Logo */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EAD8DC] dark:border-[#3A323B] pb-3">
          <div>
            <h2 className="text-lg font-bold">
              {isAr ? '10. النمط البصري المستوحى من الشعار' : '10. Signature Brand Pattern'}
            </h2>
            <p className="text-xs text-[#343139]/70 dark:text-[#EAD8DC]/70">
              {isAr
                ? 'تكرار هندسي عضوي مستمد من القوسين المفتوحين والبرعم للاستخدام في الأغطية والبطاقات والخلفيات.'
                : 'Minimal seamless pattern derived from the open protective arcs and botanical sprout.'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {(['ivory', 'rose', 'berry'] as const).map((mode) => (
              <button
                type="button"
                key={mode}
                onClick={() => setPatternSurface(mode)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                  patternSurface === mode
                    ? 'bg-[#633B52] text-[#F8F3EF]'
                    : 'bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B]'
                }`}
              >
                {mode === 'ivory' ? 'Warm Ivory' : mode === 'rose' ? 'Dusty Rose' : 'Deep Berry'}
              </button>
            ))}
            <button
              type="button"
              onClick={() => triggerSvgDownload('single-mother-pattern.svg', buildPatternSvgString())}
              className="px-3 py-1.5 rounded-lg border border-[#633B52]/35 text-[#633B52] dark:text-[#EAD8DC] text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>SVG</span>
            </button>
          </div>
        </div>

        <div className="rounded-3xl overflow-hidden border border-[#EAD8DC] dark:border-[#3A323B] h-56 sm:h-64">
          {patternSurface === 'ivory' && (
            <BrandPatternSvg bg="#F8F3EF" strokeA="#633B52" strokeB="#C9826B" leaf="#879783" />
          )}
          {patternSurface === 'rose' && (
            <BrandPatternSvg bg="#EAD8DC" strokeA="#633B52" strokeB="#C9826B" leaf="#879783" />
          )}
          {patternSurface === 'berry' && (
            <BrandPatternSvg bg="#633B52" strokeA="#F8F3EF" strokeB="#C9826B" leaf="#879783" />
          )}
        </div>
      </section>
    </div>
  );
};
