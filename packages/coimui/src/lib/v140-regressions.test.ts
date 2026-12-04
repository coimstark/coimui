import { describe, expect, it, vi } from "vitest";
import { render, fireEvent } from "@testing-library/svelte";
import { createRawSnippet } from "svelte";
import CiHome from "./icons/ui/CiHome.svelte";
import CoimIcon from "./icons/CoimIcon.svelte";
import { CoimAppShell, type CoimNavItem } from "./layouts/index.js";
import { CoimDataGrid, buildCsvContent } from "./data-grid/index.js";
import { sanitizeMarkdownHtmlFallback } from "./plugins/markdown-sanitize.js";
import CoimNumberField from "./components/inputs/CoimNumberField.svelte";
import CoimOtpInput from "./components/inputs/CoimOtpInput.svelte";
import CoimSelect from "./components/inputs/CoimSelect.svelte";
import { createZodValidator } from "./forms/zod-adapter.js";

describe("@coimui/svelte v1.4.0 architectural & security regressions", () => {
  it("renders CoimIcon from both string IconName and direct Svelte Component", () => {
    const byName = render(CoimIcon, { props: { icon: "CiHome", size: 24, variant: "outlined" } });
    expect(byName.container.querySelector("svg")).not.toBeNull();
    expect(byName.container.querySelectorAll("path").length).toBeGreaterThan(0);

    const byComp = render(CoimIcon, {
      props: { icon: CiHome, size: 24, variant: "contained", label: "Beranda" },
    });
    const svg = byComp.container.querySelector('svg[aria-label="Beranda"]');
    expect(svg).not.toBeNull();
  });

  it("supports direct Component icons in CoimAppShell navigation items without string lookup", () => {
    const items: CoimNavItem[] = [
      { id: "home", label: "Beranda", href: "/app", icon: CiHome },
    ];
    const shell = render(CoimAppShell, {
      props: {
        items,
        currentPath: "/app",
        shellVariant: "modern",
        children: createRawSnippet(() => ({ render: () => "<div>Workspace</div>" })),
      },
    });
    expect(shell.getAllByText("Beranda").length).toBeGreaterThan(0);
    expect(shell.container.querySelector("nav svg")).not.toBeNull();
  });

  it("blocks entity-encoded javascript URIs, unquoted handlers, and unclosed <svg>/<math> in SSR markdown sanitizer", () => {
    const dirty = [
      '<svg onload=alert(1)>',
      '<math><mtext><script>alert(2)</script></mtext></math>',
      '<a href=javascript:alert(3)>unquoted</a>',
      '<a href="jav&#x09;ascript&#58;alert(4)">entity</a>',
      '<img src="x" onerror=alert(5)>',
      '<a href="https://senyumpajak.com">safe</a>',
    ].join("\n");

    const clean = sanitizeMarkdownHtmlFallback(dirty);
    expect(clean).not.toContain("<svg");
    expect(clean).not.toContain("<math");
    expect(clean).not.toContain("<script");
    expect(clean).not.toContain("onload");
    expect(clean).not.toContain("onerror");
    expect(clean).not.toContain("alert(3)");
    expect(clean).not.toContain("alert(4)");
    expect(clean).toContain('href="https://senyumpajak.com"');
  });

  it("ignores CoimDataGrid onRowClick when clicking interactive buttons inside cells", async () => {
    const rowClicked = vi.fn();
    const actionClicked = vi.fn();
    const actionSnippet = createRawSnippet<[{ row: { id: string; name: string } }]>((getCtx) => ({
      render: () => `<button type="button" data-testid="row-btn-${getCtx().row.id}">Pesan</button>`,
      setup(el) {
        el.addEventListener("click", () => actionClicked(getCtx().row.id));
      },
    }));

    const grid = render(CoimDataGrid, {
      props: {
        rows: [{ id: "r1", name: "Dr. Hendra Wijaya" }],
        columns: [
          { id: "name", headerName: "Nama" },
          {
            id: "actions",
            headerName: "Aksi",
            type: "actions",
            renderCell: actionSnippet as never,
          },
        ],
        onRowClick: rowClicked,
      },
    });

    const btn = grid.getByTestId("row-btn-r1");
    await fireEvent.click(btn);
    expect(actionClicked).toHaveBeenCalledWith("r1");
    expect(rowClicked).not.toHaveBeenCalled();

    const nameCell = grid.getByText("Dr. Hendra Wijaya");
    await fireEvent.click(nameCell);
    expect(rowClicked).toHaveBeenCalledTimes(1);
  });

  it("serializes RFC 4180 CSV content without papaparse dependency", () => {
    const csv = buildCsvContent(
      [{ id: "1", title: 'Konsultasi "PPN", Korporasi', fee: 2500000 }],
      [
        { id: "title", headerName: "Layanan" },
        { id: "fee", headerName: "Biaya" },
      ],
    );
    expect(csv).toBe('Layanan,Biaya\r\n"Konsultasi ""PPN"", Korporasi",2500000');
  });

  it("forwards native name and id attributes on CoimNumberField, CoimOtpInput, and CoimSelect", () => {
    const num = render(CoimNumberField, {
      props: { id: "budget-min", name: "budget_min", value: 1500000, label: "Anggaran" },
    });
    const numInput = num.container.querySelector('input#budget-min[name="budget_min"]');
    expect(numInput).not.toBeNull();

    const otp = render(CoimOtpInput, {
      props: { id: "otp-code", name: "otp", value: "123456" },
    });
    expect(otp.container.querySelector('input#otp-code')).not.toBeNull();
    expect(otp.container.querySelector('input[type="hidden"][name="otp"]')).toHaveValue("123456");

    const sel = render(CoimSelect, {
      props: {
        id: "svc-code",
        name: "service_code",
        value: "TX-01.1",
        options: [
          { value: "TX-01.1", label: "Konsultasi Pajak", group: "TX-01" },
          { value: "TX-02.1", label: "SPT Tahunan OP", group: "TX-02" },
        ],
      },
    });
    expect(sel.container.querySelector("#svc-code")).not.toBeNull();
  });

  it("supports validateAsync for asynchronous Standard Schema v1 validators", async () => {
    const asyncSchema = {
      "~standard": {
        validate: async (input: unknown) => {
          const obj = input as { code?: string };
          if (!obj?.code) {
            return { issues: [{ path: ["code"], message: "Kode wajib diisi" }] };
          }
          return { value: { code: obj.code } };
        },
      },
    };
    const validator = createZodValidator<{ code: string }>(asyncSchema);
    expect(() => validator.validate({})).toThrow(/validateAsync/);
    const bad = await validator.validateAsync({});
    expect(bad.success).toBe(false);
    expect(bad.errors.code).toBe("Kode wajib diisi");
    const ok = await validator.validateAsync({ code: "TX-01.1" });
    expect(ok.success).toBe(true);
  });
});
