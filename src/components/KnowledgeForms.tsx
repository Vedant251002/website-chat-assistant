"use client";

import { useFormState, useFormStatus } from "react-dom";
import { addText, addUrl } from "@/app/actions";

function Submit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return <button className="btn-primary">{pending ? "Reading…" : label}</button>;
}

export function AddUrlForm() {
  const [error, action] = useFormState(addUrl, null);
  return (
    <form action={action} className="space-y-2">
      <div className="flex gap-2">
        <input name="url" type="url" required placeholder="https://yourwebsite.com/prices" className="input" />
        <Submit label="Add page" />
      </div>
      {error && <p className="text-sm text-rose-400">{error}</p>}
    </form>
  );
}

export function AddTextForm() {
  const [error, action] = useFormState(addText, null);
  return (
    <form action={action} className="space-y-2">
      <input name="title" required placeholder="Title, e.g. Payment and insurance" className="input" />
      <textarea name="text" required rows={5} placeholder={"Write or paste the answers. Start a section with # and a heading, e.g.\n# Do you take insurance?\nYes, we accept…"} className="input" />
      {error && <p className="text-sm text-rose-400">{error}</p>}
      <Submit label="Add text" />
    </form>
  );
}
