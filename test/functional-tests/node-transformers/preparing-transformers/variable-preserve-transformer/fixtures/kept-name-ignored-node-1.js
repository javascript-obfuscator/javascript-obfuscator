(function () {
    let calls = 0;

    function sum () {
        // javascript-obfuscator:disable
        const a = 1, b = 5, c = 6;
        // javascript-obfuscator:enable
        calls++;

        return a + b + c;
    }

    const result = sum();

    return [result, calls];
})();
