import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Field } from "../src/field.js";
import { deserialize as deserializeHash, serialize as serializeHash } from "../src/hash.js";
import { register, reset, serialize, unregister } from "../src/index.js";
import { Schema } from "../src/schema.js";
import { getDeserializer, getSerializer } from "../src/serializers.js";
import { Store } from "../src/store.js";

describe("hash", () => {
    it("serializes and deserializes key/value pairs", () => {
        const hash = serializeHash({ color: "blue", count: "42" });
        expect(hash).toBe("#/color/blue/count/42");
        expect(deserializeHash(hash)).toEqual({ color: "blue", count: "42" });
    });

    it("serializes empty values to #", () => {
        expect(serializeHash({})).toBe("#");
        expect(deserializeHash("#")).toEqual({});
        expect(deserializeHash("#/")).toEqual({});
        expect(deserializeHash("")).toEqual({});
    });

    it("ignores non-#/ anchors and trailing unpaired segments", () => {
        expect(deserializeHash("#section-1")).toEqual({});
        expect(deserializeHash("#a/b/c")).toEqual({});
        expect(deserializeHash("#/count")).toEqual({});
        expect(deserializeHash("#/a/1/orphan")).toEqual({ a: "1" });
    });

    it("handles Object.prototype keys safely without polluting prototypes", () => {
        const parsed = deserializeHash("#/__proto__/polluted/constructor/bad/toString/custom");
        expect(Object.getPrototypeOf(parsed)).toBeNull();
        expect(({} as any).polluted).toBeUndefined();
        expect(parsed["__proto__"]).toBe("polluted");
        expect(parsed["constructor"]).toBe("bad");
        expect(parsed["toString"]).toBe("custom");
    });
});

describe("serializers", () => {
    it("round-trips primitives and objects", () => {
        expect(getDeserializer("string")(getSerializer("string")("hello world"))).toBe("hello world");
        expect(getDeserializer("number")(getSerializer("number")(42.5))).toBe(42.5);
        expect(getDeserializer("boolean")(getSerializer("boolean")(true))).toBe(true);
        expect(getDeserializer("boolean")(getSerializer("boolean")(false))).toBe(false);
        expect(getDeserializer("object")(getSerializer("object")({ a: 1 }))).toEqual({ a: 1 });
    });

    it("round-trips empty strings", () => {
        const serialized = getSerializer("string")("");
        expect(serialized).toBe("");
        expect(getDeserializer("string")(serialized)).toBe("");
        expect(() => getDeserializer("string")(null as any)).toThrow(/Expected string/);
    });

    it("round-trips Date values and rejects non-Date values", () => {
        const date = new Date(Date.UTC(2025, 0, 15, 12, 30, 0));
        const serialized = getSerializer("date")(date);
        expect(getDeserializer("date")(serialized).toISOString()).toBe(date.toISOString());
        expect(() => getSerializer("date")("2025-01-15" as any)).toThrow(/Expected date/);
    });

    it("round-trips Array values and rejects non-Array values", () => {
        const arr = [1, "two", { three: true }];
        const serialized = getSerializer("array")(arr);
        expect(getDeserializer("array")(serialized)).toEqual(arr);
        expect(getDeserializer("array")(getSerializer("array")([]))).toEqual([]);
        expect(() => getSerializer("array")({ a: 1 } as any)).toThrow(/Expected array/);
    });
});

describe("Field", () => {
    it("supports shorthand Date, Array, and plain object defaults", () => {
        const defaultDate = new Date(Date.UTC(2000, 0, 1));
        const dateField = new Field(defaultDate);
        expect(dateField.default).toBe(defaultDate);
        expect(dateField.deserialize(dateField.serialize(defaultDate)).toISOString()).toBe(
            defaultDate.toISOString()
        );

        const arrayField = new Field(["red", "blue"]);
        expect(arrayField.default).toEqual(["red", "blue"]);
        expect(arrayField.deserialize(arrayField.serialize(["green"]))).toEqual(["green"]);

        const objField = new Field({ filter: "active" });
        expect(objField.default).toEqual({ filter: "active" });
        expect(objField.deserialize(objField.serialize({ filter: "all" }))).toEqual({ filter: "all" });
    });

    it("supports object config with optional serialize and deserialize", () => {
        const defaultOnly = new Field({ default: [1, 2] });
        expect(defaultOnly.deserialize(defaultOnly.serialize([3, 4]))).toEqual([3, 4]);

        const customSerialize = new Field({
            default: "a",
            serialize: (v: string) => v.toUpperCase(),
        });
        expect(customSerialize.serialize("hi")).toBe("HI");
        expect(customSerialize.deserialize("HI")).toBe("HI");

        const customDeserialize = new Field({
            default: "a",
            deserialize: (v: string) => v.toLowerCase(),
        });
        expect(customDeserialize.serialize("Hi")).toBe("Hi");
        expect(customDeserialize.deserialize("HI")).toBe("hi");
    });

    it("throws Missing default for null, undefined, or codec-only config", () => {
        expect(() => new Field(null as any)).toThrow("Missing default");
        expect(() => new Field(undefined as any)).toThrow("Missing default");
        expect(() => new Field({ serialize: (v: any) => String(v) } as any)).toThrow("Missing default");
        expect(() => new Field({ deserialize: (v: string) => v } as any)).toThrow("Missing default");
    });
});

describe("Schema", () => {
    it("applies prefix from _ and detects conflicts", () => {
        const a = new Schema({ _: "map", zoom: 4 });
        const b = new Schema({ _: "map", zoom: 8 });
        const c = new Schema({ _: "other", zoom: 8 });

        expect(a.getPrefixed("zoom")).toBe("map.zoom");
        expect(a.conflicts(b)).toBe("map.zoom");
        expect(a.conflicts(c)).toBe(false);
    });

    it("does not treat Object.prototype names as false conflicts", () => {
        const a = new Schema({ count: 1 });
        const b = new Schema({ toString: "a", constructor: "b" });
        expect(a.conflicts(b)).toBe(false);
        expect(b.conflicts(a)).toBe(false);
    });
});

describe("Store and public API", () => {
    beforeEach(() => {
        vi.useFakeTimers();
        history.replaceState(null, "", "/");
        reset();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it("initializes providers from location.hash and updates non-default values", () => {
        history.replaceState(null, "", "#/count/7");
        reset();

        const cb = vi.fn();
        const update = register({ count: 42, color: "blue" }, cb);
        expect(cb).toHaveBeenCalledWith({ count: 7, color: "blue" });

        update({ color: "red" });
        vi.runAllTimers();
        expect(location.hash).toBe("#/count/7/color/red");

        update({ count: 42, color: "blue" });
        vi.runAllTimers();
        expect(location.hash).toBe("");
    });

    it("persists and restores empty string values through location.hash", () => {
        const cb = vi.fn();
        const update = register({ label: "default" }, cb);
        expect(cb).toHaveBeenCalledWith({ label: "default" });

        update({ label: "" });
        vi.runAllTimers();
        expect(location.hash).toBe("#/label/");

        reset();
        const cbReload = vi.fn();
        register({ label: "default" }, cbReload);
        expect(cbReload).toHaveBeenCalledWith({ label: "" });
    });

    it("supports registering shorthand Date and Array fields", () => {
        const start = new Date(Date.UTC(2000, 0, 1));
        const cb = vi.fn();
        const update = register({ start, tags: ["a"] }, cb);
        expect(cb).toHaveBeenCalledWith({ start, tags: ["a"] });

        const nextDate = new Date(Date.UTC(2025, 5, 1));
        update({ start: nextDate, tags: ["a", "b"] });
        vi.runAllTimers();
        expect(location.hash).toContain("start/");
        expect(location.hash).toContain("tags/");
    });

    it("notifies providers on popstate and supports unregister", () => {
        const cb = vi.fn();
        register({ count: 42 }, cb);
        cb.mockClear();

        history.replaceState(null, "", "#/count/99");
        window.dispatchEvent(new PopStateEvent("popstate"));
        vi.runAllTimers();
        expect(cb).toHaveBeenCalledWith({ count: 99 });

        unregister(cb);
        vi.runAllTimers();
        expect(() => unregister(cb)).toThrow();
    });

    it("resets to default on popstate when hash has odd segments or non-#/ anchor", () => {
        history.replaceState(null, "", "#/count/10");
        reset();
        const cb = vi.fn();
        register({ count: 42 }, cb);
        expect(cb).toHaveBeenCalledWith({ count: 10 });
        cb.mockClear();

        history.replaceState(null, "", "#/count");
        window.dispatchEvent(new PopStateEvent("popstate"));
        vi.runAllTimers();
        expect(cb).toHaveBeenCalledWith({ count: 42 });

        cb.mockClear();
        history.replaceState(null, "", "#section-1");
        reset();
        const cbAnchor = vi.fn();
        const updateAnchor = register({ count: 42 }, cbAnchor);
        expect(cbAnchor).toHaveBeenCalledWith({ count: 42 });
        updateAnchor({ count: 5 });
        vi.runAllTimers();
        expect(location.hash).toBe("#/count/5");
    });

    it("serializes registered and unregistered values via serialize()", () => {
        const cb = vi.fn();
        register(
            {
                items: {
                    default: "a",
                    serialize: (v: string) => v.toUpperCase(),
                    deserialize: (v: string) => v.toLowerCase(),
                },
            },
            cb
        );
        expect(serialize({ items: "abc", extra: 5 })).toBe("#/items/ABC/extra/5");
    });

    it("rejects duplicate keys and duplicate callbacks", () => {
        const store = new Store({}, () => {});
        const cb = vi.fn();
        store.register({ a: 1 }, cb);
        expect(() => store.register({ a: 2 }, vi.fn())).toThrow(/same name/);
        expect(() => store.register({ b: 2 }, cb)).toThrow(/same callback/);
    });

    it("cancels pending debounced timers when reset() is called", () => {
        const cb = vi.fn();
        const update = register({ count: 42 }, cb);
        cb.mockClear();

        update({ count: 99 });
        reset();
        vi.runAllTimers();
        expect(location.hash).toBe("");

        const cb2 = vi.fn();
        register({ count: 42 }, cb2);
        cb2.mockClear();

        history.replaceState(null, "", "#/count/100");
        window.dispatchEvent(new PopStateEvent("popstate"));
        reset();
        vi.runAllTimers();
        expect(cb2).not.toHaveBeenCalled();
    });
});
