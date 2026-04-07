/**
 * Settings Page — Theme, AI providers, presets, database, security.
 * Progressive disclosure: simple defaults, advanced options available.
 */

import { useState } from "react";
import { Palette, Bot, Timer, Database, Shield, Download, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/cn";
import { useStore } from "@/lib/store";
import { PROVIDER_DEFAULTS } from "@stellar/ai";
import type { ProviderKind, ProviderCapability } from "@stellar/core";

type SettingsSection = "appearance" | "providers" | "focus" | "data" | "security";

const SECTIONS: { id: SettingsSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "appearance", label: "Appearance", icon: Palette },
  { id: "providers", label: "AI Providers", icon: Bot },
  { id: "focus", label: "Focus Presets", icon: Timer },
  { id: "data", label: "Data & Sync", icon: Database },
  { id: "security", label: "Security", icon: Shield },
];

const THEMES = [
  { id: "stellar-dark" as const, label: "Dark", preview: "#0f0f1a" },
  { id: "stellar-light" as const, label: "Light", preview: "#fafafa" },
  { id: "stellar-rose" as const, label: "Rose", preview: "#f7eff3" },
  { id: "stellar-oled" as const, label: "OLED", preview: "#000000" },
];

export default function SettingsPage() {
  const settings = useStore((s) => s.settings);
  const providers = useStore((s) => s.providers);
  const updateSettings = useStore((s) => s.updateSettings);
  const addProvider = useStore((s) => s.addProvider);
  const updateProvider = useStore((s) => s.updateProvider);
  const removeProvider = useStore((s) => s.removeProvider);
  const resetState = useStore((s) => s.resetState);

  const [activeSection, setActiveSection] = useState<SettingsSection>("appearance");
  const [newProviderKind, setNewProviderKind] = useState<ProviderKind>("openai");
  const [newProviderName, setNewProviderName] = useState("");
  const [newApiKey, setNewApiKey] = useState("");

  const handleAddProvider = () => {
    if (!newProviderName.trim()) return;
    const defaults = PROVIDER_DEFAULTS[newProviderKind];
    addProvider({
      name: newProviderName.trim(),
      kind: newProviderKind,
      baseUrl: defaults.baseUrl,
      model: defaults.model,
      capabilities: ["chat", "streaming"] as ProviderCapability[],
      enabled: true,
    });
    setNewProviderName("");
    setNewApiKey("");
  };

  const handleExport = () => {
    const state = useStore.getState();
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `stellar-backup-${new Date().toISOString().split("T")[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex h-full">
      {/* Section Navigation */}
      <div className="w-56 border-r border-[hsl(var(--border))] p-3 space-y-1">
        <h1 className="text-lg font-bold px-3 py-2">Settings</h1>
        {SECTIONS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveSection(id)}
            className={cn(
              "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
              id === activeSection
                ? "bg-[hsl(var(--primary)/0.15)] text-[hsl(var(--primary))]"
                : "text-[hsl(var(--muted-foreground))] hover:bg-[hsl(var(--secondary))]"
            )}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 p-6 overflow-y-auto max-w-3xl">
        {/* ── Appearance ── */}
        {activeSection === "appearance" && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-semibold mb-1">Appearance</h2>
              <p className="text-sm text-[hsl(var(--muted-foreground))]">Customize the look and feel of Stellar.</p>
            </div>

            {/* Theme */}
            <div>
              <label className="text-sm font-medium mb-3 block">Theme</label>
              <div className="grid grid-cols-4 gap-3">
                {THEMES.map((theme) => (
                  <button
                    key={theme.id}
                    onClick={() => updateSettings({ theme: theme.id })}
                    className={cn(
                      "p-3 rounded-xl border-2 transition-all text-center",
                      settings.theme === theme.id
                        ? "border-[hsl(var(--primary))] ring-2 ring-[hsl(var(--ring))]"
                        : "border-[hsl(var(--border))] hover:border-[hsl(var(--primary)/0.5)]"
                    )}
                  >
                    <div className="h-8 w-full rounded-lg mb-2" style={{ backgroundColor: theme.preview }} />
                    <span className="text-xs font-medium">{theme.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Font Size */}
            <div>
              <label className="text-sm font-medium mb-2 block">Font Size</label>
              <div className="flex gap-2">
                {(["small", "medium", "large"] as const).map((size) => (
                  <Button
                    key={size}
                    variant={settings.fontSize === size ? "primary" : "outline"}
                    size="sm"
                    onClick={() => updateSettings({ fontSize: size })}
                  >
                    {size.charAt(0).toUpperCase() + size.slice(1)}
                  </Button>
                ))}
              </div>
            </div>

            {/* Density */}
            <div>
              <label className="text-sm font-medium mb-2 block">Density</label>
              <div className="flex gap-2">
                {(["compact", "comfortable"] as const).map((density) => (
                  <Button
                    key={density}
                    variant={settings.density === density ? "primary" : "outline"}
                    size="sm"
                    onClick={() => updateSettings({ density })}
                  >
                    {density.charAt(0).toUpperCase() + density.slice(1)}
                  </Button>
                ))}
              </div>
            </div>

            {/* Animations */}
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">Animations</p>
                <p className="text-xs text-[hsl(var(--muted-foreground))]">Enable smooth transitions and effects</p>
              </div>
              <button
                onClick={() => updateSettings({ animationsEnabled: !settings.animationsEnabled })}
                className={cn(
                  "w-11 h-6 rounded-full transition-colors relative",
                  settings.animationsEnabled ? "bg-[hsl(var(--primary))]" : "bg-[hsl(var(--secondary))]"
                )}
              >
                <div
                  className={cn(
                    "absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform",
                    settings.animationsEnabled ? "translate-x-5.5" : "translate-x-0.5"
                  )}
                />
              </button>
            </div>

            {/* Sidebar */}
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">Collapsed Sidebar</p>
                <p className="text-xs text-[hsl(var(--muted-foreground))]">Show only icons in the sidebar</p>
              </div>
              <button
                onClick={() => updateSettings({ sidebarCollapsed: !settings.sidebarCollapsed })}
                className={cn(
                  "w-11 h-6 rounded-full transition-colors relative",
                  settings.sidebarCollapsed ? "bg-[hsl(var(--primary))]" : "bg-[hsl(var(--secondary))]"
                )}
              >
                <div
                  className={cn(
                    "absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform",
                    settings.sidebarCollapsed ? "translate-x-5.5" : "translate-x-0.5"
                  )}
                />
              </button>
            </div>
          </div>
        )}

        {/* ── AI Providers ── */}
        {activeSection === "providers" && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-semibold mb-1">AI Providers</h2>
              <p className="text-sm text-[hsl(var(--muted-foreground))]">
                Configure the AI models Stellar uses for chat, tutoring, and generation.
              </p>
            </div>

            {/* Existing Providers */}
            <div className="space-y-3">
              {providers.map((p) => (
                <Card key={p.id} className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Badge variant={p.enabled ? "default" : "secondary"}>{p.kind}</Badge>
                      <div>
                        <p className="text-sm font-medium">{p.name}</p>
                        <p className="text-xs text-[hsl(var(--muted-foreground))]">{p.model}</p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant={p.enabled ? "secondary" : "primary"}
                        onClick={() => updateProvider(p.id, { enabled: !p.enabled })}
                      >
                        {p.enabled ? "Disable" : "Enable"}
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => removeProvider(p.id)}>
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>

            {/* Add Provider */}
            <Card className="p-4">
              <h3 className="text-sm font-semibold mb-3">Add Provider</h3>
              <div className="flex gap-2 flex-wrap">
                <select
                  value={newProviderKind}
                  onChange={(e) => setNewProviderKind(e.target.value as ProviderKind)}
                  className="h-10 rounded-[var(--radius)] border border-[hsl(var(--input))] bg-transparent px-3 text-sm"
                >
                  <option value="openai">OpenAI</option>
                  <option value="anthropic">Anthropic (Claude)</option>
                  <option value="deepseek">DeepSeek</option>
                  <option value="gemini">Google Gemini</option>
                  <option value="xai">xAI (Grok)</option>
                  <option value="ollama">Ollama (Local)</option>
                  <option value="openai_compatible">OpenAI Compatible</option>
                </select>
                <Input
                  placeholder="Display name"
                  value={newProviderName}
                  onChange={(e) => setNewProviderName(e.target.value)}
                  className="w-48"
                />
                <Input
                  type="password"
                  placeholder="API Key"
                  value={newApiKey}
                  onChange={(e) => setNewApiKey(e.target.value)}
                  className="flex-1"
                />
                <Button onClick={handleAddProvider}>Add</Button>
              </div>
            </Card>
          </div>
        )}

        {/* ── Focus Presets ── */}
        {activeSection === "focus" && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-semibold mb-1">Focus Presets</h2>
              <p className="text-sm text-[hsl(var(--muted-foreground))]">Configure your timer modes.</p>
            </div>

            {(["pomodoroPreset", "deepWorkPreset", "sprintPreset"] as const).map((key) => {
              const preset = settings[key];
              const label = key === "pomodoroPreset" ? "Pomodoro" : key === "deepWorkPreset" ? "Deep Work" : "Sprint";
              return (
                <Card key={key} className="p-4">
                  <h3 className="text-sm font-semibold mb-3">{label}</h3>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="text-xs text-[hsl(var(--muted-foreground))] block mb-1">Work (min)</label>
                      <Input
                        type="number"
                        value={preset.workMinutes}
                        onChange={(e) => updateSettings({ [key]: { ...preset, workMinutes: parseInt(e.target.value) || 1 } })}
                      />
                    </div>
                    <div>
                      <label className="text-xs text-[hsl(var(--muted-foreground))] block mb-1">Break (min)</label>
                      <Input
                        type="number"
                        value={preset.breakMinutes}
                        onChange={(e) => updateSettings({ [key]: { ...preset, breakMinutes: parseInt(e.target.value) || 1 } })}
                      />
                    </div>
                    <div>
                      <label className="text-xs text-[hsl(var(--muted-foreground))] block mb-1">Rounds</label>
                      <Input
                        type="number"
                        value={preset.rounds}
                        onChange={(e) => updateSettings({ [key]: { ...preset, rounds: parseInt(e.target.value) || 1 } })}
                      />
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        {/* ── Data & Sync ── */}
        {activeSection === "data" && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-semibold mb-1">Data & Sync</h2>
              <p className="text-sm text-[hsl(var(--muted-foreground))]">Export, import, or reset your data.</p>
            </div>

            <Card className="p-4 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Export Data</p>
                  <p className="text-xs text-[hsl(var(--muted-foreground))]">Download all your data as JSON</p>
                </div>
                <Button variant="outline" size="sm" onClick={handleExport}>
                  <Download className="h-4 w-4" /> Export
                </Button>
              </div>

              <div className="border-t border-[hsl(var(--border))] pt-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-[hsl(var(--destructive))]">Reset All Data</p>
                    <p className="text-xs text-[hsl(var(--muted-foreground))]">This cannot be undone. Export first!</p>
                  </div>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => {
                      if (window.confirm("Are you sure? This will delete ALL your data.")) {
                        resetState();
                      }
                    }}
                  >
                    <Trash2 className="h-4 w-4" /> Reset
                  </Button>
                </div>
              </div>
            </Card>
          </div>
        )}

        {/* ── Security ── */}
        {activeSection === "security" && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-semibold mb-1">Security</h2>
              <p className="text-sm text-[hsl(var(--muted-foreground))]">
                Manage authentication and data protection.
              </p>
            </div>

            <Card className="p-4 space-y-4">
              <div>
                <p className="text-sm font-medium">API Key Storage</p>
                <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1">
                  API keys are stored separately from your app data and never included in exports.
                  On desktop, keys are stored in your OS keychain. On web, they're in an isolated localStorage entry.
                </p>
              </div>
              <div>
                <p className="text-sm font-medium">Data Encryption</p>
                <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1">
                  Optional AES-256 encryption at rest is available when running the desktop app with SQLCipher.
                  Configure this in the desktop settings.
                </p>
              </div>
              <div>
                <p className="text-sm font-medium">Input Sanitization</p>
                <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1">
                  All inputs are validated with Zod at the API boundary. SQL queries use parameterized statements.
                  AI prompts use strict role separation to prevent prompt injection.
                </p>
              </div>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
