(function () {
    function sum () {
        // javascript-obfuscator:disable
        const a = 1, b = 2, c = 3;
        // javascript-obfuscator:enable
        const suffix = 'value';

        return a + b + c + suffix;
    }

    return sum();
})();
