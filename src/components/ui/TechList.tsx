import { t, type Locale } from '@i18n/utils';

interface Props {
  items: string[];
  /** `main` is always in view; `more` waits behind a role's details. */
  kind: 'main' | 'more';
  locale: Locale;
  className: string;
  itemClassName?: string;
}

/** Technology names as a labelled list, dressed by the world that shows it. Nothing to list, nothing printed. */
export default function TechList({ items, kind, locale, className, itemClassName }: Props) {
  if (items.length === 0) return null;
  const mark = kind === 'main' ? { 'data-stack': '' } : { 'data-stack-more': '' };
  return (
    <ul className={className} aria-label={t(`stack.${kind}`, locale)} {...mark}>
      {items.map((name) => (
        <li key={name} className={itemClassName}>
          {name}
        </li>
      ))}
    </ul>
  );
}
