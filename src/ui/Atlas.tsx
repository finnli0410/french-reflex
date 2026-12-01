import { useState } from "react";
import { ACCENT_GUIDE } from "../lib/accents";
import { PAIRS } from "../lib/nasal";
import { ATLAS_SOUNDS, NASAL_FEEL, NASAL_RULE_SHORT, NASAL_SPELLING_RULE, REST_POSE, R_FEEL, soundFor, UN_NOTE } from "../lib/sounds";
import { speakFrench, SPEECH_RATE, SLOW_RATE } from "../lib/speech";
import { MouthDiagram } from "./MouthDiagram";

type Props = {
  voiceURI: string | null;
  onBack: () => void;
};

export function Atlas({ voiceURI, onBack }: Props) {
  const [soundId, setSoundId] = useState("y");
  const [playKey, setPlayKey] = useState(1);
  const sound = soundFor(soundId) ?? ATLAS_SOUNDS[0];

  const choose = (id: string) => {
    const next = soundFor(id);
    setSoundId(id);
    setPlayKey((value) => value + 1);
    if (next?.example) speakFrench(next.example, SPEECH_RATE, voiceURI);
  };

  const groups = [
    { title: "母音", items: ATLAS_SOUNDS.filter((item) => item.group === "vowel") },
    { title: "鼻音", items: ATLAS_SOUNDS.filter((item) => item.group === "nasal") },
    { title: "要注意的子音", items: ATLAS_SOUNDS.filter((item) => item.group === "consonant") },
    { title: "放鬆與開口", items: [REST_POSE, soundFor("a")].filter((item): item is NonNullable<typeof item> => !!item) },
  ];

  return (
    <div className="screen atlas">
      <header className="top slim">
        <button type="button" className="icon-button" onClick={onBack}>返回</button>
        <h1>發音圖鑑</h1>
      </header>
      <p className="lede">點一個音，看嘴怎麼動，聽一個短例子。</p>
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
        <p className="tip">{sound.tip}</p>
        {sound.nasal ? <p className="rule">{NASAL_RULE_SHORT}</p> : null}
        {sound.id === "ʁ" ? <p className="rule">{R_FEEL}</p> : null}
        <div className="audio-row">
          <button type="button" className="audio" onClick={() => { setPlayKey((value) => value + 1); speakFrench(sound.example, SPEECH_RATE, voiceURI); }}>
            {sound.example}
          </button>
          <button type="button" className="audio" onClick={() => speakFrench(sound.example, SLOW_RATE, voiceURI)}>慢速</button>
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
        <h2>什麼時候是鼻音</h2>
        <p>{NASAL_RULE_SHORT}</p>
        <p>{NASAL_SPELLING_RULE}</p>
        <p>{UN_NOTE}</p>
        <p>{NASAL_FEEL}</p>
        <p>{R_FEEL}</p>
      </section>
      <section className="guide">
        <h2>鼻音對比</h2>
        {PAIRS.map((pair) => (
          <div key={pair.id} className="pair-row">
            <button type="button" className="choice" onClick={() => { setSoundId(pair.nasal.pose); setPlayKey((value) => value + 1); speakFrench(pair.nasal.word, SPEECH_RATE, voiceURI); }}>
              <b lang="fr">{pair.nasal.word}</b>
              <span>鼻音</span>
            </button>
            <button type="button" className="choice" onClick={() => { setSoundId(pair.oral.pose); setPlayKey((value) => value + 1); speakFrench(pair.oral.word, SPEECH_RATE, voiceURI); }}>
              <b lang="fr">{pair.oral.word}</b>
              <span>不是鼻音</span>
            </button>
            <p>{pair.note}</p>
          </div>
        ))}
      </section>
      <section className="guide">
        <h2>重音符號</h2>
        {ACCENT_GUIDE.map((item) => (
          <p key={item.title}><strong>{item.title}</strong> {item.text}</p>
        ))}
      </section>
    </div>
  );
}
