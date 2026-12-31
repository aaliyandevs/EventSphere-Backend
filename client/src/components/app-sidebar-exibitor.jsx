import * as React from "react"
import { Link } from "react-router-dom"

import { NavDocuments } from "@/components/nav-documents"
import { NavMain } from "@/components/nav-main"
import { NavSecondary } from "@/components/nav-secondary"
import { NavUser } from "@/components/nav-user"
const exhibitorUrl = `/portal/exhibitor/${import.meta.env.VITE_EXHIBITOR_ID}`;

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
  CircleHelp,
  Globe,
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
      url: exhibitorUrl,
      icon: <LayoutDashboard />,
    },
    {
      title: "Company Profile",
      url: `${exhibitorUrl}/profile`,
      icon: <Building2 />,
    },
    {
      title: "Expo Applications",
      url: `${exhibitorUrl}/applications`,
      icon: <FileText />,
    },
    {
      title: "Booth Selection",
      url: `${exhibitorUrl}/booth-selection`,
      icon: <Store />,
    },
    {
      title: "Floor Plan",
      url: `${exhibitorUrl}/floor-plan`,
      icon: <Map />,
    },
    {
      title: "Communication",
      url: `${exhibitorUrl}/communication`,
      icon: <MessageSquare />,
    },
  ],
  documents: [
    {
      name: "Company Documents",
      url: `${exhibitorUrl}/documents`,
      icon: <FileText />,
    },
  ],

  navSecondary: [
    {
      title: "Settings",
      url: `${exhibitorUrl}/settings`,
      icon: <Settings />,
    },
  ],
}

export function AppSidebarExhibitor({ ...props }) {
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
        <NavMain items={data.navMain} />
        <NavDocuments items={data.documents} />
        <NavSecondary items={data.navSecondary} className="mt-auto" />
      </SidebarContent>

      {/* Footer */}
      <SidebarFooter>
        <NavUser user={data.user} />
      </SidebarFooter>
    </Sidebar>
  )
}
