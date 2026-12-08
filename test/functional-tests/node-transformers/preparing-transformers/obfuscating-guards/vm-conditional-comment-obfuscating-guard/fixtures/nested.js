function outer() {
    var outerLocal = 'outer-value';

    /* javascript-obfuscator:vm */
    function inner() {
        var nestedSecret = 'nested-secret';
        return nestedSecret;
    }

    return outerLocal + inner();
}
