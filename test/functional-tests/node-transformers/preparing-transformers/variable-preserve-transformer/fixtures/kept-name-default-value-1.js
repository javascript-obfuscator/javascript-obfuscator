(function () {
    let calls = 0;

    function sum ({ a, b = 5, c = 6 }) {
        calls++;

        return a + b + c;
    }

    const result = sum({ a: 1 });

    return [result, calls];
})();
