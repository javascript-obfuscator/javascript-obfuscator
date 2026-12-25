class Foo {
    #bar;

    /* javascript-obfuscator:vm */
    static has(object) {
        return #bar in object;
    }
}

return [Foo.has(new Foo()), Foo.has({})].join();
