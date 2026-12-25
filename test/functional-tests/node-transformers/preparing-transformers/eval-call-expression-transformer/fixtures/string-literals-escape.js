function foo (object) {
    return eval('["a\\nb", "it\'s", "c\\\\d", object.key]');
}

return foo({ key: 'value' });
