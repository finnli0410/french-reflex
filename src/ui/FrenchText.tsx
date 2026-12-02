import { accentInfo, type AccentInfo } from "../lib/accents";
import { useLocale } from "./Locale";

type Props = {
  text: string;
  onExplain: (info: AccentInfo) => void;
  active?: [number, number] | null;
};

export function FrenchText({ text, onExplain, active }: Props) {
  const { locale } = useLocale();
  const chars = [...text];
  return (
    <span className="french" lang="fr">
      {chars.map((char, index) => {
        const info = accentInfo(char, locale);
        const on = !!active && index >= active[0] && index < active[1];
        if (!info) {
          return (
            <span key={`${char}-${index}`} className={on ? "now" : undefined}>
              {char}
            </span>
          );
        }
        return (
          <button
            key={`${char}-${index}`}
            type="button"
            className={on ? "accent-mark now" : "accent-mark"}
            onClick={(event) => {
              event.stopPropagation();
              onExplain(info);
            }}
          >
            {char}
          </button>
        );
      })}
    </span>
  );
}
