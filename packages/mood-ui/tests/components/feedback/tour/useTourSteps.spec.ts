import { afterEach, describe, expect, it, vi } from "vitest";
import { useTourSteps } from "../../../../src/components/feedback/tour/useTourSteps";
import type { TourItem } from "../../../../src/interfaces/feedback/Tour.interface";

const item = (id: string, extra: Partial<TourItem> = {}): TourItem => ({ id, title: id, body: "b", ...extra });

/** Elements by name, standing for the page; `locate` answers from them after `wait` ms, like waitForTourTarget. */
function page(present: Record<string, HTMLElement | null> = {}) {
  const locate = vi.fn(async (each: TourItem) => present[each.target as string] ?? null);
  return { present, locate };
}
const el = () => document.createElement("div");

afterEach(() => vi.useRealTimers());

describe("useTourSteps", () => {
  it("keeps only the steps that can show: their when, and a target that is there", async () => {
    const toolbar = el();
    const { locate } = page({ toolbar });
    const onShow = vi.fn();
    const machine = useTourSteps({
      steps: () => [
        item("welcome"),
        item("toolbar", { target: "toolbar" }),
        item("add", { target: "toolbar", when: () => false }),
        item("gone", { target: "gone" }),
        item("broken", { when: () => { throw new Error("no"); } }),
      ],
      locate,
      onShow,
    });

    expect(await machine.start()).toBe("shown");
    expect(machine.total.value).toBe(2);
    expect(machine.step.value?.id).toBe("welcome");
    expect(machine.target.value).toBeNull();
    expect(onShow).toHaveBeenLastCalledWith(0, expect.objectContaining({ id: "welcome" }), 2);

    expect(await machine.next()).toBe("shown");
    expect(machine.step.value?.id).toBe("toolbar");
    expect(machine.target.value).toBe(toolbar);
    expect(await machine.back()).toBe("shown");
    expect(machine.step.value?.id).toBe("welcome");
    expect(machine.back()).resolves.toBe("stale");
  });

  it("runs a step's before, drops the step when it fails, and counts only what shows", async () => {
    const tab = el();
    const present: Record<string, HTMLElement | null> = {};
    const { locate } = page(present);
    const before = vi.fn(() => {
      present.tab = tab;
    });
    const machine = useTourSteps({
      steps: () => [item("a"), item("fails", { before: () => Promise.reject(new Error("no")) }), item("tab", { target: "tab", before })],
      locate,
    });
    await machine.start();
    expect(machine.total.value).toBe(3);

    expect(await machine.next()).toBe("shown");
    expect(before).toHaveBeenCalledOnce();
    expect(machine.step.value?.id).toBe("tab");
    expect(machine.target.value).toBe(tab);
    expect(machine.total.value).toBe(2);
    expect(machine.index.value).toBe(1);
  });

  it("does not wait for the target of a step that has a before at the start, only when its turn comes", async () => {
    const { locate } = page();
    const machine = useTourSteps({ steps: () => [item("a"), item("later", { target: "later", before: () => undefined })], locate });
    await machine.start();
    expect(locate).not.toHaveBeenCalled();
    expect(machine.total.value).toBe(2);
    expect(await machine.next()).toBe("empty");
    expect(locate).toHaveBeenCalledOnce();
  });

  it("does not begin when no step can show, nor a second time over a running one", async () => {
    const { locate } = page();
    const none = useTourSteps({ steps: () => [item("gone", { target: "gone" })], locate });
    expect(await none.start()).toBe("nothing");
    expect(none.running.value).toBe(false);

    const machine = useTourSteps({ steps: () => [item("a")], locate });
    expect(await machine.start()).toBe("shown");
    expect(await machine.start()).toBe("stale");
  });

  it("says empty after the last step, and stop reports what showed", async () => {
    const machine = useTourSteps({ steps: () => [item("a"), item("b")], locate: page().locate });
    await machine.start();
    await machine.next();
    expect(await machine.next()).toBe("empty");
    expect(machine.stop()).toEqual({ shown: 2, lastId: "b" });
    expect(machine.running.value).toBe(false);
    expect(machine.step.value).toBeNull();
    expect(machine.stop()).toBeNull();
  });

  it("counts a step once however many times it shows", async () => {
    const machine = useTourSteps({ steps: () => [item("a"), item("b")], locate: page().locate });
    await machine.start();
    await machine.next();
    await machine.back();
    await machine.next();
    expect(machine.stop()).toEqual({ shown: 2, lastId: "b" });
  });

  it("is called off by stop while it still waits for its targets, and then never begins", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    let resolve!: (value: HTMLElement | null) => void;
    const locate = vi.fn(() => new Promise<HTMLElement | null>((done) => (resolve = done)));
    const machine = useTourSteps({ steps: () => [item("late", { target: "late" })], locate });
    const starting = machine.start();
    expect(machine.stop()).toBeNull();
    resolve(el());
    expect(await starting).toBe("stale");
    expect(machine.running.value).toBe(false);
  });

  it("lets a newer move win over one still waiting for its target", async () => {
    const slow: Array<(value: HTMLElement | null) => void> = [];
    const locate = vi.fn((each: TourItem) => (each.id === "slow" ? new Promise<HTMLElement | null>((done) => slow.push(done)) : Promise.resolve(null)));
    const machine = useTourSteps({ steps: () => [item("a"), item("b"), item("slow", { target: "slow", before: () => undefined })], locate });
    await machine.start();
    await machine.next();
    expect(machine.step.value?.id).toBe("b");

    const going = machine.next();
    expect(await machine.back()).toBe("shown");
    slow[0]!(document.createElement("div"));
    expect(await going).toBe("stale");
    expect(machine.step.value?.id).toBe("a");
    expect(machine.target.value).toBeNull();
  });
});
