import { Link, useMatch } from "react-router-dom"

import { NavDocuments } from "@/components/nav-documents"
import { NavMain } from "@/components/nav-main"
import { NavSecondary } from "@/components/nav-secondary"
import { NavUser } from "@/components/nav-user"

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"

import {
  LayoutDashboard,
  Building2,
  FileText,
  Store,
  Map,
  MessageSquare,
  Settings,
  Command,
} from "lucide-react"

const data = {
  user: {
    name: "Exhibitor",
    email: "exhibitor@example.com",
    avatar: "/avatars/exhibitor.jpg",
  },

  navMain: [
    {
      title: "Dashboard",
      url: "",
      icon: <LayoutDashboard />,
    },
    {
      title: "Company Profile",
      url: "/profile",
      icon: <Building2 />,
    },
    {
      title: "Expo Applications",
      url: "/applications",
      icon: <FileText />,
    },
    {
      title: "Booth Selection",
      url: "/booth-selection",
      icon: <Store />,
    },
    {
      title: "Floor Plan",
      url: "/floor-plan",
      icon: <Map />,
    },
    {
      title: "Communication",
      url: "/communication",
      icon: <MessageSquare />,
    },
  ],
  documents: [
    {
      name: "Company Documents",
      url: "/documents",
      icon: <FileText />,
    },
  ],

  navSecondary: [
    {
      title: "Settings",
      url: "/settings",
      icon: <Settings />,
    },
  ],
}

export function AppSidebarExhibitor({ ...props }) {
  const route = useMatch("/portal/exhibitor/:id/*")
  const id = route ? route.params.id : import.meta.env.VITE_EXHIBITOR_ID
  const withUrl = (items) => id ? items.map((item) => ({ ...item, url: `/portal/exhibitor/${id}${item.url}` })) : []

  return (
    <Sidebar collapsible="offcanvas" {...props}>
      {/* Header */}
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              className="data-[slot=sidebar-menu-button]:p-1.5!"
              render={<Link to="/" />}
            >
              <Command className="size-5!" />
              <span className="text-base font-bold">EventSphere</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      {/* Content */}
      <SidebarContent>
        <NavMain items={withUrl(data.navMain)} />
        <NavDocuments items={withUrl(data.documents)} />
        <NavSecondary items={withUrl(data.navSecondary)} className="mt-auto" />
      </SidebarContent>

      {/* Footer */}
      <SidebarFooter>
        <NavUser user={data.user} />
      </SidebarFooter>
    </Sidebar>
  )
}
