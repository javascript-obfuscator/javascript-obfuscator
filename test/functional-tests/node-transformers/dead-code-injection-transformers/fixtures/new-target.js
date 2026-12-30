function Foo () {
    if (true) {
        this.isNew = new.target !== undefined;
    }
}

function bar (a) {
    if (a) {
        a++;
    }

    if (a > 2) {
        a++;
    }

    if (a > 3) {
        a++;
    }

    if (a > 4) {
        a++;
    }

    return a;
}

if (true) {
    if (true) {
        result = [new Foo().isNew, bar(1), bar(5)].join();
    }
}
