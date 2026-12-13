import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

type Who = { id: string; name: string; image?: string | null };

/** Staff photo, or initials when there is none (or it fails to load). */
export function UserAvatar({ user, className }: { user: Who; className?: string }) {
  const initials = user.name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  return (
    // key: a new picture remounts it, so Radix drops the old load state and shows the new image.
    <Avatar key={user.image ?? "none"} className={className}>
      {user.image && <AvatarImage src={`/avatars/${user.id}?v=${user.image.slice(-12)}`} alt="" />}
      <AvatarFallback className="bg-primary/15 font-semibold text-stone-700">{initials}</AvatarFallback>
    </Avatar>
  );
}
