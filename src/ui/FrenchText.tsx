import { accentInfo, type AccentInfo } from "../lib/accents";

type Props = {
  text: string;
  onExplain: (info: AccentInfo) => void;
};

const SPLIT = /([éèêëàâùûüôîïçÉÈÊËÀÂÙÛÜÔÎÏÇ'’])/u;

export function FrenchText({ text, onExplain }: Props) {
  const parts = text.split(SPLIT);
  return (
    <span className="french" lang="fr">
      {parts.map((part, index) => {
        const info = part.length === 1 ? accentInfo(part) : null;
        if (!info) return <span key={`${part}-${index}`}>{part}</span>;
        return (
          <button
            key={`${part}-${index}`}
            type="button"
            className="accent-mark"
            onClick={(event) => {
              event.stopPropagation();
              onExplain(info);
            }}
          >
            {part}
          </button>
        );
      })}
    </span>
  );
}
