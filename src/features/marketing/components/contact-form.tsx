"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { FormField } from "@/components/form-field";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { sendContactMessageAction } from "@/features/marketing/actions";
import { contactSchema, type ContactInput } from "@/features/marketing/schemas";
import type { ActionResult } from "@/lib/action-result";
import { Honeypot } from "./honeypot";

const empty: ContactInput = { name: "", email: "", message: "", website: "" };

export function ContactForm() {
  const [result, setResult] = useState<ActionResult>();
  const form = useForm({ resolver: zodResolver(contactSchema), defaultValues: empty });
  const { errors, isSubmitting } = form.formState;

  const submit = form.handleSubmit(async (values) => {
    setResult(undefined);
    try {
      const response = await sendContactMessageAction(values);
      setResult(response);
      if (response.ok) form.reset(empty);
    } catch {
      setResult({ ok: false, message: "Could not reach the server. Check your connection." });
    }
  });

  return (
    <form onSubmit={submit} method="post" noValidate className="space-y-4 rounded-2xl glass p-6">
      {result && <Alert tone={result.ok ? "success" : "error"}>{result.message}</Alert>}
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Your name" error={errors.name?.message}>
          {(control) => <Input {...control} autoComplete="name" {...form.register("name")} />}
        </FormField>
        <FormField label="Your email" error={errors.email?.message}>
          {(control) => (
            <Input {...control} type="email" autoComplete="email" {...form.register("email")} />
          )}
        </FormField>
      </div>
      <FormField label="Message" error={errors.message?.message}>
        {(control) => <Textarea {...control} rows={5} {...form.register("message")} />}
      </FormField>
      <Honeypot {...form.register("website")} />
      <Button type="submit" pending={isSubmitting}>
        Send message
      </Button>
    </form>
  );
}
