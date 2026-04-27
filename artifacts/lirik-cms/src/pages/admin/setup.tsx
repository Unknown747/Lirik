import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Music, Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useAuthStatus, useSetupAdmin } from "@/lib/auth";

export default function AdminSetup() {
  const [, setLocation] = useLocation();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const { toast } = useToast();
  const status = useAuthStatus();
  const setup = useSetupAdmin();

  useEffect(() => {
    if (status.data?.hasAdmin) {
      setLocation("/admin/login");
    }
  }, [status.data, setLocation]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) {
      toast({ title: "Password minimal 8 karakter", variant: "destructive" });
      return;
    }
    if (password !== confirm) {
      toast({ title: "Password konfirmasi tidak cocok", variant: "destructive" });
      return;
    }
    try {
      await setup.mutateAsync(password);
      toast({ title: "Akun admin dibuat", description: "Anda sudah masuk." });
      setLocation("/admin");
    } catch (err) {
      toast({
        title: "Gagal membuat admin",
        description: err instanceof Error ? err.message : "Terjadi kesalahan",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="min-h-[100dvh] flex items-center justify-center bg-muted/20 p-4">
      <Card className="w-full max-w-md shadow-lg">
        <CardHeader className="text-center">
          <div className="mx-auto bg-primary text-primary-foreground p-3 rounded-2xl w-fit mb-3">
            <Music className="h-6 w-6" />
          </div>
          <CardTitle className="text-2xl font-serif italic">Selamat datang</CardTitle>
          <CardDescription>
            Buat password admin untuk pertama kali. Password akan disimpan terenkripsi (scrypt).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="password">Password baru</Label>
              <Input
                id="password"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimal 8 karakter"
                required
                autoFocus
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm">Konfirmasi password</Label>
              <Input
                id="confirm"
                type="password"
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="Ulangi password"
                required
              />
            </div>
            <Button type="submit" className="w-full" disabled={setup.isPending}>
              {setup.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4 mr-2" />
              )}
              Buat Admin & Masuk
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
