"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Archivo_Black, Space_Mono } from "next/font/google";

const displayFont = Archivo_Black({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-bp-display",
});

const monoFont = Space_Mono({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-bp-mono",
});

interface Artwork {
  id: number | string;
  artist: string;
  medium: string;
  url: string;
}

interface PromptItem {
  id: number | string;
  title: string;
  description: string;
  author: string;
  category: string;
  difficulty: string;
  month: string;
  isTrend: boolean;
  colors: string[];
  likes: number;
  createdAt: string;
  artworks: Artwork[];
}

const CATEGORIES = ["Sci-Fi", "Slice of Life", "Game Art", "Atmosphere", "Creature", "Still Life"];
const DIFFICULTIES = ["Easy", "Medium", "Hard"];
const MONTHS = ["December 2026", "November 2026", "October 2026", "January 2027"];

const MARQUEE_ITEMS = [
  { text: "DROP A PROMPT", color: "#f5ff38" },
  { text: "CURE BLANK PAGE PANIC", color: "#f5ff38" },
  { text: "NEW MONTHLY TRENDS", color: "#f5ff38" },
  { text: "MISSING: CREATIVITY", color: "#67e8f9" },
  { text: "1-6 COLOR PALETTES", color: "#67e8f9" },
  { text: "COMMUNITY ART GALLERIES", color: "#67e8f9" },
];

const LIKED_STORAGE_KEY = "blankpanic_liked_ids";

export default function BlankPanicPage() {
  const [prompts, setPrompts] = useState<PromptItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [nightMode, setNightMode] = useState(false);
  const [likedIds, setLikedIds] = useState<string[]>([]);

  const [month, setMonth] = useState("December 2026");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [sort, setSort] = useState<"likes" | "newest">("likes");

  const [toast, setToast] = useState<string | null>(null);

  const [promptModalOpen, setPromptModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | string | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [author, setAuthor] = useState("");
  const [formCategory, setFormCategory] = useState("Sci-Fi");
  const [formDifficulty, setFormDifficulty] = useState("Medium");
  const [formMonth, setFormMonth] = useState("December 2026");
  const [isTrend, setIsTrend] = useState(false);
  const [colors, setColors] = useState<string[]>(["#FF4D6D", "#FFD166", "#1C2541"]);

  const [galleryPrompt, setGalleryPrompt] = useState<PromptItem | null>(null);
  const [artArtist, setArtArtist] = useState("");
  const [artMedium, setArtMedium] = useState("");
  const [artUrl, setArtUrl] = useState("");

  const [randomPrompt, setRandomPrompt] = useState<PromptItem | null>(null);
  const [aboutModalOpen, setAboutModalOpen] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 1800);
  };

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("blankpanic_theme");
    if (savedTheme === "night") setNightMode(true);

    try {
      const savedLiked = JSON.parse(window.localStorage.getItem(LIKED_STORAGE_KEY) || "[]");
      if (Array.isArray(savedLiked)) setLikedIds(savedLiked.map(String));
    } catch {
      // ignore invalid storage
    }
  }, []);

  const toggleTheme = () => {
    const next = !nightMode;
    setNightMode(next);
    window.localStorage.setItem("blankpanic_theme", next ? "night" : "day");
  };

  const loadPrompts = async (syncGallery = true) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("q", search.trim());
      if (category) params.set("category", category);
      if (difficulty) params.set("difficulty", difficulty);
      params.set("sort", sort);

      const res = await fetch(`/api/prompts?${params.toString()}`, { cache: "no-store" });
      const data = await res.json();
      if (Array.isArray(data)) {
        setPrompts(data);
        if (syncGallery && galleryPrompt) {
          const updated = data.find((p: PromptItem) => String(p.id) === String(galleryPrompt.id));
          if (updated) setGalleryPrompt(updated);
        }
      }
    } catch {
      showToast("Failed to load prompts");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPrompts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, category, difficulty, sort]);

  const topThreePrompts = useMemo(() => {
    const byMonth = prompts.filter((p) => p.month === month);
    const source = byMonth.length >= 3 ? byMonth : prompts;
    return [...source].sort((a, b) => (b.likes || 0) - (a.likes || 0)).slice(0, 3);
  }, [prompts, month]);

  const copyHex = (hex: string) => {
    navigator.clipboard?.writeText(hex);
    showToast(`Copied ${hex}`);
  };

  const openNewPrompt = () => {
    setEditingId(null);
    setTitle("");
    setDescription("");
    setAuthor("");
    setFormCategory("Sci-Fi");
    setFormDifficulty("Medium");
    setFormMonth("December 2026");
    setIsTrend(false);
    setColors(["#FF4D6D", "#FFD166", "#1C2541"]);
    setPromptModalOpen(true);
  };

  const openEditPrompt = (p: PromptItem) => {
    setEditingId(p.id);
    setTitle(p.title);
    setDescription(p.description);
    setAuthor(p.author);
    setFormCategory(p.category);
    setFormDifficulty(p.difficulty);
    setFormMonth(p.month);
    setIsTrend(Boolean(p.isTrend));
    setColors(p.colors?.length ? p.colors : ["#FF4D6D"]);
    setPromptModalOpen(true);
  };

  const savePrompt = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      title: title.trim(),
      description: description.trim(),
      author: author.trim(),
      category: formCategory,
      difficulty: formDifficulty,
      month: formMonth,
      isTrend,
      colors: colors.slice(0, 6),
    };

    const res = editingId
      ? await fetch(`/api/prompts/${editingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      : await fetch("/api/prompts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

    if (!res.ok) {
      showToast("Save failed");
      return;
    }

    setPromptModalOpen(false);
    showToast(editingId ? "Updated!" : "Created!");
    await loadPrompts();
  };

  const deletePrompt = async (id: number | string) => {
    if (!window.confirm("Delete this prompt?")) return;
    const res = await fetch(`/api/prompts/${id}`, { method: "DELETE" });
    if (!res.ok) {
      showToast("Delete failed");
      return;
    }
    showToast("Deleted");
    await loadPrompts();
  };

  const likePrompt = async (id: number | string) => {
    const key = String(id);
    const alreadyLiked = likedIds.includes(key);
    const delta = alreadyLiked ? -1 : 1;

    const nextLiked = alreadyLiked
      ? likedIds.filter((item) => item !== key)
      : [...likedIds, key];

    setLikedIds(nextLiked);
    window.localStorage.setItem(LIKED_STORAGE_KEY, JSON.stringify(nextLiked));

    setPrompts((prev) =>
      prev.map((p) =>
        String(p.id) === key ? { ...p, likes: Math.max(0, p.likes + delta) } : p
      )
    );

    if (delta === 1) {
      showToast("✓ HEARTED! +1");
      await fetch(`/api/prompts/${id}/like`, { method: "POST" }).catch(() => null);
    } else {
      showToast("Heart removed");
      await fetch(`/api/prompts/${id}/like`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ delta: -1 }),
      }).catch(() => null);
    }
  };

  const submitArtwork = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!galleryPrompt) return;
    const res = await fetch(`/api/prompts/${galleryPrompt.id}/artworks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        artist: artArtist.trim(),
        medium: artMedium.trim(),
        url: artUrl.trim(),
      }),
    });
    if (!res.ok) {
      showToast("Artwork upload failed");
      return;
    }
    setArtArtist("");
    setArtMedium("");
    setArtUrl("");
    showToast("Artwork added!");
    await loadPrompts();
  };

  const deleteArtwork = async (artworkId: number | string) => {
    if (!window.confirm("Delete artwork?")) return;
    const res = await fetch(`/api/artworks/${artworkId}`, { method: "DELETE" });
    if (!res.ok) {
      showToast("Failed to delete");
      return;
    }
    await loadPrompts();
  };

  const rollRandom = () => {
    if (!prompts.length) return;
    const picked = prompts[Math.floor(Math.random() * prompts.length)];
    setRandomPrompt(picked);
  };

  const surface = nightMode
    ? "bg-[#0f192f] text-[#e7f0ff] border-[#60a5fa]"
    : "bg-[#fff8fc] text-[#141414] border-[#141414]";
  const surface2 = nightMode
    ? "bg-[#172544] text-[#e7f0ff] border-[#60a5fa]"
    : "bg-[#ffe1f0] text-[#141414] border-[#141414]";
  const borderColor = nightMode ? "border-[#60a5fa]" : "border-[#141414]";

  return (
    <div
      className={`${displayFont.variable} ${monoFont.variable} min-h-screen flex flex-col`}
      style={{
        fontFamily: "var(--font-bp-mono), ui-monospace, SFMono-Regular, Menlo, monospace",
        background: nightMode
          ? "radial-gradient(circle at 18% 22%, rgba(30,58,110,0.92), transparent 50%), linear-gradient(145deg, #060b17 0%, #0d1a33 52%, #0a1428 100%)"
          : "radial-gradient(circle at 15% 20%, rgba(255,222,240,0.92), transparent 45%), linear-gradient(135deg, #be185d 0%, #f472b6 50%, #5b144d 100%)",
      }}
    >
      <div className="w-full overflow-hidden border-b-[3px] border-[#141414] bg-[#0a0a0a] py-2.5">
        <div className="bp-marquee-track text-xs sm:text-sm font-bold uppercase tracking-[0.14em]">
          {[0, 1].map((copy) => (
            <div
              key={copy}
              className="flex shrink-0 items-center"
              aria-hidden={copy === 1 ? "true" : undefined}
            >
              {MARQUEE_ITEMS.map((item, idx) => (
                <React.Fragment key={`${copy}-${idx}`}>
                  <span className="mx-3 whitespace-nowrap" style={{ color: item.color }}>
                    {item.text}
                  </span>
                  <span className="text-[#67e8f9] select-none">•</span>
                </React.Fragment>
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="w-full max-w-7xl mx-auto flex-1 p-3 sm:p-5 md:p-7 space-y-5">
        <header
          className={`rounded-3xl border-[3px] p-5 sm:p-6 bp-hard-shadow bp-paper-grain space-y-4 ${surface}`}
        >
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-3">
              <h1
                className="text-4xl sm:text-6xl tracking-tight leading-none"
                style={{ fontFamily: "var(--font-bp-display), sans-serif" }}
              >
                BlankPanic
              </h1>
              <span
                style={{ transform: "none" }}
                className="inline-flex items-center rotate-0 rounded-full border-2 border-[#141414] bg-[#67e8f9] text-[#141414] px-2.5 py-0.5 text-[11px] font-bold uppercase leading-none select-none"
              >
                ZINE V1.0
              </span>
            </div>
            <p className="text-xs sm:text-sm opacity-85">
              Global collage &amp; drawing prompt zine for artists fighting art block. Steal a
              palette, drop a sketch, submit your piece.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              className={`rounded-full border-[2.5px] px-4 py-2 text-xs font-bold uppercase bp-hard-shadow-sm active:translate-x-[2px] active:translate-y-[2px] ${surface2}`}
            >
              {nightMode ? "☀ DAY" : "☾ NIGHT"}
            </button>
            <button
              type="button"
              onClick={rollRandom}
              className="rounded-full border-[2.5px] border-[#141414] bg-[#f5ff38] text-[#141414] px-4 py-2 text-xs font-bold uppercase bp-hard-shadow-sm active:translate-x-[2px] active:translate-y-[2px]"
            >
              ⇄ MISSING: Randomize!
            </button>
            <button
              type="button"
              onClick={openNewPrompt}
              className="rounded-full border-[2.5px] border-[#141414] bg-[#141414] text-white px-4 py-2 text-xs font-bold uppercase bp-hard-shadow-sm active:translate-x-[2px] active:translate-y-[2px]"
            >
              + Drop Prompt
            </button>
          </div>

          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search prompts, titles, creators, categories, or #HEX codes..."
            className={`w-full rounded-full border-[2.5px] px-4 py-2.5 text-xs sm:text-sm font-bold bp-hard-shadow-sm ${surface}`}
          />
        </header>

        <section className="rounded-3xl border-[3px] border-[#141414] bg-[#0b0f19] text-white p-5 sm:p-6 bp-hard-shadow space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1.5">
              <span className="inline-block rounded-full border-2 border-[#141414] bg-[#f5ff38] text-[#141414] px-3 py-0.5 text-[11px] font-bold uppercase">
                ★ MONTHLY TRENDS
              </span>
              <h2
                className="text-xl sm:text-2xl tracking-tight"
                style={{ fontFamily: "var(--font-bp-display), sans-serif" }}
              >
                Top 3 Prompts — {month}
              </h2>
            </div>

            <div className="flex flex-wrap gap-2">
              {MONTHS.slice(0, 3).map((m) => {
                const active = month === m;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMonth(m)}
                    className={`rounded-full border-2 px-3.5 py-1 text-xs font-bold transition ${active
                        ? "border-[#67e8f9] bg-[#67e8f9] text-[#141414]"
                        : "border-white/30 bg-[#1a2234] text-white hover:border-white"
                      }`}
                  >
                    {m}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {topThreePrompts.map((item, idx) => (
              <div
                key={item.id}
                className="rounded-2xl border-[2.5px] border-[#141414] bg-[#fff8fc] text-[#141414] p-4 flex flex-col gap-2.5 bp-hard-shadow-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full border-2 border-[#141414] bg-[#f5ff38] px-2.5 py-0.5 text-xs font-bold">
                    #{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => likePrompt(item.id)}
                    className="rounded-full border-2 border-[#141414] bg-[#ffe1f0] px-2.5 py-0.5 text-xs font-bold"
                  >
                    ♥ {item.likes}
                  </button>
                </div>

                <h3
                  className="text-base leading-snug truncate"
                  style={{ fontFamily: "var(--font-bp-display), sans-serif" }}
                >
                  {item.title}
                </h3>
                <p className="text-xs opacity-80 line-clamp-2">{item.description}</p>

                <div className="flex items-center justify-between pt-2 mt-auto border-t-2 border-dashed border-[#141414]/25 text-xs font-bold">
                  <span>{item.category}</span>
                  <button
                    type="button"
                    onClick={() => setGalleryPrompt(item)}
                    className="hover:underline"
                  >
                    {(item.artworks || []).length} artworks →
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className={`rounded-full border-[2.5px] px-4 py-2.5 text-xs font-bold bp-hard-shadow-sm ${surface}`}
          >
            <option value="">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            className={`rounded-full border-[2.5px] px-4 py-2.5 text-xs font-bold bp-hard-shadow-sm ${surface}`}
          >
            <option value="">All Difficulties</option>
            {DIFFICULTIES.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as "likes" | "newest")}
            className={`rounded-full border-[2.5px] px-4 py-2.5 text-xs font-bold bp-hard-shadow-sm ${surface}`}
          >
            <option value="likes">Most Liked</option>
            <option value="newest">Newest</option>
          </select>
        </section>

        {loading ? (
          <div className={`rounded-3xl border-[3px] p-10 text-center text-sm font-bold bp-hard-shadow ${surface}`}>
            Loading prompts from Neon...
          </div>
        ) : (
          <main className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {prompts.map((p) => {
              const isLiked = likedIds.includes(String(p.id));
              const palette = p.colors || [];
              return (
                <article
                  key={p.id}
                  className={`rounded-3xl border-[3px] p-5 bp-hard-shadow bp-paper-grain flex flex-col gap-3 ${surface}`}
                >
                  <div className="flex flex-wrap gap-1.5 items-center text-[11px]">
                    <span className={`rounded-full border-2 px-2.5 py-0.5 font-bold uppercase ${surface2}`}>
                      {p.category}
                    </span>
                    <span className="rounded-full border-2 border-[#141414] bg-[#67e8f9] text-[#141414] px-2.5 py-0.5 font-bold uppercase">
                      {p.difficulty}
                    </span>
                    {p.isTrend && (
                      <span className="rounded-full border-2 border-[#141414] bg-[#f5ff38] text-[#141414] px-2.5 py-0.5 font-bold uppercase">
                        TREND
                      </span>
                    )}
                    <span className="ml-auto opacity-75 font-bold">{p.month}</span>
                  </div>

                  <h2
                    className="text-xl leading-tight tracking-tight"
                    style={{ fontFamily: "var(--font-bp-display), sans-serif" }}
                  >
                    {p.title}
                  </h2>
                  <p className="text-xs leading-relaxed opacity-90">{p.description}</p>
                  <div className="text-xs font-bold opacity-85">by {p.author}</div>

                  <div className="space-y-1.5">
                    <div className={`flex rounded-xl border-[2.5px] ${borderColor} h-11 overflow-hidden`}>
                      {palette.map((hex, i) => (
                        <button
                          key={`${p.id}-${hex}-${i}`}
                          type="button"
                          onClick={() => copyHex(hex)}
                          title={`Copy ${hex}`}
                          className="flex-1 h-full border-r last:border-r-0 border-[#141414]/25 hover:opacity-90"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-bold opacity-80">
                      <span>{palette.length} colors</span>
                      <span>click swatch to copy HEX</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-3 mt-auto border-t-2 border-dashed border-current/35">
                    <button
                      type="button"
                      onClick={() => likePrompt(p.id)}
                      className={`rounded-full border-2 px-3 py-1 text-xs font-bold whitespace-nowrap bp-hard-shadow-sm ${isLiked ? "border-[#141414] bg-[#ff4d6d] text-white" : surface2
                        }`}
                    >
                      ♥ {p.likes}
                    </button>
                    <button
                      type="button"
                      onClick={() => setGalleryPrompt(p)}
                      className="rounded-full border-2 border-[#141414] bg-[#67e8f9] text-[#141414] px-3 py-1 text-xs font-bold whitespace-nowrap bp-hard-shadow-sm"
                    >
                      {(p.artworks || []).length} artworks
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditPrompt(p)}
                      className={`ml-auto rounded-full border-2 px-3 py-1 text-xs font-bold whitespace-nowrap bp-hard-shadow-sm ${surface2}`}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => deletePrompt(p.id)}
                      className="rounded-full border-2 border-[#141414] bg-white text-[#ff4d6d] px-3 py-1 text-xs font-bold whitespace-nowrap bp-hard-shadow-sm"
                    >
                      Del
                    </button>
                  </div>
                </article>
              );
            })}
          </main>
        )}
      </div>

      <footer
        className={`w-full border-t-[3px] px-4 py-3 text-xs font-bold tracking-wide ${nightMode
            ? "bg-[#0a1222] text-[#e7f0ff] border-[#60a5fa]"
            : "bg-white text-[#141414] border-[#141414]"
          }`}
      >
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-center gap-3 text-center">
          <span>
            BlankPanic ® 2026 — All prompts &amp; artworks are stored in Neon PostgreSQL.
          </span>
          <button
            type="button"
            onClick={() => setAboutModalOpen(true)}
            className="rounded-full border-2 border-[#141414] bg-[#f5ff38] text-[#141414] px-3 py-0.5 text-[11px] font-bold uppercase bp-hard-shadow-sm"
          >
            About / Rules
          </button>
        </div>
      </footer>

      {aboutModalOpen && (
        <div className="fixed inset-0 bg-black/75 flex items-center justify-center p-4 z-40">
          <div
            className={`w-full max-w-lg rounded-3xl border-[3px] p-5 bp-hard-shadow space-y-3 ${surface}`}
          >
            <div className="flex items-center justify-between">
              <h3
                className="text-lg uppercase"
                style={{ fontFamily: "var(--font-bp-display), sans-serif" }}
              >
                About / Rules
              </h3>
              <button
                type="button"
                onClick={() => setAboutModalOpen(false)}
                className={`rounded-full border-2 px-3 py-1 text-xs font-bold ${surface2}`}
              >
                Close
              </button>
            </div>
            <p className="text-xs leading-relaxed opacity-90">
              BlankPanic is a neo-brutalist zine archive for drawing prompts, color palettes, and
              community artwork galleries.
            </p>
            <ul className="list-disc pl-5 text-xs space-y-1.5 opacity-90">
              <li>Prompts, likes, and artworks are stored in Neon PostgreSQL.</li>
              <li>Heart toggle state and DAY/NIGHT preference are also remembered locally.</li>
              <li>Keep submissions respectful, credit artists accurately, and use valid image URLs.</li>
            </ul>
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setAboutModalOpen(false)}
                className="rounded-full border-2 border-[#141414] bg-[#f5ff38] text-[#141414] px-4 py-1.5 text-xs font-bold uppercase"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}

      {promptModalOpen && (
        <div className="fixed inset-0 bg-black/75 flex items-center justify-center p-4 z-40">
          <form
            onSubmit={savePrompt}
            className={`w-full max-w-xl rounded-3xl border-[3px] p-5 bp-hard-shadow space-y-3 ${surface}`}
          >
            <h3
              className="text-lg uppercase"
              style={{ fontFamily: "var(--font-bp-display), sans-serif" }}
            >
              {editingId ? "Edit Prompt" : "New Prompt"}
            </h3>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Title"
              className={`w-full rounded-2xl border-2 px-3 py-2 text-xs font-bold ${surface2}`}
            />
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Description"
              className={`w-full rounded-2xl border-2 px-3 py-2 text-xs font-bold ${surface2}`}
            />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                required
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="Author"
                className={`rounded-2xl border-2 px-2.5 py-2 text-xs font-bold ${surface2}`}
              />
              <select
                value={formCategory}
                onChange={(e) => setFormCategory(e.target.value)}
                className={`rounded-2xl border-2 px-2.5 py-2 text-xs font-bold ${surface2}`}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                value={formDifficulty}
                onChange={(e) => setFormDifficulty(e.target.value)}
                className={`rounded-2xl border-2 px-2.5 py-2 text-xs font-bold ${surface2}`}
              >
                {DIFFICULTIES.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-wrap gap-3 items-center justify-between">
              <select
                value={formMonth}
                onChange={(e) => setFormMonth(e.target.value)}
                className={`rounded-full border-2 px-3 py-1.5 text-xs font-bold ${surface2}`}
              >
                {MONTHS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
              <label className="flex items-center gap-2 text-xs font-bold">
                <input
                  type="checkbox"
                  checked={isTrend}
                  onChange={(e) => setIsTrend(e.target.checked)}
                />
                Featured Trend
              </label>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-bold uppercase">Palette (1–6 colors)</div>
              <div className="flex flex-wrap gap-2">
                {colors.map((hex, i) => (
                  <div
                    key={i}
                    className={`flex items-center gap-1.5 rounded-full border-2 px-2.5 py-1 text-xs font-bold ${surface2}`}
                  >
                    <input
                      type="color"
                      value={hex}
                      onChange={(e) => {
                        const next = [...colors];
                        next[i] = e.target.value;
                        setColors(next);
                      }}
                    />
                    <span>{hex.toUpperCase()}</span>
                    {colors.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setColors(colors.filter((_, idx) => idx !== i))}
                        className="font-bold px-1"
                      >
                        ×
                      </button>
                    )}
                  </div>
                ))}
              </div>
              {colors.length < 6 && (
                <button
                  type="button"
                  onClick={() => setColors([...colors, "#67E8F9"])}
                  className={`rounded-full border-2 px-3 py-1 text-xs font-bold ${surface2}`}
                >
                  + Add Color
                </button>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPromptModalOpen(false)}
                className={`rounded-full border-2 px-4 py-1.5 text-xs font-bold ${surface2}`}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-full border-2 border-[#141414] bg-[#f5ff38] text-[#141414] px-4 py-1.5 text-xs font-bold"
              >
                Save
              </button>
            </div>
          </form>
        </div>
      )}

      {galleryPrompt && (
        <div className="fixed inset-0 bg-black/75 flex items-center justify-center p-4 z-40">
          <div
            className={`w-full max-w-2xl rounded-3xl border-[3px] p-5 bp-hard-shadow space-y-4 ${surface}`}
          >
            <div className="flex justify-between items-center">
              <h3
                className="text-lg"
                style={{ fontFamily: "var(--font-bp-display), sans-serif" }}
              >
                {galleryPrompt.title} — Gallery
              </h3>
              <button
                onClick={() => setGalleryPrompt(null)}
                className={`rounded-full border-2 px-3 py-1 text-xs font-bold ${surface2}`}
              >
                Close
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-h-64 overflow-y-auto">
              {(galleryPrompt.artworks || []).length ? (
                galleryPrompt.artworks.map((a) => (
                  <div key={a.id} className={`rounded-2xl border-2 p-2 text-xs ${surface2}`}>
                    <img
                      src={a.url}
                      alt={a.artist}
                      className="w-full h-28 object-cover rounded-xl border-2 border-[#141414] mb-1.5"
                    />
                    <div className="font-bold">
                      {a.artist} · {a.medium}
                    </div>
                    <button
                      onClick={() => deleteArtwork(a.id)}
                      className="mt-1.5 rounded-full border border-[#141414] bg-[#ff4d6d] text-white px-2.5 py-0.5 text-[11px] font-bold"
                    >
                      Delete
                    </button>
                  </div>
                ))
              ) : (
                <p className="text-xs opacity-75 col-span-3">
                  No artworks yet. Add the first one!
                </p>
              )}
            </div>

            <form onSubmit={submitArtwork} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                required
                value={artArtist}
                onChange={(e) => setArtArtist(e.target.value)}
                placeholder="Artist Name"
                className={`rounded-2xl border-2 px-2.5 py-1.5 text-xs font-bold ${surface2}`}
              />
              <input
                required
                value={artMedium}
                onChange={(e) => setArtMedium(e.target.value)}
                placeholder="Medium / Tool"
                className={`rounded-2xl border-2 px-2.5 py-1.5 text-xs font-bold ${surface2}`}
              />
              <input
                required
                value={artUrl}
                onChange={(e) => setArtUrl(e.target.value)}
                placeholder="Image URL (https://...)"
                className={`rounded-2xl border-2 px-2.5 py-1.5 text-xs font-bold ${surface2}`}
              />
              <div className="sm:col-span-3 flex justify-end">
                <button
                  type="submit"
                  className="rounded-full border-2 border-[#141414] bg-[#f5ff38] text-[#141414] px-4 py-1.5 text-xs font-bold"
                >
                  Submit Artwork
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {randomPrompt && (
        <div className="fixed inset-0 bg-black/75 flex items-center justify-center p-4 z-40">
          <div
            className={`w-full max-w-lg rounded-3xl border-[3px] p-5 bp-hard-shadow space-y-3 ${surface}`}
          >
            <div className="rounded-2xl border-[3px] border-[#141414] bg-[#f5ff38] text-[#141414] p-4 text-center">
              <div className="text-xs font-bold uppercase">HAVE YOU SEEN MY CREATIVITY?</div>
              <h3
                className="text-2xl mt-1"
                style={{ fontFamily: "var(--font-bp-display), sans-serif" }}
              >
                {randomPrompt.title}
              </h3>
            </div>
            <p className="text-xs opacity-90">{randomPrompt.description}</p>
            <div className="flex rounded-xl border-2 border-[#141414] h-10 overflow-hidden">
              {(randomPrompt.colors || []).map((hex, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => copyHex(hex)}
                  className="flex-1 h-full"
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={rollRandom}
                className="rounded-full border-2 border-[#141414] bg-[#f3b6d4] text-[#141414] px-3.5 py-1.5 text-xs font-bold"
              >
                Roll Again
              </button>
              <button
                onClick={() => setRandomPrompt(null)}
                className={`rounded-full border-2 px-3.5 py-1.5 text-xs font-bold ${surface2}`}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-4 right-4 z-50 rounded-full border-2 border-[#141414] bg-[#141414] text-[#f5ff38] px-4 py-2 text-xs font-bold bp-hard-shadow-sm">
          {toast}
        </div>
      )}
    </div>
  );
}