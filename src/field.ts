import { typeOf } from './utils.js'
import { getDeserializer, getSerializer } from './serializers.js'

/**
 * Configuration for a field.
 *
 * Can either be a natively serializable default value (`string`, `number`, `boolean`, `Date`, `Array`, or plain object) or a config object with `default` and optional `serialize` and `deserialize` functions.
 */
export type FieldConfig = {
    /**
     * Default value for when not set from hash.
     */
    default: any;
    /**
     * Optional method to serialize value to string.
     */
    serialize?: (v: any) => string;
    /**
     * Optional method to deserialize value from string.
     */
    deserialize?: (v: string) => any;
} | string | number | Date | boolean | any[] | Record<string, any>;

/**
 * @internal
 */
export class Field {
    default: any;
    serialize: (v: any) => string;
    deserialize: (v: string) => any;

    /**
     * Create a new field.  A field must have a default value (`default`) and is
     * capable of serializing and deserializing values.
     * @param config Field configuration.  May be a config object with a `default`
     *     property and optional `serialize` and `deserialize` functions, or a
     *     shorthand default value directly (`string`, `number`, `boolean`, `Date`,
     *     `Array`, or plain object).
     */
    constructor(config: FieldConfig) {
        if (config === null || config === undefined) {
            throw new Error("Missing default");
        }
        const configType = typeOf(config);
        if (
            configType === "string" ||
            configType === "number" ||
            configType === "boolean" ||
            configType === "date" ||
            configType === "array"
        ) {
            this.default = config;
            this.serialize = getSerializer(configType);
            this.deserialize = getDeserializer(configType);
        } else if (configType === "object") {
            const obj = config as Record<string, any>;
            if (Object.prototype.hasOwnProperty.call(obj, "default")) {
                this.default = obj.default;
                const type = typeOf(this.default);
                this.serialize = obj.serialize ? obj.serialize : getSerializer(type);
                this.deserialize = obj.deserialize ? obj.deserialize : getDeserializer(type);
            } else if (
                typeof obj.serialize === "function" ||
                typeof obj.deserialize === "function"
            ) {
                throw new Error("Missing default");
            } else {
                this.default = obj;
                this.serialize = getSerializer("object");
                this.deserialize = getDeserializer("object");
            }
        } else {
            throw new Error("Missing default");
        }
    }
}