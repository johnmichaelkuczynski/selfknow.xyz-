import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { Mic2, Activity, LayoutDashboard, Settings, UserCircle, LogOut } from "lucide-react";
import { useUser, useClerk } from "@clerk/react";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

export function Layout({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const { user } = useUser();
  const { signOut } = useClerk();

  // The lecture page runs a side-by-side lecture + tutor layout, so it gets a
  // much wider content area than the default reading-width pages.
  const wideLayout = location.startsWith("/lectures/");

  const navItems = [
    { href: "/", label: "Course", icon: LayoutDashboard },
    { href: "/attempts", label: "Reflections", icon: Mic2 },
    { href: "/profile", label: "Your Portrait", icon: UserCircle },
    { href: "/progress", label: "Journey", icon: Activity },
    { href: "/diagnostics", label: "Diagnostics", icon: Settings },
  ];

  const displayName =
    user?.fullName ||
    user?.primaryEmailAddress?.emailAddress ||
    user?.username ||
    "Your account";

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col md:flex-row">
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-sidebar border-r border-sidebar-border flex-shrink-0 flex flex-col">
        <div className="p-6">
          <Link href="/">
            <div className="flex items-center gap-2 font-serif text-2xl font-bold text-primary cursor-pointer">
              <Mic2 className="w-8 h-8" />
              KnowThySelf
            </div>
          </Link>
          <p className="text-sm text-muted-foreground mt-1 font-medium tracking-wide">Voice-Powered Self-Knowledge</p>
        </div>
        
        <nav className="flex-1 px-4 space-y-1">
          {navItems.map((item) => {
            const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
            return (
              <Link key={item.href} href={item.href}>
                <div
                  className={`flex items-center gap-3 px-3 py-2 rounded-md transition-colors cursor-pointer ${
                    isActive 
                      ? "bg-primary text-primary-foreground shadow-sm" 
                      : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                  }`}
                >
                  <item.icon className="w-5 h-5" />
                  <span className="font-medium">{item.label}</span>
                </div>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-sidebar-border mt-auto">
          <div className="flex items-center gap-3 px-2 py-2">
            {user?.imageUrl ? (
              <img
                src={user.imageUrl}
                alt=""
                className="w-8 h-8 rounded-full object-cover"
              />
            ) : (
              <UserCircle className="w-8 h-8 text-muted-foreground" />
            )}
            <span className="text-sm font-medium truncate flex-1">
              {displayName}
            </span>
          </div>
          <button
            type="button"
            onClick={() => signOut({ redirectUrl: basePath || "/" })}
            className="mt-1 w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors"
          >
            <LogOut className="w-5 h-5" />
            Sign out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 bg-background">
        <div className="flex-1 overflow-auto p-4 md:p-8">
          <div className={`${wideLayout ? "max-w-[1700px]" : "max-w-5xl"} mx-auto`}>
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
