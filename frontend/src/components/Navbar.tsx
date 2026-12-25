"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  const isMatchesActive =
    pathname === "/dashboard" || pathname.startsWith("/matches");
  const isLeaderboardActive = pathname === "/leaderboard";
  const isProfileActive = pathname === "/profile";

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  return (
    <>
      <header className="border-b border-white/10 bg-[#080f1c]/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:gap-8 sm:px-8 sm:py-5">
          <div className="flex items-center gap-6 sm:gap-12">
            <Link
              href="/dashboard"
              className="text-xl font-bold tracking-tight text-white sm:text-2xl"
            >
              <span>Krik</span>
              <span className="text-green-400">buzz</span>
            </Link>

            <nav className="hidden items-center gap-8 text-sm font-medium sm:flex">
              <Link
                href="/dashboard"
                className={
                  isMatchesActive
                    ? "-mb-5 border-b-2 border-green-400 pb-5 text-green-400"
                    : "text-gray-400 transition hover:text-white"
                }
              >
                Matches
              </Link>
              <Link
                href="/leaderboard"
                className={
                  isLeaderboardActive
                    ? "-mb-5 border-b-2 border-green-400 pb-5 text-green-400"
                    : "text-gray-400 transition hover:text-white"
                }
              >
                Leaderboard
              </Link>
              <Link
                href="/profile"
                className={
                  isProfileActive
                    ? "-mb-5 border-b-2 border-green-400 pb-5 text-green-400"
                    : "text-gray-400 transition hover:text-white"
                }
              >
                Profile
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-4 text-sm sm:gap-5">
            <Link
              href="/profile"
              className={`hidden transition sm:inline ${
                isProfileActive
                  ? "font-medium text-green-400"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              {user?.name}
            </Link>
            <span className="hidden h-5 border-l border-white/10 sm:inline-block" />
            <button
              onClick={handleLogout}
              className="font-medium text-gray-300 transition hover:text-green-400"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-3 border-t border-white/10 bg-[#080f1c]/95 py-2 text-xs backdrop-blur sm:hidden"
      >
        <Link
          href="/dashboard"
          className={`flex flex-col items-center gap-1 py-1 ${
            isMatchesActive ? "font-semibold text-green-400" : "text-gray-400"
          }`}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
            className="h-5 w-5"
            aria-hidden="true"
          >
            <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
            <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
            <path d="M4 22h16" />
            <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
            <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
            <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
          </svg>
          <span>Matches</span>
        </Link>

        <Link
          href="/leaderboard"
          className={`flex flex-col items-center gap-1 py-1 ${
            isLeaderboardActive
              ? "font-semibold text-green-400"
              : "text-gray-400"
          }`}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
            className="h-5 w-5"
            aria-hidden="true"
          >
            <path d="M18 20V10" />
            <path d="M12 20V4" />
            <path d="M6 20v-6" />
          </svg>
          <span>Leaderboard</span>
        </Link>

        <Link
          href="/profile"
          className={`flex flex-col items-center gap-1 py-1 ${
            isProfileActive ? "font-semibold text-green-400" : "text-gray-400"
          }`}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
            className="h-5 w-5"
            aria-hidden="true"
          >
            <circle cx="12" cy="8" r="4" />
            <path d="M20 21a8 8 0 0 0-16 0" />
          </svg>
          <span className="max-w-[90px] truncate">{user?.name ?? "Profile"}</span>
        </Link>
      </nav>
    </>
  );
}
