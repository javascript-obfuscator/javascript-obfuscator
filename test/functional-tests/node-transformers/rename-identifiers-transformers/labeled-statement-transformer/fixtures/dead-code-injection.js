(function () {
    const result = [];

    function foo(value) {
        if (value) {
            inner: {
                result.push('foo');
            }
        }
    }

    function bar(value) {
        if (value) {
            inner: {
                result.push('bar');
            }
        }
    }

    function baz(value) {
        if (value) {
            inner: {
                result.push('baz');
            }
        }
    }

    a: for (let i = 0; i < 2; i++) {
        b: for (;;) {
            c: for (;;) {
                if (i < 2) {
                    foo(true);
                    bar(true);
                    baz(true);
                }

                continue a;
            }
        }
    }

    return result;
})();
