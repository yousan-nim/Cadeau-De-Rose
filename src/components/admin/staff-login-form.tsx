"use client";

import { type FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";

import { adminApiRoutes } from "@/lib/http/routes";
import {
  staffLoginResponseSchema,
  staffLoginSchema,
} from "@/modules/staff/schemas";

const loginErrorSchema = z.object({
  error: z.object({ message: z.string().min(1) }),
});

export function StaffLoginForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);
    const form = new FormData(event.currentTarget);

    try {
      const credentials = staffLoginSchema.safeParse({
        email: form.get("email"),
        password: form.get("password"),
      });
      if (!credentials.success) {
        setError("กรุณาตรวจสอบอีเมลและรหัสผ่าน");
        return;
      }

      const response = await fetch(adminApiRoutes.staffLogin, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(credentials.data),
      });
      const body: unknown = await response.json();

      if (!response.ok) {
        const errorBody = loginErrorSchema.safeParse(body);
        setError(
          errorBody.success
            ? errorBody.data.error.message
            : "ไม่สามารถเข้าสู่ระบบได้",
        );
        return;
      }

      if (!staffLoginResponseSchema.safeParse(body).success) {
        setError("ระบบส่งข้อมูลผู้ดูแลกลับมาไม่ถูกต้อง กรุณาลองอีกครั้ง");
        return;
      }

      router.replace("/admin");
      router.refresh();
    } catch {
      setError("ไม่สามารถเชื่อมต่อระบบได้ กรุณาลองอีกครั้ง");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="admin-login-form" onSubmit={handleSubmit}>
      <div className="form-field">
        <label htmlFor="email">อีเมล / Email</label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          maxLength={254}
          required
          autoFocus
        />
      </div>
      <div className="form-field">
        <label htmlFor="password">รหัสผ่าน / Password</label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          minLength={6}
          maxLength={128}
          required
        />
      </div>
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
      <button
        type="submit"
        className="button button-primary"
        disabled={isSubmitting}
      >
        {isSubmitting ? "กำลังเข้าสู่ระบบ…" : "เข้าสู่ระบบ"}
      </button>
    </form>
  );
}
