"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { signOutStaff } from "@/lib/auth/staff-signout";

export function StaffSignoutButton() {
  const router = useRouter();
  const client = useQueryClient();
  const submitting = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function signout() {
    if (submitting.current) return;
    submitting.current = true;
    setPending(true);
    setError("");
    try {
      await client.cancelQueries();
      await signOutStaff();
      client.clear();
      router.replace("/admin/login");
      router.refresh();
    } catch {
      setError("ออกจากระบบไม่สำเร็จ กรุณาลองอีกครั้ง");
      submitting.current = false;
      setPending(false);
    }
  }

  return (
    <>
      <button
        className="text-button"
        type="button"
        disabled={pending}
        onClick={() => {
          void signout();
        }}
      >
        {pending ? "กำลังออกจากระบบ…" : "ออกจากระบบ"}
      </button>
      {error ? (
        <p className="staff-signout-error" role="alert">
          {error}
        </p>
      ) : null}
    </>
  );
}
