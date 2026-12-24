return (function () {
    const foo = {
        isObject () {
            return super.constructor === Object;
        },
        bar: 1
    };

    return foo.isObject();
})();
