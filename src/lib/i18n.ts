import type { LanguageCode } from "@/types/database";

export interface UIStrings {
  newChat: string;
  searchChats: string;
  library: string;
  pinned: string;
  today: string;
  yesterday: string;
  last7Days: string;
  last30Days: string;
  older: string;
  rename: string;
  pin: string;
  unpin: string;
  archive: string;
  unarchive: string;
  delete: string;
  settings: string;
  logout: string;
  share: string;
  welcomeHeading: string;
  inputPlaceholder: string;
  disclaimer: string;
  thinking: string;
  copy: string;
  copied: string;
  like: string;
  dislike: string;
  regenerate: string;
  edit: string;
  saveAndResend: string;
  cancel: string;
  stopGenerating: string;
  noHistory: string;
  suggestions: Array<{ title: string; subtitle: string; prompt: string }>;
  settingsTabs: {
    general: string;
    account: string;
    connections: string;
    personalization: string;
    data: string;
  };
  noConnectionTitle: string;
  noConnectionDesc: string;
  setupConnectionBtn: string;
}

const idStrings: UIStrings = {
  newChat: "Chat baru",
  searchChats: "Cari percakapan",
  library: "Koleksi",
  pinned: "Disematkan",
  today: "Hari ini",
  yesterday: "Kemarin",
  last7Days: "7 hari terakhir",
  last30Days: "30 hari terakhir",
  older: "Lebih lama",
  rename: "Ganti nama",
  pin: "Sematkan",
  unpin: "Lepas sematan",
  archive: "Arsipkan",
  unarchive: "Keluarkan dari arsip",
  delete: "Hapus",
  settings: "Pengaturan",
  logout: "Keluar",
  share: "Bagikan",
  welcomeHeading: "Apa yang bisa saya bantu?",
  inputPlaceholder: "Tanyakan apa saja kepada Ruvo",
  disclaimer: "Ruvo dapat membuat kesalahan. Periksa informasi penting.",
  thinking: "Ruvo sedang berpikir...",
  copy: "Salin",
  copied: "Disalin",
  like: "Suka",
  dislike: "Tidak suka",
  regenerate: "Buat ulang jawaban",
  edit: "Edit pesan",
  saveAndResend: "Simpan & Kirim",
  cancel: "Batal",
  stopGenerating: "Hentikan",
  noHistory: "Belum ada riwayat percakapan.",
  suggestions: [
    {
      title: "Buatkan saya kode website",
      subtitle: "Landing page, dashboard, atau komponen React",
      prompt: "Buatkan saya kode website landing page modern dan responsif menggunakan HTML dan Tailwind CSS.",
    },
    {
      title: "Bantu saya menulis",
      subtitle: "Email profesional, artikel, atau caption",
      prompt: "Bantu saya menulis email profesional untuk memperkenalkan produk baru kepada calon klien.",
    },
    {
      title: "Jelaskan sebuah topik",
      subtitle: "Konsep sains, teknologi, atau bisnis",
      prompt: "Jelaskan cara kerja kecerdasan buatan (LLM) dengan bahasa sederhana dan contoh sehari-hari.",
    },
    {
      title: "Berikan ide kreatif",
      subtitle: "Konten, nama brand, atau strategi proyek",
      prompt: "Berikan 5 ide kreatif untuk proyek aplikasi web yang berguna bagi pelajar dan pekerja remote.",
    },
  ],
  settingsTabs: {
    general: "Umum",
    account: "Akun",
    connections: "Koneksi AI",
    personalization: "Personalisasi",
    data: "Kontrol Data",
  },
  noConnectionTitle: "Hubungkan API AI terlebih dahulu",
  noConnectionDesc:
    "Ruvo menggunakan API Key milikmu secara aman (dienkripsi AES-256-GCM di server). Tambahkan koneksi OpenAI, Gemini, Claude, OpenRouter, DeepSeek, Groq, Mistral, atau Custom API untuk mulai mengobrol.",
  setupConnectionBtn: "Atur Koneksi AI",
};

const enStrings: UIStrings = {
  newChat: "New chat",
  searchChats: "Search chats",
  library: "Library",
  pinned: "Pinned",
  today: "Today",
  yesterday: "Yesterday",
  last7Days: "Last 7 days",
  last30Days: "Last 30 days",
  older: "Older",
  rename: "Rename",
  pin: "Pin",
  unpin: "Unpin",
  archive: "Archive",
  unarchive: "Unarchive",
  delete: "Delete",
  settings: "Settings",
  logout: "Sign out",
  share: "Share",
  welcomeHeading: "What can I help with?",
  inputPlaceholder: "Ask Ruvo anything",
  disclaimer: "Ruvo can make mistakes. Check important info.",
  thinking: "Ruvo is thinking...",
  copy: "Copy",
  copied: "Copied",
  like: "Good response",
  dislike: "Bad response",
  regenerate: "Regenerate response",
  edit: "Edit message",
  saveAndResend: "Save & Send",
  cancel: "Cancel",
  stopGenerating: "Stop",
  noHistory: "No conversations yet.",
  suggestions: [
    {
      title: "Build website code",
      subtitle: "Landing page, dashboard, or React component",
      prompt: "Create a modern responsive landing page using HTML and Tailwind CSS.",
    },
    {
      title: "Help me write",
      subtitle: "Professional emails, articles, or copy",
      prompt: "Help me write a concise, professional email introducing a new product to potential clients.",
    },
    {
      title: "Explain a topic",
      subtitle: "Science, technology, or business concepts",
      prompt: "Explain how large language models work in simple terms with everyday analogies.",
    },
    {
      title: "Give creative ideas",
      subtitle: "Content, brand names, or project concepts",
      prompt: "Give me 5 creative ideas for a useful web app for students and remote workers.",
    },
  ],
  settingsTabs: {
    general: "General",
    account: "Account",
    connections: "AI Connections",
    personalization: "Personalization",
    data: "Data Controls",
  },
  noConnectionTitle: "Connect an AI API first",
  noConnectionDesc:
    "Ruvo securely encrypts your own API keys with AES-256-GCM on the server. Add OpenAI, Gemini, Claude, OpenRouter, DeepSeek, Groq, Mistral, or a Custom API to start chatting.",
  setupConnectionBtn: "Configure AI Connection",
};

export function getStrings(lang: LanguageCode = "id"): UIStrings {
  return lang === "en" ? enStrings : idStrings;
}
