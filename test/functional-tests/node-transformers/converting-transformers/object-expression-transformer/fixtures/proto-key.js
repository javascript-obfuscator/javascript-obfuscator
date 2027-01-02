function describe(object) {
    return [Object.keys(object), object.inherited, Object.getPrototypeOf(object) === Object.prototype];
}

function create(__proto__) {
    return { foo: 1, __proto__ };
}

function createInsideIgnoredCode(__proto__) {
    // javascript-obfuscator:disable
    const object = { foo: 1, __proto__ };
    // javascript-obfuscator:enable

    return object;
}

const prototype = { inherited: 2 };

return JSON.stringify([
    describe(create(prototype)),
    describe(createInsideIgnoredCode(prototype)),
    describe({ __proto__: prototype })
]);
