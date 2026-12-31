(function () {
    const result = [];

    foo: for (let i = 0; i < 2; i++) {
        (() => {
            foo: for (let j = 0; j < 2; j++) {
                for (;;) {
                    result.push(`${i}-${j}`);

                    continue foo;
                }
            }
        })();

        baz: for (;;) {
            continue foo;
        }
    }

    return result;
})();
