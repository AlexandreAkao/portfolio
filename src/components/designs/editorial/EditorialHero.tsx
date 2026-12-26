import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import { useLocale } from '@i18n/useLocale';
import { t } from '@i18n/utils';
import SocialLinks from '@components/ui/SocialLinks';
import CurrentCompanies from '@components/ui/CurrentCompanies';
import KeepWords from '@components/ui/KeepWords';
import DesignInvite from '@components/ui/DesignInvite';
import { cvUrls } from '@data/social';
import { heroStack } from '@data/skills';
import ErrorBoundary from '@components/ui/ErrorBoundary';
import HeroFallback from '@components/ui/HeroFallback';
import { withServerLocale } from '@i18n/withServerLocale';
import TechList from '@components/ui/TechList';

function EditorialHeroInner() {
  const locale = useLocale();
  const name = t('hero.name', locale);
  const title = t('hero.title', locale);
  const ref = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start start', 'end start'],
  });

  const nameY = useTransform(scrollYProgress, [0, 1], [0, -80]);
  const subtitleY = useTransform(scrollYProgress, [0, 1], [0, -40]);

  const words = name.split(' ');

  return (
    <div ref={ref} className="relative flex min-h-screen items-center overflow-hidden max-sm:pt-4">
      {/* Watermark number */}
      <span className="pointer-events-none absolute right-6 top-1/2 -translate-y-1/2 select-none text-[clamp(10rem,25vw,18rem)] font-bold leading-none text-text/4 hidden sm:block md:right-12"
        style={{ fontFamily: 'var(--font-heading)' }}
      >
        01
      </span>

      <div className="relative z-10 mx-auto w-full max-w-6xl px-6 md:px-12">
        <motion.h1
          style={{ y: nameY, fontFamily: 'var(--font-heading)' }}
          className="mb-6 text-[clamp(2.5rem,14vw,9rem)] md:text-[clamp(2.5rem,10vw,9rem)] font-bold leading-[0.9] tracking-tight"
        >
          {words.map((word, i) => (
            <motion.span
              key={i}
              initial={{ opacity: 0, y: 60 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.15 + i * 0.15 }}
              className="inline-block text-text"
            >
              {word}
            </motion.span>
          )).flatMap((span, i) => (i ? [' ', span] : [span]))}
        </motion.h1>

        <motion.div style={{ y: subtitleY }}>
          <div className="flex items-center gap-4">
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.8, delay: 0.15 }}
              className="h-0.75 w-16 origin-left bg-accent md:w-24"
            />
            <motion.h2
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.15 }}
              className="text-lg text-text-secondary md:text-xl"
              style={{ fontFamily: 'var(--font-body)' }}
            >
              <KeepWords text={title} />
            </motion.h2>
          </div>
          {/* From 640px, indented to the role's first letter: the rule (w-16 / md:w-24) plus the 1rem gap */}
          <motion.p
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="mt-2 text-sm text-text-secondary sm:pl-20 md:pl-28 md:text-base"
            style={{ fontFamily: 'var(--font-body)' }}
          >
            <CurrentCompanies locale={locale} companyClassName="font-medium text-text" />
          </motion.p>
        </motion.div>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.25 }}
          className="mt-6 sm:mt-8 max-w-lg text-base leading-relaxed text-text-secondary"
          style={{ fontFamily: 'var(--font-body)' }}
        >
          {t('hero.tagline', locale)}
        </motion.p>

        {/* On the narrowest phones the actions come first, so the CV stays on the first screen */}
        <div className="mt-4 flex flex-col gap-8 max-[374px]:mt-8 max-[374px]:flex-col-reverse max-[374px]:gap-6 sm:gap-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.28 }}
          >
            <TechList
              items={heroStack}
              kind="main"
              locale={locale}
              className="flex max-w-lg flex-wrap gap-x-4 gap-y-2"
              itemClassName="border-b border-text-secondary/30 pb-0.5 text-sm font-medium text-text"
            />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="flex flex-wrap gap-4"
          >
            <a
              href="#experience"
              className="border-2 border-text px-5 py-3 text-sm font-semibold uppercase tracking-wider text-text transition-colors hover:border-accent hover:bg-accent hover:text-on-accent sm:px-8"
              style={{ fontFamily: 'var(--font-body)' }}
            >
              {t('hero.cta.work', locale)}
            </a>
            <a
              href={cvUrls[locale]}
              download
              className="border-2 border-accent px-5 py-3 text-sm font-semibold uppercase tracking-wider text-accent transition-colors hover:bg-accent hover:text-on-accent sm:px-8"
              style={{ fontFamily: 'var(--font-body)' }}
            >
              {t('hero.cta.cv', locale)}
            </a>
          </motion.div>
        </div>

        <SocialLinks delay={0.4} className="mt-8" />
        <DesignInvite world="editorial" locale={locale} delay={0.5} className="mt-6" />
      </div>
    </div>
  );
}

function EditorialHero() {
  return (
    <ErrorBoundary fallback={<HeroFallback />}>
      <EditorialHeroInner />
    </ErrorBoundary>
  );
}

export default withServerLocale(EditorialHero);
