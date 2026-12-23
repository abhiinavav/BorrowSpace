
"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useAuth } from "../../../lib/api";
import ProfilePanel from "../../../components/ProfilePanel";

export default function PublicProfile() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (user === null) router.replace("/auth");
  }, [user, router]);

  if (!user) {
    return (
      <main className="min-h-[70vh] bg-[#f7f8fa] p-8">
        <div className="mx-auto max-w-4xl animate-pulse rounded-3xl bg-white p-8">
          <div className="h-20 w-20 rounded-full bg-slate-100" />
          <div className="mt-5 h-6 w-1/3 rounded bg-slate-100" />
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f7f8fa] px-4 py-8 sm:px-7 lg:px-10">
      <div className="mx-auto max-w-4xl">
        <Link
          href="/messages"
          className="mb-6 inline-flex items-center gap-2 text-xs font-semibold text-slate-500 transition hover:text-[#42664e]"
        >
          <ArrowLeft size={15} />
          Back to messages
        </Link>

        <div className="mb-6">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#64816c]">
            BorrowSpace / Community
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">
            Member profile
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Get to know the people behind your community.
          </p>
        </div>

        <ProfilePanel
          id={id}
          onMessage={(p) =>
            router.push(
              `/messages?with=${p._id}&name=${encodeURIComponent(p.name)}`,
            )
          }
        />
      </div>
    </main>
  );
}
