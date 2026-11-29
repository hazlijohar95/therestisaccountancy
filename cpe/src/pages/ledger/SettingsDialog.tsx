import { Dialog } from "@base-ui/react/dialog";
import { Field } from "@base-ui/react/field";
import { Form } from "@base-ui/react/form";
import { Input } from "@base-ui/react/input";
import { Button } from "@base-ui/react/button";
import { useState, type ReactNode } from "react";
import { isEmailAddress, type Settings } from "../../domain/progress.ts";
import { useActions, useSession } from "../../state.tsx";
import { saving, Sheet } from "./parts.tsx";

/** The firm on certificates and who gets a copy of CPE emails. Mail preferences themselves stay with the club. */
export function SettingsDialog({ value, className = "textbtn", children = "Certificates and email" }: { value: Settings; className?: string; children?: ReactNode }) {
  const actions = useActions();
  const session = useSession();
  const [open, setOpen] = useState(false);
  const [company, setCompany] = useState(value.company ?? "");
  const [cc, setCc] = useState(value.cc ?? "");
  const ccError = cc.trim() && !isEmailAddress(cc.trim()) ? "Enter one email address." : null;
  const club = session.status === "member" ? session.club : null;

  return (
    <Sheet
      title="Certificates and email"
      open={open}
      onOpenChange={(o) => {
        if (o) {
          setCompany(value.company ?? "");
          setCc(value.cc ?? "");
        }
        setOpen(o);
      }}
      trigger={
        <Dialog.Trigger className={className} data-test="settings-edit">
          {children}
        </Dialog.Trigger>
      }
    >
      <Form
        className="sheet__form"
        onFormSubmit={async () => {
          if (ccError) return;
          const settings: Settings = { company: company.trim() || null, cc: cc.trim() || null };
          if (await saving(actions.setSettings(settings), { title: "Settings saved" })) setOpen(false);
        }}
      >
        <Field.Root name="company" className="field">
          <Field.Label className="label">Firm name (optional)</Field.Label>
          <Input className="input" value={company} onValueChange={setCompany} maxLength={120} autoComplete="organization" data-test="settings-company" />
          <Field.Description className="field__hint">Printed on certificates you earn from now on, and on emailed reports. Certificates you hold keep what they were issued with.</Field.Description>
        </Field.Root>
        <Field.Root name="cc" className="field" validate={() => ccError}>
          <Field.Label className="label">Send a copy of my CPE emails to (optional)</Field.Label>
          <Input className="input" type="email" value={cc} onValueChange={setCc} maxLength={254} autoComplete="off" data-test="settings-cc" />
          <Field.Description className="field__hint">One address, such as your firm's CPE admin. It gets a copy of each certificate you email yourself. Reports come to you only.</Field.Description>
          <Field.Error className="field__error" />
        </Field.Root>
        <section className="field">
          <p className="label field__title">Deadline reminders</p>
          <p className="field__hint">
            We email you on 1 October, 1 December and 15 December while your CPE for the year is short or not yet declared to MIA. They come to you only, never to the copy address.
            {club && (
              <>
                {" "}
                <a href={`${club}/members/account#email`} data-test="email-prefs">
                  Turn them on or off in your club email settings
                </a>
                .
              </>
            )}
          </p>
        </section>
        <Button type="submit" className="pill pill--ink sheet__submit" data-test="settings-save">
          Save
        </Button>
      </Form>
    </Sheet>
  );
}
