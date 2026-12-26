import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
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
        expect(deserializeHash("")).toEqual({});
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
});
