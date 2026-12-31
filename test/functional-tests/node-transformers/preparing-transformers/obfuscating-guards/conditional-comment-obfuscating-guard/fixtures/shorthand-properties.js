(function () {
    var foo = 1;
    let bar;
    let baz;

    // javascript-obfuscator:disable
    ({ bar, baz = 3 } = { bar: 2 });
    var result = { foo, bar, baz };
    // javascript-obfuscator:enable

    return JSON.stringify(result);
})();
