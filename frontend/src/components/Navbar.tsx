"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const router = useRouter();

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  return (
    <header className="border-b border-white/10 bg-[#0c1625]">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
        <Link href="/dashboard" className="text-2xl font-bold text-white">
          Krik<span className="text-green-400">buzz</span>
        </Link>

        <div className="flex items-center gap-5">
          <Link href="/dashboard" className="text-sm text-gray-300 hover:text-green-400">
            Matches
          </Link>

          <Link href="/leaderboard" className="text-sm text-gray-300 hover:text-green-400">
            Leaderboard
          </Link>

          <span className="hidden text-sm text-gray-400 sm:block">
            {user?.name}
          </span>

          <button
            onClick={handleLogout}
            className="rounded-lg border border-white/10 px-4 py-2 text-sm text-white hover:bg-white/10"
          >
            Logout
          </button>
        </div>
      </nav>
    </header>
  );
}