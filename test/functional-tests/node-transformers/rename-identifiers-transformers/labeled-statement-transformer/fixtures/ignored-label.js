(function () {
    const result = [];

    foo: for (let i = 0; i < 2; i++) {
        // javascript-obfuscator:disable
        a: for (;;) {
            b: for (;;) {
                // javascript-obfuscator:enable
                bar: for (;;) {
                    result.push(i);

                    if (i) {
                        continue foo;
                    }

                    break a;
                }
            }
        }
    }

    return result;
})();
