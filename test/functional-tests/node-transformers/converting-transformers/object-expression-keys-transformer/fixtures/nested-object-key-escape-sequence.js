function createNode(value) {
    return {
        value,
        'nested key': {
            content: value,
            precedence: 1
        },
        'x-verbatim-property': {
            content: value
        }
    };
}

return JSON.stringify(createNode('a'));
