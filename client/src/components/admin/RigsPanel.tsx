import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Copy, KeyRound, Loader2, Plus, Trash2 } from "lucide-react";
import { ApiError, formatWhen, staffApi, type Rig } from "@/lib/api";

type Props = { rigs: Rig[]; onAuthError: (e: unknown) => void; onChanged: () => void };

/** Rig list with add / delete / new key. A rig's API key is shown once, right after it is issued. */
export default function RigsPanel({ rigs, onAuthError, onChanged }: Props) {
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [issued, setIssued] = useState<{ rig: Rig; key: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Give the rig a name");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const res = await staffApi.addRig({ name: name.trim(), code: code.trim() || undefined });
      setName("");
      setCode("");
      setCopied(false);
      setIssued(res);
      onChanged();
    } catch (err) {
      if (err instanceof ApiError && err.status !== 401) setError(err.fields.code || err.fields.name || err.message);
      else onAuthError(err);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (r: Rig) => {
    if (!confirm(`Delete ${r.name}? Its key stops working. Past sessions stay in the log without the rig name.`)) return;
    try {
      await staffApi.deleteRig(r.id);
      onChanged();
    } catch (err) {
      onAuthError(err);
    }
  };

  const rotate = async (r: Rig) => {
    if (!confirm(`Issue a new key for ${r.name}? The current key stops working at once.`)) return;
    try {
      setCopied(false);
      setIssued(await staffApi.rotateRigKey(r.id));
    } catch (err) {
      onAuthError(err);
    }
  };

  const copy = async () => {
    if (!issued) return;
    try {
      await navigator.clipboard.writeText(issued.key);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Card className="border-border/50">
      <CardHeader>
        <CardTitle className="font-racing uppercase tracking-widest text-base">Rigs</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <form onSubmit={add} className="grid gap-3 sm:grid-cols-[1fr_12rem_auto] items-end">
          <div>
            <label className="text-xs uppercase tracking-widest font-racing text-muted-foreground">Name</label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Rig 3" maxLength={100} data-testid="input-rig-name" />
          </div>
          <div>
            <label className="text-xs uppercase tracking-widest font-racing text-muted-foreground">Code (optional)</label>
            <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="auto: rig-N" maxLength={50} data-testid="input-rig-code" />
          </div>
          <Button type="submit" disabled={saving} data-testid="button-add-rig">
            {saving ? <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> : <Plus className="w-4 h-4 mr-1.5" />}
            Add rig
          </Button>
          {error ? <p className="text-sm text-destructive sm:col-span-3" role="alert">{error}</p> : null}
        </form>

        {rigs.length === 0 ? (
          <p className="text-muted-foreground text-sm">No rigs yet.</p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {rigs.map((r) => (
              <div key={r.id} className="rounded-md border border-border/40 p-3 text-sm" data-testid={`rig-${r.code}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium">{r.name}</span>
                  <Badge variant="outline" className={r.is_active ? "text-green-400 border-green-600/40" : "text-muted-foreground"}>
                    {r.is_active ? "Active" : "Off"}
                  </Badge>
                </div>
                <div className="text-xs text-muted-foreground mt-1">
                  {r.code} · last report {formatWhen(r.last_seen_at)}
                </div>
                <div className="flex justify-end gap-1 mt-2">
                  <Button size="sm" variant="ghost" onClick={() => rotate(r)} aria-label={`New key for ${r.name}`}>
                    <KeyRound className="w-4 h-4" />
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => remove(r)} aria-label={`Delete ${r.name}`} data-testid={`button-delete-rig-${r.code}`}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>

      <Dialog open={issued !== null} onOpenChange={(open) => !open && setIssued(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-racing uppercase tracking-widest">Key for {issued?.rig.name}</DialogTitle>
            <DialogDescription>
              Put this key in the rig's software as the <code>X-Rig-Key</code> header. It is shown only now; if it is lost, issue a new one.
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-md border border-border/50 bg-muted/30 p-3 font-mono text-xs break-all" data-testid="text-rig-key">
            {issued?.key}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={copy}>
              <Copy className="w-4 h-4 mr-1.5" /> {copied ? "Copied" : "Copy"}
            </Button>
            <Button type="button" onClick={() => setIssued(null)}>Done</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
