import { Link, useRouterState } from "@tanstack/react-router";
import {
  GraduationCap, LayoutDashboard, BookOpen, ClipboardList,
  Brain, Users, Settings, ShieldCheck, Building2, BarChart3,
} from "lucide-react";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent,
  SidebarGroupLabel, SidebarMenu, SidebarMenuButton, SidebarMenuItem,
  SidebarHeader, SidebarFooter, useSidebar,
} from "@/components/ui/sidebar";
import { useAuth } from "@/lib/auth";
import type { Role } from "@/lib/api";

type NavItem = { title: string; url: string; icon: React.ElementType };

const teacherNav: NavItem[] = [
  { title: "Dashboard",   url: "/",            icon: LayoutDashboard },
  { title: "Courses",     url: "/courses",     icon: BookOpen },
  { title: "Assignments", url: "/assignments", icon: ClipboardList },
  { title: "Quizzes",     url: "/quizzes",     icon: Brain },
  { title: "People",      url: "/students",    icon: Users },
];

const studentNav: NavItem[] = [
  { title: "Dashboard",   url: "/",            icon: LayoutDashboard },
  { title: "My Courses",  url: "/courses",     icon: BookOpen },
  { title: "Assignments", url: "/assignments", icon: ClipboardList },
  { title: "Quizzes",     url: "/quizzes",     icon: Brain },
];

const adminNav: NavItem[] = [
  { title: "Dashboard",   url: "/",            icon: LayoutDashboard },
  { title: "Users",       url: "/admin/users", icon: Users },
  { title: "Courses",     url: "/courses",     icon: BookOpen },
  { title: "Reports",     url: "/students",    icon: BarChart3 },
];

const superAdminNav: NavItem[] = [
  { title: "Dashboard",      url: "/",                      icon: LayoutDashboard },
  { title: "Organizations",  url: "/admin/organizations",   icon: Building2 },
  { title: "All Users",      url: "/admin/users",           icon: Users },
  { title: "Courses",        url: "/courses",               icon: BookOpen },
  { title: "Platform",       url: "/students",              icon: ShieldCheck },
];

function getNav(role: Role | undefined): NavItem[] {
  if (role === "super_admin") return superAdminNav;
  if (role === "admin")       return adminNav;
  if (role === "teacher")     return teacherNav;
  return studentNav;
}

const ROLE_LABEL: Record<string, string> = {
  super_admin: "Super Admin",
  admin:       "Org Admin",
  teacher:     "Teacher",
  student:     "Student",
  pending:     "Pending",
};

const ROLE_COLOR: Record<string, string> = {
  super_admin: "from-rose-500 to-orange-500",
  admin:       "from-violet-500 to-indigo-600",
  teacher:     "from-emerald-500 to-teal-600",
  student:     "from-sky-400 to-blue-600",
  pending:     "from-muted to-muted",
};

export function AppSidebar() {
  const { state } = useSidebar();
  const { user } = useAuth();
  const collapsed = state === "collapsed";
  const path = useRouterState({ select: r => r.location.pathname });
  const isActive = (url: string) => url === "/" ? path === "/" : path.startsWith(url);
  const nav = getNav(user?.role);

  return (
    <Sidebar collapsible="icon" className="border-r-0">
      <SidebarHeader className="border-b border-sidebar-border/40 px-3 py-4">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-primary-glow shadow-lg">
            <GraduationCap className="h-5 w-5 text-primary-foreground" />
          </div>
          {!collapsed && (
            <div className="flex flex-col leading-tight">
              <span className="font-display text-base font-bold text-sidebar-foreground">Lumen</span>
              <span className="text-[10px] uppercase tracking-widest text-sidebar-foreground/50">
                {user?.role ? ROLE_LABEL[user.role] : "Learning Hub"}
              </span>
            </div>
          )}
        </Link>
      </SidebarHeader>

      <SidebarContent className="px-2">
        <SidebarGroup>
          <SidebarGroupLabel className="text-sidebar-foreground/40">
            {collapsed ? "" : (user?.role ? ROLE_LABEL[user.role] + " Workspace" : "Workspace")}
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {nav.map(item => (
                <SidebarMenuItem key={item.url}>
                  <SidebarMenuButton
                    asChild
                    isActive={isActive(item.url)}
                    className="data-[active=true]:bg-sidebar-accent data-[active=true]:text-sidebar-foreground hover:bg-sidebar-accent/60 text-sidebar-foreground/70"
                  >
                    <Link to={item.url} className="flex items-center gap-3">
                      <item.icon className="h-4 w-4" />
                      {!collapsed && <span>{item.title}</span>}
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border/40 p-3">
        <div className="flex items-center gap-3">
          <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br font-semibold text-white ${ROLE_COLOR[user?.role ?? "student"]}`}>
            {(user?.name ?? "G").charAt(0)}
          </div>
          {!collapsed && (
            <div className="flex flex-col leading-tight min-w-0">
              <span className="truncate text-sm font-medium text-sidebar-foreground">
                {user?.name ?? "Guest"}
              </span>
              <span className="text-xs text-sidebar-foreground/50">
                {user?.role ? ROLE_LABEL[user.role] : "Signed out"}
              </span>
            </div>
          )}
          {!collapsed && <Settings className="ml-auto h-4 w-4 text-sidebar-foreground/40" />}
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
