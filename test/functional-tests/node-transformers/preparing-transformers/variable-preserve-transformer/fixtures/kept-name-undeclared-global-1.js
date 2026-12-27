(function () {
    let calls = 0;

    function sum () {
        calls++;

        return a + b + c;
    }

    const result = sum();

    return [result, calls];
})();
