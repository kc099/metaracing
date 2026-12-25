import { useState } from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Eye, EyeOff, Loader2, ShieldCheck } from "lucide-react";
import { ApiError, staffApi, staffAuth } from "@/lib/api";

const schema = z.object({
  username: z.string().trim().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

type LoginForm = z.infer<typeof schema>;

/**
 * MetaRacing admin login. Uses MetaRacing staff accounts
 * (python manage.py mr_create_staff), not Django admin users.
 */
export default function AdminLoginPage() {
  const [, navigate] = useLocation();
  const [error, setError] = useState("");
  const [showPw, setShowPw] = useState(false);

  const form = useForm<LoginForm>({
    resolver: zodResolver(schema),
    defaultValues: { username: "", password: "" },
  });

  const onSubmit = async (data: LoginForm) => {
    setError("");
    try {
      const res = await staffApi.login(data.username, data.password);
      staffAuth.save(res.token, res.staff.display_name);
      navigate("/admin/dashboard");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Login failed");
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center relative overflow-hidden">
      <div className="absolute inset-0 racing-grid opacity-10" />
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full bg-red-500/5 blur-3xl pointer-events-none" />

      <div className="relative z-10 w-full max-w-md px-4">
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center mb-3">
            <ShieldCheck className="w-8 h-8 text-primary" />
          </div>
          <span className="font-racing text-2xl font-bold tracking-widest uppercase text-foreground">
            Admin <span className="text-primary">Panel</span>
          </span>
          <p className="text-muted-foreground text-sm mt-1">MetaRacing staff only</p>
        </div>

        <Card className="border-border/50">
          <CardHeader className="pb-2">
            <h1 className="font-racing text-xl font-bold uppercase tracking-wide text-foreground">Staff sign in</h1>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="username"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs uppercase tracking-widest font-racing">Username</FormLabel>
                      <FormControl>
                        <Input autoComplete="username" autoCapitalize="none" {...field} data-testid="input-staff-username" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs uppercase tracking-widest font-racing">Password</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Input
                            type={showPw ? "text" : "password"}
                            autoComplete="current-password"
                            {...field}
                            data-testid="input-staff-password"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPw(!showPw)}
                            aria-label={showPw ? "Hide password" : "Show password"}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                          >
                            {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
                <Button type="submit" className="w-full font-racing uppercase tracking-widest" disabled={form.formState.isSubmitting} data-testid="button-staff-login">
                  {form.formState.isSubmitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                  {form.formState.isSubmitting ? "Signing in..." : "Open dashboard"}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>

        <p className="text-center mt-4">
          <a href="/" className="text-xs text-muted-foreground">&larr; Back to MetaRacing</a>
        </p>
      </div>
    </div>
  );
}
