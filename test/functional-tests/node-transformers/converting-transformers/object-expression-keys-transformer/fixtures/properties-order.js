const key = 'foo';
const computedKey = { foo: 1, [key + '']: 2, bar: 3 };
const getter = { foo: 1, get bar () { return 2; }, baz: 3 };
const superMethod = { foo: 1, bar () { return super.bar; }, baz: 3 };

return JSON.stringify([computedKey, getter, Object.keys(superMethod)]);
