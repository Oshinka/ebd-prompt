import { useState, type FormEvent } from 'react';
import { Button, focusRing } from '@/components/ui/button';
import { ErrorText } from '@/components/ui/card';
import { Checkbox, Field, Input, Label } from '@/components/ui/input';
import { useLogo } from '@/components/layout/app-shell';
import { useApp } from '@/state/app-store';

export function LoginPage() {
  const { login, rememberedUser } = useApp();
  const logo = useLogo();
  const [username, setUsername] = useState(rememberedUser);
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(!!rememberedUser);
  const [showPw, setShowPw] = useState(false);
  const [err, setErr] = useState('');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const res = login(username, password, remember);
    if (res) setErr(res);
  };

  return (
    <div className="flex h-screen flex-wrap overflow-auto">
      <div className="flex min-w-0 max-w-[520px] flex-[1_1_380px] flex-col justify-center gap-7 border-r bg-card px-12 pb-8 pt-12 max-md:max-w-none max-md:border-r-0">
        <img className="block h-auto w-[230px]" src={logo} alt="Engineered Building Design, L.C." />
        <div>
          <h1 className="m-0 text-[22px] font-[650] leading-7">Sign in</h1>
          <p className="mb-0 mt-1 text-sm text-muted-foreground">Lumber inventory and cutting for Engineered Building Design.</p>
        </div>
        <form className="flex flex-col gap-4" onSubmit={submit} noValidate>
          <Field>
            <Label htmlFor="ebd-user">Username</Label>
            <Input
              id="ebd-user"
              className="h-10 text-sm"
              autoComplete="username"
              placeholder="Enter your username"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                setErr('');
              }}
            />
          </Field>
          <Field>
            <Label htmlFor="ebd-pass">Password</Label>
            <div className="relative flex">
              <Input
                id="ebd-pass"
                className="h-10 flex-1 pr-[60px] text-sm"
                type={showPw ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setErr('');
                }}
              />
              <button
                type="button"
                onClick={() => setShowPw((s) => !s)}
                aria-label={showPw ? 'Hide password' : 'Show password'}
                className={`absolute right-1 top-1 h-8 cursor-pointer rounded-sm border-0 bg-transparent px-2.5 text-xs font-semibold text-primary hover:bg-accent ${focusRing}`}
              >
                {showPw ? 'Hide' : 'Show'}
              </button>
            </div>
          </Field>
          <Checkbox label="Remember me" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
          {err && <ErrorText>{err}</ErrorText>}
          <Button type="submit" variant="primary" size="lg">
            Sign In
          </Button>
        </form>
        <div className="border-t pt-4 text-xs text-muted-foreground">
          Prototype sign-in: <Code>admin</Code> / <Code>admin123</Code> or <Code>yard</Code> / <Code>yard123</Code>
        </div>
      </div>
      <div className="flex min-h-80 flex-[999_1_420px] flex-col items-center justify-center gap-6 bg-muted p-12">
        <img className="block h-auto w-[min(640px,90%)]" src={logo} alt="" aria-hidden />
        <div className="text-center text-[13px] font-medium uppercase tracking-[.08em] text-muted-foreground">
          Inventory · Receiving · Job Materials · Cutting
        </div>
      </div>
    </div>
  );
}

const Code = ({ children }: { children: string }) => (
  <code className="rounded-[4px] bg-muted px-[5px] py-px font-mono text-foreground">{children}</code>
);
