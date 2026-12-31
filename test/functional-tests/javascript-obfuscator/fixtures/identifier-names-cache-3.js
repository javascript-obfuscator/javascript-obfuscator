var foo = 1;

for (const name of [foo]) {
    try {
        var bar = name;
    } catch (event) {}
}

if (foo) {
    function baz () {}
}
