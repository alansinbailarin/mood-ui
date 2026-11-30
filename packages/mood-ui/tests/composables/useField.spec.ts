import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import {
  fieldRadiusClass,
  FIELD_FULL_RADIUS_CLASS,
  FIELD_HOVER_BORDER,
} from "../../src/composables/useField";
import Input from "../../src/components/forms/Input.vue";
import Textarea from "../../src/components/forms/Textarea.vue";
import TagInput from "../../src/components/forms/TagInput.vue";
import MultiSelect from "../../src/components/forms/MultiSelect.vue";
import FileInput from "../../src/components/forms/FileInput.vue";
import Button from "../../src/components/forms/Button.vue";
import Canvas from "../../src/components/layout/Canvas.vue";
import EmptyState from "../../src/components/feedback/EmptyState.vue";

describe("fieldRadiusClass: radius=\"full\" by kind of box", () => {
  it("is a true pill for a one-row control", () => {
    expect(fieldRadiusClass("full", "control")).toBe("rounded-[999px]");
    expect(fieldRadiusClass("full")).toBe("rounded-[999px]");
  });

  it("is capped on a large surface (never a pill)", () => {
    expect(fieldRadiusClass("full", "surface")).toBe("rounded-2xl");
    expect(FIELD_FULL_RADIUS_CLASS.surface).not.toMatch(/999|full/);
  });

  it("is a soft pill that relaxes when a chips field grows", () => {
    expect(fieldRadiusClass("full", "grow")).toBe("rounded-3xl");
  });

  it("keeps the same scale for every other radius, whatever the kind", () => {
    for (const kind of ["control", "grow", "surface"] as const) {
      expect(fieldRadiusClass("none", kind)).toBe("rounded-none");
      expect(fieldRadiusClass("small", kind)).toBe("rounded-sm");
      expect(fieldRadiusClass("medium", kind)).toBe("rounded-md");
      expect(fieldRadiusClass("large", kind)).toBe("rounded-xl");
    }
  });

  it("lets a component force its own full radius class", () => {
    expect(fieldRadiusClass("full", "surface", "rounded-lg")).toBe("rounded-lg");
  });
});

describe("radius=\"full\" in the components", () => {
  // TagInput's box has no `modo-field-wrapper` hook: it is the first child of the root.
  const wrapperOf = (w: ReturnType<typeof mount>) =>
    (w.find(".modo-field-wrapper").exists() ? w.find(".modo-field-wrapper") : w.find("div.flex-wrap")).classes();

  it("Input stays a pill", () => {
    const w = mount(Input, { props: { modelValue: "", radius: "full", ariaLabel: "x" } });
    expect(wrapperOf(w)).toContain("rounded-[999px]");
  });

  it("Textarea is capped", () => {
    const w = mount(Textarea, { props: { modelValue: "", radius: "full", ariaLabel: "x" } });
    expect(wrapperOf(w)).toContain("rounded-2xl");
    expect(wrapperOf(w)).not.toContain("rounded-[999px]");
  });

  it("TagInput and MultiSelect use the growing pill", () => {
    const tag = mount(TagInput, { props: { modelValue: [], radius: "full", ariaLabel: "x" } });
    expect(wrapperOf(tag)).toContain("rounded-3xl");
    const multi = mount(MultiSelect, {
      props: { modelValue: [], options: [{ label: "A", value: "a" }], radius: "full", ariaLabel: "x" },
      attachTo: document.body,
    });
    expect(wrapperOf(multi)).toContain("rounded-3xl");
    multi.unmount();
  });

  it("FileInput: the area drop zone is capped, its inner button stays full", () => {
    const w = mount(FileInput, { props: { radius: "full", dropzoneVariant: "area", ariaLabel: "x" } });
    const zone = w.find(".modo-field-wrapper").classes();
    expect(zone).toContain("rounded-2xl");
    expect(zone).not.toContain("rounded-[999px]");
    // The Browse button takes the full radius of the scale.
    expect(w.findComponent(Button).props("radius")).toBe("full");
  });

  it("FileInput: the inline row is a control, so it is still a pill", () => {
    const w = mount(FileInput, { props: { radius: "full", ariaLabel: "x" } });
    expect(w.find(".modo-field-wrapper").classes()).toContain("rounded-[999px]");
  });

  it("Canvas and EmptyState (large surfaces) never become rounded-full", () => {
    const canvas = mount(Canvas, { props: { radius: "full" } });
    expect(canvas.html()).toContain("rounded-3xl");
    expect(canvas.html()).not.toContain("rounded-full");
    const empty = mount(EmptyState, { props: { radius: "full", variant: "solid", title: "t" } });
    expect(empty.html()).toContain("rounded-3xl");
  });
});

describe("one border for every field", () => {
  const box = (w: ReturnType<typeof mount>) =>
    w.find(".modo-field-wrapper").exists() ? w.find(".modo-field-wrapper") : w.find("div.flex-wrap");
  const rest = (w: ReturnType<typeof mount>) => box(w).classes();

  it("every outline field rests on border-input and hovers on border-input-hover", () => {
    for (const w of [
      mount(Input, { props: { modelValue: "", ariaLabel: "x" } }),
      mount(Textarea, { props: { modelValue: "", ariaLabel: "x" } }),
      mount(TagInput, { props: { modelValue: [], ariaLabel: "x" } }),
    ]) {
      expect(rest(w)).toContain("border-input");
      expect(box(w).attributes("class")).toContain(FIELD_HOVER_BORDER);
    }
  });

  it("an invalid field keeps its error border (no hover override)", () => {
    const w = mount(Input, { props: { modelValue: "", ariaLabel: "x", errorText: "no" } });
    expect(rest(w)).toContain("border-destructive");
    expect(box(w).attributes("class")).not.toContain("hover:border-input-hover");
  });

  it("the outline button shares the field border and hover", () => {
    const w = mount(Button, { props: { variant: "outline" }, slots: { default: "Go" } });
    const btn = w.find("button").classes();
    expect(btn).toContain("border-input");
    expect(btn).toContain("hover:border-input-hover");
    expect(btn).not.toContain("border-border");
  });

  it("the dashed drop zone uses the field border too", () => {
    const w = mount(FileInput, { props: { dashed: true, dropzoneVariant: "area", ariaLabel: "x" } });
    expect(rest(w)).toContain("border-input");
    expect(rest(w)).not.toContain("border-border");
  });
});

describe("inline FileInput matches the other fields", () => {
  it("has the same height token as Input at every size", () => {
    for (const size of ["xsmall", "small", "medium", "large"] as const) {
      const i = mount(Input, { props: { modelValue: "", ariaLabel: "x", size } });
      const f = mount(FileInput, { props: { ariaLabel: "x", size } });
      const h = (w: ReturnType<typeof mount>) => w.find(".modo-field-wrapper").classes().filter((c) => /^h-\d/.test(c));
      expect(h(f)).toEqual(h(i));
    }
  });

  it("insets the Browse button (smaller than the field) and centres the row", () => {
    const w = mount(FileInput, { props: { ariaLabel: "x", size: "medium" } });
    expect(w.find(".modo-field-wrapper").classes()).toContain("items-center");
    expect(w.find(".modo-field-wrapper button:not([type=file])").classes()).toContain("!h-8");
  });

  it("its text is the placeholder style of the other fields: muted, regular, field size", () => {
    const w = mount(FileInput, { props: { ariaLabel: "x", size: "medium" } });
    const p = w.find(".modo-field-wrapper p");
    expect(p.classes()).toContain("text-muted-foreground");
    expect(p.classes()).toContain("text-sm");
    expect(p.classes().some((c) => /^font-/.test(c))).toBe(false);
  });
});
