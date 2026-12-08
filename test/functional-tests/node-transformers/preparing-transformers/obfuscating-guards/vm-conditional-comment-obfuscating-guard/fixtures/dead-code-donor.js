(function () {
    if (true) {
        var foo = function () { console.log('abc'); };
        var bar = function () { console.log('def'); };
        var baz = function () { console.log('ghi'); };
        var bark = function () { console.log('jkl'); };
        var hawk = function () { console.log('mno'); };

        /* javascript-obfuscator:vm */
        function sensitiveFunction() {
            console.log('donor-marker-string');
        }

        foo();
        bar();
        baz();
        bark();
        hawk();
        sensitiveFunction();
    }
})();
