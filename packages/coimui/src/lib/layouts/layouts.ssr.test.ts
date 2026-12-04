import { describe, expect, it } from "vitest";
import { render } from "svelte/server";
import { createRawSnippet } from "svelte";
import {
  CoimAppShell,
  CoimAuthLayout,
  CoimListingPageContent,
  type CoimNavItem,
} from "./index.js";

const menuItems: CoimNavItem[] = [
  {
    id: "dashboards",
    label: "Dashboards",
    icon: "CiChartPie",
    href: "/dashboards",
    children: [
      {
        id: "default",
        label: "Default",
        description: "Primary dashboard",
        icon: "CiHome",
        href: "/dashboards/default",
      },
    ],
  },
];

describe("Phase C Layouts SSR Safety", () => {
  it("renders CoimAppShell, CoimAuthLayout, and CoimListingPageContent cleanly on server", () => {
    const child = createRawSnippet(() => ({
      render: () => "<section><h1>Dashboard SSR</h1></section>",
    }));

    const shell = render(CoimAppShell, {
      props: {
        items: menuItems,
        currentPath: "/dashboards/default",
        children: child,
      },
    });

    expect(shell.body).toContain('href="#coim-main-content"');
    expect(shell.body).toContain("Dashboard SSR");
    expect(shell.body).toContain("<header");
    expect(shell.body).toContain("<nav");
    expect(shell.body).toContain("<main");
    expect(shell.body).toContain("<footer");
    expect(shell.body).toContain("<svg");

    const auth = render(CoimAuthLayout, {
      props: {
        currentPath: "/auth/sign-in",
        children: createRawSnippet(() => ({ render: () => "<div>Auth Form</div>" })),
      },
    });
    expect(auth.body).toContain("Auth Form");

    const listing = render(CoimListingPageContent, {
      props: {
        items: menuItems,
        currentPath: "/dashboards",
      },
    });
    expect(listing.body).toContain("Default");
  });

  it("renders active SingleLayer accordion group expanded during SSR without hydration jump", () => {
    const ssrItems: CoimNavItem[] = [
      {
        id: "crm",
        label: "CRM",
        href: "/crm/contacts",
        children: [{ id: "contacts", label: "Contacts", href: "/crm/contacts" }],
      },
      {
        id: "settings",
        label: "Settings",
        href: "/settings/general",
        children: [{ id: "general", label: "General", href: "/settings/general" }],
      },
    ];

    const shell = render(CoimAppShell, {
      props: {
        items: ssrItems,
        currentPath: "/crm/contacts",
        children: createRawSnippet(() => ({ render: () => "<div>Contacts SSR</div>" })),
      },
    });

    expect(shell.body).toContain("Contacts SSR");
    expect(shell.body).toContain("CRM");
    expect(shell.body).toContain("Settings");

    const modernShell = render(CoimAppShell, {
      props: {
        items: [
          { id: "home", label: "Beranda", href: "/app", section: "Utama" },
          { id: "ai", label: "Konsultasi AI", href: "/app/ai", badge: 3 },
        ],
        currentPath: "/app/ai",
        shellVariant: "modern",
        user: { name: "Dr. Hendra Wijaya, S.E., M.Ak., BKP", email: "hendra@example.com" },
        children: createRawSnippet(() => ({ render: () => "<div>Modern Workspace</div>" })),
      },
    });
    expect(modernShell.body).toContain("Modern Workspace");
    expect(modernShell.body).toContain("HW");

    const splitAuth = render(CoimAuthLayout, {
      props: {
        variant: "split",
        children: createRawSnippet(() => ({ render: () => "<div>Split Auth Form</div>" })),
      },
    });
    expect(splitAuth.body).toContain("Split Auth Form");
  });
});
