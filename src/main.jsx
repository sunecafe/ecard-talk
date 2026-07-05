import React, { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Search, Volume2, VolumeX, Settings, Pencil, Plus, X, Trash2, Camera, Lock, Unlock } from "lucide-react";
import "./style.css";

const STORAGE_KEY = "ecard-talk-v02";
const PAGE_SIZE = 6;

const SAMPLE_CARDS = [
  { id: "1", label: "ごはん", speak: "ごはん たべたい", image: null, emoji: "🍚" },
  { id: "2", label: "みかん", speak: "みかん たべたい", image: null, emoji: "🍊" },
  { id: "3", label: "どーなつ", speak: "どーなつ たべたい", image: null, emoji: "🍩" },
  { id: "4", label: "おふろ", speak: "おふろ はいりたい", image: null, emoji: "🛁" },
  { id: "5", label: "といれ", speak: "といれ いきたい", image: null, emoji: "🚽" },
  { id: "6", label: "じゅーす", speak: "じゅーす のみたい", image: null, emoji: "🧃" },
  { id: "7", label: "ねる", speak: "ねむいです", image: null, emoji: "🌙" },
  { id: "8", label: "いたい", speak: "いたいです", image: null, emoji: "🤕" },
  { id: "9", label: "いや", speak: "いやです", image: null, emoji: "🙅" },
  { id: "10", label: "もっと", speak: "もっと ほしい", image: null, emoji: "➕" },
  { id: "11", label: "おしまい", speak: "おしまいです", image: null, emoji: "✅" },
  { id: "12", label: "あそぶ", speak: "あそびたい", image: null, emoji: "🧸" },
];

function chunkCards(cards) {
  const chunks = [];
  for (let i = 0; i < cards.length; i += PAGE_SIZE) chunks.push(cards.slice(i, i + PAGE_SIZE));
  return chunks.length ? chunks : [[]];
}

function compressImage(file, maxWidth = 800, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function App() {
  const [cards, setCards] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : SAMPLE_CARDS;
    } catch {
      return SAMPLE_CARDS;
    }
  });
  const [selectedId, setSelectedId] = useState(null);
  const [voiceOn, setVoiceOn] = useState(true);
  const [adultMode, setAdultMode] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [settingOpen, setSettingOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [page, setPage] = useState(0);
  const scrollerRef = useRef(null);

  const pages = useMemo(() => chunkCards(cards), [cards]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cards));
  }, [cards]);

  const speak = (text) => {
    if (!voiceOn) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "ja-JP";
      u.rate = 0.92;
      u.pitch = 1.05;
      speechSynthesis.speak(u);
    } catch {}
  };

  const tapCard = (card) => {
    setSelectedId(card.id);
    speak(card.speak || card.label);
  };

  const deleteCard = (id) => {
    setCards(prev => prev.filter(c => c.id !== id));
    if (selectedId === id) setSelectedId(null);
  };

  const handleScroll = () => {
    const el = scrollerRef.current;
    if (!el) return;
    setPage(Math.round(el.scrollTop / el.clientHeight));
  };

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">えカードトーク</div>

        <button className="centerBtn" onClick={() => alert("絵カードセンターは今後追加予定です")}>
          <Search size={24} />
          <span>絵カードセンター</span>
        </button>

        {!adultMode && (
          <div className="tools">
            <button className="toolBtn" onClick={() => setVoiceOn(v => !v)}>
              {voiceOn ? <Volume2 size={30} /> : <VolumeX size={30} />}
              <span>{voiceOn ? "音声ON" : "音声OFF"}</span>
            </button>
            <button className="toolBtn" onClick={() => setSettingOpen(true)}>
              <Settings size={30} />
              <span>設定</span>
            </button>
            <button className={`toolBtn ${editMode ? "active" : ""}`} onClick={() => setEditMode(v => !v)}>
              <Pencil size={30} />
              <span>編集</span>
            </button>
          </div>
        )}

        {adultMode && (
          <button className="adultUnlock" onClick={() => setAdultMode(false)}>
            <Unlock size={20} />
            大人モード解除
          </button>
        )}
      </header>

      <main ref={scrollerRef} onScroll={handleScroll} className="cardScroller">
        {pages.map((group, idx) => (
          <section className="page" key={idx}>
            <div className="grid">
              {group.map(card => (
                <Card
                  key={card.id}
                  card={card}
                  selected={selectedId === card.id}
                  editMode={editMode && !adultMode}
                  onTap={() => tapCard(card)}
                  onDelete={() => deleteCard(card.id)}
                />
              ))}
              {editMode && !adultMode && idx === pages.length - 1 && group.length < PAGE_SIZE && (
                <button className="addCardInGrid" onClick={() => setAddOpen(true)}>
                  <Plus size={42} />
                  <span>カードを追加</span>
                </button>
              )}
            </div>
          </section>
        ))}
        {editMode && !adultMode && pages[pages.length - 1]?.length === PAGE_SIZE && (
          <section className="page">
            <div className="grid">
              <button className="addCardInGrid" onClick={() => setAddOpen(true)}>
                <Plus size={42} />
                <span>カードを追加</span>
              </button>
            </div>
          </section>
        )}
      </main>

      <footer className="bottomInfo">
        <div>{new Date().toLocaleString("ja-JP", { dateStyle: "medium", timeStyle: "short" })}</div>
        <div className="dots">
          {pages.map((_, i) => <span key={i} className={i === page ? "dot activeDot" : "dot"} />)}
        </div>
      </footer>

      {settingOpen && (
        <SettingsPanel
          voiceOn={voiceOn}
          setVoiceOn={setVoiceOn}
          setAdultMode={setAdultMode}
          onClose={() => setSettingOpen(false)}
        />
      )}

      {addOpen && (
        <AddCardModal
          onClose={() => setAddOpen(false)}
          onSave={(card) => {
            setCards(prev => [...prev, { ...card, id: String(Date.now()) }]);
            setAddOpen(false);
          }}
        />
      )}
    </div>
  );
}

function Card({ card, selected, editMode, onTap, onDelete }) {
  return (
    <div className={`cardWrap ${selected ? "selectedWrap" : ""}`}>
      <button className="card" onClick={onTap}>
        <div className="cardLabel">{card.label}</div>
        <div className="pictureBox">
          {card.image ? (
            <img src={card.image} alt={card.label} />
          ) : (
            <div className="emojiPic">{card.emoji || "🖼️"}</div>
          )}
        </div>
      </button>
      {editMode && (
        <button className="deleteBtn" onClick={onDelete}>
          <Trash2 size={18} />
        </button>
      )}
    </div>
  );
}

function SettingsPanel({ voiceOn, setVoiceOn, setAdultMode, onClose }) {
  return (
    <div className="modalBg">
      <div className="settingsPanel">
        <div className="modalHead">
          <h2>設定</h2>
          <button onClick={onClose}><X size={22} /></button>
        </div>

        <button className="settingRow" onClick={() => setVoiceOn(!voiceOn)}>
          {voiceOn ? <Volume2 /> : <VolumeX />}
          <div>
            <b>音声</b>
            <p>{voiceOn ? "カードを押すと読み上げます" : "読み上げません"}</p>
          </div>
          <span>{voiceOn ? "ON" : "OFF"}</span>
        </button>

        <button className="settingRow" onClick={() => { setAdultMode(true); onClose(); }}>
          <Lock />
          <div>
            <b>大人モードを隠す</b>
            <p>設定・編集ボタンを隠して、子どもが触りにくくします</p>
          </div>
          <span>開始</span>
        </button>
      </div>
    </div>
  );
}

function AddCardModal({ onClose, onSave }) {
  const [label, setLabel] = useState("");
  const [speak, setSpeak] = useState("");
  const [emoji, setEmoji] = useState("🍚");
  const [image, setImage] = useState(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);

  const save = () => {
    const cleanLabel = label.trim();
    if (!cleanLabel) return;
    onSave({
      label: cleanLabel,
      speak: speak.trim() || cleanLabel,
      image,
      emoji: image ? null : emoji,
    });
  };

  const pickImage = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      setImage(await compressImage(file));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modalBg">
      <div className="addPanel">
        <div className="modalHead">
          <h2>カード作成</h2>
          <button onClick={onClose}><X size={22} /></button>
        </div>

        <input ref={fileRef} type="file" accept="image/*" capture="environment" hidden onChange={pickImage} />

        <button className="photoPick" onClick={() => fileRef.current?.click()}>
          {image ? <img src={image} alt="preview" /> : (
            <>
              <Camera size={34} />
              <span>{busy ? "読み込み中…" : "写真を撮る / 選ぶ"}</span>
            </>
          )}
        </button>

        {!image && (
          <div className="emojiSelect">
            {["🍚","🍊","🍩","🛁","🚽","🧃","🌙","🤕","🙅","➕","✅","🧸","🚗","👕","👟","📺"].map(e => (
              <button key={e} className={emoji === e ? "emojiActive" : ""} onClick={() => setEmoji(e)}>{e}</button>
            ))}
          </div>
        )}

        <label>表示する文字</label>
        <input value={label} onChange={e => setLabel(e.target.value)} placeholder="例：ごはん" />

        <label>読み上げる言葉</label>
        <input value={speak} onChange={e => setSpeak(e.target.value)} placeholder="例：ごはん たべたい" />

        <button className="saveBtn" onClick={save} disabled={!label.trim()}>
          カードを作る
        </button>
      </div>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
