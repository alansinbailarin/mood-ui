import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import TablePagination from "../../../src/components/data-display/table/TablePagination.vue";
import { locales } from "../../../src/config/locales";

const pagination = { page: 1, pageSize: 25, total: 74 };

/**
 * jsdom has no layout, so it cannot resolve a container query. What these
 * tests pin is the contract the CSS relies on: both readouts are rendered (so
 * SSR and the first paint are final), each is toggled by the `@max-[520px]`
 * container variant, and the nav is the container.
 */
describe("TablePagination: compact below 520px of its own width", () => {
  it("the nav is the container and the row never wraps in compact", () => {
    const w = mount(TablePagination, { props: { pagination } });
    expect(w.find("nav").classes()).toContain("@container");
    const row = w.find("nav > div");
    expect(row.classes()).toContain("@max-[520px]:flex-nowrap");
    expect(row.classes()).toContain("flex-wrap"); // wide layout unchanged
  });

  it("hides the visible 'Rows per page' text in compact, but the Select keeps the aria-label", () => {
    const w = mount(TablePagination, { props: { pagination } });
    const text = w.findAll("span").find((s) => s.text() === "Rows per page")!;
    expect(text.classes()).toContain("@max-[520px]:hidden");
    expect(w.find('[role="combobox"]').attributes("aria-label")).toBe("Rows per page");
  });

  it("hides the range in compact", () => {
    const w = mount(TablePagination, { props: { pagination } });
    const range = w.findAll("span").find((s) => s.text() === "1-25 of 74")!;
    expect(range.classes()).toContain("@max-[520px]:hidden");
  });

  it("the page reads 'Page 1 of 3' wide and '1 / 3' compact, aria-current kept", () => {
    const w = mount(TablePagination, { props: { pagination } });
    const current = w.find('[aria-current="page"]');
    const [wide, compact] = current.findAll("span");
    expect(wide.text()).toBe("Page 1 of 3");
    expect(wide.classes()).toContain("@max-[520px]:hidden");
    expect(compact.text()).toBe("1 / 3");
    expect(compact.classes()).toContain("hidden");
    expect(compact.classes()).toContain("@max-[520px]:inline");
  });

  it("the compact page text is localized", () => {
    expect(locales.en.table.pagination.pageCompact).toBe("{current} / {total}");
    expect(locales.es.table.pagination.pageCompact).toBe("{current} / {total}");
  });

  it("keeps first/prev/next/last as labelled icon buttons at every size", () => {
    for (const size of ["xsmall", "small", "medium", "large"] as const) {
      const w = mount(TablePagination, { props: { pagination: { ...pagination, page: 2 }, size } });
      const labels = w.findAll("button").slice(1).map((b) => b.attributes("aria-label"));
      expect(labels).toEqual(["First page", "Previous page", "Next page", "Last page"]);
    }
  });

  it("wide layout is untouched: standalone keeps its card + top border, embedded stays transparent", () => {
    const standalone = mount(TablePagination, { props: { pagination } });
    expect(standalone.find("nav").classes()).toEqual(expect.arrayContaining(["bg-card", "border-t", "border-border"]));
    const embedded = mount(TablePagination, { props: { pagination, embedded: true } });
    expect(embedded.find("nav").classes()).toContain("bg-transparent");
    expect(embedded.find("nav > div").classes()).toEqual(expect.arrayContaining(["px-3", "py-2", "gap-3"]));
  });
});
