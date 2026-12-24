"use client";

import * as React from "react";
import {
  Plus,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Zap,
  ShieldCheck,
  Star,
} from "lucide-react";
import { toast } from "sonner";
import { useChatContext } from "@/components/chat/chat-context";
import { PROVIDER_LIST, getProviderMeta } from "@/lib/ai/providers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { AIProvider, PublicAIConnection } from "@/types/database";
import type { ProviderModel } from "@/lib/ai/types";

interface ConnectionFormState {
  connection_name: string;
  provider: AIProvider;
  api_key: string;
  base_url: string;
  model_id: string;
  temperature: number;
  max_tokens: number;
  top_p: number;
  system_prompt: string;
  streaming: boolean;
  is_default: boolean;
}

const DEFAULT_FORM: ConnectionFormState = {
  connection_name: "",
  provider: "openai",
  api_key: "",
  base_url: "https://api.openai.com/v1",
  model_id: "",
  temperature: 0.7,
  max_tokens: 4096,
  top_p: 1,
  system_prompt: "",
  streaming: true,
  is_default: true,
};

export function ConnectionsTab() {
  const { connections, refreshConnections, selectActiveConnection } =
    useChatContext();

  const [editing, setEditing] = React.useState<PublicAIConnection | null>(null);
  const [formOpen, setFormOpen] = React.useState(false);
  const [form, setForm] = React.useState<ConnectionFormState>(DEFAULT_FORM);
  const [showKey, setShowKey] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  const [models, setModels] = React.useState<ProviderModel[]>([]);
  const [loadingModels, setLoadingModels] = React.useState(false);

  const [testing, setTesting] = React.useState(false);
  const [testResult, setTestResult] = React.useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const [deleteTarget, setDeleteTarget] =
    React.useState<PublicAIConnection | null>(null);

  const meta = getProviderMeta(form.provider);

  const openCreateForm = () => {
    setEditing(null);
    setForm({
      ...DEFAULT_FORM,
      is_default: connections.length === 0,
    });
    setShowKey(false);
    setModels([]);
    setTestResult(null);
    setFormOpen(true);
  };

  const openEditForm = (conn: PublicAIConnection) => {
    setEditing(conn);
    setForm({
      connection_name: conn.connection_name,
      provider: conn.provider,
      api_key: "", // Never prefill plaintext key from server
      base_url: conn.base_url,
      model_id: conn.model_id,
      temperature: conn.temperature,
      max_tokens: conn.max_tokens,
      top_p: conn.top_p,
      system_prompt: conn.system_prompt,
      streaming: conn.streaming,
      is_default: conn.is_default,
    });
    setShowKey(false);
    setModels([]);
    setTestResult(null);
    setFormOpen(true);
  };

  const handleProviderChange = (provider: AIProvider) => {
    const nextMeta = getProviderMeta(provider);
    setForm((prev) => ({
      ...prev,
      provider,
      base_url: nextMeta.defaultBaseUrl,
      model_id: "",
      connection_name:
        prev.connection_name.trim() === "" ? nextMeta.label : prev.connection_name,
    }));
    setModels([]);
    setTestResult(null);
  };

  const handleLoadModels = async () => {
    if (!form.api_key.trim() && !editing) {
      toast.error("Masukkan API Key terlebih dahulu untuk memuat daftar model.");
      return;
    }

    setLoadingModels(true);
    try {
      const res = await fetch("/api/connections/models", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          connection_id: editing?.id,
          provider: form.provider,
          api_key: form.api_key.trim() || undefined,
          base_url: form.base_url.trim() || meta.defaultBaseUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(
          data.error ||
            "Gagal memuat daftar model. Kamu tetap dapat mengisi Model ID secara manual."
        );
        return;
      }
      const list = Array.isArray(data.models) ? data.models : [];
      setModels(list);
      if (list.length > 0) {
        toast.success(`Berhasil memuat ${list.length} model dari ${meta.shortLabel}.`);
        if (!form.model_id) {
          setForm((prev) => ({ ...prev, model_id: list[0].id }));
        }
      } else {
        toast.info("Provider tidak mengembalikan daftar model. Isi Model ID secara manual.");
      }
    } catch {
      toast.error("Gagal menghubungi server untuk memuat daftar model.");
    } finally {
      setLoadingModels(false);
    }
  };

  const handleTestConnection = async () => {
    if (!form.api_key.trim() && !editing) {
      toast.error("Masukkan API Key terlebih dahulu.");
      return;
    }
    if (!form.model_id.trim()) {
      toast.error("Pilih atau ketik Model ID terlebih dahulu.");
      return;
    }

    setTesting(true);
    setTestResult(null);
    try {
      const res = await fetch("/api/connections/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          connection_id: editing?.id,
          provider: form.provider,
          api_key: form.api_key.trim() || undefined,
          base_url: form.base_url.trim() || meta.defaultBaseUrl,
          model_id: form.model_id.trim(),
          temperature: form.temperature,
          max_tokens: form.max_tokens,
          top_p: form.top_p,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setTestResult({
          ok: false,
          message: data.error || "Tes koneksi gagal.",
        });
      } else {
        setTestResult({
          ok: true,
          message: `${data.message} (${data.latencyMs} ms)`,
        });
      }
    } catch {
      setTestResult({
        ok: false,
        message: "Gagal menghubungi server pengujian.",
      });
    } finally {
      setTesting(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.connection_name.trim()) {
      toast.error("Nama koneksi wajib diisi.");
      return;
    }
    if (!editing && !form.api_key.trim()) {
      toast.error("API Key wajib diisi.");
      return;
    }
    if (!form.model_id.trim()) {
      toast.error("Model ID wajib diisi.");
      return;
    }
    if (form.provider === "custom" && !form.base_url.trim()) {
      toast.error("Base URL wajib diisi untuk provider Custom.");
      return;
    }

    setSaving(true);
    try {
      const url = editing
        ? `/api/connections/${editing.id}`
        : "/api/connections";
      const method = editing ? "PATCH" : "POST";

      const payload: Record<string, unknown> = {
        connection_name: form.connection_name.trim(),
        provider: form.provider,
        base_url: form.base_url.trim() || meta.defaultBaseUrl,
        model_id: form.model_id.trim(),
        temperature: form.temperature,
        max_tokens: form.max_tokens,
        top_p: form.top_p,
        system_prompt: form.system_prompt,
        streaming: form.streaming,
        is_default: form.is_default,
      };

      if (form.api_key.trim()) {
        payload.api_key = form.api_key.trim();
      }

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error || "Gagal menyimpan koneksi AI.");
        return;
      }

      await refreshConnections();
      if (data.connection?.is_default && data.connection?.id) {
        await selectActiveConnection(data.connection.id);
      }
      toast.success(
        editing
          ? "Koneksi AI berhasil diperbarui."
          : "Koneksi AI baru berhasil disimpan & dienkripsi."
      );
      setFormOpen(false);
    } catch {
      toast.error("Gagal menghubungi server.");
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await fetch(`/api/connections/${deleteTarget.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        toast.error("Gagal menghapus koneksi.");
        return;
      }
      await refreshConnections();
      toast.success("Koneksi AI dihapus.");
      setDeleteTarget(null);
    } catch {
      toast.error("Gagal menghubungi server.");
    }
  };

  return (
    <div className="space-y-5">
      {/* Header row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold">Koneksi API AI</h3>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            Tambahkan beberapa provider AI sekaligus dan berpindah model langsung dari header chat.
          </p>
        </div>
        <Button size="sm" onClick={openCreateForm} className="shrink-0">
          <Plus className="h-4 w-4" />
          Tambah Koneksi
        </Button>
      </div>

      {/* Security note */}
      <div className="flex items-start gap-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-input)]/40 px-3.5 py-2.5 text-xs text-[var(--text-secondary)]">
        <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5" />
        <span className="leading-relaxed">
          Seluruh API Key dienkripsi di server menggunakan <strong>AES-256-GCM</strong> dengan
          nonce unik, tidak disimpan di browser, dan tidak pernah dikirim balik secara utuh.
        </span>
      </div>

      {/* Connection list */}
      {connections.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-color)] py-10 px-6 text-center">
          <p className="text-sm font-medium">Belum ada koneksi API tersimpan</p>
          <p className="mt-1 text-xs text-[var(--text-secondary)] max-w-sm mx-auto leading-relaxed">
            Dukung OpenAI, Google Gemini, Anthropic Claude, OpenRouter, DeepSeek, Groq,
            Mistral AI, atau endpoint Custom OpenAI-Compatible.
          </p>
          <Button size="sm" onClick={openCreateForm} className="mt-4">
            <Plus className="h-4 w-4" />
            Buat Koneksi Pertama
          </Button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {connections.map((conn) => {
            const pMeta = getProviderMeta(conn.provider);
            return (
              <div
                key={conn.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4 transition-colors hover:border-[#CFCFCF] dark:hover:border-[#555]"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold truncate">
                      {conn.connection_name}
                    </span>
                    <Badge variant="outline">{pMeta.shortLabel}</Badge>
                    {conn.is_default && (
                      <Badge variant="success" className="gap-1">
                        <Star className="h-3 w-3 fill-current" />
                        Default
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] font-mono truncate">
                    Model: {conn.model_id}
                  </p>
                  <p className="text-[11.5px] text-[var(--text-secondary)] font-mono">
                    API Key: {conn.masked_api_key}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {!conn.is_default && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => selectActiveConnection(conn.id)}
                    >
                      Jadikan Default
                    </Button>
                  )}
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    onClick={() => openEditForm(conn)}
                    title="Edit koneksi"
                    aria-label="Edit koneksi"
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    onClick={() => setDeleteTarget(conn)}
                    title="Hapus koneksi"
                    aria-label="Hapus koneksi"
                    className="text-red-600 hover:bg-red-500/10 hover:text-red-600 dark:text-red-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Connection Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit Koneksi AI" : "Tambah Koneksi AI"}
            </DialogTitle>
            <DialogDescription>
              API Key akan dienkripsi secara aman di backend sebelum disimpan.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-4 mt-1">
            {/* Connection Name */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Nama Koneksi</label>
              <Input
                value={form.connection_name}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, connection_name: e.target.value }))
                }
                placeholder="Contoh: OpenAI Pribadi atau OpenRouter Utama"
                required
              />
            </div>

            {/* Provider select */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Provider AI</label>
              <select
                value={form.provider}
                onChange={(e) => handleProviderChange(e.target.value as AIProvider)}
                className="flex h-10 w-full rounded-[12px] border border-[var(--border-color)] bg-[var(--bg-input)] px-3 text-sm text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--text-primary)]/15"
              >
                {PROVIDER_LIST.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-[var(--text-secondary)]">
                {meta.descriptionId}
              </p>
            </div>

            {/* API Key */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium">
                API Key{" "}
                {editing && (
                  <span className="font-normal text-[var(--text-secondary)]">
                    (kosongkan bila tidak ingin mengubah key tersimpan: {editing.masked_api_key})
                  </span>
                )}
              </label>
              <div className="relative">
                <Input
                  type={showKey ? "text" : "password"}
                  autoComplete="off"
                  value={form.api_key}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, api_key: e.target.value }))
                  }
                  placeholder={editing ? "Biarkan kosong untuk tetap memakai key lama" : meta.apiKeyPlaceholder}
                  className="pr-10 font-mono text-xs"
                  required={!editing}
                />
                <button
                  type="button"
                  onClick={() => setShowKey((s) => !s)}
                  aria-label={showKey ? "Sembunyikan API Key" : "Tampilkan API Key"}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  {showKey ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Base URL */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Base URL / API Endpoint (HTTPS)</label>
              <Input
                value={form.base_url}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, base_url: e.target.value }))
                }
                placeholder={meta.baseUrlPlaceholder || "https://api.provider.com/v1"}
                className="font-mono text-xs"
              />
            </div>

            {/* Model ID + Refresh Dynamic Models */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium">Model ID</label>
                <button
                  type="button"
                  onClick={handleLoadModels}
                  disabled={loadingModels}
                  className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[var(--text-primary)] hover:underline cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw
                    className={`h-3 w-3 ${loadingModels ? "animate-spin" : ""}`}
                  />
                  Muat Ulang Daftar Model
                </button>
              </div>

              {models.length > 0 && (
                <select
                  value={models.some((m) => m.id === form.model_id) ? form.model_id : ""}
                  onChange={(e) => {
                    if (e.target.value) {
                      setForm((prev) => ({ ...prev, model_id: e.target.value }));
                    }
                  }}
                  className="flex h-10 w-full rounded-[12px] border border-[var(--border-color)] bg-[var(--bg-input)] px-3 text-sm text-[var(--text-primary)] focus-visible:outline-none"
                >
                  <option value="">-- Pilih dari {models.length} model tersedia --</option>
                  {models.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name !== m.id ? `${m.name} (${m.id})` : m.id}
                    </option>
                  ))}
                </select>
              )}

              <Input
                value={form.model_id}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, model_id: e.target.value }))
                }
                placeholder="Atau ketik Model ID manual (sesuai dokumentasi provider)"
                className="font-mono text-xs"
                required
              />
            </div>

            {/* Temperature, Top P, Max Output Tokens */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <label className="font-medium">Temperature</label>
                  <span className="font-mono text-[var(--text-secondary)]">
                    {form.temperature.toFixed(2)}
                  </span>
                </div>
                <Slider
                  min={0}
                  max={2}
                  step={0.05}
                  value={[form.temperature]}
                  onValueChange={([v]) =>
                    setForm((prev) => ({ ...prev, temperature: v }))
                  }
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <label className="font-medium">Top P</label>
                  <span className="font-mono text-[var(--text-secondary)]">
                    {form.top_p.toFixed(2)}
                  </span>
                </div>
                <Slider
                  min={0}
                  max={1}
                  step={0.05}
                  value={[form.top_p]}
                  onValueChange={([v]) =>
                    setForm((prev) => ({ ...prev, top_p: v }))
                  }
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium">Max Output Tokens</label>
              <Input
                type="number"
                min={64}
                max={131072}
                value={form.max_tokens}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    max_tokens: Number(e.target.value) || 4096,
                  }))
                }
              />
            </div>

            {/* System Prompt */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium">
                System Prompt Khusus Koneksi (Opsional)
              </label>
              <Textarea
                rows={3}
                value={form.system_prompt}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, system_prompt: e.target.value }))
                }
                placeholder="Instruksi tambahan khusus untuk koneksi AI ini..."
              />
            </div>

            {/* Switches */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="flex items-center justify-between rounded-xl border border-[var(--border-color)] px-3.5 py-2.5">
                <span className="text-xs font-medium">Streaming Response</span>
                <Switch
                  checked={form.streaming}
                  onCheckedChange={(v) =>
                    setForm((prev) => ({ ...prev, streaming: v }))
                  }
                />
              </div>

              <div className="flex items-center justify-between rounded-xl border border-[var(--border-color)] px-3.5 py-2.5">
                <span className="text-xs font-medium">Jadikan Default</span>
                <Switch
                  checked={form.is_default}
                  onCheckedChange={(v) =>
                    setForm((prev) => ({ ...prev, is_default: v }))
                  }
                />
              </div>
            </div>

            {/* Test connection feedback */}
            {testResult && (
              <div
                className={`flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
                  testResult.ok
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300"
                    : "border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300"
                }`}
              >
                {testResult.ok ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                )}
                <span>{testResult.message}</span>
              </div>
            )}

            <DialogFooter className="pt-2 flex flex-col-reverse sm:flex-row sm:justify-between gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={handleTestConnection}
                disabled={testing || saving}
              >
                {testing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Menguji...
                  </>
                ) : (
                  <>
                    <Zap className="h-4 w-4" />
                    Tes Koneksi
                  </>
                )}
              </Button>

              <div className="flex items-center gap-2 justify-end">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setFormOpen(false)}
                  disabled={saving}
                >
                  Batal
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Menyimpan...
                    </>
                  ) : (
                    "Simpan Pengaturan"
                  )}
                </Button>
              </div>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation dialog */}
      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Hapus koneksi AI?</DialogTitle>
            <DialogDescription>
              Koneksi &ldquo;{deleteTarget?.connection_name}&rdquo; beserta API Key
              terenkripsinya akan dihapus secara permanen.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Batal
            </Button>
            <Button variant="destructive" onClick={handleConfirmDelete}>
              Hapus
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
