"use client";
import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "../../../lib/api";
import ProfilePanel from "../../../components/ProfilePanel";

export default function PublicProfile() {
  const { id } = useParams<{ id: string }>(),
    { user } = useAuth(),
    router = useRouter();
  useEffect(() => {
    if (user === null) router.replace("/auth");
  }, [user, router]);
  if (!user) return <p>Loading…</p>;
  return (
    <div className="glass mx-auto max-w-xl">
      <ProfilePanel
        id={id}
        onMessage={(p) =>
          router.push(
            `/messages?with=${p._id}&name=${encodeURIComponent(p.name)}`,
          )
        }
      />
    </div>
  );
}
