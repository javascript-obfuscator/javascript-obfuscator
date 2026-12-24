class Foo {
    #bar;

    static has(object) {
        return #bar in object;
    }
}

return [Foo.has(new Foo()), Foo.has({})].join();
