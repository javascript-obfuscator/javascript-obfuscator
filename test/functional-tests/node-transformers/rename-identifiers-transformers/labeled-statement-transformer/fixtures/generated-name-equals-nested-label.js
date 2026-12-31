(function () {
    let steps = 0;

    b: for (let i = 0; i < 3; i++) {
        a: for (;;) {
            steps++;

            if (steps > 10) {
                break b;
            }

            continue b;
        }
    }

    return steps;
})();
