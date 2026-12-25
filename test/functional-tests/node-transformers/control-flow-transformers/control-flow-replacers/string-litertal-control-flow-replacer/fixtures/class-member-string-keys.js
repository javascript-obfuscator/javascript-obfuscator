(function () {
    class Foo {
        'constructor'(value) {
            this.value = value;
        }

        'method'() {
            return this.value;
        }

        get 'getter'() {
            return 2;
        }

        static 'staticMethod'() {
            return 3;
        }

        'field' = 4;

        ['computed']() {
            return 5;
        }
    }

    const foo = new Foo(1);

    return [foo.method(), foo.getter, Foo.staticMethod(), foo.field, foo.computed()].join();
})();
