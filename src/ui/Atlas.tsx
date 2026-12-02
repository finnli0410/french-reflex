import { useState } from "react";
import { accentGuide } from "../lib/accents";
import { PAIRS } from "../lib/nasal";
import { ATLAS_SOUNDS, nasalLines, REST_POSE, soundFor } from "../lib/sounds";
import { TIP_EN } from "../lib/tipEn";
import { speakFrench, SPEECH_RATE, SLOW_RATE } from "../lib/speech";
import { LanguageToggle, useCopy, useLocale } from "./Locale";
import { MouthDiagram } from "./MouthDiagram";

type Props = {
  voiceURI: string | null;
  onBack: () => void;
};

export function Atlas({ voiceURI, onBack }: Props) {
  const [soundId, setSoundId] = useState("y");
  const [playKey, setPlayKey] = useState(1);
  const { locale } = useLocale();
  const t = useCopy();
  const lines = nasalLines(locale);
  const sound = soundFor(soundId) ?? ATLAS_SOUNDS[0];
  const tip = locale === "en" ? TIP_EN[sound.id] ?? sound.tip : sound.tip;

  const choose = (id: string) => {
    const next = soundFor(id);
    setSoundId(id);
    setPlayKey((value) => value + 1);
    if (next?.example) speakFrench(next.example, SPEECH_RATE, voiceURI);
  };

  const groups = [
    { title: t.vowels, items: ATLAS_SOUNDS.filter((item) => item.group === "vowel") },
    { title: t.nasals, items: ATLAS_SOUNDS.filter((item) => item.group === "nasal") },
    { title: t.consonants, items: ATLAS_SOUNDS.filter((item) => item.group === "consonant") },
    { title: t.restGroup, items: [REST_POSE, soundFor("a")].filter((item): item is NonNullable<typeof item> => !!item) },
  ];

  return (
    <div className="screen atlas">
      <header className="top slim">
        <button type="button" className="icon-button" onClick={onBack}>{t.back}</button>
        <h1>{t.atlasTitle}</h1>
        <LanguageToggle />
      </header>
      <p className="lede">{t.atlasLede}</p>
      <section className="stage solo">
        <MouthDiagram
          poseId={sound.id}
          playKey={playKey}
          onReplay={() => {
            setPlayKey((value) => value + 1);
            if (sound.example) speakFrench(sound.example, SPEECH_RATE, voiceURI);
          }}
        />
        <p className="ipa">[{sound.symbol}]</p>
        <p className="tip">{tip}</p>
        {sound.nasal ? <p className="rule">{lines.short}</p> : null}
        {sound.id === "ʁ" ? <p className="rule">{lines.r}</p> : null}
        <div className="audio-row">
          <button type="button" className="audio" onClick={() => { setPlayKey((value) => value + 1); speakFrench(sound.example, SPEECH_RATE, voiceURI); }}>
            {sound.example}
          </button>
          <button type="button" className="audio" onClick={() => speakFrench(sound.example, SLOW_RATE, voiceURI)}>{t.slowReplay}</button>
        </div>
      </section>
      {groups.map((group) => (
        <section key={group.title}>
          <h2>{group.title}</h2>
          <div className="chips">
            {group.items.map((item) => (
              <button
                key={item.id}
                type="button"
                data-sound={item.id}
                className={item.id === sound.id ? "chip on" : "chip"}
                onClick={() => choose(item.id)}
              >
                {item.symbol}
              </button>
            ))}
          </div>
        </section>
      ))}
      <section className="guide">
        <h2>{t.whenNasal}</h2>
        <p>{lines.short}</p>
        <p>{lines.spelling}</p>
        <p>{lines.un}</p>
        <p>{lines.feel}</p>
        <p>{lines.r}</p>
      </section>
      <section className="guide">
        <h2>{t.nasalPairs}</h2>
        {PAIRS.map((pair) => (
          <div key={pair.id} className="pair-row">
            <button type="button" className="choice" onClick={() => { setSoundId(pair.nasal.pose); setPlayKey((value) => value + 1); speakFrench(pair.nasal.word, SPEECH_RATE, voiceURI); }}>
              <b lang="fr">{pair.nasal.word}</b>
              <span>{t.nasalWord}</span>
            </button>
            <button type="button" className="choice" onClick={() => { setSoundId(pair.oral.pose); setPlayKey((value) => value + 1); speakFrench(pair.oral.word, SPEECH_RATE, voiceURI); }}>
              <b lang="fr">{pair.oral.word}</b>
              <span>{t.notNasal}</span>
            </button>
            <p>{locale === "en" ? pair.noteEn : pair.note}</p>
          </div>
        ))}
      </section>
      <section className="guide">
        <h2>{t.accentsTitle}</h2>
        {accentGuide(locale).map((item) => (
          <p key={item.title}><strong>{item.title}</strong> {item.text}</p>
        ))}
      </section>
    </div>
  );
}
