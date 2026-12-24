let result = [];
let count = 0;
let item;

// the limit keeps the test finite if the object isn't created again
for (; (item = { value: count, foo: 'bar' }).value < 3 && result.length < 5; count++) {
    result.push(item.value);
}

return result.join();
