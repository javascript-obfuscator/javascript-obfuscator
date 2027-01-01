import { assert } from 'chai';

import { IdentifierNamesGenerator } from '../../../../../src/enums/generators/identifier-names-generators/IdentifierNamesGenerator';

import { NO_ADDITIONAL_NODES_PRESET } from '../../../../../src/options/presets/NoCustomNodes';

import { readFileAsString } from '../../../../helpers/readFileAsString';

import { JavaScriptObfuscator } from '../../../../../src/JavaScriptObfuscatorFacade';

describe('ObjectExpressionKeysTransformer', () => {
    const variableMatch: string = '_0x([a-f0-9]){4,6}';

    describe('transformation of object keys', () => {
        describe('Variant #1: simple', () => {
            const match: string =
                `` +
                `var ${variableMatch} *= *{};` +
                `${variableMatch}\\['foo'] *= *'bar';` +
                `${variableMatch}\\['baz'] *= *'bark';` +
                ``;
            const regExp: RegExp = new RegExp(match);

            let obfuscatedCode: string;

            before(() => {
                const code: string = readFileAsString(__dirname + '/fixtures/simple.js');

                obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                    ...NO_ADDITIONAL_NODES_PRESET,
                    transformObjectKeys: true
                }).getObfuscatedCode();
            });

            it('should correctly transform object keys', () => {
                assert.match(obfuscatedCode, regExp);
            });
        });

        describe('Variant #2: variable declaration without initialization', () => {
            const match: string =
                `` +
                `var ${variableMatch};` +
                `var ${variableMatch} *= *{};` +
                `${variableMatch}\\['foo'] *= *'bar';` +
                `${variableMatch}\\['baz'] *= *'bark';` +
                `${variableMatch} *= *${variableMatch};` +
                ``;
            const regExp: RegExp = new RegExp(match);

            let obfuscatedCode: string;

            before(() => {
                const code: string = readFileAsString(
                    __dirname + '/fixtures/variable-declaration-without-initialization.js'
                );

                obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                    ...NO_ADDITIONAL_NODES_PRESET,
                    transformObjectKeys: true
                }).getObfuscatedCode();
            });

            it('should transform object keys', () => {
                assert.match(obfuscatedCode, regExp);
            });
        });

        describe('Variant #3: return statement', () => {
            const match: string =
                `` +
                `var ${variableMatch} *= *{};` +
                `${variableMatch}\\['foo'] *= *'bar';` +
                `${variableMatch}\\['baz'] *= *'bark';` +
                `return *${variableMatch};` +
                ``;
            const regExp: RegExp = new RegExp(match);

            let obfuscatedCode: string;

            before(() => {
                const code: string = readFileAsString(__dirname + '/fixtures/return-statement.js');

                obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                    ...NO_ADDITIONAL_NODES_PRESET,
                    transformObjectKeys: true
                }).getObfuscatedCode();
            });

            it('shouldn transform object keys', () => {
                assert.match(obfuscatedCode, regExp);
            });
        });

        describe('Variant #4: object expression inside array expression', () => {
            const match: string =
                `` +
                `var ${variableMatch} *= *{};` +
                `${variableMatch}\\['foo'] *= *'bar';` +
                `${variableMatch}\\['baz'] *= *'bark';` +
                `var ${variableMatch} *= *\\[${variableMatch}];` +
                ``;
            const regExp: RegExp = new RegExp(match);

            let obfuscatedCode: string;

            before(() => {
                const code: string = readFileAsString(
                    __dirname + '/fixtures/object-expression-inside-array-expression.js'
                );

                obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                    ...NO_ADDITIONAL_NODES_PRESET,
                    transformObjectKeys: true
                }).getObfuscatedCode();
            });

            it('shouldn transform object keys', () => {
                assert.match(obfuscatedCode, regExp);
            });
        });

        describe('Variant #5: object expression inside call expression', () => {
            const match: string =
                `` +
                `var ${variableMatch} *= *{};` +
                `${variableMatch}\\['foo'] *= *'bar';` +
                `${variableMatch}\\['baz'] *= *'bark';` +
                `console\\['log']\\(${variableMatch}\\);` +
                ``;
            const regExp: RegExp = new RegExp(match);

            let obfuscatedCode: string;

            before(() => {
                const code: string = readFileAsString(
                    __dirname + '/fixtures/object-expression-inside-call-expression.js'
                );

                obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                    ...NO_ADDITIONAL_NODES_PRESET,
                    transformObjectKeys: true
                }).getObfuscatedCode();
            });

            it('shouldn transform object keys', () => {
                assert.match(obfuscatedCode, regExp);
            });
        });

        describe('Variant #6: nested objects #1', () => {
            const match: string =
                `` +
                `var ${variableMatch} *= *{};` +
                `${variableMatch}\\['baz'] *= *'bark';` +
                `var ${variableMatch} *= *{};` +
                `${variableMatch}\\['inner1'] *= *${variableMatch};` +
                `var ${variableMatch} *= *{};` +
                `${variableMatch}\\['foo'] *= *'bar';` +
                `${variableMatch}\\['inner'] *= *${variableMatch};` +
                `var object *= *${variableMatch};` +
                ``;
            const regExp: RegExp = new RegExp(match);

            let obfuscatedCode: string;

            before(() => {
                const code: string = readFileAsString(__dirname + '/fixtures/nested-objects-1.js');

                obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                    ...NO_ADDITIONAL_NODES_PRESET,
                    transformObjectKeys: true
                }).getObfuscatedCode();
            });

            it('should correctly transform object keys', () => {
                assert.match(obfuscatedCode, regExp);
            });
        });

        describe('Variant #7: nested objects #2', () => {
            const match: string =
                `` +
                `var ${variableMatch} *= *{};` +
                `${variableMatch}\\['hawk'] *= *'geek';` +
                `var ${variableMatch} *= *{};` +
                `${variableMatch}\\['baz'] *= *'bark';` +
                `${variableMatch}\\['inner1'] *= *${variableMatch};` +
                `${variableMatch}\\['cow'] *= *'bear';` +
                `var ${variableMatch} *= *{};` +
                `${variableMatch}\\['foo'] *= *'bar';` +
                `${variableMatch}\\['inner'] *= *${variableMatch};` +
                `${variableMatch}\\['ball'] *= *'door';` +
                `var object *= *${variableMatch};` +
                ``;
            const regExp: RegExp = new RegExp(match);

            let obfuscatedCode: string;

            before(() => {
                const code: string = readFileAsString(__dirname + '/fixtures/nested-objects-2.js');

                obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                    ...NO_ADDITIONAL_NODES_PRESET,
                    transformObjectKeys: true
                }).getObfuscatedCode();
            });

            it('should correctly transform object keys', () => {
                assert.match(obfuscatedCode, regExp);
            });
        });

        describe('Variant #8: nested objects #3', () => {
            const match: string =
                `` +
                `var ${variableMatch} *= *{};` +
                `${variableMatch}\\['hawk'] *= *'geek';` +
                `var ${variableMatch} *= *{};` +
                `${variableMatch}\\['baz'] *= *'bark';` +
                `${variableMatch}\\['inner1'] *= *${variableMatch};` +
                `${variableMatch}\\['cow'] *= *'bear';` +
                `var ${variableMatch} *= *{};` +
                `${variableMatch}\\['foo'] *= *'bar';` +
                `${variableMatch}\\['inner'] *= *${variableMatch};` +
                `${variableMatch}\\['ball'] *= *'door';` +
                `return ${variableMatch};` +
                ``;
            const regExp: RegExp = new RegExp(match);

            let obfuscatedCode: string;

            before(() => {
                const code: string = readFileAsString(__dirname + '/fixtures/nested-objects-3.js');

                obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                    ...NO_ADDITIONAL_NODES_PRESET,
                    transformObjectKeys: true
                }).getObfuscatedCode();
            });

            it('should correctly transform object keys', () => {
                assert.match(obfuscatedCode, regExp);
            });
        });

        describe('Variant #9: correct integration with control flow flattening object #1', () => {
            const match: string =
                `` +
                `var ${variableMatch} *= *{};` +
                `${variableMatch}\\['\\w{5}'] *= *function *\\(${variableMatch}, *${variableMatch}\\) *{` +
                `return *${variableMatch} *\\+ *${variableMatch};` +
                `};` +
                `var ${variableMatch} *= *${variableMatch};` +
                `var ${variableMatch} *= *${variableMatch}\\['\\w{5}']\\(0x1, *0x2\\);` +
                ``;
            const regExp: RegExp = new RegExp(match);

            let obfuscatedCode: string;

            before(() => {
                const code: string = readFileAsString(
                    __dirname + '/fixtures/integration-with-control-flow-flattening-1.js'
                );

                obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                    ...NO_ADDITIONAL_NODES_PRESET,
                    controlFlowFlattening: true,
                    controlFlowFlatteningThreshold: 1,
                    transformObjectKeys: true
                }).getObfuscatedCode();
            });

            it('should correctly transform object keys', () => {
                assert.match(obfuscatedCode, regExp);
            });
        });

        describe('Variant #10: correct integration with control flow flattening object #2', () => {
            const match: string =
                `` +
                `var ${variableMatch} *= *{};` +
                `${variableMatch}\\['\\w{5}'] *= *function *\\(${variableMatch}, *${variableMatch}\\) *{` +
                `return *${variableMatch} *\\+ *${variableMatch};` +
                `};` +
                `var ${variableMatch} *= *${variableMatch};` +
                `var ${variableMatch} *= *{};` +
                `${variableMatch}\\['foo'] *= *0x1;` +
                `var ${variableMatch} *= *{};` +
                `${variableMatch}\\['bar'] *= *0x2;` +
                `var ${variableMatch} *= *${variableMatch}\\['\\w{5}']\\(${variableMatch}\\['foo'], *${variableMatch}\\['bar']\\);` +
                ``;
            const regExp: RegExp = new RegExp(match);

            let obfuscatedCode: string;

            before(() => {
                const code: string = readFileAsString(
                    __dirname + '/fixtures/integration-with-control-flow-flattening-2.js'
                );

                obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                    ...NO_ADDITIONAL_NODES_PRESET,
                    controlFlowFlattening: true,
                    controlFlowFlatteningThreshold: 1,
                    transformObjectKeys: true
                }).getObfuscatedCode();
            });

            it('should correctly transform object keys', () => {
                assert.match(obfuscatedCode, regExp);
            });
        });

        describe('Variant #11: variable declarator object call inside other variable declarator', () => {
            describe('Variant #1', () => {
                const match: string =
                    `` +
                    `var ${variableMatch} *= *{};` +
                    `${variableMatch}\\['foo'] *= *'foo';` +
                    `var ${variableMatch} *= *${variableMatch}, *` +
                    `${variableMatch} *= *${variableMatch}\\['foo'];` +
                    ``;
                const regExp: RegExp = new RegExp(match);

                let obfuscatedCode: string;

                before(() => {
                    const code: string = readFileAsString(
                        __dirname + '/fixtures/variable-declarator-with-object-call-4.js'
                    );

                    obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                        ...NO_ADDITIONAL_NODES_PRESET,
                        transformObjectKeys: true
                    }).getObfuscatedCode();
                });

                it('should transform object keys', () => {
                    assert.match(obfuscatedCode, regExp);
                });
            });

            describe('Variant #2', () => {
                const match: string =
                    `` +
                    `var ${variableMatch} *= *{};` +
                    `${variableMatch}\\['foo'] *= *'foo';` +
                    `var ${variableMatch} *= *${variableMatch}, *` +
                    `${variableMatch} *= *\\[${variableMatch}\\['foo']];` +
                    ``;
                const regExp: RegExp = new RegExp(match);

                let obfuscatedCode: string;

                before(() => {
                    const code: string = readFileAsString(
                        __dirname + '/fixtures/variable-declarator-with-object-call-5.js'
                    );

                    obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                        ...NO_ADDITIONAL_NODES_PRESET,
                        transformObjectKeys: true
                    }).getObfuscatedCode();
                });

                it('should transform object keys', () => {
                    assert.match(obfuscatedCode, regExp);
                });
            });

            describe('Variant #3', () => {
                const match: string =
                    `` + `var ${variableMatch} *= *0x1, *${variableMatch} *= *{'foo' *: *${variableMatch}};` + ``;
                const regExp: RegExp = new RegExp(match);

                let obfuscatedCode: string;

                before(() => {
                    const code: string = readFileAsString(
                        __dirname + '/fixtures/variable-declarator-with-object-call-6.js'
                    );

                    obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                        ...NO_ADDITIONAL_NODES_PRESET,
                        transformObjectKeys: true
                    }).getObfuscatedCode();
                });

                it('should transform object keys', () => {
                    assert.match(obfuscatedCode, regExp);
                });
            });
        });

        describe('Variant #12: assignment expression and member expression', () => {
            const match: string =
                `` +
                `var ${variableMatch}; *` +
                `var ${variableMatch} *= *{}; *` +
                `${variableMatch}\\['foo'] *= *'bar';` +
                `\\(${variableMatch} *= *${variableMatch}\\)\\['baz'] *= *${variableMatch}\\['foo'];` +
                ``;
            const regExp: RegExp = new RegExp(match);

            let obfuscatedCode: string;

            before(() => {
                const code: string = readFileAsString(
                    __dirname + '/fixtures/assignment-expression-and-member-expression.js'
                );

                obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                    ...NO_ADDITIONAL_NODES_PRESET,
                    transformObjectKeys: true
                }).getObfuscatedCode();
            });

            it('should transform object keys', () => {
                assert.match(obfuscatedCode, regExp);
            });
        });

        describe('Variant #13: should keep numeric object keys', () => {
            const match: string =
                `` +
                `var ${variableMatch} *= *{};` +
                `${variableMatch}\\['0'] *= *'foo';` +
                `${variableMatch}\\['bar'] *= *'bar';` +
                `${variableMatch}\\['2'] *= *'baz';` +
                ``;
            const regExp: RegExp = new RegExp(match);

            let obfuscatedCode: string;

            before(() => {
                const code: string = readFileAsString(__dirname + '/fixtures/numeric-keys.js');

                obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                    ...NO_ADDITIONAL_NODES_PRESET,
                    transformObjectKeys: true
                }).getObfuscatedCode();
            });

            it('should correctly transform object keys', () => {
                assert.match(obfuscatedCode, regExp);
            });
        });

        describe('Variant #14: template literal', () => {
            const match: string =
                `` +
                `var ${variableMatch} *= *{};` +
                `${variableMatch}\\['foo'] *= *'bar';` +
                `${variableMatch}\\['baz'] *= *'bark';` +
                `var foo *= *''\\['concat']\\(_0x[a-f0-9]{4,6}\\);` +
                ``;
            const regExp: RegExp = new RegExp(match);

            let obfuscatedCode: string;

            before(() => {
                const code: string = readFileAsString(__dirname + '/fixtures/template-literal.js');

                obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                    ...NO_ADDITIONAL_NODES_PRESET,
                    transformObjectKeys: true
                }).getObfuscatedCode();
            });

            it('shouldn transform object keys', () => {
                assert.match(obfuscatedCode, regExp);
            });
        });

        describe('Variant #15: function default values', () => {
            // issue https://github.com/javascript-obfuscator/javascript-obfuscator/issues/516
            describe('Variant #1: base', () => {
                const match: string =
                    `` +
                    `^function test *\\(${variableMatch} *= *0x1, *${variableMatch} *= *{'value' *: *0x1}\\) *{ *}` +
                    ``;
                const regExp: RegExp = new RegExp(match);

                let obfuscatedCode: string;

                before(() => {
                    const code: string = readFileAsString(__dirname + '/fixtures/function-default-values.js');

                    obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                        ...NO_ADDITIONAL_NODES_PRESET,
                        transformObjectKeys: true
                    }).getObfuscatedCode();
                });

                it('shouldn ignore default parameter object', () => {
                    assert.match(obfuscatedCode, regExp);
                });
            });

            describe('Variant #2: mangled identifier names', () => {
                const match1: string = `` + `^function foo *\\(a *= *{'bar' *: *0x1}\\) *{ *}` + ``;
                const match2: string = `` + `function baz *\\(a *= *{'bark' *: *0x1}\\) *{ *}$` + ``;
                const regExp1: RegExp = new RegExp(match1);
                const regExp2: RegExp = new RegExp(match2);

                let obfuscatedCode: string;

                before(() => {
                    const code: string = readFileAsString(
                        __dirname + '/fixtures/function-default-values-mangled-name.js'
                    );

                    obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                        ...NO_ADDITIONAL_NODES_PRESET,
                        identifierNamesGenerator: IdentifierNamesGenerator.MangledIdentifierNamesGenerator,
                        transformObjectKeys: true
                    }).getObfuscatedCode();
                });

                it('Match #1: shouldn ignore default parameter object', () => {
                    assert.match(obfuscatedCode, regExp1);
                });

                it('Match #2: shouldn ignore default parameter object', () => {
                    assert.match(obfuscatedCode, regExp2);
                });
            });
        });

        // issue https://github.com/javascript-obfuscator/javascript-obfuscator/issues/516
        describe('Variant #16: object expression inside variable declaration', () => {
            describe('Without reference on other property', () => {
                describe('Variant #1: Single variable declarator and object expression parent node is expression node', () => {
                    const match: string =
                        `` +
                        `var passthrough *= *${variableMatch} *=> *${variableMatch};` +
                        `var ${variableMatch} *= *{};` +
                        `${variableMatch}\\['foo'] *= *0x1;` +
                        `var foo *= *passthrough *\\(${variableMatch}\\);` +
                        ``;
                    const regExp: RegExp = new RegExp(match);

                    let obfuscatedCode: string;

                    before(() => {
                        const code: string = readFileAsString(
                            __dirname + '/fixtures/object-expression-inside-variable-declaration-1.js'
                        );

                        obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                            ...NO_ADDITIONAL_NODES_PRESET,
                            transformObjectKeys: true
                        }).getObfuscatedCode();
                    });

                    it('should transform object expression keys', () => {
                        assert.match(obfuscatedCode, regExp);
                    });
                });

                describe('Variant #2: Multiple variable declarators and object expression parent node is variable declarator node', () => {
                    const match: string =
                        `` +
                        `var ${variableMatch} *= *{};` +
                        `${variableMatch}\\['foo'] *= *0x1;` +
                        `var ${variableMatch} *= *{};` +
                        `${variableMatch}\\['bar'] *= *0x2;` +
                        `var foo *= *${variableMatch}, *bar *= *${variableMatch};` +
                        ``;
                    const regExp: RegExp = new RegExp(match);

                    let obfuscatedCode: string;

                    before(() => {
                        const code: string = readFileAsString(
                            __dirname + '/fixtures/object-expression-inside-variable-declaration-2.js'
                        );

                        obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                            ...NO_ADDITIONAL_NODES_PRESET,
                            transformObjectKeys: true
                        }).getObfuscatedCode();
                    });

                    it('should transform object expressions keys', () => {
                        assert.match(obfuscatedCode, regExp);
                    });
                });
            });

            describe('With reference on other property', () => {
                describe('Variant #1: Object expression parent node is variable declarator node', () => {
                    const match: string =
                        `` +
                        `var passthrough *= *${variableMatch} *=> *${variableMatch};` +
                        `var ${variableMatch} *= *{};` +
                        `${variableMatch}\\['foo'] *= *0x1;` +
                        `var foo *= *${variableMatch}, *bar *= *{'bar': *foo\\['foo']};` +
                        ``;
                    const regExp: RegExp = new RegExp(match);

                    let obfuscatedCode: string;

                    before(() => {
                        const code: string = readFileAsString(
                            __dirname + '/fixtures/object-expression-inside-variable-declaration-3.js'
                        );

                        obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                            ...NO_ADDITIONAL_NODES_PRESET,
                            transformObjectKeys: true
                        }).getObfuscatedCode();
                    });

                    it('should transform first object expression keys and ignore second object expression keys', () => {
                        assert.match(obfuscatedCode, regExp);
                    });
                });

                describe('Variant #2: Object expression parent node is any expression node', () => {
                    const match: string =
                        `` +
                        `var passthrough *= *${variableMatch} *=> *${variableMatch};` +
                        `var ${variableMatch} *= *{};` +
                        `${variableMatch}\\['foo'] *= *0x1;` +
                        `var foo *= *${variableMatch}, *bar *= *passthrough *\\({ *'bar' *: *foo\\['foo'] *}\\);` +
                        ``;
                    const regExp: RegExp = new RegExp(match);

                    let obfuscatedCode: string;

                    before(() => {
                        const code: string = readFileAsString(
                            __dirname + '/fixtures/object-expression-inside-variable-declaration-4.js'
                        );

                        obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                            ...NO_ADDITIONAL_NODES_PRESET,
                            transformObjectKeys: true
                        }).getObfuscatedCode();
                    });

                    it('should transform first object expression keys and ignore second object expression keys', () => {
                        assert.match(obfuscatedCode, regExp);
                    });
                });
            });
        });

        describe('Variant #17: sequence expression object expressions', () => {
            const match: string =
                `` +
                `var ${variableMatch};` +
                `var ${variableMatch};` +
                `var ${variableMatch} *= *{};` +
                `${variableMatch}\\['foo'] *= *0x1;` +
                `var ${variableMatch} *= *{};` +
                `${variableMatch}\\['bar'] *= *0x2;` +
                `${variableMatch} *= *${variableMatch}, *` +
                `${variableMatch} *= *${variableMatch};` +
                ``;
            const regExp: RegExp = new RegExp(match);

            let obfuscatedCode: string;

            before(() => {
                const code: string = readFileAsString(
                    __dirname + '/fixtures/sequence-expression-object-expressions.js'
                );

                obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                    ...NO_ADDITIONAL_NODES_PRESET,
                    transformObjectKeys: true
                }).getObfuscatedCode();
            });

            it('shouldn transform sequence expression object expressions keys', () => {
                assert.match(obfuscatedCode, regExp);
            });
        });

        describe('Variant #18: return statement sequence expression object expressions', () => {
            const match: string =
                `` +
                `var ${variableMatch};` +
                `var ${variableMatch};` +
                `var ${variableMatch} *= *{};` +
                `${variableMatch}\\['foo'] *= *0x1;` +
                `var ${variableMatch} *= *{};` +
                `${variableMatch}\\['bar'] *= *0x2;` +
                `return ${variableMatch} *= *${variableMatch}, *` +
                `${variableMatch} *= *${variableMatch}, *` +
                `${variableMatch}\\['bar'];` +
                ``;
            const regExp: RegExp = new RegExp(match);

            let obfuscatedCode: string;

            before(() => {
                const code: string = readFileAsString(
                    __dirname + '/fixtures/return-statement-sequence-expression-object-expressions.js'
                );

                obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                    ...NO_ADDITIONAL_NODES_PRESET,
                    transformObjectKeys: true
                }).getObfuscatedCode();
            });

            it('shouldn transform sequence expression object expressions keys', () => {
                assert.match(obfuscatedCode, regExp);
            });
        });

        describe('Variant #19: object spread as member', () => {
            describe('Variant #1: object spread as first member', () => {
                const match: string =
                    `` +
                    `const ${variableMatch} *= *{};` +
                    `${variableMatch}\\['baz'] *= *0x1;` +
                    `const foo *= *${variableMatch};` +
                    `const ${variableMatch} *= *{ *\.\.\.foo *};` +
                    `${variableMatch}\\['baz'] *= *0x2;` +
                    `${variableMatch}\\['bark'] *= *0x3;` +
                    `const bar *= *${variableMatch};` +
                    ``;
                const regExp: RegExp = new RegExp(match);

                let obfuscatedCode: string;

                before(() => {
                    const code: string = readFileAsString(__dirname + '/fixtures/object-spread-as-first-member.js');

                    obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                        ...NO_ADDITIONAL_NODES_PRESET,
                        transformObjectKeys: true
                    }).getObfuscatedCode();
                });

                it('shouldn transform object expressions keys', () => {
                    assert.match(obfuscatedCode, regExp);
                });
            });

            describe('Variant #2: object spread as middle member', () => {
                const match: string =
                    `` +
                    `const ${variableMatch} *= *{};` +
                    `${variableMatch}\\['baz'] *= *0x1;` +
                    `const foo *= *${variableMatch};` +
                    `const ${variableMatch} *= *{ *` +
                    `'baz': *0x2, *` +
                    `\.\.\.foo *` +
                    `};` +
                    `${variableMatch}\\['bark'] *= *0x3;` +
                    `const bar *= *${variableMatch};` +
                    ``;
                const regExp: RegExp = new RegExp(match);

                let obfuscatedCode: string;

                before(() => {
                    const code: string = readFileAsString(__dirname + '/fixtures/object-spread-as-middle-member.js');

                    obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                        ...NO_ADDITIONAL_NODES_PRESET,
                        transformObjectKeys: true
                    }).getObfuscatedCode();
                });

                it('shouldn transform object expressions keys', () => {
                    assert.match(obfuscatedCode, regExp);
                });
            });
        });

        describe('Variant #20: `this` expression', () => {
            describe('Variant #1: base', () => {
                describe('Variant #1: `this` expression as object expression', () => {
                    const match: string =
                        `` +
                        `var ${variableMatch} *= *{};` +
                        `${variableMatch}\\['foo'] *= *'bar';` +
                        `${variableMatch}\\['baz'] *= *'bark';` +
                        `this\\['object'] *= *${variableMatch};` +
                        ``;
                    const regExp: RegExp = new RegExp(match);

                    let obfuscatedCode: string;

                    before(() => {
                        const code: string = readFileAsString(__dirname + '/fixtures/this-expression-1.js');

                        obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                            ...NO_ADDITIONAL_NODES_PRESET,
                            transformObjectKeys: true
                        }).getObfuscatedCode();
                    });

                    it('should correctly transform object keys', () => {
                        assert.match(obfuscatedCode, regExp);
                    });
                });

                describe('Variant #2: `this` expression as property value without `this` reference', () => {
                    const match: string =
                        `` +
                        `var ${variableMatch} *= *{};` +
                        `${variableMatch}\\['foo'] *= *this\\['foo'];` +
                        `var ${variableMatch} *= *${variableMatch};` +
                        ``;
                    const regExp: RegExp = new RegExp(match);

                    let obfuscatedCode: string;

                    before(() => {
                        const code: string = readFileAsString(__dirname + '/fixtures/this-expression-2.js');

                        obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                            ...NO_ADDITIONAL_NODES_PRESET,
                            transformObjectKeys: true
                        }).getObfuscatedCode();
                    });

                    it('should correctly transform object keys', () => {
                        assert.match(obfuscatedCode, regExp);
                    });
                });

                describe('Variant #3: `this` expression as property value with `this` reference after object expression', () => {
                    const match: string =
                        `` +
                        `var ${variableMatch} *= *{};` +
                        `${variableMatch}\\['foo'] *= *this\\['foo'];` +
                        `var ${variableMatch} *= *${variableMatch};` +
                        `this\\['bar'] *= *'bar';` +
                        ``;
                    const regExp: RegExp = new RegExp(match);

                    let obfuscatedCode: string;

                    before(() => {
                        const code: string = readFileAsString(__dirname + '/fixtures/this-expression-3.js');

                        obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                            ...NO_ADDITIONAL_NODES_PRESET,
                            transformObjectKeys: true
                        }).getObfuscatedCode();
                    });

                    it('should correctly transform object keys', () => {
                        assert.match(obfuscatedCode, regExp);
                    });
                });

                describe('Variant #4: `this` expression as property value with `this` reference before and after object expression', () => {
                    const match: string =
                        `` +
                        `this\\['foo'] *= *'foo';` +
                        `var ${variableMatch} *= *{};` +
                        `${variableMatch}\\['foo'] *= *this\\['foo'];` +
                        `var ${variableMatch} *= *${variableMatch};` +
                        `this\\['bar'] *= *'bar';` +
                        ``;
                    const regExp: RegExp = new RegExp(match);

                    let obfuscatedCode: string;

                    before(() => {
                        const code: string = readFileAsString(__dirname + '/fixtures/this-expression-4.js');

                        obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                            ...NO_ADDITIONAL_NODES_PRESET,
                            transformObjectKeys: true
                        }).getObfuscatedCode();
                    });

                    it('should correctly transform object keys', () => {
                        assert.match(obfuscatedCode, regExp);
                    });
                });
            });

            describe('Variant #2: Sequence expression', () => {
                describe('Variant #1: sequence expression, `this` reference after object expression', () => {
                    const match: string =
                        `` +
                        `var ${variableMatch} *= *{};` +
                        `${variableMatch}\\['foo'] *= *'foo';` +
                        `this\\['foo'] *= *${variableMatch},` +
                        `this\\['foo'] *= *'foo';` +
                        ``;
                    const regExp: RegExp = new RegExp(match);

                    let obfuscatedCode: string;

                    before(() => {
                        const code: string = readFileAsString(
                            __dirname + '/fixtures/sequence-expression-this-reference-after.js'
                        );

                        obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                            ...NO_ADDITIONAL_NODES_PRESET,
                            transformObjectKeys: true
                        }).getObfuscatedCode();
                    });

                    it('should correctly transform object keys', () => {
                        assert.match(obfuscatedCode, regExp);
                    });
                });
            });
        });
    });

    describe('member expression as host of object expression', () => {
        describe('Variant #1: simple', () => {
            const match: string =
                `` +
                `var ${variableMatch} *= *{};` +
                `${variableMatch}\\['foo'] *= *'bar';` +
                `${variableMatch}\\['baz'] *= *'bark';` +
                `this\\['state'] *= *${variableMatch};` +
                ``;
            const regExp: RegExp = new RegExp(match);

            let obfuscatedCode: string;

            before(() => {
                const code: string = readFileAsString(__dirname + '/fixtures/member-expression-host-1.js');

                obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                    ...NO_ADDITIONAL_NODES_PRESET,
                    transformObjectKeys: true
                }).getObfuscatedCode();
            });

            it('should correctly transform object keys', () => {
                assert.match(obfuscatedCode, regExp);
            });
        });

        describe('Variant #2: long members chain', () => {
            const match: string =
                `` +
                `var ${variableMatch} *= *{};` +
                `${variableMatch}\\['foo'] *= *'bar';` +
                `${variableMatch}\\['baz'] *= *'bark';` +
                `this\\['state']\\['foo'] *= *${variableMatch};` +
                ``;
            const regExp: RegExp = new RegExp(match);

            let obfuscatedCode: string;

            before(() => {
                const code: string = readFileAsString(__dirname + '/fixtures/member-expression-host-2.js');

                obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                    ...NO_ADDITIONAL_NODES_PRESET,
                    transformObjectKeys: true
                }).getObfuscatedCode();
            });

            it('should correctly transform object keys', () => {
                assert.match(obfuscatedCode, regExp);
            });
        });
    });

    describe('correct placement of expression statements', () => {
        describe('Variant #1: if statement', () => {
            describe('Variant #1: with block statement', () => {
                const match: string =
                    `` +
                    `if *\\(!!\\[]\\) *{` +
                    `var ${variableMatch} *= *{};` +
                    `${variableMatch}\\['foo'] *= *'bar';` +
                    `var ${variableMatch} *= *${variableMatch};` +
                    `}` +
                    ``;
                const regExp: RegExp = new RegExp(match);

                let obfuscatedCode: string;

                before(() => {
                    const code: string = readFileAsString(__dirname + '/fixtures/placement-inside-if-statement.js');

                    obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                        ...NO_ADDITIONAL_NODES_PRESET,
                        transformObjectKeys: true
                    }).getObfuscatedCode();
                });

                it('should correctly transform object keys', () => {
                    assert.match(obfuscatedCode, regExp);
                });
            });

            describe('Variant #2: without block statement', () => {
                const match: string =
                    `` +
                    `var ${variableMatch};` +
                    `var ${variableMatch} *= *{};` +
                    `${variableMatch}\\['bar'] *= *'bar';` +
                    `var ${variableMatch} *= *{};` +
                    `${variableMatch}\\['baz'] *= *'baz';` +
                    `if *\\(!!\\[]\\)` +
                    `${variableMatch} *= *${variableMatch};` +
                    `else *` +
                    `${variableMatch} *= *${variableMatch};` +
                    ``;
                const regExp: RegExp = new RegExp(match);

                let obfuscatedCode: string;

                before(() => {
                    const code: string = readFileAsString(
                        __dirname + '/fixtures/placement-inside-if-statement-without-block-statement.js'
                    );

                    obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                        ...NO_ADDITIONAL_NODES_PRESET,
                        transformObjectKeys: true
                    }).getObfuscatedCode();
                });

                it('should correctly transform object keys', () => {
                    assert.match(obfuscatedCode, regExp);
                });
            });

            describe('Variant #3: inside condition', () => {
                const match: string =
                    `` +
                    `var ${variableMatch};` +
                    `var ${variableMatch} *= *{};` +
                    `${variableMatch}\\['bar'] *= *'bar';` +
                    `if *\\(${variableMatch} *= *${variableMatch}\\) *{}` +
                    ``;
                const regExp: RegExp = new RegExp(match);

                let obfuscatedCode: string;

                before(() => {
                    const code: string = readFileAsString(
                        __dirname + '/fixtures/placement-inside-if-statement-condition.js'
                    );

                    obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                        ...NO_ADDITIONAL_NODES_PRESET,
                        transformObjectKeys: true
                    }).getObfuscatedCode();
                });

                it('should correctly transform object keys', () => {
                    assert.match(obfuscatedCode, regExp);
                });
            });
        });

        describe('Variant #2: for statement', () => {
            describe('Variant #1: with block statement', () => {
                const match: string =
                    `` +
                    `for *\\(var ${variableMatch} *= *0x0; *${variableMatch} *< *0xa; *${variableMatch}\\+\\+\\) *{` +
                    `var ${variableMatch} *= *{};` +
                    `${variableMatch}\\['foo'] *= *'bar';` +
                    `var ${variableMatch} *= *${variableMatch};` +
                    `}` +
                    ``;
                const regExp: RegExp = new RegExp(match);

                let obfuscatedCode: string;

                before(() => {
                    const code: string = readFileAsString(__dirname + '/fixtures/placement-inside-for-statement.js');

                    obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                        ...NO_ADDITIONAL_NODES_PRESET,
                        transformObjectKeys: true
                    }).getObfuscatedCode();
                });

                it('should correctly transform object keys', () => {
                    assert.match(obfuscatedCode, regExp);
                });
            });

            describe('Variant #2: without block statement', () => {
                // Object should NOT be transformed when inside loop without block statement
                // to prevent all iterations sharing the same object reference (issue #1300)
                const match: string =
                    `` +
                    `var ${variableMatch};` +
                    `for *\\(var ${variableMatch} *= *0x0; *${variableMatch} *< *0xa; *${variableMatch}\\+\\+\\) *` +
                    `${variableMatch} *= *\\{'bar': *'bar'\\};` +
                    ``;
                const regExp: RegExp = new RegExp(match);

                let obfuscatedCode: string;

                before(() => {
                    const code: string = readFileAsString(
                        __dirname + '/fixtures/placement-inside-for-statement-without-block-statement.js'
                    );

                    obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                        ...NO_ADDITIONAL_NODES_PRESET,
                        transformObjectKeys: true
                    }).getObfuscatedCode();
                });

                it('should correctly transform object keys', () => {
                    assert.match(obfuscatedCode, regExp);
                });
            });
        });

        describe('Variant #3: for in statement', () => {
            describe('Variant #1: with block statement', () => {
                const match: string =
                    `` +
                    `var ${variableMatch} *= *{};` +
                    `for *\\(var ${variableMatch} in *${variableMatch}\\) *{` +
                    `var ${variableMatch} *= *{};` +
                    `${variableMatch}\\['bar'] *= *'bar';` +
                    `${variableMatch} *= *${variableMatch};` +
                    `}` +
                    ``;
                const regExp: RegExp = new RegExp(match);

                let obfuscatedCode: string;

                before(() => {
                    const code: string = readFileAsString(__dirname + '/fixtures/placement-inside-for-in-statement.js');

                    obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                        ...NO_ADDITIONAL_NODES_PRESET,
                        transformObjectKeys: true
                    }).getObfuscatedCode();
                });

                it('should correctly transform object keys', () => {
                    assert.match(obfuscatedCode, regExp);
                });
            });

            describe('Variant #2: without block statement', () => {
                // Object should NOT be transformed when inside loop without block statement
                // to prevent all iterations sharing the same object reference (issue #1300)
                const match: string =
                    `` +
                    `var ${variableMatch} *= *{};` +
                    `for *\\(var ${variableMatch} in *${variableMatch}\\) *` +
                    `${variableMatch} *= *\\{'bar': *'bar'\\};` +
                    ``;
                const regExp: RegExp = new RegExp(match);

                let obfuscatedCode: string;

                before(() => {
                    const code: string = readFileAsString(
                        __dirname + '/fixtures/placement-inside-for-in-statement-without-block-statement.js'
                    );

                    obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                        ...NO_ADDITIONAL_NODES_PRESET,
                        transformObjectKeys: true
                    }).getObfuscatedCode();
                });

                it('should correctly transform object keys', () => {
                    assert.match(obfuscatedCode, regExp);
                });
            });
        });

        describe('Variant #4: for of statement', () => {
            describe('Variant #1: with block statement', () => {
                const match: string =
                    `` +
                    `var ${variableMatch} *= *\\[];` +
                    `for *\\(var ${variableMatch} of *${variableMatch}\\) *{` +
                    `var ${variableMatch} *= *{};` +
                    `${variableMatch}\\['bar'] *= *'bar';` +
                    `${variableMatch} *= *${variableMatch};` +
                    `}` +
                    ``;
                const regExp: RegExp = new RegExp(match);

                let obfuscatedCode: string;

                before(() => {
                    const code: string = readFileAsString(__dirname + '/fixtures/placement-inside-for-of-statement.js');

                    obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                        ...NO_ADDITIONAL_NODES_PRESET,
                        transformObjectKeys: true
                    }).getObfuscatedCode();
                });

                it('should correctly transform object keys', () => {
                    assert.match(obfuscatedCode, regExp);
                });
            });

            describe('Variant #2: without block statement', () => {
                // Object should NOT be transformed when inside loop without block statement
                // to prevent all iterations sharing the same object reference (issue #1300)
                const match: string =
                    `` +
                    `var ${variableMatch} *= *\\[];` +
                    `for *\\(var ${variableMatch} of *${variableMatch}\\) *` +
                    `${variableMatch} *= *\\{'bar': *'bar'\\};` +
                    ``;
                const regExp: RegExp = new RegExp(match);

                let obfuscatedCode: string;

                before(() => {
                    const code: string = readFileAsString(
                        __dirname + '/fixtures/placement-inside-for-of-statement-without-block-statement.js'
                    );

                    obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                        ...NO_ADDITIONAL_NODES_PRESET,
                        transformObjectKeys: true
                    }).getObfuscatedCode();
                });

                it('should correctly transform object keys', () => {
                    assert.match(obfuscatedCode, regExp);
                });
            });
        });

        describe('Variant #5: while statement', () => {
            describe('Variant #1: with block statement', () => {
                const match: string =
                    `` +
                    `while *\\(!!\\[]\\) *{` +
                    `var ${variableMatch} *= *{};` +
                    `${variableMatch}\\['foo'] *= *'bar';` +
                    `var ${variableMatch} *= *${variableMatch};` +
                    `}` +
                    ``;
                const regExp: RegExp = new RegExp(match);

                let obfuscatedCode: string;

                before(() => {
                    const code: string = readFileAsString(__dirname + '/fixtures/placement-inside-while-statement.js');

                    obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                        ...NO_ADDITIONAL_NODES_PRESET,
                        transformObjectKeys: true
                    }).getObfuscatedCode();
                });

                it('should correctly transform object keys', () => {
                    assert.match(obfuscatedCode, regExp);
                });
            });

            describe('Variant #2: without block statement', () => {
                // Object should NOT be transformed when inside loop without block statement
                // to prevent all iterations sharing the same object reference (issue #1300)
                const match: string =
                    `` +
                    `var ${variableMatch};` +
                    `while *\\(!!\\[]\\)` +
                    `${variableMatch} *= *\\{'bar': *'bar'\\};` +
                    ``;
                const regExp: RegExp = new RegExp(match);

                let obfuscatedCode: string;

                before(() => {
                    const code: string = readFileAsString(
                        __dirname + '/fixtures/placement-inside-while-statement-without-block-statement.js'
                    );

                    obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                        ...NO_ADDITIONAL_NODES_PRESET,
                        transformObjectKeys: true
                    }).getObfuscatedCode();
                });

                it('should correctly transform object keys', () => {
                    assert.match(obfuscatedCode, regExp);
                });
            });

            describe('Variant #3: inside condition', () => {
                // Object should NOT be transformed inside a condition, it's evaluated on each iteration
                const match: string =
                    `` +
                    `var ${variableMatch};` +
                    `while *\\(${variableMatch} *= *\\{'bar': *'bar'\\}\\) *{}` +
                    ``;
                const regExp: RegExp = new RegExp(match);

                let obfuscatedCode: string;

                before(() => {
                    const code: string = readFileAsString(
                        __dirname + '/fixtures/placement-inside-while-statement-condition.js'
                    );

                    obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                        ...NO_ADDITIONAL_NODES_PRESET,
                        transformObjectKeys: true
                    }).getObfuscatedCode();
                });

                it('should correctly transform object keys', () => {
                    assert.match(obfuscatedCode, regExp);
                });
            });
        });

        describe('Variant #6: try statement', () => {
            const match: string =
                `` +
                `try *{` +
                `var ${variableMatch} *= *{};` +
                `${variableMatch}\\['foo'] *= *'bar';` +
                `var ${variableMatch} *= *${variableMatch};` +
                `} *catch *\\(${variableMatch}\\) *{` +
                `}` +
                ``;
            const regExp: RegExp = new RegExp(match);

            let obfuscatedCode: string;

            before(() => {
                const code: string = readFileAsString(__dirname + '/fixtures/placement-inside-try-statement.js');

                obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                    ...NO_ADDITIONAL_NODES_PRESET,
                    transformObjectKeys: true
                }).getObfuscatedCode();
            });

            it('should correctly transform object keys', () => {
                assert.match(obfuscatedCode, regExp);
            });
        });

        describe('Variant #7: catch clause statement', () => {
            const match: string =
                `` +
                `try *{` +
                `} *catch *\\(${variableMatch}\\) *{` +
                `var ${variableMatch} *= *{};` +
                `${variableMatch}\\['foo'] *= *'bar';` +
                `var ${variableMatch} *= *${variableMatch};` +
                `}` +
                ``;
            const regExp: RegExp = new RegExp(match);

            let obfuscatedCode: string;

            before(() => {
                const code: string = readFileAsString(__dirname + '/fixtures/placement-inside-catch-clause.js');

                obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                    ...NO_ADDITIONAL_NODES_PRESET,
                    transformObjectKeys: true
                }).getObfuscatedCode();
            });

            it('should correctly transform object keys', () => {
                assert.match(obfuscatedCode, regExp);
            });
        });

        describe('Variant #8: switch catch statement', () => {
            const match: string =
                `` +
                `switch *\\(!!\\[]\\) *{` +
                `case *!!\\[]:` +
                `var ${variableMatch} *= *{};` +
                `${variableMatch}\\['foo'] *= *'bar';` +
                `var ${variableMatch} *= *${variableMatch};` +
                `}` +
                ``;
            const regExp: RegExp = new RegExp(match);

            let obfuscatedCode: string;

            before(() => {
                const code: string = readFileAsString(__dirname + '/fixtures/placement-inside-switch-case.js');

                obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                    ...NO_ADDITIONAL_NODES_PRESET,
                    transformObjectKeys: true
                }).getObfuscatedCode();
            });

            it('should transform object keys', () => {
                assert.match(obfuscatedCode, regExp);
            });
        });

        describe('Variant #9: variable declarator with object call', () => {
            describe('Variant #1', () => {
                const match: string =
                    `` +
                    `const ${variableMatch} *= *{}; *` +
                    `${variableMatch}\\['foo'] *= *'foo'; *` +
                    `const ${variableMatch} *= *${variableMatch};` +
                    `const ${variableMatch} *= *${variableMatch}\\['foo'];` +
                    ``;
                const regExp: RegExp = new RegExp(match);

                let obfuscatedCode: string;

                before(() => {
                    const code: string = readFileAsString(
                        __dirname + '/fixtures/variable-declarator-with-object-call-1.js'
                    );

                    obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                        ...NO_ADDITIONAL_NODES_PRESET,
                        transformObjectKeys: true
                    }).getObfuscatedCode();
                });

                it('should correctly transform object keys', () => {
                    assert.match(obfuscatedCode, regExp);
                });
            });

            describe('Variant #2', () => {
                const match: string =
                    `` +
                    `const ${variableMatch} *= *{}; *` +
                    `${variableMatch}\\['foo'] *= *'foo'; *` +
                    `const ${variableMatch} *= *0x1, *` +
                    `${variableMatch} *= *${variableMatch}; *` +
                    `const ${variableMatch} *= *${variableMatch}\\['foo'];` +
                    ``;
                const regExp: RegExp = new RegExp(match);

                let obfuscatedCode: string;

                before(() => {
                    const code: string = readFileAsString(
                        __dirname + '/fixtures/variable-declarator-with-object-call-2.js'
                    );

                    obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                        ...NO_ADDITIONAL_NODES_PRESET,
                        transformObjectKeys: true
                    }).getObfuscatedCode();
                });

                it('should correctly transform object keys', () => {
                    assert.match(obfuscatedCode, regExp);
                });
            });

            describe('Variant #3: two objects', () => {
                const match: string =
                    `` +
                    `var ${variableMatch} *= *{};` +
                    `${variableMatch}\\['foo'] *= *'foo';` +
                    `var ${variableMatch} *= *{};` +
                    `${variableMatch}\\['bar'] *= *'bar';` +
                    `var ${variableMatch} *= *${variableMatch}, *` +
                    `${variableMatch} *= *${variableMatch}, *` +
                    `${variableMatch} *= *${variableMatch}\\['bar']; *` +
                    `console\\['log']\\(${variableMatch}\\);` +
                    ``;
                const regExp: RegExp = new RegExp(match);

                let obfuscatedCode: string;

                before(() => {
                    const code: string = readFileAsString(
                        __dirname + '/fixtures/variable-declarator-with-object-call-3.js'
                    );

                    obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                        ...NO_ADDITIONAL_NODES_PRESET,
                        transformObjectKeys: true
                    }).getObfuscatedCode();
                });

                it('should correctly transform objects keys', () => {
                    assert.match(obfuscatedCode, regExp);
                });
            });
        });
    });

    describe('prevailing kind of variables', () => {
        describe('Variant #1: `var` kind`', () => {
            const match: string =
                `` +
                `var ${variableMatch} *= *{};` +
                `${variableMatch}\\['foo'] *= *'bar';` +
                `${variableMatch}\\['baz'] *= *'bark';` +
                ``;
            const regExp: RegExp = new RegExp(match);

            let obfuscatedCode: string;

            before(() => {
                const code: string = readFileAsString(__dirname + '/fixtures/prevailing-kind-of-variables-var.js');

                obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                    ...NO_ADDITIONAL_NODES_PRESET,
                    transformObjectKeys: true
                }).getObfuscatedCode();
            });

            it('should use correct kind of variables', () => {
                assert.match(obfuscatedCode, regExp);
            });
        });

        describe('Variant #2: `const` kind`', () => {
            const match: string =
                `` +
                `const ${variableMatch} *= *{};` +
                `${variableMatch}\\['foo'] *= *'bar';` +
                `${variableMatch}\\['baz'] *= *'bark';` +
                ``;
            const regExp: RegExp = new RegExp(match);

            let obfuscatedCode: string;

            before(() => {
                const code: string = readFileAsString(__dirname + '/fixtures/prevailing-kind-of-variables-const.js');

                obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                    ...NO_ADDITIONAL_NODES_PRESET,
                    transformObjectKeys: true
                }).getObfuscatedCode();
            });

            it('should use correct kind of variables', () => {
                assert.match(obfuscatedCode, regExp);
            });
        });

        describe('Variant #3: `let` kind`', () => {
            const match: string =
                `` +
                `const ${variableMatch} *= *{};` +
                `${variableMatch}\\['foo'] *= *'bar';` +
                `${variableMatch}\\['baz'] *= *'bark';` +
                ``;
            const regExp: RegExp = new RegExp(match);

            let obfuscatedCode: string;

            before(() => {
                const code: string = readFileAsString(__dirname + '/fixtures/prevailing-kind-of-variables-let.js');

                obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                    ...NO_ADDITIONAL_NODES_PRESET,
                    transformObjectKeys: true
                }).getObfuscatedCode();
            });

            it('should use correct kind of variables', () => {
                assert.match(obfuscatedCode, regExp);
            });
        });
    });

    describe('Ignore transformation', () => {
        describe('Variant #1: disabled option', () => {
            const match: string = `` + `var ${variableMatch} *= *{` + `'foo': *'bar',` + `'baz': *'bark'` + `}` + ``;
            const regExp: RegExp = new RegExp(match);

            let obfuscatedCode: string;

            before(() => {
                const code: string = readFileAsString(__dirname + '/fixtures/simple.js');

                obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                    ...NO_ADDITIONAL_NODES_PRESET
                }).getObfuscatedCode();
            });

            it("shouldn't transform object keys", () => {
                assert.match(obfuscatedCode, regExp);
            });
        });

        describe('Variant #2: empty object expression', () => {
            const match: string = `var ${variableMatch} *= *{};`;
            const regExp: RegExp = new RegExp(match);

            let obfuscatedCode: string;

            before(() => {
                const code: string = readFileAsString(__dirname + '/fixtures/empty-object-expression.js');

                obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                    ...NO_ADDITIONAL_NODES_PRESET
                }).getObfuscatedCode();
            });

            it("shouldn't transform object keys", () => {
                assert.match(obfuscatedCode, regExp);
            });
        });

        describe('Variant #3: function default value reference', () => {
            const match: string =
                `` +
                `function test *\\(${variableMatch} *= *0x1, *${variableMatch} *= *{'value' *: *${variableMatch}}\\) *{ *}` +
                ``;
            const regExp: RegExp = new RegExp(match);

            let obfuscatedCode: string;

            before(() => {
                const code: string = readFileAsString(__dirname + '/fixtures/function-default-value-reference.js');

                obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                    ...NO_ADDITIONAL_NODES_PRESET,
                    transformObjectKeys: true
                }).getObfuscatedCode();
            });

            it('shouldn ignore default parameter object if it references other parameter', () => {
                assert.match(obfuscatedCode, regExp);
            });
        });

        describe('Variant #4: member expression node as property key', () => {
            const match: string =
                `` +
                `var ${variableMatch} *= *{};` +
                `${variableMatch}\\['foo'] *= *'test';` +
                `var foo *= *${variableMatch};` +
                `var ${variableMatch} *= *{\\[foo\\['foo']] *: *'1'};` +
                `${variableMatch}\\['bar'] *= *'2';` +
                `var bar *= *${variableMatch};` +
                ``;
            const regExp: RegExp = new RegExp(match);

            let obfuscatedCode: string;

            before(() => {
                const code: string = readFileAsString(__dirname + '/fixtures/computed-key-member-expression.js');

                obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                    ...NO_ADDITIONAL_NODES_PRESET,
                    transformObjectKeys: true
                }).getObfuscatedCode();
            });

            it('shouldn ignore extraction of property with member expression key', () => {
                assert.match(obfuscatedCode, regExp);
            });
        });

        describe('Variant #5: sequence expression identifier reference', () => {
            const match: string =
                `` +
                `var ${variableMatch};` +
                `var ${variableMatch};` +
                `var ${variableMatch} *= *{};` +
                `${variableMatch}\\['foo'] *= *0x1;` +
                `${variableMatch} *= *${variableMatch}, *` +
                `${variableMatch} *= *{'bar' *: *${variableMatch}\\['foo']};` +
                ``;
            const regExp: RegExp = new RegExp(match);

            let obfuscatedCode: string;

            before(() => {
                const code: string = readFileAsString(
                    __dirname + '/fixtures/sequence-expression-identifier-reference.js'
                );

                obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                    ...NO_ADDITIONAL_NODES_PRESET,
                    transformObjectKeys: true
                }).getObfuscatedCode();
            });

            it('shouldn ignore sequence expression object expression if it references other sequence expression identifier', () => {
                assert.match(obfuscatedCode, regExp);
            });
        });

        describe('Variant #6: return statement sequence expression identifier reference', () => {
            describe('Variant #1: reference on other sequence expression identifier', () => {
                const match: string =
                    `` +
                    `var ${variableMatch};` +
                    `var ${variableMatch};` +
                    `var ${variableMatch} *= *{};` +
                    `${variableMatch}\\['foo'] *= *0x1;` +
                    `return ${variableMatch} *= *${variableMatch}, *` +
                    `${variableMatch} *= *{'bar' *: *${variableMatch}\\['foo']}, *` +
                    `${variableMatch}\\['bar'];` +
                    ``;
                const regExp: RegExp = new RegExp(match);

                let obfuscatedCode: string;

                before(() => {
                    const code: string = readFileAsString(
                        __dirname + '/fixtures/return-statement-sequence-expression-identifier-reference-1.js'
                    );

                    obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                        ...NO_ADDITIONAL_NODES_PRESET,
                        transformObjectKeys: true
                    }).getObfuscatedCode();
                });

                it('shouldn ignore sequence expression object expression if it references other sequence expression identifier', () => {
                    assert.match(obfuscatedCode, regExp);
                });
            });

            describe('Variant #2: reference on same sequence expression identifier', () => {
                const match: string =
                    `` +
                    `var ${variableMatch};` +
                    `var ${variableMatch} *= *{};` +
                    `${variableMatch}\\['props'] *= *0x1;` +
                    `return *\\(${variableMatch} *= *${variableMatch}\\)\\['state'] *= *{'expanded' *: *${variableMatch}\\['props']}, *` +
                    `${variableMatch}\\['state']\\['expanded'];` +
                    ``;
                const regExp: RegExp = new RegExp(match);

                let obfuscatedCode: string;

                before(() => {
                    const code: string = readFileAsString(
                        __dirname + '/fixtures/return-statement-sequence-expression-identifier-reference-2.js'
                    );

                    obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                        ...NO_ADDITIONAL_NODES_PRESET,
                        transformObjectKeys: true
                    }).getObfuscatedCode();
                });

                it('shouldn ignore sequence expression object expression if it references other sequence expression identifier', () => {
                    assert.match(obfuscatedCode, regExp);
                });
            });
        });

        describe('Variant #7: conditional expression identifier reference', () => {
            describe('Variant #1: conditional expression identifier reference', () => {
                const match: string =
                    `` +
                    `var ${variableMatch};` +
                    `var ${variableMatch} *= *{};` +
                    `${variableMatch}\\['bar'] *= *0x1;` +
                    `${variableMatch} *\\? *{'bar' *: *${variableMatch}\\['foo']} *: *${variableMatch};` +
                    ``;
                const regExp: RegExp = new RegExp(match);

                let obfuscatedCode: string;

                before(() => {
                    const code: string = readFileAsString(
                        __dirname + '/fixtures/conditional-expression-identifier-reference.js'
                    );

                    obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                        ...NO_ADDITIONAL_NODES_PRESET,
                        transformObjectKeys: true
                    }).getObfuscatedCode();
                });

                it('shouldn ignore conditional expression object expression if it references other conditional expression identifier', () => {
                    assert.match(obfuscatedCode, regExp);
                });
            });

            describe('Variant #2: return statement conditional expression identifier reference', () => {
                const match: string =
                    `` +
                    `var ${variableMatch};` +
                    `var ${variableMatch} *= *{};` +
                    `${variableMatch}\\['bar'] *= *0x1;` +
                    `return ${variableMatch} *\\? *{'bar' *: *${variableMatch}\\['foo']} *: *${variableMatch};` +
                    ``;
                const regExp: RegExp = new RegExp(match);

                let obfuscatedCode: string;

                before(() => {
                    const code: string = readFileAsString(
                        __dirname + '/fixtures/return-statement-conditional-expression-identifier-reference.js'
                    );

                    obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                        ...NO_ADDITIONAL_NODES_PRESET,
                        transformObjectKeys: true
                    }).getObfuscatedCode();
                });

                it('shouldn ignore conditional expression object expression if it references other conditional expression identifier', () => {
                    assert.match(obfuscatedCode, regExp);
                });
            });

            describe('Variant #3: assignment expression conditional expression identifier reference', () => {
                const match: string =
                    `` +
                    `var ${variableMatch};` +
                    `var ${variableMatch};` +
                    `var ${variableMatch} *= *{};` +
                    `${variableMatch}\\['bar'] *= *0x1;` +
                    `${variableMatch} *= *${variableMatch} *\\? *{'bar' *: *${variableMatch}\\['foo']} *: *${variableMatch};` +
                    ``;
                const regExp: RegExp = new RegExp(match);

                let obfuscatedCode: string;

                before(() => {
                    const code: string = readFileAsString(
                        __dirname + '/fixtures/assignment-expression-conditional-expression-identifier-reference.js'
                    );

                    obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                        ...NO_ADDITIONAL_NODES_PRESET,
                        transformObjectKeys: true
                    }).getObfuscatedCode();
                });

                it('shouldn ignore conditional expression object expression if it references other conditional expression identifier', () => {
                    assert.match(obfuscatedCode, regExp);
                });
            });

            describe('Variant #4: variable declarator conditional expression identifier reference', () => {
                const match: string =
                    `` +
                    `var ${variableMatch};` +
                    `var ${variableMatch} *= *{};` +
                    `${variableMatch}\\['bar'] *= *0x1;` +
                    `var ${variableMatch} *= *${variableMatch} *\\? *{'bar' *: *${variableMatch}\\['foo']} *: *${variableMatch};` +
                    ``;
                const regExp: RegExp = new RegExp(match);

                let obfuscatedCode: string;

                before(() => {
                    const code: string = readFileAsString(
                        __dirname + '/fixtures/variable-declarator-conditional-expression-identifier-reference.js'
                    );

                    obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                        ...NO_ADDITIONAL_NODES_PRESET,
                        transformObjectKeys: true
                    }).getObfuscatedCode();
                });

                it('shouldn ignore conditional expression object expression if it references other conditional expression identifier', () => {
                    assert.match(obfuscatedCode, regExp);
                });
            });
        });

        describe('Variant #8: variable declarator identifier reference', () => {
            const match: string =
                `` +
                `var passthrough *= *${variableMatch} *=> *${variableMatch};` +
                `var foo *= *0x1, *bar *= *{'baz' *: *passthrough\\(foo\\)};` +
                ``;
            const regExp: RegExp = new RegExp(match);

            let obfuscatedCode: string;

            before(() => {
                const code: string = readFileAsString(
                    __dirname + '/fixtures/variable-declarator-identifier-reference.js'
                );

                obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                    ...NO_ADDITIONAL_NODES_PRESET,
                    transformObjectKeys: true
                }).getObfuscatedCode();
            });

            it('shouldn ignore variable declarator object expression if it references other variable declarator identifier', () => {
                assert.match(obfuscatedCode, regExp);
            });
        });

        describe('Variant #9: sequence expression super call expression', () => {
            const match: string = `` + `super\\(\\), *` + `this\\['state'] *= *{ *'foo': *0x1 *};` + ``;
            const regExp: RegExp = new RegExp(match);

            let obfuscatedCode: string;

            before(() => {
                const code: string = readFileAsString(
                    __dirname + '/fixtures/sequence-expression-super-call-expression.js'
                );

                obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                    ...NO_ADDITIONAL_NODES_PRESET,
                    transformObjectKeys: true
                }).getObfuscatedCode();
            });

            it("shouldn't ignore sequence expression object expression if this sequence expression contains super call expression", () => {
                assert.match(obfuscatedCode, regExp);
            });
        });

        describe('Variant #10: computed property key name', () => {
            const match: string =
                `` +
                `const ${variableMatch} *= *'foo';` +
                `const ${variableMatch} *= *{};` +
                `${variableMatch}\\[${variableMatch}] *= *'bar';` +
                `const ${variableMatch} *= *${variableMatch};` +
                ``;
            const regExp: RegExp = new RegExp(match);

            let obfuscatedCode: string;

            before(() => {
                const code: string = readFileAsString(__dirname + '/fixtures/computed-key-1.js');

                obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                    ...NO_ADDITIONAL_NODES_PRESET,
                    transformObjectKeys: true
                }).getObfuscatedCode();
            });

            it('should correctly generate name for the computed key identifier', () => {
                assert.match(obfuscatedCode, regExp);
            });
        });

        describe('Variant #11: `get` and `set` property kinds', () => {
            const match: string =
                `` +
                `const ${variableMatch} *= *{ *` +
                `\'bar\' *: *0x1, *` +
                `get \'baz\' *\\(\\) *{ *return 0x2; *}, *` +
                `set \'bark\' *\\(${variableMatch}\\) *{ *this\\[\'bark\'] *= *${variableMatch}; *} *` +
                `}; *` +
                `${variableMatch}\\[\'eagle\'] *= *0x3;` +
                ``;
            const regExp: RegExp = new RegExp(match);

            let obfuscatedCode: string;

            before(() => {
                const code: string = readFileAsString(__dirname + '/fixtures/get-set-property-kind.js');

                obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                    ...NO_ADDITIONAL_NODES_PRESET,
                    transformObjectKeys: true
                }).getObfuscatedCode();
            });

            it('should keep property nodes with `get` and `set` kind in the object', () => {
                assert.match(obfuscatedCode, regExp);
            });

            it('should keep values and order of properties before a property that stays in the object', () => {
                const code: string = readFileAsString(__dirname + '/fixtures/properties-order.js');
                const obfuscatedCode: string = JavaScriptObfuscator.obfuscate(code, {
                    ...NO_ADDITIONAL_NODES_PRESET,
                    transformObjectKeys: true
                }).getObfuscatedCode();

                assert.equal(new Function(obfuscatedCode)(), new Function(code)());
            });
        });

        describe('Variant #12: object spread as last member', () => {
            const match: string =
                `` +
                `const ${variableMatch} *= *{};` +
                `${variableMatch}\\['baz'] *= *0x1;` +
                `const foo *= *${variableMatch};` +
                `const ${variableMatch} *= *{ *` +
                `'baz': *0x2 *,` +
                `'bark': *0x3 *,` +
                `\.\.\.foo *` +
                `};` +
                `const bar *= *${variableMatch};` +
                ``;
            const regExp: RegExp = new RegExp(match);

            let obfuscatedCode: string;

            before(() => {
                const code: string = readFileAsString(__dirname + '/fixtures/object-spread-as-last-member.js');

                obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                    ...NO_ADDITIONAL_NODES_PRESET,
                    transformObjectKeys: true
                }).getObfuscatedCode();
            });

            it('shouldn ignore object expressions keys transformation', () => {
                assert.match(obfuscatedCode, regExp);
            });
        });

        describe('Variant #13: object expression as body of arrow function expression', () => {
            const match: string = `` + `const test *= *\\(\\) *=> *\\({` + `'foo' *: *'bar'` + `}\\);` + ``;
            const regExp: RegExp = new RegExp(match);

            let obfuscatedCode: string;

            before(() => {
                const code: string = readFileAsString(
                    __dirname + '/fixtures/object-expression-as-body-of-arrow-function-expression.js'
                );

                obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                    ...NO_ADDITIONAL_NODES_PRESET,
                    transformObjectKeys: true
                }).getObfuscatedCode();
            });

            it('shouldn ignore object expressions keys transformation', () => {
                assert.match(obfuscatedCode, regExp);
            });
        });

        describe('Variant #14: sequence expression `this` reference', () => {
            const match: string = `` + `this\\['foo'] *= *0x1, *` + `this\\['bar'] *= *{'bar' *: *this\\['foo']};` + ``;
            const regExp: RegExp = new RegExp(match);

            let obfuscatedCode: string;

            before(() => {
                const code: string = readFileAsString(__dirname + '/fixtures/sequence-expression-this-reference.js');

                obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                    ...NO_ADDITIONAL_NODES_PRESET,
                    transformObjectKeys: true
                }).getObfuscatedCode();
            });

            it('shouldn ignore sequence expression object expression if it references other sequence expression `this` expression`', () => {
                assert.match(obfuscatedCode, regExp);
            });
        });

        describe('Variant #15: return statement sequence expression `this` reference', () => {
            describe('Variant #1: reference on other sequence expression `this` expression`', () => {
                const match: string =
                    `` + `return this\\['foo'] *= *0x1, *` + `this\\['bar'] *= *{'bar' *: *this\\['foo']};` + ``;
                const regExp: RegExp = new RegExp(match);

                let obfuscatedCode: string;

                before(() => {
                    const code: string = readFileAsString(
                        __dirname + '/fixtures/return-statement-sequence-expression-this-reference-1.js'
                    );

                    obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                        ...NO_ADDITIONAL_NODES_PRESET,
                        transformObjectKeys: true
                    }).getObfuscatedCode();
                });

                it('shouldn ignore sequence expression object expression if it references other sequence expression `this` expression', () => {
                    assert.match(obfuscatedCode, regExp);
                });
            });

            describe('Variant #2: reference on same sequence expression `this` expression', () => {
                const match: string =
                    `` +
                    `return *\\(this\\['foo'] *= *${variableMatch}\\)\\['state'] *= *{'expanded' *: *this\\['foo']\\['props']}, *` +
                    `this\\['foo']\\['state']\\['expanded'];` +
                    ``;
                const regExp: RegExp = new RegExp(match);

                let obfuscatedCode: string;

                before(() => {
                    const code: string = readFileAsString(
                        __dirname + '/fixtures/return-statement-sequence-expression-this-reference-2.js'
                    );

                    obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                        ...NO_ADDITIONAL_NODES_PRESET,
                        transformObjectKeys: true
                    }).getObfuscatedCode();
                });

                it('shouldn ignore sequence expression object expression if it references other sequence expression `this` expression', () => {
                    assert.match(obfuscatedCode, regExp);
                });
            });
        });

        describe('Variant #16: return statement sequence expression with side effects', () => {
            let testFunc: () => void;

            before(() => {
                const code: string = readFileAsString(
                    __dirname + '/fixtures/return-statement-sequence-expression-side-effect.js'
                );

                testFunc = () => {
                    const obfuscatedCode: string = JavaScriptObfuscator.obfuscate(code, {
                        ...NO_ADDITIONAL_NODES_PRESET,
                        transformObjectKeys: true
                    }).getObfuscatedCode();

                    const result = eval(`${obfuscatedCode} compErr(5);`);

                    if (result.min !== 5) {
                        throw new Error(
                            `Expected min to be 5, got ${result.min}. ` +
                                `Object extraction changed evaluation order in sequence expression.`
                        );
                    }
                };
            });

            it('should not change evaluation order when extracting object keys from sequence expression', () => {
                assert.doesNotThrow(testFunc);
            });
        });

        describe('Variant #17: return statement sequence expression with nested assignment and side effects', () => {
            let testFunc: () => void;

            before(() => {
                const code: string = readFileAsString(
                    __dirname + '/fixtures/return-statement-sequence-expression-nested-assignment-side-effect.js'
                );

                testFunc = () => {
                    const obfuscatedCode: string = JavaScriptObfuscator.obfuscate(code, {
                        ...NO_ADDITIONAL_NODES_PRESET,
                        transformObjectKeys: true
                    }).getObfuscatedCode();

                    const result = eval(`${obfuscatedCode} test();`);

                    if (result.foo !== 42) {
                        throw new Error(
                            `Expected foo to be 42, got ${result.foo}. ` +
                                `Object extraction changed evaluation order in nested sequence expression.`
                        );
                    }
                };
            });

            it('should not change evaluation order when extracting object keys from nested assignment in sequence expression', () => {
                assert.doesNotThrow(testFunc);
            });
        });

        describe('Variant #18: conditional expression `this` reference', () => {
            describe('Variant #1: conditional expression identifier reference', () => {
                const match: string =
                    `` +
                    `var ${variableMatch} *= *{};` +
                    `${variableMatch}\\['bar'] *= *0x1;` +
                    `this\\['foo'] *\\? *{'bar' *: *this\\['foo']} *: *${variableMatch};` +
                    ``;
                const regExp: RegExp = new RegExp(match);

                let obfuscatedCode: string;

                before(() => {
                    const code: string = readFileAsString(
                        __dirname + '/fixtures/conditional-expression-this-reference.js'
                    );

                    obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                        ...NO_ADDITIONAL_NODES_PRESET,
                        transformObjectKeys: true
                    }).getObfuscatedCode();
                });

                it('shouldn ignore conditional expression object expression if it references other conditional expression `this` expression', () => {
                    assert.match(obfuscatedCode, regExp);
                });
            });

            describe('Variant #2: return statement conditional expression `this` reference', () => {
                const match: string =
                    `` +
                    `var ${variableMatch} *= *{};` +
                    `${variableMatch}\\['bar'] *= *0x1;` +
                    `return this\\['foo'] *\\? *{'bar' *: *this\\['foo']} *: *${variableMatch};` +
                    ``;
                const regExp: RegExp = new RegExp(match);

                let obfuscatedCode: string;

                before(() => {
                    const code: string = readFileAsString(
                        __dirname + '/fixtures/return-statement-conditional-expression-this-reference.js'
                    );

                    obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                        ...NO_ADDITIONAL_NODES_PRESET,
                        transformObjectKeys: true
                    }).getObfuscatedCode();
                });

                it('shouldn ignore conditional expression object expression if it references other conditional expression `this` expression', () => {
                    assert.match(obfuscatedCode, regExp);
                });
            });

            describe('Variant #3: assignment expression conditional expression `this` reference', () => {
                const match: string =
                    `` +
                    `var ${variableMatch} *= *{};` +
                    `${variableMatch}\\['bar'] *= *0x1;` +
                    `this\\['bar'] *= *this\\['foo'] *\\? *{'bar' *: *this\\['foo']} *: *${variableMatch};` +
                    ``;
                const regExp: RegExp = new RegExp(match);

                let obfuscatedCode: string;

                before(() => {
                    const code: string = readFileAsString(
                        __dirname + '/fixtures/assignment-expression-conditional-expression-this-reference.js'
                    );

                    obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                        ...NO_ADDITIONAL_NODES_PRESET,
                        transformObjectKeys: true
                    }).getObfuscatedCode();
                });

                it('shouldn ignore conditional expression object expression if it references other conditional expression `this` expression', () => {
                    assert.match(obfuscatedCode, regExp);
                });
            });
        });

        describe('Variant #17: variable declarator `this` reference', () => {
            const match: string =
                `` +
                `var passthrough *= *${variableMatch} *=> *${variableMatch};` +
                `var foo *= *this\\['foo'], *bar *= *{'baz' *: *passthrough\\(this\\['foo']\\)};` +
                ``;
            const regExp: RegExp = new RegExp(match);

            let obfuscatedCode: string;

            before(() => {
                const code: string = readFileAsString(__dirname + '/fixtures/variable-declarator-this-reference.js');

                obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                    ...NO_ADDITIONAL_NODES_PRESET,
                    transformObjectKeys: true
                }).getObfuscatedCode();
            });

            it('shouldn ignore variable declarator object expression if it references other variable declarator `this` expression', () => {
                assert.match(obfuscatedCode, regExp);
            });
        });

        describe('Variant #18: call expression as property value', () => {
            describe('Variant #1: call expression as a direct property value', () => {
                const match: string =
                    `` + `var ${variableMatch} *= *{` + `'foo': *'bar',` + `'baz': *${variableMatch}\\(\\)` + `}` + ``;
                const regExp: RegExp = new RegExp(match);

                let obfuscatedCode: string;

                before(() => {
                    const code: string = readFileAsString(__dirname + '/fixtures/call-expression-1.js');

                    obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                        ...NO_ADDITIONAL_NODES_PRESET,
                        transformObjectKeys: true
                    }).getObfuscatedCode();
                });

                it('shouldn ignore object expression if it contains a call expression as a direct property value', () => {
                    assert.match(obfuscatedCode, regExp);
                });
            });

            describe('Variant #2: call expression as an indirect property value', () => {
                const match: string =
                    `` +
                    `var ${variableMatch} *= *{` +
                    `'foo': *'bar',` +
                    `'baz': *'call'\\['concat']\\(${variableMatch}\\(\\)\\)` +
                    `}` +
                    ``;
                const regExp: RegExp = new RegExp(match);

                let obfuscatedCode: string;

                before(() => {
                    const code: string = readFileAsString(__dirname + '/fixtures/call-expression-2.js');

                    obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                        ...NO_ADDITIONAL_NODES_PRESET,
                        transformObjectKeys: true
                    }).getObfuscatedCode();
                });

                it('shouldn ignore object expression if it contains a call expression as an indirect property value', () => {
                    assert.match(obfuscatedCode, regExp);
                });
            });

            describe('Variant #3: call expression as a nested object expression as property value', () => {
                const match: string =
                    `` +
                    `var ${variableMatch} *= *{` +
                    `'foo': *'bar',` +
                    `'baz': *{` +
                    `'bark': *${variableMatch}\\(\\)` +
                    `}` +
                    `}` +
                    ``;
                const regExp: RegExp = new RegExp(match);

                let obfuscatedCode: string;

                before(() => {
                    const code: string = readFileAsString(__dirname + '/fixtures/call-expression-3.js');

                    obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                        ...NO_ADDITIONAL_NODES_PRESET,
                        transformObjectKeys: true
                    }).getObfuscatedCode();
                });

                it('shouldn ignore object expression if it contains a call expression as a nested object expression as property value', () => {
                    assert.match(obfuscatedCode, regExp);
                });
            });

            describe('Variant #4: call expression as a a property value after object expression property', () => {
                const match: string =
                    `` +
                    `var ${variableMatch} *= *{` +
                    `'foo': *'bar',` +
                    `'baz': *${variableMatch},` +
                    `'eagle': *${variableMatch}\\(\\)` +
                    `}` +
                    ``;
                const regExp: RegExp = new RegExp(match);

                let obfuscatedCode: string;

                before(() => {
                    const code: string = readFileAsString(__dirname + '/fixtures/call-expression-4.js');

                    obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                        ...NO_ADDITIONAL_NODES_PRESET,
                        transformObjectKeys: true
                    }).getObfuscatedCode();
                });

                it('shouldn ignore object expression if it contains a call expression and the previous property value is object expression', () => {
                    assert.match(obfuscatedCode, regExp);
                });
            });
        });

        describe('Variant #19: new expression as property value', () => {
            describe('Variant #1: new expression as a direct property value', () => {
                const match: string =
                    `` +
                    `var ${variableMatch} *= *{` +
                    `'foo': *'bar',` +
                    `'baz': *new ${variableMatch}\\(\\)` +
                    `}` +
                    ``;
                const regExp: RegExp = new RegExp(match);

                let obfuscatedCode: string;

                before(() => {
                    const code: string = readFileAsString(__dirname + '/fixtures/new-expression-1.js');

                    obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                        ...NO_ADDITIONAL_NODES_PRESET,
                        transformObjectKeys: true
                    }).getObfuscatedCode();
                });

                it('shouldn ignore object expression if it contains a new expression as a direct property value', () => {
                    assert.match(obfuscatedCode, regExp);
                });
            });

            describe('Variant #2: new expression as an indirect property value', () => {
                const match: string =
                    `` +
                    `var ${variableMatch} *= *{` +
                    `'foo': *'bar',` +
                    `'baz': *'call'\\['concat']\\(new ${variableMatch}\\(\\)\\)` +
                    `}` +
                    ``;
                const regExp: RegExp = new RegExp(match);

                let obfuscatedCode: string;

                before(() => {
                    const code: string = readFileAsString(__dirname + '/fixtures/new-expression-2.js');

                    obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                        ...NO_ADDITIONAL_NODES_PRESET,
                        transformObjectKeys: true
                    }).getObfuscatedCode();
                });

                it('shouldn ignore object expression if it contains a new expression as an indirect property value', () => {
                    assert.match(obfuscatedCode, regExp);
                });
            });

            describe('Variant #3: new expression as a nested object expression as property value', () => {
                const match: string =
                    `` +
                    `var ${variableMatch} *= *{` +
                    `'foo': *'bar',` +
                    `'baz': *{` +
                    `'bark': *new ${variableMatch}\\(\\)` +
                    `}` +
                    `}` +
                    ``;
                const regExp: RegExp = new RegExp(match);

                let obfuscatedCode: string;

                before(() => {
                    const code: string = readFileAsString(__dirname + '/fixtures/new-expression-3.js');

                    obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                        ...NO_ADDITIONAL_NODES_PRESET,
                        transformObjectKeys: true
                    }).getObfuscatedCode();
                });

                it('shouldn ignore object expression if it contains a new expression as a nested object expression as property value', () => {
                    assert.match(obfuscatedCode, regExp);
                });
            });

            describe('Variant #4: new expression as a a property value after object expression property', () => {
                const match: string =
                    `` +
                    `var ${variableMatch} *= *{` +
                    `'foo': *'bar',` +
                    `'baz': *${variableMatch},` +
                    `'eagle': *new ${variableMatch}\\(\\)` +
                    `}` +
                    ``;
                const regExp: RegExp = new RegExp(match);

                let obfuscatedCode: string;

                before(() => {
                    const code: string = readFileAsString(__dirname + '/fixtures/new-expression-4.js');

                    obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                        ...NO_ADDITIONAL_NODES_PRESET,
                        transformObjectKeys: true
                    }).getObfuscatedCode();
                });

                it('shouldn ignore object expression if it contains a new expression and the previous property value is object expression', () => {
                    assert.match(obfuscatedCode, regExp);
                });
            });
        });

        describe('Variant #20: object expression in the header of a loop', () => {
            ['while', 'for'].forEach((loopType: string) => {
                it(`should evaluate object expression on each iteration of \`${loopType}\` loop`, () => {
                    const code: string = readFileAsString(__dirname + `/fixtures/loop-header-${loopType}.js`);
                    const obfuscatedCode: string = JavaScriptObfuscator.obfuscate(code, {
                        ...NO_ADDITIONAL_NODES_PRESET,
                        transformObjectKeys: true
                    }).getObfuscatedCode();

                    assert.equal(new Function(obfuscatedCode)(), '0,1,2');
                });
            });
        });

        describe('Variant #21: method with `super`', () => {
            const match: string =
                `` +
                `const ${variableMatch} *= *{ *` +
                `'isObject' *\\(\\) *{ *return *super\\['constructor'] *=== *Object; *} *` +
                `}; *` +
                `${variableMatch}\\['bar'] *= *0x1;` +
                ``;
            const regExp: RegExp = new RegExp(match);

            let obfuscatedCode: string;

            before(() => {
                const code: string = readFileAsString(__dirname + '/fixtures/method-with-super.js');

                obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                    ...NO_ADDITIONAL_NODES_PRESET,
                    transformObjectKeys: true
                }).getObfuscatedCode();
            });

            it('should keep the method in the object', () => {
                assert.match(obfuscatedCode, regExp);
            });

            it('should correctly evaluate the method', () => {
                assert.isTrue(new Function(obfuscatedCode)());
            });
        });

        describe('Variant #22: object expression in the test of a switch case', () => {
            [
                { fixtureName: 'switch-case-test-call-argument', expectedResult: 2 },
                { fixtureName: 'switch-case-test-object', expectedResult: 2 }
            ].forEach(({ fixtureName, expectedResult }) => {
                it(`should keep object expression inside the test: ${fixtureName}`, () => {
                    const code: string = readFileAsString(__dirname + `/fixtures/${fixtureName}.js`);
                    const obfuscatedCode: string = JavaScriptObfuscator.obfuscate(code, {
                        ...NO_ADDITIONAL_NODES_PRESET,
                        transformObjectKeys: true
                    }).getObfuscatedCode();

                    assert.equal(new Function(obfuscatedCode)(), expectedResult);
                });
            });
        });

        describe('Variant #23: property values with side effects', () => {
            let code: string, obfuscatedCode: string;

            before(() => {
                code = readFileAsString(__dirname + '/fixtures/property-values-evaluation-order.js');
                obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                    ...NO_ADDITIONAL_NODES_PRESET,
                    transformObjectKeys: true
                }).getObfuscatedCode();
            });

            it('should keep the evaluation order of property values', () => {
                assert.equal(new Function(obfuscatedCode)(), new Function(code)());
            });

            it('should transform object expression if only its functions have side effects', () => {
                assert.match(obfuscatedCode, /\['increment'] *= *\(\) *=>/);
            });
        });

        describe('Variant #24: object expression that is not always evaluated', () => {
            it('should not evaluate property values of the object expression in advance', () => {
                const code: string = readFileAsString(__dirname + '/fixtures/conditional-evaluation.js');
                const obfuscatedCode: string = JavaScriptObfuscator.obfuscate(code, {
                    ...NO_ADDITIONAL_NODES_PRESET,
                    transformObjectKeys: true
                }).getObfuscatedCode();

                assert.equal(new Function(obfuscatedCode)(), new Function(code)());
            });
        });

        describe('Variant #25: nested object expression with a key that is written with an escape sequence', () => {
            [
                { name: 'escape sequences of special characters', unicodeEscapeSequence: false },
                { name: '`unicodeEscapeSequence` option', unicodeEscapeSequence: true }
            ].forEach(({ name, unicodeEscapeSequence }) => {
                it(`should keep the key of the nested object: ${name}`, () => {
                    const code: string = readFileAsString(__dirname + '/fixtures/nested-object-key-escape-sequence.js');
                    const obfuscatedCode: string = JavaScriptObfuscator.obfuscate(code, {
                        ...NO_ADDITIONAL_NODES_PRESET,
                        transformObjectKeys: true,
                        unicodeEscapeSequence
                    }).getObfuscatedCode();

                    assert.equal(new Function(obfuscatedCode)(), new Function(code)());
                });
            });
        });
    });
});
