"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import {
  ChartNoAxesCombinedIcon,
  CommandIcon,
  LibraryBigIcon,
  MessageSquareTextIcon,
  PlusIcon,
  ShieldCheckIcon,
} from "lucide-react"

import { NavUser } from "@/components/nav-user"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"

const navigation = [
  { title: "Chat", href: "/", icon: MessageSquareTextIcon },
  { title: "Library", href: "/library", icon: LibraryBigIcon },
  {
    title: "Analytics",
    href: "/dashboard",
    icon: ChartNoAxesCombinedIcon,
  },
]

const user = {
  name: "HR Administrator",
  email: "demo@talentlens.local",
  avatar: "",
}

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const pathname = usePathname()
  const router = useRouter()

  function startNewChat() {
    window.dispatchEvent(new Event("talent-lens:new-chat"))
    if (pathname !== "/") router.push("/")
  }

  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader className="gap-3 border-b border-sidebar-border/70 pb-4">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              className="data-[slot=sidebar-menu-button]:p-1.5!"
              render={<Link href="/" />}
            >
              <span className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground shadow-[0_0_20px_-5px_var(--primary)]">
                <CommandIcon className="size-4!" />
              </span>
              <span className="text-base font-semibold tracking-tight">
                Talent Lens
              </span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              className="bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground"
              onClick={startNewChat}
            >
              <PlusIcon />
              <span>New chat</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Workspace</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navigation.map((item) => {
                const Icon = item.icon
                const isActive =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href)

                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      isActive={isActive}
                      tooltip={item.title}
                      render={<Link href={item.href} />}
                    >
                      <Icon />
                      <span>{item.title}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup className="mt-auto">
          <SidebarGroupLabel>Source boundary</SidebarGroupLabel>
          <SidebarGroupContent>
            <div className="mx-2 rounded-lg border border-sidebar-border bg-sidebar-accent/20 p-3 text-xs text-sidebar-foreground/70">
              <div className="mb-1.5 flex items-center gap-2 font-medium text-sidebar-foreground">
                <ShieldCheckIcon className="size-4 text-accent" />
                Chat-scoped files
              </div>
              Uploaded sources stay with the current conversation.
            </div>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <NavUser user={user} />
      </SidebarFooter>
    </Sidebar>
  )
}
