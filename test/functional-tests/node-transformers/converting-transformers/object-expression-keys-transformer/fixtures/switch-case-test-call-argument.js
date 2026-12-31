function getFoo (object) {
    return object.foo;
}

switch ('bar') {
    case 'baz':
        return 1;
    case getFoo({ foo: 'bar' }):
        return 2;
    default:
        return 3;
}
