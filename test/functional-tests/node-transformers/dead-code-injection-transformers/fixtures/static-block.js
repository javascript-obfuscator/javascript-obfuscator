(function () {
    function foo (a) {
        if (a > 3) {
            return 3;
        }

        if (a > 2) {
            return 2;
        }

        if (a > 1) {
            return 1;
        }

        for (const b of [a]) {
            return b;
        }
    }

    class Bar {
        static items = [];

        static {
            for (const item of [0, 2, 4]) {
                this.items.push(foo(item));
            }

            if (this.items.length === 3) {
                const add = (item) => {
                    if (item) {
                        this.items.push(item);
                    }
                };

                add(5);
            }
        }
    }

    return Bar.items.join();
})();
