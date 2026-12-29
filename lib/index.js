import { createRequire } from "node:module";
import { KNOWN_SESSION_EVENT_TYPES, SessionId, checkSessionLog } from "@deepseek-ai/dsh-session";
import { ArraySessionData } from "@deepseek-ai/dsh-session-data";
import { Session } from "@deepseek-ai/dsh-session-store";
import { defineDomain } from "@deepseek-ai/dsh-storage-domain";
import { MessageId } from "@deepseek-ai/dsh-llm";
import { defineTool } from "@deepseek-ai/dsh-tools";
import z from "@deepseek-ai/schemastery";
import path from "node:path";
import { createHash, randomUUID } from "node:crypto";
// node_modules/.pnpm/zod@4.6.6/node_modules/zod/v4/core/util.js
function getEnumValues(entries) {
	const numericValues = Object.values(entries).filter((v) => typeof v === "number");
	return Object.entries(entries).filter(([k, _]) => numericValues.indexOf(+k) === -1).map(([_, v]) => v);
}
function joinValues(array, separator = "|") {
	return array.map((val) => stringifyPrimitive(val)).join(separator);
}
function jsonStringifyReplacer(_, value) {
	if (typeof value === "bigint") return value.toString();
	return value;
}
var Cached = class {
	constructor(getter) {
		this._getter = getter;
		this._value = void 0;
	}
	get value() {
		const getter = this._getter;
		if (getter !== void 0) {
			this._value = getter();
			this._getter = void 0;
		}
		return this._value;
	}
};
function cached(getter) {
	return new Cached(getter);
}
function nullish(input) {
	return input === null || input === void 0;
}
function cleanRegex(source) {
	const start = source.startsWith("^") ? 1 : 0;
	const end = source.endsWith("$") ? source.length - 1 : source.length;
	return source.slice(start, end);
}
function floatSafeRemainder(val, step) {
	const ratio = val / step;
	const roundedRatio = Math.round(ratio);
	const tolerance = 4 * Number.EPSILON * Math.max(Math.abs(ratio), 1);
	if (Math.abs(ratio - roundedRatio) < tolerance) return 0;
	return ratio - roundedRatio;
}
function assignProp(target, prop, value) {
	Object.defineProperty(target, prop, {
		value,
		writable: true,
		enumerable: true,
		configurable: true
	});
}
/**
* Whichever object a def's `shape` currently answers from: the one the caller passed until the first read, the frozen copy after it.
*
* Its keys and descriptors read without invoking anything, which is what lets a discriminated union check its discriminator, and the cycle walk read a shape, without resolving a getter that references the schema being constructed. A def that answers `shape` from an accessor of its own has none.
*/
function rawShape(def) {
	const desc = Object.getOwnPropertyDescriptor(def, "shape");
	return desc?.get ? desc.get.raw : desc?.value;
}
function sourceShape(schema) {
	return rawShape(schema._zod.def) ?? schema._zod.def.shape;
}
function deferProp(target, key, getter) {
	Object.defineProperty(target, key, {
		get() {
			const value = getter();
			assignProp(this, key, value);
			return value;
		},
		enumerable: true,
		configurable: true
	});
}
function putProp(target, key, value) {
	if (key in target) assignProp(target, key, value);
	else target[key] = value;
}
/**
* Copies `keys` of `source`'s shape onto `target`, each value passed through `wrap`.
*
* A key the source has resolved is copied through now, so the derived shape states it outright and nothing has to resolve it to learn what it holds. A key the source still defers stays deferred, and reads back through the source's own `shape`, so it resolves once and both shapes get that one schema.
*/
function mirrorShape(target, source, keys, wrap) {
	const raw = sourceShape(source);
	for (const key of keys) {
		const desc = Object.getOwnPropertyDescriptor(raw, key);
		if (!desc.enumerable) continue;
		if (desc.get) deferProp(target, key, () => {
			const value = source._zod.def.shape[key];
			return wrap ? wrap(value, key) : value;
		});
		else putProp(target, key, wrap ? wrap(desc.value, key) : desc.value);
	}
}
function mirrorProps(target, source) {
	for (const key of Reflect.ownKeys(source)) {
		const desc = Object.getOwnPropertyDescriptor(source, key);
		if (!desc.enumerable) continue;
		if (desc.get) deferProp(target, key, () => source[key]);
		else putProp(target, key, desc.value);
	}
}
function mergeDefs(...defs) {
	const mergedDescriptors = {};
	for (const def of defs) {
		const descriptors = Object.getOwnPropertyDescriptors(def);
		Object.assign(mergedDescriptors, descriptors);
	}
	return Object.defineProperties({}, mergedDescriptors);
}
function esc(str) {
	return JSON.stringify(str);
}
function slugify(input) {
	return input.toLowerCase().trim().replace(/[^\w\s-]/g, "").replace(/[\s_-]+/g, "-").replace(/^-+|-+$/g, "");
}
const captureStackTrace = "captureStackTrace" in Error ? Error.captureStackTrace : (..._args) => {};
function isObject(data) {
	return typeof data === "object" && data !== null && !Array.isArray(data);
}
const allowsEval = /* @__PURE__*/ cached(() => {
	if (globalConfig.jitless) return false;
	if (typeof navigator !== "undefined" && navigator?.userAgent?.includes("Cloudflare")) return false;
	try {
		new Function("");
		return true;
	} catch (_) {
		return false;
	}
});
function isPlainObject(o) {
	if (isObject(o) === false) return false;
	const ctor = o.constructor;
	if (ctor === void 0) return true;
	if (typeof ctor !== "function") return true;
	const prot = ctor.prototype;
	if (isObject(prot) === false) return false;
	if (Object.prototype.hasOwnProperty.call(prot, "isPrototypeOf") === false) return false;
	return true;
}
function shallowClone(o) {
	if (isPlainObject(o)) return { ...o };
	if (Array.isArray(o)) return [...o];
	if (o instanceof Map) return new Map(o);
	if (o instanceof Set) return new Set(o);
	return o;
}
const propertyKeyTypes = /* @__PURE__*/ new Set([
	"string",
	"number",
	"symbol"
]);
function escapeRegex(str) {
	return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function clone(inst, def, params) {
	const cl = new inst._zod.constr(def ?? inst._zod.def);
	if (!def || params?.parent) cl._zod.parent = inst;
	return cl;
}
function normalizeParams(_params) {
	const params = _params;
	if (!params) return {};
	if (typeof params === "string") return { error: () => params };
	if (params?.message !== void 0) {
		if (params?.error !== void 0) throw new Error("Cannot specify both `message` and `error` params");
		params.error = params.message;
	}
	delete params.message;
	if (typeof params.error === "string") return {
		...params,
		error: () => params.error
	};
	return params;
}
function stringifyPrimitive(value) {
	if (typeof value === "bigint") return value.toString() + "n";
	if (typeof value === "string") return `"${value}"`;
	return `${value}`;
}
function optionalKeys(shape) {
	return Object.keys(shape).filter((k) => {
		return shape[k]._zod.optin !== void 0 && shape[k]._zod.optout === "optional";
	});
}
const NUMBER_FORMAT_RANGES = /*@__PURE__*/ (() => ({
	safeint: [Number.MIN_SAFE_INTEGER, Number.MAX_SAFE_INTEGER],
	int32: [-2147483648, 2147483647],
	uint32: [0, 4294967295],
	float32: [-34028234663852886e22, 34028234663852886e22],
	float64: [-Number.MAX_VALUE, Number.MAX_VALUE]
}))();
const BIGINT_FORMAT_RANGES = {
	int64: [/* @__PURE__*/ BigInt("-9223372036854775808"), /* @__PURE__*/ BigInt("9223372036854775807")],
	uint64: [/* @__PURE__*/ BigInt(0), /* @__PURE__*/ BigInt("18446744073709551615")]
};
function pick(schema, mask) {
	const currDef = schema._zod.def;
	const checks = currDef.checks;
	if (checks && checks.length > 0) throw new Error(".pick() cannot be used on object schemas containing refinements");
	const newShape = {};
	mirrorShape(newShape, schema, maskedKeys(schema, mask));
	return clone(schema, mergeDefs(currDef, {
		shape: newShape,
		checks: []
	}));
}
function maskedKeys(schema, mask) {
	const raw = sourceShape(schema);
	const keys = [];
	for (const key of Reflect.ownKeys(mask)) {
		if (!Object.getOwnPropertyDescriptor(raw, key)?.enumerable) throw new Error(`Unrecognized key: "${String(key)}"`);
		if (mask[key]) keys.push(key);
	}
	return keys;
}
function omit(schema, mask) {
	const currDef = schema._zod.def;
	const checks = currDef.checks;
	if (checks && checks.length > 0) throw new Error(".omit() cannot be used on object schemas containing refinements");
	const omitted = new Set(maskedKeys(schema, mask));
	const newShape = {};
	mirrorShape(newShape, schema, Reflect.ownKeys(sourceShape(schema)).filter((key) => !omitted.has(key)));
	return clone(schema, mergeDefs(currDef, {
		shape: newShape,
		checks: []
	}));
}
function extend(schema, shape) {
	if (!isPlainObject(shape)) throw new Error("Invalid input to extend: expected a plain object");
	const checks = schema._zod.def.checks;
	if (checks && checks.length > 0) {
		const existingShape = sourceShape(schema);
		for (const key of Reflect.ownKeys(shape)) if (Object.getOwnPropertyDescriptor(existingShape, key) !== void 0) throw new Error("Cannot overwrite keys on object schemas containing refinements. Use `.safeExtend()` instead.");
	}
	return clone(schema, mergeDefs(schema._zod.def, { shape: extended(schema, shape) }));
}
function extended(schema, shape) {
	const newShape = {};
	mirrorShape(newShape, schema, Reflect.ownKeys(sourceShape(schema)));
	mirrorProps(newShape, shape);
	return newShape;
}
function safeExtend(schema, shape) {
	if (!isPlainObject(shape)) throw new Error("Invalid input to safeExtend: expected a plain object");
	return clone(schema, mergeDefs(schema._zod.def, { shape: extended(schema, shape) }));
}
function merge(a, b) {
	if (!b?._zod?.def) throw new Error("Invalid input to merge: expected an object schema. To merge a plain shape, use `.extend()`.");
	if (a._zod.def.checks?.length) throw new Error(".merge() cannot be used on object schemas containing refinements. Use .safeExtend() instead.");
	const newShape = {};
	mirrorShape(newShape, a, Reflect.ownKeys(sourceShape(a)));
	mirrorShape(newShape, b, Reflect.ownKeys(sourceShape(b)));
	return clone(a, mergeDefs(a._zod.def, {
		shape: newShape,
		get catchall() {
			return b._zod.def.catchall;
		},
		checks: b._zod.def.checks ?? []
	}));
}
function partial(Class, schema, mask, name = "partial") {
	const checks = schema._zod.def.checks;
	if (checks && checks.length > 0) throw new Error(`.${name}() cannot be used on object schemas containing refinements`);
	const selected = mask ? new Set(maskedKeys(schema, mask)) : void 0;
	const newShape = {};
	mirrorShape(newShape, schema, Reflect.ownKeys(sourceShape(schema)), Class && ((value, key) => selected && !selected.has(key) ? value : new Class({
		type: "optional",
		innerType: value
	})));
	return clone(schema, mergeDefs(schema._zod.def, {
		shape: newShape,
		checks: []
	}));
}
function required(Class, schema, mask) {
	const selected = mask ? new Set(maskedKeys(schema, mask)) : void 0;
	const newShape = {};
	mirrorShape(newShape, schema, Reflect.ownKeys(sourceShape(schema)), (value, key) => selected && !selected.has(key) ? value : new Class({
		type: "nonoptional",
		innerType: value
	}));
	return clone(schema, mergeDefs(schema._zod.def, { shape: newShape }));
}
function aborted(x, startIndex = 0) {
	if (x.aborted === true) return true;
	for (let i = startIndex; i < x.issues.length; i++) if (x.issues[i]?.continue !== true) return true;
	return false;
}
function explicitlyAborted(x, startIndex = 0) {
	if (x.aborted === true) return true;
	for (let i = startIndex; i < x.issues.length; i++) if (x.issues[i]?.continue === false) return true;
	return false;
}
function prefixIssues(path, issues) {
	return issues.map((iss) => {
		var _a;
		(_a = iss).path ?? (_a.path = []);
		iss.path.unshift(path);
		return iss;
	});
}
function unwrapMessage(message) {
	return typeof message === "string" ? message : message?.message;
}
/** The leading size checks of `defChecks` that set an upper bound, each paired with it. */
function sizeCaps(defChecks) {
	const caps = [];
	for (const ch of defChecks ?? []) {
		const d = ch._zod.def;
		if (!/_(length|size)$|_equals$/.test(d.check)) break;
		const max = d.maximum ?? d.length ?? d.size;
		if (max >= 0) caps.push([max, ch]);
	}
	return caps;
}
function attachSchema(issues, start, inst) {
	var _a;
	for (let i = start; i < issues.length; i++) (_a = issues[i]).schema ?? (_a.schema = inst);
}
function finalizeIssue(iss, ctx, config) {
	var _a;
	const traits = iss.inst?._zod?.traits;
	if (traits?.has("$ZodType")) {
		if (traits.has("$ZodCheck")) (_a = iss).schema ?? (_a.schema = iss.inst);
		else iss.schema = iss.inst;
	}
	const schemaError = iss.schema !== iss.inst ? iss.schema?._zod.def?.error : void 0;
	const message = iss.message ? iss.message : unwrapMessage(iss.inst?._zod.def?.error?.(iss)) ?? unwrapMessage(schemaError?.(iss)) ?? unwrapMessage(ctx?.error?.(iss)) ?? unwrapMessage(config.customError?.(iss)) ?? unwrapMessage(config.localeError?.(iss)) ?? "Invalid input";
	const full = {};
	for (const k of Object.keys(iss)) {
		if (k === "inst" || k === "schema" || k === "continue" || k === "input" || k === "__proto__") continue;
		full[k] = iss[k];
	}
	full.path ?? (full.path = []);
	full.message = message;
	if (ctx?.reportInput) full.input = iss.input;
	return full;
}
const highSurrogate = /[\uD800-\uDBFF]/;
function codePointLength(str) {
	const units = str.length;
	if (!highSurrogate.test(str)) return units;
	let count = units;
	for (let i = 0; i < units - 1; i++) if ((str.charCodeAt(i) & 64512) === 55296 && (str.charCodeAt(i + 1) & 64512) === 56320) {
		count--;
		i++;
	}
	return count;
}
function getLengthableOrigin(input) {
	if (Array.isArray(input)) return "array";
	if (typeof input === "string") return "string";
	return "unknown";
}
function parsedType(data) {
	const t = typeof data;
	switch (t) {
		case "number": return Number.isNaN(data) ? "nan" : "number";
		case "object": {
			if (data === null) return "null";
			if (Array.isArray(data)) return "array";
			const obj = data;
			if (obj && Object.getPrototypeOf(obj) !== Object.prototype && "constructor" in obj && obj.constructor) return obj.constructor.name;
		}
	}
	return t;
}
function issue(...args) {
	const [iss, input, inst] = args;
	if (typeof iss === "string") return {
		message: iss,
		code: "custom",
		input,
		inst
	};
	return { ...iss };
}
/**
* Installs a trait's members on its prototype. Each value builds that member for the instance on first read; the built value shadows the accessor as an own property, so a detached `const { parse } = schema` keeps working.
*
* Call this from a `proto` initializer, which runs once per prototype — never per instance.
*/
function members(proto, table) {
	for (const key in table) {
		const desc = Object.getOwnPropertyDescriptor(table, key);
		if (desc.get) Object.defineProperty(proto, key, {
			...desc,
			enumerable: false
		});
		else defineBound(proto, key, desc.value);
	}
}
/** Shadows a prototype member with an own value, so a getter that builds from the instance runs once. */
function own(inst, key, value, enumerable = true) {
	Object.defineProperty(inst, key, {
		configurable: true,
		writable: true,
		enumerable,
		value
	});
	return value;
}
/** Like {@link own}, for a member that was never an own data property and has to stay out of `Object.keys`. */
function hide(inst, key, value) {
	return own(inst, key, value, false);
}
/** Adds members a table derives from the instance: each builds on first read and shadows as own data, and assignment shadows the same way, as when these were own properties. */
/* @__NO_SIDE_EFFECTS__ */
function derived(computes, table) {
	for (const key in computes) {
		const compute = computes[key];
		Object.defineProperty(table, key, {
			configurable: true,
			enumerable: true,
			get() {
				return own(this, key, compute(this));
			},
			set(value) {
				own(this, key, value);
			}
		});
	}
	return table;
}
function defineBound(proto, key, fn) {
	Object.defineProperty(proto, key, {
		configurable: true,
		get() {
			return this == null ? fn : own(this, key, fn.bind(this));
		},
		set(value) {
			own(this, key, value);
		}
	});
}
/** Returns the prototype to install on, or `undefined` if this group is already installed on it. */
function claim(inst, sentinel) {
	const proto = Object.getPrototypeOf(inst);
	return sentinel in proto ? void 0 : proto;
}
let installing;
let broke = false;
const breaker = {
	configurable: true,
	get() {
		broke = true;
	}
};
/**
* Installs a lazily-derived internal on the `_zod` prototype of `inst`'s
* constructor, computed from the internals object itself and cached there on
* first read. One accessor per constructor rather than one per instance.
*/
function defineLazyInternal(inst, key, compute) {
	const proto = Object.getPrototypeOf(inst._zod);
	if (key in proto && installing !== inst._zod) {
		installing = void 0;
		return;
	}
	installing = inst._zod;
	Object.defineProperty(proto, key, {
		configurable: true,
		get() {
			Object.defineProperty(this, key, breaker);
			const outer = broke;
			broke = false;
			try {
				const value = compute(this);
				if (broke) delete this[key];
				else Object.defineProperty(this, key, {
					configurable: true,
					writable: true,
					value
				});
				broke = broke || outer;
				return value;
			} catch (err) {
				delete this[key];
				broke = broke || outer;
				throw err;
			}
		},
		set(value) {
			Object.defineProperty(this, key, {
				configurable: true,
				writable: true,
				value
			});
		}
	});
}
/**
* Installs `key` on `inst`'s prototype, computed by `make` on first read and cached there as an own
* data property. One accessor per constructor rather than one per instance, because an own accessor
* puts every instance after the first into v8 dictionary mode. The key doubles as the sentinel.
*/
function installLazyProp(inst, key, make, enumerable) {
	const proto = claim(inst, key);
	if (!proto) return;
	Object.defineProperty(proto, key, {
		configurable: true,
		get() {
			const desc = {
				configurable: true,
				writable: true,
				enumerable,
				value: void 0
			};
			Object.defineProperty(this, key, desc);
			desc.value = make(this);
			Object.defineProperty(this, key, desc);
			return desc.value;
		},
		set(value) {
			Object.defineProperty(this, key, {
				configurable: true,
				writable: true,
				enumerable,
				value
			});
		}
	});
}
/** Marks the thunk `_catch` synthesises for a constant catch value. `Function.length` cannot tell that thunk from a user callback — rest and defaulted parameters both report arity 0 — and a user callback reads `ctx.error`, whose issues only finalize correctly against the caller's per-parse error map. Provenance can say what arity cannot. A plain string key rather than `Symbol.for`, whose call at module scope no bundler can prove pure — the same shape that anchored `urlCanParse` into every build. */
const CONSTANT_CATCH = "~constantCatch";
/** Wraps a constant catch value in a thunk tagged with {@link CONSTANT_CATCH}. */
function constantCatch(value) {
	const fn = () => value;
	fn[CONSTANT_CATCH] = true;
	return fn;
}
// node_modules/.pnpm/zod@4.6.6/node_modules/zod/v4/core/core.js
var _a$1;
const _zodDesc = {
	value: void 0,
	enumerable: false
};
let _E = "captureStackTrace" in Error ? Error : null;
function newError(Definition) {
	const E = _E;
	if (E) {
		const saved = E.stackTraceLimit;
		if (typeof saved === "number") {
			try {
				E.stackTraceLimit = 0;
			} catch {
				_E = null;
				return new Definition();
			}
			try {
				return new Definition();
			} finally {
				E.stackTraceLimit = saved;
			}
		}
	}
	return new Definition();
}
/* @__NO_SIDE_EFFECTS__ */
function $constructor(name, initializer, proto, params) {
	const zodProto = {};
	function Internals(def) {
		this.def = def;
		this.constr = _;
		this.traits = /* @__PURE__ */ new Set();
	}
	Internals.prototype = zodProto;
	const protoMembers = proto;
	const initialized = protoMembers && /* @__PURE__ */ new WeakSet();
	function init(inst, def) {
		if (!inst._zod) {
			_zodDesc.value = new Internals(def);
			try {
				Object.defineProperty(inst, "_zod", _zodDesc);
			} finally {
				_zodDesc.value = void 0;
			}
		} else if (inst._zod.traits.has(name)) return;
		inst._zod.traits.add(name);
		initializer(inst, def);
		if (initialized) {
			const own = Object.getPrototypeOf(inst);
			const ctorProto = inst._zod.constr.prototype;
			let up = own;
			while (up && up !== ctorProto) up = Object.getPrototypeOf(up);
			const target = up ?? own;
			if (!initialized.has(target)) {
				initialized.add(target);
				members(target, protoMembers);
			}
		}
		const proto = _.prototype;
		for (const k in proto) {
			if (!Object.prototype.hasOwnProperty.call(proto, k)) continue;
			if (!(k in inst)) inst[k] = proto[k].bind(inst);
		}
	}
	const Parent = params?.Parent ?? Object;
	class Definition extends Parent {}
	Object.defineProperty(Definition, "name", { value: name });
	function _(def) {
		const inst = params?.Parent ? newError(Definition) : this;
		init(inst, def);
		const deferred = inst._zod.deferred;
		if (deferred) {
			for (const fn of deferred) fn();
			inst._zod.deferred = void 0;
		}
		const pp = globalThis.__zod_globalConfig?.postProcessor;
		if (pp) pp(inst);
		return inst;
	}
	Object.defineProperty(_, "init", { value: init });
	Object.defineProperty(_, Symbol.hasInstance, { value: (inst) => {
		if (params?.Parent && inst instanceof params.Parent) return true;
		return inst?._zod?.traits?.has(name);
	} });
	Object.defineProperty(_, "name", { value: name });
	return _;
}
var $ZodAsyncError = class extends Error {
	constructor() {
		super(`Encountered Promise during synchronous parse. Use .parseAsync() instead.`);
	}
};
var $ZodEncodeError = class extends Error {
	constructor(name) {
		super(`Encountered unidirectional transform during encode: ${name}`);
		this.name = "ZodEncodeError";
	}
};
(_a$1 = globalThis).__zod_globalConfig ?? (_a$1.__zod_globalConfig = {});
const globalConfig = globalThis.__zod_globalConfig;
function config(newConfig) {
	if (newConfig) Object.assign(globalConfig, newConfig);
	return globalConfig;
}
// node_modules/.pnpm/zod@4.6.6/node_modules/zod/v4/core/errors.js
function _getMessage() {
	const internals = this._zod;
	internals.message ?? (internals.message = JSON.stringify(internals.def, jsonStringifyReplacer, 2));
	return internals.message;
}
function _setMessage(value) {
	this._zod.message = value;
}
const _messageDesc = {
	get: _getMessage,
	set: _setMessage,
	enumerable: true,
	configurable: true
};
const _issuesDesc = {
	value: void 0,
	enumerable: false
};
const _installedToString = /* @__PURE__ */ new WeakSet([Object.prototype, Error.prototype]);
const initializer$1 = (inst, def) => {
	inst.name = "$ZodError";
	_issuesDesc.value = def;
	Object.defineProperty(inst, "issues", _issuesDesc);
	_issuesDesc.value = void 0;
	Object.defineProperty(inst, "message", _messageDesc);
	const proto = Object.getPrototypeOf(inst);
	if (!_installedToString.has(proto)) {
		_installedToString.add(proto);
		Object.defineProperty(proto, "toString", {
			configurable: true,
			enumerable: false,
			get() {
				const value = () => this.message;
				Object.defineProperty(this, "toString", {
					value,
					configurable: true,
					writable: true
				});
				return value;
			},
			set(value) {
				Object.defineProperty(this, "toString", {
					value,
					configurable: true,
					writable: true
				});
			}
		});
	}
};
const $ZodError = /* @__PURE__ */ $constructor("$ZodError", initializer$1);
/** Get-or-create `obj[key]` as an own data property. A path segment naming an inherited member
* ("toString", "constructor") would otherwise read through to the prototype, and assigning
* "__proto__" would hit the setter instead of creating a key. */
function node(obj, key, make) {
	if (!Object.prototype.hasOwnProperty.call(obj, key)) {
		if (key === "__proto__") Object.defineProperty(obj, key, {
			value: make(),
			writable: true,
			enumerable: true,
			configurable: true
		});
		else obj[key] = make();
	}
	return obj[key];
}
function flattenError(error, mapper = (issue) => issue.message) {
	const fieldErrors = {};
	const formErrors = [];
	for (const sub of error.issues) if (sub.path.length > 0) node(fieldErrors, sub.path[0], () => []).push(mapper(sub));
	else formErrors.push(mapper(sub));
	return {
		formErrors,
		fieldErrors
	};
}
function formatError(error, mapper = (issue) => issue.message) {
	const fieldErrors = { _errors: [] };
	const processError = (error, path = []) => {
		for (const issue of error.issues) if (issue.code === "invalid_union" && issue.errors.length) issue.errors.map((issues) => processError({ issues }, [...path, ...issue.path]));
		else if (issue.code === "invalid_key") processError({ issues: issue.issues }, [...path, ...issue.path]);
		else if (issue.code === "invalid_element") processError({ issues: issue.issues }, [...path, ...issue.path]);
		else {
			const fullpath = [...path, ...issue.path];
			if (fullpath.length === 0) fieldErrors._errors.push(mapper(issue));
			else {
				let curr = fieldErrors;
				let i = 0;
				while (i < fullpath.length) {
					const el = fullpath[i];
					const terminal = i === fullpath.length - 1;
					if (el === "_errors") {
						if (terminal) curr._errors.push(mapper(issue));
						i++;
						continue;
					}
					if (!Object.prototype.hasOwnProperty.call(curr, el)) Object.defineProperty(curr, el, {
						value: { _errors: [] },
						enumerable: true,
						writable: true,
						configurable: true
					});
					const node = curr[el];
					if (terminal) node._errors.push(mapper(issue));
					curr = node;
					i++;
				}
			}
		}
	};
	processError(error);
	return fieldErrors;
}
// node_modules/.pnpm/zod@4.6.6/node_modules/zod/v4/core/parse.js
function finalizeParams(callee, params) {
	return {
		callee: params?.callee ?? callee,
		Err: params?.Err
	};
}
const _parse = (_Err) => {
	const fn = (schema, value, _ctx, _params) => {
		const ctx = _ctx ? {
			..._ctx,
			async: false
		} : { async: false };
		const result = schema._zod.run({
			value,
			issues: []
		}, ctx);
		if (result instanceof Promise) throw new $ZodAsyncError();
		if (result.issues.length) {
			const e = new ((_params?.Err) ?? _Err)(result.issues.map((iss) => finalizeIssue(iss, ctx, config())));
			captureStackTrace(e, _params?.callee ?? fn);
			throw e;
		}
		return result.value;
	};
	return fn;
};
const _parseAsync = (_Err) => {
	const fn = async (schema, value, _ctx, params) => {
		const ctx = _ctx ? {
			..._ctx,
			async: true
		} : { async: true };
		let result = schema._zod.run({
			value,
			issues: []
		}, ctx);
		if (result instanceof Promise) result = await result;
		if (result.issues.length) {
			const e = new ((params?.Err) ?? _Err)(result.issues.map((iss) => finalizeIssue(iss, ctx, config())));
			captureStackTrace(e, params?.callee ?? fn);
			throw e;
		}
		return result.value;
	};
	return fn;
};
const _safeParse = (_Err) => (schema, value, _ctx) => {
	const ctx = _ctx ? {
		..._ctx,
		async: false
	} : { async: false };
	const result = schema._zod.run({
		value,
		issues: []
	}, ctx);
	if (result instanceof Promise) throw new $ZodAsyncError();
	return result.issues.length ? failure(_Err, result.issues, ctx) : {
		success: true,
		data: result.value
	};
};
function failure(Err, issues, ctx) {
	let error;
	return {
		success: false,
		get error() {
			if (!error) {
				error = new Err(issues.map((iss) => finalizeIssue(iss, ctx, config())));
				issues = void 0;
				ctx = void 0;
			}
			return error;
		},
		set error(e) {
			error = e;
			issues = void 0;
			ctx = void 0;
		}
	};
}
const _safeParseAsync = (_Err) => async (schema, value, _ctx) => {
	const ctx = _ctx ? {
		..._ctx,
		async: true
	} : { async: true };
	let result = schema._zod.run({
		value,
		issues: []
	}, ctx);
	if (result instanceof Promise) result = await result;
	return result.issues.length ? failure(_Err, result.issues, ctx) : {
		success: true,
		data: result.value
	};
};
const COMPILE_INVALID = /* @__PURE__ */ Symbol.for("zod.compile.invalid");
const COMPILE_FALLBACK = /* @__PURE__ */ Symbol.for("zod.compile.fallback");
const validate = ((schema, value, _ctx) => {
	const validator = schema._zod.bag.validator;
	if (validator !== void 0) {
		if (validator(value) !== COMPILE_INVALID) return true;
		if (validator.definite === true && _ctx === void 0) return false;
	}
	return validateFallback(schema, value, _ctx);
});
function validateFallback(schema, value, _ctx) {
	const ctx = _ctx ? {
		..._ctx,
		async: false,
		abortEarly: true
	} : {
		async: false,
		abortEarly: true
	};
	const fallbackRun = schema._zod.bag.fallbackRun;
	let result;
	if (fallbackRun) {
		ctx[COMPILE_FALLBACK] = true;
		result = fallbackRun({
			value,
			issues: []
		}, ctx);
	} else result = schema._zod.run({
		value,
		issues: []
	}, ctx);
	if (result instanceof Promise) throw new $ZodAsyncError();
	return result.issues.length === 0;
}
const validateAsync$1 = async (schema, value, _ctx) => {
	const ctx = _ctx ? {
		..._ctx,
		async: true,
		abortEarly: true
	} : {
		async: true,
		abortEarly: true
	};
	let result = schema._zod.run({
		value,
		issues: []
	}, ctx);
	if (result instanceof Promise) result = await result;
	return result.issues.length === 0;
};
const _encode = (_Err) => {
	const parse = _parse(_Err);
	const fn = (schema, value, _ctx, _params) => {
		const ctx = _ctx ? {
			..._ctx,
			direction: "backward"
		} : { direction: "backward" };
		return parse(schema, value, ctx, finalizeParams(fn, _params));
	};
	return fn;
};
const _decode = (_Err) => {
	const parse = _parse(_Err);
	const fn = (schema, value, _ctx, _params) => {
		return parse(schema, value, _ctx, finalizeParams(fn, _params));
	};
	return fn;
};
const _encodeAsync = (_Err) => {
	const parseAsync = _parseAsync(_Err);
	const fn = async (schema, value, _ctx, _params) => {
		const ctx = _ctx ? {
			..._ctx,
			direction: "backward"
		} : { direction: "backward" };
		return await parseAsync(schema, value, ctx, finalizeParams(fn, _params));
	};
	return fn;
};
const _decodeAsync = (_Err) => {
	const parseAsync = _parseAsync(_Err);
	const fn = async (schema, value, _ctx, _params) => {
		return await parseAsync(schema, value, _ctx, finalizeParams(fn, _params));
	};
	return fn;
};
const _safeEncode = (_Err) => (schema, value, _ctx) => {
	const ctx = _ctx ? {
		..._ctx,
		direction: "backward"
	} : { direction: "backward" };
	return _safeParse(_Err)(schema, value, ctx);
};
const _safeDecode = (_Err) => (schema, value, _ctx) => {
	return _safeParse(_Err)(schema, value, _ctx);
};
const _safeEncodeAsync = (_Err) => async (schema, value, _ctx) => {
	const ctx = _ctx ? {
		..._ctx,
		direction: "backward"
	} : { direction: "backward" };
	return _safeParseAsync(_Err)(schema, value, ctx);
};
const _safeDecodeAsync = (_Err) => async (schema, value, _ctx) => {
	return _safeParseAsync(_Err)(schema, value, _ctx);
};
// node_modules/.pnpm/zod@4.6.6/node_modules/zod/v4/core/regexes.js
/**
* @deprecated CUID v1 is deprecated by its authors due to information leakage
* (timestamps embedded in the id). Use {@link cuid2} instead.
* See https://github.com/paralleldrive/cuid.
*/
const cuid = /^[cC][0-9a-z]{6,}$/;
const cuid2 = /^[0-9a-z]+$/;
const ulid = /^[0-7][0-9A-HJKMNP-TV-Za-hjkmnp-tv-z]{25}$/;
const xid = /^[0-9a-vA-V]{20}$/;
const ksuid = /^[A-Za-z0-9]{27}$/;
const nanoid = /^[a-zA-Z0-9_-]{21}$/;
function nanoidOfLength(length) {
	return new RegExp(`^[a-zA-Z0-9_-]{${length}}$`);
}
/** ISO 8601-1 duration regex. Does not support the 8601-2 extensions like negative durations or fractional/negative components. */
const duration = /^P(?:(\d+W)|(?!.*W)(?=\d|T\d)(\d+Y)?(\d+M)?(\d+D)?(T(?=\d)(\d+H)?(\d+M)?(\d+([.,]\d+)?S)?)?)$/;
/** A regex for any UUID-like identifier: 8-4-4-4-12 hex pattern */
const guid = /^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})$/;
/** Returns a regex for validating an RFC 9562/4122 UUID.
*
* @param version Optionally specify a version 1-8. If no version is specified, all versions are supported. */
const uuid = (version) => {
	if (!version) return /^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$/;
	return new RegExp(`^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-${version}[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12})$`);
};
/** Practical email validation */
const email = /^(?:[A-Za-z0-9_'+\-]+\.)*[A-Za-z0-9_'+\-]*[A-Za-z0-9_+-]@(?:[A-Za-z0-9][A-Za-z0-9\-]*\.)+[A-Za-z]{2,}$/;
const _emoji$1 = `^(?=[\\s\\S]*[\\p{Extended_Pictographic}\\p{Regional_Indicator}\\u20E3])[\\p{Extended_Pictographic}\\p{Emoji_Component}]+$`;
function emoji() {
	return new RegExp(_emoji$1, "u");
}
const ipv4 = /^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])$/;
const ipv6 = /^(([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:))$/;
const cidrv4 = /^((25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\/([0-9]|[1-2][0-9]|3[0-2])$/;
const cidrv6 = /^(([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:))\/(12[0-8]|1[01][0-9]|[1-9]?[0-9])$/;
const base64 = /^$|^(?:[0-9a-zA-Z+/]{4})*(?:(?:[0-9a-zA-Z+/]{2}==)|(?:[0-9a-zA-Z+/]{3}=))?$/;
const base64url = /^(?:[A-Za-z0-9_-]{4})*(?:[A-Za-z0-9_-]{2,3})?$/;
const httpProtocol = /^https?$/;
const e164 = /^\+[1-9]\d{6,14}$/;
const dateSource = `(?:(?:\\d\\d[2468][048]|\\d\\d[13579][26]|\\d\\d0[48]|[02468][048]00|[13579][26]00)-02-29|\\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\\d|30)|(?:02)-(?:0[1-9]|1\\d|2[0-8])))`;
/** Anchors a pattern source. The interpolation lives here rather than at the call site because
* esbuild will not drop a `@__PURE__` call whose own argument interpolates a variable, but it
* will drop `anchor(dateSource)`. Keeping it inline pinned `date` into every bundle. */
function anchor(source) {
	return new RegExp(`^${source}$`);
}
const date = /*@__PURE__*/ anchor(dateSource);
function timeSource(args) {
	const hhmm = `(?:[01]\\d|2[0-3]):[0-5]\\d`;
	return typeof args.precision === "number" ? args.precision === -1 ? `${hhmm}` : args.precision === 0 ? `${hhmm}:[0-5]\\d` : `${hhmm}:[0-5]\\d\\.\\d{${args.precision}}` : args.seconds ? `${hhmm}:[0-5]\\d(?:\\.\\d+)?` : `${hhmm}(?::[0-5]\\d(?:\\.\\d+)?)?`;
}
function time(args) {
	return new RegExp(`^${timeSource(args)}$`);
}
function datetime(args) {
	const opts = ["Z"];
	if (args.offset) opts.push(`([+-](?:[01]\\d|2[0-3]):[0-5]\\d)`);
	const qualified = `${timeSource({
		precision: args.precision,
		seconds: true
	})}(?:${opts.join("|")})`;
	const timeRegex = args.local ? `${qualified}|${timeSource({ precision: args.precision })}` : qualified;
	return new RegExp(`^${dateSource}T(?:${timeRegex})$`);
}
const anyString = /^[\s\S]{0,}$/;
const number$1 = /^-?\d+(?:\.\d+)?$/;
const boolean$1 = /^(?:true|false)$/i;
const lowercase = /^[^A-Z]*$/;
const uppercase = /^[^a-z]*$/;
// node_modules/.pnpm/zod@4.6.6/node_modules/zod/v4/core/checks.js
const $ZodCheck = /*@__PURE__*/ $constructor("$ZodCheck", (inst, def) => {
	var _a;
	inst._zod ?? (inst._zod = {});
	inst._zod.def = def;
	(_a = inst._zod).onattach ?? (_a.onattach = []);
});
/** Default `when` for length-based checks: run only on non-nullish values with a `length`. */
const _whenHasLength = (payload) => {
	const val = payload.value;
	return !nullish(val) && val.length !== void 0;
};
const numericOriginMap = {
	number: "number",
	bigint: "bigint",
	object: "date"
};
const $ZodCheckLessThan = /*@__PURE__*/ $constructor("$ZodCheckLessThan", (inst, def) => {
	$ZodCheck.init(inst, def);
	const origin = numericOriginMap[typeof def.value];
	inst._zod.check = (payload) => {
		if (def.inclusive ? payload.value <= def.value : payload.value < def.value) return;
		payload.issues.push({
			origin: numericOriginMap[typeof payload.value] ?? origin,
			code: "too_big",
			maximum: typeof def.value === "object" ? def.value.getTime() : def.value,
			input: payload.value,
			inclusive: def.inclusive,
			inst,
			continue: !def.abort
		});
	};
});
const $ZodCheckGreaterThan = /*@__PURE__*/ $constructor("$ZodCheckGreaterThan", (inst, def) => {
	$ZodCheck.init(inst, def);
	const origin = numericOriginMap[typeof def.value];
	inst._zod.check = (payload) => {
		if (def.inclusive ? payload.value >= def.value : payload.value > def.value) return;
		payload.issues.push({
			origin: numericOriginMap[typeof payload.value] ?? origin,
			code: "too_small",
			minimum: typeof def.value === "object" ? def.value.getTime() : def.value,
			input: payload.value,
			inclusive: def.inclusive,
			inst,
			continue: !def.abort
		});
	};
});
const $ZodCheckMultipleOf = /*@__PURE__*/ $constructor("$ZodCheckMultipleOf", (inst, def) => {
	$ZodCheck.init(inst, def);
	inst._zod.check = (payload) => {
		if (typeof payload.value !== typeof def.value) throw new Error("Cannot mix number and bigint in multiple_of check.");
		if (typeof payload.value === "bigint" ? def.value !== BigInt(0) && payload.value % def.value === BigInt(0) : floatSafeRemainder(payload.value, def.value) === 0) return;
		payload.issues.push({
			origin: typeof payload.value,
			code: "not_multiple_of",
			divisor: def.value,
			input: payload.value,
			inst,
			continue: !def.abort
		});
	};
});
const $ZodCheckNumberFormat = /*@__PURE__*/ $constructor("$ZodCheckNumberFormat", (inst, def) => {
	$ZodCheck.init(inst, def);
	def.format = def.format || "float64";
	const isInt = def.format?.includes("int");
	const origin = isInt ? "int" : "number";
	const [minimum, maximum] = NUMBER_FORMAT_RANGES[def.format];
	inst._zod.check = (payload) => {
		const input = payload.value;
		if (isInt) {
			if (!Number.isInteger(input)) {
				payload.issues.push({
					expected: origin,
					format: def.format,
					code: "invalid_type",
					continue: false,
					input,
					inst
				});
				return;
			}
			if (!Number.isSafeInteger(input)) {
				if (input > 0) payload.issues.push({
					input,
					code: "too_big",
					maximum: Number.MAX_SAFE_INTEGER,
					note: "Integers must be within the safe integer range.",
					inst,
					origin,
					inclusive: true,
					continue: !def.abort
				});
				else payload.issues.push({
					input,
					code: "too_small",
					minimum: Number.MIN_SAFE_INTEGER,
					note: "Integers must be within the safe integer range.",
					inst,
					origin,
					inclusive: true,
					continue: !def.abort
				});
				return;
			}
		}
		if (input < minimum) payload.issues.push({
			origin: "number",
			input,
			code: "too_small",
			minimum,
			inclusive: true,
			inst,
			continue: !def.abort
		});
		if (input > maximum) payload.issues.push({
			origin: "number",
			input,
			code: "too_big",
			maximum,
			inclusive: true,
			inst,
			continue: !def.abort
		});
	};
});
const $ZodCheckMaxLength = /*@__PURE__*/ $constructor("$ZodCheckMaxLength", (inst, def) => {
	var _a;
	$ZodCheck.init(inst, def);
	(_a = inst._zod.def).when ?? (_a.when = _whenHasLength);
	inst._zod.check = (payload) => {
		const input = payload.value;
		const units = input.length;
		if ((typeof input === "string" && units > def.maximum ? codePointLength(input) : units) <= def.maximum) return;
		const origin = getLengthableOrigin(input);
		payload.issues.push({
			origin,
			code: "too_big",
			maximum: def.maximum,
			inclusive: true,
			input,
			inst,
			continue: !def.abort
		});
	};
});
const $ZodCheckMinLength = /*@__PURE__*/ $constructor("$ZodCheckMinLength", (inst, def) => {
	var _a;
	$ZodCheck.init(inst, def);
	(_a = inst._zod.def).when ?? (_a.when = _whenHasLength);
	inst._zod.check = (payload) => {
		const input = payload.value;
		const units = input.length;
		if ((typeof input === "string" && units >= def.minimum && units < def.minimum * 2 ? codePointLength(input) : units) >= def.minimum) return;
		const origin = getLengthableOrigin(input);
		payload.issues.push({
			origin,
			code: "too_small",
			minimum: def.minimum,
			inclusive: true,
			input,
			inst,
			continue: !def.abort
		});
	};
});
const $ZodCheckLengthEquals = /*@__PURE__*/ $constructor("$ZodCheckLengthEquals", (inst, def) => {
	var _a;
	$ZodCheck.init(inst, def);
	(_a = inst._zod.def).when ?? (_a.when = _whenHasLength);
	inst._zod.check = (payload) => {
		const input = payload.value;
		const units = input.length;
		const length = typeof input === "string" && units >= def.length && units <= def.length * 2 ? codePointLength(input) : units;
		if (length === def.length) return;
		const origin = getLengthableOrigin(input);
		const tooBig = length > def.length;
		payload.issues.push({
			origin,
			...tooBig ? {
				code: "too_big",
				maximum: def.length
			} : {
				code: "too_small",
				minimum: def.length
			},
			inclusive: true,
			exact: true,
			input: payload.value,
			inst,
			continue: !def.abort
		});
	};
});
const $ZodCheckStringFormat = /*@__PURE__*/ $constructor("$ZodCheckStringFormat", (inst, def) => {
	var _a, _b;
	$ZodCheck.init(inst, def);
	if (def.pattern) (_a = inst._zod).check ?? (_a.check = (payload) => {
		def.pattern.lastIndex = 0;
		if (def.pattern.test(payload.value)) return;
		payload.issues.push({
			origin: "string",
			code: "invalid_format",
			format: def.format,
			input: payload.value,
			...def.pattern ? { pattern: def.pattern.toString() } : {},
			inst,
			continue: !def.abort
		});
	});
	else (_b = inst._zod).check ?? (_b.check = () => {});
});
const $ZodCheckRegex = /*@__PURE__*/ $constructor("$ZodCheckRegex", (inst, def) => {
	$ZodCheckStringFormat.init(inst, def);
	inst._zod.check = (payload) => {
		def.pattern.lastIndex = 0;
		if (def.pattern.test(payload.value)) return;
		payload.issues.push({
			origin: "string",
			code: "invalid_format",
			format: "regex",
			input: payload.value,
			pattern: def.pattern.toString(),
			inst,
			continue: !def.abort
		});
	};
});
const $ZodCheckLowerCase = /*@__PURE__*/ $constructor("$ZodCheckLowerCase", (inst, def) => {
	def.pattern ?? (def.pattern = lowercase);
	$ZodCheckStringFormat.init(inst, def);
});
const $ZodCheckUpperCase = /*@__PURE__*/ $constructor("$ZodCheckUpperCase", (inst, def) => {
	def.pattern ?? (def.pattern = uppercase);
	$ZodCheckStringFormat.init(inst, def);
});
const $ZodCheckIncludes = /*@__PURE__*/ $constructor("$ZodCheckIncludes", (inst, def) => {
	$ZodCheck.init(inst, def);
	const escapedRegex = escapeRegex(def.includes);
	def.pattern = new RegExp(typeof def.position === "number" ? `^.{${def.position},}${escapedRegex}` : escapedRegex);
	inst._zod.check = (payload) => {
		if (payload.value.includes(def.includes, def.position)) return;
		payload.issues.push({
			origin: "string",
			code: "invalid_format",
			format: "includes",
			includes: def.includes,
			input: payload.value,
			inst,
			continue: !def.abort
		});
	};
});
const $ZodCheckStartsWith = /*@__PURE__*/ $constructor("$ZodCheckStartsWith", (inst, def) => {
	$ZodCheck.init(inst, def);
	const pattern = new RegExp(`^${escapeRegex(def.prefix)}.*`);
	def.pattern ?? (def.pattern = pattern);
	inst._zod.check = (payload) => {
		if (payload.value.startsWith(def.prefix)) return;
		payload.issues.push({
			origin: "string",
			code: "invalid_format",
			format: "starts_with",
			prefix: def.prefix,
			input: payload.value,
			inst,
			continue: !def.abort
		});
	};
});
const $ZodCheckEndsWith = /*@__PURE__*/ $constructor("$ZodCheckEndsWith", (inst, def) => {
	$ZodCheck.init(inst, def);
	const pattern = new RegExp(`.*${escapeRegex(def.suffix)}$`);
	def.pattern ?? (def.pattern = pattern);
	inst._zod.check = (payload) => {
		if (payload.value.endsWith(def.suffix)) return;
		payload.issues.push({
			origin: "string",
			code: "invalid_format",
			format: "ends_with",
			suffix: def.suffix,
			input: payload.value,
			inst,
			continue: !def.abort
		});
	};
});
const $ZodCheckOverwrite = /*@__PURE__*/ $constructor("$ZodCheckOverwrite", (inst, def) => {
	$ZodCheck.init(inst, def);
	inst._zod.check = (payload) => {
		payload.value = def.tx(payload.value);
	};
});
// node_modules/.pnpm/zod@4.6.6/node_modules/zod/v4/core/doc.js
var Doc = class {
	constructor(args = [], closed = {}) {
		this.content = [];
		this.indent = 0;
		this.args = args;
		this.closed = closed;
	}
	indented(fn) {
		this.indent += 1;
		try {
			fn(this);
		} finally {
			this.indent -= 1;
		}
	}
	write(arg) {
		if (typeof arg === "function") {
			arg(this, { execution: "sync" });
			arg(this, { execution: "async" });
			return;
		}
		const lines = arg.split("\n").filter((x) => x);
		const minIndent = Math.min(...lines.map((x) => x.length - x.trimStart().length));
		const dedented = lines.map((x) => x.slice(minIndent)).map((x) => " ".repeat(this.indent * 2) + x);
		for (const line of dedented) this.content.push(line);
	}
	compile() {
		const F = Function;
		const content = this?.content ?? [``];
		return new F(...Object.keys(this.closed), `return function (${this.args.join(", ")}) {\n${content.join("\n")}\n};`)(...Object.values(this.closed));
	}
};
// node_modules/.pnpm/zod@4.6.6/node_modules/zod/v4/core/versions.js
const version = {
	major: 4,
	minor: 6,
	patch: 6
};
// node_modules/.pnpm/zod@4.6.6/node_modules/zod/v4/core/schemas.js
const $ZodType = /*@__PURE__*/ $constructor("$ZodType", (inst, def) => {
	var _a;
	inst ?? (inst = {});
	inst._zod.def = def;
	inst._zod.bag = inst._zod.bag || {};
	inst._zod.version = version;
	const defChecks = inst._zod.def.checks;
	const checks = inst._zod.traits.has("$ZodCheck") ? [inst, ...defChecks ?? []] : defChecks?.length ? [...defChecks] : [];
	for (const ch of checks) for (const fn of ch._zod.onattach) fn(inst);
	if (checks.length === 0) {
		(_a = inst._zod).deferred ?? (_a.deferred = []);
		inst._zod.deferred?.push(() => {
			inst._zod.run = inst._zod.parse;
		});
	} else {
		const runChecks = (payload, checks, ctx) => {
			if (payload.memo) return payload;
			let isAborted = aborted(payload);
			let asyncResult;
			for (const ch of checks) {
				if (ch._zod.def.when) {
					if (explicitlyAborted(payload)) continue;
					if (!ch._zod.def.when(payload)) continue;
				} else if (isAborted) continue;
				const currLen = payload.issues.length;
				const _ = ch._zod.check(payload);
				if (_ instanceof Promise && ctx?.async === false) throw new $ZodAsyncError();
				if (asyncResult || _ instanceof Promise) asyncResult = (asyncResult ?? Promise.resolve()).then(async () => {
					await _;
					if (payload.issues.length === currLen) return;
					attachSchema(payload.issues, currLen, inst);
					if (!isAborted) isAborted = aborted(payload, currLen);
				});
				else {
					if (payload.issues.length === currLen) continue;
					attachSchema(payload.issues, currLen, inst);
					if (!isAborted) isAborted = aborted(payload, currLen);
				}
			}
			if (asyncResult) return asyncResult.then(() => {
				return payload;
			});
			return payload;
		};
		const handleCanaryResult = (canary, payload, ctx) => {
			if (aborted(canary)) {
				canary.aborted = true;
				return canary;
			}
			const checkResult = runChecks(payload, checks, ctx);
			if (checkResult instanceof Promise) {
				if (ctx.async === false) throw new $ZodAsyncError();
				return checkResult.then((checkResult) => inst._zod.parse(checkResult, ctx));
			}
			return inst._zod.parse(checkResult, ctx);
		};
		inst._zod.run = (payload, ctx) => {
			if (ctx.skipChecks) return inst._zod.parse(payload, ctx);
			if (ctx.direction === "backward") {
				const canary = inst._zod.parse({
					value: payload.value,
					issues: []
				}, {
					...ctx,
					skipChecks: true
				});
				if (canary instanceof Promise) return canary.then((canary) => {
					return handleCanaryResult(canary, payload, ctx);
				});
				return handleCanaryResult(canary, payload, ctx);
			}
			const result = inst._zod.parse(payload, ctx);
			if (result instanceof Promise) {
				if (ctx.async === false) throw new $ZodAsyncError();
				return result.then((result) => runChecks(result, checks, ctx));
			}
			return runChecks(result, checks, ctx);
		};
	}
}, {
	get "~standard"() {
		return hide(this, "~standard", standardProps(this));
	},
	set "~standard"(value) {
		own(this, "~standard", value);
	}
});
/** The Standard Schema surface for `inst`. Shared so wrappers can extend it without forcing it. */
const toStandardResult = (r, ctx) => r.issues.length ? { issues: r.issues.map((iss) => finalizeIssue(iss, ctx, config())) } : { value: r.value };
async function validateAsync(inst, value) {
	const ctx = { async: true };
	return toStandardResult(await inst._zod.run({
		value,
		issues: []
	}, ctx), ctx);
}
function standardProps(inst) {
	return {
		validate: (value) => {
			const ctx = { async: false };
			try {
				const r = inst._zod.run({
					value,
					issues: []
				}, ctx);
				if (!(r instanceof Promise)) return toStandardResult(r, ctx);
			} catch (_) {}
			return validateAsync(inst, value);
		},
		vendor: "zod",
		version: 1
	};
}
const $ZodString = /*@__PURE__*/ $constructor("$ZodString", (inst, def) => {
	$ZodType.init(inst, def);
	inst._zod.pattern = def.pattern ?? anyString;
	inst._zod.parse = (payload, _) => {
		if (def.coerce) try {
			payload.value = String(payload.value);
		} catch (_) {}
		if (typeof payload.value === "string") return payload;
		payload.issues.push({
			expected: "string",
			code: "invalid_type",
			input: payload.value,
			inst
		});
		return payload;
	};
});
const $ZodStringFormat = /*@__PURE__*/ $constructor("$ZodStringFormat", (inst, def) => {
	$ZodCheckStringFormat.init(inst, def);
	$ZodString.init(inst, def);
});
const $ZodGUID = /*@__PURE__*/ $constructor("$ZodGUID", (inst, def) => {
	def.pattern ?? (def.pattern = guid);
	$ZodStringFormat.init(inst, def);
});
const $ZodUUID = /*@__PURE__*/ $constructor("$ZodUUID", (inst, def) => {
	if (def.version) {
		const v = {
			v1: 1,
			v2: 2,
			v3: 3,
			v4: 4,
			v5: 5,
			v6: 6,
			v7: 7,
			v8: 8
		}[def.version];
		if (v === void 0) throw new Error(`Invalid UUID version: "${def.version}"`);
		def.pattern ?? (def.pattern = uuid(v));
	} else def.pattern ?? (def.pattern = uuid());
	$ZodStringFormat.init(inst, def);
});
const $ZodEmail = /*@__PURE__*/ $constructor("$ZodEmail", (inst, def) => {
	def.pattern ?? (def.pattern = email);
	$ZodStringFormat.init(inst, def);
});
function canParseURL(input) {
	try {
		if (typeof URL !== "undefined" && typeof URL.canParse === "function") return URL.canParse(input);
		new URL(input);
		return true;
	} catch {
		return false;
	}
}
function validateURL(trimmed, def) {
	if (!("normalize" in def) && !("hostname" in def) && !("protocol" in def)) return canParseURL(trimmed) || 2;
	return parseURLObject(trimmed, def);
}
/** Parses a URL while preserving the non-normalizing HTTP guard. */
function parseURLObject(trimmed, def) {
	if (!def.normalize && def.protocol?.source === httpProtocol.source && !/^https?:\/\//i.test(trimmed)) return 1;
	try {
		if (typeof URL !== "undefined") {
			const URLStatic = URL;
			if (typeof URLStatic.parse === "function") return URLStatic.parse(trimmed) ?? 2;
		}
		return new URL(trimmed);
	} catch {
		return 2;
	}
}
const asciiTabOrNewline = /[\t\n\r]/g;
/** The URL parser deletes every ASCII tab, LF and CR from its input before it parses, so `new URL("https://exa\nmple.com")` reports on `example.com`. Applying the same deletion to the returned value closes the half of that divergence which can move the host; the parser's other rewrite, stripping C0 controls at the edges, cannot. */
function stripTabAndNewline(value) {
	return value.replace(asciiTabOrNewline, "");
}
function urlHostnameOk(url, hostname) {
	hostname.lastIndex = 0;
	return hostname.test(url.hostname);
}
function urlProtocolOk(url, protocol) {
	protocol.lastIndex = 0;
	return protocol.test(url.protocol.endsWith(":") ? url.protocol.slice(0, -1) : url.protocol);
}
const $ZodURL = /*@__PURE__*/ $constructor("$ZodURL", (inst, def) => {
	$ZodStringFormat.init(inst, def);
	inst._zod.check = (payload) => {
		try {
			const trimmed = payload.value.trim();
			const url = validateURL(trimmed, def);
			if (url === 1) {
				payload.issues.push({
					code: "invalid_format",
					format: "url",
					note: "Invalid URL format",
					input: payload.value,
					inst,
					continue: !def.abort
				});
				return;
			}
			if (url === 2) {
				payload.issues.push({
					code: "invalid_format",
					format: "url",
					input: payload.value,
					inst,
					continue: !def.abort
				});
				return;
			}
			if (url === true) {
				payload.value = stripTabAndNewline(trimmed);
				return;
			}
			if (def.hostname && !urlHostnameOk(url, def.hostname)) payload.issues.push({
				code: "invalid_format",
				format: "url",
				note: "Invalid hostname",
				pattern: def.hostname.source,
				input: payload.value,
				inst,
				continue: !def.abort
			});
			if (def.protocol && !urlProtocolOk(url, def.protocol)) payload.issues.push({
				code: "invalid_format",
				format: "url",
				note: "Invalid protocol",
				pattern: def.protocol.source,
				input: payload.value,
				inst,
				continue: !def.abort
			});
			payload.value = def.normalize ? url.href : stripTabAndNewline(trimmed);
			return;
		} catch (_) {
			payload.issues.push({
				code: "invalid_format",
				format: "url",
				input: payload.value,
				inst,
				continue: !def.abort
			});
		}
	};
});
const $ZodEmoji = /*@__PURE__*/ $constructor("$ZodEmoji", (inst, def) => {
	def.pattern ?? (def.pattern = emoji());
	$ZodStringFormat.init(inst, def);
});
const $ZodNanoID = /*@__PURE__*/ $constructor("$ZodNanoID", (inst, def) => {
	if (def.length !== void 0 && (!Number.isInteger(def.length) || def.length < 1)) throw new Error(`Invalid nanoid length: ${def.length}`);
	def.pattern ?? (def.pattern = def.length === void 0 ? nanoid : nanoidOfLength(def.length));
	$ZodStringFormat.init(inst, def);
});
/**
* @deprecated CUID v1 is deprecated by its authors due to information leakage
* (timestamps embedded in the id). Use {@link $ZodCUID2} instead.
* See https://github.com/paralleldrive/cuid.
*/
const $ZodCUID = /*@__PURE__*/ $constructor("$ZodCUID", (inst, def) => {
	def.pattern ?? (def.pattern = cuid);
	$ZodStringFormat.init(inst, def);
});
const $ZodCUID2 = /*@__PURE__*/ $constructor("$ZodCUID2", (inst, def) => {
	def.pattern ?? (def.pattern = cuid2);
	$ZodStringFormat.init(inst, def);
});
const $ZodULID = /*@__PURE__*/ $constructor("$ZodULID", (inst, def) => {
	def.pattern ?? (def.pattern = ulid);
	$ZodStringFormat.init(inst, def);
});
const $ZodXID = /*@__PURE__*/ $constructor("$ZodXID", (inst, def) => {
	def.pattern ?? (def.pattern = xid);
	$ZodStringFormat.init(inst, def);
});
const $ZodKSUID = /*@__PURE__*/ $constructor("$ZodKSUID", (inst, def) => {
	def.pattern ?? (def.pattern = ksuid);
	$ZodStringFormat.init(inst, def);
});
const $ZodISODateTime = /*@__PURE__*/ $constructor("$ZodISODateTime", (inst, def) => {
	def.pattern ?? (def.pattern = datetime(def));
	$ZodStringFormat.init(inst, def);
});
const $ZodISODate = /*@__PURE__*/ $constructor("$ZodISODate", (inst, def) => {
	def.pattern ?? (def.pattern = date);
	$ZodStringFormat.init(inst, def);
});
const $ZodISOTime = /*@__PURE__*/ $constructor("$ZodISOTime", (inst, def) => {
	def.pattern ?? (def.pattern = time(def));
	$ZodStringFormat.init(inst, def);
});
const $ZodISODuration = /*@__PURE__*/ $constructor("$ZodISODuration", (inst, def) => {
	def.pattern ?? (def.pattern = duration);
	$ZodStringFormat.init(inst, def);
});
const $ZodIPv4 = /*@__PURE__*/ $constructor("$ZodIPv4", (inst, def) => {
	def.pattern ?? (def.pattern = ipv4);
	$ZodStringFormat.init(inst, def);
});
/** An IPv6 address is written with hex digits, colons and dots, and nothing else. The guard is what makes the check below an IPv6 check: `new URL("http://[...]")` parses an authority, not an address, so `@` and `\` re-delimit it and `"::@1\\"` validates against the host `0.0.0.1`. The URL parser also deletes ASCII tab, LF and CR rather than failing, which is how `"::1\n"` validated as `::1`. */
const ipv6Alphabet = /^[0-9a-fA-F:.]+$/;
function isValidIPv6(value) {
	if (!ipv6Alphabet.test(value)) return false;
	return canParseURL(`http://[${value}]`);
}
const $ZodIPv6 = /*@__PURE__*/ $constructor("$ZodIPv6", (inst, def) => {
	def.pattern ?? (def.pattern = ipv6);
	$ZodStringFormat.init(inst, def);
	inst._zod.check = (payload) => {
		if (!isValidIPv6(payload.value)) payload.issues.push({
			code: "invalid_format",
			format: "ipv6",
			input: payload.value,
			inst,
			continue: !def.abort
		});
	};
});
const $ZodCIDRv4 = /*@__PURE__*/ $constructor("$ZodCIDRv4", (inst, def) => {
	def.pattern ?? (def.pattern = cidrv4);
	$ZodStringFormat.init(inst, def);
});
function isValidCIDRv6(value) {
	const parts = value.split("/");
	if (parts.length !== 2) return false;
	const [address, prefix] = parts;
	if (!prefix) return false;
	const prefixNum = Number(prefix);
	if (`${prefixNum}` !== prefix) return false;
	if (prefixNum < 0 || prefixNum > 128) return false;
	return isValidIPv6(address);
}
const $ZodCIDRv6 = /*@__PURE__*/ $constructor("$ZodCIDRv6", (inst, def) => {
	def.pattern ?? (def.pattern = cidrv6);
	$ZodStringFormat.init(inst, def);
	inst._zod.check = (payload) => {
		if (!isValidCIDRv6(payload.value)) payload.issues.push({
			code: "invalid_format",
			format: "cidrv6",
			input: payload.value,
			inst,
			continue: !def.abort
		});
	};
});
function isValidBase64(data) {
	if (data === "") return true;
	if (/\s/.test(data)) return false;
	if (data.length % 4 !== 0) return false;
	try {
		atob(data);
		return true;
	} catch {
		return false;
	}
}
const base64Charset = /^[0-9a-zA-Z+/]*={0,2}$/;
const $ZodBase64 = /*@__PURE__*/ $constructor("$ZodBase64", (inst, def) => {
	def.pattern ?? (def.pattern = base64Charset);
	$ZodStringFormat.init(inst, def);
	inst._zod.check = (payload) => {
		if (isValidBase64(payload.value)) return;
		payload.issues.push({
			code: "invalid_format",
			format: "base64",
			input: payload.value,
			inst,
			continue: !def.abort
		});
	};
});
const base64urlCharset = /^[A-Za-z0-9_-]*$/;
function isValidBase64URL(data) {
	if (!base64urlCharset.test(data)) return false;
	const base64 = data.replace(/[-_]/g, (c) => c === "-" ? "+" : "/");
	return isValidBase64(base64.padEnd(Math.ceil(base64.length / 4) * 4, "="));
}
const $ZodBase64URL = /*@__PURE__*/ $constructor("$ZodBase64URL", (inst, def) => {
	def.pattern ?? (def.pattern = base64urlCharset);
	$ZodStringFormat.init(inst, def);
	inst._zod.check = (payload) => {
		if (isValidBase64URL(payload.value)) return;
		payload.issues.push({
			code: "invalid_format",
			format: "base64url",
			input: payload.value,
			inst,
			continue: !def.abort
		});
	};
});
const $ZodE164 = /*@__PURE__*/ $constructor("$ZodE164", (inst, def) => {
	def.pattern ?? (def.pattern = e164);
	$ZodStringFormat.init(inst, def);
});
function isValidJWT(token, algorithm = null) {
	try {
		const tokensParts = token.split(".");
		if (tokensParts.length !== 3) return false;
		const [header] = tokensParts;
		if (!header) return false;
		const parsedHeader = JSON.parse(atob(header));
		if ("typ" in parsedHeader && parsedHeader?.typ !== "JWT") return false;
		if (!parsedHeader.alg) return false;
		if (algorithm && (!("alg" in parsedHeader) || parsedHeader.alg !== algorithm)) return false;
		return true;
	} catch {
		return false;
	}
}
const $ZodJWT = /*@__PURE__*/ $constructor("$ZodJWT", (inst, def) => {
	$ZodStringFormat.init(inst, def);
	inst._zod.check = (payload) => {
		if (isValidJWT(payload.value, def.alg)) return;
		payload.issues.push({
			code: "invalid_format",
			format: "jwt",
			input: payload.value,
			inst,
			continue: !def.abort
		});
	};
});
const $ZodNumber = /*@__PURE__*/ $constructor("$ZodNumber", (inst, def) => {
	$ZodType.init(inst, def);
	inst._zod.pattern = number$1;
	inst._zod.parse = (payload, _ctx) => {
		if (def.coerce) try {
			payload.value = Number(payload.value);
		} catch (_) {}
		const input = payload.value;
		if (typeof input === "number" && !Number.isNaN(input) && Number.isFinite(input)) return payload;
		const received = typeof input === "number" ? Number.isNaN(input) ? "NaN" : !Number.isFinite(input) ? String(input) : void 0 : void 0;
		payload.issues.push({
			expected: "number",
			code: "invalid_type",
			input,
			inst,
			...received ? { received } : {}
		});
		return payload;
	};
});
const $ZodNumberFormat = /*@__PURE__*/ $constructor("$ZodNumberFormat", (inst, def) => {
	$ZodCheckNumberFormat.init(inst, def);
	$ZodNumber.init(inst, def);
});
const $ZodBoolean = /*@__PURE__*/ $constructor("$ZodBoolean", (inst, def) => {
	$ZodType.init(inst, def);
	inst._zod.pattern = boolean$1;
	inst._zod.parse = (payload, _ctx) => {
		if (def.coerce) try {
			payload.value = Boolean(payload.value);
		} catch (_) {}
		const input = payload.value;
		if (typeof input === "boolean") return payload;
		payload.issues.push({
			expected: "boolean",
			code: "invalid_type",
			input,
			inst
		});
		return payload;
	};
});
const $ZodUnknown = /*@__PURE__*/ $constructor("$ZodUnknown", (inst, def) => {
	$ZodType.init(inst, def);
	inst._zod.parse = (payload) => payload;
});
const $ZodNever = /*@__PURE__*/ $constructor("$ZodNever", (inst, def) => {
	$ZodType.init(inst, def);
	inst._zod.parse = (payload, _ctx) => {
		payload.issues.push({
			expected: "never",
			code: "invalid_type",
			input: payload.value,
			inst
		});
		return payload;
	};
});
function capSize(inst, size) {
	const caps = sizeCaps(inst._zod.def.checks);
	if (!caps.length) return;
	const cap = Math.min(...caps.map((c) => c[0]));
	const parse = inst._zod.parse;
	inst._zod.parse = (payload, ctx) => {
		const n = size(payload.value);
		if (n > cap && !ctx?.skipChecks && ctx?.direction !== "backward") {
			for (const [max, ch] of sizeCaps(inst._zod.def.checks)) if (n > max && ch._zod.def.when(payload)) {
				const start = payload.issues.length;
				ch._zod.check(payload);
				payload.issues[start].continue = false;
				attachSchema(payload.issues, start, inst);
				return payload;
			}
		}
		return parse(payload, ctx);
	};
}
const arraySize = (input) => Array.isArray(input) ? input.length : -1;
function handleArrayResult(result, final, index) {
	if (result.issues.length) final.issues.push(...prefixIssues(index, result.issues));
	final.value[index] = result.value;
}
const $ZodArray = /*@__PURE__*/ $constructor("$ZodArray", (inst, def) => {
	$ZodType.init(inst, def);
	const memo = globalConfig.memoizer;
	memo?.attach(inst);
	inst._zod.parse = (payload, ctx) => {
		const input = payload.value;
		if (!Array.isArray(input)) {
			payload.issues.push({
				expected: "array",
				code: "invalid_type",
				input,
				inst
			});
			return payload;
		}
		payload.value = memo ? memo.alloc(inst, payload, Array(input.length), ctx) : Array(input.length);
		const proms = [];
		const abortEarly = ctx?.abortEarly;
		for (let i = 0; i < input.length; i++) {
			const item = input[i];
			const result = def.element._zod.run({
				value: item,
				issues: []
			}, ctx);
			if (result instanceof Promise) proms.push(result.then((result) => handleArrayResult(result, payload, i)));
			else {
				handleArrayResult(result, payload, i);
				if (abortEarly && result.issues.length !== 0 && aborted(result)) break;
			}
		}
		if (proms.length) return Promise.all(proms).then(() => payload);
		return payload;
	};
	capSize(inst, arraySize);
});
function handlePropertyResult(result, final, key, input, optin, optout) {
	const isPresent = key in input;
	const isOptionalOut = optout === "optional";
	if (!isPresent && isOptionalOut && optin === "optional") return;
	if (result.issues.length) {
		if (optin !== void 0 && isOptionalOut && !isPresent) return;
		final.issues.push(...prefixIssues(key, result.issues));
	}
	if (!isPresent && optin === void 0) {
		if (!result.issues.length) final.issues.push({
			code: "invalid_type",
			expected: "nonoptional",
			input: void 0,
			path: [key]
		});
		return;
	}
	if (result.value === void 0) {
		if (isPresent || optin === "defaulted" && !isOptionalOut) final.value[key] = void 0;
	} else final.value[key] = result.value;
}
const NO_SYMBOL_KEYS = [];
function normalizeDef(def) {
	const keys = Object.keys(def.shape);
	const ownSymbols = Object.getOwnPropertySymbols(def.shape);
	const symbolKeys = ownSymbols.length ? ownSymbols : NO_SYMBOL_KEYS;
	const allKeys = symbolKeys.length ? [...keys, ...symbolKeys] : keys;
	for (const k of allKeys) if (!def.shape?.[k]?._zod?.traits?.has("$ZodType")) throw new Error(`Invalid element at key "${String(k)}": expected a Zod schema`);
	const okeys = optionalKeys(def.shape);
	return {
		...def,
		allKeys,
		symbolKeys,
		keySet: new Set(keys),
		numKeys: keys.length,
		optionalKeys: new Set(okeys)
	};
}
function handleCatchall(proms, input, payload, ctx, def, inst, abortEarly) {
	const unrecognized = [];
	const keySet = def.keySet;
	const _catchall = def.catchall._zod;
	const t = _catchall.def.type;
	const optin = _catchall.optin;
	const optout = _catchall.optout;
	let seen = 0;
	for (const key in input) {
		if (abortEarly && payload.issues.length !== seen) {
			if (aborted(payload, seen)) break;
			seen = payload.issues.length;
		}
		if (keySet.has(key)) continue;
		if (key === "__proto__") {
			if (t === "never") unrecognized.push(key);
			continue;
		}
		if (t === "never") {
			unrecognized.push(key);
			continue;
		}
		const r = _catchall.run({
			value: input[key],
			issues: []
		}, ctx);
		if (r instanceof Promise) proms.push(r.then((r) => handlePropertyResult(r, payload, key, input, optin, optout)));
		else handlePropertyResult(r, payload, key, input, optin, optout);
	}
	if (unrecognized.length) payload.issues.push({
		code: "unrecognized_keys",
		keys: unrecognized,
		input,
		inst,
		continue: true
	});
	if (!proms.length) return payload;
	return Promise.all(proms).then(() => {
		return payload;
	});
}
const $ZodObject = /*@__PURE__*/ $constructor("$ZodObject", (inst, def) => {
	$ZodType.init(inst, def);
	const desc = Object.getOwnPropertyDescriptor(def, "shape");
	const sh = desc?.get ? desc.get.raw : def.shape ?? {};
	if (sh) {
		const get = () => {
			const newSh = { ...sh };
			Object.defineProperty(def, "shape", { value: newSh });
			get.raw = newSh;
			return newSh;
		};
		get.raw = sh;
		Object.defineProperty(def, "shape", { get });
	}
	const _normalized = cached(() => normalizeDef(def));
	defineLazyInternal(inst, "propValues", (zod) => {
		const shape = zod.def.shape;
		const propValues = {};
		for (const key in shape) {
			const field = shape[key]._zod;
			if (field.values) {
				if (!Object.prototype.hasOwnProperty.call(propValues, key)) assignProp(propValues, key, /* @__PURE__ */ new Set());
				for (const v of field.values) propValues[key].add(v);
				if (field.optin !== void 0) propValues[key].add(void 0);
			}
		}
		return propValues;
	});
	const isObject$1 = isObject;
	const catchall = def.catchall;
	let value;
	const memo = globalConfig.memoizer;
	memo?.attach(inst);
	inst._zod.parse = (payload, ctx) => {
		value ?? (value = _normalized.value);
		const input = payload.value;
		if (!isObject$1(input)) {
			payload.issues.push({
				expected: "object",
				code: "invalid_type",
				input,
				inst
			});
			return payload;
		}
		payload.value = memo ? memo.alloc(inst, payload, {}, ctx) : {};
		const proms = [];
		const shape = value.shape;
		const abortEarly = ctx?.abortEarly;
		let seen = payload.issues.length;
		for (const key of value.allKeys) {
			if (abortEarly && payload.issues.length !== seen) {
				if (aborted(payload, seen)) break;
				seen = payload.issues.length;
			}
			if (key === "__proto__") continue;
			const el = shape[key];
			const optin = el._zod.optin;
			const optout = el._zod.optout;
			const r = el._zod.run({
				value: input[key],
				issues: []
			}, ctx);
			if (r instanceof Promise) proms.push(r.then((r) => handlePropertyResult(r, payload, key, input, optin, optout)));
			else handlePropertyResult(r, payload, key, input, optin, optout);
		}
		if (!catchall) return proms.length ? Promise.all(proms).then(() => payload) : payload;
		return handleCatchall(proms, input, payload, ctx, _normalized.value, inst, abortEarly === true);
	};
});
const $ZodObjectJIT = /*@__PURE__*/ $constructor("$ZodObjectJIT", (inst, def) => {
	$ZodObject.init(inst, def);
	const superParse = inst._zod.parse;
	const _normalized = cached(() => normalizeDef(def));
	const memo = globalConfig.memoizer;
	const generateFastpass = (shape) => {
		const normalized = _normalized.value;
		const syms = normalized.symbolKeys;
		const doc = new Doc(["payload", "ctx"], {
			shape,
			inst,
			memo,
			syms
		});
		const parseStr = (k) => `shape[${k}]._zod.run({ value: input[${k}], issues: [] }, ctx)`;
		const prefixStr = (id, k) => `
          let ${id}_ab = false;
          for (let i = 0; i < ${id}.issues.length; i++) {
            const iss = ${id}.issues[i];
            iss.path = iss.path ? [${k}, ...iss.path] : [${k}];
            payload.issues.push(iss);
            if (iss.continue !== true) ${id}_ab = true;
          }
          if (${id}_ab && ctx && ctx.abortEarly) {
            payload.value = newResult;
            return payload;
          }`;
		doc.write(`const input = payload.value;`);
		const ids = Object.create(null);
		let counter = 0;
		for (const key of normalized.allKeys) ids[key] = `key_${counter++}`;
		doc.write(memo ? `const newResult = memo.alloc(inst, payload, {}, ctx);` : `const newResult = {};`);
		for (const key of normalized.allKeys) {
			if (key === "__proto__") continue;
			const id = ids[key];
			const k = typeof key === "symbol" ? `syms[${syms.indexOf(key)}]` : esc(key);
			const isPresent = `${k} in input`;
			const schema = shape[key];
			const optin = schema?._zod?.optin;
			const isOptionalIn = optin !== void 0;
			const isOptionalOut = schema?._zod?.optout === "optional";
			doc.write(`const ${id} = ${parseStr(k)};`);
			if (isOptionalIn && isOptionalOut) {
				const assign = optin === "optional" ? `${id}_present` : `${id}.value !== undefined || ${id}_present`;
				doc.write(`
        const ${id}_present = ${isPresent};
        if (!${id}.issues.length || ${id}_present) {
          if (${id}.issues.length) {${prefixStr(id, k)}
          }

          if (${assign}) {
            newResult[${k}] = ${id}.value;
          }
        }

      `);
			} else if (!isOptionalIn) doc.write(`
        const ${id}_present = ${isPresent};
        if (${id}.issues.length) {${prefixStr(id, k)}
        }
        if (!${id}_present && !${id}.issues.length) {
          payload.issues.push({
            code: "invalid_type",
            expected: "nonoptional",
            input: undefined,
            path: [${k}]
          });
          if (ctx && ctx.abortEarly) {
            payload.value = newResult;
            return payload;
          }
        }

        if (${id}_present) {
          newResult[${k}] = ${id}.value;
        }

      `);
			else {
				doc.write(`
        if (${id}.issues.length) {${prefixStr(id, k)}
        }
      `);
				if (optin === "defaulted") doc.write(`newResult[${k}] = ${id}.value;`);
				else doc.write(`
        if (${id}.value !== undefined || ${isPresent}) {
          newResult[${k}] = ${id}.value;
        }
      `);
			}
		}
		doc.write(`payload.value = newResult;`);
		doc.write(`return payload;`);
		return doc.compile();
	};
	let fastpass;
	const isObject$2 = isObject;
	const jit = !globalConfig.jitless;
	const fastEnabled = jit && allowsEval.value;
	const catchall = def.catchall;
	let value;
	inst._zod.parse = (payload, ctx) => {
		value ?? (value = _normalized.value);
		const input = payload.value;
		if (!isObject$2(input)) {
			payload.issues.push({
				expected: "object",
				code: "invalid_type",
				input,
				inst
			});
			return payload;
		}
		if (jit && fastEnabled && ctx?.async === false && ctx.jitless !== true) {
			if (!fastpass) fastpass = generateFastpass(def.shape);
			payload = fastpass(payload, ctx);
			if (!catchall) return payload;
			return handleCatchall([], input, payload, ctx, value, inst, ctx?.abortEarly === true);
		}
		return superParse(payload, ctx);
	};
});
function handleUnionResults(results, final, inst, ctx) {
	for (const result of results) if (result.issues.length === 0) {
		final.value = result.value;
		return final;
	}
	const nonaborted = results.filter((r) => !aborted(r));
	if (nonaborted.length === 1) {
		final.value = nonaborted[0].value;
		return nonaborted[0];
	}
	final.issues.push({
		code: "invalid_union",
		input: final.value,
		inst,
		errors: results.map((result) => result.issues.map((iss) => finalizeIssue(iss, ctx, config())))
	});
	return final;
}
const $ZodUnion = /*@__PURE__*/ $constructor("$ZodUnion", (inst, def) => {
	$ZodType.init(inst, def);
	defineLazyInternal(inst, "optin", (zod) => zod.def.options.some((o) => o._zod.optin === "defaulted") ? "defaulted" : zod.def.options.some((o) => o._zod.optin !== void 0) ? "optional" : void 0);
	defineLazyInternal(inst, "optout", (zod) => zod.def.options.some((o) => o._zod.optout === "optional") ? "optional" : void 0);
	defineLazyInternal(inst, "values", (zod) => {
		if (zod.def.options.every((o) => o._zod.values)) return new Set(zod.def.options.flatMap((option) => Array.from(option._zod.values)));
	});
	defineLazyInternal(inst, "pattern", (zod) => {
		if (zod.def.options.every((o) => o._zod.pattern)) {
			const patterns = zod.def.options.map((o) => o._zod.pattern);
			return new RegExp(`^(${patterns.map((p) => cleanRegex(p.source)).join("|")})$`);
		}
	});
	const first = def.options.length === 1 ? def.options[0]._zod.run : null;
	inst._zod.parse = (payload, ctx) => {
		if (first) return first(payload, ctx);
		let async = false;
		const results = [];
		for (const option of def.options) {
			const result = option._zod.run({
				value: payload.value,
				issues: []
			}, ctx);
			if (result instanceof Promise) {
				results.push(result);
				async = true;
			} else {
				if (result.issues.length === 0) return result;
				results.push(result);
			}
		}
		if (!async) return handleUnionResults(results, payload, inst, ctx);
		return Promise.all(results).then((results) => {
			return handleUnionResults(results, payload, inst, ctx);
		});
	};
});
const $ZodIntersection = /*@__PURE__*/ $constructor("$ZodIntersection", (inst, def) => {
	$ZodType.init(inst, def);
	inst._zod.parse = (payload, ctx) => {
		const input = payload.value;
		const left = def.left._zod.run({
			value: input,
			issues: []
		}, ctx);
		const right = def.right._zod.run({
			value: input,
			issues: []
		}, ctx);
		if (left instanceof Promise || right instanceof Promise) return Promise.all([left, right]).then(([left, right]) => {
			return handleIntersectionResults(payload, left, right);
		});
		return handleIntersectionResults(payload, left, right);
	};
});
function mergeValues(a, b) {
	if (a === b) return {
		valid: true,
		data: a
	};
	if (a instanceof Date && b instanceof Date && +a === +b) return {
		valid: true,
		data: a
	};
	if (isPlainObject(a) && isPlainObject(b)) {
		const bKeys = Object.keys(b);
		const sharedKeys = Object.keys(a).filter((key) => bKeys.indexOf(key) !== -1);
		const newObj = {
			...a,
			...b
		};
		if (Object.prototype.hasOwnProperty.call(newObj, "__proto__")) delete newObj.__proto__;
		for (const key of sharedKeys) {
			if (key === "__proto__") continue;
			const sharedValue = mergeValues(a[key], b[key]);
			if (!sharedValue.valid) return {
				valid: false,
				mergeErrorPath: [key, ...sharedValue.mergeErrorPath]
			};
			newObj[key] = sharedValue.data;
		}
		return {
			valid: true,
			data: newObj
		};
	}
	if (Array.isArray(a) && Array.isArray(b)) {
		if (a.length !== b.length) return {
			valid: false,
			mergeErrorPath: []
		};
		const newArray = [];
		for (let index = 0; index < a.length; index++) {
			const itemA = a[index];
			const itemB = b[index];
			const sharedValue = mergeValues(itemA, itemB);
			if (!sharedValue.valid) return {
				valid: false,
				mergeErrorPath: [index, ...sharedValue.mergeErrorPath]
			};
			newArray.push(sharedValue.data);
		}
		return {
			valid: true,
			data: newArray
		};
	}
	return {
		valid: false,
		mergeErrorPath: []
	};
}
function handleIntersectionResults(result, left, right) {
	const unrecKeys = /* @__PURE__ */ new Map();
	let unrecIssue;
	const keyIssues = /* @__PURE__ */ new Map();
	const collect = (iss, side) => {
		let keys;
		if (iss.code === "unrecognized_keys" && !iss.path?.length) {
			unrecIssue ?? (unrecIssue = iss);
			keys = iss.keys;
		} else if (iss.code === "invalid_key" && iss.origin === "record" && iss.path?.length === 1) {
			const k = String(iss.path[0]);
			if (!keyIssues.has(k)) keyIssues.set(k, iss);
			keys = [k];
		} else return false;
		for (const k of keys) {
			if (!unrecKeys.has(k)) unrecKeys.set(k, {});
			unrecKeys.get(k)[side] = true;
		}
		return true;
	};
	for (const iss of left.issues) if (!collect(iss, "l")) result.issues.push(iss);
	for (const iss of right.issues) if (!collect(iss, "r")) result.issues.push(iss);
	const bothKeys = [...unrecKeys].filter(([, f]) => f.l && f.r).map(([k]) => k);
	if (bothKeys.length) {
		const aggregated = unrecIssue ? bothKeys.filter((k) => unrecIssue.keys.includes(k)) : [];
		if (aggregated.length) result.issues.push({
			...unrecIssue,
			keys: aggregated
		});
		for (const k of bothKeys) if (!aggregated.includes(k) && keyIssues.has(k)) result.issues.push(keyIssues.get(k));
	}
	const merged = mergeValues(left.value, right.value);
	if (!merged.valid) {
		if (aborted(result)) return result;
		throw new Error(`Unmergable intersection. Error path: ${JSON.stringify(merged.mergeErrorPath)}`);
	}
	result.value = merged.data;
	return result;
}
const $ZodEnum = /*@__PURE__*/ $constructor("$ZodEnum", (inst, def) => {
	$ZodType.init(inst, def);
	const values = getEnumValues(def.entries);
	const valuesSet = new Set(values);
	inst._zod.values = valuesSet;
	defineLazyInternal(inst, "pattern", (zod) => {
		const patternValues = getEnumValues(zod.def.entries).filter((k) => propertyKeyTypes.has(typeof k));
		return new RegExp(patternValues.length ? `^(${patternValues.map((o) => escapeRegex(o.toString())).join("|")})$` : "^[^\\s\\S]$");
	});
	inst._zod.parse = (payload, _ctx) => {
		const input = payload.value;
		if (valuesSet.has(input)) return payload;
		payload.issues.push({
			code: "invalid_value",
			values,
			input,
			inst
		});
		return payload;
	};
});
const $ZodTransform = /*@__PURE__*/ $constructor("$ZodTransform", (inst, def) => {
	$ZodType.init(inst, def);
	inst._zod.optin = "optional";
	globalConfig.memoizer?.guard(inst);
	inst._zod.parse = (payload, ctx) => {
		if (ctx.direction === "backward") throw new $ZodEncodeError(inst.constructor.name);
		const _out = def.transform(payload.value, payload);
		if (ctx.async) return (_out instanceof Promise ? _out : Promise.resolve(_out)).then((output) => {
			payload.value = output;
			return payload;
		});
		if (_out instanceof Promise) throw new $ZodAsyncError();
		payload.value = _out;
		return payload;
	};
});
function handleOptionalResult(payload, result) {
	payload.value = result.issues.length ? void 0 : result.value;
	return payload;
}
const $ZodOptional = /*@__PURE__*/ $constructor("$ZodOptional", (inst, def) => {
	$ZodType.init(inst, def);
	defineLazyInternal(inst, "optin", (zod) => zod.def.innerType._zod.optin === "defaulted" ? "defaulted" : "optional");
	inst._zod.optout = "optional";
	defineLazyInternal(inst, "values", (zod) => {
		const values = zod.def.innerType._zod.values;
		return values ? /* @__PURE__ */ new Set([...values, void 0]) : void 0;
	});
	defineLazyInternal(inst, "pattern", (zod) => {
		const pattern = zod.def.innerType._zod.pattern;
		return pattern ? new RegExp(`^(${cleanRegex(pattern.source)})?$`) : void 0;
	});
	inst._zod.parse = (payload, ctx) => {
		if (payload.value === void 0) {
			if (def.innerType._zod.optin !== "defaulted") return payload;
			const result = def.innerType._zod.run({
				value: payload.value,
				issues: []
			}, ctx);
			if (result instanceof Promise) return result.then((result) => handleOptionalResult(payload, result));
			return handleOptionalResult(payload, result);
		}
		return def.innerType._zod.run(payload, ctx);
	};
});
const $ZodExactOptional = /*@__PURE__*/ $constructor("$ZodExactOptional", (inst, def) => {
	$ZodOptional.init(inst, def);
	defineLazyInternal(inst, "values", (zod) => zod.def.innerType._zod.values);
	defineLazyInternal(inst, "pattern", (zod) => zod.def.innerType._zod.pattern);
	inst._zod.parse = (payload, ctx) => {
		return def.innerType._zod.run(payload, ctx);
	};
});
const $ZodNullable = /*@__PURE__*/ $constructor("$ZodNullable", (inst, def) => {
	$ZodType.init(inst, def);
	defineLazyInternal(inst, "optin", (zod) => zod.def.innerType._zod.optin);
	defineLazyInternal(inst, "optout", (zod) => zod.def.innerType._zod.optout);
	defineLazyInternal(inst, "pattern", (zod) => {
		const pattern = zod.def.innerType._zod.pattern;
		return pattern ? new RegExp(`^(${cleanRegex(pattern.source)}|null)$`) : void 0;
	});
	defineLazyInternal(inst, "values", (zod) => {
		return zod.def.innerType._zod.values ? /* @__PURE__ */ new Set([...zod.def.innerType._zod.values, null]) : void 0;
	});
	inst._zod.parse = (payload, ctx) => {
		if (payload.value === null) return payload;
		return def.innerType._zod.run(payload, ctx);
	};
});
const $ZodDefault = /*@__PURE__*/ $constructor("$ZodDefault", (inst, def) => {
	$ZodType.init(inst, def);
	inst._zod.optin = "defaulted";
	defineLazyInternal(inst, "values", (zod) => zod.def.innerType._zod.values);
	inst._zod.parse = (payload, ctx) => {
		if (ctx.direction === "backward") return def.innerType._zod.run(payload, ctx);
		if (payload.value === void 0) {
			payload.value = def.defaultValue;
			/**
			* $ZodDefault returns the default value immediately in forward direction.
			* It doesn't pass the default value into the validator ("prefault"). There's no reason to pass the default value through validation. The validity of the default is enforced by TypeScript statically. Otherwise, it's the responsibility of the user to ensure the default is valid. In the case of pipes with divergent in/out types, you can specify the default on the `in` schema of your ZodPipe to set a "prefault" for the pipe.   */
			return payload;
		}
		const result = def.innerType._zod.run(payload, ctx);
		if (result instanceof Promise) return result.then((result) => handleDefaultResult(result, def));
		return handleDefaultResult(result, def);
	};
});
function handleDefaultResult(payload, def) {
	if (payload.value === void 0) payload.value = def.defaultValue;
	return payload;
}
const $ZodPrefault = /*@__PURE__*/ $constructor("$ZodPrefault", (inst, def) => {
	$ZodType.init(inst, def);
	inst._zod.optin = "defaulted";
	defineLazyInternal(inst, "values", (zod) => zod.def.innerType._zod.values);
	inst._zod.parse = (payload, ctx) => {
		if (ctx.direction === "backward") return def.innerType._zod.run(payload, ctx);
		if (payload.value === void 0) payload.value = def.defaultValue;
		return def.innerType._zod.run(payload, ctx);
	};
});
const $ZodNonOptional = /*@__PURE__*/ $constructor("$ZodNonOptional", (inst, def) => {
	$ZodType.init(inst, def);
	defineLazyInternal(inst, "values", (zod) => {
		const v = zod.def.innerType._zod.values;
		return v ? new Set([...v].filter((x) => x !== void 0)) : void 0;
	});
	inst._zod.parse = (payload, ctx) => {
		const result = def.innerType._zod.run(payload, ctx);
		if (result instanceof Promise) return result.then((result) => handleNonOptionalResult(result, inst));
		return handleNonOptionalResult(result, inst);
	};
});
function handleNonOptionalResult(payload, inst) {
	if (!payload.issues.length && payload.value === void 0) payload.issues.push({
		code: "invalid_type",
		expected: "nonoptional",
		input: payload.value,
		inst
	});
	return payload;
}
function handleCatchResult(payload, result, def, ctx) {
	if (!result.issues.length) {
		payload.value = result.value;
		if (result.memo) payload.memo = true;
		return payload;
	}
	payload.value = def.catchValue({
		...result,
		value: payload.value,
		error: { issues: result.issues.map((iss) => finalizeIssue(iss, ctx, config())) },
		input: payload.value
	});
	return payload;
}
const $ZodCatch = /*@__PURE__*/ $constructor("$ZodCatch", (inst, def) => {
	$ZodType.init(inst, def);
	defineLazyInternal(inst, "optin", (zod) => zod.def.innerType._zod.optin === "defaulted" ? "defaulted" : "optional");
	defineLazyInternal(inst, "optout", (zod) => zod.def.innerType._zod.optout);
	defineLazyInternal(inst, "values", (zod) => zod.def.innerType._zod.values);
	inst._zod.parse = (payload, ctx) => {
		if (ctx.direction === "backward") return def.innerType._zod.run(payload, ctx);
		const result = def.innerType._zod.run({
			value: payload.value,
			issues: []
		}, ctx);
		if (result instanceof Promise) return result.then((result) => handleCatchResult(payload, result, def, ctx));
		return handleCatchResult(payload, result, def, ctx);
	};
});
const $ZodPipe = /*@__PURE__*/ $constructor("$ZodPipe", (inst, def) => {
	$ZodType.init(inst, def);
	defineLazyInternal(inst, "values", (zod) => zod.def.in._zod.values);
	defineLazyInternal(inst, "optin", (zod) => zod.def.in._zod.optin);
	defineLazyInternal(inst, "optout", (zod) => zod.def.out._zod.optout);
	defineLazyInternal(inst, "propValues", (zod) => zod.def.in._zod.propValues);
	inst._zod.parse = (payload, ctx) => {
		if (ctx.direction === "backward") {
			const right = def.out._zod.run(payload, ctx);
			if (right instanceof Promise) return right.then((right) => handlePipeResult(right, def.in, ctx));
			return handlePipeResult(right, def.in, ctx);
		}
		const left = def.in._zod.run(payload, ctx);
		if (left instanceof Promise) return left.then((left) => handlePipeResult(left, def.out, ctx));
		return handlePipeResult(left, def.out, ctx);
	};
});
function handlePipeResult(left, next, ctx) {
	if (left.issues.some((iss) => iss.code !== "unrecognized_keys")) {
		left.aborted = true;
		return left;
	}
	return next._zod.run({
		value: left.value,
		issues: left.issues
	}, ctx);
}
const $ZodReadonly = /*@__PURE__*/ $constructor("$ZodReadonly", (inst, def) => {
	$ZodType.init(inst, def);
	defineLazyInternal(inst, "propValues", (zod) => zod.def.innerType._zod.propValues);
	defineLazyInternal(inst, "values", (zod) => zod.def.innerType._zod.values);
	defineLazyInternal(inst, "optin", (zod) => zod.def.innerType?._zod?.optin);
	defineLazyInternal(inst, "optout", (zod) => zod.def.innerType?._zod?.optout);
	inst._zod.parse = (payload, ctx) => {
		if (ctx.direction === "backward") return def.innerType._zod.run(payload, ctx);
		const result = def.innerType._zod.run(payload, ctx);
		if (result instanceof Promise) return result.then(handleReadonlyResult);
		return handleReadonlyResult(result);
	};
});
function handleReadonlyResult(payload) {
	if (!payload.memo) payload.value = Object.freeze(payload.value);
	return payload;
}
const $ZodCustom = /*@__PURE__*/ $constructor("$ZodCustom", (inst, def) => {
	$ZodCheck.init(inst, def);
	$ZodType.init(inst, def);
	inst._zod.parse = (payload, _) => {
		return payload;
	};
	inst._zod.check = (payload) => {
		const input = payload.value;
		const r = def.fn(input);
		if (r instanceof Promise) return r.then((r) => handleRefineResult(r, payload, input, inst));
		handleRefineResult(r, payload, input, inst);
	};
});
function handleRefineResult(result, payload, input, inst) {
	if (!result) {
		const _iss = {
			code: "custom",
			input,
			inst,
			path: [...inst._zod.def.path ?? []],
			continue: !inst._zod.def.abort
		};
		if (inst._zod.def.params) _iss.params = inst._zod.def.params;
		payload.issues.push(issue(_iss));
	}
}
// node_modules/.pnpm/zod@4.6.6/node_modules/zod/v4/core/memoizer.js
var $ZodCyclicError = class extends Error {
	constructor() {
		super(`Cannot parse a reference cycle that closes through a transform`);
		this.name = "ZodCyclicError";
	}
};
/** Keyed off the context object every schema in one parse call already shares. */
const STATE = "~memo";
const NO_ISSUES = [];
function isRef(value) {
	return value !== null && typeof value === "object";
}
function cloneIssues(issues) {
	return issues.map((iss) => iss.path ? {
		...iss,
		path: iss.path.slice()
	} : { ...iss });
}
const recursive = /*@__PURE__*/ new WeakMap();
/** What the walk established, in order of certainty: ordered so the strongest answer among children wins. */
const NONE = 0;
const ASSUMED = 1;
const PROVEN = 2;
/** Whether this schema's subtree contains a cycle, so one parse can re-enter it. */
function isRecursive(inst, stack, resolve) {
	const cached = recursive.get(inst);
	if (cached !== void 0) return cached ? PROVEN : NONE;
	if (stack.has(inst)) return PROVEN;
	stack.add(inst);
	let result = NONE;
	const check = (child) => {
		if (result !== PROVEN && child?._zod) {
			const answer = isRecursive(child, stack, resolve);
			if (answer > result) result = answer;
		}
	};
	const shape = (sh, spread) => {
		let answer = NONE;
		for (const key of Reflect.ownKeys(sh)) {
			const desc = Object.getOwnPropertyDescriptor(sh, key);
			if (spread && !desc.enumerable) continue;
			const child = desc.get ? ASSUMED : desc.value?._zod ? isRecursive(desc.value, stack, resolve) : NONE;
			if (child > answer) answer = child;
		}
		return answer;
	};
	const merge = (answer) => {
		if (answer > result) result = answer;
	};
	const def = inst._zod.def;
	switch (def.type) {
		case "object": {
			const raw = rawShape(def);
			merge(raw ? shape(raw, true) : ASSUMED);
			check(def.catchall);
			break;
		}
		case "array":
			check(def.element);
			break;
		case "tuple":
			for (const el of def.items) check(el);
			check(def.rest);
			break;
		case "record":
		case "map":
			check(def.keyType);
			check(def.valueType);
			break;
		case "set":
			check(def.valueType);
			break;
		case "union":
			for (const el of def.options) check(el);
			break;
		case "intersection":
			check(def.left);
			check(def.right);
			break;
		case "optional":
		case "nullable":
		case "default":
		case "prefault":
		case "catch":
		case "readonly":
		case "nonoptional":
		case "promise":
		case "success":
			check(def.innerType);
			break;
		case "pipe":
			check(def.in);
			check(def.out);
			break;
		case "function":
			check(def.input);
			check(def.output);
			break;
		case "lazy": {
			const inner = def._cachedInner ?? (resolve ? inst._zod.innerType : void 0);
			merge(inner ? isRecursive(inner, stack, false) : ASSUMED);
			break;
		}
		case "template_literal":
		case "string":
		case "number":
		case "int":
		case "boolean":
		case "bigint":
		case "symbol":
		case "undefined":
		case "null":
		case "void":
		case "never":
		case "any":
		case "unknown":
		case "date":
		case "nan":
		case "enum":
		case "literal":
		case "file":
		case "transform":
		case "custom": break;
		default: for (const key in def) {
			const desc = Object.getOwnPropertyDescriptor(def, key);
			if (!desc || desc.get) continue;
			const value = desc.value;
			if (!value || typeof value !== "object") continue;
			if (value._zod) check(value);
			else if (Array.isArray(value)) for (const el of value) check(el);
		}
	}
	stack.delete(inst);
	return settle(inst, result);
}
/** An assumed answer must not outlive the resolution that settles it, so only a certain one is cached. */
function settle(inst, answer) {
	if (answer !== ASSUMED) recursive.set(inst, answer === PROVEN);
	return answer;
}
function bucketFor(state, inst) {
	let bucket = state.buckets.get(inst);
	if (!bucket) {
		bucket = /* @__PURE__ */ new WeakMap();
		state.buckets.set(inst, bucket);
	}
	return bucket;
}
let handoff;
const open = [];
const memo = {
	alloc(_inst, payload, empty) {
		const bucket = handoff;
		if (!bucket) return empty;
		handoff = void 0;
		const entry = {
			value: empty,
			issues: null
		};
		bucket.set(payload.value, entry);
		open.push(entry);
		return empty;
	},
	guard(inst) {
		var _a;
		(_a = inst._zod).deferred ?? (_a.deferred = []);
		inst._zod.deferred.push(() => {
			const base = inst._zod.parse;
			const wrapped = (payload, ctx) => {
				if (ctx.direction !== "backward" && isBackEdge(ctx, payload.value)) throw new $ZodCyclicError();
				return base(payload, ctx);
			};
			inst._zod.parse = wrapped;
			if (inst._zod.run === base) inst._zod.run = wrapped;
		});
	},
	attach(inst) {
		var _a;
		let isRecursiveInst;
		let rechecked = false;
		let lastCtx;
		let lastBucket;
		(_a = inst._zod).deferred ?? (_a.deferred = []);
		inst._zod.deferred.push(() => {
			const base = inst._zod.parse;
			const wrapped = (payload, ctx) => {
				if (isRecursiveInst === void 0) {
					const walked = isRecursive(inst, /* @__PURE__ */ new Set(), false);
					if (walked === NONE) {
						inst._zod.parse = base;
						if (inst._zod.run === wrapped) inst._zod.run = base;
						return base(payload, ctx);
					}
					if (walked === PROVEN || rechecked) isRecursiveInst = true;
					else rechecked = true;
				}
				const input = payload.value;
				if (!isRef(input)) return base(payload, ctx);
				let state = ctx[STATE];
				if (!state) {
					state = {
						buckets: /* @__PURE__ */ new WeakMap(),
						backEdges: void 0
					};
					ctx[STATE] = state;
				}
				let bucket;
				if (lastCtx === ctx) bucket = lastBucket;
				else {
					bucket = bucketFor(state, inst);
					lastCtx = ctx;
					lastBucket = bucket;
				}
				const hit = bucket.get(input);
				if (hit) {
					payload.value = hit.value;
					if (hit.issues) {
						if (hit.issues.length) payload.issues.push(...cloneIssues(hit.issues));
					} else {
						payload.memo = true;
						state.backEdges ?? (state.backEdges = /* @__PURE__ */ new WeakSet());
						state.backEdges.add(hit.value);
					}
					return payload;
				}
				handoff = bucket;
				const depth = open.length;
				const result = base(payload, ctx);
				handoff = void 0;
				const entry = open.length > depth ? open.pop() : void 0;
				if (result instanceof Promise) return result.then((r) => {
					if (entry) entry.issues = r.issues.length ? cloneIssues(r.issues) : NO_ISSUES;
					return r;
				});
				if (entry) entry.issues = result.issues.length ? cloneIssues(result.issues) : NO_ISSUES;
				return result;
			};
			inst._zod.parse = wrapped;
			if (inst._zod.run === base) inst._zod.run = wrapped;
		});
	}
};
/** The memoizer that gives containers cycle support. `zod` installs it by default; `zod/mini` opts in with `config({ memoizer: memoizer() })`. */
function memoizer() {
	return memo;
}
/** Whether this value is a node a back-edge resolved to before it finished. */
function isBackEdge(ctx, value) {
	const backEdges = ctx[STATE]?.backEdges;
	return backEdges !== void 0 && isRef(value) && backEdges.has(value);
}
// node_modules/.pnpm/zod@4.6.6/node_modules/zod/v4/locales/en.js
const error = () => {
	const Sizable = {
		string: {
			unit: "characters",
			verb: "to have"
		},
		file: {
			unit: "bytes",
			verb: "to have"
		},
		array: {
			unit: "items",
			verb: "to have"
		},
		set: {
			unit: "items",
			verb: "to have"
		},
		map: {
			unit: "entries",
			verb: "to have"
		}
	};
	function getSizing(origin) {
		return Sizable[origin] ?? null;
	}
	const FormatDictionary = {
		regex: "input",
		email: "email address",
		url: "URL",
		emoji: "emoji",
		uuid: "UUID",
		uuidv4: "UUIDv4",
		uuidv6: "UUIDv6",
		nanoid: "nanoid",
		guid: "GUID",
		cuid: "cuid",
		cuid2: "cuid2",
		ulid: "ULID",
		xid: "XID",
		ksuid: "KSUID",
		datetime: "ISO datetime",
		date: "ISO date",
		time: "ISO time",
		duration: "ISO duration",
		ipv4: "IPv4 address",
		ipv6: "IPv6 address",
		mac: "MAC address",
		cidrv4: "IPv4 range",
		cidrv6: "IPv6 range",
		base64: "base64-encoded string",
		base64url: "base64url-encoded string",
		json_string: "JSON string",
		e164: "E.164 number",
		currency_code: "currency code",
		credit_card: "credit card number",
		iban: "IBAN",
		jwt: "JWT",
		template_literal: "input"
	};
	const TypeDictionary = { nan: "NaN" };
	function getTypeName(type, input) {
		if (type === "number" && typeof input === "number" && !Number.isFinite(input)) return String(input);
		return TypeDictionary[type] ?? type;
	}
	return (issue) => {
		switch (issue.code) {
			case "invalid_type": return `Invalid input: expected ${getTypeName(issue.expected)}, received ${getTypeName(parsedType(issue.input), issue.input)}`;
			case "invalid_value":
				if (issue.values.length === 1) return `Invalid input: expected ${stringifyPrimitive(issue.values[0])}`;
				return `Invalid option: expected one of ${joinValues(issue.values, "|")}`;
			case "too_big": {
				const adj = issue.exact ? "exactly " : issue.inclusive ? "<=" : "<";
				const sizing = getSizing(issue.origin);
				if (sizing) return `Too big: expected ${issue.origin ?? "value"} to have ${adj}${issue.maximum.toString()} ${sizing.unit ?? "elements"}`;
				return `Too big: expected ${issue.origin ?? "value"} to be ${adj}${issue.maximum.toString()}`;
			}
			case "too_small": {
				const adj = issue.exact ? "exactly " : issue.inclusive ? ">=" : ">";
				const sizing = getSizing(issue.origin);
				if (sizing) return `Too small: expected ${issue.origin} to have ${adj}${issue.minimum.toString()} ${sizing.unit}`;
				return `Too small: expected ${issue.origin} to be ${adj}${issue.minimum.toString()}`;
			}
			case "invalid_format": {
				const _issue = issue;
				if (_issue.format === "starts_with") return `Invalid string: must start with "${_issue.prefix}"`;
				if (_issue.format === "ends_with") return `Invalid string: must end with "${_issue.suffix}"`;
				if (_issue.format === "includes") return `Invalid string: must include "${_issue.includes}"`;
				if (_issue.format === "regex") return `Invalid string: must match pattern ${_issue.pattern}`;
				return `Invalid ${FormatDictionary[_issue.format] ?? issue.format}`;
			}
			case "not_multiple_of": return `Invalid number: must be a multiple of ${issue.divisor}`;
			case "unrecognized_keys": return `Unrecognized key${issue.keys.length > 1 ? "s" : ""}: ${joinValues(issue.keys, ", ")}`;
			case "invalid_key": return `Invalid key in ${issue.origin}`;
			case "invalid_union":
				if (issue.options && Array.isArray(issue.options) && issue.options.length > 0) return `Invalid discriminator value. Expected ${issue.options.map((o) => `'${o}'`).join(" | ")}`;
				if (issue.inclusive === false) return "Invalid input: more than one option matched";
				return "Invalid input";
			case "invalid_element": return `Invalid value in ${issue.origin}`;
			default: return `Invalid input`;
		}
	};
};
function en_default() {
	return { localeError: error() };
}
// node_modules/.pnpm/zod@4.6.6/node_modules/zod/v4/core/registries.js
var _a;
var $ZodRegistry = class {
	constructor() {
		this._map = /* @__PURE__ */ new WeakMap();
		this._idmap = /* @__PURE__ */ new Map();
	}
	add(schema, ..._meta) {
		const meta = _meta[0];
		this._map.set(schema, meta);
		if (meta && typeof meta === "object" && "id" in meta) this._idmap.set(meta.id, schema);
		return this;
	}
	clear() {
		this._map = /* @__PURE__ */ new WeakMap();
		this._idmap = /* @__PURE__ */ new Map();
		return this;
	}
	remove(schema) {
		const meta = this._map.get(schema);
		if (meta && typeof meta === "object" && "id" in meta) this._idmap.delete(meta.id);
		this._map.delete(schema);
		return this;
	}
	get(schema) {
		const p = schema._zod.parent;
		if (p) {
			const pm = { ...this.get(p) ?? {} };
			delete pm.id;
			const f = {
				...pm,
				...this._map.get(schema)
			};
			return Object.keys(f).length ? f : void 0;
		}
		return this._map.get(schema);
	}
	has(schema) {
		return this._map.has(schema);
	}
};
function registry() {
	return new $ZodRegistry();
}
(_a = globalThis).__zod_globalRegistry ?? (_a.__zod_globalRegistry = registry());
const globalRegistry = globalThis.__zod_globalRegistry;
// node_modules/.pnpm/zod@4.6.6/node_modules/zod/v4/core/api.js
function snapshotChecks(def) {
	if (def.checks) def.checks = [...def.checks];
	return def;
}
// @__NO_SIDE_EFFECTS__
function _string(Class, params) {
	return new Class(snapshotChecks({
		type: "string",
		...normalizeParams(params)
	}));
}
// @__NO_SIDE_EFFECTS__
function _email(Class, params) {
	return new Class({
		type: "string",
		format: "email",
		check: "string_format",
		abort: false,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _guid(Class, params) {
	return new Class({
		type: "string",
		format: "guid",
		check: "string_format",
		abort: false,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _uuid(Class, params) {
	return new Class({
		type: "string",
		format: "uuid",
		check: "string_format",
		abort: false,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _uuidv4(Class, params) {
	return new Class({
		type: "string",
		format: "uuid",
		check: "string_format",
		abort: false,
		version: "v4",
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _uuidv6(Class, params) {
	return new Class({
		type: "string",
		format: "uuid",
		check: "string_format",
		abort: false,
		version: "v6",
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _uuidv7(Class, params) {
	return new Class({
		type: "string",
		format: "uuid",
		check: "string_format",
		abort: false,
		version: "v7",
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _url(Class, params) {
	return new Class({
		type: "string",
		format: "url",
		check: "string_format",
		abort: false,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _emoji(Class, params) {
	return new Class({
		type: "string",
		format: "emoji",
		check: "string_format",
		abort: false,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _nanoid(Class, params) {
	return new Class({
		type: "string",
		format: "nanoid",
		check: "string_format",
		abort: false,
		...normalizeParams(params)
	});
}
/**
* @deprecated CUID v1 is deprecated by its authors due to information leakage
* (timestamps embedded in the id). Use {@link _cuid2} instead.
* See https://github.com/paralleldrive/cuid.
*/
// @__NO_SIDE_EFFECTS__
function _cuid(Class, params) {
	return new Class({
		type: "string",
		format: "cuid",
		check: "string_format",
		abort: false,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _cuid2(Class, params) {
	return new Class({
		type: "string",
		format: "cuid2",
		check: "string_format",
		abort: false,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _ulid(Class, params) {
	return new Class({
		type: "string",
		format: "ulid",
		check: "string_format",
		abort: false,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _xid(Class, params) {
	return new Class({
		type: "string",
		format: "xid",
		check: "string_format",
		abort: false,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _ksuid(Class, params) {
	return new Class({
		type: "string",
		format: "ksuid",
		check: "string_format",
		abort: false,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _ipv4(Class, params) {
	return new Class({
		type: "string",
		format: "ipv4",
		check: "string_format",
		abort: false,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _ipv6(Class, params) {
	return new Class({
		type: "string",
		format: "ipv6",
		check: "string_format",
		abort: false,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _cidrv4(Class, params) {
	return new Class({
		type: "string",
		format: "cidrv4",
		check: "string_format",
		abort: false,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _cidrv6(Class, params) {
	return new Class({
		type: "string",
		format: "cidrv6",
		check: "string_format",
		abort: false,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _base64(Class, params) {
	return new Class({
		type: "string",
		format: "base64",
		check: "string_format",
		abort: false,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _base64url(Class, params) {
	return new Class({
		type: "string",
		format: "base64url",
		check: "string_format",
		abort: false,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _e164(Class, params) {
	return new Class({
		type: "string",
		format: "e164",
		check: "string_format",
		abort: false,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _jwt(Class, params) {
	return new Class({
		type: "string",
		format: "jwt",
		check: "string_format",
		abort: false,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _isoDateTime(Class, params) {
	return new Class({
		type: "string",
		format: "datetime",
		check: "string_format",
		offset: false,
		local: false,
		precision: null,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _isoDate(Class, params) {
	return new Class({
		type: "string",
		format: "date",
		check: "string_format",
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _isoTime(Class, params) {
	return new Class({
		type: "string",
		format: "time",
		check: "string_format",
		precision: null,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _isoDuration(Class, params) {
	return new Class({
		type: "string",
		format: "duration",
		check: "string_format",
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _number(Class, params) {
	return new Class(snapshotChecks({
		type: "number",
		checks: [],
		...normalizeParams(params)
	}));
}
// @__NO_SIDE_EFFECTS__
function _int(Class, params) {
	return new Class({
		type: "number",
		check: "number_format",
		abort: false,
		format: "safeint",
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _boolean(Class, params) {
	return new Class({
		type: "boolean",
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _unknown(Class) {
	return new Class({ type: "unknown" });
}
// @__NO_SIDE_EFFECTS__
function _never(Class, params) {
	return new Class({
		type: "never",
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _lt(value, params) {
	return new $ZodCheckLessThan({
		check: "less_than",
		...normalizeParams(params),
		value,
		inclusive: false
	});
}
// @__NO_SIDE_EFFECTS__
function _lte(value, params) {
	return new $ZodCheckLessThan({
		check: "less_than",
		...normalizeParams(params),
		value,
		inclusive: true
	});
}
// @__NO_SIDE_EFFECTS__
function _gt(value, params) {
	return new $ZodCheckGreaterThan({
		check: "greater_than",
		...normalizeParams(params),
		value,
		inclusive: false
	});
}
// @__NO_SIDE_EFFECTS__
function _gte(value, params) {
	return new $ZodCheckGreaterThan({
		check: "greater_than",
		...normalizeParams(params),
		value,
		inclusive: true
	});
}
// @__NO_SIDE_EFFECTS__
function _multipleOf(value, params) {
	return new $ZodCheckMultipleOf({
		check: "multiple_of",
		...normalizeParams(params),
		value
	});
}
// @__NO_SIDE_EFFECTS__
function _maxLength(maximum, params) {
	return new $ZodCheckMaxLength({
		check: "max_length",
		...normalizeParams(params),
		maximum
	});
}
// @__NO_SIDE_EFFECTS__
function _minLength(minimum, params) {
	return new $ZodCheckMinLength({
		check: "min_length",
		...normalizeParams(params),
		minimum
	});
}
// @__NO_SIDE_EFFECTS__
function _length(length, params) {
	return new $ZodCheckLengthEquals({
		check: "length_equals",
		...normalizeParams(params),
		length
	});
}
// @__NO_SIDE_EFFECTS__
function _regex(pattern, params) {
	return new $ZodCheckRegex({
		check: "string_format",
		format: "regex",
		...normalizeParams(params),
		pattern
	});
}
// @__NO_SIDE_EFFECTS__
function _lowercase(params) {
	return new $ZodCheckLowerCase({
		check: "string_format",
		format: "lowercase",
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _uppercase(params) {
	return new $ZodCheckUpperCase({
		check: "string_format",
		format: "uppercase",
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _includes(includes, params) {
	return new $ZodCheckIncludes({
		check: "string_format",
		format: "includes",
		...normalizeParams(params),
		includes
	});
}
// @__NO_SIDE_EFFECTS__
function _startsWith(prefix, params) {
	return new $ZodCheckStartsWith({
		check: "string_format",
		format: "starts_with",
		...normalizeParams(params),
		prefix
	});
}
// @__NO_SIDE_EFFECTS__
function _endsWith(suffix, params) {
	return new $ZodCheckEndsWith({
		check: "string_format",
		format: "ends_with",
		...normalizeParams(params),
		suffix
	});
}
// @__NO_SIDE_EFFECTS__
function _overwrite(tx) {
	return new $ZodCheckOverwrite({
		check: "overwrite",
		tx
	});
}
// @__NO_SIDE_EFFECTS__
function _normalize(form) {
	return /* @__PURE__ */ _overwrite((input) => input.normalize(form));
}
// @__NO_SIDE_EFFECTS__
function _trim() {
	return /* @__PURE__ */ _overwrite((input) => input.trim());
}
// @__NO_SIDE_EFFECTS__
function _toLowerCase() {
	return /* @__PURE__ */ _overwrite((input) => input.toLowerCase());
}
// @__NO_SIDE_EFFECTS__
function _toUpperCase() {
	return /* @__PURE__ */ _overwrite((input) => input.toUpperCase());
}
// @__NO_SIDE_EFFECTS__
function _slugify() {
	return /* @__PURE__ */ _overwrite((input) => slugify(input));
}
// @__NO_SIDE_EFFECTS__
function _array(Class, element, params) {
	return new Class({
		type: "array",
		element,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _refine(Class, fn, _params) {
	return new Class({
		type: "custom",
		check: "custom",
		fn,
		...normalizeParams(_params)
	});
}
// @__NO_SIDE_EFFECTS__
function _superRefine(fn, params) {
	const ch = /* @__PURE__ */ _check((payload) => {
		payload.addIssue = (issue$2) => {
			if (typeof issue$2 === "string") payload.issues.push(issue(issue$2, payload.value, ch._zod.def));
			else {
				const _issue = issue$2;
				if (_issue.fatal) _issue.continue = false;
				_issue.code ?? (_issue.code = "custom");
				if (!("input" in _issue)) _issue.input = payload.value;
				_issue.inst ?? (_issue.inst = ch);
				_issue.continue ?? (_issue.continue = !ch._zod.def.abort);
				payload.issues.push(issue(_issue));
			}
		};
		return fn(payload.value, payload);
	}, params);
	return ch;
}
// @__NO_SIDE_EFFECTS__
function _check(fn, params) {
	const ch = new $ZodCheck({
		check: "custom",
		...normalizeParams(params)
	});
	ch._zod.check = fn;
	return ch;
}
// node_modules/.pnpm/zod@4.6.6/node_modules/zod/v4/core/to-json-schema.js
function assignProps(target, ...sources) {
	for (const source of sources) for (const key of Reflect.ownKeys(source)) if (Object.prototype.propertyIsEnumerable.call(source, key)) assignProp(target, key, source[key]);
	return target;
}
function initializeContext(params) {
	let target = params?.target ?? "draft-2020-12";
	if (target === "draft-4") target = "draft-04";
	if (target === "draft-7") target = "draft-07";
	return {
		processors: params.processors ?? {},
		metadataRegistry: params?.metadata ?? globalRegistry,
		target,
		unrepresentable: params?.unrepresentable ?? "throw",
		override: params?.override ?? (() => {}),
		io: params?.io ?? "output",
		counter: 0,
		seen: /* @__PURE__ */ new Map(),
		sharedDefsExtractedFor: void 0,
		sharedEmitDoneFor: void 0,
		cycles: params?.cycles ?? "ref",
		reused: params?.reused ?? "inline",
		intersections: [],
		deferred: [],
		external: params?.external ?? void 0
	};
}
/**
* Applies the `unrepresentable` setting at a site that has no JSON Schema equivalent. Throws
* `message` unless the setting (or the handler's return value) says otherwise. Returns `true` if a
* custom JSON Schema was written into `json`, in which case the caller must not write its own.
*/
function handleUnrepresentable(schema, ctx, json, params, message) {
	const result = typeof ctx.unrepresentable === "function" ? ctx.unrepresentable({
		zodSchema: schema,
		path: params.path,
		message
	}) : ctx.unrepresentable;
	if (result === "any") return false;
	if (result === void 0 || result === "throw") throw new Error(message);
	Object.assign(json, result);
	return true;
}
function processSchema(schema, ctx, _params = {
	path: [],
	schemaPath: []
}) {
	var _a;
	const def = schema._zod.def;
	const seen = ctx.seen.get(schema);
	if (seen) {
		seen.count++;
		if (_params.schemaPath.includes(schema)) seen.cycle = _params.path;
		return seen.schema;
	}
	const result = {
		schema: {},
		count: 1,
		cycle: void 0,
		path: _params.path
	};
	ctx.seen.set(schema, result);
	ctx.sharedDefsExtractedFor = void 0;
	ctx.sharedEmitDoneFor = void 0;
	const overrideSchema = schema._zod.toJSONSchema?.();
	if (overrideSchema) result.schema = overrideSchema;
	else {
		const params = {
			..._params,
			schemaPath: [..._params.schemaPath, schema],
			path: _params.path
		};
		if (schema._zod.processJSONSchema) schema._zod.processJSONSchema(ctx, result.schema, params);
		else {
			const _json = result.schema;
			const processor = ctx.processors[def.type];
			if (!processor) throw new Error(`[toJSONSchema]: Non-representable type encountered: ${def.type}`);
			processor(schema, ctx, _json, params);
		}
		const parent = schema._zod.parent;
		if (parent) {
			if (!result.ref) result.ref = parent;
			processSchema(parent, ctx, params);
			ctx.seen.get(parent).isParent = true;
		}
	}
	const meta = ctx.metadataRegistry.get(schema);
	if (meta) assignProps(result.schema, meta);
	if (ctx.io === "input" && isTransforming(schema)) {
		delete result.schema.examples;
		delete result.schema.default;
	}
	if (ctx.io === "input" && "_prefault" in result.schema) (_a = result.schema).default ?? (_a.default = result.schema._prefault);
	delete result.schema._prefault;
	return ctx.seen.get(schema).schema;
}
function encodeJSONPointerSegment(segment) {
	return segment.replace(/~/g, "~0").replace(/\//g, "~1");
}
function extractDefs(ctx, schema) {
	const root = ctx.seen.get(schema);
	if (!root) throw new Error("Unprocessed schema. This is a bug in Zod.");
	if (ctx.external && ctx.sharedDefsExtractedFor === ctx.external) return;
	const idToSchema = /* @__PURE__ */ new Map();
	for (const entry of ctx.seen.entries()) {
		const id = ctx.metadataRegistry.get(entry[0])?.id;
		if (id) {
			const existing = idToSchema.get(id);
			if (existing && existing !== entry[0]) throw new Error(`Duplicate schema id "${id}" detected during JSON Schema conversion. Two different schemas cannot share the same id when converted together.`);
			idToSchema.set(id, entry[0]);
		}
	}
	const makeURI = (entry) => {
		const defsSegment = ctx.target === "draft-2020-12" ? "$defs" : "definitions";
		if (ctx.external) {
			const externalId = ctx.external.registry.get(entry[0])?.id;
			const uriGenerator = ctx.external.uri ?? ((id) => id);
			if (externalId) return { ref: uriGenerator(externalId) };
			const id = entry[1].defId ?? entry[1].schema.id ?? `schema${ctx.counter++}`;
			entry[1].defId = id;
			return {
				defId: id,
				ref: `${uriGenerator("__shared")}#/${defsSegment}/${encodeJSONPointerSegment(id)}`
			};
		}
		const uriPrefix = `#`;
		const defUriPrefix = `${uriPrefix}/${defsSegment}/`;
		if (entry[1] === root && !entry[1].schema.id) return { ref: uriPrefix };
		const defId = entry[1].schema.id ?? `__schema${ctx.counter++}`;
		return {
			defId,
			ref: defUriPrefix + encodeJSONPointerSegment(defId)
		};
	};
	const extractToDef = (entry) => {
		if (entry[1].schema.$ref) return;
		const seen = entry[1];
		const { ref, defId } = makeURI(entry);
		seen.def = { ...seen.schema };
		if (defId) seen.defId = defId;
		const schema = seen.schema;
		for (const key in schema) delete schema[key];
		schema.$ref = ref;
	};
	if (ctx.cycles === "throw") for (const entry of ctx.seen.entries()) {
		const seen = entry[1];
		if (seen.cycle) throw new Error(`Cycle detected: #/${seen.cycle?.join("/")}/<root>

Set the \`cycles\` parameter to \`"ref"\` to resolve cyclical schemas with defs.`);
	}
	for (const entry of ctx.seen.entries()) {
		const seen = entry[1];
		if (schema === entry[0]) {
			extractToDef(entry);
			continue;
		}
		if (ctx.external) {
			const ext = ctx.external.registry.get(entry[0])?.id;
			if (schema !== entry[0] && ext) {
				extractToDef(entry);
				continue;
			}
		}
		if (ctx.metadataRegistry.get(entry[0])?.id) {
			extractToDef(entry);
			continue;
		}
		if (seen.cycle) {
			extractToDef(entry);
			continue;
		}
		if (seen.count > 1) {
			if (ctx.reused === "ref") extractToDef(entry);
		}
	}
	if (ctx.external) ctx.sharedDefsExtractedFor = ctx.external;
}
/** Rewrites `anyOf: [{type: "a"}, {type: "b"}]` to `type: ["a", "b"]`, which every JSON Schema draft treats as equivalent and most consumers render far better for the nullable case. Only branches that are a bare type assertion qualify — anything carrying a constraint, `$ref`, `const` or metadata is left alone. Runs after `flattenRef`, so a branch an override decorated or `$defs` extraction turned into a `$ref` is no longer bare and correctly stays in `anyOf`. `oneOf` is excluded: `integer` and `number` overlap, so "exactly one" and "at least one" are not the same there. OpenAPI 3.0 is excluded: its `type` must be a single string. */
function compactTypeUnion(schema) {
	const options = schema.anyOf;
	if (!Array.isArray(options) || options.length === 0 || schema.type !== void 0) return;
	const types = [];
	for (const option of options) {
		if (!option || typeof option !== "object") return;
		compactTypeUnion(option);
		const keys = Object.keys(option);
		if (keys.length !== 1 || keys[0] !== "type") return;
		const type = option.type;
		for (const member of Array.isArray(type) ? type : [type]) {
			if (typeof member !== "string") return;
			if (!types.includes(member)) types.push(member);
		}
	}
	delete schema.anyOf;
	schema.type = types.length === 1 ? types[0] : types;
}
/** Keywords `foldIntersection` knows how to combine. Anything else — `$ref`, `patternProperties`,
* an annotation like `description` — makes a member unfoldable, so a constraint this does not
* understand leaves the `allOf` alone instead of being silently dropped or misattributed. */
const FOLDABLE_KEYS = /* @__PURE__ */ new Set([
	"type",
	"properties",
	"required",
	"additionalProperties"
]);
const UNION_KEYS = ["oneOf", "anyOf"];
/** A member's constraint on a key it does not declare itself. A `catchall` states one; `false`, an absent `additionalProperties`, and the empty schema a loose object emits state nothing. */
function undeclaredConstraint(member) {
	const extra = member.additionalProperties;
	if (extra === void 0 || extra === false || typeof extra !== "object" || extra === null) return null;
	return Object.keys(extra).length ? extra : null;
}
/** Combines object members into the single object they describe together, or returns `null` if any of them carries a keyword outside {@link FOLDABLE_KEYS}. */
function foldObjects(members) {
	const objects = [];
	for (const member of members) {
		if (typeof member !== "object" || member.type !== "object") return null;
		for (const key in member) if (!FOLDABLE_KEYS.has(key)) return null;
		objects.push(member);
	}
	const properties = {};
	const required = /* @__PURE__ */ new Set();
	for (const object of objects) {
		for (const key in object.properties) {
			if (Object.prototype.hasOwnProperty.call(properties, key)) continue;
			const parts = [];
			for (const other of objects) {
				const part = other.properties?.[key] ?? undeclaredConstraint(other);
				if (part === null || part === void 0) continue;
				if (!parts.some((seen) => JSON.stringify(seen) === JSON.stringify(part))) parts.push(part);
			}
			assignProp(properties, key, parts.length === 1 ? parts[0] : foldObjects(parts) ?? { allOf: parts });
		}
		for (const key of object.required ?? []) required.add(key);
	}
	const folded = {
		type: "object",
		properties
	};
	if (required.size) folded.required = [...required];
	if (objects.every((object) => object.additionalProperties === false)) folded.additionalProperties = false;
	else {
		const constraints = [];
		for (const object of objects) {
			const constraint = undeclaredConstraint(object);
			if (constraint && !constraints.some((seen) => JSON.stringify(seen) === JSON.stringify(constraint))) constraints.push(constraint);
		}
		if (constraints.length === 1) folded.additionalProperties = constraints[0];
		else if (constraints.length > 1) folded.additionalProperties = { allOf: constraints };
	}
	return folded;
}
/** `additionalProperties` in an `allOf` member sees only that member's own `properties`, so two
* closed object members reject each other's keys and the schema validates nothing. Zod's parser
* pools the key sets instead — `handleIntersectionResults` reports a key as unrecognized only when
* *every* side rejects it — so the emitted schema has to pool them too, and folding the members
* into one object is the encoding that says so on every target.
*
* This runs from `finalize`, after `extractDefs`, which is what keeps it clear of the `$ref`
* machinery: a member extracted into `$defs` is already a `$ref` by now and declines to fold, so it
* keeps its reference and its own closedness rather than being inlined as a stale copy. */
function foldIntersection(json) {
	const allOf = json.allOf;
	if (!Array.isArray(allOf) || allOf.length < 2) return;
	for (const key of FOLDABLE_KEYS) if (key in json) return;
	const unions = allOf.filter((m) => UNION_KEYS.some((k) => Array.isArray(m[k])));
	let folded = null;
	if (!unions.length) folded = foldObjects(allOf);
	else {
		const union = unions[0];
		const keyword = UNION_KEYS.find((k) => Array.isArray(union[k]));
		if (Object.keys(union).length !== 1) return;
		const rest = allOf.filter((m) => m !== union);
		const branches = union[keyword].map((branch) => foldObjects([...rest, branch]));
		if (branches.some((b) => !b)) return;
		folded = { [keyword]: branches };
	}
	if (!folded) return;
	delete json.allOf;
	assignProps(json, folded);
}
function finalize(ctx, schema) {
	const root = ctx.seen.get(schema);
	if (!root) throw new Error("Unprocessed schema. This is a bug in Zod.");
	const flattenRef = (zodSchema) => {
		const seen = ctx.seen.get(zodSchema);
		if (seen.ref === null) return;
		const schema = seen.def ?? seen.schema;
		const _cached = { ...schema };
		const ref = seen.ref;
		seen.ref = null;
		if (ref) {
			flattenRef(ref);
			const refSeen = ctx.seen.get(ref);
			const refSchema = refSeen.schema;
			if (refSchema.$ref && (ctx.target === "draft-07" || ctx.target === "draft-04" || ctx.target === "openapi-3.0")) {
				schema.allOf = schema.allOf ?? [];
				schema.allOf.push(refSchema);
			} else assignProps(schema, refSchema);
			assignProps(schema, _cached);
			if (zodSchema._zod.parent === ref) for (const key in schema) {
				if (key === "$ref" || key === "allOf") continue;
				if (!(key in _cached)) delete schema[key];
			}
			if (refSchema.$ref && refSeen.def) for (const key in schema) {
				if (key === "$ref" || key === "allOf") continue;
				if (key in refSeen.def && JSON.stringify(schema[key]) === JSON.stringify(refSeen.def[key])) delete schema[key];
			}
		}
		const parent = zodSchema._zod.parent;
		if (parent && parent !== ref) {
			flattenRef(parent);
			const parentSeen = ctx.seen.get(parent);
			if (parentSeen?.schema.$ref) {
				schema.$ref = parentSeen.schema.$ref;
				if (parentSeen.def) for (const key in schema) {
					if (key === "$ref" || key === "allOf") continue;
					if (key in parentSeen.def && JSON.stringify(schema[key]) === JSON.stringify(parentSeen.def[key])) delete schema[key];
				}
			}
		}
		ctx.override({
			zodSchema,
			jsonSchema: schema,
			path: seen.path ?? []
		});
	};
	if (!ctx.external || ctx.sharedEmitDoneFor !== ctx.external) {
		for (const entry of [...ctx.seen.entries()].reverse()) flattenRef(entry[0]);
		if (ctx.target !== "openapi-3.0") for (const entry of ctx.seen.entries()) compactTypeUnion(entry[1].def ?? entry[1].schema);
		for (const rewrite of ctx.deferred) rewrite();
		if (ctx.intersections.length) {
			const carriers = /* @__PURE__ */ new Map();
			for (const seen of ctx.seen.values()) for (const json of [seen.schema, seen.def]) {
				const allOf = json?.allOf;
				if (!Array.isArray(allOf)) continue;
				const existing = carriers.get(allOf);
				if (existing) existing.push(json);
				else carriers.set(allOf, [json]);
			}
			for (const allOf of ctx.intersections) for (const json of carriers.get(allOf) ?? []) foldIntersection(json);
		}
	}
	const result = {};
	if (ctx.target === "draft-2020-12") result.$schema = "https://json-schema.org/draft/2020-12/schema";
	else if (ctx.target === "draft-07") result.$schema = "http://json-schema.org/draft-07/schema#";
	else if (ctx.target === "draft-04") result.$schema = "http://json-schema.org/draft-04/schema#";
	else if (ctx.target === "openapi-3.0") {}
	if (ctx.external?.uri) {
		const id = ctx.external.registry.get(schema)?.id;
		if (!id) throw new Error("Schema is missing an `id` property");
		result.$id = ctx.external.uri(id);
	}
	assignProps(result, root.defId ? root.schema : root.def ?? root.schema);
	const rootMetaId = ctx.metadataRegistry.get(schema)?.id;
	if (rootMetaId !== void 0 && result.id === rootMetaId) delete result.id;
	const defs = ctx.external?.defs ?? {};
	if (!ctx.external || ctx.sharedEmitDoneFor !== ctx.external) for (const entry of ctx.seen.entries()) {
		const seen = entry[1];
		if (seen.def && seen.defId) {
			if (seen.def.id === seen.defId) delete seen.def.id;
			assignProp(defs, seen.defId, seen.def);
		}
	}
	if (ctx.external) ctx.sharedEmitDoneFor = ctx.external;
	if (ctx.external) {} else if (Object.keys(defs).length > 0) {
		if (ctx.target === "draft-2020-12") result.$defs = defs;
		else result.definitions = defs;
	}
	try {
		const finalized = JSON.parse(JSON.stringify(result));
		Object.defineProperty(finalized, "~standard", {
			value: {
				...schema["~standard"],
				jsonSchema: {
					input: createStandardJSONSchemaMethod(schema, "input", ctx.processors),
					output: createStandardJSONSchemaMethod(schema, "output", ctx.processors)
				}
			},
			enumerable: false,
			writable: false
		});
		return finalized;
	} catch (_err) {
		throw new Error("Error converting schema to JSON.");
	}
}
function isTransforming(_schema, _ctx) {
	const ctx = _ctx ?? { seen: /* @__PURE__ */ new Set() };
	if (ctx.seen.has(_schema)) return false;
	ctx.seen.add(_schema);
	const def = _schema._zod.def;
	if (def.type === "transform") return true;
	if (def.type === "array") return isTransforming(def.element, ctx);
	if (def.type === "set") return isTransforming(def.valueType, ctx);
	if (def.type === "lazy") return isTransforming(def.getter(), ctx);
	if (def.type === "promise" || def.type === "optional" || def.type === "nonoptional" || def.type === "nullable" || def.type === "readonly" || def.type === "default" || def.type === "prefault" || def.type === "catch") return isTransforming(def.innerType, ctx);
	if (def.type === "intersection") return isTransforming(def.left, ctx) || isTransforming(def.right, ctx);
	if (def.type === "record" || def.type === "map") return isTransforming(def.keyType, ctx) || isTransforming(def.valueType, ctx);
	if (def.type === "pipe") {
		if (_schema._zod.traits.has("$ZodCodec")) return true;
		return isTransforming(def.in, ctx) || isTransforming(def.out, ctx);
	}
	if (def.type === "object") {
		for (const key in def.shape) if (isTransforming(def.shape[key], ctx)) return true;
		return false;
	}
	if (def.type === "union") {
		for (const option of def.options) if (isTransforming(option, ctx)) return true;
		return false;
	}
	if (def.type === "tuple") {
		for (const item of def.items) if (isTransforming(item, ctx)) return true;
		if (def.rest && isTransforming(def.rest, ctx)) return true;
		return false;
	}
	return false;
}
/**
* Creates a toJSONSchema method for a schema instance.
* This encapsulates the logic of initializing context, processing, extracting defs, and finalizing.
*/
const createToJSONSchemaMethod = (schema, processors = {}) => (params) => {
	const ctx = initializeContext({
		...params,
		processors
	});
	processSchema(schema, ctx);
	extractDefs(ctx, schema);
	return finalize(ctx, schema);
};
const createStandardJSONSchemaMethod = (schema, io, processors = {}) => (params) => {
	const { libraryOptions, target } = params ?? {};
	const ctx = initializeContext({
		...libraryOptions ?? {},
		target,
		io,
		processors
	});
	processSchema(schema, ctx);
	extractDefs(ctx, schema);
	return finalize(ctx, schema);
};
// node_modules/.pnpm/zod@4.6.6/node_modules/zod/v4/core/json-schema-processors.js
const narrowMin = (agg, key, value) => {
	if (agg[key] === void 0 || value > agg[key]) agg[key] = value;
};
const narrowMax = (agg, key, value) => {
	if (agg[key] === void 0 || value < agg[key]) agg[key] = value;
};
const narrowBoth = (agg, value) => {
	narrowMin(agg, "minimum", value);
	narrowMax(agg, "maximum", value);
};
const addDivisor = (agg, value) => {
	agg.multipleOf ?? (agg.multipleOf = []);
	if (!agg.multipleOf.includes(value)) agg.multipleOf.push(value);
};
const addPattern = (agg, pattern) => {
	agg.patterns ?? (agg.patterns = /* @__PURE__ */ new Set());
	agg.patterns.add(pattern);
};
const intersectMime = (agg, mime) => {
	agg.mime = agg.mime ? agg.mime.filter((m) => mime.includes(m)) : [...mime];
};
const setFormat = (agg, format) => {
	agg.format = format;
	if (format.includes("int")) agg.isInt = true;
};
const minContributor = (agg, def) => narrowMin(agg, "minimum", def.minimum);
const maxContributor = (agg, def) => narrowMax(agg, "maximum", def.maximum);
const formatContributor = (ranges) => (agg, def) => {
	setFormat(agg, def.format);
	const [minimum, maximum] = ranges[def.format];
	narrowMin(agg, "minimum", minimum);
	narrowMax(agg, "maximum", maximum);
};
const contributors = {
	greater_than: (agg, def) => narrowMin(agg, def.inclusive ? "minimum" : "exclusiveMinimum", def.value),
	less_than: (agg, def) => narrowMax(agg, def.inclusive ? "maximum" : "exclusiveMaximum", def.value),
	multiple_of: (agg, def) => addDivisor(agg, def.value),
	number_format: formatContributor(NUMBER_FORMAT_RANGES),
	bigint_format: formatContributor(BIGINT_FORMAT_RANGES),
	min_length: minContributor,
	max_length: maxContributor,
	length_equals: (agg, def) => narrowBoth(agg, def.length),
	min_size: minContributor,
	max_size: maxContributor,
	size_equals: (agg, def) => narrowBoth(agg, def.size),
	string_format: (agg, def) => {
		setFormat(agg, def.format);
		if (def.pattern) addPattern(agg, def.pattern);
		if (def.format === "base64" || def.format === "base64url") agg.contentEncoding = def.format;
		if (def.local || def.precision === -1) agg.laxFormat = true;
	},
	mime_type: (agg, def) => intersectMime(agg, def.mime)
};
function aggregateChecks(schema) {
	const agg = {};
	const def = schema._zod.def;
	const list = schema._zod.traits.has("$ZodCheck") ? [schema, ...def.checks ?? []] : def.checks ?? [];
	for (const ch of list) contributors[ch._zod.def.check]?.(agg, ch._zod.def);
	const bag = schema._zod.bag;
	if (bag.minimum !== void 0) narrowMin(agg, "minimum", bag.minimum);
	if (bag.exclusiveMinimum !== void 0) narrowMin(agg, "exclusiveMinimum", bag.exclusiveMinimum);
	if (bag.maximum !== void 0) narrowMax(agg, "maximum", bag.maximum);
	if (bag.exclusiveMaximum !== void 0) narrowMax(agg, "exclusiveMaximum", bag.exclusiveMaximum);
	if (bag.multipleOf !== void 0) addDivisor(agg, bag.multipleOf);
	if (bag.format !== void 0) {
		agg.format ?? (agg.format = bag.format);
		if (bag.format.includes("int")) agg.isInt = true;
	}
	if (bag.mime) intersectMime(agg, bag.mime);
	for (const pattern of bag.patterns ?? []) addPattern(agg, pattern);
	return agg;
}
const formatMap = {
	guid: "uuid",
	url: "uri",
	datetime: "date-time",
	json_string: "json-string",
	regex: ""
};
const exactPatterns = /* @__PURE__ */ new Map([[base64Charset, base64], [base64urlCharset, base64url]]);
const exactPattern = (p) => exactPatterns.get(p) ?? p;
const stringProcessor = (schema, ctx, _json, _params) => {
	const json = _json;
	json.type = "string";
	const { minimum, maximum, format, patterns, contentEncoding, laxFormat } = aggregateChecks(schema);
	if (typeof minimum === "number") json.minLength = minimum;
	if (typeof maximum === "number") json.maxLength = maximum;
	if (format) {
		json.format = formatMap[format] ?? format;
		if (json.format === "") delete json.format;
		if (format === "time" || laxFormat) delete json.format;
	}
	if (contentEncoding) json.contentEncoding = contentEncoding;
	if (patterns && patterns.size > 0) {
		const patternList = [...patterns].map(exactPattern);
		if (patternList.length === 1) json.pattern = patternList[0].source;
		else if (patternList.length > 1) json.allOf = [...patternList.map((regex) => ({
			...ctx.target === "draft-07" || ctx.target === "draft-04" || ctx.target === "openapi-3.0" ? { type: "string" } : {},
			pattern: regex.source
		}))];
	}
};
const numberProcessor = (schema, ctx, _json, params) => {
	const json = _json;
	const { minimum, maximum, multipleOf, exclusiveMaximum, exclusiveMinimum, isInt } = aggregateChecks(schema);
	json.type = isInt ? "integer" : "number";
	const exMin = typeof exclusiveMinimum === "number" && exclusiveMinimum >= (minimum ?? Number.NEGATIVE_INFINITY);
	const exMax = typeof exclusiveMaximum === "number" && exclusiveMaximum <= (maximum ?? Number.POSITIVE_INFINITY);
	const legacy = ctx.target === "draft-04" || ctx.target === "openapi-3.0";
	if (exMin) {
		if (legacy) {
			json.minimum = exclusiveMinimum;
			json.exclusiveMinimum = true;
		} else json.exclusiveMinimum = exclusiveMinimum;
	} else if (typeof minimum === "number") json.minimum = minimum;
	if (exMax) {
		if (legacy) {
			json.maximum = exclusiveMaximum;
			json.exclusiveMaximum = true;
		} else json.exclusiveMaximum = exclusiveMaximum;
	} else if (typeof maximum === "number") json.maximum = maximum;
	if (multipleOf) {
		const divisors = /* @__PURE__ */ new Set();
		for (const divisor of multipleOf) if (Number.isFinite(divisor) && divisor !== 0) divisors.add(Math.abs(divisor));
		else handleUnrepresentable(schema, ctx, json, params, `A multipleOf divisor of ${divisor} cannot be represented in JSON Schema`);
		const [first, ...rest] = divisors;
		if (first !== void 0) json.multipleOf = first;
		if (rest.length) json.allOf = [...json.allOf ?? [], ...rest.map((m) => ({ multipleOf: m }))];
	}
};
const booleanProcessor = (_schema, _ctx, json, _params) => {
	json.type = "boolean";
};
const neverProcessor = (_schema, _ctx, json, _params) => {
	json.not = {};
};
const enumProcessor = (schema, _ctx, json, _params) => {
	const def = schema._zod.def;
	const values = getEnumValues(def.entries);
	if (values.length === 0) {
		json.not = {};
		return;
	}
	if (values.every((v) => typeof v === "number")) json.type = "number";
	if (values.every((v) => typeof v === "string")) json.type = "string";
	json.enum = values;
};
const customProcessor = (schema, ctx, json, params) => {
	handleUnrepresentable(schema, ctx, json, params, "Custom types cannot be represented in JSON Schema");
};
const transformProcessor = (schema, ctx, json, params) => {
	handleUnrepresentable(schema, ctx, json, params, "Transforms cannot be represented in JSON Schema");
};
const arrayProcessor = (schema, ctx, _json, params) => {
	const json = _json;
	const def = schema._zod.def;
	const { minimum, maximum } = aggregateChecks(schema);
	if (typeof minimum === "number") json.minItems = minimum;
	if (typeof maximum === "number") json.maxItems = maximum;
	json.type = "array";
	json.items = processSchema(def.element, ctx, {
		...params,
		path: [...params.path, "items"]
	});
};
function inputOptin(schema) {
	const def = schema._zod.def;
	if (def.type === "pipe" && def.in._zod.traits.has("$ZodTransform")) return inputOptin(def.out);
	if (def.type === "catch") return inputOptin(def.innerType);
	return schema._zod.optin;
}
const objectProcessor = (schema, ctx, _json, params) => {
	const json = _json;
	const def = schema._zod.def;
	const shape = def.shape;
	if (Object.getOwnPropertySymbols(shape).length && handleUnrepresentable(schema, ctx, json, params, "Symbol keys cannot be represented in JSON Schema")) return;
	json.type = "object";
	json.properties = {};
	for (const key in shape) assignProp(json.properties, key, processSchema(shape[key], ctx, {
		...params,
		path: [
			...params.path,
			"properties",
			key
		]
	}));
	const requiredKeys = [];
	for (const key of Object.keys(shape)) {
		const field = def.shape[key];
		if (ctx.io === "input" ? inputOptin(field) === void 0 : field._zod.optout === void 0) requiredKeys.push(key);
	}
	if (requiredKeys.length > 0) json.required = requiredKeys;
	if (def.catchall?._zod.def.type === "never") json.additionalProperties = false;
	else if (!def.catchall) {
		if (ctx.io === "output") json.additionalProperties = false;
	} else if (def.catchall) json.additionalProperties = processSchema(def.catchall, ctx, {
		...params,
		path: [...params.path, "additionalProperties"]
	});
};
const unionProcessor = (schema, ctx, json, params) => {
	const def = schema._zod.def;
	const isExclusive = def.inclusive === false;
	const options = def.options.map((x, i) => processSchema(x, ctx, {
		...params,
		path: [
			...params.path,
			isExclusive ? "oneOf" : "anyOf",
			i
		]
	}));
	if (isExclusive) json.oneOf = options;
	else json.anyOf = options;
};
const intersectionProcessor = (schema, ctx, json, params) => {
	const def = schema._zod.def;
	const a = processSchema(def.left, ctx, {
		...params,
		path: [
			...params.path,
			"allOf",
			0
		]
	});
	const b = processSchema(def.right, ctx, {
		...params,
		path: [
			...params.path,
			"allOf",
			1
		]
	});
	const isSimpleIntersection = (val) => "allOf" in val && Object.keys(val).length === 1;
	const allOf = [...isSimpleIntersection(a) ? a.allOf : [a], ...isSimpleIntersection(b) ? b.allOf : [b]];
	json.allOf = allOf;
	ctx.intersections.push(allOf);
};
const nullableProcessor = (schema, ctx, json, params) => {
	const def = schema._zod.def;
	const inner = processSchema(def.innerType, ctx, params);
	const seen = ctx.seen.get(schema);
	if (ctx.target === "openapi-3.0") {
		seen.ref = def.innerType;
		json.nullable = true;
	} else json.anyOf = [inner, { type: "null" }];
};
const nonoptionalProcessor = (schema, ctx, _json, params) => {
	const def = schema._zod.def;
	processSchema(def.innerType, ctx, params);
	const seen = ctx.seen.get(schema);
	seen.ref = def.innerType;
};
/** Round-trips a default value through JSON so the emitted schema is guaranteed to be valid JSON.
* A BigInt has no reliable encoding, so it goes through `unrepresentable` like any other
* unrepresentable value. Returns a sentinel when the caller must not write a default of its own. */
const UNREPRESENTABLE_DEFAULT = Symbol();
function serializeDefaultValue(value, schema, ctx, json, params) {
	let unrepresentable = false;
	const serialized = JSON.stringify(value, (_, val) => {
		if (typeof val !== "bigint") return val;
		unrepresentable = true;
		return null;
	});
	if (!unrepresentable) return JSON.parse(serialized);
	handleUnrepresentable(schema, ctx, json, params, "BigInt defaults cannot be represented in JSON Schema");
	return UNREPRESENTABLE_DEFAULT;
}
const defaultProcessor = (schema, ctx, json, params) => {
	const def = schema._zod.def;
	processSchema(def.innerType, ctx, params);
	const seen = ctx.seen.get(schema);
	seen.ref = def.innerType;
	const value = serializeDefaultValue(def.defaultValue, schema, ctx, json, params);
	if (value !== UNREPRESENTABLE_DEFAULT) json.default = value;
};
const prefaultProcessor = (schema, ctx, json, params) => {
	const def = schema._zod.def;
	processSchema(def.innerType, ctx, params);
	const seen = ctx.seen.get(schema);
	seen.ref = def.innerType;
	if (ctx.io !== "input") return;
	const value = serializeDefaultValue(def.defaultValue, schema, ctx, json, params);
	if (value !== UNREPRESENTABLE_DEFAULT) json._prefault = value;
};
const catchProcessor = (schema, ctx, json, params) => {
	const def = schema._zod.def;
	processSchema(def.innerType, ctx, params);
	const seen = ctx.seen.get(schema);
	seen.ref = def.innerType;
	let catchValue;
	try {
		catchValue = def.catchValue(void 0);
	} catch {
		handleUnrepresentable(schema, ctx, json, params, "Dynamic catch values are not supported in JSON Schema");
		return;
	}
	json.default = catchValue;
};
const pipeProcessor = (schema, ctx, _json, params) => {
	const def = schema._zod.def;
	const inIsTransform = def.in._zod.traits.has("$ZodTransform");
	const innerType = ctx.io === "input" ? inIsTransform ? def.out : def.in : def.out;
	processSchema(innerType, ctx, params);
	const seen = ctx.seen.get(schema);
	seen.ref = innerType;
};
const readonlyProcessor = (schema, ctx, json, params) => {
	const def = schema._zod.def;
	processSchema(def.innerType, ctx, params);
	const seen = ctx.seen.get(schema);
	seen.ref = def.innerType;
	json.readOnly = true;
};
const optionalProcessor = (schema, ctx, _json, params) => {
	const def = schema._zod.def;
	processSchema(def.innerType, ctx, params);
	const seen = ctx.seen.get(schema);
	seen.ref = def.innerType;
};
// node_modules/.pnpm/zod@4.6.6/node_modules/zod/v4/classic/errors.js
const _installedErrorProtos = /* @__PURE__ */ new WeakSet([Object.prototype, Error.prototype]);
function _lazyMethod(proto, key, make) {
	Object.defineProperty(proto, key, {
		configurable: true,
		enumerable: false,
		get() {
			const value = make(this);
			Object.defineProperty(this, key, {
				value,
				configurable: true,
				writable: true
			});
			return value;
		},
		set(value) {
			Object.defineProperty(this, key, {
				value,
				configurable: true,
				writable: true
			});
		}
	});
}
const initializer = (inst, issues) => {
	$ZodError.init(inst, issues);
	inst.name = "ZodError";
	const proto = Object.getPrototypeOf(inst);
	if (_installedErrorProtos.has(proto)) return;
	_installedErrorProtos.add(proto);
	_lazyMethod(proto, "format", (self) => (mapper) => formatError(self, mapper));
	_lazyMethod(proto, "flatten", (self) => (mapper) => flattenError(self, mapper));
	_lazyMethod(proto, "addIssue", (self) => (issue) => {
		self.issues.push(issue);
		self.message = JSON.stringify(self.issues, jsonStringifyReplacer, 2);
	});
	_lazyMethod(proto, "addIssues", (self) => (issues) => {
		self.issues.push(...issues);
		self.message = JSON.stringify(self.issues, jsonStringifyReplacer, 2);
	});
	Object.defineProperty(proto, "isEmpty", {
		configurable: true,
		enumerable: false,
		get() {
			return this.issues.length === 0;
		}
	});
};
const ZodRealError = /*@__PURE__*/ $constructor("ZodError", initializer, void 0, { Parent: Error });
// node_modules/.pnpm/zod@4.6.6/node_modules/zod/v4/classic/parse.js
const parse = /* @__PURE__ */ _parse(ZodRealError);
const parseAsync = /* @__PURE__ */ _parseAsync(ZodRealError);
const safeParse = /* @__PURE__ */ _safeParse(ZodRealError);
const safeParseAsync = /* @__PURE__ */ _safeParseAsync(ZodRealError);
const encode = /* @__PURE__ */ _encode(ZodRealError);
const decode = /* @__PURE__ */ _decode(ZodRealError);
const encodeAsync = /* @__PURE__ */ _encodeAsync(ZodRealError);
const decodeAsync = /* @__PURE__ */ _decodeAsync(ZodRealError);
const safeEncode = /* @__PURE__ */ _safeEncode(ZodRealError);
const safeDecode = /* @__PURE__ */ _safeDecode(ZodRealError);
const safeEncodeAsync = /* @__PURE__ */ _safeEncodeAsync(ZodRealError);
const safeDecodeAsync = /* @__PURE__ */ _safeDecodeAsync(ZodRealError);
// node_modules/.pnpm/zod@4.6.6/node_modules/zod/v4/classic/schemas.js
function _ensureDefaultLocale() {
	if (!globalConfig.localeError) config(en_default());
}
function _ensureDefaultMemoizer() {
	if (!globalConfig.memoizer) config({ memoizer: memoizer() });
}
const ZodType = /*@__PURE__*/ $constructor("ZodType", (inst, def) => {
	_ensureDefaultLocale();
	$ZodType.init(inst, def);
	inst.def = def;
	inst.type = def.type;
	return inst;
}, {
	check(...chks) {
		const def = this.def;
		return this.clone(mergeDefs(def, { checks: [...def.checks ?? [], ...chks.map((ch) => typeof ch === "function" ? { _zod: {
			check: ch,
			def: { check: "custom" },
			onattach: []
		} } : ch)] }), { parent: true });
	},
	with(...chks) {
		return this.check(...chks);
	},
	clone(def, params) {
		return clone(this, def, params);
	},
	brand() {
		return this;
	},
	register(reg, meta) {
		reg.add(this, meta);
		return this;
	},
	refine(check, params) {
		return this.check(refine(check, params));
	},
	superRefine(refinement, params) {
		return this.check(superRefine(refinement, params));
	},
	overwrite(fn) {
		return this.check(/* @__PURE__ */ _overwrite(fn));
	},
	optional() {
		return optional(this);
	},
	exactOptional() {
		return exactOptional(this);
	},
	nullable() {
		return nullable(this);
	},
	nullish() {
		return optional(nullable(this));
	},
	nonoptional(params) {
		return nonoptional(this, params);
	},
	array() {
		return array(this);
	},
	or(arg) {
		return union([this, arg]);
	},
	and(arg) {
		return intersection(this, arg);
	},
	transform(tx) {
		return pipe(this, transform(tx));
	},
	default(d) {
		return _default(this, d);
	},
	prefault(d) {
		return prefault(this, d);
	},
	catch(params) {
		return _catch(this, params);
	},
	pipe(target) {
		return pipe(this, target);
	},
	readonly() {
		return readonly(this);
	},
	describe(description) {
		const cl = this.clone();
		globalRegistry.add(cl, { description });
		return cl;
	},
	meta(...args) {
		if (args.length === 0) return globalRegistry.get(this);
		const cl = this.clone();
		globalRegistry.add(cl, args[0]);
		return cl;
	},
	isOptional() {
		return this.safeParse(void 0).success;
	},
	isNullable() {
		return this.safeParse(null).success;
	},
	apply(fn, ...args) {
		return args.length === 0 ? fn(this) : fn(this, ...args);
	},
	get "~standard"() {
		return hide(this, "~standard", {
			...standardProps(this),
			jsonSchema: {
				input: createStandardJSONSchemaMethod(this, "input"),
				output: createStandardJSONSchemaMethod(this, "output")
			}
		});
	},
	set "~standard"(value) {
		own(this, "~standard", value);
	},
	parse: function _parse(data, params) {
		return parse(this, data, params, { callee: _parse });
	},
	parseAsync: async function _parseAsync(data, params) {
		return await parseAsync(this, data, params, { callee: _parseAsync });
	},
	safeParse(data, params) {
		return safeParse(this, data, params);
	},
	async safeParseAsync(data, params) {
		return safeParseAsync(this, data, params);
	},
	get spa() {
		return this?.safeParseAsync;
	},
	set spa(value) {
		own(this, "spa", value);
	},
	validate(data, params) {
		return validate(this, data, params);
	},
	validateAsync(data, params) {
		return validateAsync$1(this, data, params);
	},
	encode: function _encode(data, params) {
		return encode(this, data, params, { callee: _encode });
	},
	decode: function _decode(data, params) {
		return decode(this, data, params, { callee: _decode });
	},
	encodeAsync: async function _encodeAsync(data, params) {
		return await encodeAsync(this, data, params, { callee: _encodeAsync });
	},
	decodeAsync: async function _decodeAsync(data, params) {
		return await decodeAsync(this, data, params, { callee: _decodeAsync });
	},
	safeEncode(data, params) {
		return safeEncode(this, data, params);
	},
	safeDecode(data, params) {
		return safeDecode(this, data, params);
	},
	async safeEncodeAsync(data, params) {
		return safeEncodeAsync(this, data, params);
	},
	async safeDecodeAsync(data, params) {
		return safeDecodeAsync(this, data, params);
	},
	toJSONSchema(params) {
		return createToJSONSchemaMethod(this, {})(params);
	},
	get description() {
		return globalRegistry.get(this)?.description;
	},
	get _def() {
		return this._zod.def;
	}
});
/** @internal */
const _ZodString = /*@__PURE__*/ $constructor("_ZodString", (inst, def) => {
	$ZodString.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => stringProcessor(inst, ctx, json, params);
}, /*@__PURE__*/ derived({
	format: (inst) => aggregateChecks(inst).format ?? null,
	minLength: (inst) => aggregateChecks(inst).minimum ?? null,
	maxLength: (inst) => aggregateChecks(inst).maximum ?? null
}, {
	regex(...args) {
		return this.check(/* @__PURE__ */ _regex(...args));
	},
	includes(...args) {
		return this.check(/* @__PURE__ */ _includes(...args));
	},
	startsWith(...args) {
		return this.check(/* @__PURE__ */ _startsWith(...args));
	},
	endsWith(...args) {
		return this.check(/* @__PURE__ */ _endsWith(...args));
	},
	min(...args) {
		return this.check(/* @__PURE__ */ _minLength(...args));
	},
	max(...args) {
		return this.check(/* @__PURE__ */ _maxLength(...args));
	},
	length(...args) {
		return this.check(/* @__PURE__ */ _length(...args));
	},
	nonempty(...args) {
		return this.check(/* @__PURE__ */ _minLength(1, ...args));
	},
	lowercase(params) {
		return this.check(/* @__PURE__ */ _lowercase(params));
	},
	uppercase(params) {
		return this.check(/* @__PURE__ */ _uppercase(params));
	},
	trim() {
		return this.check(/* @__PURE__ */ _trim());
	},
	normalize(...args) {
		return this.check(/* @__PURE__ */ _normalize(...args));
	},
	toLowerCase() {
		return this.check(/* @__PURE__ */ _toLowerCase());
	},
	toUpperCase() {
		return this.check(/* @__PURE__ */ _toUpperCase());
	},
	slugify() {
		return this.check(/* @__PURE__ */ _slugify());
	}
}));
const ZodString = /*@__PURE__*/ $constructor("ZodString", (inst, def) => {
	$ZodString.init(inst, def);
	_ZodString.init(inst, def);
}, {
	email(params) {
		return this.check(/* @__PURE__ */ _email(ZodEmail, params));
	},
	url(params) {
		return this.check(/* @__PURE__ */ _url(ZodURL, params));
	},
	jwt(params) {
		return this.check(/* @__PURE__ */ _jwt(ZodJWT, params));
	},
	emoji(params) {
		return this.check(/* @__PURE__ */ _emoji(ZodEmoji, params));
	},
	guid(params) {
		return this.check(/* @__PURE__ */ _guid(ZodGUID, params));
	},
	uuid(params) {
		return this.check(/* @__PURE__ */ _uuid(ZodUUID, params));
	},
	uuidv4(params) {
		return this.check(/* @__PURE__ */ _uuidv4(ZodUUID, params));
	},
	uuidv6(params) {
		return this.check(/* @__PURE__ */ _uuidv6(ZodUUID, params));
	},
	uuidv7(params) {
		return this.check(/* @__PURE__ */ _uuidv7(ZodUUID, params));
	},
	nanoid(params) {
		return this.check(/* @__PURE__ */ _nanoid(ZodNanoID, params));
	},
	cuid(params) {
		return this.check(/* @__PURE__ */ _cuid(ZodCUID, params));
	},
	cuid2(params) {
		return this.check(/* @__PURE__ */ _cuid2(ZodCUID2, params));
	},
	ulid(params) {
		return this.check(/* @__PURE__ */ _ulid(ZodULID, params));
	},
	base64(params) {
		return this.check(/* @__PURE__ */ _base64(ZodBase64, params));
	},
	base64url(params) {
		return this.check(/* @__PURE__ */ _base64url(ZodBase64URL, params));
	},
	xid(params) {
		return this.check(/* @__PURE__ */ _xid(ZodXID, params));
	},
	ksuid(params) {
		return this.check(/* @__PURE__ */ _ksuid(ZodKSUID, params));
	},
	ipv4(params) {
		return this.check(/* @__PURE__ */ _ipv4(ZodIPv4, params));
	},
	ipv6(params) {
		return this.check(/* @__PURE__ */ _ipv6(ZodIPv6, params));
	},
	cidrv4(params) {
		return this.check(/* @__PURE__ */ _cidrv4(ZodCIDRv4, params));
	},
	cidrv6(params) {
		return this.check(/* @__PURE__ */ _cidrv6(ZodCIDRv6, params));
	},
	e164(params) {
		return this.check(/* @__PURE__ */ _e164(ZodE164, params));
	},
	datetime(params) {
		return this.check(/* @__PURE__ */ _isoDateTime(ZodISODateTime, params));
	},
	date(params) {
		return this.check(/* @__PURE__ */ _isoDate(ZodISODate, params));
	},
	time(params) {
		return this.check(/* @__PURE__ */ _isoTime(ZodISOTime, params));
	},
	duration(params) {
		return this.check(/* @__PURE__ */ _isoDuration(ZodISODuration, params));
	}
});
function string(params) {
	return /* @__PURE__ */ _string(ZodString, params);
}
const ZodStringFormat = /*@__PURE__*/ $constructor("ZodStringFormat", (inst, def) => {
	$ZodStringFormat.init(inst, def);
	_ZodString.init(inst, def);
});
const ZodISODateTime = /*@__PURE__*/ $constructor("ZodISODateTime", (inst, def) => {
	$ZodISODateTime.init(inst, def);
	ZodStringFormat.init(inst, def);
});
const ZodISODate = /*@__PURE__*/ $constructor("ZodISODate", (inst, def) => {
	$ZodISODate.init(inst, def);
	ZodStringFormat.init(inst, def);
});
const ZodISOTime = /*@__PURE__*/ $constructor("ZodISOTime", (inst, def) => {
	$ZodISOTime.init(inst, def);
	ZodStringFormat.init(inst, def);
});
const ZodISODuration = /*@__PURE__*/ $constructor("ZodISODuration", (inst, def) => {
	$ZodISODuration.init(inst, def);
	ZodStringFormat.init(inst, def);
});
const ZodEmail = /*@__PURE__*/ $constructor("ZodEmail", (inst, def) => {
	$ZodEmail.init(inst, def);
	ZodStringFormat.init(inst, def);
});
const ZodGUID = /*@__PURE__*/ $constructor("ZodGUID", (inst, def) => {
	$ZodGUID.init(inst, def);
	ZodStringFormat.init(inst, def);
});
const ZodUUID = /*@__PURE__*/ $constructor("ZodUUID", (inst, def) => {
	$ZodUUID.init(inst, def);
	ZodStringFormat.init(inst, def);
});
const ZodURL = /*@__PURE__*/ $constructor("ZodURL", (inst, def) => {
	$ZodURL.init(inst, def);
	ZodStringFormat.init(inst, def);
});
const ZodEmoji = /*@__PURE__*/ $constructor("ZodEmoji", (inst, def) => {
	$ZodEmoji.init(inst, def);
	ZodStringFormat.init(inst, def);
});
const ZodNanoID = /*@__PURE__*/ $constructor("ZodNanoID", (inst, def) => {
	$ZodNanoID.init(inst, def);
	ZodStringFormat.init(inst, def);
});
/**
* @deprecated CUID v1 is deprecated by its authors due to information leakage
* (timestamps embedded in the id). Use {@link ZodCUID2} instead.
* See https://github.com/paralleldrive/cuid.
*/
const ZodCUID = /*@__PURE__*/ $constructor("ZodCUID", (inst, def) => {
	$ZodCUID.init(inst, def);
	ZodStringFormat.init(inst, def);
});
const ZodCUID2 = /*@__PURE__*/ $constructor("ZodCUID2", (inst, def) => {
	$ZodCUID2.init(inst, def);
	ZodStringFormat.init(inst, def);
});
const ZodULID = /*@__PURE__*/ $constructor("ZodULID", (inst, def) => {
	$ZodULID.init(inst, def);
	ZodStringFormat.init(inst, def);
});
const ZodXID = /*@__PURE__*/ $constructor("ZodXID", (inst, def) => {
	$ZodXID.init(inst, def);
	ZodStringFormat.init(inst, def);
});
const ZodKSUID = /*@__PURE__*/ $constructor("ZodKSUID", (inst, def) => {
	$ZodKSUID.init(inst, def);
	ZodStringFormat.init(inst, def);
});
const ZodIPv4 = /*@__PURE__*/ $constructor("ZodIPv4", (inst, def) => {
	$ZodIPv4.init(inst, def);
	ZodStringFormat.init(inst, def);
});
const ZodIPv6 = /*@__PURE__*/ $constructor("ZodIPv6", (inst, def) => {
	$ZodIPv6.init(inst, def);
	ZodStringFormat.init(inst, def);
});
const ZodCIDRv4 = /*@__PURE__*/ $constructor("ZodCIDRv4", (inst, def) => {
	$ZodCIDRv4.init(inst, def);
	ZodStringFormat.init(inst, def);
});
const ZodCIDRv6 = /*@__PURE__*/ $constructor("ZodCIDRv6", (inst, def) => {
	$ZodCIDRv6.init(inst, def);
	ZodStringFormat.init(inst, def);
});
const ZodBase64 = /*@__PURE__*/ $constructor("ZodBase64", (inst, def) => {
	$ZodBase64.init(inst, def);
	ZodStringFormat.init(inst, def);
});
const ZodBase64URL = /*@__PURE__*/ $constructor("ZodBase64URL", (inst, def) => {
	$ZodBase64URL.init(inst, def);
	ZodStringFormat.init(inst, def);
});
const ZodE164 = /*@__PURE__*/ $constructor("ZodE164", (inst, def) => {
	$ZodE164.init(inst, def);
	ZodStringFormat.init(inst, def);
});
const ZodJWT = /*@__PURE__*/ $constructor("ZodJWT", (inst, def) => {
	$ZodJWT.init(inst, def);
	ZodStringFormat.init(inst, def);
});
const ZodNumber = /*@__PURE__*/ $constructor("ZodNumber", (inst, def) => {
	$ZodNumber.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => numberProcessor(inst, ctx, json, params);
	inst.isFinite = true;
}, /*@__PURE__*/ derived({
	minValue: (inst) => {
		const { minimum, exclusiveMinimum } = aggregateChecks(inst);
		return Math.max(minimum ?? Number.NEGATIVE_INFINITY, exclusiveMinimum ?? Number.NEGATIVE_INFINITY);
	},
	maxValue: (inst) => {
		const { maximum, exclusiveMaximum } = aggregateChecks(inst);
		return Math.min(maximum ?? Number.POSITIVE_INFINITY, exclusiveMaximum ?? Number.POSITIVE_INFINITY);
	},
	isInt: (inst) => {
		const { isInt, multipleOf } = aggregateChecks(inst);
		return !!isInt || !!multipleOf?.some(Number.isSafeInteger);
	},
	format: (inst) => aggregateChecks(inst).format ?? null
}, {
	gt(value, params) {
		return this.check(/* @__PURE__ */ _gt(value, params));
	},
	gte(value, params) {
		return this.check(/* @__PURE__ */ _gte(value, params));
	},
	min(value, params) {
		return this.check(/* @__PURE__ */ _gte(value, params));
	},
	lt(value, params) {
		return this.check(/* @__PURE__ */ _lt(value, params));
	},
	lte(value, params) {
		return this.check(/* @__PURE__ */ _lte(value, params));
	},
	max(value, params) {
		return this.check(/* @__PURE__ */ _lte(value, params));
	},
	int(params) {
		return this.check(int(params));
	},
	safe(params) {
		return this.check(int(params));
	},
	positive(params) {
		return this.check(/* @__PURE__ */ _gt(0, params));
	},
	nonnegative(params) {
		return this.check(/* @__PURE__ */ _gte(0, params));
	},
	negative(params) {
		return this.check(/* @__PURE__ */ _lt(0, params));
	},
	nonpositive(params) {
		return this.check(/* @__PURE__ */ _lte(0, params));
	},
	multipleOf(value, params) {
		return this.check(/* @__PURE__ */ _multipleOf(value, params));
	},
	step(value, params) {
		return this.check(/* @__PURE__ */ _multipleOf(value, params));
	},
	finite() {
		return this;
	}
}));
function number(params) {
	return /* @__PURE__ */ _number(ZodNumber, params);
}
const ZodNumberFormat = /*@__PURE__*/ $constructor("ZodNumberFormat", (inst, def) => {
	$ZodNumberFormat.init(inst, def);
	ZodNumber.init(inst, def);
});
function int(params) {
	return /* @__PURE__ */ _int(ZodNumberFormat, params);
}
const ZodBoolean = /*@__PURE__*/ $constructor("ZodBoolean", (inst, def) => {
	$ZodBoolean.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => booleanProcessor(inst, ctx, json, params);
});
function boolean(params) {
	return /* @__PURE__ */ _boolean(ZodBoolean, params);
}
const ZodUnknown = /*@__PURE__*/ $constructor("ZodUnknown", (inst, def) => {
	$ZodUnknown.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => void 0;
});
function unknown() {
	return /* @__PURE__ */ _unknown(ZodUnknown);
}
const ZodNever = /*@__PURE__*/ $constructor("ZodNever", (inst, def) => {
	$ZodNever.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => neverProcessor(inst, ctx, json, params);
});
function never(params) {
	return /* @__PURE__ */ _never(ZodNever, params);
}
const ZodArray = /*@__PURE__*/ $constructor("ZodArray", (inst, def) => {
	_ensureDefaultMemoizer();
	$ZodArray.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => arrayProcessor(inst, ctx, json, params);
	inst.element = def.element;
}, {
	min(n, params) {
		return this.check(/* @__PURE__ */ _minLength(n, params));
	},
	nonempty(params) {
		return this.check(/* @__PURE__ */ _minLength(1, params));
	},
	max(n, params) {
		return this.check(/* @__PURE__ */ _maxLength(n, params));
	},
	length(n, params) {
		return this.check(/* @__PURE__ */ _length(n, params));
	},
	unwrap() {
		return this.element;
	}
});
function array(element, params) {
	return /* @__PURE__ */ _array(ZodArray, element, params);
}
const ZodObject = /*@__PURE__*/ $constructor("ZodObject", (inst, def) => {
	_ensureDefaultMemoizer();
	$ZodObjectJIT.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => objectProcessor(inst, ctx, json, params);
	installLazyProp(inst, "shape", (self) => self._zod.def.shape, false);
}, {
	keyof() {
		return _enum(Object.keys(this._zod.def.shape));
	},
	catchall(catchall) {
		return this.clone(mergeDefs(this._zod.def, { catchall }));
	},
	passthrough() {
		return this.clone(mergeDefs(this._zod.def, { catchall: unknown() }));
	},
	loose() {
		return this.clone(mergeDefs(this._zod.def, { catchall: unknown() }));
	},
	strict() {
		return this.clone(mergeDefs(this._zod.def, { catchall: never() }));
	},
	strip() {
		return this.clone(mergeDefs(this._zod.def, { catchall: void 0 }));
	},
	extend(incoming) {
		return extend(this, incoming);
	},
	safeExtend(incoming) {
		return safeExtend(this, incoming);
	},
	merge(other) {
		return merge(this, other);
	},
	pick(mask) {
		return pick(this, mask);
	},
	omit(mask) {
		return omit(this, mask);
	},
	partial(...args) {
		return partial(ZodOptional, this, args[0]);
	},
	exactPartial(...args) {
		return partial(ZodExactOptional, this, args[0], "exactPartial");
	},
	required(...args) {
		return required(ZodNonOptional, this, args[0]);
	}
});
function object(shape, params) {
	const def = {
		type: "object",
		shape: shape ?? {},
		...normalizeParams(params)
	};
	return new ZodObject(def);
}
const ZodUnion = /*@__PURE__*/ $constructor("ZodUnion", (inst, def) => {
	$ZodUnion.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => unionProcessor(inst, ctx, json, params);
	inst.options = def.options;
});
function union(options, params) {
	return new ZodUnion({
		type: "union",
		options,
		...normalizeParams(params)
	});
}
const ZodIntersection = /*@__PURE__*/ $constructor("ZodIntersection", (inst, def) => {
	$ZodIntersection.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => intersectionProcessor(inst, ctx, json, params);
});
function intersection(left, right) {
	return new ZodIntersection({
		type: "intersection",
		left,
		right
	});
}
const ZodEnum = /*@__PURE__*/ $constructor("ZodEnum", (inst, def) => {
	$ZodEnum.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => enumProcessor(inst, ctx, json, params);
	inst.enum = def.entries;
	inst.options = [...inst._zod.values];
	const keys = new Set(Object.keys(def.entries));
	inst.extract = (values, params) => {
		const newEntries = {};
		for (const value of values) if (keys.has(value)) newEntries[value] = def.entries[value];
		else throw new Error(`Key ${value} not found in enum`);
		return new ZodEnum({
			...def,
			checks: [],
			...normalizeParams(params),
			entries: newEntries
		});
	};
	inst.exclude = (values, params) => {
		const newEntries = { ...def.entries };
		for (const value of values) if (keys.has(value)) delete newEntries[value];
		else throw new Error(`Key ${value} not found in enum`);
		return new ZodEnum({
			...def,
			checks: [],
			...normalizeParams(params),
			entries: newEntries
		});
	};
});
function _enum(values, params) {
	const entries = Array.isArray(values) ? Object.fromEntries(values.map((v) => [v, v])) : values;
	return new ZodEnum({
		type: "enum",
		entries,
		...normalizeParams(params)
	});
}
const ZodTransform = /*@__PURE__*/ $constructor("ZodTransform", (inst, def) => {
	_ensureDefaultMemoizer();
	$ZodTransform.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => transformProcessor(inst, ctx, json, params);
	inst._zod.parse = (payload, _ctx) => {
		if (_ctx.direction === "backward") throw new $ZodEncodeError(inst.constructor.name);
		payload.addIssue = (issue$1) => {
			if (typeof issue$1 === "string") payload.issues.push(issue(issue$1, payload.value, def));
			else {
				const _issue = issue$1;
				if (_issue.fatal) _issue.continue = false;
				_issue.code ?? (_issue.code = "custom");
				if (!("input" in _issue)) _issue.input = payload.value;
				_issue.inst ?? (_issue.inst = inst);
				payload.issues.push(issue(_issue));
			}
		};
		const output = def.transform(payload.value, payload);
		if (output instanceof Promise) return output.then((output) => {
			payload.value = output;
			return payload;
		});
		payload.value = output;
		return payload;
	};
});
function transform(fn) {
	return new ZodTransform({
		type: "transform",
		transform: fn
	});
}
const ZodOptional = /*@__PURE__*/ $constructor("ZodOptional", (inst, def) => {
	$ZodOptional.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => optionalProcessor(inst, ctx, json, params);
	inst.unwrap = () => inst._zod.def.innerType;
});
function optional(innerType) {
	return new ZodOptional({
		type: "optional",
		innerType
	});
}
const ZodExactOptional = /*@__PURE__*/ $constructor("ZodExactOptional", (inst, def) => {
	$ZodExactOptional.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => optionalProcessor(inst, ctx, json, params);
	inst.unwrap = () => inst._zod.def.innerType;
});
function exactOptional(innerType) {
	return new ZodExactOptional({
		type: "optional",
		innerType
	});
}
const ZodNullable = /*@__PURE__*/ $constructor("ZodNullable", (inst, def) => {
	$ZodNullable.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => nullableProcessor(inst, ctx, json, params);
	inst.unwrap = () => inst._zod.def.innerType;
});
function nullable(innerType) {
	return new ZodNullable({
		type: "nullable",
		innerType
	});
}
const ZodDefault = /*@__PURE__*/ $constructor("ZodDefault", (inst, def) => {
	$ZodDefault.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => defaultProcessor(inst, ctx, json, params);
	inst.unwrap = () => inst._zod.def.innerType;
	inst.removeDefault = inst.unwrap;
});
function _default(innerType, defaultValue) {
	return new ZodDefault({
		type: "default",
		innerType,
		get defaultValue() {
			return typeof defaultValue === "function" ? defaultValue() : shallowClone(defaultValue);
		}
	});
}
const ZodPrefault = /*@__PURE__*/ $constructor("ZodPrefault", (inst, def) => {
	$ZodPrefault.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => prefaultProcessor(inst, ctx, json, params);
	inst.unwrap = () => inst._zod.def.innerType;
});
function prefault(innerType, defaultValue) {
	return new ZodPrefault({
		type: "prefault",
		innerType,
		get defaultValue() {
			return typeof defaultValue === "function" ? defaultValue() : shallowClone(defaultValue);
		}
	});
}
const ZodNonOptional = /*@__PURE__*/ $constructor("ZodNonOptional", (inst, def) => {
	$ZodNonOptional.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => nonoptionalProcessor(inst, ctx, json, params);
	inst.unwrap = () => inst._zod.def.innerType;
});
function nonoptional(innerType, params) {
	return new ZodNonOptional({
		type: "nonoptional",
		innerType,
		...normalizeParams(params)
	});
}
const ZodCatch = /*@__PURE__*/ $constructor("ZodCatch", (inst, def) => {
	$ZodCatch.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => catchProcessor(inst, ctx, json, params);
	inst.unwrap = () => inst._zod.def.innerType;
	inst.removeCatch = inst.unwrap;
});
function _catch(innerType, catchValue) {
	return new ZodCatch({
		type: "catch",
		innerType,
		catchValue: typeof catchValue === "function" ? catchValue : constantCatch(catchValue)
	});
}
const ZodPipe = /*@__PURE__*/ $constructor("ZodPipe", (inst, def) => {
	$ZodPipe.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => pipeProcessor(inst, ctx, json, params);
	inst.in = def.in;
	inst.out = def.out;
});
function pipe(in_, out) {
	return new ZodPipe({
		type: "pipe",
		in: in_,
		out
	});
}
const ZodReadonly = /*@__PURE__*/ $constructor("ZodReadonly", (inst, def) => {
	$ZodReadonly.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => readonlyProcessor(inst, ctx, json, params);
	inst.unwrap = () => inst._zod.def.innerType;
});
function readonly(innerType) {
	return new ZodReadonly({
		type: "readonly",
		innerType
	});
}
const ZodCustom = /*@__PURE__*/ $constructor("ZodCustom", (inst, def) => {
	$ZodCustom.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => customProcessor(inst, ctx, json, params);
});
function refine(fn, _params = {}) {
	return /* @__PURE__ */ _refine(ZodCustom, fn, _params);
}
function superRefine(fn, params) {
	return /* @__PURE__ */ _superRefine(fn, params);
}
// src/text.ts
/**
* Shared text utilities for the quality modules: tokenization, term
* frequencies, and n-gram windows. Pure and deterministic — every scoring
* module builds on this vocabulary.
* @module dsh-library/text
*/
/**
* Normalize prose for scoring: lowercase and collapse whitespace.
* Does NOT strip punctuation (token boundaries still cut on it).
* @param text - input text.
* @returns the normalized text.
*/
function normalize(text) {
	return text.toLowerCase().replace(/\s+/gu, " ").trim();
}
/**
* Tokenize into lowercase word tokens. ASCII words keep their boundaries;
* every other run of letters counts as one token so CJK text still scores.
* @param text - input text.
* @returns the token list.
*/
function tokenize(text) {
	const tokens = [];
	for (const match of normalize(text).matchAll(/[a-z0-9]+|[\u00c0-\uffff]+/giu)) tokens.push(match[0]);
	return tokens;
}
/**
* CJK-aware scoring tokenization: like {@link tokenize}, but every CJK run
* contributes its unigrams plus its adjacent bigrams, so a query and a
* document overlap on sub-phrases instead of only on identical whole runs.
* @param text - input text.
* @returns the expanded token list.
*/
function cjkTokenize(text) {
	const tokens = [];
	for (const match of normalize(text).matchAll(/[a-z0-9]+|[\u00c0-\uffff]+/giu)) {
		const run = match[0];
		if (/^[\u4e00-\u9fff]+$/u.test(run)) {
			for (const char of run) tokens.push(char);
			for (let index = 0; index < run.length - 1; index += 1) tokens.push(run.slice(index, index + 2));
		} else {
			tokens.push(run);
			if (run.length >= 6 && /[\u0400-\u04ff\u0370-\u03ff]/u.test(run)) for (let length = 3; length <= 5; length += 1) tokens.push(run.slice(0, length));
		}
	}
	return tokens;
}
/**
* Term-frequency map of a token list: token → occurrence count.
* @param tokens - the token list.
* @returns the frequency map (plain object, no prototype).
*/
function termFrequenciesOf(tokens) {
	const frequencies = Object.create(null);
	for (const token of tokens) frequencies[token] = (frequencies[token] ?? 0) + 1;
	return frequencies;
}
/**
* Term-frequency map of one text: token → occurrence count.
* @param text - input text.
* @returns the frequency map (plain object, no prototype).
*/
function termFrequencies(text) {
	return termFrequenciesOf(tokenize(text));
}
/**
* Character n-grams of a normalized text, for the built-in hash embedder.
* A space-padded form adds leading/trailing boundary markers so prefixes and
* suffixes still contribute.
* @param text - input text.
* @param n - n-gram width.
* @returns the n-gram array.
*/
function charNGrams(text, n) {
	const padded = ` ${normalize(text)} `;
	if (padded.length <= n) return [padded];
	const grams = [];
	for (let index = 0; index <= padded.length - n; index += 1) grams.push(padded.slice(index, index + n));
	return grams;
}
/**
* Token n-grams of a tokenized text (the purge signature vocabulary).
* @param tokens - token list from {@link tokenize}.
* @param n - n-gram width.
* @returns n-gram tokens joined by spaces, deduplicated.
*/
function tokenNGrams(tokens, n) {
	if (tokens.length === 0) return [];
	const grams = [];
	const end = Math.max(tokens.length - n + 1, 1);
	for (let index = 0; index < end; index += 1) grams.push(tokens.slice(index, Math.min(index + n, tokens.length)).join(" "));
	return [...new Set(grams)];
}
/**
* FNV-1a 32-bit string hash — the deterministic bucket of the hash embedder.
* @param text - string to hash.
* @returns an unsigned 32-bit integer.
*/
function fnv1a(text) {
	let hash = 2166136261;
	for (let index = 0; index < text.length; index += 1) {
		hash ^= text.charCodeAt(index);
		hash = Math.imul(hash, 16777619);
	}
	return hash >>> 0;
}
/**
* Replace ASCII control characters (including newlines/tabs) in user-facing
* inline text with a space so a document name cannot break the line structure
* of a model-visible page.
* @param value - raw text.
* @param replacement - character used for every control code (default space).
* @returns the text with control characters replaced.
*/
function stripControlChars(value, replacement = " ") {
	let out = "";
	for (const char of value) {
		const code = char.codePointAt(0) ?? 0;
		out += code < 32 || code === 127 ? replacement : char;
	}
	return out;
}
// src/config.ts
/**
* Config schema and resolution for `dsh-library`. Every tunable is a
* validated {@link Config} field changeable from cordis.yml (no hardcoded
* tunables); `resolveConfig` is the explicit resolution step that fails loud
* on out-of-range values and invalid embedder commands.
* @module dsh-library/config
*/
/** Library names: safe as domain keys and shown verbatim to the model. */
const LIBRARY_NAME = /^[a-z0-9][a-z0-9-]{0,63}$/;
/** Files larger than this are rejected with a clear error instead of being truncated. */
const DEFAULT_MAX_FILE_BYTES = 5242880;
/** Largest chunk count embedded synchronously by `library_add`; larger documents auto-background. */
const DEFAULT_MAX_SYNC_CHUNKS = 360;
/** Absolute safety bound on one stored chunk (chunkSize must stay below it). */
const MAX_CHUNK_CHARS = 4e3;
/** Hash-embedding dimensionality used by the zero-download local embedder. */
const DEFAULT_OPENAI_BASE_URL = "https://api.openai.com/v1";
const DEFAULT_OPENAI_MODEL = "text-embedding-3-small";
const DEFAULT_OPENAI_KEY_ENV = "OPENAI_API_KEY";
/** Local Ollama base URL (zero cloud — only this localhost endpoint is ever contacted). */
const DEFAULT_OLLAMA_URL = "http://127.0.0.1:11434";
/** Default Ollama embedding model. */
const DEFAULT_OLLAMA_MODEL = "nomic-embed-text";
/** Embedder subprocess budget. */
const DEFAULT_EMBEDDING_TIMEOUT_MS = 3e4;
const DEFAULT_EMBEDDING_GRACE_MS = 1e3;
const DEFAULT_EMBEDDING_MAX_OUTPUT_BYTES = 1048576;
const DEFAULT_SEARCH_HYBRID_WEIGHT = .6;
const DEFAULT_SEARCH_MIN_RELEVANCE = .15;
const DEFAULT_SEARCH_DIVERSITY_LAMBDA = .5;
const DEFAULT_SEARCH_MAX_RESULT_CHARS = 16e3;
/** Injection defaults. */
const DEFAULT_INJECT_MAX_CHARS = 12e3;
const DEFAULT_CITATION_MIN_SEMANTIC = .1;
/** Schemastery schema: the loader validates and fills defaults before `apply`. */
const Config = z.object({
	chunkSize: z.number().default(900),
	chunkOverlap: z.number().default(120),
	maxFileBytes: z.number().default(DEFAULT_MAX_FILE_BYTES),
	maxSyncChunks: z.number().default(360),
	embedding: z.object({
		preset: z.union([
			z.const("hash"),
			z.const("ollama"),
			z.const("openai"),
			z.const("custom")
		]).default("custom"),
		dims: z.number(),
		provider: z.union([
			z.const("hash"),
			z.const("command"),
			z.const("ollama"),
			z.const("openai")
		]),
		command: z.string(),
		ollamaUrl: z.string().default(DEFAULT_OLLAMA_URL),
		ollamaModel: z.string().default(DEFAULT_OLLAMA_MODEL),
		openaiBaseUrl: z.string().default(DEFAULT_OPENAI_BASE_URL),
		openaiModel: z.string().default(DEFAULT_OPENAI_MODEL),
		openaiApiKeyEnv: z.string().default(DEFAULT_OPENAI_KEY_ENV),
		timeoutMs: z.number().default(DEFAULT_EMBEDDING_TIMEOUT_MS),
		graceMs: z.number().default(DEFAULT_EMBEDDING_GRACE_MS),
		maxOutputBytes: z.number().default(DEFAULT_EMBEDDING_MAX_OUTPUT_BYTES),
		maxBatchItems: z.number().default(64)
	}).default({
		preset: "custom",
		dims: 256,
		provider: "hash",
		command: "",
		ollamaUrl: DEFAULT_OLLAMA_URL,
		ollamaModel: DEFAULT_OLLAMA_MODEL,
		openaiBaseUrl: DEFAULT_OPENAI_BASE_URL,
		openaiModel: DEFAULT_OPENAI_MODEL,
		openaiApiKeyEnv: DEFAULT_OPENAI_KEY_ENV,
		timeoutMs: DEFAULT_EMBEDDING_TIMEOUT_MS,
		graceMs: DEFAULT_EMBEDDING_GRACE_MS,
		maxOutputBytes: DEFAULT_EMBEDDING_MAX_OUTPUT_BYTES,
		maxBatchItems: 64
	}),
	search: z.object({
		topK: z.number().default(8),
		fusion: z.union([z.const("rrf"), z.const("weighted")]).default("rrf"),
		hybridWeight: z.number().default(DEFAULT_SEARCH_HYBRID_WEIGHT),
		minRelevance: z.number().default(DEFAULT_SEARCH_MIN_RELEVANCE),
		diversityLambda: z.number().default(DEFAULT_SEARCH_DIVERSITY_LAMBDA),
		lostMiddleHead: z.number().default(1),
		lostMiddleTail: z.number().default(1),
		maxResultChars: z.number().default(DEFAULT_SEARCH_MAX_RESULT_CHARS)
	}).default({
		topK: 8,
		fusion: "rrf",
		hybridWeight: DEFAULT_SEARCH_HYBRID_WEIGHT,
		minRelevance: DEFAULT_SEARCH_MIN_RELEVANCE,
		diversityLambda: DEFAULT_SEARCH_DIVERSITY_LAMBDA,
		lostMiddleHead: 1,
		lostMiddleTail: 1,
		maxResultChars: DEFAULT_SEARCH_MAX_RESULT_CHARS
	}),
	injection: z.object({
		enabled: z.boolean().default(true),
		maxChars: z.number().default(DEFAULT_INJECT_MAX_CHARS)
	}).default({
		enabled: true,
		maxChars: DEFAULT_INJECT_MAX_CHARS
	}),
	citation: z.object({
		windowChars: z.number().default(150),
		minScore: z.number().default(40),
		minSemantic: z.number().default(DEFAULT_CITATION_MIN_SEMANTIC)
	}).default({
		windowChars: 150,
		minScore: 40,
		minSemantic: DEFAULT_CITATION_MIN_SEMANTIC
	}),
	purge: z.object({
		signatureLength: z.number().default(4),
		maxProbes: z.number().default(24)
	}).default({
		signatureLength: 4,
		maxProbes: 24
	}),
	diagnose: z.object({
		maxDuplicatePairs: z.number().default(24),
		sampleCap: z.number().default(200),
		positionBins: z.number().default(5)
	}).default({
		maxDuplicatePairs: 24,
		sampleCap: 200,
		positionBins: 5
	}),
	libraryDescriptions: z.dict(z.string()).default({})
});
/** Reject a non-positive or non-integer count with the owning key name. */
function assertPositiveInteger(name, value) {
	if (!Number.isSafeInteger(value) || value <= 0) throw new TypeError(`dsh-library: ${name} must be a positive safe integer, got ${String(value)}`);
}
/** Reject a non-finite number with the owning key name. */
function assertFinite(name, value) {
	if (!Number.isFinite(value)) throw new TypeError(`dsh-library: ${name} must be finite, got ${String(value)}`);
}
/**
* Validate raw values and compile the resolved config. Defaults are applied
* HERE — the explicit resolution step — so a partially-specified config from
* a direct `ctx.plugin` mount behaves like the loader-filled one.
* @param config - raw (possibly partial) plugin config.
* @returns the fully resolved config.
* @throws TypeError on non-positive caps, an oversized chunk window, or an
*   embedder command without an executable part (misconfiguration fails loud).
*/
function resolveConfig(config = {}) {
	assertPositiveInteger("chunkSize", config.chunkSize ?? 900);
	assertPositiveInteger("chunkOverlap", config.chunkOverlap ?? 120);
	assertPositiveInteger("maxFileBytes", config.maxFileBytes ?? 5242880);
	assertPositiveInteger("maxSyncChunks", config.maxSyncChunks ?? 360);
	const chunkSize = config.chunkSize ?? 900;
	const chunkOverlap = config.chunkOverlap ?? 120;
	if (chunkSize > 4e3) throw new TypeError(`dsh-library: chunkSize must not exceed ${MAX_CHUNK_CHARS}, got ${chunkSize}`);
	if (chunkOverlap >= chunkSize) throw new TypeError(`dsh-library: chunkOverlap (${chunkOverlap}) must be smaller than chunkSize (${chunkSize})`);
	const embedding = config.embedding ?? {};
	const preset = embedding.preset ?? "custom";
	for (const [name, value] of [
		["embedding.timeoutMs", embedding.timeoutMs ?? 3e4],
		["embedding.graceMs", embedding.graceMs ?? 1e3],
		["embedding.maxOutputBytes", embedding.maxOutputBytes ?? 1048576],
		["embedding.maxBatchItems", embedding.maxBatchItems ?? 64]
	]) assertPositiveInteger(name, value);
	const rawCommand = embedding.command;
	const command = rawCommand === void 0 || rawCommand.trim().length === 0 ? void 0 : rawCommand.trim();
	const presetProvider = preset === "hash" ? "hash" : preset === "ollama" ? "ollama" : preset === "openai" ? "openai" : void 0;
	const rawProvider = embedding.provider ?? presetProvider;
	let provider;
	if (command !== void 0) provider = "command";
	else if (rawProvider === void 0 || rawProvider === "hash") provider = "hash";
	else if (rawProvider === "command") throw new TypeError("dsh-library: embedding.provider=command requires embedding.command to be set");
	else if (rawProvider === "ollama") provider = "ollama";
	else if (rawProvider === "openai") provider = "openai";
	else throw new TypeError(`dsh-library: embedding.provider must be hash|command|ollama|openai, got ${JSON.stringify(rawProvider)}`);
	const dims = embedding.dims ?? (provider === "openai" ? 1536 : 256);
	if (!Number.isSafeInteger(dims) || dims < 8) throw new TypeError(`dsh-library: embedding.dims must be an integer ≥ 8, got ${String(dims)}`);
	const ollamaUrl = (embedding.ollamaUrl ?? "http://127.0.0.1:11434").trim();
	const ollamaModel = (embedding.ollamaModel ?? "nomic-embed-text").trim();
	if (provider === "ollama") {
		if (ollamaUrl.length === 0) throw new TypeError("dsh-library: embedding.ollamaUrl must be a non-empty URL when provider=ollama");
		if (ollamaModel.length === 0) throw new TypeError("dsh-library: embedding.ollamaModel must be a non-empty model name when provider=ollama");
	}
	const openaiBaseUrl = (embedding.openaiBaseUrl ?? "https://api.openai.com/v1").trim().replace(/\/+$/u, "");
	const openaiModel = (embedding.openaiModel ?? "text-embedding-3-small").trim();
	const openaiApiKeyEnv = (embedding.openaiApiKeyEnv ?? "OPENAI_API_KEY").trim();
	if (provider === "openai") {
		if (!/^https?:\/\//u.test(openaiBaseUrl)) throw new TypeError("dsh-library: embedding.openaiBaseUrl must be an http(s) URL when provider=openai");
		if (openaiModel.length === 0) throw new TypeError("dsh-library: embedding.openaiModel must be a non-empty model name when provider=openai");
		if (openaiApiKeyEnv.length === 0) throw new TypeError("dsh-library: embedding.openaiApiKeyEnv must name an environment variable when provider=openai");
	}
	const search = config.search ?? {};
	const fusion = search.fusion ?? "rrf";
	if (fusion !== "rrf" && fusion !== "weighted") throw new TypeError(`dsh-library: search.fusion must be rrf|weighted, got ${JSON.stringify(fusion)}`);
	const topK = search.topK ?? 8;
	assertPositiveInteger("search.topK", topK);
	for (const [name, value] of [
		["search.hybridWeight", search.hybridWeight ?? .6],
		["search.minRelevance", search.minRelevance ?? .15],
		["search.diversityLambda", search.diversityLambda ?? .5],
		["search.maxResultChars", search.maxResultChars ?? 16e3]
	]) assertFinite(name, value);
	const hybridWeight = search.hybridWeight ?? .6;
	if (hybridWeight < 0 || hybridWeight > 1) throw new TypeError(`dsh-library: search.hybridWeight must be within 0..1, got ${hybridWeight}`);
	const minRelevance = search.minRelevance ?? .15;
	if (minRelevance < 0 || minRelevance > 1) throw new TypeError(`dsh-library: search.minRelevance must be within 0..1, got ${minRelevance}`);
	const diversityLambda = search.diversityLambda ?? .5;
	if (diversityLambda < 0 || diversityLambda > 1) throw new TypeError(`dsh-library: search.diversityLambda must be within 0..1, got ${diversityLambda}`);
	const mmrPoolSize = search.mmrPoolSize ?? 96;
	if (!Number.isSafeInteger(mmrPoolSize) || mmrPoolSize < 1 || mmrPoolSize > 500) throw new TypeError(`dsh-library: search.mmrPoolSize must be an integer within 1..500, got ${String(search.mmrPoolSize)}`);
	const lostMiddleHead = search.lostMiddleHead ?? 1;
	const lostMiddleTail = search.lostMiddleTail ?? 1;
	if (!Number.isSafeInteger(lostMiddleHead) || lostMiddleHead < 0 || !Number.isSafeInteger(lostMiddleTail) || lostMiddleTail < 0 || lostMiddleHead + lostMiddleTail > topK) throw new TypeError(`dsh-library: search.lostMiddleHead + search.lostMiddleTail (${lostMiddleHead} + ${lostMiddleTail}) must not exceed search.topK (${topK})`);
	const injection = config.injection ?? {};
	assertPositiveInteger("injection.maxChars", injection.maxChars ?? 12e3);
	const citation = config.citation ?? {};
	assertPositiveInteger("citation.windowChars", citation.windowChars ?? 150);
	const minScore = citation.minScore ?? 40;
	if (!Number.isFinite(minScore) || minScore < 0 || minScore > 100) throw new TypeError(`dsh-library: citation.minScore must be within 0..100, got ${String(minScore)}`);
	const minSemantic = citation.minSemantic ?? .1;
	if (!Number.isFinite(minSemantic) || minSemantic < 0 || minSemantic > 1) throw new TypeError(`dsh-library: citation.minSemantic must be within 0..1, got ${String(minSemantic)}`);
	const purge = config.purge ?? {};
	assertPositiveInteger("purge.signatureLength", purge.signatureLength ?? 4);
	assertPositiveInteger("purge.maxProbes", purge.maxProbes ?? 24);
	const diagnose = config.diagnose ?? {};
	assertPositiveInteger("diagnose.maxDuplicatePairs", diagnose.maxDuplicatePairs ?? 24);
	assertPositiveInteger("diagnose.sampleCap", diagnose.sampleCap ?? 200);
	const positionBins = diagnose.positionBins ?? 5;
	if (!Number.isSafeInteger(positionBins) || positionBins < 2) throw new TypeError(`dsh-library: diagnose.positionBins must be an integer ≥ 2, got ${String(positionBins)}`);
	const libraryDescriptions = {};
	for (const [library, description] of Object.entries(config.libraryDescriptions ?? {})) {
		if (!LIBRARY_NAME.test(library)) throw new TypeError(`dsh-library: libraryDescriptions keys must be library names, got ${JSON.stringify(library)}`);
		if (typeof description !== "string") throw new TypeError(`dsh-library: libraryDescriptions[${JSON.stringify(library)}] must be a string`);
		libraryDescriptions[library] = stripControlChars(description).trim();
	}
	return {
		chunkSize,
		chunkOverlap,
		maxFileBytes: config.maxFileBytes ?? 5242880,
		maxSyncChunks: config.maxSyncChunks ?? 360,
		embedding: {
			preset,
			dims,
			provider,
			command: command === void 0 ? void 0 : command.trim(),
			ollamaUrl,
			ollamaModel,
			openaiBaseUrl,
			openaiModel,
			openaiApiKeyEnv,
			timeoutMs: embedding.timeoutMs ?? 3e4,
			graceMs: embedding.graceMs ?? 1e3,
			maxOutputBytes: embedding.maxOutputBytes ?? 1048576,
			maxBatchItems: embedding.maxBatchItems ?? 64
		},
		search: {
			topK,
			fusion,
			hybridWeight,
			minRelevance,
			diversityLambda,
			mmrPoolSize,
			lostMiddleHead,
			lostMiddleTail,
			maxResultChars: search.maxResultChars ?? 16e3
		},
		injection: {
			enabled: injection.enabled ?? true,
			maxChars: injection.maxChars ?? 12e3
		},
		citation: {
			windowChars: citation.windowChars ?? 150,
			minScore,
			minSemantic
		},
		purge: {
			signatureLength: purge.signatureLength ?? 4,
			maxProbes: purge.maxProbes ?? 24
		},
		diagnose: {
			maxDuplicatePairs: diagnose.maxDuplicatePairs ?? 24,
			sampleCap: diagnose.sampleCap ?? 200,
			positionBins
		},
		libraryDescriptions
	};
}
// src/batch.ts
/**
* Write one ordered batch of records through the best write path the mounted
* host offers.
* @param table - declared table handle.
* @param entries - `[key, record]` pairs in write order.
* @returns the path taken; `bulk` means the host applied the batch in one call.
*/
async function putMany(table, entries) {
	if (entries.length === 0) return "empty";
	const bulk = table.putMany;
	if (typeof bulk === "function") {
		await bulk.call(table, entries);
		return "bulk";
	}
	for (const [key, value] of entries) await table.put(key, value);
	return "sequential";
}
// src/embedding.ts
/**
* Embed one text with the built-in hash embedder. Each word token and each
* character tri-gram hashes (FNV-1a) to a signed bucket: the index is the
* hash modulo `dims` and the sign is the hash's high bit. The result is
* L2-normalized so cosine similarity is a dot product.
* @param text - input text.
* @param dims - vector dimensionality (≥ 1).
* @returns the normalized embedding as a plain number array.
*/
function embedHash(text, dims) {
	const vector = new Float64Array(dims);
	const features = [...tokenize(text), ...charNGrams(text, 3)];
	for (const feature of features) {
		const hash = fnv1a(feature);
		const index = hash % dims;
		const sign = (hash & 2147483648) === 0 ? 1 : -1;
		vector[index] = vector[index] + sign;
	}
	return normalizeVector(vector);
}
/** L2-normalize a vector in place; a zero vector stays zero. */
function normalizeVector(vector) {
	let squared = 0;
	for (const value of vector) squared += value * value;
	const norm = Math.sqrt(squared);
	const result = new Array(vector.length);
	for (let index = 0; index < vector.length; index += 1) result[index] = norm === 0 ? 0 : vector[index] / norm;
	return result;
}
/**
* Cosine similarity of two equal-length vectors (already-normalized vectors
* make this a plain dot product, but the function normalizes anyway).
* @param a - first vector.
* @param b - second vector.
* @returns similarity within 0..1 for non-negative-input vectors.
*/
function cosine(a, b) {
	if (a.length !== b.length) throw new TypeError(`vector dimension mismatch: ${a.length} vs ${b.length}`);
	let dot = 0;
	let normA = 0;
	let normB = 0;
	for (let index = 0; index < a.length; index += 1) {
		dot += a[index] * b[index];
		normA += a[index] * a[index];
		normB += b[index] * b[index];
	}
	if (normA === 0 || normB === 0) return 0;
	return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}
/** Parse one embedder stdout line into an index/vector pair, or null when malformed. */
function parseEmbeddingLine(line, dims) {
	const trimmed = line.trim();
	if (trimmed.length === 0) return null;
	try {
		const parsed = JSON.parse(trimmed);
		if (typeof parsed !== "object" || parsed === null) return null;
		const record = parsed;
		if (typeof record["index"] !== "number" || !Array.isArray(record["vector"])) return null;
		const vector = record["vector"];
		if (vector.length !== dims || vector.some((value) => typeof value !== "number" || !Number.isFinite(value))) return null;
		return {
			index: record["index"],
			vector: normalizeVector(Float64Array.from(vector))
		};
	} catch {
		return null;
	}
}
/**
* Run the configured external embedder command once over a text batch.
* The protocol is JSON lines both ways: each stdin line is
* `{"index": <n>, "text": "..."}` and each stdout line is
* `{"index": <n>, "vector": [<number>, ...]}`. Every requested index must be
* answered exactly once or the call fails closed (misconfiguration must
* surface, not silently degrade retrieval).
* @param subprocess - the mounted `ctx.subprocess` service.
* @param argv - the configured command line split into argv (argv[0] = program).
* @param cwd - working directory for the child.
* @param texts - the texts to embed, in index order.
* @param dims - expected vector dimensionality.
* @param caps - timeout, grace, and output caps.
* @returns embeddings in the same order as {@link texts}.
* @throws Error on spawn failure, non-zero exit, or an incomplete/oversized answer.
*/
async function embedWithCommand(subprocess, argv, cwd, texts, dims, caps) {
	validateEmbedderCommand(argv);
	const payload = texts.map((text, index) => JSON.stringify({
		index,
		text
	})).join("\n");
	const abort = AbortSignal.timeout(caps.timeoutMs);
	const spec = {
		argv,
		cwd,
		stdio: {
			stdin: { data: `${payload}\n` },
			stdout: { maxBytes: caps.maxOutputBytes },
			stderr: { maxBytes: caps.maxOutputBytes }
		},
		graceMs: caps.graceMs,
		signal: abort
	};
	const handle = subprocess.spawn(spec);
	const outcome = await handle.done;
	if (outcome.exitCode !== 0 || outcome.signal !== null) throw new Error(`dsh-library: embedder command exited abnormally (exit ${String(outcome.exitCode)}, signal ${String(outcome.signal)})`);
	const stdout = handle.collected.stdout;
	if (stdout === void 0) throw new Error("dsh-library: embedder stdout was not collected");
	const read = stdout.readFrom(0);
	if (read.lossy) throw new Error("dsh-library: embedder output exceeded the configured cap");
	const answers = /* @__PURE__ */ new Map();
	let malformed = 0;
	for (const line of read.text.split("\n")) {
		const parsed = parseEmbeddingLine(line, dims);
		if (parsed === null) {
			malformed += 1;
			continue;
		}
		answers.set(parsed.index, parsed.vector);
	}
	const missing = texts.map((_, index) => index).filter((index) => !answers.has(index));
	if (missing.length > 0 || answers.size !== texts.length) throw new Error(`dsh-library: embedder answered ${answers.size} of ${texts.length} indices` + (missing.length > 0 ? `; missing: ${missing.slice(0, 8).join(", ")}${missing.length > 8 ? "…" : ""}` : "") + (malformed > 0 ? `; ${malformed} malformed line(s)` : ""));
	return texts.map((_, index) => answers.get(index));
}
/** Shell binaries blocked by default for external embedder commands. */
const BLOCKED_SHELL_EXECUTABLES = /* @__PURE__ */ new Set([
	"sh",
	"bash",
	"zsh",
	"dash",
	"ksh",
	"csh",
	"fish",
	"cmd",
	"cmd.exe",
	"powershell",
	"powershell.exe",
	"pwsh",
	"pwsh.exe"
]);
/** Shell metacharacters forbidden in embedder argv tokens. */
const SHELL_METACHAR_RE = /[;&|`$<>\r\n]/u;
/**
* Validate an external embedder argv against shell-injection / raw-shell
* execution and an optional executable basename allowlist.
*/
function validateEmbedderCommand(argv, allowlist) {
	if (argv.length === 0 || argv[0].trim() === "") throw new Error("dsh-library: embedder command must not be empty");
	for (const token of argv) if (SHELL_METACHAR_RE.test(token)) throw new Error(`dsh-library: embedder command contains forbidden shell metacharacter in ${JSON.stringify(token)}`);
	const rawBin = argv[0];
	const base = rawBin.split(/[\\/]/u).pop()?.toLowerCase() ?? "";
	if (allowlist !== void 0 && allowlist.length > 0) {
		const allowed = new Set(allowlist.map((item) => item.trim().toLowerCase()));
		if (!allowed.has(base) && !allowed.has(rawBin.toLowerCase())) throw new Error(`dsh-library: embedder executable ${JSON.stringify(base)} is not in allowlist`);
		return;
	}
	if (BLOCKED_SHELL_EXECUTABLES.has(base)) throw new Error(`dsh-library: raw shell executable ${JSON.stringify(base)} is blocked for embedder command`);
}
function checkEmbeddingDrift(storedModelId, storedDims, activeModelId, activeDims) {
	if (storedModelId !== void 0 && storedModelId !== activeModelId) return {
		drifted: true,
		reason: `model changed (${storedModelId} -> ${activeModelId})`
	};
	if (storedDims !== void 0 && storedDims !== activeDims) return {
		drifted: true,
		reason: `dimension changed (${storedDims} -> ${activeDims})`
	};
	return { drifted: false };
}
/**
* Split a flat command line into argv without shell interpretation.
* Whitespace separates; quotes are NOT processed (documented: no shell).
* @param command - the configured command string.
* @returns the argv vector; an empty string yields an empty vector.
*/
function splitCommandLine(command) {
	return command.trim().split(/\s+/u).filter((part) => part.length > 0);
}
/** Built-in deterministic hash embedder: zero downloads, pure local hashing. */
var HashEmbedder = class {
	dims;
	name = "hash";
	/**
	* @param dims - vector dimensionality (≥ 1).
	*/
	constructor(dims) {
		this.dims = dims;
	}
	async embed(texts) {
		return texts.map((text) => embedHash(text, this.dims));
	}
};
/** External command embedder over the JSON-lines subprocess protocol. */
var CommandEmbedder = class {
	subprocess;
	argv;
	cwd;
	dims;
	caps;
	maxBatchItems;
	name = "command";
	/**
	* @param subprocess - the mounted subprocess seam.
	* @param argv - the command line split into argv (argv[0] = program).
	* @param cwd - working directory for the child.
	* @param dims - expected vector dimensionality.
	* @param caps - timeout, grace, and output caps.
	* @param maxBatchItems - texts per subprocess invocation; larger batches split.
	*/
	constructor(subprocess, argv, cwd, dims, caps, maxBatchItems) {
		this.subprocess = subprocess;
		this.argv = argv;
		this.cwd = cwd;
		this.dims = dims;
		this.caps = caps;
		this.maxBatchItems = maxBatchItems;
	}
	async embed(texts) {
		const out = [];
		for (let index = 0; index < texts.length; index += this.maxBatchItems) out.push(...await embedWithCommand(this.subprocess, this.argv, this.cwd, texts.slice(index, index + this.maxBatchItems), this.dims, this.caps));
		return out;
	}
};
/**
* Local Ollama embedder over the `/api/embed` endpoint. Zero cloud: the model
* runs on a localhost Ollama server. A non-2xx response or a malformed vector
* fails the batch (misconfiguration must surface, not silently degrade
* retrieval); availability is probed up front by {@link probeOllama}.
*/
var OllamaEmbedder = class {
	url;
	model;
	dims;
	timeoutMs;
	maxBatchItems;
	name = "ollama";
	/**
	* @param url - the Ollama base URL (e.g. `http://127.0.0.1:11434`).
	* @param model - the embedding model name (e.g. `nomic-embed-text`).
	* @param dims - the probed embedding dimensionality.
	* @param timeoutMs - per-request timeout.
	* @param maxBatchItems - texts per `/api/embed` call; larger batches split.
	*/
	constructor(url, model, dims, timeoutMs, maxBatchItems) {
		this.url = url;
		this.model = model;
		this.dims = dims;
		this.timeoutMs = timeoutMs;
		this.maxBatchItems = maxBatchItems;
	}
	async embed(texts) {
		const out = [];
		for (let index = 0; index < texts.length; index += this.maxBatchItems) out.push(...await this.embedBatch(texts.slice(index, index + this.maxBatchItems)));
		return out;
	}
	/** POST one batch to `/api/embed` and validate the returned vectors. */
	async embedBatch(texts) {
		let response;
		try {
			response = await fetch(`${this.url}/api/embed`, {
				method: "POST",
				headers: { "content-type": "application/json" },
				body: JSON.stringify({
					model: this.model,
					input: [...texts]
				}),
				signal: AbortSignal.timeout(this.timeoutMs)
			});
		} catch (error) {
			throw new Error(`dsh-library: ollama embed request failed: ${error instanceof Error ? error.message : String(error)}`);
		}
		if (!response.ok) throw new Error(`dsh-library: ollama embed failed (HTTP ${response.status})`);
		const embeddings = (await response.json())["embeddings"];
		if (!Array.isArray(embeddings) || embeddings.length !== texts.length) throw new Error(`dsh-library: ollama answered ${Array.isArray(embeddings) ? embeddings.length : 0} of ${texts.length} inputs`);
		return embeddings.map((vector) => {
			if (!Array.isArray(vector) || vector.length !== this.dims || vector.some((value) => typeof value !== "number" || !Number.isFinite(value))) throw new Error("dsh-library: ollama returned a malformed embedding vector");
			return normalizeVector(Float64Array.from(vector));
		});
	}
};
/**
* Probe a local Ollama server for one embedding model. Sends a single-word
* probe through `/api/embed` and returns the model's vector dimensionality, or
* undefined when the server is unreachable, the model is unknown, or the
* response is malformed. Zero cloud — only the configured local URL is ever
* contacted.
* @param url - the Ollama base URL.
* @param model - the embedding model name.
* @param timeoutMs - probe timeout.
* @returns the model's dimensionality, or undefined when unavailable.
*/
/** OpenAI-compatible embeddings (`POST {baseUrl}/embeddings`). */
var OpenAiEmbedder = class {
	baseUrl;
	model;
	apiKey;
	dims;
	timeoutMs;
	maxBatchItems;
	fetchImpl;
	name = "openai";
	/**
	* @param baseUrl - API base, e.g. `https://api.openai.com/v1`.
	* @param model - embedding model name.
	* @param apiKey - bearer token (read from the configured environment variable).
	* @param dims - expected vector size; a mismatch fails the batch.
	* @param timeoutMs - per-request deadline.
	* @param maxBatchItems - texts per request; larger batches split.
	* @param fetchImpl - fetch seam for tests.
	*/
	constructor(baseUrl, model, apiKey, dims, timeoutMs, maxBatchItems, fetchImpl = fetch) {
		this.baseUrl = baseUrl;
		this.model = model;
		this.apiKey = apiKey;
		this.dims = dims;
		this.timeoutMs = timeoutMs;
		this.maxBatchItems = maxBatchItems;
		this.fetchImpl = fetchImpl;
	}
	async embed(texts) {
		const out = [];
		for (let start = 0; start < texts.length; start += this.maxBatchItems) {
			const batch = texts.slice(start, start + this.maxBatchItems);
			const controller = new AbortController();
			const timer = setTimeout(() => controller.abort(), this.timeoutMs);
			let payload;
			try {
				const response = await this.fetchImpl(`${this.baseUrl}/embeddings`, {
					method: "POST",
					headers: {
						"content-type": "application/json",
						authorization: `Bearer ${this.apiKey}`
					},
					body: JSON.stringify({
						model: this.model,
						input: batch
					}),
					signal: controller.signal
				});
				if (!response.ok) throw new Error(`openai embedder HTTP ${response.status}`);
				payload = await response.json();
			} finally {
				clearTimeout(timer);
			}
			const data = payload.data;
			if (!Array.isArray(data) || data.length !== batch.length) throw new Error("openai embedder returned a different number of vectors than inputs");
			const vectors = data.map((entry, index) => {
				if (typeof entry !== "object" || entry === null) throw new Error("openai embedder returned a malformed entry");
				const record = entry;
				if (!Array.isArray(record.embedding) || record.embedding.length !== this.dims) throw new Error(`openai embedder vector length does not match embedding.dims (${this.dims})`);
				return {
					position: typeof record.index === "number" ? record.index : index,
					vector: record.embedding
				};
			}).sort((left, right) => left.position - right.position);
			for (const { vector } of vectors) out.push(normalizeVector(new Float64Array(vector)));
		}
		return out;
	}
};
/** Probe one Ollama server for an embedding model and its dimensionality. */
async function probeOllama(url, model, timeoutMs) {
	try {
		const response = await fetch(`${url}/api/embed`, {
			method: "POST",
			headers: { "content-type": "application/json" },
			body: JSON.stringify({
				model,
				input: ["probe"]
			}),
			signal: AbortSignal.timeout(timeoutMs)
		});
		if (!response.ok) return void 0;
		const embeddings = (await response.json())["embeddings"];
		if (!Array.isArray(embeddings) || embeddings.length !== 1 || !Array.isArray(embeddings[0])) return void 0;
		return embeddings[0].length;
	} catch {
		return;
	}
}
/**
* Resolve the embedder backend from the resolved config: the configured
* command wins (fail loud without a subprocess seam), the `ollama` provider is
* probed and degrades gracefully to the built-in hash embedder when the server
* is unreachable, and the built-in hash embedder is the zero-download default.
* @param config - the resolved embedding config.
* @param subprocess - the optional subprocess seam (command provider only).
* @param cwd - working directory for the command provider.
* @returns the backend plus its degradation note.
*/
async function resolveEmbedder(config, subprocess, cwd) {
	if (config.provider === "command") {
		if (subprocess === void 0) throw new Error("dsh-library: embedding.provider=command but ctx.subprocess is not mounted — the external embedder cannot run");
		return {
			embedder: new CommandEmbedder(subprocess, splitCommandLine(config.command), cwd, config.dims, {
				timeoutMs: config.timeoutMs,
				graceMs: config.graceMs,
				maxOutputBytes: config.maxOutputBytes
			}, config.maxBatchItems),
			degraded: false
		};
	}
	if (config.provider === "openai") {
		const apiKey = process.env[config.openaiApiKeyEnv];
		if (apiKey === void 0 || apiKey.trim() === "") throw new Error(`dsh-library: embedding.provider=openai requires ${config.openaiApiKeyEnv} in the environment (the key is never stored in config)`);
		return {
			embedder: new OpenAiEmbedder(config.openaiBaseUrl, config.openaiModel, apiKey.trim(), config.dims, config.timeoutMs, config.maxBatchItems),
			degraded: false
		};
	}
	if (config.provider === "ollama") {
		const dims = await probeOllama(config.ollamaUrl, config.ollamaModel, config.timeoutMs);
		if (dims === void 0) return {
			embedder: new HashEmbedder(config.dims),
			degraded: true,
			reason: `ollama unavailable at ${config.ollamaUrl} (model ${config.ollamaModel}); degraded to the built-in hash embedder`
		};
		return {
			embedder: new OllamaEmbedder(config.ollamaUrl, config.ollamaModel, dims, config.timeoutMs, config.maxBatchItems),
			degraded: false
		};
	}
	return {
		embedder: new HashEmbedder(config.dims),
		degraded: false
	};
}
// src/extract.ts
/**
* Text extraction for the non-plain-text import formats.
*
* `library_add` used to hand every file to `fs.readText`, which only works for
* Markdown and plain text. This module is the narrow seam in front of that
* read: it classifies the path by extension (case-insensitively) and turns a
* PDF or Word `.docx` byte payload into the text the existing chunk /
* embedding / index pipeline already consumes. Everything else keeps the
* original `readText` path, so md/txt imports are byte-for-byte unchanged.
*
* Both extractors are lazy-loaded from pure-JavaScript packages: `pdfjs-dist`
* for PDF text layers and `mammoth` for OOXML. A malformed file, a legacy
* binary `.doc`, or a document whose extraction yields no text fails loudly —
* silently indexing an empty document would turn an import failure into a
* retrieval failure much later.
* @module dsh-library/extract
*/
/**
* Classify a path by its extension. Case-insensitive, so `REPORT.PDF` and
* `Notes.Docx` take the extraction path. Unknown extensions keep the legacy
* text behaviour instead of being rejected — the previous plugin accepted
* them and turning them into hard failures would be a breaking change.
* @param filePath - display path or filename.
* @returns the format the import should use.
*/
function documentFormatOf(filePath) {
	const extension = path.extname(filePath).toLowerCase();
	if (extension === ".pdf") return "pdf";
	if (extension === ".docx") return "docx";
	if (extension === ".doc") return "unsupported";
	return "text";
}
/** Error for the legacy binary Word format, which is not OOXML. */
function unsupportedFormatError(filePath) {
	return /* @__PURE__ */ new Error(`cannot import ${JSON.stringify(filePath)}: the legacy binary .doc format is not supported — save it as .docx and retry`);
}
/**
* Extract the text layer of a PDF. Pages are separated by a blank line, and
* pdf.js text-item end-of-line markers become newlines so sentence boundaries
* survive into chunking.
* @param bytes - the complete PDF file.
* @param source - path used in error messages.
* @returns the extracted, trimmed text (never empty).
*/
async function extractPdfText(bytes, source) {
	let text;
	try {
		text = await readPdfText(bytes);
	} catch (error) {
		throw extractionError("PDF", source, error);
	}
	return assertExtracted("PDF", source, text);
}
/**
* Extract the body text of a Word `.docx`. Paragraph breaks are retained by
* mammoth's raw-text output.
* @param bytes - the complete docx file.
* @param source - path used in error messages.
* @returns the extracted, trimmed text (never empty).
*/
async function extractDocxText(bytes, source) {
	let text;
	try {
		const { extractRawText } = await import("mammoth");
		text = (await extractRawText({ buffer: Buffer.from(bytes) })).value;
	} catch (error) {
		throw extractionError("docx", source, error);
	}
	return assertExtracted("docx", source, text);
}
/** Read every page through pdf.js and join the page texts. */
async function readPdfText(bytes) {
	const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
	const require = createRequire(import.meta.url);
	const packageRoot = path.dirname(require.resolve("pdfjs-dist/package.json"));
	const task = pdfjs.getDocument({
		data: bytes,
		cMapUrl: `${path.join(packageRoot, "cmaps")}/`,
		cMapPacked: true,
		standardFontDataUrl: `${path.join(packageRoot, "standard_fonts")}/`,
		disableFontFace: true,
		useSystemFonts: false,
		verbosity: 0
	});
	try {
		const document = await task.promise;
		const pages = [];
		for (let number = 1; number <= document.numPages; number += 1) {
			const page = await document.getPage(number);
			const content = await page.getTextContent();
			const lines = [];
			let line = "";
			for (const item of content.items) {
				if (!("str" in item)) continue;
				line += item.str;
				if (item.hasEOL) {
					lines.push(line);
					line = "";
				}
			}
			if (line !== "") lines.push(line);
			pages.push(lines.join("\n"));
			page.cleanup();
		}
		return pages.join("\n\n");
	} finally {
		await task.destroy();
	}
}
/** Fail loudly when extraction produced no usable text. */
function assertExtracted(kind, source, text) {
	const trimmed = text.trim();
	if (trimmed === "") throw new Error(`${kind} ${JSON.stringify(source)} contains no extractable text — it may be empty, scanned, or image-only`);
	return trimmed;
}
/** Wrap an extractor failure while keeping the underlying error as the cause. */
function extractionError(kind, source, error) {
	const detail = error instanceof Error ? error.message : String(error);
	return new Error(`failed to extract text from ${kind} ${JSON.stringify(source)}: ${detail}`, { cause: error });
}
// src/ids.ts
/**
* Identity minting for dsh-library records: content-derived document ids,
* per-chunk ids, and the unique ids that link injected model-visible text
* back to its `library/inject` session event (model-visible ⟺ logged).
* @module dsh-library/ids
*/
/** Stable document id: first 16 hex chars of the SHA-256 of its content. */
function documentIdOf(content) {
	return createHash("sha256").update(content, "utf8").digest("hex").slice(0, 16);
}
/** Chunk id: the owning document id plus the chunk sequence. */
function chunkIdOf(documentId, seq) {
	return `${documentId}#${seq}`;
}
/** Parse a chunk id back into its document id and sequence; null when malformed. */
function parseChunkId(chunkId) {
	const cut = chunkId.lastIndexOf("#");
	if (cut <= 0 || cut === chunkId.length - 1) return null;
	const seq = Number(chunkId.slice(cut + 1));
	if (!Number.isSafeInteger(seq) || seq < 0) return null;
	return {
		documentId: chunkId.slice(0, cut),
		seq
	};
}
/** One purge-verification run's identity, recorded in the purges table. */
function purgeId() {
	return `purge-${randomUUID()}`;
}
/**
* One injection's identity: embedded in the injected marker text so the
* model-visible message is reconstructable from the `library/inject` event.
*/
function injectId() {
	return randomUUID();
}
/**
* Prefix of every record key owned by one library. The underscore cannot
* appear in a library name (`LIBRARY_NAME` is `[a-z0-9-]`), so the delimiter
* is unambiguous even though library names may contain hyphens.
*/
function libraryKeyPrefix(library) {
	return `${library}_`;
}
/**
* Domain record key of one document inside the `documents` table. The
* `per-record` storage layout turns every key into a path segment, so keys
* must match `[a-zA-Z0-9_-]+` (v2 format; the v1 `:`/`#` spelling could not
* be used by that layout).
*/
function documentKey(library, documentId) {
	return `${library}_${documentId}`;
}
/**
* Domain record key of one chunk inside the `chunks` table. A chunk id is
* `<documentId>#<seq>`; the path-safe spelling is
* `<library>_<documentId>-<seq>` (document ids are hex, so the `-` and `_`
* delimiters cannot collide).
*/
function chunkKey(library, chunkId) {
	const parsed = parseChunkId(chunkId);
	if (parsed !== null) return `${library}_${parsed.documentId}-${parsed.seq}`;
	return `${library}_${chunkId.replace(/[^a-zA-Z0-9_-]/gu, "-")}`;
}
// src/quality/chunk-visual.ts
/**
* Port of RAG-Chunk-Visualizer (upstream/PerryLink, Apache-2.0): the
* sliding-window `chunk_text` algorithm plus the structured diagnostics that
* power `library_diagnose`. Pure functions — no I/O, no model.
* @module dsh-library/quality/chunk-visual
*/
/**
* Slice one text into sliding-window chunks — the exact algorithm of the
* upstream `chunk_text`. Validation matches upstream: `chunkSize` > 0,
* `overlap` ≥ 0 and strictly smaller than `chunkSize`.
* @param text - the text to slice.
* @param chunkSize - window width in characters.
* @param overlap - overlap between consecutive windows in characters.
* @returns the chunk list (empty for empty input).
* @throws TypeError on invalid parameters.
*/
function chunkText(text, chunkSize, overlap) {
	if (chunkSize <= 0) throw new TypeError("chunkSize must be greater than 0");
	if (overlap < 0) throw new TypeError("overlap must be at least 0");
	if (overlap >= chunkSize) throw new TypeError("overlap must be smaller than chunkSize");
	const chunks = [];
	let position = 0;
	let chunkIndex = 0;
	while (position < text.length) {
		const end = Math.min(position + chunkSize, text.length);
		chunks.push({
			text: text.slice(position, end),
			startPos: position,
			endPos: end,
			index: chunkIndex,
			overlapChars: chunkIndex > 0 ? overlap : 0
		});
		position += chunkSize - overlap;
		chunkIndex += 1;
	}
	return chunks;
}
/** Size-bucket boundary: powers of two from 256 chars up (diagnose histogram). */
const CHUNK_SIZE_BUCKETS = [
	256,
	512,
	1024,
	2048,
	4096
];
/**
* Bucket one chunk list into size classes and fold the basic size facts.
* @param chunks - the chunks to analyze.
* @returns the histogram and size summary.
*/
function chunkSizeHistogram(chunks) {
	const bounds = [...CHUNK_SIZE_BUCKETS, Number.POSITIVE_INFINITY];
	const counts = CHUNK_SIZE_BUCKETS.map(() => 0);
	let totalChars = 0;
	let minChars = Number.POSITIVE_INFINITY;
	let maxChars = 0;
	for (const chunk of chunks) {
		totalChars += chunk.text.length;
		if (chunk.text.length < minChars) minChars = chunk.text.length;
		if (chunk.text.length > maxChars) maxChars = chunk.text.length;
		for (let index = 0; index < bounds.length; index += 1) if (chunk.text.length <= bounds[index]) {
			counts[index] = (counts[index] ?? 0) + 1;
			break;
		}
	}
	return {
		buckets: CHUNK_SIZE_BUCKETS.map((min, index) => ({
			label: index === CHUNK_SIZE_BUCKETS.length - 1 ? `${min}+` : `${min}-${CHUNK_SIZE_BUCKETS[index + 1] - 1}`,
			min,
			max: index === CHUNK_SIZE_BUCKETS.length - 1 ? null : CHUNK_SIZE_BUCKETS[index + 1] - 1,
			count: counts[index]
		})),
		minChars: chunks.length === 0 ? 0 : minChars,
		maxChars,
		meanChars: chunks.length === 0 ? 0 : Math.round(totalChars / chunks.length),
		totalChars
	};
}
/**
* Stable per-chunk content hash (FNV-1a) — the duplicate-detection key.
* @param chunk - the chunk to hash.
* @returns the hex hash.
*/
function chunkHash(chunk) {
	return fnv1a(chunk.text).toString(16).padStart(8, "0");
}
/**
* Find exact and near-duplicate chunk pairs by cosine similarity over the
* pair's shared token vocabulary (the diversity module's measure). The scan
* is quadratic, so callers bound the input.
* @param chunks - the chunks to scan.
* @param threshold - similarity above which a pair counts as duplicate.
* @param maxPairs - cap on reported pairs (the scan still computes the count).
* @returns reported pairs and the duplicate count.
*/
function findDuplicateChunks(chunks, threshold, maxPairs) {
	const pairs = [];
	let duplicateCount = 0;
	const texts = chunks.map((chunk) => chunk.text);
	for (let i = 0; i < texts.length; i += 1) for (let j = i + 1; j < texts.length; j += 1) {
		const similarity = pairSimilarity(texts[i], texts[j]);
		if (similarity > threshold) {
			duplicateCount += 1;
			if (pairs.length < maxPairs) pairs.push({
				indexA: i,
				indexB: j,
				similarity
			});
		}
	}
	return {
		pairs,
		duplicateCount
	};
}
/** Cosine similarity over the union token set of two texts (TF-IDF-lite). */
function pairSimilarity(a, b) {
	const tokensA = tokenMap(a);
	const tokensB = tokenMap(b);
	if (tokensA.size === 0 || tokensB.size === 0) return 0;
	let dot = 0;
	let normA = 0;
	let normB = 0;
	for (const count of tokensA.values()) normA += count * count;
	for (const count of tokensB.values()) normB += count * count;
	for (const [token, countA] of tokensA) {
		const countB = tokensB.get(token) ?? 0;
		dot += countA * countB;
	}
	return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}
/** Raw term-count map of one text (same vocabulary as {@link termFrequencies}). */
function tokenMap(text) {
	const map = /* @__PURE__ */ new Map();
	for (const match of text.toLowerCase().matchAll(/[a-z0-9]+|[\u00c0-\uffff]+/giu)) map.set(match[0], (map.get(match[0]) ?? 0) + 1);
	return map;
}
// src/quality/diversity.ts
/**
* Port of Retrieval-Diversity-Check (upstream/PerryLink, Apache-2.0): the
* TF-IDF cosine duplicate scan (`check_diversity`) plus the maximal-marginal
* relevance re-ranking that `library_search` applies to its hybrid-ranked
* candidates. Pure functions — the upstream numpy/sklearn calls are replaced
* by the shared token vocabulary.
* @module dsh-library/quality/diversity
*/
/**
* Check a text list for near-duplicates — the upstream `check_diversity`.
* TF-IDF-lite vectors share one token vocabulary; pairs whose cosine
* similarity is STRICTLY above `threshold` are duplicates (upstream uses
* `>`). Fewer than two texts throw, like upstream.
* @param texts - the texts to compare.
* @param threshold - similarity threshold (0..1).
* @returns the diversity report.
* @throws TypeError on fewer than two texts.
*/
function checkDiversity(texts, threshold = .9) {
	if (texts.length < 2) throw new TypeError("at least 2 texts are required for comparison");
	const vectors = texts.map((text) => termFrequencies(text));
	const matrix = [];
	const duplicates = [];
	const duplicateIndices = /* @__PURE__ */ new Set();
	for (let i = 0; i < texts.length; i += 1) {
		const row = [];
		matrix.push(row);
		for (let j = 0; j < texts.length; j += 1) {
			const similarity = j === i ? 1 : cosineTf(vectors[i], vectors[j]);
			row.push(similarity);
			if (j > i && similarity > threshold) {
				duplicates.push({
					first: i,
					second: j,
					similarity
				});
				duplicateIndices.add(i);
				duplicateIndices.add(j);
			}
		}
	}
	const duplicateCount = duplicateIndices.size;
	const tokenSavings = texts.length > 0 ? duplicateCount / texts.length * 100 : 0;
	return {
		totalTexts: texts.length,
		duplicateCount,
		tokenSavings,
		duplicates,
		similarityMatrix: matrix
	};
}
/** Cosine over two raw term-frequency maps. */
function cosineTf(a, b) {
	let dot = 0;
	let normA = 0;
	let normB = 0;
	for (const count of Object.values(a)) normA += count * count;
	for (const count of Object.values(b)) normB += count * count;
	for (const [token, countA] of Object.entries(a)) {
		const countB = b[token] ?? 0;
		dot += countA * countB;
	}
	if (normA === 0 || normB === 0) return 0;
	return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}
/**
* Maximal marginal relevance over {@link RerankCandidate}s: greedily pick the
* candidate maximizing `lambda * relevance - (1 - lambda) * maxSimilarity`.
* `lambda = 1` is pure relevance order, `lambda = 0` pure diversity.
* @param candidates - the ranked candidate pool.
* @param lambda - relevance/diversity trade-off within 0..1.
* @param topK - how many to pick.
* @returns the picked candidates in selection order.
*/
function maximalMarginalRelevance(candidates, lambda, topK) {
	const pool = [...candidates];
	const selected = [];
	while (selected.length < topK && pool.length > 0) {
		let bestIndex = -1;
		let bestScore = Number.NEGATIVE_INFINITY;
		for (let index = 0; index < pool.length; index += 1) {
			const candidate = pool[index];
			let maxSimilarity = 0;
			for (const chosen of selected) {
				const similarity = candidate.similarityTo(chosen);
				if (similarity > maxSimilarity) maxSimilarity = similarity;
			}
			const score = lambda * candidate.relevance - (1 - lambda) * maxSimilarity;
			if (score > bestScore) {
				bestScore = score;
				bestIndex = index;
			}
		}
		selected.push(pool.splice(bestIndex, 1)[0]);
	}
	return selected;
}
// src/quality/lost-middle.ts
/** Default probe prefix, mirroring the upstream `SECRET_CODE_` convention. */
const PROBE_PREFIX = "SECRET_CODE_";
/**
* Deterministic probe text for one trial. The upstream generator draws 4
* random chars; here the caller supplies the suffix so tests replay.
* @param suffix - the 4-character uppercase/digit suffix.
* @returns the full probe string.
*/
function makeProbe(suffix) {
	return `${PROBE_PREFIX}${suffix}`;
}
/**
* Insert a probe sentence into one paragraph — the upstream
* `PasswordInserter.insert`, deterministic instead of random.
* @param paragraphs - the paragraph list.
* @param position - relative position within 0..1 (clamped to the list).
* @param probe - the probe string to insert.
* @returns the modified list, the probe, and the insertion index.
*/
function insertProbe(paragraphs, position, probe) {
	if (paragraphs.length === 0) throw new TypeError("insertProbe requires at least one paragraph");
	let insertIndex = Math.round((paragraphs.length - 1) * Math.min(Math.max(position, 0), 1));
	if (insertIndex < 0) insertIndex = 0;
	if (insertIndex > paragraphs.length - 1) insertIndex = paragraphs.length - 1;
	const modified = [...paragraphs];
	modified[insertIndex] = `${modified[insertIndex]} The verification code is ${probe}.`;
	return {
		modified,
		probe,
		index: insertIndex
	};
}
/** Success counts keyed by position (the upstream statistics dictionary). */
function successByPosition(results) {
	const totals = /* @__PURE__ */ new Map();
	for (const result of results) {
		const slot = totals.get(result.position) ?? {
			success: 0,
			total: 0
		};
		slot.total += 1;
		if (result.found) slot.success += 1;
		totals.set(result.position, slot);
	}
	const stats = /* @__PURE__ */ new Map();
	for (const [position, data] of totals) stats.set(position, {
		successRate: data.success / data.total,
		successCount: data.success,
		totalCount: data.total
	});
	return stats;
}
/**
* The upstream prompt template used to test whether a model can surface a
* probe at a given position.
* @param document - the joined document text.
* @returns the model prompt.
*/
function buildProbePrompt(document) {
	return `Below is a long document. Please read it carefully and find the verification code mentioned in the text. The code follows the format "${PROBE_PREFIX}XXXX".\n\nDocument:\n${document}\n\nQuestion: What is the verification code mentioned in the document? Please respond with ONLY the code itself, nothing else.`;
}
/**
* Lost-in-the-middle avoidance: reorder a ranked list so the strongest items
* sit at the head and the tail of the context window (the positions models
* read most reliably), leaving the weakest in the middle. Within each zone
* the score order is preserved.
* @param ranked - the items ranked by score, descending.
* @param head - how many strongest items to pin to the head.
* @param tail - how many next-strongest items to pin to the tail.
* @returns the reordered list (same length, same members).
*/
function avoidLostMiddle(ranked, head, tail) {
	const sorted = [...ranked].sort((a, b) => b.score - a.score);
	const headItems = sorted.slice(0, head);
	const tailItems = sorted.slice(head, head + tail);
	const middleItems = sorted.slice(head + tail);
	return [
		...headItems,
		...middleItems,
		...tailItems
	];
}
/**
* Bin one ranked list by relative position and fold each bin's mean score —
* the middle-penalty report: a score trough in the middle bins is the
* lost-in-the-middle risk signal `library_diagnose` reports.
* @param ranked - the items in their final context order.
* @param bins - how many equal-width bins to use.
* @returns one entry per bin.
*/
function positionBins(ranked, bins) {
	if (ranked.length === 0) return [];
	const result = [];
	for (let index = 0; index < bins; index += 1) {
		const startIndex = Math.floor(ranked.length * index / bins);
		const endIndex = Math.floor(ranked.length * (index + 1) / bins);
		const slice = ranked.slice(startIndex, endIndex);
		let sum = 0;
		for (const item of slice) sum += item.score;
		result.push({
			start: index / bins,
			end: (index + 1) / bins,
			count: slice.length,
			meanScore: slice.length === 0 ? 0 : sum / slice.length
		});
	}
	return result;
}
/**
* The middle-penalty magnitude: how much the middle bins' mean score drops
* below the best bin's mean. 0 means no penalty (flat distribution); larger
* values mean strong content sits at the edges and weak content in the middle.
* @param bins - a {@link positionBins} report.
* @returns the penalty within 0..1, or 0 for an empty report.
*/
function middlePenalty(bins) {
	if (bins.length === 0) return 0;
	let best = 0;
	for (const bin of bins) if (bin.meanScore > best) best = bin.meanScore;
	if (best <= 0) return 0;
	const middle = bins.filter((_, index) => index > 0 && index < bins.length - 1);
	if (middle.length === 0) return 0;
	let mean = 0;
	for (const bin of middle) mean += bin.meanScore;
	return Math.max(0, (best - mean / middle.length) / best);
}
// src/quality/bm25.ts
/**
* BM25 over library chunks.
*
* A lexical channel independent of the embedding model: exact terms, method
* names and abbreviations still rank when the embedder is a 256-d hash. The
* index is built per search from the chunks of one library; no persistence and
* no tuning state leak between libraries.
*
* @module dsh-library/quality/bm25
*/
/** BM25 parameters (the standard defaults). */
const BM25_K1 = 1.2;
/** Length-normalization parameter. */
const BM25_B = .75;
/** CJK short-query detector (1–2 Han characters) that triggers exact substring fallback. */
const SHORT_CJK_QUERY_RE = /^[\p{Script=Han}]{1,2}$/u;
/**
* An in-memory BM25 index over one library's chunks.
*/
var Bm25Index = class {
	documents = [];
	documentFrequency = /* @__PURE__ */ new Map();
	averageLength;
	/**
	* @param documents - chunk id + text.
	*/
	constructor(documents) {
		let totalLength = 0;
		for (const document of documents) {
			const tokens = cjkTokenize(document.text);
			const tf = /* @__PURE__ */ new Map();
			for (const token of tokens) tf.set(token, (tf.get(token) ?? 0) + 1);
			for (const token of tf.keys()) this.documentFrequency.set(token, (this.documentFrequency.get(token) ?? 0) + 1);
			totalLength += tokens.length;
			this.documents.push({
				id: document.id,
				text: document.text,
				tf,
				length: tokens.length
			});
		}
		this.averageLength = this.documents.length === 0 ? 0 : totalLength / this.documents.length;
	}
	/**
	* Score every document for a query.
	* @param query - the query text (may be expanded with translations).
	* @returns id → BM25 score; absent ids score 0.
	*/
	score(query) {
		const scores = /* @__PURE__ */ new Map();
		const trimmedQuery = query.trim();
		const terms = [...new Set(cjkTokenize(query))];
		if (terms.length === 0 && trimmedQuery.length === 0 || this.documents.length === 0) {
			for (const document of this.documents) scores.set(document.id, 0);
			return scores;
		}
		const total = this.documents.length;
		const useShortCjkFallback = SHORT_CJK_QUERY_RE.test(trimmedQuery);
		for (const document of this.documents) {
			let score = 0;
			for (const term of terms) {
				const tf = document.tf.get(term) ?? 0;
				if (tf === 0) continue;
				const df = this.documentFrequency.get(term) ?? 0;
				const idf = Math.log(1 + (total - df + .5) / (df + .5));
				const denominator = tf + BM25_K1 * (.25 + BM25_B * (this.averageLength === 0 ? 0 : document.length / this.averageLength));
				score += idf * (tf * 2.2) / denominator;
			}
			if (useShortCjkFallback && score === 0 && document.text.includes(trimmedQuery)) {
				let hits = 0;
				let pos = 0;
				while ((pos = document.text.indexOf(trimmedQuery, pos)) !== -1) {
					hits += 1;
					pos += trimmedQuery.length;
				}
				score = 1 + Math.log1p(hits);
			}
			scores.set(document.id, score);
		}
		return scores;
	}
};
// src/quality/relevance.ts
/**
* Port of Context-Relevance-Scorer (upstream/PerryLink, Apache-2.0): the
* relevance scoring/filtering pipeline that `library_search` runs after
* retrieval. The upstream cross-encoder model is replaced by a local-rules
* lexical scorer (zero downloads): token overlap weighted toward rarer
* query terms, normalized to 0..1 — same `(document, score, passed)` API
* shape as the upstream `score_batch`/`filter_documents`. Scoring tokenizes
* CJK runs into unigrams plus adjacent bigrams so partial phrase overlaps
* count, instead of whole runs matching only on exact equality.
* @module dsh-library/quality/relevance
*/
/**
* Score one document's relevance to a query with the local-rules scorer.
* Each query token contributes its document frequency share: a query term
* the document covers at least once contributes fully; the score is the
* covered-query-weight fraction. Repeated query terms are down-weighted
* (1/count) so spam cannot inflate coverage.
* @param query - the query text.
* @param document - the candidate document text.
* @returns relevance within 0..1 (0 for an empty query or document).
*/
function scoreRelevance(query, document) {
	const queryTokens = cjkTokenize(query);
	if (queryTokens.length === 0) return 0;
	const documentTerms = termFrequenciesOf(cjkTokenize(document));
	const queryTerms = termFrequenciesOf(queryTokens);
	let covered = 0;
	let total = 0;
	for (const [token, count] of Object.entries(queryTerms)) {
		const weight = 1 / count;
		total += weight;
		if ((documentTerms[token] ?? 0) > 0) covered += weight;
	}
	return total === 0 ? 0 : covered / total;
}
/**
* Score a batch of documents against one query — the upstream `score_batch`.
* @param query - the query text.
* @param documents - the candidate documents.
* @param threshold - the pass threshold (0..1); score ≥ threshold passes.
* @returns one entry per document, in input order.
*/
function scoreBatch(query, documents, threshold = .5) {
	return documents.map((document) => {
		const score = scoreRelevance(query, document);
		return {
			document,
			score,
			passed: score >= threshold
		};
	});
}
/**
* Keep only documents that pass the threshold — the upstream
* `filter_documents`, with the local-rules scorer substituted for the model.
* @param query - the query text.
* @param documents - the candidate documents.
* @param threshold - the pass threshold (0..1).
* @returns the passing documents in input order.
*/
function filterDocuments(query, documents, threshold = .5) {
	return scoreBatch(query, documents, threshold).filter((entry) => entry.passed).map((entry) => entry.document);
}
// src/expand.ts
/**
* Small bilingual query bridge (Chinese ↔ English).
*
* Domain terms are often written in one language in the paper and the other in
* the query. The bridge appends known translations to the lexical channels
* (BM25 and keyword); it never rewrites the user's query and never invents a
* translation it does not contain. The dictionary is deliberately small and
* auditable — adding a term is a one-line diff.
*
* @module dsh-library/expand
*/
/** One auditable translation pair. Both directions are matched. */
const QUERY_BRIDGE = {
	"近场动力学": ["peridynamics"],
	peridynamics: ["近场动力学"],
	"损伤": ["damage"],
	damage: ["损伤"],
	"疲劳": ["fatigue"],
	fatigue: ["疲劳"],
	"断裂": ["fracture"],
	fracture: ["断裂"],
	"复合材料": ["composite"],
	composite: ["复合材料"],
	"有限元": ["finite element"],
	"finite element": ["有限元"],
	"机器学习": ["machine learning"],
	"machine learning": ["机器学习"],
	"深度学习": ["deep learning"],
	"deep learning": ["深度学习"],
	"神经网络": ["neural network"],
	"neural network": ["神经网络"],
	"系统综述": ["systematic review"],
	"systematic review": ["系统综述"],
	"元分析": ["meta-analysis"],
	"meta-analysis": ["元分析"],
	"随机对照试验": ["randomized controlled trial"],
	"randomized controlled trial": ["随机对照试验"]
};
/**
* Expand a query with known bilingual terms.
* @param query - the user's query.
* @returns the original query plus unique translations that are not already present.
*/
function expandQuery(query) {
	const normalized = query.normalize("NFKC").toLowerCase();
	const translations = /* @__PURE__ */ new Set();
	for (const [term, equivalents] of Object.entries(QUERY_BRIDGE)) {
		if (!normalized.includes(term.normalize("NFKC").toLowerCase())) continue;
		for (const equivalent of equivalents) if (!normalized.includes(equivalent.normalize("NFKC").toLowerCase())) translations.add(equivalent);
	}
	const list = [...translations];
	return {
		query,
		translations: list,
		lexicalQuery: [query, ...list].join(" ")
	};
}
// src/quality/citation.ts
/**
* Port of Citation-Validator-Lite (upstream/PerryLink, Apache-2.0): citation
* extraction (`[n]` markers), sentence-bounded claim windows, and fuzzy
* validation against the cited source. The upstream `fuzzywuzzy`
* `partial_ratio` is reimplemented as a bounded token-sequence partial ratio
* (zero dependencies) — the shorter text slides over every token window of
* the longer one and the best ratio wins, matching the upstream semantics.
* @module dsh-library/quality/citation
*/
/**
* Extract every `[<digits>]` citation marker as (number, start, end) — the
* upstream `extract_citations` (`r'\[(\d+)\]'`).
* @param text - the answer text.
* @returns the markers in scan order.
*/
function extractCitationNumbers(text) {
	const markers = [];
	for (const match of text.matchAll(/\[(\d+)\]/gu)) markers.push({
		number: match[1],
		start: match.index,
		end: match.index + match[0].length
	});
	return markers;
}
/**
* Extract the sentence around a citation position — the upstream
* `extract_sentence_with_citation`: scan backwards to the nearest sentence
* ending (`.`, `!`, `?`, newline) and forwards the same way, bounded by the
* window.
* @param text - the answer text.
* @param citationPos - the citation marker position.
* @param window - maximum half-window in characters.
* @returns the trimmed sentence context.
*/
function extractSentenceWithCitation(text, citationPos, window = 150) {
	const sentenceEndings = /* @__PURE__ */ new Set([
		".",
		"!",
		"?",
		"\n"
	]);
	let start = citationPos;
	for (let index = citationPos - 1; index >= Math.max(0, citationPos - window); index -= 1) {
		if (sentenceEndings.has(text[index])) {
			start = index + 1;
			break;
		}
		if (index === Math.max(0, citationPos - window)) start = Math.max(0, citationPos - window);
	}
	let end = citationPos;
	for (let index = citationPos; index < Math.min(text.length, citationPos + window); index += 1) {
		if (sentenceEndings.has(text[index])) {
			end = index + 1;
			break;
		}
		if (index === Math.min(text.length, citationPos + window) - 1) end = Math.min(text.length, citationPos + window);
	}
	return text.slice(start, end).trim();
}
/** Bounds keeping the fuzzy ratio quadratic budget predictable. */
const MAX_CLAIM_TOKENS = 120;
const MAX_SOURCE_TOKENS = 600;
/**
* Sequence ratio of two token lists — `2 * matches / (lenA + lenB)` where
* `matches` is the longest-common-subsequence length (difflib-style).
* @param a - first token list.
* @param b - second token list.
* @returns ratio within 0..1.
*/
function sequenceRatio(a, b) {
	if (a.length === 0 && b.length === 0) return 1;
	if (a.length === 0 || b.length === 0) return 0;
	const shorter = a.length <= b.length ? a : b;
	const longer = a.length <= b.length ? b : a;
	let previous = new Array(shorter.length + 1).fill(0);
	for (let i = 1; i <= longer.length; i += 1) {
		const current = new Array(shorter.length + 1).fill(0);
		for (let j = 1; j <= shorter.length; j += 1) current[j] = longer[i - 1] === shorter[j - 1] ? previous[j - 1] + 1 : Math.max(previous[j], current[j - 1]);
		previous = current;
	}
	return 2 * previous[shorter.length] / (a.length + b.length);
}
/**
* Bounded port of `fuzz.partial_ratio`: the best sequence ratio between one
* text and every token window of the other. Both sides are token-capped so
* hostilely long sources stay within a fixed quadratic budget.
* @param claim - the claim text.
* @param source - the source text.
* @returns the best ratio as a 0..100 integer score.
*/
function fuzzyPartialRatio(claim, source) {
	const claimTokens = tokenize(claim).slice(0, MAX_CLAIM_TOKENS);
	const sourceTokens = tokenize(source).slice(0, MAX_SOURCE_TOKENS);
	if (claimTokens.length === 0 || sourceTokens.length === 0) return 0;
	if (sourceTokens.length <= claimTokens.length) return Math.round(sequenceRatio(claimTokens, sourceTokens) * 100);
	let best = 0;
	const windowLength = claimTokens.length;
	for (let start = 0; start + windowLength <= sourceTokens.length; start += 1) {
		const ratio = sequenceRatio(claimTokens, sourceTokens.slice(start, start + windowLength));
		if (ratio > best) best = ratio;
	}
	return Math.round(best * 100);
}
/**
* Validate one citation claim against its source — the upstream
* `validate_citation` (`fuzz.partial_ratio(claim, source) >= threshold`).
* @param claim - the claim context.
* @param source - the cited source text.
* @param threshold - pass score (0..100).
* @returns `[isValid, score]`.
*/
function validateCitation(claim, source, threshold = 80) {
	const score = fuzzyPartialRatio(claim, source);
	return [score >= threshold, score];
}
/**
* Validate every citation in an answer — the upstream `validate_citations`.
* Unknown source numbers are invalid with score 0 and reason
* "Source not found"; low scores carry a "Low match score: N%" reason.
* @param answer - the answer text with `[n]` markers.
* @param sources - source text keyed by citation number.
* @param threshold - pass score (0..100).
* @returns the validation result.
*/
function validateCitations(answer, sources, threshold = 80) {
	return {
		results: extractCitationNumbers(answer).map((marker) => {
			const context = extractSentenceWithCitation(answer, marker.start);
			const source = sources[marker.number];
			if (source === void 0) return {
				number: marker.number,
				context,
				is_valid: false,
				score: 0,
				start_pos: marker.start,
				end_pos: marker.end,
				reason: "Source not found"
			};
			const [isValid, score] = validateCitation(context, source, threshold);
			return {
				number: marker.number,
				context,
				is_valid: isValid,
				score,
				start_pos: marker.start,
				end_pos: marker.end,
				reason: isValid ? "" : `Low match score: ${score}%`
			};
		}),
		threshold
	};
}
// src/quality/reference.ts
/**
* Port of RAG-Reference-Checker (upstream/PerryLink, Apache-2.0): citation
* extraction (`[n]` markers), the surrounding-context window, and the
* verify loop that marks each citation valid / suspicious / missing. The
* upstream SentenceTransformer model (and its `download_model.py`) is
* replaced by the plugin's deterministic hash embedder — zero downloads, and
* the similarity threshold is the resolved `citation.minSemantic` config.
* @module dsh-library/quality/reference
*/
/**
* Extract every `[<digits>]` citation marker — the upstream
* `extract_citations` (`r'\[(\d+)\]'`), with the numeric id returned as a
* number like the upstream `int(match.group(1))`.
* @param text - the answer text.
* @returns the markers in scan order.
*/
function extractCitations(text) {
	const markers = [];
	for (const match of text.matchAll(/\[(\d+)\]/gu)) markers.push({
		refId: Number(match[1]),
		start: match.index,
		end: match.index + match[0].length
	});
	return markers;
}
/**
* Extract the character window around a citation position — the upstream
* `extract_context` (`position ± window`, trimmed).
* @param text - the answer text.
* @param position - the citation marker position.
* @param window - half-window size in characters.
* @returns the trimmed context.
*/
function extractContext(text, position, window = 50) {
	const start = Math.max(0, position - window);
	const end = Math.min(text.length, position + window);
	return text.slice(start, end).trim();
}
/**
* Verify every citation in an answer against the reference list — the
* upstream `verify_references` with the hash embedder substituted for the
* model. Unknown reference ids are `missing`; known ids whose context
* similarity falls below the threshold are `suspicious`.
* @param answer - the answer text containing `[n]` markers.
* @param references - the reference documents keyed by numeric id.
* @param options - verification options.
* @returns the verification report.
*/
function verifyReferences(answer, references, options = {}) {
	const threshold = options.threshold ?? .5;
	const dims = options.dims ?? 256;
	const referenceById = new Map(references.map((reference) => [reference.id, reference]));
	const details = extractCitations(answer).map((marker) => {
		const context = extractContext(answer, marker.start);
		const reference = referenceById.get(marker.refId);
		if (reference === void 0) return {
			refId: marker.refId,
			status: "missing",
			similarity: 0,
			context,
			reason: "引用的文档不存在"
		};
		const similarity = cosine(embedHash(context, dims), embedHash(reference.content, dims));
		const status = similarity >= threshold ? "valid" : "suspicious";
		return {
			refId: marker.refId,
			status,
			similarity: Math.round(similarity * 100) / 100,
			context,
			...status === "suspicious" ? { reason: "低相似度" } : {}
		};
	});
	return {
		total: details.length,
		valid: details.filter((verdict) => verdict.status === "valid").length,
		suspicious: details.filter((verdict) => verdict.status === "suspicious").length,
		details
	};
}
// src/quality/purge.ts
/**
* Port of RAG-Purge-Verify (upstream/PerryLink, Apache-2.0): after a
* document is removed, probe the remaining index with deterministic
* signatures of the removed content and report any residue. The upstream
* metadata-filter and payload-text engine probes become token n-gram
* signature probes over the remaining chunks; `passed` requires zero hits,
* exactly like the upstream `total_found == 0` gate.
* @module dsh-library/quality/purge
*/
/**
* Deterministically pick up to `maxProbes` signatures from a list: indices
* are spread evenly across the list so long documents are sampled end to end.
* @param signatures - the full signature list.
* @param maxProbes - the probe budget.
* @returns the sampled signatures in original order.
*/
function sampleSignatures(signatures, maxProbes) {
	if (signatures.length <= maxProbes) return [...signatures];
	const picked = [];
	for (let index = 0; index < maxProbes; index += 1) {
		const sourceIndex = maxProbes === 1 ? 0 : Math.round(index * (signatures.length - 1) / (maxProbes - 1));
		picked.push(signatures[sourceIndex]);
	}
	return picked;
}
/**
* Verify that a removed document left no residue in the remaining index —
* the upstream `Verifier.verify` flow. Signatures are token n-grams of the
* removed content; a chunk is residue when it contains every token of one
* signature (as token-subsequence containment is too strict for chunk
* boundaries, exact phrase containment is used).
* @param remaining - the chunks that should remain after removal.
* @param removedContent - the removed document text.
* @param options - purge options.
* @returns the purge report; `passed` is true only on zero residue.
*/
function verifyPurge(remaining, removedContent, options = {}) {
	const signatureLength = options.signatureLength ?? 4;
	const maxProbes = options.maxProbes ?? 24;
	const probes = sampleSignatures(tokenNGrams(tokenize(removedContent), signatureLength), maxProbes).map((signature) => {
		const residueIds = remaining.filter((chunk) => chunk.text.includes(signature)).map((chunk) => chunk.id);
		return {
			signature,
			foundCount: residueIds.length,
			residueIds
		};
	});
	const totalFound = probes.reduce((sum, probe) => sum + probe.foundCount, 0);
	return {
		passed: totalFound === 0,
		totalFound,
		probes
	};
}
// src/events.ts
/**
* Session audit events for dsh-library (declaration merging into the harness's
* `SessionEventMap`) and the adaptive append gate. Both events are log-only;
* tool arguments and rendered results are already logged by the tool runtime
* as `tool/call` + `tool/result`, and these events carry the audit facts that
* exist outside them: the inject id linking the injected marker text back to
* the search that produced it, and each purge-verification verdict.
*
* The gate appends only when the host can carry the events safely, and the
* host's capability is OBSERVED at mount time rather than inferred from an
* append implementation's source text:
* - hosts whose known-type set covers the vocabulary append plainly;
* - hosts observed to stamp the `ignorable` envelope (see
*   {@link probeMarkerSupport}) append with the marker, so builds that do not
*   know the type skip the event on restore;
* - every other host — envelope-less builds such as 0.1.0-rc.6/rc.8,
*   0.1.1-rc.2 and the 0.1.2-alpha line, which fails closed on unknown types at
*   read, and the 0.1.6-alpha.2 line, whose third append parameter is a
*   `SurfaceIntent` that exists only for surface-eligible types — gets no
*   append, with one visible warning instead of a silent skip; the tool
*   results remain the reconstructable audit trail.
*
* @module dsh-library/events
*/
/** The injection audit event type. */
const INJECT_EVENT = "library/inject";
/** The purge audit event type. */
const PURGE_EVENT = "library/purge";
/**
* The host capability, decided by {@link probeMarkerSupport} at mount time and
* cached for the process (the append surface cannot change within one). Tests
* adopt a verdict explicitly through {@link adoptMarkerSupport}.
*/
let markerSupport = "unknown";
/** Whether the one-time skip notice has been emitted. */
let warnedUnmarkedHost = false;
/** Adopt the probed verdict (called once by `apply`; tests inject it directly). */
function adoptMarkerSupport(verdict) {
	markerSupport = verdict;
	warnedUnmarkedHost = false;
}
/**
* Observe whether this host stamps the `ignorable` envelope, by appending one
* audit event on a scratch session and reading the returned record back. The
* judgement is observed rather than inferred from an append implementation's
* source text (a source-text probe cannot see through a wrapper, a minifier or
* a future options bag), and it is safe: the scratch session is discarded, so
* an unmarked write there harms nothing.
*
* Folded context: `Session.append` optionally returns the appended record; a
* host that honours `{ ignorable: true }` returns it with `ignorable === true`,
* one that drops the options bag returns a record without the field, and a
* host that rejects the type outright throws — all three map to a verdict, and
* anything ambiguous or throwing fails closed to `'unsupported'`.
* @param createSession - builds the throwaway session to probe with.
* @returns the observed capability.
*/
async function probeMarkerSupport(createSession) {
	try {
		return isMarkedRecord(appendWithIgnorableMarker(createSession(), "library/inject", {
			injectId: "probe",
			library: "probe",
			query: "probe",
			chunks: [],
			chars: 0
		})) ? "supported" : "unsupported";
	} catch {
		return "unsupported";
	}
}
/**
* Invoke the legacy untyped single-event append shape: `(type, data,
* { ignorable: true })`. rc.3 overloaded `Session.append` with a batch form
* (`append(inputs: readonly SessionEventInput[])`), so there is no longer a
* type-compatible signature to assert against; reflection keeps this
* runtime-only probe path intact. On a host without the envelope the extra
* argument is dropped (or read as surface metadata, which an audit event never
* sets), exactly the behaviour the capability probe observes.
* @param session - the session to append on.
* @param type - the audit event type.
* @param data - the audit payload.
* @returns the appended record as the host returned it.
*/
function appendWithIgnorableMarker(session, type, data) {
	return Reflect.apply(session.append, session, [
		type,
		data,
		{ ignorable: true }
	]);
}
/** Whether a returned append record carries the stamped marker. */
function isMarkedRecord(record) {
	return typeof record === "object" && record !== null && record.ignorable === true;
}
/**
* Append one dsh-library audit event when the host can carry it safely, and
* report what happened instead of skipping silently (the `tool/call` +
* `tool/result` events remain the model-visible log either way). The full rule
* set lives in the module doc; in short: known-vocabulary hosts append
* plainly, hosts observed to stamp the `ignorable` envelope append with the
* marker, and every other host gets no append plus one visible warning.
* @param session - the calling session.
* @param type - the audit event type.
* @param data - the audit payload.
* @returns which branch ran.
*/
function appendAuditEvent(session, type, data) {
	if (KNOWN_SESSION_EVENT_TYPES.has(type)) {
		if (type === "library/inject") session.append(type, data);
		else session.append(type, data);
		return "appended";
	}
	if (markerSupport === "supported") {
		appendWithIgnorableMarker(session, type, data);
		return "appended-marked";
	}
	if (!warnedUnmarkedHost) {
		warnedUnmarkedHost = true;
		console.warn("dsh-library: this host does not admit dsh-library audit events (its append surface cannot stamp the ignorable envelope and its vocabulary does not cover the type), so library/inject and library/purge are not written; the tool/call + tool/result events remain the audit trail");
	}
	return "skipped-unmarked-host";
}
// src/sync.ts
/**
* Compute a deterministic 4-state incremental sync plan between the current
* indexed documents and a freshly scanned source set.
*/
function planIncrementalSync(indexed, scanned, activeEmbedder) {
	const byName = /* @__PURE__ */ new Map();
	for (const doc of indexed) byName.set(doc.name, doc);
	const seenNames = /* @__PURE__ */ new Set();
	const added = [];
	const modified = [];
	const unchanged = [];
	for (const item of scanned) {
		seenNames.add(item.name);
		const existing = byName.get(item.name);
		if (existing === void 0) {
			added.push(item);
			continue;
		}
		if (existing.contentHash !== item.contentHash) {
			modified.push({
				scanned: item,
				previous: existing,
				reason: "content_hash_changed"
			});
			continue;
		}
		if (activeEmbedder !== void 0) {
			if (existing.embedderId !== void 0 && existing.embedderId !== activeEmbedder.embedderId) {
				modified.push({
					scanned: item,
					previous: existing,
					reason: "embedder_changed"
				});
				continue;
			}
			if (existing.embeddingDims !== void 0 && existing.embeddingDims !== activeEmbedder.dims) {
				modified.push({
					scanned: item,
					previous: existing,
					reason: "embedding_dims_changed"
				});
				continue;
			}
		}
		unchanged.push(existing);
	}
	return {
		added,
		modified,
		unchanged,
		removed: indexed.filter((doc) => !seenNames.has(doc.name))
	};
}
// src/quality/few-shot.ts
/**
* Port of Few-Shot-Selector (upstream/PerryLink, Apache-2.0): the
* similarity-ranked example selection and the prompt formatter. The upstream
* ChromaDB collection + SentenceTransformer model are replaced by the
* plugin's deterministic hash embedder (zero downloads) — same
* "embed question, cosine-rank, top-n" pipeline and the same prompt layout.
* @module dsh-library/quality/few-shot
*/
/** Whether a QA pair is usable, ported from upstream `validate_qa_pair`. */
function validateQaPair(question, answer) {
	return question.trim().length > 0 && answer.trim().length > 0;
}
/**
* Rank the example store by cosine similarity to the query and return the
* top `n` — the upstream `search_similar` with the hash embedder in place of
* the SentenceTransformer model. An empty query or store throws, like
* upstream (`ValueError` / `DatabaseNotInitializedError`).
* @param query - the query text.
* @param examples - the QA store.
* @param options - selection options.
* @returns the selected examples, best first.
* @throws TypeError on an empty query or empty store.
*/
function selectFewShot(query, examples, options = {}) {
	if (query.trim().length === 0) throw new TypeError("query must not be empty");
	if (examples.length === 0) throw new TypeError("the example store is empty; add examples first");
	const n = options.n ?? 3;
	const dims = options.dims ?? 256;
	if (!Number.isSafeInteger(n) || n <= 0) throw new TypeError(`n must be a positive integer, got ${String(n)}`);
	const queryVector = embedHash(query, dims);
	return examples.map((example) => ({
		example,
		score: cosine(queryVector, embedHash(example.question, dims))
	})).sort((a, b) => b.score - a.score).slice(0, Math.min(n, examples.length));
}
/**
* Format the upstream few-shot prompt: an intro line, one numbered
* question/answer block per example, then the query — ported 1:1 from
* `format_prompt`.
* @param query - the query text.
* @param selected - the selected examples, in order.
* @returns the formatted prompt text.
*/
function formatFewShotPrompt(query, selected) {
	let prompt = "以下是一些相关示例:\n\n";
	selected.forEach((entry, index) => {
		prompt += `示例 ${index + 1}:\n`;
		prompt += `问题: ${entry.example.question}\n`;
		prompt += `答案: ${entry.example.answer}\n\n`;
	});
	prompt += `现在请回答: ${query}`;
	return prompt;
}
// src/index.ts
/** Reciprocal-rank-fusion constant (the standard 60). */
const RRF_K = 60;
const name = "dsh-library";
/** Hard services: the durable index lives in the storage domain; tools and the command register here. */
const inject = [
	"storageDomain",
	"tools",
	"commands"
];
/** Durable document record. */
const documentSchema = object({
	library: string(),
	documentId: string(),
	name: string(),
	contentHash: string(),
	chunks: array(string()),
	chars: number().int().nonnegative(),
	createdAt: number().int().nonnegative(),
	/** Embedder identity used for this document's vectors (absent on pre-0.3 indexes). */
	embedderId: string().optional(),
	/** Embedding vector dimensionality recorded at index time. */
	embeddingDims: number().int().positive().optional(),
	/** Chunk window used at import time (absent on pre-0.3 indexes). */
	chunkSize: number().int().positive().optional(),
	/** Chunk overlap used at import time (absent on pre-0.3 indexes). */
	chunkOverlap: number().int().nonnegative().optional()
});
/** Durable chunk record: text plus its precomputed embedding. */
const chunkSchema = object({
	library: string(),
	chunkId: string(),
	documentId: string(),
	seq: number().int().nonnegative(),
	text: string(),
	embedding: array(number())
});
/** Durable purge-verification record. */
const purgeSchema = object({
	purgeId: string(),
	library: string(),
	documentId: string(),
	passed: boolean(),
	totalFound: number().int().nonnegative(),
	at: number().int().nonnegative()
});
/** The v2 domain marker: written once, after every legacy record was copied. */
const migrationStateSchema = object({
	schemaVersion: number().int().positive(),
	migratedAt: number().int().nonnegative()
});
/**
* The dsh-library storage-domain declaration (unit names allow
* `[a-z][a-z0-9_]*` only). Version 2 uses the `per-record` layout so one
* `library_add` / `library_remove` writes only the records it touches
* instead of republishing the whole index (issue #27). Record values are
* unchanged; only the record keys became path-safe (see `ids.ts`).
*
* `compatibleVersions` is deliberately empty: the v1 file is a `single`
* document with keys this layout cannot represent, so the backend's legacy
* bootstrap must be suppressed and the plugin migrates the snapshot itself
* (see {@link openLibraryDomain}).
*/
const libraryDomainSpec = defineDomain({
	name: "dsh_library",
	version: 2,
	layout: "per-record",
	compatibleVersions: [],
	global: {
		schema: migrationStateSchema,
		initial: {
			schemaVersion: 2,
			migratedAt: 0
		}
	},
	tables: {
		documents: { valueSchema: documentSchema },
		chunks: { valueSchema: chunkSchema },
		purges: { valueSchema: purgeSchema }
	}
});
/**
* The pre-0.5 (v1) declaration, read-only from the migration path: one
* `single` JSON document at `<storage-root>/dsh_library.json` with the
* legacy `:`/`#` record keys.
*/
const legacyLibraryDomainSpec = defineDomain({
	name: "dsh_library",
	version: 1,
	tables: {
		documents: { valueSchema: documentSchema },
		chunks: { valueSchema: chunkSchema },
		purges: { valueSchema: purgeSchema }
	}
});
/** Whether a library name is usable as a domain key. */
function assertLibraryName(library) {
	const trimmed = library.trim();
	if (!LIBRARY_NAME.test(trimmed)) throw new Error(`library name must match ${String(LIBRARY_NAME)}, got ${JSON.stringify(library)}`);
	return trimmed;
}
/** Fail fast when a caller's abort signal already fired. */
function abortIfRequested(signal) {
	if (signal?.aborted === true) throw new Error("library_add aborted");
}
/** Reject a document larger than the configured byte cap before starting work. */
function assertContentFits(content, maxFileBytes) {
	const bytes = Buffer.byteLength(content, "utf8");
	if (bytes > maxFileBytes) throw new Error(`document is ${bytes} bytes; the cap is ${maxFileBytes} (config maxFileBytes)`);
}
/** Bound one snippet for display: control characters stripped, length capped. */
function snippetOf(text, maxChars = 200) {
	const cleaned = text.replace(/[\u0000-\u001f\u007f]/gu, " ").replace(/\s+/gu, " ").trim();
	return cleaned.length <= maxChars ? cleaned : `${cleaned.slice(0, maxChars - 1)}…`;
}
/**
* Sanitize a document name before embedding it in the injected page: control
* characters and newlines become spaces, citation brackets are dropped (they
* must not be confused with the `[n]` source markers), and the result is
* capped. Document names are user input, so this is a prompt-injection guard
* as much as a formatting one.
*/
function sanitizeSourceName(name, maxChars = 120) {
	const cleaned = stripControlChars(name).replace(/[[\]]/gu, "").replace(/\s+/gu, " ").trim();
	if (cleaned.length === 0) return "untitled";
	return cleaned.length <= maxChars ? cleaned : `${cleaned.slice(0, maxChars - 1)}…`;
}
/** Hard safety bound on the MMR candidate pool (quadratic step); the user knob is `search.mmrPoolSize`. */
const MAX_CANDIDATE_BOUND = 500;
/**
* The index runtime over one open storage domain: add/remove/list/search/
* cite/diagnose. All record shapes are validated by the domain at the
* durable boundary; this class never logs text or embeddings.
*/
var LibraryStore = class {
	config;
	deps;
	/** Serializes imports so one library's unit is never rewritten concurrently. */
	addQueue = Promise.resolve();
	documents;
	chunks;
	purges;
	/**
	* @param domain - the opened dsh-library domain.
	* @param config - resolved plugin config.
	* @param deps - optional subprocess seam for the external embedder.
	*/
	constructor(domain, config, deps) {
		this.config = config;
		this.deps = deps;
		this.documents = domain.table("documents");
		this.chunks = domain.table("chunks");
		this.purges = domain.table("purges");
	}
	/** Embed a text batch with the resolved embedder backend. */
	async embed(texts) {
		return this.deps.embedder.embed(texts);
	}
	/** Stable identity of the current embedder + chunking configuration. */
	embedderIdentity() {
		const embedding = this.config.embedding;
		switch (embedding.provider) {
			case "hash": return `hash:${embedding.dims}`;
			case "command": return `command:${embedding.dims}:${embedding.command ?? ""}`;
			case "ollama": return `ollama:${embedding.dims}:${embedding.ollamaUrl}:${embedding.ollamaModel}`;
			case "openai": return `openai:${embedding.dims}:${embedding.openaiBaseUrl}:${embedding.openaiModel}`;
		}
	}
	/**
	* Import one document: chunk it, embed the chunks, and store the records.
	* @param library - target library name.
	* @param docName - display name.
	* @param content - full document text.
	* @param options - optional abort signal and embedding progress callback.
	* @returns the add summary.
	*/
	async add(library, docName, content, options = {}) {
		return this.enqueueMutation(() => this.addUnlocked(library, docName, content, options));
	}
	/**
	* Serialize every mutation of the index (add/remove). The storage domain
	* publishes the whole unit on each put, so concurrent writes from different
	* snapshots would otherwise lose chunks or delete records added mid-flight.
	*/
	enqueueMutation(fn) {
		const previous = this.addQueue;
		let release;
		this.addQueue = new Promise((resolve) => {
			release = resolve;
		});
		return previous.then(async () => {
			try {
				return await fn();
			} finally {
				release();
			}
		});
	}
	/** The unsynchronized import body; callers go through {@link add}. */
	async addUnlocked(library, docName, content, options) {
		const trimmedLibrary = assertLibraryName(library);
		assertContentFits(content, this.config.maxFileBytes);
		abortIfRequested(options.signal);
		const documentId = documentIdOf(content);
		const embedderId = this.embedderIdentity();
		const existing = this.documents.get(documentKey(trimmedLibrary, documentId));
		if (existing !== void 0 && existing.embedderId === embedderId && existing.chunkSize === this.config.chunkSize && existing.chunkOverlap === this.config.chunkOverlap && existing.chunks.every((chunkId) => this.chunks.get(chunkKey(trimmedLibrary, chunkId)) !== void 0)) return {
			library: trimmedLibrary,
			documentId,
			name: existing.name,
			chunks: existing.chunks.length,
			chars: existing.chars,
			reused: true,
			embeddedChunks: 0
		};
		const slices = chunkText(content, this.config.chunkSize, this.config.chunkOverlap);
		options.onProgress?.(0, slices.length);
		const batchItems = Math.max(1, this.config.embedding.maxBatchItems);
		const embeddings = [];
		for (let index = 0; index < slices.length; index += batchItems) {
			abortIfRequested(options.signal);
			const batch = slices.slice(index, index + batchItems);
			embeddings.push(...await this.embed(batch.map((slice) => slice.text)));
			options.onProgress?.(Math.min(index + batchItems, slices.length), slices.length);
		}
		abortIfRequested(options.signal);
		const chunkIds = slices.map((_slice, index) => chunkIdOf(documentId, index));
		const newChunkIds = new Set(chunkIds);
		const staleChunkKeys = existing === void 0 ? [] : existing.chunks.filter((chunkId) => !newChunkIds.has(chunkId)).map((chunkId) => chunkKey(trimmedLibrary, chunkId));
		await putMany(this.chunks, slices.map((slice, index) => [chunkKey(trimmedLibrary, chunkIds[index]), {
			library: trimmedLibrary,
			chunkId: chunkIds[index],
			documentId,
			seq: index,
			text: slice.text,
			embedding: embeddings[index]
		}]));
		if (staleChunkKeys.length > 0) await this.chunks.deleteMany(staleChunkKeys);
		await this.documents.put(documentKey(trimmedLibrary, documentId), {
			library: trimmedLibrary,
			documentId,
			name: docName.trim() || documentId,
			contentHash: documentId,
			chunks: chunkIds,
			chars: content.length,
			createdAt: Date.now(),
			embedderId,
			embeddingDims: this.deps.embedder.dims,
			chunkSize: this.config.chunkSize,
			chunkOverlap: this.config.chunkOverlap
		});
		return {
			library: trimmedLibrary,
			documentId,
			name: docName.trim() || documentId,
			chunks: chunkIds.length,
			chars: content.length,
			reused: false,
			embeddedChunks: slices.length
		};
	}
	/**
	* Remove one document and verify the purge: the removed content must leave
	* no residue in the remaining chunks of the library.
	* @param library - owning library name.
	* @param documentId - stable document id.
	* @returns the removal summary plus the purge verdict.
	*/
	async remove(library, documentId) {
		return this.enqueueMutation(() => this.removeUnlocked(library, documentId));
	}
	/** The unsynchronized removal body; callers go through {@link remove}. */
	async removeUnlocked(library, documentId) {
		const trimmedLibrary = assertLibraryName(library);
		const record = this.documents.get(documentKey(trimmedLibrary, documentId));
		if (record === void 0) throw new Error(`document ${JSON.stringify(documentId)} does not exist in library ${JSON.stringify(trimmedLibrary)}`);
		const removedTexts = [];
		const removedKeySet = /* @__PURE__ */ new Set();
		for (const chunkId of record.chunks) removedKeySet.add(chunkKey(trimmedLibrary, chunkId));
		for (const [key, chunk] of this.chunks.entries()) if (chunk.library === trimmedLibrary && chunk.documentId === documentId) removedKeySet.add(key);
		const removedKeys = [...removedKeySet];
		for (const key of removedKeys) {
			const chunk = this.chunks.get(key);
			if (chunk !== void 0) removedTexts.push(chunk.text);
		}
		await this.chunks.deleteMany(removedKeys);
		await this.documents.delete(documentKey(trimmedLibrary, documentId));
		const report = verifyPurge([...this.chunks.entries()].filter(([key]) => key.startsWith(libraryKeyPrefix(trimmedLibrary))).map(([, chunk]) => ({
			id: chunk.chunkId,
			text: chunk.text
		})), removedTexts.join("\n"), {
			signatureLength: this.config.purge.signatureLength,
			maxProbes: this.config.purge.maxProbes
		});
		const id = purgeId();
		await this.purges.put(id, {
			purgeId: id,
			library: trimmedLibrary,
			documentId,
			passed: report.passed,
			totalFound: report.totalFound,
			at: Date.now()
		});
		return {
			library: trimmedLibrary,
			documentId,
			removedChunks: removedKeys.length,
			purgePassed: report.passed,
			purgeTotalFound: report.totalFound
		};
	}
	/** List documents (metadata only, never text) of one library or every library. */
	list(library) {
		const filter = library === void 0 ? void 0 : assertLibraryName(library);
		const entries = [];
		for (const [key, record] of this.documents.entries()) {
			if (filter !== void 0 && record.library !== filter) continue;
			entries.push({
				library: record.library,
				documentId: record.documentId,
				name: record.name,
				chunks: record.chunks.length,
				chars: record.chars,
				createdAt: record.createdAt
			});
		}
		return entries.sort((a, b) => a.library.localeCompare(b.library) || a.documentId.localeCompare(b.documentId));
	}
	/** Display names of some documents in one library, for citation footnotes. */
	documentNames(library, documentIds) {
		const trimmedLibrary = assertLibraryName(library);
		const wanted = new Set(documentIds);
		const names = /* @__PURE__ */ new Map();
		for (const [, record] of this.documents.entries()) if (record.library === trimmedLibrary && wanted.has(record.documentId)) names.set(record.documentId, record.name);
		return names;
	}
	/** All chunk records of one library, in document/seq order. */
	chunksOf(library) {
		const trimmedLibrary = assertLibraryName(library);
		return [...this.chunks.entries()].filter(([key]) => key.startsWith(libraryKeyPrefix(trimmedLibrary))).map(([, chunk]) => chunk).sort((a, b) => a.documentId.localeCompare(b.documentId) || a.seq - b.seq);
	}
	/**
	* The hybrid retrieval pipeline: keyword + semantic scores, diversity
	* re-rank, relevance filter, lost-in-the-middle reorder, character budget.
	* @param library - library to search.
	* @param query - the query text.
	* @param topK - result cap (default from config).
	* @returns ranked hits.
	*/
	async search(library, query, topK) {
		const trimmedLibrary = assertLibraryName(library);
		const k = topK ?? this.config.search.topK;
		const expansion = expandQuery(query);
		const queryEmbedding = (await this.embed([query]))[0];
		const records = this.chunksOf(trimmedLibrary);
		const semanticScores = new Map(records.map((chunk) => [chunk.chunkId, cosine(queryEmbedding, chunk.embedding)]));
		const keywordScores = new Map(records.map((chunk) => [chunk.chunkId, scoreRelevance(expansion.lexicalQuery, chunk.text)]));
		const bm25Scores = new Bm25Index(records.map((chunk) => ({
			id: chunk.chunkId,
			text: chunk.text
		}))).score(expansion.lexicalQuery);
		let candidates;
		if (this.config.search.fusion === "rrf") {
			const rankOf = (scores) => {
				const ranked = [...scores.entries()].filter(([, score]) => score > 0).sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0]));
				return new Map(ranked.map(([id], index) => [id, index]));
			};
			const bm25Rank = rankOf(bm25Scores);
			const semanticRank = rankOf(semanticScores);
			const fused = /* @__PURE__ */ new Map();
			for (const record of records) {
				let score = 0;
				const bm25Position = bm25Rank.get(record.chunkId);
				if (bm25Position !== void 0) score += 1 / (RRF_K + bm25Position);
				const semanticPosition = semanticRank.get(record.chunkId);
				if (semanticPosition !== void 0) score += 1 / (RRF_K + semanticPosition);
				fused.set(record.chunkId, score);
			}
			const max = Math.max(...fused.values(), 0);
			candidates = records.map((record) => ({
				chunk: record,
				hybrid: max === 0 ? 0 : (fused.get(record.chunkId) ?? 0) / max
			}));
		} else candidates = records.map((chunk) => {
			const semantic = semanticScores.get(chunk.chunkId) ?? 0;
			const keyword = keywordScores.get(chunk.chunkId) ?? 0;
			return {
				chunk,
				hybrid: this.config.search.hybridWeight * semantic + (1 - this.config.search.hybridWeight) * keyword
			};
		});
		const relevant = candidates.filter((candidate) => candidate.hybrid >= this.config.search.minRelevance);
		const poolLimit = Math.min(Math.max(1, this.config.search.mmrPoolSize), MAX_CANDIDATE_BOUND);
		const pool = relevant.length > poolLimit ? [...relevant].sort((left, right) => right.hybrid - left.hybrid || left.chunk.chunkId.localeCompare(right.chunk.chunkId)).slice(0, poolLimit) : relevant;
		const filtered = maximalMarginalRelevance(pool.map((candidate) => ({
			id: candidate.chunk.chunkId,
			relevance: candidate.hybrid,
			chunk: candidate.chunk,
			similarityTo: (other) => cosine(candidate.chunk.embedding, other.chunk.embedding)
		})), this.config.search.diversityLambda, Math.min(pool.length, Math.max(1, k))).slice(0, MAX_CANDIDATE_BOUND);
		const reordered = avoidLostMiddle(filtered.slice(0, Math.max(1, k)).map((entry) => ({
			id: entry.chunk.chunkId,
			score: entry.relevance
		})), this.config.search.lostMiddleHead, this.config.search.lostMiddleTail);
		const byId = new Map(filtered.map((entry) => [entry.chunk.chunkId, entry]));
		let budget = this.config.search.maxResultChars;
		const hits = [];
		for (const item of reordered) {
			const entry = byId.get(item.id);
			if (entry === void 0) continue;
			const snippet = snippetOf(entry.chunk.text);
			budget -= snippet.length;
			if (budget < 0 && hits.length > 0) break;
			hits.push({
				chunkId: entry.chunk.chunkId,
				documentId: entry.chunk.documentId,
				seq: entry.chunk.seq,
				snippet,
				score: entry.relevance
			});
			if (hits.length >= k) break;
		}
		return hits;
	}
	/** The citation sources for one query: the search pipeline result in order. */
	async citeCheck(library, query, answer) {
		const trimmedLibrary = assertLibraryName(library);
		const hits = await this.search(trimmedLibrary, query, 20);
		const sources = {};
		const byId = /* @__PURE__ */ new Map();
		hits.forEach((hit, index) => {
			sources[String(index + 1)] = this.chunks.get(chunkKey(trimmedLibrary, hit.chunkId))?.text ?? hit.snippet;
			byId.set(String(index + 1), hit);
		});
		const fuzzy = validateCitations(answer, sources, this.config.citation.minScore);
		const semantic = verifyReferences(answer, hits.map((_hit, index) => ({
			id: index + 1,
			content: sources[String(index + 1)]
		})), {
			threshold: this.config.citation.minSemantic,
			dims: this.config.embedding.dims
		});
		const semanticById = new Map(semantic.details.map((detail) => [String(detail.refId), detail]));
		const details = fuzzy.results.map((match) => {
			const source = byId.get(match.number);
			const semanticDetail = semanticById.get(match.number);
			const valid = match.is_valid && (semanticDetail?.status ?? "missing") === "valid";
			return {
				citation: `[${match.number}]`,
				sourceDocumentId: source?.documentId ?? "",
				sourceSeq: source?.seq ?? -1,
				valid,
				fuzzyScore: match.score,
				semanticSimilarity: semanticDetail?.similarity ?? 0,
				reason: source === void 0 ? "Source not found" : valid ? "" : match.reason || "Low semantic similarity"
			};
		});
		return {
			library: trimmedLibrary,
			query,
			total: details.length,
			valid: details.filter((detail) => detail.valid).length,
			details
		};
	}
	/** Diagnose one library: chunk stats, duplicates, self-retrieval, middle penalty. */
	async diagnose(library) {
		const trimmedLibrary = assertLibraryName(library);
		const records = this.chunksOf(trimmedLibrary);
		const slices = records.map((chunk, index) => ({
			text: chunk.text,
			startPos: 0,
			endPos: chunk.text.length,
			index,
			overlapChars: 0
		}));
		const histogram = chunkSizeHistogram(slices);
		const duplicatePairs = findDuplicateChunks(slices.slice(0, this.config.diagnose.sampleCap), .9, this.config.diagnose.maxDuplicatePairs).pairs.length;
		const probes = Math.min(5, records.length);
		let topKHit = 0;
		const sampled = records.filter((_, index) => index % Math.max(1, Math.floor(records.length / probes)) === 0).slice(0, probes);
		for (const sample of sampled) if ((await this.search(trimmedLibrary, snippetOf(sample.text, 120), 3)).some((hit) => hit.chunkId === sample.chunkId)) topKHit += 1;
		const bins = positionBins(records.map((chunk) => ({
			id: chunk.chunkId,
			score: scoreRelevance(trimmedLibrary, chunk.text)
		})), this.config.diagnose.positionBins);
		return {
			library: trimmedLibrary,
			documents: this.list(trimmedLibrary).length,
			chunks: records.length,
			histogram,
			duplicatePairs,
			selfRetrieval: {
				probes: sampled.length,
				topKHit
			},
			middlePenalty: middlePenalty(bins)
		};
	}
};
/**
* Open the v2 per-record domain, migrating a v1 single-document index first
* when needed.
*
* The v1 index is one `single`-layout JSON document with `:`/`#` record keys;
* the v2 layout stores one file per record and requires path-safe keys, so
* the backend's own legacy bootstrap cannot be used (it would copy the
* unsafe keys, which the per-record loader then skips / Windows rejects).
* Instead: read the v1 snapshot through the v1 spec, close it, open v2, and
* copy every record under its new path-safe key. The v1 file is never
* modified, so it remains a rollback copy.
*
* Crash safety: the v2 global marker (`migratedAt`) is written LAST. An
* interrupted migration leaves the marker at its `initial` value, so the
* next mount re-reads the (unchanged) v1 snapshot and re-copies every record
* idempotently — records are content-addressed and written to the same keys,
* so a retry converges instead of duplicating or dropping data.
* @param ctx - context carrying the `storageDomain` facility.
* @returns the migrated domain plus the migration counts.
*/
async function openLibraryDomain(ctx) {
	let domain = await ctx.storageDomain.open(libraryDomainSpec);
	if (domain.global.get().migratedAt > 0) return {
		domain,
		migration: {
			migrated: false,
			documents: 0,
			chunks: 0,
			purges: 0
		}
	};
	await domain.close();
	const legacy = await ctx.storageDomain.open(legacyLibraryDomainSpec);
	const documents = [...legacy.table("documents").entries()];
	const chunks = [...legacy.table("chunks").entries()];
	const purges = [...legacy.table("purges").entries()];
	await legacy.close();
	domain = await ctx.storageDomain.open(libraryDomainSpec);
	if (documents.length === 0 && chunks.length === 0 && purges.length === 0) {
		await domain.global.set({
			schemaVersion: libraryDomainSpec.version,
			migratedAt: Date.now()
		});
		return {
			domain,
			migration: {
				migrated: false,
				documents: 0,
				chunks: 0,
				purges: 0
			}
		};
	}
	for (const [, record] of documents) await domain.table("documents").put(documentKey(record.library, record.documentId), record);
	await putMany(domain.table("chunks"), chunks.map(([, record]) => [chunkKey(record.library, record.chunkId), record]));
	for (const [, record] of purges) await domain.table("purges").put(record.purgeId, record);
	await domain.global.set({
		schemaVersion: libraryDomainSpec.version,
		migratedAt: Date.now()
	});
	return {
		domain,
		migration: {
			migrated: true,
			documents: documents.length,
			chunks: chunks.length,
			purges: purges.length
		}
	};
}
/** Resolve the embedder backend at mount; a degraded Ollama falls back to hash with a logged reason. */
async function storeDepsOf(ctx, config) {
	const subprocess = ctx.get("subprocess");
	const resolution = await resolveEmbedder(config.embedding, subprocess, process.cwd());
	if (resolution.degraded) ctx.logger("dsh-library").warn(`embedder: ${resolution.reason}`);
	return { embedder: resolution.embedder };
}
/** Append one audit event through the adaptive host gate; a failed append never changes the outcome. */
function audit(exec, type, event) {
	const session = exec.agent?.session;
	if (session === void 0) return;
	try {
		appendAuditEvent(session, type, event);
	} catch {}
}
/**
* Mount the plugin: open the storage domain, build the store, register the
* tool family and the `/library` command. One effect owns the domain handle;
* every registration is its own reversible effect.
* @param ctx - the plugin context.
* @param config - raw loader config; defaults applied through {@link resolveConfig}.
*/
async function apply(ctx, config = {}) {
	const resolved = resolveConfig(config);
	const { domain, migration } = await openLibraryDomain(ctx);
	if (migration.migrated) ctx.logger("dsh-library").info(`migrated the v1 index to the per-record layout: ${migration.documents} document(s), ${migration.chunks} chunk(s), ${migration.purges} purge record(s)`);
	ctx.effect(() => () => domain.close(), "dsh-library: storage domain");
	const deps = await storeDepsOf(ctx, resolved);
	const fiber = ctx.fiber;
	const fiberDead = () => (typeof fiber?.isLive === "boolean" ? !fiber.isLive : ctx.fiber.uid === null) || fiber?.signal?.aborted === true;
	if (fiberDead()) return;
	try {
		const sessionData = ctx.get("sessionData");
		if (sessionData === void 0) throw new Error("the sessionData service is not composed; the marker probe fails closed");
		const probeId = SessionId("dsh-library-marker-probe");
		const probeData = new ArraySessionData(checkSessionLog(probeId, void 0, void 0, void 0, "snapshot"), sessionData);
		const probeSession = Session.fromData(probeData, { mode: "create" });
		adoptMarkerSupport(await probeMarkerSupport(() => probeSession));
	} catch {
		adoptMarkerSupport("unsupported");
	}
	if (fiberDead()) return;
	const store = new LibraryStore(domain, resolved, deps);
	const services = {
		ctx,
		config: resolved,
		store
	};
	for (const tool of allTools(services)) ctx.effect(() => ctx.tools.register(tool), `dsh-library: ${tool.name} tool`);
	ctx.effect(() => ctx.commands.register({
		name: "library",
		description: "Local knowledge base: list libraries, count chunks, and check index health",
		handler: async (invocation) => {
			try {
				const argument = invocation.rawInput.trim();
				const entries = store.list(argument === "" ? void 0 : argument);
				if (entries.length === 0) return {
					kind: "success",
					text: argument === "" ? "No documents indexed yet — use library_add to import md/txt/pdf/docx files." : `Library ${JSON.stringify(argument)} has no documents.`
				};
				const byLibrary = /* @__PURE__ */ new Map();
				for (const entry of entries) {
					const agg = byLibrary.get(entry.library) ?? {
						documents: 0,
						chunks: 0,
						chars: 0
					};
					agg.documents += 1;
					agg.chunks += entry.chunks;
					agg.chars += entry.chars;
					byLibrary.set(entry.library, agg);
				}
				return {
					kind: "success",
					text: [...byLibrary.entries()].map(([library, agg]) => {
						const description = resolved.libraryDescriptions[library];
						return `${library}${description === void 0 || description === "" ? "" : ` — ${description}`}: ${agg.documents} document(s), ${agg.chunks} chunk(s), ${agg.chars} chars`;
					}).join("\n")
				};
			} catch (error) {
				return {
					kind: "error",
					text: error instanceof Error ? error.message : String(error)
				};
			}
		}
	}), "dsh-library: /library command");
}
/** Every tool definition, in registration order. */
function allTools(services) {
	return [
		libraryAddTool(services),
		libraryRemoveTool(services),
		libraryListTool(services),
		librarySearchTool(services),
		libraryCiteCheckTool(services),
		libraryDiagnoseTool(services)
	];
}
/** Shared completion text for synchronous and background imports. */
function renderAddResultText(result) {
	const prefix = result.reused ? "Reused" : "Indexed";
	const suffix = result.reused ? " (identical content + embedder; 0 embed calls)" : `, ${result.embeddedChunks} chunk(s) embedded`;
	return `${prefix} ${JSON.stringify(result.name)} into library ${result.library}: ${result.chunks} chunk(s), ${result.chars} chars${suffix}. documentId: ${result.documentId}`;
}
/** Discriminate the immediate background handle from the synchronous result. */
function isBackgroundAddResult(result) {
	return result.kind === "background";
}
/**
* Start a host background job for one `library_add`. The job owns its abort
* controller, reports embedding progress via the host job handle, and returns
* the same completion text as the synchronous path. Kept structural so the
* plugin still loads on hosts whose optional jobs service is absent.
*/
function startBackgroundAdd(store, jobs, owner, docName, content, library, chunks) {
	const abort = new AbortController();
	const progress = [];
	const jobId = jobs.start({
		kind: "library-add",
		label: `library_add ${library} (${chunks} chunks)`,
		owner,
		run: (handle) => {
			const emit = (line) => {
				progress.push(line);
				handle?.append(line);
			};
			emit(`library_add ${library}: started (${chunks} chunk(s), ${content.length} chars)`);
			handle?.updateProgress?.("starting");
			return {
				cancel: () => {
					abort.abort();
				},
				done: (async () => {
					try {
						const result = await store.add(library, docName, content, {
							signal: abort.signal,
							onProgress: (embedded, total) => handle?.updateProgress?.(`embedded ${embedded}/${total} chunks`)
						});
						const rendered = renderAddResultText(result);
						emit(rendered);
						return {
							status: "completed",
							detail: result.reused ? `reused ${result.chunks} chunk(s)` : `indexed ${result.chunks} chunk(s)`,
							result: rendered,
							output: rendered
						};
					} catch (error) {
						const aborted = abort.signal.aborted;
						const message = error instanceof Error ? error.message : String(error);
						emit(aborted ? `cancelled: ${message}` : `failed: ${message}`);
						return aborted ? {
							status: "killed",
							detail: "cancelled"
						} : {
							status: "failed",
							detail: message
						};
					}
				})(),
				readOutput: () => progress.splice(0).join("\n")
			};
		}
	});
	return {
		kind: "background",
		jobId: String(jobId),
		library,
		chunks,
		chars: content.length
	};
}
/** `library_add` — import one md/txt/PDF/docx document by path into a library. */
function libraryAddTool(services) {
	const { store, ctx, config } = services;
	return defineTool({
		name: "library_add",
		description: "Import a local markdown, plain-text, PDF, or Word .docx document into the dsh-library knowledge base: extract text where needed, chunk it, embed it, and index it under a library name. The file must be readable through the harness filesystem service and stay under the configured size cap. Extraction failures and documents with no extractable text fail the call. Small imports return the document id synchronously. Imports above config maxSyncChunks (or calls with background: true) start a host background job and return {kind: \"background\", jobId} immediately; follow progress with job_output (or job_list/job_kill), and the completed job result carries the document id later used by library_remove/library_list.",
		parameters: {
			path: {
				type: "string",
				description: "Path to the .md/.txt/.pdf/.docx file (workspace-relative or absolute).",
				required: true
			},
			library: {
				type: "string",
				description: "Target library name (lowercase letters, digits, hyphens).",
				required: true
			},
			name: {
				type: "string",
				description: "Optional display name; defaults to the content-derived id."
			},
			background: {
				type: "boolean",
				description: "Force a host background job and return a job id immediately. Omitted: automatically backgrounded when the document exceeds config maxSyncChunks and ctx.jobs plus an agent owner are available. false: force synchronous import."
			}
		},
		output: {
			schema: { oneOf: [{
				type: "object",
				properties: {
					ok: {
						type: "boolean",
						const: true
					},
					library: { type: "string" },
					documentId: { type: "string" },
					name: { type: "string" },
					chunks: { type: "integer" },
					chars: { type: "integer" },
					reused: { type: "boolean" },
					embeddedChunks: { type: "integer" }
				},
				additionalProperties: false
			}, {
				type: "object",
				properties: {
					kind: {
						type: "string",
						const: "background",
						required: true
					},
					jobId: {
						type: "string",
						required: true
					},
					library: {
						type: "string",
						required: true
					},
					chunks: {
						type: "integer",
						required: true
					},
					chars: {
						type: "integer",
						required: true
					}
				},
				additionalProperties: false
			}] },
			render(_args, value) {
				const result = value;
				if (isBackgroundAddResult(result)) return [{
					type: "text",
					text: `Started background library_add for library ${result.library}: ${result.chunks} chunk(s), ${result.chars} chars. jobId: ${result.jobId}. Follow with job_output; cancel with job_kill; the completed document id appears in the job result.`
				}];
				return [{
					type: "text",
					text: renderAddResultText(result)
				}];
			}
		},
		async execute(args, exec) {
			const parsed = args;
			const library = assertLibraryName(parsed.library);
			const rawJobs = ctx.get("jobs");
			const jobs = rawJobs === void 0 ? void 0 : typeof rawJobs.start === "function" ? rawJobs : void 0;
			const owner = exec.agent === void 0 ? void 0 : String(exec.agent.id);
			if (parsed.background === true) {
				if (jobs === void 0) throw new Error("background mode requires the ctx.jobs service (shipped in dsh-base); rerun without background: true");
				if (owner === void 0) throw new Error("background mode requires an agent-owned execution; rerun without background: true");
			}
			if (ctx.get("fs") === void 0) throw new Error("ctx.fs is not mounted — library_add cannot read local files");
			const fs = ctx.get("fs");
			const sessionHeader = (exec.agent?.session)?.header;
			const cwd = typeof sessionHeader?.cwd === "string" ? sessionHeader.cwd : void 0;
			const target = await fs.resolve(parsed.path, {
				...cwd === void 0 ? {} : { cwd },
				signal: exec.signal
			});
			const format = documentFormatOf(target.displayPath);
			let content;
			if (format === "unsupported") throw unsupportedFormatError(target.displayPath);
			else if (format === "text") content = await fs.readText(target, exec.signal);
			else {
				const bytes = await fs.readBytes(target, exec.signal, config.maxFileBytes);
				content = format === "pdf" ? await extractPdfText(bytes, target.displayPath) : await extractDocxText(bytes, target.displayPath);
			}
			assertContentFits(content, config.maxFileBytes);
			const docName = parsed.name ?? parsed.path;
			if (parsed.background === true && jobs !== void 0 && owner !== void 0) {
				const chunks = chunkText(content, config.chunkSize, config.chunkOverlap).length;
				return startBackgroundAdd(store, jobs, owner, docName, content, library, chunks);
			}
			if (parsed.background !== false && jobs !== void 0 && owner !== void 0) {
				const chunks = chunkText(content, config.chunkSize, config.chunkOverlap).length;
				if (chunks > config.maxSyncChunks) return startBackgroundAdd(store, jobs, owner, docName, content, library, chunks);
			}
			return {
				ok: true,
				...await store.add(library, docName, content, { signal: exec.signal })
			};
		}
	});
}
/** `library_remove` — remove one document and verify the purge left no residue. */
function libraryRemoveTool(services) {
	const { store } = services;
	return defineTool({
		name: "library_remove",
		description: "Remove one document from a dsh-library index and verify the purge: deterministic signatures of the removed content are probed against the remaining chunks, and residue is reported. Returns the purge verdict.",
		parameters: {
			library: {
				type: "string",
				description: "Owning library name.",
				required: true
			},
			documentId: {
				type: "string",
				description: "Document id from library_add or library_list.",
				required: true
			}
		},
		output: {
			schema: {
				type: "object",
				properties: {
					ok: {
						type: "boolean",
						const: true
					},
					library: { type: "string" },
					documentId: { type: "string" },
					removedChunks: { type: "integer" },
					purgePassed: { type: "boolean" },
					purgeTotalFound: { type: "integer" }
				},
				additionalProperties: false
			},
			render(_args, value) {
				const result = value;
				return [{
					type: "text",
					text: `Removed ${result.documentId} from library ${result.library} (${result.removedChunks} chunk(s)). Purge verification: ${result.purgePassed ? "passed — no residue" : `FAILED — ${result.purgeTotalFound} residue hit(s)`}`
				}];
			}
		},
		async execute(args, exec) {
			const parsed = args;
			const result = await store.remove(parsed.library, parsed.documentId);
			audit(exec, "library/purge", {
				purgeId: purgeId(),
				library: result.library,
				documentId: result.documentId,
				passed: result.purgePassed,
				totalFound: result.purgeTotalFound
			});
			return {
				ok: true,
				...result
			};
		}
	});
}
/** `library_list` — document metadata of one library or every library. */
function libraryListTool(services) {
	const { store, config } = services;
	return defineTool({
		name: "library_list",
		description: "List the documents indexed in one library (or every library when omitted). Without a library filter the result is grouped by library, with the configured one-line description (libraryDescriptions), document/chunk/char totals, and the per-document entries. Metadata only — document text is never returned.",
		parameters: { library: {
			type: "string",
			description: "Optional library name filter."
		} },
		output: {
			schema: {
				type: "object",
				properties: {
					ok: {
						type: "boolean",
						const: true
					},
					entries: {
						type: "array",
						items: {
							type: "object",
							properties: {
								library: { type: "string" },
								documentId: { type: "string" },
								name: { type: "string" },
								chunks: { type: "integer" },
								chars: { type: "integer" },
								createdAt: { type: "integer" }
							},
							additionalProperties: false
						}
					},
					groups: {
						type: "array",
						items: {
							type: "object",
							properties: {
								library: { type: "string" },
								description: { type: "string" },
								documents: { type: "integer" },
								chunks: { type: "integer" },
								chars: { type: "integer" }
							},
							additionalProperties: false
						}
					}
				},
				additionalProperties: false
			},
			render(_args, value) {
				const { entries, groups } = value;
				if (entries.length === 0) return [{
					type: "text",
					text: "No documents match."
				}];
				const lines = [];
				for (const group of groups) {
					const description = group.description === "" ? "" : ` — ${group.description}`;
					lines.push(`${group.library}${description}: ${group.documents} document(s), ${group.chunks} chunk(s), ${group.chars} chars`);
					if (groups.length === 1) for (const entry of entries) lines.push(`  ${entry.documentId} ${JSON.stringify(entry.name)} — ${entry.chunks} chunk(s)`);
				}
				return [{
					type: "text",
					text: lines.join("\n")
				}];
			}
		},
		async execute(args) {
			const parsed = args;
			const entries = store.list(parsed.library);
			const byLibrary = /* @__PURE__ */ new Map();
			for (const entry of entries) {
				const group = byLibrary.get(entry.library) ?? {
					library: entry.library,
					description: config.libraryDescriptions[entry.library] ?? "",
					documents: 0,
					chunks: 0,
					chars: 0
				};
				group.documents += 1;
				group.chunks += entry.chunks;
				group.chars += entry.chars;
				byLibrary.set(entry.library, group);
			}
			return {
				ok: true,
				entries,
				groups: [...byLibrary.values()].sort((left, right) => left.library.localeCompare(right.library))
			};
		}
	});
}
/** `library_search` — the hybrid retrieval pipeline with optional injection. */
function librarySearchTool(services) {
	const { config, store } = services;
	return defineTool({
		name: "library_search",
		description: "Search a dsh-library index: hybrid semantic+keyword ranking, diversity re-rank, relevance filter, and lost-in-the-middle avoidance. Each hit carries a source marker ([1]...[n] over the result page). With inject: true the result page is injected into the calling agent (config injection.enabled) and logged as a library/inject session event.",
		parameters: {
			query: {
				type: "string",
				description: "The search query.",
				required: true
			},
			library: {
				type: "string",
				description: "Library to search.",
				required: true
			},
			topK: {
				type: "integer",
				description: "Result cap; defaults to the configured search.topK."
			},
			inject: {
				type: "boolean",
				description: "Inject the result page into the calling agent (default false)."
			},
			citeHint: {
				type: "boolean",
				description: "When injecting, add a citable source line per result (document name, chunk position, stable id) and a trailing \"keep [n] citations\" hint appended after truncation. Does not change the returned result shape."
			}
		},
		output: {
			schema: {
				type: "object",
				properties: {
					ok: {
						type: "boolean",
						const: true
					},
					library: { type: "string" },
					query: { type: "string" },
					expanded: {
						type: "array",
						items: { type: "string" }
					},
					results: {
						type: "array",
						items: {
							type: "object",
							properties: {
								chunkId: { type: "string" },
								documentId: { type: "string" },
								seq: { type: "integer" },
								snippet: { type: "string" },
								score: { type: "number" }
							},
							additionalProperties: false
						}
					},
					injected: { type: "boolean" }
				},
				additionalProperties: false
			},
			render(_args, value) {
				const result = value;
				const lines = [`Library ${result.library}: ${result.results.length} result(s) for ${JSON.stringify(result.query)}`];
				result.results.forEach((hit, index) => {
					lines.push(`[${index + 1}] ${hit.snippet}`);
				});
				return [{
					type: "text",
					text: lines.join("\n")
				}];
			}
		},
		async execute(args, exec) {
			const parsed = args;
			const hits = await store.search(parsed.library, parsed.query, parsed.topK);
			const expanded = [...expandQuery(parsed.query).translations];
			const wantInject = parsed.inject === true && config.injection.enabled;
			let injected = false;
			let page = "";
			if (wantInject && hits.length > 0 && exec.agent !== void 0) {
				const id = injectId();
				const citeHint = parsed.citeHint === true;
				const names = citeHint ? store.documentNames(parsed.library, hits.map((hit) => hit.documentId)) : /* @__PURE__ */ new Map();
				page = hits.map((hit, index) => {
					const line = `[${index + 1}] ${hit.snippet}`;
					if (!citeHint) return line;
					return `${line}\n    来源：${sanitizeSourceName(names.get(hit.documentId) ?? hit.documentId)} · chunk ${hit.seq} · id ${hit.documentId}#${hit.seq}`;
				}).join("\n\n");
				if (page.length > config.injection.maxChars) page = `${page.slice(0, config.injection.maxChars - 1)}…`;
				if (citeHint) page += `\n\n引用本文时保留 [n] 标记：每条 [n] 指向上面第 n 条结果（来源与 chunk 位置已标注）；可用 library_cite_check 反查。`;
				const message = {
					id: MessageId(`library-inject-${id}`),
					role: "user",
					content: [{
						type: "text",
						text: `Library results for ${JSON.stringify(parsed.query)} (library ${parsed.library}, injectId ${id}):\n\n${page}`
					}],
					source: { kind: "dsh-library" }
				};
				exec.agent.inject(message);
				audit(exec, "library/inject", {
					injectId: id,
					library: parsed.library,
					query: parsed.query,
					chunks: hits.map((hit) => hit.chunkId),
					chars: page.length
				});
				injected = true;
			}
			return {
				ok: true,
				library: parsed.library,
				query: parsed.query,
				expanded,
				results: hits,
				injected
			};
		}
	});
}
/** `library_cite_check` — verify `[n]` citations against the search result page. */
function libraryCiteCheckTool(services) {
	const { store } = services;
	return defineTool({
		name: "library_cite_check",
		description: "Verify the [n] citations in an answer against the library: the sources are the search result page for the given query (the same pipeline library_search runs), and each citation is checked with a fuzzy token match AND a semantic similarity against its chunk. Returns one verdict per citation.",
		parameters: {
			library: {
				type: "string",
				description: "Library the citations should point into.",
				required: true
			},
			query: {
				type: "string",
				description: "The query whose result page the answer cites.",
				required: true
			},
			answer: {
				type: "string",
				description: "The answer text containing [n] citation markers.",
				required: true
			}
		},
		output: {
			schema: {
				type: "object",
				properties: {
					ok: {
						type: "boolean",
						const: true
					},
					library: { type: "string" },
					query: { type: "string" },
					total: { type: "integer" },
					valid: { type: "integer" },
					details: {
						type: "array",
						items: {
							type: "object",
							properties: {
								citation: { type: "string" },
								sourceDocumentId: { type: "string" },
								sourceSeq: { type: "integer" },
								valid: { type: "boolean" },
								fuzzyScore: { type: "integer" },
								semanticSimilarity: { type: "number" },
								reason: { type: "string" }
							},
							additionalProperties: false
						}
					}
				},
				additionalProperties: false
			},
			render(_args, value) {
				const report = value;
				const lines = [`Citation check: ${report.valid}/${report.total} valid (query ${JSON.stringify(report.query)})`];
				for (const detail of report.details) lines.push(`${detail.citation} ${detail.valid ? "valid" : "INVALID"} — fuzzy ${detail.fuzzyScore}, semantic ${detail.semanticSimilarity}${detail.reason === "" ? "" : ` (${detail.reason})`}`);
				return [{
					type: "text",
					text: lines.join("\n")
				}];
			}
		},
		async execute(args) {
			const parsed = args;
			return {
				ok: true,
				...await store.citeCheck(parsed.library, parsed.query, parsed.answer)
			};
		}
	});
}
/** `library_diagnose` — chunk/duplicate/self-retrieval/middle-penalty report. */
function libraryDiagnoseTool(services) {
	const { store } = services;
	return defineTool({
		name: "library_diagnose",
		description: "Diagnose one library: chunk-size histogram, near-duplicate chunk pairs, a self-retrieval probe (sampled chunks searched with their own text), and the lost-in-the-middle penalty over the ranked chunk list.",
		parameters: { library: {
			type: "string",
			description: "Library to diagnose.",
			required: true
		} },
		output: {
			schema: {
				type: "object",
				properties: {
					ok: {
						type: "boolean",
						const: true
					},
					library: { type: "string" },
					documents: { type: "integer" },
					chunks: { type: "integer" },
					histogram: {
						type: "object",
						properties: {
							buckets: {
								type: "array",
								items: {
									type: "object",
									properties: {
										label: { type: "string" },
										min: { type: "integer" },
										max: { oneOf: [{ type: "integer" }, { type: "null" }] },
										count: { type: "integer" }
									},
									additionalProperties: false
								}
							},
							minChars: { type: "integer" },
							maxChars: { type: "integer" },
							meanChars: { type: "number" },
							totalChars: { type: "integer" }
						},
						additionalProperties: false
					},
					duplicatePairs: { type: "integer" },
					selfRetrieval: {
						type: "object",
						properties: {
							probes: { type: "integer" },
							topKHit: { type: "integer" }
						},
						additionalProperties: false
					},
					middlePenalty: { type: "number" }
				},
				additionalProperties: false
			},
			render(_args, value) {
				const report = value;
				return [{
					type: "text",
					text: `Library ${report.library}: ${report.documents} document(s), ${report.chunks} chunk(s), mean chunk ${Math.round(report.histogram.meanChars)} chars, ${report.duplicatePairs} duplicate pair(s), self-retrieval ${report.selfRetrieval.topKHit}/${report.selfRetrieval.probes}, middle penalty ${report.middlePenalty.toFixed(2)}.`
				}];
			}
		},
		async execute(args) {
			const parsed = args;
			const report = await store.diagnose(parsed.library);
			return {
				ok: true,
				library: report.library,
				documents: report.documents,
				chunks: report.chunks,
				histogram: {
					...report.histogram,
					buckets: [...report.histogram.buckets]
				},
				duplicatePairs: report.duplicatePairs,
				selfRetrieval: report.selfRetrieval,
				middlePenalty: report.middlePenalty
			};
		}
	});
}
export { CHUNK_SIZE_BUCKETS, CommandEmbedder, Config, DEFAULT_MAX_SYNC_CHUNKS, HashEmbedder, INJECT_EVENT, LIBRARY_NAME, LibraryStore, OllamaEmbedder, OpenAiEmbedder, PROBE_PREFIX, PURGE_EVENT, allTools, appendAuditEvent, apply, avoidLostMiddle, buildProbePrompt, checkDiversity, checkEmbeddingDrift, chunkHash, chunkSizeHistogram, chunkText, cosine, embedHash, extractCitationNumbers, extractCitations, extractContext, extractSentenceWithCitation, filterDocuments, findDuplicateChunks, formatFewShotPrompt, fuzzyPartialRatio, inject, insertProbe, legacyLibraryDomainSpec, libraryDomainSpec, makeProbe, maximalMarginalRelevance, middlePenalty, name, openLibraryDomain, planIncrementalSync, positionBins, probeOllama, resolveConfig, resolveEmbedder, sampleSignatures, scoreBatch, scoreRelevance, selectFewShot, splitCommandLine, successByPosition, validateCitation, validateCitations, validateEmbedderCommand, validateQaPair, verifyPurge, verifyReferences };
