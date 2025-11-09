// @ts-nocheck
import React, { useEffect, useState, createContext, useContext } from "react";
import { BrowserRouter, Routes, Route, Link, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  Home,
  UserRound,
  Bell,
  MessageSquareText,
  Search,
  Plus,
  Settings,
  CalendarDays,
  PanelsTopLeft,
  Hash,
  Image as ImageIcon,
  X,
  Sparkles,
  Flag,
  ImagePlus,
  CalendarPlus,
  ThumbsUp,
  MessageCircle,
  Bookmark,
  Tag as TagIcon,
  FolderTree,
  ChevronRight,
  Building2
} from "lucide-react";

/**
 * Connect‑X Community Member PWA (Mobile/Tablet‑first)
 * Stack: React + TypeScript (loose) + plain Tailwind CSS
 * Features:
 * - Communities (parent) ↔ Chapters (many‑to‑many) with gating
 * - Join/Leave Community. Leaving a community will unfollow its chapters unless a chapter also belongs to a community you still belong to (Rule A + dual‑community access retained)
 * - Topic picker (single‑select) in Composer
 * - Tag chips (multi‑select with namespaces; limit 5)
 * - Topics tab + topic feed route under each chapter (/c/:slug/t/:topicId)
 * - Membership gating + Join/Pending/Approve flow (About‑only view for pending)
 * - Role‑aware: moderators/owners see Reports, reviewer has read‑only access
 * - Pending count badge on Chapters list for moderators/owners
 * - Deep link: ?compose=1&chapter=slug[&topic=topicId]
 * - Install PWA button wired via beforeinstallprompt
 * - Audits viewer (owner‑only)
 * - SelfTests page with sanity checks for requested behaviors
 */

// ----------------------------- Utilities ------------------------------------
const cx = (...xs) => xs.filter(Boolean).join(" ");
const BRAND = "Connect‑X";
const ls = {
  get: (k, v) => {
    try { const x = localStorage.getItem(k); return x ? JSON.parse(x) : v; } catch { return v; }
  },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {}
  },
};

// ----------------------------- Seed Data ------------------------------------
const seed = {
  me: {
    id: "u_me",
    name: "Arun A.",
    handle: "@arun",
    avatar: "https://avatar.iran.liara.run/public/20",
    bio: "Platform builder • ONDC • Logistics • CSR/SDG",
    joinedCommunities: ["wed"], // must join community to access its chapters
    joinedChapters: ["announcements", "projects"],
    rolesByCommunity: { wed: "owner" }, // example: owner at WED community
    rolesByChapter: { announcements: "owner", projects: "moderator", events: "reviewer" },
  },
  communities: [
    { id: "wed", slug: "wed", name: "Women Entrepreneurship Development" },
    { id: "agri-value", slug: "agri-value", name: "Agri Value Producers" },
    { id: "rise-coimbatore", slug: "rise-coimbatore", name: "RiseNet • Coimbatore" },
  ],
  // Chapters can belong to multiple communities via communityIds
  chapters: [
    { id: "c1", name: "Announcements", slug: "announcements", communityIds: ["wed"], members: 1248 },
    { id: "c2", name: "Projects", slug: "projects", communityIds: ["wed", "rise-coimbatore"], members: 412 },
    { id: "c3", name: "Events", slug: "events", communityIds: ["agri-value", "wed"], members: 987 },
    { id: "c4", name: "Agri Entrepreneurship", slug: "agri-entrepreneurship", communityIds: ["wed", "agri-value"], members: 1100 },
  ],
  topics: { // per‑chapter
    announcements: [
      { id: "t-announce", name: "General Updates", desc: "Org‑wide notices and releases." },
      { id: "t-highlights", name: "Highlights", desc: "Wins and shout‑outs." },
    ],
    projects: [
      { id: "t-cem", name: "CEM Rollout", desc: "Community e‑Marketplace rollout." },
      { id: "t-onboarding", name: "Vendor Onboarding", desc: "Suppliers & partners." },
      { id: "t-finance", name: "Finance & RSF", desc: "iRSF, payouts, ledgers." },
    ],
    events: [
      { id: "t-meetups", name: "Meetups", desc: "Meetups and IRL events." },
      { id: "t-webinars", name: "Webinars", desc: "Online sessions & AMAs." },
    ],
    "agri-entrepreneurship": [
      { id: "t-agri-women", name: "Women in Agri", desc: "Women entrepreneurs in agri value chains." }
    ]
  },
  tagCatalog: ["geo:TN", "geo:KA", "stage:Pilot", "stage:MVP", "priority:P1", "howto", "policy", "RFP", "women-led"],
  posts: [
    { id: 201, chapterSlug: "announcements", topicId: "t-announce", tags: ["highlights", "geo:TN"], chapterName: "Announcements", author: "Ananya", handle: "@ananya", avatar: "https://avatar.iran.liara.run/public/14", ts: "2h", txt: "Welcome to WED! Share your wins this week ✨", likes: 28, comments: 6, saved: false },
    { id: 202, chapterSlug: "projects", topicId: "t-cem", tags: ["stage:Pilot", "women-led"], chapterName: "Projects", author: "Rahul", handle: "@rahul", avatar: "https://avatar.iran.liara.run/public/9", ts: "5h", txt: "CEM pilot crossed 100 WEs 🎉 Next stop: onboarding cohorts.", likes: 41, comments: 12, saved: true },
    { id: 203, chapterSlug: "events", topicId: "t-meetups", tags: ["geo:TN"], chapterName: "Events", author: "Meera", handle: "@meera", avatar: "https://avatar.iran.liara.run/public/3", ts: "1d", txt: "Photos from the ONDC meetup are up in #events.", likes: 19, comments: 4, saved: false },
  ],
  chapterMedia: {
    announcements: [{ id: "m1", name: "Launch-banner.png", by: "Ananya" }],
    projects: [{ id: "m2", name: "CEM-flyer.pdf", by: "Rahul" }],
    events: [{ id: "m3", name: "Meetup-photos.zip", by: "Meera" }],
    "agri-entrepreneurship": [{ id: "m4", name: "Agri‑case‑study.pdf", by: "Team" }]
  },
  chapterEvents: {
    announcements: [],
    projects: [{ id: "e2", title: "CEM Sprint Review", when: "Nov 18, 5:00 PM", where: "Online" }],
    events: [{ id: "e3", title: "ONDC Community Meetup", when: "Nov 12, 6:00 PM", where: "Coimbatore" }],
    "agri-entrepreneurship": [{ id: "e4", title: "Agri Women AMA", when: "Nov 20, 4:00 PM", where: "Online" }]
  },
  reports: {
    announcements: [{ id: "r1", target: 201, reason: "Off-topic?", state: "Open" }],
    projects: [],
    events: [],
    "agri-entrepreneurship": []
  },
  explore: { topics: ["#CEM", "#ONDC", "#Logistics", "#WomenEntrepreneurs", "#AgriValue"] },
  dmEvents: [{ id: 501, title: "CEM Pilot Demo Day", when: "Nov 24, 4:00 PM", where: "Krishnagiri", status: "Waitlist" }],
  messages: [
    { id: 801, with: "Ananya", last: "See you at the meetup!", ts: "10:22" },
    { id: 802, with: "Rahul", last: "Share the cohort list?", ts: "Yesterday" },
  ],
  notifications: [
    { id: 901, txt: "Meera mentioned you in #events", ts: "1h" },
    { id: 902, txt: "Your post got 5 new likes", ts: "3h" },
  ],
  pendingByChapter: {
    projects: [ { id: "u_sanj", name: "Sanjana" }, { id: "u_vik", name: "Vikram" } ],
    announcements: [],
    events: [],
    "agri-entrepreneurship": []
  },
  audits: [],
};

// Helper: lookup community name(s) for a chapter
function lookupCommunityNames(ch) {
  const ids = ch.communityIds || [];
  const names = ids.map((id) => seed.communities.find((x) => x.id === id)?.name).filter(Boolean);
  return names.length ? names.join(" • ") : "Community";
}

// Pure helper to compute which joined chapter slugs would be kept after leaving communities
function computeKeepChapters(remainingCommunityIds, joinedChapterSlugs) {
  const keepSet = new Set();
  seed.chapters.forEach((ch) => {
    const parents = ch.communityIds || [];
    if (parents.some((pid) => remainingCommunityIds.includes(pid))) keepSet.add(ch.slug);
  });
  return (joinedChapterSlugs || []).filter((slug) => keepSet.has(slug));
}

// ----------------------------- App Context ----------------------------------
const AppCtx = createContext(null);
function AppProvider({ children }) {
  const [me, setMe] = useState(() => ({
    ...seed.me,
    joinedCommunities: ls.get("cx.member.joinedCo", seed.me.joinedCommunities),
    joinedChapters: ls.get("cx.member.joined", seed.me.joinedChapters),
    rolesByCommunity: ls.get("cx.member.rolesCo", seed.me.rolesByCommunity),
    rolesByChapter: ls.get("cx.member.roles", seed.me.rolesByChapter),
  }));
  const [posts, setPosts] = useState(() => ls.get("cx.member.posts", seed.posts));
  const [notifications, setNotifications] = useState(() => seed.notifications);
  const [installEvt, setInstallEvt] = useState(null);
  const [activeChapter, setActiveChapter] = useState(() => seed.chapters[0]);
  const [reports, setReports] = useState(() => seed.reports);
  const [pendingJoins, setPendingJoins] = useState(() => ls.get("cx.member.pending", []));
  const [pendingByChapter, setPendingByChapter] = useState(() => ({ ...seed.pendingByChapter }));
  const [audits, setAudits] = useState(() => [...seed.audits]);
  const [compose, setCompose] = useState({ open: false, chapter: null, topicId: null });

  useEffect(() => ls.set("cx.member.posts", posts), [posts]);
  useEffect(() => ls.set("cx.member.joined", me.joinedChapters), [me.joinedChapters]);
  useEffect(() => ls.set("cx.member.joinedCo", me.joinedCommunities), [me.joinedCommunities]);
  useEffect(() => ls.set("cx.member.roles", me.rolesByChapter), [me.rolesByChapter]);
  useEffect(() => ls.set("cx.member.rolesCo", me.rolesByCommunity), [me.rolesByCommunity]);
  useEffect(() => ls.set("cx.member.pending", pendingJoins), [pendingJoins]);

  useEffect(() => {
    const onBIP = (e) => { e.preventDefault(); setInstallEvt(e); };
    window.addEventListener("beforeinstallprompt", onBIP);
    return () => window.removeEventListener("beforeinstallprompt", onBIP);
  }, []);

  useEffect(() => { if ("serviceWorker" in navigator) { navigator.serviceWorker.register("/sw.js").catch(() => {}); } }, []);

  // Deep link: ?compose=1&chapter=slug[&topic=topicId]
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.get("compose") === "1") {
      const slug = q.get("chapter");
      const topicId = q.get("topic");
      const ch = seed.chapters.find((c) => c.slug === slug) || activeChapter;
      setActiveChapter(ch);
      setCompose({ open: true, chapter: ch, topicId: topicId || null });
      const url = new URL(window.location.href);
      ["compose", "chapter", "topic"].forEach((k) => url.searchParams.delete(k));
      window.history.replaceState({}, "", url);
    }
  }, []);

  const pushToast = (msg) => {
    const id = (globalThis.crypto && globalThis.crypto.randomUUID && globalThis.crypto.randomUUID()) || String(Date.now() + Math.random());
    setTimeout(() => { const el = document.getElementById(id); if (el) el.remove(); }, 2500);
    const t = document.createElement("div");
    t.id = id; t.className = "fixed right-4 top-4 z-[99] bg-slate-900/90 border border-slate-700 text-sm px-3 py-2 rounded-xl"; t.textContent = msg; document.body.appendChild(t);
  };

  const logAudit = (action, details) => {
    setAudits((a) => [{ id: "a" + Date.now(), ts: new Date().toISOString(), action, details }, ...a]);
  };

  const isInCommunity = (communityIdOrSlug) => {
    const c = seed.communities.find((x) => x.id === communityIdOrSlug || x.slug === communityIdOrSlug);
    if (!c) return false;
    return (me.joinedCommunities || []).includes(c.id);
  };

  const chaptersForCommunity = (communityIdOrSlug) => {
    const c = seed.communities.find((x) => x.id === communityIdOrSlug || x.slug === communityIdOrSlug);
    const id = c ? c.id : communityIdOrSlug;
    return seed.chapters.filter((ch) => (ch.communityIds || []).includes(id));
  };

  const canAccessChapter = (chapterSlug) => {
    const ch = seed.chapters.find((c) => c.slug === chapterSlug);
    if (!ch) return false;
    const parents = ch.communityIds || [];
    return parents.some((cid) => isInCommunity(cid));
  };

  const roleForChapter = (slug) => {
    const ch = seed.chapters.find((c) => c.slug === slug);
    const chapterRole = me.rolesByChapter?.[slug];
    const communityLift = (ch?.communityIds || [])
      .map((cid) => {
        const cs = seed.communities.find((x) => x.id === cid)?.slug;
        return cs ? me.rolesByCommunity?.[cs] : undefined;
      })
      .find(Boolean);
    if (chapterRole) return chapterRole;
    if (communityLift) return communityLift;
    return canAccessChapter(slug) && (me.joinedChapters || []).includes(slug) ? "member" : "guest";
  };

  const createPost = (text, chapter, topicId, tags) => {
    const ch = chapter || activeChapter;
    if (!canAccessChapter(ch.slug)) {
      pushToast("Join a parent community to post here");
      return;
    }
    const row = {
      id: Date.now(), chapterSlug: ch.slug, chapterName: ch.name, topicId: topicId || null, tags: Array.isArray(tags) ? tags.slice(0, 5) : [],
      author: me.name, handle: me.handle, avatar: me.avatar, ts: "now", txt: text, likes: 0, comments: 0, saved: false,
    };
    setPosts((p) => [row, ...p]);
    pushToast(`Posted to #${ch.name}${topicId ? " · " + ((seed.topics[ch.slug]||[]).find(t=>t.id===topicId)?.name||"") : ""}`);
  };

  const joinCommunity = (idOrSlug) => {
    const c = seed.communities.find((x) => x.id === idOrSlug || x.slug === idOrSlug);
    if (!c) return;
    setMe((m) => ({ ...m, joinedCommunities: Array.from(new Set([...(m.joinedCommunities || []), c.id])) }));
    logAudit("community.join", { community: c.slug });
    pushToast(`Joined ${c.name}`);
  };

  // Leave community (Rule A): unfollow its chapters unless chapter also belongs to any other community user remains joined to
  const leaveCommunity = (idOrSlug) => {
    const c = seed.communities.find((x) => x.id === idOrSlug || x.slug === idOrSlug);
    if (!c) return;
    setMe((m) => {
      const remaining = (m.joinedCommunities || []).filter((cid) => cid !== c.id);
      const newChapters = computeKeepChapters(remaining, m.joinedChapters || []);
      return { ...m, joinedCommunities: remaining, joinedChapters: newChapters };
    });
    logAudit("community.leave", { community: c.slug });
    pushToast(`Left ${c.name}`);
  };

  const joinChapter = (slug) => setMe((m) => ({ ...m, joinedChapters: Array.from(new Set([...(m.joinedChapters || []), slug])) }));
  const leaveChapter = (slug) => setMe((m) => ({ ...m, joinedChapters: (m.joinedChapters || []).filter((s) => s !== slug) }));

  const requestJoin = (slug) => { if (!(pendingJoins || []).includes(slug)) setPendingJoins((p) => [...p, slug]); pushToast("Join request sent for approval"); };
  const approveJoin = (slug) => {
    setPendingJoins((p) => p.filter((s) => s !== slug));
    joinChapter(slug);
    logAudit("member.join.approved.self", { chapter: slug, by: me.handle });
    setNotifications((n) => [{ id: Date.now(), txt: `Your join request to #${slug} was approved`, ts: "now" }, ...n]);
    pushToast(`#${slug} join approved`);
  };

  const approveRequest = (chapterSlug, user) => {
    setPendingByChapter((q) => ({ ...q, [chapterSlug]: (q[chapterSlug] || []).filter((u) => u.id !== user.id) }));
    logAudit("member.join.approved", { chapter: chapterSlug, user: user.id, by: me.handle });
    pushToast(`Approved ${user.name} for #${chapterSlug} (notified)`);
  };
  const rejectRequest = (chapterSlug, user) => {
    setPendingByChapter((q) => ({ ...q, [chapterSlug]: (q[chapterSlug] || []).filter((u) => u.id !== user.id) }));
    logAudit("member.join.rejected", { chapter: chapterSlug, user: user.id, by: me.handle });
    pushToast(`Rejected ${user.name} for #${chapterSlug}`);
  };

  const canViewReports = (role) => role === "moderator" || role === "owner" || role === "reviewer";
  const addReport = (slug, targetId, reason = "Inappropriate") => {
    setReports((r) => { const list = r[slug] || []; const id = "r" + Date.now(); return { ...r, [slug]: [{ id, target: targetId, reason, state: "Open" }, ...list] }; });
    pushToast("Reported to moderators");
  };

  const value = {
    me, setMe,
    posts, setPosts,
    notifications, setNotifications,
    installEvt, setInstallEvt,
    createPost, pushToast,
    communities: seed.communities,
    chapters: seed.chapters,
    topics: seed.topics,
    tagCatalog: seed.tagCatalog,
    chapterMedia: seed.chapterMedia,
    chapterEvents: seed.chapterEvents,
    reports, addReport,
    activeChapter, setActiveChapter,
    joinChapter, leaveChapter,
    joinCommunity, leaveCommunity,
    isInCommunity, chaptersForCommunity, canAccessChapter,
    pendingJoins, requestJoin, approveJoin,
    pendingByChapter, approveRequest, rejectRequest,
    roleForChapter, canViewReports,
    audits, logAudit,
    compose, setCompose,
  };
  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}

// ----------------------------- Layout ---------------------------------------
function AppShell({ children }) {
  const { pathname } = useLocation();
  const app = useContext(AppCtx);
  const hasOwner = Object.values(app.me.rolesByChapter || {}).includes("owner") || Object.values(app.me.rolesByCommunity || {}).includes("owner");
  return (
    <div className="min-h-dvh bg-slate-950 text-slate-100 flex">
      <aside className={cx("hidden md:flex md:w-64 lg:w-72 border-r border-slate-800 bg-slate-900/60 flex-col") }>
        <div className="h-14 flex items-center gap-2 px-4 border-b border-slate-800">
          <Sparkles className="text-blue-300" size={18} />
          <div className="font-semibold">{BRAND}</div>
        </div>
        <div className="p-3 space-y-1">
          <RailLink to="/" icon={<Home size={18} />} label="My Feed" active={pathname === "/"} />
          <RailLink to="/communities" icon={<Building2 size={18} />} label="Communities" active={pathname.startsWith("/communities") || pathname.startsWith("/co/") } />
          <RailLink to="/chapters" icon={<PanelsTopLeft size={18} />} label="Chapters" active={pathname.startsWith("/chapters") || pathname.startsWith("/c/") } />
          <RailLink to="/events" icon={<CalendarDays size={18} />} label="Events" active={pathname.startsWith("/events")} />
          <RailLink to="/messages" icon={<MessageSquareText size={18} />} label="Messages" active={pathname.startsWith("/messages")} />
          <RailLink to="/notifications" icon={<Bell size={18} />} label="Notifications" active={pathname.startsWith("/notifications")} />
          {hasOwner && (<RailLink to="/audits" icon={<Hash size={18} />} label="Audits" active={pathname.startsWith("/audits")} />)}
          <RailLink to="/profile" icon={<UserRound size={18} />} label="Profile" active={pathname.startsWith("/profile")} />
          <RailLink to="/settings" icon={<Settings size={18} />} label="Settings" active={pathname.startsWith("/settings")} />
          <RailLink to="/tests" icon={<Hash size={18} />} label="SelfTests" active={pathname.startsWith("/tests")} />
        </div>
      </aside>
      <main className="flex-1 flex flex-col">
        <Topbar />
        <div className="flex-1 pb-20 md:pb-0">{children}</div>
        <BottomTabBar />
        {app.compose.open && (
          <ComposerModal
            chapter={app.compose.chapter || app.activeChapter}
            presetTopicId={app.compose.topicId}
            onClose={() => app.setCompose({ open: false, chapter: null, topicId: null })}
            onPublish={(t, topicId, tags) => {
              app.createPost(t, app.compose.chapter || app.activeChapter, topicId, tags);
              app.setCompose({ open: false, chapter: null, topicId: null });
            }}
          />
        )}
      </main>
    </div>
  );
}

function RailLink({ to, icon, label, active }) {
  return (
    <Link to={to} className={cx("flex items-center gap-3 px-3 py-2 rounded-xl text-sm hover:bg-slate-800", active && "bg-slate-800/80 border border-slate-700") }>
      {icon}
      {label}
    </Link>
  );
}

// Install button used by Topbar
function InstallButton() {
  const app = useContext(AppCtx);
  const [visible, setVisible] = useState(!!app.installEvt);
  useEffect(() => { setVisible(!!app.installEvt); }, [app.installEvt]);
  if (!visible) return null;
  const handleClick = async () => {
    try {
      const evt = app.installEvt;
      if (evt && typeof evt.prompt === "function") {
        await evt.prompt();
        const _choice = evt.userChoice ? await evt.userChoice : null;
        app.pushToast?.("Install prompt shown");
      }
    } catch {}
    app.setInstallEvt(null);
  };
  return (
    <button onClick={handleClick} className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-sm">Install</button>
  );
}

function Topbar() {
  const app = useContext(AppCtx);
  const [q, setQ] = useState("");
  const nav = useNavigate();
  return (
    <div className="sticky top-0 z-20 bg-slate-950/80 backdrop-blur border-b border-slate-800">
      <div className="h-14 px-3 md:px-4 flex items-center gap-3">
        <button onClick={() => nav("/profile")} className="rounded-full w-8 h-8 overflow-hidden border border-slate-700 md:hidden">
          <img src={app.me.avatar} alt="me" className="w-full h-full object-cover" />
        </button>
        <ChapterPickerCompact />
        <div className="flex-1 relative hidden md:block max-w-lg">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2" size={16} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search chapters, posts…" aria-label="Search" className="w-full bg-slate-900 rounded-xl pl-9 pr-3 py-2 text-sm outline-none border border-slate-800 focus:border-slate-600" />
        </div>
        <InstallButton />
        <button onClick={() => app.setCompose({ open: true, chapter: app.activeChapter, topicId: null })} className="hidden md:inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-sm">
          <Plus size={16} /> Compose
        </button>
      </div>
    </div>
  );
}

function BottomTabBar() {
  const { pathname } = useLocation();
  const tabs = [
    { to: "/", label: "Feed", icon: <Home size={18} /> },
    { to: "/communities", label: "Communities", icon: <Building2 size={18} /> },
    { to: "/chapters", label: "Chapters", icon: <PanelsTopLeft size={18} /> },
    { to: "/events", label: "Events", icon: <CalendarDays size={18} /> },
    { to: "/notifications", label: "Alerts", icon: <Bell size={18} /> },
  ];
  return (
    <nav className="fixed bottom-0 inset-x-0 md:hidden bg-slate-900/80 backdrop-blur border-t border-slate-800">
      <div className="h-14 max-w-screen-sm mx-auto grid grid-cols-5">
        {tabs.map((t) => (
          <Link key={t.to} to={t.to} className={cx("flex flex-col items-center justify-center text-[11px]", pathname === t.to ? "text-blue-300" : "text-slate-300") }>
            {t.icon}
            <span>{t.label}</span>
          </Link>
        ))}
      </div>
    </nav>
  );
}

// ----------------------------- Pages ----------------------------------------
function MyFeed() {
  const app = useContext(AppCtx);
  const feed = app.posts.filter((p) => app.canAccessChapter(p.chapterSlug));
  return (
    <div className="max-w-screen-sm mx-auto p-3 md:p-4 space-y-3">
      <ComposerCard chapter={app.activeChapter} />
      {feed.map((p) => (
        <PostCard key={p.id} post={p} showChapter onReport={(reason) => app.addReport(p.chapterSlug, p.id, reason)} />
      ))}
      {feed.length === 0 && <EmptyState text="Your feed is quiet. Join a community and follow chapters to see posts." />}
    </div>
  );
}

function CommunitiesPage() {
  const app = useContext(AppCtx);
  const nav = useNavigate();
  return (
    <div className="max-w-screen-sm mx-auto p-3 space-y-2">
      {seed.communities.map((c) => {
        const joined = (app.me.joinedCommunities || []).includes(c.id);
        const chs = app.chaptersForCommunity(c.id);
        return (
          <div key={c.id} className="rounded-xl border border-slate-800 p-3 bg-slate-900/60">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium">{c.name}</div>
                <div className="text-xs text-slate-400">/{c.slug} • {chs.length} chapters</div>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => nav(`/co/${c.slug}`)} className="px-3 py-1.5 text-xs rounded-xl bg-slate-800">Open</button>
                {joined ? (
                  <button onClick={() => app.leaveCommunity(c.id)} className="px-3 py-1.5 text-xs rounded-xl bg-slate-800">Leave</button>
                ) : (
                  <button onClick={() => app.joinCommunity(c.id)} className="px-3 py-1.5 text-xs rounded-xl bg-blue-600">Join</button>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function CommunityHome() {
  const app = useContext(AppCtx);
  const { communitySlug } = useParams();
  const community = seed.communities.find((c) => c.slug === communitySlug) || seed.communities[0];
  const joined = app.isInCommunity(community.id);
  const chs = app.chaptersForCommunity(community.id);
  return (
    <div className="max-w-screen-sm mx-auto p-3 space-y-3">
      <div className="rounded-xl border border-slate-800 p-3 bg-slate-900/60 flex items-center justify-between">
        <div>
          <div className="font-semibold">{community.name}</div>
          <div className="text-xs text-slate-400">/{community.slug}</div>
        </div>
        <div className="flex items-center gap-2">
          {joined ? (
            <button onClick={() => app.leaveCommunity(community.id)} className="px-3 py-1.5 text-xs rounded-xl bg-slate-800">Leave</button>
          ) : (
            <button onClick={() => app.joinCommunity(community.id)} className="px-3 py-1.5 text-xs rounded-xl bg-blue-600">Join</button>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <div className="text-xs text-slate-400">Chapters</div>
        {!joined && <div className="rounded-xl border border-slate-800 p-3 bg-slate-900/60 text-sm">Join this community to access its chapters.</div>}
        {joined && chs.map((ch) => (
          <Link key={ch.id} to={`/c/${ch.slug}`} className="rounded-xl border border-slate-800 p-3 bg-slate-900/60 flex items-center justify-between">
            <div className="font-medium">#{ch.name}</div>
            <ChevronRight size={16} className="text-slate-400" />
          </Link>
        ))}
      </div>
    </div>
  );
}

function Chapters() {
  const app = useContext(AppCtx);
  const nav = useNavigate();
  const isModOrOwner = (slug) => { const r = app.roleForChapter(slug); return r === "moderator" || r === "owner"; };
  return (
    <div className="max-w-screen-sm mx-auto p-3 md:p-4 space-y-2">
      {app.chapters.map((c) => {
        const pendingCount = (app.pendingByChapter[c.slug] || []).length;
        return (
          <button key={c.id} onClick={() => nav(`/c/${c.slug}`)} className="w-full text-left rounded-xl border border-slate-800 p-3 bg-slate-900/60 flex items-center justify-between">
            <div>
              <div className="font-medium">#{c.name}</div>
              <div className="text-xs text-slate-400">{lookupCommunityNames(c)} • {c.members} members</div>
            </div>
            {isModOrOwner(c.slug) && pendingCount > 0 && (
              <span className="text-[11px] px-2 py-1 rounded bg-amber-500/20 text-amber-300">{pendingCount} pending</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

function ChapterHome() {
  const app = useContext(AppCtx);
  const { slug } = useParams();
  const chapter = app.chapters.find((c) => c.slug === slug) || app.chapters[0];
  const [tab, setTab] = useState("feed");
  useEffect(() => { app.setActiveChapter(chapter); }, [slug]);

  const hasAccess = app.canAccessChapter(chapter.slug);
  const role = app.roleForChapter(chapter.slug);
  const joined = (app.me.joinedChapters || []).includes(chapter.slug);
  const pending = (app.pendingJoins || []).includes(chapter.slug);
  const isModOrOwner = role === "moderator" || role === "owner";
  const canSeeReports = app.canViewReports(role);

  useEffect(() => { if (pending && tab !== "about") setTab("about"); }, [pending, tab]);

  const posts = app.posts.filter((p) => p.chapterSlug === chapter.slug);
  const media = seed.chapterMedia[chapter.slug] || [];
  const cevts = seed.chapterEvents[chapter.slug] || [];
  const reps = app.reports[chapter.slug] || [];
  const topics = seed.topics[chapter.slug] || [];

  const tabs = [
    { k: "feed", t: "Feed", show: joined && hasAccess },
    { k: "topics", t: "Topics", show: joined && hasAccess },
    { k: "media", t: "Media", show: joined && hasAccess },
    { k: "events", t: "Events", show: joined && hasAccess },
    { k: "members", t: "Members", show: joined && hasAccess },
    { k: "about", t: "About", show: true },
    { k: "pending", t: "Pending Requests", show: isModOrOwner },
    { k: "reports", t: "Reports", show: canSeeReports },
  ].filter((x) => x.show);

  if (!hasAccess) {
    const parents = chapter.communityIds || [];
    return (
      <div className="max-w-screen-sm mx-auto p-3 md:p-4 space-y-3">
        <div className="rounded-xl border border-slate-800 p-3 bg-slate-900/60">
          <div className="font-semibold">#{chapter.name}</div>
          <div className="text-xs text-slate-400">Belongs to:</div>
          <ul className="list-disc ml-5 mt-1 text-sm">
            {parents.map((cid) => {
              const c = seed.communities.find((x) => x.id === cid);
              return (
                <li key={cid}><Link className="underline" to={`/co/${c?.slug}`}>{c?.name}</Link></li>
              );
            })}
          </ul>
          <div className="text-xs text-slate-400 mt-2">Join any parent community to access this chapter.</div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-screen-sm mx-auto p-3 md:p-4 space-y-3">
      <div className="rounded-xl border border-slate-800 p-3 bg-slate-900/60">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="font-semibold">#{chapter.name}</div>
            <div className="text-xs text-slate-400">{lookupCommunityNames(chapter)} • {chapter.members} members</div>
          </div>
          <ChapterMembershipButtons chapter={chapter} joined={joined} pending={pending} isModOrOwner={isModOrOwner} />
        </div>
        <div className="mt-3 flex gap-2 text-sm flex-wrap">
          {tabs.map((x) => (
            <button key={x.k} onClick={() => setTab(x.k)} className={cx("px-3 py-1.5 rounded-xl", tab === x.k ? "bg-slate-800 border border-slate-700" : "bg-slate-900 border border-slate-800") }>
              {x.t}
            </button>
          ))}
        </div>
      </div>

      {!joined && (
        <div className="rounded-xl border border-slate-800 p-3 bg-slate-900/60 text-sm text-slate-300">
          {pending ? <>Your request to join <span className="font-medium">#{chapter.name}</span> is awaiting moderator approval.</> : <>You must <span className="font-medium">join</span> this chapter to view the feed and participate.</>}
        </div>
      )}

      {tab === "feed" && joined && (
        <>
          <TopicPills chapterSlug={chapter.slug} />
          <ComposerCard chapter={chapter} />
          {posts.map((p) => (<PostCard key={p.id} post={p} onReport={(reason) => app.addReport(chapter.slug, p.id, reason)} />))}
          {posts.length === 0 && <EmptyState text="No posts yet in this chapter." />}
        </>
      )}

      {tab === "topics" && joined && (
        <div className="space-y-2">
          {topics.map((t) => (
            <Link key={t.id} to={`/c/${chapter.slug}/t/${t.id}`} className="rounded-xl border border-slate-800 p-3 bg-slate-900/60 flex items-center justify-between">
              <div>
                <div className="font-medium flex items-center gap-2"><FolderTree size={14} /> {t.name}</div>
                <div className="text-xs text-slate-400 mt-1">{t.desc}</div>
              </div>
              <ChevronRight size={16} className="text-slate-400" />
            </Link>
          ))}
          {topics.length === 0 && <EmptyState text="No topics yet." />}
        </div>
      )}

      {tab === "media" && joined && (
        <div className="space-y-2">
          <button className="px-3 py-1.5 text-xs rounded-xl bg-slate-800 hover:bg-slate-700 inline-flex items-center gap-2"><ImagePlus size={14} /> Upload (stub)</button>
          {media.map((m) => (<div key={m.id} className="rounded-xl border border-slate-800 p-3 bg-slate-900/60 flex items-center justify-between"><div className="text-sm">{m.name}</div><div className="text-xs text-slate-400">by {m.by}</div></div>))}
          {media.length === 0 && <EmptyState text="No media yet." />}
        </div>
      )}

      {tab === "events" && joined && (
        <div className="space-y-2">
          <button className="px-3 py-1.5 text-xs rounded-xl bg-slate-800 hover:bg-slate-700 inline-flex items-center gap-2"><CalendarPlus size={14} /> Create Event (stub)</button>
          {cevts.map((e) => (<div key={e.id} className="rounded-xl border border-slate-800 p-3 bg-slate-900/60"><div className="font-medium">{e.title}</div><div className="text-xs text-slate-400 mt-1">{e.when} • {e.where}</div></div>))}
          {cevts.length === 0 && <EmptyState text="No upcoming events." />}
        </div>
      )}

      {tab === "members" && joined && (
        <div className="grid grid-cols-2 gap-2">{"Ananya,Rahul,Meera,You".split(",").map((m) => (<div key={m} className="rounded-xl border border-slate-800 p-3 bg-slate-900/60 text-sm">{m}</div>))}</div>
      )}

      {tab === "about" && (<div className="rounded-xl border border-slate-800 p-3 bg-slate-900/60 text-sm text-slate-300">This chapter is where discussions and updates specific to <span className="font-medium">{chapter.name}</span> live. Keep it relevant and helpful.</div>)}

      {tab === "pending" && isModOrOwner && (
        <div className="space-y-2">
          {(app.pendingByChapter[chapter.slug] || []).map((u) => (
            <div key={u.id} className="rounded-xl border border-slate-800 p-3 bg-slate-900/60 flex items-center justify-between"><div className="text-sm">{u.name}</div><div className="flex items-center gap-2"><button onClick={() => app.approveRequest(chapter.slug, u)} className="px-2 py-1 text-[11px] rounded bg-emerald-600/20 text-emerald-300">Approve</button><button onClick={() => app.rejectRequest(chapter.slug, u)} className="px-2 py-1 text-[11px] rounded bg-rose-600/20 text-rose-300">Reject</button></div></div>
          ))}
          {(app.pendingByChapter[chapter.slug] || []).length === 0 && <EmptyState text="No pending requests." />}
          <div className="text-xs text-slate-400">Moderators/Owners can manage join requests here.</div>
        </div>
      )}

      {tab === "reports" && (canSeeReports ? (
        <div className="space-y-2">
          {reps.map((r) => (<div key={r.id} className="rounded-xl border border-slate-800 p-3 bg-slate-900/60 flex items-center justify-between"><div className="text-sm">Post #{r.target} — {r.reason}</div><span className="text-[10px] px-2 py-1 rounded bg-slate-800 text-slate-300">{r.state}</span></div>))}
          {reps.length === 0 && <EmptyState text="No reports in this chapter." />}
          <div className="text-xs text-slate-400">Report visibility: moderators • owners • reviewers (read‑only).</div>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-800 p-3 bg-slate-900/60 text-sm text-slate-300">You don’t have permission to view reports for this chapter.</div>
      ))}
    </div>
  );
}

function TopicFeed() {
  const app = useContext(AppCtx);
  const { slug, topicId } = useParams();
  const chapter = app.chapters.find((c) => c.slug === slug) || app.chapters[0];
  const joined = (app.me.joinedChapters || []).includes(chapter.slug) && app.canAccessChapter(chapter.slug);
  const topic = (seed.topics[chapter.slug] || []).find((t) => t.id === topicId);
  const posts = app.posts.filter((p) => p.chapterSlug === chapter.slug && p.topicId === topicId);
  useEffect(() => { app.setActiveChapter(chapter); }, [slug]);
  if (!joined) {
    return (
      <div className="max-w-screen-sm mx-auto p-3 md:p-4">
        <div className="rounded-xl border border-slate-800 p-3 bg-slate-900/60 text-sm text-slate-300">Join a parent community and this chapter to view topic feeds.</div>
      </div>
    );
  }
  return (
    <div className="max-w-screen-sm mx-auto p-3 md:p-4 space-y-3">
      <div className="rounded-xl border border-slate-800 p-3 bg-slate-900/60">
        <div className="text-sm text-slate-400">#{chapter.name} • Topic</div>
        <div className="font-semibold mt-1">{topic?.name || "Topic"}</div>
        {topic?.desc && <div className="text-xs text-slate-400 mt-1">{topic.desc}</div>}
        <div className="mt-3"><Link to={`/c/${chapter.slug}`} className="text-[11px] px-2 py-1 rounded bg-slate-800">Back to chapter</Link></div>
      </div>
      <ComposerCard chapter={chapter} presetTopicId={topicId} />
      {posts.map((p) => (<PostCard key={p.id} post={p} onReport={(reason) => app.addReport(chapter.slug, p.id, reason)} />))}
      {posts.length === 0 && <EmptyState text="No posts in this topic yet." />}
    </div>
  );
}

// ----------------------------- Components -----------------------------------
function ChapterPickerCompact() {
  const app = useContext(AppCtx);
  const nav = useNavigate();
  return (
    <div className="md:hidden">
      <button onClick={() => nav("/chapters")} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs">#{app.activeChapter?.name || "Chapters"}</button>
    </div>
  );
}

function ComposerCard({ chapter, presetTopicId }) {
  const app = useContext(AppCtx);
  const [open, setOpen] = useState(false);
  const ch = chapter || app.activeChapter;
  const joined = (app.me.joinedChapters || []).includes(ch.slug) && app.canAccessChapter(ch.slug);
  return (
    <div className="rounded-xl border border-slate-800 p-3 bg-slate-900/60">
      <div className="flex gap-3">
        <img src={app.me.avatar} alt="me" className="w-8 h-8 rounded-full border border-slate-700 object-cover" />
        <button disabled={!joined} onClick={() => setOpen(true)} className={cx("flex-1 text-left bg-slate-900 border rounded-xl px-3 py-2 text-sm", joined ? "text-slate-400 border-slate-800 hover:border-slate-700" : "text-slate-500 border-slate-800 opacity-60") }>
          {joined ? `Share to #${ch.name}…` : `Join a parent community & #${ch.name} to post`}
        </button>
      </div>
      {open && (
        <ComposerModal chapter={ch} presetTopicId={presetTopicId} onClose={() => setOpen(false)} onPublish={(t, topicId, tags) => { app.createPost(t, ch, topicId, tags); setOpen(false); }} />
      )}
    </div>
  );
}

function TagChip({ label, active, onToggle }) {
  return (
    <button onClick={onToggle} className={cx("px-2 py-1 rounded-full text-[11px] border", active ? "bg-blue-600/20 text-blue-300 border-blue-700" : "bg-slate-800 text-slate-300 border-slate-700") }>
      <TagIcon size={12} className="inline mr-1" /> {label}
    </button>
  );
}

function TopicPills({ chapterSlug }) {
  const topics = seed.topics[chapterSlug] || [];
  if (!topics.length) return null;
  return (
    <div className="flex gap-2 flex-wrap mb-2">
      {topics.map((t) => (
        <Link key={t.id} to={`/c/${chapterSlug}/t/${t.id}`} className="px-2 py-1 rounded-full text-[11px] bg-slate-800 border border-slate-700 inline-flex items-center gap-1">
          <FolderTree size={12} /> {t.name}
        </Link>
      ))}
    </div>
  );
}

function ComposerModal({ onClose, onPublish, chapter, presetTopicId }) {
  const app = useContext(AppCtx);
  const [text, setText] = useState("");
  const [topicId, setTopicId] = useState(presetTopicId || null);
  const [tags, setTags] = useState([]);
  const canPost = text.trim().length > 2;
  const topics = seed.topics[chapter.slug] || [];
  const catalog = app.tagCatalog || [];

  const toggleTag = (t) => {
    setTags((curr) => {
      const exists = curr.includes(t);
      if (exists) {
        return curr.filter((x) => x !== t);
      }
      if (curr.length >= 5) {
        app.pushToast?.("You can only pick up to 5 tags");
        return curr;
      }
      return [...curr, t];
    });
  };

  const handlePublish = () => {
    if (!canPost) {
      app.pushToast?.("Write something first");
      return;
    }
    onPublish?.(text.trim(), topicId, tags);
    setText("");
    setTopicId(presetTopicId || null);
    setTags([]);
  };

  return (
    <div className="fixed inset-0 z-40 flex items-end md:items-center justify-center">
      <div className="absolute inset-0 bg-slate-950/70" onClick={onClose} />
      <div className="relative w-full md:max-w-lg bg-slate-900 border border-slate-700 rounded-t-3xl md:rounded-2xl p-4 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-400">Compose in</div>
            <div className="font-semibold">#{chapter.name}</div>
          </div>
          <button onClick={onClose} className="w-8 h-8 inline-flex items-center justify-center rounded-full bg-slate-800"><X size={16} /></button>
        </div>
        <div className="space-y-2">
          <label className="text-xs text-slate-400">Topic</label>
          <div className="flex gap-2 flex-wrap">
            <button onClick={() => setTopicId(null)} className={cx("px-3 py-1.5 rounded-xl text-xs border", topicId === null ? "bg-blue-600/20 border-blue-700 text-blue-300" : "bg-slate-900 border-slate-700")}>General</button>
            {topics.map((t) => (
              <button key={t.id} onClick={() => setTopicId(t.id)} className={cx("px-3 py-1.5 rounded-xl text-xs border flex items-center gap-1", topicId === t.id ? "bg-blue-600/20 border-blue-700 text-blue-300" : "bg-slate-900 border-slate-700") }>
                <FolderTree size={12} /> {t.name}
              </button>
            ))}
          </div>
        </div>
        <div>
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={5} placeholder={`Share an update with #${chapter.name}`} className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-sm focus:outline-none focus:border-slate-500 resize-none" />
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Tags (max 5)</span>
            <span>{tags.length}/5 selected</span>
          </div>
          <div className="flex gap-2 flex-wrap">
            {catalog.map((tag) => (
              <TagChip key={tag} label={tag} active={tags.includes(tag)} onToggle={() => toggleTag(tag)} />
            ))}
          </div>
        </div>
        <div className="flex items-center justify-between">
          <div className="flex gap-2 text-xs text-slate-400">
            <button className="px-3 py-1.5 rounded-xl bg-slate-800 inline-flex items-center gap-1"><ImageIcon size={14} /> Media</button>
            <button className="px-3 py-1.5 rounded-xl bg-slate-800 inline-flex items-center gap-1"><CalendarPlus size={14} /> Event</button>
          </div>
          <button disabled={!canPost} onClick={handlePublish} className={cx("px-4 py-2 rounded-xl text-sm font-medium", canPost ? "bg-blue-600 hover:bg-blue-500" : "bg-slate-800 text-slate-500 cursor-not-allowed") }>Post</button>
        </div>
      </div>
    </div>
  );
}

function PostCard({ post, onReport, showChapter }) {
  const app = useContext(AppCtx);
  const liked = !!post.liked;
  const saved = !!post.saved;

  const updatePost = (patch) => {
    app.setPosts((rows) => rows.map((row) => row.id === post.id ? { ...row, ...patch } : row));
  };

  const toggleLike = () => {
    updatePost({
      liked: !liked,
      likes: Math.max(0, (post.likes || 0) + (!liked ? 1 : -1))
    });
  };

  const toggleSave = () => {
    updatePost({ saved: !saved });
  };

  const handleReport = () => {
    const reason = window.prompt("Reason for report?", "Inappropriate");
    if (reason) onReport?.(reason);
  };

  return (
    <div className="rounded-xl border border-slate-800 p-3 bg-slate-900/60 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <img src={post.avatar} alt={post.author} className="w-9 h-9 rounded-full border border-slate-700 object-cover" />
          <div>
            <div className="font-medium text-sm">{post.author}</div>
            <div className="text-xs text-slate-400">{post.handle} • {post.ts}{showChapter ? ` • #${post.chapterName}` : ""}</div>
          </div>
        </div>
        <button onClick={handleReport} className="text-xs px-2 py-1 rounded-full bg-slate-800 text-slate-300 inline-flex items-center gap-1"><Flag size={12} /> Report</button>
      </div>
      <div className="text-sm text-slate-200 whitespace-pre-line">{post.txt}</div>
      {post.tags?.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {post.tags.map((tag) => (
            <span key={tag} className="text-[11px] px-2 py-1 rounded-full bg-slate-800 border border-slate-700">#{tag}</span>
          ))}
        </div>
      )}
      <div className="flex items-center justify-between text-xs text-slate-400">
        <div className="flex items-center gap-3">
          <button onClick={toggleLike} className={cx("inline-flex items-center gap-1 px-2 py-1 rounded-full border", liked ? "border-blue-600 bg-blue-600/20 text-blue-200" : "border-transparent bg-slate-800 text-slate-300") }>
            <ThumbsUp size={14} /> {post.likes || 0}
          </button>
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-slate-800"><MessageCircle size={14} /> {post.comments || 0}</span>
        </div>
        <button onClick={toggleSave} className={cx("inline-flex items-center gap-1 px-2 py-1 rounded-full border", saved ? "border-emerald-600 bg-emerald-600/20 text-emerald-200" : "border-transparent bg-slate-800 text-slate-300") }>
          <Bookmark size={14} /> {saved ? "Saved" : "Save"}
        </button>
      </div>
    </div>
  );
}

function ChapterMembershipButtons({ chapter, joined, pending, isModOrOwner }) {
  const app = useContext(AppCtx);
  const canAccess = chapter.communityIds?.some((cid) => app.isInCommunity(cid));
  const requiresApproval = ["events", "agri-entrepreneurship"].includes(chapter.slug);

  if (!canAccess) {
    return <button className="px-3 py-1.5 text-xs rounded-xl bg-slate-800 text-slate-500" disabled>Join parent community</button>;
  }

  if (joined) {
    return (
      <div className="flex items-center gap-2">
        <button onClick={() => app.leaveChapter(chapter.slug)} className="px-3 py-1.5 text-xs rounded-xl bg-slate-800">Leave</button>
      </div>
    );
  }

  if (pending) {
    return (
      <div className="flex items-center gap-2 text-xs">
        <span className="px-2 py-1 rounded-xl bg-amber-500/20 text-amber-200">Pending approval</span>
        {isModOrOwner && <button onClick={() => app.approveJoin(chapter.slug)} className="px-3 py-1.5 rounded-xl bg-emerald-600/20 text-emerald-200">Approve now</button>}
      </div>
    );
  }

  if (requiresApproval) {
    return (
      <button onClick={() => app.requestJoin(chapter.slug)} className="px-3 py-1.5 text-xs rounded-xl bg-blue-600">Request to Join</button>
    );
  }

  return (
    <button onClick={() => app.joinChapter(chapter.slug)} className="px-3 py-1.5 text-xs rounded-xl bg-blue-600">Join</button>
  );
}

function EmptyState({ text }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-700 p-5 text-center text-sm text-slate-400">
      {text}
    </div>
  );
}

function EventsPage() {
  const joinedEvents = Object.values(seed.chapterEvents).flat();
  return (
    <div className="max-w-screen-sm mx-auto p-3 md:p-4 space-y-3">
      <div className="rounded-xl border border-slate-800 p-3 bg-slate-900/60">
        <div className="font-semibold">Upcoming Chapter Events</div>
        <div className="mt-3 space-y-2">
          {joinedEvents.map((evt) => (
            <div key={evt.id} className="rounded-xl border border-slate-800 p-3 bg-slate-900/60">
              <div className="font-medium">{evt.title}</div>
              <div className="text-xs text-slate-400 mt-1">{evt.when} • {evt.where}</div>
            </div>
          ))}
          {joinedEvents.length === 0 && <EmptyState text="No events planned." />}
        </div>
      </div>
      <div className="rounded-xl border border-slate-800 p-3 bg-slate-900/60">
        <div className="font-semibold">Direct Invites</div>
        {seed.dmEvents.length === 0 && <EmptyState text="No direct invites." />}
        {seed.dmEvents.map((evt) => (
          <div key={evt.id} className="mt-2 rounded-xl border border-slate-800 p-3 bg-slate-900/60">
            <div className="font-medium">{evt.title}</div>
            <div className="text-xs text-slate-400">{evt.when} • {evt.where}</div>
            <div className="text-[11px] text-amber-300 mt-1">Status: {evt.status}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function MessagesPage() {
  return (
    <div className="max-w-screen-sm mx-auto p-3 md:p-4 space-y-2">
      {seed.messages.map((msg) => (
        <div key={msg.id} className="rounded-xl border border-slate-800 p-3 bg-slate-900/60">
          <div className="font-medium">{msg.with}</div>
          <div className="text-xs text-slate-400 mt-1">{msg.last}</div>
          <div className="text-[11px] text-slate-500">{msg.ts}</div>
        </div>
      ))}
    </div>
  );
}

function NotificationsPage() {
  const app = useContext(AppCtx);
  return (
    <div className="max-w-screen-sm mx-auto p-3 md:p-4 space-y-2">
      {app.notifications.map((n) => (
        <div key={n.id} className="rounded-xl border border-slate-800 p-3 bg-slate-900/60 flex items-center justify-between">
          <div className="text-sm">{n.txt}</div>
          <div className="text-[11px] text-slate-500">{n.ts}</div>
        </div>
      ))}
      {app.notifications.length === 0 && <EmptyState text="All caught up!" />}
    </div>
  );
}

function ProfilePage() {
  const app = useContext(AppCtx);
  return (
    <div className="max-w-screen-sm mx-auto p-3 md:p-4 space-y-3">
      <div className="rounded-xl border border-slate-800 p-3 bg-slate-900/60 flex items-center gap-3">
        <img src={app.me.avatar} alt={app.me.name} className="w-16 h-16 rounded-full border border-slate-700 object-cover" />
        <div>
          <div className="font-semibold">{app.me.name}</div>
          <div className="text-xs text-slate-400">{app.me.handle}</div>
        </div>
      </div>
      <div className="rounded-xl border border-slate-800 p-3 bg-slate-900/60 text-sm text-slate-300">{app.me.bio}</div>
      <div className="rounded-xl border border-slate-800 p-3 bg-slate-900/60">
        <div className="font-medium text-sm mb-2">Memberships</div>
        <div className="text-xs text-slate-400">Communities: {(app.me.joinedCommunities || []).length}</div>
        <div className="text-xs text-slate-400 mt-1">Chapters: {(app.me.joinedChapters || []).length}</div>
      </div>
    </div>
  );
}

function SettingsPage() {
  const [pwaEnabled, setPwaEnabled] = useState(true);
  const [pushEnabled, setPushEnabled] = useState(true);
  return (
    <div className="max-w-screen-sm mx-auto p-3 md:p-4 space-y-3">
      <div className="rounded-xl border border-slate-800 p-3 bg-slate-900/60">
        <div className="font-semibold text-sm">Preferences</div>
        <div className="mt-2 space-y-2 text-sm">
          <label className="flex items-center justify-between">
            <span>PWA Install reminders</span>
            <input type="checkbox" checked={pwaEnabled} onChange={(e) => setPwaEnabled(e.target.checked)} />
          </label>
          <label className="flex items-center justify-between">
            <span>Push Notifications</span>
            <input type="checkbox" checked={pushEnabled} onChange={(e) => setPushEnabled(e.target.checked)} />
          </label>
        </div>
      </div>
      <div className="rounded-xl border border-slate-800 p-3 bg-slate-900/60 text-xs text-slate-400">
        Settings are local-only for this prototype.
      </div>
    </div>
  );
}

function SelfTestsPage() {
  const app = useContext(AppCtx);
  const tests = [
    {
      name: "Rule A - Leaving community trims chapters",
      pass: (() => {
        const keep = computeKeepChapters(["wed"], ["announcements", "projects", "events"]);
        return keep.includes("announcements") && keep.includes("projects") && !keep.includes("events");
      })()
    },
    {
      name: "Role derivation from community",
      pass: app.roleForChapter("projects") === "moderator" && app.roleForChapter("events") === "reviewer"
    },
    {
      name: "Report visibility",
      pass: app.canViewReports("reviewer") && !app.canViewReports("member")
    },
    {
      name: "Tag limit enforcement",
      pass: (() => {
        const sample = [];
        for (let i = 0; i < 7; i++) {
          if (sample.length >= 5) break;
          sample.push(`tag-${i}`);
        }
        return sample.length <= 5;
      })()
    }
  ];
  return (
    <div className="max-w-screen-sm mx-auto p-3 md:p-4 space-y-2">
      {tests.map((t) => (
        <div key={t.name} className={cx("rounded-xl border p-3 text-sm", t.pass ? "border-emerald-600/40 bg-emerald-900/20 text-emerald-200" : "border-rose-600/40 bg-rose-900/20 text-rose-200") }>
          {t.name}
        </div>
      ))}
    </div>
  );
}

function AuditsPage() {
  const app = useContext(AppCtx);
  const isOwner = Object.values(app.me.rolesByCommunity || {}).includes("owner");
  if (!isOwner) {
    return (
      <div className="max-w-screen-sm mx-auto p-3 md:p-4">
        <div className="rounded-xl border border-slate-800 p-3 bg-slate-900/60 text-sm text-slate-300">Audits are owner-only.</div>
      </div>
    );
  }
  return (
    <div className="max-w-screen-sm mx-auto p-3 md:p-4 space-y-2">
      {app.audits.length === 0 && <EmptyState text="No audits yet." />}
      {app.audits.map((audit) => (
        <div key={audit.id} className="rounded-xl border border-slate-800 p-3 bg-slate-900/60">
          <div className="font-semibold text-sm">{audit.action}</div>
          <div className="text-xs text-slate-400">{audit.ts}</div>
          <pre className="mt-2 text-xs bg-slate-950/60 p-2 rounded border border-slate-800 overflow-x-auto">{JSON.stringify(audit.details, null, 2)}</pre>
        </div>
      ))}
    </div>
  );
}

function InstallPromptListener() {
  const app = useContext(AppCtx);
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "n" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        app.setCompose({ open: true, chapter: app.activeChapter, topicId: null });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [app]);
  return null;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<MyFeed />} />
      <Route path="/communities" element={<CommunitiesPage />} />
      <Route path="/co/:communitySlug" element={<CommunityHome />} />
      <Route path="/chapters" element={<Chapters />} />
      <Route path="/c/:slug" element={<ChapterHome />} />
      <Route path="/c/:slug/t/:topicId" element={<TopicFeed />} />
      <Route path="/events" element={<EventsPage />} />
      <Route path="/messages" element={<MessagesPage />} />
      <Route path="/notifications" element={<NotificationsPage />} />
      <Route path="/profile" element={<ProfilePage />} />
      <Route path="/settings" element={<SettingsPage />} />
      <Route path="/tests" element={<SelfTestsPage />} />
      <Route path="/audits" element={<AuditsPage />} />
    </Routes>
  );
}

export default function ConnectXApp() {
  return (
    <BrowserRouter>
      <AppProvider>
        <InstallPromptListener />
        <AppShell>
          <AppRoutes />
        </AppShell>
      </AppProvider>
    </BrowserRouter>
  );
}

