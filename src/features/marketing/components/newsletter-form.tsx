"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { FormField } from "@/components/form-field";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { subscribeAction } from "@/features/marketing/actions";
import { newsletterSchema, type NewsletterInput } from "@/features/marketing/schemas";
import type { ActionResult } from "@/lib/action-result";
import { Honeypot } from "./honeypot";

const empty: NewsletterInput = { email: "", website: "" };

export function NewsletterForm() {
  const [result, setResult] = useState<ActionResult>();
  const form = useForm({ resolver: zodResolver(newsletterSchema), defaultValues: empty });
  const { errors, isSubmitting } = form.formState;

  const submit = form.handleSubmit(async (values) => {
    setResult(undefined);
    try {
      const response = await subscribeAction(values);
      setResult(response);
      if (response.ok) form.reset(empty);
    } catch {
      setResult({ ok: false, message: "Could not reach the server. Check your connection." });
    }
  });

  return (
    <form onSubmit={submit} method="post" noValidate className="mx-auto max-w-md space-y-3">
      {result && <Alert tone={result.ok ? "success" : "error"}>{result.message}</Alert>}
      <FormField
        label="Newsletter email"
        error={errors.email?.message}
        hint="We send a confirmation link first. Unsubscribe at any time."
      >
        {(control) => (
          <Input {...control} type="email" autoComplete="email" {...form.register("email")} />
        )}
      </FormField>
      <Honeypot {...form.register("website")} />
      <Button type="submit" pending={isSubmitting} className="w-full">
        Subscribe
      </Button>
    </form>
  );
}
