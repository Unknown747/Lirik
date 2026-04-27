import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { Music, Loader2, LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useAuthStatus, useLogin } from "@/lib/auth";

export default function AdminLogin() {
  const [, setLocation] = useLocation();
  const [password, setPassword] = useState("");
  const { toast } = useToast();
  const status = useAuthStatus();
  const login = useLogin();

  useEffect(() => {
    if (status.data?.signedIn) {
      setLocation("/admin");
    } else if (status.data && !status.data.hasAdmin) {
      setLocation("/admin/setup");
    }
  }, [status.data, setLocation]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await login.mutateAsync(password);
      toast({ title: "Berhasil masuk" });
      setLocation("/admin");
    } catch (err) {
      toast({
        title: "Gagal masuk",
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
          <CardTitle className="text-2xl font-serif italic">Lirik CMS</CardTitle>
          <CardDescription>Masuk ke panel admin</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan password admin"
                required
                autoFocus
              />
            </div>
            <Button type="submit" className="w-full" disabled={login.isPending}>
              {login.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <LogIn className="h-4 w-4 mr-2" />
              )}
              Masuk
            </Button>
            <div className="text-center text-sm text-muted-foreground">
              <Link href="/" className="hover:text-primary">
                ← Kembali ke beranda
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
