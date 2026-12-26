import { motion, useInView } from 'motion/react';
import { useId, useRef, useState } from 'react';
import { moreTech, type Experience } from '@data/experience';
import { useLocale } from '@i18n/useLocale';
import { t } from '@i18n/utils';
import { withServerLocale } from '@i18n/withServerLocale';
import TechList from '@components/ui/TechList';

interface Props {
  experiences: Experience[];
}

const CARD_COLORS = ['#0ba95b', '#12b5e5', '#f38ba3', '#a189cc', '#f55a6e', '#fcba28'];
const PILL = 'rounded-full bg-[#0f0d0e]/15 px-2 py-0.5 text-xs font-medium text-[#0f0d0e]';
const EMOJIS = ['🚀', '⚡', '💼', '🔥', '🎯', '💡'];

function ExperienceCard({ exp, index }: { exp: Experience; index: number }) {
  const locale = useLocale();
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-50px' });
  const [expanded, setExpanded] = useState(false);
  const detailsId = useId();
  const color = CARD_COLORS[index % CARD_COLORS.length];
  const emoji = EMOJIS[index % EMOJIS.length];

  const allEntries = exp.subEntries ? exp.subEntries : [exp];

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 30 }}
      animate={isInView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.4, delay: index * 0.1 }}
      className="rounded-card p-6"
      style={{ backgroundColor: color }}
    >
      <div className="text-2xl">{emoji}</div>
      <p className="mt-2 text-xs font-bold uppercase tracking-wider" style={{ color: '#0f0d0e' }}>
        {exp.period[locale]}
      </p>
      <h3 className="mt-1 font-heading text-lg uppercase" style={{ color: '#0f0d0e' }}>
        {exp.company}
      </h3>
      <p className="text-sm font-medium" style={{ color: '#0f0d0e' }}>
        {exp.role[locale]}
      </p>
      {exp.summary[locale] && (
        <p className="mt-2 max-w-prose text-sm" style={{ color: '#0f0d0e' }}>
          {exp.summary[locale]}
        </p>
      )}

      {/* Results and main technologies stay on the card face; the details toggle keeps the bullets and the rest */}
      {allEntries.some((e) => e.impact) && (
        <ul className="mt-3 space-y-2">
          {allEntries.filter((e) => e.impact).map((entry) => (
            <li key={entry.company} className="text-sm font-semibold" style={{ color: '#0f0d0e' }}>
              {exp.subEntries && <span className="uppercase">{entry.company.replace('AmbevTech - ', '')}: </span>}
              {entry.impact![locale]}
              <TechList items={entry.stack} kind="main" locale={locale} className="mt-1 flex flex-wrap gap-1" itemClassName={PILL} />
            </li>
          ))}
        </ul>
      )}

      {!allEntries.some((e) => e.impact) && (
        <TechList items={exp.stack} kind="main" locale={locale} className="mt-3 flex flex-wrap gap-1" itemClassName={PILL} />
      )}

      {allEntries.some((e) => e.bullets[locale].length > 0) && (
        <button
          type="button"
          onClick={() => setExpanded(!expanded)}
          aria-expanded={expanded}
          aria-controls={detailsId}
          className="-mx-2 mt-1 inline-flex min-h-11 items-center px-2 text-xs font-bold uppercase tracking-wider underline md:mt-3 md:min-h-0"
          style={{ color: '#0f0d0e' }}
        >
          {expanded ? `▲ ${t('experience.collapse', locale)}` : `▼ ${t('experience.details', locale)}`}
        </button>
      )}

      {expanded && (
        <div id={detailsId}>
          {allEntries.map((entry, i) => (
            <div key={i} className={exp.subEntries ? 'mt-3 border-l-2 border-[#0f0d0e]/20 pl-3' : 'mt-2'}>
              {exp.subEntries && (
                <>
                  <p className="text-xs font-bold uppercase" style={{ color: '#0f0d0e' }}>
                    {entry.period[locale]}
                  </p>
                  <p className="text-sm font-bold" style={{ color: '#0f0d0e' }}>
                    {entry.company.replace('AmbevTech - ', '')}
                  </p>
                  <p className="text-xs" style={{ color: '#0f0d0e' }}>{entry.role[locale]}</p>
                </>
              )}
              {entry.bullets[locale].length > 0 && (
                <ul className="mt-2 max-w-prose space-y-1">
                  {entry.bullets[locale].map((bullet, j) => (
                    <li key={j} className="text-sm" style={{ color: '#0f0d0e' }}>
                      → {bullet}
                    </li>
                  ))}
                </ul>
              )}
              <TechList items={moreTech(entry)} kind="more" locale={locale} className="mt-2 flex flex-wrap gap-1" itemClassName={PILL} />
            </div>
          ))}
        </div>
      )}
    </motion.div>
  );
}

function ArcadeExperience({ experiences }: Props) {
  return (
    <div className="flex flex-col gap-4">
      {experiences.map((exp, i) => (
        <ExperienceCard key={i} exp={exp} index={i} />
      ))}
    </div>
  );
}

export default withServerLocale(ArcadeExperience);
