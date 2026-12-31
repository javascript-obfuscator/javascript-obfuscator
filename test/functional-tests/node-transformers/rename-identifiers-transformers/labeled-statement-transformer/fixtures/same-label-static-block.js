(function () {
    const result = [];

    foo: for (let i = 0; i < 2; i++) {
        class Bar {
            static {
                foo: for (let j = 0; j < 2; j++) {
                    for (;;) {
                        result.push(`${i}-${j}`);

                        continue foo;
                    }
                }
            }
        }

        baz: for (;;) {
            continue foo;
        }
    }

    return result;
})();
