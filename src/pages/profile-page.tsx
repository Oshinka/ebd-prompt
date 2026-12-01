import { useState, type FormEvent } from 'react';
import { Check } from 'lucide-react';
import { Avatar, PageBody, themeOptions } from '@/components/layout/app-shell';
import { Button } from '@/components/ui/button';
import { Badge, Card, CardFooter, Spacer } from '@/components/ui/card';
import { Field, Input, Label } from '@/components/ui/input';
import { Segmented } from '@/components/ui/overlay';
import { useApp } from '@/state/app-store';

export function ProfilePage() {
  const { user, updateUser, theme, setTheme, showToast } = useApp();
  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [saved, setSaved] = useState(false);
  if (!user) return null;

  const save = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return showToast('Name can’t be empty.');
    updateUser({ name: name.trim(), email: email.trim() });
    setSaved(true);
    showToast('Profile saved.');
  };

  const readOnly = (v: string) => (
    <div className="flex h-8 items-center rounded-md border bg-muted px-2.5 text-[13px] text-muted-foreground">{v}</div>
  );

  return (
    <PageBody className="max-w-[760px]">
      <Card>
        <div className="flex items-center gap-3.5 border-b p-4">
          <Avatar name={user.name} className="size-14 text-lg" />
          <div>
            <b className="text-base">{user.name}</b>
            <div className="text-[13px] text-muted-foreground">
              @{user.username} · {user.role}
            </div>
          </div>
        </div>
        <form onSubmit={save}>
          <div className="grid grid-cols-2 gap-4 p-4 max-md:grid-cols-1">
            <Field>
              <Label htmlFor="pf-name">Full name</Label>
              <Input id="pf-name" value={name} onChange={(e) => { setName(e.target.value); setSaved(false); }} />
            </Field>
            <Field>
              <Label htmlFor="pf-email">Email</Label>
              <Input id="pf-email" type="email" value={email} onChange={(e) => { setEmail(e.target.value); setSaved(false); }} />
            </Field>
            <Field>
              <span className="text-xs font-medium">Username</span>
              {readOnly(user.username)}
            </Field>
            <Field>
              <span className="text-xs font-medium">Role</span>
              {readOnly(user.role)}
            </Field>
            <Field>
              <span className="text-xs font-medium">Theme</span>
              <Segmented className="max-w-60" value={theme} onChange={setTheme} options={themeOptions} />
            </Field>
          </div>
          <CardFooter>
            <Spacer />
            {saved && (
              <Badge tone="pos">
                <Check aria-hidden />
                Saved
              </Badge>
            )}
            <Button type="submit" variant="primary">
              Save Profile
            </Button>
          </CardFooter>
        </form>
      </Card>
    </PageBody>
  );
}
